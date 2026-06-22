export type GameStatus = 'idle' | 'playing' | 'paused' | 'won' | 'failed';

export type HoldType = 'normal' | 'fragile' | 'bonus';

export interface AxeState {
  x: number;
  y: number;
  isStuck: boolean;
  isSwinging: boolean;
  angle: number;
  swingProgress: number;
  targetHold: IceHold | null;
  velocity: { x: number; y: number };
}

export interface FootState {
  x: number;
  y: number;
  isKicked: boolean;
  isKicking: boolean;
  angle: number;
  kickProgress: number;
  targetHold: IceHold | null;
}

export interface Climber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bodyAngle: number;
  leftAxe: AxeState;
  rightAxe: AxeState;
  leftFoot: FootState;
  rightFoot: FootState;
  width: number;
  height: number;
}

export interface IceHold {
  id: number;
  x: number;
  y: number;
  radius: number;
  type: HoldType;
  durability: number;
  maxDurability: number;
  used: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface GameState {
  status: GameStatus;
  score: number;
  time: number;
  maxHeight: number;
  currentHeight: number;
  combo: number;
  totalHoldsUsed: number;
  totalSwings: number;
  perfectHits: number;
}

export interface ScoreResult {
  timeScore: number;
  techniqueScore: number;
  heightScore: number;
  comboBonus: number;
  totalScore: number;
  grade: string;
  timeUsed: number;
  maxHeight: number;
}

export interface IceWallConfig {
  width: number;
  height: number;
  holdCount: number;
  minHoldRadius: number;
  maxHoldRadius: number;
}

export type InputKey = 'q' | 'e' | 'a' | 'd' | 'arrowleft' | 'arrowright' | 'arrowup' | 'arrowdown' | ' ';
