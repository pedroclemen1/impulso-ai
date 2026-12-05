import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { RedirectHome, RequireRole } from '@/auth';
import { Layout } from '@/components/Layout';
import { FullPageLoader } from '@/components/common/States';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';

const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'));
const CoursePage = lazy(() => import('@/pages/CoursePage'));
const LessonPage = lazy(() => import('@/pages/LessonPage'));
const ParticipantsPage = lazy(() => import('@/pages/admin/ParticipantsPage'));
const ParticipantPage = lazy(() => import('@/pages/admin/ParticipantPage'));

/**
 * Jornada do participante: login, questionário inicial (/inicio), curso (/curso) e aulas.
 * Administração: lista de participantes e acompanhamento individual.
 */
export function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<RedirectHome />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <RequireRole role="STUDENT" onboarded={false}>
              <Layout />
            </RequireRole>
          }
        >
          <Route path="/inicio" element={<OnboardingPage />} />
        </Route>

        <Route
          element={
            <RequireRole role="STUDENT" onboarded>
              <Layout />
            </RequireRole>
          }
        >
          <Route path="/curso" element={<CoursePage />} />
          <Route path="/curso/aulas/:lessonId" element={<LessonPage />} />
        </Route>

        <Route
          element={
            <RequireRole role="ADMIN">
              <Layout wide />
            </RequireRole>
          }
        >
          <Route path="/admin" element={<ParticipantsPage />} />
          <Route path="/admin/participantes/:id" element={<ParticipantPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
