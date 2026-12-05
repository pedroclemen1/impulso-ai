import { KeyRound, LogOut, Menu, X, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth';
import { ChangePasswordDialog } from '@/components/ChangePasswordDialog';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/button';
import { cn, firstName } from '@/lib/utils';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

function Sidebar({ items, roleLabel, onNavigate, onPassword, onLogout }: { items: NavItem[]; roleLabel: string; onNavigate?: () => void; onPassword: () => void; onLogout: () => void }) {
  const { user } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-5">
        <Link to="/" onClick={onNavigate} aria-label="Impulso AI, página inicial" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Logo />
        </Link>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Menu principal">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <item.icon className="h-4 w-4" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary" aria-hidden>
            {firstName(user?.name).charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-muted-foreground">{roleLabel}</p>
          </div>
        </div>
        <div className="mt-3 grid gap-1">
          <Button variant="ghost" size="sm" className="justify-start" onClick={onPassword}>
            <KeyRound aria-hidden />
            Alterar senha
          </Button>
          <Button variant="ghost" size="sm" className="justify-start" onClick={onLogout}>
            <LogOut aria-hidden />
            Sair
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Estrutura das páginas autenticadas: menu lateral (fixo no desktop, gaveta no celular) e conteúdo.
 * Sem itens de menu (questionário de nivelamento), mostra só o logotipo e o conteúdo centralizado.
 */
export function AppShell({ items, roleLabel, narrow = false }: { items: NavItem[]; roleLabel: string; narrow?: boolean }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const hasNav = items.length > 0;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const onLogout = async () => {
    await logout();
    navigate('/login');
  };
  const sidebar = (onNavigate?: () => void) => (
    <Sidebar items={items} roleLabel={roleLabel} onNavigate={onNavigate} onPassword={() => setPasswordOpen(true)} onLogout={onLogout} />
  );

  return (
    <div className="min-h-screen">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow">
        Pular para o conteúdo
      </a>
      {hasNav && <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r bg-card lg:block">{sidebar()}</aside>}
      {hasNav && open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-card shadow-xl">
            <Button variant="ghost" size="icon" className="absolute right-2 top-3" onClick={() => setOpen(false)} aria-label="Fechar menu">
              <X />
            </Button>
            {sidebar(() => setOpen(false))}
          </aside>
        </div>
      )}
      <div className={cn(hasNav && 'lg:pl-64')}>
        <header className={cn('sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/90 px-4 backdrop-blur sm:px-6', hasNav && 'lg:hidden')}>
          {hasNav && (
            <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Abrir menu">
              <Menu />
            </Button>
          )}
          <Logo />
          {!hasNav && (
            <Button variant="ghost" size="sm" className="ml-auto" onClick={onLogout}>
              <LogOut aria-hidden />
              Sair
            </Button>
          )}
        </header>
        <main id="conteudo" className={cn('mx-auto w-full px-4 py-8 sm:px-6 lg:px-8', narrow ? 'max-w-3xl' : 'max-w-6xl')}>
          <Outlet />
        </main>
      </div>
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}
