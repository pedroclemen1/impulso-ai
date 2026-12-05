import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { QUESTIONS, MAX_POINTS } from '../../content/questionnaire';
import { prisma } from '../../database/prisma';
import { currentUser, requireAdmin } from '../../middlewares/auth';
import { audit } from '../../shared/audit';
import { badRequest, notFound } from '../../shared/errors';
import { ok, round } from '../../shared/http';
import { hashPassword, passwordSchema } from '../auth/password';
import { revokeAllUserSessions } from '../auth/session.service';
import { courseProgress } from '../learning/insights';
import { courseSummary, learnerState, loadCourses, profileView, submissionView } from '../learning/learning.service';

const idParams = z.object({ id: z.string().uuid() });

/** Situação geral: questionário pendente, sem aulas concluídas, em andamento ou com ao menos um curso concluído. */
const participantStatus = (onboarded: boolean, completedLessons: number, completedCourses: number) =>
  !onboarded ? 'NOT_STARTED' : completedCourses > 0 ? 'COMPLETED' : completedLessons > 0 ? 'IN_PROGRESS' : 'STARTED';

/** Respostas do questionário com o texto da pergunta e da alternativa escolhida. */
function questionnaireView(raw: unknown) {
  const data = (raw ?? {}) as { answers?: Record<string, string>; points?: number };
  return {
    points: data.points ?? null,
    maxPoints: MAX_POINTS,
    answers: QUESTIONS.map((q) => {
      const option = q.options.find((o) => o.id === data.answers?.[q.id]);
      return { question: q.text, answer: option?.label ?? null, points: option?.points ?? null };
    }),
  };
}

export const adminRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', requireAdmin);

  /** Lista de usuários com nível, situação e progresso em todos os cursos. */
  app.get('/participants', { schema: { querystring: z.object({ search: z.string().trim().max(120).optional() }) } }, async (req) => {
    const search = req.query.search;
    const [users, courses] = await Promise.all([
      prisma.user.findMany({
        where: search ? { OR: [{ name: { contains: search, mode: 'insensitive' } }, { email: { contains: search, mode: 'insensitive' } }] } : undefined,
        orderBy: [{ role: 'asc' }, { name: 'asc' }],
        take: 500,
        include: { learner: true, lessons: true },
      }),
      loadCourses(),
    ]);
    const rows = users.map((u) => {
      const progress = new Map(u.lessons.map((l) => [l.lessonId, l]));
      const states = u.learner ? courses.map((c) => courseProgress(c, u.learner!.level, progress)) : [];
      const completed = u.lessons.filter((l) => l.status === 'COMPLETED');
      const scores = completed.map((l) => l.bestScore).filter((s): s is number => s !== null);
      const completedCourses = states.filter((c) => c.status === 'COMPLETED').length;
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        active: u.active,
        lastLoginAt: u.lastLoginAt,
        level: u.learner?.level ?? null,
        status: u.role === 'STUDENT' ? participantStatus(!!u.learner, completed.length, completedCourses) : null,
        completedLessons: completed.length,
        startedCourses: states.filter((c) => c.status !== 'NOT_STARTED').length,
        completedCourses,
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

  /**
   * Visão completa de uma pessoa: perfil e respostas do questionário, indicadores, atividade por dia,
   * conquistas e, em cada curso iniciado, todas as aulas da trilha com todos os envios e feedbacks.
   */
  app.get('/participants/:id', { schema: { params: idParams } }, async (req) => {
    const user = await prisma.user.findUnique({ where: { id: req.params.id }, include: { learner: true } });
    if (!user) throw notFound('Participante não encontrado.');
    const [state, submissions] = await Promise.all([
      learnerState(user.id, user.learner),
      prisma.exerciseSubmission.findMany({ where: { userId: user.id }, orderBy: [{ createdAt: 'asc' }] }),
    ]);
    const byLesson = new Map<string, (ReturnType<typeof submissionView> & { source: string; model: string | null })[]>();
    for (const s of submissions) byLesson.set(s.lessonId, [...(byLesson.get(s.lessonId) ?? []), { ...submissionView(s), source: s.source, model: s.model }]);
    return ok({
      user: { id: user.id, name: user.name, email: user.email, role: user.role, active: user.active, lastLoginAt: user.lastLoginAt, createdAt: user.createdAt },
      profile: user.learner ? { ...profileView(user.learner), questionnaire: questionnaireView(user.learner.questionnaire) } : null,
      stats: state.stats,
      activity: state.activity,
      achievements: state.achievements,
      competencies: state.competencies,
      courses: state.courses
        .filter((c) => c.status !== 'NOT_STARTED')
        .map((c) => ({ ...courseSummary(c), lessons: c.lessons.map((l) => ({ ...l, submissions: byLesson.get(l.id) ?? [] })) })),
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
