/** Minúsculas e sem acentos, para comparações tolerantes. */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const SENSITIVE_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'CPF', regex: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g },
  { label: 'RG', regex: /\b\d{1,2}\.?\d{3}\.?\d{3}-?[\dxX]\b/g },
  { label: 'e-mail', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
  { label: 'telefone', regex: /(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}-?\d{4}\b/g },
];

/**
 * Proteção LGPD: mascara CPF, RG, e-mail e telefone antes de enviar o texto à LLM e de gravá-lo.
 * Retorna o texto mascarado e os tipos de dado encontrados.
 */
export function redactSensitiveData(text: string): { text: string; found: string[] } {
  const found = new Set<string>();
  let out = text;
  for (const { label, regex } of SENSITIVE_PATTERNS) {
    out = out.replace(regex, () => {
      found.add(label);
      return `[${label.toUpperCase()} REMOVIDO]`;
    });
  }
  return { text: out, found: [...found] };
}

/** Padroniza a pontuação de textos gerados pela IA: sem travessões nem ponto e vírgula. */
export function tidyPunctuation(text: string): string {
  return text
    .replace(/\s+[–—]\s+/g, ', ')
    .replace(/[–—]/g, '-')
    .replace(/;\s*$/gm, '')
    .replace(/;\s+/g, ', ')
    .replace(/;/g, ',');
}
