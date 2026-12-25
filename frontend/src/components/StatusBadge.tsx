import { Badge } from './Badge';

const STATUS = {
  ACTIVE: { tone: 'success', text: 'Active' },
  INACTIVE: { tone: 'warning', text: 'Inactive' },
} as const;

export function StatusBadge({ status }: { status: string }) {
  const known = STATUS[status as keyof typeof STATUS];
  if (!known) return <Badge>{status}</Badge>;
  return <Badge tone={known.tone}>{known.text}</Badge>;
}
