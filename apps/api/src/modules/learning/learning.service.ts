import type { ExerciseSubmission, LearnerProfile, LessonProgress } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import { createHash } from 'node:crypto';
import { env } from '../../config/env';
import { COMPETENCIES } from '../../content/competencies';
import { LEVEL_LABELS, TRACKS, trackFor } from '../../content/course';
import { scoreAnswers } from '../../content/questionnaire';
import { LEVELS, type Lesson, type Level } from '../../content/types';
import { prisma } from '../../database/prisma';
import { badRequest, conflict, notFound, tooManyRequests } from '../../shared/errors';
import { redactSensitiveData } from '../../shared/text';
import { buildExerciseContext, evaluateExercise, type Feedback } from '../ai/feedback';
import { toLesson } from '../courses/lesson';
import { achievements, activity, APP_TIMEZONE, competencyProfile, courseProgress, streaks, type CourseMeta, type CourseProgress } from './insights';

/**
 * Limite de envios por aula dentro de uma janela (padrão: 5 por hora), contado por pessoa e por IP.
 * Mantém o custo de IA previsível. Ao atingir o limite, o próximo envio fica liberado quando o mais
 * antigo da janela completa o tempo da janela.
 */
export const SUBMISSION_LIMIT = env.SUBMISSION_LIMIT;
const WINDOW_MS = env.SUBMISSION_WINDOW_MINUTES * 60_000;

/** O IP é guardado apenas como hash, usado para contar envios. */
export const hashIp = (ip: string) => createHash('sha256').update(ip).digest('hex');

const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: APP_TIMEZONE, hour: '2-digit', minute: '2-digit' });

/** Envios recentes nesta aula, da pessoa ou do mesmo IP, e quando o próximo fica liberado. */
async function submissionWindow(userId: string, lessonId: string, ipHash: string) {
  const recent = await prisma.exerciseSubmission.findMany({
    where: { lessonId, createdAt: { gte: new Date(Date.now() - WINDOW_MS) }, OR: [{ userId }, { ipHash }] },
    orderBy: { createdAt: 'desc' },
    take: SUBMISSION_LIMIT,
    select: { createdAt: true },
  });
  const remaining = Math.max(0, SUBMISSION_LIMIT - recent.length);
  return {
    limit: SUBMISSION_LIMIT,
    windowMinutes: env.SUBMISSION_WINDOW_MINUTES,
    remaining,
    retryAt: remaining === 0 ? new Date(recent[SUBMISSION_LIMIT - 1].createdAt.getTime() + WINDOW_MS) : null,
  };
}

/** Envios em análise agora, por pessoa e por IP em cada aula (o app roda em um único processo). */
const inFlight = new Set<string>();

export function profileView(p: LearnerProfile) {
  return {
    level: p.level,
    levelLabel: LEVEL_LABELS[p.level],
    recommendedLevel: p.recommendedLevel,
    trackTitle: TRACKS[p.level].title,
    trackDescription: TRACKS[p.level].description,
    jobTitle: p.jobTitle,
    startedAt: p.startedAt,
  };
}

/** Os três níveis, exibidos no resultado do questionário. */
export const levelOptions = () => LEVELS.map((level) => ({ level, levelLabel: LEVEL_LABELS[level], title: TRACKS[level].title, description: TRACKS[level].description }));

/** Versão da aula para o nível do participante. Nunca inclui a resposta de referência nem as palavras-chave. */
function lessonView(lesson: Lesson, level: Level) {
  const { exercise } = lesson;
  const note =
    level === 'BEGINNER' && lesson.beginnerNote
      ? { title: 'Para começar', body: lesson.beginnerNote }
      : level === 'ADVANCED' && lesson.advancedNote
        ? { title: 'Para ir além', body: lesson.advancedNote }
        : null;
  return {
    id: lesson.id,
    title: lesson.title,
    topic: lesson.topic,
    objective: lesson.objective,
    minutes: lesson.minutes,
    competencies: COMPETENCIES.filter((c) => lesson.competencies.includes(c.key)).map(({ key, name }) => ({ key, name })),
    explanation: lesson.explanation,
    note,
    example: lesson.example,
    caseStudy: lesson.caseStudy,
    exercise: {
      kind: exercise.kind,
      task: exercise.task,
      steps: level === 'BEGINNER' ? exercise.beginnerSteps : [],
      challenge: level === 'ADVANCED' && exercise.advancedChallenge ? exercise.advancedChallenge : null,
      placeholder: exercise.placeholder,
      criteria: exercise.criteria.map(({ name, description }) => ({ name, description })),
    },
  };
}

/** Envio visto pelo participante. A origem do feedback (IA ou avaliador local) fica só na administração. */
export const submissionView = (s: ExerciseSubmission) => ({
  attempt: s.attempt,
  answer: s.answer,
  score: s.score,
  feedback: s.feedback as unknown as Feedback,
  createdAt: s.createdAt,
});

const progressView = (p: LessonProgress | null, window: Awaited<ReturnType<typeof submissionWindow>>) => ({
  status: p?.status ?? 'NOT_STARTED',
  attempts: p?.attempts ?? 0,
  bestScore: p?.bestScore ?? null,
  ...window,
});

/** Resumo de um curso para listas (catálogo, painel e administração). */
export const courseSummary = ({ lessons: _lessons, ...course }: CourseProgress) => course;

async function requireProfile(userId: string) {
  const profile = await prisma.learnerProfile.findUnique({ where: { userId } });
  if (!profile) throw conflict('Responda ao questionário de nivelamento para começar.', 'ONBOARDING_REQUIRED');
  return profile;
}

/** Cursos com as aulas em ordem (apenas os campos usados no progresso). */
export async function loadCourses(): Promise<CourseMeta[]> {
  return prisma.course.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      title: true,
      description: true,
      published: true,
      lessons: { orderBy: { position: 'asc' }, select: { id: true, title: true, topic: true, minutes: true, levels: true, competencies: true } },
    },
  });
}

/**
 * Histórico completo de um participante: progresso em todos os cursos, atividade, sequência e conquistas.
 * As conquistas consideram todos os cursos, mesmo os despublicados depois.
 */
export async function learnerState(userId: string, profile: LearnerProfile | null) {
  const [progressRows, submissions, courses] = await Promise.all([
    prisma.lessonProgress.findMany({ where: { userId } }),
    prisma.exerciseSubmission.findMany({ where: { userId }, select: { lessonId: true, attempt: true, score: true, createdAt: true }, orderBy: { createdAt: 'asc' } }),
    loadCourses(),
  ]);
  const progress = new Map(progressRows.map((p) => [p.lessonId, p]));
  const level = profile?.level ?? 'BEGINNER';
  const allCourses = courses.map((c) => courseProgress(c, level, progress));
  // Competências: cursos disponíveis para a pessoa e cursos que ela já começou (mesmo se despublicados depois).
  const counted = new Set(allCourses.filter((c) => (c.published && c.total > 0) || c.status !== 'NOT_STARTED').map((c) => c.id));
  const streak = streaks(submissions);
  const completed = progressRows.filter((p) => p.status === 'COMPLETED');
  const scores = completed.map((p) => p.bestScore).filter((s): s is number => s !== null);
  return {
    courses: allCourses,
    /** Cursos que o participante vê: publicados e com aulas para o nível dele. */
    visibleCourses: allCourses.filter((c) => c.published && c.total > 0),
    submissions,
    progressRows,
    activity: activity(submissions),
    stats: {
      completedLessons: completed.length,
      submissions: submissions.length,
      averageScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      currentStreak: streak.current,
      longestStreak: streak.longest,
      activeDays: streak.activeDays,
    },
    achievements: achievements({ onboardedAt: profile?.startedAt ?? null, submissions, progress: progressRows, courses: allCourses }),
    competencies: competencyProfile(
      courses.filter((c) => counted.has(c.id)),
      level,
      progress,
    ),
  };
}

/** Aula de um curso publicado, dentro da trilha do nível do participante. */
async function requireLessonForLearner(profile: LearnerProfile, lessonId: string) {
  const row = await prisma.lesson.findUnique({ where: { id: lessonId }, include: { course: { select: { id: true, title: true, published: true } } } });
  if (!row || !row.course.published || !row.levels.includes(profile.level)) throw notFound('Esta aula não está disponível para você.');
  const siblings = await prisma.lesson.findMany({ where: { courseId: row.courseId }, orderBy: { position: 'asc' }, select: { id: true, levels: true } });
  return { lesson: toLesson(row), course: row.course, trackIds: trackFor(siblings, profile.level).map((l) => l.id) };
}

export const LearningService = {
  async onboard(userId: string, input: { answers: Record<string, string>; jobTitle?: string }) {
    if (await prisma.learnerProfile.findUnique({ where: { userId } })) throw conflict('O questionário de nivelamento já foi respondido.', 'ONBOARDING_DONE');
    const result = scoreAnswers(input.answers);
    if (!result) throw badRequest('Responda a todas as perguntas do questionário.');
    const profile = await prisma.learnerProfile.create({
      data: {
        userId,
        jobTitle: input.jobTitle?.trim() || null,
        recommendedLevel: result.level,
        level: result.level,
        questionnaire: { answers: input.answers, points: result.points },
      },
    });
    return profileView(profile);
  },

  /** Cargo pode mudar a qualquer momento. O nível, só antes de concluir a primeira aula. */
  async updateProfile(userId: string, input: { level?: Level; jobTitle?: string | null }) {
    const profile = await requireProfile(userId);
    if (input.level && input.level !== profile.level) {
      const completed = await prisma.lessonProgress.count({ where: { userId, status: 'COMPLETED' } });
      if (completed > 0) throw conflict('O nível só pode ser alterado antes de concluir a primeira aula.', 'LEVEL_LOCKED');
    }
    const updated = await prisma.learnerProfile.update({
      where: { userId },
      data: { level: input.level, jobTitle: input.jobTitle === undefined ? undefined : input.jobTitle?.trim() || null },
    });
    return profileView(updated);
  },

  /** Painel inicial: indicadores, onde continuar, cursos, atividade, conquistas e últimos feedbacks. */
  async dashboard(userId: string) {
    const profile = await requireProfile(userId);
    const state = await learnerState(userId, profile);
    const lessonInfo = new Map(state.courses.flatMap((c) => c.lessons.map((l) => [l.id, { title: l.title, courseId: c.id, courseTitle: c.title }] as const)));

    // Curso para continuar: o em andamento com atividade mais recente, ou o primeiro ainda não iniciado.
    const lastActivity = new Map<string, number>();
    for (const s of state.submissions) {
      const info = lessonInfo.get(s.lessonId);
      if (info) lastActivity.set(info.courseId, Math.max(lastActivity.get(info.courseId) ?? 0, s.createdAt.getTime()));
    }
    for (const p of state.progressRows) {
      const info = lessonInfo.get(p.lessonId);
      if (info) lastActivity.set(info.courseId, Math.max(lastActivity.get(info.courseId) ?? 0, p.updatedAt.getTime()));
    }
    const inProgress = state.visibleCourses.filter((c) => c.status === 'IN_PROGRESS').sort((a, b) => (lastActivity.get(b.id) ?? 0) - (lastActivity.get(a.id) ?? 0));
    const target = inProgress[0] ?? state.visibleCourses.find((c) => c.status === 'NOT_STARTED');
    const nextLesson = target?.lessons.find((l) => l.id === target.nextLessonId);

    const recent = await prisma.exerciseSubmission.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 5 });
    const earned = state.achievements.filter((a) => a.earned);
    return {
      profile: profileView(profile),
      stats: state.stats,
      continue:
        target && nextLesson
          ? { courseId: target.id, courseTitle: target.title, lessonId: nextLesson.id, lessonTitle: nextLesson.title, percent: target.percent, started: target.status === 'IN_PROGRESS' }
          : null,
      courses: state.visibleCourses.filter((c) => c.status !== 'NOT_STARTED').map(courseSummary),
      availableCourses: state.visibleCourses.filter((c) => c.status === 'NOT_STARTED').length,
      activity: state.activity,
      achievements: {
        earned: earned.length,
        total: state.achievements.length,
        recent: earned.sort((a, b) => b.earnedAt!.getTime() - a.earnedAt!.getTime()).slice(0, 3),
      },
      recentFeedback: recent.map((s) => ({
        lessonId: s.lessonId,
        lessonTitle: lessonInfo.get(s.lessonId)?.title ?? 'Aula removida',
        courseId: lessonInfo.get(s.lessonId)?.courseId ?? null,
        courseTitle: lessonInfo.get(s.lessonId)?.courseTitle ?? null,
        attempt: s.attempt,
        score: s.score,
        summary: (s.feedback as unknown as Feedback).summary,
        createdAt: s.createdAt,
      })),
    };
  },

  /** Catálogo: cursos publicados com aulas para o nível do participante, com o progresso de cada um. */
  async catalog(userId: string) {
    const profile = await requireProfile(userId);
    const state = await learnerState(userId, profile);
    return { profile: profileView(profile), courses: state.visibleCourses.map(courseSummary) };
  },

  async course(userId: string, courseId: string) {
    const profile = await requireProfile(userId);
    const state = await learnerState(userId, profile);
    const course = state.courses.find((c) => c.id === courseId && c.published);
    if (!course) throw notFound('Curso não encontrado.');
    const { lessons, ...summary } = course;
    return { course: summary, profile: profileView(profile), lessons };
  },

  /** Radar de competências: nível de cada uma e as aulas que faltam para desenvolvê-la. */
  async competencies(userId: string) {
    const profile = await requireProfile(userId);
    const state = await learnerState(userId, profile);
    return { profile: profileView(profile), competencies: state.competencies };
  },

  async achievements(userId: string) {
    const profile = await requireProfile(userId);
    const state = await learnerState(userId, profile);
    return { achievements: state.achievements, stats: state.stats };
  },

  async lesson(userId: string, lessonId: string, ip: string) {
    const profile = await requireProfile(userId);
    const { lesson, course, trackIds } = await requireLessonForLearner(profile, lessonId);
    // Registra o início da aula na primeira visita.
    const progress = await prisma.lessonProgress.upsert({ where: { userId_lessonId: { userId, lessonId } }, create: { userId, lessonId }, update: {} });
    const latest = await prisma.exerciseSubmission.findFirst({ where: { userId, lessonId }, orderBy: { attempt: 'desc' } });
    const index = trackIds.indexOf(lessonId);
    return {
      course: { id: course.id, title: course.title },
      lesson: lessonView(lesson, profile.level),
      level: profile.level,
      position: { index: index + 1, total: trackIds.length, previousId: trackIds[index - 1] ?? null, nextId: trackIds[index + 1] ?? null },
      progress: progressView(progress, await submissionWindow(userId, lessonId, hashIp(ip))),
      latest: latest ? submissionView(latest) : null,
      reference: progress.attempts > 0 ? lesson.exercise.reference : null,
    };
  },

  async submit(userId: string, lessonId: string, answer: string, ip: string, log?: FastifyBaseLogger) {
    const profile = await requireProfile(userId);
    const { lesson } = await requireLessonForLearner(profile, lessonId);
    const ipHash = hashIp(ip);

    // Um envio por vez, por pessoa e por IP em cada aula, para que envios simultâneos não furem o limite.
    const keys = [`u:${userId}:${lessonId}`, `i:${ipHash}:${lessonId}`];
    if (keys.some((k) => inFlight.has(k))) throw conflict('Aguarde a análise do envio anterior terminar.', 'SUBMISSION_IN_PROGRESS');
    keys.forEach((k) => inFlight.add(k));
    try {
      const window = await submissionWindow(userId, lessonId, ipHash);
      if (window.remaining === 0) {
        throw tooManyRequests(
          `Você usou os ${window.limit} envios desta aula na última hora. Novos envios a partir das ${timeFormat.format(window.retryAt!)}.`,
          'SUBMISSION_COOLDOWN',
        );
      }

      const redacted = redactSensitiveData(answer.trim());
      const context = buildExerciseContext(lesson, profile.level, profile.jobTitle);
      const result = await evaluateExercise(context, redacted.text, { log });
      if (redacted.found.length) {
        result.feedback.notices.unshift(
          `Por segurança, removemos da sua resposta: ${redacted.found.join(', ')}. Use sempre dados fictícios ou anonimizados.`,
        );
      }

      // Número do envio e melhor nota gravados junto com o envio.
      const { submission, progress } = await prisma.$transaction(async (tx) => {
        const current = await tx.lessonProgress.upsert({
          where: { userId_lessonId: { userId, lessonId } },
          create: { userId, lessonId, attempts: 1 },
          update: { attempts: { increment: 1 } },
        });
        const progress = await tx.lessonProgress.update({
          where: { id: current.id },
          data: { bestScore: current.bestScore === null ? result.score : Math.max(current.bestScore, result.score) },
        });
        const submission = await tx.exerciseSubmission.create({
          data: {
            userId,
            lessonId,
            attempt: progress.attempts,
            answer: redacted.text,
            score: result.score,
            feedback: result.feedback as object,
            source: result.source,
            model: result.model,
            ipHash,
          },
        });
        return { submission, progress };
      });
      return {
        submission: submissionView(submission),
        progress: progressView(progress, await submissionWindow(userId, lessonId, ipHash)),
        reference: lesson.exercise.reference,
      };
    } finally {
      keys.forEach((k) => inFlight.delete(k));
    }
  },

  async complete(userId: string, lessonId: string) {
    const profile = await requireProfile(userId);
    const { course, trackIds } = await requireLessonForLearner(profile, lessonId);
    const progress = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId, lessonId } } });
    if (!progress || progress.attempts === 0) throw conflict('Envie o exercício e veja o feedback antes de concluir a aula.', 'SUBMISSION_REQUIRED');
    if (progress.status !== 'COMPLETED') {
      await prisma.lessonProgress.update({ where: { id: progress.id }, data: { status: 'COMPLETED', completedAt: new Date() } });
    }

    const done = await prisma.lessonProgress.findMany({ where: { userId, status: 'COMPLETED', lessonId: { in: trackIds } }, select: { lessonId: true } });
    const completed = new Set(done.map((d) => d.lessonId));
    // Próxima aula pendente depois desta, voltando ao início da trilha se preciso.
    const start = trackIds.indexOf(lessonId) + 1;
    const nextLessonId = [...trackIds.slice(start), ...trackIds.slice(0, start)].find((id) => !completed.has(id)) ?? null;
    return { courseId: course.id, courseCompleted: nextLessonId === null, nextLessonId };
  },
};
