import { describe, expect, it } from 'vitest';
import { createLlmClient, LlmError } from '../../src/modules/ai/llm.client';

const SECRET = 'sk-teste-secreto-123';
const config = { apiKey: SECRET, baseUrl: 'https://llm.exemplo.com/v1/', model: 'modelo-x', timeoutMs: 1000, maxOutputTokens: 900 };

type Call = { url: string; init: RequestInit };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const completion = (content: string) => json({ model: 'modelo-x-2026', choices: [{ message: { content } }], usage: { prompt_tokens: 10, completion_tokens: 5 } });

function fakeFetch(...responses: (Response | Error)[]) {
  const calls: Call[] = [];
  const fn = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const r = responses[Math.min(calls.length - 1, responses.length - 1)];
    if (r instanceof Error) throw r;
    return r;
  };
  return { fn, calls, body: (i: number) => JSON.parse(String(calls[i].init.body)) };
}

describe('cliente de LLM', () => {
  it('não é criado sem AI_BASE_URL ou AI_MODEL', () => {
    expect(createLlmClient({ ...config, baseUrl: undefined })).toBeNull();
    expect(createLlmClient({ ...config, model: undefined })).toBeNull();
  });

  it('envia uma requisição Chat Completions com a chave apenas no cabeçalho', async () => {
    const f = fakeFetch(completion('{"ok":true}'));
    const client = createLlmClient(config, f.fn)!;
    const res = await client.complete({ system: 'regras', user: 'pergunta' });
    expect(res).toEqual({ text: '{"ok":true}', model: 'modelo-x-2026', inputTokens: 10, outputTokens: 5 });
    expect(f.calls[0].url).toBe('https://llm.exemplo.com/v1/chat/completions');
    expect((f.calls[0].init.headers as Record<string, string>).authorization).toBe(`Bearer ${SECRET}`);
    const body = f.body(0);
    expect(body).toMatchObject({ model: 'modelo-x', max_tokens: 900, response_format: { type: 'json_object' } });
    expect(body.messages).toEqual([
      { role: 'system', content: 'regras' },
      { role: 'user', content: 'pergunta' },
    ]);
    expect(String(f.calls[0].init.body)).not.toContain(SECRET);
  });

  it('usa max_completion_tokens na API oficial da OpenAI', async () => {
    const f = fakeFetch(completion('{}'));
    await createLlmClient({ ...config, baseUrl: 'https://api.openai.com/v1' }, f.fn)!.complete({ system: 's', user: 'u' });
    expect(f.body(0)).toHaveProperty('max_completion_tokens', 900);
    expect(f.body(0)).not.toHaveProperty('max_tokens');
  });

  it('repete sem parâmetros opcionais quando o modelo os recusa', async () => {
    const f = fakeFetch(json({ error: { message: "Unsupported parameter: 'temperature'" } }, 400), completion('{}'));
    await createLlmClient(config, f.fn)!.complete({ system: 's', user: 'u' });
    expect(f.calls).toHaveLength(2);
    expect(f.body(1)).not.toHaveProperty('temperature');
    expect(f.body(1)).not.toHaveProperty('response_format');
  });

  it('nunca expõe a chave em mensagens de erro', async () => {
    const f = fakeFetch(json({ error: `Invalid key ${SECRET}` }, 401));
    const err = await createLlmClient(config, f.fn)!.complete({ system: 's', user: 'u' }).catch((e) => e);
    expect(err).toBeInstanceOf(LlmError);
    expect(err.status).toBe(401);
    expect(err.message).not.toContain(SECRET);
  });

  it('traduz tempo limite e respostas vazias em erros tratáveis', async () => {
    const timeout = Object.assign(new Error('timeout'), { name: 'TimeoutError' });
    await expect(createLlmClient(config, fakeFetch(timeout).fn)!.complete({ system: 's', user: 'u' })).rejects.toMatchObject({ code: 'TIMEOUT' });
    await expect(createLlmClient(config, fakeFetch(completion('')).fn)!.complete({ system: 's', user: 'u' })).rejects.toMatchObject({ code: 'EMPTY' });
  });
});
