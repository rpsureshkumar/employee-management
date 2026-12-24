import { Link } from 'react-router-dom';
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
      <p>
        <Link to="/departments/new">Add department</Link>
      </p>
      {data && departments.length === 0 && <p>No departments yet</p>}
      {departments.length > 0 && (
        <div className="table-scroll">
          <table>
            <caption className="visually-hidden">Departments</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Description</th>
                <th scope="col">Employees</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department.id}>
                  <td>{department.name}</td>
                  <td>{department.description}</td>
                  <td>{department.employeeCount}</td>
                  <td>
                    <Link to={`/departments/${department.id}/edit`}>
                      Edit<span className="visually-hidden"> {department.name}</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
