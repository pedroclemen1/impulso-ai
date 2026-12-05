import type { Prisma } from '@prisma/client';
import type { FastifyRequest } from 'fastify';
import { prisma } from '../database/prisma';

/** Registra operações administrativas e de segurança (quem fez, o quê e quando). */
export async function audit(req: FastifyRequest | null, action: string, entityType: string, entityId?: string | null, metadata?: Prisma.InputJsonValue) {
  await prisma.auditLog.create({
    data: {
      actorId: req?.user?.id ?? null,
      action,
      entityType,
      entityId: entityId ?? null,
      metadata: metadata ?? undefined,
      ip: req?.ip ?? null,
    },
  });
}
