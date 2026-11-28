import { describe, it, expect } from "bun:test";
import { SoundType } from "../enums";

describe("SoundType aliases", () => {
  it("should resolve every alias sound to its base SoundType value", () => {
    // Arrange
    const aliasPairs: ReadonlyArray<readonly [SoundType, SoundType]> = [
      [SoundType.SFX_SPELL_CAST, SoundType.SFX_MAGIC_BOLT],
      [SoundType.SFX_LEVEL_CLEAR, SoundType.SFX_SAVE],
      [SoundType.SFX_LEVER, SoundType.SFX_UNLOCK],
      [SoundType.SFX_DEFEAT, SoundType.SFX_HIT],
      [SoundType.SFX_BUTTON_CLICK, SoundType.SFX_POTION],
    ];

    // Act
    const mismatches = aliasPairs.filter(([alias, base]) => alias !== base);

    // Assert
    expect(mismatches).toEqual([]);
    expect(SoundType.SFX_SPELL_CAST).toBe("sfx_magic_bolt");
    expect(SoundType.SFX_LEVEL_CLEAR).toBe("sfx_save");
    expect(SoundType.SFX_LEVER).toBe("sfx_unlock");
    expect(SoundType.SFX_DEFEAT).toBe("sfx_hit");
    expect(SoundType.SFX_BUTTON_CLICK).toBe("sfx_potion");
  });
});
