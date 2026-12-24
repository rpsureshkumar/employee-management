import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { StatusBadge } from '../components/StatusBadge';

interface EmployeeDetail {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  department: { id: number; name: string } | null;
  manager: { id: number; firstName: string; lastName: string } | null;
  hireDate: string;
  salary: number;
  status: string;
}

export function EmployeeDetailPage() {
  const { id } = useParams();
  const { data: loaded, loading, error, status } = useApiQuery<EmployeeDetail>(`/employees/${id}`);
  const [updated, setUpdated] = useState<EmployeeDetail | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setUpdated(null);
    setActionError(null);
  }, [id]);

  const data = updated ?? loaded;

  async function deactivate(employee: EmployeeDetail) {
    if (!window.confirm(`Deactivate ${employee.firstName} ${employee.lastName}?`)) return;
    setActionError(null);
    try {
      setUpdated(await api.post<EmployeeDetail>(`/employees/${employee.id}/deactivate`, {}));
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Something went wrong.');
      if (err instanceof ApiError && err.status === 409) {
        // The employee was changed elsewhere: show their real status.
        try {
          setUpdated(await api.get<EmployeeDetail>(`/employees/${employee.id}`));
        } catch {
          // Keep the message; the status stays as last loaded.
        }
      }
    }
  }

  if (loading) return <LoadingState />;

  if (status === 404) {
    return (
      <>
        <h1>Employee not found</h1>
        <p>
          <Link to="/employees">Back to employees</Link>
        </p>
      </>
    );
  }

  if (error) return <ErrorBanner message={error} />;
  if (!data) return null;

  const fields: [string, ReactNode][] = [
    ['Email', data.email],
    ['Phone', data.phone],
    ['Job title', data.jobTitle],
    ['Department', data.department?.name],
    [
      'Manager',
      data.manager && (
        <Link to={`/employees/${data.manager.id}`}>
          {data.manager.firstName} {data.manager.lastName}
        </Link>
      ),
    ],
    ['Hire date', data.hireDate],
    ['Salary', data.salary],
    ['Status', data.status],
  ];

  return (
    <>
      <h1>
        {data.firstName} {data.lastName}
        {data.status === 'INACTIVE' && (
          <>
            {' '}
            <StatusBadge status={data.status} />
          </>
        )}
      </h1>
      {actionError && <ErrorBanner message={actionError} />}
      {data.status === 'ACTIVE' && (
        <p>
          <button type="button" onClick={() => void deactivate(data)}>
            Deactivate
          </button>
        </p>
      )}
      <dl className="detail-list">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value ?? '—'}</dd>
          </div>
        ))}
      </dl>
      <p>
        <Link to={`/employees/${data.id}/edit`}>Edit</Link>
      </p>
      <p>
        <Link to="/employees">Back to employees</Link>
      </p>
    </>
  );
}
