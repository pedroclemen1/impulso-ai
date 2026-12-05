/**
 * Competências desenvolvidas nos cursos. Cada aula indica quais competências trabalha, e o nível de cada
 * competência cresce conforme a pessoa conclui essas aulas (veja `competencyProfile` em insights.ts).
 * As chaves são gravadas nas aulas, então não devem mudar. Os nomes e descrições podem mudar livremente.
 */
export const COMPETENCIES = [
  { key: 'fundamentos', name: 'Fundamentos de IA', description: 'Entender como a IA generativa funciona, o que ela faz bem e onde falha.' },
  { key: 'prompts', name: 'Elaboração de prompts', description: 'Escrever pedidos claros, com contexto, formato e exemplos.' },
  { key: 'recrutamento', name: 'Recrutamento e seleção', description: 'Usar a IA em vagas, currículos e entrevistas, com critérios justos.' },
  { key: 'comunicacao', name: 'Comunicação com candidatos', description: 'Redigir mensagens claras, empáticas e consistentes com apoio da IA.' },
  { key: 'automacao', name: 'Automação e produtividade', description: 'Identificar tarefas repetitivas e organizar fluxos de trabalho com IA.' },
  { key: 'etica', name: 'Ética, riscos e LGPD', description: 'Checar alucinações e vieses, proteger dados e manter a decisão humana.' },
] as const;

export type CompetencyKey = (typeof COMPETENCIES)[number]['key'];
export const COMPETENCY_KEYS = COMPETENCIES.map((c) => c.key) as [CompetencyKey, ...CompetencyKey[]];
