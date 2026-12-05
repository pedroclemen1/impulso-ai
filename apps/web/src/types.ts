/** Tipos das respostas da API. */

export type Role = 'ADMIN' | 'STUDENT';
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type LessonStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export interface Me {
  id: string;
  name: string;
  email: string;
  role: Role;
  learner: { level: Level; track: string; completedAt: string | null } | null;
}

export interface Profile {
  level: Level;
  levelLabel: string;
  recommendedLevel: Level;
  track: string;
  trackTitle: string;
  trackDescription: string;
  lessonCount: number;
  minutes: number;
  jobTitle: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface TrackOption {
  level: Level;
  levelLabel: string;
  title: string;
  description: string;
  lessonCount: number;
  minutes: number;
}

export interface Onboarding {
  questions: { id: string; text: string; options: { id: string; label: string }[] }[];
  tracks: TrackOption[];
}

export interface CourseOverview {
  course: { title: string; description: string };
  profile: Profile;
  lessons: { id: string; title: string; topic: string; minutes: number; status: LessonStatus; bestScore: number | null }[];
  progress: { completed: number; total: number; percent: number; averageScore: number | null };
  nextLessonId: string | null;
}

export interface Feedback {
  summary: string;
  criteria: { key: string; name: string; score: number; comment: string }[];
  strengths: string[];
  improvements: string[];
  nextStep: string;
  notices: string[];
}

export interface Submission {
  attempt: number;
  answer: string;
  score: number;
  feedback: Feedback;
  source: 'AI' | 'FALLBACK';
  createdAt: string;
}

export interface LessonProgress {
  status: LessonStatus;
  attempts: number;
  maxAttempts: number;
  bestScore: number | null;
}

export interface LessonData {
  lesson: {
    id: string;
    title: string;
    topic: string;
    objective: string;
    minutes: number;
    explanation: string;
    note: { title: string; body: string } | null;
    example: string;
    caseStudy: string;
    exercise: {
      kind: 'PROMPT' | 'ANSWER';
      task: string;
      steps: string[];
      challenge: string | null;
      placeholder: string;
      criteria: { name: string; description: string }[];
    };
  };
  level: Level;
  position: { index: number; total: number; previousId: string | null; nextId: string | null };
  progress: LessonProgress;
  latest: Submission | null;
  reference: string | null;
}

export interface ParticipantRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  lastLoginAt: string | null;
  level: Level | null;
  status: 'NOT_STARTED' | 'STARTED' | 'IN_PROGRESS' | 'COMPLETED' | null;
  completedLessons: number;
  totalLessons: number;
  percent: number;
  averageScore: number | null;
}

export interface ParticipantDetail {
  user: { id: string; name: string; email: string; role: Role; active: boolean; lastLoginAt: string | null; createdAt: string };
  profile: Profile | null;
  lessons: {
    id: string;
    title: string;
    status: LessonStatus;
    attempts: number;
    bestScore: number | null;
    completedAt: string | null;
    lastFeedback: { score: number; summary: string; source: 'AI' | 'FALLBACK'; createdAt: string } | null;
  }[];
}

export const LEVEL_LABELS: Record<Level, string> = { BEGINNER: 'Iniciante', INTERMEDIATE: 'Intermediário', ADVANCED: 'Avançado' };
