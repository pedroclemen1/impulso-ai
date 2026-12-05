import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from 'fastify-type-provider-zod';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { allowedOrigins, env } from './config/env';
import { prisma } from './database/prisma';
import { csrfGuard } from './middlewares/csrf';
import { errorHandler } from './middlewares/error-handler';
import { adminRoutes } from './modules/admin/admin.routes';
import { authRoutes } from './modules/auth/auth.routes';
import { courseAdminRoutes } from './modules/courses/courses.routes';
import { learningRoutes } from './modules/learning/learning.routes';

export async function buildApp(opts: { logger?: boolean; rateLimit?: boolean } = {}) {
  const app = Fastify({
    logger: opts.logger === false ? false : { level: env.LOG_LEVEL, redact: ['req.headers.cookie', 'req.headers.authorization'] },
    bodyLimit: 256 * 1024,
    trustProxy: true,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(errorHandler);

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
  });
  await app.register(cors, { origin: allowedOrigins, credentials: true, methods: ['GET', 'POST', 'PATCH', 'DELETE'] });
  await app.register(cookie);
  // Limites por IP: 300 req/min no geral, mais restritos no login e no envio de exercícios (rotas com config.rateLimit).
  if (opts.rateLimit !== false) await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });
  app.addHook('onRequest', csrfGuard);

  app.get('/api/health', async () => {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  });

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(learningRoutes, { prefix: '/api/learning' });
  await app.register(adminRoutes, { prefix: '/api/admin' });
  await app.register(courseAdminRoutes, { prefix: '/api/admin' });

  const notFound = { error: { code: 'NOT_FOUND', message: 'Rota não encontrada' } };
  // Em produção, a API também serve o frontend compilado (SPA).
  const webDist = env.SERVE_WEB_DIST ? resolve(env.SERVE_WEB_DIST) : null;
  if (webDist && existsSync(webDist)) {
    await app.register(fastifyStatic, { root: webDist, wildcard: false });
    app.setNotFoundHandler((req, reply) => (req.url.startsWith('/api/') ? reply.status(404).send(notFound) : reply.sendFile('index.html')));
  } else {
    app.setNotFoundHandler((_req, reply) => reply.status(404).send(notFound));
  }

  return app;
}
