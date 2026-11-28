import { SPELL_REGISTRY } from "@game/logic/magic";
import { calculatePlayerDerivedStats } from "@game/logic/inventory";
import {
  computeEffectiveSpellManaCost,
  getCharacterProfile,
} from "@game/characters";
import { type EquipmentState, type InventoryState, type Item, type Player } from "@game/types";
import { resolvePlayerTheme, type PlayerTheme } from "@styles/theme";
import { clampPositiveInt } from "@lib/math";
import { ownGet } from "@game/utils/safeKeys";
import { getLogger } from "@lib/logger";
import type {
  PlayerStatusVM,
  SpellItemVM,
  PotionSlotVM,
  QuickBeltVM,
  HUDPlayerStatusData,
  PlayerDerivedStats,
  ResolvePlayerStatusOptions,
  ResolveQuickBeltOptions,
} from "./types";

export type { PlayerDerivedStats, ResolvePlayerStatusOptions, ResolveQuickBeltOptions };

const logger = getLogger("hud.mapper");

/** Theme of each duelist, so the HUD follows the hero picked in the menu or swapped in co-op. */
const HERO_THEMES: Readonly<Record<"valen" | "aurelia", PlayerTheme>> = {
  valen: "crimson",
  aurelia: "cyan",
};

/**
 * Transforms player snapshot data and derived stats into a clean PlayerStatusVM for HUD display.
 */
export function resolvePlayerStatusVM(
  player: HUDPlayerStatusData | null | undefined,
  derivedStats: PlayerDerivedStats | null | undefined,
  options: ResolvePlayerStatusOptions
): PlayerStatusVM | null {
  if (!player) return null;

  // The controlled duelist decides name, lore identity, and colour; the HUD settings only cover a snapshot without one.
  const theme = player.characterId
    ? ownGet(HERO_THEMES, player.characterId) ?? resolvePlayerTheme(options.theme)
    : resolvePlayerTheme(options.theme);
  const fallbackCharacterId = theme === "crimson" ? "valen" : "aurelia";
  const characterId = player.characterId || fallbackCharacterId;
  const profile = getCharacterProfile(characterId);

  return {
    characterId,
    characterName: player.characterName || options.characterName || profile.displayName,
    playerNumber: options.playerNumber,
    theme,
    loreTitleKey: profile.titleKey,
    passiveNameKey: profile.passiveNameKey,
    passiveDescKey: profile.passiveDescKey,
    emblem: profile.emblem,
    health: clampPositiveInt(player.health),
    maxHealth: Math.max(1, clampPositiveInt(player.maxHealth)),
    mana: clampPositiveInt(player.mana),
    maxMana: Math.max(1, clampPositiveInt(player.maxMana)),
    stamina: clampPositiveInt(player.stamina),
    maxStamina: Math.max(1, clampPositiveInt(player.maxStamina)),
    attackPower: clampPositiveInt(
      derivedStats?.totalAttack ?? options.attackFallback ?? profile.baseStats.baseAttack
    ),
    defensePower: clampPositiveInt(
      derivedStats?.totalDefense ?? profile.baseStats.baseDefense
    ),
    spellPowerMultiplier:
      derivedStats?.spellPowerMultiplier ?? profile.baseStats.spellPowerMultiplier,
    skillPoints:
      typeof player.skillPoints === "number" ? clampPositiveInt(player.skillPoints) : 0,
  };
}

/**
 * Resolves spell details from the engine SPELL_REGISTRY into a presentation SpellItemVM.
 */
export function resolveSpellVM(
  spellId: string | null | undefined,
  keyLabel: string,
  variant: "cyan" | "purple",
  characterId?: string,
  currentMana?: number
): SpellItemVM | null {
  if (!spellId) return null;

  const def = ownGet(SPELL_REGISTRY, spellId);
  if (!def) {
    logger.warn(`Unknown spellId "${spellId}" in SPELL_REGISTRY`);
    return null;
  }

  const effectiveManaCost = characterId
    ? computeEffectiveSpellManaCost(def.manaCost, characterId)
    : def.manaCost;

  return {
    id: def.id,
    nameKey: def.nameKey,
    manaCost: effectiveManaCost,
    keyLabel,
    variant,
    canAfford: typeof currentMana === "number" ? currentMana >= effectiveManaCost : true,
  };
}

/**
 * Resolves quick potion slots into an array of PotionSlotVM with key bindings and counts.
 */
export function resolvePotionSlotsVM(
  quickPotions: readonly (Item | null)[] | (Item | null)[] | undefined,
  isP1: boolean
): readonly PotionSlotVM[] {
  const slots: PotionSlotVM[] = [];

  for (let slotIndex = 0; slotIndex < 3; slotIndex++) {
    const pot = quickPotions?.[slotIndex] ?? null;
    const keyLabel = isP1 ? String(slotIndex + 1) : String(slotIndex + 7);

    slots.push({
      slotIndex,
      keyLabel,
      count: pot ? pot.count || 1 : 0,
      isEmpty: pot === null,
      healHp: pot?.healHp,
      healMana: pot?.healMana,
      nameKey: pot?.nameKey,
    });
  }

  return slots;
}

/**
 * Resolves quick belt action slots (spells and potions) into a QuickBeltVM.
 */
export function resolveQuickBeltVM(
  player:
    | {
        readonly inventory: InventoryState;
        readonly characterId?: "valen" | "aurelia";
        readonly mana?: number;
        readonly primarySpellId?: string;
        readonly secondarySpellId?: string;
      }
    | null
    | undefined,
  options: ResolveQuickBeltOptions
): QuickBeltVM | null {
  if (!player) return null;

  const characterId = player.characterId ?? (options.playerNumber === 1 ? "valen" : "aurelia");
  const theme = ownGet(HERO_THEMES, characterId) ?? (options.playerNumber === 1 ? "crimson" : "cyan");

  const primarySpell = resolveSpellVM(
    options.primarySpellId ?? player.primarySpellId,
    options.primaryKeyLabel,
    "cyan",
    characterId,
    player.mana
  );
  const secondarySpell = resolveSpellVM(
    options.secondarySpellId ?? player.secondarySpellId,
    options.secondaryKeyLabel,
    "purple",
    characterId,
    player.mana
  );

  return {
    playerNumber: options.playerNumber,
    characterId,
    theme,
    primarySpell,
    secondarySpell,
    primarySpellName: primarySpell ? primarySpell.nameKey : "",
    secondarySpellName: secondarySpell ? secondarySpell.nameKey : "",
    primaryKeyLabel: options.primaryKeyLabel,
    secondaryKeyLabel: options.secondaryKeyLabel,
    potions: resolvePotionSlotsVM(player.inventory?.quickPotions, options.playerNumber === 1),
  };
}

export { resolveViewportCameraProjection } from "@context/GameSessionContext";

export interface PlayerStatsSource {
  readonly characterId?: "valen" | "aurelia";
  readonly inventory?: {
    readonly equipment?: Partial<EquipmentState> | null;
  } | null;
  readonly unlockedSkills?: readonly string[];
}

/**
 * Calculates derived stats for a player, shielding UI components from direct @game/logic/inventory imports.
 */
export function resolvePlayerDerivedStats(
  player: PlayerStatsSource | null | undefined
): PlayerDerivedStats | null {
  if (!player || !player.inventory || !player.inventory.equipment) return null;
  return calculatePlayerDerivedStats(player as unknown as Player);
}
