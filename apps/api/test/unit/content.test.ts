import { describe, expect, it } from 'vitest';
import { buildTrack, findLesson, LESSONS } from '../../src/content/course';
import { MAX_POINTS, publicQuestions, QUESTIONS, scoreAnswers } from '../../src/content/questionnaire';
import { LEVELS } from '../../src/content/types';

const REQUIRED_TOPICS = [
  'Fundamentos de IA',
  'Elaboração de prompts',
  'Descrições de vagas',
  'Análise de currículos',
  'Preparação de entrevistas',
  'Comunicação com candidatos',
  'Automação de tarefas',
  'Alucinações, vieses e riscos',
  'Privacidade, LGPD e responsabilidade humana',
];

/** Coleta todas as strings de um objeto (para checagens de estilo do conteúdo). */
const strings = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(strings) : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [];

describe('conteúdo do curso', () => {
  it('tem identificadores únicos e estáveis', () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]{1,80}$/);
  });

  it.each(LESSONS.map((l) => [l.id, l] as const))('aula %s tem as cinco partes e critérios válidos', (_id, lesson) => {
    for (const field of [lesson.title, lesson.objective, lesson.explanation, lesson.example, lesson.caseStudy, lesson.exercise.task, lesson.exercise.reference]) {
      expect(field.trim().length).toBeGreaterThan(20);
    }
    expect(lesson.levels.length).toBeGreaterThan(0);
    expect(lesson.minutes).toBeGreaterThanOrEqual(5);
    expect(lesson.minutes).toBeLessThanOrEqual(20);
    const { criteria, keywords } = lesson.exercise;
    expect(criteria.length).toBeGreaterThanOrEqual(3);
    expect(criteria.length).toBeLessThanOrEqual(4);
    expect(new Set(criteria.map((c) => c.key)).size).toBe(criteria.length);
    for (const c of criteria) {
      expect(c.key).toMatch(/^[a-z][a-z0-9_]*$/);
      expect(c.weight).toBeGreaterThanOrEqual(1);
      expect(c.weight).toBeLessThanOrEqual(3);
    }
    expect(keywords.length).toBeGreaterThanOrEqual(5);
  });

  it('segue o padrão de escrita (sem travessões nem ponto e vírgula)', () => {
    const offenders = LESSONS.flatMap((l) => strings(l).filter((s) => /[–—;]/.test(s)).map((s) => `${l.id}: ${s.slice(0, 60)}`));
    expect(offenders).toEqual([]);
  });
});

describe('trilhas adaptativas', () => {
  it('cada nível recebe uma trilha com quantidade e composição próprias', () => {
    expect(buildTrack('BEGINNER').lessonIds).toEqual([
      'fundamentos-ia',
      'primeiros-passos',
      'anatomia-do-prompt',
      'descricao-de-vaga',
      'analise-de-curriculos',
      'roteiro-de-entrevista',
      'comunicacao-com-candidatos',
      'automacao-operacional',
      'alucinacoes-vieses-riscos',
      'lgpd-responsabilidade',
    ]);
    expect(buildTrack('INTERMEDIATE').lessonIds).toHaveLength(10);
    expect(buildTrack('INTERMEDIATE').lessonIds).toContain('tecnicas-de-prompt');
    expect(buildTrack('INTERMEDIATE').lessonIds).not.toContain('primeiros-passos');
    expect(buildTrack('ADVANCED').lessonIds).toHaveLength(9);
    expect(buildTrack('ADVANCED').lessonIds.at(-1)).toBe('projeto-final');
    expect(buildTrack('ADVANCED').lessonIds).not.toContain('fundamentos-ia');
  });

  it('as trilhas iniciante e intermediária passam pelos nove temas obrigatórios', () => {
    for (const level of ['BEGINNER', 'INTERMEDIATE'] as const) {
      const topics = new Set(buildTrack(level).lessonIds.map((id) => findLesson(id)!.topic));
      for (const topic of REQUIRED_TOPICS) expect(topics).toContain(topic);
    }
  });

  it('usa um único curso, sem aulas fora de alguma trilha', () => {
    const used = new Set(LEVELS.flatMap((level) => buildTrack(level).lessonIds));
    expect(used.size).toBe(LESSONS.length);
  });
});

describe('questionário de familiaridade com IA', () => {
  const pick = (index: number) => Object.fromEntries(QUESTIONS.map((q) => [q.id, q.options[index].id]));

  it('classifica pelas faixas de pontuação', () => {
    expect(MAX_POINTS).toBe(12);
    expect(scoreAnswers(pick(0))).toEqual({ points: 0, level: 'BEGINNER' });
    expect(scoreAnswers(pick(1))).toEqual({ points: 4, level: 'BEGINNER' });
    expect(scoreAnswers({ ...pick(1), [QUESTIONS[0].id]: QUESTIONS[0].options[2].id })?.level).toBe('INTERMEDIATE');
    expect(scoreAnswers(pick(2))).toEqual({ points: 8, level: 'INTERMEDIATE' });
    expect(scoreAnswers({ ...pick(2), [QUESTIONS[0].id]: QUESTIONS[0].options[3].id })?.level).toBe('ADVANCED');
    expect(scoreAnswers(pick(3))).toEqual({ points: 12, level: 'ADVANCED' });
  });

  it('rejeita respostas incompletas ou inválidas', () => {
    const { [QUESTIONS[0].id]: _removed, ...incomplete } = pick(1);
    expect(scoreAnswers(incomplete)).toBeNull();
    expect(scoreAnswers({ ...pick(1), [QUESTIONS[1].id]: 'inexistente' })).toBeNull();
  });

  it('não expõe a pontuação ao frontend', () => {
    expect(JSON.stringify(publicQuestions())).not.toContain('points');
  });
});
