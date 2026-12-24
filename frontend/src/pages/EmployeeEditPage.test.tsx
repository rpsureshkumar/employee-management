import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

afterEach(() => vi.unstubAllGlobals());

const departments = [{ id: 1, name: 'Engineering' }];

const employee = {
  id: 5,
  firstName: 'Eve',
  lastName: 'Adams',
  email: 'eve@example.com',
  phone: null,
  jobTitle: 'Engineer',
  department: departments[0],
  manager: { id: 3, firstName: 'Max', lastName: 'Boss' },
  hireDate: '2024-01-15',
  salary: 85000,
  status: 'ACTIVE',
};

function stubFetch(put?: Response) {
  let current = employee;
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'PUT') {
      if (put) return Promise.resolve(put);
      current = { ...current, ...JSON.parse(init.body as string), manager: current.manager };
      return Promise.resolve(Response.json(current));
    }
    if (url === '/api/departments') return Promise.resolve(Response.json(departments));
    if (url === '/api/employees/5') return Promise.resolve(Response.json(current));
    return Promise.resolve(
      Response.json({
        items: [
          { id: 5, firstName: 'Eve', lastName: 'Adams' },
          { id: 6, firstName: 'Evan', lastName: 'Lee' },
        ],
      }),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderEdit() {
  return render(
    <MemoryRouter initialEntries={['/employees/5/edit']}>
      <App />
    </MemoryRouter>,
  );
}

describe('Edit employee page', () => {
  it('shows the new job title on the details page after saving', async () => {
    stubFetch();
    renderEdit();

    const title = await screen.findByLabelText('Job title');
    expect(title).toHaveValue('Engineer');
    expect(screen.getByLabelText('Status')).toHaveValue('ACTIVE');
    await userEvent.clear(title);
    await userEvent.type(title, 'Senior Engineer');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'Eve Adams' })).toBeInTheDocument();
    expect(await screen.findByText('Senior Engineer')).toBeInTheDocument();
  });

  it('shows the reporting loop message under the manager field', async () => {
    stubFetch(
      Response.json(
        {
          status: 400,
          message: 'Validation failed',
          fieldErrors: [
            { field: 'managerId', message: 'This manager change would create a reporting loop' },
          ],
        },
        { status: 400 },
      ),
    );
    renderEdit();

    await screen.findByLabelText('Job title');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByText('This manager change would create a reporting loop'),
    ).toBeInTheDocument();
  });

  it('requires a last name and sends no request', async () => {
    const fetchMock = stubFetch();
    renderEdit();

    await userEvent.clear(await screen.findByLabelText('Last name'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Last name is required')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PUT')).toBe(false);
  });

  it('leaves the employee out of the manager picker', async () => {
    stubFetch();
    renderEdit();

    await userEvent.type(await screen.findByLabelText('Find a manager'), 'ev');

    expect(await screen.findByRole('option', { name: 'Evan Lee' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Eve Adams' })).not.toBeInTheDocument();
  });
});
