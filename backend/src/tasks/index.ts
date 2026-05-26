import { queryOne } from '../db';
import { Property } from '../entities/Property';
import { Lease } from '../entities/Lease';
import { Tenant } from '../entities/Tenant';

// ---------------------------------------------------------------------------
// Public handlers — called from routes.ts
// ---------------------------------------------------------------------------

export const handleTask = async ({
  entity,
  action,
  payload,
}: {
  entity: string;
  action: string;
  payload: Record<string, unknown>;
}) => {
  switch (entity) {
    case 'Property':
      return dispatchAction(propertyTasks, action, payload);
    case 'Lease':
      return dispatchAction(leaseTasks, action, payload);
    case 'Tenant':
      return dispatchAction(tenantTasks, action, payload);
    default:
      throw new Error(`Unknown entity: ${entity}`);
  }
};

// POST /entity  →  upsert (save with or without id)
export const handleEntity = async ({
  entity,
  ...data
}: { entity: string } & Record<string, unknown>) => {
  switch (entity) {
    case 'Property':
      return propertyTasks.save(data);
    case 'Lease':
      return leaseTasks.save(data);
    case 'Tenant':
      return tenantTasks.save(data);
    default:
      throw new Error(`Unknown entity: ${entity}`);
  }
};

// ---------------------------------------------------------------------------
// Property writes
// ---------------------------------------------------------------------------

const propertyTasks: Record<
  string,
  (data: Record<string, unknown>) => Promise<unknown>
> = {
  save: async (data) => {
    const p = new Property(data as ConstructorParameters<typeof Property>[0]);
    p.validate();

    if (p.id) {
      return queryOne(
        `UPDATE properties
            SET address=$1, price=$2, bedrooms=$3, bathrooms=$4,
                status=$5, updated_at=NOW()
          WHERE id=$6
          RETURNING *`,
        [
          p.address,
          p.price,
          p.bedrooms ?? null,
          p.bathrooms ?? null,
          p.status,
          p.id,
        ]
      );
    }

    return queryOne(
      `INSERT INTO properties (address, price, bedrooms, bathrooms, status)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
      [p.address, p.price, p.bedrooms ?? null, p.bathrooms ?? null, p.status]
    );
  },

  update: async (data) => {
    const p = new Property(data as ConstructorParameters<typeof Property>[0]);
    if (!p.id) throw new Error('ID is required for update');
    p.validate();

    return queryOne(
      `UPDATE properties
          SET address=$1, price=$2, bedrooms=$3, bathrooms=$4,
              status=$5, updated_at=NOW()
        WHERE id=$6
        RETURNING *`,
      [
        p.address,
        p.price,
        p.bedrooms ?? null,
        p.bathrooms ?? null,
        p.status,
        p.id,
      ]
    );
  },

  delete: async ({ id }) => {
    if (!id) throw new Error('ID is required');
    return queryOne(`DELETE FROM properties WHERE id=$1 RETURNING *`, [id]);
  },

  approve: async ({ id, approvedBy }) => {
    if (!id) throw new Error('ID is required');
    return queryOne(
      `UPDATE properties
          SET status='approved', approved_by=$1, approved_at=NOW(), updated_at=NOW()
        WHERE id=$2 AND status='available'
        RETURNING *`,
      [approvedBy ?? 'system', id]
    );
  },
};

// ---------------------------------------------------------------------------
// Lease writes
// ---------------------------------------------------------------------------

const leaseTasks: Record<
  string,
  (data: Record<string, unknown>) => Promise<unknown>
> = {
  save: async (data) => {
    const l = new Lease(data as ConstructorParameters<typeof Lease>[0]);
    l.validate();

    if (l.id) {
      return queryOne(
        `UPDATE leases
            SET property_id=$1, tenant_id=$2, start_date=$3, end_date=$4,
                monthly_rent=$5, updated_at=NOW()
          WHERE id=$6
          RETURNING *`,
        [l.propertyId, l.tenantId, l.startDate, l.endDate, l.monthlyRent, l.id]
      );
    }

    return queryOne(
      `INSERT INTO leases (property_id, tenant_id, start_date, end_date, monthly_rent, status)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING *`,
      [
        l.propertyId,
        l.tenantId,
        l.startDate,
        l.endDate,
        l.monthlyRent,
        l.status,
      ]
    );
  },

  update: async (data) => {
    const l = new Lease(data as ConstructorParameters<typeof Lease>[0]);
    if (!l.id) throw new Error('ID is required for update');
    l.validate();

    return queryOne(
      `UPDATE leases
          SET property_id=$1, tenant_id=$2, start_date=$3, end_date=$4,
              monthly_rent=$5, updated_at=NOW()
        WHERE id=$6
        RETURNING *`,
      [l.propertyId, l.tenantId, l.startDate, l.endDate, l.monthlyRent, l.id]
    );
  },

  process: async ({ id }) => {
    if (!id) throw new Error('ID is required');
    const result = await queryOne(
      `UPDATE leases
          SET status='active', updated_at=NOW()
        WHERE id=$1 AND status='pending'
        RETURNING *`,
      [id]
    );
    if (!result) throw new Error('Lease not found or not in pending status');
    return result;
  },

  delete: async ({ id }) => {
    if (!id) throw new Error('ID is required');
    return queryOne(`DELETE FROM leases WHERE id=$1 RETURNING *`, [id]);
  },
};

// ---------------------------------------------------------------------------
// Tenant writes
// ---------------------------------------------------------------------------

const tenantTasks: Record<
  string,
  (data: Record<string, unknown>) => Promise<unknown>
> = {
  save: async (data) => {
    const t = new Tenant(data as ConstructorParameters<typeof Tenant>[0]);
    t.validate();

    if (t.id) {
      return queryOne(
        `UPDATE tenants
            SET name=$1, email=$2, phone=$3, updated_at=NOW()
          WHERE id=$4
          RETURNING *`,
        [t.name, t.email, t.phone ?? null, t.id]
      );
    }

    return queryOne(
      `INSERT INTO tenants (name, email, phone)
           VALUES ($1, $2, $3)
           RETURNING *`,
      [t.name, t.email, t.phone ?? null]
    );
  },

  update: async (data) => {
    const t = new Tenant(data as ConstructorParameters<typeof Tenant>[0]);
    if (!t.id) throw new Error('ID is required for update');
    t.validate();

    return queryOne(
      `UPDATE tenants
          SET name=$1, email=$2, phone=$3, updated_at=NOW()
        WHERE id=$4
        RETURNING *`,
      [t.name, t.email, t.phone ?? null, t.id]
    );
  },

  delete: async ({ id }) => {
    if (!id) throw new Error('ID is required');
    return queryOne(`DELETE FROM tenants WHERE id=$1 RETURNING *`, [id]);
  },
};

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function dispatchAction(
  handlers: Record<string, (data: Record<string, unknown>) => Promise<unknown>>,
  action: string,
  payload: Record<string, unknown>
) {
  const handler = handlers[action];
  if (!handler) throw new Error(`Unknown action: ${action}`);
  return handler(payload);
}
