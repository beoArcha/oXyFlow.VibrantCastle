export type TargetFps = 30 | 60 | 90 | 120;

/**
 * FPS Management, Render Cap Pacing, and Fixed 60 Hz Simulation Accumulator.
 *
 * Simulation always advances at a deterministic 60 Hz fixed step (dt = 1/60 s,
 * stepMultiplier = 1.0), independent of the configured render cap (30/60/90/120 FPS).
 * Render frames are paced to `1000 / targetFps` ms and interpolated using
 * `alpha = accumulator / FIXED_STEP_MS`.
 */
export class FPSManager {
  public static readonly BASELINE_FPS = 60;
  public static readonly FIXED_STEP_MS = 1000 / FPSManager.BASELINE_FPS;
  private static readonly STEP_EPSILON_MS = 1e-6;

  public static readonly SUPPORTED_FPS: readonly TargetFps[] = [30, 60, 90, 120];
  public static readonly MAX_ACCUMULATOR_MS = 250; // Guard against spiral of death after background tab pause

  private targetFps: TargetFps = 60;
  private lastFrameTimestamp: number | null = null;
  private accumulator: number = 0;

  // Real-time FPS measurement
  private measuredFps: number = 60;
  private frameCountInWindow: number = 0;
  private lastFpsWindowTime: number | null = null;

  constructor(initialFps: TargetFps = 60) {
    this.setTargetFps(initialFps);
  }

  public setTargetFps(fps: TargetFps) {
    if (FPSManager.SUPPORTED_FPS.includes(fps)) {
      this.targetFps = fps;
    }
  }

  public getTargetFps(): TargetFps {
    return this.targetFps;
  }

  /**
   * Duration of a single deterministic 60 Hz simulation step in milliseconds.
   */
  public getFixedStepMs(): number {
    return FPSManager.FIXED_STEP_MS;
  }

  /**
   * Delta multiplier for the 60 Hz simulation step (always 1.0).
   */
  public getStepMultiplier(): number {
    return 1.0;
  }

  /**
   * Pushes elapsed real time into the accumulator with spiral-of-death guard.
   */
  public pushDelta(deltaMs: number): number {
    const safeDelta = Math.max(0, Math.min(deltaMs, FPSManager.MAX_ACCUMULATOR_MS));
    this.accumulator = Math.min(this.accumulator + safeDelta, FPSManager.MAX_ACCUMULATOR_MS);
    return this.accumulator;
  }

  /**
   * Consumes a single 60 Hz fixed step if enough time has accumulated.
   */
  public consumeFixedStep(): boolean {
    const stepMs = FPSManager.FIXED_STEP_MS;
    if (this.accumulator + FPSManager.STEP_EPSILON_MS >= stepMs) {
      this.accumulator = Math.max(0, this.accumulator - stepMs);
      return true;
    }
    return false;
  }

  /**
   * Returns current interpolation factor alpha in [0.0, 1.0] for decoupled rendering.
   */
  public getInterpolationAlpha(): number {
    return Math.max(0.0, Math.min(1.0, this.accumulator / FPSManager.FIXED_STEP_MS));
  }

  /**
   * Target interval between rendered frames in milliseconds for the configured FPS cap.
   */
  public getTargetFrameIntervalMs(fps: TargetFps = this.targetFps): number {
    return 1000 / fps;
  }

  /**
   * Records a rendered frame timestamp and updates measured FPS telemetry.
   */
  public recordFrameRender(timestamp: number) {
    if (this.lastFpsWindowTime === null) {
      this.lastFpsWindowTime = timestamp;
      this.frameCountInWindow = 1;
      return;
    }
    this.frameCountInWindow++;
    const timeSinceWindow = timestamp - this.lastFpsWindowTime;
    if (timeSinceWindow >= 500) {
      this.measuredFps = Math.round((this.frameCountInWindow * 1000) / timeSinceWindow);
      this.frameCountInWindow = 0;
      this.lastFpsWindowTime = timestamp;
    }
  }

  /**
   * Determines if a render frame should execute at the current timestamp,
   * pacing execution to the configured FPS cap.
   */
  public shouldExecuteFrame(timestamp: number): boolean {
    if (this.lastFrameTimestamp === null) {
      this.lastFrameTimestamp = timestamp;
      this.lastFpsWindowTime = timestamp;
      this.frameCountInWindow = 1;
      return true;
    }

    const interval = this.getTargetFrameIntervalMs();
    const elapsed = timestamp - this.lastFrameTimestamp;
    // Scale tolerance with the frame interval so pacing stays within +/-1 ms across 30-120 FPS.
    const tolerance = Math.min(0.9, interval * 0.06);

    if (elapsed >= interval - tolerance) {
      // Avoid spiral-of-death burst rendering if the tab was inactive.
      if (elapsed > interval * 4) {
        this.lastFrameTimestamp = timestamp;
      } else {
        this.lastFrameTimestamp += interval;
        if (this.lastFrameTimestamp < timestamp - interval) {
          this.lastFrameTimestamp = timestamp;
        }
      }

      this.recordFrameRender(timestamp);
      return true;
    }

    return false;
  }

  /**
   * Returns current measured frames per second.
   */
  public getMeasuredFps(): number {
    return this.measuredFps;
  }

  public getAccumulator(): number {
    return this.accumulator;
  }

  public reset() {
    this.lastFrameTimestamp = null;
    this.accumulator = 0;
    this.frameCountInWindow = 0;
    this.lastFpsWindowTime = null;
    this.measuredFps = this.targetFps;
  }
}

export const fpsManager = new FPSManager(60);
export default fpsManager;
