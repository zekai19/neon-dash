import type {
  Checkpoint,
  ColorStop,
  LevelData,
  LevelObstacle,
  Particle,
  PlayerCustomization,
  PlayerState,
} from '../types/game';
import {
  CEILING_TILES,
  GROUND_SCREEN_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MINI_PLAYER_SIZE,
  NO_CEILING_KILL_Y,
  PLAYER_SCREEN_X_TILES,
  PLAYER_SIZE,
  SPEED_PORTAL_MAP,
  TILE_SIZE,
} from './constants';

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHex(a);
  const [r2, g2, b2] = parseHex(b);
  const r = Math.round(r1 + (r2 - r1) * t);
  const g = Math.round(g1 + (g2 - g1) * t);
  const bl = Math.round(b1 + (b2 - b1) * t);
  return `rgb(${r}, ${g}, ${bl})`;
}

function getInterpolatedPalette(stops: ColorStop[], progress: number): ColorStop {
  if (stops.length === 0) {
    return {
      at: 0,
      bgTop: '#060a24',
      bgBottom: '#141242',
      accent: '#00f0ff',
      ground: '#0a1030',
    };
  }
  if (progress <= stops[0].at) return stops[0];
  for (let i = 0; i < stops.length - 1; i++) {
    const cur = stops[i];
    const next = stops[i + 1];
    if (progress >= cur.at && progress <= next.at) {
      const span = Math.max(0.0001, next.at - cur.at);
      const t = (progress - cur.at) / span;
      return {
        at: progress,
        bgTop: lerpColor(cur.bgTop, next.bgTop, t),
        bgBottom: lerpColor(cur.bgBottom, next.bgBottom, t),
        accent: lerpColor(cur.accent, next.accent, t),
        ground: lerpColor(cur.ground, next.ground, t),
      };
    }
  }
  return stops[stops.length - 1];
}

export function drawCubeIcon(
  ctx: CanvasRenderingContext2D,
  size: number,
  custom: PlayerCustomization
): void {
  const half = size / 2;

  // Outer glow border
  ctx.fillStyle = custom.primaryColor;
  ctx.fillRect(-half, -half, size, size);

  // Dark inner bevel
  ctx.fillStyle = '#090b18';
  ctx.fillRect(-half + 4, -half + 4, size - 8, size - 8);

  // Inner colored frame
  ctx.fillStyle = custom.primaryColor;
  ctx.fillRect(-half + 7, -half + 7, size - 14, size - 14);

  // Pattern
  ctx.fillStyle = custom.secondaryColor;
  ctx.strokeStyle = custom.secondaryColor;
  ctx.lineWidth = 3;

  switch (custom.pattern) {
    case 'classic': {
      // Classic GD eyes & grin
      const eyeW = size * 0.16;
      const eyeH = size * 0.16;
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-size * 0.24, -size * 0.2, eyeW, eyeH);
      ctx.fillRect(size * 0.08, -size * 0.2, eyeW, eyeH);
      ctx.fillStyle = custom.secondaryColor;
      ctx.fillRect(-size * 0.21, -size * 0.17, eyeW * 0.65, eyeH * 0.65);
      ctx.fillRect(size * 0.11, -size * 0.17, eyeW * 0.65, eyeH * 0.65);
      // Mouth
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-size * 0.24, size * 0.08, size * 0.48, size * 0.13);
      ctx.fillStyle = custom.secondaryColor;
      ctx.fillRect(-size * 0.2, size * 0.11, size * 0.4, size * 0.07);
      break;
    }
    case 'core': {
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-size * 0.22, -size * 0.22, size * 0.44, size * 0.44);
      ctx.fillStyle = custom.secondaryColor;
      ctx.fillRect(-size * 0.14, -size * 0.14, size * 0.28, size * 0.28);
      break;
    }
    case 'cross': {
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-size * 0.3, -size * 0.09, size * 0.6, size * 0.18);
      ctx.fillRect(-size * 0.09, -size * 0.3, size * 0.18, size * 0.6);
      ctx.fillStyle = custom.secondaryColor;
      ctx.fillRect(-size * 0.25, -size * 0.05, size * 0.5, size * 0.1);
      ctx.fillRect(-size * 0.05, -size * 0.25, size * 0.1, size * 0.5);
      break;
    }
    case 'cyber': {
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-size * 0.28, -size * 0.12, size * 0.56, size * 0.24);
      ctx.fillStyle = custom.secondaryColor;
      ctx.fillRect(-size * 0.24, -size * 0.05, size * 0.48, size * 0.1);
      break;
    }
    case 'eye': {
      ctx.fillStyle = '#090b18';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = custom.secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-size * 0.05, -size * 0.05, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'star': {
      ctx.fillStyle = '#090b18';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.28);
      ctx.lineTo(size * 0.28, 0);
      ctx.lineTo(0, size * 0.28);
      ctx.lineTo(-size * 0.28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = custom.secondaryColor;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.18);
      ctx.lineTo(size * 0.18, 0);
      ctx.lineTo(0, size * 0.18);
      ctx.lineTo(-size * 0.18, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'smiley': {
      // Dark inner face plate
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-half * 0.72, -half * 0.72, size * 0.72, size * 0.72);
      // Two bright smiling eyes
      ctx.fillStyle = custom.secondaryColor;
      ctx.beginPath();
      ctx.arc(-size * 0.16, -size * 0.11, size * 0.085, 0, Math.PI * 2);
      ctx.arc(size * 0.16, -size * 0.11, size * 0.085, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-size * 0.18, -size * 0.13, size * 0.03, 0, Math.PI * 2);
      ctx.arc(size * 0.14, -size * 0.13, size * 0.03, 0, Math.PI * 2);
      ctx.fill();
      // Big cheerful smile
      ctx.strokeStyle = custom.secondaryColor;
      ctx.lineWidth = Math.max(2, size * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, size * 0.02, size * 0.2, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      break;
    }
    case 'bot_eyes': {
      // Sleek dark visor panel (only 2 glowing eyes, no mouth)
      ctx.fillStyle = '#090b18';
      ctx.fillRect(-half * 0.76, -size * 0.24, size * 0.76, size * 0.42);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-half * 0.76, -size * 0.24, size * 0.76, size * 0.42);
      // Two glowing rectangular robot eyes
      ctx.fillStyle = custom.secondaryColor;
      ctx.fillRect(-size * 0.27, -size * 0.14, size * 0.2, size * 0.22);
      ctx.fillRect(size * 0.07, -size * 0.14, size * 0.2, size * 0.22);
      // Bright inner pupils/highlights
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-size * 0.22, -size * 0.09, size * 0.08, size * 0.08);
      ctx.fillRect(size * 0.12, -size * 0.09, size * 0.08, size * 0.08);
      break;
    }
    case 'tnt': {
      // Classic TNT dynamite block look
      ctx.fillStyle = '#d91e2b';
      ctx.fillRect(-half + 2, -half + 2, size - 4, size - 4);
      // Subtle vertical dynamite stick dividers
      ctx.fillStyle = '#99111b';
      ctx.fillRect(-size * 0.18, -half + 2, size * 0.05, size - 4);
      ctx.fillRect(size * 0.13, -half + 2, size * 0.05, size - 4);
      // Crisp white middle label strip
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-half + 2, -size * 0.19, size - 4, size * 0.38);
      // Bold TNT text
      ctx.fillStyle = '#090b18';
      ctx.font = `900 ${Math.max(8, Math.round(size * 0.29))}px Orbitron, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, size * 0.01);
      ctx.textBaseline = 'alphabetic';
      break;
    }
  }

  // Crisp bright outline
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(-half + 1, -half + 1, size - 2, size - 2);
}

export interface SpiderBeam {
  x: number;
  y1: number;
  y2: number;
  alpha: number;
}

export interface RenderParams {
  ctx: CanvasRenderingContext2D;
  level: LevelData;
  player: PlayerState;
  dualPlayer?: PlayerState | null;
  custom: PlayerCustomization;
  particles: Particle[];
  checkpoints: Checkpoint[];
  attempt: number;
  beatPulse: number;
  shakeOffset: { x: number; y: number };
  time: number;
  triggeredOrbs: Set<number>;
  waveTrail?: { x: number; y: number }[];
  dualWaveTrail?: { x: number; y: number }[];
  spiderBeams?: SpiderBeam[];
  objectOffsets?: { x: number; y: number }[];
  cameraY?: number;
}

export function renderGame(params: RenderParams): void {
  const {
    ctx,
    level,
    player,
    dualPlayer = null,
    custom,
    particles,
    checkpoints,
    attempt,
    beatPulse,
    shakeOffset,
    time,
    triggeredOrbs,
    waveTrail = [],
    dualWaveTrail = [],
    spiderBeams = [],
    objectOffsets = [],
    cameraY = 0,
  } = params;

  const progress = Math.max(0, Math.min(1, player.x / level.length));
  const palette = getInterpolatedPalette(level.colorStops, progress);

  const cameraX = player.x - PLAYER_SCREEN_X_TILES;
  const worldToScreenX = (wx: number) => (wx - cameraX) * TILE_SIZE;
  const worldToScreenY = (wy: number) => GROUND_SCREEN_Y - (wy - cameraY) * TILE_SIZE;
  const groundScreenY = worldToScreenY(0);

  ctx.save();
  ctx.translate(shakeOffset.x, shakeOffset.y);

  // 1. Dynamic Background Gradient (blue -> purple -> crimson transitions)
  const bgGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
  bgGrad.addColorStop(0, palette.bgTop);
  bgGrad.addColorStop(1, palette.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-20, -20, LOGICAL_WIDTH + 40, LOGICAL_HEIGHT + 40);

  // Subtle BPM radial pulse glow in center-back
  const pulseAlpha = 0.08 + beatPulse * 0.14;
  const radial = ctx.createRadialGradient(
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.45,
    40,
    LOGICAL_WIDTH * 0.5,
    LOGICAL_HEIGHT * 0.45,
    LOGICAL_WIDTH * 0.65
  );
  radial.addColorStop(0, palette.accent);
  radial.addColorStop(1, 'transparent');
  ctx.save();
  ctx.globalAlpha = pulseAlpha;
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  ctx.restore();

  // 2. Parallax Geometric Background Layer 1 (Large distant squares/diamonds)
  drawParallaxLayer(ctx, cameraX * 0.15, 220, palette.accent, 0.08 + beatPulse * 0.06, 'diamond');
  // Parallax Layer 2 (Mid-distance neon wireframe pillars)
  drawParallaxLayer(ctx, cameraX * 0.35, 140, palette.accent, 0.11 + beatPulse * 0.05, 'pillar');

  // 2.5. High-Speed Neon Streak Lines (3x / 4x / 5x Speed)
  if (player.speedMult >= 1.5) {
    const intensity = Math.min(1, (player.speedMult - 1.35) / 1.0);
    const lineCount = Math.floor(8 + intensity * 16);
    ctx.save();
    ctx.strokeStyle = player.speedMult >= 2.2 ? '#ffe600' : palette.accent;
    ctx.globalAlpha = 0.14 + intensity * 0.22;
    ctx.lineWidth = player.speedMult >= 2.2 ? 2.2 : 1.5;
    for (let s = 0; s < lineCount; s++) {
      const seed = (s * 197) % 1000;
      const sy = 90 + ((seed * 3.1) % (GROUND_SCREEN_Y - 120));
      const len = 70 + (seed % 140) * (0.6 + intensity);
      const sx =
        LOGICAL_WIDTH - (((time * (950 + player.speedMult * 500) + seed * 17) % (LOGICAL_WIDTH + 300)) - 150);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + len, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Ceiling bar (classic ceiling at y = CEILING_TILES, OR high-altitude lethal spike platform in no_ceiling mode)
  const isNoCeiling = level.ceilingMode === 'no_ceiling';
  const ceilingScreenY = worldToScreenY(isNoCeiling ? NO_CEILING_KILL_Y : CEILING_TILES);
  if (isNoCeiling) {
    // Draw deadly high-altitude spike platform when within view
    if (ceilingScreenY > -120) {
      ctx.save();
      ctx.fillStyle = '#1b040c';
      ctx.fillRect(0, -40, LOGICAL_WIDTH, Math.max(0, ceilingScreenY + 40));

      ctx.shadowColor = '#ff1744';
      ctx.shadowBlur = 14 + beatPulse * 8;
      ctx.strokeStyle = '#ff1744';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, ceilingScreenY);
      ctx.lineTo(LOGICAL_WIDTH, ceilingScreenY);
      ctx.stroke();

      // Downward lethal spikes hanging from the high platform
      const spikeW = TILE_SIZE;
      const spikeH = TILE_SIZE * 0.75;
      const startOffset = -((cameraX * spikeW) % spikeW);
      for (let sx = startOffset - spikeW; sx < LOGICAL_WIDTH + spikeW; sx += spikeW) {
        ctx.fillStyle = '#240511';
        ctx.beginPath();
        ctx.moveTo(sx + 2, ceilingScreenY);
        ctx.lineTo(sx + spikeW / 2, ceilingScreenY + spikeH);
        ctx.lineTo(sx + spikeW - 2, ceilingScreenY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ff1744';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }
  } else {
    const showStrongCeiling =
      player.mode === 'ship' ||
      player.mode === 'ufo' ||
      player.mode === 'wave' ||
      player.mode === 'ball' ||
      player.mode === 'spider' ||
      player.gravityDir === -1;
    ctx.save();
    ctx.fillStyle = palette.ground;
    ctx.globalAlpha = showStrongCeiling ? 0.92 : 0.38;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, ceilingScreenY);
    ctx.globalAlpha = showStrongCeiling ? 0.95 : 0.35;
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = showStrongCeiling ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, ceilingScreenY);
    ctx.lineTo(LOGICAL_WIDTH, ceilingScreenY);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Floating "ATTEMPT N" world text near start
  const attemptScreenX = worldToScreenX(4.5);
  if (attemptScreenX > -400 && attemptScreenX < LOGICAL_WIDTH + 200) {
    ctx.save();
    ctx.font = '900 44px Orbitron, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.textAlign = 'center';
    ctx.fillText(`ATTEMPT ${attempt}`, attemptScreenX, worldToScreenY(4.6));
    ctx.restore();
  }

  // 5. Finish Line Wall
  const finishX = worldToScreenX(level.length);
  if (finishX < LOGICAL_WIDTH + 100) {
    const wallTop = Math.min(0, ceilingScreenY);
    const fGrad = ctx.createLinearGradient(finishX, wallTop, finishX + 60, wallTop);
    fGrad.addColorStop(0, palette.accent);
    fGrad.addColorStop(1, 'transparent');
    ctx.save();
    ctx.globalAlpha = 0.45 + beatPulse * 0.25;
    ctx.fillStyle = fGrad;
    ctx.fillRect(finishX, wallTop, 60, groundScreenY - wallTop);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(finishX, wallTop);
    ctx.lineTo(finishX, groundScreenY);
    ctx.stroke();
    ctx.restore();
  }

  // 6. Obstacles (culled to visible viewport)
  const minVisibleX = cameraX - 3;
  const maxVisibleX = cameraX + LOGICAL_WIDTH / TILE_SIZE + 3;

  for (let i = 0; i < level.obstacles.length; i++) {
    const rawObs = level.obstacles[i];
    if (rawObs.type === 'trigger_move' || rawObs.type === 'trigger_random') continue;
    const off = objectOffsets[i];
    const effX = rawObs.x + (off ? off.x : 0);
    const effY = rawObs.y + (off ? off.y : 0);
    const ow = rawObs.w ?? 1;
    if (effX + ow < minVisibleX || effX > maxVisibleX) continue;
    const obs =
      off && (off.x !== 0 || off.y !== 0) ? { ...rawObs, x: effX, y: effY } : rawObs;
    drawObstacle(
      ctx,
      obs,
      worldToScreenX,
      worldToScreenY,
      palette.accent,
      beatPulse,
      time,
      triggeredOrbs.has(i)
    );
  }

  // 7. Practice Mode Checkpoints (Green Glowing Diamonds)
  for (const cp of checkpoints) {
    if (cp.x < minVisibleX || cp.x > maxVisibleX) continue;
    const cx = worldToScreenX(cp.x + 0.5);
    const cy = worldToScreenY(cp.y + 0.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(time * 4) * 0.15);
    ctx.shadowColor = '#10ff88';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#10ff88';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // 8. Ground Floor with scrolling neon grid
  if (groundScreenY < LOGICAL_HEIGHT + 10) {
    drawGround(ctx, cameraX, palette.ground, palette.accent, beatPulse, groundScreenY);
  }

  // 9. Particles
  for (const p of particles) {
    const px = worldToScreenX(p.x);
    const py = worldToScreenY(p.y);
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.translate(px, py);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'triangle') {
        const s = p.size * 0.65;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s, s);
        ctx.lineTo(-s, s);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }
    }
    ctx.restore();
  }

  // 9.5. Wave Neon Laser Trails (Primary & Dual) & Spider Teleport Beams
  const drawWaveLaser = (pts: { x: number; y: number }[], color: string) => {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const sx = worldToScreenX(pt.x);
      const sy = worldToScreenY(pt.y);
      if (idx === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  };
  drawWaveLaser(waveTrail, custom.primaryColor);
  drawWaveLaser(dualWaveTrail, custom.secondaryColor);

  for (const beam of spiderBeams) {
    const bx = worldToScreenX(beam.x);
    const by1 = worldToScreenY(beam.y1);
    const by2 = worldToScreenY(beam.y2);
    ctx.save();
    ctx.globalAlpha = Math.max(0, beam.alpha);
    ctx.shadowColor = '#b94dff';
    ctx.shadowBlur = 20;
    ctx.strokeStyle = '#b94dff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(bx, by1);
    ctx.lineTo(bx, by2);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // 10. Player & Optional Dual Player (All 7 Modes + Mini Scale)
  const drawPlayerEntity = (entity: PlayerState, entityCustom: PlayerCustomization) => {
    const pSize = entity.mini ? MINI_PLAYER_SIZE : PLAYER_SIZE;
    const visualScale = entity.mini ? MINI_PLAYER_SIZE / PLAYER_SIZE : 1;
    const px = worldToScreenX(entity.x + pSize / 2);
    const py = worldToScreenY(entity.y + pSize / 2);
    ctx.save();
    ctx.translate(px, py);
    if (visualScale !== 1) {
      ctx.scale(visualScale, visualScale);
    }
    ctx.shadowColor = entityCustom.primaryColor;
    ctx.shadowBlur = 14 + beatPulse * 8;

    switch (entity.mode) {
      case 'cube':
        ctx.rotate(entity.rotation);
        drawCubeIcon(ctx, TILE_SIZE * PLAYER_SIZE - 2, entityCustom);
        break;
      case 'ship':
        ctx.rotate(entity.rotation);
        if (entity.gravityDir === -1) ctx.scale(1, -1);
        drawShip(ctx, entityCustom);
        break;
      case 'ufo':
        ctx.rotate(entity.rotation * 0.5);
        if (entity.gravityDir === -1) ctx.scale(1, -1);
        drawUFO(ctx, entityCustom);
        break;
      case 'wave':
        ctx.rotate(entity.rotation);
        drawWave(ctx, entityCustom);
        break;
      case 'ball':
        ctx.rotate(entity.rotation);
        drawBall(ctx, entityCustom);
        break;
      case 'robot':
        if (entity.gravityDir === -1) ctx.scale(1, -1);
        drawRobot(ctx, entityCustom, time, entity.onGround);
        break;
      case 'spider':
        if (entity.gravityDir === -1) ctx.scale(1, -1);
        drawSpider(ctx, entityCustom, time, entity.onGround);
        break;
    }
    ctx.restore();
  };

  if (!player.dead) {
    if (dualPlayer && !dualPlayer.dead) {
      drawPlayerEntity(dualPlayer, {
        ...custom,
        primaryColor: custom.secondaryColor,
        secondaryColor: custom.primaryColor,
      });
    }
    drawPlayerEntity(player, custom);
  }

  ctx.restore();
}

function drawUFO(ctx: CanvasRenderingContext2D, custom: PlayerCustomization): void {
  // Glass dome
  ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, -4, 16, Math.PI, 0);
  ctx.fill();
  ctx.stroke();

  // Mini cube pilot inside dome
  ctx.save();
  ctx.translate(0, -9);
  drawCubeIcon(ctx, 16, custom);
  ctx.restore();

  // Saucer rim
  ctx.fillStyle = custom.primaryColor;
  ctx.beginPath();
  ctx.ellipse(0, 4, 24, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing bottom lights
  ctx.fillStyle = custom.secondaryColor;
  for (const lx of [-12, 0, 12]) {
    ctx.beginPath();
    ctx.arc(lx, 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWave(ctx: CanvasRenderingContext2D, custom: PlayerCustomization): void {
  // Iconic razor dart arrowhead
  ctx.fillStyle = custom.primaryColor;
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-16, -15);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-16, 15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Inner core stripe
  ctx.fillStyle = custom.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-8, -6);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-8, 6);
  ctx.closePath();
  ctx.fill();
}

function drawBall(ctx: CanvasRenderingContext2D, custom: PlayerCustomization): void {
  const r = 21;
  // Spiked neon gear outer ring
  ctx.fillStyle = custom.primaryColor;
  ctx.beginPath();
  const teeth = 8;
  for (let i = 0; i < teeth * 2; i++) {
    const ang = (i * Math.PI) / teeth;
    const rad = i % 2 === 0 ? r + 3 : r - 3;
    const x = Math.cos(ang) * rad;
    const y = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Dark inner core
  ctx.fillStyle = '#090b18';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  // Secondary neon hub
  ctx.fillStyle = custom.secondaryColor;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawRobot(
  ctx: CanvasRenderingContext2D,
  custom: PlayerCustomization,
  time: number,
  onGround: boolean
): void {
  const stride = onGround ? Math.sin(time * 24) * 5 : 4;
  // Legs
  ctx.strokeStyle = custom.secondaryColor;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 8);
  ctx.lineTo(-8 + stride, 21);
  ctx.moveTo(6, 8);
  ctx.lineTo(8 - stride, 21);
  ctx.stroke();

  // Head/torso chassis
  ctx.fillStyle = custom.primaryColor;
  ctx.fillRect(-17, -20, 34, 28);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(-17, -20, 34, 28);

  // Glowing visor
  ctx.fillStyle = '#090b18';
  ctx.fillRect(-12, -13, 24, 11);
  ctx.fillStyle = custom.secondaryColor;
  ctx.fillRect(-9, -10, 18, 5);
}

function drawSpider(
  ctx: CanvasRenderingContext2D,
  custom: PlayerCustomization,
  time: number,
  onGround: boolean
): void {
  const legBob = onGround ? Math.sin(time * 28) * 4 : 0;
  // 4 mechanical arachnid legs
  ctx.strokeStyle = custom.secondaryColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legs = [
    [-10, 4, -22, 12 + legBob, -18, 22],
    [-4, 6, -12, 15 - legBob, -8, 22],
    [4, 6, 12, 15 + legBob, 8, 22],
    [10, 4, 22, 12 - legBob, 18, 22],
  ];
  for (const [x1, y1, mx, my, x2, y2] of legs) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(mx, my);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Angular spider body
  ctx.fillStyle = custom.primaryColor;
  ctx.beginPath();
  ctx.moveTo(20, -2);
  ctx.lineTo(10, -16);
  ctx.lineTo(-14, -14);
  ctx.lineTo(-20, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(14, 8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glowing visor eye
  ctx.fillStyle = '#090b18';
  ctx.beginPath();
  ctx.arc(6, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = custom.secondaryColor;
  ctx.beginPath();
  ctx.arc(7, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawShip(ctx: CanvasRenderingContext2D, custom: PlayerCustomization): void {
  // Mini cube pilot sitting inside cockpit
  ctx.save();
  ctx.translate(-2, -10);
  drawCubeIcon(ctx, 22, custom);
  ctx.restore();

  // Sleek neon spacecraft body
  ctx.fillStyle = custom.primaryColor;
  ctx.beginPath();
  ctx.moveTo(26, 2);
  ctx.lineTo(12, 16);
  ctx.lineTo(-22, 16);
  ctx.lineTo(-28, 6);
  ctx.lineTo(-20, -4);
  ctx.lineTo(10, -4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Thruster nozzle accent
  ctx.fillStyle = custom.secondaryColor;
  ctx.fillRect(-26, 2, 10, 8);
}

function drawParallaxLayer(
  ctx: CanvasRenderingContext2D,
  scrollTiles: number,
  spacingPx: number,
  color: string,
  alpha: number,
  kind: 'diamond' | 'pillar'
): void {
  const offset = -((scrollTiles * TILE_SIZE) % spacingPx);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 1.5;

  for (let x = offset - spacingPx; x < LOGICAL_WIDTH + spacingPx; x += spacingPx) {
    if (kind === 'diamond') {
      const cy = 280;
      const r = 74;
      ctx.beginPath();
      ctx.moveTo(x, cy - r);
      ctx.lineTo(x + r, cy);
      ctx.lineTo(x, cy + r);
      ctx.lineTo(x - r, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, cy - r * 0.45);
      ctx.lineTo(x + r * 0.45, cy);
      ctx.lineTo(x, cy + r * 0.45);
      ctx.lineTo(x - r * 0.45, cy);
      ctx.closePath();
      ctx.stroke();
    } else {
      const h = 150 + ((Math.abs(Math.floor(x / spacingPx)) * 53) % 160);
      ctx.strokeRect(x, GROUND_SCREEN_Y - h, 46, h);
    }
  }
  ctx.restore();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  cameraX: number,
  groundColor: string,
  accent: string,
  beatPulse: number,
  groundY = GROUND_SCREEN_Y
): void {
  ctx.save();
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, groundY, LOGICAL_WIDTH, Math.max(0, LOGICAL_HEIGHT - groundY));

  // Perspective / scrolling neon grid tiles on ground
  const tilePx = TILE_SIZE;
  const offsetX = -((cameraX * tilePx) % tilePx);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.2 + beatPulse * 0.15;
  ctx.lineWidth = 1;

  for (let x = offsetX; x < LOGICAL_WIDTH + tilePx; x += tilePx) {
    ctx.beginPath();
    ctx.moveTo(x, groundY);
    ctx.lineTo(x, LOGICAL_HEIGHT);
    ctx.stroke();
  }
  for (let y = groundY + tilePx; y < LOGICAL_HEIGHT; y += tilePx) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(LOGICAL_WIDTH, y);
    ctx.stroke();
  }

  // Bright glowing top horizon line
  ctx.globalAlpha = 1;
  ctx.shadowColor = accent;
  ctx.shadowBlur = 12 + beatPulse * 10;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(LOGICAL_WIDTH, groundY);
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  obs: LevelObstacle,
  worldToScreenX: (wx: number) => number,
  worldToScreenY: (wy: number) => number,
  accent: string,
  beatPulse: number,
  time: number,
  orbTriggered: boolean
): void {
  const w = (obs.w ?? 1) * TILE_SIZE;
  const h = (obs.h ?? 1) * TILE_SIZE;
  const x = worldToScreenX(obs.x);
  const yTop = worldToScreenY(obs.y + (obs.h ?? 1));
  const yBottom = worldToScreenY(obs.y);

  ctx.save();
  switch (obs.type) {
    case 'block':
    case 'platform': {
      const grad = ctx.createLinearGradient(x, yTop, x, yBottom);
      grad.addColorStop(0, '#10142c');
      grad.addColorStop(1, '#070918');
      ctx.fillStyle = grad;
      ctx.fillRect(x, yTop, w, h);

      // Inner grid detail for larger blocks
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      for (let gx = TILE_SIZE; gx < w; gx += TILE_SIZE) {
        ctx.beginPath();
        ctx.moveTo(x + gx, yTop);
        ctx.lineTo(x + gx, yBottom);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Crisp neon border
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x + 1, yTop + 1, w - 2, h - 2);

      // Bright top surface highlight
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.75;
      ctx.fillRect(x + 2, yTop + 1, w - 4, 3);
      break;
    }

    case 'spike': {
      ctx.shadowColor = '#ff2a85';
      ctx.shadowBlur = 10 + beatPulse * 6;
      ctx.fillStyle = '#12081e';
      ctx.beginPath();
      ctx.moveTo(x + 2, yBottom);
      ctx.lineTo(x + w / 2, yTop + 2);
      ctx.lineTo(x + w - 2, yBottom);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner neon core triangle
      ctx.fillStyle = 'rgba(255, 42, 133, 0.35)';
      ctx.beginPath();
      ctx.moveTo(x + w * 0.28, yBottom - 4);
      ctx.lineTo(x + w / 2, yTop + h * 0.35);
      ctx.lineTo(x + w * 0.72, yBottom - 4);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'spike_down': {
      ctx.shadowColor = '#ff2a85';
      ctx.shadowBlur = 10 + beatPulse * 6;
      ctx.fillStyle = '#12081e';
      ctx.beginPath();
      ctx.moveTo(x + 2, yTop);
      ctx.lineTo(x + w / 2, yBottom - 2);
      ctx.lineTo(x + w - 2, yTop);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#ff2a85';
      ctx.lineWidth = 2.5;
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
      const padH = obs.type === 'pad_red' ? 14 : 12;
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, yBottom - 2, w * 0.44, padH, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + w * 0.2, yBottom - 5, w * 0.6, 3);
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
      const r = TILE_SIZE * 0.36 + Math.sin(time * 8) * 2 + beatPulse * 3;

      ctx.shadowColor = isBlack ? '#a855f7' : col;
      ctx.shadowBlur = orbTriggered ? 28 : 16;
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = orbTriggered ? '#ffffff' : isBlack ? '#07070d' : col;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isBlack ? '#a855f7' : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, r * (isBlack ? 0.26 : 0.34), 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'slope_up':
    case 'slope_down':
    case 'slope_up_ceil':
    case 'slope_down_ceil': {
      ctx.fillStyle = '#101633';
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
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Bright diagonal riding surface highlight
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (obs.type === 'slope_up') {
        ctx.moveTo(x, yBottom);
        ctx.lineTo(x + w, yTop);
      } else if (obs.type === 'slope_down') {
        ctx.moveTo(x, yTop);
        ctx.lineTo(x + w, yBottom);
      } else if (obs.type === 'slope_up_ceil') {
        ctx.moveTo(x, yTop);
        ctx.lineTo(x + w, yBottom);
      } else {
        ctx.moveTo(x, yBottom);
        ctx.lineTo(x + w, yTop);
      }
      ctx.stroke();
      break;
    }

    case 'portal_mini':
    case 'portal_normal_size': {
      const isMini = obs.type === 'portal_mini';
      const col = isMini ? '#ff4fd8' : '#10ff88';
      const label = isMini ? '▼ MINI' : '▲ NORM';
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      const rx = w * 0.42;
      const ry = h * 0.48;

      ctx.shadowColor = col;
      ctx.shadowBlur = 22 + beatPulse * 10;

      // Double concentric portal ring
      ctx.strokeStyle = col;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * (isMini ? 0.52 : 0.78), ry * (isMini ? 0.56 : 0.8), 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.globalAlpha = 0.24 + beatPulse * 0.14;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.7, ry * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.95;
      ctx.font = '700 11px Orbitron, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, yTop - 8);
      break;
    }

    case 'portal_speed_05':
    case 'portal_speed_1':
    case 'portal_speed_2':
    case 'portal_speed_3':
    case 'portal_speed_4':
    case 'portal_speed_5': {
      const cfg = SPEED_PORTAL_MAP[obs.type];
      const chevronMap: Record<string, number> = {
        portal_speed_05: 1,
        portal_speed_1: 1,
        portal_speed_2: 2,
        portal_speed_3: 3,
        portal_speed_4: 4,
        portal_speed_5: 5,
      };
      const chevrons = chevronMap[obs.type];
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      const is5x = obs.type === 'portal_speed_5';

      ctx.shadowColor = cfg.color;
      ctx.shadowBlur = (is5x ? 28 : 18) + beatPulse * 10;

      // Glowing vertical speed gate frame
      ctx.strokeStyle = cfg.color;
      ctx.lineWidth = is5x ? 4 : 3;
      ctx.strokeRect(x + 4, yTop + 4, w - 8, h - 8);

      ctx.fillStyle = cfg.color;
      ctx.globalAlpha = 0.18 + beatPulse * 0.15;
      ctx.fillRect(x + 4, yTop + 4, w - 8, h - 8);

      // Draw chevrons (>>>)
      ctx.globalAlpha = 1;
      ctx.strokeStyle = is5x ? '#ffffff' : cfg.color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const spacing = Math.min(11, (w - 14) / Math.max(1, chevrons));
      const startX = cx - ((chevrons - 1) * spacing) / 2 - 4;
      const chevH = Math.min(26, h * 0.28);

      for (let c = 0; c < chevrons; c++) {
        const px = startX + c * spacing;
        ctx.beginPath();
        if (obs.type === 'portal_speed_05') {
          // Single backward-tinted slow chevron
          ctx.moveTo(px + 9, cy - chevH);
          ctx.lineTo(px, cy);
          ctx.lineTo(px + 9, cy + chevH);
        } else {
          ctx.moveTo(px, cy - chevH);
          ctx.lineTo(px + 9, cy);
          ctx.lineTo(px, cy + chevH);
        }
        ctx.stroke();
      }

      // Label above gate
      ctx.font = '900 12px Orbitron, sans-serif';
      ctx.fillStyle = is5x ? '#ffe600' : '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(is5x ? '⚡ 5X' : cfg.label, cx, yTop - 8);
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
    case 'portal_gravity_normal':
    case 'portal_dual':
    case 'portal_single': {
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
        portal_dual: '#ff8c00',
        portal_single: '#38bdf8',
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
        portal_dual: '2X DUAL',
        portal_single: '1P TEK',
      };
      const col = colors[obs.type];
      const cx = x + w / 2;
      const cy = yTop + h / 2;
      const rx = w * 0.42;
      const ry = h * 0.48;

      ctx.shadowColor = col;
      ctx.shadowBlur = 22 + beatPulse * 10;

      // Glowing outer ring
      ctx.strokeStyle = col;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inner swirling core
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.25 + beatPulse * 0.15;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * 0.72, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.fill();

      // Label above portal
      ctx.globalAlpha = 0.9;
      ctx.font = '700 11px Orbitron, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(labels[obs.type], cx, yTop - 8);
      break;
    }
  }
  ctx.restore();
}
