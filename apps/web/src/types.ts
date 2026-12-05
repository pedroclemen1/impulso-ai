/** Tipos das respostas da API. */

export type Role = 'ADMIN' | 'STUDENT';
export type Level = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type LessonStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
export type FeedbackSource = 'AI' | 'FALLBACK';

export const LEVELS: Level[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
export const LEVEL_LABELS: Record<Level, string> = { BEGINNER: 'Iniciante', INTERMEDIATE: 'Intermediário', ADVANCED: 'Avançado' };

export interface Me {
  id: string;
  name: string;
  email: string;
  role: Role;
  learner: { level: Level } | null;
}

export interface Profile {
  level: Level;
  levelLabel: string;
  recommendedLevel: Level;
  trackTitle: string;
  trackDescription: string;
  jobTitle: string | null;
  startedAt: string;
}

export interface LevelOption {
  level: Level;
  levelLabel: string;
  title: string;
  description: string;
}

export interface Onboarding {
  questions: { id: string; text: string; options: { id: string; label: string }[] }[];
  levels: LevelOption[];
}

/** Progresso do participante em um curso (trilha do nível dele). */
export interface CourseSummary {
  id: string;
  title: string;
  description: string;
  published: boolean;
  total: number;
  completed: number;
  percent: number;
  minutes: number;
  averageScore: number | null;
  status: LessonStatus;
  startedAt: string | null;
  completedAt: string | null;
  nextLessonId: string | null;
}

export interface TrackLesson {
  id: string;
  title: string;
  topic: string;
  minutes: number;
  status: LessonStatus;
  attempts: number;
  bestScore: number | null;
  completedAt: string | null;
}

export interface CourseOverview {
  course: CourseSummary;
  profile: Profile;
  lessons: TrackLesson[];
}

export interface Activity {
  today: string;
  from: string;
  days: { date: string; count: number }[];
  total: number;
}

export interface Stats {
  completedLessons: number;
  submissions: number;
  averageScore: number | null;
  currentStreak: number;
  longestStreak: number;
  activeDays: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedAt: string | null;
  progress: { current: number; target: number };
}

/** Nível de uma competência (0 a 100) e as aulas que a desenvolvem nas trilhas da pessoa. */
export interface Competency {
  key: string;
  name: string;
  description: string;
  score: number;
  completed: number;
  total: number;
  averageScore: number | null;
}

export interface CompetencyOption {
  key: string;
  name: string;
  description: string;
}

export interface Dashboard {
  profile: Profile;
  stats: Stats;
  continue: { courseId: string; courseTitle: string; lessonId: string; lessonTitle: string; percent: number; started: boolean } | null;
  courses: CourseSummary[];
  availableCourses: number;
  activity: Activity;
  achievements: { earned: number; total: number; recent: Achievement[] };
  recentFeedback: {
    lessonId: string;
    lessonTitle: string;
    courseId: string | null;
    courseTitle: string | null;
    attempt: number;
    score: number;
    summary: string;
    createdAt: string;
  }[];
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
  createdAt: string;
}

/** Progresso na aula e limite de envios da janela atual (por pessoa e por IP). */
export interface LessonProgress {
  status: LessonStatus;
  attempts: number;
  bestScore: number | null;
  limit: number;
  windowMinutes: number;
  remaining: number;
  retryAt: string | null;
}

export interface LessonData {
  course: { id: string; title: string };
  lesson: {
    id: string;
    title: string;
    topic: string;
    objective: string;
    minutes: number;
    competencies: { key: string; name: string }[];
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

// ─── Administração ───

export type ParticipantStatus = 'NOT_STARTED' | 'STARTED' | 'IN_PROGRESS' | 'COMPLETED';

export interface ParticipantRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  lastLoginAt: string | null;
  level: Level | null;
  status: ParticipantStatus | null;
  completedLessons: number;
  startedCourses: number;
  completedCourses: number;
  averageScore: number | null;
}

export interface ParticipantDetail {
  user: { id: string; name: string; email: string; role: Role; active: boolean; lastLoginAt: string | null; createdAt: string };
  profile:
    | (Profile & {
        questionnaire: { points: number | null; maxPoints: number; answers: { question: string; answer: string | null; points: number | null }[] };
      })
    | null;
  stats: Stats;
  activity: Activity;
  achievements: Achievement[];
  competencies: Competency[];
  courses: (CourseSummary & { lessons: (TrackLesson & { submissions: (Submission & { source: FeedbackSource; model: string | null })[] })[] })[];
}

export interface AdminCourseRow {
  id: string;
  title: string;
  description: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
  lessonCount: number;
  minutes: number;
  levelCounts: Record<Level, number>;
  participants: number;
}

export interface AdminCourseDetail {
  course: { id: string; title: string; description: string; published: boolean; createdAt: string; updatedAt: string };
  lessons: { id: string; title: string; topic: string; minutes: number; levels: Level[]; competencies: string[]; objective: string }[];
  levelCounts: Record<Level, number>;
  participants: number;
}

export interface Criterion {
  key?: string;
  name: string;
  description: string;
  weight: number;
}

/** Aula completa, no formato do editor da administração. */
export interface LessonContent {
  id?: string;
  title: string;
  topic: string;
  objective: string;
  minutes: number;
  levels: Level[];
  competencies: string[];
  explanation: string;
  beginnerNote?: string;
  advancedNote?: string;
  example: string;
  caseStudy: string;
  exercise: {
    kind: 'PROMPT' | 'ANSWER';
    task: string;
    beginnerSteps: string[];
    advancedChallenge: string;
    placeholder: string;
    criteria: Criterion[];
    reference: string;
    keywords: string[];
  };
}
