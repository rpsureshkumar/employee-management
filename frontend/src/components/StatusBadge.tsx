export function StatusBadge({ status }: { status: string }) {
  if (status !== 'INACTIVE') return <>{status}</>;
  return <span className="status-badge status-badge-inactive">Inactive</span>;
}
