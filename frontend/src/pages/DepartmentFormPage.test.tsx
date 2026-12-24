import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

afterEach(() => vi.unstubAllGlobals());

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

describe('DepartmentFormPage', () => {
  it('returns to the list with the new department after saving', async () => {
    const departments = [{ id: 1, name: 'Finance', description: null, employeeCount: 0 }];
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      Promise.resolve(
        init?.method === 'POST'
          ? Response.json(departments[0], { status: 201 })
          : Response.json(departments),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/departments/new');

    await userEvent.type(screen.getByLabelText('Name'), 'Finance');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('table')).toHaveTextContent('Finance');
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(post![1]!.body as string)).toMatchObject({ name: 'Finance' });
  });

  it('shows the duplicate message under the name and keeps the input', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json(
          { status: 409, message: 'A department with that name already exists', fieldErrors: [] },
          { status: 409 },
        ),
      ),
    );
    renderAt('/departments/new');

    await userEvent.type(screen.getByLabelText('Name'), 'finance');
    await userEvent.type(screen.getByLabelText('Description'), 'Money');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('A department with that name already exists')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('finance');
    expect(screen.getByLabelText('Description')).toHaveValue('Money');
  });

  it('requires a name and sends no request when it is empty', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/departments/new');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Department name is required')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a description over 500 characters without a request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/departments/new');

    await userEvent.type(screen.getByLabelText('Name'), 'Ops');
    await userEvent.click(screen.getByLabelText('Description'));
    await userEvent.paste('x'.repeat(501));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/at most 500 characters/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('loads the department into the edit form and saves with PUT', async () => {
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') return Promise.resolve(Response.json({ id: 4 }));
      if (url === '/api/departments/4') {
        return Promise.resolve(Response.json({ id: 4, name: 'Ops', description: 'Runs' }));
      }
      return Promise.resolve(Response.json([]));
    });
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/departments/4/edit');

    const name = await screen.findByLabelText('Name');
    expect(name).toHaveValue('Ops');
    await userEvent.clear(name);
    await userEvent.type(name, 'Operations');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('No departments yet')).toBeInTheDocument();
    const put = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT');
    expect(put![0]).toBe('/api/departments/4');
  });
});
