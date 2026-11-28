/**
 * Lever activation from ranged hits (VC-150).
 *
 * Behaviour: a lever is pulled by a sword swing inside its 40 px reach or by a spell
 * projectile, without the player's body overlapping the lever. The pulled lever opens
 * the gate named by its targetGateId through the same wiring the engine uses.
 */
import { describe, it, expect, beforeEach } from "bun:test";
import { CombatSystem, ICombatContext } from "@game/engine/combatSystem";
import { CameraManager } from "@game/engine/cameraManager";
import { ParticleSystem } from "@game/engine/particleSystem";
import { LevelLifecycleManager, ILevelLifecycleContext } from "@game/locations/levelLifecycleManager";
import { CollisionType, Entity, Player, Projectile, SoundType } from "@game/types";
import { createMockPlayer } from "@test-utils/mockEntities";

const solidGate = (id: string): Entity => ({
  id,
  type: CollisionType.Solid,
  x: 300,
  y: 0,
  width: 40,
  height: 200,
});

const lever = (overrides: Partial<Entity>): Entity => ({
  id: "lever_a",
  type: CollisionType.Lever,
  x: 150,
  y: 100,
  width: 30,
  height: 30,
  triggerId: "trig_a",
  targetGateId: "gate_a",
  isActivated: false,
  ...overrides,
});

describe("Integration: lever activation from ranged hits", () => {
  let entities: Entity[];
  let combat: CombatSystem;
  let levelManager: LevelLifecycleManager;
  let combatContext: ICombatContext;
  let player: Player;

  beforeEach(() => {
    entities = [];
    combat = new CombatSystem();

    // Given a level lifecycle that owns the entities and plays lever feedback
    const lifecycleContext = {
      getEntities: () => entities,
      playSFX: () => {},
      triggerNarration: () => {},
      spawnBurst: () => {},
      notifyReact: () => {},
    } as unknown as ILevelLifecycleContext;
    levelManager = new LevelLifecycleManager(lifecycleContext);

    // And combat wired to the lifecycle the same way the simulation step wires it
    combatContext = {
      cameraManager: { triggerShake: () => {} } as unknown as CameraManager,
      particleSystem: { spawnBurst: () => {} } as unknown as ParticleSystem,
      audio: { playSFX: (_s: SoundType) => {} },
      triggerNarration: () => {},
      onLeverActivated: (id: string, l: Entity) => levelManager.handleLeverUnlocks(id, l),
    };

    // And a hero standing at x 100..132 facing right (sword attackBox 132..172)
    player = createMockPlayer({ x: 100, y: 100, width: 32, height: 48, facingLeft: false });
  });

  it("opens the target gate when a sword swing reaches a lever the body does not touch", () => {
    // Given a lever just beyond the hero's body and a gate it controls
    const pulled = lever({ x: 150, y: 100 });
    const gate = solidGate("gate_a");
    entities = [pulled, gate];

    // When the hero swings
    player.isAttacking = true;
    combat.processMeleeAttacks([player], [], entities, combatContext);

    // Then the lever is activated and its gate starts opening
    expect(pulled.isActivated).toBe(true);
    expect(gate.animationState).toBe("opening");
  });

  it("opens the target gate when a spell projectile hits the lever", () => {
    // Given a lever and its gate, with the hero not attacking
    const pulled = lever({ x: 200, y: 200 });
    const gate = solidGate("gate_a");
    entities = [pulled, gate];
    player.isAttacking = false;

    // When a projectile crosses the lever
    const projectile: Projectile = {
      id: "bolt_1",
      ownerId: player.id,
      x: 210,
      y: 210,
      vx: 0,
      vy: 0,
      radius: 5,
      damage: 10,
      color: "#fbbf24",
      life: 0,
      maxLife: 60,
      skillId: "aether_bolt",
    };
    combat.updateProjectiles([projectile], [player], [], entities, 1, 1000, 1000, combatContext);

    // Then the lever is activated and its gate starts opening
    expect(pulled.isActivated).toBe(true);
    expect(gate.animationState).toBe("opening");
  });

  it("keeps a second ranged hit on the same lever from opening anything again", () => {
    // Given a lever already pulled by a sword swing
    const pulled = lever({ x: 150, y: 100 });
    const gate = solidGate("gate_a");
    entities = [pulled, gate];
    player.isAttacking = true;
    combat.processMeleeAttacks([player], [], entities, combatContext);
    gate.animationState = "open";

    // When the hero swings again through the same lever
    combat.processMeleeAttacks([player], [], entities, combatContext);

    // Then the gate is not re-opened
    expect(gate.animationState).toBe("open");
  });
});
