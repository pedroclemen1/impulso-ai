import { clamp, normalize, wordCount } from '../../shared/text';
import type { CriterionFeedback, ExerciseContext, Feedback } from './feedback';

/**
 * Avaliador local de contingência. Não substitui a IA: estima a cobertura dos critérios por
 * palavras-chave, tamanho e organização da resposta. É usado quando o provedor de IA não está
 * configurado ou falha, e nos dados de demonstração.
 */

const significantWords = (s: string) => [...new Set(normalize(s).split(/[^a-z0-9]+/).filter((w) => w.length > 5))];

export function evaluateLocally(ctx: ExerciseContext, answer: string): Omit<Feedback, 'notices'> {
  const text = normalize(answer);
  const words = wordCount(answer);
  const keywords = ctx.keywords.map(normalize);
  const coverage = keywords.length ? keywords.filter((k) => text.includes(k)).length / keywords.length : 0.5;
  const length = clamp(words / 120, 0, 1);
  const structured = /\n\s*([-*•]|\d+[.)])\s/.test(answer) || answer.split('\n').filter((l) => l.trim()).length >= 3;

  const criteria: CriterionFeedback[] = ctx.criteria.map((c) => {
    // Compara pelo radical (6 primeiras letras) para tolerar variações como "anonimizar" e "anonimização".
    const terms = significantWords(`${c.name} ${c.description}`);
    const hits = terms.filter((t) => text.includes(t.slice(0, 6))).length;
    const signal = terms.length ? clamp(hits / Math.min(3, terms.length), 0, 1) : 0.5;
    let score = 15 + coverage * 45 + length * 20 + signal * 15 + (structured ? 5 : 0);
    if (words < 20) score = Math.min(score, 30);
    score = Math.round(clamp(score, 5, 95));
    const comment =
      score >= 80
        ? 'A resposta atende bem a este critério.'
        : score >= 60
          ? 'A resposta atende parcialmente a este critério.'
          : 'Este critério ainda precisa ser desenvolvido.';
    return { key: c.key, name: c.name, score, comment };
  });

  const sorted = [...criteria].sort((a, b) => b.score - a.score);
  const strengths = sorted.filter((c) => c.score >= 65).slice(0, 3).map((c) => `Bom trabalho em ${c.name.toLowerCase()}.`);
  if (!strengths.length && words >= 20) strengths.push('Você começou a resolver o exercício e se manteve no tema da aula.');
  const improvements = [...sorted]
    .reverse()
    .filter((c) => c.score < 65)
    .slice(0, 3)
    .map((c) => `${c.name}: ${ctx.criteria.find((x) => x.key === c.key)?.description ?? ''}`);

  const average = criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length;
  const summary =
    average >= 75
      ? 'Sua resposta cobre bem os pontos principais do exercício.'
      : average >= 50
        ? 'Sua resposta está no caminho certo, mas alguns critérios podem ser aprofundados.'
        : 'Sua resposta ainda está distante do que o exercício pede. Releia o estudo de caso e os critérios.';

  return {
    summary,
    criteria,
    strengths,
    improvements,
    nextStep: 'Compare sua resposta com os critérios de avaliação e envie uma nova versão com os pontos que faltaram.',
  };
}
