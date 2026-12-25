import { Card } from './Card';
import { TableSkeleton } from './Skeleton';

export function LoadingState({ rows }: { rows?: number }) {
  return (
    <Card>
      <TableSkeleton rows={rows} />
    </Card>
  );
}
