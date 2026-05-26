# TES Architecture Demo

A complete, production-ready demonstration of the **TES (Task, Entity, SQL) architectural pattern** for building scalable, framework-agnostic backend systems.

## What is TES?

TES is a foundational software architecture that separates backend concerns into three immutable layers:

- **Task** — All write operations (save, update, delete, approve, process)
- **Entity** — Domain objects and business logic (the "what" of your system)
- **SQL** — All read operations (queries, searches, filters)

The entire backend exposes exactly **7 endpoints**, creating a frozen API contract that works across web, mobile, desktop, and background services—without framework lock-in.

## Why TES?

Traditional frameworks (MVC, REST-per-resource) lead to:
- ❌ Repeated CRUD logic across endpoints
- ❌ Tight coupling to HTTP verbs (GET/POST)
- ❌ Framework migrations = code rewrites
- ❌ Inconsistent API contracts
- ❌ Business logic scattered across controllers

TES solves this by:
- ✅ One set of 7 endpoints for the entire backend
- ✅ Business logic lives once, called from anywhere
- ✅ Framework-agnostic — swap Express for Fastify, use it from web/mobile/CLI
- ✅ Adding new entities doesn't create new endpoints
- ✅ API contract is frozen at the architectural level

## The 7 Endpoints

```
POST   /task         → Trigger any write operation (action-based)
POST   /entity       → Create or update a domain object
GET    /list         → Paginated list of entities with filters
GET    /get          → Fetch single entity by ID
GET    /count        → Count entities matching filters
GET    /all          → Fetch all entities (no pagination)
GET    /options      → Schema, available fields, allowed actions
```

### Request Examples

```bash
# Create a property
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "save",
    "payload": { "address": "123 Main St", "price": 500000 }
  }'

# Update a lease
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Lease",
    "action": "update",
    "payload": { "id": "lease-123", "startDate": "2024-06-01" }
  }'

# Process a lease (custom business logic)
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Lease",
    "action": "process",
    "payload": { "id": "lease-123" }
  }'

# List properties with filters
curl "http://localhost:3000/list?entity=Property&filter=%7B%22status%22:%22available%22%7D&offset=0&limit=10"

# Get single tenant
curl "http://localhost:3000/get?entity=Tenant&id=tenant-456"

# Count leases
curl "http://localhost:3000/count?entity=Lease&filter=%7B%22status%22:%22active%22%7D"

# Fetch schema for properties
curl "http://localhost:3000/options?entity=Property"
```

## Architecture

```
┌─────────────────────────────────────────────────┐
│           Frontend (React, Mobile, CLI)          │
└────────────────┬────────────────────────────────┘
                 │
        ┌────────▼────────┐
        │   7 Endpoints   │
        │  (Frozen API)   │
        └────────┬────────┘
                 │
    ┌────────────┼────────────┐
    │            │            │
    ▼            ▼            ▼
┌──────┐   ┌──────────┐   ┌────────┐
│Tasks │   │ Entities │   │  SQL   │
│(Ops) │   │(Domain)  │   │(Reads) │
└──────┘   └──────────┘   └────────┘
    │            │            │
    └────────────┼────────────┘
                 │
         ┌───────▼────────┐
         │   Database     │
         │   (Postgres)   │
         └────────────────┘
```

## Directory Structure

```
tes-architecture-demo/
├── backend/
│   ├── src/
│   │   ├── entities/
│   │   │   ├── Property.ts
│   │   │   ├── Lease.ts
│   │   │   └── Tenant.ts
│   │   ├── tasks/
│   │   │   └── index.ts          # All writes for all entities
│   │   ├── sql/
│   │   │   └── index.ts          # All reads for all entities
│   │   ├── routes.ts             # 7 endpoints defined here
│   │   ├── db.ts                 # Database connection
│   │   └── index.ts              # Express app
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── vite.config.ts
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── ARCHITECTURE.md           # Deep dive
│   ├── API_CONTRACT.md           # Full endpoint specs
│   ├── GETTING_STARTED.md        # Setup & running
│   └── ADDING_NEW_ENTITY.md      # How to extend
├── docker-compose.yml
└── README.md
```

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ (or use Docker)
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/tes-architecture-demo.git
   cd tes-architecture-demo
   ```

2. **Setup database** (with Docker)
   ```bash
   docker-compose up -d postgres
   ```

3. **Install backend dependencies**
   ```bash
   cd backend
   npm install
   cp .env.example .env
   npm run migrate  # Run database migrations
   ```

4. **Start backend**
   ```bash
   npm run dev
   # Backend running on http://localhost:3000
   ```

5. **Install frontend dependencies** (in new terminal)
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   ```

6. **Start frontend**
   ```bash
   npm run dev
   # Frontend running on http://localhost:5173
   ```

Open http://localhost:5173 in your browser.

## Demo: Real Estate Management

This demo app manages properties, leases, and tenants:

### Entities

**Property**
- Address, price, bedrooms, bathrooms
- Status: available, leased, maintenance
- Actions: save, update, delete, approve

**Lease**
- Links property to tenant, start/end dates, rent amount
- Status: pending, active, expired
- Actions: save, update, process

**Tenant**
- Name, email, phone, credit score
- Actions: save, delete

### Example Workflows

#### Workflow 1: Approve and Lease a Property

```javascript
// Frontend code
import { api } from './lib/api';

// 1. Fetch available properties
const properties = await api.list('Property', { status: 'available' });

// 2. Approve a property
await api.task('Property', 'approve', { 
  id: properties[0].id,
  approvedBy: 'admin-123'
});

// 3. Create a lease
await api.task('Lease', 'save', {
  propertyId: properties[0].id,
  tenantId: 'tenant-456',
  startDate: '2024-06-01',
  endDate: '2025-06-01',
  rentAmount: 2500
});

// 4. Process the lease (triggers business logic)
await api.task('Lease', 'process', { id: 'lease-789' });

// 5. Verify it's active
const activeLeases = await api.list('Lease', { status: 'active' });
```

## Key Concepts

### Single Responsibility at Scale

Each layer has one job:
- **Tasks** — Apply business rules and persist state changes
- **Entities** — Represent domain concepts and validate themselves
- **SQL** — Fetch data efficiently without side effects

### No Framework Lock-in

The 7 endpoints are implementation-agnostic. Swap Express for:
- Fastify
- hono
- Nest.js
- tRPC
- Lambda functions
- gRPC

The business logic (tasks and sql handlers) remains unchanged.

### Scalability Without Duplication

```
1 entity added → +1 task handler + 1 sql handler (fixed overhead)
100 entities → Same 7 endpoints, 100 pairs of handlers

vs.

REST style: 1 entity → 6-8 routes, 100 entities → 600-800 routes
```

### Works Everywhere

```javascript
// Web API
fetch('/list?entity=Property&filter=...')

// Mobile app (same backend)
const properties = await api.list('Property', {...})

// CLI tool
const properties = await backend.sql.list('Property', {...})

// Background job
const expiredLeases = await backend.sql.list('Lease', {status: 'expired'})

// Third-party integration
webhook.on('newTenant', async (data) => {
  await backend.tasks.Tenant.save(data)
})
```

## Documentation

- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — Deep dive into TES principles and why it works
- **[GETTING_STARTED.md](./docs/GETTING_STARTED.md)** — Setup, running, and testing
- **[API_CONTRACT.md](./docs/API_CONTRACT.md)** — Full endpoint specifications with examples
- **[ADDING_NEW_ENTITY.md](./docs/ADDING_NEW_ENTITY.md)** — Step-by-step guide to extend the system

## File Structure Reference

For a detailed walkthrough of every file in the repo, see [GETTING_STARTED.md](./docs/GETTING_STARTED.md#file-structure).

## Performance Considerations

- **Reads** are optimized (SQL layer is query-only)
- **Writes** go through validation and business logic (tasks layer)
- **No N+1 queries** (each handler is responsible for efficiency)
- **Caching** can be added at the SQL layer transparently
- **Database indexing** is straightforward (queries are defined once)

## Testing

TES makes testing straightforward because layers are isolated:

```typescript
// Test task logic without HTTP
const result = await propertyTasks.approve({ id: 'prop-123' });

// Test queries without mocking the API
const properties = await propertyQueries.list({ status: 'available' });

// Integration tests hit the 7 endpoints
const response = await fetch('/task', { 
  method: 'POST',
  body: JSON.stringify({...})
});
```

See [GETTING_STARTED.md](./docs/GETTING_STARTED.md#testing) for full testing guide.

## Limitations & Trade-offs

**TES is not suitable for:**
- APIs that need to expose partial entity updates (all mutations go through task handlers)
- Highly specialized read patterns (SQL layer is designed for standard queries)
- Strict REST compliance (7 endpoints ≠ RESTful resources)

**You may need additional tooling for:**
- Complex authorization (add roles/permissions to task/SQL handlers)
- Real-time subscriptions (extend the 7 endpoints, or use WebSockets alongside)
- Multi-tenant isolation (add tenant context to handlers)
- Audit logging (centralize in task layer, easy to implement)

## Contributing

This is a reference implementation. Contributions welcome:
- Better examples in the demo app
- Additional entity types
- Performance optimizations
- Documentation improvements

## License

MIT

## Resources

- **Video introduction** — [Original TES explanation](https://www.youtube.com/watch?v=...) (replace with actual link)
- **Article** — [Why TES Outlives Frameworks](https://example.com) (replace with actual link)
- **Discord Community** — [Join the discussion](https://discord.gg/...) (if available)

---

**Built with Node.js, Express, React, TypeScript, and PostgreSQL**

Questions? Open an issue or start a discussion!
