import { Building2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type FieldErrors } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { ErrorBanner } from '../components/ErrorBanner';
import { Field } from '../components/Field';
import { FormSection } from '../components/FormSection';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';

interface EmployeeInput {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  jobTitle: string;
  departmentId: string;
  managerId: string;
  hireDate: string;
  salary: string;
  status: string;
}

interface EmployeeDetail {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  department: { id: number } | null;
  manager: ManagerCandidate | null;
  hireDate: string;
  salary: number;
  status: string;
}

interface Department {
  id: number;
  name: string;
}

interface ManagerCandidate {
  id: number;
  firstName: string;
  lastName: string;
}

const EMPTY: EmployeeInput = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  jobTitle: '',
  departmentId: '',
  managerId: '',
  hireDate: '',
  salary: '',
  status: 'ACTIVE',
};

function toInput(e: EmployeeDetail): EmployeeInput {
  return {
    firstName: e.firstName,
    lastName: e.lastName,
    email: e.email,
    phone: e.phone ?? '',
    jobTitle: e.jobTitle,
    departmentId: e.department ? String(e.department.id) : '',
    managerId: e.manager ? String(e.manager.id) : '',
    hireDate: e.hireDate,
    salary: String(e.salary),
    status: e.status,
  };
}

const NAME_MAX = 100;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function validate(values: EmployeeInput): FieldErrors {
  const errors: FieldErrors = {};
  if (values.firstName.trim() === '') errors.firstName = 'First name is required';
  else if (values.firstName.trim().length > NAME_MAX) {
    errors.firstName = `First name must be at most ${NAME_MAX} characters`;
  }
  if (values.lastName.trim() === '') errors.lastName = 'Last name is required';
  else if (values.lastName.trim().length > NAME_MAX) {
    errors.lastName = `Last name must be at most ${NAME_MAX} characters`;
  }
  if (values.email.trim() === '') errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address';
  }
  if (values.jobTitle.trim() === '') errors.jobTitle = 'Job title is required';
  else if (values.jobTitle.trim().length > NAME_MAX) {
    errors.jobTitle = `Job title must be at most ${NAME_MAX} characters`;
  }
  if (values.departmentId === '') errors.departmentId = 'Department is required';
  if (values.hireDate === '') errors.hireDate = 'Hire date is required';
  else if (values.hireDate > today()) errors.hireDate = 'Hire date cannot be in the future';
  if (values.salary.trim() === '') errors.salary = 'Salary is required';
  else if (!(Number(values.salary) > 0)) errors.salary = 'Salary must be greater than 0';
  return errors;
}

interface TextFieldProps {
  name: keyof EmployeeInput;
  label: string;
  type?: string;
  values: EmployeeInput;
  errors: FieldErrors;
  onChange: (name: keyof EmployeeInput, value: string) => void;
}

function TextField({ name, label, type = 'text', values, errors, onChange }: TextFieldProps) {
  const id = `employee-${name}`;
  return (
    <Field id={id} label={label} error={errors[name]}>
      <input
        id={id}
        className="input"
        type={type}
        value={values[name]}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${id}-error` : undefined}
      />
    </Field>
  );
}

function ManagerOptions({ term, excludeId }: { term: string; excludeId?: number }) {
  const { data } = useApiQuery<{ items: ManagerCandidate[] }>(
    `/employees?search=${encodeURIComponent(term)}&status=ACTIVE`,
  );
  return (
    <>
      {data?.items
        .filter((m) => m.id !== excludeId)
        .map((m) => (
        <option key={m.id} value={m.id}>
          {m.firstName} {m.lastName}
        </option>
      ))}
    </>
  );
}

interface EmployeeFormProps {
  departments: Department[];
  employee?: EmployeeDetail;
}

function EmployeeForm({ departments, employee }: EmployeeFormProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const [values, setValues] = useState<EmployeeInput>(employee ? toInput(employee) : EMPTY);
  const [managerSearch, setManagerSearch] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function change(name: keyof EmployeeInput, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const clientErrors = validate(values);
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    const body = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      jobTitle: values.jobTitle.trim(),
      departmentId: Number(values.departmentId),
      managerId: values.managerId ? Number(values.managerId) : null,
      hireDate: values.hireDate,
      salary: Number(values.salary),
    };
    try {
      if (employee) {
        await api.put(`/employees/${employee.id}`, { ...body, status: values.status });
        toast('Employee saved');
        navigate(`/employees/${employee.id}`);
      } else {
        const created = await api.post<{ id: number }>('/employees', body);
        toast('Employee added');
        navigate(`/employees/${created.id}`);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ email: err.message });
      } else if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Something went wrong.');
      }
      setSaving(false);
    }
  }

  const fieldProps = { values, errors, onChange: change };

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate className="card-body">
        {formError && (
          <div className="form-banner">
            <ErrorBanner message={formError} />
          </div>
        )}
        <FormSection title="Personal details" description="Name and contact details for this person.">
          <div className="form-grid">
            <TextField name="firstName" label="First name" {...fieldProps} />
            <TextField name="lastName" label="Last name" {...fieldProps} />
            <TextField name="email" label="Email" type="email" {...fieldProps} />
            <TextField name="phone" label="Phone" type="tel" {...fieldProps} />
          </div>
        </FormSection>
        <FormSection title="Role and team" description="What they do, where they sit and who they report to.">
          <div className="form-grid">
            <TextField name="jobTitle" label="Job title" {...fieldProps} />
          <Field id="employee-departmentId" label="Department" error={errors.departmentId}>
            <select
              id="employee-departmentId"
              className="select"
              value={values.departmentId}
              onChange={(e) => change('departmentId', e.target.value)}
              aria-invalid={errors.departmentId ? true : undefined}
              aria-describedby={errors.departmentId ? 'employee-departmentId-error' : undefined}
            >
              <option value="">Select a department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="employee-managerSearch" label="Find a manager" help="Type a name to list active employees.">
            <input
              id="employee-managerSearch"
              className="input"
              type="search"
              value={managerSearch}
              onChange={(e) => {
                setManagerSearch(e.target.value);
                change('managerId', '');
              }}
            />
          </Field>
          <Field id="employee-managerId" label="Manager" error={errors.managerId}>
            <select
              id="employee-managerId"
              className="select"
              value={values.managerId}
              onChange={(e) => change('managerId', e.target.value)}
              aria-invalid={errors.managerId ? true : undefined}
              aria-describedby={errors.managerId ? 'employee-managerId-error' : undefined}
            >
              <option value="">No manager</option>
              {managerSearch.trim() === '' && employee?.manager && (
                <option value={employee.manager.id}>
                  {employee.manager.firstName} {employee.manager.lastName}
                </option>
              )}
              {managerSearch.trim() !== '' && (
                <ManagerOptions term={managerSearch.trim()} excludeId={employee?.id} />
              )}
            </select>
          </Field>
          </div>
        </FormSection>
        <FormSection title="Employment" description="Start date, pay and whether they currently work here.">
          <div className="form-grid">
          <TextField name="hireDate" label="Hire date" type="date" {...fieldProps} />
          <TextField name="salary" label="Salary" type="number" {...fieldProps} />
          {employee && (
            <Field id="employee-status" label="Status" error={errors.status}>
              <select
                id="employee-status"
                className="select"
                value={values.status}
                onChange={(e) => change('status', e.target.value)}
                aria-invalid={errors.status ? true : undefined}
                aria-describedby={errors.status ? 'employee-status-error' : undefined}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </Field>
          )}
          </div>
        </FormSection>
        <div className="form-actions">
          <ButtonLink to={employee ? `/employees/${employee.id}` : '/employees'}>Cancel</ButtonLink>
          <Button type="submit" variant="primary" disabled={saving}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}

function EmployeeFormLoader({ employeeId }: { employeeId?: string }) {
  const departments = useApiQuery<Department[]>('/departments');
  return (
    <>
      {departments.loading && <LoadingState rows={6} />}
      {departments.error && <ErrorBanner message={departments.error} onRetry={departments.retry} />}
      {departments.data && departments.data.length === 0 && (
        <Card>
          <EmptyState
            icon={Building2}
            title="Add a department first"
            description="Every employee belongs to a department."
            action={
              <ButtonLink variant="primary" to="/departments/new">
                Add department
              </ButtonLink>
            }
          />
        </Card>
      )}
      {departments.data && departments.data.length > 0 && (
        employeeId ? (
          <EditLoader employeeId={employeeId} departments={departments.data} />
        ) : (
          <EmployeeForm departments={departments.data} />
        )
      )}
    </>
  );
}

function EditLoader({ employeeId, departments }: { employeeId: string; departments: Department[] }) {
  const { data, loading, error, retry } = useApiQuery<EmployeeDetail>(`/employees/${employeeId}`);
  if (loading) return <LoadingState rows={6} />;
  if (error) return <ErrorBanner message={error} onRetry={retry} />;
  return data ? <EmployeeForm departments={departments} employee={data} /> : null;
}

export function EmployeeFormPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader
        title={id ? 'Edit employee' : 'Add employee'}
        description={id ? 'Update this person’s details.' : 'Enter the details of the new employee.'}
      />
      <EmployeeFormLoader employeeId={id} />
    </>
  );
}
