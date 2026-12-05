/**
 * Formato de uma aula. As aulas ficam no banco (tabela Lesson, com o exercício em JSON) e são
 * editadas pela administração. O curso inicial, em ./lessons, segue o mesmo formato.
 */

import type { CompetencyKey } from './competencies';

export const LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;
export type Level = (typeof LEVELS)[number];

export interface Criterion {
  /** Identificador estável em snake_case, usado pela IA na resposta estruturada. */
  key: string;
  /** Nome curto exibido ao participante. */
  name: string;
  /** O que é observado neste critério (uma frase). */
  description: string;
  /** Peso relativo na nota final (1 a 3). */
  weight: number;
}

export interface Exercise {
  /** PROMPT: o participante escreve um prompt. ANSWER: o participante responde ou analisa em texto. */
  kind: 'PROMPT' | 'ANSWER';
  /** Enunciado do exercício, em Markdown curto. */
  task: string;
  /** Passos guiados exibidos apenas no nível iniciante. */
  beginnerSteps: string[];
  /** Desafio adicional exibido e cobrado apenas no nível avançado. */
  advancedChallenge: string;
  /** Texto de apoio do campo de resposta. */
  placeholder: string;
  /** Critérios de avaliação. A nota final é a média ponderada calculada no servidor. */
  criteria: Criterion[];
  /**
   * Resposta de referência. Orienta a avaliação da IA e é exibida ao participante
   * somente depois da primeira tentativa.
   */
  reference: string;
  /** Termos que indicam uma boa resposta, usados apenas pelo avaliador local de contingência. */
  keywords: string[];
}

export interface Lesson {
  /** Identificador estável. Nas aulas do curso inicial é um slug, nas criadas pela administração é um UUID. */
  id: string;
  title: string;
  /** Tema do currículo, por exemplo "Fundamentos de IA". */
  topic: string;
  /** Objetivo pedagógico em uma frase, começando por verbo. */
  objective: string;
  /** Duração estimada em minutos. */
  minutes: number;
  /** Trilhas que incluem esta aula. */
  levels: Level[];
  /** Competências que a aula desenvolve (alimentam o radar de competências). */
  competencies: CompetencyKey[];
  /** 1. Explicação objetiva (Markdown). */
  explanation: string;
  /** Apoio extra para iniciantes (Markdown). */
  beginnerNote?: string;
  /** Aprofundamento para o nível avançado (Markdown). */
  advancedNote?: string;
  /** 2. Exemplo aplicado ao RH (Markdown). */
  example: string;
  /** 3. Estudo de caso com dados fictícios (Markdown). */
  caseStudy: string;
  /** 4. Exercício prático. O feedback (5) é gerado a partir dele. */
  exercise: Exercise;
}
