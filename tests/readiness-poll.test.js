import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const milliseconds = (source, pattern) => {
  const match = source.match(pattern);
  return match ? Number(match[1].replaceAll('_', '')) : Number.NaN;
};

test('readiness poller outlives the API database connect timeout', () => {
  // /api/ready returns 503 only after its `SELECT 1` gives up. When the
  // database host is unreachable, pg bounds that wait with
  // connectionTimeoutMillis. If the poller aborts sooner, it cancels the
  // response it expects and reports TimeoutError instead of the 503.
  const apiConnectTimeout = milliseconds(
    read('server.js'),
    /connectionTimeoutMillis:\s*([\d_]+)/,
  );
  const pollRequestTimeout = milliseconds(
    read('scripts/test-stack.mjs'),
    /REQUEST_TIMEOUT_MS\s*=\s*([\d_]+)/,
  );

  assert.ok(apiConnectTimeout > 0, 'could not read the API DB connect timeout');
  assert.ok(pollRequestTimeout > 0, 'could not read the poll request timeout');
  assert.ok(
    pollRequestTimeout > apiConnectTimeout,
    `readiness poll timeout (${pollRequestTimeout}ms) must exceed the API DB connect timeout (${apiConnectTimeout}ms)`,
  );
});
