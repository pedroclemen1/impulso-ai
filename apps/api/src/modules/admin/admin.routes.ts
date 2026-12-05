import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { findLesson } from '../../content/course';
import { prisma } from '../../database/prisma';
import { currentUser, requireAdmin } from '../../middlewares/auth';
import { audit } from '../../shared/audit';
import { badRequest, notFound } from '../../shared/errors';
import { ok, round } from '../../shared/http';
import { hashPassword, passwordSchema } from '../auth/password';
import { revokeAllUserSessions } from '../auth/session.service';
import type { Feedback } from '../ai/feedback';
import { profileView } from '../learning/learning.service';

const idParams = z.object({ id: z.string().uuid() });

const status = (p: { completedAt: Date | null } | null, completed: number) =>
  !p ? 'NOT_STARTED' : p.completedAt ? 'COMPLETED' : completed > 0 ? 'IN_PROGRESS' : 'STARTED';

export const adminRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireAdmin);

  /** Lista de usuários com nível, trilha e progresso. */
  app.get('/participants', { schema: { querystring: z.object({ search: z.string().trim().max(120).optional() }) } }, async (req) => {
    const search = req.query.search;
    const users = await prisma.user.findMany({
      where: search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] } : undefined,
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
      take: 500,
      include: { learner: true, lessons: { where: { status: 'COMPLETED' }, select: { lessonId: true, bestScore: true } } },
    });
    const rows = users.map((u) => {
      const total = u.learner?.lessonIds.length ?? 0;
      const completed = u.learner ? u.lessons.filter((l) => u.learner!.lessonIds.includes(l.lessonId)) : [];
      const scores = completed.map((l) => l.bestScore).filter((s): s is number => s !== null);
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        active: u.active,
        lastLoginAt: u.lastLoginAt,
        level: u.learner?.level ?? null,
        status: u.role === 'STUDENT' ? status(u.learner, completed.length) : null,
        completedLessons: completed.length,
        totalLessons: total,
        percent: total ? Math.round((completed.length / total) * 100) : 0,
        averageScore: scores.length ? round(scores.reduce((a, b) => a + b, 0) / scores.length, 0) : null,
      };
    });
    const students = rows.filter((r) => r.role === 'STUDENT');
    return ok({
      participants: rows,
      summary: {
        students: students.length,
        notStarted: students.filter((s) => s.status === 'NOT_STARTED').length,
        inProgress: students.filter((s) => s.status === 'STARTED' || s.status === 'IN_PROGRESS').length,
        completed: students.filter((s) => s.status === 'COMPLETED').length,
      },
    });
  });

  app.post(
    '/participants',
    {
      schema: {
        body: z.object({
          name: z.string().trim().min(2, 'Informe o nome.').max(120),
          email: z.string().trim().toLowerCase().email('E-mail inválido.'),
          password: passwordSchema,
          role: z.enum(['STUDENT', 'ADMIN']).default('STUDENT'),
        }),
      },
    },
    async (req, reply) => {
      const { name, email, password, role } = req.body;
      if (await prisma.user.findUnique({ where: { email } })) throw badRequest('Já existe uma conta com este e-mail.', 'EMAIL_IN_USE');
      const user = await prisma.user.create({ data: { name, email, role, passwordHash: await hashPassword(password) } });
      await audit(req, 'user.create', 'User', user.id, { role });
      return reply.status(201).send(ok({ id: user.id }));
    },
  );

  /** Acompanhamento individual: perfil, aulas da trilha e último feedback de cada uma. */
  app.get('/participants/:id', { schema: { params: idParams } }, async (req) => {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { learner: true, lessons: true },
    });
    if (!user) throw notFound('Participante não encontrado.');
    const latest = await prisma.exerciseSubmission.findMany({
      where: { userId: user.id },
      orderBy: { attempt: 'desc' },
      distinct: ['lessonId'],
    });
    const lastByLesson = new Map(latest.map((s) => [s.lessonId, s]));
    const progressByLesson = new Map(user.lessons.map((l) => [l.lessonId, l]));
    const lessons = (user.learner?.lessonIds ?? []).map((lessonId) => {
      const p = progressByLesson.get(lessonId);
      const last = lastByLesson.get(lessonId);
      return {
        id: lessonId,
        title: findLesson(lessonId)?.title ?? lessonId,
        status: p?.status ?? 'NOT_STARTED',
        attempts: p?.attempts ?? 0,
        bestScore: p?.bestScore ?? null,
        completedAt: p?.completedAt ?? null,
        lastFeedback: last ? { score: last.score, summary: (last.feedback as unknown as Feedback).summary, source: last.source, createdAt: last.createdAt } : null,
      };
    });
    return ok({
      user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active, lastLoginAt: user.lastLoginAt, createdAt: user.createdAt },
      profile: user.learner ? profileView(user.learner) : null,
      lessons,
    });
  });

  app.patch(
    '/participants/:id',
    {
      schema: {
        params: idParams,
        body: z.object({ name: z.string().trim().min(2).max(120).optional(), active: z.boolean().optional(), password: passwordSchema.optional() }),
      },
    },
    async (req) => {
      const { id } = req.params;
      if (id === currentUser(req).id && req.body.active === false) throw badRequest('Você não pode desativar a própria conta.');
      const exists = await prisma.user.findUnique({ where: { id }, select: { id: true } });
      if (!exists) throw notFound('Participante não encontrado.');
      const { password, ...rest } = req.body;
      await prisma.user.update({ where: { id }, data: { ...rest, ...(password ? { passwordHash: await hashPassword(password) } : {}) } });
      // Desativação ou nova senha encerram as sessões abertas da pessoa.
      if (password || rest.active === false) await revokeAllUserSessions(id);
      await audit(req, 'user.update', 'User', id, { fields: Object.keys(req.body) });
      return ok({ success: true });
    },
  );
};
