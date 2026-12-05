import * as React from 'react';
import { cn } from '@/lib/utils';

const fieldClass =
  'w-full rounded-md border border-input bg-background px-3 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive sm:text-sm';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldClass, 'h-10', className)} {...props} />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldClass, 'min-h-[180px] py-2 leading-6', className)} {...props} />
));
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn(fieldClass, 'h-10', className)} {...props} />
));
Select.displayName = 'Select';

/**
 * Rótulo, campo e mensagem de ajuda ou erro, ligados para leitores de tela.
 * Se o filho não for o próprio campo (ex.: campo com botão), informe `id` e use o mesmo id no campo.
 */
export function Field({
  label,
  hint,
  error,
  id: idProp,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  children: React.ReactElement<{ id?: string; 'aria-describedby'?: string }>;
}) {
  const autoId = React.useId();
  const id = idProp ?? children.props.id ?? autoId;
  const messageId = `${id}-msg`;
  const message = error ?? hint;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {idProp ? children : React.cloneElement(children, { id, 'aria-describedby': message ? messageId : undefined })}
      {message && (
        <p id={messageId} className={cn('text-sm', error ? 'font-medium text-destructive' : 'text-muted-foreground')}>
          {message}
        </p>
      )}
    </div>
  );
}
