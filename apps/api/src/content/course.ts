import l01 from './lessons/01-fundamentos-ia';
import l02 from './lessons/02-primeiros-passos';
import l03 from './lessons/03-anatomia-do-prompt';
import l04 from './lessons/04-tecnicas-de-prompt';
import l05 from './lessons/05-descricao-de-vaga';
import l06 from './lessons/06-analise-de-curriculos';
import l07 from './lessons/07-roteiro-de-entrevista';
import l08 from './lessons/08-comunicacao-com-candidatos';
import l09 from './lessons/09-automacao-operacional';
import l10 from './lessons/10-alucinacoes-vieses-riscos';
import l11 from './lessons/11-lgpd-responsabilidade';
import l12 from './lessons/12-projeto-final';
import type { Level, Lesson } from './types';

export const COURSE = {
  title: 'IA na prática para RH e recrutamento',
  description:
    'Aprenda a usar inteligência artificial de forma prática e responsável no dia a dia de Recursos Humanos: prompts, vagas, currículos, entrevistas, comunicação com candidatos, automação, riscos e LGPD.',
};

/** Ordem oficial do curso. Cada trilha usa um subconjunto desta lista, na mesma ordem. */
export const LESSONS: readonly Lesson[] = [l01, l02, l03, l04, l05, l06, l07, l08, l09, l10, l11, l12];

export const LEVEL_LABELS: Record<Level, string> = {
  BEGINNER: 'Iniciante',
  INTERMEDIATE: 'Intermediário',
  ADVANCED: 'Avançado',
};

export const TRACKS: Record<Level, { id: string; title: string; description: string }> = {
  BEGINNER: {
    id: 'trilha-essencial',
    title: 'Trilha essencial',
    description: 'Começa pelo funcionamento da IA e pelos primeiros passos, com explicações extras e exercícios guiados.',
  },
  INTERMEDIATE: {
    id: 'trilha-pratica',
    title: 'Trilha prática',
    description: 'Revisa os fundamentos e aprofunda técnicas de prompt e aplicações no RH, incluindo automação de tarefas.',
  },
  ADVANCED: {
    id: 'trilha-avancada',
    title: 'Trilha avançada',
    description: 'Vai direto às técnicas, com desafios extras, critérios mais exigentes e um projeto final de governança.',
  },
};

const byId = new Map(LESSONS.map((l) => [l.id, l]));

export const findLesson = (id: string): Lesson | undefined => byId.get(id);

export const lessonsForLevel = (level: Level): Lesson[] => LESSONS.filter((l) => l.levels.includes(level));

/** Trilha atribuída a um nível: identificador e lista ordenada de aulas (gravados no perfil do participante). */
export function buildTrack(level: Level) {
  const lessons = lessonsForLevel(level);
  return {
    track: TRACKS[level].id,
    lessonIds: lessons.map((l) => l.id),
    minutes: lessons.reduce((sum, l) => sum + l.minutes, 0),
  };
}
