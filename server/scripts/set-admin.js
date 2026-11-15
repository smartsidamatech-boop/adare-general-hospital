import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';
import { validateConfig } from '../src/config.js';

const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;

if (!username || username.length < 2 || username.length > 60) {
  throw new Error('Set ADMIN_USERNAME to a value between 2 and 60 characters.');
}
if (!password || password.length < 10 || password.length > 200) {
  throw new Error('Set ADMIN_PASSWORD to a value between 10 and 200 characters.');
}

validateConfig();

const client = await pool.connect();
try {
  await client.query('BEGIN');
  const role = await client.query("SELECT id FROM roles WHERE code='super_admin'");
  if (!role.rowCount) throw new Error('The super_admin role does not exist; run migrations first.');

  const matches = await client.query(
    `SELECT u.id, r.code AS role_code
     FROM users u JOIN roles r ON r.id = u.role_id
     WHERE lower(u.username) = lower($1)
     FOR UPDATE OF u`,
    [username]
  );
  if (matches.rowCount > 1) throw new Error('Multiple accounts match this username; resolve the duplicate first.');

  const existing = matches.rows[0];
  if (existing && existing.role_code !== 'super_admin') {
    throw new Error('That username belongs to a non-super-admin account; choose a different username.');
  }

  const passwordHash = await bcrypt.hash(password, 11);
  if (existing) {
    await client.query(
      `UPDATE users
       SET username=$1, password_hash=$2, is_active=true, must_change_pw=false,
           failed_attempts=0, locked_until=NULL, refresh_token_hash=NULL,
           refresh_expires_at=NULL, deleted_at=NULL, updated_at=now()
       WHERE id=$3`,
      [username, passwordHash, existing.id]
    );
  } else {
    await client.query(
      `INSERT INTO users (username, full_name, password_hash, role_id)
       VALUES ($1, 'Hospital Administrator', $2, $3)`,
      [username, passwordHash, role.rows[0].id]
    );
  }

  await client.query('COMMIT');
  console.log('Super administrator account is ready.');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
