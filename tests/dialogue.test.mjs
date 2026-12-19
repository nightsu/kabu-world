import { describe, it, expect, vi } from 'vite-plus/test';
import { initialState, update } from '../src/game/model';
import {
  createDialogueTracker,
  PHASE_PRELOAD_IDS,
  pickAnimalReaction,
  pickBumpVoice,
  pickDiscoveryReaction,
  pickFeedVoice,
  pickPostureVoice,
  resolveTouchZone,
} from '../src/game/dialogue';
import { VoicePlayer } from '../src/lib/VoicePlayer';
import lines from '../src/game/voiceLines.json';

function picnicState({
  packed = ['apple', 'carrot'],
  served = [],
  weather = 'sun',
  phase = 2,
} = {}) {
  let state = initialState();
  for (const food of packed) state = update(state, { type: 'PACK', food });
  if (weather !== 'sun') state = update(state, { type: 'WEATHER', weather });
  if (phase >= 1) state = update(state, { type: 'NEXT' });
  if (phase >= 2) state = update(state, { type: 'NEXT' });
  for (const item of served) {
    state = update(state, { type: 'SELECT', food: item.food });
    state = update(state, { type: 'FEED', animal: item.animal });
  }
  if (phase >= 3) state = update(state, { type: 'NEXT' });
  return state;
}

describe('dialogue state linkage and variety', () => {
  it('rotates body zone lines without repeating consecutive lines and keeps first click deterministic', () => {
    const tracker = createDialogueTracker();
    const state = picnicState();

    const firstHead = pickAnimalReaction('rabbit', 'head', state, tracker);
    expect(firstHead.id).toBe('pat-rabbit');
    expect(firstHead.message).toContain('摸摸长耳朵');

    const secondHead = pickAnimalReaction('rabbit', 'head', state, tracker);
    const thirdHead = pickAnimalReaction('rabbit', 'head', state, tracker);
    const fourthHead = pickAnimalReaction('rabbit', 'head', state, tracker);
    expect(secondHead.id).not.toBe(firstHead.id);
    expect(thirdHead.id).not.toBe(secondHead.id);
    expect(fourthHead.id).not.toBe(thirdHead.id);

    const firstBelly = pickAnimalReaction('rabbit', 'belly', state, tracker);
    expect(firstBelly.id).toBe('belly-rabbit');
    expect(firstBelly.cue).toBe('craving');

    const firstFeet = pickAnimalReaction('rabbit', 'feet', state, tracker);
    expect(firstFeet.id).toBe('tickle-rabbit');
    expect(firstFeet.cue).toBe('music');
  });

  it('adapts animal wave and belly dialogue after eating and when basket is empty', () => {
    const tracker = createDialogueTracker();
    const fedWithRemaining = picnicState({
      packed: ['apple', 'carrot'],
      served: [{ food: 'apple', animal: 'bear' }],
    });

    const bearBelly = pickAnimalReaction('bear', 'belly', fedWithRemaining, tracker);
    expect(bearBelly.id).toBe('belly-full-bear');
    expect(bearBelly.cue).toBe('hearts');

    const bearWave = pickAnimalReaction('bear', 'wave', fedWithRemaining, tracker);
    expect(bearWave.id).toBe('after-eat-bear');
    expect(bearWave.cue).toBe('basket');

    const rabbitWave = pickAnimalReaction('rabbit', 'wave', fedWithRemaining, tracker);
    expect(rabbitWave.id).toBe('invite-rabbit');
    expect(rabbitWave.cue).toBe('basket');

    const allServed = picnicState({
      packed: ['apple'],
      served: [{ food: 'apple', animal: 'bear' }],
    });
    const bearDoneWave = pickAnimalReaction('bear', 'wave', allServed, tracker);
    expect(bearDoneWave.id).toBe('all-served-bear');
    expect(bearDoneWave.cue).toBe('camera');
  });

  it('uses picnic-specific discovery voice lines in Phase 2', () => {
    expect(pickDiscoveryReaction('frog', 1).id).toBe('discover-frog');
    expect(pickDiscoveryReaction('frog', 2).id).toBe('picnic-frog');
    expect(pickDiscoveryReaction('butterfly', 2).id).toBe('picnic-butterfly');
    expect(pickDiscoveryReaction('owl', 2).id).toBe('picnic-owl');
  });

  it('selects favorite, water, and standard feed lines accurately', () => {
    expect(pickFeedVoice('rabbit', 'carrot').id).toBe('favorite-rabbit');
    expect(pickFeedVoice('bear', 'water').id).toBe('share-bear-water');
    expect(pickFeedVoice('squirrel', 'bread').id).toBe('share-squirrel-bread');
  });

  it('selects dedicated stand-up and sit-down character voice lines and adjusts standing touch zones', () => {
    expect(pickPostureVoice('rabbit', true).id).toBe('stand-rabbit');
    expect(pickPostureVoice('bear', true).id).toBe('stand-bear');
    expect(pickPostureVoice('squirrel', false).id).toBe('sit-squirrel');
    // Standing lifts the upper body ~8%, so Bear nose at y=0.33 and feet at y=0.73 resolve cleanly
    expect(resolveTouchZone('bear', 0.5, 0.33, 1, true)).toBe('special');
    expect(resolveTouchZone('bear', 0.5, 0.73, 1, true)).toBe('feet');
  });

  it('rotates playful bump lines per animal and preloads them in Phase 2', () => {
    const tracker = createDialogueTracker();
    for (const animal of ['rabbit', 'bear', 'squirrel']) {
      const first = pickBumpVoice(animal, tracker);
      const second = pickBumpVoice(animal, tracker);
      expect(first.id).toBe(`bump-${animal}-1`);
      expect(second.id).toBe(`bump-${animal}-2`);
      expect(first.cue).toBe('sparkle');
      expect(PHASE_PRELOAD_IDS[2]).toContain(first.id);
      expect(PHASE_PRELOAD_IDS[2]).toContain(second.id);
    }
  });

  it('resolves character-specific Easter egg hot zones and rotates special dialogue', () => {
    expect(resolveTouchZone('rabbit', 0.5, 0.14, 1)).toBe('special');
    expect(resolveTouchZone('rabbit', 0.5, 0.25, 1)).toBe('head');
    expect(resolveTouchZone('bear', 0.5, 0.405, 1)).toBe('special');
    expect(resolveTouchZone('bear', 0.35, 0.48, 1)).toBe('special');
    expect(resolveTouchZone('bear', 0.5, 0.25, 1)).toBe('head');
    expect(resolveTouchZone('bear', 0.5, 0.52, 1)).toBe('wave');
    expect(resolveTouchZone('bear', 0.18, 0.55, 1)).toBe('wave');
    expect(resolveTouchZone('bear', 0.5, 0.63, 1)).toBe('belly');
    expect(resolveTouchZone('squirrel', 1.04, 0.5, 1)).toBe('special');
    expect(resolveTouchZone('squirrel', 0.5, 0.3, 1)).toBe('head');
    expect(resolveTouchZone('rabbit', 0.5, 0.14, 0)).toBe('wave');

    const tracker = createDialogueTracker();
    const state = picnicState();
    for (const animal of ['rabbit', 'bear', 'squirrel']) {
      const first = pickAnimalReaction(animal, 'special', state, tracker);
      const second = pickAnimalReaction(animal, 'special', state, tracker);
      const third = pickAnimalReaction(animal, 'special', state, tracker);
      expect(first.id).toBe(`special-${animal}`);
      expect(first.cue).toBe('sparkle');
      expect(second.id).not.toBe(first.id);
      expect(third.id).not.toBe(second.id);
    }
  });
});

describe('VoicePlayer preload and speaking state callbacks', () => {
  it('lets a yield warning finish before accepting another arena announcement', () => {
    const clip = { pause: vi.fn(), play: vi.fn().mockResolvedValue(undefined) };
    const player = new VoicePlayer(
      (id) => id,
      () => clip,
    );
    player.speakById('robot-yield-kid', { onlyIfIdle: true });
    player.speakById('robot-detour', { onlyIfIdle: true });
    expect(clip.pause).not.toHaveBeenCalled();
    expect(clip.play).toHaveBeenCalledOnce();
    clip.onended();
    player.speakById('robot-yield-1', { onlyIfIdle: true });
    expect(clip.play).toHaveBeenCalledTimes(2);
  });

  it('preloads clips once, reuses them with currentTime=0, and notifies speaking role', () => {
    const created = [];
    const states = [];
    const player = new VoicePlayer(
      (id) => `/assets/${id}.mp3`,
      (url) => {
        const clip = {
          src: url,
          preload: '',
          currentTime: 5,
          volume: 1,
          onended: null,
          onerror: null,
          load: vi.fn(),
          pause: vi.fn(),
          play: vi.fn().mockResolvedValue(undefined),
        };
        created.push(clip);
        return clip;
      },
      (state) => states.push(state),
    );

    const patLine = lines.find((l) => l.id === 'pat-rabbit');
    player.preload(['pat-rabbit', 'pat-rabbit']);
    expect(created).toHaveLength(1);
    expect(created[0].preload).toBe('auto');
    expect(created[0].load).toHaveBeenCalledOnce();

    player.speakById('pat-rabbit');
    expect(created).toHaveLength(1);
    expect(created[0].currentTime).toBe(0);
    expect(created[0].play).toHaveBeenCalledOnce();
    expect(states.at(-1)).toEqual({ id: patLine.id, role: 'rabbit' });

    created[0].onended();
    expect(states.at(-1)).toBeNull();
  });
});
