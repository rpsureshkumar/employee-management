import { ArrowLeft, Pencil, UserX } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/Toast';
import { formatDate, formatNumber, initials } from '../format';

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

// Keyed by id so moving to another employee (the manager link) starts with fresh state.
export function EmployeeDetailPage() {
  const { id } = useParams();
  return <EmployeeDetailContent key={id} id={id} />;
}

function EmployeeDetailContent({ id }: { id?: string }) {
  const { data: loaded, loading, error, status, retry } = useApiQuery<EmployeeDetail>(`/employees/${id}`);
  const toast = useToast();
  const [updated, setUpdated] = useState<EmployeeDetail | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const data = updated ?? loaded;

  async function deactivate(employee: EmployeeDetail) {
    if (!window.confirm(`Deactivate ${employee.firstName} ${employee.lastName}?`)) return;
    setActionError(null);
    try {
      setUpdated(await api.post<EmployeeDetail>(`/employees/${employee.id}/deactivate`, {}));
      toast('Employee deactivated');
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

  const backLink = (
    <ButtonLink variant="ghost" to="/employees">
      <ArrowLeft size={16} aria-hidden />
      Back to employees
    </ButtonLink>
  );

  if (loading) {
    return (
      <>
        <PageHeader title="Employee" />
        <LoadingState rows={6} />
      </>
    );
  }

  if (status === 404) {
    return (
      <>
        <PageHeader title="Employee not found" />
        <Card>
          <EmptyState
            icon={UserX}
            title="This employee is not in the list"
            description="They may have been removed, or the link is wrong."
            action={backLink}
          />
        </Card>
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Employee" />
        <ErrorBanner message={error} onRetry={retry} />
      </>
    );
  }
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
    ['Hire date', formatDate(data.hireDate)],
    ['Salary', formatNumber(data.salary)],
    ['Status', <StatusBadge key="status" status={data.status} />],
  ];

  return (
    <>
      <PageHeader
        title={`${data.firstName} ${data.lastName}`}
        description="Employee details"
        action={
          <div className="page-header-actions">
            {backLink}
            {data.status === 'ACTIVE' && (
              <Button onClick={() => void deactivate(data)}>Deactivate</Button>
            )}
            <ButtonLink variant="primary" to={`/employees/${data.id}/edit`}>
              <Pencil size={16} aria-hidden />
              Edit
            </ButtonLink>
          </div>
        }
      />
      {actionError && <ErrorBanner message={actionError} />}
      <Card>
        <div className="card-body">
          <div className="person">
            <span className="avatar lg" aria-hidden="true">
              {initials(data.firstName, data.lastName)}
            </span>
          </div>
          <dl className="detail-grid">
            {fields.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Card>
    </>
  );
}
