import type { ReactNode } from 'react';

interface DataTableProps {
  caption: string;
  children: ReactNode;
}

// Scrolls sideways inside its card on narrow screens; the caller supplies thead and tbody.
export function DataTable({ caption, children }: DataTableProps) {
  return (
    <div className="table-wrap">
      <table className="table">
        <caption className="visually-hidden">{caption}</caption>
        {children}
      </table>
    </div>
  );
}
