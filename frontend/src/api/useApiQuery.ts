import { useEffect, useState } from 'react';
import { api, ApiError } from './client';

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  status?: number;
}

export function useApiQuery<T>(path: string): QueryState<T> {
  const [state, setState] = useState<QueryState<T>>({ data: null, loading: true, error: null });

  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    api.get<T>(path).then(
      (data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      },
      (err: unknown) => {
        if (!cancelled) {
          setState({
            data: null,
            loading: false,
            error: err instanceof ApiError ? err.message : 'Something went wrong.',
            status: err instanceof ApiError ? err.status : undefined,
          });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [path]);

  return state;
}
