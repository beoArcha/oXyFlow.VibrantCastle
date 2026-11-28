/**
 * Mid-map checkpoint respawn (VC-157 part 2, maps-contract section 3).
 *
 * A hero who passes the location's `checkpoint_mid` while alive activates it. The defeat restart
 * respawns at that checkpoint with full vitals; with no checkpoint it respawns at the map start.
 * The settings "Restart location" always restarts at the map start and clears the checkpoint.
 * A location change clears the checkpoint.
 */
import { describe, it, expect, beforeEach } from "bun:test";
import { GameEngine } from "@game/loop/engine";
import { GameInputEngine } from "@game/loop/input";
import { beginPlayerDying, PLAYER_DYING_TICKS } from "@game/logic/playerDeath";
import { getLocation } from "@game/locations";

const COURTYARD_START_X = getLocation("courtyard").spawnPoint.x;
const COURTYARD_CHECKPOINT = getLocation("courtyard").checkpointMid;

/** Advances the simulation one tick at a time until the defeat screen opens. */
function runUntilDefeat(engine: GameEngine): void {
  for (let i = 0; i < PLAYER_DYING_TICKS + 10 && !engine.isDefeat; i++) {
    engine.fixedUpdate(1.0);
  }
}

describe("Integration: mid-map checkpoint respawn", () => {
  let engine: GameEngine;

  /** Walks the hero across the checkpoint x over two simulation steps (the first step records the probe). */
  function passCheckpoint(): void {
    const checkpointX = COURTYARD_CHECKPOINT!.x;
    engine.players[0].x = checkpointX - 60;
    engine.fixedUpdate(1.0);
    engine.players[0].x = checkpointX + 60;
    engine.fixedUpdate(1.0);
  }

  beforeEach(() => {
    engine = new GameEngine({ inputs: new GameInputEngine() });
    engine.resetLevel("courtyard");
    // Given no enemies or portals to interfere with the walk and the death
    engine.enemies = [];
    engine.entities = [];
  });

  describe("when the hero passes the checkpoint and then dies", () => {
    it("restarts from the defeat screen at the checkpoint with full HP", () => {
      // Given a checkpoint_mid is defined for courtyard and the hero has passed it alive
      expect(COURTYARD_CHECKPOINT).toBeDefined();
      passCheckpoint();
      expect(engine.level.activeCheckpoint).not.toBeNull();

      // And the hero is hurt and then dies
      const hero = engine.players[0];
      hero.x = COURTYARD_CHECKPOINT!.x + 200;
      hero.health = 10;
      beginPlayerDying(hero);
      runUntilDefeat(engine);
      expect(engine.isDefeat).toBe(true);

      // When the defeat restart is used
      engine.restartFromCheckpoint();

      // Then the hero is back at the checkpoint with full vitals and no invulnerability
      const respawned = engine.players[0];
      expect(respawned.x).toBe(COURTYARD_CHECKPOINT!.x);
      expect(respawned.health).toBe(respawned.maxHealth);
      expect(respawned.invulnTicks).toBe(0);
      expect(respawned.isDead).toBe(false);
      expect(engine.isDefeat).toBe(false);
      expect(engine.currentLocationId).toBe("courtyard");
    });

    it("keeps the checkpoint for the next death", () => {
      // Given the checkpoint was passed and the hero died once
      passCheckpoint();
      beginPlayerDying(engine.players[0]);
      runUntilDefeat(engine);
      engine.restartFromCheckpoint();

      // When the hero dies again
      beginPlayerDying(engine.players[0]);
      runUntilDefeat(engine);
      engine.restartFromCheckpoint();

      // Then the restart still uses the checkpoint
      expect(engine.players[0].x).toBe(COURTYARD_CHECKPOINT!.x);
    });
  });

  describe("when the hero spawns just before the checkpoint", () => {
    it("activates the checkpoint when the hero crosses it on the first simulation step", () => {
      // Given the hero spawns 60 px left of the checkpoint x
      const checkpointX = COURTYARD_CHECKPOINT!.x;
      engine.resetLevel("courtyard", { x: checkpointX - 60, y: COURTYARD_CHECKPOINT!.y });
      engine.enemies = [];
      engine.entities = [];
      expect(engine.level.activeCheckpoint).toBeNull();

      // When the hero is moved across the checkpoint and one simulation step runs
      engine.players[0].x = checkpointX + 60;
      engine.fixedUpdate(1.0);

      // Then the checkpoint is active without needing an earlier step
      expect(engine.level.activeCheckpoint).not.toBeNull();
    });
  });

  describe("when the hero dies before reaching the checkpoint", () => {
    it("restarts from the defeat screen at the map start", () => {
      // Given the hero never passed the checkpoint
      expect(engine.level.activeCheckpoint).toBeNull();
      beginPlayerDying(engine.players[0]);
      runUntilDefeat(engine);

      // When the defeat restart is used
      engine.restartFromCheckpoint();

      // Then the hero is at the map start with full vitals
      expect(engine.players[0].x).toBe(COURTYARD_START_X);
      expect(engine.players[0].health).toBe(engine.players[0].maxHealth);
    });
  });

  describe("when the settings Restart location is used", () => {
    it("restarts at the map start and clears the checkpoint", () => {
      // Given the hero passed the checkpoint
      passCheckpoint();

      // When the settings restart runs (the same path as the settings button)
      engine.resetLevel(engine.currentLocationId, undefined, false);

      // Then the hero is at the map start and the checkpoint is cleared
      expect(engine.players[0].x).toBe(COURTYARD_START_X);
      expect(engine.level.activeCheckpoint).toBeNull();
    });
  });

  describe("when the hero changes location", () => {
    it("clears the checkpoint", () => {
      // Given the hero passed the checkpoint on courtyard
      passCheckpoint();
      expect(engine.level.activeCheckpoint).not.toBeNull();

      // When the hero moves to another location
      engine.loadLocation("thorn_chasm");

      // Then the checkpoint from courtyard is gone
      expect(engine.level.activeCheckpoint).toBeNull();
    });
  });
});
