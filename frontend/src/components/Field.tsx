import type { ReactNode } from 'react';
import { FieldError } from './FieldError';

interface FieldProps {
  id: string;
  label: string;
  error?: string;
  help?: string;
  children: ReactNode;
}

// Label above the control, help text and error under it. The control carries the matching id.
export function Field({ id, label, error, help, children }: FieldProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {help && !error && <span className="field-help">{help}</span>}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
