# TES API Contract

Complete specification for the 7 endpoints that compose the entire TES backend.

---

## Overview

| Endpoint | Method | Purpose | Params |
|----------|--------|---------|--------|
| `/task` | `POST` | Trigger write operations | `entity`, `action`, `payload` |
| `/entity` | `POST` | Create/update domain object | `entity`, ...data |
| `/list` | `GET` | Paginated list with filters | `entity`, `filter`, `offset`, `limit` |
| `/get` | `GET` | Fetch single by ID | `entity`, `id` |
| `/count` | `GET` | Count matching records | `entity`, `filter` |
| `/all` | `GET` | Fetch all records | `entity` |
| `/options` | `GET` | Schema and metadata | `entity` |

---

## Endpoint Specifications

### 1. POST /task

**Purpose:** Trigger any write operation (action-based mutations)

**Request Body:**
```typescript
{
  entity: string;        // Entity type: 'Property', 'Lease', 'Tenant', etc.
  action: string;        // Action: 'save', 'update', 'delete', 'approve', 'process', etc.
  payload: object;       // Data for the action
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: any;            // Result of the action
  error?: string;        // Error message if failed
}
```

**Examples:**

#### Create a property
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "save",
    "payload": {
      "address": "123 Main Street",
      "price": 500000,
      "bedrooms": 3,
      "bathrooms": 2
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "prop-uuid-12345",
    "address": "123 Main Street",
    "price": 500000,
    "bedrooms": 3,
    "bathrooms": 2,
    "status": "available",
    "createdAt": "2024-05-26T10:30:00Z"
  }
}
```

#### Update a property
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "update",
    "payload": {
      "id": "prop-uuid-12345",
      "price": 550000
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "prop-uuid-12345",
    "address": "123 Main Street",
    "price": 550000,
    "bedrooms": 3,
    "bathrooms": 2,
    "status": "available",
    "updatedAt": "2024-05-26T11:00:00Z"
  }
}
```

#### Approve a property (custom action)
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "approve",
    "payload": {
      "id": "prop-uuid-12345",
      "approvedBy": "admin-user-123"
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "prop-uuid-12345",
    "status": "approved",
    "approvedBy": "admin-user-123",
    "approvedAt": "2024-05-26T11:05:00Z"
  }
}
```

#### Delete a property
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "delete",
    "payload": {
      "id": "prop-uuid-12345"
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "prop-uuid-12345",
    "message": "Property deleted successfully"
  }
}
```

#### Process a lease (custom business logic)
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Lease",
    "action": "process",
    "payload": {
      "id": "lease-uuid-456"
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "lease-uuid-456",
    "status": "active",
    "processedAt": "2024-05-26T12:00:00Z",
    "message": "Lease activated and ready for occupancy"
  }
}
```

**Error Example:**
```bash
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "approve",
    "payload": {
      "id": "prop-invalid"
    }
  }'
```

**Error Response:**
```json
{
  "success": false,
  "error": "Property not found"
}
```

**Status Codes:**
- `200` — Success
- `400` — Validation error, missing fields, business logic error
- `404` — Entity not found
- `500` — Server error

---

### 2. POST /entity

**Purpose:** Create or update a domain object directly (simplified write endpoint)

**Request Body:**
```typescript
{
  entity: string;        // Entity type
  id?: string;           // ID if updating
  ...data                // Entity fields
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: any;            // Created/updated entity
  error?: string;
}
```

**Examples:**

#### Create a tenant
```bash
curl -X POST http://localhost:3000/entity \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Tenant",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "555-1234",
    "creditScore": 750
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "tenant-uuid-789",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "555-1234",
    "creditScore": 750,
    "createdAt": "2024-05-26T10:30:00Z"
  }
}
```

#### Update a tenant
```bash
curl -X POST http://localhost:3000/entity \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Tenant",
    "id": "tenant-uuid-789",
    "creditScore": 760
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "tenant-uuid-789",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "555-1234",
    "creditScore": 760,
    "updatedAt": "2024-05-26T11:00:00Z"
  }
}
```

**Difference from /task:**
- `/entity` is for straightforward create/update operations
- `/task` is for custom actions (approve, process, delete, etc.)
- Use `/entity` for simple CRUD
- Use `/task` for business logic

**Status Codes:**
- `200` — Success
- `400` — Validation error
- `409` — Conflict (duplicate unique field)
- `500` — Server error

---

### 3. GET /list

**Purpose:** Fetch a paginated list of entities with optional filters

**Query Parameters:**
```typescript
entity: string;          // Entity type (required)
filter?: object;         // JSON-stringified filter object
offset?: number;         // Pagination offset (default: 0)
limit?: number;          // Results per page (default: 10, max: 100)
```

**Response:**
```typescript
{
  data: array;           // Array of entities
  total?: number;        // Total count (optional)
  offset: number;
  limit: number;
  hasMore: boolean;      // Whether more results exist
}
```

**Examples:**

#### List all properties
```bash
curl "http://localhost:3000/list?entity=Property"
```

**Response:**
```json
{
  "data": [
    {
      "id": "prop-1",
      "address": "123 Main St",
      "price": 500000,
      "status": "available"
    },
    {
      "id": "prop-2",
      "address": "456 Oak Ave",
      "price": 450000,
      "status": "leased"
    }
  ],
  "offset": 0,
  "limit": 10,
  "hasMore": false
}
```

#### List with filters
```bash
curl "http://localhost:3000/list?entity=Property&filter=%7B%22status%22:%22available%22%7D&offset=0&limit=5"
```

(Filter is URL-encoded JSON: `{"status":"available"}`)

**Response:**
```json
{
  "data": [
    {
      "id": "prop-1",
      "address": "123 Main St",
      "price": 500000,
      "status": "available"
    }
  ],
  "offset": 0,
  "limit": 5,
  "hasMore": false
}
```

#### List with multiple filters
```bash
curl "http://localhost:3000/list?entity=Property&filter=%7B%22status%22:%22available%22,%22minPrice%22:400000,%22maxPrice%22:600000%7D&offset=0&limit=10"
```

(Filter: `{"status":"available","minPrice":400000,"maxPrice":600000}`)

**Response:**
```json
{
  "data": [
    {
      "id": "prop-1",
      "address": "123 Main St",
      "price": 500000,
      "status": "available"
    }
  ],
  "offset": 0,
  "limit": 10,
  "hasMore": false
}
```

#### List with pagination
```bash
curl "http://localhost:3000/list?entity=Lease&offset=20&limit=10"
```

**Response:**
```json
{
  "data": [
    {"id": "lease-21", "status": "active"},
    {"id": "lease-22", "status": "active"},
    ...
  ],
  "offset": 20,
  "limit": 10,
  "hasMore": true
}
```

**Available Filters (per entity):**

**Property:**
- `status` — 'available', 'leased', 'maintenance'
- `minPrice` — Minimum price
- `maxPrice` — Maximum price
- `bedrooms` — Number of bedrooms
- `bathrooms` — Number of bathrooms

**Lease:**
- `status` — 'pending', 'active', 'expired'
- `propertyId` — Filter by property
- `tenantId` — Filter by tenant

**Tenant:**
- `minCreditScore` — Minimum credit score

**Status Codes:**
- `200` — Success
- `400` — Invalid filter format
- `404` — Entity type not found

---

### 4. GET /get

**Purpose:** Fetch a single entity by ID

**Query Parameters:**
```typescript
entity: string;          // Entity type (required)
id: string;              // Entity ID (required)
```

**Response:**
```typescript
{
  data?: object;         // The entity
  error?: string;        // Error if not found
}
```

**Examples:**

#### Get a specific property
```bash
curl "http://localhost:3000/get?entity=Property&id=prop-uuid-12345"
```

**Response:**
```json
{
  "data": {
    "id": "prop-uuid-12345",
    "address": "123 Main Street",
    "price": 500000,
    "bedrooms": 3,
    "bathrooms": 2,
    "status": "available",
    "createdAt": "2024-05-26T10:30:00Z"
  }
}
```

#### Get a tenant
```bash
curl "http://localhost:3000/get?entity=Tenant&id=tenant-uuid-789"
```

**Response:**
```json
{
  "data": {
    "id": "tenant-uuid-789",
    "name": "John Doe",
    "email": "john@example.com",
    "phone": "555-1234",
    "creditScore": 750,
    "createdAt": "2024-05-26T10:30:00Z"
  }
}
```

#### Entity not found
```bash
curl "http://localhost:3000/get?entity=Property&id=invalid-id"
```

**Response:**
```json
{
  "error": "Property not found"
}
```

**Status Codes:**
- `200` — Success
- `400` — Missing required parameters
- `404` — Entity not found

---

### 5. GET /count

**Purpose:** Count entities matching optional filters

**Query Parameters:**
```typescript
entity: string;          // Entity type (required)
filter?: object;         // JSON-stringified filter object
```

**Response:**
```typescript
{
  count: number;
}
```

**Examples:**

#### Count all properties
```bash
curl "http://localhost:3000/count?entity=Property"
```

**Response:**
```json
{
  "count": 15
}
```

#### Count available properties
```bash
curl "http://localhost:3000/count?entity=Property&filter=%7B%22status%22:%22available%22%7D"
```

(Filter: `{"status":"available"}`)

**Response:**
```json
{
  "count": 5
}
```

#### Count active leases
```bash
curl "http://localhost:3000/count?entity=Lease&filter=%7B%22status%22:%22active%22%7D"
```

**Response:**
```json
{
  "count": 8
}
```

**Status Codes:**
- `200` — Success
- `400` — Invalid filter

---

### 6. GET /all

**Purpose:** Fetch all entities (no pagination)

**Query Parameters:**
```typescript
entity: string;          // Entity type (required)
```

**Response:**
```typescript
{
  data: array;           // All entities
}
```

**Examples:**

#### Get all properties
```bash
curl "http://localhost:3000/all?entity=Property"
```

**Response:**
```json
{
  "data": [
    {
      "id": "prop-1",
      "address": "123 Main St",
      "price": 500000,
      "status": "available"
    },
    {
      "id": "prop-2",
      "address": "456 Oak Ave",
      "price": 450000,
      "status": "leased"
    },
    ...
  ]
}
```

#### Get all tenants
```bash
curl "http://localhost:3000/all?entity=Tenant"
```

**Warning:** Use `/all` only for small datasets. For large datasets, use `/list` with pagination.

**Status Codes:**
- `200` — Success
- `404` — Entity type not found

---

### 7. GET /options

**Purpose:** Fetch schema, metadata, and available actions for an entity

**Query Parameters:**
```typescript
entity: string;          // Entity type (required)
```

**Response:**
```typescript
{
  fields: array;         // Available fields
  filters: array;        // Available filter keys
  actions: array;        // Available task actions
  description?: string;  // Entity description
}
```

**Examples:**

#### Get Property options
```bash
curl "http://localhost:3000/options?entity=Property"
```

**Response:**
```json
{
  "fields": [
    "id",
    "address",
    "price",
    "bedrooms",
    "bathrooms",
    "status",
    "approvedBy",
    "createdAt",
    "updatedAt"
  ],
  "filters": [
    "status",
    "minPrice",
    "maxPrice",
    "bedrooms",
    "bathrooms"
  ],
  "actions": [
    "save",
    "update",
    "delete",
    "approve"
  ],
  "description": "Real estate property listing"
}
```

#### Get Lease options
```bash
curl "http://localhost:3000/options?entity=Lease"
```

**Response:**
```json
{
  "fields": [
    "id",
    "propertyId",
    "tenantId",
    "startDate",
    "endDate",
    "rentAmount",
    "status",
    "createdAt",
    "updatedAt"
  ],
  "filters": [
    "status",
    "propertyId",
    "tenantId"
  ],
  "actions": [
    "save",
    "update",
    "delete",
    "process"
  ],
  "description": "Lease agreement between property and tenant"
}
```

#### Get Tenant options
```bash
curl "http://localhost:3000/options?entity=Tenant"
```

**Response:**
```json
{
  "fields": [
    "id",
    "name",
    "email",
    "phone",
    "creditScore",
    "createdAt",
    "updatedAt"
  ],
  "filters": [
    "name",
    "email",
    "minCreditScore"
  ],
  "actions": [
    "save",
    "update",
    "delete"
  ],
  "description": "Tenant information and credit profile"
}
```

**Use Case:** Frontend queries `/options` on load to populate:
- Form fields
- Filter options
- Available actions
- Input validation

**Status Codes:**
- `200` — Success
- `404` — Entity type not found

---

## Error Handling

All endpoints follow consistent error responses:

### Success Response
```json
{
  "success": true,
  "data": { /* ... */ }
}
```

### Error Response
```json
{
  "success": false,
  "error": "Human-readable error message",
  "code": "ERROR_CODE"
}
```

### Common Error Codes
- `INVALID_ENTITY` — Unknown entity type
- `INVALID_ACTION` — Unknown action for entity
- `VALIDATION_ERROR` — Data validation failed
- `NOT_FOUND` — Entity not found
- `CONFLICT` — Duplicate or conflict (unique constraint)
- `UNAUTHORIZED` — Permission denied
- `SERVER_ERROR` — Internal server error

**Example Error:**
```json
{
  "success": false,
  "error": "Price must be positive",
  "code": "VALIDATION_ERROR"
}
```

---

## Request/Response Best Practices

### Filters as JSON

Filters are passed as JSON objects in query strings:

```javascript
// JavaScript
const filter = { status: 'available', minPrice: 400000 };
const url = new URL('/list', 'http://localhost:3000');
url.searchParams.set('entity', 'Property');
url.searchParams.set('filter', JSON.stringify(filter));
const response = await fetch(url);
```

### Payload Structure

Task payloads should always include `id` for updates/deletes:

```javascript
// Create
await fetch('/task', {
  method: 'POST',
  body: JSON.stringify({
    entity: 'Property',
    action: 'save',
    payload: { address: '...', price: 500000 }
  })
});

// Update
await fetch('/task', {
  method: 'POST',
  body: JSON.stringify({
    entity: 'Property',
    action: 'update',
    payload: { id: 'prop-123', price: 550000 }
  })
});

// Delete
await fetch('/task', {
  method: 'POST',
  body: JSON.stringify({
    entity: 'Property',
    action: 'delete',
    payload: { id: 'prop-123' }
  })
});
```

### Pagination Pattern

```javascript
// Get first page
const page1 = await fetch('/list?entity=Property&offset=0&limit=10');

// Get next page
const page2 = await fetch('/list?entity=Property&offset=10&limit=10');

// Continue until hasMore === false
```

---

## Summary

The 7 endpoints provide a complete, consistent API:

1. **POST /task** — Custom actions and complex writes
2. **POST /entity** — Simple create/update
3. **GET /list** — Paginated reads with filters
4. **GET /get** — Single entity fetch
5. **GET /count** — Count matching entities
6. **GET /all** — Fetch all (no pagination)
7. **GET /options** — Schema and metadata

**Next:** Read [ADDING_NEW_ENTITY.md](./ADDING_NEW_ENTITY.md) to extend the system.
