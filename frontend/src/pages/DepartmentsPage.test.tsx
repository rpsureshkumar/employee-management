import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

  describe('deleting', () => {
    const list = [
      { id: 1, name: 'Engineering', description: null, employeeCount: 3 },
      { id: 2, name: 'Old Team', description: null, employeeCount: 0 },
    ];

    function stubApi(deleteResponse: Response) {
      vi.stubGlobal(
        'fetch',
        vi.fn((_url: string, init?: RequestInit) =>
          Promise.resolve(init?.method === 'DELETE' ? deleteResponse : Response.json(list)),
        ),
      );
    }

    it('removes the row after confirming delete of an empty department', async () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
      stubApi(new Response(null, { status: 204 }));
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Delete Old Team' }));
      expect(confirm).toHaveBeenCalledWith('Delete Old Team?');
      await waitFor(() =>
        expect(screen.queryByRole('cell', { name: /^Old Team/ })).not.toBeInTheDocument(),
      );
      expect(screen.getByRole('cell', { name: /^Engineering/ })).toBeInTheDocument();
    });

    it('keeps the row and sends no request when the confirm is cancelled', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      stubApi(new Response(null, { status: 204 }));
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Delete Old Team' }));
      expect(screen.getByRole('cell', { name: /^Old Team/ })).toBeInTheDocument();
      const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls;
      expect(calls.some(([, init]) => init?.method === 'DELETE')).toBe(false);
    });

    it('disables Delete with a tooltip when the department has employees', async () => {
      stubApi(new Response(null, { status: 204 }));
      renderPage();
      const button = await screen.findByRole('button', { name: 'Delete Engineering' });
      expect(button).toBeDisabled();
      expect(screen.getByTitle('Move its employees first')).toContainElement(button);
    });

    it('shows a message and keeps the row when the server answers 409', async () => {
      vi.spyOn(window, 'confirm').mockReturnValue(true);
      stubApi(Response.json({ status: 409, message: 'conflict' }, { status: 409 }));
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Delete Old Team' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'This department still has employees and cannot be deleted',
      );
      expect(screen.getByRole('cell', { name: /^Old Team/ })).toBeInTheDocument();
    });
  });
});
