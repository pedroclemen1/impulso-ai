import { clamp, normalize, wordCount } from '../../shared/text';
import type { CriterionFeedback, ExerciseContext, Feedback } from './feedback';

/**
 * Avaliador local, usado quando o provedor de IA não está configurado ou falha, e nos dados de
 * demonstração. Estima a cobertura de cada critério por palavras-chave, tamanho e organização da
 * resposta e escreve o feedback no mesmo formato e tom da IA, citando o que cada critério espera.
 */

const significantWords = (s: string) => [...new Set(normalize(s).split(/[^a-z0-9]+/).filter((w) => w.length > 5))];

/** Hash simples e estável, para variar as frases sem repetir sempre o mesmo texto. */
const hash = (s: string) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const pick = <T>(options: T[], seed: string) => options[hash(seed) % options.length];

/** Primeira letra minúscula, preservando siglas (LGPD, IA). */
const lowerFirst = (s: string) => (s.length > 1 && s[1] === s[1].toLowerCase() ? s[0].toLowerCase() + s.slice(1) : s);
const withoutPeriod = (s: string) => s.trim().replace(/\.$/, '');

const COMMENTS = {
  high: ['Ponto forte da sua resposta.', 'Este critério ficou bem atendido.', 'Muito bem, este ponto ficou claro e completo.', 'Bem resolvido, sem lacunas importantes.'],
  mid: ['Está no caminho certo, mas pode ficar mais completo.', 'Atende em parte. Vale detalhar um pouco mais.', 'Bom começo neste ponto, falta aprofundar.', 'Aparece na resposta, mas ainda de forma superficial.'],
  low: ['Este ponto ainda precisa aparecer com mais clareza.', 'Ainda falta desenvolver este critério.', 'Vale reforçar este ponto na próxima versão.', 'Este critério quase não aparece na resposta.'],
};

export function evaluateLocally(ctx: ExerciseContext, answer: string): Omit<Feedback, 'notices'> {
  const text = normalize(answer);
  const words = wordCount(answer);
  const keywords = ctx.keywords.map(normalize);
  const coverage = keywords.length ? keywords.filter((k) => text.includes(k)).length / keywords.length : 0.5;
  const length = clamp(words / 120, 0, 1);
  const structured = /\n\s*([-*•]|\d+[.)])\s/.test(answer) || answer.split('\n').filter((l) => l.trim()).length >= 3;
  const seed = `${ctx.lessonId}:${answer.length}:${words}`;

  const criteria: CriterionFeedback[] = ctx.criteria.map((c) => {
    // Compara pelo radical (6 primeiras letras) para tolerar variações como "anonimizar" e "anonimização".
    const terms = significantWords(`${c.name} ${c.description}`);
    const hits = terms.filter((t) => text.includes(t.slice(0, 6))).length;
    const signal = terms.length ? clamp(hits / Math.min(3, terms.length), 0, 1) : 0.5;
    let score = 15 + coverage * 45 + length * 20 + signal * 15 + (structured ? 5 : 0);
    if (words < 20) score = Math.min(score, 30);
    score = Math.round(clamp(score, 5, 95));
    const band = score >= 80 ? 'high' : score >= 60 ? 'mid' : 'low';
    const opening = pick(COMMENTS[band], `${seed}:${c.key}`);
    const comment = band === 'high' ? opening : `${opening} O esperado: ${lowerFirst(withoutPeriod(c.description))}.`;
    return { key: c.key, name: c.name, score, comment };
  });

  const sorted = [...criteria].sort((a, b) => b.score - a.score);
  const top = sorted[0];
  const weakest = sorted[sorted.length - 1];
  const topName = lowerFirst(top.name);
  const weakName = lowerFirst(weakest.name);
  const average = criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length;

  const summary =
    average >= 80
      ? pick([`Ótima resposta! Você atendeu bem aos critérios principais, com destaque para ${topName}.`, `Resposta muito bem construída. O ponto mais forte é ${topName}.`], seed)
      : average >= 60
        ? pick([`Boa resposta, no caminho certo. Você já vai bem em ${topName}, e ${weakName} ainda pede mais atenção.`, `Você está perto do esperado. Para completar, dê mais atenção a ${weakName}.`], seed)
        : average >= 40
          ? `Sua resposta tem uma base, mas alguns critérios ainda precisam aparecer com mais clareza, principalmente ${weakName}.`
          : 'Sua resposta ainda está distante do que o exercício pede. Releia o estudo de caso e os critérios antes da próxima versão.';

  const strengths = sorted
    .filter((c) => c.score >= 65)
    .slice(0, 3)
    .map((c) => pick([`Você foi bem em ${lowerFirst(c.name)}.`, `Ponto forte: ${lowerFirst(c.name)}.`, `Boa execução em ${lowerFirst(c.name)}.`], `${seed}:s:${c.key}`));
  if (structured && words >= 40) strengths.push('A resposta está bem organizada, o que facilita a leitura e a revisão.');
  if (!strengths.length && words >= 20) strengths.push('Você começou a resolver o exercício e se manteve no tema da aula.');

  // Iniciantes recebem no máximo duas melhorias, como no feedback da IA.
  const maxImprovements = ctx.level === 'BEGINNER' ? 2 : 3;
  const improvements = [...sorted]
    .reverse()
    .filter((c) => c.score < 65)
    .map((c) => `${c.name}: ${lowerFirst(withoutPeriod(ctx.criteria.find((x) => x.key === c.key)?.description ?? ''))}.`);
  if (words < 60) improvements.unshift('Desenvolva mais a resposta. Com mais detalhes, cada critério fica mais claro.');
  else if (!structured && ctx.kind === 'PROMPT') improvements.push('Organize o prompt em partes, como papel, contexto, tarefa e formato, para facilitar a leitura.');

  const nextStep =
    average >= 80
      ? 'Compare sua resposta com a de referência e veja se há algum detalhe que vale incorporar.'
      : average >= 60
        ? `Ajuste ${weakName} e envie uma nova versão para comparar a nota.`
        : `Releia o estudo de caso e reescreva a resposta começando por ${weakName}.`;

  return { summary, criteria, strengths: strengths.slice(0, 3), improvements: improvements.slice(0, maxImprovements), nextStep };
}
