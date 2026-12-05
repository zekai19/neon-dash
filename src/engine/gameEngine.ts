import { soundEngine } from '../audio/soundEngine';
import type {
  Checkpoint,
  GameHUDState,
  LevelData,
  PlayerCustomization,
  PlayerState,
} from '../types/game';
import {
  getObstacleRect,
  getPlayerHazardRect,
  getPlayerSolidRect,
  rectsOverlap,
  spikeHitsPlayer,
} from './collision';
import {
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
  SHIP_GRAVITY,
  SHIP_MAX_VEL,
  SHIP_THRUST,
} from './constants';
import { ParticleSystem } from './particles';
import { renderGame } from './renderer';

export interface GameEngineCallbacks {
  onHUDUpdate: (hud: GameHUDState) => void;
  onAttempt?: (attempt: number) => void;
  onProgress?: (percent: number, practice: boolean) => void;
  onWin?: (practice: boolean) => void;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private level: LevelData;
  private custom: PlayerCustomization;
  private callbacks: GameEngineCallbacks;

  private particles = new ParticleSystem();
  private player: PlayerState;
  private checkpoints: Checkpoint[] = [];
  private triggeredIndices = new Set<number>();

  private practiceMode: boolean;
  private startX: number;
  private attempt = 1;
  private bestPercent: number;
  private paused = false;

  private inputHeld = false;
  private orbBuffer = false;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private elapsedTime = 0;
  private respawnTimer = 0;
  private shakeTimer = 0;
  private trailTimer = 0;
  private hudEmitTimer = 0;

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
    this.setupCanvasScale();
  }

  private createInitialPlayer(): PlayerState {
    const startMode = this.level.startMode ?? 'cube';
    return {
      x: this.startX,
      y: startMode === 'ship' ? 3 : 0,
      vy: 0,
      rotation: 0,
      mode: startMode,
      gravityDir: 1,
      onGround: startMode === 'cube',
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
      this.orbBuffer = true;
    }
    this.inputHeld = true;
  }

  public releaseInput(): void {
    this.inputHeld = false;
    this.orbBuffer = false;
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
    });
    soundEngine.playCheckpoint();
    this.particles.spawnRingBurst(this.player.x + 0.5, this.player.y + 0.5, '#10ff88');
    this.emitHUD();
  }

  public removeLastCheckpoint(): void {
    if (!this.practiceMode || this.checkpoints.length === 0) return;
    this.checkpoints.pop();
    this.emitHUD();
  }

  private respawnAtStartOrCheckpoint(forceStart = false): void {
    this.triggeredIndices.clear();
    this.particles.clear();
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
        onGround: false,
        dead: false,
        won: false,
      };
    } else {
      this.player = this.createInitialPlayer();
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

  private fixedUpdate(dt: number): void {
    this.elapsedTime += dt;
    this.particles.update(dt);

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

    const speed = getTilesPerSecond(this.level.bpm, this.level.speedMultiplier ?? 1.0);
    const prevY = this.player.y;

    // Horizontal motion
    this.player.x += speed * dt;

    // Vertical physics depending on mode
    if (this.player.mode === 'cube') {
      // Auto-bunny-hop when holding jump on ground
      if (this.inputHeld && this.player.onGround) {
        this.player.vy = CUBE_JUMP_VEL * this.player.gravityDir;
        this.player.onGround = false;
        this.orbBuffer = false;
        soundEngine.playJump();
      }

      this.player.vy += CUBE_GRAVITY * this.player.gravityDir * dt;
      this.player.vy = Math.max(
        -CUBE_MAX_FALL_VEL,
        Math.min(CUBE_MAX_FALL_VEL, this.player.vy)
      );
      this.player.y += this.player.vy * dt;
    } else {
      // Ship mode: gravity + continuous thrust while holding
      const grav = SHIP_GRAVITY * this.player.gravityDir;
      const thrust = this.inputHeld ? SHIP_THRUST * this.player.gravityDir : 0;
      this.player.vy += (grav + thrust) * dt;
      this.player.vy = Math.max(-SHIP_MAX_VEL, Math.min(SHIP_MAX_VEL, this.player.vy));
      this.player.y += this.player.vy * dt;
    }

    // Reset onGround before resolving surfaces
    this.player.onGround = false;

    // Floor boundary (y = 0)
    if (this.player.y <= 0) {
      this.player.y = 0;
      if (this.player.gravityDir === 1) {
        this.player.vy = Math.max(0, this.player.vy);
        this.player.onGround = true;
      } else {
        this.player.vy = Math.max(0, this.player.vy);
      }
    }

    // Ceiling boundary (y = CEILING_TILES)
    if (this.player.y + PLAYER_SIZE >= CEILING_TILES) {
      this.player.y = CEILING_TILES - PLAYER_SIZE;
      if (this.player.gravityDir === -1) {
        this.player.vy = Math.min(0, this.player.vy);
        this.player.onGround = true;
      } else {
        this.player.vy = Math.min(0, this.player.vy);
      }
    }

    // Obstacle interactions & collisions
    this.resolveObstacles(prevY);
    if (this.player.dead) return;

    // Rotation update
    if (this.player.mode === 'cube') {
      if (this.player.onGround) {
        // Snap smoothly to nearest 90 degrees
        const snapTarget = Math.round(this.player.rotation / (Math.PI / 2)) * (Math.PI / 2);
        const diff = snapTarget - this.player.rotation;
        this.player.rotation += diff * Math.min(1, dt * 28);
        if (Math.abs(diff) < 0.02) this.player.rotation = snapTarget;
      } else {
        this.player.rotation += CUBE_ROTATION_SPEED * this.player.gravityDir * dt;
      }
    } else {
      // Ship tilts smoothly with vertical velocity
      const targetAngle = Math.max(-0.55, Math.min(0.55, -this.player.vy / 18));
      this.player.rotation += (targetAngle - this.player.rotation) * Math.min(1, dt * 14);
    }

    // Trail particles
    this.trailTimer += dt;
    if (this.player.mode === 'cube' && this.player.onGround && this.trailTimer >= 0.028) {
      this.trailTimer = 0;
      this.particles.spawnGroundTrail(
        this.player.x,
        this.player.y,
        this.custom.primaryColor,
        this.player.gravityDir
      );
    } else if (this.player.mode === 'ship' && this.trailTimer >= 0.022) {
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

    // Throttled HUD update (~15Hz for React UI while Canvas runs at 60-144Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.065) {
      this.hudEmitTimer = 0;
      this.callbacks.onProgress?.(percent, this.practiceMode);
      this.emitHUD();
    }
  }

  private resolveObstacles(prevY: number): void {
    const pSolid = getPlayerSolidRect(this.player);
    const pHazard = getPlayerHazardRect(this.player);

    for (let i = 0; i < this.level.obstacles.length; i++) {
      const obs = this.level.obstacles[i];
      const ow = obs.w ?? 1;
      // Fast horizontal broad-phase cull
      if (obs.x > this.player.x + 2.5 || obs.x + ow < this.player.x - 1.5) {
        continue;
      }

      const oRect = getObstacleRect(obs);

      switch (obs.type) {
        case 'block':
        case 'platform': {
          if (!rectsOverlap(pSolid, oRect)) break;

          const obsTop = oRect.y + oRect.h;
          const obsBottom = oRect.y;

          // Check safe top landing
          const landedOnTop = prevY >= obsTop - 0.3 && this.player.vy <= 0.5;
          // Check safe underside landing (inverted gravity or ship sliding)
          const landedOnBottom =
            prevY + PLAYER_SIZE <= obsBottom + 0.3 && this.player.vy >= -0.5;

          if (this.player.mode === 'ship') {
            if (landedOnTop) {
              this.player.y = obsTop;
              this.player.vy = 0;
              this.player.onGround = this.player.gravityDir === 1;
              pSolid.y = this.player.y;
            } else if (landedOnBottom) {
              this.player.y = obsBottom - PLAYER_SIZE;
              this.player.vy = 0;
              this.player.onGround = this.player.gravityDir === -1;
              pSolid.y = this.player.y;
            } else {
              this.killPlayer();
              return;
            }
          } else {
            // Cube mode
            if (this.player.gravityDir === 1 && landedOnTop) {
              this.player.y = obsTop;
              this.player.vy = 0;
              this.player.onGround = true;
              pSolid.y = this.player.y;
            } else if (this.player.gravityDir === -1 && landedOnBottom) {
              this.player.y = obsBottom - PLAYER_SIZE;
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
          // Generous orb activation radius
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

        case 'portal_ship':
        case 'portal_cube':
        case 'portal_gravity_invert':
        case 'portal_gravity_normal': {
          if (this.triggeredIndices.has(i)) break;
          if (rectsOverlap(pSolid, oRect)) {
            this.triggeredIndices.add(i);
            soundEngine.playPortal();
            let ringColor = '#00f0ff';
            if (obs.type === 'portal_ship') {
              this.player.mode = 'ship';
              this.player.vy *= 0.4;
              ringColor = '#ff38b8';
            } else if (obs.type === 'portal_cube') {
              this.player.mode = 'cube';
              ringColor = '#10ff88';
            } else if (obs.type === 'portal_gravity_invert') {
              this.player.gravityDir = -1;
              this.player.vy = Math.max(this.player.vy, 6);
              ringColor = '#ffe600';
            } else if (obs.type === 'portal_gravity_normal') {
              this.player.gravityDir = 1;
              this.player.vy = Math.min(this.player.vy, -6);
              ringColor = '#00d4ff';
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
      practiceMode: this.practiceMode,
      checkpointCount: this.checkpoints.length,
      paused: this.paused,
      won: this.player.won,
      bestPercent: this.bestPercent,
    });
  }
}
