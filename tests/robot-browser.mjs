import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {}),
});
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const output = process.env.ARTIFACT_DIR || 'test-results';
await mkdir(output, { recursive: true });
const failures = [];

async function assertRegulatoryFooterGuarded(page) {
  const icpLink = page.getByRole('link', { name: /京ICP备/ });
  const policeLink = page.getByRole('link', { name: /京公网安备/ });
  assert.equal(await icpLink.isVisible(), true);
  assert.equal(await policeLink.isVisible(), true);
  assert.equal(await icpLink.getAttribute('data-parent-unlocked'), 'false');
  const popupPromise = page.waitForEvent('popup', { timeout: 350 }).catch(() => null);
  await icpLink.click();
  assert.equal(await popupPromise, null, 'Quick accidental tap on filing link is blocked');
}

function boxesOverlap(a, b) {
  return !(
    a.x + a.width <= b.x + 1 ||
    b.x + b.width <= a.x + 1 ||
    a.y + a.height <= b.y + 1 ||
    b.y + b.height <= a.y + 1
  );
}

async function assertSingleScreen(page, dockSelector) {
  assert.equal(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth + 1 &&
        document.documentElement.scrollHeight <= innerHeight + 1,
    ),
    true,
    'Fits single screen without horizontal or vertical overflow',
  );
  if (dockSelector) {
    const dockBox = await page.locator(dockSelector).boundingBox();
    assert.ok(dockBox, `Expected dock ${dockSelector}`);
    for (const btn of await page.locator('.journey-actions .picture-button:visible').all()) {
      const navBox = await btn.boundingBox();
      if (navBox) {
        assert.equal(
          boxesOverlap(dockBox, navBox),
          false,
          `${dockSelector} stays clear of corner navigation buttons`,
        );
      }
    }
  }
}

try {
  for (const viewport of [
    { width: 1440, height: 1100 },
    { width: 1280, height: 720 },
    { width: 390, height: 844 },
    { width: 320, height: 740 },
    { width: 768, height: 1024 },
  ]) {
    const context = await browser.newContext({
      viewport,
      acceptDownloads: true,
    });
    const page = await context.newPage();
    const webpRequests = [];
    page.on('request', (request) => {
      if (/\.webp(?:\?.*)?$/.test(request.url())) webpRequests.push(request.url());
    });
    page.on('pageerror', (error) => failures.push(error.message));

    await page.addInitScript(() => {
      const play = HTMLMediaElement.prototype.play;
      window.playedAudio = [];
      HTMLMediaElement.prototype.play = function () {
        window.playedAudio.push(this.src);
        return play.call(this);
      };
    });

    await page.goto(base + '/#/robot');
    await page.getByRole('heading', { name: /扫地机器人.*野餐/ }).waitFor();
    await assertSingleScreen(page);

    if (viewport.width === 1280 || viewport.width === 390) {
      await page
        .locator('.home-robot-follower .robot-rive-layer[data-ready="true"] canvas')
        .waitFor({ timeout: 5000 });
      await page
        .locator('.home-robot-actor .robot-rive-layer[data-ready="true"] canvas')
        .waitFor({ timeout: 5000 });
      await page.screenshot({ path: join(output, `home-${viewport.width}.png`), fullPage: true });
    }

    // Verify toddler-safe regulatory footer on Home screen: links remain visible, quick tap does not navigate
    if (viewport.width === 1280) {
      await assertRegulatoryFooterGuarded(page);
    }

    await page.getByRole('button', { name: '去看扫地机器人' }).click();
    await page.getByRole('heading', { name: '工作站出发' }).waitFor();
    assert.equal(
      await page.getByRole('button', { name: '回到卡布的小世界' }).innerText(),
      '',
      'Sub-world Home button is purely pictorial without visible brand text',
    );
    // Wait once for the unified world-level loading curtain to finish pre-warming both models.
    await page.locator('.robot-stage-loading.is-hidden').waitFor({ timeout: 10000 });
    await assertSingleScreen(page, '.robot-setup-dock');

    // Phase 0: Model, light, wake
    const nextBtn = page.getByRole('button', { name: '去坐观光电梯' });
    assert.equal(await nextBtn.isDisabled(), true);
    await page.getByRole('button', { name: '加满水唤醒小普' }).click();
    await page.waitForFunction(() =>
      window.playedAudio.some((src) => src.includes('/robot-wake') && !src.includes('wide')),
    );
    // Cycle cyber-neon chassis light strip color in Phase 0
    assert.equal(
      await page.locator('.robot-light-cycler-btn').getAttribute('data-light-index'),
      '0',
    );
    await page.locator('.robot-light-cycler-btn').click();
    assert.equal(
      await page.locator('.robot-light-cycler-btn').getAttribute('data-light-index'),
      '1',
    );
    await page.getByRole('button', { name: '选择小度' }).click();
    // Switching models must be instant with zero repeated loading curtain.
    assert.equal(
      await page.locator('.robot-stage-loading:not(.is-hidden)').count(),
      0,
      'Switching robot models must not re-show the loading curtain',
    );
    assert.equal(
      await page.locator('.workstation-robot-btn .robot-rive-layer[data-ready="true"]').count(),
      1,
      'Switched model Rive canvas is immediately ready in stage slot',
    );
    // Verify the switched Rive canvas is genuinely past the black Rive splash (not a black box).
    const switchedPastSplash = await page.evaluate(() => {
      const canvas = document.querySelector('.workstation-robot-btn .robot-rive-layer canvas');
      if (!canvas || !canvas.width || !canvas.height) return false;
      const probe = document.createElement('canvas');
      probe.width = 16;
      probe.height = 16;
      const ctx = probe.getContext('2d');
      ctx.drawImage(canvas, 0, 0, 16, 16);
      const { data } = ctx.getImageData(0, 0, 16, 16);
      const px = (x, y) => {
        const i = (y * 16 + x) * 4;
        return [data[i], data[i + 1], data[i + 2], data[i + 3]];
      };
      const corners = [px(1, 1), px(14, 1), px(1, 14), px(14, 14)];
      const isBlackOpaque = ([r, g, b, a]) => a > 220 && r < 18 && g < 18 && b < 18;
      return !corners.every(isBlackOpaque);
    });
    assert.equal(
      switchedPastSplash,
      true,
      'Switched model Rive canvas must already be past the black Rive splash screen',
    );
    await page.getByRole('button', { name: '再和机器人打个招呼' }).click();
    await page.waitForFunction(() =>
      window.playedAudio.some((src) => src.includes('robot-wake-wide')),
    );
    assert.equal(await nextBtn.isDisabled(), false);

    // The single belly red E-stop is the real power switch: slap to rest, slap to wake.
    // (force: the sleeping robot gently breathes, so the hitzone is a moving target)
    await page.getByRole('button', { name: '拍下肚子上的开关' }).click({ force: true });
    assert.equal(await nextBtn.isDisabled(), true);
    await page.getByRole('button', { name: '再拍一下肚子上的开关' }).click({ force: true });
    assert.equal(await nextBtn.isDisabled(), false);

    // Phase 1: Vertical 1F -> 2F Sightseeing Elevator (always starts at 1F)
    await nextBtn.click();
    await page.getByRole('heading', { name: '坐电梯换楼层' }).waitFor();
    await assertSingleScreen(page);
    await page.locator('.elevator-cab[data-cab-floor="1"]').waitFor();
    assert.equal(
      await page.locator('.elevator-robot-actor .robot-rive-layer[data-ready="true"]').count(),
      1,
      'Elevator stage keeps live Rive robot actor mounted via RobotRivePool',
    );
    assert.equal(
      await page.locator('.cab-direction-arrow').count(),
      0,
      'Stationary elevator cab shows no stuck directional arrow',
    );
    assert.equal(
      (await page.locator('.elevator-floor-btn[data-floor-btn="2"]').innerText()).trim(),
      '2',
      '2F elevator call button displays friendly Arabic numeral 2',
    );
    assert.equal(
      (await page.locator('.elevator-floor-btn[data-floor-btn="1"]').innerText()).trim(),
      '1',
      '1F elevator call button displays friendly Arabic numeral 1',
    );
    assert.equal(
      (await page.locator('.cab-floor-num').textContent())?.trim(),
      '1',
      'Cab header displays current floor numeral 1',
    );
    const beforeBoard1fAudio = await page.evaluate(() => window.playedAudio.length);
    await page.getByRole('button', { name: '呼叫一楼电梯进梯' }).click();
    assert.equal(
      await page.evaluate(
        (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-elevator-1f')),
        beforeBoard1fAudio,
      ),
      false,
      'Boarding on 1F must not play the 1F arrival exit voice line',
    );
    const beforeRide2fAudio = await page.evaluate(() => window.playedAudio.length);
    await page.getByRole('button', { name: '呼叫电梯上二楼' }).click();
    await page.locator('.elevator-cab[data-cab-floor="2"]').waitFor({ timeout: 5000 });
    await page.waitForFunction(
      (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-elevator-2f')),
      beforeRide2fAudio,
    );
    assert.equal(
      await page.locator('.cab-direction-arrow').count(),
      0,
      'Arrived 2F elevator cab clears directional arrow',
    );
    if (viewport.width === 1280 || viewport.width === 390) {
      await page.screenshot({
        path: join(output, `robot-elevator-${viewport.width}.png`),
        fullPage: true,
      });
    }

    // Phase 2: Eye-level 2.5D Mall Atrium (body buttons + E-stop + elevator floor switching)
    await page.getByRole('button', { name: '去二楼大厅' }).click();
    await page.getByRole('heading', { name: '二楼大厅巡航' }).waitFor();
    assert.equal(
      await page.locator('.robot-stage-loading:not(.is-hidden)').count(),
      0,
      'Advancing to Atrium stage must not re-show the loading curtain',
    );
    assert.equal(
      await page.locator('.arena-robot-btn .robot-rive-layer[data-ready="true"]').count(),
      1,
      'Atrium stage immediately receives the pre-warmed Rive canvas',
    );

    // Test Red E-Stop slap button pauses & resumes cleaning with matching voice lines
    const beforeEstopCount = await page.evaluate(() => window.playedAudio.length);
    await page.getByRole('button', { name: '拍下肚子上的开关' }).click({ force: true });
    await page
      .locator('.arena-robot-btn[data-robot-mode="paused"][data-estop-pressed="true"]')
      .waitFor();
    await page.waitForFunction(
      (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-power-pause')),
      beforeEstopCount,
    );
    const beforeResumeCount = await page.evaluate(() => window.playedAudio.length);
    await page.getByRole('button', { name: '再拍一下肚子上的开关' }).click({ force: true });
    await page.locator('.arena-robot-btn[data-estop-pressed="false"]').waitFor();
    await page.waitForFunction(
      (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-resume')),
      beforeResumeCount,
    );

    // Test 2F interactive storefronts (Sushi Shop & Toy Block Shop) before riding elevator down to 1F
    if (viewport.width === 1280) {
      const sushiShopBtn = page.getByRole('button', { name: '点寿司店掉下饭团屑' });
      const toyShopBtn = page.getByRole('button', { name: '点玩具店滚出小彩纸' });
      assert.equal(await sushiShopBtn.innerText(), '', '2F Sushi shop hotspot has zero HUD text');
      assert.equal(await toyShopBtn.innerText(), '', '2F Toy shop hotspot has zero HUD text');
      const spotsBefore2f = await page.locator('.arena-dust-spot').count();
      await toyShopBtn.click();
      await page.locator('.shop-mess-puff').waitFor();
      assert.ok(
        (await page.locator('.arena-dust-spot').count()) >= spotsBefore2f,
        '2F Toy shop tap spawns colorful confetti mess on atrium tiles',
      );
    }

    // Test clicking background elevator returns to Phase 1 keeping floor = 2, then down to 1F
    if (viewport.width === 1280) {
      const elevatorHotspotText = (
        await page.locator('.atrium-elevator-hotspot').textContent()
      )?.trim();
      assert.ok(
        elevatorHotspotText && elevatorHotspotText.includes('1'),
        `2F atrium elevator cue displays destination numeral 1 (got ${JSON.stringify(elevatorHotspotText)})`,
      );
      assert.equal(
        /[\u4e00-\u9fff]/.test(elevatorHotspotText ?? ''),
        false,
        'Atrium elevator hotspot has zero Chinese characters',
      );
      const beforeReturnAudio = await page.evaluate(() => window.playedAudio.length);
      await page.getByRole('button', { name: '坐电梯换楼层' }).click();
      await page.getByRole('heading', { name: '坐电梯换楼层' }).waitFor();
      assert.equal(
        await page.evaluate(
          (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-chapter-1')),
          beforeReturnAudio,
        ),
        false,
        'Returning to elevator after riding does not repeat tutorial voice robot-chapter-1',
      );
      await page.locator('.elevator-cab[data-cab-floor="2"]').waitFor();
      const beforeDescendAudio = await page.evaluate(() => window.playedAudio.length);
      await page.getByRole('button', { name: '呼叫一楼电梯进梯' }).click();
      await page.locator('.elevator-cab[data-cab-floor="1"]').waitFor({ timeout: 5000 });
      await page.waitForFunction(
        (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-elevator-1f')),
        beforeDescendAudio,
      );
      await page.getByRole('button', { name: '去一楼大厅' }).click();
      await page.getByRole('heading', { name: '一楼大厅巡航' }).waitFor();
      const elevatorHotspot1fText = (
        await page.locator('.atrium-elevator-hotspot').textContent()
      )?.trim();
      assert.ok(
        elevatorHotspot1fText && elevatorHotspot1fText.includes('2'),
        `1F atrium elevator cue displays destination numeral 2 (got ${JSON.stringify(elevatorHotspot1fText)})`,
      );
      assert.equal(
        /[\u4e00-\u9fff]/.test(elevatorHotspot1fText ?? ''),
        false,
        '1F atrium elevator hotspot has zero Chinese characters',
      );

      // Test 1F interactive storefronts (Bakery & Juice Bar)
      const bakeryBtn = page.getByRole('button', { name: '点面包店掉下面包屑' });
      const juiceBtn = page.getByRole('button', { name: '点饮品店洒出小水滴' });
      assert.equal(await bakeryBtn.innerText(), '', '1F Bakery hotspot has zero HUD text');
      assert.equal(await juiceBtn.innerText(), '', '1F Juice bar hotspot has zero HUD text');
      await bakeryBtn.click();
      await page.locator('.shop-mess-puff').waitFor();
      await juiceBtn.click();
    }
    for (const name of ['绕圈扫', 'S 形扫', '贴近巡航', '来回扫']) {
      await page.locator('.atrium-dock').getByRole('button', { name: '选择巡航路线' }).click();
      const cards = await page.locator('.patrol-cards').boundingBox();
      const dock = await page.locator('.atrium-dock').boundingBox();
      assert.ok(
        cards.y >= 0 &&
          cards.y + cards.height <= dock.y &&
          cards.x >= 0 &&
          cards.x + cards.width <= viewport.width,
      );
      await page.getByRole('button', { name, exact: true }).click();
      await page.locator('.patrol-preview').waitFor();
    }
    // Verify tapping robot face screen triggers winking state in Rive
    await page.locator('.arena-robot-btn .robot-hit-face').click({ force: true });
    await page.locator('.arena-robot-btn[data-winking="true"]').waitFor();
    // Verify cycling cyber-neon light strip in Atrium dock persists from Phase 0 (1 -> 2)
    assert.equal(await page.locator('.atrium-light-btn').getAttribute('data-light-index'), '1');
    await page.locator('.atrium-light-btn').click();
    assert.equal(await page.locator('.atrium-light-btn').getAttribute('data-light-index'), '2');
    await assertSingleScreen(page, '.atrium-dock');

    await page
      .locator('.atrium-follow-btn .robot-rive-layer[data-ready="true"] canvas')
      .waitFor({ timeout: 5000 });
    await page.getByRole('button', { name: '让小朋友一起玩' }).click();
    await page.locator('[data-kid-follower="true"]').waitFor();
    await page
      .locator('[data-kid-follower="true"] .robot-rive-layer[data-ready="true"] canvas')
      .waitFor({ timeout: 5000 });
    const kidCanvasBox = await page
      .locator('[data-kid-follower="true"] .robot-rive-layer canvas')
      .boundingBox();
    assert.ok(
      kidCanvasBox && kidCanvasBox.width > 40 && kidCanvasBox.height > 40,
      'KidRiveActor canvas renders at full non-zero stage dimensions',
    );
    const robotBox = await page.locator('.arena-robot-btn').boundingBox();
    const kidBox = await page.locator('[data-kid-follower="true"]').boundingBox();
    assert.ok(
      robotBox &&
        kidBox &&
        robotBox.width > kidBox.width * 1.15 &&
        kidBox.height > robotBox.height * 0.72,
      `Wide sweeper robot commands wider footprint while 3.5yo toddler stands naturally tall beside it (${JSON.stringify({ robotW: robotBox?.width, robotH: robotBox?.height, kidW: kidBox?.width, kidH: kidBox?.height })})`,
    );
    // Wait a couple of animation frames so MainSM's KidIdleBreathe layer has definitely run,
    // then verify the KidRiveActor canvas paints non-transparent pixels in BOTH upper-head and
    // lower-feet regions (catching any scale clobber that would shrink the kid to the bottom).
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    const kidPaintMetrics = await page.evaluate(() => {
      const canvas = document.querySelector(
        '[data-kid-follower="true"] .robot-rive-layer[data-ready="true"] canvas',
      );
      if (!canvas || !canvas.width || !canvas.height) return null;
      const S = 64;
      const probe = document.createElement('canvas');
      probe.width = S;
      probe.height = S;
      const ctx = probe.getContext('2d');
      ctx.drawImage(canvas, 0, 0, S, S);
      const { data } = ctx.getImageData(0, 0, S, S);
      let minY = S;
      let maxY = -1;
      let headOpaque = 0;
      let feetOpaque = 0;
      for (let y = 0; y < S; y++) {
        for (let x = 0; x < S; x++) {
          const a = data[(y * S + x) * 4 + 3];
          if (a > 40) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (y >= 4 && y <= 24) headOpaque += 1;
            if (y >= 44 && y <= 62) feetOpaque += 1;
          }
        }
      }
      return {
        minY,
        maxY,
        verticalSpanRatio: maxY >= minY ? (maxY - minY + 1) / S : 0,
        headOpaque,
        feetOpaque,
      };
    });
    assert.ok(
      kidPaintMetrics &&
        kidPaintMetrics.headOpaque >= 20 &&
        kidPaintMetrics.feetOpaque >= 12 &&
        kidPaintMetrics.verticalSpanRatio >= 0.68,
      `KidRiveActor must fill both upper-head and lower-feet regions cleanly (got ${JSON.stringify(kidPaintMetrics)})`,
    );

    await page.getByRole('button', { name: '放小心地滑牌让机器人避让' }).click();
    await page
      .locator('.arena-obstacle-sign .robot-rive-layer[data-ready="true"] canvas')
      .waitFor({ timeout: 5000 });
    await page.locator('.arena-robot-btn[data-robot-mode="braking"]').waitFor({ timeout: 8000 });
    assert.equal(
      await page.locator('[data-kid-follower="true"]').getAttribute('data-peeking'),
      'true',
      'Kid follower stops and peeks when robot brakes',
    );
    if (viewport.width === 1280) {
      // Test dragging obstacle (>10px) moves it smoothly without dismissing, and single-click (<10px) dismisses it!
      const signBtn = page.getByRole('button', { name: '请小心地滑牌让路' });
      assert.equal(
        await signBtn.evaluate((el) => getComputedStyle(el).touchAction),
        'none',
        'Mall obstacle disables touch panning for smooth real-time dragging',
      );
      // Drag from upper portion of sign button so trailing kid follower never overlaps pointerdown
      const beforeSignBox = await signBtn.boundingBox();
      const signCx = beforeSignBox.x + beforeSignBox.width * 0.5;
      const signCy = beforeSignBox.y + beforeSignBox.height * 0.28;
      const deltaX = signCx < viewport.width / 2 ? 150 : -150;
      await page.mouse.move(signCx, signCy);
      await page.mouse.down();
      await page.mouse.move(signCx + deltaX, signCy - 24, { steps: 8 });
      await page.mouse.up();
      const afterSignBox = await signBtn.boundingBox();
      assert.ok(
        afterSignBox &&
          Math.hypot(afterSignBox.x - beforeSignBox.x, afterSignBox.y - beforeSignBox.y) > 40,
        `Dragging wet-floor sign moves it across the atrium floor without dismissing it (${JSON.stringify({ before: beforeSignBox, after: afterSignBox })})`,
      );
      await page.waitForTimeout(150);
      await signBtn.click({ position: { x: 20, y: 20 } });
      await page.waitForFunction(
        () => document.querySelectorAll('.arena-obstacle-sign:not(.clearing)').length === 0,
      );

      // Test clicking the follower kid sends them ahead to mischievously block the robot with teasing voice & bubble!
      const beforeKidBlockAudio = await page.evaluate(() => window.playedAudio.length);
      await page.locator('[data-kid-follower="true"]').click({ force: true });
      await page.locator('.arena-obstacle-kid[data-kid-teasing="true"]').waitFor({ timeout: 4000 });
      await page.locator('.arena-kid-bubble').waitFor({ timeout: 4000 });
      await page.waitForFunction(
        (start) => window.playedAudio.slice(start).some((src) => src.includes('robot-kid-block-')),
        beforeKidBlockAudio,
      );
      await page.locator('.arena-robot-btn[data-robot-mode="braking"]').waitFor({ timeout: 8000 });
      // Tap the blocking kid to step aside back behind the robot cleanly
      await page.locator('.arena-obstacle-kid').click({ force: true });
      await page.locator('[data-kid-follower="true"]').waitFor({ timeout: 4000 });
    }
    await page.getByRole('button', { name: '播报请注意避让' }).click();

    if (viewport.width === 1280 || viewport.width === 390) {
      await page.screenshot({
        path: join(output, `robot-atrium-${viewport.width}.png`),
        fullPage: true,
      });
    }

    // Phase 3: Maintenance + Photo Export
    await page.getByRole('button', { name: '返回工作站' }).click();
    await page.getByRole('heading', { name: '回站充电合影' }).waitFor();
    await assertSingleScreen(page, '.maintenance-dock');
    await page
      .locator('.workstation-dock-wrap .robot-rive-layer[data-ready="true"] canvas')
      .waitFor({ timeout: 5000 });
    assert.equal(
      await page.locator('.workstation-robot-parked .robot-rive-layer[data-ready="true"]').count(),
      1,
      'Maintenance stage renders live Rive robot beside live Rive workstation',
    );

    // Test repeatable maintenance interactions via dock & direct station hotspots
    await page.getByRole('button', { name: '排污水倒垃圾', exact: true }).click();
    await page.locator('.workstation-dock-wrap.is-coupled').waitFor();
    await page.getByRole('button', { name: '加满清水', exact: true }).click();
    await page.locator('.workstation-dock-wrap.is-coupled').waitFor();
    await page.getByRole('button', { name: '充电待机', exact: true }).click();
    await page.locator('.workstation-robot-parked[data-docked="true"]').waitFor();
    await page.getByRole('button', { name: '直接点基站加水', exact: true }).click();
    await page.getByRole('button', { name: '直接点基站充电', exact: true }).click();
    await page.locator('.workstation-robot-parked[data-docked="true"]').waitFor();
    await page.waitForTimeout(1800);
    assert.equal(await page.locator('.robot-count-overlay').count(), 0);
    await page.getByRole('button', { name: '拍清洁纪念照' }).click();
    for (const token of ['3', '2', '1']) {
      await page
        .locator(`.robot-count-overlay .camera-countdown-badge[data-countdown-num="${token}"]`, {
          hasText: token,
        })
        .waitFor();
    }
    await page.locator('.robot-count-overlay').getByRole('img', { name: '茄子' }).waitFor();
    await page.getByRole('img', { name: '扫地机器人小度纪念照' }).waitFor({ timeout: 5000 });
    await page.waitForFunction(() =>
      ['photo-count-3', 'photo-count-2', 'photo-count-1', 'photo-cheese'].every((id) =>
        window.playedAudio.some((src) => src.includes(id)),
      ),
    );
    await assertSingleScreen(page);

    if (viewport.width === 1280) {
      await page.getByRole('button', { name: '旋转边刷贴纸' }).click();
      await page.getByRole('button', { name: '奶油星空相纸' }).click();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: '保存纪念照' }).click(),
      ]);
      const exportPath = join(output, `robot-memory-${viewport.width}.png`);
      await download.saveAs(exportPath);
      const pngBytes = await readFile(exportPath);
      assert.equal(pngBytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.ok(pngBytes.length > 10_000, 'Exported robot PNG is rich and non-empty');
      await page.screenshot({
        path: join(output, `robot-photo-${viewport.width}.png`),
        fullPage: true,
      });
    }

    assert.deepEqual(webpRequests, [], 'Robot world uses pure inline SVG without .webp');

    await page.getByRole('button', { name: '回到卡布的小世界' }).click();
    await page.getByRole('heading', { name: /扫地机器人.*野餐/ }).waitFor();

    await page.getByRole('button', { name: '去森林野餐' }).click();
    await page.getByRole('button', { name: '装入苹果' }).click();
    await page.getByRole('button', { name: '出发去森林' }).click();
    await page.getByRole('button', { name: '回到卡布的小世界' }).click();
    // Verify toddler-safe regulatory footer on Home screen: links remain visible, quick tap does not navigate
    if (viewport.width === 1280) {
      await assertRegulatoryFooterGuarded(page);
    }

    await page.getByRole('button', { name: '去看扫地机器人' }).click();
    await page.getByRole('heading', { name: '工作站出发' }).waitFor();
    assert.equal(
      await page.getByRole('button', { name: '回到卡布的小世界' }).innerText(),
      '',
      'Sub-world Home button is purely pictorial without visible brand text',
    );
    assert.equal(await nextBtn.isDisabled(), true);
    await page.getByRole('button', { name: '回到卡布的小世界' }).click();
    await page.getByRole('button', { name: '去森林野餐' }).click();
    await page.getByRole('button', { name: '装入苹果' }).waitFor();

    await context.close();
    console.log(`PASS robot world at ${viewport.width}x${viewport.height}`);
  }

  // Mobile landscape check (844x390)
  const landscapeCtx = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const landscape = await landscapeCtx.newPage();
  landscape.on('pageerror', (error) => failures.push(error.message));
  await landscape.goto(base);
  await landscape.getByRole('heading', { name: /扫地机器人.*野餐/ }).waitFor();
  await assertSingleScreen(landscape);
  await landscape.getByRole('button', { name: '去看扫地机器人' }).tap();
  await landscape.getByRole('heading', { name: '工作站出发' }).waitFor();
  await assertSingleScreen(landscape, '.robot-setup-dock');
  await landscape.getByRole('button', { name: '加满水唤醒小普' }).tap();
  await landscape.getByRole('button', { name: '去坐观光电梯' }).tap();
  await landscape.getByRole('heading', { name: '坐电梯换楼层' }).waitFor();
  await assertSingleScreen(landscape);
  await landscape.getByRole('button', { name: '去一楼大厅' }).tap();
  await landscape.getByRole('heading', { name: '一楼大厅巡航' }).waitFor();
  await assertSingleScreen(landscape, '.atrium-dock');
  await landscape.screenshot({
    path: join(output, 'robot-atrium-landscape-844.png'),
    fullPage: true,
  });
  await landscapeCtx.close();
  console.log('PASS robot world mobile landscape at 844x390');

  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
