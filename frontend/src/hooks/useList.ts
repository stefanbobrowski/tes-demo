import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../lib/api';

interface UseListResult<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  offset: number;
  setOffset: (n: number) => void;
}

export function useList<T = Record<string, unknown>>(
  entity: string,
  filter: Record<string, unknown> = {},
  limit = 10
): UseListResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);

  // Stable filter reference — avoids infinite re-renders from inline objects
  const filterRef = useRef(filter);
  filterRef.current = filter;

  const fetchData = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .list<T[]>(entity, filterRef.current, offset, limit)
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [entity, offset, limit]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch: fetchData, offset, setOffset };
}
