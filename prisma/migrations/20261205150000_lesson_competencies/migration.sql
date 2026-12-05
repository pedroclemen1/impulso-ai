-- Competências desenvolvidas por aula (chaves definidas em apps/api/src/content/competencies.ts).
ALTER TABLE "Lesson" ADD COLUMN "competencies" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- Preenche as aulas do curso inicial em bancos que já tinham sido criados. Em uma instalação nova a tabela
-- está vazia aqui e o seed cria as aulas já com as competências.
UPDATE "Lesson" SET "competencies" = ARRAY['fundamentos'] WHERE "id" = 'fundamentos-ia';
UPDATE "Lesson" SET "competencies" = ARRAY['fundamentos', 'prompts'] WHERE "id" = 'primeiros-passos';
UPDATE "Lesson" SET "competencies" = ARRAY['prompts'] WHERE "id" = 'anatomia-do-prompt';
UPDATE "Lesson" SET "competencies" = ARRAY['prompts'] WHERE "id" = 'tecnicas-de-prompt';
UPDATE "Lesson" SET "competencies" = ARRAY['recrutamento', 'prompts'] WHERE "id" = 'descricao-de-vaga';
UPDATE "Lesson" SET "competencies" = ARRAY['recrutamento', 'etica'] WHERE "id" = 'analise-de-curriculos';
UPDATE "Lesson" SET "competencies" = ARRAY['recrutamento'] WHERE "id" = 'roteiro-de-entrevista';
UPDATE "Lesson" SET "competencies" = ARRAY['comunicacao'] WHERE "id" = 'comunicacao-com-candidatos';
UPDATE "Lesson" SET "competencies" = ARRAY['automacao'] WHERE "id" = 'automacao-operacional';
UPDATE "Lesson" SET "competencies" = ARRAY['etica', 'fundamentos'] WHERE "id" = 'alucinacoes-vieses-riscos';
UPDATE "Lesson" SET "competencies" = ARRAY['etica'] WHERE "id" = 'lgpd-responsabilidade';
UPDATE "Lesson" SET "competencies" = ARRAY['recrutamento', 'automacao', 'etica'] WHERE "id" = 'projeto-final';
