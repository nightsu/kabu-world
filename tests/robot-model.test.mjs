import { describe, it, expect } from 'vite-plus/test';
import {
  canAdvanceRobotPhase,
  initialRobotState,
  restoreRobotState,
  updateRobotState,
} from '../src/worlds/robot/model';

describe('robot state machine', () => {
  it('requires waking the robot in phase 0 before riding the elevator', () => {
    let state = initialRobotState();
    expect(canAdvanceRobotPhase(state)).toBe(false);
    expect(updateRobotState(state, { type: 'NEXT' }).phase).toBe(0);

    state = updateRobotState(state, { type: 'SET_MODEL', model: 'mt1' });
    state = updateRobotState(state, { type: 'WAKE' });
    expect(canAdvanceRobotPhase(state)).toBe(true);

    state = updateRobotState(state, { type: 'NEXT' });
    expect(state.phase).toBe(1);
    expect(state.model).toBe('mt1');
  });

  it('tracks phase 1 vertical elevator events optionally and deduplicates them', () => {
    let state = updateRobotState(initialRobotState(), { type: 'WAKE' });
    state = updateRobotState(state, { type: 'NEXT' });
    expect(canAdvanceRobotPhase(state)).toBe(true);

    state = updateRobotState(state, { type: 'ELEVATOR_EVENT', event: 'board1f' });
    state = updateRobotState(state, { type: 'ELEVATOR_EVENT', event: 'board1f' });
    expect(state.floor).toBe(1);
    state = updateRobotState(state, { type: 'ELEVATOR_EVENT', event: 'arrive2f' });
    expect(state.floor).toBe(2);
    expect(state.elevatorEvents).toEqual(['board1f', 'arrive2f']);

    state = updateRobotState(state, { type: 'NEXT' });
    expect(state.phase).toBe(2);
    expect(state.floor).toBe(2);

    // Returning to elevator from Phase 2 preserves current floor and records arrive1f distinctly
    const backToElevator = updateRobotState(state, { type: 'BACK' });
    expect(backToElevator.phase).toBe(1);
    expect(backToElevator.floor).toBe(2);

    const arrived1f = updateRobotState(backToElevator, {
      type: 'ELEVATOR_EVENT',
      event: 'arrive1f',
    });
    expect(arrived1f.floor).toBe(1);
    expect(arrived1f.elevatorEvents).toEqual(['board1f', 'arrive2f', 'arrive1f']);

    const floorOne = updateRobotState(backToElevator, { type: 'SET_FLOOR', floor: 1 });
    expect(floorOne.floor).toBe(1);
  });

  it('toggles awake state and cycles cyber-neon lightIndex cleanly in workstation', () => {
    let state = initialRobotState();
    expect(state.awake).toBe(false);
    expect(state.lightIndex).toBe(0);
    state = updateRobotState(state, { type: 'CYCLE_LIGHT' });
    expect(state.lightIndex).toBe(1);
    state = updateRobotState(state, { type: 'CYCLE_LIGHT' });
    state = updateRobotState(state, { type: 'CYCLE_LIGHT' });
    expect(state.lightIndex).toBe(3);
    state = updateRobotState(state, { type: 'CYCLE_LIGHT' });
    expect(state.lightIndex).toBe(0);
    state = updateRobotState(state, { type: 'TOGGLE_AWAKE' });
    expect(state.awake).toBe(true);
    state = updateRobotState(state, { type: 'TOGGLE_AWAKE' });
    expect(state.awake).toBe(false);
  });

  it('manages single kid following, yields, and phase 3 maintenance', () => {
    let state = updateRobotState(initialRobotState(), { type: 'WAKE' });
    state = updateRobotState(state, { type: 'NEXT' });
    state = updateRobotState(state, { type: 'NEXT' });

    expect(canAdvanceRobotPhase(state)).toBe(false);
    state = updateRobotState(state, { type: 'TOGGLE_KID_FOLLOWING' });
    expect(state.kidFollowing).toBe(true);
    expect(canAdvanceRobotPhase(state)).toBe(true);

    state = updateRobotState(state, { type: 'SET_KID_FOLLOWING', following: false });
    expect(state.kidFollowing).toBe(false);

    state = updateRobotState(state, { type: 'RECORD_YIELD' });
    expect(state.yieldCount).toBe(1);
    expect(canAdvanceRobotPhase(state)).toBe(true);

    state = updateRobotState(state, { type: 'NEXT' });
    expect(state.phase).toBe(3);

    state = updateRobotState(state, { type: 'DO_MAINTENANCE', task: 'drain' });
    state = updateRobotState(state, { type: 'DO_MAINTENANCE', task: 'refill' });
    state = updateRobotState(state, { type: 'DO_MAINTENANCE', task: 'charge' });
    expect(state.maintenanceDone).toEqual(['drain', 'refill', 'charge']);

    const reset = updateRobotState(state, { type: 'RESET' });
    expect(reset).toEqual(initialRobotState());
  });

  it('rejects corrupted localStorage payloads safely', () => {
    expect(restoreRobotState(null)).toEqual(initialRobotState());
    expect(restoreRobotState({ phase: 2, awake: false })).toEqual(initialRobotState());
    expect(restoreRobotState({ phase: 1, model: 'ufo' })).toEqual(initialRobotState());
    expect(restoreRobotState({ phase: 0, model: 'cc1', awake: true, lightIndex: 99 })).toEqual(
      initialRobotState(),
    );

    const valid = {
      phase: 2,
      model: 'cc1',
      awake: true,
      lightIndex: 2,
      floor: 2,
      elevatorEvents: ['board1f', 'arrive2f'],
      kidFollowing: true,
      yieldCount: 2,
      maintenanceDone: [],
    };
    expect(restoreRobotState(valid)).toEqual(valid);
  });
});
