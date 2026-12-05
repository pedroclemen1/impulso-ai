import { Award, BookOpen, LayoutDashboard, Radar, Users } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RedirectHome, RequireRole } from '@/auth';
import { AppShell, type NavItem } from '@/components/AppShell';
import { FullPageLoader } from '@/components/common/States';
import { LoginPage, SignupPage } from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';

const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const CatalogPage = lazy(() => import('@/pages/CatalogPage'));
const CoursePage = lazy(() => import('@/pages/CoursePage'));
const LessonPage = lazy(() => import('@/pages/LessonPage'));
const AchievementsPage = lazy(() => import('@/pages/AchievementsPage'));
const CompetenciesPage = lazy(() => import('@/pages/CompetenciesPage'));
const ParticipantsPage = lazy(() => import('@/pages/admin/ParticipantsPage'));
const ParticipantPage = lazy(() => import('@/pages/admin/ParticipantPage'));
const CoursesAdminPage = lazy(() => import('@/pages/admin/CoursesAdminPage'));
const CourseEditorPage = lazy(() => import('@/pages/admin/CourseEditorPage'));
const LessonEditorPage = lazy(() => import('@/pages/admin/LessonEditorPage'));

const studentNav: NavItem[] = [
  { to: '/painel', label: 'Painel', icon: LayoutDashboard },
  { to: '/cursos', label: 'Cursos', icon: BookOpen },
  { to: '/competencias', label: 'Competências', icon: Radar },
  { to: '/conquistas', label: 'Minhas conquistas', icon: Award },
];

const adminNav: NavItem[] = [
  { to: '/admin/participantes', label: 'Participantes', icon: Users },
  { to: '/admin/cursos', label: 'Cursos', icon: BookOpen },
];

/**
 * Participante: login ou cadastro, questionário de nivelamento (/inicio) e, depois, painel, cursos, competências e conquistas.
 * Administração: participantes (com a visão completa de cada pessoa) e o editor de cursos.
 */
export function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<RedirectHome />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/cadastro" element={<SignupPage />} />

        <Route
          element={
            <RequireRole role="STUDENT" onboarded={false}>
              <AppShell items={[]} roleLabel="Participante" narrow />
            </RequireRole>
          }
        >
          <Route path="/inicio" element={<OnboardingPage />} />
        </Route>

        <Route
          element={
            <RequireRole role="STUDENT" onboarded>
              <AppShell items={studentNav} roleLabel="Participante" />
            </RequireRole>
          }
        >
          <Route path="/painel" element={<DashboardPage />} />
          <Route path="/cursos" element={<CatalogPage />} />
          <Route path="/cursos/:courseId" element={<CoursePage />} />
          <Route path="/cursos/:courseId/aulas/:lessonId" element={<LessonPage />} />
          <Route path="/competencias" element={<CompetenciesPage />} />
          <Route path="/conquistas" element={<AchievementsPage />} />
        </Route>

        <Route
          element={
            <RequireRole role="ADMIN">
              <AppShell items={adminNav} roleLabel="Administração" />
            </RequireRole>
          }
        >
          <Route path="/admin" element={<Navigate to="/admin/participantes" replace />} />
          <Route path="/admin/participantes" element={<ParticipantsPage />} />
          <Route path="/admin/participantes/:id" element={<ParticipantPage />} />
          <Route path="/admin/cursos" element={<CoursesAdminPage />} />
          <Route path="/admin/cursos/:courseId" element={<CourseEditorPage />} />
          <Route path="/admin/cursos/:courseId/aulas/:lessonId" element={<LessonEditorPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
