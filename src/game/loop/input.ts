import { InputMap, PlayerId, GamepadBindingMap } from "../types";
import { isValidIndex } from "../utils/isValidIndex";
import defaultControlsJson from "@data/defaults/defaultControls.json";
import { deepFreeze } from "@/lib/deepFreeze";

export interface ConnectedGamepadInfo {
  index: number;
  id: string;
  buttonsCount: number;
  axesCount: number;
}

/**
 * Frozen copy of both players' keyboard and gamepad bindings.
 * The same object is returned until a binding changes.
 */
export interface InputBindingsSnapshot {
  /** Increases by one for every rebuilt snapshot. */
  readonly revision: number;
  readonly keyboard: Readonly<Record<PlayerId, KeyboardBindingsView>>;
  readonly gamepad: Readonly<Record<PlayerId, GamepadBindingsView>>;
}

/** Read-only view of one player's keyboard bindings; the arrays are frozen. */
export type KeyboardBindingsView = Readonly<Record<keyof InputMap, readonly string[]>>;
/** Read-only view of one player's gamepad bindings. */
export type GamepadBindingsView = Readonly<GamepadBindingMap>;

/**
 * Handles keyboard and Gamepad (Controller) inputs for players on single-screen multiplayer.
 * Ensures zero-conflict ergonomic defaults loaded from JSON configuration.
 */
/** D-pad and face buttons are optional on some pads; an index past the end reads as released. */
function isButtonPressedAt(buttons: ReadonlyArray<GamepadButton>, index: number): boolean {
  return isValidIndex(index, buttons.length) && buttons[index].pressed;
}

export class GameInputEngine {
  private activeKeys: Set<string> = new Set();
  private gamepadListeners: ((connected: boolean, pad: ConnectedGamepadInfo) => void)[] = [];
  private bindingsListeners: (() => void)[] = [];
  private bindingsSnapshot: InputBindingsSnapshot | null = null;
  private bindingsRevision = 0;

  // Ergonomic separated keyboard bindings loaded from JSON
  private defaultKeyboardBindings: Record<PlayerId, Record<keyof InputMap, string[]>> = {
    [PlayerId.Player1]: defaultControlsJson.keyboard.player1 as unknown as Record<keyof InputMap, string[]>,
    [PlayerId.Player2]: defaultControlsJson.keyboard.player2 as unknown as Record<keyof InputMap, string[]>,
  };

  private keyboardBindings: Record<PlayerId, Record<keyof InputMap, string[]>>;

  // Default Gamepad mappings for Xbox / PlayStation / Generic controllers loaded from JSON
  private defaultGamepadBindings: Record<PlayerId, GamepadBindingMap> = {
    [PlayerId.Player1]: defaultControlsJson.gamepad.player1 as unknown as GamepadBindingMap,
    [PlayerId.Player2]: defaultControlsJson.gamepad.player2 as unknown as GamepadBindingMap,
  };

  private gamepadBindings: Record<PlayerId, GamepadBindingMap>;
  private stickDeadzone: number = defaultControlsJson.stickDeadzone || 0.25;
  private menuCapture: boolean = false;

  constructor() {
    this.keyboardBindings = JSON.parse(JSON.stringify(this.defaultKeyboardBindings));
    this.gamepadBindings = JSON.parse(JSON.stringify(this.defaultGamepadBindings));
    this.setupListeners();
  }

  private setupListeners() {
    if (typeof window === "undefined") return;

    window.addEventListener("keydown", (e: KeyboardEvent) => {
      // Dynamic prevent-default for game control keys
      const isBoundKey = Object.values(this.keyboardBindings).some(pBindings => 
        Object.values(pBindings).some(keys => keys.includes(e.code) || keys.includes(e.key) || keys.includes(e.key.toLowerCase()))
      );

      if (isBoundKey) {
        const preventOverrideList = [
          " ", "Space", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Tab"
        ];
        if (preventOverrideList.includes(e.key) || preventOverrideList.includes(e.code)) {
          e.preventDefault();
        }
      }

      this.activeKeys.add(e.code);
      this.activeKeys.add(e.key);
      this.activeKeys.add(e.key.toLowerCase());
    });

    window.addEventListener("keyup", (e: KeyboardEvent) => {
      this.activeKeys.delete(e.code);
      this.activeKeys.delete(e.key);
      this.activeKeys.delete(e.key.toLowerCase());
    });

    window.addEventListener("blur", () => {
      this.activeKeys.clear();
    });

    window.addEventListener("gamepadconnected", (e: GamepadEvent) => {
      const info: ConnectedGamepadInfo = {
        index: e.gamepad.index,
        id: e.gamepad.id,
        buttonsCount: e.gamepad.buttons.length,
        axesCount: e.gamepad.axes.length
      };
      this.notifyGamepadListeners(true, info);
    });

    window.addEventListener("gamepaddisconnected", (e: GamepadEvent) => {
      const info: ConnectedGamepadInfo = {
        index: e.gamepad.index,
        id: e.gamepad.id,
        buttonsCount: e.gamepad.buttons.length,
        axesCount: e.gamepad.axes.length
      };
      this.notifyGamepadListeners(false, info);
    });
  }

  public onGamepadChange(listener: (connected: boolean, pad: ConnectedGamepadInfo) => void) {
    this.gamepadListeners.push(listener);
    return () => {
      this.gamepadListeners = this.gamepadListeners.filter(l => l !== listener);
    };
  }

  public notifyGamepadListeners(connected: boolean, pad: ConnectedGamepadInfo) {
    this.gamepadListeners.forEach(l => l(connected, pad));
  }

  public onBindingsChange(listener: () => void): () => void {
    this.bindingsListeners.push(listener);
    return () => {
      this.bindingsListeners = this.bindingsListeners.filter(l => l !== listener);
    };
  }

  private notifyBindingsListeners() {
    // Drop the cached snapshot before the listeners run: they read it synchronously.
    this.bindingsSnapshot = null;
    this.bindingsListeners.forEach(l => l());
  }

  /** Suitable as a `useSyncExternalStore` getSnapshot together with `onBindingsChange`. */
  public getBindingsSnapshot(): InputBindingsSnapshot {
    if (!this.bindingsSnapshot) {
      this.bindingsRevision += 1;
      this.bindingsSnapshot = deepFreeze({
        revision: this.bindingsRevision,
        keyboard: structuredClone(this.keyboardBindings),
        gamepad: structuredClone(this.gamepadBindings),
      });
    }
    return this.bindingsSnapshot;
  }

  public getConnectedGamepads(): Gamepad[] {
    if (typeof navigator !== "undefined" && navigator.getGamepads) {
      return Array.from(navigator.getGamepads()).filter((g): g is Gamepad => g !== null && g.connected);
    }
    return [];
  }

  public clear() {
    this.activeKeys.clear();
  }

  /** Returns the frozen snapshot entry, never the live map, so callers cannot change bindings unnotified. */
  public getKeyboardBindings(playerId: PlayerId): KeyboardBindingsView {
    return this.getBindingsSnapshot().keyboard[playerId];
  }

  public setKeyboardBinding(playerId: PlayerId, action: keyof InputMap, keys: string[]) {
    this.keyboardBindings[playerId] = {
      ...this.keyboardBindings[playerId],
      // Copy: the caller keeps its array, and a later write to it must not bypass the notification.
      [action]: [...keys],
    };
    this.notifyBindingsListeners();
  }

  public getGamepadBindings(playerId: PlayerId): GamepadBindingsView {
    return this.getBindingsSnapshot().gamepad[playerId];
  }

  public setGamepadBinding(playerId: PlayerId, action: keyof GamepadBindingMap, buttonIndex: number) {
    this.gamepadBindings[playerId] = {
      ...this.gamepadBindings[playerId],
      [action]: buttonIndex,
    };
    this.notifyBindingsListeners();
  }

  public resetToDefaults(playerId?: PlayerId) {
    if (playerId) {
      this.keyboardBindings[playerId] = JSON.parse(JSON.stringify(this.defaultKeyboardBindings[playerId]));
      this.gamepadBindings[playerId] = JSON.parse(JSON.stringify(this.defaultGamepadBindings[playerId]));
    } else {
      this.keyboardBindings = JSON.parse(JSON.stringify(this.defaultKeyboardBindings));
      this.gamepadBindings = JSON.parse(JSON.stringify(this.defaultGamepadBindings));
    }
    this.notifyBindingsListeners();
  }

  public setMenuCapture(captured: boolean): void {
    this.menuCapture = captured;
  }

  public isMenuCaptured(): boolean {
    return this.menuCapture;
  }

  /**
   * Reads raw gamepad state for given player.
   * Player 1 matches Gamepad index 0, Player 2 matches Gamepad index 1 (if available).
   */
  public getGamepadInputs(id: PlayerId): Partial<InputMap> {
    if (this.menuCapture) {
      return {};
    }
    const gamepads = this.getConnectedGamepads();
    const padIndex = id === PlayerId.Player1 ? 0 : 1;
    const pad: Gamepad | undefined = isValidIndex(padIndex, gamepads.length) ? gamepads[padIndex] : undefined;

    if (!pad) {
      return {};
    }

    const gMap = this.gamepadBindings[id];
    const axes = pad.axes;
    const buttons = pad.buttons;

    const isPressed = (btnIdx: number | undefined) => {
      if (btnIdx === undefined || !isValidIndex(btnIdx, buttons.length)) return false;
      return buttons[btnIdx].pressed || buttons[btnIdx].value > 0.4;
    };

    // Stick and D-Pad direction checks
    const stickX = axes.length > 0 ? axes[0] : 0;
    const stickY = axes.length > 1 ? axes[1] : 0;

    const dpadUp = isButtonPressedAt(buttons, 12);
    const dpadDown = isButtonPressedAt(buttons, 13);
    const dpadLeft = isButtonPressedAt(buttons, 14);
    const dpadRight = isButtonPressedAt(buttons, 15);

    return {
      left: stickX < -this.stickDeadzone || dpadLeft,
      right: stickX > this.stickDeadzone || dpadRight,
      up: stickY < -this.stickDeadzone || dpadUp,
      down: stickY > this.stickDeadzone || dpadDown,
      jump: isPressed(gMap.jump),
      action1: isPressed(gMap.action1),
      action2: isPressed(gMap.action2),
      magic1: isPressed(gMap.magic1),
      magic2: isPressed(gMap.magic2),
      potion1: isPressed(gMap.potion1),
      potion2: isPressed(gMap.potion2),
      potion3: isPressed(gMap.potion3)
    };
  }

  /**
   * Combines Keyboard + Gamepad inputs for seamless play.
   */
  public getInputs(id: PlayerId): InputMap {
    if (this.menuCapture) {
      return {
        left: false,
        right: false,
        up: false,
        down: false,
        jump: false,
        action1: false,
        action2: false,
        magic1: false,
        magic2: false,
        potion1: false,
        potion2: false,
        potion3: false,
      };
    }

    const kb = this.keyboardBindings[id];
    const pad = this.getGamepadInputs(id);

    return {
      left: kb.left.some(k => this.activeKeys.has(k)) || !!pad.left,
      right: kb.right.some(k => this.activeKeys.has(k)) || !!pad.right,
      up: kb.up.some(k => this.activeKeys.has(k)) || !!pad.up,
      down: kb.down.some(k => this.activeKeys.has(k)) || !!pad.down,
      jump: kb.jump.some(k => this.activeKeys.has(k)) || !!pad.jump,
      action1: kb.action1.some(k => this.activeKeys.has(k)) || !!pad.action1,
      action2: kb.action2.some(k => this.activeKeys.has(k)) || !!pad.action2,
      magic1: kb.magic1.some(k => this.activeKeys.has(k)) || !!pad.magic1,
      magic2: kb.magic2.some(k => this.activeKeys.has(k)) || !!pad.magic2,
      potion1: kb.potion1.some(k => this.activeKeys.has(k)) || !!pad.potion1,
      potion2: kb.potion2.some(k => this.activeKeys.has(k)) || !!pad.potion2,
      potion3: kb.potion3.some(k => this.activeKeys.has(k)) || !!pad.potion3
    };
  }
}

export const gameInputs = new GameInputEngine();
export default gameInputs;
