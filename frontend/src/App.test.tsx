import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { ErrorBanner } from './components/ErrorBanner';
import { useApiQuery } from './api/useApiQuery';

function Path() {
  return <div data-testid="path">{useLocation().pathname}</div>;
}

function renderAt(url: string) {
  return render(
    <MemoryRouter initialEntries={[url]}>
      <App />
      <Path />
    </MemoryRouter>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('navigation', () => {
  it('shows the matching title and URL for each nav link', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(screen.getByRole('heading', { name: /^Good (morning|afternoon|evening)$/ })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Employees' }));
    expect(screen.getByRole('heading', { name: 'Employees' })).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent('/employees');

    await user.click(screen.getByRole('link', { name: 'Departments' }));
    expect(screen.getByRole('heading', { name: 'Departments' })).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent('/departments');

    await user.click(screen.getByRole('link', { name: 'Dashboard' }));
    expect(screen.getByTestId('path')).toHaveTextContent('/');
  });

  it('shows the layout navigation on /departments', () => {
    renderAt('/departments');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('Dashboard');
    expect(nav).toHaveTextContent('Employees');
    expect(nav).toHaveTextContent('Departments');
    expect(screen.getByRole('heading', { name: 'Departments' })).toBeInTheDocument();
  });

  it('shows Page not found with a link home for unknown URLs', async () => {
    const user = userEvent.setup();
    renderAt('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Back to home' }));
    expect(screen.getByRole('heading', { name: /^Good (morning|afternoon|evening)$/ })).toBeInTheDocument();
  });
});

describe('page load when the server is down', () => {
  it('shows the unreachable-server banner', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    function Probe() {
      const { error } = useApiQuery<unknown>('/employees');
      return error ? <ErrorBanner message={error} /> : null;
    }
    render(<Probe />);
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Cannot reach the server. Please try again.'),
    );
  });
});
