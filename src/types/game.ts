export type GameMode =
  | 'cube'
  | 'ship'
  | 'ufo'
  | 'wave'
  | 'ball'
  | 'robot'
  | 'spider';
export type GravityDir = 1 | -1; // 1 = normal (down), -1 = inverted (up)

export type ObstacleType =
  | 'block'
  | 'platform'
  | 'spike'
  | 'spike_down'
  | 'slope_up'
  | 'slope_down'
  | 'slope_up_ceil'
  | 'slope_down_ceil'
  | 'pad_yellow'
  | 'pad_pink'
  | 'pad_red'
  | 'pad_blue'
  | 'orb_yellow'
  | 'orb_pink'
  | 'orb_red'
  | 'orb_blue'
  | 'orb_black'
  | 'orb_green'
  | 'portal_ship'
  | 'portal_cube'
  | 'portal_ufo'
  | 'portal_wave'
  | 'portal_ball'
  | 'portal_robot'
  | 'portal_spider'
  | 'portal_gravity_invert'
  | 'portal_gravity_normal'
  | 'portal_mini'
  | 'portal_normal_size'
  | 'portal_dual'
  | 'portal_single'
  | 'portal_speed_05'
  | 'portal_speed_1'
  | 'portal_speed_2'
  | 'portal_speed_3'
  | 'portal_speed_4'
  | 'portal_speed_5'
  | 'trigger_move'
  | 'trigger_random';

export type RandomEventType =
  | 'any'
  | 'gravity'
  | 'speed'
  | 'mode'
  | 'mini'
  | 'move_group'
  | 'pulse';

export interface LevelObstacle {
  type: ObstacleType;
  /** X position in tiles from level start */
  x: number;
  /** Y position in tiles above floor (0 = sitting on floor) */
  y: number;
  /** Width in tiles (defaults to 1) */
  w?: number;
  /** Height in tiles (defaults to 1) */
  h?: number;
  /** Optional Move Trigger group ID (1..99) for blocks/spikes or target group on trigger_move */
  groupId?: number;
  /** Horizontal move delta in tiles (only for trigger_move) */
  moveX?: number;
  /** Vertical move delta in tiles (only for trigger_move) */
  moveY?: number;
  /** Move animation duration in seconds (only for trigger_move) */
  moveDuration?: number;
  /** Event pool for trigger_random ('any' picks randomly from all events) */
  randomEvent?: RandomEventType;
  /** Trigger probability percentage 10..100 (only for trigger_random, defaults to 100) */
  randomChance?: number;
}

/** Standard alias for level objects used in both built-in levels and Level Editor */
export type LevelObject = LevelObstacle;

export interface ColorStop {
  /** Progress ratio 0..1 where this palette activates */
  at: number;
  bgTop: string;
  bgBottom: string;
  accent: string;
  ground: string;
}

export type MusicTheme = 'synthwave' | 'cyberpunk' | 'hyperspace' | 'every_end' | 'code_red';

export interface LevelData {
  id: string;
  name: string;
  subtitle: string;
  difficulty: 'Kolay' | 'Orta' | 'Zor' | 'Extreme';
  bpm: number;
  /** Total level length in tiles */
  length: number;
  /** Speed multiplier relative to BPM base speed */
  speedMultiplier?: number;
  /** Optional starting mode (defaults to 'cube') */
  startMode?: GameMode;
  /** 'ceiling' = classic ceiling at y=10; 'no_ceiling' = open sky with high spike kill platform */
  ceilingMode?: 'ceiling' | 'no_ceiling';
  /** Musical scale/key preset for Web Audio synth */
  musicTheme: MusicTheme;
  colorStops: ColorStop[];
  obstacles: LevelObstacle[];
  /** True for user-created custom levels stored in localStorage */
  isCustom?: boolean;
}

export type LevelRating = 'siradan' | 'epic' | 'legendary' | 'mythic';

export interface CommunityLevel {
  id: string;
  author: string;
  createdAt: string;
  plays: number;
  likes: number;
  rating?: LevelRating;
  level: LevelData;
}

export type CubePattern =
  | 'classic'
  | 'core'
  | 'cross'
  | 'cyber'
  | 'eye'
  | 'star'
  | 'smiley'
  | 'bot_eyes'
  | 'tnt';

export interface PlayerCustomization {
  primaryColor: string;
  secondaryColor: string;
  pattern: CubePattern;
}

export interface LevelProgress {
  bestPercent: number;
  practiceBestPercent: number;
  attempts: number;
  completed: boolean;
}

export interface Checkpoint {
  x: number;
  y: number;
  vy: number;
  mode: GameMode;
  gravityDir: GravityDir;
  rotation: number;
  mini: boolean;
  speedMult: number;
  speedLabel: string;
  dual?: boolean;
  dualY?: number;
  dualVy?: number;
  dualGravityDir?: GravityDir;
  dualRotation?: number;
}

export interface PlayerState {
  x: number; // in tiles
  y: number; // bottom edge in tiles (0 = floor)
  vy: number; // tiles/s
  rotation: number; // radians
  mode: GameMode;
  gravityDir: GravityDir;
  mini: boolean;
  speedMult: number;
  speedLabel: string;
  onGround: boolean;
  dead: boolean;
  won: boolean;
}

export interface Particle {
  x: number; // world tiles
  y: number; // world tiles
  vx: number; // tiles/s
  vy: number; // tiles/s
  size: number; // pixels
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  shape: 'square' | 'triangle' | 'ring';
}

export interface GameHUDState {
  progress: number; // 0..100
  attempt: number;
  mode: GameMode;
  gravityDir: GravityDir;
  mini: boolean;
  dual?: boolean;
  speedLabel: string;
  practiceMode: boolean;
  checkpointCount: number;
  paused: boolean;
  won: boolean;
  bestPercent: number;
  eventBanner?: string | null;
}
