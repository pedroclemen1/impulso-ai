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

/** Curso inicial, criado pelo seed em uma instalação nova. Depois disso é editado pela administração. */
export const DEFAULT_COURSE_ID = 'ia-para-rh';

export const COURSE = {
  title: 'IA na prática para RH e recrutamento',
  description:
    'Aprenda a usar inteligência artificial de forma prática e responsável no dia a dia de Recursos Humanos: prompts, vagas, currículos, entrevistas, comunicação com candidatos, automação, riscos e LGPD.',
};

/** Aulas do curso inicial, na ordem. Cada trilha usa um subconjunto desta lista, na mesma ordem. */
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
    description: 'Explicações extras, exemplos simples e exercícios guiados passo a passo.',
  },
  INTERMEDIATE: {
    id: 'trilha-pratica',
    title: 'Trilha prática',
    description: 'Revisão rápida dos fundamentos e foco nas aplicações práticas no RH.',
  },
  ADVANCED: {
    id: 'trilha-avancada',
    title: 'Trilha avançada',
    description: 'Vai direto às técnicas, com desafios extras e critérios de avaliação mais exigentes.',
  },
};

/** Trilha de um nível: as aulas que incluem o nível, na ordem recebida. */
export const trackFor = <T extends { levels: readonly Level[] }>(lessons: readonly T[], level: Level): T[] => lessons.filter((l) => l.levels.includes(level));
