import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/common/States';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input } from '@/components/ui/input';
import { api, errorMessage } from '@/lib/api';

export function ChangePasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const close = (value: boolean) => {
    if (!value) {
      setCurrent('');
      setNext('');
      setError(null);
      setDone(false);
    }
    onOpenChange(value);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.post('/auth/change-password', { currentPassword: current, newPassword: next });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close} title="Alterar senha" description="Use ao menos 8 caracteres, com letras e números.">
      {done ? (
        <div className="space-y-4">
          <Alert tone="success">Senha alterada. As outras sessões abertas foram encerradas.</Alert>
          <Button className="w-full" onClick={() => close(false)}>
            Fechar
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Senha atual">
            <Input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          </Field>
          <Field label="Nova senha">
            <Input type="password" autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />
          </Field>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" className="w-full" loading={saving}>
            Salvar nova senha
          </Button>
        </form>
      )}
    </Dialog>
  );
}
