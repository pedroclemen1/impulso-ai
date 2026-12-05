import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { cookieSecure } from '../../config/env';
import { prisma } from '../../database/prisma';
import { currentUser, requireAuth } from '../../middlewares/auth';
import { audit } from '../../shared/audit';
import { badRequest, unauthorized } from '../../shared/errors';
import { ok } from '../../shared/http';
import { DUMMY_HASH, hashPassword, passwordSchema, verifyPassword } from './password';
import { createSession, revokeAllUserSessions, revokeSession, SESSION_COOKIE } from './session.service';

const cookieOptions = (expires?: Date) => ({
  httpOnly: true,
  secure: cookieSecure,
  sameSite: 'lax' as const,
  path: '/',
  expires,
});

/** Dados da sessão atual. Para participantes, inclui o resumo do perfil de aprendizagem. */
export async function loadMe(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      learner: { select: { level: true } },
    },
  });
  return user;
}

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  /** Cadastro aberto: cria sempre uma conta de participante e já inicia a sessão. */
  app.post(
    '/register',
    {
      schema: {
        body: z.object({
          name: z.string().trim().min(2, 'Informe seu nome.').max(120),
          email: z.string().trim().toLowerCase().email('E-mail inválido.'),
          password: passwordSchema,
        }),
      },
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    },
    async (req, reply) => {
      const { name, email, password } = req.body;
      if (await prisma.user.findUnique({ where: { email } })) {
        throw badRequest('Já existe uma conta com este e-mail. Entre com a sua senha.', 'EMAIL_IN_USE');
      }
      const user = await prisma.user.create({ data: { name, email, passwordHash: await hashPassword(password), lastLoginAt: new Date() } });
      const { token, expiresAt } = await createSession(user.id, { ip: req.ip, userAgent: req.headers['user-agent'] });
      reply.setCookie(SESSION_COOKIE, token, cookieOptions(expiresAt));
      await audit(req, 'auth.register', 'User', user.id);
      return reply.status(201).send(ok({ user: await loadMe(user.id) }));
    },
  );

  app.post(
    '/login',
    {
      schema: { body: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) }) },
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    },
    async (req, reply) => {
      const { email, password } = req.body;
      const user = await prisma.user.findUnique({ where: { email } });
      // Compara com um hash fixo quando o e-mail não existe, para não revelar contas pelo tempo de resposta.
      const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !valid) throw unauthorized('E-mail ou senha incorretos.');
      if (!user.active) throw unauthorized('Sua conta está desativada. Procure a administração.');
      const { token, expiresAt } = await createSession(user.id, { ip: req.ip, userAgent: req.headers['user-agent'] });
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
      reply.setCookie(SESSION_COOKIE, token, cookieOptions(expiresAt));
      return ok({ user: await loadMe(user.id) });
    },
  );

  app.post('/logout', async (req, reply) => {
    const token = req.cookies[SESSION_COOKIE];
    if (token) await revokeSession(token);
    reply.clearCookie(SESSION_COOKIE, cookieOptions());
    return ok({ success: true });
  });

  app.get('/me', { preHandler: requireAuth }, async (req) => ok({ user: await loadMe(currentUser(req).id) }));

  app.post(
    '/change-password',
    {
      schema: { body: z.object({ currentPassword: z.string().min(1).max(200), newPassword: passwordSchema }) },
      preHandler: requireAuth,
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
    },
    async (req, reply) => {
      const me = currentUser(req);
      const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
      if (!(await verifyPassword(req.body.currentPassword, user.passwordHash))) throw badRequest('Senha atual incorreta.');
      await prisma.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(req.body.newPassword) } });
      // Encerra as demais sessões e abre uma nova para o dispositivo atual.
      await revokeAllUserSessions(me.id);
      const { token, expiresAt } = await createSession(me.id, { ip: req.ip, userAgent: req.headers['user-agent'] });
      reply.setCookie(SESSION_COOKIE, token, cookieOptions(expiresAt));
      await audit(req, 'auth.change_password', 'User', me.id);
      return ok({ success: true });
    },
  );
};
