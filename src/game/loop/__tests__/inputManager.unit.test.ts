import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { GameInputEngine } from "../input";
import { PlayerId } from "@/game/types";

describe("GameInputEngine & Controller Mapping", () => {
  let inputEngine: GameInputEngine;
  let originalWindow: unknown;
  let originalNavigator: unknown;
  let hadWindow: boolean;
  let hadNavigator: boolean;
  let eventListeners: Record<string, ((e: Event) => void)[]>;
  type MockButton = { pressed: boolean; value: number };
  type MockGamepad = { connected: boolean; axes: number[]; buttons: MockButton[] };

  beforeEach(() => {
    eventListeners = {};

    // Mock window event system if not present or stub for tests
    hadWindow = Object.prototype.hasOwnProperty.call(globalThis, "window");
    hadNavigator = Object.prototype.hasOwnProperty.call(globalThis, "navigator");
    originalWindow = Reflect.get(globalThis, "window");
    originalNavigator = Reflect.get(globalThis, "navigator");

    const mockWindow = {
      addEventListener: (type: string, listener: (e: Event) => void) => {
        if (!eventListeners[type]) eventListeners[type] = [];
        eventListeners[type].push(listener);
      },
      removeEventListener: (type: string, listener: (e: Event) => void) => {
        if (eventListeners[type]) {
          eventListeners[type] = eventListeners[type].filter((l) => l !== listener);
        }
      },
    };

    Reflect.set(globalThis, "window", mockWindow);

    inputEngine = new GameInputEngine();
  });

  afterEach(() => {
    try {
      if (hadWindow) Reflect.set(globalThis, "window", originalWindow);
      else Reflect.deleteProperty(globalThis, "window");
      if (hadNavigator) Reflect.set(globalThis, "navigator", originalNavigator);
      else Reflect.deleteProperty(globalThis, "navigator");
    } finally {
      eventListeners = {};
    }
  });

  const emitKeyDown = (code: string, key: string): boolean => {
    let prevented = false;
    const event = Object.assign(new Event("keydown"), {
      code,
      key,
      preventDefault: () => {
        prevented = true;
      },
    });
    for (const listener of eventListeners["keydown"] ?? []) {
      listener(event);
    }
    return prevented;
  };

  const emitKeyUp = (code: string, key: string) => {
    const event = Object.assign(new Event("keyup"), { code, key });
    for (const listener of eventListeners["keyup"] ?? []) {
      listener(event);
    }
  };

  const emitBlur = () => {
    for (const listener of eventListeners["blur"] ?? []) {
      listener(new Event("blur"));
    }
  };

  describe("Keyboard Event Handling & Prevention", () => {
    it("registers keydown and releases on keyup", () => {
      emitKeyDown("KeyA", "a");
      let p1Inputs = inputEngine.getInputs(PlayerId.Player1);
      expect(p1Inputs.left).toBe(true);

      emitKeyUp("KeyA", "a");
      p1Inputs = inputEngine.getInputs(PlayerId.Player1);
      expect(p1Inputs.left).toBe(false);
    });

    it("clears all active keys on window blur or explicit clear()", () => {
      emitKeyDown("KeyA", "a");
      emitKeyDown("KeyD", "d");
      expect(inputEngine.getInputs(PlayerId.Player1).left).toBe(true);

      emitBlur();
      expect(inputEngine.getInputs(PlayerId.Player1).left).toBe(false);
      expect(inputEngine.getInputs(PlayerId.Player1).right).toBe(false);

      emitKeyDown("KeyA", "a");
      expect(inputEngine.getInputs(PlayerId.Player1).left).toBe(true);
      inputEngine.clear();
      expect(inputEngine.getInputs(PlayerId.Player1).left).toBe(false);
    });

    it("calls preventDefault for bound gaming navigation keys like Space and Arrow keys", () => {
      const preventedSpace = emitKeyDown("Space", " ");
      expect(preventedSpace).toBe(true);

      const preventedArrow = emitKeyDown("ArrowRight", "ArrowRight");
      expect(preventedArrow).toBe(true);
    });

    it("does not call preventDefault for non-override keys", () => {
      const prevented = emitKeyDown("KeyP", "p");
      expect(prevented).toBe(false);
    });
  });

  describe("Multiplayer Keyboard Separation", () => {
    it("distinguishes Player 1 (WASD) and Player 2 (Arrows / Numpad)", () => {
      // Player 1 moves right with 'd'
      emitKeyDown("KeyD", "d");
      // Player 2 moves left with ArrowLeft
      emitKeyDown("ArrowLeft", "ArrowLeft");

      const p1 = inputEngine.getInputs(PlayerId.Player1);
      const p2 = inputEngine.getInputs(PlayerId.Player2);

      expect(p1.right).toBe(true);
      expect(p1.left).toBe(false);

      expect(p2.left).toBe(true);
      expect(p2.right).toBe(false);
    });
  });

  describe("Custom Keybindings & Reset to Defaults", () => {
    it("allows remapping a key for Player 1", () => {
      // Remap jump to 'KeyX'
      inputEngine.setKeyboardBinding(PlayerId.Player1, "jump", ["KeyX"]);

      emitKeyDown("Space", " ");
      expect(inputEngine.getInputs(PlayerId.Player1).jump).toBe(false);

      emitKeyDown("KeyX", "x");
      expect(inputEngine.getInputs(PlayerId.Player1).jump).toBe(true);
    });

    it("resets keybindings for a specific player", () => {
      inputEngine.setKeyboardBinding(PlayerId.Player1, "jump", ["KeyX"]);
      inputEngine.resetToDefaults(PlayerId.Player1);

      const bindings = inputEngine.getKeyboardBindings(PlayerId.Player1);
      expect(bindings.jump).toContain("Space");
    });

    it("resets all keybindings to defaults", () => {
      inputEngine.setKeyboardBinding(PlayerId.Player1, "jump", ["KeyX"]);
      inputEngine.setKeyboardBinding(PlayerId.Player2, "jump", ["KeyZ"]);

      inputEngine.resetToDefaults();

      expect(inputEngine.getKeyboardBindings(PlayerId.Player1).jump).toContain("Space");
    });
  });

  describe("Gamepad Connection & Event Listeners", () => {
    it("notifies listeners when gamepad connects and disconnects", () => {
      const listenerState: {
        connectionState: boolean | null;
        padInfo: { id: string; buttonsCount: number } | null;
      } = {
        connectionState: null,
        padInfo: null,
      };

      const unsubscribe = inputEngine.onGamepadChange((connected, pad) => {
        listenerState.connectionState = connected;
        listenerState.padInfo = pad;
      });

      const mockGamepadEvent = Object.assign(new Event("gamepadconnected"), {
        gamepad: {
          index: 0,
          id: "Xbox 360 Controller (XInput STANDARD GAMEPAD)",
          buttons: new Array(16).fill({ pressed: false, value: 0 }),
          axes: [0, 0, 0, 0],
        },
      });

      for (const listener of eventListeners["gamepadconnected"] ?? []) {
        listener(mockGamepadEvent);
      }
      expect(listenerState.connectionState).toBe(true);
      expect(listenerState.padInfo?.id).toContain("Xbox 360");
      expect(listenerState.padInfo?.buttonsCount).toBe(16);

      for (const listener of eventListeners["gamepaddisconnected"] ?? []) {
        listener(mockGamepadEvent);
      }
      expect(listenerState.connectionState).toBe(false);

      unsubscribe();
    });
  });

  describe("Gamepad Input Processing & Deadzones", () => {
    const setupMockGamepads = (gamepads: Array<MockGamepad | null>) => {
      Reflect.set(globalThis, "navigator", {
        getGamepads: () => gamepads,
      });
    };

    it("returns empty input map when no gamepad is connected", () => {
      setupMockGamepads([]);
      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs).toEqual({});
    });

    it("ignores stick inputs within the deadzone threshold", () => {
      const mockPad = {
        connected: true,
        axes: [0.15, -0.2], // below deadzone threshold 0.25
        buttons: new Array(16).fill({ pressed: false, value: 0 }),
      };
      setupMockGamepads([mockPad]);

      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs.right).toBe(false);
      expect(padInputs.up).toBe(false);
    });

    it("registers analogue stick deflection beyond deadzone", () => {
      const mockPad = {
        connected: true,
        axes: [0.8, -0.6], // Stick pointing Right and Up
        buttons: new Array(16).fill({ pressed: false, value: 0 }),
      };
      setupMockGamepads([mockPad]);

      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs.right).toBe(true);
      expect(padInputs.up).toBe(true);
      expect(padInputs.left).toBe(false);
      expect(padInputs.down).toBe(false);
    });

    it("registers D-Pad directional buttons", () => {
      const buttons = new Array(16).fill({ pressed: false, value: 0 });
      buttons[14] = { pressed: true, value: 1.0 }; // D-Pad Left
      buttons[13] = { pressed: true, value: 1.0 }; // D-Pad Down

      const mockPad = {
        connected: true,
        axes: [0, 0],
        buttons,
      };
      setupMockGamepads([mockPad]);

      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs.left).toBe(true);
      expect(padInputs.down).toBe(true);
    });

    it("reads D-Pad as released on a pad that exposes fewer buttons than the D-Pad indices", () => {
      const buttons = [
        { pressed: true, value: 1.0 },
        { pressed: false, value: 0 },
        { pressed: false, value: 0 },
      ];
      setupMockGamepads([{ connected: true, axes: [0, 0], buttons }]);

      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs.left).toBe(false);
      expect(padInputs.right).toBe(false);
      expect(padInputs.up).toBe(false);
      expect(padInputs.down).toBe(false);
      expect(padInputs.jump).toBe(true);
    });

    it("reads a negative button binding as released instead of throwing", () => {
      const buttons = [{ pressed: true, value: 1.0 }];
      setupMockGamepads([{ connected: true, axes: [0, 0], buttons }]);
      inputEngine.setGamepadBinding(PlayerId.Player1, "jump", -1);

      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs.jump).toBe(false);
    });

    it("registers button presses and analog trigger values (> 0.4)", () => {
      const buttons = new Array(16).fill({ pressed: false, value: 0 });
      // Jump button (A / Cross, button 0)
      buttons[0] = { pressed: true, value: 1.0 };
      // Action button (X / Square, button 2) pressed via trigger value
      buttons[2] = { pressed: false, value: 0.85 };

      const mockPad = {
        connected: true,
        axes: [0, 0],
        buttons,
      };
      setupMockGamepads([mockPad]);

      const padInputs = inputEngine.getGamepadInputs(PlayerId.Player1);
      expect(padInputs.jump).toBe(true);
      expect(padInputs.action1).toBe(true);
    });

    it("maps gamepad 0 to Player 1 and gamepad 1 to Player 2", () => {
      const pad1Buttons = new Array(16).fill({ pressed: false, value: 0 });
      pad1Buttons[0] = { pressed: true, value: 1.0 }; // P1 jump

      const pad2Buttons = new Array(16).fill({ pressed: false, value: 0 });
      pad2Buttons[0] = { pressed: false, value: 0 }; // P2 not jumping

      setupMockGamepads([
        { connected: true, axes: [0, 0], buttons: pad1Buttons },
        { connected: true, axes: [0, 0], buttons: pad2Buttons },
      ]);

      const p1 = inputEngine.getInputs(PlayerId.Player1);
      const p2 = inputEngine.getInputs(PlayerId.Player2);

      expect(p1.jump).toBe(true);
      expect(p2.jump).toBe(false);
    });

    it("supports custom gamepad button bindings", () => {
      inputEngine.setGamepadBinding(PlayerId.Player1, "jump", 5); // RB / R1
      const bindings = inputEngine.getGamepadBindings(PlayerId.Player1);
      expect(bindings.jump).toBe(5);
    });
  });

  describe("Combined Inputs (Keyboard + Gamepad)", () => {
    it("unifies active keyboard and gamepad inputs simultaneously", () => {
      // Keyboard input: right
      emitKeyDown("KeyD", "d");

      // Gamepad input: jump
      const buttons = new Array(16).fill({ pressed: false, value: 0 });
      buttons[0] = { pressed: true, value: 1.0 };
      Reflect.set(globalThis, "navigator", {
        getGamepads: () => [{ connected: true, axes: [0, 0], buttons }],
      });

      const combined = inputEngine.getInputs(PlayerId.Player1);
      expect(combined.right).toBe(true);
      expect(combined.jump).toBe(true);
      expect(combined.left).toBe(false);
    });
  });

  describe("Menu Input Capture", () => {
    it("should suppress gameplay actions while menu capture is enabled and restore them when disabled", () => {
      // Arrange
      emitKeyDown("Space", " ");
      emitKeyDown("KeyJ", "j");
      emitKeyDown("KeyU", "u");
      emitKeyDown("Digit1", "1");
      const buttons = new Array(16).fill({ pressed: false, value: 0 });
      buttons[0] = { pressed: true, value: 1.0 };
      buttons[2] = { pressed: true, value: 1.0 };
      buttons[4] = { pressed: true, value: 1.0 };
      Reflect.set(globalThis, "navigator", {
        getGamepads: () => [{ connected: true, axes: [0, 0], buttons }],
      });

      // Act
      inputEngine.setMenuCapture(true);
      const captured = inputEngine.getInputs(PlayerId.Player1);
      const capturedPad = inputEngine.getGamepadInputs(PlayerId.Player1);
      inputEngine.setMenuCapture(false);
      const restored = inputEngine.getInputs(PlayerId.Player1);

      // Assert
      expect(captured.jump).toBe(false);
      expect(captured.action1).toBe(false);
      expect(captured.magic1).toBe(false);
      expect(captured.potion1).toBe(false);
      expect(capturedPad).toEqual({});
      expect(restored.jump).toBe(true);
      expect(restored.action1).toBe(true);
      expect(restored.magic1).toBe(true);
      expect(restored.potion1).toBe(true);
    });
  });
});
