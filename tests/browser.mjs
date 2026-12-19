import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_CHANNEL ? { channel: process.env.BROWSER_CHANNEL } : {}),
});
const base = process.env.BASE_URL || 'http://127.0.0.1:5173';
const picnicUrl = `${base.replace(/\/$/, '')}/#/picnic`;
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
async function assertOneScreen(page) {
  await page.waitForFunction(() => {
    const stage = document.querySelector('.play-stage');
    return stage && getComputedStyle(stage).opacity === '1';
  });
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1),
    true,
    'The game fits one screen without vertical scrolling',
  );
  assert.equal(
    await page.locator('.blanket-options').count(),
    0,
    'No blanket controls during the picnic',
  );
  const vp = page.viewportSize();
  const navBoxes = [];
  for (const btn of await page.locator('.journey-actions .picture-button:visible').all()) {
    const navBox = await btn.boundingBox();
    if (navBox) navBoxes.push(navBox);
  }
  for (const food of await page.locator('.food-option').all()) {
    const box = await food.boundingBox();
    assert.ok(
      box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= vp.width + 1 &&
        box.y + box.height <= vp.height + 1,
      'Every food stays visible inside the viewport',
    );
    for (const navBox of navBoxes) {
      assert.equal(
        boxesOverlap(box, navBox),
        false,
        'Floating food dock never overlaps corner navigation buttons',
      );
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
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const webpRequests = [];
    page.on('request', (request) => {
      if (/\.webp(?:\?.*)?$/.test(request.url())) webpRequests.push(request.url());
    });
    page.on('pageerror', (error) => failures.push(error.message));
    await page.goto(base);
    await page.getByRole('heading', { name: /扫地机器人.*野餐/ }).waitFor();
    await page.getByRole('button', { name: '去森林野餐' }).click();
    await page.getByRole('heading', { name: '装好篮子' }).waitFor();
    await assertOneScreen(page);
    const weather = await page.locator('.weather-button').boundingBox();
    const sceneBounds = await page.locator('.picnic-scene').boundingBox();
    const headerActions = await page.locator('.header-actions').boundingBox();
    assert.ok(
      sceneBounds.width >= viewport.width - 1 && sceneBounds.height >= viewport.height - 1,
      `Immersive stage fills the full viewport at ${viewport.width}x${viewport.height}`,
    );
    assert.equal(
      boxesOverlap(weather, headerActions),
      false,
      'Weather button stays clear of the floating top-right actions pill',
    );
    assert.ok(
      weather.width >= 88 && weather.height >= 88,
      'Weather has a prominent child-sized target',
    );
    assert.ok(
      sceneBounds.x + sceneBounds.width - weather.x - weather.width >= 24,
      'Weather has breathing room away from the corner',
    );
    assert.ok(weather.x > sceneBounds.x + sceneBounds.width / 2, 'Weather lives in the open sky');
    assert.equal(
      await page.locator('.progress').count(),
      0,
      'No non-interactive top progress badges cluttering the picture book',
    );
    assert.equal(
      await page.locator('.speech-bubble').count(),
      0,
      'No duplicate floating replay speaker inside the play stage',
    );
    const nextBox = await page.getByRole('button', { name: '出发去森林' }).boundingBox();
    assert.ok(
      nextBox.width >= 96 && nextBox.height >= 80,
      'Picture navigation has a large touch target',
    );
    assert.equal(await page.getByRole('button', { name: '出发去森林' }).isDisabled(), true);
    assert.equal(
      await page.locator('.animal:visible').count(),
      0,
      'Phase 0 indoor packing keeps picnic animals waiting in the forest',
    );
    assert.equal(
      await page.locator('.indoor-blankets .folded-blanket').count(),
      3,
      'Phase 0 indoor table offers all three folded picnic blankets',
    );
    await page.getByRole('button', { name: '带上鼠尾草绿小毯子', exact: true }).click();
    assert.equal(
      await page
        .getByRole('button', { name: '带上鼠尾草绿小毯子', exact: true })
        .getAttribute('aria-pressed'),
      'true',
    );
    await page.getByRole('button', { name: '带上蜜桃粉小毯子', exact: true }).click();
    await page.getByRole('button', { name: '看看野餐篮' }).click();
    assert.match(await page.locator('[data-stage-status]').textContent(), /空空的/);
    await page.getByRole('button', { name: '装入苹果' }).click();
    await page.getByRole('button', { name: '看看野餐篮' }).click();
    assert.match(await page.locator('[data-stage-status]').textContent(), /装得满满的/);
    // Drag-to-pack bread from FoodTray directly into .scene-basket in Phase 0
    const trayBreadBox = await page
      .getByRole('button', { name: '装入面包', exact: true })
      .boundingBox();
    const packBasketBox = await page.locator('.scene-basket').boundingBox();
    await page.mouse.move(
      trayBreadBox.x + trayBreadBox.width / 2,
      trayBreadBox.y + trayBreadBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      packBasketBox.x + packBasketBox.width / 2,
      packBasketBox.y + packBasketBox.height / 2,
      { steps: 8 },
    );
    assert.equal(
      await page.locator('.scene-basket').getAttribute('data-drop-hover'),
      'true',
      'Dragging unpacked food over .scene-basket highlights drop state',
    );
    await page.mouse.up();
    await page.getByRole('button', { name: '取出面包', exact: true }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: '去森林野餐' }).click();
    await page.getByRole('button', { name: '装入苹果' }).click();
    await page.getByRole('button', { name: '装入面包' }).click();
    await page.waitForFunction(() => {
      const scene = document.querySelector('.picnic-scene');
      return scene && getComputedStyle(scene.parentElement).opacity === '1';
    });
    await page.screenshot({ path: join(output, `pack-${viewport.width}.png`), fullPage: true });
    for (const food of ['香蕉', '草莓', '胡萝卜', '水壶']) {
      await page.getByRole('button', { name: `装入${food}`, exact: true }).click();
    }
    await page
      .locator('.scene-basket')
      .screenshot({ path: join(output, `basket-six-${viewport.width}.png`) });
    for (const food of ['香蕉', '草莓', '胡萝卜']) {
      await page.getByRole('button', { name: `取出${food}`, exact: true }).click();
    }
    await page.getByRole('button', { name: '出发去森林' }).click();
    await page.getByRole('button', { name: '找找花丛里的朋友' }).waitFor();
    await page.waitForFunction(() => {
      const scene = document.querySelector('.picnic-scene');
      return scene && getComputedStyle(scene.parentElement).opacity === '1';
    });
    const backBox = await page.getByRole('button', { name: '回去看看', exact: true }).boundingBox();
    const forestNextBox = await page
      .getByRole('button', { name: '去野餐', exact: true })
      .boundingBox();
    assert.ok(
      Math.abs(forestNextBox.y - nextBox.y) < 2,
      'Forward stays at the same viewport height between chapters',
    );
    assert.ok(Math.abs(backBox.y - nextBox.y) < 2, 'Back and forward share fixed anchors');
    assert.ok(backBox.width >= 96 && backBox.height >= 80, 'Back is also a large picture button');
    assert.equal(await page.getByRole('button', { name: '回去看看', exact: true }).innerText(), '');
    await page.screenshot({ path: join(output, `forest-${viewport.width}.png`), fullPage: true });
    assert.equal(
      await page.locator('.discovery-question').count(),
      0,
      'Forest uses natural micro-motion cues instead of question mark bubbles',
    );
    assert.equal(await page.locator('.cue-wing-peek').count(), 1);
    assert.equal(await page.locator('.cue-owl-eyes').count(), 1);
    await page.getByRole('button', { name: '找找花丛里的朋友' }).click();
    await page.getByRole('button', { name: '找找花丛里的朋友' }).click();
    await page.locator('.discovery-butterfly .friend-playing').waitFor();
    assert.equal(await page.locator('.discovery-butterfly .friend-playing').count(), 1);
    await page.getByRole('button', { name: '看看池塘里的朋友' }).click();
    await page.getByRole('button', { name: '敲敲树洞' }).click();
    await page.getByRole('button', { name: '去野餐' }).click();
    await page.locator('.scene-blanket').waitFor();
    assert.equal(await page.locator('.food-tray').count(), 0, 'Phase 2 hides bottom food tray');
    assert.equal(
      await page.locator('.serving-plate').count(),
      0,
      'No empty individual placemats before food is shared',
    );
    assert.equal(await page.locator('.animal-treat').count(), 0, 'No food count badges');
    const picnicBackBox = await page.getByRole('button', { name: '回去看看' }).boundingBox();
    const picnicNextBox = await page.getByRole('button', { name: '拍张纪念照' }).boundingBox();
    assert.ok(Math.abs(picnicNextBox.y - nextBox.y) < 2, 'Picnic keeps the same navigation anchor');
    const basketBox = await page.locator('.scene-basket').boundingBox();
    assert.equal(
      boxesOverlap(basketBox, picnicBackBox),
      false,
      `Picnic basket stays clear of the floating back button at ${viewport.width}px`,
    );
    const frogBox = await page.locator('.companion-frog').boundingBox();
    assert.equal(
      boxesOverlap(frogBox, picnicNextBox),
      false,
      `Frog companion stays clear of the floating photo button at ${viewport.width}px`,
    );
    const daisyPatchBtn = page.getByRole('button', { name: '给好朋友戴小雏菊花朵', exact: true });
    const daisyPatchBox = await daisyPatchBtn.boundingBox();
    assert.ok(daisyPatchBox, 'Meadow daisy patch is visible in Phase 2');
    assert.equal(await daisyPatchBtn.innerText(), '', 'Meadow daisy patch has zero HUD text');
    assert.equal(
      boxesOverlap(daisyPatchBox, picnicNextBox),
      false,
      `Meadow daisy patch stays clear of the floating photo button at ${viewport.width}px`,
    );
    assert.equal(
      boxesOverlap(daisyPatchBox, picnicBackBox),
      false,
      `Meadow daisy patch stays clear of the floating back button at ${viewport.width}px`,
    );
    await page.getByRole('button', { name: '和蝴蝶玩', exact: true }).click();
    await assertOneScreen(page);
    await page.getByRole('button', { name: '和小青蛙玩', exact: true }).click();
    await page.getByRole('button', { name: '和小猫头鹰玩', exact: true }).click();
    assert.equal(
      await page.locator('.animal-rabbit').getAttribute('data-standing'),
      'true',
      'Tapping owl companion in Phase 2 invites all meadow friends to stand up and dance',
    );
    for (const animal of ['rabbit', 'bear', 'squirrel']) {
      await page.locator(`[data-sit-zone-for="${animal}"]`).click();
      assert.equal(
        await page.locator(`.animal-${animal}`).getAttribute('data-standing'),
        'false',
        `Tapping below ${animal} feet sits ${animal} cozily back down`,
      );
    }
    await page.getByRole('button', { name: '小兔', exact: true }).click();
    assert.equal(await page.locator('.animal-rabbit .animal-playing').count(), 1);
    const rabbitBox = await page.locator('.animal-rabbit').boundingBox();
    const status = page.locator('[data-stage-status]');
    await page.mouse.click(
      rabbitBox.x + rabbitBox.width * 0.5,
      rabbitBox.y + rabbitBox.height * 0.25,
    );
    assert.match(await status.textContent(), /摸摸长耳朵/, 'Top of head triggers pat head');
    await page.mouse.click(
      rabbitBox.x + rabbitBox.width * 0.5,
      rabbitBox.y + rabbitBox.height * 0.25,
    );
    assert.doesNotMatch(
      await status.textContent(),
      /摸摸长耳朵/,
      'Repeated head tap rotates to a different line',
    );
    await page.locator('.animal-rabbit .reaction-bubble').waitFor();
    await page.mouse.click(
      rabbitBox.x + rabbitBox.width * 0.5,
      rabbitBox.y + rabbitBox.height * 0.45,
    );
    assert.match(
      await status.textContent(),
      /想和你一起野餐/,
      'Mouth/face region triggers wave greeting',
    );
    await page.mouse.click(
      rabbitBox.x + rabbitBox.width * 0.5,
      rabbitBox.y + rabbitBox.height * 0.63,
    );
    assert.match(
      await status.textContent(),
      /小肚子软绵绵|小肚皮/,
      'Center torso triggers belly poke',
    );
    await page.mouse.click(
      rabbitBox.x + rabbitBox.width * 0.5,
      rabbitBox.y + rabbitBox.height * 0.8,
    );
    assert.match(
      await status.textContent(),
      /脚底好痒/,
      'Lower region easily triggers feet tickle',
    );
    await page.mouse.click(
      rabbitBox.x + rabbitBox.width * 0.5,
      rabbitBox.y + rabbitBox.height * 0.14,
    );
    assert.match(await status.textContent(), /躲猫猫/, 'Rabbit ear tap triggers peekaboo');
    await page.locator('.reaction-sparkle').waitFor();
    const bearNoseBox = await page.locator('.animal-bear').boundingBox();
    await page.mouse.click(
      bearNoseBox.x + bearNoseBox.width * 0.5,
      bearNoseBox.y + bearNoseBox.height * 0.405,
    );
    assert.match(await status.textContent(), /大鼻子/, 'Bear nose boop triggers special reaction');
    const squirrelTailBox = await page.locator('.animal-squirrel').boundingBox();
    await page.mouse.click(
      squirrelTailBox.x + squirrelTailBox.width * 1.04,
      squirrelTailBox.y + squirrelTailBox.height * 0.5,
    );
    assert.match(
      await status.textContent(),
      /大尾巴/,
      'Squirrel tail overhang tap triggers fluff reaction',
    );
    assert.equal(
      await page
        .locator('.animal-rabbit .animal-playing')
        .evaluate((el) => getComputedStyle(el).animationName),
      'none',
      'Reduced-motion preference disables the new gestures',
    );
    await page.locator('.companion-owl').waitFor();
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    const basketDialog = page.locator('dialog.basket-dialog[open]');
    await basketDialog.waitFor();
    const dialogBox = await basketDialog.boundingBox();
    assert.ok(
      dialogBox.x >= 0 &&
        dialogBox.y >= 0 &&
        dialogBox.x + dialogBox.width <= viewport.width &&
        dialogBox.y + dialogBox.height <= viewport.height,
      'Open picnic basket popover fits within the viewport',
    );
    assert.equal(
      await page
        .locator('.basket-slot')
        .first()
        .evaluate((el) => getComputedStyle(el).touchAction),
      'none',
      'Basket food slots disable browser touch panning so mobile drag never scrolls',
    );
    // Non-blocking in-world open basket: never overlaps any animal or plate, and all 3 friends remain clickable!
    for (const animal of ['rabbit', 'bear', 'squirrel']) {
      const friendBox = await page.locator(`.animal-${animal}`).boundingBox();
      assert.equal(
        boxesOverlap(dialogBox, friendBox),
        false,
        `Open picnic basket stays clear of ${animal} at ${viewport.width}px`,
      );
    }
    await page.getByRole('button', { name: '小兔', exact: true }).click();
    await page.getByRole('button', { name: '小松鼠', exact: true }).click();
    assert.equal(
      await basketDialog.count(),
      1,
      'Non-blocking open basket stays open while interacting directly with meadow animals',
    );
    await page.screenshot({ path: join(output, `basket-open-${viewport.width}.png`) });
    await page.getByRole('button', { name: '合上篮子' }).click();
    assert.equal(await basketDialog.count(), 0, 'Close button dismisses the basket popover');
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await basketDialog.waitFor();
    await page.getByRole('button', { name: '选择苹果' }).click();
    assert.equal(await basketDialog.count(), 0, 'Picking a food closes the basket popover');
    await page.getByRole('button', { name: '放回苹果' }).waitFor();
    assert.equal(
      await page.locator('.held-food-badge').evaluate((el) => getComputedStyle(el).touchAction),
      'none',
      'Held food badge disables touch panning during drag-to-feed',
    );
    await page.getByRole('button', { name: '放回苹果' }).click();
    assert.equal(await page.locator('.held-food-badge').count(), 0);
    assert.match(await status.textContent(), /再挑一样/);
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await basketDialog.waitFor();
    await page.getByRole('button', { name: '选择苹果' }).click();
    await page.getByRole('button', { name: '小熊', exact: true }).click();
    await page.locator('.animal-bear [data-gesture="eat"]').waitFor();
    const bearBox = await page.locator('.animal-bear').boundingBox();
    await page.mouse.click(bearBox.x + bearBox.width * 0.5, bearBox.y + bearBox.height * 0.63);
    assert.match(
      await status.textContent(),
      /圆鼓鼓/,
      'Fed bear no longer says hungry on belly tap',
    );
    await page.mouse.click(bearBox.x + bearBox.width * 0.18, bearBox.y + bearBox.height * 0.55);
    assert.match(
      await status.textContent(),
      /野餐篮里还有/,
      'Fed bear reminds about remaining food in basket',
    );
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await basketDialog.waitFor();
    // Repeatable pretend-play food grabs: apple has data-shared="true" heart badge AND stays enabled!
    const appleSlot = page.getByRole('button', { name: '选择苹果', exact: true });
    assert.equal(await appleSlot.isDisabled(), false, 'Shared food remains selectable repeatedly');
    assert.equal(await appleSlot.getAttribute('data-shared'), 'true');
    // Drag apple directly from the open non-blocking basket onto Squirrel so both Bear & Squirrel get apples!
    const appleSlotBox = await appleSlot.boundingBox();
    const squirrelDropBox = await page.locator('.animal-squirrel').boundingBox();
    await page.mouse.move(
      appleSlotBox.x + appleSlotBox.width / 2,
      appleSlotBox.y + appleSlotBox.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
      squirrelDropBox.x + squirrelDropBox.width / 2,
      squirrelDropBox.y + squirrelDropBox.height / 2,
      { steps: 8 },
    );
    await page.mouse.up();
    await page.locator('.animal-squirrel [data-gesture="eat"]').waitFor();
    await page.getByRole('button', { name: '选择面包' }).click();
    await page.locator('.held-food-badge').waitFor();
    const heldBox = await page.locator('.held-food-badge').boundingBox();
    const rabbitDropBox = await page.locator('.animal-rabbit').boundingBox();
    await page.mouse.move(heldBox.x + heldBox.width / 2, heldBox.y + heldBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      rabbitDropBox.x + rabbitDropBox.width / 2,
      rabbitDropBox.y + rabbitDropBox.height / 2,
      { steps: 8 },
    );
    await page.mouse.up();
    await page.locator('.animal-rabbit [data-gesture="eat"]').waitFor();
    assert.equal(
      await page.locator('.picnic-scene').getAttribute('data-last-social-target'),
      'rabbit',
      'Drag-feeding triggers peer social interaction notification just like tap-feeding',
    );
    // Share water to Rabbit -> renders pourable sparkling picnic cup (full -> half -> empty -> refill full!)
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await basketDialog.waitFor();
    await page.getByRole('button', { name: '选择水壶' }).click();
    await page.getByRole('button', { name: '小兔', exact: true }).click();
    const rabbitCup = page.getByRole('button', { name: '让小兔喝一口水', exact: true });
    await rabbitCup.waitFor();
    assert.equal(
      await rabbitCup.innerText(),
      '',
      'Plate water cup button has zero visible HUD text',
    );
    assert.equal(await rabbitCup.getAttribute('data-cup-level'), 'full');
    await rabbitCup.click();
    assert.equal(await rabbitCup.getAttribute('data-cup-level'), 'half');
    await rabbitCup.click();
    assert.equal(
      await rabbitCup.count(),
      0,
      'Drinking the last sip finishes and clears the water cup from the blanket',
    );
    assert.match(await status.textContent(), /野餐篮/);
    // Refilling water restores cup back to full!
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await page.getByRole('button', { name: '选择水壶' }).click();
    await page.getByRole('button', { name: '小兔', exact: true }).click();
    await rabbitCup.waitFor();
    assert.equal(await rabbitCup.getAttribute('data-cup-level'), 'full');

    // Interactive multi-bite snack nibbling on Bear's blanket spot (0 -> 1 -> finished & hidden)
    const bearAppleHit = page.getByRole('button', { name: '让小熊吃一口苹果', exact: true });
    await bearAppleHit.waitFor();
    assert.equal(
      await bearAppleHit.innerText(),
      '',
      'Plate snack button has zero visible HUD text',
    );
    assert.equal(await bearAppleHit.getAttribute('data-bite-stage'), '0');
    await bearAppleHit.click();
    assert.equal(await bearAppleHit.getAttribute('data-bite-stage'), '1');
    await bearAppleHit.click();
    assert.equal(
      await bearAppleHit.count(),
      0,
      'Finishing the last bite clears the eaten apple cleanly from the blanket',
    );
    // Serving apple to Bear again places a fresh apple directly on the blanket
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await page.getByRole('button', { name: '选择苹果' }).click();
    await page.getByRole('button', { name: '小熊', exact: true }).click();
    await bearAppleHit.waitFor();
    assert.equal(await bearAppleHit.getAttribute('data-bite-stage'), '0');

    // All packed foods (apple, bread, water) have now been shared at least once, and basket stays full for repeatable play!
    await page.getByRole('button', { name: '打开野餐篮' }).click();
    await basketDialog.waitFor();
    assert.match(await status.textContent(), /打开野餐篮/);
    await page.getByRole('button', { name: '合上篮子' }).click();
    await page.mouse.click(bearBox.x + bearBox.width * 0.18, bearBox.y + bearBox.height * 0.55);
    assert.match(
      await status.textContent(),
      /纪念照/,
      'When all packed foods have been shared at least once, animals invite Kabu to take a photo',
    );
    assert.deepEqual(
      await page
        .locator('[data-animal-plate="rabbit"] [data-plate-food]')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-plate-food'))),
      ['bread', 'water'],
    );
    assert.deepEqual(
      await page
        .locator('[data-animal-plate="bear"] [data-plate-food]')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-plate-food'))),
      ['apple'],
    );
    assert.deepEqual(
      await page
        .locator('[data-animal-plate="squirrel"] [data-plate-food]')
        .evaluateAll((items) => items.map((item) => item.getAttribute('data-plate-food'))),
      ['apple'],
      'Squirrel also received an apple via repeatable pretend-play sharing',
    );
    // Verify Phase 2 -> Phase 1 -> Phase 2 preserves served plates, and meadow daisy crowns work in reduced motion + souvenir photo
    if (viewport.width === 1280) {
      await page.getByRole('button', { name: '回去看看', exact: true }).click();
      await page.getByRole('heading', { name: '走进森林' }).waitFor();
      await page.getByRole('button', { name: '去野餐', exact: true }).click();
      await page.locator('.serving-plate').first().waitFor();
      assert.deepEqual(
        await page
          .locator('[data-animal-plate="rabbit"] [data-plate-food]')
          .evaluateAll((items) => items.map((item) => item.getAttribute('data-plate-food'))),
        ['bread', 'water'],
        'Returning from Phase 1 back to Phase 2 preserves rabbit plate',
      );
      assert.deepEqual(
        await page
          .locator('[data-animal-plate="bear"] [data-plate-food]')
          .evaluateAll((items) => items.map((item) => item.getAttribute('data-plate-food'))),
        ['apple'],
        'Returning from Phase 1 back to Phase 2 preserves bear plate',
      );

      // Drag a single daisy onto rabbit, then toggle all daisies via patch tap
      const patchBox = await daisyPatchBtn.boundingBox();
      const rBox = await page.locator('.animal-rabbit').boundingBox();
      await page.mouse.move(patchBox.x + patchBox.width / 2, patchBox.y + patchBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(rBox.x + rBox.width / 2, rBox.y + rBox.height / 2, { steps: 8 });
      await page.mouse.up();
      assert.equal(await page.locator('.animal-rabbit').getAttribute('data-daisy'), 'true');
      assert.equal(await page.locator('.animal-bear').getAttribute('data-daisy'), 'false');

      await page.waitForTimeout(50);
      await daisyPatchBtn.click();
      for (const animal of ['rabbit', 'bear', 'squirrel']) {
        assert.equal(await page.locator(`.animal-${animal}`).getAttribute('data-daisy'), 'true');
      }
      assert.equal(await page.locator('[data-daisy-crown="true"]').count(), 3);
    }
    // Motion's transform must not overwrite CSS centering after a tap/hover.
    await page.mouse.move(0, 0);
    await page.waitForFunction(() =>
      [...document.querySelectorAll('.animal')].every(
        (el) => !el.style.transform || el.style.transform === 'none',
      ),
    );
    const centered = await page
      .locator('.animal-slot-bear:not(.animal-plate-slot)')
      .evaluate((el) => {
        const box = el.getBoundingClientRect();
        const parent = el.offsetParent.getBoundingClientRect();
        const expected = parent.x + parseFloat(getComputedStyle(el).left) + 1;
        return Math.abs(box.x + box.width / 2 - expected) < 2;
      });
    assert.equal(centered, true, 'Animals stay centered on their scene anchors after interaction');
    await page.getByRole('button', { name: '变成下雨天' }).click();
    assert.equal(
      await page.locator('.umbrella-canopy').count(),
      1,
      'Rain has a foreground canopy to overlap the heads',
    );
    const shelter = await page.locator('.umbrella-canopy').boundingBox();
    for (const animal of ['rabbit', 'bear', 'squirrel']) {
      const friend = await page.locator(`.animal-${animal}`).boundingBox();
      assert.ok(
        shelter.y + shelter.height >= friend.y + friend.height * 0.12 &&
          shelter.y + shelter.height <= friend.y + friend.height * 0.46,
        'The front edge overlaps only the top of the head, keeping the face visible',
      );
      assert.ok(
        shelter.x <= friend.x && shelter.x + shelter.width >= friend.x + friend.width,
        'Canopy spans all picnic friends',
      );
    }
    assert.equal(
      await page.locator('.umbrella-canopy').evaluate((el) => getComputedStyle(el).pointerEvents),
      'none',
      'Shelter lets taps pass through to friends',
    );
    assert.ok(
      (await page
        .locator('.umbrella-canopy')
        .evaluate((el) => Number(getComputedStyle(el).zIndex))) >
        (await page
          .locator('.animal-slot-bear:not(.animal-plate-slot)')
          .evaluate((el) => Number(getComputedStyle(el).zIndex))),
      'Canopy is in front of the animals',
    );
    for (const part of ['.umbrella-pole', '.umbrella-canopy-back']) {
      assert.ok(
        (await page.locator(part).evaluate((el) => Number(getComputedStyle(el).zIndex))) <
          (await page
            .locator('.animal-slot-bear:not(.animal-plate-slot)')
            .evaluate((el) => Number(getComputedStyle(el).zIndex))),
        'The pole and rear canopy stay behind the bear',
      );
    }
    await page.screenshot({
      path: join(output, `share-${viewport.width}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: '拍张纪念照' }).click();
    await page.getByRole('heading', { name: '留下回忆' }).waitFor();
    await page.getByRole('img', { name: '卡布的野餐纪念照' }).waitFor();
    await assertOneScreen(page);
    const photoNextBox = await page.getByRole('button', { name: '再去野餐' }).boundingBox();
    assert.ok(Math.abs(photoNextBox.y - nextBox.y) < 2, 'Photo keeps the same navigation anchor');
    assert.equal(await page.locator('[data-memory-discovery]').count(), 3);
    assert.equal(
      await page.locator('[data-memory-discovery="owl"]').count(),
      1,
      'Photo includes the baby owl companion',
    );
    assert.equal(
      await page.locator('[data-memory-plate="bear"] [data-plate-food="apple"]').count(),
      1,
      'Photo preserves food ownership',
    );
    if (viewport.width === 1280) {
      assert.equal(
        await page.locator('svg[aria-label="卡布的野餐纪念照"] [data-daisy-crown="true"]').count(),
        3,
        'Reduced-motion SVG souvenir photo renders daisy flower crowns on all three friends',
      );
    }
    await page.getByRole('button', { name: '和小熊挥手再见' }).click();
    assert.match(await page.locator('.photo-feedback').textContent(), /下次再一起玩吧/);
    await page.getByRole('button', { name: '小星星贴纸' }).click();
    assert.equal(await page.locator('[data-memory-sticker="star"]').count(), 1);
    await page.getByRole('button', { name: '森林小叶相纸' }).click();
    assert.equal(await page.locator('[data-frame="meadow"]').count(), 1);
    await page.getByRole('button', { name: '换个姿势再拍一张' }).click();
    assert.equal(await page.locator('[data-pose-preset="1"]').count(), 1);
    await assertOneScreen(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: '保存纪念照' }).click();
    const photo = await download;
    assert.match(photo.suggestedFilename(), /\.png$/);
    await photo.saveAs(join(output, `memory-${viewport.width}.png`));
    const png = await readFile(join(output, `memory-${viewport.width}.png`));
    assert.ok(png.length > 50_000, 'The exported photo contains rendered vector/Rive artwork');
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), 1800);
    assert.equal(png.readUInt32BE(20), 1260);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      'No horizontal overflow',
    );
    await page.screenshot({
      path: join(output, `photo-${viewport.width}.png`),
      fullPage: true,
    });
    await page.getByRole('button', { name: '再去野餐' }).click();
    assert.equal(await page.getByRole('button', { name: '出发去森林' }).isDisabled(), true);
    assert.deepEqual(webpRequests, [], 'Runtime loads zero legacy .webp sprite atlases');
    await context.close();
    console.log(`PASS full picnic, reload, photo export, restart at ${viewport.width}px`);
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  page.on('pageerror', (error) => failures.push(error.message));
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('Storage unavailable');
    };
  });
  await page.goto(picnicUrl);
  await page.getByRole('button', { name: '去森林野餐' }).click();
  await page.getByRole('button', { name: '装入苹果' }).click();
  await page.getByRole('button', { name: '出发去森林' }).click();
  await page.getByRole('heading', { name: '走进森林' }).waitFor();
  assert.deepEqual(failures, []);
  await context.close();
  console.log('PASS storage-unavailable fallback and no browser errors');
  const touchContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const touch = await touchContext.newPage();
  touch.on('pageerror', (error) => failures.push(error.message));
  await touch.goto(picnicUrl);
  await touch.getByRole('button', { name: '去森林野餐' }).click();
  for (const name of [
    '装入水壶',
    '出发去森林',
    '去野餐',
    '打开野餐篮',
    '选择水壶',
    '小松鼠',
    '拍张纪念照',
  ]) {
    await touch.getByRole('button', { name, exact: true }).tap();
  }
  await touch.getByRole('heading', { name: '留下回忆' }).waitFor();
  await touch.getByRole('button', { name: '再坐一会儿' }).tap();
  assert.equal(await touch.locator('.companion').count(), 0);
  const stageCanvasHandle = await touch
    .locator('.stage-canvas[data-ready="true"] canvas')
    .elementHandle();
  assert.ok(stageCanvasHandle, 'Unified Rive stage canvas reaches ready state');
  await touch.getByRole('button', { name: '回去看看' }).tap();
  for (const name of [
    '找找花丛里的朋友',
    '看看池塘里的朋友',
    '敲敲树洞',
    '去野餐',
    '和蝴蝶玩',
    '和小青蛙玩',
    '和小猫头鹰玩',
  ]) {
    await touch.getByRole('button', { name, exact: true }).tap();
  }
  const sameStageCanvas = await touch.evaluate(
    (prev) => document.querySelector('.stage-canvas canvas') === prev,
    stageCanvasHandle,
  );
  assert.equal(sameStageCanvas, true, 'Stage Rive canvas stays mounted across phase transitions');
  await touch.locator('.companion-owl').waitFor();
  for (const animal of ['rabbit', 'bear', 'squirrel']) {
    const button = touch.locator(`.animal-${animal}`);
    const before = await button.boundingBox();
    const canvas = button.locator('.puppet-canvas[data-ready="true"] canvas');
    await canvas.waitFor();
    const idle = await canvas.screenshot();
    await button.focus();
    await touch.keyboard.press('Enter');
    await touch.waitForTimeout(240);
    const reply = await canvas.screenshot();
    assert.ok(
      !idle.equals(reply),
      `A live ${animal} puppet changes pose after the keyboard greeting`,
    );
    const after = await button.boundingBox();
    assert.ok(
      Math.abs(before.x - after.x) < 1 && Math.abs(before.y - after.y) < 1,
      'Gestures keep the character anchored',
    );
    assert.equal(
      await button.locator('.animal-playing').evaluate((el) => getComputedStyle(el).animationName),
      'none',
      'The gesture changes limbs and facial poses, not the whole-body CSS rotation',
    );
  }
  await touchContext.close();
  const sharing = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const meal = await sharing.newPage();
  meal.on('pageerror', (error) => failures.push(error.message));
  await meal.goto(picnicUrl);
  await meal.getByRole('button', { name: '去森林野餐' }).click();
  for (const food of ['苹果', '香蕉', '面包', '草莓', '胡萝卜', '水壶']) {
    await meal.getByRole('button', { name: `装入${food}`, exact: true }).click();
  }
  await meal.getByRole('button', { name: '出发去森林', exact: true }).click();
  await meal.getByRole('button', { name: '敲敲树洞', exact: true }).click();
  await meal.getByRole('button', { name: '去野餐', exact: true }).click();
  await meal.locator('.scene-blanket').waitFor();
  assert.equal(
    await meal.locator('.serving-plate').count(),
    0,
    'No individual placemats appear before food is shared',
  );
  await meal.getByRole('button', { name: '打开野餐篮', exact: true }).click();
  await meal.locator('dialog.basket-dialog[open]').waitFor();
  await meal.waitForFunction(() => {
    const dialog = document.querySelector('dialog.basket-dialog[open]');
    return dialog && getComputedStyle(dialog).opacity === '1';
  });
  await meal.screenshot({ path: join(output, 'basket-open-six-390.png') });
  await meal.getByRole('button', { name: '选择苹果', exact: true }).click();
  await meal.getByRole('button', { name: '小松鼠', exact: true }).click();
  for (const food of ['香蕉', '面包', '草莓', '胡萝卜', '水壶']) {
    await meal.getByRole('button', { name: '打开野餐篮', exact: true }).click();
    await meal.getByRole('button', { name: `选择${food}`, exact: true }).click();
    await meal.getByRole('button', { name: '小松鼠', exact: true }).click();
  }
  const plate = meal.locator('[data-animal-plate="squirrel"]');
  await plate.waitFor();
  assert.equal(
    await plate.locator('[data-plate-food]').count(),
    6,
    'One friend can receive all six distinct foods',
  );
  assert.equal(await meal.locator('.companion-owl').count(), 1, 'Owl stays beside the picnic');
  assert.equal(
    await plate.innerText(),
    '',
    'Food sharing uses pictures without multiplication or numbers',
  );
  await assertOneScreen(meal);
  await meal.screenshot({ path: join(output, 'plate-six-390.png'), fullPage: true });
  const fur = await meal.evaluate(() => {
    const hexToRgb = (hex) => {
      const n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    };
    return ['bear', 'squirrel'].map((animal) => {
      const head = document.querySelector(`.animal-${animal} svg[data-pose] ellipse[cy="96"]`);
      return hexToRgb(head.getAttribute('fill'));
    });
  });
  assert.ok(fur[0][0] - fur[0][2] > 45, 'Bear keeps warm caramel fur');
  assert.ok(Math.abs(fur[1][0] - fur[1][2]) < 25, 'Squirrel has distinct silver-gray fur');
  await sharing.close();
  console.log(
    'PASS persistent picture plates, six foods for one friend, and distinct character colors',
  );
  const landscapeContext = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const landscape = await landscapeContext.newPage();
  landscape.on('pageerror', (error) => failures.push(error.message));
  await landscape.goto(picnicUrl);
  await landscape.getByRole('button', { name: '去森林野餐' }).click();
  await landscape.getByRole('heading', { name: '装好篮子' }).waitFor();
  const landscapeScene = await landscape.locator('.picnic-scene').boundingBox();
  assert.ok(
    landscapeScene.width >= 840 && landscapeScene.height >= 388,
    'Landscape mobile mode renders an immersive full-screen storybook stage',
  );
  assert.equal(
    await landscape.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight + 1,
    ),
    true,
    'Landscape mode fits one screen without overflow',
  );
  await landscape.getByRole('button', { name: '装入苹果' }).tap();
  await landscape.getByRole('button', { name: '出发去森林' }).tap();
  await landscape.getByRole('button', { name: '找找花丛里的朋友' }).tap();
  await landscape.getByRole('button', { name: '看看池塘里的朋友' }).tap();
  await landscape.getByRole('button', { name: '敲敲树洞' }).tap();
  await landscape.getByRole('button', { name: '去野餐' }).tap();
  await landscape.locator('.scene-blanket').waitFor();
  assert.equal(
    await landscape.locator('.food-tray').count(),
    0,
    'Landscape Phase 2 hides food dock',
  );
  const landscapeBack = await landscape.getByRole('button', { name: '回去看看' }).boundingBox();
  const landscapeNext = await landscape.getByRole('button', { name: '拍张纪念照' }).boundingBox();
  const landscapeFrog = await landscape.locator('.companion-frog').boundingBox();
  const landscapeBasket = await landscape.locator('.scene-basket').boundingBox();
  const landscapeDaisy = await landscape.locator('.meadow-daisy-patch').boundingBox();
  assert.ok(
    landscapeFrog.y + landscapeFrog.height <= landscapeNext.y,
    'Frog companion stays clearly visible above the bottom-right navigation button in landscape',
  );
  assert.ok(
    landscapeBasket.y + landscapeBasket.height <= landscapeBack.y + 4 ||
      landscapeBasket.x >= landscapeBack.x + landscapeBack.width,
    'Meadow picnic basket stays clear of the bottom-left navigation button in landscape',
  );
  assert.equal(
    boxesOverlap(landscapeDaisy, landscapeNext) || boxesOverlap(landscapeDaisy, landscapeBack),
    false,
    'Meadow daisy patch stays clear of corner navigation buttons in 844x390 landscape',
  );
  await landscape.screenshot({ path: join(output, 'share-landscape-844.png'), fullPage: true });
  await landscape.getByRole('button', { name: '打开野餐篮' }).tap();
  const landscapeDialog = landscape.locator('dialog.basket-dialog[open]');
  await landscapeDialog.waitFor();
  const landscapeDialogBox = await landscapeDialog.boundingBox();
  assert.ok(
    landscapeDialogBox.x >= 0 &&
      landscapeDialogBox.x + landscapeDialogBox.width <= 844 &&
      landscapeDialogBox.y >= 0 &&
      landscapeDialogBox.y + landscapeDialogBox.height <= 390,
    'Open picnic basket popover fits inside 844x390 landscape viewport',
  );
  for (const animal of ['rabbit', 'bear', 'squirrel']) {
    const friendBox = await landscape.locator(`.animal-${animal}`).boundingBox();
    assert.equal(
      boxesOverlap(landscapeDialogBox, friendBox),
      false,
      `Open picnic basket stays clear of ${animal} in 844x390 landscape`,
    );
  }
  await landscape.screenshot({ path: join(output, 'basket-open-landscape-844.png') });
  await landscape.getByRole('button', { name: '选择苹果' }).tap();
  await landscape.getByRole('button', { name: '小熊', exact: true }).tap();
  await landscape.getByRole('button', { name: '拍张纪念照' }).tap();
  await landscape.getByRole('img', { name: '卡布的野餐纪念照' }).waitFor();
  assert.equal(
    await landscape.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight + 1,
    ),
    true,
    'Landscape photo studio fits one screen without overflow',
  );
  await landscape.screenshot({ path: join(output, 'photo-landscape-844.png'), fullPage: true });
  await landscapeContext.close();
  console.log('PASS mobile landscape immersive storybook mode at 844x390');

  // Verify Plan A+ peeking arrival, rain-to-sun rainbow, and 3-2-1 photo ceremony under full motion
  const liveMotionContext = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });
  const live = await liveMotionContext.newPage();
  live.on('pageerror', (error) => failures.push(error.message));
  await live.goto(picnicUrl);
  await live.getByRole('button', { name: '去森林野餐' }).click();
  // Wait for Rive WASM/WebGL warm-up before entering Phase 2 so slow CI software-WebGL
  // compilation doesn't consume the 3.5s peeking window.
  await live.locator('.stage-canvas[data-ready="true"]').waitFor({ timeout: 15000 });
  await live.getByRole('button', { name: '装入草莓' }).click();
  await live.getByRole('button', { name: '装入胡萝卜' }).click();
  await live.getByRole('button', { name: '出发去森林' }).click();
  await live.getByRole('button', { name: '去野餐' }).click();
  await live.locator('.animal-rabbit[data-arrival="peeking"]').waitFor();
  const callCue = live.locator('.blanket-call-cue');
  await callCue.waitFor();
  // True child-led hide-and-seek: after > 3.7s without tapping bushes/basket, friends still peek playfully!
  await live.waitForTimeout(3700);
  assert.equal(
    await live.locator('.animal-rabbit').getAttribute('data-arrival'),
    'peeking',
    'Peeking friends wait patiently past 3.5s until the child invites them out',
  );
  assert.equal(await live.locator('.animal-bear').getAttribute('data-arrival'), 'peeking');
  assert.equal(await live.locator('.animal-squirrel').getAttribute('data-arrival'), 'peeking');
  await live.getByRole('button', { name: '小兔', exact: true }).click();
  await live.locator('.animal-rabbit[data-arrival="seated"]').waitFor({ timeout: 8000 });
  // Tapping one friend leaves the other two still peeking until called or fed
  assert.equal(await live.locator('.animal-bear').getAttribute('data-arrival'), 'peeking');
  await callCue.click();
  await live.locator('.animal-bear[data-arrival="seated"]').waitFor({ timeout: 8000 });
  await live.locator('.animal-squirrel[data-arrival="seated"]').waitFor({ timeout: 8000 });
  assert.equal(await callCue.count(), 0);

  // Verify drag-feeding a favorite food triggers peer celebration under live Rive motion
  await live.getByRole('button', { name: '打开野餐篮' }).click();
  await live.getByRole('button', { name: '选择草莓' }).click();
  const liveHeld = await live.locator('.held-food-badge').boundingBox();
  const liveBear = await live.locator('.animal-bear').boundingBox();
  await live.mouse.move(liveHeld.x + liveHeld.width / 2, liveHeld.y + liveHeld.height / 2);
  await live.mouse.down();
  await live.mouse.move(liveBear.x + liveBear.width / 2, liveBear.y + liveBear.height / 2, {
    steps: 8,
  });
  await live.mouse.up();
  assert.equal(
    await live.locator('.picnic-scene').getAttribute('data-last-social-target'),
    'bear',
    'Live drag-feeding notifies peer social target',
  );
  assert.equal(
    await live.locator('.picnic-scene').getAttribute('data-last-social-celebrate'),
    'true',
    'Live drag-feeding favorite food triggers peer celebration',
  );
  assert.equal(
    await live.locator('.animal-bear').getAttribute('data-standing'),
    'true',
    'Feeding favorite food pops Bear up onto two standing plush legs',
  );

  // Verify swipe-up-to-stand, horizontal meadow walk-drag, and swipe-down-to-sit on live Rive puppet
  const rabbitPuppetCanvas = live.locator(
    '.animal-rabbit .puppet-canvas[data-ready="true"] canvas',
  );
  await rabbitPuppetCanvas.waitFor();
  assert.equal(await live.locator('.animal-rabbit').getAttribute('data-standing'), 'false');
  await live.waitForTimeout(260);
  const rabbitSeatedShot = await rabbitPuppetCanvas.screenshot();

  const liveRabbitBox = await live.locator('.animal-rabbit').boundingBox();
  await live.mouse.move(
    liveRabbitBox.x + liveRabbitBox.width * 0.5,
    liveRabbitBox.y + liveRabbitBox.height * 0.65,
  );
  await live.mouse.down();
  await live.mouse.move(
    liveRabbitBox.x + liveRabbitBox.width * 0.5,
    liveRabbitBox.y + liveRabbitBox.height * 0.65 - 38,
    { steps: 6 },
  );
  await live.mouse.up();
  assert.equal(
    await live.locator('.animal-rabbit').getAttribute('data-standing'),
    'true',
    'Upward swipe stands Rabbit up on two legs',
  );
  await live.waitForTimeout(350);
  const rabbitStandingShot = await rabbitPuppetCanvas.screenshot();
  assert.ok(
    !rabbitSeatedShot.equals(rabbitStandingShot),
    'Live Rabbit Rive canvas renders distinct upright bipedal standing posture',
  );

  // Drag Rabbit horizontally to walk across the meadow
  const beforeWalkBox = await live.locator('.animal-rabbit').boundingBox();
  await live.mouse.move(
    beforeWalkBox.x + beforeWalkBox.width * 0.5,
    beforeWalkBox.y + beforeWalkBox.height * 0.55,
  );
  await live.mouse.down();
  await live.mouse.move(
    beforeWalkBox.x + beforeWalkBox.width * 0.5 + 64,
    beforeWalkBox.y + beforeWalkBox.height * 0.55,
    { steps: 8 },
  );
  assert.equal(
    await live.locator('.animal-rabbit').getAttribute('data-walking'),
    'true',
    'Horizontal drag activates bipedal WalkLayer',
  );
  await live.mouse.up();
  assert.equal(
    await live.locator('.animal-rabbit').getAttribute('data-walking'),
    'false',
    'Releasing horizontal walk stops WalkLayer while keeping standing spot',
  );
  const afterWalkBox = await live.locator('.animal-rabbit').boundingBox();
  assert.ok(
    afterWalkBox.x - beforeWalkBox.x > 35,
    'Horizontal walk shifts Rabbit smoothly across the meadow',
  );
  // Verify Bear's served strawberry stays fixed on the picnic blanket and does NOT slide with Bear
  const bearPlateBeforeWalk = await live.locator('[data-animal-plate="bear"]').boundingBox();
  const bearForWalk = await live.locator('.animal-bear').boundingBox();
  await live.mouse.move(
    bearForWalk.x + bearForWalk.width * 0.5,
    bearForWalk.y + bearForWalk.height * 0.55,
  );
  await live.mouse.down();
  await live.mouse.move(
    bearForWalk.x + bearForWalk.width * 0.5 - 45,
    bearForWalk.y + bearForWalk.height * 0.55,
    { steps: 6 },
  );
  await live.mouse.up();
  const bearPlateAfterWalk = await live.locator('[data-animal-plate="bear"]').boundingBox();
  assert.ok(
    Math.abs(bearPlateAfterWalk.x - bearPlateBeforeWalk.x) < 2,
    'Served food stays anchored on the picnic blanket when an animal walks',
  );

  // Drag Rabbit further right into Bear to trigger soft collision and playful bump dialogue!
  const rabbitBeforeBump = await live.locator('.animal-rabbit').boundingBox();
  await live.mouse.move(
    rabbitBeforeBump.x + rabbitBeforeBump.width * 0.5,
    rabbitBeforeBump.y + rabbitBeforeBump.height * 0.55,
  );
  await live.mouse.down();
  await live.mouse.move(
    rabbitBeforeBump.x + rabbitBeforeBump.width * 0.5 + 160,
    rabbitBeforeBump.y + rabbitBeforeBump.height * 0.55,
    { steps: 10 },
  );
  await live.mouse.up();
  assert.match(
    await live.locator('[data-stage-status]').textContent(),
    /碰到|借过|肚子/,
    'Walking into a friend triggers playful bump dialogue from the bumped friend',
  );
  // After the playful bump wiggle settles, adjacent standing friends clasp hands automatically!
  await live.waitForTimeout(650);
  assert.equal(
    await live.locator('.animal-rabbit').getAttribute('data-holding-right'),
    'true',
    'Standing Rabbit clasps right hand with Bear after settling close beside Bear',
  );
  assert.equal(
    await live.locator('.animal-bear').getAttribute('data-holding-left'),
    'true',
    'Standing Bear clasps left hand with Rabbit after settling close beside Rabbit',
  );
  await live.screenshot({ path: join(output, 'holding-hands-live-1280.png') });

  // Verify sustained vertical drag naturally releases hands and moves Rabbit smoothly along Y (2.5D meadow depth)
  const rabbitBeforeVert = await live.locator('.animal-rabbit').boundingBox();
  await live.mouse.move(
    rabbitBeforeVert.x + rabbitBeforeVert.width * 0.5,
    rabbitBeforeVert.y + rabbitBeforeVert.height * 0.55,
  );
  await live.mouse.down();
  await live.mouse.move(
    rabbitBeforeVert.x + rabbitBeforeVert.width * 0.5,
    rabbitBeforeVert.y + rabbitBeforeVert.height * 0.55 - 82,
    { steps: 10 },
  );
  await live.mouse.up();
  assert.equal(
    await live.locator('.animal-rabbit').getAttribute('data-holding-right'),
    'false',
    'Pulling Rabbit away naturally lets go of Bear hand',
  );
  assert.equal(
    await live.locator('.animal-bear').getAttribute('data-holding-left'),
    'false',
    'Bear releases hand cleanly when Rabbit pulls away',
  );
  const rabbitAfterVert = await live.locator('.animal-rabbit').boundingBox();
  assert.ok(
    rabbitBeforeVert.y - rabbitAfterVert.y > 18,
    'Sustained vertical drag walks Rabbit smoothly back across the meadow',
  );
  await live.screenshot({ path: join(output, 'standing-live-1280.png') });

  // Tap the blank ground zone beneath Bear's feet (beside the served strawberry) to sit Bear cozily back down!
  const bearSitZone = live.locator('[data-sit-zone-for="bear"]');
  const sitZoneBox = await bearSitZone.boundingBox();
  await bearSitZone.click({
    position: { x: sitZoneBox.width * 0.22, y: sitZoneBox.height * 0.55 },
  });
  assert.equal(
    await live.locator('.animal-bear').getAttribute('data-standing'),
    'false',
    'Tapping the ground below Bear feet sits Bear cozily back down',
  );
  await live.waitForTimeout(300);

  // Verify live Rive showDaisy flower crown renders visibly on puppet canvas
  const beforeDaisyShot = await rabbitPuppetCanvas.screenshot();
  await live.getByRole('button', { name: '给好朋友戴小雏菊花朵', exact: true }).click();
  await live.waitForTimeout(550);
  const afterDaisyShot = await rabbitPuppetCanvas.screenshot();
  assert.ok(
    !beforeDaisyShot.equals(afterDaisyShot),
    'Activating showDaisy updates live Rive animal puppet with DaisyGroup flower crown',
  );
  await live.getByRole('button', { name: '变成下雨天' }).click();
  await live.getByRole('button', { name: '变成晴天' }).click();
  await live.locator('.sky-rainbow-live').waitFor();
  await live.getByRole('button', { name: '拍张纪念照' }).click();
  await live.locator('.camera-ceremony').waitFor();
  await live.getByRole('heading', { name: '留下回忆' }).waitFor({ timeout: 10000 });
  assert.equal(await live.locator('[data-memory-rainbow="true"]').count(), 1);
  await live.getByRole('button', { name: '换个姿势再拍一张' }).click();
  await live.locator('[data-pose-preset="1"]').waitFor({ timeout: 6000 });
  await liveMotionContext.close();
  console.log('PASS Plan A+ peeking arrival, rainbow Easter egg, 3-2-1 ceremony, and retake');

  assert.deepEqual(failures, []);
  console.log('PASS touch companions, keyboard gestures, reduced motion, and optional exploration');
} finally {
  await browser.close();
}
