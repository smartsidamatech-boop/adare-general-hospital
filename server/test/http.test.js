import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../src/http.js';

test('reports PostgreSQL connection exhaustion as a retryable database error', (t) => {
  t.mock.method(console, 'error', () => {});

  const response = {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  const error = Object.assign(new Error('too many clients'), { code: '53300' });
  errorHandler(error, { method: 'GET', path: '/api/test' }, response, () => {});

  assert.equal(response.statusCode, 503);
  assert.equal(response.body.code, 'DATABASE_UNAVAILABLE');
  assert.match(response.body.message, /temporarily unavailable/);
});
