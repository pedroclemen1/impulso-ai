/**
 * Seed idempotente: cria o administrador e, fora de produção, participantes de demonstração.
 * O conteúdo do curso não vai para o banco (fica em src/content).
 */
import type { Level } from '../content/types';
import { buildTrack, findLesson } from '../content/course';
import { QUESTIONS } from '../content/questionnaire';
import { isProduction } from '../config/env';
import { hashPassword } from '../modules/auth/password';
import { buildExerciseContext, weightedScore } from '../modules/ai/feedback';
import { evaluateLocally } from '../modules/ai/fallback';
import { prisma } from './prisma';

const EXAMPLE_ADMIN_PASSWORD = 'Impulso@2026';
export const DEMO_PASSWORD = 'Aluno@2026';

const DEMO_STUDENTS: { name: string; email: string; level: Level | null; completed: number }[] = [
  { name: 'Ana Moura', email: 'ana.moura@impulso.ai', level: 'BEGINNER', completed: Infinity },
  { name: 'Gabriela Teixeira', email: 'gabriela.teixeira@impulso.ai', level: 'INTERMEDIATE', completed: 4 },
  { name: 'Rafael Lima', email: 'rafael.lima@impulso.ai', level: 'ADVANCED', completed: 1 },
  { name: 'Otávio Campos', email: 'otavio.campos@impulso.ai', level: null, completed: 0 },
];

/** Respostas do questionário que resultam em cada nível (alternativas 1, 2 e 3 de cada pergunta). */
const answersFor = (level: Level) => {
  const index = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3 }[level];
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options[index].id]));
};

async function seedDemoStudent(student: (typeof DEMO_STUDENTS)[number], passwordHash: string) {
  if (await prisma.user.findUnique({ where: { email: student.email } })) return false;
  const user = await prisma.user.create({ data: { name: student.name, email: student.email, passwordHash, lastLoginAt: student.level ? new Date() : null } });
  if (!student.level) return true;

  const { track, lessonIds } = buildTrack(student.level);
  const done = lessonIds.slice(0, student.completed);
  await prisma.learnerProfile.create({
    data: {
      userId: user.id,
      jobTitle: 'Analista de Recrutamento e Seleção',
      recommendedLevel: student.level,
      level: student.level,
      questionnaire: { answers: answersFor(student.level), points: { BEGINNER: 4, INTERMEDIATE: 8, ADVANCED: 12 }[student.level] },
      track,
      lessonIds,
      completedAt: done.length === lessonIds.length ? new Date() : null,
    },
  });

  for (const lessonId of done) {
    const lesson = findLesson(lessonId)!;
    // A resposta de demonstração é a própria referência (sem marcações de bloco), avaliada pelo avaliador local, sem IA.
    const answer = lesson.exercise.reference.replace(/^~~~.*$\n?/gm, '').trim();
    const context = buildExerciseContext(lesson, student.level, 'Analista de Recrutamento e Seleção');
    const local = evaluateLocally(context, answer);
    const score = weightedScore(lesson.exercise.criteria, new Map(local.criteria.map((c) => [c.key, c.score])));
    await prisma.lessonProgress.create({ data: { userId: user.id, lessonId, status: 'COMPLETED', attempts: 1, bestScore: score, completedAt: new Date() } });
    await prisma.exerciseSubmission.create({
      data: {
        userId: user.id,
        lessonId,
        attempt: 1,
        answer,
        score,
        feedback: { ...local, notices: ['Feedback de demonstração, gerado sem IA.'] } as object,
        source: 'FALLBACK',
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

  if (demoRequested && !isProduction) {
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
