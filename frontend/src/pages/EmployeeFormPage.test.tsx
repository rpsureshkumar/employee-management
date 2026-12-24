import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

afterEach(() => vi.unstubAllGlobals());

const departments = [{ id: 1, name: 'Engineering' }];

function isoDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

function stubFetch(post?: Response) {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'POST') return Promise.resolve(post);
    if (url === '/api/departments') return Promise.resolve(Response.json(departments));
    if (url === '/api/employees/9') {
      return Promise.resolve(
        Response.json({
          id: 9,
          firstName: 'Eve',
          lastName: 'Adams',
          email: 'eve@example.com',
          phone: null,
          jobTitle: 'Engineer',
          department: departments[0],
          manager: null,
          hireDate: '2024-01-15',
          salary: 85000,
          status: 'ACTIVE',
        }),
      );
    }
    return Promise.resolve(Response.json({ items: [] }));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function posted(fetchMock: ReturnType<typeof stubFetch>) {
  return fetchMock.mock.calls.some(([, init]) => init?.method === 'POST');
}

async function fillForm(hireDate = isoDate(-1)) {
  await screen.findByLabelText('First name');
  await userEvent.type(screen.getByLabelText('First name'), 'Eve');
  await userEvent.type(screen.getByLabelText('Last name'), 'Adams');
  await userEvent.type(screen.getByLabelText('Email'), 'eve@example.com');
  await userEvent.type(screen.getByLabelText('Job title'), 'Engineer');
  await userEvent.selectOptions(screen.getByLabelText('Department'), 'Engineering');
  await userEvent.type(screen.getByLabelText('Hire date'), hireDate);
  await userEvent.type(screen.getByLabelText('Salary'), '85000');
}

function renderForm() {
  return render(
    <MemoryRouter initialEntries={['/employees/new']}>
      <App />
    </MemoryRouter>,
  );
}

describe('EmployeeFormPage', () => {
  it('opens the new employee page with status Active after saving', async () => {
    const fetchMock = stubFetch(Response.json({ id: 9 }, { status: 201 }));
    renderForm();

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('heading', { name: 'Eve Adams' })).toBeInTheDocument();
    expect(screen.getByText('ACTIVE')).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(post![1]!.body as string)).toMatchObject({ departmentId: 1, salary: 85000 });
  });

  it('shows the duplicate email message under the email and keeps the input', async () => {
    stubFetch(
      Response.json(
        { status: 409, message: 'That email is already used', fieldErrors: [] },
        { status: 409 },
      ),
    );
    renderForm();

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('That email is already used')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveValue('eve@example.com');
    expect(screen.getByLabelText('Last name')).toHaveValue('Adams');
  });

  it('rejects a hire date in the future without sending a request', async () => {
    const fetchMock = stubFetch();
    renderForm();

    await fillForm(isoDate(1));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Hire date cannot be in the future')).toBeInTheDocument();
    expect(posted(fetchMock)).toBe(false);
  });

  it('rejects a salary of zero and an invalid email without a request', async () => {
    const fetchMock = stubFetch();
    renderForm();

    await fillForm();
    await userEvent.clear(screen.getByLabelText('Salary'));
    await userEvent.type(screen.getByLabelText('Salary'), '0');
    await userEvent.clear(screen.getByLabelText('Email'));
    await userEvent.type(screen.getByLabelText('Email'), 'nope');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Salary must be greater than 0')).toBeInTheDocument();
    expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
    expect(posted(fetchMock)).toBe(false);
  });

  it('offers a link to add a department when none exist', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([])));
    renderForm();

    expect(await screen.findByText(/Add a department first/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add department' })).toHaveAttribute(
      'href',
      '/departments/new',
    );
    expect(screen.queryByLabelText('First name')).not.toBeInTheDocument();
  });

  it('lists active employees matching the manager search', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(
        url.startsWith('/api/employees?')
          ? Response.json({ items: [{ id: 3, firstName: 'Max', lastName: 'Boss' }] })
          : Response.json(departments),
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderForm();

    await userEvent.type(await screen.findByLabelText('Find a manager'), 'max');

    expect(await screen.findByRole('option', { name: 'Max Boss' })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/employees?search=max&status=ACTIVE',
      expect.anything(),
    );
  });
});
