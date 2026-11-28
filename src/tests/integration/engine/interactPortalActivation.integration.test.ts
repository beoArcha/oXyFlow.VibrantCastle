/**
 * Portal activation modes (VC-157).
 *
 * Behaviour: a portal with `activation: "interact"` fires only when a hero overlaps it AND
 * the interact input (Up) is pressed on that tick (a press edge, not a held key). Overlap alone
 * shows the prompt badge flag but does not change the level. Portals with `activation: "touch"`
 * keep firing on overlap alone.
 */
import { describe, it, expect, beforeEach } from "bun:test";
import { GameEngine } from "@game/loop/engine";
import { GameInputEngine } from "@game/loop/input";
import { CollisionType, Entity, InputMap, PlayerId } from "@game/types";

class ScriptedInputEngine extends GameInputEngine {
  private pressed: Partial<InputMap> = {};

  public setAction(action: keyof InputMap, down: boolean): void {
    this.pressed[action] = down;
  }

  public override getInputs(_id: PlayerId): InputMap {
    return {
      left: false,
      right: false,
      up: !!this.pressed.up,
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
}

const PORTAL_X = 400;
const PORTAL_Y = 500;

function createPortal(activation: "touch" | "interact"): Entity {
  return {
    id: "portal_test",
    type: CollisionType.Goal,
    x: PORTAL_X,
    y: PORTAL_Y,
    width: 120,
    height: 140,
    isActivated: false,
    targetLocationId: "thorn_chasm",
    portalActivation: activation,
  };
}

describe("Integration: portal activation modes", () => {
  let inputs: ScriptedInputEngine;
  let engine: GameEngine;
  let portal: Entity;

  /** Puts the hero inside the portal box and leaves only that portal in the level. */
  function standHeroInPortal(): void {
    const hero = engine.players[0];
    hero.x = PORTAL_X + 40;
    hero.y = PORTAL_Y + 40;
    hero.vx = 0;
    hero.vy = 0;
  }

  beforeEach(() => {
    inputs = new ScriptedInputEngine();
    engine = new GameEngine({ inputs });
    engine.resetLevel("courtyard");
    // Given no grace period after a level load and no other terrain or portals in the way
    engine.portalCooldownTimer = 0;
    engine.entities = [];
  });

  describe("when the portal uses activation \"interact\"", () => {
    beforeEach(() => {
      portal = createPortal("interact");
      engine.entities = [portal];
    });

    it("does not trigger on overlap alone and shows the prompt flag", () => {
      // Given a hero overlapping the portal and no input held
      standHeroInPortal();

      // When several ticks pass
      for (let i = 0; i < 5; i++) engine.fixedUpdate(1.0);

      // Then the level does not change and the portal is not activated
      expect(engine.currentLocationId).toBe("courtyard");
      expect(portal.isActivated).toBe(false);
      // And the HUD prompt flag is raised
      expect(engine.isInteractPromptVisible).toBe(true);
    });

    it("triggers when the hero overlaps the portal and presses Up", () => {
      // Given a hero overlapping the portal
      standHeroInPortal();

      // When Up is held for one tick
      inputs.setAction("up", true);
      engine.fixedUpdate(1.0);

      // Then the portal fires and the hero moves to its target location
      expect(engine.currentLocationId).toBe("thorn_chasm");
    });

    it("does not trigger when Up was already held before the hero entered the portal", () => {
      // Given Up held down while the hero walks in from outside the portal
      engine.players[0].x = 0;
      engine.players[0].y = 0;
      inputs.setAction("up", true);
      engine.fixedUpdate(1.0);

      // When the hero reaches the portal while Up is still held
      standHeroInPortal();
      engine.fixedUpdate(1.0);

      // Then no press edge occurred and the level does not change
      expect(engine.currentLocationId).toBe("courtyard");
      expect(engine.isInteractPromptVisible).toBe(true);
    });

    it("triggers on the next Up press after releasing Up while overlapping", () => {
      // Given Up held while the hero walks into the portal (no trigger on entry)
      engine.players[0].x = 0;
      engine.players[0].y = 0;
      inputs.setAction("up", true);
      engine.fixedUpdate(1.0);
      standHeroInPortal();
      engine.fixedUpdate(1.0);
      expect(engine.currentLocationId).toBe("courtyard");

      // When Up is released and pressed again while still overlapping
      inputs.setAction("up", false);
      engine.fixedUpdate(1.0);
      inputs.setAction("up", true);
      engine.fixedUpdate(1.0);

      // Then the portal fires
      expect(engine.currentLocationId).toBe("thorn_chasm");
    });

    it("clears the prompt flag once the hero leaves the portal", () => {
      // Given a hero overlapping the portal with the prompt raised
      standHeroInPortal();
      engine.fixedUpdate(1.0);
      expect(engine.isInteractPromptVisible).toBe(true);

      // When the hero walks well away from the portal
      engine.players[0].x = 0;
      engine.players[0].y = 0;
      engine.fixedUpdate(1.0);

      // Then the prompt flag is lowered
      expect(engine.isInteractPromptVisible).toBe(false);
    });
  });

  describe("when the portal uses activation \"touch\"", () => {
    it("keeps triggering on overlap alone without the prompt flag", () => {
      // Given a touch portal and a hero overlapping it with no input held
      portal = createPortal("touch");
      engine.entities = [portal];
      standHeroInPortal();

      // When one tick passes
      engine.fixedUpdate(1.0);

      // Then the hero is taken to the target location
      expect(engine.currentLocationId).toBe("thorn_chasm");
      expect(engine.isInteractPromptVisible).toBe(false);
    });

    it("keeps blocking a touch portal that overlaps the hero during the post-load cooldown", () => {
      // Given a level loaded with a touch portal overlapping the hero (cooldown running)
      engine.resetLevel("courtyard");
      engine.entities = [createPortal("touch")];
      standHeroInPortal();

      // When a tick passes inside the cooldown
      engine.fixedUpdate(1.0);

      // Then the touch portal does not fire
      expect(engine.portalCooldownTimer).toBeGreaterThan(0);
      expect(engine.currentLocationId).toBe("courtyard");
    });
  });

  describe("when an interact portal overlaps the hero right after a level load", () => {
    it("does not fire for Up held through the load, then fires on a fresh press during the cooldown", () => {
      // Given Up is already held when the level loads
      inputs.setAction("up", true);
      engine.resetLevel("courtyard");
      engine.entities = [createPortal("interact")];
      standHeroInPortal();

      // When the hero is spawned overlapping the portal with Up still held
      engine.fixedUpdate(1.0);

      // Then it does not fire, and the prompt is shown during the cooldown
      expect(engine.portalCooldownTimer).toBeGreaterThan(0);
      expect(engine.currentLocationId).toBe("courtyard");
      expect(engine.isInteractPromptVisible).toBe(true);

      // When Up is released and pressed again while the cooldown still runs
      inputs.setAction("up", false);
      engine.fixedUpdate(1.0);
      inputs.setAction("up", true);
      engine.fixedUpdate(1.0);

      // Then the portal fires
      expect(engine.portalCooldownTimer).toBeGreaterThan(0);
      expect(engine.currentLocationId).toBe("thorn_chasm");
    });
  });
});
