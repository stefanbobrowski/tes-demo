# Adding a New Entity to TES

Step-by-step guide to extend the demo with a new domain entity. We'll use `Maintenance` (property maintenance requests) as an example.

---

## Overview: 5 Steps to Add an Entity

1. **Create the Entity class** (domain object)
2. **Create the database table** (migration)
3. **Add Task handlers** (write operations)
4. **Add SQL handlers** (read operations)
5. **Update type registry** (register in handler routing)

The 7 endpoints automatically support your new entity—no new routes needed.

---

## Step 1: Create the Entity Class

Entity files go in `backend/src/entities/`.

Create `backend/src/entities/Maintenance.ts`:

```typescript
/**
 * Maintenance request for a property
 * Tracks repairs, inspections, and maintenance work
 */
export class Maintenance {
  id: string;
  propertyId: string;
  title: string;
  description: string;
  status: 'pending' | 'in-progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  requestedBy: string;      // User ID
  assignedTo?: string;      // User ID or contractor
  estimatedCost?: number;
  actualCost?: number;
  startDate?: Date;
  completionDate?: Date;
  createdAt: Date;
  updatedAt: Date;

  constructor(data: {
    propertyId: string;
    title: string;
    description: string;
    priority: string;
    requestedBy: string;
    estimatedCost?: number;
  }) {
    this.propertyId = data.propertyId;
    this.title = data.title;
    this.description = data.description;
    this.priority = (data.priority as any) || 'medium';
    this.requestedBy = data.requestedBy;
    this.estimatedCost = data.estimatedCost;
    this.status = 'pending';
    this.createdAt = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Validate maintenance request
   */
  validate(): void {
    if (!this.propertyId) {
      throw new Error('Property ID is required');
    }
    if (!this.title || this.title.trim() === '') {
      throw new Error('Title is required');
    }
    if (!this.description || this.description.trim() === '') {
      throw new Error('Description is required');
    }
    if (!['low', 'medium', 'high', 'urgent'].includes(this.priority)) {
      throw new Error('Invalid priority');
    }
    if (!this.requestedBy) {
      throw new Error('Requested by user ID is required');
    }
    if (this.estimatedCost && this.estimatedCost < 0) {
      throw new Error('Estimated cost cannot be negative');
    }
  }

  /**
   * Assign maintenance to a contractor
   */
  assign(assignedTo: string): void {
    if (this.status !== 'pending') {
      throw new Error('Can only assign pending maintenance requests');
    }
    this.assignedTo = assignedTo;
    this.status = 'in-progress';
    this.startDate = new Date();
    this.updatedAt = new Date();
  }

  /**
   * Complete the maintenance work
   */
  complete(actualCost?: number): void {
    if (!this.assignedTo) {
      throw new Error('Maintenance must be assigned before completion');
    }
    this.status = 'completed';
    this.completionDate = new Date();
    if (actualCost !== undefined) {
      this.actualCost = actualCost;
    }
    this.updatedAt = new Date();
  }

  /**
   * Cancel the maintenance request
   */
  cancel(reason: string): void {
    if (this.status === 'completed') {
      throw new Error('Cannot cancel completed maintenance');
    }
    this.status = 'cancelled';
    this.updatedAt = new Date();
  }

  /**
   * Check if this is an urgent request
   */
  isUrgent(): boolean {
    return this.priority === 'urgent';
  }

  /**
   * Get time to complete (days)
   */
  getDaysToComplete(): number | null {
    if (!this.completionDate || !this.startDate) {
      return null;
    }
    return Math.floor(
      (this.completionDate.getTime() - this.startDate.getTime()) /
      (1000 * 60 * 60 * 24)
    );
  }
}

export default Maintenance;
```

### Export from Entity Index

Update `backend/src/entities/index.ts`:

```typescript
export { Property } from './Property';
export { Lease } from './Lease';
export { Tenant } from './Tenant';
export { Maintenance } from './Maintenance';
```

---

## Step 2: Create Database Migration

Migrations go in `backend/migrations/`.

Create `backend/migrations/004_create_maintenances.sql`:

```sql
-- Create maintenances table
CREATE TABLE maintenances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'pending',
  priority VARCHAR(50) NOT NULL DEFAULT 'medium',
  requested_by UUID NOT NULL,
  assigned_to UUID,
  estimated_cost DECIMAL(12, 2),
  actual_cost DECIMAL(12, 2),
  start_date TIMESTAMP,
  completion_date TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for common queries
CREATE INDEX idx_maintenances_property_id ON maintenances(property_id);
CREATE INDEX idx_maintenances_status ON maintenances(status);
CREATE INDEX idx_maintenances_priority ON maintenances(priority);
CREATE INDEX idx_maintenances_assigned_to ON maintenances(assigned_to);
CREATE INDEX idx_maintenances_created_at ON maintenances(created_at DESC);

-- Create function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_maintenances_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to call the function
CREATE TRIGGER update_maintenances_updated_at
BEFORE UPDATE ON maintenances
FOR EACH ROW
EXECUTE FUNCTION update_maintenances_updated_at();
```

### Run Migration

```bash
cd backend
npm run migrate
```

---

## Step 3: Add Task Handlers (Write Operations)

Edit `backend/src/tasks/index.ts` and add the maintenance tasks:

```typescript
import { Maintenance } from '../entities/Maintenance';
import { db } from '../db';

// ... existing code ...

/**
 * Maintenance write operations
 */
const maintenanceTasks = {
  /**
   * Create a new maintenance request
   */
  save: async (data: {
    propertyId: string;
    title: string;
    description: string;
    priority?: string;
    requestedBy: string;
    estimatedCost?: number;
  }) => {
    const maintenance = new Maintenance(data);
    maintenance.validate();

    const result = await db.query(
      `INSERT INTO maintenances
       (property_id, title, description, priority, requested_by, estimated_cost)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.propertyId,
        data.title,
        data.description,
        data.priority || 'medium',
        data.requestedBy,
        data.estimatedCost,
      ]
    );

    return result.rows[0];
  },

  /**
   * Update maintenance request
   */
  update: async (data: {
    id: string;
    title?: string;
    description?: string;
    priority?: string;
    estimatedCost?: number;
  }) => {
    const existing = await db.query(
      'SELECT * FROM maintenances WHERE id = $1',
      [data.id]
    );

    if (existing.rows.length === 0) {
      throw new Error('Maintenance request not found');
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.title !== undefined) {
      updates.push(`title = $${paramIndex++}`);
      values.push(data.title);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      values.push(data.description);
    }
    if (data.priority !== undefined) {
      updates.push(`priority = $${paramIndex++}`);
      values.push(data.priority);
    }
    if (data.estimatedCost !== undefined) {
      updates.push(`estimated_cost = $${paramIndex++}`);
      values.push(data.estimatedCost);
    }

    values.push(data.id);

    const result = await db.query(
      `UPDATE maintenances
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      values
    );

    return result.rows[0];
  },

  /**
   * Assign maintenance to a contractor
   */
  assign: async (data: { id: string; assignedTo: string }) => {
    const existing = await db.query(
      'SELECT * FROM maintenances WHERE id = $1',
      [data.id]
    );

    if (existing.rows.length === 0) {
      throw new Error('Maintenance request not found');
    }

    const maintenance = existing.rows[0];

    if (maintenance.status !== 'pending') {
      throw new Error('Can only assign pending maintenance requests');
    }

    const result = await db.query(
      `UPDATE maintenances
       SET assigned_to = $1, status = 'in-progress', start_date = NOW()
       WHERE id = $2
       RETURNING *`,
      [data.assignedTo, data.id]
    );

    return result.rows[0];
  },

  /**
   * Complete maintenance with actual cost
   */
  complete: async (data: {
    id: string;
    actualCost?: number;
  }) => {
    const existing = await db.query(
      'SELECT * FROM maintenances WHERE id = $1',
      [data.id]
    );

    if (existing.rows.length === 0) {
      throw new Error('Maintenance request not found');
    }

    const maintenance = existing.rows[0];

    if (!maintenance.assigned_to) {
      throw new Error('Maintenance must be assigned before completion');
    }

    const result = await db.query(
      `UPDATE maintenances
       SET status = 'completed', completion_date = NOW(), actual_cost = COALESCE($1, actual_cost)
       WHERE id = $2
       RETURNING *`,
      [data.actualCost, data.id]
    );

    return result.rows[0];
  },

  /**
   * Cancel a maintenance request
   */
  cancel: async (data: { id: string }) => {
    const existing = await db.query(
      'SELECT * FROM maintenances WHERE id = $1',
      [data.id]
    );

    if (existing.rows.length === 0) {
      throw new Error('Maintenance request not found');
    }

    const maintenance = existing.rows[0];

    if (maintenance.status === 'completed') {
      throw new Error('Cannot cancel completed maintenance');
    }

    const result = await db.query(
      `UPDATE maintenances
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING *`,
      [data.id]
    );

    return result.rows[0];
  },

  /**
   * Delete maintenance (soft or hard delete based on your policy)
   */
  delete: async (data: { id: string }) => {
    const result = await db.query(
      'DELETE FROM maintenances WHERE id = $1 RETURNING id',
      [data.id]
    );

    if (result.rows.length === 0) {
      throw new Error('Maintenance request not found');
    }

    return { id: result.rows[0].id, deleted: true };
  },
};

// ... existing code ...

/**
 * Route to the correct entity's task handlers
 */
export const handleTask = async ({
  entity,
  action,
  payload,
}: {
  entity: string;
  action: string;
  payload: any;
}) => {
  const handlers: Record<string, any> = {
    Property: propertyTasks,
    Lease: leaseTasks,
    Tenant: tenantTasks,
    Maintenance: maintenanceTasks,  // ← Add here
  };

  const handler = handlers[entity]?.[action];

  if (!handler) {
    throw new Error(
      `No handler for ${entity}.${action}. Available actions: ${
        Object.keys(handlers[entity] || {}).join(', ')
      }`
    );
  }

  return handler(payload);
};
```

---

## Step 4: Add SQL Handlers (Read Operations)

Edit `backend/src/sql/index.ts` and add the maintenance queries:

```typescript
import { db } from '../db';

// ... existing code ...

/**
 * Maintenance read operations
 */
const maintenanceQueries = {
  /**
   * List maintenance requests with pagination and filters
   */
  list: async (params: {
    filter?: Record<string, any>;
    offset?: number;
    limit?: number;
  }) => {
    const { filter = {}, offset = 0, limit = 10 } = params;

    let query = 'SELECT * FROM maintenances WHERE 1=1';
    const values: any[] = [];
    let paramIndex = 1;

    // Apply filters
    if (filter.propertyId) {
      query += ` AND property_id = $${paramIndex++}`;
      values.push(filter.propertyId);
    }

    if (filter.status) {
      query += ` AND status = $${paramIndex++}`;
      values.push(filter.status);
    }

    if (filter.priority) {
      query += ` AND priority = $${paramIndex++}`;
      values.push(filter.priority);
    }

    if (filter.assignedTo) {
      query += ` AND assigned_to = $${paramIndex++}`;
      values.push(filter.assignedTo);
    }

    // Order by priority and creation date
    query += ' ORDER BY CASE priority WHEN \'urgent\' THEN 1 WHEN \'high\' THEN 2 WHEN \'medium\' THEN 3 ELSE 4 END, created_at DESC';

    // Pagination
    query += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    values.push(limit, offset);

    const result = await db.query(query, values);
    return result.rows;
  },

  /**
   * Get single maintenance request by ID
   */
  get: async (params: { id: string }) => {
    const result = await db.query(
      'SELECT * FROM maintenances WHERE id = $1',
      [params.id]
    );

    if (result.rows.length === 0) {
      throw new Error('Maintenance request not found');
    }

    return result.rows[0];
  },

  /**
   * Count maintenance requests matching filters
   */
  count: async (params: { filter?: Record<string, any> }) => {
    const { filter = {} } = params;

    let query = 'SELECT COUNT(*) as count FROM maintenances WHERE 1=1';
    const values: any[] = [];
    let paramIndex = 1;

    if (filter.propertyId) {
      query += ` AND property_id = $${paramIndex++}`;
      values.push(filter.propertyId);
    }

    if (filter.status) {
      query += ` AND status = $${paramIndex++}`;
      values.push(filter.status);
    }

    if (filter.priority) {
      query += ` AND priority = $${paramIndex++}`;
      values.push(filter.priority);
    }

    const result = await db.query(query, values);
    return result.rows[0].count;
  },

  /**
   * Get all maintenance requests (no pagination)
   */
  all: async () => {
    const result = await db.query(
      'SELECT * FROM maintenances ORDER BY created_at DESC'
    );
    return result.rows;
  },

  /**
   * Get schema and metadata for frontend
   */
  options: async () => ({
    fields: [
      'id',
      'propertyId',
      'title',
      'description',
      'status',
      'priority',
      'requestedBy',
      'assignedTo',
      'estimatedCost',
      'actualCost',
      'startDate',
      'completionDate',
      'createdAt',
      'updatedAt',
    ],
    filters: ['propertyId', 'status', 'priority', 'assignedTo'],
    actions: ['save', 'update', 'assign', 'complete', 'cancel', 'delete'],
    description: 'Property maintenance requests and work orders',
    statusOptions: ['pending', 'in-progress', 'completed', 'cancelled'],
    priorityOptions: ['low', 'medium', 'high', 'urgent'],
  }),
};

// ... existing code ...

/**
 * Route to the correct entity's query handlers
 */
export const handleQuery = async (
  operation: 'list' | 'get' | 'count' | 'all' | 'options',
  params: any
) => {
  const { entity, ...rest } = params;

  const handlers: Record<string, any> = {
    Property: propertyQueries,
    Lease: leaseQueries,
    Tenant: tenantQueries,
    Maintenance: maintenanceQueries,  // ← Add here
  };

  const handler = handlers[entity]?.[operation];

  if (!handler) {
    throw new Error(`No handler for ${entity}.${operation}`);
  }

  return handler(rest);
};
```

---

## Step 5: Test Your New Entity

### Test via curl

```bash
# Create a maintenance request
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Maintenance",
    "action": "save",
    "payload": {
      "propertyId": "prop-uuid-123",
      "title": "Broken HVAC System",
      "description": "AC not cooling, needs inspection and repair",
      "priority": "urgent",
      "requestedBy": "tenant-uuid-456",
      "estimatedCost": 1500
    }
  }'
```

### List maintenance requests
```bash
curl "http://localhost:3000/list?entity=Maintenance&filter=%7B%22status%22:%22pending%22%7D"
```

### Get maintenance options
```bash
curl "http://localhost:3000/options?entity=Maintenance"
```

### Assign maintenance
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Maintenance",
    "action": "assign",
    "payload": {
      "id": "maintenance-uuid",
      "assignedTo": "contractor-uuid-789"
    }
  }'
```

### Complete maintenance
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Maintenance",
    "action": "complete",
    "payload": {
      "id": "maintenance-uuid",
      "actualCost": 1200
    }
  }'
```

---

## Step 6: Frontend Components (Optional)

Create `frontend/src/components/MaintenanceList.tsx`:

```typescript
import { useList } from '../hooks/useList';

export function MaintenanceList() {
  const maintenances = useList('Maintenance', { status: 'pending' });

  return (
    <div>
      <h2>Maintenance Requests</h2>
      <ul>
        {maintenances.map((m: any) => (
          <li key={m.id}>
            <strong>{m.title}</strong> ({m.priority})
            <p>{m.description}</p>
            <p>Status: {m.status}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

---

## Summary: What You Just Did

By adding the `Maintenance` entity, you:

1. ✅ Created a domain object with business logic
2. ✅ Created a database table with proper indexes
3. ✅ Added 6 write operations (save, update, assign, complete, cancel, delete)
4. ✅ Added 5 read operations (list, get, count, all, options)
5. ✅ Registered handlers in the routing functions
6. ✅ All 7 endpoints now support `Maintenance`

**No new endpoints needed.** The same 7 endpoints now handle:
- Property
- Lease
- Tenant
- **Maintenance** ← Just added!

This is the TES advantage: scalable without endpoint explosion.

---

## Next Steps

- Add more entities following the same pattern
- Create frontend components for CRUD operations
- Add validation and business logic as needed
- Write tests for your entity handlers
- Deploy to production

---

## Key Takeaways

| Item | Location |
|------|----------|
| Entity class | `backend/src/entities/Maintenance.ts` |
| Database migration | `backend/migrations/004_create_maintenances.sql` |
| Task handlers | `backend/src/tasks/index.ts` → `maintenanceTasks` |
| SQL handlers | `backend/src/sql/index.ts` → `maintenanceQueries` |
| Router registration | Both task and query handler functions |

**Template for next entity:**
1. Copy the pattern from Maintenance
2. Create the entity class
3. Create the migration
4. Add task handlers
5. Add SQL handlers
6. Register in routing functions
7. Test with curl

That's it! The 7 endpoints automatically work.
