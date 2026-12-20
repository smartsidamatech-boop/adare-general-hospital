import bcrypt from 'bcryptjs';
import { config } from './config.js';
import { pool } from './db.js';
import { assertAdminResetTarget } from './admin-account.js';

export async function resetExistingSuperAdminPassword({ username, password }) {
  if (config.env !== 'production' || !process.env.DATABASE_URL) {
    throw new Error('Production NODE_ENV and DATABASE_URL are required for an admin password reset.');
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query('BEGIN');
    transactionStarted = true;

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
    transactionStarted = false;
  } catch (error) {
    if (transactionStarted) await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
