import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
} from "react";
import { Player, Enemy } from "@game/types";
import { LocationId, LocationDefinition, ALL_LOCATIONS } from "@game/locations";
import defaultGameEngine, { GameEngine } from "@game/loop/engine";
import { MissingContextProviderError } from "@lib/errors";
import type { DeepReadonly } from "@lib/deepReadonly";
import { BaseProviderProps } from "./IContext";
import { useEngineUiSnapshot } from "./hooks/useEngineUiSnapshot";
import { useSafeTimeout } from "./hooks/useSafeTimeout";

export interface GameEngineContextValue {
  engine: GameEngine;
  p1: Player | undefined;
  p2: Player | undefined;
  players: readonly Player[];
  enemies: readonly Enemy[];
  isVictory: boolean;
  isDefeat: boolean;
  /** A hero overlaps an interact portal: the HUD shows the prompt badge (VC-157). */
  interactPromptVisible: boolean;
  isPaused: boolean;
  isRunning: boolean;
  setPaused: (paused: boolean) => void;
  togglePause: (forceState?: boolean) => boolean;
  currentLocationId: LocationId;
  currentLocation: DeepReadonly<LocationDefinition>;
  availableLocations: LocationDefinition[];
  narration: string;
  subAnim: boolean;
  restart: () => void;
  /** Defeat restart: respawns at the mid-map checkpoint, or the map start (VC-157). */
  restartFromCheckpoint: () => void;
  loadLocation: (
    locationId: LocationId,
    targetSpawnPoint?: { x: number; y: number },
    preservePlayerStats?: boolean
  ) => void;
  advanceLocation: () => void;
  consumeQuickPotion: (playerIndex: number, slotIndex: number) => boolean;
  setPlayerCharacter: (
    playerIndex: number,
    characterId: "valen" | "aurelia"
  ) => boolean;
  swapCharacters: () => boolean;
  triggerNarration: (key: string) => void;
}

const GameEngineContext = createContext<GameEngineContextValue | null>(null);

export interface GameEngineProviderProps extends BaseProviderProps {
  engine?: GameEngine;
}

/**
 * Context provider bridging live GameEngine state snapshots and gameplay commands to React.
 */
export const GameEngineProvider: React.FC<GameEngineProviderProps> = ({
  children,
  engine = defaultGameEngine,
}) => {
  const snapshot = useEngineUiSnapshot(engine);
  // Narration "pop" animation flag: UI-only timing state, not engine state.
  const [subAnim, setSubAnim] = useState(false);
  const { setSafeTimeout } = useSafeTimeout();

  const setPaused = useCallback(
    (paused: boolean) => {
      engine.setPaused(paused);
    },
    [engine]
  );

  const togglePause = useCallback(
    (forceState?: boolean) => engine.togglePause(forceState),
    [engine]
  );

  const restart = useCallback(() => {
    engine.resetLevel(engine.currentLocationId, undefined, false);
  }, [engine]);

  const restartFromCheckpoint = useCallback(() => {
    engine.restartFromCheckpoint();
  }, [engine]);

  const loadLocation = useCallback(
    (
      locationId: LocationId,
      targetSpawnPoint?: { x: number; y: number },
      preservePlayerStats: boolean = true
    ) => {
      engine.loadLocation(locationId, targetSpawnPoint, preservePlayerStats);
    },
    [engine]
  );

  const advanceLocation = useCallback(() => {
    engine.advanceToNextLocation();
  }, [engine]);

  const consumeQuickPotion = useCallback(
    (playerIndex: number, slotIndex: number) =>
      engine.usePlayerPotion(playerIndex, slotIndex),
    [engine]
  );

  const setPlayerCharacter = useCallback(
    (playerIndex: number, characterId: "valen" | "aurelia") =>
      engine.setPlayerCharacter(playerIndex, characterId),
    [engine]
  );

  const swapCharacters = useCallback(
    () => engine.swapCharacters(),
    [engine]
  );

  const triggerNarration = useCallback(
    (key: string) => {
      engine.triggerNarration(key);
      setSubAnim(true);
      setSafeTimeout(() => setSubAnim(false), 450);
    },
    [engine, setSafeTimeout]
  );

  const value = useMemo<GameEngineContextValue>(
    () => ({
      engine,
      p1: snapshot.players[0],
      p2: snapshot.players[1],
      players: snapshot.players,
      enemies: snapshot.enemies,
      isVictory: snapshot.isVictory,
      isDefeat: snapshot.isDefeat,
      interactPromptVisible: snapshot.interactPromptVisible,
      isPaused: snapshot.isPaused,
      isRunning: snapshot.isRunning,
      setPaused,
      togglePause,
      currentLocationId: snapshot.currentLocationId,
      currentLocation: snapshot.currentLocation,
      availableLocations: ALL_LOCATIONS,
      narration: snapshot.narration,
      subAnim,
      restart,
      restartFromCheckpoint,
      loadLocation,
      advanceLocation,
      consumeQuickPotion,
      setPlayerCharacter,
      swapCharacters,
      triggerNarration,
    }),
    [
      snapshot,
      subAnim,
      engine,
      setPaused,
      togglePause,
      restart,
      restartFromCheckpoint,
      loadLocation,
      advanceLocation,
      consumeQuickPotion,
      setPlayerCharacter,
      swapCharacters,
      triggerNarration,
    ]
  );

  return (
    <GameEngineContext.Provider value={value}>
      {children}
    </GameEngineContext.Provider>
  );
};

/**
 * Hook providing access to live engine actors, location state, and gameplay commands.
 *
 * @throws {MissingContextProviderError} when used outside a GameEngineProvider.
 */
export function useGameEngine(): GameEngineContextValue {
  const context = useContext(GameEngineContext);
  if (!context) {
    throw new MissingContextProviderError(
      "useGameEngine",
      "GameEngineProvider"
    );
  }
  return context;
}
