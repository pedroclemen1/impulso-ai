import { useQuery } from '@tanstack/react-query';
import { AchievementItem } from '@/components/Insights';
import { QueryState } from '@/components/common/States';
import { ProgressBar } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import type { Achievement, Stats } from '@/types';

/** Minhas conquistas: marcos já alcançados e o progresso nos próximos. */
export default function AchievementsPage() {
  const query = useQuery({ queryKey: ['achievements'], queryFn: () => api.get<{ achievements: Achievement[]; stats: Stats }>('/learning/achievements') });
  return (
    <QueryState query={query}>
      {({ achievements }) => {
        const earned = achievements.filter((a) => a.earned).sort((a, b) => (b.earnedAt ?? '').localeCompare(a.earnedAt ?? ''));
        const locked = achievements.filter((a) => !a.earned).sort((a, b) => b.progress.current / b.progress.target - a.progress.current / a.progress.target);
        return (
          <>
            <h1 className="text-2xl font-semibold">Minhas conquistas</h1>
            <p className="mt-1 text-muted-foreground">Marcos da sua prática: envios, aulas concluídas, notas altas e dias seguidos de estudo.</p>

            <Card className="mt-6">
              <p className="text-sm font-medium">
                {earned.length} de {achievements.length} conquistas
              </p>
              <ProgressBar value={(earned.length / achievements.length) * 100} label="Conquistas desbloqueadas" className="mt-2" />
            </Card>

            {earned.length > 0 && (
              <section className="mt-8" aria-labelledby="conquistadas">
                <h2 id="conquistadas" className="font-semibold">
                  Conquistadas
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {earned.map((a) => (
                    <AchievementItem key={a.id} a={a} />
                  ))}
                </div>
              </section>
            )}

            {locked.length > 0 && (
              <section className="mt-8" aria-labelledby="proximas">
                <h2 id="proximas" className="font-semibold">
                  Próximas conquistas
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {locked.map((a) => (
                    <AchievementItem key={a.id} a={a} showProgress />
                  ))}
                </div>
              </section>
            )}
          </>
        );
      }}
    </QueryState>
  );
}
