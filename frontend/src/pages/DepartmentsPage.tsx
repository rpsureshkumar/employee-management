import { Building2, Info, Pencil, Plus, Trash2 } from 'lucide-react';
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
        description="Group employees by team and see how big each one is."
        action={
          <ButtonLink variant="primary" to="/departments/new">
            <Plus size={16} aria-hidden />
            Add department
          </ButtonLink>
        }
      />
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
          <DataTable caption="Departments">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Description</th>
                <th scope="col" className="num">
                  Employees
                </th>
                <th scope="col" className="actions-col">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {departments.map((department) => (
                <tr key={department.id}>
                  <td>
                    <strong>{department.name}</strong>
                  </td>
                  <td>{department.description || <span className="muted">—</span>}</td>
                  <td className="num">{department.employeeCount}</td>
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
