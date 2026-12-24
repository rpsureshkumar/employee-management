import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

afterEach(() => vi.unstubAllGlobals());

const employee5 = {
  id: 5,
  firstName: 'Eve',
  lastName: 'Worker',
  email: 'eve@example.com',
  phone: '+1 555 0100',
  jobTitle: 'Engineer',
  department: { id: 1, name: 'Engineering' },
  manager: { id: 2, firstName: 'Mia', lastName: 'Boss' },
  hireDate: '2024-01-15',
  salary: 85000,
  status: 'ACTIVE',
};
const manager = { ...employee5, id: 2, firstName: 'Mia', lastName: 'Boss', manager: null };

function stubApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) => {
      if (url.startsWith('/api/employees?')) {
        return Promise.resolve(
          Response.json({ items: [employee5], page: 0, totalItems: 1, totalPages: 1 }),
        );
      }
      if (url === '/api/employees/5') return Promise.resolve(Response.json(employee5));
      if (url === '/api/employees/2') return Promise.resolve(Response.json(manager));
      return Promise.resolve(Response.json({ status: 404, message: 'Not found' }, { status: 404 }));
    }),
  );
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
    </MemoryRouter>,
  );
}

describe('EmployeeDetailPage', () => {
  it('shows all fields including salary and status after clicking a row in the list', async () => {
    stubApi();
    renderAt('/employees');
    await userEvent.click(await screen.findByRole('row', { name: /Eve Worker/ }));
    expect(await screen.findByRole('heading', { name: 'Eve Worker' })).toBeInTheDocument();
    for (const text of ['eve@example.com', '+1 555 0100', 'Engineer', 'Engineering', '2024-01-15', '85000', 'ACTIVE']) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it('opens the manager page from the manager link', async () => {
    stubApi();
    renderAt('/employees/5');
    await userEvent.click(await screen.findByRole('link', { name: 'Mia Boss' }));
    expect(await screen.findByRole('heading', { name: 'Mia Boss' })).toBeInTheDocument();
  });

  it('shows Employee not found with a link back to the list', async () => {
    stubApi();
    renderAt('/employees/999');
    expect(await screen.findByText('Employee not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to employees' })).toHaveAttribute('href', '/employees');
  });
});
