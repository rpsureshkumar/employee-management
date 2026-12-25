import { ArrowLeft, CalendarDays, Hash, Pencil, UserX } from 'lucide-react';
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
import { Avatar } from '../components/Avatar';
import { formatDate, formatNumber } from '../format';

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
    <ButtonLink variant="ghost" to="/employees" className="back-link">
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

  const contact: [string, ReactNode][] = [
    ['Email', data.email],
    ['Phone', data.phone],
  ];
  const job: [string, ReactNode][] = [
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
  ];
  const renderFields = (fields: [string, ReactNode][]) => (
    <dl className="detail-grid">
      {fields.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <>
      {backLink}
      {actionError && <ErrorBanner message={actionError} />}
      <Card>
        <div className="profile-cover" />
        <div className="profile">
          <Avatar firstName={data.firstName} lastName={data.lastName} size="xl" />
          <div className="profile-main">
            <div className="profile-title">
              <h1>
                {data.firstName} {data.lastName}
              </h1>
              <StatusBadge status={data.status} />
            </div>
            <p>
              {data.jobTitle}
              {data.department ? ` · ${data.department.name}` : ''}
            </p>
          </div>
          <div className="profile-actions">
            {data.status === 'ACTIVE' && <Button onClick={() => void deactivate(data)}>Deactivate</Button>}
            <ButtonLink variant="primary" to={`/employees/${data.id}/edit`}>
              <Pencil size={16} aria-hidden />
              Edit
            </ButtonLink>
          </div>
        </div>
        <div className="profile-facts">
          <span>
            <Hash size={16} aria-hidden />
            Employee {data.id}
          </span>
          <span>
            <CalendarDays size={16} aria-hidden />
            Joined {formatDate(data.hireDate)}
          </span>
        </div>
      </Card>
      <div className="grid-12">
        <Card className="col-5" title="Contact" subtitle="How to reach this person">
          <div className="card-body">{renderFields(contact)}</div>
        </Card>
        <Card className="col-7" title="Job and pay" subtitle="Role, team and employment details">
          <div className="card-body">{renderFields(job)}</div>
        </Card>
      </div>
    </>
  );
}
