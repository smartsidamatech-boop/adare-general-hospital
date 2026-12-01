import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPasswordResetToken,
  hashPasswordResetToken,
  createPasswordResetUrl,
} from '../src/password-reset.js';

test('password reset tokens are random and stored as one-way hashes', () => {
  const token = createPasswordResetToken();
  const hash = hashPasswordResetToken(token);

  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(token, hash);
  assert.notEqual(createPasswordResetToken(), token);
});

test('password reset URL keeps the token in the URL fragment', () => {
  const token = createPasswordResetToken();
  const url = new URL(createPasswordResetUrl(token, 'https://adaregeneralhospital.com'));

  assert.equal(url.pathname, '/staff/reset-password');
  assert.equal(url.search, '');
  assert.equal(new URLSearchParams(url.hash.slice(1)).get('token'), token);
});

test('password reset URL rejects insecure non-local origins', () => {
  assert.throws(
    () => createPasswordResetUrl(createPasswordResetToken(), 'http://adaregeneralhospital.com'),
    /HTTPS/
  );
});
