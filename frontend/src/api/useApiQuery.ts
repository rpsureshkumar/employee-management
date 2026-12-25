import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './client';

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  status?: number;
}

interface Result<T> {
  key: string;
  data: T | null;
  error: string | null;
  status?: number;
}

export function useApiQuery<T>(path: string): QueryState<T> & { retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  // A result only counts for the path and attempt it was fetched for; anything else is still loading.
  const key = `${attempt}:${path}`;

  useEffect(() => {
    let cancelled = false;
    api.get<T>(path).then(
      (data) => {
        if (!cancelled) setResult({ key, data, error: null });
      },
      (err: unknown) => {
        if (!cancelled) {
          setResult({
            key,
            data: null,
            error: err instanceof ApiError ? err.message : 'Something went wrong.',
            status: err instanceof ApiError ? err.status : undefined,
          });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [path, key]);

  const current = result?.key === key ? result : null;
  return {
    data: current?.data ?? null,
    loading: current === null,
    error: current?.error ?? null,
    status: current?.status,
    retry,
  };
}
