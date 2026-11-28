import { createContext, useContext } from "react";
import { IPlayerScopedContext } from "../IContext";
import { Player, SkillTreeNode } from "@game/types";
import { MissingContextProviderError } from "@lib/errors";

export interface SkillUnlockEvaluation {
  canUnlock: boolean;
  isUnlocked: boolean;
  hasPrerequisite: boolean;
  hasPoints: boolean;
  reqSkillNode?: SkillTreeNode;
  reasonKey?: string;
}

/**
 * Public contract for skill tree domain UI state and actions.
 */
export interface SkillsContextValue extends IPlayerScopedContext {
  activeCharacter: "valen" | "aurelia";
  skillTreeNodes: SkillTreeNode[];
  selectedSkillId: string | null;
  setSelectedSkillId: (id: string | null) => void;
  selectedNode: SkillTreeNode | undefined;
  unlockedSkills: string[];
  skillPoints: number;
  primarySpellId: string;
  secondarySpellId: string;
  unlockSkill: (nodeId: string, playerIndex?: number) => { success: boolean; messageKey?: string };
  assignSpell: (spellId: string, slot: "primary" | "secondary", playerIndex?: number) => boolean;
  evaluateSkill: (nodeId: string, playerIndex?: number) => SkillUnlockEvaluation;
  p1?: Player;
  p2?: Player;
  isTwoPlayer: boolean;
}

export const SkillsContext = createContext<SkillsContextValue | null>(null);

/**
 * Hook to consume the skills context.
 * Throws MissingContextProviderError if used outside of SkillsProvider.
 */
export const useSkills = (): SkillsContextValue => {
  const context = useContext(SkillsContext);
  if (!context) {
    throw new MissingContextProviderError("useSkills", "SkillsProvider");
  }
  return context;
};
