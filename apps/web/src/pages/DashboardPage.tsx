import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Award, BookOpen, CheckCircle2, Flame, PlayCircle, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth';
import { ActivityHeatmap } from '@/components/ActivityHeatmap';
import { AchievementItem, StatCard } from '@/components/Insights';
import { QueryState } from '@/components/common/States';
import { Badge, ProgressBar } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api';
import { firstName, formatDate } from '@/lib/utils';
import type { Dashboard } from '@/types';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
};
const days = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

export default function DashboardPage() {
  const query = useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/learning/dashboard') });
  return <QueryState query={query}>{(data) => <DashboardView data={data} />}</QueryState>;
}

function ContinueCard({ data }: { data: Dashboard }) {
  const c = data.continue;
  if (!c) {
    return (
      <Card className="border-0 bg-gradient-to-br from-indigo-600 to-violet-700 text-white">
        <p className="text-sm text-indigo-100">Continue aprendendo</p>
        <p className="mt-1 text-xl font-semibold">{data.courses.length ? 'Você está em dia com seus cursos!' : 'Nenhum curso disponível ainda'}</p>
        <p className="mt-1 text-sm text-indigo-100">
          {data.courses.length ? 'Revise as aulas quando quiser ou veja suas conquistas.' : 'Assim que um curso for publicado, ele aparece em Cursos.'}
        </p>
      </Card>
    );
  }
  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-indigo-600 to-violet-700 text-white">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-1.5 text-sm font-medium text-indigo-100">
            <PlayCircle className="h-4 w-4" aria-hidden />
            {c.started ? 'Continue de onde parou' : 'Comece seu primeiro curso'}
          </p>
          <p className="text-xl font-semibold leading-tight">{c.lessonTitle}</p>
          <p className="text-sm text-indigo-100">{c.courseTitle}</p>
          <div className="flex max-w-xs items-center gap-2 pt-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso no curso">
              <div className="h-full rounded-full bg-white" style={{ width: `${c.percent}%` }} />
            </div>
            <span className="text-xs text-indigo-100">{c.percent}%</span>
          </div>
        </div>
        <Link
          to={`/cursos/${c.courseId}/aulas/${c.lessonId}`}
          className={buttonVariants({ size: 'lg', variant: 'outline', className: 'shrink-0 border-0 bg-white text-indigo-700 hover:bg-indigo-50 hover:text-indigo-800' })}
        >
          {c.started ? 'Continuar' : 'Começar'}
          <ArrowRight aria-hidden />
        </Link>
      </div>
    </Card>
  );
}

function DashboardView({ data }: { data: Dashboard }) {
  const { user } = useAuth();
  const { profile, stats, activity, achievements } = data;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            {greeting()}, {firstName(user?.name)}!
          </h1>
          <p className="mt-1 text-muted-foreground">{profile.jobTitle ? `${profile.jobTitle} · sua jornada em IA aplicada ao RH` : 'Sua jornada em IA aplicada ao RH'}</p>
        </div>
        <Badge className="px-3 py-1 text-sm">
          Nível {profile.levelLabel.toLowerCase()} · {profile.trackTitle}
        </Badge>
      </div>

      <ContinueCard data={data} />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Aulas concluídas" value={stats.completedLessons} icon={CheckCircle2} hint={`${stats.submissions} ${stats.submissions === 1 ? 'exercício enviado' : 'exercícios enviados'}`} />
        <StatCard label="Nota média" value={stats.averageScore ?? '-'} icon={Target} hint="Melhor nota de cada aula concluída" />
        <StatCard label="Sequência atual" value={days(stats.currentStreak)} icon={Flame} hint={`Seu recorde: ${days(stats.longestStreak)}`} />
        <StatCard label="Conquistas" value={`${achievements.earned}/${achievements.total}`} icon={Award} hint={<Link to="/conquistas" className="text-primary hover:underline">Ver todas</Link>} />
      </div>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Sua atividade</h2>
          <p className="text-sm text-muted-foreground">
            {activity.total === 1 ? '1 envio' : `${activity.total} envios`} nos últimos 12 meses · {days(stats.activeDays)} com prática
          </p>
        </div>
        <ActivityHeatmap activity={activity} />
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-2" aria-labelledby="meus-cursos">
          <div className="flex items-center justify-between">
            <h2 id="meus-cursos" className="font-semibold">
              Meus cursos
            </h2>
            <Link to="/cursos" className="text-sm text-primary hover:underline">
              {data.availableCourses ? `Ver catálogo (${data.availableCourses} ${data.availableCourses === 1 ? 'novo' : 'novos'})` : 'Ver catálogo'}
            </Link>
          </div>
          {data.courses.length ? (
            <div className="grid gap-3">
              {data.courses.map((c) => (
                <Link key={c.id} to={`/cursos/${c.id}`} className="block rounded-xl border bg-card p-4 shadow-sm hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-medium">{c.title}</p>
                    {c.status === 'COMPLETED' ? <Badge variant="success">Concluído</Badge> : <Badge>Em andamento</Badge>}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {c.completed} de {c.total} aulas{c.averageScore !== null ? ` · nota média ${c.averageScore}` : ''}
                  </p>
                  <ProgressBar value={c.percent} label={`Progresso em ${c.title}`} className="mt-2" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed px-6 py-8 text-center text-sm text-muted-foreground">
              <BookOpen className="mx-auto mb-2 h-6 w-6" aria-hidden />
              Você ainda não começou nenhum curso.{' '}
              <Link to="/cursos" className="font-medium text-primary hover:underline">
                Escolha um curso
              </Link>
              .
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="space-y-3" aria-labelledby="conquistas-recentes">
            <div className="flex items-center justify-between">
              <h2 id="conquistas-recentes" className="font-semibold">
                Conquistas recentes
              </h2>
              <Link to="/conquistas" className="text-sm text-primary hover:underline">
                Ver todas
              </Link>
            </div>
            {achievements.recent.length ? (
              achievements.recent.map((a) => <AchievementItem key={a.id} a={a} />)
            ) : (
              <p className="text-sm text-muted-foreground">Envie seu primeiro exercício para desbloquear conquistas.</p>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="ultimos-feedbacks">
            <h2 id="ultimos-feedbacks" className="font-semibold">
              Últimos feedbacks
            </h2>
            {data.recentFeedback.length ? (
              <ul className="divide-y rounded-xl border bg-card">
                {data.recentFeedback.map((f) => (
                  <li key={`${f.lessonId}-${f.attempt}`}>
                    <Link
                      to={f.courseId ? `/cursos/${f.courseId}/aulas/${f.lessonId}` : '/cursos'}
                      className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{f.lessonTitle}</span>
                        <span className="block text-xs text-muted-foreground">
                          Envio {f.attempt} · {formatDate(f.createdAt)}
                        </span>
                      </span>
                      <Badge variant={f.score >= 70 ? 'success' : f.score >= 50 ? 'warning' : 'muted'}>{f.score}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Os feedbacks dos seus exercícios aparecem aqui.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
