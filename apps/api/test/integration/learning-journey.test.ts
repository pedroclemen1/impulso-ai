import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildTrack, findLesson } from '../../src/content/course';
import { prisma } from '../../src/database/prisma';
import { MAX_ATTEMPTS } from '../../src/modules/learning/learning.service';
import { ADMIN, answersFor, Client, createStudent, ensureAdmin, getApp, PASSWORD } from './helpers';

let admin: Client;
let student: Client;
let studentId: string;

const beginnerTrack = buildTrack('BEGINNER').lessonIds;
const first = beginnerTrack[0];

beforeAll(async () => {
  await ensureAdmin();
  const app = await getApp();
  admin = new Client(app);
  await admin.login(ADMIN.email, ADMIN.password);
  const s = await createStudent(admin, 'Jornada');
  studentId = s.id;
  student = new Client(app);
  await student.login(s.email, PASSWORD);
});
afterAll(async () => {
  await (await getApp()).close();
});

const goodAnswer = (lessonId: string) => findLesson(lessonId)!.exercise.reference;

describe('jornada do participante', () => {
  it('exige o questionário inicial antes do curso', async () => {
    const res = await student.get('/api/learning/course');
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('ONBOARDING_REQUIRED');
    expect((await student.get('/api/auth/me')).json().data.user.learner).toBeNull();
  });

  it('apresenta o questionário sem pontuação e recusa respostas incompletas', async () => {
    const res = await student.get('/api/learning/onboarding');
    expect(res.statusCode).toBe(200);
    expect(res.json().data.questions).toHaveLength(4);
    expect(res.body).not.toContain('points');
    expect(res.json().data.tracks.map((t: { lessonCount: number }) => t.lessonCount)).toEqual([10, 10, 9]);
    expect((await student.post('/api/learning/onboarding', { answers: {} })).statusCode).toBe(400);
  });

  it('classifica o nível e persiste nível, trilha e aulas no banco', async () => {
    const res = await student.post('/api/learning/onboarding', { answers: answersFor('INTERMEDIATE'), jobTitle: 'Analista de RH' });
    expect(res.statusCode).toBe(201);
    expect(res.json().data).toMatchObject({ level: 'INTERMEDIATE', recommendedLevel: 'INTERMEDIATE', track: 'trilha-pratica', lessonCount: 10 });
    const saved = await prisma.learnerProfile.findUniqueOrThrow({ where: { userId: studentId } });
    expect(saved).toMatchObject({ level: 'INTERMEDIATE', track: 'trilha-pratica', jobTitle: 'Analista de RH' });
    expect(saved.lessonIds).toEqual(buildTrack('INTERMEDIATE').lessonIds);
    expect((await student.post('/api/learning/onboarding', { answers: answersFor('BEGINNER') })).statusCode).toBe(409);
  });

  it('permite ajustar o nível antes de concluir a primeira aula', async () => {
    const res = await student.patch('/api/learning/profile', { level: 'BEGINNER' });
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toMatchObject({ level: 'BEGINNER', recommendedLevel: 'INTERMEDIATE', track: 'trilha-essencial' });
    expect((await prisma.learnerProfile.findUniqueOrThrow({ where: { userId: studentId } })).lessonIds).toEqual(beginnerTrack);
  });

  it('mostra a trilha com progresso zerado e a próxima aula', async () => {
    const data = (await student.get('/api/learning/course')).json().data;
    expect(data.lessons.map((l: { id: string }) => l.id)).toEqual(beginnerTrack);
    expect(data.progress).toEqual({ completed: 0, total: 10, percent: 0, averageScore: null });
    expect(data.nextLessonId).toBe(first);
  });

  it('entrega a aula no nível do participante, sem resposta de referência nem palavras-chave', async () => {
    const res = await student.get(`/api/learning/lessons/${first}`);
    expect(res.statusCode).toBe(200);
    const data = res.json().data;
    expect(data.lesson.exercise.steps.length).toBeGreaterThan(0);
    expect(data.lesson.exercise.challenge).toBeNull();
    expect(data.lesson.note.title).toBe('Para começar');
    expect(data.reference).toBeNull();
    expect(res.body).not.toContain('"keywords"');
    expect(res.body).not.toContain(goodAnswer(first).slice(0, 60));
    expect(data.progress).toMatchObject({ status: 'IN_PROGRESS', attempts: 0, maxAttempts: MAX_ATTEMPTS });
  });

  it('não entrega aulas fora da trilha', async () => {
    expect((await student.get('/api/learning/lessons/projeto-final')).statusCode).toBe(404);
    expect((await student.get('/api/learning/lessons/aula-inexistente')).statusCode).toBe(404);
    expect((await student.post('/api/learning/lessons/projeto-final/submissions', { answer: 'x'.repeat(40) })).statusCode).toBe(404);
  });

  it('exige o envio do exercício antes de concluir a aula', async () => {
    const res = await student.post(`/api/learning/lessons/${first}/complete`);
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('SUBMISSION_REQUIRED');
    expect((await student.post(`/api/learning/lessons/${first}/submissions`, { answer: 'curta' })).statusCode).toBe(400);
  });

  it('avalia o exercício com os critérios da aula e mascara dados pessoais', async () => {
    const answer = `${goodAnswer(first)}\nContato: ana.silva@empresa.com, CPF 123.456.789-09`;
    const res = await student.post(`/api/learning/lessons/${first}/submissions`, { answer });
    expect(res.statusCode).toBe(201);
    const { submission, progress, reference } = res.json().data;
    expect(submission.source).toBe('FALLBACK'); // IA desativada nos testes
    expect(submission.score).toBeGreaterThan(0);
    expect(submission.score).toBeLessThanOrEqual(100);
    expect(submission.feedback.criteria).toHaveLength(findLesson(first)!.exercise.criteria.length);
    expect(submission.feedback.notices.join(' ')).toMatch(/removemos/i);
    expect(submission.answer).not.toMatch(/ana\.silva|123\.456/);
    expect(progress).toMatchObject({ attempts: 1, bestScore: submission.score });
    expect(reference).toBe(goodAnswer(first));

    const stored = await prisma.exerciseSubmission.findFirstOrThrow({ where: { userId: studentId, lessonId: first } });
    expect(stored.answer).not.toMatch(/ana\.silva|123\.456/);
    const lesson = (await student.get(`/api/learning/lessons/${first}`)).json().data;
    expect(lesson.latest.attempt).toBe(1);
    expect(lesson.reference).toBe(goodAnswer(first));
  });

  it(`limita a ${MAX_ATTEMPTS} envios por aula`, async () => {
    for (let i = 2; i <= MAX_ATTEMPTS; i++) {
      expect((await student.post(`/api/learning/lessons/${first}/submissions`, { answer: `Versão ${i}. ${goodAnswer(first)}` })).statusCode).toBe(201);
    }
    const over = await student.post(`/api/learning/lessons/${first}/submissions`, { answer: goodAnswer(first) });
    expect(over.statusCode).toBe(409);
    expect(over.json().error.code).toBe('ATTEMPTS_EXCEEDED');
    const progress = await prisma.lessonProgress.findUniqueOrThrow({ where: { userId_lessonId: { userId: studentId, lessonId: first } } });
    expect(progress.attempts).toBe(MAX_ATTEMPTS);
  });

  it('conclui a aula, indica a próxima e trava a troca de nível', async () => {
    const res = await student.post(`/api/learning/lessons/${first}/complete`);
    expect(res.json().data).toEqual({ courseCompleted: false, nextLessonId: beginnerTrack[1] });
    const locked = await student.patch('/api/learning/profile', { level: 'ADVANCED' });
    expect(locked.statusCode).toBe(409);
    expect(locked.json().error.code).toBe('LEVEL_LOCKED');
  });

  it('registra a conclusão do curso ao terminar todas as aulas da trilha', async () => {
    let last;
    for (const lessonId of beginnerTrack.slice(1)) {
      expect((await student.post(`/api/learning/lessons/${lessonId}/submissions`, { answer: goodAnswer(lessonId) })).statusCode).toBe(201);
      last = (await student.post(`/api/learning/lessons/${lessonId}/complete`)).json().data;
    }
    expect(last).toEqual({ courseCompleted: true, nextLessonId: null });
    const course = (await student.get('/api/learning/course')).json().data;
    expect(course.progress).toMatchObject({ completed: 10, total: 10, percent: 100 });
    expect(course.profile.completedAt).toBeTruthy();
    expect(course.nextLessonId).toBeNull();
    expect((await student.get('/api/auth/me')).json().data.user.learner.completedAt).toBeTruthy();
  });

  it('mostra ao administrador o nível, a trilha e o progresso do participante', async () => {
    const list = (await admin.get('/api/admin/participants')).json().data.participants;
    expect(list.find((p: { id: string }) => p.id === studentId)).toMatchObject({ level: 'BEGINNER', status: 'COMPLETED', completedLessons: 10, totalLessons: 10, percent: 100 });
    const detail = (await admin.get(`/api/admin/participants/${studentId}`)).json().data;
    expect(detail.profile).toMatchObject({ level: 'BEGINNER', recommendedLevel: 'INTERMEDIATE', trackTitle: 'Trilha essencial' });
    expect(detail.lessons).toHaveLength(10);
    expect(detail.lessons[0]).toMatchObject({ id: first, status: 'COMPLETED', attempts: MAX_ATTEMPTS });
    expect(detail.lessons[0].lastFeedback.summary).toBeTruthy();
  });
});
