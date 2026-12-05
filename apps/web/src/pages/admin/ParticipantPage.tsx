import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/auth';
import { Alert, QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatDateTime, formatMinutes } from '@/lib/utils';
import type { LessonStatus, ParticipantDetail } from '@/types';

const LESSON_STATUS: Record<LessonStatus, string> = { NOT_STARTED: 'Não iniciada', IN_PROGRESS: 'Em andamento', COMPLETED: 'Concluída' };

export default function ParticipantPage() {
  const { id = '' } = useParams();
  const query = useQuery({ queryKey: ['participant', id], queryFn: () => api.get<ParticipantDetail>(`/admin/participants/${id}`) });
  return (
    <>
      <Link to="/admin" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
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
  const { user, profile, lessons } = data;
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
  const completed = lessons.filter((l) => l.status === 'COMPLETED').length;

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{user.name}</h1>
          <p className="text-muted-foreground">{user.email}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {user.role === 'ADMIN' && <Badge variant="muted">Administrador</Badge>}
            <Badge variant={user.active ? 'success' : 'warning'}>{user.active ? 'Ativo' : 'Inativo'}</Badge>
            <span className="text-sm text-muted-foreground">Último acesso: {formatDateTime(user.lastLoginAt)}</span>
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
      {error && (
        <div className="mt-4">
          <Alert>{error}</Alert>
        </div>
      )}

      {user.role === 'STUDENT' &&
        (profile ? (
          <>
            <Card className="mt-6">
              <dl className="grid gap-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Nível</dt>
                  <dd className="font-medium">
                    {profile.levelLabel}
                    {profile.level !== profile.recommendedLevel && <span className="block font-normal text-muted-foreground">ajustado pelo participante</span>}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Trilha</dt>
                  <dd className="font-medium">
                    {profile.trackTitle} ({formatMinutes(profile.minutes)})
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Início</dt>
                  <dd className="font-medium">{formatDate(profile.startedAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Conclusão</dt>
                  <dd className="font-medium">{profile.completedAt ? formatDate(profile.completedAt) : 'Em andamento'}</dd>
                </div>
              </dl>
              <p className="mt-5 text-sm font-medium">
                {completed} de {lessons.length} aulas concluídas
              </p>
              <ProgressBar value={lessons.length ? (completed / lessons.length) * 100 : 0} label="Progresso no curso" className="mt-2" />
            </Card>

            <h2 className="mt-8 text-lg font-semibold">Aulas</h2>
            <div className="mt-3 overflow-x-auto rounded-xl border bg-card">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b bg-muted/50 text-left text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Aula</th>
                    <th scope="col" className="px-4 py-3 font-medium">Situação</th>
                    <th scope="col" className="px-4 py-3 font-medium">Envios</th>
                    <th scope="col" className="px-4 py-3 font-medium">Melhor nota</th>
                    <th scope="col" className="px-4 py-3 font-medium">Último feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lessons.map((l, i) => (
                    <tr key={l.id} className="align-top">
                      <td className="px-4 py-3 font-medium">
                        {i + 1}. {l.title}
                      </td>
                      <td className="px-4 py-3">{LESSON_STATUS[l.status]}</td>
                      <td className="px-4 py-3">{l.attempts}</td>
                      <td className="px-4 py-3">{l.bestScore ?? '-'}</td>
                      <td className="max-w-sm px-4 py-3 text-muted-foreground">
                        {l.lastFeedback ? (
                          <>
                            {l.lastFeedback.summary}
                            {l.lastFeedback.source === 'FALLBACK' && <span className="block text-xs">Feedback simplificado (sem IA)</span>}
                          </>
                        ) : (
                          '-'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="mt-6 rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">
            Esta pessoa ainda não fez o primeiro acesso nem respondeu ao questionário inicial.
          </p>
        ))}

      <PasswordDialog userId={user.id} open={passwordOpen} onOpenChange={setPasswordOpen} />
    </>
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
