import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Circle, CircleDot, Flame, Send, Target } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/auth';
import { ActivityHeatmap } from '@/components/ActivityHeatmap';
import { FeedbackView } from '@/components/FeedbackView';
import { CompetencyPanel } from '@/components/CompetencyPanel';
import { AchievementItem, StatCard } from '@/components/Insights';
import { Alert, QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/utils';
import type { LessonStatus, ParticipantDetail } from '@/types';

const LESSON_STATUS: Record<LessonStatus, string> = { NOT_STARTED: 'Não iniciada', IN_PROGRESS: 'Em andamento', COMPLETED: 'Concluída' };
const days = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

export default function ParticipantPage() {
  const { id = '' } = useParams();
  const query = useQuery({ queryKey: ['participant', id], queryFn: () => api.get<ParticipantDetail>(`/admin/participants/${id}`) });
  return (
    <>
      <Link to="/admin/participantes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Participantes
      </Link>
      <div className="mt-4">
        <QueryState query={query}>{(data) => <Detail data={data} />}</QueryState>
      </div>
    </>
  );
}

function Detail({ data }: { data: ParticipantDetail }) {
  const { user, profile } = data;
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = useMutation({
    mutationFn: () => api.patch(`/admin/participants/${user.id}`, { active: !user.active }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['participant', user.id] });
      qc.invalidateQueries({ queryKey: ['participants'] });
    },
    onError: (e) => setError(errorMessage(e)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{user.name}</h1>
          <p className="text-muted-foreground">{user.email}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {user.role === 'ADMIN' && <Badge variant="muted">Administrador</Badge>}
            <Badge variant={user.active ? 'success' : 'warning'}>{user.active ? 'Ativo' : 'Inativo'}</Badge>
            <span className="text-sm text-muted-foreground">
              Conta criada em {formatDate(user.createdAt)} · último acesso: {formatDateTime(user.lastLoginAt)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setPasswordOpen(true)}>
            Definir nova senha
          </Button>
          {user.id !== me?.id && (
            <Button
              variant={user.active ? 'destructive' : 'outline'}
              loading={toggle.isPending}
              onClick={() => {
                if (!user.active || window.confirm(`Desativar o acesso de ${user.name}? As sessões abertas serão encerradas.`)) toggle.mutate();
              }}
            >
              {user.active ? 'Desativar acesso' : 'Reativar acesso'}
            </Button>
          )}
        </div>
      </div>
      {error && <Alert>{error}</Alert>}

      {user.role === 'STUDENT' &&
        (profile ? (
          <StudentView data={data} profile={profile} />
        ) : (
          <p className="rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">
            Esta pessoa ainda não fez o primeiro acesso nem respondeu ao questionário de nivelamento.
          </p>
        ))}

      <PasswordDialog userId={user.id} open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}

function StudentView({ data, profile }: { data: ParticipantDetail; profile: NonNullable<ParticipantDetail['profile']> }) {
  const { stats, activity, achievements, courses } = data;
  const earned = achievements.filter((a) => a.earned);
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-2">
          <h2 className="font-semibold">Perfil</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Nível</dt>
              <dd className="font-medium">
                {profile.levelLabel}
                {profile.level !== profile.recommendedLevel && <span className="block text-xs font-normal text-muted-foreground">ajustado pela pessoa</span>}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Trilha</dt>
              <dd className="font-medium">{profile.trackTitle}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Cargo</dt>
              <dd className="font-medium">{profile.jobTitle ?? 'Não informado'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Nivelamento em</dt>
              <dd className="font-medium">{formatDate(profile.startedAt)}</dd>
            </div>
          </dl>
        </Card>

        <Card className="lg:col-span-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">Questionário de nivelamento</h2>
            {profile.questionnaire.points !== null && (
              <span className="text-sm text-muted-foreground">
                {profile.questionnaire.points} de {profile.questionnaire.maxPoints} pontos
              </span>
            )}
          </div>
          <ol className="mt-3 space-y-3 text-sm">
            {profile.questionnaire.answers.map((a, i) => (
              <li key={a.question}>
                <p className="text-muted-foreground">
                  {i + 1}. {a.question}
                </p>
                <p className="font-medium">
                  {a.answer ?? 'Sem resposta'}
                  {a.points !== null && <span className="font-normal text-muted-foreground"> ({a.points} {a.points === 1 ? 'ponto' : 'pontos'})</span>}
                </p>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Aulas concluídas" value={stats.completedLessons} icon={CheckCircle2} hint={`${courses.length} ${courses.length === 1 ? 'curso iniciado' : 'cursos iniciados'}`} />
        <StatCard label="Exercícios enviados" value={stats.submissions} icon={Send} hint={`${days(stats.activeDays)} com prática`} />
        <StatCard label="Nota média" value={stats.averageScore ?? '-'} icon={Target} hint="Melhor nota de cada aula concluída" />
        <StatCard label="Sequência atual" value={days(stats.currentStreak)} icon={Flame} hint={`Recorde: ${days(stats.longestStreak)}`} />
      </div>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Atividade</h2>
          <p className="text-sm text-muted-foreground">{activity.total === 1 ? '1 envio' : `${activity.total} envios`} nos últimos 12 meses</p>
        </div>
        <ActivityHeatmap activity={activity} />
      </Card>

      <section aria-labelledby="competencias">
        <h2 id="competencias" className="mb-3 font-semibold">
          Competências
        </h2>
        <CompetencyPanel competencies={data.competencies} />
      </section>

      <section aria-labelledby="conquistas">
        <h2 id="conquistas" className="font-semibold">
          Conquistas <span className="font-normal text-muted-foreground">({earned.length} de {achievements.length})</span>
        </h2>
        {earned.length ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {earned.map((a) => (
              <AchievementItem key={a.id} a={a} />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Nenhuma conquista ainda.</p>
        )}
      </section>

      <section aria-labelledby="cursos" className="space-y-4">
        <h2 id="cursos" className="font-semibold">
          Cursos
        </h2>
        {courses.length ? (
          courses.map((c) => <CourseBlock key={c.id} course={c} />)
        ) : (
          <p className="rounded-xl border border-dashed px-6 py-8 text-center text-sm text-muted-foreground">Ainda não começou nenhum curso.</p>
        )}
      </section>
    </>
  );
}

function CourseBlock({ course: c }: { course: ParticipantDetail['courses'][number] }) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold">{c.title}</h3>
          <p className="text-sm text-muted-foreground">
            {c.completed} de {c.total} aulas concluídas{c.averageScore !== null ? ` · nota média ${c.averageScore}` : ''}
            {c.startedAt ? ` · início em ${formatDate(c.startedAt)}` : ''}
            {c.completedAt ? ` · concluído em ${formatDate(c.completedAt)}` : ''}
          </p>
        </div>
        <div className="flex gap-2">
          {!c.published && <Badge variant="muted">Despublicado</Badge>}
          {c.status === 'COMPLETED' ? <Badge variant="success">Concluído</Badge> : <Badge>Em andamento</Badge>}
        </div>
      </div>
      <ProgressBar value={c.percent} label={`Progresso em ${c.title}`} className="mt-3" />

      <ol className="mt-5 divide-y rounded-lg border">
        {c.lessons.map((l, i) => (
          <li key={l.id}>
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                {l.status === 'COMPLETED' ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-success" aria-hidden />
                ) : l.status === 'IN_PROGRESS' ? (
                  <CircleDot className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                ) : (
                  <Circle className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {i + 1}. {l.title}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {LESSON_STATUS[l.status]} · {l.attempts} {l.attempts === 1 ? 'envio' : 'envios'}
                    {l.bestScore !== null ? ` · melhor nota ${l.bestScore}` : ''}
                    {l.completedAt ? ` · concluída em ${formatDate(l.completedAt)}` : ''}
                  </span>
                </span>
                {l.submissions.length > 0 && <span className="text-sm text-primary group-open:hidden">Ver envios</span>}
              </summary>
              <div className="space-y-4 border-t bg-muted/20 px-4 py-4">
                {l.submissions.length ? (
                  [...l.submissions].reverse().map((s) => (
                    <div key={s.attempt} className="rounded-lg border bg-card p-4">
                      <p className="text-sm font-medium">
                        Envio {s.attempt} · {formatDateTime(s.createdAt)}
                        <span className="font-normal text-muted-foreground"> · {s.source === 'AI' ? `avaliado por IA${s.model ? ` (${s.model})` : ''}` : 'avaliador local, sem IA'}</span>
                      </p>
                      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">Resposta</p>
                      <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">{s.answer}</p>
                      <p className="mb-2 mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">Feedback</p>
                      <FeedbackView submission={s} compact />
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhum envio nesta aula.</p>
                )}
              </div>
            </details>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function PasswordDialog({ userId, open, onOpenChange }: { userId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const mutation = useMutation({
    mutationFn: () => api.patch(`/admin/participants/${userId}`, { password }),
    onSuccess: () => setDone(true),
    onError: (e) => setError(errorMessage(e)),
  });
  const close = (value: boolean) => {
    if (!value) {
      setPassword('');
      setError(null);
      setDone(false);
    }
    onOpenChange(value);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    mutation.mutate();
  };
  return (
    <Dialog open={open} onOpenChange={close} title="Definir nova senha" description="As sessões abertas da pessoa serão encerradas.">
      {done ? (
        <div className="space-y-4">
          <Alert tone="success">Senha definida. Informe a nova senha à pessoa por um canal seguro.</Alert>
          <Button className="w-full" onClick={() => close(false)}>
            Fechar
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Nova senha" hint="Ao menos 8 caracteres, com letras e números.">
            <Input type="text" required minLength={8} autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" loading={mutation.isPending}>
            Salvar
          </Button>
        </form>
      )}
    </Dialog>
  );
}
