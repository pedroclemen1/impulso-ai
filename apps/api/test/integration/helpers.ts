import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/app';
import { QUESTIONS } from '../../src/content/questionnaire';
import { ensureDefaultCourse } from '../../src/database/default-course';
import { prisma } from '../../src/database/prisma';
import { hashPassword } from '../../src/modules/auth/password';

export const ADMIN = { email: 'admin@teste.local', password: 'Admin12345' };
export const PASSWORD = 'Aluno12345';

let appPromise: Promise<FastifyInstance> | null = null;
export const getApp = () => (appPromise ??= buildApp({ logger: false, rateLimit: false }).then(async (a) => (await a.ready(), a)));

/** Garante o administrador de testes e o curso inicial (criado como em uma instalação nova). */
export async function ensureAdmin() {
  await ensureDefaultCourse();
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

  /** IP de origem simulado (o padrão do inject é 127.0.0.1). */
  ip?: string;

  req(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: unknown, opts: { csrf?: boolean } = {}) {
    return this.app.inject({
      method,
      url,
      payload: payload as never,
      ...(this.ip ? { remoteAddress: this.ip } : {}),
      headers: {
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...(opts.csrf === false ? {} : { 'x-requested-with': 'XMLHttpRequest' }),
      },
    });
  }

  get = (url: string) => this.req('GET', url);
  post = (url: string, body: unknown = {}) => this.req('POST', url, body);
  patch = (url: string, body: unknown) => this.req('PATCH', url, body);
  del = (url: string) => this.req('DELETE', url);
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

/** Aula válida para o editor da administração. */
export const lessonInput = (overrides: Record<string, unknown> = {}) => ({
  title: 'Triagem com apoio de IA',
  topic: 'Triagem',
  objective: 'Usar a IA para organizar uma triagem inicial com revisão humana.',
  minutes: 10,
  levels: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'],
  explanation: 'A IA pode resumir requisitos e organizar informações, mas a decisão continua humana.',
  beginnerNote: 'Comece por um requisito de cada vez.',
  advancedNote: '',
  example: 'Uma analista pede à IA um quadro comparativo de requisitos de uma vaga fictícia.',
  caseStudy: 'A empresa fictícia Aurora recebeu 40 currículos para uma vaga de assistente administrativo.',
  exercise: {
    kind: 'PROMPT',
    task: 'Escreva um prompt para organizar a triagem inicial da vaga do estudo de caso.',
    beginnerSteps: ['Defina o papel da IA', 'Liste os requisitos'],
    advancedChallenge: 'Inclua uma checagem de vieses.',
    placeholder: 'Você é um assistente de RH...',
    criteria: [
      { name: 'Clareza do pedido', description: 'O prompt diz o que a IA deve entregar.', weight: 2 },
      { name: 'Revisão humana', description: 'Deixa claro que a decisão é da pessoa.', weight: 1 },
      { name: 'Clareza do pedido', description: 'Critério com nome repetido, para testar a chave.', weight: 1 },
    ],
    reference: 'Você é um assistente de RH. Organize os requisitos da vaga em uma tabela e não tome decisões.',
    keywords: ['requisitos', 'tabela', 'revisão'],
  },
  ...overrides,
});
