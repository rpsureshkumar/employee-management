import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  tone?: 'green' | 'amber' | 'red';
  value: number | string;
  label: string;
  note?: string;
}

// Renders a list item: place inside <ul className="stat-grid">.
export function StatCard({ icon: Icon, tone, value, label, note }: StatCardProps) {
  return (
    <li className="card stat-card">
      <span className={`stat-icon ${tone ?? ''}`}>
        <Icon size={20} aria-hidden />
      </span>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
        {note && <div className="stat-note">{note}</div>}
      </div>
    </li>
  );
}
