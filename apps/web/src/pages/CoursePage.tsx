import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Award, CheckCircle2, Circle, CircleDot, Printer } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/auth';
import { Logo } from '@/components/common/Logo';
import { QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { formatDate, formatMinutes } from '@/lib/utils';
import type { CourseOverview } from '@/types';

/** Um curso: trilha do participante, progresso e conclusão com certificado. */
export default function CoursePage() {
  const { courseId = '' } = useParams();
  const query = useQuery({ queryKey: ['course', courseId], queryFn: () => api.get<CourseOverview>(`/learning/courses/${courseId}`) });
  return (
    <>
      <Link to="/cursos" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Cursos
      </Link>
      <div className="mt-4">
        <QueryState query={query}>{(data) => <Course data={data} />}</QueryState>
      </div>
    </>
  );
}

function Course({ data }: { data: CourseOverview }) {
  const { profile, course, lessons } = data;
  const next = lessons.find((l) => l.id === course.nextLessonId);
  const lessonPath = (id: string) => `/cursos/${course.id}/aulas/${id}`;

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">{course.title}</h1>
      <p className="mt-2 text-muted-foreground">{course.description}</p>

      {course.status === 'COMPLETED' ? (
        <Completion data={data} />
      ) : (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Nível {profile.levelLabel.toLowerCase()}</Badge>
            <span className="text-sm text-muted-foreground">
              {profile.trackTitle}, cerca de {formatMinutes(course.minutes)}
            </span>
          </div>
          <p className="mt-4 text-sm font-medium">
            {course.completed} de {course.total} aulas concluídas
            {course.averageScore !== null && <span className="text-muted-foreground"> · nota média {course.averageScore}</span>}
          </p>
          <ProgressBar value={course.percent} label="Progresso no curso" className="mt-2" />
          {next && (
            <Link to={lessonPath(next.id)} className={buttonVariants({ size: 'lg', className: 'mt-5 w-full sm:w-auto' })}>
              {course.status === 'IN_PROGRESS' ? `Continuar: ${next.title}` : 'Começar a primeira aula'}
            </Link>
          )}
        </Card>
      )}

      <h2 className="mt-10 text-lg font-semibold">Aulas da sua trilha</h2>
      {lessons.length ? (
        <ol className="mt-3 divide-y rounded-xl border bg-card">
          {lessons.map((l, i) => (
            <li key={l.id}>
              <Link to={lessonPath(l.id)} className="flex items-center gap-4 px-4 py-3 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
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
                    {l.minutes} min ·{' '}
                    {l.status === 'COMPLETED' ? `Concluída${l.bestScore !== null ? `, nota ${l.bestScore}` : ''}` : l.status === 'IN_PROGRESS' ? 'Em andamento' : 'Não iniciada'}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed px-6 py-8 text-center text-muted-foreground">Este curso ainda não tem aulas para o seu nível.</p>
      )}
    </div>
  );
}

function Completion({ data }: { data: CourseOverview }) {
  const { user } = useAuth();
  const { profile, course } = data;
  return (
    <>
      <Card className="mt-6 border-success/40 bg-success/5">
        <div className="flex items-start gap-3">
          <Award className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold">Parabéns, você concluiu o curso!</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {course.total} aulas da {profile.trackTitle.toLowerCase()} concluídas em {formatDate(course.completedAt)}
              {course.averageScore !== null && `, com nota média ${course.averageScore}`}. Você pode revisar qualquer aula quando quiser.
            </p>
            <Button variant="outline" className="mt-4" onClick={() => window.print()}>
              <Printer aria-hidden />
              Imprimir certificado
            </Button>
          </div>
        </div>
      </Card>

      {/* Certificado: oculto na tela, exibido apenas na impressão. */}
      <div className="print-area hidden flex-col items-center justify-center gap-6 border-8 border-double border-primary/40 p-12 text-center">
        <Logo />
        <p className="text-sm uppercase tracking-widest text-muted-foreground">Certificado de conclusão</p>
        <p className="text-3xl font-semibold">{user?.name}</p>
        <p className="max-w-xl">
          concluiu o curso <strong>{course.title}</strong>, na {profile.trackTitle.toLowerCase()} (nível {profile.levelLabel.toLowerCase()}), com {course.total} aulas e carga horária
          estimada de {formatMinutes(course.minutes)}.
        </p>
        <p className="text-sm text-muted-foreground">Concluído em {formatDate(course.completedAt)}</p>
      </div>
    </>
  );
}
