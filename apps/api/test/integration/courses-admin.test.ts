import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../../src/database/prisma';
import { ADMIN, answersFor, Client, createStudent, ensureAdmin, getApp, lessonInput, PASSWORD } from './helpers';

let admin: Client;
let student: Client;
let courseId: string;
const created: string[] = [];

beforeAll(async () => {
  await ensureAdmin();
  const app = await getApp();
  admin = new Client(app);
  await admin.login(ADMIN.email, ADMIN.password);
  const s = await createStudent(admin, 'Cursos');
  student = new Client(app);
  await student.login(s.email, PASSWORD);
  await student.post('/api/learning/onboarding', { answers: answersFor('ADVANCED') });
});
afterAll(async () => {
  // Remove os cursos criados aqui para não interferir nas outras suítes.
  for (const id of created) await admin.del(`/api/admin/courses/${id}`);
  await (await getApp()).close();
});

describe('cursos na administração', () => {
  it('é restrito à administração', async () => {
    expect((await student.get('/api/admin/courses')).statusCode).toBe(403);
    expect((await student.post('/api/admin/courses', { title: 'Curso', description: 'Descrição do curso.' })).statusCode).toBe(403);
  });

  it('cria o curso como rascunho e só publica com ao menos uma aula', async () => {
    expect((await admin.post('/api/admin/courses', { title: 'X', description: 'curta' })).statusCode).toBe(400);
    const res = await admin.post('/api/admin/courses', { title: 'Entrevistas por competências', description: 'Como preparar e conduzir entrevistas com apoio de IA.' });
    expect(res.statusCode).toBe(201);
    courseId = res.json().data.id;
    created.push(courseId);
    const list = (await admin.get('/api/admin/courses')).json().data.courses;
    expect(list.find((c: { id: string }) => c.id === courseId)).toMatchObject({ published: false, lessonCount: 0, participants: 0 });

    const publish = await admin.patch(`/api/admin/courses/${courseId}`, { published: true });
    expect(publish.statusCode).toBe(400);
    expect(publish.json().error.code).toBe('COURSE_EMPTY');
  });

  it('valida a aula e gera chaves únicas para os critérios', async () => {
    const invalid = await admin.post(`/api/admin/courses/${courseId}/lessons`, lessonInput({ levels: [], explanation: 'curta' }));
    expect(invalid.statusCode).toBe(400);
    expect((await admin.post(`/api/admin/courses/${courseId}/lessons`, lessonInput({ competencies: ['inexistente'] }))).statusCode).toBe(400);
    expect((await admin.get('/api/admin/competencies')).json().data.competencies).toHaveLength(6);

    const res = await admin.post(`/api/admin/courses/${courseId}/lessons`, lessonInput({ competencies: ['recrutamento', 'prompts'] }));
    expect(res.statusCode).toBe(201);
    const { lesson } = (await admin.get(`/api/admin/lessons/${res.json().data.id}`)).json().data;
    expect(lesson.exercise.criteria.map((c: { key: string }) => c.key)).toEqual(['clareza_do_pedido', 'revisao_humana', 'clareza_do_pedido_2']);
    expect(lesson.advancedNote).toBeUndefined();
    expect(lesson.competencies).toEqual(['prompts', 'recrutamento']);

    await admin.post(`/api/admin/courses/${courseId}/lessons`, lessonInput({ title: 'Segunda aula', levels: ['ADVANCED'] }));
    const detail = (await admin.get(`/api/admin/courses/${courseId}`)).json().data;
    expect(detail.lessons.map((l: { title: string }) => l.title)).toEqual(['Triagem com apoio de IA', 'Segunda aula']);
    expect(detail.levelCounts).toEqual({ BEGINNER: 1, INTERMEDIATE: 1, ADVANCED: 2 });
  });

  it('reordena e edita as aulas', async () => {
    const ids = (await admin.get(`/api/admin/courses/${courseId}`)).json().data.lessons.map((l: { id: string }) => l.id);
    expect((await admin.post(`/api/admin/courses/${courseId}/reorder`, { lessonIds: [ids[0]] })).statusCode).toBe(400);
    expect((await admin.post(`/api/admin/courses/${courseId}/reorder`, { lessonIds: [...ids].reverse() })).statusCode).toBe(200);
    expect((await admin.get(`/api/admin/courses/${courseId}`)).json().data.lessons.map((l: { id: string }) => l.id)).toEqual([...ids].reverse());

    const edited = await admin.patch(`/api/admin/lessons/${ids[0]}`, lessonInput({ title: 'Triagem revisada', minutes: 15 }));
    expect(edited.statusCode).toBe(200);
    expect((await admin.get(`/api/admin/lessons/${ids[0]}`)).json().data.lesson).toMatchObject({ title: 'Triagem revisada', minutes: 15 });
  });

  it('publica o curso, que aparece no catálogo e usa os critérios da aula no feedback', async () => {
    expect((await admin.patch(`/api/admin/courses/${courseId}`, { published: true })).statusCode).toBe(200);
    const catalog = (await student.get('/api/learning/courses')).json().data.courses;
    const course = catalog.find((c: { id: string }) => c.id === courseId);
    expect(course).toMatchObject({ title: 'Entrevistas por competências', total: 2, status: 'NOT_STARTED' });

    const lesson = (await student.get(`/api/learning/lessons/${course.nextLessonId}`)).json().data;
    expect(lesson.lesson.exercise.challenge).toBe('Inclua uma checagem de vieses.');
    const res = await student.post(`/api/learning/lessons/${course.nextLessonId}/submissions`, {
      answer: 'Você é um assistente de RH. Organize os requisitos em uma tabela, sem decidir quem avança. A revisão é humana.',
    });
    expect(res.statusCode).toBe(201);
    expect(res.json().data.submission.feedback.criteria.map((c: { key: string }) => c.key)).toEqual(['clareza_do_pedido', 'revisao_humana', 'clareza_do_pedido_2']);
  });

  it('exclui a aula com o progresso e os envios ligados a ela', async () => {
    const { lessonId } = await prisma.exerciseSubmission.findFirstOrThrow({ where: { lesson: { courseId } } });
    expect(await prisma.lessonProgress.count({ where: { lessonId } })).toBe(1);
    expect((await admin.del(`/api/admin/lessons/${lessonId}`)).statusCode).toBe(200);
    expect(await prisma.exerciseSubmission.count({ where: { lessonId } })).toBe(0);
    expect(await prisma.lessonProgress.count({ where: { lessonId } })).toBe(0);
    expect((await admin.get(`/api/admin/courses/${courseId}`)).json().data.lessons).toHaveLength(1);
  });

  it('exclui o curso, que some do catálogo, e registra na auditoria', async () => {
    const res = await admin.del(`/api/admin/courses/${courseId}`);
    expect(res.statusCode).toBe(200);
    created.splice(created.indexOf(courseId), 1);
    expect((await admin.get(`/api/admin/courses/${courseId}`)).statusCode).toBe(404);
    const catalog = (await student.get('/api/learning/courses')).json().data.courses;
    expect(catalog.map((c: { id: string }) => c.id)).not.toContain(courseId);
    expect(await prisma.lesson.count({ where: { courseId } })).toBe(0);
    expect(await prisma.auditLog.count({ where: { action: 'course.delete', entityId: courseId } })).toBe(1);
  });
});
