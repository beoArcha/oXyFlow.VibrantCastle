import { describe, it, expect } from "bun:test";
import { createMockPlayer } from "@test-utils/mockEntities";
import { PlayerController } from "../../engine/playerController";
import {
  PLAYER_DYING_TICKS,
  advancePlayerDying,
  beginPlayerDying,
  getPlayerDyingProgress,
} from "../playerDeath";

const IDLE_INPUTS = {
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

describe("Hero dying phase", () => {
  describe("beginPlayerDying", () => {
    it("should enter the dying state with zero health when HP reaches 0", () => {
      // Arrange
      const player = createMockPlayer({ health: 0 });

      // Act
      beginPlayerDying(player);

      // Assert
      expect(player.isDying).toBe(true);
      expect(player.isDead).toBe(true);
      expect(player.health).toBe(0);
      expect(player.dyingTicksRemaining).toBe(PLAYER_DYING_TICKS);
    });

    it("should cancel attack, cast and dash actions when the dying phase begins", () => {
      // Arrange
      const player = createMockPlayer({ isAttacking: true, isCasting: true, isDashing: true });

      // Act
      beginPlayerDying(player);

      // Assert
      expect(player.isAttacking).toBe(false);
      expect(player.isCasting).toBe(false);
      expect(player.isDashing).toBe(false);
    });
  });

  describe("advancePlayerDying", () => {
    it("should report the defeat flow only after the configured number of ticks", () => {
      // Arrange
      const player = createMockPlayer({ health: 0 });
      beginPlayerDying(player);
      let ticksElapsed = 0;

      // Act
      while (!advancePlayerDying(player, 1)) {
        ticksElapsed++;
      }
      ticksElapsed++;

      // Assert
      expect(ticksElapsed).toBe(PLAYER_DYING_TICKS);
      expect(player.isDying).toBe(false);
    });

    it("should not report the defeat flow again after the dying phase has ended", () => {
      // Arrange
      const player = createMockPlayer({ health: 0 });
      beginPlayerDying(player);
      for (let tick = 0; tick < PLAYER_DYING_TICKS; tick++) {
        advancePlayerDying(player, 1);
      }

      // Act
      const endedAgain = advancePlayerDying(player, 1);

      // Assert
      expect(endedAgain).toBe(false);
    });

    it("should never report the defeat flow when the hero is not dying", () => {
      // Arrange
      const player = createMockPlayer({ health: 50 });

      // Act
      const ended = advancePlayerDying(player, 1);

      // Assert
      expect(ended).toBe(false);
    });
  });

  describe("getPlayerDyingProgress", () => {
    it("should rise from 0 at death to 1 when the dying phase ends", () => {
      // Arrange
      const player = createMockPlayer({ health: 0 });
      beginPlayerDying(player);
      const atDeath = getPlayerDyingProgress(player);

      // Act
      for (let tick = 0; tick < PLAYER_DYING_TICKS / 2; tick++) {
        advancePlayerDying(player, 1);
      }
      const midway = getPlayerDyingProgress(player);

      // Assert
      expect(atDeath).toBe(0);
      expect(midway).toBeGreaterThan(0);
      expect(midway).toBeLessThan(1);
    });
  });

  describe("input lock", () => {
    it("should ignore attack input while the hero is dying", () => {
      // Arrange
      const controller = new PlayerController();
      const player = createMockPlayer({ health: 0 });
      beginPlayerDying(player);

      // Act
      controller.updateResourcesAndActions(player, { ...IDLE_INPUTS, action1: true }, 1);

      // Assert
      expect(player.isAttacking).toBe(false);
    });
  });
});
