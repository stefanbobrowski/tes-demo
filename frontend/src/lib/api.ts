// Generic fetch wrapper — handles JSON parsing and error extraction.
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options?.headers },
  });
  const json = (await res.json()) as {
    success: boolean;
    data?: T;
    error?: string;
  };
  if (!res.ok || json.success === false) {
    throw new Error(json.error ?? `HTTP ${res.status}`);
  }
  return json.data as T;
}

// ---------------------------------------------------------------------------
// TES API — all 7 endpoints exposed as typed helpers
// ---------------------------------------------------------------------------

export const api = {
  // POST /task  — action-based write
  task: <T = unknown>(
    entity: string,
    action: string,
    payload: Record<string, unknown>
  ) =>
    request<T>('/task', {
      method: 'POST',
      body: JSON.stringify({ entity, action, payload }),
    }),

  // POST /entity  — save / upsert
  entity: <T = unknown>(entity: string, data: Record<string, unknown>) =>
    request<T>('/entity', {
      method: 'POST',
      body: JSON.stringify({ entity, ...data }),
    }),

  // GET /list
  list: <T = unknown[]>(
    entity: string,
    filter: Record<string, unknown> = {},
    offset = 0,
    limit = 10
  ) =>
    request<T>(
      `/list?entity=${entity}&filter=${encodeURIComponent(JSON.stringify(filter))}&offset=${offset}&limit=${limit}`
    ),

  // GET /get
  get: <T = unknown>(entity: string, id: string) =>
    request<T>(`/get?entity=${entity}&id=${id}`),

  // GET /count
  count: (entity: string, filter: Record<string, unknown> = {}) =>
    request<{ count: number }>(
      `/count?entity=${entity}&filter=${encodeURIComponent(JSON.stringify(filter))}`
    ),

  // GET /all
  all: <T = unknown[]>(entity: string) => request<T>(`/all?entity=${entity}`),

  // GET /options
  options: (entity: string) =>
    request<{ fields: string[]; filters: string[]; actions: string[] }>(
      `/options?entity=${entity}`
    ),
};
