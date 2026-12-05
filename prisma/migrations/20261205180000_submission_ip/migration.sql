-- Hash do IP de origem de cada envio, para o limite de envios por aula (por IP e por pessoa).
ALTER TABLE "ExerciseSubmission" ADD COLUMN "ipHash" TEXT;

-- CreateIndex
CREATE INDEX "ExerciseSubmission_lessonId_ipHash_createdAt_idx" ON "ExerciseSubmission"("lessonId", "ipHash", "createdAt");
