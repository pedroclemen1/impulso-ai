import { describe, expect, it } from 'vitest';
import { achievements, activity, competencyProfile, courseProgress, dayKey, streaks, type CourseMeta, type ProgressRow, type SubmissionRow } from '../../src/modules/learning/insights';
import { lessonData, lessonInputSchema } from '../../src/modules/courses/lesson';

// Meio-dia em São Paulo (15h UTC), para evitar ambiguidade de fuso nos testes.
const at = (day: string) => new Date(`${day}T15:00:00Z`);
const NOW = at('2026-12-05');
const sub = (day: string, lessonId = 'a', score = 70, attempt = 1): SubmissionRow => ({ lessonId, attempt, score, createdAt: at(day) });

const course: CourseMeta = {
  id: 'c1',
  title: 'Curso',
  description: 'Descrição',
  published: true,
  lessons: [
    { id: 'a', title: 'A', topic: '', minutes: 10, levels: ['BEGINNER', 'ADVANCED'], competencies: ['prompts', 'etica'] },
    { id: 'b', title: 'B', topic: '', minutes: 5, levels: ['BEGINNER'], competencies: ['prompts'] },
    { id: 'c', title: 'C', topic: '', minutes: 8, levels: ['ADVANCED'], competencies: ['automacao'] },
  ],
};
const done = (lessonId: string, day: string, bestScore = 80): ProgressRow => ({ lessonId, status: 'COMPLETED', attempts: 1, bestScore, startedAt: at(day), completedAt: at(day) });

describe('progresso por curso', () => {
  it('usa só as aulas do nível e calcula situação, nota média e próxima aula', () => {
    const empty = courseProgress(course, 'BEGINNER', new Map());
    expect(empty).toMatchObject({ total: 2, completed: 0, minutes: 15, status: 'NOT_STARTED', nextLessonId: 'a', averageScore: null });

    const half = courseProgress(course, 'BEGINNER', new Map([['a', done('a', '2026-12-01', 90)]]));
    expect(half).toMatchObject({ completed: 1, percent: 50, status: 'IN_PROGRESS', nextLessonId: 'b', averageScore: 90, completedAt: null });

    const full = courseProgress(course, 'BEGINNER', new Map([['a', done('a', '2026-12-01', 90)], ['b', done('b', '2026-12-03', 70)]]));
    expect(full).toMatchObject({ completed: 2, percent: 100, status: 'COMPLETED', nextLessonId: null, averageScore: 80 });
    expect(full.completedAt).toEqual(at('2026-12-03'));
  });
});

describe('competências', () => {
  it('crescem com as aulas concluídas da trilha, ponderadas pela nota', () => {
    const byKey = (progress: ProgressRow[]) => Object.fromEntries(competencyProfile([course], 'BEGINNER', new Map(progress.map((p) => [p.lessonId, p]))).map((c) => [c.key, c]));
    const start = byKey([]);
    expect(start['prompts']).toMatchObject({ score: 0, completed: 0, total: 2, averageScore: null });
    // A aula C não é da trilha iniciante, então automação não tem aulas para este nível.
    expect(start['automacao']).toMatchObject({ score: 0, total: 0 });

    const one = byKey([done('a', '2026-12-01', 90)]);
    expect(one['prompts']).toMatchObject({ score: 45, completed: 1, total: 2, averageScore: 90 });
    expect(one['etica']).toMatchObject({ score: 90, completed: 1, total: 1 });

    const both = byKey([done('a', '2026-12-01', 90), done('b', '2026-12-02', 70)]);
    expect(both['prompts']).toMatchObject({ score: 80, completed: 2, total: 2, averageScore: 80 });
  });
});

describe('atividade e sequência', () => {
  it('agrupa os envios por dia no fuso de São Paulo', () => {
    // 01h UTC do dia 5 ainda é dia 4 em São Paulo.
    expect(dayKey(new Date('2026-12-05T01:00:00Z'))).toBe('2026-12-04');
    const result = activity([sub('2026-12-05'), sub('2026-12-05'), sub('2026-12-01'), sub('2025-01-01')], NOW);
    expect(result.today).toBe('2026-12-05');
    expect(result.days).toEqual([
      { date: '2026-12-01', count: 1 },
      { date: '2026-12-05', count: 2 },
    ]);
    expect(result.total).toBe(3);
  });

  it('conta a sequência atual até hoje ou ontem e guarda a maior', () => {
    const s = streaks([sub('2026-11-20'), sub('2026-11-21'), sub('2026-11-22'), sub('2026-11-23'), sub('2026-12-03'), sub('2026-12-04')], NOW);
    expect(s).toMatchObject({ current: 2, longest: 4, activeDays: 6 });
    expect(s.reachedAt.get(3)).toBe('2026-11-22');
    expect(streaks([sub('2026-12-01')], NOW).current).toBe(0);
    expect(streaks([], NOW)).toMatchObject({ current: 0, longest: 0 });
  });
});

describe('conquistas', () => {
  it('desbloqueia pelo histórico, com data e progresso', () => {
    const submissions = [sub('2026-12-01', 'a', 60), sub('2026-12-02', 'a', 92, 2), sub('2026-12-03', 'b', 75)];
    const progress = [done('a', '2026-12-02'), done('b', '2026-12-03')];
    const list = achievements({ onboardedAt: at('2026-11-30'), submissions, progress, courses: [courseProgress(course, 'BEGINNER', new Map(progress.map((p) => [p.lessonId, p])))] }, NOW);
    const byId = Object.fromEntries(list.map((a) => [a.id, a]));
    expect(byId['nivelamento'].earnedAt).toEqual(at('2026-11-30'));
    expect(byId['primeiro-envio'].earnedAt).toEqual(at('2026-12-01'));
    expect(byId['nota-alta'].earnedAt).toEqual(at('2026-12-02'));
    expect(byId['persistencia'].earnedAt).toEqual(at('2026-12-02'));
    expect(byId['sequencia-3']).toMatchObject({ earned: true, progress: { current: 3, target: 3 } });
    expect(byId['curso-concluido'].earnedAt).toEqual(at('2026-12-03'));
    expect(byId['cinco-aulas']).toMatchObject({ earned: false, earnedAt: null, progress: { current: 2, target: 5 } });
    expect(byId['sequencia-7']).toMatchObject({ earned: false, progress: { current: 3, target: 7 } });
  });
});

describe('aula criada pela administração', () => {
  const valid = {
    title: 'Aula nova',
    objective: 'Praticar um prompt de triagem.',
    minutes: 10,
    levels: ['ADVANCED', 'BEGINNER', 'BEGINNER'],
    explanation: 'Explicação com mais de vinte caracteres.',
    example: 'Exemplo com mais de vinte caracteres.',
    caseStudy: 'Caso fictício com mais de vinte caracteres.',
    exercise: {
      kind: 'PROMPT',
      task: 'Escreva um prompt de triagem.',
      criteria: [
        { name: 'Revisão humana', description: 'Mantém a decisão com a pessoa.', weight: 2 },
        { name: 'Revisão  humana!', description: 'Mesmo nome, outra grafia.', weight: 1 },
      ],
      reference: 'Resposta de referência com mais de vinte caracteres.',
    },
  };

  it('normaliza níveis e campos opcionais e gera chaves únicas', () => {
    const input = lessonInputSchema.parse(valid);
    expect(input.levels).toEqual(['BEGINNER', 'ADVANCED']);
    expect(input.competencies).toEqual([]);
    expect(lessonInputSchema.parse({ ...valid, competencies: ['etica', 'prompts', 'etica'] }).competencies).toEqual(['prompts', 'etica']);
    expect(input.beginnerNote).toBeNull();
    expect(input.exercise).toMatchObject({ beginnerSteps: [], keywords: [], advancedChallenge: '' });
    const data = lessonData(input);
    expect((data.exercise as { criteria: { key: string }[] }).criteria.map((c) => c.key)).toEqual(['revisao_humana', 'revisao_humana_2']);
  });

  it('recusa aula sem nível, sem critérios ou com competência desconhecida', () => {
    expect(lessonInputSchema.safeParse({ ...valid, levels: [] }).success).toBe(false);
    expect(lessonInputSchema.safeParse({ ...valid, competencies: ['inexistente'] }).success).toBe(false);
    expect(lessonInputSchema.safeParse({ ...valid, exercise: { ...valid.exercise, criteria: [] } }).success).toBe(false);
  });
});
