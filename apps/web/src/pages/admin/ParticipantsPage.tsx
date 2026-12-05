import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus } from 'lucide-react';
import { useDeferredValue, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alert, QueryState } from '@/components/common/States';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Select } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/utils';
import { LEVEL_LABELS, type ParticipantRow, type Role } from '@/types';

interface ParticipantsData {
  participants: ParticipantRow[];
  summary: { students: number; notStarted: number; inProgress: number; completed: number };
}

const STATUS: Record<NonNullable<ParticipantRow['status']>, { label: string; variant: 'muted' | 'default' | 'success' | 'warning' }> = {
  NOT_STARTED: { label: 'Questionário pendente', variant: 'warning' },
  STARTED: { label: 'Nível definido', variant: 'muted' },
  IN_PROGRESS: { label: 'Em andamento', variant: 'default' },
  COMPLETED: { label: 'Concluiu curso', variant: 'success' },
};

export default function ParticipantsPage() {
  const [search, setSearch] = useState('');
  const deferred = useDeferredValue(search.trim());
  const [creating, setCreating] = useState(false);
  const query = useQuery({
    queryKey: ['participants', deferred],
    queryFn: () => api.get<ParticipantsData>(`/admin/participants${deferred ? `?search=${encodeURIComponent(deferred)}` : ''}`),
    placeholderData: (prev) => prev,
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Participantes</h1>
          {query.data && <Summary {...query.data.summary} />}
        </div>
        <Button onClick={() => setCreating(true)}>
          <UserPlus aria-hidden />
          Novo participante
        </Button>
      </div>

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" aria-label="Buscar por nome ou e-mail" placeholder="Buscar por nome ou e-mail" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="mt-4">
        <QueryState query={query}>{(data) => <ParticipantsTable rows={data.participants} />}</QueryState>
      </div>

      <CreateParticipantDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Summary({ students, completed, inProgress, notStarted }: ParticipantsData['summary']) {
  return (
    <p className="mt-1 text-muted-foreground">
      {plural(students, 'participante', 'participantes')} · {plural(completed, 'concluiu', 'concluíram')} ao menos um curso · {inProgress} em andamento · {notStarted} com
      questionário pendente
    </p>
  );
}

function ParticipantsTable({ rows }: { rows: ParticipantRow[] }) {
  if (!rows.length) return <p className="rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">Nenhum participante encontrado.</p>;
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <table className="w-full min-w-[860px] text-sm">
        <thead className="border-b bg-muted/50 text-left text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Nome</th>
            <th scope="col" className="px-4 py-3 font-medium">Nível</th>
            <th scope="col" className="px-4 py-3 font-medium">Situação</th>
            <th scope="col" className="px-4 py-3 font-medium">Aulas concluídas</th>
            <th scope="col" className="px-4 py-3 font-medium">Cursos</th>
            <th scope="col" className="px-4 py-3 font-medium">Nota média</th>
            <th scope="col" className="px-4 py-3 font-medium">Último acesso</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-accent/40">
              <td className="px-4 py-3">
                <Link to={`/admin/participantes/${r.id}`} className="font-medium text-primary hover:underline">
                  {r.name}
                </Link>
                <span className="block text-muted-foreground">{r.email}</span>
                <span className="mt-1 flex gap-1">
                  {r.role === 'ADMIN' && <Badge variant="muted">Administrador</Badge>}
                  {!r.active && <Badge variant="warning">Inativo</Badge>}
                </span>
              </td>
              <td className="px-4 py-3">{r.level ? LEVEL_LABELS[r.level] : '-'}</td>
              <td className="px-4 py-3">{r.status ? <Badge variant={STATUS[r.status].variant}>{STATUS[r.status].label}</Badge> : '-'}</td>
              <td className="px-4 py-3 tabular-nums">{r.role === 'STUDENT' ? r.completedLessons : '-'}</td>
              <td className="px-4 py-3">
                {r.role === 'STUDENT' ? (
                  <>
                    {r.startedCourses} {r.startedCourses === 1 ? 'iniciado' : 'iniciados'}
                    <span className="block text-xs text-muted-foreground">
                      {r.completedCourses} {r.completedCourses === 1 ? 'concluído' : 'concluídos'}
                    </span>
                  </>
                ) : (
                  '-'
                )}
              </td>
              <td className="px-4 py-3">{r.averageScore ?? '-'}</td>
              <td className="px-4 py-3 text-muted-foreground">{formatDateTime(r.lastLoginAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CreateParticipantDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const qc = useQueryClient();
  const empty = { name: '', email: '', password: '', role: 'STUDENT' as Role };
  const [form, setForm] = useState(empty);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => api.post('/admin/participants', form),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['participants'] });
      setCreated(form.email);
      setForm(empty);
    },
    onError: (e) => setError(errorMessage(e)),
  });

  const close = (value: boolean) => {
    if (!value) {
      setForm(empty);
      setError(null);
      setCreated(null);
    }
    onOpenChange(value);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreated(null);
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={close} title="Novo participante" description="Envie o e-mail e a senha inicial à pessoa. Ela poderá trocar a senha depois de entrar.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nome completo">
          <Input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="E-mail">
          <Input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Senha inicial" hint="Ao menos 8 caracteres, com letras e números.">
          <Input type="text" required minLength={8} autoComplete="off" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </Field>
        <Field label="Perfil">
          <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            <option value="STUDENT">Participante (faz o curso)</option>
            <option value="ADMIN">Administrador (acompanha participantes)</option>
          </Select>
        </Field>
        {error && <Alert>{error}</Alert>}
        {created && <Alert tone="success">Conta criada para {created}. Você pode cadastrar outra pessoa.</Alert>}
        <Button type="submit" className="w-full" loading={mutation.isPending}>
          Criar conta
        </Button>
      </form>
    </Dialog>
  );
}
