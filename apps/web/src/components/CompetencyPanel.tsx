import { CompetencyRadar } from '@/components/CompetencyRadar';
import { ProgressBar } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { Competency } from '@/types';

/** Radar e, ao lado, a lista com o valor, as aulas concluídas e a nota média de cada competência. */
export function CompetencyPanel({ competencies }: { competencies: Competency[] }) {
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="p-2 sm:p-6 lg:col-span-3 lg:self-start">
        <CompetencyRadar competencies={competencies} />
      </Card>
      <ul className="space-y-3 lg:col-span-2">
        {competencies.map((c) => (
          <li key={c.key} className="rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-medium">{c.name}</p>
              <p className="text-sm">
                <span className="font-semibold">{c.score}</span>
                <span className="text-muted-foreground">/100</span>
              </p>
            </div>
            <ProgressBar value={c.score} label={`${c.name}: ${c.score} de 100`} className="mt-2" />
            <p className="mt-2 text-xs text-muted-foreground">
              {c.total
                ? `${c.completed} de ${c.total} ${c.total === 1 ? 'aula concluída' : 'aulas concluídas'}${c.averageScore !== null ? ` · nota média ${c.averageScore}` : ''}`
                : 'Nenhuma aula desta competência para o seu nível ainda.'}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{c.description}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
