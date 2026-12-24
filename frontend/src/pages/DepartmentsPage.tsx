import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';

const DELETE_CONFLICT_MESSAGE = 'This department still has employees and cannot be deleted';

interface Department {
  id: number;
  name: string;
  description: string | null;
  employeeCount: number;
}

export function DepartmentsPage() {
  const { data, loading, error } = useApiQuery<Department[]>('/departments');

  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => setDeletedIds([]), [data]);

  const departments = data
    ? data
        .filter((department) => !deletedIds.includes(department.id))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];

  async function deleteDepartment(department: Department) {
    if (!window.confirm(`Delete ${department.name}?`)) return;
    setDeleteError(null);
    try {
      await api.delete(`/departments/${department.id}`);
      setDeletedIds((ids) => [...ids, department.id]);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setDeleteError(DELETE_CONFLICT_MESSAGE);
      } else {
        setDeleteError(err instanceof ApiError ? err.message : 'Something went wrong.');
      }
    }
  }

  return (
    <>
      <h1>Departments</h1>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {deleteError && <ErrorBanner message={deleteError} />}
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
                    </Link>{' '}
                    <span
                      title={department.employeeCount > 0 ? 'Move its employees first' : undefined}
                    >
                      <button
                        type="button"
                        disabled={department.employeeCount > 0}
                        aria-label={`Delete ${department.name}`}
                        onClick={() => void deleteDepartment(department)}
                      >
                        Delete
                      </button>
                    </span>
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
