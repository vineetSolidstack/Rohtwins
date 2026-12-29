import { Pool } from "pg";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS user_data (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key text NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);
CREATE TABLE IF NOT EXISTS content (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS auth_attempts (
  email text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS muted_at timestamptz;
CREATE TABLE IF NOT EXISTS chat_messages (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE INDEX IF NOT EXISTS chat_messages_user_at ON chat_messages (user_id, created_at);
CREATE INDEX IF NOT EXISTS auth_attempts_email_at ON auth_attempts (email, at);
`;

// Survive hot reloads in development without opening a new pool each time.
const g = globalThis as unknown as { __rohtwinsPool?: Pool; __rohtwinsSchema?: Promise<void> };

/** Accounts are on only when a database is configured. */
export const hasDb = () => Boolean(process.env.DATABASE_URL);

/** A connected pool with the tables in place. */
export async function db(): Promise<Pool> {
  g.__rohtwinsPool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  g.__rohtwinsSchema ??= g.__rohtwinsPool.query(SCHEMA).then(
    () => undefined,
    (err) => {
      g.__rohtwinsSchema = undefined;
      throw err;
    },
  );
  await g.__rohtwinsSchema;
  return g.__rohtwinsPool;
}
