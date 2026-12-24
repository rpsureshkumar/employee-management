import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';

interface Department {
  id: number;
  name: string;
  description: string | null;
  employeeCount: number;
}

export function DepartmentsPage() {
  const { data, loading, error } = useApiQuery<Department[]>('/departments');

  const departments = data
    ? [...data].sort((a, b) => a.name.localeCompare(b.name))
    : [];

  return (
    <>
      <h1>Departments</h1>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {data && departments.length === 0 && (
        <div>
          <p>No departments yet</p>
          <button type="button">Add department</button>
        </div>
      )}
      {departments.length > 0 && (
        <div className="table-scroll">
          <table>
            <caption className="visually-hidden">Departments</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Description</th>
                <th scope="col">Employees</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department.id}>
                  <td>{department.name}</td>
                  <td>{department.description}</td>
                  <td>{department.employeeCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
