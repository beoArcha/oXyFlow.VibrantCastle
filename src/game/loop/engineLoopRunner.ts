import { fpsManager, TargetFps } from "../engine/fpsManager";
import { ILogger } from "@/lib/logger";

const MAX_STEPS_PER_FRAME = 8; // Guard against spiral of death

export interface IEngineLoopContext {
  getTargetFps(): TargetFps;
  onLoopStart(): void;
  onLoopStop(): void;
  fixedUpdate(stepMultiplier: number): void;
  snapshotPreviousPositions?(): void;
  renderFrame(alpha: number): void;
  /** Dispatches UI notifications deferred during the frame's fixed steps. */
  flushStateNotifications(): void;
  executeProtected(operationName: string, action: () => void): boolean;
  onFrameWorkMeasured?(workMs: number, nowMs: number): void;
  notifyStateChanged(): void;
  logger: ILogger;
}

function defaultLoopNow(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

/**
 * Manages requestAnimationFrame scheduling, fixed timestep accumulation,
 * pause toggling, and decoupled frame rendering interpolation.
 */
export class EngineLoopRunner {
  private isRunning: boolean = false;
  private isPaused: boolean = false;
  private animationId: number | null = null;
  private pendingWorkMs: number = 0;

  constructor(private readonly context: IEngineLoopContext) {}

  public get running(): boolean {
    return this.isRunning;
  }

  public get paused(): boolean {
    return this.isPaused;
  }

  public setPaused(paused: boolean): void {
    if (this.isPaused !== paused) {
      this.context.snapshotPreviousPositions?.();
    }
    this.isPaused = paused;
    this.context.notifyStateChanged();
  }

  public togglePause(forceState?: boolean): boolean {
    const nextPaused = forceState !== undefined ? forceState : !this.isPaused;
    if (this.isPaused !== nextPaused) {
      this.context.snapshotPreviousPositions?.();
    }
    this.isPaused = nextPaused;
    this.context.notifyStateChanged();
    return this.isPaused;
  }

  public start(): void {
    if (this.isRunning) return;

    this.context.logger.info("Starting GameEngine loop");
    this.isRunning = true;
    this.pendingWorkMs = 0;
    this.context.notifyStateChanged();

    fpsManager.setTargetFps(this.context.getTargetFps());
    fpsManager.reset();

    this.context.onLoopStart();

    let lastTimestamp: number | null = null;

    const loop = (timestamp: number) => {
      if (!this.isRunning) return;

      if (typeof requestAnimationFrame !== "undefined") {
        this.animationId = requestAnimationFrame(loop);
      }

      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }
      const elapsed = timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      const shouldRender = fpsManager.shouldExecuteFrame(timestamp);
      this.processFrame(elapsed, shouldRender);
    };

    if (typeof requestAnimationFrame !== "undefined") {
      this.animationId = requestAnimationFrame(loop);
    }
  }

  public stop(): void {
    this.context.logger.info("Stopping GameEngine loop");
    const wasRunning = this.isRunning;
    this.isRunning = false;
    this.pendingWorkMs = 0;

    if (this.animationId) {
      if (typeof cancelAnimationFrame !== "undefined") {
        cancelAnimationFrame(this.animationId);
      }
      this.animationId = null;
    }

    this.context.onLoopStop();
    if (wasRunning) {
      this.context.notifyStateChanged();
    }
  }

  public tick(dtMultiplier: number = 1.0): void {
    if (this.isPaused) {
      this.context.renderFrame(1.0);
      return;
    }
    this.context.fixedUpdate(dtMultiplier);
    this.context.flushStateNotifications();
    this.context.renderFrame(1.0);
  }

  public stepSingleFrame(): void {
    const wasPaused = this.isPaused;
    this.isPaused = false;
    this.tick(1.0);
    this.isPaused = wasPaused;
    this.context.notifyStateChanged();
  }

  private processFrame(elapsed: number, shouldRender: boolean = true): void {
    if (this.isPaused) {
      this.pendingWorkMs = 0;
      if (shouldRender) {
        this.context.executeProtected("renderFrame (paused)", () => this.context.renderFrame(1.0));
      }
      return;
    }

    const measureWork = typeof this.context.onFrameWorkMeasured === "function";
    const workStart = measureWork ? defaultLoopNow() : 0;

    fpsManager.pushDelta(elapsed);
    const stepMultiplier = fpsManager.getStepMultiplier();

    let updateSteps = 0;
    // Check the step cap before consuming so excess accumulator time is preserved for later frames.
    while (updateSteps < MAX_STEPS_PER_FRAME && fpsManager.consumeFixedStep()) {
      const success = this.context.executeProtected("fixedUpdate", () =>
        this.context.fixedUpdate(stepMultiplier)
      );
      if (!success) {
        break;
      }
      updateSteps++;
    }
    this.context.flushStateNotifications();

    if (shouldRender) {
      const alpha = fpsManager.getInterpolationAlpha();
      this.context.executeProtected("renderFrame", () => this.context.renderFrame(alpha));

      if (this.context.onFrameWorkMeasured) {
        const workEnd = defaultLoopNow();
        const totalWorkMs = this.pendingWorkMs + Math.max(0, workEnd - workStart);
        this.pendingWorkMs = 0;
        this.context.onFrameWorkMeasured(totalWorkMs, workEnd);
      }
    } else if (measureWork) {
      const workEnd = defaultLoopNow();
      this.pendingWorkMs += Math.max(0, workEnd - workStart);
    }
  }
}
