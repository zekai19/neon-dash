import { soundEngine } from '../audio/soundEngine';
import type {
  Checkpoint,
  GameHUDState,
  GameMode,
  LevelData,
  LevelObstacle,
  PlayerCustomization,
  PlayerState,
  RandomEventType,
} from '../types/game';
import {
  getObstacleRect,
  getPlayerHazardRect,
  getPlayerSize,
  getPlayerSolidRect,
  rectsOverlap,
  spikeHitsPlayer,
} from './collision';
import {
  BALL_GRAVITY,
  BALL_MAX_FALL_VEL,
  BALL_ROTATION_SPEED,
  CEILING_TILES,
  CUBE_GRAVITY,
  CUBE_JUMP_VEL,
  CUBE_MAX_FALL_VEL,
  CUBE_ROTATION_SPEED,
  FIXED_DT,
  getTilesPerSecond,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  MAX_FRAME_DT,
  ORB_PINK_VEL,
  ORB_YELLOW_VEL,
  PAD_PINK_VEL,
  PAD_YELLOW_VEL,
  PLAYER_SIZE,
  RESPAWN_DELAY,
  ROBOT_BOOST_ACCEL,
  ROBOT_GRAVITY,
  ROBOT_JUMP_INITIAL_VEL,
  ROBOT_MAX_BOOST_TIME,
  SHIP_GRAVITY,
  SHIP_MAX_VEL,
  SHIP_THRUST,
  SPEED_PORTAL_MAP,
  SPIDER_GRAVITY,
  SPIDER_MAX_FALL_VEL,
  UFO_GRAVITY,
  UFO_JUMP_VEL,
  UFO_MAX_FALL_VEL,
} from './constants';
import { ParticleSystem } from './particles';
import { renderGame, type SpiderBeam } from './renderer';

export interface GameEngineCallbacks {
  onHUDUpdate: (hud: GameHUDState) => void;
  onAttempt?: (attempt: number) => void;
  onProgress?: (percent: number, practice: boolean) => void;
  onWin?: (practice: boolean) => void;
}

interface ActiveMove {
  groupId: number;
  dx: number;
  dy: number;
  duration: number;
  elapsed: number;
  prevEased: number;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: LevelData;
  private custom: PlayerCustomization;
  private callbacks: GameEngineCallbacks;

  private particles = new ParticleSystem();
  private player: PlayerState;
  private dualPlayer: PlayerState | null = null;
  private checkpoints: Checkpoint[] = [];
  private triggeredIndices = new Set<number>();
  private dualTriggeredIndices = new Set<number>();
  private waveTrail: { x: number; y: number }[] = [];
  private dualWaveTrail: { x: number; y: number }[] = [];
  private spiderBeams: SpiderBeam[] = [];
  private objectOffsets: { x: number; y: number }[] = [];
  private activeMoves: ActiveMove[] = [];

  private practiceMode: boolean;
  private startX: number;
  private attempt = 1;
  private bestPercent: number;
  private paused = false;

  private inputHeld = false;
  private justPressed = false;
  private orbBuffer = false;
  private robotBoostTimer = 0;
  private dualRobotBoostTimer = 0;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private elapsedTime = 0;
  private respawnTimer = 0;
  private shakeTimer = 0;
  private trailTimer = 0;
  private hudEmitTimer = 0;
  private eventBanner: string | null = null;
  private eventBannerTimer = 0;

  constructor(
    canvas: HTMLCanvasElement,
    level: LevelData,
    custom: PlayerCustomization,
    practiceMode: boolean,
    initialBestPercent: number,
    callbacks: GameEngineCallbacks,
    startX = 0
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D context');
    }
    this.ctx = context;
    this.level = level;
    this.custom = custom;
    this.practiceMode = practiceMode;
    this.startX = Math.max(0, startX);
    this.bestPercent = initialBestPercent;
    this.callbacks = callbacks;

    this.player = this.createInitialPlayer();
    this.resetObjectOffsets();
    this.setupCanvasScale();
  }

  private resetObjectOffsets(): void {
    this.objectOffsets = this.level.obstacles.map(() => ({ x: 0, y: 0 }));
    this.activeMoves = [];
    this.eventBanner = null;
    this.eventBannerTimer = 0;
  }

  private createInitialPlayer(): PlayerState {
    const startMode = this.level.startMode ?? 'cube';
    const aerial = startMode === 'ship' || startMode === 'ufo' || startMode === 'wave';
    return {
      x: this.startX,
      y: aerial ? 3 : 0,
      vy: 0,
      rotation: 0,
      mode: startMode,
      gravityDir: 1,
      mini: false,
      speedMult: this.level.speedMultiplier ?? 1.0,
      speedLabel: '1x',
      onGround: !aerial,
      dead: false,
      won: false,
    };
  }

  public setupCanvasScale(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = LOGICAL_WIDTH * dpr;
    this.canvas.height = LOGICAL_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public start(): void {
    this.lastTimestamp = performance.now();
    soundEngine.startMusic(this.level.bpm, this.level.musicTheme);
    this.emitHUD();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    soundEngine.stopMusic();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      soundEngine.stopMusic();
    } else if (!this.player.won) {
      this.lastTimestamp = performance.now();
      soundEngine.startMusic(this.level.bpm, this.level.musicTheme);
    }
    this.emitHUD();
  }

  public togglePause(): void {
    if (this.player.won) return;
    this.setPaused(!this.paused);
  }

  public setPracticeMode(enabled: boolean): void {
    this.practiceMode = enabled;
    if (!enabled) {
      this.checkpoints = [];
    }
    this.emitHUD();
  }

  public restartFull(): void {
    this.checkpoints = [];
    this.attempt = 1;
    this.paused = false;
    this.respawnAtStartOrCheckpoint(true);
    soundEngine.startMusic(this.level.bpm, this.level.musicTheme);
    this.emitHUD();
  }

  public pressInput(): void {
    soundEngine.unlock();
    if (!this.inputHeld) {
      this.justPressed = true;
      this.orbBuffer = true;
    }
    this.inputHeld = true;
  }

  public releaseInput(): void {
    this.inputHeld = false;
    this.orbBuffer = false;
    this.robotBoostTimer = 0;
  }

  public placeCheckpoint(): void {
    if (!this.practiceMode || this.player.dead || this.player.won || this.paused) return;
    this.checkpoints.push({
      x: this.player.x,
      y: this.player.y,
      vy: this.player.vy,
      mode: this.player.mode,
      gravityDir: this.player.gravityDir,
      rotation: this.player.rotation,
      mini: this.player.mini,
      speedMult: this.player.speedMult,
      speedLabel: this.player.speedLabel,
      dual: Boolean(this.dualPlayer),
      dualY: this.dualPlayer?.y,
      dualVy: this.dualPlayer?.vy,
      dualGravityDir: this.dualPlayer?.gravityDir,
      dualRotation: this.dualPlayer?.rotation,
    });
    soundEngine.playCheckpoint();
    const half = getPlayerSize(this.player) * 0.5;
    this.particles.spawnRingBurst(this.player.x + half, this.player.y + half, '#10ff88');
    this.emitHUD();
  }

  public removeLastCheckpoint(): void {
    if (!this.practiceMode || this.checkpoints.length === 0) return;
    this.checkpoints.pop();
    this.emitHUD();
  }

  private respawnAtStartOrCheckpoint(forceStart = false): void {
    this.triggeredIndices.clear();
    this.dualTriggeredIndices.clear();
    this.particles.clear();
    this.waveTrail = [];
    this.dualWaveTrail = [];
    this.spiderBeams = [];
    this.resetObjectOffsets();
    this.robotBoostTimer = 0;
    this.dualRobotBoostTimer = 0;
    this.justPressed = false;
    this.respawnTimer = 0;

    if (!forceStart && this.practiceMode && this.checkpoints.length > 0) {
      const cp = this.checkpoints[this.checkpoints.length - 1];
      this.player = {
        x: cp.x,
        y: cp.y,
        vy: cp.vy,
        rotation: cp.rotation,
        mode: cp.mode,
        gravityDir: cp.gravityDir,
        mini: cp.mini,
        speedMult: cp.speedMult,
        speedLabel: cp.speedLabel,
        onGround: false,
        dead: false,
        won: false,
      };
      this.dualPlayer = cp.dual
        ? {
            ...this.player,
            y: cp.dualY ?? cp.y,
            vy: cp.dualVy ?? 0,
            gravityDir: cp.dualGravityDir ?? (cp.gravityDir === 1 ? -1 : 1),
            rotation: cp.dualRotation ?? 0,
            onGround: false,
          }
        : null;
    } else {
      this.player = this.createInitialPlayer();
      this.dualPlayer = null;
    }
  }

  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const frameDt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);

    if (!this.paused) {
      this.accumulator += frameDt;
      while (this.accumulator >= FIXED_DT) {
        this.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
    }

    this.render();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private findSpiderTargetY(dir: 1 | -1, p: PlayerState = this.player): number {
    const pSize = getPlayerSize(p);
    const pLeft = p.x + 0.08;
    const pRight = p.x + pSize - 0.08;

    if (dir === -1) {
      let bestY = CEILING_TILES - pSize;
      for (const obs of this.level.obstacles) {
        if (obs.type !== 'block' && obs.type !== 'platform') continue;
        const ow = obs.w ?? 1;
        if (obs.x + ow <= pLeft || obs.x >= pRight) continue;
        if (obs.y >= p.y + pSize - 0.1) {
          bestY = Math.min(bestY, obs.y - pSize);
        }
      }
      return Math.max(0, bestY);
    } else {
      let bestY = 0;
      for (const obs of this.level.obstacles) {
        if (obs.type !== 'block' && obs.type !== 'platform') continue;
        const ow = obs.w ?? 1;
        const oh = obs.h ?? 1;
        if (obs.x + ow <= pLeft || obs.x >= pRight) continue;
        const top = obs.y + oh;
        if (top <= p.y + 0.1) {
          bestY = Math.max(bestY, top);
        }
      }
      return Math.min(CEILING_TILES - pSize, bestY);
    }
  }

  private fixedUpdate(dt: number): void {
    this.elapsedTime += dt;
    this.particles.update(dt);

    // Fade spider beams
    for (let i = this.spiderBeams.length - 1; i >= 0; i--) {
      this.spiderBeams[i].alpha -= dt * 4.2;
      if (this.spiderBeams[i].alpha <= 0) this.spiderBeams.splice(i, 1);
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.player.won) return;

    if (this.player.dead) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this.attempt += 1;
        this.callbacks.onAttempt?.(this.attempt);
        this.respawnAtStartOrCheckpoint(false);
        this.emitHUD();
      }
      return;
    }

    const speed = getTilesPerSecond(this.level.bpm, this.player.speedMult);
    const pSize = getPlayerSize(this.player);
    const jumpScale = this.player.mini ? 0.88 : 1.0;
    const gravScale = this.player.mini ? 1.15 : 1.0;
    const prevY = this.player.y;
    const pressedThisTick = this.justPressed;
    this.justPressed = false;

    // Horizontal motion
    this.player.x += speed * dt;

    // Update Move Triggers & Active Object Animations
    this.updateMoveTriggers(dt);

    // Vertical physics per mode
    switch (this.player.mode) {
      case 'cube': {
        if (this.inputHeld && this.player.onGround) {
          this.player.vy = CUBE_JUMP_VEL * jumpScale * this.player.gravityDir;
          this.player.onGround = false;
          this.orbBuffer = false;
          soundEngine.playJump();
        }
        this.player.vy += CUBE_GRAVITY * gravScale * this.player.gravityDir * dt;
        this.player.vy = Math.max(-CUBE_MAX_FALL_VEL, Math.min(CUBE_MAX_FALL_VEL, this.player.vy));
        this.player.y += this.player.vy * dt;
        break;
      }

      case 'ship': {
        const shipScale = this.player.mini ? 1.18 : 1.0;
        const grav = SHIP_GRAVITY * shipScale * this.player.gravityDir;
        const thrust = this.inputHeld ? SHIP_THRUST * shipScale * this.player.gravityDir : 0;
        this.player.vy += (grav + thrust) * dt;
        this.player.vy = Math.max(-SHIP_MAX_VEL, Math.min(SHIP_MAX_VEL, this.player.vy));
        this.player.y += this.player.vy * dt;
        break;
      }

      case 'ufo': {
        if (pressedThisTick) {
          this.player.vy = UFO_JUMP_VEL * jumpScale * this.player.gravityDir;
          this.player.onGround = false;
          this.orbBuffer = false;
          soundEngine.playJump();
          this.particles.spawnRingBurst(
            this.player.x + pSize * 0.5,
            this.player.y + (this.player.gravityDir === 1 ? 0.1 : pSize - 0.1),
            '#ff9f1c'
          );
        }
        this.player.vy += UFO_GRAVITY * gravScale * this.player.gravityDir * dt;
        this.player.vy = Math.max(-UFO_MAX_FALL_VEL, Math.min(UFO_MAX_FALL_VEL, this.player.vy));
        this.player.y += this.player.vy * dt;
        break;
      }

      case 'wave': {
        // Strict 45-degree diagonal movement (steeper ~58° in Mini Wave!)
        const dirSign = this.inputHeld ? 1 : -1;
        const waveSlope = this.player.mini ? 1.55 : 1.0;
        this.player.vy = speed * waveSlope * dirSign * this.player.gravityDir;
        this.player.y += this.player.vy * dt;
        break;
      }

      case 'ball': {
        if (pressedThisTick && this.player.onGround) {
          this.player.gravityDir = this.player.gravityDir === 1 ? -1 : 1;
          this.player.vy = 2.5 * this.player.gravityDir;
          this.player.onGround = false;
          this.orbBuffer = false;
          soundEngine.playPortal();
          this.particles.spawnRingBurst(
            this.player.x + pSize * 0.5,
            this.player.y + pSize * 0.5,
            '#ff4fd8'
          );
        }
        this.player.vy += BALL_GRAVITY * gravScale * this.player.gravityDir * dt;
        this.player.vy = Math.max(-BALL_MAX_FALL_VEL, Math.min(BALL_MAX_FALL_VEL, this.player.vy));
        this.player.y += this.player.vy * dt;
        break;
      }

      case 'robot': {
        if (this.inputHeld && this.player.onGround) {
          this.player.vy = ROBOT_JUMP_INITIAL_VEL * jumpScale * this.player.gravityDir;
          this.player.onGround = false;
          this.robotBoostTimer = ROBOT_MAX_BOOST_TIME;
          this.orbBuffer = false;
          soundEngine.playJump();
        } else if (this.inputHeld && this.robotBoostTimer > 0) {
          this.player.vy += ROBOT_BOOST_ACCEL * jumpScale * this.player.gravityDir * dt;
          this.robotBoostTimer = Math.max(0, this.robotBoostTimer - dt);
        } else {
          this.robotBoostTimer = 0;
        }
        this.player.vy += ROBOT_GRAVITY * gravScale * this.player.gravityDir * dt;
        this.player.vy = Math.max(-CUBE_MAX_FALL_VEL, Math.min(CUBE_MAX_FALL_VEL, this.player.vy));
        this.player.y += this.player.vy * dt;
        break;
      }

      case 'spider': {
        if (pressedThisTick && this.player.onGround) {
          const newDir: 1 | -1 = this.player.gravityDir === 1 ? -1 : 1;
          const startY = this.player.y + pSize * 0.5;
          const targetY = this.findSpiderTargetY(newDir);
          this.player.gravityDir = newDir;
          this.player.y = targetY;
          this.player.vy = 0;
          this.player.onGround = true;
          this.orbBuffer = false;
          this.spiderBeams.push({
            x: this.player.x + pSize * 0.5,
            y1: startY,
            y2: targetY + pSize * 0.5,
            alpha: 1,
          });
          soundEngine.playOrb();
          this.particles.spawnRingBurst(
            this.player.x + pSize * 0.5,
            targetY + pSize * 0.5,
            '#b94dff'
          );
        } else {
          this.player.vy += SPIDER_GRAVITY * gravScale * this.player.gravityDir * dt;
          this.player.vy = Math.max(
            -SPIDER_MAX_FALL_VEL,
            Math.min(SPIDER_MAX_FALL_VEL, this.player.vy)
          );
          this.player.y += this.player.vy * dt;
        }
        break;
      }
    }

    // Reset onGround before resolving surfaces
    this.player.onGround = false;

    // Floor boundary (y = 0)
    if (this.player.y <= 0) {
      this.player.y = 0;
      this.player.vy = Math.max(0, this.player.vy);
      if (this.player.gravityDir === 1) {
        this.player.onGround = true;
      }
    }

    // Ceiling boundary (y = CEILING_TILES)
    if (this.player.y + pSize >= CEILING_TILES) {
      this.player.y = CEILING_TILES - pSize;
      this.player.vy = Math.min(0, this.player.vy);
      if (this.player.gravityDir === -1) {
        this.player.onGround = true;
      }
    }

    // Obstacle interactions & collisions
    this.resolveObstacles(prevY);
    if (this.player.dead) return;

    // Record Wave zig-zag trail
    const curSize = getPlayerSize(this.player);
    if (this.player.mode === 'wave') {
      const lastPt = this.waveTrail[this.waveTrail.length - 1];
      const cx = this.player.x + curSize * 0.5;
      const cy = this.player.y + curSize * 0.5;
      if (!lastPt || Math.hypot(cx - lastPt.x, cy - lastPt.y) > 0.14) {
        this.waveTrail.push({ x: cx, y: cy });
      }
      // Trim old points off-screen
      const cutoffX = this.player.x - 10;
      while (this.waveTrail.length > 0 && this.waveTrail[0].x < cutoffX) {
        this.waveTrail.shift();
      }
    } else if (this.waveTrail.length > 0) {
      const cutoffX = this.player.x - 10;
      while (this.waveTrail.length > 0 && this.waveTrail[0].x < cutoffX) {
        this.waveTrail.shift();
      }
    }

    // Rotation update per mode
    this.updatePlayerRotation(dt, speed);

    // Trail particles
    this.trailTimer += dt;
    if (
      (this.player.mode === 'cube' ||
        this.player.mode === 'ball' ||
        this.player.mode === 'robot' ||
        this.player.mode === 'spider') &&
      this.player.onGround &&
      this.trailTimer >= 0.028
    ) {
      this.trailTimer = 0;
      this.particles.spawnGroundTrail(
        this.player.x,
        this.player.y,
        this.custom.primaryColor,
        this.player.gravityDir
      );
    } else if (
      (this.player.mode === 'ship' || this.player.mode === 'ufo') &&
      this.trailTimer >= 0.024
    ) {
      this.trailTimer = 0;
      this.particles.spawnShipTrail(
        this.player.x,
        this.player.y,
        this.custom.secondaryColor,
        this.inputHeld
      );
    }

    // Progress & Win check
    const percent = Math.min(100, Math.floor((this.player.x / this.level.length) * 100));
    if (percent > this.bestPercent) {
      this.bestPercent = percent;
    }

    if (this.player.x >= this.level.length) {
      this.player.won = true;
      this.bestPercent = 100;
      soundEngine.stopMusic();
      soundEngine.playVictory();
      this.particles.spawnRingBurst(this.player.x + 0.5, this.player.y + 0.5, '#00f0ff');
      this.callbacks.onProgress?.(100, this.practiceMode);
      this.callbacks.onWin?.(this.practiceMode);
      this.emitHUD();
      return;
    }

    // Throttled HUD update
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.065) {
      this.hudEmitTimer = 0;
      this.callbacks.onProgress?.(percent, this.practiceMode);
      this.emitHUD();
    }
  }

  private updatePlayerRotation(dt: number, speed: number): void {
    switch (this.player.mode) {
      case 'cube': {
        if (this.player.onGround) {
          const snapTarget = Math.round(this.player.rotation / (Math.PI / 2)) * (Math.PI / 2);
          const diff = snapTarget - this.player.rotation;
          this.player.rotation += diff * Math.min(1, dt * 28);
          if (Math.abs(diff) < 0.02) this.player.rotation = snapTarget;
        } else {
          this.player.rotation += CUBE_ROTATION_SPEED * this.player.gravityDir * dt;
        }
        break;
      }
      case 'ball': {
        this.player.rotation += BALL_ROTATION_SPEED * this.player.gravityDir * dt;
        break;
      }
      case 'ship':
      case 'ufo': {
        const targetAngle = Math.max(-0.55, Math.min(0.55, -this.player.vy / 18));
        this.player.rotation += (targetAngle - this.player.rotation) * Math.min(1, dt * 14);
        break;
      }
      case 'wave': {
        const targetAngle = Math.atan2(-this.player.vy, speed);
        this.player.rotation += (targetAngle - this.player.rotation) * Math.min(1, dt * 24);
        break;
      }
      case 'robot':
      case 'spider': {
        this.player.rotation += (0 - this.player.rotation) * Math.min(1, dt * 18);
        break;
      }
    }
  }

  private updateMoveTriggers(dt: number): void {
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= dt;
      if (this.eventBannerTimer <= 0) {
        this.eventBannerTimer = 0;
        this.eventBanner = null;
        this.emitHUD();
      }
    }

    // 1. Activate any trigger_move or trigger_random once player crosses its X coordinate
    for (let i = 0; i < this.level.obstacles.length; i++) {
      const obs = this.level.obstacles[i];
      if (
        (obs.type !== 'trigger_move' && obs.type !== 'trigger_random') ||
        this.triggeredIndices.has(i)
      ) {
        continue;
      }
      if (this.player.x >= obs.x) {
        this.triggeredIndices.add(i);
        if (obs.type === 'trigger_move') {
          const gid = obs.groupId ?? 1;
          this.activeMoves.push({
            groupId: gid,
            dx: obs.moveX ?? 0,
            dy: obs.moveY ?? 2,
            duration: Math.max(0.05, obs.moveDuration ?? 0.45),
            elapsed: 0,
            prevEased: 0,
          });
        } else {
          this.executeRandomEvent(obs);
        }
      }
    }

    // 2. Interpolate active moves (cubic ease-in-out)
    for (let m = this.activeMoves.length - 1; m >= 0; m--) {
      const mv = this.activeMoves[m];
      mv.elapsed += dt;
      const t = Math.min(1, mv.elapsed / mv.duration);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const deltaEased = eased - mv.prevEased;
      mv.prevEased = eased;

      const stepX = mv.dx * deltaEased;
      const stepY = mv.dy * deltaEased;

      for (let j = 0; j < this.level.obstacles.length; j++) {
        const target = this.level.obstacles[j];
        if (target.type === 'trigger_move' || target.type === 'trigger_random') continue;
        if (target.groupId === mv.groupId) {
          this.objectOffsets[j].x += stepX;
          this.objectOffsets[j].y += stepY;
        }
      }

      if (t >= 1) {
        this.activeMoves.splice(m, 1);
      }
    }
  }

  private executeRandomEvent(obs: LevelObstacle): void {
    const chance = obs.randomChance ?? 100;
    if (Math.random() * 100 >= chance) {
      this.eventBanner = `🎲 RASTGELE OLAY (%${chance}): PAS GEÇİLDİ`;
      this.eventBannerTimer = 1.4;
      this.emitHUD();
      return;
    }

    const pool: Exclude<RandomEventType, 'any'>[] = [
      'gravity',
      'speed',
      'mode',
      'mini',
      'pulse',
    ];
    if (obs.groupId && obs.groupId > 0) {
      pool.push('move_group');
    }

    const chosen: Exclude<RandomEventType, 'any'> =
      !obs.randomEvent || obs.randomEvent === 'any'
        ? pool[Math.floor(Math.random() * pool.length)]
        : obs.randomEvent;

    const px = this.player.x + 0.5;
    const py = this.player.y + 0.5;

    switch (chosen) {
      case 'gravity': {
        this.player.gravityDir = this.player.gravityDir === 1 ? -1 : 1;
        this.player.vy = this.player.gravityDir === -1 ? Math.max(this.player.vy, 6) : Math.min(this.player.vy, -6);
        soundEngine.playPortal();
        this.particles.spawnRingBurst(px, py, '#ffe600');
        this.eventBanner =
          this.player.gravityDir === -1
            ? '🎲 RASTGELE OLAY: ▲ TERS YERÇEKİMİ!'
            : '🎲 RASTGELE OLAY: ▼ NORMAL YERÇEKİMİ!';
        break;
      }
      case 'speed': {
        const speeds = Object.values(SPEED_PORTAL_MAP).filter(
          (s) => s.label !== this.player.speedLabel
        );
        const picked = speeds[Math.floor(Math.random() * speeds.length)] ?? SPEED_PORTAL_MAP.portal_speed_3;
        this.player.speedMult = picked.mult;
        this.player.speedLabel = picked.label;
        soundEngine.playPortal();
        this.particles.spawnRingBurst(px, py, picked.color);
        this.eventBanner = `🎲 RASTGELE OLAY: ⚡ ${picked.label.toUpperCase()} HIZ!`;
        break;
      }
      case 'mode': {
        const allModes: { id: GameMode; label: string; color: string }[] = [
          { id: 'cube', label: 'KÜP', color: '#10ff88' },
          { id: 'ship', label: 'GEMİ', color: '#ff38b8' },
          { id: 'ufo', label: 'UFO', color: '#ff9f1c' },
          { id: 'wave', label: 'WAVE', color: '#00f0ff' },
          { id: 'ball', label: 'BALL', color: '#ff4fd8' },
          { id: 'robot', label: 'ROBOT', color: '#e2e8f0' },
          { id: 'spider', label: 'SPIDER', color: '#b94dff' },
        ];
        const candidates = allModes.filter((m) => m.id !== this.player.mode);
        const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? allModes[0];
        this.player.mode = picked.id;
        if (picked.id === 'wave') {
          this.waveTrail = [{ x: px, y: py }];
        } else if (picked.id === 'ship' || picked.id === 'ufo') {
          this.player.vy *= 0.4;
        }
        soundEngine.playPortal();
        this.particles.spawnRingBurst(px, py, picked.color);
        this.eventBanner = `🎲 RASTGELE OLAY: ${picked.label} MODU!`;
        break;
      }
      case 'mini': {
        this.player.mini = !this.player.mini;
        soundEngine.playPortal();
        this.particles.spawnRingBurst(px, py, this.player.mini ? '#ff4fd8' : '#10ff88');
        this.eventBanner = this.player.mini
          ? '🎲 RASTGELE OLAY: MİNİ MOD!'
          : '🎲 RASTGELE OLAY: NORMAL BOYUT!';
        break;
      }
      case 'move_group': {
        const gid = obs.groupId && obs.groupId > 0 ? obs.groupId : 1;
        const deltas = [-3, -2, 2, 3];
        const dy = deltas[Math.floor(Math.random() * deltas.length)];
        this.activeMoves.push({
          groupId: gid,
          dx: 0,
          dy,
          duration: 0.35,
          elapsed: 0,
          prevEased: 0,
        });
        soundEngine.playCheckpoint();
        this.particles.spawnRingBurst(px, py, '#ff9100');
        this.eventBanner = `🎲 RASTGELE OLAY: GRUP ${gid} (${dy > 0 ? '+' : ''}${dy}Y)!`;
        break;
      }
      case 'pulse': {
        this.shakeTimer = 0.24;
        soundEngine.playOrb();
        this.particles.spawnRingBurst(px, py, '#c084fc');
        this.particles.spawnRingBurst(px, py, '#00f0ff');
        this.eventBanner = '🎲 RASTGELE OLAY: NEON ŞOK DALGASI!';
        break;
      }
    }

    this.eventBannerTimer = 1.9;
    this.emitHUD();
  }

  private resolveObstacles(prevY: number): void {
    const pSize = getPlayerSize(this.player);
    const pSolid = getPlayerSolidRect(this.player);
    const pHazard = getPlayerHazardRect(this.player);
    const canSlideBothSides =
      this.player.mode === 'ship' ||
      this.player.mode === 'ufo' ||
      this.player.mode === 'wave';

    for (let i = 0; i < this.level.obstacles.length; i++) {
      const rawObs = this.level.obstacles[i];
      if (rawObs.type === 'trigger_move' || rawObs.type === 'trigger_random') continue;
      const off = this.objectOffsets[i];
      const effX = rawObs.x + (off ? off.x : 0);
      const effY = rawObs.y + (off ? off.y : 0);
      const ow = rawObs.w ?? 1;
      if (effX > this.player.x + 2.5 || effX + ow < this.player.x - 1.5) {
        continue;
      }

      const obs = off && (off.x !== 0 || off.y !== 0)
        ? { ...rawObs, x: effX, y: effY }
        : rawObs;
      const oRect = getObstacleRect(obs);

      switch (obs.type) {
        case 'block':
        case 'platform': {
          if (!rectsOverlap(pSolid, oRect)) break;

          const obsTop = oRect.y + oRect.h;
          const obsBottom = oRect.y;

          const landedOnTop = prevY >= obsTop - 0.34 && this.player.vy <= 1.2;
          const landedOnBottom =
            prevY + pSize <= obsBottom + 0.34 && this.player.vy >= -1.2;

          if (canSlideBothSides) {
            if (landedOnTop) {
              this.player.y = obsTop;
              this.player.vy = Math.max(0, this.player.vy);
              this.player.onGround = this.player.gravityDir === 1;
              pSolid.y = this.player.y;
            } else if (landedOnBottom) {
              this.player.y = obsBottom - pSize;
              this.player.vy = Math.min(0, this.player.vy);
              this.player.onGround = this.player.gravityDir === -1;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          } else {
            if (this.player.gravityDir === 1 && landedOnTop) {
              this.player.y = obsTop;
              this.player.vy = 0;
              this.player.onGround = true;
              pSolid.y = this.player.y;
            } else if (this.player.gravityDir === -1 && landedOnBottom) {
              this.player.y = obsBottom - pSize;
              this.player.vy = 0;
              this.player.onGround = true;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          }
          break;
        }

        case 'slope_up': {
          if (!rectsOverlap(pSolid, oRect)) break;
          const sampleX = Math.max(
            oRect.x,
            Math.min(oRect.x + oRect.w, this.player.x + pSize * 0.78)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const surfY = oRect.y + t * oRect.h;
          if (this.player.y < surfY) {
            if (prevY >= surfY - 0.75 || canSlideBothSides) {
              this.player.y = surfY;
              this.player.vy = Math.max(0, this.player.vy);
              if (this.player.gravityDir === 1) this.player.onGround = true;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          }
          break;
        }

        case 'slope_down': {
          if (!rectsOverlap(pSolid, oRect)) break;
          const sampleX = Math.max(
            oRect.x,
            Math.min(oRect.x + oRect.w, this.player.x + pSize * 0.22)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const surfY = oRect.y + (1 - t) * oRect.h;
          if (this.player.y < surfY) {
            if (prevY >= surfY - 0.75 || canSlideBothSides) {
              this.player.y = surfY;
              this.player.vy = Math.max(0, this.player.vy);
              if (this.player.gravityDir === 1) this.player.onGround = true;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          }
          break;
        }

        case 'slope_up_ceil': {
          if (!rectsOverlap(pSolid, oRect)) break;
          const sampleX = Math.max(
            oRect.x,
            Math.min(oRect.x + oRect.w, this.player.x + pSize * 0.78)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const ceilY = oRect.y + (1 - t) * oRect.h;
          if (this.player.y + pSize > ceilY) {
            if (prevY + pSize <= ceilY + 0.75 || canSlideBothSides) {
              this.player.y = ceilY - pSize;
              this.player.vy = Math.min(0, this.player.vy);
              if (this.player.gravityDir === -1) this.player.onGround = true;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          }
          break;
        }

        case 'slope_down_ceil': {
          if (!rectsOverlap(pSolid, oRect)) break;
          const sampleX = Math.max(
            oRect.x,
            Math.min(oRect.x + oRect.w, this.player.x + pSize * 0.22)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const ceilY = oRect.y + t * oRect.h;
          if (this.player.y + pSize > ceilY) {
            if (prevY + pSize <= ceilY + 0.75 || canSlideBothSides) {
              this.player.y = ceilY - pSize;
              this.player.vy = Math.min(0, this.player.vy);
              if (this.player.gravityDir === -1) this.player.onGround = true;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          }
          break;
        }

        case 'spike': {
          if (spikeHitsPlayer(pHazard, obs, false)) {
            this.killPlayer();
            return;
          }
          break;
        }

        case 'spike_down': {
          if (spikeHitsPlayer(pHazard, obs, true)) {
            this.killPlayer();
            return;
          }
          break;
        }

        case 'pad_yellow':
        case 'pad_pink': {
          if (this.triggeredIndices.has(i)) break;
          const padRect = { x: oRect.x, y: oRect.y, w: oRect.w, h: 0.45 };
          if (rectsOverlap(pSolid, padRect)) {
            this.triggeredIndices.add(i);
            const boost = obs.type === 'pad_yellow' ? PAD_YELLOW_VEL : PAD_PINK_VEL;
            this.player.vy = boost * this.player.gravityDir;
            this.player.onGround = false;
            soundEngine.playPad();
            this.particles.spawnRingBurst(
              oRect.x + oRect.w * 0.5,
              oRect.y + 0.2,
              obs.type === 'pad_yellow' ? '#ffe600' : '#ff4fd8'
            );
          }
          break;
        }

        case 'orb_yellow':
        case 'orb_pink': {
          if (this.triggeredIndices.has(i)) break;
          const orbRect = {
            x: oRect.x - 0.25,
            y: oRect.y - 0.25,
            w: oRect.w + 0.5,
            h: oRect.h + 0.5,
          };
          if (this.orbBuffer && rectsOverlap(pSolid, orbRect)) {
            this.triggeredIndices.add(i);
            this.orbBuffer = false;
            const boost = obs.type === 'orb_yellow' ? ORB_YELLOW_VEL : ORB_PINK_VEL;
            this.player.vy = boost * this.player.gravityDir;
            this.player.onGround = false;
            soundEngine.playOrb();
            this.particles.spawnRingBurst(
              oRect.x + oRect.w * 0.5,
              oRect.y + oRect.h * 0.5,
              obs.type === 'orb_yellow' ? '#ffe600' : '#ff4fd8'
            );
          }
          break;
        }

        case 'portal_mini':
        case 'portal_normal_size': {
          if (this.triggeredIndices.has(i)) break;
          if (rectsOverlap(pSolid, oRect)) {
            this.triggeredIndices.add(i);
            soundEngine.playPortal();
            if (obs.type === 'portal_mini') {
              this.player.mini = true;
              this.particles.spawnRingBurst(
                oRect.x + oRect.w * 0.5,
                oRect.y + oRect.h * 0.5,
                '#ff4fd8'
              );
            } else {
              this.player.mini = false;
              // Clamp safely inside ceiling when growing back to full size
              this.player.y = Math.min(this.player.y, CEILING_TILES - PLAYER_SIZE);
              this.particles.spawnRingBurst(
                oRect.x + oRect.w * 0.5,
                oRect.y + oRect.h * 0.5,
                '#10ff88'
              );
            }
            this.emitHUD();
          }
          break;
        }

        case 'portal_speed_05':
        case 'portal_speed_1':
        case 'portal_speed_2':
        case 'portal_speed_3':
        case 'portal_speed_4':
        case 'portal_speed_5': {
          if (this.triggeredIndices.has(i)) break;
          if (rectsOverlap(pSolid, oRect)) {
            this.triggeredIndices.add(i);
            const cfg = SPEED_PORTAL_MAP[obs.type];
            this.player.speedMult = cfg.mult;
            this.player.speedLabel = cfg.label;
            soundEngine.playPad();
            this.particles.spawnRingBurst(
              oRect.x + oRect.w * 0.5,
              oRect.y + oRect.h * 0.5,
              cfg.color
            );
            this.emitHUD();
          }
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
          if (this.triggeredIndices.has(i)) break;
          if (rectsOverlap(pSolid, oRect)) {
            this.triggeredIndices.add(i);
            soundEngine.playPortal();
            let ringColor = '#00f0ff';
            switch (obs.type) {
              case 'portal_ship':
                this.player.mode = 'ship';
                this.player.vy *= 0.4;
                ringColor = '#ff38b8';
                break;
              case 'portal_cube':
                this.player.mode = 'cube';
                ringColor = '#10ff88';
                break;
              case 'portal_ufo':
                this.player.mode = 'ufo';
                this.player.vy *= 0.4;
                ringColor = '#ff9f1c';
                break;
              case 'portal_wave':
                this.player.mode = 'wave';
                this.waveTrail = [{ x: this.player.x + 0.5, y: this.player.y + 0.5 }];
                ringColor = '#00f0ff';
                break;
              case 'portal_ball':
                this.player.mode = 'ball';
                ringColor = '#ff4fd8';
                break;
              case 'portal_robot':
                this.player.mode = 'robot';
                this.robotBoostTimer = 0;
                ringColor = '#e2e8f0';
                break;
              case 'portal_spider':
                this.player.mode = 'spider';
                ringColor = '#b94dff';
                break;
              case 'portal_gravity_invert':
                this.player.gravityDir = -1;
                this.player.vy = Math.max(this.player.vy, 6);
                ringColor = '#ffe600';
                break;
              case 'portal_gravity_normal':
                this.player.gravityDir = 1;
                this.player.vy = Math.min(this.player.vy, -6);
                ringColor = '#00d4ff';
                break;
            }
            this.particles.spawnRingBurst(
              oRect.x + oRect.w * 0.5,
              oRect.y + oRect.h * 0.5,
              ringColor
            );
            this.emitHUD();
          }
          break;
        }
      }
    }
  }

  private killPlayer(): void {
    this.player.dead = true;
    this.respawnTimer = RESPAWN_DELAY;
    this.shakeTimer = 0.28;
    soundEngine.playCrash();
    this.particles.spawnExplosion(
      this.player.x,
      this.player.y,
      this.custom.primaryColor,
      this.custom.secondaryColor
    );
    const percent = Math.min(100, Math.floor((this.player.x / this.level.length) * 100));
    this.callbacks.onProgress?.(percent, this.practiceMode);
    this.emitHUD();
  }

  private render(): void {
    const shakeMag = this.shakeTimer > 0 ? (this.shakeTimer / 0.28) * 12 : 0;
    const shakeOffset = {
      x: shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0,
      y: shakeMag > 0 ? (Math.random() - 0.5) * 2 * shakeMag : 0,
    };

    renderGame({
      ctx: this.ctx,
      level: this.level,
      player: this.player,
      custom: this.custom,
      particles: this.particles.particles,
      checkpoints: this.checkpoints,
      attempt: this.attempt,
      beatPulse: soundEngine.getBeatPulse(),
      shakeOffset,
      time: this.elapsedTime,
      triggeredOrbs: this.triggeredIndices,
      waveTrail: this.waveTrail,
      spiderBeams: this.spiderBeams,
      objectOffsets: this.objectOffsets,
    });
  }

  private emitHUD(): void {
    const progress = this.player.won
      ? 100
      : Math.max(0, Math.min(100, Math.floor((this.player.x / this.level.length) * 100)));
    this.callbacks.onHUDUpdate({
      progress,
      attempt: this.attempt,
      mode: this.player.mode,
      gravityDir: this.player.gravityDir,
      mini: this.player.mini,
      speedLabel: this.player.speedLabel,
      practiceMode: this.practiceMode,
      checkpointCount: this.checkpoints.length,
      paused: this.paused,
      won: this.player.won,
      bestPercent: this.bestPercent,
      eventBanner: this.eventBanner,
    });
  }
}
