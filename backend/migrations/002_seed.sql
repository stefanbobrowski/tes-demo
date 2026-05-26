-- TES Demo - Seed Data
-- Inserts one example Tenant, Property, and Lease so the UI has something to show.
-- Safe to run multiple times (ON CONFLICT DO NOTHING).

-- Tenant
INSERT INTO tenants (id, name, email, phone)
VALUES (
  'aaaaaaaa-0000-0000-0000-000000000001',
  'Jane Smith',
  'jane.smith@example.com',
  '+1 555 010 0001'
)
ON CONFLICT (id) DO NOTHING;

-- Property
INSERT INTO properties (id, address, price, bedrooms, bathrooms, status)
VALUES (
  'bbbbbbbb-0000-0000-0000-000000000001',
  '742 Evergreen Terrace, Springfield',
  425000,
  3,
  2,
  'available'
)
ON CONFLICT (id) DO NOTHING;

-- Lease  (links the two above)
INSERT INTO leases (id, property_id, tenant_id, start_date, end_date, monthly_rent, status)
VALUES (
  'cccccccc-0000-0000-0000-000000000001',
  'bbbbbbbb-0000-0000-0000-000000000001',
  'aaaaaaaa-0000-0000-0000-000000000001',
  '2026-06-01',
  '2027-05-31',
  2200,
  'pending'
)
ON CONFLICT (id) DO NOTHING;
