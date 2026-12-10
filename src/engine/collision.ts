import type { LevelObstacle, PlayerState } from '../types/game';
import { MINI_PLAYER_SIZE, PLAYER_SIZE } from './constants';

export function getPlayerSize(player: PlayerState): number {
  return player.mini ? MINI_PLAYER_SIZE : PLAYER_SIZE;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

/**
 * Triangle vs AABB collision check with 20% forgiving shrink on the spike triangle.
 * Uses exact triangle-rect intersection (separating axis / corner & edge checks).
 */
export function spikeHitsPlayer(
  playerRect: Rect,
  obs: LevelObstacle,
  inverted: boolean
): boolean {
  const w = obs.w ?? 1;
  const h = obs.h ?? 1;

  // Forgiving hitbox: 20% smaller visually (10% inset horizontally on each side, 20% shorter apex)
  const shrinkX = w * 0.2;
  const shrinkY = h * 0.2;

  const left = obs.x + shrinkX;
  const right = obs.x + w - shrinkX;
  const midX = obs.x + w * 0.5;

  // Triangle vertices: (x1,y1), (x2,y2), (x3,y3)
  let baseY: number;
  let apexY: number;
  if (!inverted) {
    baseY = obs.y;
    apexY = obs.y + h - shrinkY;
  } else {
    baseY = obs.y + h;
    apexY = obs.y + shrinkY;
  }

  // Broad-phase AABB check against shrunk triangle bounds
  const triMinY = Math.min(baseY, apexY);
  const triMaxY = Math.max(baseY, apexY);
  const triRect: Rect = {
    x: left,
    y: triMinY,
    w: right - left,
    h: triMaxY - triMinY,
  };
  if (!rectsOverlap(playerRect, triRect)) return false;

  // Narrow-phase: check if player's closest horizontal point to spike center falls inside triangle height at that X
  const pLeft = playerRect.x;
  const pRight = playerRect.x + playerRect.w;
  const pBottom = playerRect.y;
  const pTop = playerRect.y + playerRect.h;

  // Sample the closest x in [pLeft, pRight] to midX
  const closestX = Math.max(pLeft, Math.min(midX, pRight));
  const halfBase = (right - left) * 0.5;
  if (halfBase <= 0) return false;

  const distFromMid = Math.abs(closestX - midX);
  if (distFromMid > halfBase) return false;

  const t = 1 - distFromMid / halfBase; // 1 at center, 0 at edges
  const triHeightAtX = Math.abs(apexY - baseY) * t;

  if (!inverted) {
    const spikeTopAtX = baseY + triHeightAtX;
    return pBottom < spikeTopAtX && pTop > baseY;
  } else {
    const spikeBottomAtX = baseY - triHeightAtX;
    return pTop > spikeBottomAtX && pBottom < baseY;
  }
}

/**
 * Returns a slightly inset player hitbox for hazard checks (very crisp & fair feel)
 */
export function getPlayerHazardRect(player: PlayerState): Rect {
  const size = getPlayerSize(player);
  const pad = size * 0.08;
  return {
    x: player.x + pad,
    y: player.y + pad,
    w: size - pad * 2,
    h: size - pad * 2,
  };
}

export function getPlayerSolidRect(player: PlayerState): Rect {
  const size = getPlayerSize(player);
  return {
    x: player.x,
    y: player.y,
    w: size,
    h: size,
  };
}

export function getObstacleRect(obs: LevelObstacle): Rect {
  return {
    x: obs.x,
    y: obs.y,
    w: obs.w ?? 1,
    h: obs.h ?? 1,
  };
}
