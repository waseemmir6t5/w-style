BEGIN;

DO $$
BEGIN
  IF (SELECT COUNT(*) FROM users WHERE role = 'admin') > 1 THEN
    RAISE EXCEPTION
      'Single-owner admin migration requires exactly zero or one admin account; review existing admin users before applying.';
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS users_single_admin_role
  ON users(role)
  WHERE role = 'admin';

COMMIT;
