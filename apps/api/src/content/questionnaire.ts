import type { Level } from './types';

/**
 * Questionário do primeiro acesso. Cada alternativa vale de 0 a 3 pontos e a soma (0 a 12)
 * define o nível recomendado. A pontuação nunca é enviada ao frontend.
 */
export interface Question {
  id: string;
  text: string;
  options: { id: string; label: string; points: number }[];
}

export const QUESTIONS: Question[] = [
  {
    id: 'frequencia',
    text: 'Com que frequência você usa ferramentas de IA, como ChatGPT, Gemini ou Copilot?',
    options: [
      { id: 'nunca', label: 'Nunca usei', points: 0 },
      { id: 'testei', label: 'Já testei algumas vezes', points: 1 },
      { id: 'algumas-tarefas', label: 'Uso em algumas tarefas do trabalho', points: 2 },
      { id: 'diariamente', label: 'Uso quase todos os dias', points: 3 },
    ],
  },
  {
    id: 'usos',
    text: 'Para que você já usou IA no trabalho?',
    options: [
      { id: 'nenhum', label: 'Ainda não usei no trabalho', points: 0 },
      { id: 'duvidas', label: 'Para tirar dúvidas ou revisar textos', points: 1 },
      { id: 'tarefas-rh', label: 'Em tarefas de RH, como vagas, e-mails ou roteiros de entrevista', points: 2 },
      { id: 'processos', label: 'Em processos completos, com modelos de prompt e revisão sistemática', points: 3 },
    ],
  },
  {
    id: 'prompts',
    text: 'Como você costuma escrever seus pedidos (prompts) para a IA?',
    options: [
      { id: 'nao-sei', label: 'Não sei o que é um prompt', points: 0 },
      { id: 'curtos', label: 'Escrevo pedidos curtos e diretos', points: 1 },
      { id: 'contexto', label: 'Informo contexto, objetivo e o formato que quero', points: 2 },
      { id: 'tecnicas', label: 'Uso exemplos, etapas e critérios de qualidade', points: 3 },
    ],
  },
  {
    id: 'revisao',
    text: 'O que você faz com a resposta da IA antes de usá-la?',
    options: [
      { id: 'sem-uso', label: 'Ainda não usei respostas de IA', points: 0 },
      { id: 'uso-direto', label: 'Normalmente uso como veio', points: 1 },
      { id: 'corrijo', label: 'Reviso o texto e corrijo o que estiver errado', points: 2 },
      { id: 'verifico', label: 'Verifico fatos, vieses e dados pessoais antes de usar', points: 3 },
    ],
  },
];

export const MAX_POINTS = QUESTIONS.length * 3;

/** Faixas: até 4 pontos, iniciante. De 5 a 8, intermediário. A partir de 9, avançado. */
export function levelFromPoints(points: number): Level {
  if (points <= 4) return 'BEGINNER';
  if (points <= 8) return 'INTERMEDIATE';
  return 'ADVANCED';
}

/**
 * Valida as respostas (uma alternativa por pergunta) e calcula a pontuação.
 * Retorna null se faltar alguma pergunta ou houver alternativa inexistente.
 */
export function scoreAnswers(answers: Record<string, string>): { points: number; level: Level } | null {
  let points = 0;
  for (const q of QUESTIONS) {
    const option = q.options.find((o) => o.id === answers[q.id]);
    if (!option) return null;
    points += option.points;
  }
  return { points, level: levelFromPoints(points) };
}

/** Versão pública (sem pontuação) exibida no primeiro acesso. */
export const publicQuestions = () =>
  QUESTIONS.map((q) => ({ id: q.id, text: q.text, options: q.options.map(({ id, label }) => ({ id, label })) }));
