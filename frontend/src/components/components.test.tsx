import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Users } from 'lucide-react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import { DataTable } from './DataTable';
import { EmptyState } from './EmptyState';
import { ErrorBanner } from './ErrorBanner';
import { PageHeader } from './PageHeader';
import { Skeleton } from './Skeleton';
import { StatCard } from './StatCard';
import { StatusBadge } from './StatusBadge';
import { ToastProvider, useToast } from './Toast';

function ShowToast() {
  const toast = useToast();
  return <button onClick={() => toast('Saved it')}>Go</button>;
}

describe('shared components', () => {
  it('AppShell marks the current page in the sidebar', () => {
    render(
      <MemoryRouter initialEntries={['/employees']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="employees" element={<p>Body</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Employees' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('PageHeader shows title, description and action', () => {
    render(<PageHeader title="Staff" description="All staff" action={<button>New</button>} />);
    expect(screen.getByRole('heading', { name: 'Staff' })).toBeInTheDocument();
    expect(screen.getByText('All staff')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument();
  });

  it('Card shows its title', () => {
    render(<Card title="Details">x</Card>);
    expect(screen.getByRole('heading', { name: 'Details' })).toBeInTheDocument();
  });

  it('StatCard shows value and label', () => {
    render(
      <ul>
        <StatCard icon={Users} value={7} label="Seven" />
      </ul>,
    );
    expect(screen.getByRole('listitem')).toHaveTextContent('7Seven');
  });

  it('DataTable names the table by its caption', () => {
    render(
      <DataTable caption="People">
        <tbody />
      </DataTable>,
    );
    expect(screen.getByRole('table', { name: 'People' })).toBeInTheDocument();
  });

  it('Badge and StatusBadge show readable words', () => {
    render(
      <>
        <Badge>Plain</Badge>
        <StatusBadge status="INACTIVE" />
      </>,
    );
    expect(screen.getByText('Plain')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });

  it('Button runs its handler', async () => {
    const onClick = vi.fn();
    render(
      <Button variant="primary" onClick={onClick}>
        Go
      </Button>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalled();
  });

  it('EmptyState shows its message and action', () => {
    render(<EmptyState icon={Users} title="Nothing" description="Add one" action={<button>Add</button>} />);
    expect(screen.getByRole('heading', { name: 'Nothing' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('Skeleton is hidden from screen readers', () => {
    const { container } = render(<Skeleton />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('ErrorBanner offers Retry', async () => {
    const onRetry = vi.fn();
    render(<ErrorBanner message="Broken" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('Toast shows a message and can be dismissed', async () => {
    render(
      <ToastProvider>
        <ShowToast />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(screen.getByText('Saved it')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByText('Saved it')).not.toBeInTheDocument();
  });
});
