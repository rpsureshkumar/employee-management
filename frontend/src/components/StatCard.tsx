import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  tone?: 'green' | 'amber' | 'red';
  value: number | string;
  label: string;
  note?: string;
  /** The value is a name rather than a number: show it smaller and cut it off with an ellipsis. */
  text?: boolean;
  /** Change since the previous period; omit when there is no history. */
  trend?: { change: number; unit?: string; note: string };
}

function Trend({ change, unit = '', note }: NonNullable<StatCardProps['trend']>) {
  const direction = change > 0 ? 'up' : change < 0 ? 'down' : 'flat';
  const Icon = direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;
  const sign = change > 0 ? '+' : '';
  return (
    <div className={`trend ${direction}`}>
      <Icon size={14} aria-hidden />
      <span>
        {sign}
        {change}
        {unit}
      </span>
      <span className="trend-note"> {note}</span>
    </div>
  );
}

// Renders a list item: place inside <ul className="stat-grid">.
export function StatCard({ icon: Icon, tone, value, label, note, trend, text }: StatCardProps) {
  return (
    <li className="card stat-card">
      <span className={`stat-icon ${tone ?? ''}`}>
        <Icon size={20} aria-hidden />
      </span>
      <div>
        <div className="stat-label">{label}</div>
        <div className={`stat-value ${text ? 'text' : ''}`}>{value}</div>
        {trend ? <Trend {...trend} /> : note && <div className="stat-note">{note}</div>}
      </div>
    </li>
  );
}
