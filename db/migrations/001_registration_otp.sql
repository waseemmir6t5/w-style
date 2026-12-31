BEGIN;

-- Existing customers remain verified.
-- No default is retained for future user registrations.
ALTER TABLE users
ADD COLUMN IF NOT EXISTS email_verified_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE users
ALTER COLUMN email_verified_at DROP DEFAULT;

-- Separate temporary storage for unverified registrations.
CREATE TABLE IF NOT EXISTS pending_registrations (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(30),
    password_hash TEXT NOT NULL,
    otp_hash VARCHAR(64) NOT NULL,
    attempts SMALLINT NOT NULL DEFAULT 0
        CHECK (attempts BETWEEN 0 AND 5),
    resend_count SMALLINT NOT NULL DEFAULT 0
        CHECK (resend_count BETWEEN 0 AND 3),
    last_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pending_registrations_expiry
ON pending_registrations (expires_at);

COMMIT;
