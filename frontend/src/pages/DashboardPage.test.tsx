import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';

afterEach(() => vi.unstubAllGlobals());

function stubFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

function tile(label: string) {
  return screen.getByText(label).closest('li') as HTMLElement;
}

describe('DashboardPage', () => {
  it('shows the active, inactive and new hire figures in tiles', async () => {
    stubFetch(
      Response.json({
        activeCount: 8,
        inactiveCount: 2,
        newHiresThisMonth: 3,
        employeesPerDepartment: [{ departmentId: 1, name: 'Engineering', count: 8 }],
      }),
    );
    render(<DashboardPage />);
    await screen.findByText('Active employees');
    expect(tile('Active employees')).toHaveTextContent('8');
    expect(tile('Inactive employees')).toHaveTextContent('2');
    expect(tile('New hires this month')).toHaveTextContent('3');
  });

  it('lists departments by count, including one with 0 employees', async () => {
    stubFetch(
      Response.json({
        activeCount: 8,
        inactiveCount: 0,
        newHiresThisMonth: 0,
        employeesPerDepartment: [
          { departmentId: 3, name: 'Legal', count: 0 },
          { departmentId: 1, name: 'Engineering', count: 5 },
          { departmentId: 2, name: 'Sales', count: 3 },
        ],
      }),
    );
    render(<DashboardPage />);
    const table = await screen.findByRole('table');
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('Engineering');
    expect(rows[1]).toHaveTextContent('Sales');
    expect(rows[2]).toHaveTextContent('Legal');
    expect(rows[2]).toHaveTextContent('0');
  });

  it('shows zeros and "No employees yet" when there are no employees', async () => {
    stubFetch(
      Response.json({
        activeCount: 0,
        inactiveCount: 0,
        newHiresThisMonth: 0,
        employeesPerDepartment: [],
      }),
    );
    render(<DashboardPage />);
    expect(await screen.findByText('No employees yet')).toBeInTheDocument();
    expect(tile('Active employees')).toHaveTextContent('0');
    expect(tile('Inactive employees')).toHaveTextContent('0');
    expect(tile('New hires this month')).toHaveTextContent('0');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the error banner instead of tiles when the API fails', async () => {
    stubFetch(Response.json({ status: 500, message: 'Server exploded' }, { status: 500 }));
    render(<DashboardPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    expect(screen.queryByText('Active employees')).not.toBeInTheDocument();
  });
});
