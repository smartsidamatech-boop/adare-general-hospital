import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';
import { assertAdminResetTarget } from '../src/admin-account.js';

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;

if (process.env.NODE_ENV !== 'production') {
  throw new Error('This script can only run with NODE_ENV=production.');
}
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be supplied by the production environment.');
}
if (process.env.ADMIN_RESET_ONLY !== '1') {
  throw new Error('ADMIN_RESET_ONLY=1 is required; this script never creates accounts.');
}
if (!username || username.length < 2 || username.length > 60) {
  throw new Error('Set ADMIN_USERNAME to a value between 2 and 60 characters.');
}
if (!password || password.length < 10 || password.length > 200) {
  throw new Error('Set ADMIN_PASSWORD to a value between 10 and 200 characters.');
}

const client = await pool.connect();
try {
  await client.query('BEGIN');
  const matches = await client.query(
    `SELECT u.id, r.code AS role_code
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE lower(u.username) = lower($1)
     FOR UPDATE OF u`,
    [username]
  );
  if (matches.rowCount > 1) {
    throw new Error('Multiple accounts match this username; resolve the duplicate first.');
  }

  const existing = matches.rows[0];
  assertAdminResetTarget(existing, true);

  await client.query(
    `UPDATE users
     SET password_hash=$1, is_active=true, must_change_pw=false,
         failed_attempts=0, locked_until=NULL, refresh_token_hash=NULL,
         refresh_expires_at=NULL, deleted_at=NULL, updated_at=now()
     WHERE id=$2`,
    [await bcrypt.hash(password, 11), existing.id]
  );

  await client.query('COMMIT');
  console.log('Existing production super-admin password reset.');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
