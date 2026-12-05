import { env } from '../../config/env';

/**
 * Cliente único de LLM, executado apenas no servidor.
 *
 * Usa o formato Chat Completions, aceito pela OpenAI e pela maioria dos provedores e servidores
 * locais (OpenRouter, Groq, Azure OpenAI, Ollama, vLLM...). Para trocar de provedor basta mudar
 * AI_BASE_URL, AI_MODEL e AI_API_KEY. Para um provedor com outro formato, implemente a interface
 * LlmClient em outro arquivo, sem alterar a lógica educacional.
 */

export interface LlmRequest {
  system: string;
  user: string;
}

export interface LlmResponse {
  text: string;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
}

export interface LlmClient {
  readonly model: string;
  complete(request: LlmRequest): Promise<LlmResponse>;
}

export class LlmError extends Error {
  constructor(
    message: string,
    public readonly code: 'TIMEOUT' | 'NETWORK' | 'HTTP' | 'EMPTY',
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'LlmError';
  }
}

export interface LlmConfig {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  timeoutMs: number;
  maxOutputTokens: number;
}

type FetchLike = (url: string, init: RequestInit) => Promise<Response>;

/** Parâmetros opcionais que alguns modelos recusam. Se o provedor reclamar, repetimos sem eles. */
const OPTIONAL_PARAMS = /temperature|response_format|json_object/i;

export function createLlmClient(config: LlmConfig, fetchImpl: FetchLike = fetch): LlmClient | null {
  const { apiKey, baseUrl, model } = config;
  if (!baseUrl || !model) return null;

  const url = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
  // A API oficial da OpenAI usa max_completion_tokens. Endpoints compatíveis costumam usar max_tokens.
  const tokenParam = new URL(baseUrl).hostname === 'api.openai.com' ? 'max_completion_tokens' : 'max_tokens';
  const hideKey = (text: string) => (apiKey ? text.split(apiKey).join('[CHAVE OCULTA]') : text);

  async function post(body: Record<string, unknown>) {
    let res: Response;
    try {
      res = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(config.timeoutMs),
      });
    } catch (err) {
      const name = (err as Error).name;
      if (name === 'TimeoutError' || name === 'AbortError') throw new LlmError('Tempo limite excedido ao chamar o provedor de IA.', 'TIMEOUT');
      throw new LlmError(hideKey(`Falha de rede ao chamar o provedor de IA: ${(err as Error).message}`), 'NETWORK');
    }
    if (!res.ok) {
      const detail = hideKey((await res.text().catch(() => '')).slice(0, 300));
      throw new LlmError(`Provedor de IA respondeu ${res.status}: ${detail}`, 'HTTP', res.status);
    }
    return (await res.json()) as {
      model?: string;
      choices?: { message?: { content?: string | null } }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
  }

  return {
    model,
    async complete({ system, user }) {
      const messages = [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ];
      const full = { model, messages, temperature: 0.2, response_format: { type: 'json_object' }, [tokenParam]: config.maxOutputTokens };
      let data;
      try {
        data = await post(full);
      } catch (err) {
        if (!(err instanceof LlmError && err.status === 400 && OPTIONAL_PARAMS.test(err.message))) throw err;
        // Compatibilidade: repete uma vez apenas com os parâmetros essenciais.
        data = await post({ model, messages, [tokenParam]: config.maxOutputTokens });
      }
      const text = data.choices?.[0]?.message?.content?.trim() ?? '';
      if (!text) throw new LlmError('O provedor de IA retornou uma resposta vazia.', 'EMPTY');
      return {
        text,
        model: data.model ?? model,
        inputTokens: data.usage?.prompt_tokens,
        outputTokens: data.usage?.completion_tokens,
      };
    },
  };
}

/** Cliente configurado pelas variáveis AI_*. É null quando AI_BASE_URL ou AI_MODEL não foram definidos. */
export const llm = createLlmClient({
  apiKey: env.AI_API_KEY,
  baseUrl: env.AI_BASE_URL,
  model: env.AI_MODEL,
  timeoutMs: env.AI_TIMEOUT_MS,
  maxOutputTokens: env.AI_MAX_OUTPUT_TOKENS,
});
