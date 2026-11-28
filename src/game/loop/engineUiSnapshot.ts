import type { Player, Enemy } from "../types";
import type { LocationId, LocationDefinition } from "../locations";
import { deepFreeze } from "@/lib/deepFreeze";

/**
 * Immutable copy of the engine state the React overlay reads.
 * Players and enemies are deep-frozen copies, so the simulation keeps mutating its own
 * objects while the UI holds a stable value it can compare by reference.
 */
export interface EngineUiSnapshot {
  /** Increases by one for every rebuilt snapshot. */
  readonly revision: number;
  readonly players: readonly Player[];
  readonly enemies: readonly Enemy[];
  readonly isVictory: boolean;
  readonly isDefeat: boolean;
  readonly interactPromptVisible: boolean;
  readonly isPaused: boolean;
  readonly isRunning: boolean;
  readonly currentLocationId: LocationId;
  /** Shared, read-only content definition: referenced, not copied. */
  readonly currentLocation: LocationDefinition;
  readonly narration: string;
}

/** The engine state a snapshot is copied from. */
export interface EngineUiSnapshotSource {
  readonly players: readonly Player[];
  readonly enemies: readonly Enemy[];
  readonly isVictory: boolean;
  readonly isDefeat: boolean;
  readonly isInteractPromptVisible: boolean;
  readonly isPaused: boolean;
  readonly isRunning: boolean;
  readonly currentLocationId: LocationId;
  readonly currentLocation: LocationDefinition;
  readonly currentNarrationText: string;
}

function copyFrozen<T>(items: readonly T[]): readonly T[] {
  return deepFreeze(items.map((item) => structuredClone(item)));
}

export function buildEngineUiSnapshot(source: EngineUiSnapshotSource, revision: number): EngineUiSnapshot {
  return Object.freeze({
    revision,
    players: copyFrozen(source.players),
    enemies: copyFrozen(source.enemies),
    isVictory: source.isVictory,
    isDefeat: source.isDefeat,
    interactPromptVisible: source.isInteractPromptVisible,
    isPaused: source.isPaused,
    isRunning: source.isRunning,
    currentLocationId: source.currentLocationId,
    currentLocation: source.currentLocation,
    narration: source.currentNarrationText,
  });
}

/**
 * Caches the UI snapshot between change notifications.
 * `invalidate()` only flips a flag, so a notification inside the fixed step costs nothing;
 * the copy is made on the next `read()`, at most once per notification, and never by the
 * simulation or render loop itself.
 */
export class EngineUiSnapshotStore {
  private snapshot: EngineUiSnapshot | null = null;
  private revision = 0;
  private stale = true;

  public invalidate(): void {
    this.stale = true;
  }

  public read(source: EngineUiSnapshotSource): EngineUiSnapshot {
    if (!this.stale && this.snapshot) {
      return this.snapshot;
    }
    this.revision += 1;
    this.snapshot = buildEngineUiSnapshot(source, this.revision);
    this.stale = false;
    return this.snapshot;
  }
}
