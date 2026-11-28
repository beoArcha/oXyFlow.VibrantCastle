import { describe, it, expect } from "bun:test";
import { SeededRng } from "../random/seededRng";
import { ParticleSystem } from "../particleSystem";
import { CameraManager } from "../cameraManager";

function drawSequence(rng: SeededRng, count: number): number[] {
  const values: number[] = [];
  for (let i = 0; i < count; i++) values.push(rng.next());
  return values;
}

describe("SeededRng", () => {
  it("gives the same sequence for the same seed", () => {
    const first = drawSequence(new SeededRng(12345), 64);
    const second = drawSequence(new SeededRng(12345), 64);
    expect(second).toEqual(first);
  });

  it("gives a different sequence for a different seed", () => {
    const first = drawSequence(new SeededRng(1), 16);
    const second = drawSequence(new SeededRng(2), 16);
    expect(second).not.toEqual(first);
  });

  it("keeps every value in the half-open interval [0, 1)", () => {
    const values = drawSequence(new SeededRng(99), 2000);
    for (const value of values) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("keeps range values within [min, max)", () => {
    const rng = new SeededRng(7);
    for (let i = 0; i < 500; i++) {
      const value = rng.range(-1, 1);
      expect(value).toBeGreaterThanOrEqual(-1);
      expect(value).toBeLessThan(1);
    }
  });

  it("restarts the same sequence after reseed", () => {
    const rng = new SeededRng(555);
    const first = drawSequence(rng, 10);
    drawSequence(rng, 37);
    rng.reseed(555);
    expect(drawSequence(rng, 10)).toEqual(first);
  });
});

describe("ParticleSystem determinism", () => {
  it("spawnBurst with the same seed gives identical particles", () => {
    const a = new ParticleSystem(new SeededRng(4242));
    const b = new ParticleSystem(new SeededRng(4242));
    a.clear();
    b.clear();

    a.spawnBurst(120, 80, "#fbbf24", "spark", 12);
    b.spawnBurst(120, 80, "#fbbf24", "spark", 12);

    expect(a.getParticles()).toEqual(b.getParticles());
    expect(a.getParticles().length).toBe(12);
  });

  it("ambient particles with the same seed are identical", () => {
    const a = new ParticleSystem(new SeededRng(9));
    const b = new ParticleSystem(new SeededRng(9));
    expect(a.getParticles()).toEqual(b.getParticles());
  });
});

describe("CameraManager shake determinism", () => {
  it("gives the same shake offsets with the same seed", () => {
    const a = new CameraManager(new SeededRng(31));
    const b = new CameraManager(new SeededRng(31));
    a.triggerShake(5, 10);
    b.triggerShake(5, 10);

    const offsetsA: number[] = [];
    const offsetsB: number[] = [];
    for (let i = 0; i < 5; i++) {
      a.update([], 320, 200, 2000, 800);
      b.update([], 320, 200, 2000, 800);
      offsetsA.push(a.shakeOffsetX, a.shakeOffsetY);
      offsetsB.push(b.shakeOffsetX, b.shakeOffsetY);
    }

    expect(offsetsB).toEqual(offsetsA);
    expect(offsetsA.some((value) => value !== 0)).toBe(true);
  });

  it("keeps shake offsets within the configured intensity", () => {
    const cam = new CameraManager(new SeededRng(8));
    cam.triggerShake(50, 4);
    for (let i = 0; i < 50; i++) {
      cam.update([], 320, 200, 2000, 800);
      expect(Math.abs(cam.shakeOffsetX)).toBeLessThanOrEqual(4);
      expect(Math.abs(cam.shakeOffsetY)).toBeLessThanOrEqual(4);
    }
  });
});
