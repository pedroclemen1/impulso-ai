import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../../src/database/prisma';
import { ADMIN, Client, createStudent, ensureAdmin, getApp, PASSWORD } from './helpers';

let admin: Client;

beforeAll(async () => {
  await ensureAdmin();
  admin = new Client(await getApp());
  await admin.login(ADMIN.email, ADMIN.password);
});
afterAll(async () => {
  await (await getApp()).close();
});

describe('autenticação', () => {
  it('recusa credenciais inválidas sem revelar se o e-mail existe', async () => {
    const c = new Client(await getApp());
    const wrong = await c.login(ADMIN.email, 'senha-errada');
    const unknown = await c.login('ninguem@teste.local', 'senha-errada');
    expect(wrong.statusCode).toBe(401);
    expect(unknown.json().error.message).toBe(wrong.json().error.message);
  });

  it('cria sessão em cookie HttpOnly e não expõe dados sensíveis', async () => {
    const c = new Client(await getApp());
    const res = await c.login(ADMIN.email, ADMIN.password);
    expect(res.statusCode).toBe(200);
    expect(String(res.headers['set-cookie'])).toMatch(/HttpOnly/i);
    const me = await c.get('/api/auth/me');
    expect(me.json().data.user).toMatchObject({ email: ADMIN.email, role: 'ADMIN' });
    expect(me.body).not.toMatch(/passwordHash|AI_API_KEY/);
  });

  it('cadastro cria conta de participante, inicia a sessão e leva ao questionário', async () => {
    const c = new Client(await getApp());
    const email = `cadastro.${Date.now()}@teste.local`;
    // Um campo "role" enviado pelo cliente é ignorado: o cadastro aberto sempre cria participante.
    const res = await c.post('/api/auth/register', { name: 'Pessoa Cadastrada', email: email.toUpperCase(), password: PASSWORD, role: 'ADMIN' });
    expect(res.statusCode).toBe(201);
    expect(String(res.headers['set-cookie'])).toMatch(/HttpOnly/i);
    expect(res.json().data.user).toMatchObject({ email, role: 'STUDENT', learner: null });
    expect(res.body).not.toMatch(/passwordHash/);

    c.cookie = String(res.headers['set-cookie']).split(';')[0];
    expect((await c.get('/api/learning/onboarding')).statusCode).toBe(200);
    expect((await c.get('/api/admin/participants')).statusCode).toBe(403);

    const again = await new Client(await getApp()).post('/api/auth/register', { name: 'Outra Pessoa', email, password: PASSWORD });
    expect(again.statusCode).toBe(400);
    expect(again.json().error.code).toBe('EMAIL_IN_USE');
  });

  it('cadastro valida nome, e-mail e força da senha', async () => {
    const c = new Client(await getApp());
    const email = `fraca.${Date.now()}@teste.local`;
    expect((await c.post('/api/auth/register', { name: 'Pessoa', email, password: 'curta1' })).statusCode).toBe(400);
    expect((await c.post('/api/auth/register', { name: 'Pessoa', email, password: 'somenteletras' })).statusCode).toBe(400);
    expect((await c.post('/api/auth/register', { name: 'P', email, password: PASSWORD })).statusCode).toBe(400);
    expect((await c.post('/api/auth/register', { name: 'Pessoa', email: 'invalido', password: PASSWORD })).statusCode).toBe(400);
    expect(await prisma.user.count({ where: { email } })).toBe(0);
  });

  it('exige o cabeçalho anti-CSRF em requisições que alteram estado', async () => {
    const c = new Client(await getApp());
    const res = await c.req('POST', '/api/auth/login', { email: ADMIN.email, password: ADMIN.password }, { csrf: false });
    expect(res.statusCode).toBe(403);
  });

  it('encerra a sessão no logout', async () => {
    const c = new Client(await getApp());
    await c.login(ADMIN.email, ADMIN.password);
    await c.post('/api/auth/logout');
    expect((await c.get('/api/auth/me')).statusCode).toBe(401);
  });

  it('troca a própria senha validando a senha atual', async () => {
    const s = await createStudent(admin, 'Senha');
    const c = new Client(await getApp());
    await c.login(s.email, PASSWORD);
    expect((await c.post('/api/auth/change-password', { currentPassword: 'errada', newPassword: 'NovaSenha123' })).statusCode).toBe(400);
    expect((await c.post('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: 'curta' })).statusCode).toBe(400);
    const oldCookie = c.cookie;
    const changed = await c.post('/api/auth/change-password', { currentPassword: PASSWORD, newPassword: 'NovaSenha123' });
    expect(changed.statusCode).toBe(200);
    // A sessão antiga é encerrada e uma nova é emitida para o dispositivo atual.
    c.cookie = String(changed.headers['set-cookie']).split(';')[0];
    expect((await c.get('/api/auth/me')).statusCode).toBe(200);
    const stale = new Client(await getApp());
    stale.cookie = oldCookie;
    expect((await stale.get('/api/auth/me')).statusCode).toBe(401);
    expect((await new Client(await getApp()).login(s.email, 'NovaSenha123')).statusCode).toBe(200);
  });
});

describe('administração de participantes', () => {
  it('cadastra participantes e impede e-mail duplicado ou senha fraca', async () => {
    const s = await createStudent(admin, 'Cadastro');
    const dup = await admin.post('/api/admin/participants', { name: 'Outra pessoa', email: s.email, password: PASSWORD });
    expect(dup.statusCode).toBe(400);
    expect(dup.json().error.code).toBe('EMAIL_IN_USE');
    const weak = await admin.post('/api/admin/participants', { name: 'Fraca', email: 'fraca@teste.local', password: '12345678' });
    expect(weak.statusCode).toBe(400);
    expect(await prisma.auditLog.count({ where: { action: 'user.create', entityId: s.id } })).toBe(1);
  });

  it('lista participantes com situação e busca', async () => {
    const s = await createStudent(admin, 'Listagem');
    const res = await admin.get(`/api/admin/participants?search=${encodeURIComponent(s.email)}`);
    expect(res.statusCode).toBe(200);
    const { participants, summary } = res.json().data;
    expect(participants).toHaveLength(1);
    expect(participants[0]).toMatchObject({ id: s.id, role: 'STUDENT', status: 'NOT_STARTED', level: null, completedLessons: 0, startedCourses: 0 });
    expect(summary.students).toBeGreaterThanOrEqual(1);
  });

  it('desativa o acesso e encerra as sessões abertas', async () => {
    const s = await createStudent(admin, 'Desativado');
    const c = new Client(await getApp());
    await c.login(s.email, PASSWORD);
    expect((await admin.patch(`/api/admin/participants/${s.id}`, { active: false })).statusCode).toBe(200);
    expect((await c.get('/api/auth/me')).statusCode).toBe(401);
    expect((await new Client(await getApp()).login(s.email, PASSWORD)).statusCode).toBe(401);
  });

  it('não permite que o administrador desative a si mesmo', async () => {
    const me = (await admin.get('/api/auth/me')).json().data.user;
    expect((await admin.patch(`/api/admin/participants/${me.id}`, { active: false })).statusCode).toBe(400);
  });

  it('bloqueia participantes nas rotas administrativas e administradores nas rotas do curso', async () => {
    const s = await createStudent(admin, 'Bloqueio');
    const c = new Client(await getApp());
    await c.login(s.email, PASSWORD);
    expect((await c.get('/api/admin/participants')).statusCode).toBe(403);
    expect((await c.get(`/api/admin/participants/${s.id}`)).statusCode).toBe(403);
    expect((await c.get('/api/admin/courses')).statusCode).toBe(403);
    expect((await admin.get('/api/learning/dashboard')).statusCode).toBe(403);
    expect((await admin.get('/api/learning/courses')).statusCode).toBe(403);
    expect((await new Client(await getApp()).get('/api/learning/dashboard')).statusCode).toBe(401);
  });
});
