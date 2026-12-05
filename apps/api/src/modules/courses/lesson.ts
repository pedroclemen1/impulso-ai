import type { Lesson as LessonRow, Prisma } from '@prisma/client';
import { z } from 'zod';
import { COMPETENCY_KEYS, type CompetencyKey } from '../../content/competencies';
import { LEVELS, type Exercise, type Lesson } from '../../content/types';
import { normalize } from '../../shared/text';

const text = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `${label}: escreva ao menos ${min} caracteres.`)
    .max(max, `${label}: use no máximo ${max} caracteres.`);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => v || null);

/** Dados de uma aula enviados pelo editor da administração. */
export const lessonInputSchema = z.object({
  title: text('Título', 3, 150),
  topic: z.string().trim().max(80).default(''),
  objective: text('Objetivo', 10, 400),
  minutes: z.number().int().min(1, 'Duração mínima de 1 minuto.').max(180, 'Duração máxima de 180 minutos.'),
  levels: z
    .array(z.enum(LEVELS))
    .min(1, 'Escolha ao menos um nível.')
    .transform((levels) => LEVELS.filter((l) => levels.includes(l))),
  competencies: z
    .array(z.enum(COMPETENCY_KEYS))
    .default([])
    .transform((keys) => COMPETENCY_KEYS.filter((k) => keys.includes(k))),
  explanation: text('Explicação', 20, 20000),
  beginnerNote: optionalText(5000),
  advancedNote: optionalText(5000),
  example: text('Exemplo no RH', 20, 20000),
  caseStudy: text('Estudo de caso', 20, 20000),
  exercise: z.object({
    kind: z.enum(['PROMPT', 'ANSWER']),
    task: text('Enunciado do exercício', 10, 5000),
    beginnerSteps: z.array(z.string().trim().min(1).max(500)).max(10).default([]),
    advancedChallenge: z.string().trim().max(2000).default(''),
    placeholder: z.string().trim().max(300).default(''),
    criteria: z
      .array(
        z.object({
          name: text('Nome do critério', 2, 80),
          description: text('Descrição do critério', 5, 400),
          weight: z.number().int().min(1).max(3),
        }),
      )
      .min(1, 'Inclua ao menos um critério de avaliação.')
      .max(6, 'Use no máximo seis critérios.'),
    reference: text('Resposta de referência', 20, 20000),
    keywords: z.array(z.string().trim().min(2).max(60)).max(30).default([]),
  }),
});

export type LessonInput = z.infer<typeof lessonInputSchema>;

/** Chave estável em snake_case para cada critério (usada pela IA na resposta estruturada). */
function criterionKeys(names: string[]) {
  const used = new Map<string, number>();
  return names.map((name) => {
    const base =
      normalize(name)
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 40) || 'criterio';
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    return count === 1 ? base : `${base}_${count}`;
  });
}

/** Converte os dados do editor nos campos da tabela Lesson. */
export function lessonData(input: LessonInput) {
  const keys = criterionKeys(input.exercise.criteria.map((c) => c.name));
  const exercise: Exercise = { ...input.exercise, criteria: input.exercise.criteria.map((c, i) => ({ key: keys[i], ...c })) };
  return { ...input, exercise: exercise as unknown as Prisma.InputJsonValue };
}

/** Linha do banco no formato usado pelo curso, pelo prompt da IA e pelo avaliador local. */
export const toLesson = (row: LessonRow): Lesson => ({
  id: row.id,
  title: row.title,
  topic: row.topic,
  objective: row.objective,
  minutes: row.minutes,
  levels: row.levels,
  competencies: row.competencies.filter((k): k is CompetencyKey => (COMPETENCY_KEYS as string[]).includes(k)),
  explanation: row.explanation,
  beginnerNote: row.beginnerNote ?? undefined,
  advancedNote: row.advancedNote ?? undefined,
  example: row.example,
  caseStudy: row.caseStudy,
  exercise: row.exercise as unknown as Exercise,
});
