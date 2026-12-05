/**
 * Seed idempotente: cria o administrador, o curso inicial (só em instalação nova) e, fora de produção,
 * participantes de demonstração com atividade distribuída nos últimos dias.
 */
import type { Level } from '../content/types';
import { DEFAULT_COURSE_ID, trackFor } from '../content/course';
import { QUESTIONS } from '../content/questionnaire';
import { isProduction } from '../config/env';
import { hashPassword } from '../modules/auth/password';
import { buildExerciseContext, weightedScore } from '../modules/ai/feedback';
import { evaluateLocally } from '../modules/ai/fallback';
import { toLesson } from '../modules/courses/lesson';
import { ensureDefaultCourse } from './default-course';
import { prisma } from './prisma';

const EXAMPLE_ADMIN_PASSWORD = 'Impulso@2026';
export const DEMO_PASSWORD = 'Aluno@2026';
const JOB_TITLE = 'Analista de Recrutamento e Seleção';
const DAY = 24 * 60 * 60 * 1000;

/** `daysAgo`: em quantos dias atrás cada aula foi feita (uma entrada por aula concluída). */
const DEMO_STUDENTS: { name: string; email: string; level: Level | null; daysAgo: number[] }[] = [
  { name: 'Ana Moura', email: 'ana.moura@impulso.ai', level: 'BEGINNER', daysAgo: [60, 52, 45, 38, 30, 21, 14, 9, 5, 2] },
  { name: 'Gabriela Teixeira', email: 'gabriela.teixeira@impulso.ai', level: 'INTERMEDIATE', daysAgo: [3, 2, 1, 0] },
  { name: 'Rafael Lima', email: 'rafael.lima@impulso.ai', level: 'ADVANCED', daysAgo: [0] },
  { name: 'Otávio Campos', email: 'otavio.campos@impulso.ai', level: null, daysAgo: [] },
];

/** Respostas do questionário que resultam em cada nível (alternativas 1, 2 e 3 de cada pergunta). */
const answersFor = (level: Level) => {
  const index = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3 }[level];
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options[index].id]));
};

async function seedDemoStudent(student: (typeof DEMO_STUDENTS)[number], passwordHash: string) {
  if (await prisma.user.findUnique({ where: { email: student.email } })) return false;
  const now = Date.now();
  const firstDay = student.daysAgo[0] ?? 0;
  const user = await prisma.user.create({
    data: { name: student.name, email: student.email, passwordHash, lastLoginAt: student.level ? new Date() : null, createdAt: new Date(now - (firstDay + 1) * DAY) },
  });
  if (!student.level) return true;

  await prisma.learnerProfile.create({
    data: {
      userId: user.id,
      jobTitle: JOB_TITLE,
      recommendedLevel: student.level,
      level: student.level,
      questionnaire: { answers: answersFor(student.level), points: { BEGINNER: 4, INTERMEDIATE: 8, ADVANCED: 12 }[student.level] },
      startedAt: new Date(now - (firstDay + 1) * DAY),
    },
  });

  const lessons = await prisma.lesson.findMany({ where: { courseId: DEFAULT_COURSE_ID }, orderBy: { position: 'asc' } });
  const done = trackFor(lessons, student.level).slice(0, student.daysAgo.length);
  for (const [i, row] of done.entries()) {
    const lesson = toLesson(row);
    const at = new Date(now - student.daysAgo[i] * DAY);
    // A resposta de demonstração é a própria referência (sem marcações de bloco), avaliada pelo avaliador local, sem IA.
    const answer = lesson.exercise.reference.replace(/^~~~.*$\n?/gm, '').trim();
    const local = evaluateLocally(buildExerciseContext(lesson, student.level, JOB_TITLE), answer);
    const score = weightedScore(lesson.exercise.criteria, new Map(local.criteria.map((c) => [c.key, c.score])));
    await prisma.lessonProgress.create({
      data: { userId: user.id, lessonId: lesson.id, status: 'COMPLETED', attempts: 1, bestScore: score, startedAt: at, completedAt: at },
    });
    await prisma.exerciseSubmission.create({
      data: {
        userId: user.id,
        lessonId: lesson.id,
        attempt: 1,
        answer,
        score,
        feedback: { ...local, notices: [] } as object,
        source: 'FALLBACK',
        createdAt: at,
      },
    });
  }
  return true;
}

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? 'admin@impulso.ai').trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? EXAMPLE_ADMIN_PASSWORD;
  const demoRequested = process.env.SEED_DEMO_DATA === 'true';
  if (demoRequested && isProduction) console.warn('SEED_DEMO_DATA é ignorado em produção.');

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    if (isProduction && (adminPassword === EXAMPLE_ADMIN_PASSWORD || adminPassword.length < 12)) {
      throw new Error('Em produção, defina SEED_ADMIN_PASSWORD com uma senha forte (12 caracteres ou mais, diferente do exemplo).');
    }
    await prisma.user.create({ data: { name: 'Administração', email: adminEmail, role: 'ADMIN', passwordHash: await hashPassword(adminPassword) } });
    console.log(`Administrador criado: ${adminEmail}`);
  } else {
    console.log(`Administrador já existe: ${adminEmail}`);
  }

  if (await ensureDefaultCourse()) console.log('Curso inicial criado e publicado.');

  if (demoRequested && !isProduction) {
    if (!(await prisma.course.findUnique({ where: { id: DEFAULT_COURSE_ID } }))) {
      console.warn('O curso inicial foi excluído. Participantes de demonstração não foram criados.');
      return;
    }
    const hash = await hashPassword(DEMO_PASSWORD);
    for (const student of DEMO_STUDENTS) {
      if (await seedDemoStudent(student, hash)) console.log(`Participante de demonstração: ${student.email}`);
    }
    console.log(`Senha dos participantes de demonstração: ${DEMO_PASSWORD}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
