import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { FullPageLoader } from '@/components/common/States';
import { api, ApiError, setUnauthorizedHandler } from '@/lib/api';
import type { Me, Role } from '@/types';

interface AuthContextValue {
  user: Me | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Me>;
  register: (data: { name: string; email: string; password: string }) => Promise<Me>;
  logout: () => Promise<void>;
  refresh: () => Promise<unknown>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const me = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      try {
        return (await api.get<{ user: Me }>('/auth/me')).user;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });

  const clear = useCallback(() => {
    qc.setQueryData(['me'], null);
    qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
  }, [qc]);

  // Sessão expirada: qualquer 401 limpa o estado e leva ao login.
  useEffect(() => {
    setUnauthorizedHandler(clear);
  }, [clear]);

  const start = useCallback(
    (user: Me) => {
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
      qc.setQueryData(['me'], user);
      return user;
    },
    [qc],
  );
  const login = useCallback(
    async (email: string, password: string) => start((await api.post<{ user: Me }>('/auth/login', { email, password })).user),
    [start],
  );
  const register = useCallback(
    async (data: { name: string; email: string; password: string }) => start((await api.post<{ user: Me }>('/auth/register', data)).user),
    [start],
  );

  const logout = useCallback(async () => {
    await api.post('/auth/logout').catch(() => undefined);
    clear();
  }, [clear]);

  return <AuthContext.Provider value={{ user: me.data ?? null, loading: me.isLoading, login, register, logout, refresh: me.refetch }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}

/** Página inicial de cada perfil: administração, questionário de nivelamento (primeiro acesso) ou painel. */
export const homeFor = (user: Me) => (user.role === 'ADMIN' ? '/admin/participantes' : user.learner ? '/painel' : '/inicio');

/**
 * Proteção de rotas no frontend (o backend também valida perfil e posse de cada recurso).
 * `onboarded` exige (true) ou impede (false) que o participante já tenha respondido ao questionário.
 */
export function RequireRole({ role, onboarded, children }: { role: Role; onboarded?: boolean; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={homeFor(user)} replace />;
  if (onboarded !== undefined && !!user.learner !== onboarded) return <Navigate to={homeFor(user)} replace />;
  return <>{children}</>;
}

export function RedirectHome() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  return <Navigate to={user ? homeFor(user) : '/login'} replace />;
}
