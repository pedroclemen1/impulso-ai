import { useQuery } from '@tanstack/react-query';
import { BookOpen, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { formatMinutes } from '@/lib/utils';
import type { CourseSummary, Profile } from '@/types';

/** Catálogo: cursos publicados, com a trilha e o progresso do participante em cada um. */
export default function CatalogPage() {
  const query = useQuery({ queryKey: ['courses'], queryFn: () => api.get<{ profile: Profile; courses: CourseSummary[] }>('/learning/courses') });
  return (
    <QueryState query={query}>
      {({ profile, courses }) => (
        <>
          <h1 className="text-2xl font-semibold">Cursos</h1>
          <p className="mt-1 text-muted-foreground">
            Cursos disponíveis para você. As aulas se adaptam ao seu nível ({profile.levelLabel.toLowerCase()}, {profile.trackTitle.toLowerCase()}).
          </p>
          {courses.length ? (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {courses.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed px-6 py-10 text-center text-muted-foreground">
              <BookOpen className="mx-auto mb-2 h-6 w-6" aria-hidden />
              Nenhum curso disponível no momento. Quando a equipe publicar um curso, ele aparece aqui.
            </div>
          )}
        </>
      )}
    </QueryState>
  );
}

function CourseCard({ course: c }: { course: CourseSummary }) {
  const action = c.status === 'COMPLETED' ? 'Revisar' : c.status === 'IN_PROGRESS' ? 'Continuar' : 'Começar';
  return (
    <Card className="flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold">{c.title}</h2>
        {c.status === 'COMPLETED' ? <Badge variant="success">Concluído</Badge> : c.status === 'IN_PROGRESS' ? <Badge>Em andamento</Badge> : <Badge variant="muted">Novo</Badge>}
      </div>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{c.description}</p>
      <p className="mt-4 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="h-4 w-4" aria-hidden />
        {c.total} {c.total === 1 ? 'aula' : 'aulas'} · cerca de {formatMinutes(c.minutes)}
      </p>
      {c.status !== 'NOT_STARTED' && (
        <div className="mt-3">
          <p className="text-sm font-medium">
            {c.completed} de {c.total} aulas concluídas{c.averageScore !== null ? ` · nota média ${c.averageScore}` : ''}
          </p>
          <ProgressBar value={c.percent} label={`Progresso em ${c.title}`} className="mt-1" />
        </div>
      )}
      <div className="mt-auto pt-5">
        <Link to={`/cursos/${c.id}`} className={buttonVariants({ variant: c.status === 'COMPLETED' ? 'outline' : 'default', className: 'w-full sm:w-auto' })}>
          {action}
        </Link>
      </div>
    </Card>
  );
}
