import type { Role } from '@prisma/client';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { resolveSession, SESSION_COOKIE } from '../modules/auth/session.service';
import { forbidden, unauthorized } from '../shared/errors';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  sessionId: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthUser;
  }
}

export async function requireAuth(req: FastifyRequest, _reply: FastifyReply) {
  if (!req.user) {
    const token = req.cookies?.[SESSION_COOKIE];
    const resolved = token ? await resolveSession(token) : null;
    if (resolved) req.user = { ...resolved.user, sessionId: resolved.sessionId };
  }
  if (!req.user) throw unauthorized('Sua sessão expirou. Faça login novamente.');
}

const requireRole = (role: Role) => async (req: FastifyRequest, reply: FastifyReply) => {
  await requireAuth(req, reply);
  if (req.user!.role !== role) throw forbidden();
};

export const requireAdmin = requireRole('ADMIN');
export const requireStudent = requireRole('STUDENT');

export const currentUser = (req: FastifyRequest): AuthUser => {
  if (!req.user) throw unauthorized();
  return req.user;
};
