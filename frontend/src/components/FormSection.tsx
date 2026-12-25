import type { ReactNode } from 'react';

interface FormSectionProps {
  title: string;
  description: string;
  children: ReactNode;
}

// Title and help on the left, fields on the right (stacked on small screens).
export function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <section className="form-section">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>
      {children}
    </section>
  );
}
