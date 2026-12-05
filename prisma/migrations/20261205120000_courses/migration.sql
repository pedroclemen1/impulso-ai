-- Cursos e aulas passam a ficar no banco, editáveis pela administração.
-- O nível continua no perfil. A trilha de cada curso é calculada pelas aulas que incluem o nível.

-- AlterTable
ALTER TABLE "LearnerProfile" DROP COLUMN "completedAt",
DROP COLUMN "lessonIds",
DROP COLUMN "track";
-- CreateTable
CREATE TABLE "Course" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Course_pkey" PRIMARY KEY ("id")
);
-- CreateTable
CREATE TABLE "Lesson" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL DEFAULT '',
    "objective" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "levels" "AiLevel"[],
    "explanation" TEXT NOT NULL,
    "beginnerNote" TEXT,
    "advancedNote" TEXT,
    "example" TEXT NOT NULL,
    "caseStudy" TEXT NOT NULL,
    "exercise" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Lesson_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE INDEX "Lesson_courseId_position_idx" ON "Lesson"("courseId", "position");
-- CreateIndex
CREATE INDEX "ExerciseSubmission_lessonId_idx" ON "ExerciseSubmission"("lessonId");
-- CreateIndex
CREATE INDEX "ExerciseSubmission_userId_createdAt_idx" ON "ExerciseSubmission"("userId", "createdAt");
-- CreateIndex
CREATE INDEX "LessonProgress_lessonId_idx" ON "LessonProgress"("lessonId");
-- AddForeignKey
ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
-- Progresso e envios gravados quando o curso ficava em código ainda não têm a aula correspondente nesta
-- tabela. NOT VALID preserva essas linhas, e o seed recria o curso inicial com os mesmos identificadores.
-- Linhas novas são validadas normalmente e a exclusão em cascata vale para todas.
-- AddForeignKey
ALTER TABLE "LessonProgress" ADD CONSTRAINT "LessonProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE NOT VALID;
-- AddForeignKey
ALTER TABLE "ExerciseSubmission" ADD CONSTRAINT "ExerciseSubmission_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE CASCADE ON UPDATE CASCADE NOT VALID;
