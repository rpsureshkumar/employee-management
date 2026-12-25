import { Building2, Info, Pencil, Plus, Trash2, Trophy, Users } from 'lucide-react';
import { useState } from 'react';
import { api, ApiError } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { DataTable } from '../components/DataTable';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { StatCard } from '../components/StatCard';
import { useToast } from '../components/Toast';

const DELETE_CONFLICT_MESSAGE = 'This department still has employees and cannot be deleted';

interface Department {
  id: number;
  name: string;
  description: string | null;
  employeeCount: number;
}

export function DepartmentsPage() {
  const { data, loading, error, retry } = useApiQuery<Department[]>('/departments');
  const toast = useToast();

  // Deleted rows are hidden only for the list they were deleted from; a reload brings the fresh list.
  const [deleted, setDeleted] = useState<{ list: Department[] | null; ids: number[] }>({ list: null, ids: [] });
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const deletedIds = deleted.list === data ? deleted.ids : [];
  const departments = data
    ? data
        .filter((department) => !deletedIds.includes(department.id))
        .sort((a, b) => a.name.localeCompare(b.name))
    : [];
  const maxCount = Math.max(1, ...departments.map((department) => department.employeeCount));
  const largest = departments.reduce(
    (best, department) => (department.employeeCount > best.employeeCount ? department : best),
    departments[0] ?? { name: '', employeeCount: 0 },
  );
  const someHaveEmployees = departments.some((department) => department.employeeCount > 0);

  async function deleteDepartment(department: Department) {
    if (!window.confirm(`Delete ${department.name}?`)) return;
    setDeleteError(null);
    try {
      await api.delete(`/departments/${department.id}`);
      setDeleted((current) => ({
        list: data,
        ids: [...(current.list === data ? current.ids : []), department.id],
      }));
      toast('Department deleted');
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
      <PageHeader
        title="Departments"
        description={
          data
            ? `${departments.length} ${departments.length === 1 ? 'department' : 'departments'}, ${departments.reduce((sum, d) => sum + d.employeeCount, 0)} people`
            : 'Group employees by team and see how big each one is.'
        }
        action={
          <ButtonLink variant="primary" to="/departments/new">
            <Plus size={16} aria-hidden />
            Add department
          </ButtonLink>
        }
      />
      {data && departments.length > 0 && (
        <ul className="stat-grid">
          <StatCard icon={Building2} value={departments.length} label="Departments" />
          <StatCard
            icon={Users}
            tone="green"
            value={departments.reduce((sum, d) => sum + d.employeeCount, 0)}
            label="People in departments"
          />
          <StatCard
            icon={Trophy}
            tone="amber"
            text
            value={largest.name}
            label="Largest department"
            note={`${largest.employeeCount} ${largest.employeeCount === 1 ? 'employee' : 'employees'}`}
          />
          <StatCard
            icon={Info}
            tone="red"
            value={departments.filter((d) => d.employeeCount === 0).length}
            label="Departments with no one"
            note="These can be deleted"
          />
        </ul>
      )}
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} onRetry={retry} />}
      {deleteError && <ErrorBanner message={deleteError} />}
      {data && departments.length === 0 && (
        <Card>
          <EmptyState
            icon={Building2}
            title="No departments yet"
            description="Use Add department to create the first one."
          />
        </Card>
      )}
      {departments.length > 0 && (
        <Card>
          <DataTable caption="Departments" stacked>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Headcount</th>
                <th scope="col" className="actions-col">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department.id}>
                  <td>
                    <div className="person">
                      <span className="dept-icon" aria-hidden="true">
                        <Building2 size={18} />
                      </span>
                      <div>
                        {department.name}
                        <span className="person-email">{department.description || 'No description'}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="share">
                      <span>
                        {department.employeeCount} {department.employeeCount === 1 ? 'employee' : 'employees'}
                      </span>
                      <div className="bar-track" aria-hidden="true">
                        <div className="bar-fill" style={{ width: `${(department.employeeCount / maxCount) * 100}%` }} />
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="cell-actions">
                      <ButtonLink
                        variant="ghost"
                        icon
                        to={`/departments/${department.id}/edit`}
                        aria-label={`Edit ${department.name}`}
                        title={`Edit ${department.name}`}
                      >
                        <Pencil size={16} aria-hidden />
                      </ButtonLink>
                      <span
                        className="tooltip-wrap"
                        title={department.employeeCount > 0 ? 'Move its employees first' : undefined}
                      >
                        <Button
                          variant="ghost"
                          icon
                          disabled={department.employeeCount > 0}
                          aria-label={`Delete ${department.name}`}
                          title={department.employeeCount > 0 ? undefined : `Delete ${department.name}`}
                          onClick={() => void deleteDepartment(department)}
                        >
                          <Trash2 size={16} aria-hidden />
                        </Button>
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
          {someHaveEmployees && (
            <p className="card-footer-note">
              <Info size={14} aria-hidden /> A department with employees cannot be deleted. Move its employees to
              another department first.
            </p>
          )}
        </Card>
      )}
    </>
  );
}
