/** Default simulation seed used until the engine reseeds on level load. */
export const DEFAULT_SIMULATION_SEED = 0x5eed1234;

/**
 * Deterministic 32-bit PRNG (mulberry32). Same seed gives the same sequence on every platform.
 * Holds a single numeric state and allocates nothing per call, so it is safe in simulation ticks.
 * Not for security use; the simulation needs repeatability, not unpredictability.
 */
export class SeededRng {
  private state: number;

  constructor(seed: number = DEFAULT_SIMULATION_SEED) {
    this.state = seed >>> 0;
  }

  /** Restarts the sequence from the given seed. */
  public reseed(seed: number): void {
    this.state = seed >>> 0;
  }

  /** Next value in the half-open interval [0, 1). */
  public next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Next value in the half-open interval [min, max). */
  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}
