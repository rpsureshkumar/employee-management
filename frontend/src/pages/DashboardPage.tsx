import { CalendarPlus, UserCheck, UserMinus, Users } from 'lucide-react';
import { useApiQuery } from '../api/useApiQuery';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';

interface DepartmentHeadcount {
  departmentId: number;
  name: string;
  count: number;
}

interface Dashboard {
  employeesPerDepartment: DepartmentHeadcount[];
  newHiresThisMonth: number;
  activeCount: number;
  inactiveCount: number;
}

export function DashboardPage() {
  const { data, loading, error, retry } = useApiQuery<Dashboard>('/dashboard');

  const departments = data
    ? [...data.employeesPerDepartment].sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name),
      )
    : [];
  const maxCount = Math.max(1, ...departments.map((d) => d.count));
  const noEmployees = data !== null && data.activeCount + data.inactiveCount === 0;

  return (
    <>
      <PageHeader title="Dashboard" description="A quick look at your people." />
      {loading && <LoadingState rows={4} />}
      {error && <ErrorBanner message={error} onRetry={retry} />}
      {data && (
        <>
          <ul className="stat-grid">
            <StatCard icon={UserCheck} tone="green" value={data.activeCount} label="Active employees" />
            <StatCard icon={UserMinus} tone="amber" value={data.inactiveCount} label="Inactive employees" />
            <StatCard icon={CalendarPlus} value={data.newHiresThisMonth} label="New hires this month" />
          </ul>
          <Card title="Active employees per department">
            {noEmployees || departments.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No employees yet"
                description="Headcount per department appears here once you add employees."
              />
            ) : (
              <DataTable caption="Active employees per department">
                <thead>
                  <tr>
                    <th scope="col">Department</th>
                    <th scope="col" className="num">
                      Employees
                    </th>
                    <th scope="col">
                      <span className="visually-hidden">Share of largest department</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((department) => (
                    <tr key={department.departmentId}>
                      <td>{department.name}</td>
                      <td className="num">{department.count}</td>
                      <td className="bar-cell" aria-hidden="true">
                        <div className="bar-track">
                          <div
                            className="bar-fill"
                            style={{ width: `${(department.count / maxCount) * 100}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
          </Card>
        </>
      )}
    </>
  );
}
