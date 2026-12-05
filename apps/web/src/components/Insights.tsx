import { Award, BookCheck, Compass, Flame, Lock, Map as MapIcon, Medal, RefreshCw, Sparkles, Star, TrendingUp, Trophy, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn, formatDate } from '@/lib/utils';
import type { Achievement } from '@/types';

/** Indicador do painel: rótulo, valor em destaque e uma linha de contexto. */
export function StatCard({ label, value, hint, icon: Icon }: { label: string; value: ReactNode; hint?: ReactNode; icon: LucideIcon }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{label}</p>
        <Icon className="h-4 w-4 text-primary" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </Card>
  );
}

const ICONS: Record<string, LucideIcon> = {
  compass: Compass,
  sparkles: Sparkles,
  'book-check': BookCheck,
  'trending-up': TrendingUp,
  medal: Medal,
  star: Star,
  refresh: RefreshCw,
  flame: Flame,
  trophy: Trophy,
  map: MapIcon,
};

export function AchievementIcon({ icon, earned, className }: { icon: string; earned: boolean; className?: string }) {
  const Icon = earned ? (ICONS[icon] ?? Award) : Lock;
  return (
    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', earned ? 'bg-amber-100 text-amber-700' : 'bg-muted text-muted-foreground', className)} aria-hidden>
      <Icon className="h-5 w-5" />
    </span>
  );
}

/** Conquista em linha: ícone, título, descrição e data (ou progresso, se ainda bloqueada). */
export function AchievementItem({ a, showProgress = false }: { a: Achievement; showProgress?: boolean }) {
  const { current, target } = a.progress;
  return (
    <div className={cn('flex items-start gap-3 rounded-lg border bg-card p-3', !a.earned && 'bg-muted/30')}>
      <AchievementIcon icon={a.icon} earned={a.earned} />
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm font-medium', !a.earned && 'text-muted-foreground')}>{a.title}</p>
        <p className="text-xs text-muted-foreground">{a.description}</p>
        {a.earned ? (
          <p className="mt-1 text-xs text-amber-700">Conquistada em {formatDate(a.earnedAt)}</p>
        ) : (
          showProgress &&
          target > 1 && (
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={current} aria-valuemin={0} aria-valuemax={target} aria-label={`${a.title}: ${current} de ${target}`}>
                <div className="h-full rounded-full bg-primary" style={{ width: `${(current / target) * 100}%` }} />
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">
                {current}/{target}
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
