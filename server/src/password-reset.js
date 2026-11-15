import { createHash, randomBytes } from 'node:crypto';

export function createPasswordResetToken() {
  return randomBytes(32).toString('base64url');
}

export function hashPasswordResetToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

export function createPasswordResetUrl(token, baseUrl) {
  const base = new URL(baseUrl);
  const isLocalHttp = base.protocol === 'http:' && base.hostname === 'localhost';
  if ((base.protocol !== 'https:' && !isLocalHttp) || base.username || base.password) {
    throw new Error('Password reset URLs must use HTTPS outside localhost and must not contain credentials.');
  }
  const url = new URL('/staff/reset-password', base);
  url.hash = new URLSearchParams({ token }).toString();
  return url.toString();
}
