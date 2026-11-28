import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { EngineStateNotifier } from "../engineStateNotifier";
import { EngineLoopRunner, IEngineLoopContext } from "../engineLoopRunner";
import { GameEngine, type EngineUiSnapshot } from "../engine";
import { engineLogger } from "../../logger/gameLogger";

const SETTLE_STEPS = 240;
const FRAME_STEPS = 12;

interface NotifierHarness {
  notifier: EngineStateNotifier;
  calls: { invalidations: number; listener: number };
}

function aNotifier(): NotifierHarness {
  const calls = { invalidations: 0, listener: 0 };
  const notifier = new EngineStateNotifier(
    () => {
      calls.invalidations++;
    },
    () => {}
  );
  notifier.subscribe(() => {
    calls.listener++;
  });
  return { notifier, calls };
}

/** Runs fixed steps as the loop does, flushing after each, until the level has settled. */
function settle(engine: GameEngine): void {
  for (let i = 0; i < SETTLE_STEPS; i++) {
    engine.fixedUpdate(1);
    engine.flushStateNotifications();
  }
}

function aRecordingLoopContext(order: string[]): IEngineLoopContext {
  return {
    getTargetFps: () => 60,
    onLoopStart: () => {},
    onLoopStop: () => {},
    fixedUpdate: () => {
      order.push("step");
    },
    renderFrame: () => {
      order.push("render");
    },
    flushStateNotifications: () => {
      order.push("flush");
    },
    executeProtected: (_op, action) => {
      action();
      return true;
    },
    notifyStateChanged: () => {
      order.push("notify");
    },
    logger: engineLogger,
  };
}

describe("EngineStateNotifier", () => {
  it("should dispatch at once when notified outside a deferred scope", () => {
    // Arrange
    const { notifier, calls } = aNotifier();

    // Act
    notifier.notify();

    // Assert
    expect(calls.listener).toBe(1);
    expect(notifier.hasPending).toBe(false);
  });

  it("should only invalidate and mark pending when notified inside a deferred scope", () => {
    // Arrange
    const { notifier, calls } = aNotifier();

    // Act
    notifier.runDeferred(() => {
      notifier.notify();
      notifier.notify();
    });

    // Assert
    expect(calls.invalidations).toBe(2);
    expect(calls.listener).toBe(0);
    expect(notifier.hasPending).toBe(true);
  });

  it("should dispatch exactly one listener round when flushed after several deferred notifications", () => {
    // Arrange
    const { notifier, calls } = aNotifier();
    notifier.runDeferred(() => {
      notifier.notify();
      notifier.notify();
    });

    // Act
    notifier.flush();
    notifier.flush();

    // Assert
    expect(calls.listener).toBe(1);
    expect(notifier.hasPending).toBe(false);
  });

  it("should leave the deferred scope when the deferred action throws", () => {
    // Arrange
    const { notifier, calls } = aNotifier();
    let thrown: unknown = null;
    try {
      notifier.runDeferred(() => {
        throw new RangeError("step failed");
      });
    } catch (err) {
      thrown = err;
    }

    // Act
    notifier.notify();

    // Assert
    expect(thrown).toBeInstanceOf(RangeError);
    expect(calls.listener).toBe(1);
  });
});

describe("EngineLoopRunner notification flush", () => {
  let originalRaf: typeof globalThis.requestAnimationFrame;
  let originalCaf: typeof globalThis.cancelAnimationFrame;
  const rafHolder: { cb: ((timestamp: number) => void) | null } = { cb: null };

  beforeEach(() => {
    originalRaf = globalThis.requestAnimationFrame;
    originalCaf = globalThis.cancelAnimationFrame;
    (globalThis as unknown as { requestAnimationFrame: (cb: (t: number) => void) => number }).requestAnimationFrame =
      (cb: (t: number) => void) => {
        rafHolder.cb = cb;
        return 1;
      };
    (globalThis as unknown as { cancelAnimationFrame: () => void }).cancelAnimationFrame = () => {};
  });

  afterEach(() => {
    rafHolder.cb = null;
    globalThis.requestAnimationFrame = originalRaf;
    globalThis.cancelAnimationFrame = originalCaf;
  });

  it("should flush once after all fixed steps and before rendering when a frame runs several steps", () => {
    // Arrange
    const order: string[] = [];
    const runner = new EngineLoopRunner(aRecordingLoopContext(order));
    runner.start();
    rafHolder.cb?.(0);
    order.length = 0;

    // Act
    rafHolder.cb?.(50);
    runner.stop();

    // Assert
    const frame = order.slice(0, order.indexOf("render") + 1);
    expect(frame.filter((entry) => entry === "step").length).toBeGreaterThan(1);
    expect(frame.filter((entry) => entry === "flush")).toHaveLength(1);
    expect(frame.slice(-2)).toEqual(["flush", "render"]);
  });

  it("should flush between the step and the render when ticked", () => {
    // Arrange
    const order: string[] = [];
    const runner = new EngineLoopRunner(aRecordingLoopContext(order));

    // Act
    runner.tick(1);

    // Assert
    expect(order).toEqual(["step", "flush", "render"]);
  });

  it("should notify a state change when the loop starts", () => {
    // Arrange
    const order: string[] = [];
    const runner = new EngineLoopRunner(aRecordingLoopContext(order));

    // Act
    runner.start();

    // Assert
    expect(runner.running).toBe(true);
    expect(order).toEqual(["notify"]);
    runner.stop();
  });

  it("should notify a state change when a running loop stops", () => {
    // Arrange
    const order: string[] = [];
    const runner = new EngineLoopRunner(aRecordingLoopContext(order));
    runner.start();
    order.length = 0;

    // Act
    runner.stop();

    // Assert
    expect(runner.running).toBe(false);
    expect(order).toEqual(["notify"]);
  });

  it("should not notify when a loop that is not running is stopped", () => {
    // Arrange
    const order: string[] = [];
    const runner = new EngineLoopRunner(aRecordingLoopContext(order));

    // Act
    runner.stop();

    // Assert
    expect(order).toEqual([]);
  });
});

describe("GameEngine deferred UI notifications", () => {
  let engine: GameEngine;
  let reads: EngineUiSnapshot[];
  let before: EngineUiSnapshot;

  beforeEach(() => {
    engine = new GameEngine();
    settle(engine);
    before = engine.getUiSnapshot();
    reads = [];
    // Reads the snapshot inside the callback, as a useSyncExternalStore subscription does.
    engine.registerStateListener(() => {
      reads.push(engine.getUiSnapshot());
    });
    engine.players[0].health -= 10;
  });

  afterEach(() => {
    engine.stop();
  });

  it("should neither invoke listeners nor rebuild the snapshot when fixed steps notify a vitals change", () => {
    // Arrange
    const steps = FRAME_STEPS;

    // Act
    for (let i = 0; i < steps; i++) {
      engine.fixedUpdate(1);
    }

    // Assert
    expect(reads).toHaveLength(0);
  });

  it("should run one listener round and rebuild the snapshot once when the frame is flushed", () => {
    // Arrange
    for (let i = 0; i < FRAME_STEPS; i++) {
      engine.fixedUpdate(1);
    }

    // Act
    engine.flushStateNotifications();

    // Assert
    expect(reads).toHaveLength(1);
    expect(reads[0].revision).toBe(before.revision + 1);
    expect(reads[0].players[0].health).toBe(engine.players[0].health);
    expect(engine.getUiSnapshot()).toBe(reads[0]);
  });

  it("should dispatch at once when a UI action notifies outside the loop", () => {
    // Arrange
    engine.players[0].mana = 1;

    // Act
    engine.notifyReact();

    // Assert
    expect(reads).toHaveLength(1);
    expect(reads[0].players[0].mana).toBe(1);
  });
});
