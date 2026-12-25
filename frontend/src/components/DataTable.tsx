import type { ReactNode } from 'react';

interface DataTableProps {
  caption: string;
  children: ReactNode;
  // Under 640px each row becomes a stacked card instead of scrolling sideways.
  stacked?: boolean;
}

// Scrolls sideways inside its card on narrow screens; the caller supplies thead and tbody.
export function DataTable({ caption, children, stacked }: DataTableProps) {
  return (
    <div className="table-wrap">
      <table className={stacked ? 'table table-stacked' : 'table'}>
        <caption className="visually-hidden">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
