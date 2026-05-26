# TES Architecture - Deep Dive

## The Problem: Framework-Induced Technical Debt

### Traditional MVC/REST Approaches

Every framework comes with opinions about how to structure an API:

```
REST (per-resource):
GET    /properties           → List
GET    /properties/:id       → Get
POST   /properties           → Create
PATCH  /properties/:id       → Update
DELETE /properties/:id       → Delete

GET    /leases               → List
GET    /leases/:id           → Get
POST   /leases               → Create
PATCH  /leases/:id           → Update
DELETE /leases/:id           → Delete

GET    /tenants              → List
...and so on
```

**Problem:** You're writing the same CRUD logic for every resource. When you need to migrate frameworks, you rewrite everything.

### The Duplication Tax

```typescript
// Property endpoints
router.get('/properties', propertyController.list);
router.post('/properties', propertyController.create);
router.patch('/properties/:id', propertyController.update);
router.delete('/properties/:id', propertyController.delete);

// Lease endpoints (same pattern)
router.get('/leases', leaseController.list);
router.post('/leases', leaseController.create);
router.patch('/leases/:id', leaseController.update);
router.delete('/leases/:id', leaseController.delete);

// Tenant endpoints (same pattern)
router.get('/tenants', tenantController.list);
router.post('/tenants', tenantController.create);
// ... repeat endlessly
```

Each new entity = 4-8 new routes. Your routing file becomes a dumping ground. Business logic is scattered across controllers.

### The Migration Cost

Year 1: Build with Express
Year 3: Need to migrate to Fastify (or Nest.js, or tRPC, or...)

**Result:** Rewrite all controllers, all routes, all HTTP handling. Your domain logic (the stuff that matters) is tangled with framework code.

---

## The Solution: TES

### One API Contract, Forever

Instead of defining endpoints per resource, TES defines **7 endpoints total** that handle all operations:

```
POST   /task           → Mutate state (action-based)
POST   /entity         → Create/update domain objects
GET    /list           → Paginated reads
GET    /get            → Fetch by ID
GET    /count          → Count matching records
GET    /all            → Fetch all
GET    /options        → Schema/metadata
```

**Key insight:** The API contract is frozen at the **architectural level**, not the framework level.

### Three Immutable Layers

```
Layer      | Purpose              | Characteristics
-----------|----------------------|----------------------------------
Task       | Write operations     | Mutable, transactional, business logic
Entity     | Domain objects       | Pure business logic, validation
SQL        | Read operations      | Immutable, no side effects, optimized
```

#### Task Layer (Writes)

All state mutations flow through task handlers:

```typescript
// tasks/index.ts - ONE file for all writes

const propertyTasks = {
  save: async (data) => {
    // Validate
    const property = new Property(data);
    property.validate();
    
    // Apply business logic
    if (data.price < 100000) {
      throw new Error('Price too low');
    }
    
    // Persist
    return db.properties.upsert(property);
  },
  
  approve: async ({ id, approvedBy }) => {
    const property = await db.properties.findById(id);
    property.approve(approvedBy);
    property.validate();
    return db.properties.update(property);
  },
};

const leaseTasks = {
  save: async (data) => { ... },
  process: async ({ id }) => { ... },
  cancel: async ({ id }) => { ... },
};

const tenantTasks = {
  save: async (data) => { ... },
  delete: async ({ id }) => { ... },
};

// Every write goes through here, regardless of origin (web, mobile, CLI)
export const handleTask = async ({ entity, action, payload }) => {
  const handler = {
    Property: propertyTasks,
    Lease: leaseTasks,
    Tenant: tenantTasks,
  }[entity]?.[action];
  
  if (!handler) throw new Error(`Unknown action: ${entity}.${action}`);
  return handler(payload);
};
```

**Benefits:**
- Business logic lives in one place
- All writes go through validation
- Easy to add logging, audit trails, permissions checks
- Consistent error handling
- Testing is straightforward

#### Entity Layer (Domain)

Entities are pure domain objects—they know their own rules:

```typescript
// entities/Property.ts

export class Property {
  id: string;
  address: string;
  price: number;
  status: 'available' | 'leased' | 'maintenance';
  approvedBy?: string;
  createdAt: Date;

  constructor(data: any) {
    this.address = data.address;
    this.price = data.price;
    this.status = data.status || 'available';
    this.createdAt = data.createdAt || new Date();
  }

  // Domain rules live here
  validate() {
    if (!this.address) throw new Error('Address required');
    if (this.price <= 0) throw new Error('Price must be positive');
  }

  approve(approvedBy: string) {
    if (this.status !== 'available') {
      throw new Error('Can only approve available properties');
    }
    this.approvedBy = approvedBy;
  }

  isApproved(): boolean {
    return !!this.approvedBy;
  }
}

// entities/Lease.ts
export class Lease {
  id: string;
  propertyId: string;
  tenantId: string;
  startDate: Date;
  endDate: Date;
  rentAmount: number;
  status: 'pending' | 'active' | 'expired';

  constructor(data: any) {
    this.propertyId = data.propertyId;
    this.tenantId = data.tenantId;
    this.startDate = new Date(data.startDate);
    this.endDate = new Date(data.endDate);
    this.rentAmount = data.rentAmount;
    this.status = 'pending';
  }

  validate() {
    if (this.startDate >= this.endDate) {
      throw new Error('Start date must be before end date');
    }
    if (this.rentAmount <= 0) {
      throw new Error('Rent must be positive');
    }
  }

  process() {
    this.status = 'active';
  }
}
```

**Benefits:**
- Domain logic is framework-agnostic
- Entities can be used in multiple places (web, CLI, background jobs)
- Validation is automatic
- Easy to test in isolation
- Clear what the domain rules are

#### SQL Layer (Reads)

All queries are defined once, called from anywhere:

```typescript
// sql/index.ts - ONE file for all reads

const propertyQueries = {
  list: async ({ filter = {}, offset = 0, limit = 10 }) => {
    let query = db.properties;
    
    if (filter.status) {
      query = query.where('status', filter.status);
    }
    if (filter.minPrice) {
      query = query.where('price', '>=', filter.minPrice);
    }
    if (filter.maxPrice) {
      query = query.where('price', '<=', filter.maxPrice);
    }
    
    return query.offset(offset).limit(limit);
  },
  
  get: async ({ id }) => {
    return db.properties.findById(id);
  },
  
  count: async ({ filter = {} }) => {
    let query = db.properties;
    if (filter.status) {
      query = query.where('status', filter.status);
    }
    return query.count();
  },
  
  all: async () => {
    return db.properties.findAll();
  },
  
  options: async () => ({
    fields: ['id', 'address', 'price', 'status'],
    filters: ['status', 'minPrice', 'maxPrice'],
    actions: ['approve', 'delete'],
  }),
};

const leaseQueries = {
  list: async ({ filter = {} }) => { ... },
  get: async ({ id }) => { ... },
  // ...
};

export const handleQuery = async (operation, { entity, ...params }) => {
  const handler = {
    Property: propertyQueries,
    Lease: leaseQueries,
  }[entity]?.[operation];
  
  if (!handler) throw new Error(`Unknown query: ${entity}.${operation}`);
  return handler(params);
};
```

**Benefits:**
- No duplicate queries scattered across endpoints
- Easy to add pagination, filtering, sorting in one place
- Database indexes are obvious
- Can add caching transparently
- Performance optimizations benefit all consumers

---

## Why This Architecture Survives Frameworks

### Separation of Concerns

```
FRAMEWORK CODE          BUSINESS LOGIC
│                       │
├─ HTTP routing         ├─ Task handlers
├─ Middleware           ├─ Entity validation
├─ Request parsing      ├─ SQL queries
├─ Response formatting  ├─ Business rules
└─ Error handling       └─ Data transformations
```

**Problem with REST:** Business logic mixed with framework code. Migrate → rewrite everything.

**TES:** Business logic is separate. Migrate → just rewire the 7 endpoints.

### The Seven Endpoints Are Stable

Unlike REST endpoints (which multiply per resource), the 7 TES endpoints are stable:

```
Adding Resource → +1 pair of handlers
Adding Resource → +1 pair of handlers
Adding Resource → +1 pair of handlers
(same 7 endpoints, infinite entities)

vs.

Adding Resource → +6-8 new REST routes
Adding Resource → +6-8 new REST routes
(routes grow linearly with entities)
```

### Works Everywhere

TES doesn't care about the transport layer:

```typescript
// Web API
POST /task
{
  "entity": "Property",
  "action": "approve",
  "payload": {...}
}

// Mobile SDK (same business logic)
await backend.task('Property', 'approve', {...})

// CLI
$ property approve --id prop-123

// Background job
await backend.task('Lease', 'process', {...})

// Third-party webhook
await backend.task('Tenant', 'import', {...})

// All call the same task handlers with the same business logic
```

---

## Comparison with Other Architectures

### vs. REST

| Aspect | REST | TES |
|--------|------|-----|
| Endpoints | Per-resource (multiply with entities) | 7, forever |
| HTTP verbs | Semantic (GET/POST/PATCH/DELETE) | Ignored (just POST/GET) |
| Writes | Implicit in verb | Explicit (action parameter) |
| Code organization | Controller per resource | Handlers by layer |
| Adding entity | New routes needed | New handlers only |
| Migration cost | High (rewire all routes) | Low (rewire 7 endpoints) |

### vs. CQRS (Command Query Responsibility Segregation)

| Aspect | CQRS | TES |
|--------|------|-----|
| Reads/Writes | Separated | Separated |
| Endpoints | Custom | 7 standard |
| Event sourcing | Often used | Optional |
| Complexity | High | Medium |
| Learning curve | Steep | Moderate |

**TES is like CQRS but:** simpler, more prescriptive, with a standard endpoint contract.

### vs. GraphQL

| Aspect | GraphQL | TES |
|--------|---------|-----|
| Query language | Yes | No |
| Over-fetching | Solved | Manual |
| Under-fetching | Solved | Requires planning |
| Endpoints | Single | 7 |
| Learning curve | High | Moderate |
| Caching | Complex | Straightforward |

**TES advantage:** Simpler, faster, easier to cache. **GraphQL advantage:** More flexible queries.

### vs. RPC / tRPC

| Aspect | tRPC | TES |
|--------|------|-----|
| Type safety | Yes (if using TS) | Yes (if using TS) |
| Endpoints | Many (per procedure) | 7 |
| Framework agnostic | No | Yes |
| Learning curve | Low | Low |

**tRPC advantage:** Type-safe RPC. **TES advantage:** Frozen contract, same everywhere.

---

## Real-World Benefits

### 1. Adding a New Entity

**REST way (20 minutes):**
```typescript
// Create controller
export const tenantController = {
  list: async (req, res) => { ... },
  get: async (req, res) => { ... },
  create: async (req, res) => { ... },
  update: async (req, res) => { ... },
  delete: async (req, res) => { ... },
};

// Add routes
router.get('/tenants', tenantController.list);
router.post('/tenants', tenantController.create);
router.get('/tenants/:id', tenantController.get);
router.patch('/tenants/:id', tenantController.update);
router.delete('/tenants/:id', tenantController.delete);

// Update API documentation
// Update frontend API client
// Update tests
```

**TES way (5 minutes):**
```typescript
// Add handlers
const tenantTasks = {
  save: async (data) => { ... },
  delete: async ({ id }) => { ... },
};

const tenantQueries = {
  list: async (filter) => { ... },
  get: async ({ id }) => { ... },
};

// Register them
export const handleTask = async ({ entity, action, payload }) => {
  const handlers = { /* ... */ Tenant: tenantTasks };
  // ...
};

// Done. API contract unchanged.
```

### 2. Migrating Frameworks

**REST way (days):**
- Rewrite all controllers
- Rewrite all routes
- Rewrite request/response handling
- Rewrite error handling
- Update tests

**TES way (hours):**
- Rewrite the 7 endpoint implementations (route handlers)
- Business logic (tasks, entities, queries) untouched
- API contract identical

### 3. Using the Same Logic Multiple Ways

**REST way:**
```typescript
// REST endpoint
router.post('/properties/approve', propertyController.approve);

// CLI
const approve = async (id) => { /* duplicate logic */ };

// Background job
const approveDaily = async () => { /* duplicate logic again */ };
```

**TES way:**
```typescript
// REST endpoint
POST /task { "entity": "Property", "action": "approve", ... }

// CLI
await handleTask({ entity: 'Property', action: 'approve', ... })

// Background job
await handleTask({ entity: 'Property', action: 'approve', ... })

// Same logic everywhere
```

---

## Design Principles Behind TES

### 1. Separation of Operations

Reads and writes are fundamentally different:
- **Reads** are idempotent, safe, can be cached
- **Writes** have side effects, must be transactional, need validation

Keeping them separate allows optimization specific to each.

### 2. Entity-Centric Thinking

The domain defines the entities. Endpoints should route to entity handlers, not the other way around.

```
Domain:
├─ Property
├─ Lease
└─ Tenant

Handlers:
├─ propertyTasks, propertyQueries
├─ leaseTasks, leaseQueries
└─ tenantTasks, tenantQueries

7 Endpoints route to the right handler
```

### 3. Stable API Contract

HTTP frameworks and languages change. A frozen, simple API contract outlasts them all.

```
1995: CGI scripts ← Same 7 endpoints would work
2005: Rails ← Same contract
2015: Node.js ← Same contract
2025: Rust + Actix ← Same contract
2035: ???  ← Still works
```

### 4. Explicit Over Implicit

REST uses implicit verbs (POST = create, PATCH = update). TES uses explicit action parameters.

```
Implicit (REST):
POST /properties  // Assumed: create

Explicit (TES):
POST /task { "entity": "Property", "action": "save", ... }
```

Explicit is easier to understand, log, audit, and extend.

---

## Limitations & When NOT to Use TES

### TES is Not Good For:

1. **CRUD-only APIs** — If you only have simple read/create/update/delete with no business logic, REST is simpler.

2. **Highly specialized read patterns** — If you have 50 different complex queries that don't fit a standard list/get/all pattern, GraphQL might be better.

3. **Strict REST compliance** — If your API must be 100% RESTful (unlikely in practice), TES violates REST principles.

4. **Public APIs with strangers** — If third parties depend on your API, migrations are harder. (Though TES makes migrations faster.)

### What You Might Need to Add:

- **Authorization** — Add roles/permissions checks in task handlers
- **Audit logging** — Centralize in task layer
- **Real-time subscriptions** — Extend beyond the 7 endpoints (WebSocket layer)
- **Multi-tenancy** — Add tenant context to handlers
- **Versioning** — TES doesn't need versions (contract is stable)

---

## Performance Characteristics

### Reads

- **Optimized:** SQL layer is query-only, no validation overhead
- **Cacheable:** Each read handler can cache independently
- **Indexable:** Queries are defined once, DBAs know what to index
- **Predictable:** No N+1 queries (each handler is responsible)

### Writes

- **Consistent:** All validation happens in task handlers
- **Traceable:** Single entry point for all mutations
- **Transactional:** Easy to wrap in database transactions
- **Auditable:** Easy to log all state changes

### Overall

```
Metric              | TES    | REST
--------------------|--------|-------
Routes              | 7      | N×6 (N=entities)
Per-entity overhead | Low    | High (6 routes each)
Cache efficiency    | High   | Medium
Test coverage       | Easy   | Harder
Migration cost      | Low    | High
Learning curve      | Medium | Low
```

---

## Conclusion

TES is a **minimalist architecture** that separates concerns, freezes the API contract, and outlasts frameworks.

It won't solve every problem (nothing does), but for most business applications, it offers a sustainable path that reduces duplication, improves testability, and makes migrations painless.

**Next:** Read [GETTING_STARTED.md](./GETTING_STARTED.md) to build the demo.
