import { MoreHorizontal, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export interface RowMenuItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

interface RowMenuProps {
  label: string;
  items: RowMenuItem[];
}

// A "..." button that opens a short list of links; closes on Escape or a click outside.
export function RowMenu({ label, items }: RowMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="menu" ref={root} onClick={(event) => event.stopPropagation()}>
      <button
        type="button"
        className="btn btn-ghost icon-btn"
        aria-label={label}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <MoreHorizontal size={18} aria-hidden />
      </button>
      {open && (
        <div className="menu-list">
          {items.map(({ label: text, to, icon: Icon }) => (
            <Link key={to} to={to} onClick={() => setOpen(false)}>
              <Icon size={16} aria-hidden />
              {text}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
