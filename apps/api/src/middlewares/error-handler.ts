import { Prisma } from '@prisma/client';
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import { AppError } from '../shared/errors';

const send = (reply: FastifyReply, status: number, code: string, message: string, details?: unknown) =>
  reply.status(status).send({ error: { code, message, ...(details ? { details } : {}) } });

export function errorHandler(error: FastifyError | Error, req: FastifyRequest, reply: FastifyReply) {
  if (error instanceof AppError) return send(reply, error.statusCode, error.code, error.message);

  if (hasZodFastifySchemaValidationErrors(error)) {
    const details = error.validation.map((v) => ({ path: v.instancePath, message: v.message }));
    return send(reply, 400, 'VALIDATION_ERROR', 'Dados inválidos. Revise os campos e tente novamente.', details);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return send(reply, 409, 'CONFLICT', 'Registro duplicado.');
    if (error.code === 'P2025') return send(reply, 404, 'NOT_FOUND', 'Recurso não encontrado.');
  }

  const fe = error as FastifyError;
  if (fe.statusCode && fe.statusCode < 500) {
    if (fe.statusCode === 429) return send(reply, 429, 'RATE_LIMITED', 'Muitas requisições. Aguarde alguns instantes.');
    return send(reply, fe.statusCode, fe.code ?? 'BAD_REQUEST', fe.message);
  }

  req.log.error({ err: error }, 'Erro não tratado');
  return send(reply, 500, 'INTERNAL_ERROR', 'Erro interno. Tente novamente em instantes.');
}
