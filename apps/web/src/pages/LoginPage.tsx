import { BrainCircuit, Eye, EyeOff, LineChart, MessageSquareText, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '@/auth';
import { Logo } from '@/components/common/Logo';
import { Alert, FullPageLoader } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/api';

const pillars = [
  { icon: BrainCircuit, title: 'Trilha no seu nível', text: 'Um questionário rápido identifica seu nível e define a quantidade e a profundidade das aulas.' },
  { icon: MessageSquareText, title: 'Feedback em cada exercício', text: 'Sua resposta é avaliada pelos critérios da aula, com orientações para melhorar.' },
  { icon: LineChart, title: 'Progresso salvo', text: 'Acompanhe as aulas concluídas e continue de onde parou.' },
  { icon: ShieldCheck, title: 'IA responsável', text: 'LGPD, vieses e supervisão humana em cada atividade.' },
];

/** Estrutura das telas de entrada: apresentação do curso à esquerda (telas grandes) e formulário à direita. */
function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-12 text-white lg:flex lg:flex-col">
        <Logo light />
        <div className="my-auto max-w-lg space-y-8">
          <div className="space-y-3">
            <h1 className="text-4xl font-semibold leading-tight tracking-tight">Inteligência artificial aplicada ao recrutamento, com método.</h1>
            <p className="text-indigo-100">
              Um curso prático para profissionais de RH, com aulas curtas, casos do dia a dia e feedback em cada exercício.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2">
            {pillars.map((p) => (
              <li key={p.title} className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15">
                <p.icon className="mb-2 h-5 w-5 text-indigo-200" aria-hidden />
                <p className="text-sm font-semibold">{p.title}</p>
                <p className="mt-1 text-xs leading-5 text-indigo-100">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-indigo-200">Plataforma educacional, não realiza decisões automatizadas de contratação.</p>
      </section>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {children}
          <p className="text-center text-sm text-muted-foreground">{footer}</p>
        </div>
      </main>
    </div>
  );
}

function PasswordInput({ id, autoComplete, hasHint, value, onChange }: { id: string; autoComplete: string; hasHint?: boolean; value: string; onChange: (value: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        required
        aria-describedby={hasHint ? `${id}-msg` : undefined}
        className="pr-11"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
      >
        {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
      </button>
    </div>
  );
}

const linkClass = 'font-medium text-primary hover:underline';

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to={homeFor(user)} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const me = await login(email, password);
      const from = (location.state as { from?: string } | null)?.from;
      // Volta para a página pedida antes do login, se ela for da área do perfil.
      const allowed = me.role === 'ADMIN' ? from?.startsWith('/admin') : !!me.learner && !!from && /^\/(painel|cursos|conquistas)/.test(from);
      navigate(allowed && from ? from : homeFor(me), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Entrar"
      subtitle="Acesse sua conta para continuar o curso."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className={linkClass}>
            Criar conta
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="E-mail">
          <Input type="email" autoComplete="email" required placeholder="voce@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Senha" id="password">
          <PasswordInput id="password" autoComplete="current-password" value={password} onChange={setPassword} />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" className="w-full" loading={submitting}>
          Entrar
        </Button>
      </form>
    </AuthShell>
  );
}

export function SignupPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <FullPageLoader />;
  if (user) return <Navigate to={homeFor(user)} replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const me = await register({ name, email, password });
      navigate(homeFor(me), { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Criar conta"
      subtitle="Em seguida, um questionário rápido define a sua trilha."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/login" className={linkClass}>
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <Field label="Nome completo">
          <Input autoComplete="name" required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="E-mail">
          <Input type="email" autoComplete="email" required placeholder="voce@empresa.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Senha" id="new-password" hint="Ao menos 8 caracteres, com letras e números.">
          <PasswordInput id="new-password" autoComplete="new-password" hasHint value={password} onChange={setPassword} />
        </Field>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" className="w-full" loading={submitting}>
          Criar conta
        </Button>
      </form>
    </AuthShell>
  );
}
