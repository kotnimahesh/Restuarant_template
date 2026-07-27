# Beulah Restaurant Platform — Production PostgreSQL Schema and REST API Design

## 1) ER Diagram

```mermaid
erDiagram
    TENANTS ||--o{ USERS : owns
    TENANTS ||--o{ ROLES : defines
    TENANTS ||--o{ PERMISSIONS : defines
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : assigned_to
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned_to
    TENANTS ||--o{ RESTAURANTS : operates
    RESTAURANTS ||--o{ CATEGORIES : contains
    RESTAURANTS ||--o{ MENU_ITEMS : offers
    CATEGORIES ||--o{ MENU_ITEMS : groups
    MENU_ITEMS ||--|| INVENTORY : tracked_by
    USERS ||--o{ ADDRESSES : saves
    RESTAURANTS ||--o{ ADDRESSES : located_at
    USERS ||--o{ ORDERS : places
    RESTAURANTS ||--o{ ORDERS : serves
    ADDRESSES ||--o{ ORDERS : delivers_to
    COUPONS ||--o{ ORDERS : applied_to
    ORDERS ||--o{ ORDER_ITEMS : contains
    MENU_ITEMS ||--o{ ORDER_ITEMS : sold_as
    ORDERS ||--o{ PAYMENTS : has
    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : performs
    TENANTS ||--o{ AUDIT_LOGS : scopes
```

---

## 2) Database Design Overview

This design uses PostgreSQL with UUID primary keys, soft deletes, audit logging, and tenant isolation for multi-tenant readiness.

### Core principles
- UUID-based primary keys for distributed-safe identity.
- Soft deletion using `deleted_at` and partial indexes.
- Tenant isolation via `tenant_id` on all tenant-scoped tables.
- Row-level security (RLS) recommended for strict isolation.
- Audit trail on all write operations.
- Optimized for restaurant ordering flows, admin analytics, kitchen operations, and payments.

---

## 3) Table Definitions

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE SCHEMA IF NOT EXISTS beulah;

CREATE TYPE beulah.order_status AS ENUM (
  'pending',
  'confirmed',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'refunded'
);

CREATE TYPE beulah.payment_status AS ENUM (
  'pending',
  'authorized',
  'captured',
  'failed',
  'refunded',
  'partially_refunded'
);

CREATE TYPE beulah.payment_method AS ENUM (
  'card',
  'upi',
  'wallet',
  'cash_on_delivery',
  'bank_transfer'
);

CREATE TYPE beulah.delivery_type AS ENUM ('delivery', 'pickup');
CREATE TYPE beulah.notification_channel AS ENUM ('in_app', 'email', 'sms', 'push');
CREATE TYPE beulah.entity_action AS ENUM ('create', 'update', 'delete', 'soft_delete');

CREATE TABLE beulah.tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  plan VARCHAR(50) NOT NULL DEFAULT 'basic',
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE beulah.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(32),
  password_hash VARCHAR(255) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  email_verified_at TIMESTAMPTZ NULL,
  last_login_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, email)
);

CREATE TABLE beulah.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL,
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, slug)
);

CREATE TABLE beulah.permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  code VARCHAR(100) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, code)
);

CREATE TABLE beulah.role_permissions (
  role_id UUID NOT NULL REFERENCES beulah.roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES beulah.permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE beulah.user_roles (
  user_id UUID NOT NULL REFERENCES beulah.users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES beulah.roles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE beulah.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  cuisine_type VARCHAR(100),
  status VARCHAR(30) NOT NULL DEFAULT 'active',
  delivery_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  minimum_order_cents INTEGER NOT NULL DEFAULT 0 CHECK (minimum_order_cents >= 0),
  prep_time_minutes INTEGER NOT NULL DEFAULT 25 CHECK (prep_time_minutes > 0),
  rating NUMERIC(2,1) DEFAULT 0.0 CHECK (rating >= 0 AND rating <= 5),
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, slug)
);

CREATE TABLE beulah.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  restaurant_id UUID NOT NULL REFERENCES beulah.restaurants(id) ON DELETE CASCADE,
  parent_category_id UUID REFERENCES beulah.categories(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(150) NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, restaurant_id, slug)
);

CREATE TABLE beulah.menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  restaurant_id UUID NOT NULL REFERENCES beulah.restaurants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES beulah.categories(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  prep_time_minutes INTEGER NOT NULL DEFAULT 10 CHECK (prep_time_minutes > 0),
  calories INTEGER,
  allergens TEXT[],
  tags TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, restaurant_id, slug)
);

CREATE TABLE beulah.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  restaurant_id UUID NOT NULL REFERENCES beulah.restaurants(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL UNIQUE REFERENCES beulah.menu_items(id) ON DELETE CASCADE,
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  reorder_level INTEGER NOT NULL DEFAULT 5 CHECK (reorder_level >= 0),
  unit VARCHAR(50) DEFAULT 'unit',
  last_restocked_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE beulah.addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  user_id UUID REFERENCES beulah.users(id) ON DELETE CASCADE,
  restaurant_id UUID REFERENCES beulah.restaurants(id) ON DELETE CASCADE,
  label VARCHAR(100) NOT NULL,
  line1 VARCHAR(255) NOT NULL,
  line2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  state VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'IN',
  latitude NUMERIC(9,6),
  longitude NUMERIC(9,6),
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  CHECK (user_id IS NOT NULL OR restaurant_id IS NOT NULL)
);

CREATE TABLE beulah.coupons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  restaurant_id UUID REFERENCES beulah.restaurants(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL,
  description TEXT,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  min_order_value_cents INTEGER NOT NULL DEFAULT 0 CHECK (min_order_value_cents >= 0),
  max_discount_cents INTEGER,
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  usage_limit INTEGER,
  used_count INTEGER NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL,
  UNIQUE (tenant_id, code)
);

CREATE TABLE beulah.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES beulah.users(id) ON DELETE RESTRICT,
  restaurant_id UUID NOT NULL REFERENCES beulah.restaurants(id) ON DELETE RESTRICT,
  address_id UUID REFERENCES beulah.addresses(id) ON DELETE SET NULL,
  coupon_id UUID REFERENCES beulah.coupons(id) ON DELETE SET NULL,
  status beulah.order_status NOT NULL DEFAULT 'pending',
  payment_status beulah.payment_status NOT NULL DEFAULT 'pending',
  delivery_type beulah.delivery_type NOT NULL DEFAULT 'delivery',
  notes TEXT,
  subtotal_cents INTEGER NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  discount_cents INTEGER NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  tax_cents INTEGER NOT NULL DEFAULT 0 CHECK (tax_cents >= 0),
  delivery_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  service_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (service_fee_cents >= 0),
  total_cents INTEGER NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  placed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  accepted_at TIMESTAMPTZ NULL,
  ready_at TIMESTAMPTZ NULL,
  delivered_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE beulah.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL REFERENCES beulah.orders(id) ON DELETE CASCADE,
  menu_item_id UUID NOT NULL REFERENCES beulah.menu_items(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
  special_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE beulah.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL REFERENCES beulah.orders(id) ON DELETE CASCADE,
  provider VARCHAR(100) NOT NULL,
  provider_reference VARCHAR(255),
  method beulah.payment_method NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  status beulah.payment_status NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ NULL,
  failure_reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE beulah.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES beulah.users(id) ON DELETE CASCADE,
  type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  body TEXT NOT NULL,
  channel beulah.notification_channel NOT NULL DEFAULT 'in_app',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  entity_type VARCHAR(100),
  entity_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ NULL
);

CREATE TABLE beulah.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES beulah.tenants(id) ON DELETE RESTRICT,
  user_id UUID REFERENCES beulah.users(id) ON DELETE SET NULL,
  action beulah.entity_action NOT NULL,
  entity_type VARCHAR(100) NOT NULL,
  entity_id UUID NOT NULL,
  before_state JSONB,
  after_state JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 4) Relationships

### Core relationships
- A tenant owns many users, roles, permissions, restaurants, orders, payments, and audit logs.
- A user can have many roles and can place many orders.
- A role grants many permissions.
- A restaurant has many categories, menu items, inventory rows, and orders.
- A menu item belongs to one category and has one inventory record.
- An order contains many order items and can have many payments.
- An address can belong to a user or a restaurant, and an order is delivered to one address.
- A coupon can be applied to multiple orders.
- Notifications are user-scoped and can reference an entity such as an order or payment.

---

## 5) Foreign Keys

| Child table | Foreign key | Parent | Behavior |
|---|---|---|---|
| users.tenant_id | tenant_id | tenants.id | RESTRICT |
| roles.tenant_id | tenant_id | tenants.id | RESTRICT |
| permissions.tenant_id | tenant_id | tenants.id | RESTRICT |
| role_permissions.role_id | role_id | roles.id | CASCADE |
| role_permissions.permission_id | permission_id | permissions.id | CASCADE |
| user_roles.user_id | user_id | users.id | CASCADE |
| user_roles.role_id | role_id | roles.id | CASCADE |
| restaurants.tenant_id | tenant_id | tenants.id | RESTRICT |
| categories.restaurant_id | restaurant_id | restaurants.id | CASCADE |
| menu_items.restaurant_id | restaurant_id | restaurants.id | CASCADE |
| inventory.menu_item_id | menu_item_id | menu_items.id | CASCADE |
| orders.user_id | user_id | users.id | RESTRICT |
| orders.restaurant_id | restaurant_id | restaurants.id | RESTRICT |
| orders.address_id | address_id | addresses.id | SET NULL |
| orders.coupon_id | coupon_id | coupons.id | SET NULL |
| order_items.order_id | order_id | orders.id | CASCADE |
| payments.order_id | order_id | orders.id | CASCADE |
| notifications.user_id | user_id | users.id | CASCADE |
| audit_logs.user_id | user_id | users.id | SET NULL |

---

## 6) Constraints

### Recommended constraints
- `price_cents > 0`
- `quantity > 0`
- `stock_quantity >= 0`
- `reorder_level >= 0`
- `rating BETWEEN 0 AND 5`
- `discount_value > 0`
- `expires_at > starts_at`
- `CHECK (user_id IS NOT NULL OR restaurant_id IS NOT NULL)` for addresses
- `CHECK (discount_type IN ('percent', 'fixed'))`
- `CHECK (status IN (...))` via enum types

### Additional business constraints
- A coupon cannot be redeemed past `expires_at`.
- Only active restaurants can receive new orders.
- Inventory stock must not go below zero on order placement.
- Refunds must not exceed the captured payment amount.

---

## 7) Index Strategy

### Primary indexes
```sql
CREATE INDEX idx_users_tenant_active ON beulah.users (tenant_id, is_active, created_at DESC);
CREATE INDEX idx_roles_tenant_slug ON beulah.roles (tenant_id, slug);
CREATE INDEX idx_restaurants_tenant_status ON beulah.restaurants (tenant_id, status, is_open);
CREATE INDEX idx_categories_restaurant ON beulah.categories (restaurant_id, sort_order);
CREATE INDEX idx_menu_items_restaurant_available ON beulah.menu_items (restaurant_id, is_available, category_id);
CREATE INDEX idx_inventory_low_stock ON beulah.inventory (restaurant_id, stock_quantity, reorder_level);
CREATE INDEX idx_orders_tenant_status ON beulah.orders (tenant_id, status, placed_at DESC);
CREATE INDEX idx_orders_user ON beulah.orders (user_id, placed_at DESC);
CREATE INDEX idx_order_items_order ON beulah.order_items (order_id);
CREATE INDEX idx_payments_order ON beulah.payments (order_id, status);
CREATE INDEX idx_notifications_user_unread ON beulah.notifications (user_id, is_read, created_at DESC);
CREATE INDEX idx_audit_logs_entity ON beulah.audit_logs (tenant_id, entity_type, entity_id, created_at DESC);
```

### Search and analytics indexes
```sql
CREATE INDEX idx_menu_items_search ON beulah.menu_items USING GIN (to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '')));
CREATE INDEX idx_menu_items_name_trgm ON beulah.menu_items USING GIN (name gin_trgm_ops);
CREATE INDEX idx_orders_date_range ON beulah.orders (tenant_id, placed_at DESC);
```

---

## 8) UUID-Based Primary Keys

All primary keys use UUIDs generated with `gen_random_uuid()`.

```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```

### Why this is preferred
- Safe for distributed services and multi-region deployments.
- Avoids collision risks during replication or import/export.
- Supports external IDs and event sourcing without exposing sequential IDs.

---

## 9) Soft Delete Strategy

### Pattern
Every tenant-scoped table includes:
- `deleted_at TIMESTAMPTZ NULL`
- optional `deleted_by UUID`

### Logic
- Insert: `deleted_at = NULL`
- Delete: set `deleted_at = NOW()` instead of removing the row
- Reads: always filter `WHERE deleted_at IS NULL`
- Restore: set `deleted_at = NULL`

### Partial indexes
```sql
CREATE INDEX idx_users_active_only ON beulah.users (tenant_id, email) WHERE deleted_at IS NULL;
CREATE INDEX idx_restaurants_live_only ON beulah.restaurants (tenant_id, slug) WHERE deleted_at IS NULL;
CREATE INDEX idx_menu_items_live_only ON beulah.menu_items (restaurant_id, slug) WHERE deleted_at IS NULL;
```

---

## 10) Audit Logging Design

### Audit log table
The `beulah.audit_logs` table stores immutable metadata for every meaningful write action.

### Recommended fields
- `tenant_id`
- `user_id`
- `action` (`create`, `update`, `delete`, `soft_delete`)
- `entity_type`
- `entity_id`
- `before_state`
- `after_state`
- `ip_address`
- `user_agent`
- `created_at`

### Implementation approach
- Capture audits in the application service layer for business-level events.
- Optionally add database triggers for low-level write tracking.
- Keep log payloads compact and structured as JSONB.
- Protect audit logs from mutation through service permissions and database policies.

### Example audit entry
```json
{
  "tenant_id": "0f14...",
  "user_id": "81cc...",
  "action": "update",
  "entity_type": "orders",
  "entity_id": "0f4d...",
  "before_state": { "status": "pending" },
  "after_state": { "status": "confirmed" }
}
```

---

## 11) Multi-Tenant Ready Design

### Tenant isolation strategy
All tenant-scoped entities include `tenant_id`.

### Recommended controls
- Every API request resolves the tenant from:
  - JWT claim `tenant_id`, or
  - subdomain, or
  - header `X-Tenant-Id`
- Enforce tenant-scoped access with application-level checks and RLS.
- Use separate database roles per tenant only for very high-security deployments.

### RLS example policy
```sql
ALTER TABLE beulah.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY orders_tenant_isolation
ON beulah.orders
FOR ALL
USING (tenant_id = current_setting('app.tenant_id')::uuid);
```

---

## 12) Query Optimization Recommendations

### Use pagination
- Prefer cursor pagination for order feeds and notifications.
- Use `LIMIT/OFFSET` only for small tables.

### Denormalize for analytics
- Maintain summary tables for: daily sales, monthly revenue, top items, order counts.
- Example: `restaurant_analytics_daily` or `order_metrics_daily`.

### Optimize hot paths
- Orders list by `(tenant_id, status, placed_at desc)`
- Menu listing by `(restaurant_id, is_available, category_id)`
- Inventory low stock by `(restaurant_id, stock_quantity, reorder_level)`

### Cache recommendations
- Cache restaurant menu snapshots for 30–60 seconds.
- Cache coupon validation results briefly.
- Cache top-level category lists.

### Avoid N+1 queries
- Use `JOIN` or batch fetch for menu items and inventory.
- Use `SELECT ... FROM ... WHERE id = ANY($1::uuid[])` for bulk operations.

---

# Backend API Design

## 1) REST API Structure

Base URL:
- `/api/v1`

### Versioning
- Use URL versioning: `/api/v1/...`

### Conventions
- Plural resource names: `/restaurants`, `/orders`, `/payments`
- JSON payloads only
- Consistent response envelope
- Pagination via `page`, `limit`, `cursor`
- Filtering via query params

---

## 2) Endpoint List

### Authentication
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/logout`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me`

### Users and roles
- `GET /api/v1/users`
- `GET /api/v1/users/:id`
- `POST /api/v1/users`
- `PATCH /api/v1/users/:id`
- `DELETE /api/v1/users/:id`
- `GET /api/v1/roles`
- `POST /api/v1/roles`
- `PATCH /api/v1/roles/:id`
- `GET /api/v1/permissions`

### Restaurants and menu
- `GET /api/v1/restaurants`
- `GET /api/v1/restaurants/:id`
- `POST /api/v1/restaurants`
- `PATCH /api/v1/restaurants/:id`
- `DELETE /api/v1/restaurants/:id`
- `GET /api/v1/restaurants/:id/categories`
- `POST /api/v1/restaurants/:id/categories`
- `GET /api/v1/restaurants/:id/menu-items`
- `POST /api/v1/restaurants/:id/menu-items`
- `PATCH /api/v1/menu-items/:id`
- `GET /api/v1/restaurants/:id/inventory`
- `PATCH /api/v1/inventory/:id`

### Addresses
- `GET /api/v1/addresses`
- `POST /api/v1/addresses`
- `PATCH /api/v1/addresses/:id`
- `DELETE /api/v1/addresses/:id`

### Coupons
- `GET /api/v1/coupons`
- `POST /api/v1/coupons`
- `PATCH /api/v1/coupons/:id`
- `POST /api/v1/coupons/validate`

### Orders
- `POST /api/v1/orders`
- `GET /api/v1/orders`
- `GET /api/v1/orders/:id`
- `PATCH /api/v1/orders/:id`
- `POST /api/v1/orders/:id/cancel`
- `POST /api/v1/orders/:id/confirm`
- `POST /api/v1/orders/:id/mark-ready`
- `POST /api/v1/orders/:id/mark-delivered`

### Payments
- `GET /api/v1/orders/:id/payments`
- `POST /api/v1/orders/:id/payments`
- `POST /api/v1/payments/webhooks/:provider`
- `POST /api/v1/payments/:id/refund`

### Notifications
- `GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:id/read`
- `DELETE /api/v1/notifications/:id`

### Admin
- `GET /api/v1/admin/analytics/overview`
- `GET /api/v1/admin/orders`
- `GET /api/v1/admin/revenue`
- `GET /api/v1/admin/low-stock`
- `GET /api/v1/admin/customers`

### Kitchen
- `GET /api/v1/kitchen/orders`
- `PATCH /api/v1/kitchen/orders/:id/status`
- `GET /api/v1/kitchen/stock-low`

---

## 3) Request Examples

### Register
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "firstName": "Aarav",
  "lastName": "Sharma",
  "email": "aarav@example.com",
  "password": "StrongPass123!",
  "phone": "+919876543210"
}
```

### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@beulah.com",
  "password": "admin123"
}
```

### Create order
```http
POST /api/v1/orders
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "restaurantId": "b8e3d0a2-4c6c-4d34-9a9d-27a2f4e0be4f",
  "addressId": "a4bf71d7-0fbe-4ae5-b306-081df938b2df",
  "deliveryType": "delivery",
  "couponCode": "WELCOME10",
  "items": [
    { "menuItemId": "56f8b421-18e4-4db4-a62f-ef9b8f1b3b31", "quantity": 2 },
    { "menuItemId": "d0fe3b5d-df32-4f49-b54e-f4f67d3932f4", "quantity": 1 }
  ],
  "notes": "Extra spicy"
}
```

### Update inventory
```http
PATCH /api/v1/inventory/9eb3d56d-3f55-44cb-b2c1-c474f5c59f69
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "stockQuantity": 20,
  "reorderLevel": 5
}
```

---

## 4) Response Examples

### Success response envelope
```json
{
  "success": true,
  "data": {
    "id": "2cb1c275-f8ff-4f5b-b11d-4b3e8b2cf315",
    "status": "pending"
  },
  "meta": {
    "requestId": "req_01HZX3J9K3W8V",
    "timestamp": "2026-06-24T12:00:00Z"
  }
}
```

### Error response envelope
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [
      { "field": "email", "message": "Email is required" }
    ],
    "requestId": "req_01HZX3J9K3W8V"
  }
}
```

### Auth login response
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "a71d0e26-988f-4f73-8cbc-2c0e2648af7d",
      "name": "Admin",
      "role": "admin",
      "tenantId": "f40ab124-2c42-4e49-9a84-b6f524b7e5b1"
    }
  }
}
```

---

## 5) Validation Rules

### Authentication
- Email must be valid and unique per tenant.
- Password minimum length: 8 characters.
- Password must include uppercase, lowercase, number, and special character.

### Restaurants
- Name required, max 255.
- Slug unique per tenant.
- Delivery fee and minimum order must be non-negative.

### Menu items
- Name required.
- Price must be greater than zero.
- Availability defaults to true.
- Category must belong to the same restaurant.

### Orders
- At least one order item required.
- Quantity must be positive.
- Order total must equal sum of line items after discounts and fees.
- A coupon must be valid and applicable.

### Payments
- Amount must be greater than zero.
- Payment method required.
- Payment provider reference must be present for external gateway flows.

### Coupons
- Code required and unique per tenant.
- Expiration must be in the future.
- Discount value must be positive.

---

## 6) Error Handling Standards

### Standard HTTP status codes
- `200 OK` — successful GET/PATCH
- `201 Created` — resource created
- `204 No Content` — successful delete or no body response
- `400 Bad Request` — malformed payload or invalid query
- `401 Unauthorized` — missing or invalid token
- `403 Forbidden` — insufficient permissions
- `404 Not Found` — missing resource
- `409 Conflict` — duplicate or state conflict
- `422 Unprocessable Entity` — validation errors
- `429 Too Many Requests` — rate limit exceeded
- `500 Internal Server Error` — unexpected server failure

### Error code conventions
- `VALIDATION_ERROR`
- `AUTHENTICATION_FAILED`
- `AUTHORIZATION_FAILED`
- `RESOURCE_NOT_FOUND`
- `CONFLICT`
- `PAYMENT_REQUIRED`
- `RATE_LIMITED`
- `INTERNAL_SERVER_ERROR`

### Logging and tracing
- Return `requestId` in every response.
- Log request ID, tenant ID, user ID, and action to observability systems.

---

## 7) Authentication Flow

### Flow
1. Client sends credentials to `/auth/login`.
2. Backend validates user and password hash.
3. Backend issues:
   - access token (short-lived)
   - refresh token (long-lived, rotated)
4. Client sends access token in `Authorization: Bearer <token>`.
5. Backend verifies JWT and resolves tenant and permissions.

### Token claims
```json
{
  "sub": "user-id",
  "tenantId": "tenant-id",
  "roles": ["admin"],
  "permissions": ["orders:create", "orders:read", "payments:read"]
}
```

### Refresh flow
- `POST /auth/refresh`
- Refresh token is single-use and rotated on successful refresh.
- Revoke old tokens on compromise detection.

---

## 8) Authorization Flow

### Recommended model
Use RBAC with permission checks.

### Example permission set
- `users:read`
- `users:write`
- `restaurants:read`
- `restaurants:write`
- `menu_items:read`
- `menu_items:write`
- `orders:read`
- `orders:write`
- `payments:read`
- `payments:write`
- `coupons:read`
- `coupons:write`
- `kitchen:read`
- `kitchen:write`
- `admin:analytics`

### Authorization strategy
- Use role-based checks for broad access.
- Use permission-based checks for fine-grained enforcement.
- Enforce at both route handler and service layer.

---

## 9) Order Workflow APIs

### Create order
`POST /api/v1/orders`

Business logic:
- Validate restaurant availability
- Validate stock availability
- Apply coupon if valid
- Compute totals
- Reserve inventory
- Create order in `pending` state
- Create payment intent if required

### Order state machine
- `pending` -> `confirmed` -> `preparing` -> `ready` -> `out_for_delivery` -> `delivered`
- `pending` -> `cancelled`
- `confirmed` -> `cancelled`

### Order status update API
`PATCH /api/v1/orders/:id`

Allowed transitions:
- Admin: confirm/cancel/refund
- Kitchen: preparing/ready
- Delivery: out_for_delivery/delivered

### Example response
```json
{
  "success": true,
  "data": {
    "id": "a5dc...",
    "status": "confirmed",
    "paymentStatus": "pending",
    "totalCents": 1290
  }
}
```

---

## 10) Payment APIs

### Create payment intent
`POST /api/v1/orders/:id/payments`

Request:
```json
{
  "method": "card",
  "provider": "razorpay"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "pay_123",
    "status": "authorized",
    "amountCents": 1290,
    "provider": "razorpay"
  }
}
```

### Webhook endpoint
`POST /api/v1/payments/webhooks/razorpay`

Responsibilities:
- Verify signature
- Map webhook event to order/payment status
- Update payment and order records
- Emit notification

### Refund API
`POST /api/v1/payments/:id/refund`

Business rules:
- Only captured payments can be refunded
- Refund amount cannot exceed captured amount

---

## 11) Admin APIs

### Analytics overview
`GET /api/v1/admin/analytics/overview`

Response:
```json
{
  "success": true,
  "data": {
    "revenueTodayCents": 125000,
    "revenueThisMonthCents": 4500000,
    "revenueThisYearCents": 34000000,
    "ordersToday": 24,
    "activeOrders": 8,
    "lowStockItems": 5
  }
}
```

### Admin order management
- `GET /api/v1/admin/orders`
- `PATCH /api/v1/admin/orders/:id/status`
- `GET /api/v1/admin/low-stock`
- `GET /api/v1/admin/customers`

### Admin inventory management
- `PATCH /api/v1/inventory/:id`
- `POST /api/v1/restaurants/:id/menu-items`
- `PATCH /api/v1/menu-items/:id`

---

## 12) Kitchen APIs

### Kitchen queue
`GET /api/v1/kitchen/orders`

Filters:
- `status=confirmed,preparing`
- `restaurantId=...`

### Update kitchen status
`PATCH /api/v1/kitchen/orders/:id/status`

Request:
```json
{
  "status": "ready"
}
```

### Low stock view
`GET /api/v1/kitchen/stock-low`

Response:
```json
{
  "success": true,
  "data": [
    {
      "menuItemId": "56f8b421-18e4-4db4-a62f-ef9b8f1b3b31",
      "name": "Paneer Butter Masala",
      "stockQuantity": 2,
      "reorderLevel": 5
    }
  ]
}
```

---

## 13) Recommended API Security Practices

- Use HTTPS everywhere.
- Rotate access and refresh tokens.
- Store passwords as Argon2 or bcrypt hashes.
- Rate-limit login and payment endpoints.
- Validate every input server-side.
- Use idempotency keys for payment and order creation.
- Apply tenant-scoped authorization per request.
- Log suspicious activity and failed login spikes.

---

## 14) Implementation Notes

### Suggested service layers
- `AuthService`
- `UserService`
- `RestaurantService`
- `MenuService`
- `InventoryService`
- `OrderService`
- `PaymentService`
- `CouponService`
- `NotificationService`
- `AdminService`
- `KitchenService`

### Suggested event hooks
- `order.created`
- `order.status.changed`
- `payment.captured`
- `payment.failed`
- `inventory.low.stock`
- `coupon.redeemed`

This design is production-ready for a modern restaurant ordering platform with admin, customer, and kitchen workflows.
