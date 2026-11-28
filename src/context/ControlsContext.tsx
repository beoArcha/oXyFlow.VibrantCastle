import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import { InputMap, PlayerId, GamepadBindingMap } from "@game/types";
import {
  gameInputs,
  ConnectedGamepadInfo,
  type InputBindingsSnapshot,
  type KeyboardBindingsView,
  type GamepadBindingsView,
} from "@game/loop/input";
import { MissingContextProviderError } from "@lib/errors";
import { BaseProviderProps } from "./IContext";
import { isRebindCancelKey, isReservedSystemKey } from "./controls/reservedKeys";

export {
  RESERVED_REBIND_KEYS,
  isReservedSystemKey,
  isRebindCancelKey,
} from "./controls/reservedKeys";

/**
 * Standalone helper to rebind a keyboard action for a player.
 */
export function rebindKeyboardAction(
  playerId: PlayerId,
  action: keyof InputMap,
  code: string,
  key?: string
): boolean {
  const keyValue = key ?? "";
  if (isRebindCancelKey(code, keyValue) || isReservedSystemKey(code, keyValue)) {
    return false;
  }

  const keys: string[] = [code];
  if (key && key !== code) {
    keys.push(key);
    const lower = key.toLowerCase();
    if (lower !== key && !keys.includes(lower)) {
      keys.push(lower);
    }
  }
  gameInputs.setKeyboardBinding(playerId, action, keys);
  return true;
}

/**
 * Standalone helper to reset keyboard (and gamepad) bindings to defaults.
 */
export function resetKeyboardBindings(playerId?: PlayerId): void {
  gameInputs.resetToDefaults(playerId);
}

/**
 * Standalone helper to rebind a gamepad button for a player.
 */
export function rebindGamepadAction(
  playerId: PlayerId,
  action: keyof GamepadBindingMap,
  buttonIndex: number
): void {
  gameInputs.setGamepadBinding(playerId, action, buttonIndex);
}

/**
 * Standalone helper to reset gamepad bindings to defaults.
 */
export function resetGamepadBindings(playerId?: PlayerId): void {
  gameInputs.resetToDefaults(playerId);
}

function subscribeToBindings(onStoreChange: () => void): () => void {
  return gameInputs.onBindingsChange(onStoreChange);
}

function readBindingsSnapshot(): InputBindingsSnapshot {
  return gameInputs.getBindingsSnapshot();
}

function readConnectedGamepads(): ConnectedGamepadInfo[] {
  return gameInputs.getConnectedGamepads().map((pad) => ({
    index: pad.index,
    id: pad.id,
    buttonsCount: pad.buttons.length,
    axesCount: pad.axes.length,
  }));
}

export interface ControlsContextValue {
  p1Keyboard: KeyboardBindingsView;
  p2Keyboard: KeyboardBindingsView;
  p1Gamepad: GamepadBindingsView;
  p2Gamepad: GamepadBindingsView;
  connectedGamepads: ConnectedGamepadInfo[];
  getKeyboardBindings: (playerId: PlayerId) => KeyboardBindingsView;
  getGamepadBindings: (playerId: PlayerId) => GamepadBindingsView;
  setKeyboardBinding: (
    playerId: PlayerId,
    action: keyof InputMap,
    keys: string[]
  ) => void;
  setGamepadBinding: (
    playerId: PlayerId,
    action: keyof GamepadBindingMap,
    buttonIndex: number
  ) => void;
  rebindKeyboard: (
    playerId: PlayerId,
    action: keyof InputMap,
    code: string,
    key?: string
  ) => boolean;
  rebindGamepad: (
    playerId: PlayerId,
    action: keyof GamepadBindingMap,
    buttonIndex: number
  ) => void;
  resetBindings: (playerId?: PlayerId) => void;
  resetControlsToDefaults: (playerId?: PlayerId) => void;
  setMenuCapture: (captured: boolean) => void;
}

const ControlsContext = createContext<ControlsContextValue | null>(null);

export type ControlsProviderProps = BaseProviderProps;

/**
 * Context provider managing live keyboard/gamepad bindings and connected controllers.
 */
export const ControlsProvider: React.FC<ControlsProviderProps> = ({
  children,
}) => {
  const bindings = useSyncExternalStore(subscribeToBindings, readBindingsSnapshot, readBindingsSnapshot);
  const [connectedGamepads, setConnectedGamepads] = useState<
    ConnectedGamepadInfo[]
  >(() => readConnectedGamepads());

  useEffect(() => {
    const unsubGamepad = gameInputs.onGamepadChange((connected, pad) => {
      setConnectedGamepads((prev) => {
        const filtered = prev.filter((p) => p.index !== pad.index);
        return connected ? [...filtered, pad] : filtered;
      });
    });

    return unsubGamepad;
  }, []);

  const getKeyboardBindings = useCallback(
    (playerId: PlayerId) => bindings.keyboard[playerId],
    [bindings]
  );

  const getGamepadBindings = useCallback(
    (playerId: PlayerId) => bindings.gamepad[playerId],
    [bindings]
  );

  const setKeyboardBinding = useCallback(
    (playerId: PlayerId, action: keyof InputMap, keys: string[]) => {
      gameInputs.setKeyboardBinding(playerId, action, keys);
    },
    []
  );

  const setGamepadBinding = useCallback(
    (
      playerId: PlayerId,
      action: keyof GamepadBindingMap,
      buttonIndex: number
    ) => {
      gameInputs.setGamepadBinding(playerId, action, buttonIndex);
    },
    []
  );

  const rebindKeyboard = useCallback(
    (
      playerId: PlayerId,
      action: keyof InputMap,
      code: string,
      key?: string
    ) => rebindKeyboardAction(playerId, action, code, key),
    []
  );

  const rebindGamepad = useCallback(
    (
      playerId: PlayerId,
      action: keyof GamepadBindingMap,
      buttonIndex: number
    ) => {
      rebindGamepadAction(playerId, action, buttonIndex);
    },
    []
  );

  const resetBindings = useCallback((playerId?: PlayerId) => {
    gameInputs.resetToDefaults(playerId);
  }, []);

  const setMenuCapture = useCallback((captured: boolean) => {
    gameInputs.setMenuCapture(captured);
  }, []);

  const value = useMemo<ControlsContextValue>(
    () => ({
      p1Keyboard: bindings.keyboard[PlayerId.Player1],
      p2Keyboard: bindings.keyboard[PlayerId.Player2],
      p1Gamepad: bindings.gamepad[PlayerId.Player1],
      p2Gamepad: bindings.gamepad[PlayerId.Player2],
      connectedGamepads,
      getKeyboardBindings,
      getGamepadBindings,
      setKeyboardBinding,
      setGamepadBinding,
      rebindKeyboard,
      rebindGamepad,
      resetBindings,
      resetControlsToDefaults: resetBindings,
      setMenuCapture,
    }),
    [
      bindings,
      connectedGamepads,
      getKeyboardBindings,
      getGamepadBindings,
      setKeyboardBinding,
      setGamepadBinding,
      rebindKeyboard,
      rebindGamepad,
      resetBindings,
      setMenuCapture,
    ]
  );

  return (
    <ControlsContext.Provider value={value}>
      {children}
    </ControlsContext.Provider>
  );
};

/**
 * Hook providing access to keyboard/gamepad bindings and controller status.
 *
 * @throws {MissingContextProviderError} when used outside a ControlsProvider.
 */
export function useControls(): ControlsContextValue {
  const context = useContext(ControlsContext);
  if (!context) {
    throw new MissingContextProviderError("useControls", "ControlsProvider");
  }
  return context;
}
