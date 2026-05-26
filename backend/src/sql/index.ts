import { query, queryOne } from '../db';

// ---------------------------------------------------------------------------
// Allowed filter columns per entity (prevents SQL injection via field names)
// ---------------------------------------------------------------------------

const PROPERTY_FILTERS: Record<string, string> = {
  status: 'status',
  bedrooms: 'bedrooms',
  bathrooms: 'bathrooms',
};

const LEASE_FILTERS: Record<string, string> = {
  status: 'status',
  propertyId: 'property_id',
  tenantId: 'tenant_id',
};

const TENANT_FILTERS: Record<string, string> = {
  name: 'name',
  email: 'email',
};

// ---------------------------------------------------------------------------
// Public handler — called from routes.ts
// ---------------------------------------------------------------------------

export const handleQuery = async (
  operation: string,
  params: Record<string, string>
) => {
  const { entity } = params;

  switch (entity) {
    case 'Property':
      return dispatch(propertyQueries, operation, params);
    case 'Lease':
      return dispatch(leaseQueries, operation, params);
    case 'Tenant':
      return dispatch(tenantQueries, operation, params);
    default:
      throw new Error(`Unknown entity: ${entity}`);
  }
};

// ---------------------------------------------------------------------------
// Property reads
// ---------------------------------------------------------------------------

const propertyQueries: Record<
  string,
  (params: Record<string, string>) => Promise<unknown>
> = {
  list: async ({ filter: filterStr, offset = '0', limit = '10' }) => {
    const { clause, values } = buildWhere(
      parseFilter(filterStr),
      PROPERTY_FILTERS
    );
    const result = await query(
      `SELECT * FROM properties ${clause}
       ORDER BY created_at DESC
       OFFSET $${values.length + 1} LIMIT $${values.length + 2}`,
      [...values, parseInt(offset, 10), parseInt(limit, 10)]
    );
    return result.rows;
  },

  get: async ({ id }) => {
    if (!id) throw new Error('id is required');
    return queryOne(`SELECT * FROM properties WHERE id=$1`, [id]);
  },

  count: async ({ filter: filterStr }) => {
    const { clause, values } = buildWhere(
      parseFilter(filterStr),
      PROPERTY_FILTERS
    );
    const row = await queryOne(
      `SELECT COUNT(*) AS count FROM properties ${clause}`,
      values
    );
    return { count: parseInt(row.count, 10) };
  },

  all: async () => {
    const result = await query(
      `SELECT * FROM properties ORDER BY created_at DESC`
    );
    return result.rows;
  },

  options: async () => ({
    fields: [
      'id',
      'address',
      'price',
      'bedrooms',
      'bathrooms',
      'status',
      'approvedBy',
      'createdAt',
    ],
    filters: ['status', 'bedrooms', 'bathrooms'],
    actions: ['save', 'update', 'delete', 'approve'],
  }),
};

// ---------------------------------------------------------------------------
// Lease reads
// ---------------------------------------------------------------------------

const leaseQueries: Record<
  string,
  (params: Record<string, string>) => Promise<unknown>
> = {
  list: async ({ filter: filterStr, offset = '0', limit = '10' }) => {
    const { clause, values } = buildWhere(
      parseFilter(filterStr),
      LEASE_FILTERS
    );
    const result = await query(
      `SELECT l.*, p.address AS property_address, t.name AS tenant_name
         FROM leases l
         JOIN properties p ON l.property_id = p.id
         JOIN tenants   t ON l.tenant_id   = t.id
       ${clause.replace('WHERE', 'WHERE l.')}
       ORDER BY l.created_at DESC
       OFFSET $${values.length + 1} LIMIT $${values.length + 2}`,
      [...values, parseInt(offset, 10), parseInt(limit, 10)]
    );
    return result.rows;
  },

  get: async ({ id }) => {
    if (!id) throw new Error('id is required');
    return queryOne(
      `SELECT l.*, p.address AS property_address, t.name AS tenant_name
         FROM leases l
         JOIN properties p ON l.property_id = p.id
         JOIN tenants   t ON l.tenant_id   = t.id
        WHERE l.id=$1`,
      [id]
    );
  },

  count: async ({ filter: filterStr }) => {
    const { clause, values } = buildWhere(
      parseFilter(filterStr),
      LEASE_FILTERS
    );
    const row = await queryOne(
      `SELECT COUNT(*) AS count FROM leases ${clause}`,
      values
    );
    return { count: parseInt(row.count, 10) };
  },

  all: async () => {
    const result = await query(
      `SELECT l.*, p.address AS property_address, t.name AS tenant_name
         FROM leases l
         JOIN properties p ON l.property_id = p.id
         JOIN tenants   t ON l.tenant_id   = t.id
       ORDER BY l.created_at DESC`
    );
    return result.rows;
  },

  options: async () => ({
    fields: [
      'id',
      'propertyId',
      'tenantId',
      'startDate',
      'endDate',
      'monthlyRent',
      'status',
    ],
    filters: ['status', 'propertyId', 'tenantId'],
    actions: ['save', 'update', 'delete', 'process'],
  }),
};

// ---------------------------------------------------------------------------
// Tenant reads
// ---------------------------------------------------------------------------

const tenantQueries: Record<
  string,
  (params: Record<string, string>) => Promise<unknown>
> = {
  list: async ({ filter: filterStr, offset = '0', limit = '10' }) => {
    const { clause, values } = buildWhere(
      parseFilter(filterStr),
      TENANT_FILTERS
    );
    const result = await query(
      `SELECT * FROM tenants ${clause}
       ORDER BY created_at DESC
       OFFSET $${values.length + 1} LIMIT $${values.length + 2}`,
      [...values, parseInt(offset, 10), parseInt(limit, 10)]
    );
    return result.rows;
  },

  get: async ({ id }) => {
    if (!id) throw new Error('id is required');
    return queryOne(`SELECT * FROM tenants WHERE id=$1`, [id]);
  },

  count: async ({ filter: filterStr }) => {
    const { clause, values } = buildWhere(
      parseFilter(filterStr),
      TENANT_FILTERS
    );
    const row = await queryOne(
      `SELECT COUNT(*) AS count FROM tenants ${clause}`,
      values
    );
    return { count: parseInt(row.count, 10) };
  },

  all: async () => {
    const result = await query(
      `SELECT * FROM tenants ORDER BY created_at DESC`
    );
    return result.rows;
  },

  options: async () => ({
    fields: ['id', 'name', 'email', 'phone', 'createdAt'],
    filters: ['name', 'email'],
    actions: ['save', 'update', 'delete'],
  }),
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseFilter(filterStr?: string): Record<string, unknown> {
  if (!filterStr) return {};
  try {
    const parsed = JSON.parse(filterStr);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
      return {};
    return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
}

function buildWhere(
  filter: Record<string, unknown>,
  allowedColumns: Record<string, string>
): { clause: string; values: unknown[] } {
  const conditions: string[] = [];
  const values: unknown[] = [];
  let idx = 1;

  for (const [key, value] of Object.entries(filter)) {
    const column = allowedColumns[key];
    if (!column) continue; // silently skip unknown/disallowed keys
    if (value === undefined || value === null || value === '') continue;
    conditions.push(`${column} = $${idx++}`);
    values.push(value);
  }

  return {
    clause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    values,
  };
}

function dispatch(
  handlers: Record<
    string,
    (params: Record<string, string>) => Promise<unknown>
  >,
  operation: string,
  params: Record<string, string>
) {
  const handler = handlers[operation];
  if (!handler) throw new Error(`Unknown operation: ${operation}`);
  return handler(params);
}
