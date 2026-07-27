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
CREATE INDEX idx_menu_items_name_trgm ON beulah.menu_items USING GIN (name gin_trgm_ops);
