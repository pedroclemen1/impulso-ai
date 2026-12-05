/**
 * Cálculos sobre o histórico de um participante: progresso por curso, atividade por dia,
 * sequência de dias praticando e conquistas. Funções puras, sem acesso ao banco.
 */
import { COMPETENCIES } from '../../content/competencies';
import { trackFor } from '../../content/course';
import type { Level } from '../../content/types';
import { round } from '../../shared/http';

/** Fuso usado para agrupar a atividade por dia. */
export const APP_TIMEZONE = 'America/Sao_Paulo';
/** Janela do quadro de atividade: 53 semanas. */
export const ACTIVITY_DAYS = 371;

export type ProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export interface LessonMeta {
  id: string;
  title: string;
  topic: string;
  minutes: number;
  levels: Level[];
  competencies: string[];
}

export interface CourseMeta {
  id: string;
  title: string;
  description: string;
  published: boolean;
  /** Aulas em ordem de posição. */
  lessons: LessonMeta[];
}

export interface ProgressRow {
  lessonId: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  attempts: number;
  bestScore: number | null;
  startedAt: Date;
  completedAt: Date | null;
}

export interface SubmissionRow {
  lessonId: string;
  attempt: number;
  score: number;
  createdAt: Date;
}

const average = (values: number[]) => (values.length ? round(values.reduce((a, b) => a + b, 0) / values.length, 0) : null);
const maxDate = (dates: Date[]) => (dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : null);
const minDate = (dates: Date[]) => (dates.length ? new Date(Math.min(...dates.map((d) => d.getTime()))) : null);

/** Trilha do participante em um curso, com a situação de cada aula. */
export function courseProgress(course: CourseMeta, level: Level, progress: Map<string, ProgressRow>) {
  const lessons = trackFor(course.lessons, level).map((l) => {
    const p = progress.get(l.id);
    return {
      id: l.id,
      title: l.title,
      topic: l.topic,
      minutes: l.minutes,
      status: (p?.status ?? 'NOT_STARTED') as ProgressStatus,
      attempts: p?.attempts ?? 0,
      bestScore: p?.bestScore ?? null,
      completedAt: p?.completedAt ?? null,
    };
  });
  const done = lessons.filter((l) => l.status === 'COMPLETED');
  const rows = lessons.map((l) => progress.get(l.id)).filter((p): p is ProgressRow => !!p);
  const total = lessons.length;
  const status: ProgressStatus = total > 0 && done.length === total ? 'COMPLETED' : rows.length ? 'IN_PROGRESS' : 'NOT_STARTED';
  return {
    id: course.id,
    title: course.title,
    description: course.description,
    published: course.published,
    lessons,
    total,
    completed: done.length,
    percent: total ? Math.round((done.length / total) * 100) : 0,
    minutes: lessons.reduce((sum, l) => sum + l.minutes, 0),
    averageScore: average(done.map((l) => l.bestScore).filter((s): s is number => s !== null)),
    status,
    startedAt: minDate(rows.map((r) => r.startedAt)),
    completedAt: status === 'COMPLETED' ? maxDate(done.map((l) => l.completedAt).filter((d): d is Date => !!d)) : null,
    nextLessonId: lessons.find((l) => l.status !== 'COMPLETED')?.id ?? null,
  };
}

export type CourseProgress = ReturnType<typeof courseProgress>;

// ─── Competências ───

/**
 * Nível de cada competência, de 0 a 100: a soma das melhores notas das aulas concluídas que trabalham a
 * competência, dividida pelo total dessas aulas nas trilhas da pessoa. Cresce a cada aula concluída e
 * chega a 100 com todas as aulas da competência concluídas com nota máxima.
 */
export function competencyProfile(courses: CourseMeta[], level: Level, progress: Map<string, ProgressRow>) {
  const lessons = courses.flatMap((c) => trackFor(c.lessons, level));
  return COMPETENCIES.map((c) => {
    const related = lessons.filter((l) => l.competencies.includes(c.key));
    const done = related.map((l) => progress.get(l.id)).filter((p): p is ProgressRow => p?.status === 'COMPLETED');
    const scores = done.map((p) => p.bestScore ?? 0);
    return {
      key: c.key,
      name: c.name,
      description: c.description,
      score: related.length ? Math.round(scores.reduce((a, b) => a + b, 0) / related.length) : 0,
      completed: done.length,
      total: related.length,
      averageScore: average(scores),
    };
  });
}

export type CompetencyLevel = ReturnType<typeof competencyProfile>[number];

// ─── Atividade por dia ───

const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

/** Data no formato AAAA-MM-DD, no fuso da aplicação. */
export const dayKey = (date: Date) => dayFormat.format(date);

const shiftDay = (key: string, days: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

/** Envios por dia na janela do quadro de atividade. */
export function activity(submissions: SubmissionRow[], now = new Date()) {
  const today = dayKey(now);
  const from = shiftDay(today, -(ACTIVITY_DAYS - 1));
  const counts = new Map<string, number>();
  for (const s of submissions) {
    const key = dayKey(s.createdAt);
    if (key >= from && key <= today) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const days = [...counts].map(([date, count]) => ({ date, count })).sort((a, b) => a.date.localeCompare(b.date));
  return { today, from, days, total: days.reduce((sum, d) => sum + d.count, 0) };
}

/**
 * Sequência atual (termina hoje ou ontem) e maior sequência de dias com envios.
 * `reachedAt` informa o primeiro dia em que cada tamanho de sequência foi alcançado.
 */
export function streaks(submissions: SubmissionRow[], now = new Date()) {
  const days = [...new Set(submissions.map((s) => dayKey(s.createdAt)))].sort();
  const reachedAt = new Map<number, string>();
  let longest = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && shiftDay(days[i - 1], 1) === day ? run + 1 : 1;
    if (!reachedAt.has(run)) reachedAt.set(run, day);
    longest = Math.max(longest, run);
  });
  const today = dayKey(now);
  const last = days.at(-1);
  const current = last === today || last === shiftDay(today, -1) ? run : 0;
  return { current, longest, activeDays: days.length, reachedAt };
}

// ─── Conquistas ───

export interface AchievementInput {
  onboardedAt: Date | null;
  submissions: SubmissionRow[];
  progress: ProgressRow[];
  courses: CourseProgress[];
}

interface Definition {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
  /** Valor atual e data em que a meta foi atingida. */
  evaluate: (input: AchievementInput, ctx: { streak: ReturnType<typeof streaks> }) => { current: number; earnedAt: Date | null };
}

const byDate = <T>(items: T[], date: (item: T) => Date) => [...items].sort((a, b) => date(a).getTime() - date(b).getTime());

/** Data do n-ésimo evento (1 = primeiro), ou null se ainda não aconteceu. */
const nth = (dates: Date[], n: number) => byDate(dates, (d) => d)[n - 1] ?? null;

const countAchievement = (id: string, title: string, description: string, icon: string, target: number, dates: (i: AchievementInput) => Date[]): Definition => ({
  id,
  title,
  description,
  icon,
  target,
  evaluate: (input) => {
    const list = dates(input);
    return { current: Math.min(list.length, target), earnedAt: nth(list, target) };
  },
});

const streakAchievement = (id: string, title: string, days: number): Definition => ({
  id,
  title,
  description: `Praticou em ${days} dias seguidos.`,
  icon: 'flame',
  target: days,
  evaluate: (_input, { streak }) => {
    const day = streak.reachedAt.get(days);
    return { current: Math.min(streak.longest, days), earnedAt: day ? new Date(`${day}T12:00:00Z`) : null };
  },
});

const completedDates = (i: AchievementInput) => i.progress.filter((p) => p.status === 'COMPLETED' && p.completedAt).map((p) => p.completedAt!);

export const ACHIEVEMENTS: Definition[] = [
  countAchievement('nivelamento', 'Primeiros passos', 'Respondeu ao questionário de nivelamento.', 'compass', 1, (i) => (i.onboardedAt ? [i.onboardedAt] : [])),
  countAchievement('primeiro-envio', 'Mão na massa', 'Enviou o primeiro exercício.', 'sparkles', 1, (i) => i.submissions.map((s) => s.createdAt)),
  countAchievement('primeira-aula', 'Primeira aula', 'Concluiu a primeira aula.', 'book-check', 1, completedDates),
  countAchievement('cinco-aulas', 'Ritmo constante', 'Concluiu 5 aulas.', 'trending-up', 5, completedDates),
  countAchievement('dez-aulas', 'Maratonista', 'Concluiu 10 aulas.', 'medal', 10, completedDates),
  countAchievement('nota-alta', 'Excelência', 'Tirou 90 ou mais em um exercício.', 'star', 1, (i) => i.submissions.filter((s) => s.score >= 90).map((s) => s.createdAt)),
  {
    id: 'persistencia',
    title: 'Persistência',
    description: 'Melhorou a nota ao reenviar um exercício.',
    icon: 'refresh',
    target: 1,
    evaluate: ({ submissions }) => {
      const first = new Map<string, number>();
      const improved: Date[] = [];
      for (const s of byDate(submissions, (x) => x.createdAt)) {
        const base = first.get(s.lessonId);
        if (base === undefined) first.set(s.lessonId, s.score);
        else if (s.score > base) improved.push(s.createdAt);
      }
      return { current: Math.min(improved.length, 1), earnedAt: improved[0] ?? null };
    },
  },
  streakAchievement('sequencia-3', 'Três dias seguidos', 3),
  streakAchievement('sequencia-7', 'Semana completa', 7),
  countAchievement('curso-concluido', 'Curso concluído', 'Concluiu um curso inteiro.', 'trophy', 1, (i) => i.courses.map((c) => c.completedAt).filter((d): d is Date => !!d)),
  countAchievement('explorador', 'Explorador', 'Começou dois cursos diferentes.', 'map', 2, (i) => i.courses.map((c) => c.startedAt).filter((d): d is Date => !!d)),
];

export function achievements(input: AchievementInput, now = new Date()) {
  const streak = streaks(input.submissions, now);
  return ACHIEVEMENTS.map((a) => {
    const { current, earnedAt } = a.evaluate(input, { streak });
    return { id: a.id, title: a.title, description: a.description, icon: a.icon, earned: !!earnedAt, earnedAt, progress: { current, target: a.target } };
  });
}

export type Achievement = ReturnType<typeof achievements>[number];
