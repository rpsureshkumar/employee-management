import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError, type FieldErrors } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { FieldError } from '../components/FieldError';
import { LoadingState } from '../components/LoadingState';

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
};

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
    <p>
      <label htmlFor={id}>{label}</label>
      <br />
      <input
        id={id}
        type={type}
        value={values[name]}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={errors[name] ? true : undefined}
        aria-describedby={errors[name] ? `${id}-error` : undefined}
      />
      <br />
      <FieldError id={`${id}-error`} message={errors[name]} />
    </p>
  );
}

function ManagerOptions({ term }: { term: string }) {
  const { data } = useApiQuery<{ items: ManagerCandidate[] }>(
    `/employees?search=${encodeURIComponent(term)}&status=ACTIVE`,
  );
  return (
    <>
      {data?.items.map((m) => (
        <option key={m.id} value={m.id}>
          {m.firstName} {m.lastName}
        </option>
      ))}
    </>
  );
}

function EmployeeForm({ departments }: { departments: Department[] }) {
  const navigate = useNavigate();
  const [values, setValues] = useState<EmployeeInput>(EMPTY);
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
      const created = await api.post<{ id: number }>('/employees', body);
      navigate(`/employees/${created.id}`);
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
    <form onSubmit={handleSubmit} noValidate>
      {formError && <ErrorBanner message={formError} />}
      <TextField name="firstName" label="First name" {...fieldProps} />
      <TextField name="lastName" label="Last name" {...fieldProps} />
      <TextField name="email" label="Email" type="email" {...fieldProps} />
      <TextField name="phone" label="Phone" type="tel" {...fieldProps} />
      <TextField name="jobTitle" label="Job title" {...fieldProps} />
      <p>
        <label htmlFor="employee-departmentId">Department</label>
        <br />
        <select
          id="employee-departmentId"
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
        <br />
        <FieldError id="employee-departmentId-error" message={errors.departmentId} />
      </p>
      <p>
        <label htmlFor="employee-managerSearch">Find a manager</label>
        <br />
        <input
          id="employee-managerSearch"
          type="search"
          value={managerSearch}
          onChange={(e) => {
            setManagerSearch(e.target.value);
            change('managerId', '');
          }}
        />
      </p>
      <p>
        <label htmlFor="employee-managerId">Manager</label>
        <br />
        <select
          id="employee-managerId"
          value={values.managerId}
          onChange={(e) => change('managerId', e.target.value)}
          aria-invalid={errors.managerId ? true : undefined}
          aria-describedby={errors.managerId ? 'employee-managerId-error' : undefined}
        >
          <option value="">No manager</option>
          {managerSearch.trim() !== '' && <ManagerOptions term={managerSearch.trim()} />}
        </select>
        <br />
        <FieldError id="employee-managerId-error" message={errors.managerId} />
      </p>
      <TextField name="hireDate" label="Hire date" type="date" {...fieldProps} />
      <TextField name="salary" label="Salary" type="number" {...fieldProps} />
      <button type="submit" disabled={saving}>
        Save
      </button>{' '}
      <Link to="/employees">Cancel</Link>
    </form>
  );
}

export function EmployeeFormPage() {
  const { data, loading, error } = useApiQuery<Department[]>('/departments');

  return (
    <>
      <h1>Add employee</h1>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {data && data.length === 0 && (
        <p>
          Add a department first. <Link to="/departments/new">Add department</Link>
        </p>
      )}
      {data && data.length > 0 && <EmployeeForm departments={data} />}
    </>
  );
}
