import { useState, useEffect } from 'react';
import { api } from '../lib/api';

interface UseGetResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useGet<T = Record<string, unknown>>(
  entity: string,
  id: string | null
): UseGetResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .get<T>(entity, id)
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entity, id]);

  return { data, loading, error };
}
