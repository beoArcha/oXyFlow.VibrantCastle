import React, { useState, useMemo, useCallback } from "react";
import { EngineBoundProviderProps } from "./IContext";
import { useEngineUiSnapshot } from "./hooks/useEngineUiSnapshot";
import {
  SkillsContext,
  type SkillUnlockEvaluation,
  type SkillsContextValue,
} from "./hooks/useSkills";
import { Player } from "@game/types";
import {
  getSkillTreeNodesForCharacter,
  getSkillNodeById,
  checkSkillUnlockConditions,
  getCharacterKey,
} from "@game/logic/skills";
import { resolveActivePlayer, isValidPlayerIndex } from "./utils/playerResolver";

export type { SkillUnlockEvaluation, SkillsContextValue } from "./hooks/useSkills";

export type SkillsProviderProps = EngineBoundProviderProps;

/**
 * Context provider managing the character skill tree domain, unlock conditions,
 * and active spell slots bound to the GameEngine instance.
 */
export const SkillsProvider: React.FC<SkillsProviderProps> = ({ children, engine }) => {
  const isLoaded = true;
  const [activePlayerIndex, setActivePlayerIndex] = useState(0);
  const snapshot = useEngineUiSnapshot(engine);
  const { players } = snapshot;

  const activePlayer = useMemo(
    () => resolveActivePlayer(players, activePlayerIndex, { allowFallback: true }),
    [players, activePlayerIndex]
  );

  const p1 = players[0];
  const p2 = players[1];
  const isTwoPlayer = players.length > 1;

  const activeCharacter = useMemo(() => {
    return getCharacterKey(activePlayer?.characterId || "valen");
  }, [activePlayer?.characterId]);

  const skillTreeNodes = useMemo(() => {
    return getSkillTreeNodesForCharacter(activeCharacter);
  }, [activeCharacter]);

  const [rawSelectedSkillId, setRawSelectedSkillId] = useState<string | null>(() => {
    return skillTreeNodes[0]?.id || null;
  });
  const [prevTreeKey, setPrevTreeKey] = useState(activeCharacter);

  if (activeCharacter !== prevTreeKey) {
    setPrevTreeKey(activeCharacter);
    if (skillTreeNodes.length > 0) {
      setRawSelectedSkillId(skillTreeNodes[0].id);
    }
  }

  const selectedSkillId = useMemo(() => {
    if (rawSelectedSkillId && skillTreeNodes.some((n) => n.id === rawSelectedSkillId)) {
      return rawSelectedSkillId;
    }
    return skillTreeNodes[0]?.id ?? rawSelectedSkillId;
  }, [rawSelectedSkillId, skillTreeNodes]);

  const selectedNode = useMemo(() => {
    if (!selectedSkillId) return undefined;
    return getSkillNodeById(selectedSkillId);
  }, [selectedSkillId]);

  const unlockedSkills = useMemo(() => {
    return activePlayer?.unlockedSkills || [];
  }, [activePlayer?.unlockedSkills]);

  const skillPoints = activePlayer?.skillPoints ?? 0;
  const primarySpellId = activePlayer?.primarySpellId || "";
  const secondarySpellId = activePlayer?.secondarySpellId || "";

  const getTargetPlayer = useCallback(
    (playerIndex?: number): Player | undefined => {
      const pIdx = typeof playerIndex === "number" ? playerIndex : activePlayerIndex;
      if (!isValidPlayerIndex(players, pIdx)) {
        return undefined;
      }
      return players[pIdx];
    },
    [players, activePlayerIndex]
  );

  const evaluateSkill = useCallback(
    (nodeId: string, playerIndex?: number): SkillUnlockEvaluation => {
      const player = getTargetPlayer(playerIndex);
      if (!player) {
        return {
          canUnlock: false,
          isUnlocked: false,
          hasPrerequisite: false,
          hasPoints: false,
          reasonKey: "noSkillFound",
        };
      }
      return checkSkillUnlockConditions(player, nodeId);
    },
    [getTargetPlayer]
  );

  const unlockSkill = useCallback(
    (nodeId: string, playerIndex?: number): { success: boolean; messageKey?: string } => {
      const pIdx = typeof playerIndex === "number" ? playerIndex : activePlayerIndex;
      if (!isValidPlayerIndex(engine.players, pIdx)) {
        return { success: false, messageKey: "noActivePlayer" };
      }
      return engine.unlockPlayerSkill(pIdx, nodeId);
    },
    [engine, activePlayerIndex]
  );

  const assignSpell = useCallback(
    (spellId: string, slot: "primary" | "secondary", playerIndex?: number): boolean => {
      const pIdx = typeof playerIndex === "number" ? playerIndex : activePlayerIndex;
      if (!isValidPlayerIndex(engine.players, pIdx)) {
        return false;
      }
      return engine.assignPlayerSpell(pIdx, spellId, slot);
    },
    [engine, activePlayerIndex]
  );

  const resetToDefaults = useCallback(() => {
    engine.resetPlayerSkillsToDefaults();
    setActivePlayerIndex(0);
  }, [engine]);

  const value = useMemo<SkillsContextValue>(
    () => ({
      isLoaded,
      resetToDefaults,
      activePlayerIndex,
      setActivePlayerIndex,
      activePlayer,
      activeCharacter,
      skillTreeNodes,
      selectedSkillId,
      setSelectedSkillId: setRawSelectedSkillId,
      selectedNode,
      unlockedSkills,
      skillPoints,
      primarySpellId,
      secondarySpellId,
      unlockSkill,
      assignSpell,
      evaluateSkill,
      p1,
      p2,
      isTwoPlayer,
    }),
    [
      isLoaded,
      resetToDefaults,
      activePlayerIndex,
      setActivePlayerIndex,
      activePlayer,
      activeCharacter,
      skillTreeNodes,
      selectedSkillId,
      setRawSelectedSkillId,
      selectedNode,
      unlockedSkills,
      skillPoints,
      primarySpellId,
      secondarySpellId,
      unlockSkill,
      assignSpell,
      evaluateSkill,
      p1,
      p2,
      isTwoPlayer,
    ]
  );

  return <SkillsContext.Provider value={value}>{children}</SkillsContext.Provider>;
};
