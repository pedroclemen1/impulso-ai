import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { publicQuestions } from '../../content/questionnaire';
import { LEVELS } from '../../content/types';
import { currentUser, requireStudent } from '../../middlewares/auth';
import { ok } from '../../shared/http';
import { LearningService, trackOptions } from './learning.service';

const lessonParams = z.object({ lessonId: z.string().regex(/^[a-z0-9-]{1,80}$/, 'Aula inválida') });

export const learningRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireStudent);

  /** Questionário do primeiro acesso e resumo das trilhas. */
  app.get('/onboarding', async () => ok({ questions: publicQuestions(), tracks: trackOptions() }));

  app.post(
    '/onboarding',
    {
      schema: {
        body: z.object({
          answers: z.record(z.string().max(40), z.string().max(40)),
          jobTitle: z.string().trim().max(120).optional(),
        }),
      },
    },
    async (req, reply) => reply.status(201).send(ok(await LearningService.onboard(currentUser(req).id, req.body))),
  );

  app.patch('/profile', { schema: { body: z.object({ level: z.enum(LEVELS) }) } }, async (req) =>
    ok(await LearningService.changeLevel(currentUser(req).id, req.body.level)),
  );

  app.get('/course', async (req) => ok(await LearningService.overview(currentUser(req).id)));

  app.get('/lessons/:lessonId', { schema: { params: lessonParams } }, async (req) =>
    ok(await LearningService.lesson(currentUser(req).id, req.params.lessonId)),
  );

  app.post(
    '/lessons/:lessonId/submissions',
    {
      schema: {
        params: lessonParams,
        body: z.object({
          answer: z.string().trim().min(20, 'Escreva ao menos 20 caracteres.').max(6000, 'A resposta pode ter no máximo 6.000 caracteres.'),
        }),
      },
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
    },
    async (req, reply) => reply.status(201).send(ok(await LearningService.submit(currentUser(req).id, req.params.lessonId, req.body.answer, req.log))),
  );

  app.post('/lessons/:lessonId/complete', { schema: { params: lessonParams } }, async (req) =>
    ok(await LearningService.complete(currentUser(req).id, req.params.lessonId)),
  );
};
