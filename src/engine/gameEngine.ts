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
  NO_CEILING_KILL_Y,
  ORB_BLACK_VEL,
  ORB_BLUE_VEL,
  ORB_GREEN_VEL,
  ORB_PINK_VEL,
  ORB_RED_VEL,
  ORB_YELLOW_VEL,
  PAD_BLUE_VEL,
  PAD_PINK_VEL,
  PAD_RED_VEL,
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
  private cameraY = 0;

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
    this.cameraY = 0;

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

  private getCeilingLimit(): number {
    return this.level.ceilingMode === 'no_ceiling' ? NO_CEILING_KILL_Y : CEILING_TILES;
  }

  private findSpiderTargetY(dir: 1 | -1, p: PlayerState = this.player): number {
    const pSize = getPlayerSize(p);
    const pLeft = p.x + 0.08;
    const pRight = p.x + pSize - 0.08;
    const ceilLimit = this.getCeilingLimit();

    if (dir === -1) {
      let bestY = ceilLimit - pSize;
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
      return Math.min(ceilLimit - pSize, bestY);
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
    const prevY = this.player.y;
    const dualPrevY = this.dualPlayer ? this.dualPlayer.y : 0;
    const pressedThisTick = this.justPressed;
    this.justPressed = false;

    // Horizontal motion (synchronized between primary & dual player)
    this.player.x += speed * dt;
    if (this.dualPlayer) {
      this.dualPlayer.x = this.player.x;
      this.dualPlayer.speedMult = this.player.speedMult;
      this.dualPlayer.speedLabel = this.player.speedLabel;
      this.dualPlayer.mini = this.player.mini;
    }

    // Update Move & Random Triggers + Active Object Animations
    this.updateMoveTriggers(dt);

    // Vertical physics for primary & optional dual player
    this.stepPlayerVertical(this.player, false, dt, speed, pressedThisTick);
    if (this.player.dead) return;
    if (this.dualPlayer) {
      this.stepPlayerVertical(this.dualPlayer, true, dt, speed, pressedThisTick);
      if (this.player.dead) return;
    }

    // Smooth vertical camera follow in ceilingless mode
    if (this.level.ceilingMode === 'no_ceiling') {
      const targetCamY = Math.max(0, Math.min(NO_CEILING_KILL_Y - 8.5, this.player.y - 5.2));
      this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 8.5);
    } else {
      this.cameraY = 0;
    }

    // Obstacle interactions & collisions
    this.resolveObstacles(prevY, this.player, false);
    if (this.player.dead) return;
    if (this.dualPlayer) {
      this.resolveObstacles(dualPrevY, this.dualPlayer, true);
      if (this.player.dead) return;
    }

    // Record Wave zig-zag trails
    this.updateWaveTrail(this.player, this.waveTrail);
    if (this.dualPlayer) {
      this.updateWaveTrail(this.dualPlayer, this.dualWaveTrail);
    } else if (this.dualWaveTrail.length > 0) {
      this.dualWaveTrail = [];
    }

    // Rotation update per mode
    this.updatePlayerRotation(dt, speed, this.player);
    if (this.dualPlayer) {
      this.updatePlayerRotation(dt, speed, this.dualPlayer);
    }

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

  private stepPlayerVertical(
    p: PlayerState,
    isDual: boolean,
    dt: number,
    speed: number,
    pressedThisTick: boolean
  ): void {
    const pSize = getPlayerSize(p);
    const jumpScale = p.mini ? 0.88 : 1.0;
    const gravScale = p.mini ? 1.15 : 1.0;

    switch (p.mode) {
      case 'cube': {
        if (this.inputHeld && p.onGround) {
          p.vy = CUBE_JUMP_VEL * jumpScale * p.gravityDir;
          p.onGround = false;
          if (!isDual) {
            this.orbBuffer = false;
            soundEngine.playJump();
          }
        }
        p.vy += CUBE_GRAVITY * gravScale * p.gravityDir * dt;
        p.vy = Math.max(-CUBE_MAX_FALL_VEL, Math.min(CUBE_MAX_FALL_VEL, p.vy));
        p.y += p.vy * dt;
        break;
      }

      case 'ship': {
        const shipScale = p.mini ? 1.18 : 1.0;
        const grav = SHIP_GRAVITY * shipScale * p.gravityDir;
        const thrust = this.inputHeld ? SHIP_THRUST * shipScale * p.gravityDir : 0;
        p.vy += (grav + thrust) * dt;
        p.vy = Math.max(-SHIP_MAX_VEL, Math.min(SHIP_MAX_VEL, p.vy));
        p.y += p.vy * dt;
        break;
      }

      case 'ufo': {
        if (pressedThisTick) {
          p.vy = UFO_JUMP_VEL * jumpScale * p.gravityDir;
          p.onGround = false;
          if (!isDual) {
            this.orbBuffer = false;
            soundEngine.playJump();
          }
          this.particles.spawnRingBurst(
            p.x + pSize * 0.5,
            p.y + (p.gravityDir === 1 ? 0.1 : pSize - 0.1),
            '#ff9f1c'
          );
        }
        p.vy += UFO_GRAVITY * gravScale * p.gravityDir * dt;
        p.vy = Math.max(-UFO_MAX_FALL_VEL, Math.min(UFO_MAX_FALL_VEL, p.vy));
        p.y += p.vy * dt;
        break;
      }

      case 'wave': {
        const dirSign = this.inputHeld ? 1 : -1;
        const waveSlope = p.mini ? 1.55 : 1.0;
        p.vy = speed * waveSlope * dirSign * p.gravityDir;
        p.y += p.vy * dt;
        break;
      }

      case 'ball': {
        if (pressedThisTick && p.onGround) {
          p.gravityDir = p.gravityDir === 1 ? -1 : 1;
          p.vy = 2.5 * p.gravityDir;
          p.onGround = false;
          if (!isDual) {
            this.orbBuffer = false;
            soundEngine.playPortal();
          }
          this.particles.spawnRingBurst(p.x + pSize * 0.5, p.y + pSize * 0.5, '#ff4fd8');
        }
        p.vy += BALL_GRAVITY * gravScale * p.gravityDir * dt;
        p.vy = Math.max(-BALL_MAX_FALL_VEL, Math.min(BALL_MAX_FALL_VEL, p.vy));
        p.y += p.vy * dt;
        break;
      }

      case 'robot': {
        const boostTimer = isDual ? this.dualRobotBoostTimer : this.robotBoostTimer;
        if (this.inputHeld && p.onGround) {
          p.vy = ROBOT_JUMP_INITIAL_VEL * jumpScale * p.gravityDir;
          p.onGround = false;
          if (isDual) this.dualRobotBoostTimer = ROBOT_MAX_BOOST_TIME;
          else {
            this.robotBoostTimer = ROBOT_MAX_BOOST_TIME;
            this.orbBuffer = false;
            soundEngine.playJump();
          }
        } else if (this.inputHeld && boostTimer > 0) {
          p.vy += ROBOT_BOOST_ACCEL * jumpScale * p.gravityDir * dt;
          if (isDual) this.dualRobotBoostTimer = Math.max(0, boostTimer - dt);
          else this.robotBoostTimer = Math.max(0, boostTimer - dt);
        } else {
          if (isDual) this.dualRobotBoostTimer = 0;
          else this.robotBoostTimer = 0;
        }
        p.vy += ROBOT_GRAVITY * gravScale * p.gravityDir * dt;
        p.vy = Math.max(-CUBE_MAX_FALL_VEL, Math.min(CUBE_MAX_FALL_VEL, p.vy));
        p.y += p.vy * dt;
        break;
      }

      case 'spider': {
        if (pressedThisTick && p.onGround) {
          const newDir: 1 | -1 = p.gravityDir === 1 ? -1 : 1;
          const startY = p.y + pSize * 0.5;
          const targetY = this.findSpiderTargetY(newDir, p);
          p.gravityDir = newDir;
          p.y = targetY;
          p.vy = 0;
          p.onGround = true;
          if (!isDual) {
            this.orbBuffer = false;
            soundEngine.playOrb();
          }
          this.spiderBeams.push({
            x: p.x + pSize * 0.5,
            y1: startY,
            y2: targetY + pSize * 0.5,
            alpha: 1,
          });
          this.particles.spawnRingBurst(p.x + pSize * 0.5, targetY + pSize * 0.5, '#b94dff');
        } else {
          p.vy += SPIDER_GRAVITY * gravScale * p.gravityDir * dt;
          p.vy = Math.max(-SPIDER_MAX_FALL_VEL, Math.min(SPIDER_MAX_FALL_VEL, p.vy));
          p.y += p.vy * dt;
        }
        break;
      }
    }

    // Reset onGround before resolving surfaces
    p.onGround = false;

    // Floor boundary (y = 0)
    if (p.y <= 0) {
      p.y = 0;
      p.vy = Math.max(0, p.vy);
      if (p.gravityDir === 1) {
        p.onGround = true;
      }
    }

    // Ceiling boundary (classic ceiling vs high-altitude lethal spike platform)
    if (this.level.ceilingMode === 'no_ceiling') {
      if (p.y + pSize >= NO_CEILING_KILL_Y - 0.35) {
        this.killPlayer();
        return;
      }
    } else if (p.y + pSize >= CEILING_TILES) {
      p.y = CEILING_TILES - pSize;
      p.vy = Math.min(0, p.vy);
      if (p.gravityDir === -1) {
        p.onGround = true;
      }
    }
  }

  private updateWaveTrail(p: PlayerState, trail: { x: number; y: number }[]): void {
    const curSize = getPlayerSize(p);
    if (p.mode === 'wave') {
      const lastPt = trail[trail.length - 1];
      const cx = p.x + curSize * 0.5;
      const cy = p.y + curSize * 0.5;
      if (!lastPt || Math.hypot(cx - lastPt.x, cy - lastPt.y) > 0.14) {
        trail.push({ x: cx, y: cy });
      }
      const cutoffX = p.x - 10;
      while (trail.length > 0 && trail[0].x < cutoffX) {
        trail.shift();
      }
    } else if (trail.length > 0) {
      const cutoffX = p.x - 10;
      while (trail.length > 0 && trail[0].x < cutoffX) {
        trail.shift();
      }
    }
  }

  private updatePlayerRotation(dt: number, speed: number, p: PlayerState = this.player): void {
    switch (p.mode) {
      case 'cube': {
        if (p.onGround) {
          const snapTarget = Math.round(p.rotation / (Math.PI / 2)) * (Math.PI / 2);
          const diff = snapTarget - p.rotation;
          p.rotation += diff * Math.min(1, dt * 28);
          if (Math.abs(diff) < 0.02) p.rotation = snapTarget;
        } else {
          p.rotation += CUBE_ROTATION_SPEED * p.gravityDir * dt;
        }
        break;
      }
      case 'ball': {
        p.rotation += BALL_ROTATION_SPEED * p.gravityDir * dt;
        break;
      }
      case 'ship':
      case 'ufo': {
        const targetAngle = Math.max(-0.55, Math.min(0.55, -p.vy / 18));
        p.rotation += (targetAngle - p.rotation) * Math.min(1, dt * 14);
        break;
      }
      case 'wave': {
        const targetAngle = Math.atan2(-p.vy, speed);
        p.rotation += (targetAngle - p.rotation) * Math.min(1, dt * 24);
        break;
      }
      case 'robot':
      case 'spider': {
        p.rotation += (0 - p.rotation) * Math.min(1, dt * 18);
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

  private resolveObstacles(
    prevY: number,
    p: PlayerState = this.player,
    isDual = false
  ): void {
    const pSize = getPlayerSize(p);
    const pSolid = getPlayerSolidRect(p);
    const pHazard = getPlayerHazardRect(p);
    const padOrbTriggered = isDual ? this.dualTriggeredIndices : this.triggeredIndices;
    const canSlideBothSides =
      p.mode === 'ship' ||
      p.mode === 'ufo' ||
      p.mode === 'wave';

    for (let i = 0; i < this.level.obstacles.length; i++) {
      const rawObs = this.level.obstacles[i];
      if (rawObs.type === 'trigger_move' || rawObs.type === 'trigger_random') continue;
      const off = this.objectOffsets[i];
      const effX = rawObs.x + (off ? off.x : 0);
      const effY = rawObs.y + (off ? off.y : 0);
      const ow = rawObs.w ?? 1;
      if (effX > p.x + 2.5 || effX + ow < p.x - 1.5) {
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

          const landedOnTop = prevY >= obsTop - 0.34 && p.vy <= 1.2;
          const landedOnBottom =
            prevY + pSize <= obsBottom + 0.34 && p.vy >= -1.2;

          if (canSlideBothSides) {
            if (landedOnTop) {
              p.y = obsTop;
              p.vy = Math.max(0, p.vy);
              p.onGround = p.gravityDir === 1;
              pSolid.y = p.y;
            } else if (landedOnBottom) {
              p.y = obsBottom - pSize;
              p.vy = Math.min(0, p.vy);
              p.onGround = p.gravityDir === -1;
              pSolid.y = p.y;
            } else {
              this.killPlayer();
              return;
            }
          } else {
            if (p.gravityDir === 1 && landedOnTop) {
              p.y = obsTop;
              p.vy = 0;
              p.onGround = true;
              pSolid.y = p.y;
            } else if (p.gravityDir === -1 && landedOnBottom) {
              p.y = obsBottom - pSize;
              p.vy = 0;
              p.onGround = true;
              pSolid.y = p.y;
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
            Math.min(oRect.x + oRect.w, p.x + pSize * 0.78)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const surfY = oRect.y + t * oRect.h;
          if (p.y < surfY) {
            if (prevY >= surfY - 0.75 || canSlideBothSides) {
              p.y = surfY;
              p.vy = Math.max(0, p.vy);
              if (p.gravityDir === 1) p.onGround = true;
              pSolid.y = p.y;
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
            Math.min(oRect.x + oRect.w, p.x + pSize * 0.22)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const surfY = oRect.y + (1 - t) * oRect.h;
          if (p.y < surfY) {
            if (prevY >= surfY - 0.75 || canSlideBothSides) {
              p.y = surfY;
              p.vy = Math.max(0, p.vy);
              if (p.gravityDir === 1) p.onGround = true;
              pSolid.y = p.y;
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
            Math.min(oRect.x + oRect.w, p.x + pSize * 0.78)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const ceilY = oRect.y + (1 - t) * oRect.h;
          if (p.y + pSize > ceilY) {
            if (prevY + pSize <= ceilY + 0.75 || canSlideBothSides) {
              p.y = ceilY - pSize;
              p.vy = Math.min(0, p.vy);
              if (p.gravityDir === -1) p.onGround = true;
              pSolid.y = p.y;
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
            Math.min(oRect.x + oRect.w, p.x + pSize * 0.22)
          );
          const t = (sampleX - oRect.x) / oRect.w;
          const ceilY = oRect.y + t * oRect.h;
          if (p.y + pSize > ceilY) {
            if (prevY + pSize <= ceilY + 0.75 || canSlideBothSides) {
              p.y = ceilY - pSize;
              p.vy = Math.min(0, p.vy);
              if (p.gravityDir === -1) p.onGround = true;
              pSolid.y = p.y;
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
        case 'pad_pink':
        case 'pad_red':
        case 'pad_blue': {
          if (padOrbTriggered.has(i)) break;
          const padRect = { x: oRect.x, y: oRect.y, w: oRect.w, h: 0.45 };
          if (rectsOverlap(pSolid, padRect)) {
            padOrbTriggered.add(i);
            p.onGround = false;
            if (obs.type === 'pad_blue') {
              p.gravityDir = p.gravityDir === 1 ? -1 : 1;
              p.vy = -PAD_BLUE_VEL * p.gravityDir;
              soundEngine.playPortal();
              this.particles.spawnRingBurst(oRect.x + oRect.w * 0.5, oRect.y + 0.2, '#00d4ff');
              this.emitHUD();
            } else {
              const boost =
                obs.type === 'pad_red'
                  ? PAD_RED_VEL
                  : obs.type === 'pad_yellow'
                    ? PAD_YELLOW_VEL
                    : PAD_PINK_VEL;
              const col =
                obs.type === 'pad_red'
                  ? '#ff2a2a'
                  : obs.type === 'pad_yellow'
                    ? '#ffe600'
                    : '#ff4fd8';
              p.vy = boost * p.gravityDir;
              soundEngine.playPad();
              this.particles.spawnRingBurst(oRect.x + oRect.w * 0.5, oRect.y + 0.2, col);
            }
          }
          break;
        }

        case 'orb_yellow':
        case 'orb_pink':
        case 'orb_red':
        case 'orb_blue':
        case 'orb_black':
        case 'orb_green': {
          if (padOrbTriggered.has(i)) break;
          const orbRect = {
            x: oRect.x - 0.25,
            y: oRect.y - 0.25,
            w: oRect.w + 0.5,
            h: oRect.h + 0.5,
          };
          if (this.orbBuffer && rectsOverlap(pSolid, orbRect)) {
            padOrbTriggered.add(i);
            if (!this.dualPlayer) this.orbBuffer = false;
            p.onGround = false;
            const cx = oRect.x + oRect.w * 0.5;
            const cy = oRect.y + oRect.h * 0.5;

            if (obs.type === 'orb_blue') {
              p.gravityDir = p.gravityDir === 1 ? -1 : 1;
              p.vy = -ORB_BLUE_VEL * p.gravityDir;
              soundEngine.playPortal();
              this.particles.spawnRingBurst(cx, cy, '#00d4ff');
              this.emitHUD();
            } else if (obs.type === 'orb_green') {
              p.gravityDir = p.gravityDir === 1 ? -1 : 1;
              p.vy = -ORB_GREEN_VEL * p.gravityDir;
              soundEngine.playPortal();
              this.particles.spawnRingBurst(cx, cy, '#22ff66');
              this.emitHUD();
            } else if (obs.type === 'orb_black') {
              p.vy = -ORB_BLACK_VEL * p.gravityDir;
              soundEngine.playOrb();
              this.particles.spawnRingBurst(cx, cy, '#ffffff');
            } else {
              const boost =
                obs.type === 'orb_red'
                  ? ORB_RED_VEL
                  : obs.type === 'orb_yellow'
                    ? ORB_YELLOW_VEL
                    : ORB_PINK_VEL;
              const col =
                obs.type === 'orb_red'
                  ? '#ff2a2a'
                  : obs.type === 'orb_yellow'
                    ? '#ffe600'
                    : '#ff4fd8';
              p.vy = boost * p.gravityDir;
              soundEngine.playOrb();
              this.particles.spawnRingBurst(cx, cy, col);
            }
          }
          break;
        }

        case 'portal_dual':
        case 'portal_single': {
          if (this.triggeredIndices.has(i)) break;
          if (rectsOverlap(pSolid, oRect)) {
            this.triggeredIndices.add(i);
            soundEngine.playPortal();
            if (obs.type === 'portal_dual') {
              if (!this.dualPlayer) {
                const dualGrav: 1 | -1 = this.player.gravityDir === 1 ? -1 : 1;
                this.dualPlayer = {
                  ...this.player,
                  gravityDir: dualGrav,
                  vy: 4 * dualGrav,
                  onGround: false,
                };
                this.dualWaveTrail =
                  this.dualPlayer.mode === 'wave'
                    ? [{ x: this.dualPlayer.x + pSize * 0.5, y: this.dualPlayer.y + pSize * 0.5 }]
                    : [];
                this.dualTriggeredIndices.clear();
              }
              this.particles.spawnRingBurst(
                oRect.x + oRect.w * 0.5,
                oRect.y + oRect.h * 0.5,
                '#ff8c00'
              );
            } else {
              if (this.dualPlayer) {
                const dSize = getPlayerSize(this.dualPlayer);
                this.particles.spawnRingBurst(
                  this.dualPlayer.x + dSize * 0.5,
                  this.dualPlayer.y + dSize * 0.5,
                  '#38bdf8'
                );
              }
              this.dualPlayer = null;
              this.dualWaveTrail = [];
              this.particles.spawnRingBurst(
                oRect.x + oRect.w * 0.5,
                oRect.y + oRect.h * 0.5,
                '#38bdf8'
              );
            }
            this.emitHUD();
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
              if (this.dualPlayer) this.dualPlayer.mini = true;
              this.particles.spawnRingBurst(
                oRect.x + oRect.w * 0.5,
                oRect.y + oRect.h * 0.5,
                '#ff4fd8'
              );
            } else {
              this.player.mini = false;
              const maxNormalY = this.getCeilingLimit() - PLAYER_SIZE;
              this.player.y = Math.min(this.player.y, maxNormalY);
              if (this.dualPlayer) {
                this.dualPlayer.mini = false;
                this.dualPlayer.y = Math.min(this.dualPlayer.y, maxNormalY);
              }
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
            if (this.dualPlayer) {
              this.dualPlayer.speedMult = cfg.mult;
              this.dualPlayer.speedLabel = cfg.label;
            }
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
          if (padOrbTriggered.has(i)) break;
          if (rectsOverlap(pSolid, oRect)) {
            padOrbTriggered.add(i);
            soundEngine.playPortal();
            let ringColor = '#00f0ff';
            switch (obs.type) {
              case 'portal_ship':
                p.mode = 'ship';
                p.vy *= 0.4;
                ringColor = '#ff38b8';
                break;
              case 'portal_cube':
                p.mode = 'cube';
                ringColor = '#10ff88';
                break;
              case 'portal_ufo':
                p.mode = 'ufo';
                p.vy *= 0.4;
                ringColor = '#ff9f1c';
                break;
              case 'portal_wave':
                p.mode = 'wave';
                if (isDual) this.dualWaveTrail = [{ x: p.x + 0.5, y: p.y + 0.5 }];
                else this.waveTrail = [{ x: p.x + 0.5, y: p.y + 0.5 }];
                ringColor = '#00f0ff';
                break;
              case 'portal_ball':
                p.mode = 'ball';
                ringColor = '#ff4fd8';
                break;
              case 'portal_robot':
                p.mode = 'robot';
                if (isDual) this.dualRobotBoostTimer = 0;
                else this.robotBoostTimer = 0;
                ringColor = '#e2e8f0';
                break;
              case 'portal_spider':
                p.mode = 'spider';
                ringColor = '#b94dff';
                break;
              case 'portal_gravity_invert':
                p.gravityDir = -1;
                p.vy = Math.max(p.vy, 6);
                ringColor = '#ffe600';
                break;
              case 'portal_gravity_normal':
                p.gravityDir = 1;
                p.vy = Math.min(p.vy, -6);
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
    if (this.dualPlayer) {
      this.dualPlayer.dead = true;
      this.particles.spawnExplosion(
        this.dualPlayer.x,
        this.dualPlayer.y,
        this.custom.secondaryColor,
        this.custom.primaryColor
      );
    }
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
      dualPlayer: this.dualPlayer,
      custom: this.custom,
      particles: this.particles.particles,
      checkpoints: this.checkpoints,
      attempt: this.attempt,
      beatPulse: soundEngine.getBeatPulse(),
      shakeOffset,
      time: this.elapsedTime,
      triggeredOrbs: this.triggeredIndices,
      waveTrail: this.waveTrail,
      dualWaveTrail: this.dualWaveTrail,
      spiderBeams: this.spiderBeams,
      objectOffsets: this.objectOffsets,
      cameraY: this.cameraY,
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
      dual: Boolean(this.dualPlayer),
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
