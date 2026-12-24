import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type FieldErrors } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { ErrorBanner } from '../components/ErrorBanner';
import { FieldError } from '../components/FieldError';
import { LoadingState } from '../components/LoadingState';

interface DepartmentInput {
  name: string;
  description: string;
}

interface DepartmentDetail {
  id: number;
  name: string;
  description: string | null;
}

const NAME_MAX = 100;
const DESCRIPTION_MAX = 500;
const DUPLICATE_MESSAGE = 'A department with that name already exists';

function validate({ name, description }: DepartmentInput): FieldErrors {
  const errors: FieldErrors = {};
  if (name.trim() === '') errors.name = 'Department name is required';
  else if (name.trim().length > NAME_MAX) {
    errors.name = `Department name must be at most ${NAME_MAX} characters`;
  }
  if (description.length > DESCRIPTION_MAX) {
    errors.description = `Description must be at most ${DESCRIPTION_MAX} characters`;
  }
  return errors;
}

interface DepartmentFormProps {
  id?: string;
  initial: DepartmentInput;
}

function DepartmentForm({ id, initial }: DepartmentFormProps) {
  const navigate = useNavigate();
  const [values, setValues] = useState<DepartmentInput>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const clientErrors = validate(values);
    setErrors(clientErrors);
    setFormError(null);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    const body = { name: values.name.trim(), description: values.description };
    try {
      if (id) await api.put(`/departments/${id}`, body);
      else await api.post('/departments', body);
      navigate('/departments');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setErrors({ name: err.message || DUPLICATE_MESSAGE });
      } else if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        setErrors(err.fieldErrors);
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Something went wrong.');
      }
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {formError && <ErrorBanner message={formError} />}
      <p>
        <label htmlFor="department-name">Name</label>
        <br />
        <input
          id="department-name"
          value={values.name}
          onChange={(e) => setValues({ ...values, name: e.target.value })}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'department-name-error' : undefined}
        />
        <br />
        <FieldError id="department-name-error" message={errors.name} />
      </p>
      <p>
        <label htmlFor="department-description">Description</label>
        <br />
        <textarea
          id="department-description"
          value={values.description}
          onChange={(e) => setValues({ ...values, description: e.target.value })}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? 'department-description-error' : undefined}
        />
        <br />
        <FieldError id="department-description-error" message={errors.description} />
      </p>
      <button type="submit" disabled={saving}>
        Save
      </button>{' '}
      <Link to="/departments">Cancel</Link>
    </form>
  );
}

function EditDepartment({ id }: { id: string }) {
  const { data, loading, error } = useApiQuery<DepartmentDetail>(`/departments/${id}`);
  return (
    <>
      <h1>Edit department</h1>
      {loading && <LoadingState />}
      {error && <ErrorBanner message={error} />}
      {data && (
        <DepartmentForm id={id} initial={{ name: data.name, description: data.description ?? '' }} />
      )}
    </>
  );
}

export function DepartmentFormPage() {
  const { id } = useParams();
  if (id) return <EditDepartment id={id} />;
  return (
    <>
      <h1>Add department</h1>
      <DepartmentForm initial={{ name: '', description: '' }} />
    </>
  );
}
