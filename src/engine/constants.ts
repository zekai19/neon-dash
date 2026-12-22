export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const TILE_SIZE = 48;
export const GROUND_SCREEN_Y = 584; // Y pixel on logical canvas where y=0 sits
export const CEILING_TILES = 10; // Ceiling height in tiles (y = 10)
export const NO_CEILING_KILL_Y = 24; // High-altitude lethal spike platform Y in ceilingless mode

/** Fixed physics timestep (120Hz) for deterministic physics across 60/120/144Hz monitors */
export const FIXED_DT = 1 / 120;
export const MAX_FRAME_DT = 0.05;

/** Player hitbox size in tiles */
export const PLAYER_SIZE = 1.0;
export const MINI_PLAYER_SIZE = 0.6;

/** Speed portal multipliers (relative to level base BPM speed) */
export const SPEED_PORTAL_MAP = {
  portal_speed_05: { mult: 0.78, label: '0.5x', color: '#ff9f1c' },
  portal_speed_1: { mult: 1.0, label: '1x', color: '#38bdf8' },
  portal_speed_2: { mult: 1.28, label: '2x', color: '#10ff88' },
  portal_speed_3: { mult: 1.58, label: '3x', color: '#ff4fd8' },
  portal_speed_4: { mult: 1.92, label: '4x', color: '#ff2a55' },
  portal_speed_5: { mult: 2.35, label: '5x', color: '#ffe600' },
} as const;

/** Cube physics (in tiles / second) */
export const CUBE_GRAVITY = -76.0;
export const CUBE_JUMP_VEL = 19.8;
export const CUBE_MAX_FALL_VEL = 28.0;
export const CUBE_ROTATION_SPEED = 6.2; // rad/s (~355 deg/s)

/** Ship physics (in tiles / second) */
export const SHIP_GRAVITY = -28.0;
export const SHIP_THRUST = 62.0; // opposes gravityDir
export const SHIP_MAX_VEL = 11.5;

/** UFO physics (flappy-style mid-air hops) */
export const UFO_GRAVITY = -46.0;
export const UFO_JUMP_VEL = 13.8;
export const UFO_MAX_FALL_VEL = 17.0;

/** Ball physics (gravity flip on ground) */
export const BALL_GRAVITY = -64.0;
export const BALL_MAX_FALL_VEL = 24.0;
export const BALL_ROTATION_SPEED = 9.5;

/** Robot physics (variable-height hold jump) */
export const ROBOT_GRAVITY = -72.0;
export const ROBOT_JUMP_INITIAL_VEL = 13.5;
export const ROBOT_BOOST_ACCEL = 58.0;
export const ROBOT_MAX_BOOST_TIME = 0.21;

/** Spider physics (instant vertical teleport) */
export const SPIDER_GRAVITY = -76.0;
export const SPIDER_MAX_FALL_VEL = 28.0;

/** Interactive elements */
export const PAD_YELLOW_VEL = 25.2;
export const PAD_PINK_VEL = 17.6;
export const PAD_RED_VEL = 31.5;
export const PAD_BLUE_VEL = 12.5;
export const ORB_YELLOW_VEL = 19.6;
export const ORB_PINK_VEL = 15.8;
export const ORB_RED_VEL = 25.5;
export const ORB_BLUE_VEL = 11.5;
export const ORB_BLACK_VEL = 26.5;
export const ORB_GREEN_VEL = 21.0;

/** Respawn delay in seconds (0.6s instant respawn) */
export const RESPAWN_DELAY = 0.6;

/** Camera X offset of player from left edge (in tiles) */
export const PLAYER_SCREEN_X_TILES = 6.2;

/** Base horizontal speed formula synced to BPM */
export function getTilesPerSecond(bpm: number, multiplier = 1.0): number {
  return (bpm / 60) * 4.6 * multiplier;
}
