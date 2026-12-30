BEGIN;

-- 1. PROMOTION CAMPAIGNS
CREATE TABLE IF NOT EXISTS promotions (
  id SERIAL PRIMARY KEY,
  name VARCHAR(140) NOT NULL,
  description TEXT,
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value INT NOT NULL CHECK (discount_value > 0),
  target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('sitewide', 'category', 'product')),
  category_id INT REFERENCES categories(id) ON DELETE CASCADE,
  product_id INT REFERENCES products(id) ON DELETE CASCADE,
  max_discount_pkr INT CHECK (max_discount_pkr IS NULL OR max_discount_pkr > 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ends_at TIMESTAMPTZ,
  priority INT NOT NULL DEFAULT 0,
  is_stackable BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (discount_type <> 'percentage' OR discount_value <= 100),
  CHECK (ends_at IS NULL OR ends_at > starts_at),
  CHECK (
    (target_type = 'sitewide' AND category_id IS NULL AND product_id IS NULL)
    OR (target_type = 'category' AND category_id IS NOT NULL AND product_id IS NULL)
    OR (target_type = 'product' AND product_id IS NOT NULL AND category_id IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_promotions_active_schedule ON promotions(is_active, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_promotions_category ON promotions(category_id);
CREATE INDEX IF NOT EXISTS idx_promotions_product ON promotions(product_id);

-- 2. COUPONS
CREATE TABLE IF NOT EXISTS coupons (
  id SERIAL PRIMARY KEY,
  code VARCHAR(60) UNIQUE NOT NULL,
  description VARCHAR(220),
  discount_type VARCHAR(20) NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value INT NOT NULL CHECK (discount_value > 0),
  min_order_pkr INT NOT NULL DEFAULT 0 CHECK (min_order_pkr >= 0),
  max_discount_pkr INT CHECK (max_discount_pkr IS NULL OR max_discount_pkr > 0),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  usage_limit INT CHECK (usage_limit IS NULL OR usage_limit > 0),
  usage_count INT NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  per_customer_limit INT NOT NULL DEFAULT 1 CHECK (per_customer_limit > 0),
  is_stackable BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (discount_type <> 'percentage' OR discount_value <= 100),
  CHECK (expires_at IS NULL OR expires_at > starts_at)
);

CREATE INDEX IF NOT EXISTS idx_coupons_active_expiry ON coupons(is_active, expires_at);

-- 3. COUPON REDEMPTIONS
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  id SERIAL PRIMARY KEY,
  coupon_id INT NOT NULL REFERENCES coupons(id) ON DELETE RESTRICT,
  order_id INT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  customer_email VARCHAR(180),
  customer_phone VARCHAR(30) NOT NULL,
  discount_pkr INT NOT NULL CHECK (discount_pkr >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_customer ON coupon_redemptions(coupon_id, user_id);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_email ON coupon_redemptions(coupon_id, customer_email);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_phone ON coupon_redemptions(coupon_id, customer_phone);

-- 4. SHIPPING SETTINGS
CREATE TABLE IF NOT EXISTS shipping_settings (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  free_shipping_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  free_shipping_threshold_pkr INT NOT NULL DEFAULT 6000 CHECK (free_shipping_threshold_pkr >= 0),
  flat_shipping_fee_pkr INT NOT NULL DEFAULT 250 CHECK (flat_shipping_fee_pkr >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO shipping_settings (id, free_shipping_enabled, free_shipping_threshold_pkr, flat_shipping_fee_pkr)
VALUES (1, TRUE, 6000, 250)
ON CONFLICT (id) DO NOTHING;

-- 5. STOREFRONT PROMOTIONAL CONTENT
CREATE TABLE IF NOT EXISTS storefront_promo_settings (
  id SMALLINT PRIMARY KEY CHECK (id = 1),
  announcement_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  announcement_message VARCHAR(300) NOT NULL DEFAULT 'Free Cash on Delivery shipping across Pakistan on orders PKR 6,000+',
  announcement_starts_at TIMESTAMPTZ,
  announcement_ends_at TIMESTAMPTZ,
  homepage_campaign_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  homepage_campaign_title VARCHAR(180),
  homepage_campaign_message TEXT,
  homepage_campaign_cta_label VARCHAR(60),
  homepage_campaign_cta_url VARCHAR(300),
  homepage_campaign_starts_at TIMESTAMPTZ,
  homepage_campaign_ends_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (announcement_ends_at IS NULL OR announcement_starts_at IS NULL OR announcement_ends_at > announcement_starts_at),
  CHECK (homepage_campaign_ends_at IS NULL OR homepage_campaign_starts_at IS NULL OR homepage_campaign_ends_at > homepage_campaign_starts_at)
);

INSERT INTO storefront_promo_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- 6. ORDER PROMOTION SNAPSHOTS
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS discount_pkr INT NOT NULL DEFAULT 0 CHECK (discount_pkr >= 0),
  ADD COLUMN IF NOT EXISTS promotion_discount_pkr INT NOT NULL DEFAULT 0 CHECK (promotion_discount_pkr >= 0),
  ADD COLUMN IF NOT EXISTS coupon_discount_pkr INT NOT NULL DEFAULT 0 CHECK (coupon_discount_pkr >= 0),
  ADD COLUMN IF NOT EXISTS coupon_code VARCHAR(60),
  ADD COLUMN IF NOT EXISTS applied_promotions JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 7. ORDER ITEM PRICE SNAPSHOTS
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS original_unit_price_pkr INT CHECK (original_unit_price_pkr IS NULL OR original_unit_price_pkr >= 0),
  ADD COLUMN IF NOT EXISTS promotion_discount_pkr INT NOT NULL DEFAULT 0 CHECK (promotion_discount_pkr >= 0);

COMMIT;