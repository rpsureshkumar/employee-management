import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';

afterEach(() => vi.unstubAllGlobals());

const months = [
  { month: '2026-10', hires: 1, headcount: 9 },
  { month: '2026-11', hires: 0, headcount: 9 },
  { month: '2026-12', hires: 3, headcount: 12 },
];

const recentHires = {
  items: [
    {
      id: 7,
      firstName: 'Ana',
      lastName: 'Silva',
      jobTitle: 'Designer',
      department: { name: 'Engineering' },
      hireDate: '2020-01-15',
    },
  ],
};

// The dashboard asks for its figures and for the newest employees; answer each by address.
function stubFetch(dashboard: Response, employees: Response = Response.json({ items: [] })) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => Promise.resolve((url.includes('/dashboard') ? dashboard : employees).clone())),
  );
}

function renderPage() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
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
        headcountPerMonth: months,
      }),
    );
    renderPage();
    await screen.findByText('Active employees');
    expect(tile('Total employees')).toHaveTextContent('10');
    expect(tile('Active employees')).toHaveTextContent('8');
    expect(tile('Inactive employees')).toHaveTextContent('2');
    expect(tile('New hires this month')).toHaveTextContent('3');
  });

  it('shows the change since last month on the headcount and new hire tiles', async () => {
    stubFetch(
      Response.json({
        activeCount: 12,
        inactiveCount: 0,
        newHiresThisMonth: 3,
        employeesPerDepartment: [{ departmentId: 1, name: 'Engineering', count: 12 }],
        headcountPerMonth: months,
      }),
    );
    renderPage();
    await screen.findByText('Active employees');
    expect(tile('Total employees')).toHaveTextContent('+3');
    expect(tile('New hires this month')).toHaveTextContent('+3 vs last month');
  });

  it('lists departments by count in the legend, leaving out departments with no one', async () => {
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
        headcountPerMonth: months,
      }),
    );
    renderPage();
    const legend = await screen.findByRole('list', { name: 'Active employees per department' });
    const items = legend.querySelectorAll('li');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Engineering');
    expect(items[0]).toHaveTextContent('5');
    expect(items[0]).toHaveTextContent('63%');
    expect(items[1]).toHaveTextContent('Sales');
  });

  it('shows the newest hires with a link to each profile', async () => {
    stubFetch(
      Response.json({
        activeCount: 1,
        inactiveCount: 0,
        newHiresThisMonth: 0,
        employeesPerDepartment: [{ departmentId: 1, name: 'Engineering', count: 1 }],
        headcountPerMonth: months,
      }),
      Response.json(recentHires),
    );
    renderPage();
    const link = await screen.findByRole('link', { name: 'Ana Silva' });
    expect(link).toHaveAttribute('href', '/employees/7');
    expect(screen.getByText(/Designer · Engineering/)).toBeInTheDocument();
  });

  it('offers quick actions to add an employee and a department', async () => {
    stubFetch(
      Response.json({
        activeCount: 1,
        inactiveCount: 0,
        newHiresThisMonth: 0,
        employeesPerDepartment: [],
        headcountPerMonth: months,
      }),
    );
    renderPage();
    await screen.findByText('Quick actions');
    expect(screen.getAllByRole('link', { name: /Add employee/ }).length).toBeGreaterThan(1);
    expect(screen.getAllByRole('link', { name: /Add department/ }).length).toBeGreaterThan(1);
  });

  it('shows zeros and "No employees yet" when there are no employees', async () => {
    stubFetch(
      Response.json({
        activeCount: 0,
        inactiveCount: 0,
        newHiresThisMonth: 0,
        employeesPerDepartment: [],
        headcountPerMonth: [],
      }),
    );
    renderPage();
    expect(await screen.findByText('No employees yet')).toBeInTheDocument();
    expect(tile('Active employees')).toHaveTextContent('0');
    expect(tile('Inactive employees')).toHaveTextContent('0');
    expect(tile('New hires this month')).toHaveTextContent('0');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the error banner instead of tiles when the API fails', async () => {
    stubFetch(Response.json({ status: 500, message: 'Server exploded' }, { status: 500 }));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    expect(screen.queryByText('Active employees')).not.toBeInTheDocument();
  });
});
