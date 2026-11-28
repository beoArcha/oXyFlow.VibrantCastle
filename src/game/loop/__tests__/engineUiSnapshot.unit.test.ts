import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { GameEngine, type EngineUiSnapshot } from "../engine";
import { GameInputEngine } from "../input";
import { PlayerId } from "@game/types";
import { getLocation } from "@game/locations";

/** True when every key of T is writable; a compile-time probe, no runtime value involved. */
type IsWritable<T> = (<U>() => U extends T ? 1 : 2) extends (<U>() => U extends { -readonly [K in keyof T]: T[K] } ? 1 : 2)
  ? true
  : false;
type SnapshotLocation = EngineUiSnapshot["currentLocation"];

const SETTLE_STEPS = 240;
const MEASURED_STEPS = 120;

/** Runs one fixed step and its frame flush, as the loop runner does. */
function step(engine: GameEngine): void {
  engine.fixedUpdate(1);
  engine.flushStateNotifications();
}

/** Runs fixed steps until the hero has landed and the arrival narration has finished typing. */
function settle(engine: GameEngine): void {
  for (let i = 0; i < SETTLE_STEPS; i++) {
    step(engine);
  }
}

describe("GameEngine.getUiSnapshot", () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = new GameEngine();
  });

  afterEach(() => {
    engine.stop();
  });

  it("should return the same reference when no change was notified", () => {
    // Arrange
    const first = engine.getUiSnapshot();

    // Act
    const second = engine.getUiSnapshot();

    // Assert
    expect(second).toBe(first);
  });

  it("should return a new snapshot with the new value when a mutation is notified", () => {
    // Arrange
    const before = engine.getUiSnapshot();
    engine.players[0].mana = 12;

    // Act
    engine.notifyReact();
    const after = engine.getUiSnapshot();

    // Assert
    expect(after).not.toBe(before);
    expect(after.revision).toBe(before.revision + 1);
    expect(after.players[0].mana).toBe(12);
  });

  it("should keep the old snapshot unchanged when the engine mutates without a notification", () => {
    // Arrange
    const snapshot = engine.getUiSnapshot();
    const manaBefore = snapshot.players[0].mana;

    // Act
    engine.players[0].mana = manaBefore - 30;

    // Assert
    expect(engine.getUiSnapshot()).toBe(snapshot);
    expect(snapshot.players[0].mana).toBe(manaBefore);
  });

  it("should deep-freeze the snapshot, its players and their inventory", () => {
    // Arrange
    const snapshot = engine.getUiSnapshot();

    // Act
    const player = snapshot.players[0];

    // Assert
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.players)).toBe(true);
    expect(Object.isFrozen(player)).toBe(true);
    expect(Object.isFrozen(player.inventory.backpack)).toBe(true);
    expect(Object.isFrozen(player.inventory.equipment)).toBe(true);
    expect(Object.isFrozen(player.unlockedSkills)).toBe(true);
  });

  it("should copy players instead of freezing the engine's own objects", () => {
    // Arrange
    const snapshot = engine.getUiSnapshot();

    // Act
    const livePlayer = engine.players[0];

    // Assert
    expect(snapshot.players[0]).not.toBe(livePlayer);
    expect(Object.isFrozen(livePlayer)).toBe(false);
    expect(Object.isFrozen(livePlayer.inventory.backpack)).toBe(false);
  });

  it("should share the engine's location unfrozen and type it read-only down to nested fields", () => {
    // Arrange
    const locationWritable: IsWritable<SnapshotLocation> = false;
    const spawnPointWritable: IsWritable<SnapshotLocation["spawnPoint"]> = false;
    const themeWritable: IsWritable<SnapshotLocation["theme"]> = false;

    // Act
    const snapshot = engine.getUiSnapshot();

    // Assert
    expect(snapshot.currentLocation).toBe(engine.currentLocation);
    expect(Object.isFrozen(engine.currentLocation)).toBe(false);
    expect([locationWritable, spawnPointWritable, themeWritable]).toEqual([false, false, false]);
  });

  it("should deep-freeze the enemy copies when the snapshot is built", () => {
    // Arrange
    const liveEnemies = engine.enemies;

    // Act
    const snapshot = engine.getUiSnapshot();

    // Assert
    expect(liveEnemies.length).toBeGreaterThan(0);
    expect(Object.isFrozen(snapshot.enemies)).toBe(true);
    expect(snapshot.enemies.every((enemy) => Object.isFrozen(enemy))).toBe(true);
    expect(snapshot.enemies[0]).not.toBe(liveEnemies[0]);
    expect(Object.isFrozen(liveEnemies[0])).toBe(false);
  });

  it("should build at most one snapshot per notification when fixed steps run", () => {
    // Arrange
    settle(engine);
    let notifications = 0;
    const unsubscribe = engine.registerStateListener(() => {
      notifications++;
    });
    const seen = new Set([engine.getUiSnapshot()]);

    // Act
    for (let i = 0; i < MEASURED_STEPS; i++) {
      step(engine);
      seen.add(engine.getUiSnapshot());
    }
    unsubscribe();

    // Assert
    expect(seen.size).toBeLessThanOrEqual(notifications + 1);
    expect(seen.size).toBeLessThan(MEASURED_STEPS / 4);
  });

  it("should keep the snapshot reference stable when settled fixed steps change nothing the UI reads", () => {
    // Arrange
    settle(engine);
    const snapshot = engine.getUiSnapshot();

    // Act
    for (let i = 0; i < MEASURED_STEPS; i++) {
      step(engine);
    }

    // Assert
    expect(engine.getUiSnapshot()).toBe(snapshot);
  });
});

describe("GameEngine UI invalidation of direct state writes", () => {
  let engine: GameEngine;
  let notifications: number;

  beforeEach(() => {
    engine = new GameEngine();
    notifications = 0;
    engine.registerStateListener(() => {
      notifications++;
    });
  });

  afterEach(() => {
    engine.stop();
  });

  it("should publish isDefeat when the setter is used", () => {
    // Arrange
    const before = engine.getUiSnapshot();

    // Act
    engine.isDefeat = true;

    // Assert
    expect(notifications).toBe(1);
    expect(engine.getUiSnapshot()).not.toBe(before);
    expect(engine.getUiSnapshot().isDefeat).toBe(true);
  });

  it("should publish isVictory when the setter is used", () => {
    // Arrange
    const before = engine.getUiSnapshot();

    // Act
    engine.isVictory = true;

    // Assert
    expect(notifications).toBe(1);
    expect(engine.getUiSnapshot()).not.toBe(before);
    expect(engine.getUiSnapshot().isVictory).toBe(true);
  });

  it("should publish the location id and definition when their setters are used", () => {
    // Arrange
    const location = getLocation("courtyard");

    // Act
    engine.currentLocationId = "courtyard";
    engine.currentLocation = location;

    // Assert
    expect(notifications).toBe(2);
    expect(engine.getUiSnapshot().currentLocationId).toBe("courtyard");
    expect(engine.getUiSnapshot().currentLocation).toBe(location);
  });

  it("should publish cleared narration when the narration is reset", () => {
    // Arrange
    engine.triggerNarration("defeat");
    const before = engine.getUiSnapshot();
    notifications = 0;

    // Act
    engine.resetNarration();

    // Assert
    expect(before.narration).not.toBe("");
    expect(notifications).toBe(1);
    expect(engine.getUiSnapshot().narration).toBe("");
  });

  it("should publish the defeat after the frame flush even when the defeat narration triggers nothing", () => {
    // Arrange
    settle(engine);
    engine.triggerNarration = () => {};
    const hero = engine.players[0];
    hero.isDying = true;
    hero.dyingTicksRemaining = 1;
    notifications = 0;

    // Act
    step(engine);

    // Assert
    expect(engine.isDefeat).toBe(true);
    expect(notifications).toBe(1);
    expect(engine.getUiSnapshot().isDefeat).toBe(true);
  });
});

describe("GameInputEngine.getBindingsSnapshot", () => {
  let inputs: GameInputEngine;

  beforeEach(() => {
    inputs = new GameInputEngine();
  });

  it("should return the same reference when no binding changed", () => {
    // Arrange
    const first = inputs.getBindingsSnapshot();

    // Act
    const second = inputs.getBindingsSnapshot();

    // Assert
    expect(second).toBe(first);
  });

  it("should return a new frozen snapshot with the new keys when a key is rebound", () => {
    // Arrange
    const before = inputs.getBindingsSnapshot();

    // Act
    inputs.setKeyboardBinding(PlayerId.Player1, "jump", ["KeyZ"]);
    const after = inputs.getBindingsSnapshot();

    // Assert
    expect(after).not.toBe(before);
    expect(after.keyboard[PlayerId.Player1].jump).toEqual(["KeyZ"]);
    expect(before.keyboard[PlayerId.Player1].jump).not.toEqual(["KeyZ"]);
    expect(Object.isFrozen(after.keyboard[PlayerId.Player1].jump)).toBe(true);
  });

  it("should return a new snapshot with the new button when a pad button is rebound", () => {
    // Arrange
    const before = inputs.getBindingsSnapshot();

    // Act
    inputs.setGamepadBinding(PlayerId.Player2, "jump", 3);
    const after = inputs.getBindingsSnapshot();

    // Assert
    expect(after).not.toBe(before);
    expect(after.gamepad[PlayerId.Player2].jump).toBe(3);
    expect(Object.isFrozen(after.gamepad[PlayerId.Player2])).toBe(true);
  });

  it("should keep the bound keys when the caller mutates the array it passed in", () => {
    // Arrange
    const keys = ["KeyZ"];
    inputs.setKeyboardBinding(PlayerId.Player1, "jump", keys);
    const snapshot = inputs.getBindingsSnapshot();

    // Act
    keys.push("KeyQ");
    // An unrelated rebind rebuilds the snapshot from the live maps.
    inputs.setGamepadBinding(PlayerId.Player2, "jump", 3);

    // Assert
    expect(snapshot.keyboard[PlayerId.Player1].jump).toEqual(["KeyZ"]);
    expect(inputs.getBindingsSnapshot()).not.toBe(snapshot);
    expect(inputs.getKeyboardBindings(PlayerId.Player1).jump).toEqual(["KeyZ"]);
  });

  it("should return frozen snapshot entries instead of the live maps when bindings are read by player", () => {
    // Arrange
    const snapshot = inputs.getBindingsSnapshot();

    // Act
    const keyboard = inputs.getKeyboardBindings(PlayerId.Player1);
    const gamepad = inputs.getGamepadBindings(PlayerId.Player1);

    // Assert
    expect(keyboard).toBe(snapshot.keyboard[PlayerId.Player1]);
    expect(gamepad).toBe(snapshot.gamepad[PlayerId.Player1]);
    expect(Object.isFrozen(keyboard.jump)).toBe(true);
    expect(Object.isFrozen(gamepad)).toBe(true);
  });

  it("should return a new snapshot with the default keys when bindings are reset to defaults", () => {
    // Arrange
    const defaultJump = [...inputs.getKeyboardBindings(PlayerId.Player1).jump];
    inputs.setKeyboardBinding(PlayerId.Player1, "jump", ["KeyZ"]);
    const before = inputs.getBindingsSnapshot();

    // Act
    inputs.resetToDefaults();
    const after = inputs.getBindingsSnapshot();

    // Assert
    expect(after).not.toBe(before);
    expect(after.revision).toBe(before.revision + 1);
    expect(after.keyboard[PlayerId.Player1].jump).toEqual(defaultJump);
  });
});
