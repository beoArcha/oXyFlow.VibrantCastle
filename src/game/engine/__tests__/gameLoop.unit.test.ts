import { describe, it, expect, beforeEach } from "bun:test";
import { FPSManager, TargetFps } from "../fpsManager";
import { CameraManager } from "../cameraManager";
import { GameEngine } from "../../loop/engine";
import { GameInputEngine } from "../../loop/input";
import { PlayerId, InputMap } from "../../types";
import { debugManager } from "../../debug/debugManager";
import { defaultSaveApplicator } from "../../logic/save/saveApplicator";
import type { SaveState } from "../../types";

class ScriptedInputEngine extends GameInputEngine {
  private readonly inputs: Record<PlayerId, InputMap> = {
    [PlayerId.Player1]: ScriptedInputEngine.emptyMap(),
    [PlayerId.Player2]: ScriptedInputEngine.emptyMap(),
  };

  private static emptyMap(): InputMap {
    return {
      left: false,
      right: false,
      up: false,
      down: false,
      jump: false,
      action1: false,
      action2: false,
      magic1: false,
      magic2: false,
      potion1: false,
      potion2: false,
      potion3: false,
    };
  }

  public setAction(id: PlayerId, action: keyof InputMap, pressed: boolean): void {
    this.inputs[id][action] = pressed;
  }

  public override getInputs(id: PlayerId): InputMap {
    return this.inputs[id];
  }
}

describe("Game Loop, 60 Hz Fixed Physics & Render Pacing", () => {
  let fps: FPSManager;

  beforeEach(() => {
    fps = new FPSManager(60);
  });

  describe("Fixed 60 Hz simulation contract & render cap intervals", () => {
    it("should support only 30, 60, 90, and 120 FPS caps", () => {
      // Arrange
      const expected: readonly TargetFps[] = [30, 60, 90, 120];

      // Act
      const supported = FPSManager.SUPPORTED_FPS;

      // Assert
      expect(supported).toEqual(expected);
      expect(FPSManager.BASELINE_FPS).toBe(60);
    });

    it("should keep fixed simulation step at 60 Hz (16.667 ms) and multiplier 1.0 across all FPS caps", () => {
      // Arrange
      const caps = FPSManager.SUPPORTED_FPS;

      // Act & Assert
      for (const cap of caps) {
        fps.setTargetFps(cap);
        expect(fps.getFixedStepMs()).toBeCloseTo(1000 / 60, 6);
        expect(fps.getStepMultiplier()).toBe(1.0);
      }
    });

    it("should compute accurate render frame pacing intervals for each FPS cap", () => {
      // Arrange & Act & Assert
      expect(fps.getTargetFrameIntervalMs(30)).toBeCloseTo(33.333, 2);
      expect(fps.getTargetFrameIntervalMs(60)).toBeCloseTo(16.667, 2);
      expect(fps.getTargetFrameIntervalMs(90)).toBeCloseTo(11.111, 2);
      expect(fps.getTargetFrameIntervalMs(120)).toBeCloseTo(8.333, 2);
    });
  });

  describe("Fixed timestep accumulator & interpolation alpha", () => {
    it("should accumulate elapsed time and consume discrete 60 Hz steps", () => {
      // Arrange
      fps.setTargetFps(120);
      fps.pushDelta(16.67);

      // Act
      const first = fps.consumeFixedStep();
      const second = fps.consumeFixedStep();

      // Assert
      expect(first).toBe(true);
      expect(second).toBe(false);
    });

    it("should consume multiple 60 Hz steps on lag spikes", () => {
      // Arrange
      fps.pushDelta(3 * fps.getFixedStepMs() + 1);

      // Act
      let steps = 0;
      while (fps.consumeFixedStep()) {
        steps++;
      }

      // Assert
      expect(steps).toBe(3);
    });

    it("should prevent spiral of death by clamping accumulated time to MAX_ACCUMULATOR_MS", () => {
      // Arrange
      fps.setTargetFps(60);

      // Act
      fps.pushDelta(5000);

      // Assert
      expect(fps.getAccumulator()).toBeLessThanOrEqual(FPSManager.MAX_ACCUMULATOR_MS);
      expect(fps.getAccumulator()).toBe(250);
    });

    it("should calculate normalized interpolation alpha in [0.0, 1.0] against the 60 Hz step", () => {
      // Arrange
      fps.setTargetFps(120);
      fps.pushDelta((1000 / 60) * 0.5);

      // Act
      const alpha = fps.getInterpolationAlpha();

      // Assert
      expect(alpha).toBeCloseTo(0.5, 4);
    });
  });

  describe("Simulated fake-clock frame pacing", () => {
    for (const cap of [30, 60, 90, 120] as TargetFps[]) {
      it(`should hold ${cap} FPS frame pacing within +/-1 ms on a simulated 1 ms clock`, () => {
        // Arrange
        const pacedFps = new FPSManager(cap);
        const targetInterval = 1000 / cap;
        const renderTimestamps: number[] = [];

        // Act
        for (let nowMs = 0; nowMs <= 2000; nowMs += 1) {
          if (pacedFps.shouldExecuteFrame(nowMs)) {
            renderTimestamps.push(nowMs);
          }
        }

        // Assert
        expect(renderTimestamps.length).toBe(cap * 2 + 1);
        let sumDelta = 0;
        for (let i = 1; i < renderTimestamps.length; i++) {
          const delta = renderTimestamps[i] - renderTimestamps[i - 1];
          sumDelta += delta;
          expect(Math.abs(delta - targetInterval)).toBeLessThanOrEqual(1.0);
        }
        const meanDelta = sumDelta / (renderTimestamps.length - 1);
        expect(Math.abs(meanDelta - targetInterval)).toBeLessThanOrEqual(0.1);
      });
    }
  });

  describe("Cross-cap physics determinism with fake clock", () => {
    it("should produce identical positions and HP after 2 seconds of identical input across 30, 60, 90, and 120 FPS", () => {
      // Arrange
      const originalRaf = globalThis.requestAnimationFrame;
      const originalCaf = globalThis.cancelAnimationFrame;

      const runForCap = (cap: TargetFps) => {
        const rafHolder: { cb: ((timestamp: number) => void) | null } = { cb: null };
        let renderCalls = 0;
        (globalThis as unknown as { requestAnimationFrame: (cb: (t: number) => void) => number }).requestAnimationFrame =
          (cb: (t: number) => void) => {
            rafHolder.cb = cb;
            return 1;
          };
        (globalThis as unknown as { cancelAnimationFrame: () => void }).cancelAnimationFrame = () => {};

        const scriptedInputs = new ScriptedInputEngine();
        const engine = new GameEngine({ inputs: scriptedInputs });
        engine.resetLevel("courtyard");
        engine.setTargetFps(cap);

        const originalRenderFrame = engine.renderFrame.bind(engine);
        engine.renderFrame = (alpha?: number) => {
          renderCalls++;
          originalRenderFrame(alpha);
        };

        const enemy = engine.enemies[0];
        if (enemy) {
          enemy.x = 220;
          enemy.prevX = 220;
          enemy.patrolMinX = 160;
          enemy.patrolMaxX = 320;
          enemy.vx = 1.5;
        }

        engine.start();

        // Drive 2000 ms on a 1 ms simulated clock with identical timed inputs.
        for (let nowMs = 0; nowMs <= 2000; nowMs += 1) {
          scriptedInputs.setAction(PlayerId.Player1, "right", nowMs >= 100 && nowMs < 1500);
          scriptedInputs.setAction(PlayerId.Player1, "jump", nowMs >= 300 && nowMs < 400);
          scriptedInputs.setAction(PlayerId.Player1, "action1", nowMs >= 600 && nowMs < 700);
          if (rafHolder.cb) {
            const cb = rafHolder.cb;
            rafHolder.cb = null;
            cb(nowMs);
          }
        }

        const p1 = engine.players[0];
        const snapshot = {
          simulationTicks: engine.simulationTicks,
          playerX: p1.x,
          playerY: p1.y,
          playerVx: p1.vx,
          playerVy: p1.vy,
          playerHealth: p1.health,
          enemyX: engine.enemies[0]?.x ?? null,
          enemyHealth: engine.enemies[0]?.health ?? null,
        };
        engine.stop();
        return { cap, renderCalls, snapshot };
      };

      // Act
      let results: ReturnType<typeof runForCap>[] = [];
      try {
        results = ([30, 60, 90, 120] as TargetFps[]).map((cap) => runForCap(cap));
      } finally {
        globalThis.requestAnimationFrame = originalRaf;
        globalThis.cancelAnimationFrame = originalCaf;
      }

      // Assert
      const baseline60 = results[1].snapshot;
      expect(baseline60.simulationTicks).toBe(120);
      for (const result of results) {
        expect(result.renderCalls).toBe(result.cap * 2 + 1);
        expect(result.snapshot).toEqual(baseline60);
      }
    });
  });

  describe("GameEngine decoupled simulation, interpolation & snaps", () => {
    it("should advance physics in fixedUpdate without an attached canvas", () => {
      // Arrange
      const engine = new GameEngine();
      const p1 = engine.players[0];
      p1.y -= 120;
      const initialY = p1.y;

      // Act
      engine.fixedUpdate(1.0);
      engine.fixedUpdate(1.0);
      engine.fixedUpdate(1.0);

      // Assert
      expect(p1.vy).toBeGreaterThan(0);
      expect(p1.y).toBeGreaterThan(initialY);
    });

    it("should not mutate player physics state during renderFrame", () => {
      // Arrange
      const engine = new GameEngine();
      const p1 = engine.players[0];
      const stateBefore = { x: p1.x, y: p1.y, vx: p1.vx, vy: p1.vy };

      // Act
      engine.renderFrame(0.5);

      // Assert
      expect(p1.x).toBe(stateBefore.x);
      expect(p1.y).toBe(stateBefore.y);
      expect(p1.vx).toBe(stateBefore.vx);
      expect(p1.vy).toBe(stateBefore.vy);
    });

    it("should freeze physics in isPaused mode while allowing renderFrame", () => {
      // Arrange
      const engine = new GameEngine();
      engine.setPaused(true);
      const p1 = engine.players[0];
      const initialY = p1.y;

      // Act
      engine.tick(1.0);

      // Assert
      expect(p1.y).toBe(initialY);
      expect(p1.vy).toBe(0);
    });

    it("should advance simulation by exactly 1 step via stepSingleFrame", () => {
      // Arrange
      const engine = new GameEngine();
      engine.setPaused(true);
      const p1 = engine.players[0];
      const initialY = p1.y;

      // Act
      engine.stepSingleFrame();

      // Assert
      expect(p1.vy).toBeGreaterThan(0);
      expect(p1.y).toBeGreaterThan(initialY);
      expect(engine.isPaused).toBe(true);
    });

    it("should interpolate camera state for alpha 0, 0.5, and 1 and snap on snapToPlayers", () => {
      // Arrange
      const camera = new CameraManager();
      camera.reset(100, 200);
      camera.prevX = 100;
      camera.prevY = 200;
      camera.x = 120;
      camera.y = 240;

      // Act
      const atZero = { ...camera.getInterpolatedState(0) };
      const atHalf = { ...camera.getInterpolatedState(0.5) };
      const atOne = { ...camera.getInterpolatedState(1) };

      camera.snapToPlayers(
        [{ x: 800, y: 400, width: 32, height: 48, isDead: false } as unknown as GameEngine["players"][number]],
        400,
        300,
        2400,
        800
      );
      const afterSnapHalf = camera.getInterpolatedState(0.5);

      // Assert
      expect(atZero.x).toBe(100);
      expect(atZero.y).toBe(200);
      expect(atHalf.x).toBe(110);
      expect(atHalf.y).toBe(220);
      expect(atOne.x).toBe(120);
      expect(atOne.y).toBe(240);
      expect(camera.prevX).toBe(camera.x);
      expect(camera.prevY).toBe(camera.y);
      expect(afterSnapHalf.x).toBe(camera.x);
      expect(afterSnapHalf.y).toBe(camera.y);
    });

    it("should snap prevX and prevY on teleportPlayer, loadLocation, god-mode pit respawn, and save restore", () => {
      // Arrange
      const engine = new GameEngine();
      const p1 = engine.players[0];

      // Act & Assert: teleport snap
      p1.prevX = 10;
      p1.prevY = 10;
      engine.teleportPlayer(PlayerId.Player1, 500, 300);
      expect(p1.prevX).toBe(p1.x);
      expect(p1.prevY).toBe(p1.y);

      // Act & Assert: god-mode pit respawn snap
      debugManager.state.godMode = true;
      try {
        p1.x = 700;
        p1.y = engine.levelHeight + 150;
        engine.fixedUpdate(1.0);
        expect(p1.x).toBe(engine.spawnPoint.x);
        expect(p1.y).toBe(engine.spawnPoint.y);
        expect(p1.prevX).toBe(p1.x);
        expect(p1.prevY).toBe(p1.y);
      } finally {
        debugManager.state.godMode = false;
      }

      // Act & Assert: save applicator snap
      const saveState = {
        levelId: "courtyard",
        checkpointX: 640,
        checkpointY: 280,
        p1Health: 100,
        p1Score: 0,
      } as SaveState;
      defaultSaveApplicator.applySaveState(saveState, engine.players, engine.enemies, engine.entities);
      expect(p1.prevX).toBe(640);
      expect(p1.prevY).toBe(280);

      // Act & Assert: level load snap
      const originalRaf = globalThis.requestAnimationFrame;
      const originalCaf = globalThis.cancelAnimationFrame;
      globalThis.requestAnimationFrame = () => 0;
      globalThis.cancelAnimationFrame = () => {};
      try {
        engine.loadLocation("grand_hall");
        const loadedP1 = engine.players[0];
        expect(loadedP1.prevX).toBe(loadedP1.x);
        expect(loadedP1.prevY).toBe(loadedP1.y);
        expect(engine.cameraManager.prevX).toBe(engine.cameraManager.x);
        expect(engine.cameraManager.prevY).toBe(engine.cameraManager.y);
      } finally {
        engine.stop();
        globalThis.requestAnimationFrame = originalRaf;
        globalThis.cancelAnimationFrame = originalCaf;
      }
    });
  });
});
