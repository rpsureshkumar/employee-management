import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EmployeesPage } from './EmployeesPage';

afterEach(() => vi.unstubAllGlobals());

function LocationProbe() {
  const location = useLocation();
  return <output aria-label="location">{location.search}</output>;
}

function renderPage(url = '/employees') {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <EmployeesPage />
      <LocationProbe />
    </MemoryRouter>,
  );
}

function employee(id: number) {
  return {
    id,
    firstName: 'First' + id,
    lastName: 'Last' + id,
    email: `e${id}@example.com`,
    jobTitle: 'Engineer',
    department: { id: 1, name: 'Engineering' },
    hireDate: '2024-01-15',
    status: 'ACTIVE',
  };
}

function pageOf(count: number, totalItems: number, page = 0) {
  return {
    items: Array.from({ length: count }, (_, i) => employee(i + 1)),
    page,
    totalItems,
    totalPages: Math.ceil(totalItems / 20),
  };
}

const departments = [
  { id: 1, name: 'Engineering' },
  { id: 2, name: 'Finance' },
];

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockImplementation((url: string) =>
    Promise.resolve(url.startsWith('/api/departments') ? Response.json(departments) : response.clone()),
  );
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('EmployeesPage', () => {
  it('shows 20 rows and the page count for 45 employees', async () => {
    stubFetch(Response.json(pageOf(20, 45)));
    renderPage();
    await screen.findByRole('table');
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(21);
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('sorts newest first and keeps the sort in the URL after clicking Hire date twice', async () => {
    const fetchMock = stubFetch(Response.json(pageOf(20, 45)));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Hire date' }));
    await userEvent.click(screen.getByRole('button', { name: 'Hire date' }));
    const query = new URLSearchParams(screen.getByLabelText('location').textContent ?? '');
    expect(query.get('sort')).toBe('hireDate,desc');
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/employees?page=0&sort=hireDate%2Cdesc',
      expect.anything(),
    );
  });

  it('opens the page and sort given in the URL', async () => {
    const fetchMock = stubFetch(Response.json(pageOf(5, 45, 2)));
    renderPage('/employees?page=3&sort=email,desc');
    expect(await screen.findByText('Page 3 of 3')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith('/api/employees?page=2&sort=email%2Cdesc', expect.anything());
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('moves to the next page with the Next button', async () => {
    stubFetch(Response.json(pageOf(20, 45)));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
    expect(screen.getByLabelText('location')).toHaveTextContent('page=2');
  });

  it('moves back with the Previous button', async () => {
    stubFetch(Response.json(pageOf(20, 45, 1)));
    renderPage('/employees?page=2&sort=lastName,asc');
    await userEvent.click(await screen.findByRole('button', { name: 'Previous' }));
    expect(screen.getByLabelText('location')).toHaveTextContent('page=1');
  });

  it('returns to the first page when the sort changes', async () => {
    stubFetch(Response.json(pageOf(20, 45, 1)));
    renderPage('/employees?page=2&sort=lastName,asc');
    await userEvent.click(await screen.findByRole('button', { name: 'Job title' }));
    const query = new URLSearchParams(screen.getByLabelText('location').textContent ?? '');
    expect(query.get('page')).toBeNull();
    expect(query.get('sort')).toBe('jobTitle,asc');
  });

  it('shows an empty state and an Add employee button when there are no employees', async () => {
    stubFetch(Response.json(pageOf(0, 0)));
    renderPage();
    expect(await screen.findByText('No employees yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add employee' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows the error banner when the API fails', async () => {
    stubFetch(Response.json({ status: 500, message: 'Server exploded' }, { status: 500 }));
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Server exploded');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('searches after a 300 ms pause and goes back to page 1', async () => {
    const fetchMock = stubFetch(Response.json(pageOf(1, 1)));
    renderPage('/employees?page=2&sort=lastName,asc');
    await screen.findByRole('table');
    await userEvent.type(screen.getByLabelText('Search'), 'silva');
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('search=silva'), expect.anything());
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        '/api/employees?page=0&sort=lastName%2Casc&search=silva',
        expect.anything(),
      ),
    );
    const query = new URLSearchParams(screen.getByLabelText('location').textContent ?? '');
    expect(query.get('search')).toBe('silva');
    expect(query.get('page')).toBeNull();
  });

  it('filters by department and status and keeps them in the URL', async () => {
    const fetchMock = stubFetch(Response.json(pageOf(1, 1)));
    renderPage();
    await screen.findByRole('option', { name: 'Finance' });
    await userEvent.selectOptions(screen.getByLabelText('Department'), 'Finance');
    await userEvent.click(within(screen.getByRole('group', { name: 'Status' })).getByRole('button', { name: 'Inactive' }));
    await waitFor(() =>
      expect(fetchMock).toHaveBeenLastCalledWith(
        '/api/employees?page=0&sort=lastName%2Casc&departmentId=2&status=INACTIVE',
        expect.anything(),
      ),
    );
    expect(screen.getByLabelText('location')).toHaveTextContent('departmentId=2');
  });

  it('shows a no-match message and a Clear filters link when the search finds nobody', async () => {
    stubFetch(Response.json(pageOf(0, 0)));
    renderPage('/employees?search=zzz');
    expect(await screen.findByText('No employees match your search')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Clear filters' })).toHaveAttribute('href', '/employees');
    expect(screen.queryByText('No employees yet')).not.toBeInTheDocument();
  });
});
