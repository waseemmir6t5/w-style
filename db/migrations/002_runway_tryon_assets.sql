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
