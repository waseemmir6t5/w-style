CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  slug VARCHAR(80) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  image_url TEXT,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  category_id INT REFERENCES categories(id) ON DELETE SET NULL,
  slug VARCHAR(140) UNIQUE NOT NULL,
  title VARCHAR(180) NOT NULL,
  subtitle VARCHAR(220),
  description TEXT NOT NULL,
  fabric_info VARCHAR(220),
  care_info VARCHAR(220),
  price_pkr INT NOT NULL CHECK (price_pkr > 0),
  compare_at_pkr INT,
  badge VARCHAR(40),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS product_images (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  alt_text VARCHAR(200),
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_variants (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  sku VARCHAR(80) UNIQUE NOT NULL,
  size VARCHAR(30) NOT NULL,
  color VARCHAR(50) NOT NULL,
  color_hex VARCHAR(12) NOT NULL DEFAULT '#18181b',
  stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  UNIQUE (product_id, size, color)
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(40) UNIQUE NOT NULL,
  customer_name VARCHAR(140) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(160),
  city VARCHAR(80) NOT NULL,
  address TEXT NOT NULL,
  notes TEXT,
  subtotal_pkr INT NOT NULL,
  shipping_pkr INT NOT NULL DEFAULT 0,
  total_pkr INT NOT NULL,
  payment_method VARCHAR(30) NOT NULL DEFAULT 'COD',
  payment_status VARCHAR(30) NOT NULL DEFAULT 'due_on_delivery'
    CHECK (payment_status IN ('due_on_delivery', 'awaiting_verification', 'paid', 'rejected', 'cancelled')),
  payment_reference VARCHAR(120),
  payment_account_title_snapshot VARCHAR(160),
  payment_account_identifier_snapshot VARCHAR(160),
  payment_instructions_snapshot VARCHAR(500),
  payment_verified_at TIMESTAMPTZ,
  payment_verified_by INT,
  inventory_released_at TIMESTAMPTZ,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_method_settings (
  method_code VARCHAR(24) PRIMARY KEY
    CHECK (method_code IN ('bank_transfer', 'easypaisa', 'nayapay', 'jazzcash', 'sadapay')),
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  account_title VARCHAR(160) NOT NULL DEFAULT '',
  account_identifier VARCHAR(160) NOT NULL DEFAULT '',
  instructions VARCHAR(500) NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    NOT is_enabled
    OR (length(btrim(account_title)) > 0 AND length(btrim(account_identifier)) > 0)
  )
);

INSERT INTO payment_method_settings (method_code)
VALUES
  ('bank_transfer'),
  ('easypaisa'),
  ('nayapay'),
  ('jazzcash'),
  ('sadapay')
ON CONFLICT (method_code) DO NOTHING;

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  variant_id INT REFERENCES product_variants(id) ON DELETE SET NULL,
  title_snapshot VARCHAR(180) NOT NULL,
  sku_snapshot VARCHAR(80) NOT NULL,
  size_snapshot VARCHAR(30) NOT NULL,
  color_snapshot VARCHAR(50) NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price_pkr INT NOT NULL
);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id SERIAL PRIMARY KEY,
  email VARCHAR(180) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS runway_assets (
  id SERIAL PRIMARY KEY,
  asset_kind VARCHAR(20) NOT NULL
    CHECK (asset_kind IN ('avatar', 'animation', 'garment', 'accessory')),
  gender VARCHAR(10) NOT NULL
    CHECK (gender IN ('male', 'female')),
  size_profile VARCHAR(30) NOT NULL
    CHECK (size_profile IN ('Baby Small', 'Small', 'Medium', 'Large', 'XL', 'XXL')),
  product_variant_id INT REFERENCES product_variants(id) ON DELETE CASCADE,
  asset_url TEXT NOT NULL,
  public_id VARCHAR(255) UNIQUE NOT NULL,
  preview_image_url TEXT,
  preview_image_public_id VARCHAR(255) UNIQUE,
  original_file_name VARCHAR(180) NOT NULL,
  rights_confirmed BOOLEAN NOT NULL CHECK (rights_confirmed = TRUE),
  fit_review_confirmed BOOLEAN NOT NULL CHECK (fit_review_confirmed = TRUE),
  fit_review_reference VARCHAR(240) NOT NULL CHECK (length(trim(fit_review_reference)) >= 3),
  display_name VARCHAR(120) NOT NULL CHECK (length(trim(display_name)) >= 2),
  description VARCHAR(1000) NOT NULL DEFAULT '',
  measurement_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  animation_names TEXT[] NOT NULL DEFAULT '{}',
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (asset_kind IN ('avatar', 'animation') AND product_variant_id IS NULL)
    OR
    (asset_kind IN ('garment', 'accessory') AND product_variant_id IS NOT NULL)
  ),
  CHECK (
    (preview_image_url IS NULL AND preview_image_public_id IS NULL)
    OR (preview_image_url IS NOT NULL AND preview_image_public_id IS NOT NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_runway_active_avatar_profile
  ON runway_assets (gender, size_profile)
  WHERE asset_kind = 'avatar' AND is_active = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_runway_active_variant_asset
  ON runway_assets (asset_kind, gender, product_variant_id, size_profile)
  WHERE asset_kind IN ('garment', 'accessory') AND is_active = TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_runway_active_animation
  ON runway_assets (gender, size_profile, display_name)
  WHERE asset_kind = 'animation' AND is_active = TRUE;

CREATE INDEX IF NOT EXISTS idx_runway_assets_public_lookup
  ON runway_assets (is_active, asset_kind, gender, size_profile, product_variant_id);

CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
