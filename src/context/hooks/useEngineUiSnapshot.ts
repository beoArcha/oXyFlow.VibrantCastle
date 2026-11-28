import { useCallback, useSyncExternalStore } from "react";
import defaultGameEngine, { GameEngine, type EngineUiSnapshot } from "@game/loop/engine";

/**
 * Reads the engine's immutable UI snapshot. The component re-renders only when the
 * engine notifies a change, and memos keyed on the snapshot recompute exactly then.
 */
export function useEngineUiSnapshot(engine: GameEngine = defaultGameEngine): EngineUiSnapshot {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const unsubscribe = engine.registerStateListener(onStoreChange);
      return () => {
        unsubscribe();
      };
    },
    [engine]
  );
  const getSnapshot = useCallback(() => engine.getUiSnapshot(), [engine]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export default useEngineUiSnapshot;
