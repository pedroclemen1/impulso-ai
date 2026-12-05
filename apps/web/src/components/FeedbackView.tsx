import { Check } from 'lucide-react';
import { Alert } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { scoreLabel } from '@/lib/utils';
import type { Submission } from '@/types';

/** Feedback de um envio: nota, critérios, pontos fortes, melhorias e próximo passo. */
export function FeedbackView({ submission, compact = false }: { submission: Submission; compact?: boolean }) {
  const { feedback: f, score } = submission;
  return (
    <div className="space-y-6">
      {f.notices.map((n) => (
        <Alert key={n} tone="warning">
          {n}
        </Alert>
      ))}
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p>
          <span className={compact ? 'text-2xl font-semibold' : 'text-4xl font-semibold'}>{score}</span>
          <span className="text-muted-foreground"> de 100</span>
        </p>
        <Badge variant={score >= 70 ? 'success' : score >= 50 ? 'warning' : 'muted'}>{scoreLabel(score)}</Badge>
        {!compact && <span className="text-sm text-muted-foreground sm:ml-auto">Envio {submission.attempt}</span>}
      </div>
      <p className={compact ? '' : 'text-lg'}>{f.summary}</p>

      <ul className="space-y-4">
        {f.criteria.map((c) => (
          <li key={c.key}>
            <div className="flex justify-between gap-3 text-sm font-medium">
              <span>{c.name}</span>
              <span>{c.score}</span>
            </div>
            <ProgressBar value={c.score} label={`${c.name}: ${c.score} de 100`} className="mt-1" />
            {c.comment && <p className="mt-1 text-sm text-muted-foreground">{c.comment}</p>}
          </li>
        ))}
      </ul>

      <div className="grid gap-6 sm:grid-cols-2">
        {f.strengths.length > 0 && (
          <div>
            <h3 className="font-semibold">O que funcionou</h3>
            <ul className="mt-2 space-y-2">
              {f.strengths.map((s) => (
                <li key={s} className="flex gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
        {f.improvements.length > 0 && (
          <div>
            <h3 className="font-semibold">O que melhorar</h3>
            <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">
              {f.improvements.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {f.nextStep && (
        <p className="rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
          <strong>Próximo passo:</strong> {f.nextStep}
        </p>
      )}
    </div>
  );
}
