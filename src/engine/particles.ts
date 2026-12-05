import type { Particle } from '../types/game';

export class ParticleSystem {
  particles: Particle[] = [];

  clear(): void {
    this.particles = [];
  }

  spawnGroundTrail(x: number, y: number, color: string, gravityDir: 1 | -1): void {
    if (this.particles.length > 260) return;
    this.particles.push({
      x: x + Math.random() * 0.15,
      y: y + (gravityDir === 1 ? 0.05 : 0.95),
      vx: -3.5 - Math.random() * 3.5,
      vy: (Math.random() * 2.2 + 0.5) * gravityDir,
      size: 4 + Math.random() * 5,
      color,
      alpha: 0.9,
      life: 0,
      maxLife: 0.25 + Math.random() * 0.2,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      shape: 'square',
    });
  }

  spawnShipTrail(x: number, y: number, color: string, thrusting: boolean): void {
    if (this.particles.length > 260) return;
    const count = thrusting ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x - 0.1,
        y: y + 0.5 + (Math.random() - 0.5) * 0.35,
        vx: -5 - Math.random() * 4,
        vy: (Math.random() - 0.5) * (thrusting ? 3.5 : 1.5),
        size: thrusting ? 6 + Math.random() * 5 : 4 + Math.random() * 3,
        color: thrusting ? '#00f0ff' : color,
        alpha: 0.95,
        life: 0,
        maxLife: 0.22 + Math.random() * 0.18,
        rotation: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 8,
        shape: 'square',
      });
    }
  }

  spawnExplosion(x: number, y: number, primary: string, secondary: string): void {
    // Expanding shockwave ring
    this.particles.push({
      x: x + 0.5,
      y: y + 0.5,
      vx: 0,
      vy: 0,
      size: 16,
      color: primary,
      alpha: 1,
      life: 0,
      maxLife: 0.42,
      rotation: 0,
      vRot: 0,
      shape: 'ring',
    });

    // Geometric shards
    for (let i = 0; i < 34; i++) {
      const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.3;
      const speed = 4 + Math.random() * 14;
      this.particles.push({
        x: x + 0.5,
        y: y + 0.5,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 9,
        color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? primary : secondary,
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 16,
        shape: i % 3 === 0 ? 'triangle' : 'square',
      });
    }
  }

  spawnRingBurst(x: number, y: number, color: string): void {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      size: 14,
      color,
      alpha: 1,
      life: 0,
      maxLife: 0.32,
      rotation: 0,
      vRot: 0,
      shape: 'ring',
    });
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      const speed = 3 + Math.random() * 5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 4,
        color,
        alpha: 1,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.15,
        rotation: angle,
        vRot: 6,
        shape: 'square',
      });
    }
  }

  update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.shape === 'ring') {
        p.size += dt * 240;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy -= 14 * dt; // subtle gravity on shards
        p.rotation += p.vRot * dt;
      }
      p.alpha = 1 - p.life / p.maxLife;
    }
  }
}
