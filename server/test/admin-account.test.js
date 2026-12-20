import test from 'node:test';
import assert from 'node:assert/strict';
import { assertAdminResetTarget, getStartupAdminResetConfig } from '../src/admin-account.js';

test('reset-only refuses to create a missing admin account', () => {
  assert.throws(() => assertAdminResetTarget(undefined, true), /refusing to create one/);
});

test('reset-only permits an existing super-admin account', () => {
  assert.doesNotThrow(() => assertAdminResetTarget({ role_code: 'super_admin' }, true));
});

test('rejects resetting an account without the super-admin role', () => {
  assert.throws(() => assertAdminResetTarget({ role_code: 'hospital_admin' }, true), /non-super-admin/);
});

test('startup reset is disabled unless explicitly enabled', () => {
  assert.equal(getStartupAdminResetConfig({}), null);
});

test('startup reset rejects an invalid enable flag', () => {
  assert.throws(
    () => getStartupAdminResetConfig({ ADMIN_RESET_ON_START: 'true' }),
    /must be set to 1/
  );
});

test('startup reset requires production, explicit reset-only mode, database URL, and valid credentials', () => {
  assert.throws(
    () => getStartupAdminResetConfig({ ADMIN_RESET_ON_START: '1' }),
    /only available in production/
  );
  assert.throws(
    () => getStartupAdminResetConfig({
      ADMIN_RESET_ON_START: '1',
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://production',
      ADMIN_USERNAME: 'admin_daniel',
      ADMIN_PASSWORD: 'a-valid-long-password',
    }),
    /ADMIN_RESET_ONLY=1/
  );
  assert.throws(
    () => getStartupAdminResetConfig({
      ADMIN_RESET_ON_START: '1',
      NODE_ENV: 'production',
      ADMIN_RESET_ONLY: '1',
      ADMIN_USERNAME: 'admin_daniel',
      ADMIN_PASSWORD: 'a-valid-long-password',
    }),
    /DATABASE_URL/
  );
});

test('startup reset accepts an explicitly configured existing-admin target', () => {
  assert.deepEqual(
    getStartupAdminResetConfig({
      ADMIN_RESET_ON_START: '1',
      ADMIN_RESET_ONLY: '1',
      NODE_ENV: 'production',
      DATABASE_URL: 'postgres://production',
      ADMIN_USERNAME: 'admin_daniel',
      ADMIN_PASSWORD: 'a-valid-long-password',
    }),
    { username: 'admin_daniel', password: 'a-valid-long-password' }
  );
});
