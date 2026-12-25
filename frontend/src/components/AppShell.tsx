import { Building2, LayoutDashboard, Users, UsersRound } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { ToastProvider } from './Toast';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'Employees', icon: Users, end: false },
  { to: '/departments', label: 'Departments', icon: Building2, end: false },
];

export function AppShell() {
  return (
    <ToastProvider>
      <div className="app-shell">
        <div className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-mark">
              <UsersRound size={18} aria-hidden />
            </span>
            People
          </div>
          <nav aria-label="Main" className="sidebar-nav">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className="nav-link">
                <Icon size={18} aria-hidden />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        <main className="page-main">
          <div className="page">
            <Outlet />
          </div>
        </main>
      </div>
    </ToastProvider>
  );
}
