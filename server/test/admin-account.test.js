import test from 'node:test';
import assert from 'node:assert/strict';
import { assertAdminResetTarget } from '../src/admin-account.js';

test('reset-only refuses to create a missing admin account', () => {
  assert.throws(() => assertAdminResetTarget(undefined, true), /No existing super-admin account matches/);
});

test('reset-only permits an existing super-admin account', () => {
  assert.doesNotThrow(() => assertAdminResetTarget({ role_code: 'super_admin' }, true));
});

test('rejects resetting an account without the super-admin role', () => {
  assert.throws(() => assertAdminResetTarget({ role_code: 'hospital_admin' }, true), /non-super-admin/);
});
