import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { COMPETENCIES } from '../../content/competencies';
import { LEVELS, type Level } from '../../content/types';
import { prisma } from '../../database/prisma';
import { requireAdmin } from '../../middlewares/auth';
import { audit } from '../../shared/audit';
import { badRequest, notFound } from '../../shared/errors';
import { ok } from '../../shared/http';
import { lessonData, lessonInputSchema, toLesson } from './lesson';

const id = z.string().regex(/^[a-z0-9-]{1,80}$/, 'Identificador inválido');
const courseParams = z.object({ courseId: id });
const lessonParams = z.object({ lessonId: id });

const courseFields = {
  title: z.string().trim().min(3, 'O título precisa de ao menos 3 caracteres.').max(150),
  description: z.string().trim().min(10, 'A descrição precisa de ao menos 10 caracteres.').max(1000),
};

/** Quantas pessoas já abriram ao menos uma aula de cada curso. */
async function participantsByCourse() {
  const rows = await prisma.$queryRaw<{ courseId: string; count: bigint }[]>`
    SELECT l."courseId", COUNT(DISTINCT p."userId") AS count
    FROM "LessonProgress" p JOIN "Lesson" l ON l.id = p."lessonId"
    GROUP BY l."courseId"`;
  return new Map(rows.map((r) => [r.courseId, Number(r.count)]));
}

const levelCounts = (lessons: { levels: Level[] }[]) => Object.fromEntries(LEVELS.map((level) => [level, lessons.filter((l) => l.levels.includes(level)).length])) as Record<Level, number>;

async function requireCourse(courseId: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw notFound('Curso não encontrado.');
  return course;
}

/** Cursos e aulas, editados pela administração. */
export const courseAdminRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireAdmin);

  /** Competências disponíveis para marcar nas aulas. */
  app.get('/competencies', async () => ok({ competencies: COMPETENCIES }));

  app.get('/courses', async () => {
    const [courses, participants] = await Promise.all([
      prisma.course.findMany({ orderBy: { createdAt: 'asc' }, include: { lessons: { select: { levels: true, minutes: true } } } }),
      participantsByCourse(),
    ]);
    return ok({
      courses: courses.map(({ lessons, ...c }) => ({
        ...c,
        lessonCount: lessons.length,
        minutes: lessons.reduce((sum, l) => sum + l.minutes, 0),
        levelCounts: levelCounts(lessons),
        participants: participants.get(c.id) ?? 0,
      })),
    });
  });

  app.post('/courses', { schema: { body: z.object(courseFields) } }, async (req, reply) => {
    const course = await prisma.course.create({ data: req.body });
    await audit(req, 'course.create', 'Course', course.id, { title: course.title });
    return reply.status(201).send(ok({ id: course.id }));
  });

  app.get('/courses/:courseId', { schema: { params: courseParams } }, async (req) => {
    const course = await prisma.course.findUnique({
      where: { id: req.params.courseId },
      include: { lessons: { orderBy: { position: 'asc' }, select: { id: true, title: true, topic: true, minutes: true, levels: true, competencies: true, objective: true } } },
    });
    if (!course) throw notFound('Curso não encontrado.');
    const { lessons, ...rest } = course;
    return ok({ course: rest, lessons, levelCounts: levelCounts(lessons), participants: (await participantsByCourse()).get(course.id) ?? 0 });
  });

  app.patch(
    '/courses/:courseId',
    { schema: { params: courseParams, body: z.object({ title: courseFields.title.optional(), description: courseFields.description.optional(), published: z.boolean().optional() }) } },
    async (req) => {
      const { courseId } = req.params;
      await requireCourse(courseId);
      if (req.body.published && (await prisma.lesson.count({ where: { courseId } })) === 0) {
        throw badRequest('Inclua ao menos uma aula antes de publicar o curso.', 'COURSE_EMPTY');
      }
      const course = await prisma.course.update({ where: { id: courseId }, data: req.body });
      await audit(req, 'course.update', 'Course', courseId, { fields: Object.keys(req.body) });
      return ok({ course });
    },
  );

  /** Exclui o curso com as aulas, o progresso e os envios das pessoas nele. */
  app.delete('/courses/:courseId', { schema: { params: courseParams } }, async (req) => {
    const course = await requireCourse(req.params.courseId);
    const participants = (await participantsByCourse()).get(course.id) ?? 0;
    await prisma.course.delete({ where: { id: course.id } });
    await audit(req, 'course.delete', 'Course', course.id, { title: course.title, participants });
    return ok({ success: true });
  });

  /** Reordena as aulas: recebe todos os identificadores do curso na nova ordem. */
  app.post('/courses/:courseId/reorder', { schema: { params: courseParams, body: z.object({ lessonIds: z.array(id).max(200) }) } }, async (req) => {
    const { courseId } = req.params;
    await requireCourse(courseId);
    const current = await prisma.lesson.findMany({ where: { courseId }, select: { id: true } });
    const ids = req.body.lessonIds;
    if (ids.length !== current.length || new Set(ids).size !== ids.length || !current.every((l) => ids.includes(l.id))) {
      throw badRequest('Envie todas as aulas do curso, sem repetir.');
    }
    await prisma.$transaction(ids.map((lessonId, position) => prisma.lesson.update({ where: { id: lessonId }, data: { position } })));
    return ok({ success: true });
  });

  app.post('/courses/:courseId/lessons', { schema: { params: courseParams, body: lessonInputSchema } }, async (req, reply) => {
    const { courseId } = req.params;
    await requireCourse(courseId);
    const last = await prisma.lesson.findFirst({ where: { courseId }, orderBy: { position: 'desc' }, select: { position: true } });
    const lesson = await prisma.lesson.create({ data: { ...lessonData(req.body), courseId, position: (last?.position ?? -1) + 1 } });
    await audit(req, 'lesson.create', 'Lesson', lesson.id, { courseId, title: lesson.title });
    return reply.status(201).send(ok({ id: lesson.id }));
  });

  /** Aula completa para o editor, incluindo resposta de referência e palavras-chave. */
  app.get('/lessons/:lessonId', { schema: { params: lessonParams } }, async (req) => {
    const row = await prisma.lesson.findUnique({ where: { id: req.params.lessonId } });
    if (!row) throw notFound('Aula não encontrada.');
    return ok({ courseId: row.courseId, lesson: toLesson(row) });
  });

  app.patch('/lessons/:lessonId', { schema: { params: lessonParams, body: lessonInputSchema } }, async (req) => {
    const { lessonId } = req.params;
    if (!(await prisma.lesson.findUnique({ where: { id: lessonId }, select: { id: true } }))) throw notFound('Aula não encontrada.');
    await prisma.lesson.update({ where: { id: lessonId }, data: lessonData(req.body) });
    await audit(req, 'lesson.update', 'Lesson', lessonId);
    return ok({ success: true });
  });

  /** Exclui a aula com o progresso e os envios das pessoas nela. */
  app.delete('/lessons/:lessonId', { schema: { params: lessonParams } }, async (req) => {
    const lesson = await prisma.lesson.findUnique({ where: { id: req.params.lessonId }, select: { id: true, title: true, courseId: true } });
    if (!lesson) throw notFound('Aula não encontrada.');
    await prisma.lesson.delete({ where: { id: lesson.id } });
    await audit(req, 'lesson.delete', 'Lesson', lesson.id, { courseId: lesson.courseId, title: lesson.title });
    return ok({ success: true });
  });
};
