import type { Prisma } from '@prisma/client';
import { COURSE, DEFAULT_COURSE_ID, LESSONS } from '../content/course';
import { prisma } from './prisma';

/**
 * Cria o curso inicial (publicado) a partir de src/content, mas só em uma instalação que ainda não tem
 * cursos e onde nenhum curso foi excluído. Assim, um curso apagado pela administração não volta quando
 * o seed roda de novo (o contêiner roda o seed a cada inicialização).
 */
export async function ensureDefaultCourse() {
  if ((await prisma.course.count()) > 0) return false;
  if ((await prisma.auditLog.count({ where: { action: 'course.delete' } })) > 0) return false;
  await prisma.course.create({
    data: {
      id: DEFAULT_COURSE_ID,
      title: COURSE.title,
      description: COURSE.description,
      published: true,
      lessons: {
        create: LESSONS.map(({ exercise, beginnerNote, advancedNote, levels, ...lesson }, position) => ({
          ...lesson,
          levels: [...levels],
          beginnerNote: beginnerNote ?? null,
          advancedNote: advancedNote ?? null,
          exercise: exercise as unknown as Prisma.InputJsonValue,
          position,
        })),
      },
    },
  });
  return true;
}
