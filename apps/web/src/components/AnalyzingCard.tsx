import { Check, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

const STEPS = ['Lendo sua resposta', 'Comparando com o estudo de caso', 'Avaliando cada critério da aula', 'Escrevendo o feedback'];

/** Exibido enquanto a resposta é avaliada: indicador de carregamento e as etapas da análise. */
export function AnalyzingCard() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1500);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="rounded-xl border border-primary/30 bg-accent/40 p-5" role="status" aria-live="polite">
      <p className="flex items-center gap-2 font-medium">
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
        Analisando sua resposta
      </p>
      <ol className="mt-4 space-y-2 text-sm">
        {STEPS.map((label, i) => (
          <li key={label} className={cn('flex items-center gap-2', i > step ? 'text-muted-foreground/60' : i === step ? 'font-medium' : 'text-muted-foreground')}>
            {i < step ? (
              <Check className="h-4 w-4 text-success" aria-hidden />
            ) : i === step ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
            ) : (
              <span className="h-4 w-4 rounded-full border" aria-hidden />
            )}
            {label}
            {i === step && <span className="sr-only">, em andamento</span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
