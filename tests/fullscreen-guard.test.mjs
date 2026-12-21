import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALLOW_SCROLL_ATTR, installGlobalTouchGuard } from '../src/lib/fullscreenGuard';

function createHarness({ fullscreen = false, webkitFullscreen = false } = {}) {
  const windowListeners = new Map();
  const docListeners = new Map();
  const documentElement = { dataset: {} };

  const doc = {
    fullscreenElement: fullscreen ? documentElement : null,
    webkitFullscreenElement: webkitFullscreen ? documentElement : null,
    documentElement,
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    emit(type) {
      for (const fn of docListeners.get(type) ?? []) fn();
    },
  };

  const win = {
    document: doc,
    addEventListener(type, fn, options) {
      if (!windowListeners.has(type)) windowListeners.set(type, []);
      windowListeners.get(type).push({ fn, options });
    },
    removeEventListener(type, fn) {
      const list = windowListeners.get(type) ?? [];
      windowListeners.set(
        type,
        list.filter((entry) => entry.fn !== fn),
      );
    },
    dispatch(type, event) {
      for (const { fn } of windowListeners.get(type) ?? []) {
        fn(event);
      }
      return event;
    },
    getRegistrations(type) {
      return windowListeners.get(type) ?? [];
    },
  };

  return { win, doc, documentElement };
}

function makeTouchEvent({ y = 100, touchesCount = 1, cancelable = true, scrollHost = null } = {}) {
  let prevented = false;
  const touches = Array.from({ length: touchesCount }, (_, idx) => ({
    clientX: 200,
    clientY: y + idx * 10,
  }));
  return {
    cancelable,
    touches,
    target: {
      closest(selector) {
        if (selector === `[${ALLOW_SCROLL_ATTR}]`) return scrollHost;
        return null;
      },
    },
    preventDefault() {
      prevented = true;
    },
    get defaultPrevented() {
      return prevented;
    },
  };
}

test('installGlobalTouchGuard registers capture-phase non-passive touchmove and never blocks touchstart', () => {
  const { win } = createHarness({ fullscreen: true });
  const teardown = installGlobalTouchGuard(win);

  const moveRegs = win.getRegistrations('touchmove');
  assert.equal(moveRegs.length, 1);
  assert.equal(moveRegs[0].options.capture, true);
  assert.equal(moveRegs[0].options.passive, false);

  const startEvent = makeTouchEvent({ y: 120 });
  win.dispatch('touchstart', startEvent);
  assert.equal(
    startEvent.defaultPrevented,
    false,
    'touchstart must not be prevented so native tap/click synthesis works on buttons',
  );

  const downwardDrag = makeTouchEvent({ y: 180 });
  win.dispatch('touchmove', downwardDrag);
  assert.equal(downwardDrag.defaultPrevented, true);

  teardown();
  assert.equal(win.getRegistrations('touchmove').length, 0);
});

test('in fullscreen (standard or webkit), downward drags are blocked even inside data-allow-scroll containers', () => {
  const { win, doc, documentElement } = createHarness({ webkitFullscreen: true });
  const teardown = installGlobalTouchGuard(win);

  assert.equal(documentElement.dataset.fullscreen, 'true');

  const scrollHost = { scrollTop: 120, scrollHeight: 900, clientHeight: 400 };
  win.dispatch('touchstart', makeTouchEvent({ y: 100, scrollHost }));
  const move = makeTouchEvent({ y: 160, scrollHost });
  win.dispatch('touchmove', move);
  assert.equal(
    move.defaultPrevented,
    true,
    'Fullscreen mode must block all downward pans regardless of inner scroll containers',
  );

  doc.webkitFullscreenElement = null;
  doc.emit('webkitfullscreenchange');
  assert.equal(documentElement.dataset.fullscreen, undefined);

  teardown();
});

test('outside fullscreen, data-allow-scroll allows mid-scroll pans but blocks overscroll rubber-banding at top/bottom', () => {
  const { win } = createHarness({ fullscreen: false });
  const teardown = installGlobalTouchGuard(win);

  // 1. Non-scrollable stage element: always prevented
  win.dispatch('touchstart', makeTouchEvent({ y: 100, scrollHost: null }));
  const stageMove = makeTouchEvent({ y: 150, scrollHost: null });
  win.dispatch('touchmove', stageMove);
  assert.equal(stageMove.defaultPrevented, true);

  // 2. Opted-in container whose content fits on iPad without overflow: prevented
  const fittingHost = { scrollTop: 0, scrollHeight: 768, clientHeight: 768 };
  win.dispatch('touchstart', makeTouchEvent({ y: 100, scrollHost: fittingHost }));
  const fittingMove = makeTouchEvent({ y: 150, scrollHost: fittingHost });
  win.dispatch('touchmove', fittingMove);
  assert.equal(fittingMove.defaultPrevented, true);

  // 3. Overflowing phone container at scrollTop=0: pulling DOWN is blocked, pushing UP (scrolling down) is allowed
  const phoneHost = { scrollTop: 0, scrollHeight: 900, clientHeight: 600 };
  win.dispatch('touchstart', makeTouchEvent({ y: 200, scrollHost: phoneHost }));
  const pullDownAtTop = makeTouchEvent({ y: 240, scrollHost: phoneHost });
  win.dispatch('touchmove', pullDownAtTop);
  assert.equal(pullDownAtTop.defaultPrevented, true);

  const scrollDownContent = makeTouchEvent({ y: 160, scrollHost: phoneHost });
  win.dispatch('touchmove', scrollDownContent);
  assert.equal(scrollDownContent.defaultPrevented, false);

  teardown();
});

test('global CSS enforces universal touch-action: none without unscoped pan/manipulation leaks', () => {
  const rootDir = process.cwd();
  const stylesCss = readFileSync(join(rootDir, 'src/styles.css'), 'utf8');
  const plushCss = readFileSync(join(rootDir, 'src/plush.css'), 'utf8');
  const robotCss = readFileSync(join(rootDir, 'src/robot.css'), 'utf8');

  assert.match(stylesCss, /\*\s*\{[^}]*touch-action:\s*none;/s);
  assert.match(
    stylesCss,
    /html\[data-fullscreen='true'\]\s*\*\s*\{[^}]*touch-action:\s*none\s*!important;/s,
  );

  for (const [name, content] of [
    ['styles.css', stylesCss],
    ['plush.css', plushCss],
    ['robot.css', robotCss],
  ]) {
    const stripped = content.replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = [...stripped.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    for (const [, rawSelector, body] of blocks) {
      const selector = rawSelector.trim();
      for (const [, rawValue] of body.matchAll(/touch-action\s*:\s*([^;]+);/g)) {
        const value = rawValue.replace(/!important/g, '').trim();
        if (value === 'none') continue;
        assert.match(
          selector,
          /not\(\[data-fullscreen='true'\]\)\s+\[data-allow-scroll\]/,
          `Unscoped non-none touch-action "${value}" in ${name} on "${selector}" risks iPad fullscreen swipe-exit`,
        );
      }
    }
  }
});
