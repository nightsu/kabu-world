import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {}),
});
const base = process.env.BASE_URL || 'http://127.0.0.1:4174';
const output = process.env.ARTIFACT_DIR || 'test-results';
await mkdir(output, { recursive: true });
const failures = [];

function boxesOverlap(a, b) {
  return !(
    a.x + a.width <= b.x + 1 ||
    b.x + b.width <= a.x + 1 ||
    a.y + a.height <= b.y + 1 ||
    b.y + b.height <= a.y + 1
  );
}

async function assertSingleScreen(page) {
  const fit = await page.evaluate(
    () =>
      document.documentElement.scrollWidth <= innerWidth + 1 &&
      document.documentElement.scrollHeight <= innerHeight + 1,
  );
  assert.equal(fit, true, 'Music world fits single screen without horizontal or vertical overflow');
}

const VIEWPORTS = [
  { name: '1440x1100', width: 1440, height: 1100, mobile: false },
  { name: '1280x720', width: 1280, height: 720, mobile: false },
  { name: '768x1024', width: 768, height: 1024, mobile: true },
  { name: '390x844', width: 390, height: 844, mobile: true },
  { name: '320x740', width: 320, height: 740, mobile: true },
  { name: '844x390', width: 844, height: 390, mobile: true },
];

try {
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile,
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => failures.push(`[${vp.name}] ${error.message}`));

    await page.goto(base);
    await page.getByRole('heading', { name: /扫地机器人.*野餐.*电子琴/ }).waitFor();
    await assertSingleScreen(page);

    // 1. Verify Home screen has 3 non-overlapping, non-collapsed world cards
    const cards = await page.locator('.home-choice-grid .world-choice-card').all();
    assert.equal(cards.length, 3, `[${vp.name}] HomeWorld shows 3 world cards`);
    const cardBoxes = [];
    for (const card of cards) {
      const box = await card.boundingBox();
      assert.ok(
        box && box.width > 40 && box.height > 90,
        `[${vp.name}] Card has non-collapsed bounds (${box?.height}px)`,
      );
      for (const prev of cardBoxes) {
        assert.equal(
          boxesOverlap(prev, box),
          false,
          `[${vp.name}] Home world cards do not overlap`,
        );
      }
      cardBoxes.push(box);
    }

    // Enter Music World
    await page.getByRole('button', { name: '去弹小电子琴' }).click();
    await page.locator('[data-piano-keyboard]').waitFor();
    await assertSingleScreen(page);

    // 2. Verify 18 keys (11 white + 7 black), jianpu marks on white keys, touch-action: none, non-overlapping black keys
    const keyStats = await page.evaluate(() => {
      const kb = document.querySelector('[data-piano-keyboard]');
      const white = [...document.querySelectorAll('[data-key-type="white"]')];
      const black = [...document.querySelectorAll('[data-key-type="black"]')];
      const keyMarks = white.map(
        (el) => el.querySelector('[data-key-mark]')?.textContent?.trim() || '',
      );
      const touchAction = kb ? getComputedStyle(kb).touchAction : '';
      const kbRect = kb.getBoundingClientRect();
      const blackRects = black.map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      });
      return {
        whiteCount: white.length,
        blackCount: black.length,
        keyMarks,
        touchAction,
        kbRect: { x: kbRect.x, y: kbRect.y, width: kbRect.width, height: kbRect.height },
        blackRects,
      };
    });

    assert.equal(keyStats.whiteCount, 11, `[${vp.name}] 11 white keys`);
    assert.equal(keyStats.blackCount, 7, `[${vp.name}] 7 black keys`);
    assert.deepEqual(
      keyStats.keyMarks,
      ['5', '6', '7', '1', '2', '3', '4', '5', '6', '7', '1'],
      `[${vp.name}] White keys show Jianpu degree marks in single-note mode`,
    );
    assert.equal(keyStats.touchAction, 'none', `[${vp.name}] Keyboard touch-action is none`);
    assert.ok(
      keyStats.kbRect.x >= -1 &&
        keyStats.kbRect.x + keyStats.kbRect.width <= vp.width + 1 &&
        keyStats.kbRect.y + keyStats.kbRect.height <= vp.height + 1,
      `[${vp.name}] Keyboard stays within viewport bounds`,
    );
    for (let i = 0; i < keyStats.blackRects.length - 1; i++) {
      assert.equal(
        boxesOverlap(keyStats.blackRects[i], keyStats.blackRects[i + 1]),
        false,
        `[${vp.name}] Black keys ${i} and ${i + 1} do not overlap`,
      );
    }

    // Also verify zero visible text in the top pictorial dock (no landscape hint text!)
    const dockText = await page.locator('.music-dock').innerText();
    assert.equal(dockText.trim(), '', `[${vp.name}] Zero visible text in music dock`);

    // 3. Single tap + Left-to-right glissando sweep (triggers >= 8 keys, spawns trail, zero stuck keys after release)
    const kbBox = await page.locator('[data-piano-keyboard]').boundingBox();
    assert.ok(kbBox);
    const sweepY = kbBox.y + kbBox.height * 0.78;
    const seenKeys = new Set();

    await page.mouse.move(kbBox.x + 10, sweepY);
    await page.mouse.down();
    const steps = 24;
    for (let s = 0; s <= steps; s++) {
      const x = kbBox.x + 10 + ((kbBox.width - 20) * s) / steps;
      await page.mouse.move(x, sweepY);
      const activeNow = await page.evaluate(() =>
        [...document.querySelectorAll('[data-key-id][data-active="true"]')].map((el) =>
          el.getAttribute('data-key-id'),
        ),
      );
      for (const k of activeNow) seenKeys.add(k);
    }
    await page.mouse.up();
    assert.ok(
      seenKeys.size >= 8,
      `[${vp.name}] Glissando sweep triggered ${seenKeys.size} keys (expected >= 8)`,
    );
    const stuckAfterSweep = await page.locator('[data-key-id][data-active="true"]').count();
    assert.equal(stuckAfterSweep, 0, `[${vp.name}] Zero stuck keys after glissando release`);

    // 4. Desktop keyboard chord test on desktop viewport
    if (!vp.mobile) {
      await page.keyboard.down('f'); // C4
      await page.keyboard.down('h'); // E4
      const activeChord = await page.evaluate(() =>
        [...document.querySelectorAll('[data-key-id][data-active="true"]')].map((el) =>
          el.getAttribute('data-key-id'),
        ),
      );
      assert.deepEqual(activeChord.sort(), ['C4', 'E4'], `[${vp.name}] Desktop chord C4+E4`);
      await page.keyboard.up('f');
      await page.keyboard.up('h');
      assert.equal(await page.locator('[data-key-id][data-active="true"]').count(), 0);
    }

    // 5. Guided song mode: select Ode to Joy, verify target key E4, wrong key does not penalize, right key advances
    await page.locator('[data-song-btn="ode"]').click();
    assert.equal(
      await page.locator('[data-key-id="E4"]').getAttribute('data-target'),
      'true',
      `[${vp.name}] Ode to Joy highlights first target key E4`,
    );

    // Press wrong key G3 -> target remains E4 (zero punishment)
    const g3Box = await page.locator('[data-key-id="G3"]').boundingBox();
    await page.mouse.click(g3Box.x + g3Box.width / 2, g3Box.y + g3Box.height * 0.8);
    assert.equal(
      await page.locator('[data-key-id="E4"]').getAttribute('data-target'),
      'true',
      `[${vp.name}] Wrong key keeps E4 highlighted without penalty`,
    );

    // Press target E4 twice -> advances to F4
    const e4Box = await page.locator('[data-key-id="E4"]').boundingBox();
    await page.mouse.click(e4Box.x + e4Box.width / 2, e4Box.y + e4Box.height * 0.8);
    await page.mouse.click(e4Box.x + e4Box.width / 2, e4Box.y + e4Box.height * 0.8);
    assert.equal(
      await page.locator('[data-key-id="F4"]').getAttribute('data-target'),
      'true',
      `[${vp.name}] Guided waiting mode advances to F4 after pressing E4 twice`,
    );

    // 6. Timbre switching + Chord mode + Demo playback & key interrupt
    for (const timbre of ['violin', 'guitar', 'ukulele', 'piano']) {
      await page.locator(`[data-timbre-btn="${timbre}"]`).click();
      assert.equal(
        await page.locator(`[data-timbre-btn="${timbre}"]`).getAttribute('aria-pressed'),
        'true',
      );
    }

    await page.locator('[data-demo-btn]').click();
    assert.equal(await page.locator('[data-demo-btn]').getAttribute('aria-pressed'), 'true');
    // Interrupt demo by pressing a key
    await page.mouse.click(g3Box.x + g3Box.width / 2, g3Box.y + g3Box.height * 0.8);
    assert.equal(
      await page.locator('[data-demo-btn]').getAttribute('aria-pressed'),
      'false',
      `[${vp.name}] Pressing a key interrupts demo cleanly`,
    );

    // Toggle drum accompaniment on + chord mode on WHILE Ode to Joy is selected -> stays compatible on chord track (first chord C4)
    await page.locator('[data-drum-btn]').click();
    assert.equal(
      await page.locator('[data-drum-btn]').getAttribute('aria-pressed'),
      'true',
      `[${vp.name}] Drum accompaniment button toggles on`,
    );
    await assertSingleScreen(page);
    if (vp.name !== '844x390') {
      assert.equal(
        await page.locator('[data-stage-drum-kit]').count(),
        1,
        `[${vp.name}] Stage mini drum kit appears in front of Bear when drum mode is active`,
      );
    }

    await page.locator('[data-chord-btn]').click();
    assert.equal(await page.locator('[data-chord-btn]').getAttribute('aria-pressed'), 'true');
    assert.equal(
      await page.locator('[data-key-id="C4"]').getAttribute('data-target'),
      'true',
      `[${vp.name}] Chord mode + selected song stays compatible and highlights first chord root C4`,
    );
    const c4Box = await page.locator('[data-key-id="C4"]').boundingBox();
    await page.mouse.move(c4Box.x + c4Box.width / 2, c4Box.y + c4Box.height * 0.8);
    await page.mouse.down();
    assert.equal(
      await page.locator('[data-key-id="C4"]').getAttribute('data-active'),
      'true',
      `[${vp.name}] Chord mode activates pressed root key C4`,
    );
    assert.equal(
      await page.locator('[data-key-id="E4"]').getAttribute('data-active'),
      'false',
      `[${vp.name}] Unpressed chord tone E4 does not light up in chord mode`,
    );
    await page.mouse.up();
    // After pressing C4, Ode to Joy chord track advances to G3
    assert.equal(
      await page.locator('[data-key-id="G3"]').getAttribute('data-target'),
      'true',
      `[${vp.name}] Guided chord track advances from C4 to G3`,
    );
    await page.locator('[data-chord-btn]').click();
    assert.equal(await page.locator('[data-chord-btn]').getAttribute('aria-pressed'), 'false');
    await page.locator('[data-drum-btn]').click();
    assert.equal(await page.locator('[data-drum-btn]').getAttribute('aria-pressed'), 'false');

    // Capture screenshots for key viewports
    if (['1280x720', '390x844', '844x390'].includes(vp.name)) {
      await page.screenshot({
        path: join(output, `music-${vp.name}.png`),
        fullPage: false,
      });
    }

    await context.close();
    console.log(`PASS music world e2e (${vp.name})`);
  }

  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
