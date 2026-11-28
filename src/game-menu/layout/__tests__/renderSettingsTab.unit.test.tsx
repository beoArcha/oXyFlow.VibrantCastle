import { describe, it, expect } from "bun:test";
import type React from "react";
import { renderSettingsTab } from "../renderSettingsTab";
import { SettingsTabId } from "@game-menu/menu/menuTabRegistry";
import { DisplayTab } from "@game-menu/menu/tabs";

describe("renderSettingsTab", () => {
  it("falls back to the Display tab for an id outside the registry", () => {
    const unknownId = "not-a-settings-tab" as SettingsTabId;

    const element = renderSettingsTab(unknownId, () => undefined) as React.ReactElement;

    expect(element.type).toBe(DisplayTab);
  });
});
