import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';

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
  const { data, loading, error } = useApiQuery<Dashboard>('/dashboard');

  const departments = data
    ? [...data.employeesPerDepartment].sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name),
      )
    : [];
  const maxCount = Math.max(1, ...departments.map((d) => d.count));
  const noEmployees = data !== null && data.activeCount + data.inactiveCount === 0;

  return (
    <>
      <h1>Dashboard</h1>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {data && (
        <>
          <ul className="tiles">
            <li className="tile">
              <span className="tile-value">{data.activeCount}</span>
              <span className="tile-label">Active employees</span>
            </li>
            <li className="tile">
              <span className="tile-value">{data.inactiveCount}</span>
              <span className="tile-label">Inactive employees</span>
            </li>
            <li className="tile">
              <span className="tile-value">{data.newHiresThisMonth}</span>
              <span className="tile-label">New hires this month</span>
            </li>
          </ul>
          <h2>Active employees per department</h2>
          {noEmployees || departments.length === 0 ? (
            <p>No employees yet</p>
          ) : (
            <div className="table-scroll">
              <table>
                <caption className="visually-hidden">Active employees per department</caption>
                <thead>
                  <tr>
                    <th scope="col">Department</th>
                    <th scope="col">Employees</th>
                    <th scope="col">
                      <span className="visually-hidden">Share of largest department</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((department) => (
                    <tr key={department.departmentId}>
                      <td>{department.name}</td>
                      <td>{department.count}</td>
                      <td className="bar-cell" aria-hidden="true">
                        <div
                          className="bar"
                          style={{ width: `${(department.count / maxCount) * 100}%` }}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
