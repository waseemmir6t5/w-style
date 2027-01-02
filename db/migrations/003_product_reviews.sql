BEGIN;

CREATE TABLE IF NOT EXISTS product_reviews (
  id SERIAL PRIMARY KEY,
  product_id INT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id INT REFERENCES users(id) ON DELETE SET NULL,
  order_id INT REFERENCES orders(id) ON DELETE SET NULL,
  author_name VARCHAR(140) NOT NULL,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title VARCHAR(120),
  body TEXT NOT NULL CHECK (length(trim(body)) BETWEEN 15 AND 2000),
  status VARCHAR(16) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'published', 'hidden')),
  admin_reply VARCHAR(1000),
  reviewed_by INT REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_reviews_user_product
  ON product_reviews(user_id, product_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_product_reviews_public
  ON product_reviews(product_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_reviews_admin_queue
  ON product_reviews(status, created_at DESC);

CREATE TABLE IF NOT EXISTS product_review_events (
  id SERIAL PRIMARY KEY,
  review_id INT NOT NULL REFERENCES product_reviews(id) ON DELETE CASCADE,
  actor_user_id INT REFERENCES users(id) ON DELETE SET NULL,
  event_type VARCHAR(16) NOT NULL
    CHECK (event_type IN ('submitted', 'moderated', 'replied')),
  from_status VARCHAR(16)
    CHECK (from_status IS NULL OR from_status IN ('pending', 'published', 'hidden')),
  to_status VARCHAR(16)
    CHECK (to_status IS NULL OR to_status IN ('pending', 'published', 'hidden')),
  note VARCHAR(400),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_review_events_review
  ON product_review_events(review_id, created_at DESC);

COMMIT;
