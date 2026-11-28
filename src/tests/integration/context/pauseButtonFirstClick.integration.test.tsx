import { describe, it, expect, beforeEach, afterEach, spyOn } from "bun:test";
import React, { act } from "react";
import { renderIntoDom, cleanupDom } from "@test-utils/domTestUtils";
import { GameEngine } from "@game/loop/engine";
import { gameAudio } from "@game/engine/audioEngine";
import { I18nProvider, useI18n } from "@context/I18nContext";
import { GameProvider, useGameSession } from "@context/GameContext";
import { GameLayout } from "@game-menu/layout/GameLayout";
import { useModalCoordinator } from "@game-menu/menu/hooks/useModalCoordinator";

const PauseHeaderHarness: React.FC = () => {
  const { t } = useI18n();
  const { isPaused, isAudioInitialized, initializeAudio, setPaused, togglePause } =
    useGameSession();
  const coordinator = useModalCoordinator({ setPaused, togglePause });

  return (
    <GameLayout.Root onInteract={initializeAudio}>
      <GameLayout.Header>
        <GameLayout.Actions>
          <GameLayout.HotkeyHint
            id="top-pause-btn"
            hotkey="P"
            label={isPaused ? t("resume") : t("pause")}
            ariaPressed={isPaused}
            active={isPaused}
            onClick={coordinator.togglePause}
          />
          {!isAudioInitialized && (
            <GameLayout.HotkeyHint
              id="top-audio-btn"
              label={t("headerAudioShort")}
              onClick={initializeAudio}
            />
          )}
        </GameLayout.Actions>
      </GameLayout.Header>
    </GameLayout.Root>
  );
};

describe("Given a freshly loaded game header with uninitialized audio", () => {
  let engine: GameEngine;
  let audioInitSpy: ReturnType<typeof spyOn> | undefined;

  beforeEach(async () => {
    await cleanupDom();
    engine = new GameEngine();
    audioInitSpy = spyOn(gameAudio, "init").mockImplementation(() => {});
  });

  afterEach(async () => {
    engine.stop();
    audioInitSpy?.mockRestore();
    await cleanupDom();
  });

  describe("When pointerdown fires on the header pause button before click completes", () => {
    it("Then it keeps the audio prompt mounted until click completes", async () => {
      // Given
      const { container, unmount } = await renderIntoDom(
        <I18nProvider>
          <GameProvider engine={engine}>
            <PauseHeaderHarness />
          </GameProvider>
        </I18nProvider>
      );
      const pauseBtn = container.querySelector("#top-pause-btn");
      expect(pauseBtn).not.toBeNull();
      expect(container.querySelector("#top-audio-btn")).not.toBeNull();

      // When
      await act(async () => {
        pauseBtn!.dispatchEvent(new Event("pointerdown", { bubbles: true }));
      });

      // Then
      expect(container.querySelector("#top-audio-btn")).not.toBeNull();
      expect(engine.isPaused).toBe(false);

      await unmount();
    });
  });

  describe("When the header pause button is clicked once and then clicked again", () => {
    it("Then the first click pauses the engine and initializes audio, and the second click resumes", async () => {
      // Given
      const { container, click, unmount } = await renderIntoDom(
        <I18nProvider>
          <GameProvider engine={engine}>
            <PauseHeaderHarness />
          </GameProvider>
        </I18nProvider>
      );
      const pauseBtn = container.querySelector("#top-pause-btn")!;

      // When
      await click(pauseBtn);

      // Then
      expect(engine.isPaused).toBe(true);
      expect(pauseBtn.getAttribute("aria-pressed")).toBe("true");
      expect(container.querySelector("#top-audio-btn")).toBeNull();

      // When
      await click(pauseBtn);

      // Then
      expect(engine.isPaused).toBe(false);
      expect(pauseBtn.getAttribute("aria-pressed")).toBe("false");

      await unmount();
    });
  });
});
