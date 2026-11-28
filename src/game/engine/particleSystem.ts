import { Particle } from "../types";
import { SeededRng } from "./random/seededRng";

/**
 * Particle simulation system decoupled from rendering.
 * Manages lifecycle, kinematics, turbulence, and emission of ambient and impact particles.
 * All randomness comes from the injected engine-owned RNG, so the same seed gives the same particles.
 */
export class ParticleSystem {
  private particles: Particle[] = [];

  constructor(private readonly rng: SeededRng = new SeededRng()) {
    this.generateAmbientParticles();
  }

  public getParticles(): readonly Particle[] {
    return this.particles;
  }

  public generateAmbientParticles(count: number = 55) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: this.rng.next() * 3600,
        y: this.rng.next() * 700,
        vx: -0.5 - this.rng.next() * 0.8,
        vy: 0.3 + this.rng.next() * 0.6,
        color: ["#d97706", "#b45309", "#d97706", "#fbbf24", "#eab308", "#f59e0b"][Math.floor(this.rng.next() * 6)],
        size: 2 + this.rng.next() * 4,
        life: this.rng.next() * 100,
        maxLife: 100 + this.rng.next() * 200,
        type: this.rng.next() > 0.4 ? "leaf" : "dust",
      });
    }
  }

  public spawnBurst(x: number, y: number, color: string, type: "spark" | "dust" | "magic", count: number = 10) {
    for (let i = 0; i < count; i++) {
      const angle = this.rng.next() * Math.PI * 2;
      const speed = 1.5 + this.rng.next() * 3.5;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (type === "dust" ? 1.0 : 0),
        color,
        size: type === "spark" || type === "magic" ? 2 + this.rng.next() * 3 : 4 + this.rng.next() * 6,
        life: 0,
        maxLife: 20 + this.rng.next() * 25,
        type: type === "magic" ? "spark" : type,
      });
    }
  }

  /**
   * Updates particle positions and lifecycles during simulation tick.
   */
  public update(cameraX: number = 0) {
    // Replenish ambient leaves
    if (this.particles.filter((p) => p.type === "leaf").length < 45) {
      this.particles.push({
        x: this.rng.next() * 3600 + cameraX,
        y: -20,
        vx: -0.5 - this.rng.next() * 0.8,
        vy: 0.3 + this.rng.next() * 0.6,
        color: ["#d97706", "#b45309", "#d97706", "#fbbf24", "#f59e0b"][Math.floor(this.rng.next() * 5)],
        size: 2 + this.rng.next() * 4,
        life: 0,
        maxLife: 150 + this.rng.next() * 100,
        type: "leaf",
      });
    }

    this.particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life++;

      if (p.type === "leaf") {
        p.vx += Math.sin(p.life * 0.05) * 0.02;
      }
    });

    this.particles = this.particles.filter(
      (p) => p.life < p.maxLife && p.x > -50 && p.x < 3700 && p.y < 750
    );
  }

  public clear() {
    this.particles = [];
  }

  /**
   * Drops all active particles and regenerates the ambient set from the current RNG state.
   * Call after reseeding the RNG so the same seed always yields the same particle state.
   */
  public reset() {
    this.clear();
    this.generateAmbientParticles();
  }
}
