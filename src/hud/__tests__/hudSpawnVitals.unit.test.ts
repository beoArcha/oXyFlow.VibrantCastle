import { describe, it, expect } from "bun:test";
import { LevelDesigner } from "@game/locations/levels";
import { resolvePlayerDerivedStats, resolvePlayerStatusVM } from "../hud.mapper";

describe("HUD vitals on fresh spawn (VC-190)", () => {
  it("shows the same max HP/Mana/Stamina as the derived stats including starter gear", () => {
    const state = LevelDesigner.createLocationState("courtyard", false);
    const player = state.players[0];
    const derived = resolvePlayerDerivedStats(player);

    const vm = resolvePlayerStatusVM(player, derived, {
      characterName: "Valen",
      theme: "crimson",
      playerNumber: 1,
    });

    expect(derived).not.toBeNull();
    expect(vm).not.toBeNull();
    expect(vm?.maxHealth).toBe(derived?.maxHp);
    expect(vm?.maxMana).toBe(derived?.maxMana);
    expect(vm?.maxStamina).toBe(derived?.maxStamina);
    expect(vm?.health).toBe(vm?.maxHealth);
    expect(vm?.mana).toBe(vm?.maxMana);
    expect(vm?.stamina).toBe(vm?.maxStamina);
  });
});
