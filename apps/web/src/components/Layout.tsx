import { KeyRound, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth';
import { ChangePasswordDialog } from '@/components/ChangePasswordDialog';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/button';

/** Estrutura única das páginas autenticadas: cabeçalho simples e conteúdo centralizado. */
export function Layout({ wide = false }: { wide?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [passwordOpen, setPasswordOpen] = useState(false);

  return (
    <div className="min-h-screen">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow">
        Pular para o conteúdo
      </a>
      <header className="border-b bg-background">
        <div className={`mx-auto flex h-16 items-center gap-2 px-4 sm:px-6 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
          <Link to="/" aria-label="Impulso AI, página inicial" className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Logo />
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <span className="mr-2 hidden max-w-[200px] truncate text-sm text-muted-foreground sm:inline">{user?.name}</span>
            <Button variant="ghost" size="sm" onClick={() => setPasswordOpen(true)}>
              <KeyRound aria-hidden />
              <span className="hidden sm:inline">Alterar senha</span>
              <span className="sr-only sm:hidden">Alterar senha</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
            >
              <LogOut aria-hidden />
              Sair
            </Button>
          </div>
        </div>
      </header>
      <main id="conteudo" className={`mx-auto w-full px-4 py-8 sm:px-6 ${wide ? 'max-w-6xl' : 'max-w-3xl'}`}>
        <Outlet />
      </main>
      <ChangePasswordDialog open={passwordOpen} onOpenChange={setPasswordOpen} />
    </div>
  );
}
