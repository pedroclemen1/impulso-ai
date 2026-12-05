import type { ExerciseSubmission, LearnerProfile, LessonProgress } from '@prisma/client';
import type { FastifyBaseLogger } from 'fastify';
import { buildTrack, COURSE, findLesson, LEVEL_LABELS, TRACKS } from '../../content/course';
import { scoreAnswers } from '../../content/questionnaire';
import { LEVELS, type Lesson, type Level } from '../../content/types';
import { prisma } from '../../database/prisma';
import { badRequest, conflict, notFound } from '../../shared/errors';
import { round } from '../../shared/http';
import { redactSensitiveData } from '../../shared/text';
import { buildExerciseContext, evaluateExercise, type Feedback } from '../ai/feedback';

/** Limite de envios por aula. Mantém o custo de IA previsível (no máximo 5 chamadas por aula). */
export const MAX_ATTEMPTS = 5;

const TRACK_LEVEL = new Map(LEVELS.map((level) => [TRACKS[level].id, level]));

export function profileView(p: LearnerProfile) {
  const track = TRACKS[TRACK_LEVEL.get(p.track) ?? p.level];
  const lessons = p.lessonIds.map(findLesson).filter((l): l is Lesson => !!l);
  return {
    level: p.level,
    levelLabel: LEVEL_LABELS[p.level],
    recommendedLevel: p.recommendedLevel,
    track: p.track,
    trackTitle: track.title,
    trackDescription: track.description,
    lessonCount: lessons.length,
    minutes: lessons.reduce((sum, l) => sum + l.minutes, 0),
    jobTitle: p.jobTitle,
    startedAt: p.startedAt,
    completedAt: p.completedAt,
  };
}

/** Resumo das três trilhas, exibido no resultado do questionário. */
export const trackOptions = () =>
  LEVELS.map((level) => {
    const { lessonIds, minutes } = buildTrack(level);
    return { level, levelLabel: LEVEL_LABELS[level], title: TRACKS[level].title, description: TRACKS[level].description, lessonCount: lessonIds.length, minutes };
  });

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
    explanation: lesson.explanation,
    note,
    example: lesson.example,
    caseStudy: lesson.caseStudy,
    exercise: {
      kind: exercise.kind,
      task: exercise.task,
      steps: level === 'BEGINNER' ? exercise.beginnerSteps : [],
      challenge: level === 'ADVANCED' ? exercise.advancedChallenge : null,
      placeholder: exercise.placeholder,
      criteria: exercise.criteria.map(({ name, description }) => ({ name, description })),
    },
  };
}

const submissionView = (s: ExerciseSubmission) => ({
  attempt: s.attempt,
  answer: s.answer,
  score: s.score,
  feedback: s.feedback as unknown as Feedback,
  source: s.source,
  createdAt: s.createdAt,
});

const progressView = (p: LessonProgress | null) => ({
  status: p?.status ?? 'NOT_STARTED',
  attempts: p?.attempts ?? 0,
  maxAttempts: MAX_ATTEMPTS,
  bestScore: p?.bestScore ?? null,
});

async function requireProfile(userId: string) {
  const profile = await prisma.learnerProfile.findUnique({ where: { userId } });
  if (!profile) throw conflict('Responda ao questionário inicial para começar o curso.', 'ONBOARDING_REQUIRED');
  return profile;
}

/** Garante que a aula existe e pertence à trilha do participante. */
function requireLessonInTrack(profile: LearnerProfile, lessonId: string) {
  const lesson = profile.lessonIds.includes(lessonId) ? findLesson(lessonId) : undefined;
  if (!lesson) throw notFound('Esta aula não faz parte da sua trilha.');
  return lesson;
}

function nextPendingLesson(profile: LearnerProfile, completed: Set<string>, after?: string) {
  const ids = profile.lessonIds.filter((id) => findLesson(id));
  const start = after ? ids.indexOf(after) + 1 : 0;
  return [...ids.slice(start), ...ids.slice(0, start)].find((id) => !completed.has(id)) ?? null;
}

export const LearningService = {
  async onboard(userId: string, input: { answers: Record<string, string>; jobTitle?: string }) {
    if (await prisma.learnerProfile.findUnique({ where: { userId } })) throw conflict('O questionário inicial já foi respondido.', 'ONBOARDING_DONE');
    const result = scoreAnswers(input.answers);
    if (!result) throw badRequest('Responda a todas as perguntas do questionário.');
    const { track, lessonIds } = buildTrack(result.level);
    const profile = await prisma.learnerProfile.create({
      data: {
        userId,
        jobTitle: input.jobTitle?.trim() || null,
        recommendedLevel: result.level,
        level: result.level,
        questionnaire: { answers: input.answers, points: result.points },
        track,
        lessonIds,
      },
    });
    return profileView(profile);
  },

  /** Permite ajustar o nível sugerido enquanto nenhuma aula foi concluída. */
  async changeLevel(userId: string, level: Level) {
    await requireProfile(userId);
    const completed = await prisma.lessonProgress.count({ where: { userId, status: 'COMPLETED' } });
    if (completed > 0) throw conflict('O nível só pode ser alterado antes de concluir a primeira aula.', 'LEVEL_LOCKED');
    const { track, lessonIds } = buildTrack(level);
    const profile = await prisma.learnerProfile.update({ where: { userId }, data: { level, track, lessonIds } });
    return profileView(profile);
  },

  async overview(userId: string) {
    const profile = await requireProfile(userId);
    const rows = await prisma.lessonProgress.findMany({ where: { userId } });
    const byLesson = new Map(rows.map((r) => [r.lessonId, r]));
    const lessons = profile.lessonIds
      .map(findLesson)
      .filter((l): l is Lesson => !!l)
      .map((l) => {
        const p = byLesson.get(l.id);
        return { id: l.id, title: l.title, topic: l.topic, minutes: l.minutes, status: p?.status ?? 'NOT_STARTED', bestScore: p?.bestScore ?? null };
      });
    const completed = lessons.filter((l) => l.status === 'COMPLETED');
    const scored = completed.filter((l) => l.bestScore !== null);
    return {
      course: COURSE,
      profile: profileView(profile),
      lessons,
      progress: {
        completed: completed.length,
        total: lessons.length,
        percent: lessons.length ? Math.round((completed.length / lessons.length) * 100) : 0,
        averageScore: scored.length ? round(scored.reduce((sum, l) => sum + (l.bestScore ?? 0), 0) / scored.length, 0) : null,
      },
      nextLessonId: nextPendingLesson(profile, new Set(completed.map((l) => l.id))),
    };
  },

  async lesson(userId: string, lessonId: string) {
    const profile = await requireProfile(userId);
    const lesson = requireLessonInTrack(profile, lessonId);
    // Registra o início da aula na primeira visita.
    const progress = await prisma.lessonProgress.upsert({ where: { userId_lessonId: { userId, lessonId } }, create: { userId, lessonId }, update: {} });
    const latest = await prisma.exerciseSubmission.findFirst({ where: { userId, lessonId }, orderBy: { attempt: 'desc' } });
    const ids = profile.lessonIds.filter((id) => findLesson(id));
    const index = ids.indexOf(lessonId);
    return {
      lesson: lessonView(lesson, profile.level),
      level: profile.level,
      position: { index: index + 1, total: ids.length, previousId: ids[index - 1] ?? null, nextId: ids[index + 1] ?? null },
      progress: progressView(progress),
      latest: latest ? submissionView(latest) : null,
      reference: progress.attempts > 0 ? lesson.exercise.reference : null,
    };
  },

  async submit(userId: string, lessonId: string, answer: string, log?: FastifyBaseLogger) {
    const profile = await requireProfile(userId);
    const lesson = requireLessonInTrack(profile, lessonId);
    await prisma.lessonProgress.upsert({ where: { userId_lessonId: { userId, lessonId } }, create: { userId, lessonId }, update: {} });

    // Reserva a tentativa antes de chamar a IA. O incremento é atômico, então envios simultâneos não furam o limite.
    const reserved = await prisma.lessonProgress.update({ where: { userId_lessonId: { userId, lessonId } }, data: { attempts: { increment: 1 } } });
    if (reserved.attempts > MAX_ATTEMPTS) {
      await prisma.lessonProgress.update({ where: { id: reserved.id }, data: { attempts: { decrement: 1 } } });
      throw conflict(`Você atingiu o limite de ${MAX_ATTEMPTS} envios nesta aula.`, 'ATTEMPTS_EXCEEDED');
    }

    const redacted = redactSensitiveData(answer.trim());
    const context = buildExerciseContext(lesson, profile.level, profile.jobTitle);
    const result = await evaluateExercise(context, redacted.text, { log });
    if (redacted.found.length) {
      result.feedback.notices.unshift(
        `Por segurança, removemos da sua resposta: ${redacted.found.join(', ')}. Use sempre dados fictícios ou anonimizados.`,
      );
    }

    const [submission, progress] = await prisma.$transaction([
      prisma.exerciseSubmission.create({
        data: {
          userId,
          lessonId,
          attempt: reserved.attempts,
          answer: redacted.text,
          score: result.score,
          feedback: result.feedback as object,
          source: result.source,
          model: result.model,
        },
      }),
      prisma.lessonProgress.update({
        where: { id: reserved.id },
        data: { bestScore: reserved.bestScore === null ? result.score : Math.max(reserved.bestScore, result.score) },
      }),
    ]);
    return { submission: submissionView(submission), progress: progressView(progress), reference: lesson.exercise.reference };
  },

  async complete(userId: string, lessonId: string) {
    const profile = await requireProfile(userId);
    requireLessonInTrack(profile, lessonId);
    const progress = await prisma.lessonProgress.findUnique({ where: { userId_lessonId: { userId, lessonId } } });
    if (!progress || progress.attempts === 0) throw conflict('Envie o exercício e veja o feedback antes de concluir a aula.', 'SUBMISSION_REQUIRED');
    if (progress.status !== 'COMPLETED') {
      await prisma.lessonProgress.update({ where: { id: progress.id }, data: { status: 'COMPLETED', completedAt: new Date() } });
    }

    const done = await prisma.lessonProgress.findMany({ where: { userId, status: 'COMPLETED' }, select: { lessonId: true } });
    const completed = new Set(done.map((d) => d.lessonId));
    const nextLessonId = nextPendingLesson(profile, completed, lessonId);
    const courseCompleted = nextLessonId === null;
    if (courseCompleted && !profile.completedAt) {
      await prisma.learnerProfile.update({ where: { userId }, data: { completedAt: new Date() } });
    }
    return { courseCompleted, nextLessonId };
  },
};
