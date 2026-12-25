import {
  Building2,
  CalendarPlus,
  Plus,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Link } from 'react-router-dom';
import { useApiQuery } from '../api/useApiQuery';
import { Avatar } from '../components/Avatar';
import { ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { formatNumber, relativeDate } from '../format';

interface DepartmentHeadcount {
  departmentId: number;
  name: string;
  count: number;
}

interface MonthlyHeadcount {
  month: string; // 2026-03
  hires: number;
  headcount: number;
}

interface Dashboard {
  employeesPerDepartment: DepartmentHeadcount[];
  newHiresThisMonth: number;
  activeCount: number;
  inactiveCount: number;
  headcountPerMonth?: MonthlyHeadcount[];
}

interface RecentEmployee {
  id: number;
  firstName: string;
  lastName: string;
  jobTitle: string;
  department: { name: string } | null;
  hireDate: string;
}

const SLICE_COLOURS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
];
const SLICE_CLASSES = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
const MAX_SLICES = 6;

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function monthLabel(month: string): string {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1, 1)).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
}

// Busiest departments get their own slice; the rest share one so the donut stays readable.
function slices(departments: DepartmentHeadcount[]) {
  const sorted = departments
    .filter((d) => d.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  if (sorted.length <= MAX_SLICES) return sorted.map((d) => ({ name: d.name, count: d.count }));
  const rest = sorted.slice(MAX_SLICES - 1).reduce((sum, d) => sum + d.count, 0);
  return [...sorted.slice(0, MAX_SLICES - 1).map((d) => ({ name: d.name, count: d.count })), { name: 'Other', count: rest }];
}

export function DashboardPage() {
  const { data, loading, error, retry } = useApiQuery<Dashboard>('/dashboard');
  const recent = useApiQuery<{ items: RecentEmployee[] }>('/employees?page=0&sort=hireDate%2Cdesc');

  const now = new Date();
  const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const noEmployees = data !== null && data.activeCount + data.inactiveCount === 0;
  const months = data?.headcountPerMonth ?? [];
  const last = months[months.length - 1];
  const previous = months[months.length - 2];
  const total = data ? data.activeCount + data.inactiveCount : 0;
  const parts = data ? slices(data.employeesPerDepartment) : [];
  const partsTotal = parts.reduce((sum, p) => sum + p.count, 0);
  const growth = months.length > 0 ? months[months.length - 1].headcount - months[0].headcount : 0;

  return (
    <>
      <PageHeader
        title={greeting(now)}
        description={`${today}. Here is how your team looks today.`}
        action={
          <div className="page-header-actions">
            <ButtonLink to="/departments/new">
              <Building2 size={16} aria-hidden />
              Add department
            </ButtonLink>
            <ButtonLink variant="primary" to="/employees/new">
              <Plus size={16} aria-hidden />
              Add employee
            </ButtonLink>
          </div>
        }
      />
      {loading && <LoadingState rows={4} />}
      {error && <ErrorBanner message={error} onRetry={retry} />}
      {data && (
        <>
          <ul className="stat-grid">
            <StatCard
              icon={Users}
              value={formatNumber(total)}
              label="Total employees"
              trend={last && previous ? { change: last.headcount - previous.headcount, note: 'vs last month' } : undefined}
            />
            <StatCard icon={UserCheck} tone="green" value={formatNumber(data.activeCount)} label="Active employees" note="Currently working" />
            <StatCard
              icon={CalendarPlus}
              value={data.newHiresThisMonth}
              label="New hires this month"
              trend={last && previous ? { change: last.hires - previous.hires, note: 'vs last month' } : undefined}
            />
            <StatCard icon={UserMinus} tone="amber" value={formatNumber(data.inactiveCount)} label="Inactive employees" note="Not currently working" />
          </ul>

          <div className="grid-12">
            <Card
              className="col-7"
              title="Headcount over time"
              subtitle={
                months.length > 0
                  ? `${growth >= 0 ? 'Grew by' : 'Shrank by'} ${Math.abs(growth)} ${Math.abs(growth) === 1 ? 'person' : 'people'} in the last 12 months`
                  : 'Employees by month'
              }
            >
              {months.length > 0 ? (
                <div
                  className="chart-body"
                  role="img"
                  aria-label={`Headcount per month, from ${months[0].headcount} to ${last.headcount} employees over ${months.length} months`}
                >
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={months.map((m) => ({ ...m, label: monthLabel(m.month) }))} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="headcountFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.3} />
                          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 3" />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                      <YAxis tickLine={false} axisLine={false} allowDecimals={false} domain={['dataMin - 2', 'dataMax + 2']} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                      <Tooltip formatter={(value) => [value, 'Employees']} />
                      <Area type="monotone" dataKey="headcount" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#headcountFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyState icon={Users} title="No history yet" description="Headcount over time appears once employees have hire dates." />
              )}
            </Card>

            <Card
              className="col-5"
              title="Employees by department"
              subtitle={parts.length > 0 ? `${parts[0].name} is the largest team` : 'Active employees per team'}
            >
              {noEmployees || parts.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No employees yet"
                  description="Headcount per department appears here once you add employees."
                />
              ) : (
                <div className="chart-body donut-wrap">
                  <div className="donut-center" role="img" aria-label="Share of active employees per department">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={parts} dataKey="count" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2} cornerRadius={4} stroke="none">
                          {parts.map((part, index) => (
                            <Cell key={part.name} fill={SLICE_COLOURS[index % SLICE_COLOURS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [value, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-total">
                      <strong>{partsTotal}</strong>
                      <span>Active</span>
                    </div>
                  </div>
                  <ul className="legend" aria-label="Active employees per department">
                    {parts.map((part, index) => (
                      <li key={part.name}>
                        <span className={`swatch ${SLICE_CLASSES[index % SLICE_CLASSES.length]}`} aria-hidden="true" />
                        <span className="legend-name">{part.name}</span>
                        <span className="legend-value">{part.count}</span>
                        <span className="legend-share">{Math.round((part.count / partsTotal) * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card
              className="col-7"
              title="Recent hires"
              subtitle="The newest people to join"
              action={<Link to="/employees?sort=hireDate%2Cdesc" className="link">View all</Link>}
            >
              {recent.data && recent.data.items.length > 0 ? (
                <ul className="activity">
                  {recent.data.items.slice(0, 5).map((employee) => (
                    <li key={employee.id}>
                      <Avatar firstName={employee.firstName} lastName={employee.lastName} />
                      <div className="grow">
                        <strong>
                          <Link to={`/employees/${employee.id}`}>
                            {employee.firstName} {employee.lastName}
                          </Link>
                        </strong>
                        <span>
                          {employee.jobTitle}
                          {employee.department ? ` · ${employee.department.name}` : ''}
                        </span>
                      </div>
                      <span className="when">{relativeDate(employee.hireDate)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={UserPlus}
                  title={recent.loading ? 'Loading recent hires…' : 'No hires yet'}
                  description={recent.loading ? undefined : 'New employees appear here as soon as you add them.'}
                />
              )}
            </Card>

            <Card className="col-5" title="Quick actions" subtitle="Jump straight to common tasks">
              <div className="quick-actions">
                <Link to="/employees/new" className="quick-action">
                  <span className="stat-icon">
                    <UserPlus size={18} aria-hidden />
                  </span>
                  Add employee
                  <small>Create a new profile</small>
                </Link>
                <Link to="/departments/new" className="quick-action">
                  <span className="stat-icon green">
                    <Building2 size={18} aria-hidden />
                  </span>
                  Add department
                  <small>Set up a new team</small>
                </Link>
                <Link to="/employees?status=INACTIVE" className="quick-action">
                  <span className="stat-icon amber">
                    <UserMinus size={18} aria-hidden />
                  </span>
                  Review inactive
                  <small>People who have left</small>
                </Link>
                <Link to="/employees" className="quick-action">
                  <span className="stat-icon">
                    <Users size={18} aria-hidden />
                  </span>
                  Browse employees
                  <small>Search and filter</small>
                </Link>
              </div>
            </Card>
          </div>
        </>
      )}
    </>
  );
}
