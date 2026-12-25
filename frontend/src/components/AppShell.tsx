import { Bell, Building2, LayoutDashboard, Menu, Search, Users, UsersRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Avatar } from './Avatar';
import { ToastProvider } from './Toast';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/employees', label: 'Employees', icon: Users, end: false },
  { to: '/departments', label: 'Departments', icon: Building2, end: false },
];

// There is no sign-in yet, so the user card shows the HR administrator role.
const USER = { firstName: 'HR', lastName: 'Admin', role: 'Administrator' };

export function AppShell() {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  // The menu closes by itself when the page changes.
  const menuOpen = menuFor === location.pathname;

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const term = searchText.trim();
    navigate(term ? `/employees?search=${encodeURIComponent(term)}` : '/employees');
  }

  return (
    <ToastProvider>
      <div className="app-shell">
        <div className={`scrim ${menuOpen ? 'open' : ''}`} onClick={() => setMenuFor(null)} aria-hidden="true" />
        <div className={`sidebar ${menuOpen ? 'open' : ''}`}>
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
          <div className="user-card">
            <Avatar firstName={USER.firstName} lastName={USER.lastName} />
            <div>
              <strong>
                {USER.firstName} {USER.lastName}
              </strong>
              <span className="muted">{USER.role}</span>
            </div>
          </div>
        </div>
        <div className="main-col">
          <header className="topbar">
            <button
              type="button"
              className="btn btn-ghost icon-btn menu-btn"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuFor(location.pathname)}
            >
              <Menu size={20} aria-hidden />
            </button>
            <form className="topbar-search" role="search" onSubmit={submitSearch}>
              <Search size={16} aria-hidden />
              <input
                className="input"
                type="search"
                aria-label="Search people"
                placeholder="Search people…"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
              />
            </form>
            <div className="topbar-actions">
              <button type="button" className="btn btn-ghost icon-btn" aria-label="Notifications">
                <Bell size={18} aria-hidden />
                <span className="notify-dot" aria-hidden="true" />
              </button>
              <Avatar firstName={USER.firstName} lastName={USER.lastName} />
            </div>
          </header>
          <main className="page-main">
            <div className="page">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
