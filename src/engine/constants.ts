export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const TILE_SIZE = 48;
export const GROUND_SCREEN_Y = 584; // Y pixel on logical canvas where y=0 sits
export const CEILING_TILES = 10; // Ceiling height in tiles (y = 10)

/** Fixed physics timestep (120Hz) for deterministic physics across 60/120/144Hz monitors */
export const FIXED_DT = 1 / 120;
export const MAX_FRAME_DT = 0.05;

/** Player hitbox size in tiles */
export const PLAYER_SIZE = 1.0;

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
export const ORB_YELLOW_VEL = 19.6;
export const ORB_PINK_VEL = 15.8;

/** Respawn delay in seconds (0.6s instant respawn) */
export const RESPAWN_DELAY = 0.6;

/** Camera X offset of player from left edge (in tiles) */
export const PLAYER_SCREEN_X_TILES = 6.2;

/** Base horizontal speed formula synced to BPM */
export function getTilesPerSecond(bpm: number, multiplier = 1.0): number {
  return (bpm / 60) * 4.6 * multiplier;
}
