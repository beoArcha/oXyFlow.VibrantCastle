import React from "react";
import type { InputMap, PlayerId } from "@game/types";
import { SettingsTabId } from "@game-menu/menu/menuTabRegistry";
import { AudioTab, DisplayTab, InterfaceTab } from "@game-menu/menu/tabs";
import { ControlsMenuTab } from "@game-menu/modal/views/ControlsMenuTab";

export type StartRebindHandler = (action: keyof InputMap, player: PlayerId, label: string) => void;

/** Resolves the settings sub-tab content; any id outside the registry falls back to the Display tab. */
export function renderSettingsTab(id: SettingsTabId, onStartRebind: StartRebindHandler): React.ReactNode {
  switch (id) {
    case SettingsTabId.Audio:
      return <AudioTab />;
    case SettingsTabId.Controls:
      return <ControlsMenuTab onStartRebind={onStartRebind} />;
    case SettingsTabId.Interface:
      return <InterfaceTab />;
    case SettingsTabId.Display:
    default:
      return <DisplayTab />;
  }
}
