import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app';
import { QUESTIONS } from '../../src/content/questionnaire';
import { prisma } from '../../src/database/prisma';
import { hashPassword } from '../../src/modules/auth/password';

export const ADMIN = { email: 'admin@teste.local', password: 'Admin12345' };
export const PASSWORD = 'Aluno12345';

let appPromise: Promise<FastifyInstance> | null = null;
export const getApp = () => (appPromise ??= buildApp({ logger: false, rateLimit: false }).then(async (a) => (await a.ready(), a)));

export async function ensureAdmin() {
  return prisma.user.upsert({
    where: { email: ADMIN.email },
    create: { email: ADMIN.email, name: 'Admin Teste', role: 'ADMIN', passwordHash: await hashPassword(ADMIN.password) },
    update: {},
  });
}

/** Cliente HTTP de teste que guarda o cookie de sessão e envia o cabeçalho anti-CSRF. */
export class Client {
  cookie = '';
  constructor(private app: FastifyInstance) {}

  async login(email: string, password: string) {
    const res = await this.req('POST', '/api/auth/login', { email, password });
    const set = res.headers['set-cookie'];
    this.cookie = (Array.isArray(set) ? set[0] : String(set ?? '')).split(';')[0];
    return res;
  }

  req(method: 'GET' | 'POST' | 'PATCH', url: string, payload?: unknown, opts: { csrf?: boolean } = {}) {
    return this.app.inject({
      method,
      url,
      payload: payload as never,
      headers: {
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...(opts.csrf === false ? {} : { 'x-requested-with': 'XMLHttpRequest' }),
      },
    });
  }

  get = (url: string) => this.req('GET', url);
  post = (url: string, body: unknown = {}) => this.req('POST', url, body);
  patch = (url: string, body: unknown) => this.req('PATCH', url, body);
}

let seq = 0;
export async function createStudent(admin: Client, name = 'Participante') {
  seq++;
  const email = `participante${seq}.${Date.now()}@teste.local`;
  const res = await admin.post('/api/admin/participants', { name: `${name} ${seq}`, email, password: PASSWORD });
  if (res.statusCode !== 201) throw new Error(res.body);
  return { id: res.json().data.id as string, email };
}

/** Respostas do questionário que resultam no nível desejado. */
export const answersFor = (level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED') => {
  const index = { BEGINNER: 1, INTERMEDIATE: 2, ADVANCED: 3 }[level];
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options[index].id]));
};
