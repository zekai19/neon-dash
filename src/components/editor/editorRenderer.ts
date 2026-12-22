import {
  CEILING_TILES,
  NO_CEILING_KILL_Y,
  SPEED_PORTAL_MAP,
  TILE_SIZE,
} from '../../engine/constants';
import type { LevelData, LevelObject, ObstacleType } from '../../types/game';

export type EditorTool = ObstacleType | 'select' | 'finish' | 'start_marker';

export interface EditorRenderState {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  level: LevelData;
  cameraX: number; // in tiles
  zoom: number; // 0.5 .. 1.75
  showGrid: boolean;
  selectedIndex: number | null;
  hoverCell: { x: number; y: number } | null;
  activeTool: EditorTool;
  testStartX: number;
}

export function getEditorGroundY(canvasHeight: number): number {
  return Math.max(260, canvasHeight - 76);
}

export function screenToGridCell(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  cameraX: number,
  zoom: number
): { x: number; y: number } {
  const px = clientX - rect.left;
  const py = clientY - rect.top;
  const tilePx = TILE_SIZE * zoom;
  const groundY = getEditorGroundY(rect.height);

  const worldX = cameraX + px / tilePx;
  const worldY = (groundY - py) / tilePx;

  return {
    x: Math.max(0, Math.floor(worldX)),
    y: Math.max(0, Math.min(NO_CEILING_KILL_Y - 2, Math.floor(worldY))),
  };
}

export function getDefaultSizeForType(type: ObstacleType): { w: number; h: number } {
  if (
    type === 'portal_ship' ||
    type === 'portal_cube' ||
    type === 'portal_ufo' ||
    type === 'portal_wave' ||
    type === 'portal_ball' ||
    type === 'portal_robot' ||
    type === 'portal_spider' ||
    type === 'portal_gravity_invert' ||
    type === 'portal_gravity_normal' ||
    type === 'portal_mini' ||
    type === 'portal_normal_size' ||
    type === 'portal_dual' ||
    type === 'portal_single'
  ) {
    return { w: 1.4, h: 3.2 };
  }
  if (
    type === 'portal_speed_05' ||
    type === 'portal_speed_1' ||
    type === 'portal_speed_2' ||
    type === 'portal_speed_3' ||
    type === 'portal_speed_4' ||
    type === 'portal_speed_5'
  ) {
    return { w: 1.8, h: 3.6 };
  }
  if (type === 'platform') {
    return { w: 3, h: 1 };
  }
  if (
    type === 'slope_up' ||
    type === 'slope_down' ||
    type === 'slope_up_ceil' ||
    type === 'slope_down_ceil'
  ) {
    return { w: 3, h: 2 };
  }
  return { w: 1, h: 1 };
}

export function renderEditorCanvas(state: EditorRenderState): void {
  const {
    ctx,
    width,
    height,
    level,
    cameraX,
    zoom,
    showGrid,
    selectedIndex,
    hoverCell,
    activeTool,
    testStartX,
  } = state;

  const tilePx = TILE_SIZE * zoom;
  const groundY = getEditorGroundY(height);
  const isNoCeiling = level.ceilingMode === 'no_ceiling';
  const maxGridY = isNoCeiling ? NO_CEILING_KILL_Y : CEILING_TILES;
  const ceilingY = groundY - maxGridY * tilePx;

  const worldToX = (wx: number) => (wx - cameraX) * tilePx;
  const worldToY = (wy: number) => groundY - wy * tilePx;

  const palette = level.colorStops[0] || {
    bgTop: '#050b2b',
    bgBottom: '#111b54',
    accent: '#00f0ff',
    ground: '#081036',
  };

  // 1. Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // 2. Out-of-bounds ceiling zone shading
  if (ceilingY > 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.fillRect(0, 0, width, ceilingY);
  }

  // 3. Snap-to-grid lines
  const startTileX = Math.max(0, Math.floor(cameraX));
  const endTileX = Math.ceil(cameraX + width / tilePx) + 1;

  if (showGrid) {
    ctx.save();
    for (let tx = startTileX; tx <= endTileX; tx++) {
      const sx = worldToX(tx);
      const isMajor = tx % 5 === 0;
      ctx.strokeStyle = isMajor ? 'rgba(0, 240, 255, 0.24)' : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = isMajor ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(sx, Math.max(0, ceilingY));
      ctx.lineTo(sx, groundY);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.75)';
        ctx.font = '600 10px Orbitron, sans-serif';
        ctx.fillText(`${tx}`, sx + 4, groundY + 16);
      }
    }

    for (let ty = 0; ty <= maxGridY; ty++) {
      const sy = worldToY(ty);
      if (sy < -10 || sy > height) continue;
      ctx.strokeStyle =
        ty === maxGridY
          ? isNoCeiling
            ? 'rgba(255, 23, 68, 0.75)'
            : 'rgba(255, 42, 133, 0.5)'
          : isNoCeiling && ty === CEILING_TILES
            ? 'rgba(0, 240, 255, 0.25)'
            : 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = ty === maxGridY ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.stroke();

      if (ty < maxGridY) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
        ctx.font = '600 10px Inter, sans-serif';
        ctx.fillText(`Y${ty}`, 6, sy - 4);
      }
    }
    ctx.restore();
  }

  // 4. Ground strip
  ctx.fillStyle = palette.ground;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(width, groundY);
  ctx.stroke();

  // 5. Player spawn indicator at x = 0
  const spawnX = worldToX(0);
  if (spawnX >= -tilePx && spawnX <= width) {
    ctx.save();
    ctx.strokeStyle = '#00f0ff';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(spawnX, Math.max(0, ceilingY));
    ctx.lineTo(spawnX, groundY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#00f0ff';
    ctx.font = '700 10px Orbitron, sans-serif';
    ctx.fillText(
      `BAŞLANGIÇ (${(level.startMode ?? 'cube').toUpperCase()})`,
      spawnX + 6,
      Math.max(18, ceilingY + 18)
    );
    ctx.restore();
  }

  // 6. Test Play Start X Marker
  if (testStartX > 0) {
    const tx = worldToX(testStartX);
    if (tx >= -20 && tx <= width + 20) {
      ctx.save();
      ctx.strokeStyle = '#10ff88';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx, Math.max(0, ceilingY));
      ctx.lineTo(tx, groundY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#10ff88';
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.fillText(`TEST X:${testStartX}`, tx + 6, Math.max(34, ceilingY + 34));
      ctx.restore();
    }
  }

  // 7. Finish Line / Goal
  const finishX = worldToX(level.length);
  if (finishX >= -60 && finishX <= width + 60) {
    ctx.save();
    const fGrad = ctx.createLinearGradient(finishX, 0, finishX + 36, 0);
    fGrad.addColorStop(0, 'rgba(16, 255, 136, 0.45)');
    fGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = fGrad;
    ctx.fillRect(finishX, Math.max(0, ceilingY), 36, groundY - Math.max(0, ceilingY));
    ctx.strokeStyle = '#10ff88';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(finishX, Math.max(0, ceilingY));
    ctx.lineTo(finishX, groundY);
    ctx.stroke();
    ctx.fillStyle = '#10ff88';
    ctx.font = '700 11px Orbitron, sans-serif';
    ctx.fillText(`BİTİŞ (${level.length})`, finishX + 6, Math.max(20, ceilingY + 20));
    ctx.restore();
  }

  // 8. Placed Obstacles
  for (let i = 0; i < level.obstacles.length; i++) {
    const obs = level.obstacles[i];
    const ow = obs.w ?? 1;
    if (obs.x + ow < cameraX - 2 || obs.x > endTileX + 2) continue;
    drawEditorObject(ctx, obs, worldToX, worldToY, tilePx, palette.accent, false);

    if (selectedIndex === i) {
      const sx = worldToX(obs.x);
      const sy = worldToY(obs.y + (obs.h ?? 1));
      const sw = ow * tilePx;
      const sh = (obs.h ?? 1) * tilePx;
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 3]);
      ctx.strokeRect(sx - 3, sy - 3, sw + 6, sh + 6);
      ctx.restore();
    }
  }

  // 9. Hover Ghost Preview
  if (hoverCell && activeTool !== 'select') {
    if (activeTool === 'finish') {
      const fx = worldToX(hoverCell.x);
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 255, 136, 0.75)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(fx, Math.max(0, ceilingY));
      ctx.lineTo(fx, groundY);
      ctx.stroke();
      ctx.restore();
    } else if (activeTool === 'start_marker') {
      const sx = worldToX(hoverCell.x);
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 255, 136, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, Math.max(0, ceilingY));
      ctx.lineTo(sx, groundY);
      ctx.stroke();
      ctx.restore();
    } else {
      const sz = getDefaultSizeForType(activeTool);
      const ghost: LevelObject = {
        type: activeTool,
        x: hoverCell.x,
        y: hoverCell.y,
        w: sz.w,
        h: sz.h,
      };
      drawEditorObject(ctx, ghost, worldToX, worldToY, tilePx, palette.accent, true);
    }
  }
}

function drawEditorObject(
  ctx: CanvasRenderingContext2D,
  obs: LevelObject,
  worldToX: (wx: number) => number,
  worldToY: (wy: number) => number,
  tilePx: number,
  accent: string,
  isGhost: boolean
): void {
  const w = (obs.w ?? 1) * tilePx;
  const h = (obs.h ?? 1) * tilePx;
  const x = worldToX(obs.x);
  const yTop = worldToY(obs.y + (obs.h ?? 1));
  const yBottom = worldToY(obs.y);

  ctx.save();
  if (isGhost) ctx.globalAlpha = 0.5;

  switch (obs.type) {
    case 'block':
    case 'platform': {
      ctx.fillStyle = obs.type === 'platform' ? '#131d3b' : '#0f142e';
      ctx.fillRect(x, yTop, w, h);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, yTop + 1, w - 2, h - 2);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = isGhost ? 0.35 : 0.7;
      ctx.fillRect(x + 2, yTop + 1, w - 4, 3);
      break;
    }
    case 'spike': {
      ctx.fillStyle = '#180826';
      ctx.beginPath();
      ctx.moveTo(x + 2, yBottom);
      ctx.lineTo(x + w / 2, yTop + 2);
      ctx.lineTo(x + w - 2, yBottom);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'spike_down': {
      ctx.fillStyle = '#180826';
      ctx.beginPath();
      ctx.moveTo(x + 2, yTop);
      ctx.lineTo(x + w / 2, yBottom - 2);
      ctx.lineTo(x + w - 2, yTop);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'pad_yellow':
    case 'pad_pink':
    case 'pad_red':
    case 'pad_blue': {
      const col =
        obs.type === 'pad_red'
          ? '#ff2a2a'
          : obs.type === 'pad_blue'
            ? '#00d4ff'
            : obs.type === 'pad_yellow'
              ? '#ffe600'
              : '#ff4fd8';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, yBottom - 2, w * 0.44, Math.max(6, tilePx * 0.22), 0, Math.PI, 0);
      ctx.fill();
      break;
    }
    case 'orb_yellow':
    case 'orb_pink':
    case 'orb_red':
    case 'orb_blue':
    case 'orb_black':
    case 'orb_green': {
      const isBlack = obs.type === 'orb_black';
      const col =
        obs.type === 'orb_red'
          ? '#ff2a2a'
          : obs.type === 'orb_blue'
            ? '#00d4ff'
            : obs.type === 'orb_green'
              ? '#22ff66'
              : isBlack
                ? '#e2e8f0'
                : obs.type === 'orb_yellow'
                  ? '#ffe600'
                  : '#ff4fd8';
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      const r = tilePx * 0.34;
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isBlack ? '#07070d' : col;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      if (isBlack) {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'slope_up':
    case 'slope_down':
    case 'slope_up_ceil':
    case 'slope_down_ceil': {
      ctx.fillStyle = '#111938';
      ctx.beginPath();
      if (obs.type === 'slope_up') {
        ctx.moveTo(x, yBottom);
        ctx.lineTo(x + w, yTop);
        ctx.lineTo(x + w, yBottom);
      } else if (obs.type === 'slope_down') {
        ctx.moveTo(x, yTop);
        ctx.lineTo(x + w, yBottom);
        ctx.lineTo(x, yBottom);
      } else if (obs.type === 'slope_up_ceil') {
        ctx.moveTo(x, yTop);
        ctx.lineTo(x + w, yTop);
        ctx.lineTo(x + w, yBottom);
      } else {
        ctx.moveTo(x, yTop);
        ctx.lineTo(x + w, yTop);
        ctx.lineTo(x, yBottom);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'trigger_move': {
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      // Dashed vertical activation line
      ctx.strokeStyle = 'rgba(255, 145, 0, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, yBottom + 40);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing MOVE trigger box
      ctx.fillStyle = '#2d1140';
      ctx.fillRect(x + 2, yTop + 2, w - 4, h - 4);
      ctx.strokeStyle = '#ff9100';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 2, yTop + 2, w - 4, h - 4);

      ctx.fillStyle = '#ffe600';
      ctx.font = '900 9px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`M G${obs.groupId ?? 1}`, cx, cy + 3);
      ctx.fillStyle = '#ff9100';
      ctx.font = '700 9px Inter, sans-serif';
      ctx.fillText(
        `(${obs.moveX ?? 0},${obs.moveY ?? 2})`,
        cx,
        yTop - 4
      );
      break;
    }
    case 'trigger_random': {
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      // Dashed purple vertical activation line
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, yBottom + 40);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing RANDOM EVENT trigger box
      ctx.fillStyle = '#240b3b';
      ctx.fillRect(x + 2, yTop + 2, w - 4, h - 4);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 2, yTop + 2, w - 4, h - 4);

      ctx.fillStyle = '#f5d0fe';
      ctx.font = '900 9px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RND', cx, cy + 3);
      ctx.fillStyle = '#c084fc';
      ctx.font = '700 9px Inter, sans-serif';
      const evLabel =
        obs.randomEvent === 'gravity'
          ? 'GRV'
          : obs.randomEvent === 'speed'
            ? 'SPD'
            : obs.randomEvent === 'mode'
              ? 'MOD'
              : obs.randomEvent === 'mini'
                ? 'MIN'
                : obs.randomEvent === 'move_group'
                  ? `MOV G${obs.groupId ?? 1}`
                  : obs.randomEvent === 'pulse'
                    ? 'SHK'
                    : 'ANY';
      ctx.fillText(`${evLabel} ${obs.randomChance ?? 100}%`, cx, yTop - 4);
      break;
    }
    case 'portal_dual':
    case 'portal_single': {
      const isDual = obs.type === 'portal_dual';
      const col = isDual ? '#ff8c00' : '#38bdf8';
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.42, h * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * (isDual ? 0.28 : 0.2), h * (isDual ? 0.34 : 0.24), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isDual ? '2X DUAL' : '1P TEK', cx, yTop - 5);
      break;
    }
    case 'portal_mini':
    case 'portal_normal_size': {
      const isMini = obs.type === 'portal_mini';
      const col = isMini ? '#ff4fd8' : '#10ff88';
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.42, h * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * (isMini ? 0.22 : 0.34), h * (isMini ? 0.25 : 0.38), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isMini ? '▼ MINI' : '▲ NORM', cx, yTop - 5);
      break;
    }
    case 'portal_speed_05':
    case 'portal_speed_1':
    case 'portal_speed_2':
    case 'portal_speed_3':
    case 'portal_speed_4':
    case 'portal_speed_5': {
      const cfg = SPEED_PORTAL_MAP[obs.type];
      const cx = x + w / 2;
      ctx.strokeStyle = cfg.color;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 3, yTop + 3, w - 6, h - 6);
      ctx.fillStyle = cfg.color;
      ctx.globalAlpha = isGhost ? 0.12 : 0.22;
      ctx.fillRect(x + 3, yTop + 3, w - 6, h - 6);
      ctx.globalAlpha = isGhost ? 0.5 : 0.98;
      ctx.fillStyle = obs.type === 'portal_speed_5' ? '#ffe600' : '#ffffff';
      ctx.font = '900 11px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(obs.type === 'portal_speed_5' ? '⚡5X' : cfg.label, cx, yTop - 5);
      break;
    }
    case 'portal_ship':
    case 'portal_cube':
    case 'portal_ufo':
    case 'portal_wave':
    case 'portal_ball':
    case 'portal_robot':
    case 'portal_spider':
    case 'portal_gravity_invert':
    case 'portal_gravity_normal': {
      const colors: Record<string, string> = {
        portal_ship: '#ff38b8',
        portal_cube: '#10ff88',
        portal_ufo: '#ff9f1c',
        portal_wave: '#00f0ff',
        portal_ball: '#ff4fd8',
        portal_robot: '#e2e8f0',
        portal_spider: '#b94dff',
        portal_gravity_invert: '#ffe600',
        portal_gravity_normal: '#00d4ff',
      };
      const labels: Record<string, string> = {
        portal_ship: 'SHIP',
        portal_cube: 'CUBE',
        portal_ufo: 'UFO',
        portal_wave: 'WAVE',
        portal_ball: 'BALL',
        portal_robot: 'ROBOT',
        portal_spider: 'SPIDER',
        portal_gravity_invert: '▲ GRAV',
        portal_gravity_normal: '▼ GRAV',
      };
      const col = colors[obs.type];
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.42, h * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.globalAlpha = isGhost ? 0.15 : 0.25;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.32, h * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = isGhost ? 0.5 : 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[obs.type], cx, yTop - 5);
      break;
    }
  }

  // Draw Group ID badge on any tagged object (for Move Triggers)
  if (!isGhost && obs.type !== 'trigger_move' && obs.type !== 'trigger_random' && obs.groupId && obs.groupId > 0) {
    ctx.fillStyle = '#ff9100';
    ctx.fillRect(x + 2, yTop + 2, 22, 13);
    ctx.fillStyle = '#090b18';
    ctx.font = '900 9px Orbitron, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`G${obs.groupId}`, x + 4, yTop + 12);
  }

  ctx.restore();
}
