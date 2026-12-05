import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, QueryState } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input, Select, Textarea } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';
import { LEVEL_LABELS, LEVELS, type CompetencyOption, type LessonContent } from '@/types';

const NEW = 'nova';
const MARKDOWN_HINT = 'Aceita Markdown: **negrito**, listas com "-" e títulos com "###".';

/** Estado do formulário: listas editadas como texto (um item por linha ou separados por vírgula). */
interface FormState extends Omit<LessonContent, 'exercise'> {
  exercise: Omit<LessonContent['exercise'], 'beginnerSteps' | 'keywords'> & { beginnerSteps: string; keywords: string };
}

const emptyLesson: FormState = {
  title: '',
  topic: '',
  objective: '',
  minutes: 10,
  levels: [...LEVELS],
  competencies: [],
  explanation: '',
  beginnerNote: '',
  advancedNote: '',
  example: '',
  caseStudy: '',
  exercise: {
    kind: 'PROMPT',
    task: '',
    beginnerSteps: '',
    advancedChallenge: '',
    placeholder: '',
    criteria: [{ name: '', description: '', weight: 1 }],
    reference: '',
    keywords: '',
  },
};

const toForm = (l: LessonContent): FormState => ({
  ...l,
  beginnerNote: l.beginnerNote ?? '',
  advancedNote: l.advancedNote ?? '',
  exercise: { ...l.exercise, beginnerSteps: l.exercise.beginnerSteps.join('\n'), keywords: l.exercise.keywords.join(', ') },
});

const toPayload = (f: FormState) => ({
  ...f,
  exercise: {
    ...f.exercise,
    criteria: f.exercise.criteria.map(({ name, description, weight }) => ({ name, description, weight })),
    beginnerSteps: f.exercise.beginnerSteps
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
    keywords: f.exercise.keywords
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
});

export default function LessonEditorPage() {
  const { courseId = '', lessonId = '' } = useParams();
  const isNew = lessonId === NEW;
  const query = useQuery({
    queryKey: ['admin-lesson', lessonId],
    queryFn: () => api.get<{ courseId: string; lesson: LessonContent }>(`/admin/lessons/${lessonId}`),
    enabled: !isNew,
  });
  return (
    <div className="mx-auto max-w-3xl">
      <Link to={`/admin/cursos/${courseId}`} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Voltar ao curso
      </Link>
      <h1 className="mt-4 text-2xl font-semibold">{isNew ? 'Nova aula' : 'Editar aula'}</h1>
      <p className="mt-1 text-muted-foreground">Cada aula tem cinco partes: explicação, exemplo no RH, estudo de caso, exercício e feedback. O feedback é gerado a partir dos critérios e da resposta de referência.</p>
      <div className="mt-6">
        {isNew ? (
          <LessonForm courseId={courseId} initial={emptyLesson} />
        ) : (
          <QueryState query={query}>{(data) => <LessonForm courseId={courseId} lessonId={lessonId} initial={toForm(data.lesson)} />}</QueryState>
        )}
      </div>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card>
      <h2 className="font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </Card>
  );
}

function LessonForm({ courseId, lessonId, initial }: { courseId: string; lessonId?: string; initial: FormState }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(initial);
  const options = useQuery({ queryKey: ['competency-options'], queryFn: () => api.get<{ competencies: CompetencyOption[] }>('/admin/competencies'), staleTime: Infinity });
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setExercise = <K extends keyof FormState['exercise']>(key: K, value: FormState['exercise'][K]) => setForm((f) => ({ ...f, exercise: { ...f.exercise, [key]: value } }));
  const setCriterion = (index: number, patch: Partial<FormState['exercise']['criteria'][number]>) =>
    setExercise(
      'criteria',
      form.exercise.criteria.map((c, i) => (i === index ? { ...c, ...patch } : c)),
    );

  const save = useMutation({
    mutationFn: () => (lessonId ? api.patch(`/admin/lessons/${lessonId}`, toPayload(form)) : api.post(`/admin/courses/${courseId}/lessons`, toPayload(form))),
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ['admin-course', courseId] }), qc.invalidateQueries({ queryKey: ['admin-courses'] }), qc.invalidateQueries({ queryKey: ['admin-lesson'] })]);
      navigate(`/admin/cursos/${courseId}`);
    },
    onError: (e) => {
      setError(errorMessage(e));
      window.scrollTo(0, document.body.scrollHeight);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError(form.levels.length ? null : 'Escolha ao menos um nível.');
    if (form.levels.length) save.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <Section title="Dados da aula">
        <Field label="Título">
          <Input required minLength={3} maxLength={150} value={form.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
          <Field label="Tema (opcional)" hint="Aparece acima do título. Ex.: Elaboração de prompts.">
            <Input maxLength={80} value={form.topic} onChange={(e) => set('topic', e.target.value)} />
          </Field>
          <Field label="Duração (min)">
            <Input type="number" required min={1} max={180} value={form.minutes} onChange={(e) => set('minutes', Number(e.target.value))} />
          </Field>
        </div>
        <Field label="Objetivo" hint="Uma frase, começando por verbo. Ex.: Escrever um prompt para...">
          <Input required minLength={10} maxLength={400} value={form.objective} onChange={(e) => set('objective', e.target.value)} />
        </Field>
        <fieldset>
          <legend className="text-sm font-medium">Níveis que recebem esta aula</legend>
          <div className="mt-2 flex flex-wrap gap-4">
            {LEVELS.map((level) => (
              <label key={level} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[hsl(var(--primary))]"
                  checked={form.levels.includes(level)}
                  onChange={(e) => set('levels', e.target.checked ? LEVELS.filter((l) => l === level || form.levels.includes(l)) : form.levels.filter((l) => l !== level))}
                />
                {LEVEL_LABELS[level]}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium">Competências que a aula desenvolve</legend>
          <p className="text-sm text-muted-foreground">Ao concluir a aula, a nota da pessoa entra no radar dessas competências.</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {options.data?.competencies.map((c) => (
              <label key={c.key} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
                  checked={form.competencies.includes(c.key)}
                  onChange={(e) => set('competencies', e.target.checked ? [...form.competencies, c.key] : form.competencies.filter((k) => k !== c.key))}
                />
                <span>
                  {c.name}
                  <span className="block text-xs text-muted-foreground">{c.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </Section>

      <Section title="1. Explicação" description={MARKDOWN_HINT}>
        <Field label="Explicação">
          <Textarea required minLength={20} rows={8} value={form.explanation} onChange={(e) => set('explanation', e.target.value)} />
        </Field>
        <Field label="Para começar (opcional)" hint="Apoio extra mostrado só para o nível iniciante.">
          <Textarea rows={3} value={form.beginnerNote} onChange={(e) => set('beginnerNote', e.target.value)} />
        </Field>
        <Field label="Para ir além (opcional)" hint="Aprofundamento mostrado só para o nível avançado.">
          <Textarea rows={3} value={form.advancedNote} onChange={(e) => set('advancedNote', e.target.value)} />
        </Field>
      </Section>

      <Section title="2. Exemplo no RH" description={MARKDOWN_HINT}>
        <Field label="Exemplo">
          <Textarea required minLength={20} rows={6} value={form.example} onChange={(e) => set('example', e.target.value)} />
        </Field>
      </Section>

      <Section title="3. Estudo de caso" description="Use apenas dados fictícios ou anonimizados.">
        <Field label="Estudo de caso">
          <Textarea required minLength={20} rows={6} value={form.caseStudy} onChange={(e) => set('caseStudy', e.target.value)} />
        </Field>
      </Section>

      <Section title="4. Exercício prático">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo de resposta">
            <Select value={form.exercise.kind} onChange={(e) => setExercise('kind', e.target.value as 'PROMPT' | 'ANSWER')}>
              <option value="PROMPT">A pessoa escreve um prompt</option>
              <option value="ANSWER">A pessoa responde ou analisa em texto</option>
            </Select>
          </Field>
          <Field label="Texto de apoio do campo (opcional)" hint="Aparece dentro do campo vazio.">
            <Input maxLength={300} value={form.exercise.placeholder} onChange={(e) => setExercise('placeholder', e.target.value)} />
          </Field>
        </div>
        <Field label="Enunciado" hint={MARKDOWN_HINT}>
          <Textarea required minLength={10} rows={4} value={form.exercise.task} onChange={(e) => setExercise('task', e.target.value)} />
        </Field>
        <Field label="Passo a passo para iniciantes (opcional)" hint="Um passo por linha.">
          <Textarea rows={3} value={form.exercise.beginnerSteps} onChange={(e) => setExercise('beginnerSteps', e.target.value)} />
        </Field>
        <Field label="Desafio do nível avançado (opcional)" hint="Também é cobrado na avaliação de quem está no nível avançado.">
          <Textarea rows={2} maxLength={2000} value={form.exercise.advancedChallenge} onChange={(e) => setExercise('advancedChallenge', e.target.value)} />
        </Field>
      </Section>

      <Section title="5. Feedback" description="A IA avalia cada critério de 0 a 100 e a nota final é a média ponderada pelos pesos.">
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Critérios de avaliação</legend>
          {form.exercise.criteria.map((c, i) => (
            <div key={i} className="rounded-lg border p-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_170px_auto] sm:items-end">
                <Field label={`Critério ${i + 1}`}>
                  <Input required minLength={2} maxLength={80} placeholder="Ex.: Revisão humana" value={c.name} onChange={(e) => setCriterion(i, { name: e.target.value })} />
                </Field>
                <Field label="Peso">
                  <Select value={c.weight} onChange={(e) => setCriterion(i, { weight: Number(e.target.value) })}>
                    <option value={1}>1 (normal)</option>
                    <option value={2}>2 (importante)</option>
                    <option value={3}>3 (essencial)</option>
                  </Select>
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive"
                  aria-label={`Remover critério ${i + 1}`}
                  disabled={form.exercise.criteria.length === 1}
                  onClick={() =>
                    setExercise(
                      'criteria',
                      form.exercise.criteria.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 />
                </Button>
              </div>
              <div className="mt-3">
                <Field label="O que é observado">
                  <Input required minLength={5} maxLength={400} value={c.description} onChange={(e) => setCriterion(i, { description: e.target.value })} />
                </Field>
              </div>
            </div>
          ))}
          {form.exercise.criteria.length < 6 && (
            <Button type="button" variant="outline" size="sm" onClick={() => setExercise('criteria', [...form.exercise.criteria, { name: '', description: '', weight: 1 }])}>
              <Plus aria-hidden />
              Adicionar critério
            </Button>
          )}
        </fieldset>
        <Field label="Resposta de referência" hint="Orienta a avaliação e é mostrada à pessoa depois do primeiro envio.">
          <Textarea required minLength={20} rows={6} value={form.exercise.reference} onChange={(e) => setExercise('reference', e.target.value)} />
        </Field>
        <Field label="Palavras-chave (opcional)" hint="Separadas por vírgula. Usadas só pelo avaliador local, quando a IA está indisponível.">
          <Input value={form.exercise.keywords} onChange={(e) => setExercise('keywords', e.target.value)} />
        </Field>
      </Section>

      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" loading={save.isPending}>
          {lessonId ? 'Salvar aula' : 'Criar aula'}
        </Button>
        <Link to={`/admin/cursos/${courseId}`} className="inline-flex h-11 items-center px-4 text-sm text-muted-foreground hover:text-foreground">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
