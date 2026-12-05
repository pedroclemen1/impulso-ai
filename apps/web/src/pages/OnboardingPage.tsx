import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth';
import { Alert, QueryState } from '@/components/common/States';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { firstName } from '@/lib/utils';
import type { Level, LevelOption, Onboarding, Profile } from '@/types';

const optionClass =
  'flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm hover:bg-accent/50 has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring';

/** Primeiro acesso: questionário de nivelamento e confirmação do nível. */
export default function OnboardingPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['onboarding'], queryFn: () => api.get<Onboarding>('/learning/onboarding') });
  const [profile, setProfile] = useState<Profile | null>(null);

  return (
    <QueryState query={query}>
      {(data) =>
        profile ? (
          <LevelResult profile={profile} levels={data.levels} />
        ) : (
          <>
            <h1 className="text-2xl font-semibold">Olá, {firstName(user?.name)}. Vamos descobrir o seu nível.</h1>
            <p className="mt-2 text-muted-foreground">
              Responda a {data.questions.length} perguntas rápidas sobre sua experiência com inteligência artificial. Não existe resposta certa: elas servem para ajustar a quantidade e a profundidade das aulas em todos os cursos.
            </p>
            <Questionnaire data={data} onDone={setProfile} />
          </>
        )
      }
    </QueryState>
  );
}

function Questionnaire({ data, onDone }: { data: Onboarding; onDone: (p: Profile) => void }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [jobTitle, setJobTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => api.post<Profile>('/learning/onboarding', { answers, jobTitle: jobTitle || undefined }),
    onSuccess: onDone,
    onError: (e) => setError(errorMessage(e)),
  });
  const complete = data.questions.every((q) => answers[q.id]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(complete ? null : 'Responda a todas as perguntas para continuar.');
    if (complete) mutation.mutate();
  };

  return (
    <form onSubmit={submit} className="mt-8 space-y-6">
      {data.questions.map((q, i) => (
        <fieldset key={q.id} className="space-y-3">
          <legend className="font-medium">
            {i + 1}. {q.text}
          </legend>
          <div className="grid gap-2">
            {q.options.map((o) => (
              <label key={o.id} className={optionClass}>
                <input
                  type="radio"
                  name={q.id}
                  value={o.id}
                  checked={answers[q.id] === o.id}
                  onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.id }))}
                  className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <Field label="Seu cargo (opcional)" hint="Usado para contextualizar o feedback dos exercícios.">
        <Input value={jobTitle} maxLength={120} placeholder="Ex.: Analista de Recrutamento" onChange={(e) => setJobTitle(e.target.value)} />
      </Field>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" className="w-full sm:w-auto" loading={mutation.isPending}>
        Ver meu nível
      </Button>
    </form>
  );
}

function LevelResult({ profile, levels }: { profile: Profile; levels: LevelOption[] }) {
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [level, setLevel] = useState<Level>(profile.level);
  const [error, setError] = useState<string | null>(null);
  const start = useMutation({
    mutationFn: async () => {
      if (level !== profile.level) await api.patch('/learning/profile', { level });
      await refresh();
    },
    onSuccess: () => navigate('/painel', { replace: true }),
    onError: (e) => setError(errorMessage(e)),
  });
  const recommended = levels.find((t) => t.level === profile.recommendedLevel)!;

  return (
    <>
      <h1 className="text-2xl font-semibold">Seu nível está definido</h1>
      <Card className="mt-6 border-primary/40">
        <Badge>Nível {recommended.levelLabel.toLowerCase()}</Badge>
        <h2 className="mt-3 text-xl font-semibold">{recommended.title}</h2>
        <p className="mt-1 text-muted-foreground">{recommended.description}</p>
        <p className="mt-3 text-sm">Em cada curso, você recebe as aulas e os exercícios pensados para este nível.</p>
      </Card>

      <fieldset className="mt-8 space-y-3">
        <legend className="font-medium">Prefere outro nível? Você pode ajustar agora, antes de concluir a primeira aula.</legend>
        <div className="grid gap-2">
          {levels.map((t) => (
            <label key={t.level} className={optionClass}>
              <input type="radio" name="level" checked={level === t.level} onChange={() => setLevel(t.level)} className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
              <span>
                <span className="font-medium">
                  {t.levelLabel}: {t.title}
                </span>
                {t.level === profile.recommendedLevel && <span className="text-primary"> (recomendado)</span>}
                <span className="block text-muted-foreground">{t.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}
      <Button size="lg" className="mt-6 w-full sm:w-auto" loading={start.isPending} onClick={() => start.mutate()}>
        Ir para o meu painel
      </Button>
    </>
  );
}
