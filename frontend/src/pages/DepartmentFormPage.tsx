import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type FieldErrors } from '../api/client';
import { useApiQuery } from '../api/useApiQuery';
import { Button, ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { ErrorBanner } from '../components/ErrorBanner';
import { Field } from '../components/Field';
import { FormSection } from '../components/FormSection';
import { LoadingState } from '../components/LoadingState';
import { PageHeader } from '../components/PageHeader';
import { useToast } from '../components/Toast';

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
  const toast = useToast();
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
      toast('Department saved');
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
    <Card>
      <form onSubmit={handleSubmit} noValidate className="card-body">
        {formError && (
          <div className="form-banner">
            <ErrorBanner message={formError} />
          </div>
        )}
        <FormSection title="Department details" description="A short name people will recognise, and an optional description.">
        <div className="stack">
          <Field id="department-name" label="Name" error={errors.name}>
            <input
              id="department-name"
              className="input"
              value={values.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? 'department-name-error' : undefined}
            />
          </Field>
          <Field
            id="department-description"
            label="Description"
            help="Optional. Up to 500 characters."
            error={errors.description}
          >
            <textarea
              id="department-description"
              className="textarea"
              value={values.description}
              onChange={(e) => setValues({ ...values, description: e.target.value })}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? 'department-description-error' : undefined}
            />
          </Field>
        </div>
        </FormSection>
        <div className="form-actions">
          <ButtonLink to="/departments">Cancel</ButtonLink>
          <Button type="submit" variant="primary" disabled={saving}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}

function EditDepartment({ id }: { id: string }) {
  const { data, loading, error, retry } = useApiQuery<DepartmentDetail>(`/departments/${id}`);
  return (
    <>
      <PageHeader title="Edit department" description="Change the name or description." />
      {loading && <LoadingState rows={3} />}
      {error && <ErrorBanner message={error} onRetry={retry} />}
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
      <PageHeader title="Add department" description="Create a team to group employees." />
      <DepartmentForm initial={{ name: '', description: '' }} />
    </>
  );
}
