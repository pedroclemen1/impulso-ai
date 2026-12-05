import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Alert, QueryState } from '@/components/common/States';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { formatDate, formatMinutes } from '@/lib/utils';
import { LEVEL_LABELS, LEVELS, type AdminCourseRow } from '@/types';

/** Cursos do catálogo: criar, editar, publicar e excluir. */
export default function CoursesAdminPage() {
  const query = useQuery({ queryKey: ['admin-courses'], queryFn: () => api.get<{ courses: AdminCourseRow[] }>('/admin/courses') });
  const [creating, setCreating] = useState(false);
  const [removing, setRemoving] = useState<AdminCourseRow | null>(null);
  const qc = useQueryClient();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Cursos</h1>
          <p className="mt-1 text-muted-foreground">Crie e edite os cursos do catálogo. Os participantes só veem os cursos publicados.</p>
        </div>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden />
          Novo curso
        </Button>
      </div>

      <div className="mt-6">
        <QueryState query={query}>
          {({ courses }) =>
            courses.length ? (
              <div className="grid gap-4">
                {courses.map((c) => (
                  <div key={c.id} className="rounded-xl border bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link to={`/admin/cursos/${c.id}`} className="text-lg font-semibold text-primary hover:underline">
                            {c.title}
                          </Link>
                          {c.published ? <Badge variant="success">Publicado</Badge> : <Badge variant="muted">Rascunho</Badge>}
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>
                      </div>
                      <div className="flex gap-2">
                        <Link to={`/admin/cursos/${c.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                          <Pencil aria-hidden />
                          Editar
                        </Link>
                        <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setRemoving(c)}>
                          <Trash2 aria-hidden />
                          Excluir
                        </Button>
                      </div>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {c.lessonCount} {c.lessonCount === 1 ? 'aula' : 'aulas'} ({LEVELS.map((l) => `${c.levelCounts[l]} ${LEVEL_LABELS[l].toLowerCase()}`).join(', ')}) · {formatMinutes(c.minutes)} ·{' '}
                      {c.participants} {c.participants === 1 ? 'participante' : 'participantes'} · atualizado em {formatDate(c.updatedAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">
                <BookOpen className="mx-auto mb-2 h-6 w-6" aria-hidden />
                Nenhum curso cadastrado. Crie o primeiro curso.
              </div>
            )
          }
        </QueryState>
      </div>

      <CreateCourseDialog open={creating} onOpenChange={setCreating} />
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title="Excluir curso"
        description={
          removing
            ? `"${removing.title}" e as ${removing.lessonCount} aulas serão apagados${removing.participants ? `, junto com o progresso e os envios de ${removing.participants} ${removing.participants === 1 ? 'participante' : 'participantes'}` : ''}. Esta ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Excluir curso"
        onConfirm={async () => {
          await api.del(`/admin/courses/${removing!.id}`);
          await qc.invalidateQueries({ queryKey: ['admin-courses'] });
        }}
      />
    </>
  );
}

function CreateCourseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => api.post<{ id: string }>('/admin/courses', { title, description }),
    onSuccess: ({ id }) => {
      qc.invalidateQueries({ queryKey: ['admin-courses'] });
      navigate(`/admin/cursos/${id}`);
    },
    onError: (e) => setError(errorMessage(e)),
  });
  const close = (value: boolean) => {
    if (!value) {
      setTitle('');
      setDescription('');
      setError(null);
    }
    onOpenChange(value);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    mutation.mutate();
  };
  return (
    <Dialog open={open} onOpenChange={close} title="Novo curso" description="O curso começa como rascunho. Depois de criar, adicione as aulas e publique.">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Título">
          <Input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="Descrição" hint="Uma ou duas frases sobre o que a pessoa vai aprender.">
          <Textarea required minLength={10} maxLength={1000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" className="w-full" loading={mutation.isPending}>
          Criar curso
        </Button>
      </form>
    </Dialog>
  );
}
