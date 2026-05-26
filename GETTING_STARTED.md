# Getting Started with TES Architecture

Complete guide to set up, run, and test the TES demo application.

---

## Prerequisites

Before you start, ensure you have:

- **Node.js** 18+ ([download](https://nodejs.org/))
- **npm** 9+ (comes with Node.js)
- **PostgreSQL** 14+ ([download](https://www.postgresql.org/download/)) OR **Docker** for PostgreSQL
- **Git** ([download](https://git-scm.com/))
- A code editor (VS Code recommended)

### Check Versions

```bash
node --version      # Should be v18.0.0 or higher
npm --version       # Should be 9.0.0 or higher
postgres --version  # If PostgreSQL installed locally (optional)
docker --version    # If using Docker (optional)
```

---

## Installation

### Step 1: Clone the Repository

```bash
git clone https://github.com/yourusername/tes-architecture-demo.git
cd tes-architecture-demo
```

### Step 2: Set Up PostgreSQL

#### Option A: Using Docker (Recommended)

```bash
# Start PostgreSQL in Docker
docker-compose up -d postgres

# Verify it's running
docker-compose ps
```

#### Option B: Using Local PostgreSQL

```bash
# Create database
createdb tes_demo

# Note the connection string (you'll need it in .env)
# Default: postgresql://postgres:password@localhost:5432/tes_demo
```

### Step 3: Set Up Backend

```bash
cd backend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your database connection
# DATABASE_URL=postgresql://user:password@localhost:5432/tes_demo
nano .env  # or your preferred editor

# Run migrations
npm run migrate

# Start the backend
npm run dev
```

**Expected output:**
```
Server running on http://localhost:3000
Database connected to tes_demo
```

### Step 4: Set Up Frontend (New Terminal)

```bash
cd frontend

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start the development server
npm run dev
```

**Expected output:**
```
VITE v4.x.x  ready in xxx ms

➜  Local:   http://localhost:5173/
```

### Step 5: Verify Installation

Open your browser to:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3000

Test the API:
```bash
curl http://localhost:3000/options?entity=Property
```

**Expected response:**
```json
{
  "fields": ["id", "address", "price", "bedrooms", "bathrooms", "status", ...],
  "filters": ["status", "minPrice", "maxPrice", ...],
  "actions": ["save", "update", "delete", "approve"]
}
```

---

## File Structure

Complete walkthrough of the repository organization:

```
tes-architecture-demo/
│
├── README.md                          # Main documentation
├── docker-compose.yml                 # Docker Compose configuration
├── package.json                       # Root package (optional, for monorepo scripts)
│
├── backend/                           # Node.js + Express backend
│   ├── src/
│   │   ├── entities/
│   │   │   ├── Property.ts            # Property domain object
│   │   │   ├── Lease.ts               # Lease domain object
│   │   │   └── Tenant.ts              # Tenant domain object
│   │   │
│   │   ├── tasks/
│   │   │   └── index.ts               # All write handlers (Task layer)
│   │   │
│   │   ├── sql/
│   │   │   └── index.ts               # All read handlers (SQL layer)
│   │   │
│   │   ├── routes.ts                  # The 7 endpoints
│   │   ├── db.ts                      # Database connection
│   │   ├── middleware.ts              # Express middleware
│   │   └── index.ts                   # App entry point
│   │
│   ├── migrations/
│   │   ├── 001_create_properties.sql
│   │   ├── 002_create_leases.sql
│   │   └── 003_create_tenants.sql
│   │
│   ├── tests/
│   │   ├── entities.test.ts
│   │   ├── tasks.test.ts
│   │   ├── sql.test.ts
│   │   └── api.test.ts
│   │
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── .gitignore
│
├── frontend/                          # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── PropertyList.tsx       # List properties
│   │   │   ├── PropertyForm.tsx       # Create/edit property
│   │   │   ├── LeaseList.tsx          # List leases
│   │   │   ├── LeaseForm.tsx          # Create/edit lease
│   │   │   ├── TenantList.tsx         # List tenants
│   │   │   └── TenantForm.tsx         # Create/edit tenant
│   │   │
│   │   ├── hooks/
│   │   │   ├── useEntity.ts           # Generic entity hooks
│   │   │   ├── useList.ts
│   │   │   ├── useGet.ts
│   │   │   ├── useTask.ts
│   │   │   └── useOptions.ts
│   │   │
│   │   ├── lib/
│   │   │   └── api.ts                 # API client
│   │   │
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   │
│   ├── tests/
│   │   ├── api.test.ts
│   │   └── components.test.ts
│   │
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── package.json
│   ├── .env.example
│   └── .gitignore
│
├── docs/
│   ├── ARCHITECTURE.md                # Deep dive into TES design
│   ├── API_CONTRACT.md                # Full API specification
│   ├── GETTING_STARTED.md             # This file
│   └── ADDING_NEW_ENTITY.md           # How to extend the system
│
└── .gitignore
```

### Key Files Explained

#### `backend/src/entities/Property.ts`
Domain object for real estate properties. Contains validation rules and business logic.

```typescript
export class Property {
  id: string;
  address: string;
  price: number;
  status: 'available' | 'leased' | 'maintenance';
  
  validate() { /* ... */ }
  approve(approvedBy: string) { /* ... */ }
}
```

#### `backend/src/tasks/index.ts`
All write operations for all entities. Handles save, update, delete, approve, process, etc.

```typescript
export const handleTask = async ({ entity, action, payload }) => {
  const handler = { Property: propertyTasks, ... }[entity]?.[action];
  return handler(payload);
};
```

#### `backend/src/sql/index.ts`
All read operations for all entities. Handles list, get, count, all, options.

```typescript
export const handleQuery = async (operation, { entity, ...params }) => {
  const handler = { Property: propertyQueries, ... }[entity]?.[operation];
  return handler(params);
};
```

#### `backend/src/routes.ts`
The 7 endpoints that comprise the entire API. No additional routes needed.

```typescript
app.post('/task', handleTask);
app.post('/entity', handleEntity);
app.get('/list', handleQuery('list'));
app.get('/get', handleQuery('get'));
app.get('/count', handleQuery('count'));
app.get('/all', handleQuery('all'));
app.get('/options', handleQuery('options'));
```

---

## Running the Application

### Development Mode

**Terminal 1: Backend**
```bash
cd backend
npm run dev
```

**Terminal 2: Frontend**
```bash
cd frontend
npm run dev
```

**Terminal 3: Database** (if using Docker)
```bash
docker-compose up postgres
```

### Production Mode

```bash
# Build backend
cd backend
npm run build
npm start

# Build frontend
cd frontend
npm run build
npm run preview
```

### Using Docker Compose (All Services)

```bash
# Build and start all services
docker-compose up --build

# Stop services
docker-compose down

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres
```

---

## Testing

### Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- entities.test.ts
```

### Frontend Tests

```bash
cd frontend

# Run all tests
npm test

# Run in watch mode
npm test -- --watch

# Run with coverage
npm test -- --coverage
```

### Manual API Testing

#### Using curl

```bash
# List properties
curl "http://localhost:3000/list?entity=Property"

# Get single property
curl "http://localhost:3000/get?entity=Property&id=prop-uuid"

# Create property
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "save",
    "payload": {
      "address": "123 Main St",
      "price": 500000,
      "bedrooms": 3
    }
  }'

# Approve property
curl -X POST http://localhost:3000/task \
  -H "Content-Type: application/json" \
  -d '{
    "entity": "Property",
    "action": "approve",
    "payload": {
      "id": "prop-uuid",
      "approvedBy": "admin"
    }
  }'
```

#### Using Postman

1. Import the collection: `backend/postman-collection.json`
2. Set environment variable: `BASE_URL=http://localhost:3000`
3. Run requests in order

#### Using REST Client (VS Code)

Install the "REST Client" extension and create `requests.http`:

```http
@baseUrl = http://localhost:3000

### List properties
GET {{baseUrl}}/list?entity=Property

### Get single property
GET {{baseUrl}}/get?entity=Property&id=prop-123

### Create property
POST {{baseUrl}}/task
Content-Type: application/json

{
  "entity": "Property",
  "action": "save",
  "payload": {
    "address": "123 Main St",
    "price": 500000
  }
}
```

---

## Environment Variables

### Backend `.env`

```bash
# Server
PORT=3000
NODE_ENV=development

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/tes_demo

# Logging
LOG_LEVEL=debug
```

### Frontend `.env`

```bash
# API
VITE_API_URL=http://localhost:3000
```

---

## Common Tasks

### Add a Database Migration

```bash
cd backend

# Create migration file
touch migrations/004_add_new_table.sql

# Edit the file with SQL
# CREATE TABLE ...

# Run migrations
npm run migrate
```

### Clear Database and Start Fresh

```bash
# Using Docker
docker-compose down -v
docker-compose up -d postgres
npm run migrate

# Using local PostgreSQL
dropdb tes_demo
createdb tes_demo
npm run migrate
```

### Add Sample Data

```bash
cd backend
npm run seed
```

This populates the database with example:
- 5 properties
- 10 tenants
- 5 leases

### Inspect Database

```bash
# Using psql
psql tes_demo

# List tables
\dt

# View data
SELECT * FROM properties;
SELECT * FROM leases;
SELECT * FROM tenants;

# Exit
\q
```

---

## Troubleshooting

### Issue: `connect ECONNREFUSED 127.0.0.1:5432`

**Problem:** PostgreSQL is not running.

**Solution:**
```bash
# Start Docker PostgreSQL
docker-compose up -d postgres

# Or start local PostgreSQL
brew services start postgresql  # macOS
sudo systemctl start postgresql # Linux
```

### Issue: `database "tes_demo" does not exist`

**Problem:** Database hasn't been created.

**Solution:**
```bash
# Create database
createdb tes_demo

# Run migrations
cd backend && npm run migrate
```

### Issue: Port 3000 already in use

**Problem:** Another service is using port 3000.

**Solution:**
```bash
# Change port in backend/.env
PORT=3001

# Or find and kill the process
lsof -i :3000
kill -9 <PID>
```

### Issue: Port 5173 already in use

**Problem:** Another service is using port 5173.

**Solution:**
```bash
# Vite will automatically try the next available port
# Or specify a custom port in vite.config.ts
```

### Issue: Frontend can't reach backend API

**Problem:** API URL is incorrect.

**Solution:**
```bash
# Check frontend/.env
VITE_API_URL=http://localhost:3000

# Check that backend is running
curl http://localhost:3000/options?entity=Property
```

### Issue: Tests failing with `Cannot find module`

**Problem:** Dependencies not installed.

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

---

## Next Steps

1. **Explore the API** — Try all 7 endpoints with curl or Postman
2. **Read ARCHITECTURE.md** — Understand the design principles
3. **Read API_CONTRACT.md** — Learn the endpoint specifications
4. **Add a new entity** — Follow ADDING_NEW_ENTITY.md
5. **Modify the demo** — Customize for your use case

---

## Useful Commands

```bash
# Backend
cd backend
npm install              # Install dependencies
npm run dev             # Start development server
npm run build           # Build TypeScript
npm start               # Run built code
npm test                # Run tests
npm run migrate         # Run database migrations
npm run seed            # Seed sample data

# Frontend
cd frontend
npm install              # Install dependencies
npm run dev             # Start Vite dev server
npm run build           # Build for production
npm run preview         # Preview production build
npm test                # Run tests

# Docker
docker-compose up       # Start all services
docker-compose down     # Stop all services
docker-compose logs -f  # View logs
```

---

## Project Structure Tips

### Adding a New Component (Frontend)

```bash
cd frontend/src/components
touch MyNewComponent.tsx
```

### Adding a New Entity (Backend)

See [ADDING_NEW_ENTITY.md](./ADDING_NEW_ENTITY.md)

### Running Tests in CI/CD

```bash
# Backend
cd backend
npm run lint
npm run test
npm run build

# Frontend
cd frontend
npm run lint
npm run test
npm run build
```

---

## Performance Tips

### Database Queries
- Ensure indexes are created on frequently filtered columns
- Use `EXPLAIN` to analyze slow queries
- Connection pooling is configured in `db.ts`

### Frontend
- Use React.memo for components that don't need frequent re-renders
- Implement lazy loading for list components
- Cache API responses in hooks

### Caching
- SQL handlers can cache read results
- Set appropriate TTL based on data freshness requirements

---

## Resources

- [Node.js Documentation](https://nodejs.org/docs/)
- [Express.js Documentation](https://expressjs.com/)
- [React Documentation](https://react.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)

---

## Getting Help

- Check the [README.md](../README.md) for overview
- Read [ARCHITECTURE.md](./ARCHITECTURE.md) for design decisions
- Review [API_CONTRACT.md](./API_CONTRACT.md) for endpoint specs
- Open an issue on GitHub

---

**Next:** Read [ADDING_NEW_ENTITY.md](./ADDING_NEW_ENTITY.md) to extend the demo with new entities.
