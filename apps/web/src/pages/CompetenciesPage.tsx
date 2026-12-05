import { useQuery } from '@tanstack/react-query';
import { Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CompetencyPanel } from '@/components/CompetencyPanel';
import { QueryState } from '@/components/common/States';
import { api } from '@/lib/api';
import type { Competency, Profile } from '@/types';

/** Competências: radar com o nível de cada uma, atualizado a cada aula concluída. */
export default function CompetenciesPage() {
  const query = useQuery({ queryKey: ['competencies'], queryFn: () => api.get<{ profile: Profile; competencies: Competency[] }>('/learning/competencies') });
  return (
    <QueryState query={query}>
      {({ competencies }) => {
        // Próximo foco: a competência com menor nível que ainda tem aulas a concluir.
        const focus = competencies.filter((c) => c.completed < c.total).sort((a, b) => a.score - b.score)[0];
        return (
          <>
            <h1 className="text-2xl font-semibold">Competências</h1>
            <p className="mt-1 text-muted-foreground">Seu nível em cada competência, de 0 a 100. Ele cresce a cada aula concluída, de acordo com a nota que você tirou.</p>

            {focus && (
              <p className="mt-6 flex items-start gap-2 rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>
                  Próximo foco: <strong>{focus.name}</strong>.{' '}
                  {focus.total - focus.completed === 1 ? 'Falta 1 aula que desenvolve' : `Faltam ${focus.total - focus.completed} aulas que desenvolvem`} esta competência.{' '}
                  <Link to="/cursos" className="font-medium underline underline-offset-4">
                    Ir para os cursos
                  </Link>
                </span>
              </p>
            )}

            <div className="mt-6">
              <CompetencyPanel competencies={competencies} />
            </div>

            <section className="mt-8 max-w-3xl text-sm text-muted-foreground" aria-labelledby="como-calcula">
              <h2 id="como-calcula" className="font-semibold text-foreground">
                Como o nível é calculado
              </h2>
              <p className="mt-2">
                Cada aula desenvolve uma ou mais competências. O nível de uma competência é a soma das suas melhores notas nas aulas concluídas que a desenvolvem, dividida pelo total dessas aulas nos cursos disponíveis para o seu nível. Para chegar a 100, conclua todas elas com nota máxima.
              </p>
            </section>
          </>
        );
      }}
    </QueryState>
  );
}
