import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React, { act } from "react";
import { renderCustomHook, cleanupDom } from "@test-utils/domTestUtils";
import { SkillsProvider } from "../SkillsContext";
import { useSkills } from "../hooks/useSkills";
import { GameEngine } from "@game/loop/engine";
import { getSkillTreeNodesForCharacter } from "@game/logic/skills";

describe("SkillsContext & useSkills Hook", () => {
  let engine: GameEngine;

  beforeEach(async () => {
    await cleanupDom();
    engine = new GameEngine();
    engine.setTwoPlayerMode(true);
  });

  afterEach(async () => {
    engine.stop();
    await cleanupDom();
  });

  const createWrapper = (targetEngine: GameEngine) => {
    return function TestSkillsWrapper({ children }: { children: React.ReactNode }) {
      return <SkillsProvider engine={targetEngine}>{children}</SkillsProvider>;
    };
  };

  it("resets selectedSkillId to the tree default when switching characters and back", async () => {
    const valenNodes = getSkillTreeNodesForCharacter("valen");
    const aureliaNodes = getSkillTreeNodesForCharacter("aurelia");
    expect(valenNodes.length).toBeGreaterThan(1);
    expect(aureliaNodes.length).toBeGreaterThan(0);

    const { result, unmount } = await renderCustomHook(() => useSkills(), {
      wrapper: createWrapper(engine),
    });

    expect(result.current.activeCharacter).toBe("valen");
    expect(result.current.selectedSkillId).toBe(valenNodes[0].id);

    await act(async () => {
      result.current.setSelectedSkillId(valenNodes[1].id);
    });
    expect(result.current.selectedSkillId).toBe(valenNodes[1].id);

    await act(async () => {
      result.current.setActivePlayerIndex(1);
    });
    expect(result.current.activeCharacter).toBe("aurelia");
    expect(result.current.selectedSkillId).toBe(aureliaNodes[0].id);

    await act(async () => {
      result.current.setActivePlayerIndex(0);
    });
    expect(result.current.activeCharacter).toBe("valen");
    expect(result.current.selectedSkillId).toBe(valenNodes[0].id);

    await unmount();
  });
});
