import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_COURSE_ID, LESSONS, trackFor } from '../../src/content/course';
import { prisma } from '../../src/database/prisma';
import { SUBMISSION_LIMIT } from '../../src/modules/learning/learning.service';
import { ADMIN, answersFor, Client, createStudent, ensureAdmin, getApp, lessonInput, PASSWORD } from './helpers';

let admin: Client;
let student: Client;
let studentId: string;

const beginnerTrack = trackFor(LESSONS, 'BEGINNER').map((l) => l.id);
const first = beginnerTrack[0];
const goodAnswer = (lessonId: string) => LESSONS.find((l) => l.id === lessonId)!.exercise.reference;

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

describe('jornada do participante', () => {
  it('exige o questionário de nivelamento antes do painel e dos cursos', async () => {
    for (const url of ['/api/learning/dashboard', '/api/learning/courses', '/api/learning/achievements']) {
      const res = await student.get(url);
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe('ONBOARDING_REQUIRED');
    }
    expect((await student.get('/api/auth/me')).json().data.user.learner).toBeNull();
  });

  it('apresenta o questionário sem pontuação e recusa respostas incompletas', async () => {
    const res = await student.get('/api/learning/onboarding');
    expect(res.statusCode).toBe(200);
    expect(res.json().data.questions).toHaveLength(4);
    expect(res.json().data.levels.map((l: { level: string }) => l.level)).toEqual(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
    expect(res.body).not.toContain('points');
    expect((await student.post('/api/learning/onboarding', { answers: {} })).statusCode).toBe(400);
  });

  it('classifica o nível e grava o perfil no banco', async () => {
    const res = await student.post('/api/learning/onboarding', { answers: answersFor('INTERMEDIATE'), jobTitle: 'Analista de RH' });
    expect(res.statusCode).toBe(201);
    expect(res.json().data).toMatchObject({ level: 'INTERMEDIATE', recommendedLevel: 'INTERMEDIATE', trackTitle: 'Trilha prática' });
    expect(await prisma.learnerProfile.findUniqueOrThrow({ where: { userId: studentId } })).toMatchObject({ level: 'INTERMEDIATE', jobTitle: 'Analista de RH' });
    expect((await student.post('/api/learning/onboarding', { answers: answersFor('BEGINNER') })).statusCode).toBe(409);
  });

  it('permite ajustar nível e cargo antes de concluir a primeira aula', async () => {
    const res = await student.patch('/api/learning/profile', { level: 'BEGINNER', jobTitle: 'Coordenadora de RH' });
    expect(res.statusCode).toBe(200);
    expect(res.json().data).toMatchObject({ level: 'BEGINNER', recommendedLevel: 'INTERMEDIATE', trackTitle: 'Trilha essencial', jobTitle: 'Coordenadora de RH' });
  });

  it('começa com todas as competências zeradas, cada uma com aulas na trilha', async () => {
    const { competencies } = (await student.get('/api/learning/competencies')).json().data;
    expect(competencies).toHaveLength(6);
    for (const c of competencies) expect(c).toMatchObject({ score: 0, completed: 0, averageScore: null });
    expect(competencies.every((c: { total: number }) => c.total > 0)).toBe(true);
  });

  it('lista no catálogo apenas cursos publicados, com a trilha do nível', async () => {
    const draft = (await admin.post('/api/admin/courses', { title: 'Rascunho de curso', description: 'Curso ainda não publicado.' })).json().data.id;
    await admin.post(`/api/admin/courses/${draft}/lessons`, lessonInput());
    const draftLesson = (await admin.get(`/api/admin/courses/${draft}`)).json().data.lessons[0].id;

    const courses = (await student.get('/api/learning/courses')).json().data.courses;
    const ids = courses.map((c: { id: string }) => c.id);
    expect(ids).toContain(DEFAULT_COURSE_ID);
    expect(ids).not.toContain(draft);
    expect(courses.find((c: { id: string }) => c.id === DEFAULT_COURSE_ID)).toMatchObject({ total: 10, completed: 0, status: 'NOT_STARTED', nextLessonId: first });
    expect((await student.get(`/api/learning/courses/${draft}`)).statusCode).toBe(404);
    expect((await student.get(`/api/learning/lessons/${draftLesson}`)).statusCode).toBe(404);

    const overview = (await student.get(`/api/learning/courses/${DEFAULT_COURSE_ID}`)).json().data;
    expect(overview.lessons.map((l: { id: string }) => l.id)).toEqual(beginnerTrack);
    expect(overview.course).toMatchObject({ completed: 0, total: 10, percent: 0, averageScore: null, nextLessonId: first });
  });

  it('entrega a aula no nível do participante, sem resposta de referência nem palavras-chave', async () => {
    const res = await student.get(`/api/learning/lessons/${first}`);
    expect(res.statusCode).toBe(200);
    const data = res.json().data;
    expect(data.course).toMatchObject({ id: DEFAULT_COURSE_ID });
    expect(data.lesson.exercise.steps.length).toBeGreaterThan(0);
    expect(data.lesson.exercise.challenge).toBeNull();
    expect(data.lesson.note.title).toBe('Para começar');
    expect(data.reference).toBeNull();
    expect(res.body).not.toContain('"keywords"');
    expect(res.body).not.toContain(goodAnswer(first).slice(0, 60));
    expect(data.progress).toMatchObject({ status: 'IN_PROGRESS', attempts: 0, limit: SUBMISSION_LIMIT, remaining: SUBMISSION_LIMIT, retryAt: null });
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
    // IA desativada nos testes: o avaliador local responde, sem aviso de contingência para o participante.
    expect(submission.source).toBeUndefined();
    expect(submission.feedback.notices.join(' ')).not.toMatch(/indisponível|simplificado/i);
    expect(submission.score).toBeGreaterThan(0);
    expect(submission.score).toBeLessThanOrEqual(100);
    expect(submission.feedback.criteria).toHaveLength(LESSONS[0].exercise.criteria.length);
    expect(submission.feedback.notices.join(' ')).toMatch(/removemos/i);
    expect(submission.answer).not.toMatch(/ana\.silva|123\.456/);
    expect(progress).toMatchObject({ attempts: 1, bestScore: submission.score, remaining: SUBMISSION_LIMIT - 1 });
    expect(reference).toBe(goodAnswer(first));

    const stored = await prisma.exerciseSubmission.findFirstOrThrow({ where: { userId: studentId, lessonId: first } });
    expect(stored.answer).not.toMatch(/ana\.silva|123\.456/);
    expect(stored.source).toBe('FALLBACK');
    expect(stored.ipHash).toMatch(/^[a-f0-9]{64}$/);
    const lesson = (await student.get(`/api/learning/lessons/${first}`)).json().data;
    expect(lesson.latest.attempt).toBe(1);
    expect(lesson.reference).toBe(goodAnswer(first));
  });

  it(`limita a ${SUBMISSION_LIMIT} envios por aula a cada hora, por pessoa e por IP`, async () => {
    for (let i = 2; i <= SUBMISSION_LIMIT; i++) {
      expect((await student.post(`/api/learning/lessons/${first}/submissions`, { answer: `Versão ${i}. ${goodAnswer(first)}` })).statusCode).toBe(201);
    }
    const over = await student.post(`/api/learning/lessons/${first}/submissions`, { answer: goodAnswer(first) });
    expect(over.statusCode).toBe(429);
    expect(over.json().error.code).toBe('SUBMISSION_COOLDOWN');
    expect(over.json().error.message).toMatch(/a partir das \d{2}:\d{2}/);
    const blocked = (await student.get(`/api/learning/lessons/${first}`)).json().data.progress;
    expect(blocked).toMatchObject({ attempts: SUBMISSION_LIMIT, remaining: 0 });
    expect(new Date(blocked.retryAt).getTime()).toBeGreaterThan(Date.now() + 50 * 60_000);

    // Outra pessoa no mesmo IP também está bloqueada nesta aula. Em outro IP, envia normalmente.
    const other = await createStudent(admin, 'Mesmo IP');
    const sameIp = new Client(await getApp());
    await sameIp.login(other.email, PASSWORD);
    await sameIp.post('/api/learning/onboarding', { answers: answersFor('BEGINNER') });
    expect((await sameIp.post(`/api/learning/lessons/${first}/submissions`, { answer: goodAnswer(first) })).statusCode).toBe(429);
    sameIp.ip = '10.0.0.8';
    expect((await sameIp.post(`/api/learning/lessons/${first}/submissions`, { answer: goodAnswer(first) })).statusCode).toBe(201);
    // A mesma pessoa continua bloqueada mesmo trocando de IP.
    student.ip = '10.0.0.9';
    expect((await student.post(`/api/learning/lessons/${first}/submissions`, { answer: goodAnswer(first) })).statusCode).toBe(429);
    student.ip = undefined;

    // Passada a janela, os envios voltam a ser liberados (simulado recuando a data dos envios).
    const own = await prisma.exerciseSubmission.findMany({ where: { userId: studentId, lessonId: first } });
    await prisma.$transaction(own.map((s) => prisma.exerciseSubmission.update({ where: { id: s.id }, data: { createdAt: new Date(s.createdAt.getTime() - 61 * 60_000) } })));
    await prisma.exerciseSubmission.deleteMany({ where: { userId: other.id } });
    expect((await student.get(`/api/learning/lessons/${first}`)).json().data.progress).toMatchObject({ remaining: SUBMISSION_LIMIT, retryAt: null });
    await prisma.$transaction(own.map((s) => prisma.exerciseSubmission.update({ where: { id: s.id }, data: { createdAt: s.createdAt } })));
    expect(await prisma.lessonProgress.findUniqueOrThrow({ where: { userId_lessonId: { userId: studentId, lessonId: first } } })).toMatchObject({ attempts: SUBMISSION_LIMIT });
  });

  it('conclui a aula, indica a próxima e trava a troca de nível', async () => {
    const res = await student.post(`/api/learning/lessons/${first}/complete`);
    expect(res.json().data).toEqual({ courseId: DEFAULT_COURSE_ID, courseCompleted: false, nextLessonId: beginnerTrack[1] });
    const locked = await student.patch('/api/learning/profile', { level: 'ADVANCED' });
    expect(locked.statusCode).toBe(409);
    expect(locked.json().error.code).toBe('LEVEL_LOCKED');
    // O cargo continua editável.
    expect((await student.patch('/api/learning/profile', { jobTitle: 'Gerente de RH' })).statusCode).toBe(200);
  });

  it('registra a conclusão do curso ao terminar todas as aulas da trilha', async () => {
    let last;
    for (const lessonId of beginnerTrack.slice(1)) {
      expect((await student.post(`/api/learning/lessons/${lessonId}/submissions`, { answer: goodAnswer(lessonId) })).statusCode).toBe(201);
      last = (await student.post(`/api/learning/lessons/${lessonId}/complete`)).json().data;
    }
    expect(last).toEqual({ courseId: DEFAULT_COURSE_ID, courseCompleted: true, nextLessonId: null });
    const { course } = (await student.get(`/api/learning/courses/${DEFAULT_COURSE_ID}`)).json().data;
    expect(course).toMatchObject({ completed: 10, total: 10, percent: 100, status: 'COMPLETED', nextLessonId: null });
    expect(course.completedAt).toBeTruthy();
  });

  it('monta o painel com indicadores, atividade do dia, conquistas e últimos feedbacks', async () => {
    const data = (await student.get('/api/learning/dashboard')).json().data;
    const submissions = SUBMISSION_LIMIT + beginnerTrack.length - 1;
    expect(data.stats).toMatchObject({ completedLessons: 10, submissions, currentStreak: 1, longestStreak: 1, activeDays: 1 });
    expect(data.activity.total).toBe(submissions);
    expect(data.activity.days).toEqual([{ date: data.activity.today, count: submissions }]);
    expect(data.courses).toHaveLength(1);
    expect(data.continue).toBeNull();
    expect(data.recentFeedback).toHaveLength(5);
    expect(data.recentFeedback[0]).toMatchObject({ courseId: DEFAULT_COURSE_ID, lessonId: beginnerTrack.at(-1) });
    expect(data.achievements.earned).toBeGreaterThanOrEqual(6);
    expect(data.achievements.recent).toHaveLength(3);
  });

  it('atualiza as competências conforme as aulas concluídas', async () => {
    const { competencies } = (await student.get('/api/learning/competencies')).json().data;
    for (const c of competencies) {
      expect(c.completed).toBe(c.total);
      expect(c.score).toBeGreaterThan(0);
      expect(c.score).toBe(c.averageScore);
    }
    const lesson = (await student.get(`/api/learning/lessons/${first}`)).json().data.lesson;
    expect(lesson.competencies).toEqual([{ key: 'fundamentos', name: 'Fundamentos de IA' }]);
  });

  it('calcula as conquistas com progresso e data', async () => {
    const { achievements } = (await student.get('/api/learning/achievements')).json().data;
    const byId = Object.fromEntries(achievements.map((a: { id: string }) => [a.id, a]));
    for (const id of ['nivelamento', 'primeiro-envio', 'primeira-aula', 'cinco-aulas', 'dez-aulas', 'curso-concluido']) {
      expect(byId[id]).toMatchObject({ earned: true });
      expect(byId[id].earnedAt).toBeTruthy();
    }
    expect(byId['sequencia-3']).toMatchObject({ earned: false, progress: { current: 1, target: 3 } });
    expect(byId['explorador']).toMatchObject({ earned: false, progress: { current: 1, target: 2 } });
  });

  it('mostra ao administrador a visão completa da pessoa', async () => {
    const list = (await admin.get('/api/admin/participants')).json().data.participants;
    expect(list.find((p: { id: string }) => p.id === studentId)).toMatchObject({
      level: 'BEGINNER',
      status: 'COMPLETED',
      completedLessons: 10,
      startedCourses: 1,
      completedCourses: 1,
    });

    const detail = (await admin.get(`/api/admin/participants/${studentId}`)).json().data;
    expect(detail.profile).toMatchObject({ level: 'BEGINNER', recommendedLevel: 'INTERMEDIATE', jobTitle: 'Gerente de RH' });
    expect(detail.profile.questionnaire.answers).toHaveLength(4);
    expect(detail.profile.questionnaire.answers.every((a: { answer: string | null }) => a.answer)).toBe(true);
    expect(detail.stats).toMatchObject({ completedLessons: 10 });
    expect(detail.activity.total).toBe(SUBMISSION_LIMIT + beginnerTrack.length - 1);
    expect(detail.achievements.length).toBeGreaterThan(5);
    expect(detail.competencies).toHaveLength(6);
    expect(detail.competencies[0]).toMatchObject({ key: 'fundamentos', name: 'Fundamentos de IA' });
    expect(detail.courses).toHaveLength(1);
    const [lesson] = detail.courses[0].lessons;
    expect(lesson).toMatchObject({ id: first, status: 'COMPLETED', attempts: SUBMISSION_LIMIT });
    expect(lesson.submissions).toHaveLength(SUBMISSION_LIMIT);
    expect(lesson.submissions[0]).toMatchObject({ attempt: 1, source: 'FALLBACK' });
    expect(lesson.submissions[0].answer).toBeTruthy();
    expect(lesson.submissions[0].feedback.criteria.length).toBeGreaterThan(0);
  });
});
