import type { ReactNode } from 'react';

interface BadgeProps {
  tone?: 'success' | 'warning' | 'danger' | 'info';
  children: ReactNode;
}

export function Badge({ tone, children }: BadgeProps) {
  return <span className={`badge ${tone ?? ''}`}>{children}</span>;
}
