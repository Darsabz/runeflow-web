'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { submitInquiry } = require('../contact-delivery.js');

function clock() {
  let now = 0;
  let id = 0;
  const pending = new Map();
  return {
    setTimer(fn, delay) { const handle = ++id; pending.set(handle, { fn, at: now + delay }); return handle; },
    clearTimer(handle) { pending.delete(handle); },
    async advance(ms) {
      const target = now + ms;
      for (;;) {
        const next = [...pending].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        now = next[1].at;
        pending.delete(next[0]);
        next[1].fn();
        await Promise.resolve();
        await Promise.resolve();
      }
      now = target;
      await Promise.resolve();
      await Promise.resolve();
    },
    get remaining() { return pending.size; }
  };
}

const payload = Object.freeze({ name: 'RuneFlow test', email: 'test@example.com', message: 'Local test only' });
function response(body, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}
async function run(fetchImpl) {
  const time = clock();
  let calls = 0;
  let request;
  const result = await submitInquiry(payload, {
    ...time,
    fetchImpl: async (...args) => { calls++; request = args; return fetchImpl(...args); }
  });
  assert.equal(calls, 1, 'a submission must never be automatically retried');
  assert.equal(time.remaining, 0, 'completion clears the slow and timeout timers');
  assert.equal(typeof result.reason, 'string');
  return { result, request };
}

for (const success of [true, 'true', ' TRUE ', 'TrUe']) {
  test(`accepts explicit success ${JSON.stringify(success)}`, async () => {
    const { result, request: [url, options] } = await run(async () => response({ success }));
    assert.equal(result.state, 'confirmed');
    assert.equal(url, 'https://formsubmit.co/ajax/founder@runeflow.ai');
    assert.equal(options.method, 'POST');
    assert.match(options.headers['Content-Type'] || options.headers['content-type'], /application\/json/);
    const sent = JSON.parse(options.body);
    for (const [key, value] of Object.entries(payload)) assert.equal(sent[key], value);
    assert.ok(options.signal instanceof AbortSignal);
  });
}

for (const success of [false, 'false', ' FALSE ']) {
  test(`explicit provider rejection ${JSON.stringify(success)} is rejected`, async () => {
    const { result } = await run(async () => response({ success, message: 'Unable to submit' }));
    assert.equal(result.state, 'rejected');
  });
}

for (const body of [null, {}, { message: 'Unknown response' }, { success: 1 }, { success: 'maybe' }]) {
  test(`unknown JSON response ${JSON.stringify(body)} stays unconfirmed`, async () => {
    const { result } = await run(async () => response(body));
    assert.equal(result.state, 'unconfirmed');
  });
}

test('non-JSON response cannot be reported as confirmed delivery', async () => {
  const { result } = await run(async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected HTML'); } }));
  assert.equal(result.state, 'unconfirmed');
});

for (const status of [400, 403, 422, 429]) {
  test(`HTTP ${status} is a rejected request`, async () => {
    const { result } = await run(async () => response({ success: true }, status));
    assert.equal(result.state, 'rejected');
  });
}

for (const status of [500, 502, 503]) {
  test(`HTTP ${status} does not imply email was not delivered`, async () => {
    const { result } = await run(async () => response({ success: true }, status));
    assert.equal(result.state, 'unconfirmed');
  });
}

test('network failure stays unconfirmed and does not retry', async () => {
  const { result } = await run(async () => { throw new TypeError('Failed to fetch'); });
  assert.equal(result.state, 'unconfirmed');
});

test('a 25-second provider response confirms successfully after one slow notification', async () => {
  const time = clock();
  let calls = 0;
  let slow = 0;
  let signal;
  const pending = submitInquiry(payload, {
    ...time,
    onSlow: () => { slow++; },
    fetchImpl: (_url, options) => {
      calls++;
      signal = options.signal;
      return new Promise(resolve => time.setTimer(() => resolve(response({ success: 'true' })), 25000));
    }
  });
  await time.advance(9999);
  assert.equal(slow, 0);
  await time.advance(1);
  assert.equal(slow, 1);
  await time.advance(10000);
  assert.equal(signal.aborted, false, 'the former 20-second cutoff must not abort the request');
  await time.advance(5000);
  const result = await pending;
  assert.equal(result.state, 'confirmed');
  assert.equal(calls, 1);
  assert.equal(slow, 1);
  assert.equal(time.remaining, 0);
  await time.advance(90000);
  assert.equal(signal.aborted, false, 'the completed request timeout was cleared');
});

test('a stalled request aborts at 90 seconds as unconfirmed, without retrying', async () => {
  const time = clock();
  let calls = 0;
  let slow = 0;
  let signal;
  const pending = submitInquiry(payload, {
    ...time,
    onSlow: () => { slow++; },
    fetchImpl: (_url, options) => {
      calls++;
      signal = options.signal;
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => { const error = new Error('Aborted'); error.name = 'AbortError'; reject(error); }, { once: true });
      });
    }
  });
  await time.advance(89999);
  assert.equal(slow, 1);
  assert.equal(signal.aborted, false);
  await time.advance(1);
  const result = await pending;
  assert.equal(signal.aborted, true);
  assert.equal(result.state, 'unconfirmed');
  assert.equal(calls, 1);
  assert.equal(time.remaining, 0);
});
