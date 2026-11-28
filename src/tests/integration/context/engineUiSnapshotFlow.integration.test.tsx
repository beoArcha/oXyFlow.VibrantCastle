import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React, { act } from "react";
import { renderCustomHook, cleanupDom, flushMicrotasks } from "@test-utils/domTestUtils";
import { GameEngine } from "@game/loop/engine";
import gameInputs from "@game/loop/input";
import { Item, ItemType, PlayerId } from "@game/types";
import { checkSkillUnlockConditions, getSkillTreeNodesForCharacter } from "@game/logic/skills";
import { GameEngineProvider, useGameEngine } from "@context/GameEngineContext";
import { InventoryProvider } from "@context/InventoryContext";
import { SkillsProvider } from "@context/SkillsContext";
import { ControlsProvider, useControls } from "@context/ControlsContext";
import { useInventory } from "@context/hooks/useInventory";
import { useSkills } from "@context/hooks/useSkills";

const HEAVY_SWORD: Item = {
  id: "snapshot_test_sword",
  nameKey: "itemBroadswordName",
  descriptionKey: "itemBroadswordDesc",
  type: ItemType.Weapon,
  icon: "sword_iron",
  rarity: "rare",
  attackBonus: 45,
};

function engineWrapper(engine: GameEngine) {
  return function EngineWrapper({ children }: { children: React.ReactNode }) {
    return (
      <GameEngineProvider engine={engine}>
        <InventoryProvider engine={engine}>
          <SkillsProvider engine={engine}>{children}</SkillsProvider>
        </InventoryProvider>
      </GameEngineProvider>
    );
  };
}

function findUnlockableSkillId(engine: GameEngine): string {
  const player = engine.players[0];
  const nodes = getSkillTreeNodesForCharacter("valen");
  const node = nodes.find((candidate) => checkSkillUnlockConditions(player, candidate.id).canUnlock);
  return node?.id ?? "";
}

describe("Given contexts bound to a game engine through UI snapshots", () => {
  let engine: GameEngine;

  beforeEach(async () => {
    await cleanupDom();
    engine = new GameEngine();
  });

  afterEach(async () => {
    engine.stop();
    await cleanupDom();
  });

  describe("When a backpack weapon is equipped through the inventory context", () => {
    it("Then the consumer sees the item in the main hand and a higher attack", async () => {
      // Given
      engine.players[0].inventory.backpack[0] = HEAVY_SWORD;
      const { result, unmount } = await renderCustomHook(() => useInventory(), {
        wrapper: engineWrapper(engine),
      });
      const attackBefore = result.current.activeDerivedStats.totalAttack;

      // When
      await act(async () => {
        result.current.equipItem(0);
      });

      // Then
      expect(result.current.activeInventory?.equipment.mainHand?.id).toBe(HEAVY_SWORD.id);
      expect(result.current.activeDerivedStats.totalAttack).toBeGreaterThan(attackBefore);
      await unmount();
    });
  });

  describe("When a skill is unlocked through the skills context", () => {
    it("Then the consumer sees it unlocked and the skill points spent", async () => {
      // Given
      engine.players[0].skillPoints = 50;
      const skillId = findUnlockableSkillId(engine);
      const { result, unmount } = await renderCustomHook(() => useSkills(), {
        wrapper: engineWrapper(engine),
      });
      const pointsBefore = result.current.skillPoints;

      // When
      await act(async () => {
        result.current.unlockSkill(skillId);
      });

      // Then
      expect(skillId).not.toBe("");
      expect(result.current.unlockedSkills).toContain(skillId);
      expect(result.current.skillPoints).toBeLessThan(pointsBefore);
      expect(result.current.evaluateSkill(skillId).isUnlocked).toBe(true);
      await unmount();
    });
  });

  describe("When the engine changes vitals and notifies", () => {
    it("Then the game engine context exposes the new values", async () => {
      // Given
      const { result, unmount } = await renderCustomHook(() => useGameEngine(), {
        wrapper: engineWrapper(engine),
      });

      // When
      await act(async () => {
        engine.players[0].health = 37;
        engine.players[0].mana = 11;
        engine.notifyReact();
      });

      // Then
      expect(result.current.p1?.health).toBe(37);
      expect(result.current.p1?.mana).toBe(11);
      expect(Object.isFrozen(result.current.p1)).toBe(true);
      await unmount();
    });
  });

  describe("When the engine mutates state without notifying", () => {
    it("Then no consumer re-renders", async () => {
      // Given
      let renders = 0;
      const { unmount } = await renderCustomHook(
        () => {
          renders++;
          return [useGameEngine(), useInventory(), useSkills()];
        },
        { wrapper: engineWrapper(engine) }
      );
      const rendersBefore = renders;

      // When
      await act(async () => {
        engine.players[0].health = 5;
        engine.players[0].skillPoints = 9;
        for (let i = 0; i < 30; i++) {
          engine.snapshotPreviousPositions();
        }
        await flushMicrotasks();
      });

      // Then
      expect(renders).toBe(rendersBefore);
      await unmount();
    });
  });

  describe("When player one switches character after a skill was selected", () => {
    it("Then the selection resets to the new tree instead of surviving the switch", async () => {
      // Given
      const valenNodes = getSkillTreeNodesForCharacter("valen");
      const aureliaNodes = getSkillTreeNodesForCharacter("aurelia");
      const { result, unmount } = await renderCustomHook(() => useSkills(), {
        wrapper: engineWrapper(engine),
      });
      await act(async () => {
        result.current.setSelectedSkillId(valenNodes[1].id);
      });

      // When
      await act(async () => {
        engine.setPlayerCharacter(0, "aurelia");
      });

      // Then
      expect(result.current.activeCharacter).toBe("aurelia");
      expect(result.current.selectedSkillId).toBe(aureliaNodes[0].id);
      await unmount();
    });
  });
});

describe("Given a controls context reading the bindings snapshot", () => {
  const controlsWrapper = ({ children }: { children: React.ReactNode }) => (
    <ControlsProvider>{children}</ControlsProvider>
  );

  beforeEach(async () => {
    await cleanupDom();
    gameInputs.resetToDefaults();
  });

  afterEach(async () => {
    gameInputs.resetToDefaults();
    await cleanupDom();
  });

  describe("When a keyboard key is rebound", () => {
    it("Then getKeyboardBindings and p1Keyboard consumers see the new key", async () => {
      // Given
      const { result, unmount } = await renderCustomHook(() => useControls(), {
        wrapper: controlsWrapper,
      });
      const getterBefore = result.current.getKeyboardBindings;

      // When
      await act(async () => {
        result.current.rebindKeyboard(PlayerId.Player1, "jump", "KeyK", "k");
      });

      // Then
      expect(result.current.getKeyboardBindings).not.toBe(getterBefore);
      expect(result.current.getKeyboardBindings(PlayerId.Player1).jump).toContain("KeyK");
      expect(result.current.p1Keyboard.jump).toContain("KeyK");
      await unmount();
    });
  });

  describe("When a gamepad button is rebound", () => {
    it("Then getGamepadBindings and p2Gamepad consumers see the new button", async () => {
      // Given
      const { result, unmount } = await renderCustomHook(() => useControls(), {
        wrapper: controlsWrapper,
      });

      // When
      await act(async () => {
        result.current.rebindGamepad(PlayerId.Player2, "jump", 7);
      });

      // Then
      expect(result.current.getGamepadBindings(PlayerId.Player2).jump).toBe(7);
      expect(result.current.p2Gamepad.jump).toBe(7);
      await unmount();
    });
  });
});
