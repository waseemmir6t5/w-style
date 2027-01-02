ALTER TABLE categories
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_categories_is_active
ON categories (is_active);

CREATE INDEX IF NOT EXISTS idx_products_category_active
ON products (category_id, is_active);
