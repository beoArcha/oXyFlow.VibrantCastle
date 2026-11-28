import { Player } from "../types";
import { SeededRng } from "./random/seededRng";

export interface CameraState {
  x: number;
  y: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
}

/**
 * Vertical lerp factor that ramps linearly from `baseFactor` (at zero distance)
 * to `catchUpFactor` (at `catchUpDistance` or more). Continuous, so there is no
 * step when the vertical gap crosses a threshold.
 */
export function verticalLerpFactor(
  verticalDelta: number,
  baseFactor: number,
  catchUpFactor: number,
  catchUpDistance: number
): number {
  const progress = Math.min(1, Math.abs(verticalDelta) / catchUpDistance);
  return baseFactor + (catchUpFactor - baseFactor) * progress;
}

/**
 * Manages viewport tracking, bounds clamping, lerping, and screen shake effects.
 * Completely decouples camera logic from drawing.
 */
export class CameraManager {
  public x: number = 0;
  public y: number = 0;
  public prevX: number = 0;
  public prevY: number = 0;
  private targetX: number = 0;
  private targetY: number = 0;
  private lerpFactor: number = 0.08;
  private verticalCatchUpFactor: number = 0.14;
  private verticalCatchUpDistance: number = 180;

  // Screen shake state
  private shakeTime: number = 0;
  private shakeIntensity: number = 0;
  public shakeOffsetX: number = 0;
  public shakeOffsetY: number = 0;

  private readonly stateBuffer: CameraState = {
    x: 0,
    y: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
  };

  private readonly interpolatedBuffer: CameraState = {
    x: 0,
    y: 0,
    shakeOffsetX: 0,
    shakeOffsetY: 0,
  };

  constructor(private readonly rng: SeededRng = new SeededRng()) {}

  public snapshotPreviousPosition(): void {
    this.prevX = this.x;
    this.prevY = this.y;
  }

  public triggerShake(duration: number, intensity: number) {
    this.shakeTime = duration;
    this.shakeIntensity = intensity;
  }

  public update(
    players: Player[],
    viewportWidth: number,
    viewportHeight: number,
    levelWidth: number,
    levelHeight: number
  ): CameraState {
    this.snapshotPreviousPosition();

    let sumX = 0;
    let sumY = 0;
    let activeCount = 0;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p.isDead) {
        sumX += p.x + p.width / 2;
        sumY += p.y + p.height / 2;
        activeCount++;
      }
    }

    if (activeCount > 0) {
      const avgX = sumX / activeCount;
      const avgY = sumY / activeCount;

      this.targetX = avgX - viewportWidth / 2;
      this.targetY = avgY - viewportHeight / 2 - 40;
    }

    // Smooth lerp (slightly more responsive on Y when traversing tall vertical shafts)
    const verticalLerp = verticalLerpFactor(
      this.targetY - this.y,
      this.lerpFactor,
      this.verticalCatchUpFactor,
      this.verticalCatchUpDistance
    );
    this.x += (this.targetX - this.x) * this.lerpFactor;
    this.y += (this.targetY - this.y) * verticalLerp;

    // Clamp within world boundaries
    this.x = Math.max(0, Math.min(this.x, Math.max(0, levelWidth - viewportWidth)));
    this.y = Math.max(0, Math.min(this.y, Math.max(0, levelHeight - viewportHeight)));

    // Screen shake update
    if (this.shakeTime > 0) {
      this.shakeOffsetX = this.rng.range(-1, 1) * this.shakeIntensity;
      this.shakeOffsetY = this.rng.range(-1, 1) * this.shakeIntensity;
      this.shakeTime--;
    } else {
      this.shakeOffsetX = 0;
      this.shakeOffsetY = 0;
    }

    this.stateBuffer.x = this.x;
    this.stateBuffer.y = this.y;
    this.stateBuffer.shakeOffsetX = this.shakeOffsetX;
    this.stateBuffer.shakeOffsetY = this.shakeOffsetY;
    return this.stateBuffer;
  }

  public getInterpolatedState(alpha: number = 1.0): CameraState {
    this.interpolatedBuffer.x = this.prevX + (this.x - this.prevX) * alpha;
    this.interpolatedBuffer.y = this.prevY + (this.y - this.prevY) * alpha;
    this.interpolatedBuffer.shakeOffsetX = this.shakeOffsetX;
    this.interpolatedBuffer.shakeOffsetY = this.shakeOffsetY;
    return this.interpolatedBuffer;
  }

  public reset(x: number = 0, y: number = 0) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.targetX = x;
    this.targetY = y;
    this.shakeTime = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }

  public snapToPlayers(
    players: Player[],
    viewportWidth: number,
    viewportHeight: number,
    levelWidth: number,
    levelHeight: number
  ) {
    let sumX = 0;
    let sumY = 0;
    let activeCount = 0;
    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (!p.isDead) {
        sumX += p.x + p.width / 2;
        sumY += p.y + p.height / 2;
        activeCount++;
      }
    }

    if (activeCount > 0) {
      const avgX = sumX / activeCount;
      const avgY = sumY / activeCount;

      this.targetX = Math.max(0, Math.min(avgX - viewportWidth / 2, Math.max(0, levelWidth - viewportWidth)));
      this.targetY = Math.max(0, Math.min(avgY - viewportHeight / 2 - 40, Math.max(0, levelHeight - viewportHeight)));
      this.x = this.targetX;
      this.y = this.targetY;
    }
    this.prevX = this.x;
    this.prevY = this.y;
    this.shakeTime = 0;
    this.shakeOffsetX = 0;
    this.shakeOffsetY = 0;
  }
}
