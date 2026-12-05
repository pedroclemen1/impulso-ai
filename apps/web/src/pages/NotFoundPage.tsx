import { Link } from 'react-router-dom';
import { Logo } from '@/components/common/Logo';
import { buttonVariants } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <Logo />
      <div>
        <h1 className="text-xl font-semibold">Página não encontrada</h1>
        <p className="mt-1 text-sm text-muted-foreground">O endereço acessado não existe.</p>
      </div>
      <Link to="/" className={buttonVariants()}>
        Voltar ao início
      </Link>
    </main>
  );
}
