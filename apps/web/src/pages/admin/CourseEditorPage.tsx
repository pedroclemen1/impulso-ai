import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Alert, QueryState } from '@/components/common/States';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Textarea } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { formatMinutes } from '@/lib/utils';
import { LEVEL_LABELS, LEVELS, type AdminCourseDetail } from '@/types';

export default function CourseEditorPage() {
  const { courseId = '' } = useParams();
  const query = useQuery({ queryKey: ['admin-course', courseId], queryFn: () => api.get<AdminCourseDetail>(`/admin/courses/${courseId}`) });
  return (
    <>
      <Link to="/admin/cursos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Cursos
      </Link>
      <div className="mt-4">
        <QueryState query={query}>{(data) => <Editor key={data.course.id} data={data} />}</QueryState>
      </div>
    </>
  );
}

function Editor({ data }: { data: AdminCourseDetail }) {
  const { course, lessons, levelCounts, participants } = data;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [title, setTitle] = useState(course.title);
  const [description, setDescription] = useState(course.description);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [removingCourse, setRemovingCourse] = useState(false);
  const [removingLesson, setRemovingLesson] = useState<AdminCourseDetail['lessons'][number] | null>(null);

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['admin-course', course.id] }), qc.invalidateQueries({ queryKey: ['admin-courses'] })]);
  const onError = (e: unknown) => setMessage({ tone: 'error', text: errorMessage(e) });

  const save = useMutation({
    mutationFn: () => api.patch(`/admin/courses/${course.id}`, { title, description }),
    onSuccess: async () => {
      await refresh();
      setMessage({ tone: 'success', text: 'Curso salvo.' });
    },
    onError,
  });
  const publish = useMutation({
    mutationFn: () => api.patch(`/admin/courses/${course.id}`, { published: !course.published }),
    onSuccess: async () => {
      await refresh();
      setMessage({ tone: 'success', text: course.published ? 'O curso voltou para rascunho e saiu do catálogo.' : 'Curso publicado. Ele já aparece no catálogo dos participantes.' });
    },
    onError,
  });
  const reorder = useMutation({
    mutationFn: (lessonIds: string[]) => api.post(`/admin/courses/${course.id}/reorder`, { lessonIds }),
    onSuccess: refresh,
    onError,
  });
  const move = (index: number, delta: number) => {
    const ids = lessons.map((l) => l.id);
    [ids[index], ids[index + delta]] = [ids[index + delta], ids[index]];
    reorder.mutate(ids);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    save.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold">{course.title}</h1>
            {course.published ? <Badge variant="success">Publicado</Badge> : <Badge variant="muted">Rascunho</Badge>}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {participants
              ? `${participants} ${participants === 1 ? 'participante já começou' : 'participantes já começaram'} este curso. Alterações nas aulas valem para todos.`
              : 'Nenhum participante começou este curso ainda.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant={course.published ? 'outline' : 'default'} loading={publish.isPending} onClick={() => publish.mutate()}>
            {course.published ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {course.published ? 'Voltar para rascunho' : 'Publicar curso'}
          </Button>
          <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setRemovingCourse(true)}>
            <Trash2 aria-hidden />
            Excluir curso
          </Button>
        </div>
      </div>

      {message && <Alert tone={message.tone}>{message.text}</Alert>}

      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Título">
            <Input required minLength={3} maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Descrição">
            <Textarea required minLength={10} maxLength={1000} rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <Button type="submit" loading={save.isPending} disabled={title === course.title && description === course.description}>
            Salvar dados do curso
          </Button>
        </form>
      </Card>

      <section aria-labelledby="aulas">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="aulas" className="text-lg font-semibold">
              Aulas
            </h2>
            <p className="text-sm text-muted-foreground">
              Aulas por nível: {LEVELS.map((l) => `${LEVEL_LABELS[l].toLowerCase()} ${levelCounts[l]}`).join(', ')}. Cada participante vê só as aulas do próprio nível.
            </p>
          </div>
          <Link to={`/admin/cursos/${course.id}/aulas/nova`} className={buttonVariants()}>
            <Plus aria-hidden />
            Nova aula
          </Link>
        </div>

        {lessons.length ? (
          <ol className="mt-4 divide-y rounded-xl border bg-card">
            {lessons.map((l, i) => (
              <li key={l.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="w-6 text-sm font-medium text-muted-foreground">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/cursos/${course.id}/aulas/${l.id}`} className="font-medium hover:text-primary hover:underline">
                    {l.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {l.levels.map((level) => (
                      <Badge key={level} variant="muted">
                        {LEVEL_LABELS[level]}
                      </Badge>
                    ))}
                    <span className="text-xs text-muted-foreground">{formatMinutes(l.minutes)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" aria-label={`Subir ${l.title}`} disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)}>
                    <ArrowUp />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Descer ${l.title}`} disabled={i === lessons.length - 1 || reorder.isPending} onClick={() => move(i, 1)}>
                    <ArrowDown />
                  </Button>
                  <Link to={`/admin/cursos/${course.id}/aulas/${l.id}`} className={buttonVariants({ variant: 'ghost', size: 'icon' })} aria-label={`Editar ${l.title}`}>
                    <Pencil />
                  </Link>
                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" aria-label={`Excluir ${l.title}`} onClick={() => setRemovingLesson(l)}>
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">Este curso ainda não tem aulas. Crie a primeira aula para poder publicá-lo.</p>
        )}
      </section>

      <ConfirmDialog
        open={removingCourse}
        onOpenChange={setRemovingCourse}
        title="Excluir curso"
        description={`"${course.title}" e as ${lessons.length} aulas serão apagados${participants ? `, junto com o progresso e os envios de ${participants} ${participants === 1 ? 'participante' : 'participantes'}` : ''}. Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir curso"
        onConfirm={async () => {
          await api.del(`/admin/courses/${course.id}`);
          await qc.invalidateQueries({ queryKey: ['admin-courses'] });
          navigate('/admin/cursos', { replace: true });
        }}
      />
      <ConfirmDialog
        open={!!removingLesson}
        onOpenChange={(open) => !open && setRemovingLesson(null)}
        title="Excluir aula"
        description={removingLesson ? `"${removingLesson.title}" será apagada, junto com o progresso e os envios dos participantes nesta aula. Esta ação não pode ser desfeita.` : ''}
        confirmLabel="Excluir aula"
        onConfirm={async () => {
          await api.del(`/admin/lessons/${removingLesson!.id}`);
          await refresh();
        }}
      />
    </div>
  );
}
