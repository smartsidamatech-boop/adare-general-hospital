import { pool } from '../src/db.js';
import { resetExistingSuperAdminPassword } from '../src/admin-reset.js';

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

try {
  await resetExistingSuperAdminPassword({ username, password });
  console.log('Existing production super-admin password reset.');
} finally {
  await pool.end();
}
