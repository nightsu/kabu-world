export const ROBOT_MODELS = ['cc1', 'mt1'] as const;
export const FLOOR_LEVELS = [1, 2] as const;
export const ELEVATOR_EVENTS = ['board1f', 'arrive1f', 'arrive2f'] as const;
export const OBSTACLE_KINDS = ['kid', 'cart', 'sign'] as const;
export const MAINTENANCE_TASKS = ['drain', 'refill', 'charge'] as const;
export const LIGHT_INDICES = [0, 1, 2, 3] as const;

export type RobotModel = (typeof ROBOT_MODELS)[number];
export type FloorLevel = (typeof FLOOR_LEVELS)[number];
export type ElevatorEvent = (typeof ELEVATOR_EVENTS)[number];
export type ObstacleKind = (typeof OBSTACLE_KINDS)[number];
export type MaintenanceTask = (typeof MAINTENANCE_TASKS)[number];
export type LightIndex = (typeof LIGHT_INDICES)[number];
export type RobotPhase = 0 | 1 | 2 | 3;

export const ROBOT_LIGHT_SWATCHES: readonly {
  index: LightIndex;
  name: string;
  hex: string;
  glow: string;
}[] = [
  { index: 0, name: '薄荷青灯带', hex: '#46e8d2', glow: '#8ef7e7' },
  { index: 1, name: '电光蓝灯带', hex: '#4da6ff', glow: '#9bceff' },
  { index: 2, name: '霓虹紫灯带', hex: '#b57bff', glow: '#d8b8ff' },
  { index: 3, name: '暖阳金灯带', hex: '#ffc44d', glow: '#ffe396' },
] as const;

export interface RobotState {
  phase: RobotPhase;
  model: RobotModel;
  awake: boolean;
  lightIndex: LightIndex;
  floor: FloorLevel;
  elevatorEvents: ElevatorEvent[];
  kidFollowing: boolean;
  yieldCount: number;
  maintenanceDone: MaintenanceTask[];
}

export type RobotAction =
  | { type: 'SET_MODEL'; model: RobotModel }
  | { type: 'CYCLE_LIGHT' }
  | { type: 'WAKE' }
  | { type: 'TOGGLE_AWAKE' }
  | { type: 'SET_FLOOR'; floor: FloorLevel }
  | { type: 'ELEVATOR_EVENT'; event: ElevatorEvent }
  | { type: 'SET_KID_FOLLOWING'; following: boolean }
  | { type: 'TOGGLE_KID_FOLLOWING' }
  | { type: 'RECORD_YIELD' }
  | { type: 'DO_MAINTENANCE'; task: MaintenanceTask }
  | { type: 'NEXT' | 'BACK' | 'RESET' };

export const initialRobotState = (): RobotState => ({
  phase: 0,
  model: 'cc1',
  awake: false,
  lightIndex: 0,
  floor: 1,
  elevatorEvents: [],
  kidFollowing: false,
  yieldCount: 0,
  maintenanceDone: [],
});

export function canAdvanceRobotPhase(state: RobotState): boolean {
  if (state.phase === 0) return state.awake;
  if (state.phase === 1) return true;
  if (state.phase === 2) {
    return state.yieldCount > 0 || state.kidFollowing;
  }
  return true;
}

export function updateRobotState(state: RobotState, action: RobotAction): RobotState {
  switch (action.type) {
    case 'SET_MODEL':
      if (!ROBOT_MODELS.includes(action.model)) return state;
      return { ...state, model: action.model };
    case 'CYCLE_LIGHT':
      return { ...state, lightIndex: ((state.lightIndex + 1) % 4) as LightIndex };
    case 'WAKE':
      return { ...state, awake: true };
    case 'TOGGLE_AWAKE':
      return { ...state, awake: !state.awake };
    case 'SET_FLOOR':
      if (!FLOOR_LEVELS.includes(action.floor)) return state;
      return { ...state, floor: action.floor };
    case 'ELEVATOR_EVENT': {
      if (state.phase !== 1 || !ELEVATOR_EVENTS.includes(action.event)) {
        return state;
      }
      const nextFloor: FloorLevel = action.event === 'arrive2f' ? 2 : 1;
      const nextEvents = state.elevatorEvents.includes(action.event)
        ? state.elevatorEvents
        : [...state.elevatorEvents, action.event];
      return { ...state, floor: nextFloor, elevatorEvents: nextEvents };
    }
    case 'SET_KID_FOLLOWING':
      if (state.phase !== 2) return state;
      return { ...state, kidFollowing: action.following };
    case 'TOGGLE_KID_FOLLOWING':
      if (state.phase !== 2) return state;
      return { ...state, kidFollowing: !state.kidFollowing };
    case 'RECORD_YIELD':
      if (state.phase !== 2) return state;
      return { ...state, yieldCount: state.yieldCount + 1 };
    case 'DO_MAINTENANCE':
      if (
        state.phase !== 3 ||
        !MAINTENANCE_TASKS.includes(action.task) ||
        state.maintenanceDone.includes(action.task)
      ) {
        return state;
      }
      return { ...state, maintenanceDone: [...state.maintenanceDone, action.task] };
    case 'NEXT':
      if (state.phase === 3 || !canAdvanceRobotPhase(state)) return state;
      return { ...state, phase: (state.phase + 1) as RobotPhase };
    case 'BACK':
      if (state.phase === 0) return state;
      return { ...state, phase: (state.phase - 1) as RobotPhase };
    case 'RESET':
      return initialRobotState();
  }
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && list.includes(value as T);
}

function isUniqueList<T extends string>(list: readonly T[], value: unknown): value is T[] {
  return (
    Array.isArray(value) &&
    value.every((item) => isOneOf(list, item)) &&
    new Set(value).size === value.length
  );
}

/** Browser storage is untrusted; invalid payloads safely fall back to a clean robot adventure. */
export function restoreRobotState(value: unknown): RobotState {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return initialRobotState();
  const raw = value as Record<string, unknown>;
  const {
    phase,
    model,
    awake,
    lightIndex,
    floor,
    elevatorEvents,
    kidFollowing,
    yieldCount,
    maintenanceDone,
  } = raw;

  const resolvedLight: LightIndex =
    lightIndex === undefined
      ? 0
      : typeof lightIndex === 'number' && LIGHT_INDICES.includes(lightIndex as LightIndex)
        ? (lightIndex as LightIndex)
        : (null as never);

  if (
    resolvedLight === null ||
    typeof phase !== 'number' ||
    ![0, 1, 2, 3].includes(phase) ||
    !isOneOf(ROBOT_MODELS, model) ||
    typeof awake !== 'boolean' ||
    (floor !== 1 && floor !== 2) ||
    !isUniqueList(ELEVATOR_EVENTS, elevatorEvents) ||
    typeof kidFollowing !== 'boolean' ||
    typeof yieldCount !== 'number' ||
    !Number.isInteger(yieldCount) ||
    yieldCount < 0 ||
    !isUniqueList(MAINTENANCE_TASKS, maintenanceDone) ||
    (phase > 0 && !awake)
  ) {
    return initialRobotState();
  }

  return {
    phase: phase as RobotPhase,
    model,
    awake,
    lightIndex: resolvedLight,
    floor,
    elevatorEvents: [...elevatorEvents],
    kidFollowing,
    yieldCount,
    maintenanceDone: [...maintenanceDone],
  };
}
