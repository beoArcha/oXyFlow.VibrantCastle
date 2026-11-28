import { createContext, useContext } from "react";
import { IPlayerScopedContext } from "../IContext";
import { InventoryState, EquipmentState } from "@game/types";
import { MissingContextProviderError } from "@lib/errors";

/**
 * Public contract for inventory domain UI state and actions.
 */
export interface InventoryContextValue extends IPlayerScopedContext {
  activeInventory: InventoryState | null;
  activeDerivedStats: {
    totalAttack: number;
    totalDefense: number;
    maxHp: number;
    maxMana: number;
    maxStamina: number;
    manaRegen: number;
    staminaRegen: number;
  };
  equipItem: (backpackIndex: number, playerIndex?: number) => boolean;
  unequipItem: (slot: keyof EquipmentState, playerIndex?: number) => boolean;
  consumePotion: (slotIndex: number, playerIndex?: number) => boolean;
  discardItem: (backpackIndex: number, playerIndex?: number) => boolean;
}

export const InventoryContext = createContext<InventoryContextValue | null>(null);

/**
 * Hook providing access to player inventory, equipment, and potion actions.
 *
 * @throws {MissingContextProviderError} when used outside an InventoryProvider.
 */
export function useInventory(): InventoryContextValue {
  const context = useContext(InventoryContext);
  if (!context) {
    throw new MissingContextProviderError("useInventory", "InventoryProvider");
  }
  return context;
}
