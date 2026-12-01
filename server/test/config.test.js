import test from 'node:test';
import assert from 'node:assert/strict';
import { config, validateConfig } from '../src/config.js';

function withConfig(values, callback) {
  const previous = { ...config };
  Object.assign(config, values);
  try {
    callback();
  } finally {
    Object.assign(config, previous);
  }
}

test('rejects missing server credentials', () => {
  withConfig({
    databaseUrl: '',
    jwtSecret: '',
    refreshSecret: '',
  }, () => {
    assert.throws(
      validateConfig,
      /DATABASE_URL, JWT_SECRET, REFRESH_TOKEN_SECRET/,
    );
  });
});

test('rejects placeholder and short token secrets', () => {
  withConfig({
    databaseUrl: 'postgres://user:password@localhost/database',
    jwtSecret: 'CHANGE-ME-64-RANDOM-CHARS',
    refreshSecret: 'too-short',
  }, () => {
    assert.throws(
      validateConfig,
      /JWT_SECRET, REFRESH_TOKEN_SECRET/,
    );
  });
});

test('accepts configured database URL and long token secrets', () => {
  withConfig({
    databaseUrl: 'postgres://user:password@localhost/database',
    jwtSecret: 'a'.repeat(64),
    refreshSecret: 'b'.repeat(64),
  }, () => assert.doesNotThrow(validateConfig));
});

test('accepts a safe managed database schema and rejects invalid identifiers', () => {
  withConfig({
    databaseUrl: 'postgres://user:password@localhost/database',
    databaseSchema: 'adare_app',
    jwtSecret: 'a'.repeat(64),
    refreshSecret: 'b'.repeat(64),
  }, () => assert.doesNotThrow(validateConfig));

  withConfig({
    databaseSchema: 'adare_app; DROP SCHEMA public',
  }, () => assert.throws(validateConfig, /DATABASE_SCHEMA must be a lowercase PostgreSQL identifier/));
});
