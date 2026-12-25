import type { ReactNode } from 'react';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card">
      {title && (
        <div className="card-header">
          <h2>{title}</h2>
        </div>
      )}
      {children}
    </section>
  );
}
