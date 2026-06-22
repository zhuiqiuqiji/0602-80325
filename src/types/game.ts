export type GameStatus = 'idle' | 'playing' | 'paused' | 'won' | 'failed';

export type HoldType = 'normal' | 'fragile' | 'bonus' | 'overhang' | 'crack';

export type DifficultyGrade = 'WI1' | 'WI2' | 'WI3' | 'WI4' | 'WI5' | 'WI6' | 'WI7';

export type GameMode = 'training' | 'competition';

export type MapId = 'rockies' | 'alps' | 'iceland';

export interface AxeState {
  x: number;
  y: number;
  isStuck: boolean;
  isSwinging: boolean;
  angle: number;
  swingProgress: number;
  targetHold: IceHold | null;
  velocity: { x: number; y: number };
  penetrationDepth: number;
  swingPower: number;
}

export interface FootState {
  x: number;
  y: number;
  isKicked: boolean;
  isKicking: boolean;
  angle: number;
  kickProgress: number;
  targetHold: IceHold | null;
  friction: number;
  kickPower: number;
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
  stamina: number;
  maxStamina: number;
  fallCount: number;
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
  iceQuality: number;
  crackDepth: number;
  isOverhang: boolean;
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

export interface IceMap {
  id: MapId;
  name: string;
  description: string;
  emoji: string;
  baseDifficulty: DifficultyGrade;
  height: number;
  width: number;
  holdDensity: number;
  iceQualityBase: number;
  temperatureRange: { min: number; max: number };
  sunExposure: number;
  backgroundColor: string;
  iceColor: string;
  holdColors: { normal: string; bonus: string; fragile: string };
  unlocked: boolean;
  bestScore: number;
}

export interface DifficultyConfig {
  grade: DifficultyGrade;
  name: string;
  description: string;
  holdCountMultiplier: number;
  holdSizeMultiplier: number;
  iceQualityMultiplier: number;
  fragileHoldChance: number;
  overhangChance: number;
  staminaDrainRate: number;
  scoreMultiplier: number;
}

export interface Equipment {
  id: string;
  name: string;
  type: 'axe' | 'crampons' | 'rope' | 'helmet';
  tier: number;
  stats: {
    penetration?: number;
    grip?: number;
    durability?: number;
    safety?: number;
    speed?: number;
  };
  price: number;
  owned: boolean;
  equipped: boolean;
  description: string;
  emoji: string;
}

export interface IceConditions {
  temperature: number;
  sunIntensity: number;
  timeOfDay: number;
  iceQualityModifier: number;
  meltRate: number;
  visibility: number;
}

export interface PlayerProgress {
  coins: number;
  totalScore: number;
  gamesPlayed: number;
  unlockedMaps: MapId[];
  equipment: Equipment[];
  bestScores: Record<MapId, number>;
  currentAxe: string;
  currentCrampons: string;
  currentRope: string;
  currentHelmet: string;
}

export interface TrainingMode {
  type: 'endurance' | 'technique' | 'speed' | 'route';
  target: number;
  progress: number;
  reward: number;
}

export interface CompetitionMode {
  round: number;
  totalRounds: number;
  opponents: { name: string; progress: number; avatar: string }[];
  timeLimit: number;
  currentRank: number;
}
