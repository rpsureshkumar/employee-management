import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DepartmentsPage } from './DepartmentsPage';

afterEach(() => vi.unstubAllGlobals());

function renderPage() {
  return render(
    <MemoryRouter>
      <DepartmentsPage />
    </MemoryRouter>,
  );
}

function stubFetch(response: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
}

describe('DepartmentsPage', () => {
  it('shows one row per department with its employee count, sorted by name', async () => {
    stubFetch(
      Response.json([
        { id: 2, name: 'Sales', description: 'Sells', employeeCount: 5 },
        { id: 1, name: 'Engineering', description: 'Builds', employeeCount: 12 },
        { id: 3, name: 'HR', description: null, employeeCount: 0 },
      ]),
    );
    renderPage();
    await screen.findByRole('table');
    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent('Engineering');
    expect(rows[0]).toHaveTextContent('12');
    expect(rows[1]).toHaveTextContent('HR');
    expect(rows[2]).toHaveTextContent('Sales');
    expect(rows[2]).toHaveTextContent('5');
  });

  it('shows an empty message and an Add department button when there are none', async () => {
    stubFetch(Response.json([]));
    renderPage();
    expect(await screen.findByText('No departments yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add department' })).toHaveAttribute(
      'href',
      '/departments/new',
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the error banner and no table when the API fails', async () => {
    stubFetch(Response.json({ status: 500, message: 'Server exploded' }, { status: 500 }));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
