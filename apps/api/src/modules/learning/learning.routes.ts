import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { publicQuestions } from '../../content/questionnaire';
import { LEVELS } from '../../content/types';
import { currentUser, requireStudent } from '../../middlewares/auth';
import { ok } from '../../shared/http';
import { LearningService, levelOptions } from './learning.service';

/** Identificadores de curso e aula: slugs do curso inicial ou UUIDs. */
const idSchema = (label: string) => z.string().regex(/^[a-z0-9-]{1,80}$/, `${label} inválido`);
const lessonParams = z.object({ lessonId: idSchema('Aula') });

export const learningRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireStudent);

  /** Questionário de nivelamento e descrição dos níveis. */
  app.get('/onboarding', async () => ok({ questions: publicQuestions(), levels: levelOptions() }));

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

  app.patch('/profile', { schema: { body: z.object({ level: z.enum(LEVELS).optional(), jobTitle: z.string().trim().max(120).nullable().optional() }) } }, async (req) =>
    ok(await LearningService.updateProfile(currentUser(req).id, req.body)),
  );

  app.get('/dashboard', async (req) => ok(await LearningService.dashboard(currentUser(req).id)));

  app.get('/courses', async (req) => ok(await LearningService.catalog(currentUser(req).id)));

  app.get('/courses/:courseId', { schema: { params: z.object({ courseId: idSchema('Curso') }) } }, async (req) =>
    ok(await LearningService.course(currentUser(req).id, req.params.courseId)),
  );

  app.get('/achievements', async (req) => ok(await LearningService.achievements(currentUser(req).id)));

  app.get('/competencies', async (req) => ok(await LearningService.competencies(currentUser(req).id)));

  app.get('/lessons/:lessonId', { schema: { params: lessonParams } }, async (req) =>
    ok(await LearningService.lesson(currentUser(req).id, req.params.lessonId, req.ip)),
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
    async (req, reply) => reply.status(201).send(ok(await LearningService.submit(currentUser(req).id, req.params.lessonId, req.body.answer, req.ip, req.log))),
  );

  app.post('/lessons/:lessonId/complete', { schema: { params: lessonParams } }, async (req) =>
    ok(await LearningService.complete(currentUser(req).id, req.params.lessonId)),
  );
};
