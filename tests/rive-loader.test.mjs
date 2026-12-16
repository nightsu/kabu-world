import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { clearRiveCache, loadRiveBuffer, waitForFirstRiveFrame } from '../src/lib/riveLoader';

test('loadRiveBuffer caches fetches per url and returns independent copies', async () => {
  clearRiveCache();
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    return new Response(new Uint8Array([1, 2, 3, 4]));
  };
  const first = await loadRiveBuffer('/stage.riv', fetcher);
  const second = await loadRiveBuffer('/stage.riv', fetcher);
  assert.equal(calls, 1);
  assert.notEqual(first, second);
  assert.deepEqual([...new Uint8Array(second)], [1, 2, 3, 4]);
});

test('loadRiveBuffer evicts failed requests so later retries can succeed', async () => {
  clearRiveCache();
  let attempt = 0;
  const fetcher = async () => {
    attempt += 1;
    if (attempt === 1) return new Response('missing', { status: 404 });
    return new Response(new Uint8Array([9, 8]));
  };
  await assert.rejects(() => loadRiveBuffer('/retry.riv', fetcher), /404/);
  const recovered = await loadRiveBuffer('/retry.riv', fetcher);
  assert.equal(attempt, 2);
  assert.deepEqual([...new Uint8Array(recovered)], [9, 8]);
});

test('waitForFirstRiveFrame draws a frame and waits two animation frames', async () => {
  const events = [];
  const fakeRive = { drawFrame: () => events.push('draw') };
  const fakeRaf = (cb) => {
    events.push('raf');
    queueMicrotask(() => cb(16));
    return 1;
  };
  await waitForFirstRiveFrame(fakeRive, fakeRaf);
  assert.deepEqual(events, ['draw', 'raf', 'raf']);
});

test('waitForFirstRiveFrame resolves strictly after the second animation frame without extra polling', async () => {
  const callbacks = [];
  let resolved = false;
  let drawCount = 0;
  const fakeRive = {
    drawFrame: () => {
      drawCount += 1;
    },
  };
  const manualRaf = (cb) => {
    callbacks.push(cb);
    return callbacks.length;
  };

  const pending = waitForFirstRiveFrame(fakeRive, manualRaf).then(() => {
    resolved = true;
  });

  assert.equal(drawCount, 1);
  assert.equal(callbacks.length, 1);
  assert.equal(resolved, false);

  callbacks[0](16);
  await Promise.resolve();
  assert.equal(callbacks.length, 2);
  assert.equal(resolved, false);

  callbacks[1](32);
  await pending;
  assert.equal(resolved, true);
  assert.equal(callbacks.length, 2);
});
