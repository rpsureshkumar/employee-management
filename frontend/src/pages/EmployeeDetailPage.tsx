import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';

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
  const { data, loading, error, status } = useApiQuery<EmployeeDetail>(`/employees/${id}`);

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
      </h1>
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
