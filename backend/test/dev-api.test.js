import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkApi } from '../../scripts/dev-api.js';

const base = 'http://localhost:4000/api';
function listener(url, { method, headers: { Origin } }) {
  const headers = {
    'access-control-allow-origin': Origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE',
    'access-control-allow-headers': 'Content-Type, X-CSRF-Token, Authorization',
  };
  if (method === 'OPTIONS') return new Response(null, { status: 204, headers });
  return Response.json(url.endsWith('site-content') ? { content: {} } :
    url.endsWith('hospitality') ? { collections: {} } : { rows: [] }, { headers });
}

test('dev stack checks credentialed requests across all development origins', async () => {
  const origins = new Set();
  await checkApi(base, (url, options) => {
    if (options.method === 'OPTIONS') origins.add(options.headers.Origin);
    return listener(url, options);
  });
  assert.equal(origins.size, 22);
  assert.ok(origins.has('http://127.0.0.1:8090'));
  assert.ok(origins.has('http://localhost:8081'));
});

test('a successful site-content GET alone cannot cause incompatible API reuse', async () => {
  await assert.rejects(checkApi(base, (url, options) =>
    options.headers.Origin === 'http://localhost:8081' && options.method === 'OPTIONS'
      ? new Response(null, { status: 403 }) : listener(url, options)), /preflight failed/);
  await assert.rejects(checkApi(base, (url, options) =>
    url.endsWith('partner-properties') ? new Response(null, { status: 500 }) :
      listener(url, options)), /partner-properties returned HTTP 500/);
});
