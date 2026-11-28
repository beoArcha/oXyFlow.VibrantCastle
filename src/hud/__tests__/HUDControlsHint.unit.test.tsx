import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import React, { act } from "react";
import { setupDomEnvironment, cleanupDom, renderIntoDom, TestProviders } from "@test-utils";
import { PlayerId } from "@game/types";
import { resetKeyboardBindings, rebindKeyboardAction } from "@context";
import { HUDControlsHint } from "../HUDControlsHint";

describe("HUDControlsHint Component", () => {
  beforeEach(() => {
    setupDomEnvironment();
    resetKeyboardBindings(PlayerId.Player1);
  });

  afterEach(async () => {
    await cleanupDom();
    resetKeyboardBindings(PlayerId.Player1);
  });

  it("renders single player badge and default attack/dash key reminders", async () => {
    const { container, unmount } = await renderIntoDom(
      <TestProviders>
        <HUDControlsHint />
      </TestProviders>
    );

    // Polish translation in default TestProviders
    expect(container.textContent).toContain("Tryb 1P");
    expect(container.textContent).toContain("Cięcie Miecza");
    expect(container.textContent).toContain("[J]");
    expect(container.textContent).toContain("[L]");

    await unmount();
  });

  it("does not render a floating audio prompt; the header audio button is the only one (VC-194)", async () => {
    const { container, unmount } = await renderIntoDom(
      <TestProviders>
        <HUDControlsHint />
      </TestProviders>
    );

    expect(container.querySelector("button")).toBeNull();
    expect(container.textContent).not.toContain("Włącz Dźwięk");

    await unmount();
  });

  it("reactively updates key hints when action1 or action2 keys are rebound", async () => {
    const { container, unmount } = await renderIntoDom(
      <TestProviders>
        <HUDControlsHint />
      </TestProviders>
    );

    expect(container.textContent).toContain("[J]");

    await act(async () => {
      rebindKeyboardAction(PlayerId.Player1, "action1", "KeyX", "x");
    });

    expect(container.textContent).toContain("[X]");

    await unmount();
  });
});
