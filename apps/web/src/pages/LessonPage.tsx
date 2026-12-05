import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lightbulb, Target } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/auth';
import { Markdown } from '@/components/common/Markdown';
import { Alert, QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { scoreLabel } from '@/lib/utils';
import type { LessonData, LessonProgress, Submission } from '@/types';

const MIN_CHARS = 20;
const MAX_CHARS = 6000;

export default function LessonPage() {
  const { lessonId = '' } = useParams();
  const query = useQuery({ queryKey: ['lesson', lessonId], queryFn: () => api.get<LessonData>(`/learning/lessons/${lessonId}`) });
  return <QueryState query={query}>{(data) => <Lesson key={lessonId} data={data} />}</QueryState>;
}

function Section({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  const id = `etapa-${step}`;
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="flex items-center gap-3 text-lg font-semibold">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm text-primary" aria-hidden>
          {step}
        </span>
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Lesson({ data }: { data: LessonData }) {
  const { lesson, position, progress, latest, reference } = data;
  const { exercise } = lesson;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [answer, setAnswer] = useState(latest?.answer ?? '');
  const [error, setError] = useState<string | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [focusFeedback, setFocusFeedback] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    if (focusFeedback && latest) {
      feedbackRef.current?.focus();
      setFocusFeedback(false);
    }
  }, [focusFeedback, latest]);

  const submit = useMutation({
    mutationFn: () => api.post<{ submission: Submission; progress: LessonProgress; reference: string }>(`/learning/lessons/${lesson.id}/submissions`, { answer }),
    onSuccess: (res) => {
      qc.setQueryData<LessonData>(['lesson', lesson.id], (old) => old && { ...old, latest: res.submission, progress: res.progress, reference: res.reference });
      qc.invalidateQueries({ queryKey: ['course'] });
      setFocusFeedback(true);
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const complete = useMutation({
    mutationFn: () => api.post<{ courseCompleted: boolean; nextLessonId: string | null }>(`/learning/lessons/${lesson.id}/complete`),
    onSuccess: async (res) => {
      await qc.invalidateQueries({ queryKey: ['course'] });
      qc.invalidateQueries({ queryKey: ['lesson', lesson.id] });
      if (res.courseCompleted) await refresh();
      navigate(!res.courseCompleted && res.nextLessonId ? `/curso/aulas/${res.nextLessonId}` : '/curso');
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const attemptsLeft = progress.maxAttempts - progress.attempts;
  const completed = progress.status === 'COMPLETED';
  const label = exercise.kind === 'PROMPT' ? 'Seu prompt' : 'Sua resposta';

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (answer.trim().length < MIN_CHARS) return setError(`Escreva ao menos ${MIN_CHARS} caracteres.`);
    submit.mutate();
  };

  return (
    <article>
      <Link to="/curso" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Voltar ao curso
      </Link>
      <p className="mt-6 text-sm font-medium text-primary">
        Aula {position.index} de {position.total} · {lesson.title.toLowerCase().includes(lesson.topic.toLowerCase()) ? '' : `${lesson.topic} · `}
        {lesson.minutes} min
      </p>
      <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{lesson.title}</h1>
      <p className="mt-4 flex gap-2 rounded-lg bg-accent px-4 py-3 text-sm text-accent-foreground">
        <Target className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        <span>
          <strong>Objetivo:</strong> {lesson.objective}
        </span>
      </p>

      <Section step={1} title="Explicação">
        <Markdown>{lesson.explanation}</Markdown>
        {lesson.note && (
          <div className="mt-6 rounded-lg border-l-4 border-primary bg-accent/60 px-4 py-3">
            <p className="flex items-center gap-2 font-semibold">
              <Lightbulb className="h-4 w-4 text-primary" aria-hidden />
              {lesson.note.title}
            </p>
            <Markdown className="mt-2">{lesson.note.body}</Markdown>
          </div>
        )}
      </Section>

      <Section step={2} title="Exemplo no RH">
        <Markdown>{lesson.example}</Markdown>
      </Section>

      <Section step={3} title="Estudo de caso">
        <Card>
          <Markdown>{lesson.caseStudy}</Markdown>
        </Card>
      </Section>

      <Section step={4} title="Exercício prático">
        <Markdown>{exercise.task}</Markdown>
        {exercise.steps.length > 0 && (
          <div className="mt-4">
            <p className="font-medium">Passo a passo</p>
            <ol className="mt-2 list-decimal space-y-1 pl-6 text-foreground/90">
              {exercise.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
        )}
        {exercise.challenge && (
          <div className="mt-4 rounded-lg border border-primary/30 px-4 py-3">
            <p className="font-medium">Desafio do nível avançado</p>
            <p className="mt-1 text-foreground/90">{exercise.challenge}</p>
          </div>
        )}
        <details className="mt-4 rounded-lg border px-4 py-3">
          <summary className="cursor-pointer font-medium">Como sua resposta será avaliada</summary>
          <ul className="mt-2 space-y-1 text-sm">
            {exercise.criteria.map((c) => (
              <li key={c.name}>
                <strong>{c.name}:</strong> {c.description}
              </li>
            ))}
          </ul>
        </details>

        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <label htmlFor="resposta" className="block font-medium">
            {label}
          </label>
          <Textarea
            id="resposta"
            value={answer}
            maxLength={MAX_CHARS}
            placeholder={exercise.placeholder}
            aria-describedby="resposta-ajuda"
            onChange={(e) => setAnswer(e.target.value)}
            disabled={attemptsLeft <= 0 || submit.isPending}
          />
          <p id="resposta-ajuda" className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
            <span>Use apenas dados fictícios ou anonimizados.</span>
            <span>
              {answer.length}/{MAX_CHARS} caracteres · {attemptsLeft > 0 ? `${attemptsLeft} de ${progress.maxAttempts} envios disponíveis` : 'limite de envios atingido'}
            </span>
          </p>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" size="lg" className="w-full sm:w-auto" loading={submit.isPending} disabled={attemptsLeft <= 0}>
            {submit.isPending ? 'Analisando sua resposta...' : latest ? 'Enviar nova versão' : 'Enviar e receber feedback'}
          </Button>
        </form>
      </Section>

      <Section step={5} title="Feedback">
        <div ref={feedbackRef} tabIndex={-1} aria-live="polite" className="focus:outline-none">
          {latest ? (
            <FeedbackView submission={latest} />
          ) : (
            <p className="text-muted-foreground">Envie o exercício para receber um feedback personalizado com base nos critérios da aula.</p>
          )}
        </div>

        {reference && (
          <details className="mt-6 rounded-lg border px-4 py-3">
            <summary className="cursor-pointer font-medium">Ver uma resposta de referência</summary>
            <p className="mt-2 text-sm text-muted-foreground">Um caminho possível, não o único. Compare com a sua e aproveite o que fizer sentido.</p>
            <Markdown className="mt-3">{reference}</Markdown>
          </details>
        )}

        {latest && (
          <div className="mt-8 flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center">
            {completed ? (
              <>
                <p className="flex items-center gap-2 font-medium text-success">
                  <CheckCircle2 className="h-5 w-5" aria-hidden />
                  Aula concluída
                </p>
                <Link to={position.nextId ? `/curso/aulas/${position.nextId}` : '/curso'} className={buttonVariants({ className: 'sm:ml-auto' })}>
                  {position.nextId ? 'Próxima aula' : 'Voltar ao curso'}
                  <ArrowRight aria-hidden />
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Pode revisar e enviar de novo, ou concluir a aula quando estiver satisfeito.</p>
                <Button size="lg" className="sm:ml-auto" loading={complete.isPending} onClick={() => complete.mutate()}>
                  Concluir aula
                </Button>
              </>
            )}
          </div>
        )}
      </Section>
    </article>
  );
}

function FeedbackView({ submission }: { submission: Submission }) {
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
          <span className="text-4xl font-semibold">{score}</span>
          <span className="text-muted-foreground"> de 100</span>
        </p>
        <Badge variant={score >= 70 ? 'success' : score >= 50 ? 'warning' : 'muted'}>{scoreLabel(score)}</Badge>
        <span className="text-sm text-muted-foreground sm:ml-auto">Envio {submission.attempt}</span>
      </div>
      <p className="text-lg">{f.summary}</p>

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
