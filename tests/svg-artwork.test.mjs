import { test } from 'vite-plus/test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FOODS, ANIMALS } from '../src/game/model';
import {
  OwlArt,
  AnimalArt,
  BasketArt,
  OpenBasketBackdropArt,
  BlanketArt,
  DiscoveryArt,
  FoldedBlanketArt,
  FoodArt,
  PicnicCupArt,
  InvitationCardArt,
  WeatherArt,
  DaisyBloomArt,
  MeadowDaisyPatchArt,
} from '../src/components/SvgArtwork';
import { ServingArt } from '../src/components/ServingArt';
import { JourneyArt } from '../src/components/JourneyArt';
import { CameraCountdownBadge } from '../src/components/Illustrations';
import {
  FloorDustArt,
  KidCharacterArt,
  MallBackdropSvg,
  ObstacleArt,
  PuduRobotArt,
  RobotJourneyArt,
  WorkstationArt,
} from '../src/worlds/robot/RobotArtwork';
import { RobotMemoryCard } from '../src/worlds/robot/RobotMemoryCard';
import { initialRobotState } from '../src/worlds/robot/model';
import { DrumModeIcon, StageMiniDrumArt } from '../src/worlds/music/MusicArtwork';

test('all six foods and basket render pure inline SVG without external bitmap images', () => {
  for (const food of FOODS) {
    const html = renderToStaticMarkup(createElement(FoodArt, { food }));
    assert.ok(html.startsWith('<svg'), `${food} renders an svg`);
    assert.equal(html.includes('<image'), false, `${food} uses inline vectors without <image>`);
  }
  const basket = renderToStaticMarkup(createElement(BasketArt, { foods: ['apple', 'bread'] }));
  assert.equal(basket.includes('<image'), false);
  assert.equal((basket.match(/class="basket-item"/g) ?? []).length, 2);

  const openPeach = renderToStaticMarkup(
    createElement(OpenBasketBackdropArt, { liner: 'peach', empty: false }),
  );
  const openSageEmpty = renderToStaticMarkup(
    createElement(OpenBasketBackdropArt, { liner: 'sage', empty: true }),
  );
  assert.equal(openPeach.includes('<image'), false);
  assert.equal(openSageEmpty.includes('<image'), false);
  assert.notEqual(openPeach, openSageEmpty);
});

test('blanket colors change vector fill palette for peach, sage, and lavender', () => {
  const peach = renderToStaticMarkup(createElement(BlanketArt, { color: 'peach' }));
  const sage = renderToStaticMarkup(createElement(BlanketArt, { color: 'sage' }));
  const lavender = renderToStaticMarkup(createElement(BlanketArt, { color: 'lavender' }));
  assert.notEqual(peach, sage);
  assert.notEqual(sage, lavender);
  assert.equal(peach.includes('<image'), false);
});

test('serving plate, owl, weather, journey icons, and animal fallbacks contain zero raster images', () => {
  const emptyPlate = renderToStaticMarkup(createElement(ServingArt, { foods: [], servings: [] }));
  assert.equal(emptyPlate, '', 'No empty oval placemat renders before food is shared');

  const finishedPlate = renderToStaticMarkup(
    createElement(ServingArt, {
      foods: ['apple', 'water'],
      servings: [
        { food: 'apple', bites: 2 },
        { food: 'water', cupLevel: 'empty' },
      ],
    }),
  );
  assert.equal(finishedPlate, '', 'Completely eaten snacks and empty cups vanish cleanly');

  const plate = renderToStaticMarkup(
    createElement(ServingArt, {
      foods: ['apple', 'water'],
      servings: [
        { food: 'apple', bites: 1 },
        { food: 'water', cupLevel: 'half' },
      ],
      pouringWater: true,
    }),
  );
  assert.equal(plate.includes('<image'), false);
  assert.equal(
    plate.includes('stroke-dasharray="3 3"'),
    false,
    'ServingArt renders food directly on the picnic blanket without individual placemats',
  );
  assert.ok(plate.includes('data-plate-food="apple"'));
  assert.ok(plate.includes('data-bite-stage="1"'));
  assert.ok(plate.includes('data-plate-food="water"'));
  assert.ok(plate.includes('data-cup-level="half"'));

  for (const snack of ['apple', 'banana', 'bread', 'strawberry', 'carrot']) {
    const whole = renderToStaticMarkup(createElement(FoodArt, { food: snack, bites: 0 }));
    const halfBitten = renderToStaticMarkup(createElement(FoodArt, { food: snack, bites: 1 }));
    const crumbs = renderToStaticMarkup(createElement(FoodArt, { food: snack, bites: 2 }));
    assert.notEqual(whole, halfBitten);
    assert.notEqual(halfBitten, crumbs);
    assert.ok(crumbs.includes('data-bite-stage="2"'));
  }

  for (const level of ['full', 'half', 'empty']) {
    const cup = renderToStaticMarkup(createElement(PicnicCupArt, { level }));
    assert.equal(cup.includes('<image'), false);
    assert.ok(cup.includes(`data-cup-level="${level}"`));
  }

  for (const phase of [0, 1, 2, 3]) {
    const icon = renderToStaticMarkup(createElement(JourneyArt, { phase }));
    assert.equal(icon.includes('<image'), false, `JourneyArt phase ${phase} has no raster image`);
  }
  for (const animal of ANIMALS) {
    const fallback = renderToStaticMarkup(createElement(AnimalArt, { animal, happy: true }));
    assert.equal(fallback.includes('<image'), false);
    assert.equal(fallback.includes('data-daisy-crown="true"'), false);

    const crowned = renderToStaticMarkup(
      createElement(AnimalArt, { animal, happy: true, daisy: true }),
    );
    assert.equal(crowned.includes('<image'), false);
    assert.ok(crowned.includes('data-daisy-crown="true"'));
    assert.ok(crowned.includes('data-daisy="true"'));
    assert.ok(crowned.includes('data-standing="false"'));
    assert.equal(crowned.includes('data-standing-legs="true"'), false);

    const standing = renderToStaticMarkup(
      createElement(AnimalArt, { animal, happy: true, standing: true }),
    );
    assert.equal(standing.includes('<image'), false);
    assert.ok(standing.includes('data-standing="true"'));
    assert.ok(standing.includes('data-standing-legs="true"'));
    assert.ok(standing.includes('cy="96"'), `${animal} standing SVG keeps cy="96" head ellipse`);
  }
  const daisyPatch = renderToStaticMarkup(
    createElement(MeadowDaisyPatchArt, { daisies: { rabbit: true, bear: false } }),
  );
  assert.equal(daisyPatch.includes('<image'), false);
  assert.equal(daisyPatch.includes('<text'), false);
  assert.ok(daisyPatch.includes('data-patch-daisy="rabbit"'));
  assert.equal(renderToStaticMarkup(createElement(DaisyBloomArt)).includes('<image'), false);
  assert.equal(renderToStaticMarkup(createElement(OwlArt)).includes('<image'), false);
  assert.equal(
    renderToStaticMarkup(createElement(WeatherArt, { weather: 'rain' })).includes('<image'),
    false,
  );
  assert.equal(renderToStaticMarkup(createElement(InvitationCardArt)).includes('<image'), false);
  const foldedPeach = renderToStaticMarkup(createElement(FoldedBlanketArt, { color: 'peach' }));
  const foldedSage = renderToStaticMarkup(createElement(FoldedBlanketArt, { color: 'sage' }));
  assert.notEqual(foldedPeach, foldedSage);
  assert.equal(foldedPeach.includes('<image'), false);

  const unseenButterfly = renderToStaticMarkup(
    createElement(DiscoveryArt, { item: 'butterfly', found: false }),
  );
  const seenButterfly = renderToStaticMarkup(
    createElement(DiscoveryArt, { item: 'butterfly', found: true }),
  );
  assert.ok(unseenButterfly.includes('cue-wing-peek'));
  assert.equal(seenButterfly.includes('cue-wing-peek'), false);

  const unseenFrog = renderToStaticMarkup(
    createElement(DiscoveryArt, { item: 'frog', found: false }),
  );
  assert.ok(unseenFrog.includes('cue-ripple'));

  const unseenOwl = renderToStaticMarkup(
    createElement(DiscoveryArt, { item: 'owl', found: false }),
  );
  assert.ok(unseenOwl.includes('cue-owl-eyes'));
});

test('robot world artwork and memory card render pure inline SVG without raster images', () => {
  for (const model of ['cc1', 'mt1']) {
    const html = renderToStaticMarkup(createElement(PuduRobotArt, { model, showRadar: true }));
    assert.ok(html.startsWith('<svg'));
    assert.equal(html.includes('<image'), false);
    const sleepHtml = renderToStaticMarkup(
      createElement(PuduRobotArt, { model, expression: 'sleep' }),
    );
    assert.equal(sleepHtml.includes('<text'), false, 'Sleep face uses bubbles instead of zZ text');
  }
  for (const pose of ['happy', 'walk', 'wave', 'peek']) {
    const html = renderToStaticMarkup(createElement(KidCharacterArt, { pose }));
    assert.ok(html.startsWith('<svg'));
    assert.equal(html.includes('<image'), false);
  }
  const backdrop2F = renderToStaticMarkup(createElement(MallBackdropSvg, { floorLabel: '2F' }));
  assert.equal(backdrop2F.includes('<image'), false);
  assert.equal(
    backdrop2F.includes('>2<'),
    true,
    'Mall elevator backdrop displays Arabic numeral 2',
  );
  assert.equal(
    /[\u4e00-\u9fff]/.test(backdrop2F),
    false,
    'Mall elevator backdrop keeps zero Chinese characters',
  );
  for (const [stage, digit] of [
    ['countdown-3', '3'],
    ['countdown-2', '2'],
    ['countdown-1', '1'],
  ]) {
    const badge = renderToStaticMarkup(createElement(CameraCountdownBadge, { stage }));
    assert.ok(badge.includes(`data-countdown-num="${digit}"`));
    assert.ok(badge.includes(`>${digit}<`));
    assert.equal(/[\u4e00-\u9fff]/.test(badge), false);
  }
  const cheeseBadge = renderToStaticMarkup(
    createElement(CameraCountdownBadge, { stage: 'cheese' }),
  );
  assert.ok(cheeseBadge.includes('camera-cheese-icon'));
  assert.ok(cheeseBadge.includes('aria-label="茄子"'));
  assert.equal(cheeseBadge.replace(/aria-label="[^"]*"/g, '').includes('茄子'), false);
  assert.equal(
    renderToStaticMarkup(createElement(WorkstationArt, { charging: true })).includes('<image'),
    false,
  );
  for (const kind of ['kid', 'cart', 'sign']) {
    assert.equal(
      renderToStaticMarkup(createElement(ObstacleArt, { kind })).includes('<image'),
      false,
    );
  }
  for (const kind of ['leaf', 'crumb', 'spill', 'water', 'petal']) {
    assert.equal(
      renderToStaticMarkup(createElement(FloorDustArt, { kind })).includes('<image'),
      false,
    );
  }
  for (const phase of [0, 1, 2, 3]) {
    assert.equal(
      renderToStaticMarkup(createElement(RobotJourneyArt, { phase })).includes('<image'),
      false,
    );
  }
  const card = renderToStaticMarkup(
    createElement(RobotMemoryCard, {
      state: {
        ...initialRobotState(),
        awake: true,
        kidFollowing: true,
        yieldCount: 2,
      },
      date: '2026.12.09',
    }),
  );
  assert.ok(card.startsWith('<svg'));
  assert.equal(card.includes('<image'), false);

  const drumBtnSvg = renderToStaticMarkup(createElement(DrumModeIcon));
  assert.ok(drumBtnSvg.startsWith('<svg'));
  assert.equal(drumBtnSvg.includes('<image'), false);
  assert.equal(drumBtnSvg.includes('<text'), false);

  for (const piece of [null, 'kick', 'snare', 'shaker', 'chime']) {
    const stageDrumSvg = renderToStaticMarkup(
      createElement(StageMiniDrumArt, { activePiece: piece }),
    );
    assert.ok(stageDrumSvg.startsWith('<svg'));
    assert.equal(stageDrumSvg.includes('<image'), false);
    assert.equal(stageDrumSvg.includes('<text'), false);
  }
});
