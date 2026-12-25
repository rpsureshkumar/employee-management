import { AlertCircle } from 'lucide-react';

export function FieldError({ id, message }: { id?: string; message?: string }) {
  if (!message) return null;
  return (
    <span id={id} className="field-error">
      <AlertCircle size={14} aria-hidden />
      {message}
    </span>
  );
}
