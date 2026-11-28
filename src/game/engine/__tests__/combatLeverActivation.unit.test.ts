import { describe, it, expect, beforeEach, afterEach, spyOn, Mock } from "bun:test";
import { CombatSystem, ICombatContext } from "../combatSystem";
import { activateLever, ICollisionContext } from "../../physics/collisions";
import { gameAudio } from "../audioEngine";
import { CameraManager } from "../cameraManager";
import { ParticleSystem } from "../particleSystem";
import { CollisionType, Entity, Player, PlayerId, Projectile, SoundType } from "@game/types";
import { createMockPlayer } from "@test-utils/mockEntities";

const LEVER_TRIGGER = "gate_1";

function createLever(overrides: Partial<Entity> = {}): Entity {
  return {
    id: "lever_1",
    x: 150,
    y: 100,
    width: 30,
    height: 30,
    type: CollisionType.Lever,
    triggerId: LEVER_TRIGGER,
    isActivated: false,
    ...overrides,
  };
}

function createProjectile(overrides: Partial<Projectile> = {}): Projectile {
  return {
    id: "bolt_1",
    ownerId: PlayerId.Player1,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 5,
    damage: 10,
    color: "#fbbf24",
    life: 0,
    maxLife: 60,
    skillId: "aether_bolt",
    ...overrides,
  };
}

describe("CombatSystem lever activation (sword reach and spell projectiles)", () => {
  let combat: CombatSystem;
  let player: Player;
  let activatedLevers: string[];
  let narrations: string[];
  let context: ICombatContext;
  let sfxPlay: Mock<(sound: SoundType) => void>;

  beforeEach(() => {
    combat = new CombatSystem();
    activatedLevers = [];
    narrations = [];
    sfxPlay = spyOn(gameAudio, "playSFX").mockImplementation(() => {});

    // Visual effects are not under test; no-op stubs keep the combat path self-contained.
    const cameraStub = { triggerShake: () => {} } as unknown as CameraManager;
    const particleStub = { spawnBurst: () => {} } as unknown as ParticleSystem;

    context = {
      cameraManager: cameraStub,
      particleSystem: particleStub,
      audio: { playSFX: () => {} },
      triggerNarration: (key: string) => narrations.push(key),
      onLeverActivated: (triggerId: string) => activatedLevers.push(triggerId),
    };

    // Body spans x 100..132 (facing right); the sword attackBox spans x 132..172.
    player = createMockPlayer({ x: 100, y: 100, width: 32, height: 48, facingLeft: false });
  });

  afterEach(() => {
    sfxPlay.mockRestore();
  });

  describe("sword attackBox", () => {
    it("activates a lever inside sword reach even though the player body does not overlap it", () => {
      // Arrange
      player.isAttacking = true;
      const lever = createLever({ x: 150, y: 100 }); // left of lever 150 > body right edge 132
      const entities = [lever];

      // Act
      combat.processMeleeAttacks([player], [], entities, context);

      // Assert
      expect(lever.isActivated).toBe(true);
      expect(activatedLevers).toEqual([LEVER_TRIGGER]);
      expect(narrations).toContain("narration_lever");
      expect(sfxPlay).toHaveBeenCalledWith(SoundType.SFX_UNLOCK);
    });

    it("does not activate a lever outside sword reach", () => {
      // Arrange
      player.isAttacking = true;
      const lever = createLever({ x: 200, y: 100 }); // beyond attackBox right edge 172

      // Act
      combat.processMeleeAttacks([player], [], [lever], context);

      // Assert
      expect(lever.isActivated).toBe(false);
      expect(activatedLevers).toEqual([]);
    });

    it("does not activate a lever when the player is not attacking", () => {
      // Arrange
      player.isAttacking = false;
      const lever = createLever({ x: 150, y: 100 });

      // Act
      combat.processMeleeAttacks([player], [], [lever], context);

      // Assert
      expect(lever.isActivated).toBe(false);
    });
  });

  describe("spell projectiles", () => {
    it("activates a lever hit by a projectile whose owner is not attacking", () => {
      // Arrange
      player.isAttacking = false;
      const lever = createLever({ x: 200, y: 200 });
      const projectile = createProjectile({ x: 210, y: 210, ownerId: player.id });

      // Act
      const active = combat.updateProjectiles(
        [projectile],
        [player],
        [],
        [lever],
        1,
        1000,
        1000,
        context
      );

      // Assert
      expect(lever.isActivated).toBe(true);
      expect(activatedLevers).toEqual([LEVER_TRIGGER]);
      expect(projectile.life).toBe(projectile.maxLife);
      expect(active).toEqual([]);
    });

    it("leaves a lever untouched when the projectile misses it", () => {
      // Arrange
      const lever = createLever({ x: 200, y: 200 });
      const projectile = createProjectile({ x: 50, y: 50, vx: 1 });

      // Act
      combat.updateProjectiles([projectile], [player], [], [lever], 1, 1000, 1000, context);

      // Assert
      expect(lever.isActivated).toBe(false);
      expect(activatedLevers).toEqual([]);
    });
  });

  describe("idempotency", () => {
    it("does not re-activate an already-activated lever from a sword hit", () => {
      // Arrange
      player.isAttacking = true;
      const lever = createLever({ x: 150, y: 100, isActivated: true });

      // Act
      combat.processMeleeAttacks([player], [], [lever], context);

      // Assert
      expect(activatedLevers).toEqual([]);
      expect(narrations).toEqual([]);
      expect(sfxPlay).not.toHaveBeenCalled();
    });

    it("does not re-activate an already-activated lever from a projectile hit", () => {
      // Arrange
      const lever = createLever({ x: 200, y: 200, isActivated: true });
      const projectile = createProjectile({ x: 210, y: 210 });

      // Act
      combat.updateProjectiles([projectile], [player], [], [lever], 1, 1000, 1000, context);

      // Assert
      expect(activatedLevers).toEqual([]);
      expect(sfxPlay).not.toHaveBeenCalled();
    });

    it("plays the cue and notifies only once when activateLever is called twice", () => {
      // Arrange
      const lever = createLever();
      const ctx: ICollisionContext = {
        triggerNarration: (key: string) => narrations.push(key),
        onLeverActivated: (triggerId: string) => activatedLevers.push(triggerId),
      };

      // Act
      activateLever(lever, ctx);
      activateLever(lever, ctx);

      // Assert
      expect(lever.isActivated).toBe(true);
      expect(activatedLevers).toEqual([LEVER_TRIGGER]);
      expect(narrations).toEqual(["narration_lever"]);
      expect(sfxPlay).toHaveBeenCalledTimes(1);
    });
  });
});
