import { describe, it, expect } from "bun:test";
import {
  SaveValidator,
  SaveCompiler,
  SaveApplicator,
  SaveStorage,
  SaveExporter,
  GameSaveSystem,
} from "../index";
import { Enemy, Entity, SaveState, PlayerId, CollisionType } from "@game/types";
import { ErrorCode } from "@lib/errors";
import { createMockPlayer } from "@test-utils";

function createBlankSaveState(): SaveState {
  return {
    timestamp: new Date().toISOString(),
    p1Health: 0,
    p1Mana: 0,
    p1Stamina: 0,
    p1Score: 0,
    p1SkillPoints: 0,
    p1UnlockedSkills: [],
    p2Health: 0,
    p2Mana: 0,
    p2Stamina: 0,
    p2Score: 0,
    levelId: "",
    activatedLevers: [],
    defeatedEnemies: [],
    checkpointX: 0,
    checkpointY: 0,
  };
}

describe("Save Subsystem (Decomposed Architecture)", () => {
  describe("SaveValidator (SRP: JSON validation & normalization)", () => {
    const validator = new SaveValidator();

    it("rejects non-string or empty input", () => {
      expect(validator.parseSaveJson("").ok).toBe(false);
      expect(Reflect.apply((raw: string) => validator.parseSaveJson(raw), undefined, [null]).ok).toBe(false);
    });

    it("rejects non-object or array input", () => {
      expect(validator.parseSaveJson("[]").ok).toBe(false);
      expect(validator.parseSaveJson('"string"').ok).toBe(false);
    });

    it("rejects NaN in coordinates or health", () => {
      const invalidState = JSON.stringify({
        levelId: "courtyard",
        p1Health: NaN,
        checkpointX: 100,
        checkpointY: 200,
      });
      const res = validator.parseSaveJson(invalidState);
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.code).toBe(ErrorCode.SAVE_CORRUPTED_JSON);
      }
    });

    it("parses and normalizes valid minimal state", () => {
      const valid = JSON.stringify({
        levelId: "catacombs",
        p1Health: 80,
        checkpointX: 150,
        checkpointY: 300,
      });
      const res = validator.parseSaveJson(valid);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.levelId).toBe("catacombs");
        expect(res.value.p1Health).toBe(80);
        expect(res.value.p1Mana).toBe(100);
        expect(res.value.activatedLevers).toEqual([]);
      }
    });

    it("normalizes and preserves playerCount and character identities", () => {
      const valid = JSON.stringify({
        levelId: "catacombs",
        p1Health: 80,
        checkpointX: 150,
        checkpointY: 300,
        playerCount: 2,
        p1CharacterId: "aurelia",
        p2CharacterId: "valen",
      });
      const res = validator.parseSaveJson(valid);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.playerCount).toBe(2);
        expect(res.value.p1CharacterId).toBe("aurelia");
        expect(res.value.p2CharacterId).toBe("valen");
      }
    });
  });

  describe("SaveCompiler (SRP: Pure compilation of game entities)", () => {
    const compiler = new SaveCompiler();

    it("purely compiles Player and entity state into SaveState DTO with playerCount: 2", () => {
      const p1 = createMockPlayer({ health: 75, score: 250, characterId: "aurelia", characterName: "Aurelia" });
      const p2 = createMockPlayer({ id: PlayerId.Player2, health: 50, score: 100, characterId: "valen", characterName: "Valen" });
      const enemies: Enemy[] = [
        { id: "bat1", x: 0, y: 0, vx: 0, vy: 0, width: 16, height: 16, health: 0, maxHealth: 20, isDead: true, patrolMinX: 0, patrolMaxX: 0, facingLeft: false, isDummy: false, damageTimer: 0 },
        { id: "bat2", x: 0, y: 0, vx: 0, vy: 0, width: 16, height: 16, health: 20, maxHealth: 20, isDead: false, patrolMinX: 0, patrolMaxX: 0, facingLeft: false, isDummy: false, damageTimer: 0 },
      ];
      const entities: Entity[] = [
        { id: "lever_1", type: CollisionType.Lever, x: 0, y: 0, width: 32, height: 32, isActivated: true },
        { id: "lever_2", type: CollisionType.Lever, x: 0, y: 0, width: 32, height: 32, isActivated: false },
      ];

      const res = compiler.createSaveState([p1, p2], enemies, entities, "chasm");
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.levelId).toBe("chasm");
        expect(res.value.playerCount).toBe(2);
        expect(res.value.p1Health).toBe(75);
        expect(res.value.p1Score).toBe(250);
        expect(res.value.p1CharacterId).toBe("aurelia");
        expect(res.value.p2CharacterId).toBe("valen");
        expect(res.value.defeatedEnemies).toEqual(["bat1"]);
        expect(res.value.activatedLevers).toEqual(["lever_1"]);
      }
    });

    it("sets playerCount: 1 when only player 1 is active", () => {
      const p1 = createMockPlayer({ health: 100, characterId: "valen" });
      const res = compiler.createSaveState([p1], [], [], "courtyard");
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.value.playerCount).toBe(1);
        expect(res.value.p2CharacterId).toBeUndefined();
      }
    });

    it("returns Err with SAVE_WRITE_FAILED if player1 is absent", () => {
      const res = compiler.createSaveState([], [], [], "chasm");
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.error.code).toBe(ErrorCode.SAVE_WRITE_FAILED);
      }
    });
  });

  describe("SaveApplicator (SRP: Mutating active session objects)", () => {
    const applicator = new SaveApplicator();

    it("applies SaveState DTO onto player and entities", () => {
      const p1 = createMockPlayer({ health: 10, mana: 5 });
      const enemies: Enemy[] = [
        { id: "crawler1", x: 0, y: 0, vx: 0, vy: 0, width: 20, height: 20, health: 50, maxHealth: 50, isDead: false, patrolMinX: 0, patrolMaxX: 0, facingLeft: false, isDummy: false, damageTimer: 0 },
      ];
      const entities: Entity[] = [
        { id: "leverA", type: CollisionType.Lever, x: 0, y: 0, width: 32, height: 32, isActivated: false },
      ];

      const state: SaveState = {
        timestamp: new Date().toISOString(),
        playerCount: 1,
        p1Health: 90,
        p1Mana: 80,
        p1Stamina: 85,
        p1Score: 1200,
        p1SkillPoints: 2,
        p1UnlockedSkills: [],
        p1CharacterId: "aurelia",
        p2Health: 0,
        p2Mana: 0,
        p2Stamina: 0,
        p2Score: 0,
        levelId: "courtyard",
        activatedLevers: ["leverA"],
        defeatedEnemies: ["crawler1"],
        checkpointX: 340,
        checkpointY: 450,
      };

      const res = applicator.applySaveState(state, [p1], enemies, entities);
      expect(res.ok).toBe(true);
      expect(p1.health).toBe(90);
      expect(p1.mana).toBe(80);
      expect(p1.x).toBe(340);
      expect(p1.y).toBe(450);
      expect(p1.characterId).toBe("aurelia");
      expect(p1.characterName).toBe("Aurelia");
      expect(entities[0].isActivated).toBe(true);
      expect(enemies[0].isDead).toBe(true);
    });

    it("restores dead P2 (health: 0) with full character identity, skills, and isDead flag when playerCount is 2", () => {
      const p1 = createMockPlayer({ health: 100, characterId: "valen" });
      const p2 = createMockPlayer({
        id: PlayerId.Player2,
        health: 50,
        characterId: "aurelia",
        unlockedSkills: ["aether_bolt"],
      });

      const state: SaveState = {
        timestamp: new Date().toISOString(),
        playerCount: 2,
        p1Health: 80,
        p1Mana: 90,
        p1Stamina: 100,
        p1Score: 500,
        p1SkillPoints: 1,
        p1UnlockedSkills: ["solar_flare"],
        p1CharacterId: "valen",
        p2Health: 0, // Dead P2
        p2Mana: 0,
        p2Stamina: 0,
        p2Score: 200,
        p2SkillPoints: 3,
        p2UnlockedSkills: ["aether_bolt", "aether_barrier"],
        p2PrimarySpellId: "aether_bolt",
        p2SecondarySpellId: "aether_barrier",
        p2CharacterId: "aurelia",
        levelId: "courtyard",
        activatedLevers: [],
        defeatedEnemies: [],
        checkpointX: 100,
        checkpointY: 200,
      };

      const res = applicator.applySaveState(state, [p1, p2]);
      expect(res.ok).toBe(true);
      expect(p2.health).toBe(0);
      expect(p2.isDead).toBe(true);
      expect(p2.characterId).toBe("aurelia");
      expect(p2.characterName).toBe("Aurelia");
      expect(p2.skillPoints).toBe(3);
      expect(p2.unlockedSkills).toEqual(["aether_bolt", "aether_barrier"]);
      expect(p2.primarySpellId).toBe("aether_bolt");
      expect(p2.secondarySpellId).toBe("aether_barrier");
    });

    it("does not restore or mutate P2 when playerCount is 1 even if 2 player objects are present", () => {
      const p1 = createMockPlayer({ health: 100, characterId: "valen" });
      const p2 = createMockPlayer({
        id: PlayerId.Player2,
        health: 50,
        characterId: "aurelia",
        skillPoints: 99,
      });

      const state: SaveState = {
        timestamp: new Date().toISOString(),
        playerCount: 1,
        p1Health: 80,
        p1Mana: 90,
        p1Stamina: 100,
        p1Score: 500,
        p1SkillPoints: 1,
        p1UnlockedSkills: ["solar_flare"],
        p1CharacterId: "valen",
        p2Health: 0,
        p2Mana: 0,
        p2Stamina: 0,
        p2Score: 0,
        levelId: "courtyard",
        activatedLevers: [],
        defeatedEnemies: [],
        checkpointX: 100,
        checkpointY: 200,
      };

      const res = applicator.applySaveState(state, [p1, p2]);
      expect(res.ok).toBe(true);
      // P2 should not have been mutated to state values because playerCount === 1
      expect(p2.health).toBe(50);
      expect(p2.skillPoints).toBe(99);
    });
  });

  describe("SaveStorage (SRP & DIP: Storage persistence)", () => {
    it("handles storage operations with custom storage provider", () => {
      const store: Record<string, string> = {};
      const mockStorage = {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = v; },
        removeItem: (k: string) => { delete store[k]; },
      };

      const storage = new SaveStorage("slot_1", () => mockStorage);
      const testState: SaveState = {
        timestamp: new Date().toISOString(),
        playerCount: 1,
        p1Health: 100,
        p1Mana: 100,
        p1Stamina: 100,
        p1Score: 0,
        p1SkillPoints: 0,
        p1UnlockedSkills: [],
        p2Health: 0,
        p2Mana: 0,
        p2Stamina: 0,
        p2Score: 0,
        levelId: "hall",
        activatedLevers: [],
        defeatedEnemies: [],
        checkpointX: 10,
        checkpointY: 20,
      };

      const saveRes = storage.saveStateToStorage(testState);
      expect(saveRes.ok).toBe(true);
      expect(store["slot_1"]).toBeDefined();

      const loadRes = storage.loadSaveResult();
      expect(loadRes.ok).toBe(true);
      if (loadRes.ok) {
        expect(loadRes.value.levelId).toBe("hall");
      }

      const clearRes = storage.clearSave();
      expect(clearRes.ok).toBe(true);
      expect(storage.loadSaveResult().ok).toBe(false);
    });

    it("handles storage quota errors gracefully", () => {
      const quotaStorage = {
        getItem: () => null,
        setItem: () => {
          const quotaErr = new Error("Quota exceeded");
          quotaErr.name = "QuotaExceededError";
          throw quotaErr;
        },
        removeItem: () => { },
      };

      const storage = new SaveStorage("slot_quota", () => quotaStorage);
      const saveRes = storage.saveStateToStorage(createBlankSaveState());
      expect(saveRes.ok).toBe(false);
      if (!saveRes.ok) {
        expect(saveRes.error.code).toBe(ErrorCode.SAVE_STORAGE_QUOTA_EXCEEDED);
      }
    });
  });

  describe("SaveExporter (SRP: DOM/Blob isolation)", () => {
    const exporter = new SaveExporter();

    it("returns Err with SAVE_WRITE_FAILED in headless/non-DOM environment without throwing", () => {
      const hadDocument = Object.prototype.hasOwnProperty.call(globalThis, "document");
      const origDoc: unknown = Reflect.get(globalThis, "document");
      try {
        Reflect.deleteProperty(globalThis, "document");
        const res = exporter.exportToFile(createBlankSaveState());
        expect(res.ok).toBe(false);
        if (!res.ok) {
          expect(res.error.code).toBe(ErrorCode.SAVE_WRITE_FAILED);
        }
      } finally {
        if (hadDocument) {
          Reflect.set(globalThis, "document", origDoc);
        } else {
          Reflect.deleteProperty(globalThis, "document");
        }
      }
    });
  });

  describe("GameSaveSystem", () => {
    it("coordinates all services via unified facade with custom storage", () => {
      const store: Record<string, string> = {};
      const mockStorage = {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => { store[k] = v; },
        removeItem: (k: string) => { delete store[k]; },
      };

      const facade = new GameSaveSystem("facade_slot", () => mockStorage);
      const p1 = createMockPlayer();

      const saveRes = facade.saveGameResult([p1], [], [], "throne");
      expect(saveRes.ok).toBe(true);

      const loadRes = facade.loadSaveResult();
      expect(loadRes.ok).toBe(true);
      if (loadRes.ok) {
        expect(loadRes.value.levelId).toBe("throne");
      }
    });
  });
});
