import { useQuery } from '@tanstack/react-query';
import { Award, CheckCircle2, Circle, CircleDot, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth';
import { Logo } from '@/components/common/Logo';
import { QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { formatDate, formatMinutes } from '@/lib/utils';
import type { CourseOverview } from '@/types';

/** Etapas 3 e 4 da jornada: trilha do curso, progresso e conclusão. */
export default function CoursePage() {
  const query = useQuery({ queryKey: ['course'], queryFn: () => api.get<CourseOverview>('/learning/course') });
  return <QueryState query={query}>{(data) => <Course data={data} />}</QueryState>;
}

function Course({ data }: { data: CourseOverview }) {
  const { profile, progress, lessons } = data;
  const next = lessons.find((l) => l.id === data.nextLessonId);
  const started = progress.completed > 0 || lessons.some((l) => l.status === 'IN_PROGRESS');
  const finished = !!profile.completedAt;

  return (
    <>
      <h1 className="text-2xl font-semibold">{data.course.title}</h1>
      <p className="mt-2 text-muted-foreground">{data.course.description}</p>

      {finished ? (
        <Completion data={data} />
      ) : (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Nível {profile.levelLabel.toLowerCase()}</Badge>
            <span className="text-sm text-muted-foreground">
              {profile.trackTitle}, cerca de {formatMinutes(profile.minutes)}
            </span>
          </div>
          <p className="mt-4 text-sm font-medium">
            {progress.completed} de {progress.total} aulas concluídas
            {progress.averageScore !== null && <span className="text-muted-foreground"> · nota média {progress.averageScore}</span>}
          </p>
          <ProgressBar value={progress.percent} label="Progresso no curso" className="mt-2" />
          {next && (
            <Link to={`/curso/aulas/${next.id}`} className={buttonVariants({ size: 'lg', className: 'mt-5 w-full sm:w-auto' })}>
              {started ? `Continuar: ${next.title}` : 'Começar a primeira aula'}
            </Link>
          )}
        </Card>
      )}

      <h2 className="mt-10 text-lg font-semibold">Aulas da sua trilha</h2>
      <ol className="mt-3 divide-y rounded-xl border bg-card">
        {lessons.map((l, i) => (
          <li key={l.id}>
            <Link to={`/curso/aulas/${l.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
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
    </>
  );
}

function Completion({ data }: { data: CourseOverview }) {
  const { user } = useAuth();
  const { profile, progress } = data;
  return (
    <>
      <Card className="mt-6 border-success/40 bg-success/5">
        <div className="flex items-start gap-3">
          <Award className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden />
          <div>
            <h2 className="text-lg font-semibold">Parabéns, você concluiu o curso!</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {progress.total} aulas da {profile.trackTitle.toLowerCase()} concluídas em {formatDate(profile.completedAt)}
              {progress.averageScore !== null && `, com nota média ${progress.averageScore}`}. Você pode revisar qualquer aula quando quiser.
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
          concluiu o curso <strong>{data.course.title}</strong>, na {profile.trackTitle.toLowerCase()} (nível {profile.levelLabel.toLowerCase()}), com {progress.total} aulas e carga horária
          estimada de {formatMinutes(profile.minutes)}.
        </p>
        <p className="text-sm text-muted-foreground">Concluído em {formatDate(profile.completedAt)}</p>
      </div>
    </>
  );
}
