import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React from "react";
import { renderToString } from "react-dom/server";
import { GameEngine } from "@game/loop/engine";
import gameInputs from "@game/loop/input";
import { PlayerId } from "@game/types";
import { GameEngineProvider, useGameEngine } from "@context/GameEngineContext";
import { ControlsProvider, useControls } from "@context/ControlsContext";
import { useEngineUiSnapshot } from "@context/hooks/useEngineUiSnapshot";

function SnapshotProbe({ engine }: { engine: GameEngine }) {
  const snapshot = useEngineUiSnapshot(engine);
  const { p1, currentLocationId } = useGameEngine();
  const { p1Keyboard } = useControls();
  return (
    <dl>
      <dd data-testid="revision">{snapshot.revision}</dd>
      <dd data-testid="mana">{p1?.mana}</dd>
      <dd data-testid="location">{currentLocationId}</dd>
      <dd data-testid="jump">{p1Keyboard.jump.join(",")}</dd>
    </dl>
  );
}

function renderOnServer(engine: GameEngine): string {
  return renderToString(
    <GameEngineProvider engine={engine}>
      <ControlsProvider>
        <SnapshotProbe engine={engine} />
      </ControlsProvider>
    </GameEngineProvider>
  );
}

describe("Given snapshot-backed providers rendered on the server", () => {
  let engine: GameEngine;

  beforeEach(() => {
    engine = new GameEngine();
    gameInputs.resetToDefaults();
  });

  afterEach(() => {
    engine.stop();
    gameInputs.resetToDefaults();
  });

  describe("When the tree is rendered to a string after an engine change and a rebind", () => {
    it("Then it does not throw and the markup shows the published snapshot values", () => {
      // Given
      engine.players[0].mana = 17;
      engine.notifyReact();
      gameInputs.setKeyboardBinding(PlayerId.Player1, "jump", ["KeyK"]);
      const revision = engine.getUiSnapshot().revision;

      // When
      const markup = renderOnServer(engine);

      // Then
      expect(markup).toContain(`<dd data-testid="revision">${revision}</dd>`);
      expect(markup).toContain('<dd data-testid="mana">17</dd>');
      expect(markup).toContain(`<dd data-testid="location">${engine.currentLocationId}</dd>`);
      expect(markup).toContain('<dd data-testid="jump">KeyK</dd>');
    });
  });

  describe("When the tree is rendered twice without a notification", () => {
    it("Then both renders read the same cached server snapshot", () => {
      // Given
      const first = renderOnServer(engine);

      // When
      const second = renderOnServer(engine);

      // Then
      expect(second).toBe(first);
      expect(engine.getUiSnapshot().revision).toBe(1);
    });
  });
});
