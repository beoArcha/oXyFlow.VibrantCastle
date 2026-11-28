import { describe, it, expect } from "bun:test";
import { LevelDesigner } from "../levels";
import { PlayerId } from "../../types";
import { calculatePlayerDerivedStats } from "../../logic/inventory";

describe("LevelDesigner Character Selection and Instantiation", () => {
  it("creates Valen with solar_flare and prismatic_shield spells", () => {
    const valen = LevelDesigner.createPlayerEntity(PlayerId.Player1, "valen", 100, 200);

    expect(valen.id).toBe(PlayerId.Player1);
    expect(valen.characterId).toBe("valen");
    expect(valen.characterName).toBe("Valen");
    expect(valen.primarySpellId).toBe("solar_flare");
    expect(valen.secondarySpellId).toBe("prismatic_shield");
    expect(valen.unlockedSkills).toContain("solar_flare");
    expect(valen.unlockedSkills).toContain("prismatic_shield");
    expect(valen.x).toBe(100);
    expect(valen.y).toBe(200);
  });

  it("creates Aurelia with aether_bolt and aether_barrier spells", () => {
    const aurelia = LevelDesigner.createPlayerEntity(PlayerId.Player2, "aurelia", 150, 250);

    expect(aurelia.id).toBe(PlayerId.Player2);
    expect(aurelia.characterId).toBe("aurelia");
    expect(aurelia.characterName).toBe("Aurelia");
    expect(aurelia.primarySpellId).toBe("aether_bolt");
    expect(aurelia.secondarySpellId).toBe("aether_barrier");
    expect(aurelia.unlockedSkills).toContain("aether_bolt");
    expect(aurelia.unlockedSkills).toContain("aether_barrier");
    expect(aurelia.x).toBe(150);
    expect(aurelia.y).toBe(250);
  });

  it("creates location state with default P1 as Valen and P2 as Aurelia in 2P mode", () => {
    const state = LevelDesigner.createLocationState("courtyard", true);

    expect(state.players.length).toBe(2);
    expect(state.players[0].characterId).toBe("valen");
    expect(state.players[0].characterName).toBe("Valen");
    expect(state.players[1].characterId).toBe("aurelia");
    expect(state.players[1].characterName).toBe("Aurelia");
  });

  it("creates location state with swapped characters when p1CharacterId is aurelia", () => {
    const state = LevelDesigner.createLocationState("courtyard", true, undefined, undefined, "aurelia");

    expect(state.players.length).toBe(2);
    expect(state.players[0].characterId).toBe("aurelia");
    expect(state.players[0].characterName).toBe("Aurelia");
    expect(state.players[0].primarySpellId).toBe("aether_bolt");

    expect(state.players[1].characterId).toBe("valen");
    expect(state.players[1].characterName).toBe("Valen");
    expect(state.players[1].primarySpellId).toBe("solar_flare");
  });

  it("keeps the remaining post-hit invulnerability window for a living hero changing level", () => {
    // Arrange
    const carried = LevelDesigner.createPlayerEntity(PlayerId.Player1, "valen", 100, 200);
    carried.invulnTicks = 42;

    // Act
    const state = LevelDesigner.createLocationState("courtyard", false, undefined, [carried]);

    // Assert
    expect(state.players[0].health).toBeGreaterThan(0);
    expect(state.players[0].invulnTicks).toBe(42);
  });

  it("clears the post-hit invulnerability window when a dead hero respawns on level change", () => {
    // Arrange
    const fallen = LevelDesigner.createPlayerEntity(PlayerId.Player1, "valen", 100, 200);
    fallen.health = 0;
    fallen.isDead = true;
    fallen.invulnTicks = 42;

    // Act
    const state = LevelDesigner.createLocationState("courtyard", false, undefined, [fallen]);

    // Assert
    expect(state.players[0].health).toBe(state.players[0].maxHealth);
    expect(state.players[0].invulnTicks).toBe(0);
  });
});

describe("LevelDesigner fresh spawn vitals (VC-190)", () => {
  it("sets max HP/Mana/Stamina from calculatePlayerDerivedStats including starter gear", () => {
    const state = LevelDesigner.createLocationState("courtyard", false);
    const player = state.players[0];
    const derived = calculatePlayerDerivedStats(player);

    expect(player.maxHealth).toBe(derived.maxHp);
    expect(player.maxMana).toBe(derived.maxMana);
    expect(player.maxStamina).toBe(derived.maxStamina);
    expect(player.maxHealth).toBeGreaterThan(115);
  });

  it("starts current vitals full at the gear-aware max", () => {
    const player = LevelDesigner.createPlayerEntity(PlayerId.Player1, "valen", 0, 0);

    expect(player.health).toBe(player.maxHealth);
    expect(player.mana).toBe(player.maxMana);
    expect(player.stamina).toBe(player.maxStamina);
  });
});
