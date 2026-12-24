export const NETWORK_ERROR_MESSAGE = 'Cannot reach the server. Please try again.';

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  readonly fieldErrors: FieldErrors;
  readonly status?: number;

  constructor(message: string, fieldErrors: FieldErrors = {}, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.fieldErrors = fieldErrors;
    this.status = status;
  }
}

interface ErrorBody {
  status?: number;
  message?: string;
  fieldErrors?: FieldErrors | { field: string; message: string }[];
}

// The server sends a list of {field, message}; screens want a lookup by field.
function toFieldErrors(raw: ErrorBody['fieldErrors']): FieldErrors {
  if (!raw) return {};
  if (!Array.isArray(raw)) return raw;
  return Object.fromEntries(raw.map((e) => [e.field, e.message]));
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: ErrorBody = {};
  try {
    body = (await response.json()) as ErrorBody;
  } catch {
    // Non-JSON error body: fall back to a generic message.
  }
  return new ApiError(
    body.message ?? `Request failed (${response.status})`,
    toFieldErrors(body.fieldErrors),
    response.status,
  );
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...init, headers });
  } catch {
    throw new ApiError(NETWORK_ERROR_MESSAGE);
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body: unknown) =>
    apiRequest<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    apiRequest<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};
