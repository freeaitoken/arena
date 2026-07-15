BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE TYPE user_role AS ENUM ('customer', 'support', 'catalogue_manager', 'fulfilment', 'admin', 'super_admin');
CREATE TYPE product_state AS ENUM ('draft', 'scheduled', 'active', 'archived');
CREATE TYPE stock_mode AS ENUM ('in_stock', 'low_stock', 'out_of_stock', 'backorder', 'preorder');
CREATE TYPE order_state AS ENUM ('new', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned', 'refunded');
CREATE TYPE payment_state AS ENUM ('pending', 'authorised', 'paid', 'failed', 'refunded', 'cod');

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email citext UNIQUE NOT NULL,
  password_hash text,
  name varchar(120) NOT NULL,
  phone varchar(24),
  role user_role NOT NULL DEFAULT 'customer',
  email_verified_at timestamptz,
  failed_login_attempts smallint NOT NULL DEFAULT 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX users_role_idx ON users(role);

CREATE TABLE auth_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind varchar(30) NOT NULL CHECK (kind IN ('refresh','verify_email','reset_password')),
  token_hash text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  ip inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_tokens_user_kind_idx ON auth_tokens(user_id, kind);

CREATE TABLE addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label varchar(60) NOT NULL, recipient varchar(120) NOT NULL, line1 varchar(180) NOT NULL, line2 varchar(180),
  city varchar(100) NOT NULL, state varchar(100) NOT NULL, postal_code varchar(16) NOT NULL, country char(2) NOT NULL DEFAULT 'IN',
  phone varchar(24) NOT NULL, is_default boolean NOT NULL DEFAULT false, validation_data jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(100) NOT NULL, slug varchar(120) UNIQUE NOT NULL, sort_order integer NOT NULL DEFAULT 0);
CREATE TABLE collections (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name varchar(100) NOT NULL, slug varchar(120) UNIQUE NOT NULL, description text, hero_asset jsonb, published boolean NOT NULL DEFAULT false);
CREATE TABLE products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id uuid REFERENCES categories(id), name varchar(160) NOT NULL,
  slug varchar(180) UNIQUE NOT NULL, subtitle varchar(240), description text NOT NULL, benefit text,
  state product_state NOT NULL DEFAULT 'draft', launch_at timestamptz, price_paise integer NOT NULL CHECK (price_paise >= 0),
  compare_at_paise integer CHECK (compare_at_paise >= price_paise), currency char(3) NOT NULL DEFAULT 'INR', sku varchar(64) UNIQUE NOT NULL,
  size varchar(40), stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0), reserved_stock integer NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
  low_stock_threshold integer NOT NULL DEFAULT 10, stock_mode stock_mode NOT NULL DEFAULT 'in_stock', allow_backorder boolean NOT NULL DEFAULT false,
  ingredients jsonb NOT NULL DEFAULT '[]', benefits jsonb NOT NULL DEFAULT '[]', usage jsonb NOT NULL DEFAULT '[]', specifications jsonb NOT NULL DEFAULT '{}',
  media jsonb NOT NULL DEFAULT '[]', seo jsonb NOT NULL DEFAULT '{}', rating numeric(2,1) NOT NULL DEFAULT 0, review_count integer NOT NULL DEFAULT 0,
  version integer NOT NULL DEFAULT 1, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), archived_at timestamptz
);
CREATE INDEX products_state_launch_idx ON products(state, launch_at);
CREATE INDEX products_category_idx ON products(category_id);
CREATE TABLE product_collections (product_id uuid REFERENCES products(id) ON DELETE CASCADE, collection_id uuid REFERENCES collections(id) ON DELETE CASCADE, sort_order integer DEFAULT 0, PRIMARY KEY(product_id, collection_id));

CREATE TABLE wishlists (user_id uuid REFERENCES users(id) ON DELETE CASCADE, product_id uuid REFERENCES products(id) ON DELETE CASCADE, created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id, product_id));
CREATE TABLE carts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE, coupon_code varchar(50), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE cart_items (cart_id uuid REFERENCES carts(id) ON DELETE CASCADE, product_id uuid REFERENCES products(id), quantity integer NOT NULL CHECK(quantity > 0), gift_wrap boolean NOT NULL DEFAULT false, saved_for_later boolean NOT NULL DEFAULT false, PRIMARY KEY(cart_id, product_id));

CREATE TABLE coupons (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), code citext UNIQUE NOT NULL, type varchar(20) NOT NULL, value integer NOT NULL, minimum_paise integer DEFAULT 0, starts_at timestamptz NOT NULL, ends_at timestamptz NOT NULL, usage_limit integer, used_count integer NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true);
CREATE SEQUENCE order_number_seq START 240001;
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_number varchar(24) UNIQUE NOT NULL DEFAULT ('RR-' || nextval('order_number_seq')),
  user_id uuid NOT NULL REFERENCES users(id), status order_state NOT NULL DEFAULT 'new', payment_status payment_state NOT NULL DEFAULT 'pending',
  payment_provider varchar(30), payment_reference varchar(120), subtotal_paise integer NOT NULL, discount_paise integer NOT NULL DEFAULT 0,
  tax_paise integer NOT NULL, shipping_paise integer NOT NULL DEFAULT 0, total_paise integer NOT NULL,
  shipping_address jsonb NOT NULL, billing_address jsonb, shipping_option jsonb NOT NULL, delivery_note text, gift jsonb,
  tracking_number varchar(100), tracking_url text, carrier varchar(80), cancellable_until timestamptz, cancelled_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX orders_user_created_idx ON orders(user_id, created_at DESC);
CREATE INDEX orders_status_created_idx ON orders(status, created_at DESC);
CREATE TABLE order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id), sku varchar(64) NOT NULL, name varchar(160) NOT NULL, image_url text,
  unit_price_paise integer NOT NULL, quantity integer NOT NULL CHECK(quantity > 0), tax_paise integer NOT NULL, total_paise integer NOT NULL
);
CREATE TABLE order_events (id bigserial PRIMARY KEY, order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE, status order_state NOT NULL, note text, actor_id uuid REFERENCES users(id), customer_visible boolean DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());

CREATE TABLE reviews (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES products(id), user_id uuid NOT NULL REFERENCES users(id), order_item_id uuid REFERENCES order_items(id), rating smallint NOT NULL CHECK(rating BETWEEN 1 AND 5), title varchar(160), body text, status varchar(20) DEFAULT 'pending', verified boolean DEFAULT false, created_at timestamptz DEFAULT now());
CREATE TABLE notifications (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES users(id) ON DELETE CASCADE, role_target user_role, kind varchar(60) NOT NULL, title varchar(160) NOT NULL, body text NOT NULL, data jsonb NOT NULL DEFAULT '{}', read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX notifications_user_unread_idx ON notifications(user_id, read_at, created_at DESC);

CREATE TABLE cms_entries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), key varchar(160) UNIQUE NOT NULL, type varchar(50) NOT NULL, title varchar(180), content jsonb NOT NULL DEFAULT '{}', state product_state NOT NULL DEFAULT 'draft', publish_at timestamptz, version integer NOT NULL DEFAULT 1, updated_by uuid REFERENCES users(id), updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE audit_logs (id bigserial PRIMARY KEY, actor_id uuid REFERENCES users(id), action varchar(100) NOT NULL, entity_type varchar(60) NOT NULL, entity_id text, before_data jsonb, after_data jsonb, ip inet, user_agent text, request_id uuid, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type, entity_id, created_at DESC);
CREATE INDEX audit_logs_actor_idx ON audit_logs(actor_id, created_at DESC);

COMMIT;
