-- TES Demo - Initial Migration
-- Creates the three domain entity tables

CREATE TABLE IF NOT EXISTS tenants (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  phone         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS properties (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  address       TEXT        NOT NULL,
  price         NUMERIC(12, 2) NOT NULL,
  bedrooms      INTEGER,
  bathrooms     INTEGER,
  status        VARCHAR(50) NOT NULL DEFAULT 'available',
  approved_by   TEXT,
  approved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leases (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id   UUID        NOT NULL REFERENCES properties(id) ON DELETE RESTRICT,
  tenant_id     UUID        NOT NULL REFERENCES tenants(id)   ON DELETE RESTRICT,
  start_date    DATE        NOT NULL,
  end_date      DATE        NOT NULL,
  monthly_rent  NUMERIC(12, 2) NOT NULL,
  status        VARCHAR(50) NOT NULL DEFAULT 'pending',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
