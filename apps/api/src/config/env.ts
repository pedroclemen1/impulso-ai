import { z } from 'zod';

/** Trata strings vazias (comuns em arquivos .env) como variável não definida. */
const blank = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);
const optionalString = z.preprocess(blank, z.string().trim().optional());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3333),
  HOST: z.string().default('0.0.0.0'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatório'),
  /** Origens permitidas para CORS e CSRF, separadas por vírgula. */
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  SESSION_TTL_HOURS: z.coerce.number().positive().default(12),
  SESSION_IDLE_MINUTES: z.coerce.number().positive().default(120),
  /** Se não definido, cookies são Secure apenas em produção. */
  COOKIE_SECURE: z.preprocess(blank, z.enum(['true', 'false']).optional()),
  /** Pasta do frontend compilado, servida pela API em produção. */
  SERVE_WEB_DIST: optionalString,
  LOG_LEVEL: z.string().default('info'),

  // Provedor de LLM (qualquer API compatível com Chat Completions). Usado apenas no servidor.
  AI_API_KEY: optionalString,
  AI_BASE_URL: z.preprocess(blank, z.string().url('AI_BASE_URL deve ser uma URL').optional()),
  AI_MODEL: optionalString,
  AI_TIMEOUT_MS: z.preprocess(blank, z.coerce.number().int().min(1000).max(120_000).default(30_000)),
  AI_MAX_OUTPUT_TOKENS: z.preprocess(blank, z.coerce.number().int().min(200).max(8000).default(1500)),

  // Controle de custo: envios por aula dentro da janela, contados por IP e por pessoa.
  SUBMISSION_LIMIT: z.preprocess(blank, z.coerce.number().int().min(1).max(100).default(5)),
  SUBMISSION_WINDOW_MINUTES: z.preprocess(blank, z.coerce.number().int().min(1).max(1440).default(60)),
  /** Tempo mínimo da correção (com ou sem IA), para a resposta ter sempre o mesmo ritmo. */
  FEEDBACK_MIN_DELAY_MS: z.preprocess(blank, z.coerce.number().int().min(0).max(20_000).default(4000)),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}`);
  }
  return parsed.data;
}

export const env = loadEnv();
export const isProduction = env.NODE_ENV === 'production';
export const cookieSecure = env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : isProduction;
export const allowedOrigins = env.WEB_ORIGIN.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
