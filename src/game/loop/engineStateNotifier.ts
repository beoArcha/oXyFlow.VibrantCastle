/**
 * Fans engine change notifications out to the UI listeners.
 *
 * Listeners run synchronously and a `useSyncExternalStore` subscriber reads the UI
 * snapshot inside its callback, so dispatching from a fixed step would clone and freeze
 * the snapshot on the simulation path. Notifications raised inside `runDeferred()` only
 * mark the state stale; `flush()` dispatches them once after the frame's fixed steps.
 * Notifications outside a deferred scope (UI actions, setters while paused) dispatch at once.
 */
export class EngineStateNotifier {
  private readonly listeners: Set<() => void> = new Set();
  private deferDepth = 0;
  private pending = false;

  constructor(
    private readonly onInvalidate: () => void,
    private readonly onListenerError: (err: unknown, listenerCount: number) => void
  ) {}

  public get hasPending(): boolean {
    return this.pending;
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public clear(): void {
    this.listeners.clear();
    this.pending = false;
  }

  public notify(): void {
    // Invalidate before any listener runs: listeners read the snapshot synchronously.
    this.onInvalidate();
    if (this.deferDepth > 0) {
      this.pending = true;
      return;
    }
    this.dispatch();
  }

  public runDeferred(action: () => void): void {
    this.deferDepth += 1;
    try {
      action();
    } finally {
      this.deferDepth -= 1;
    }
  }

  public flush(): void {
    if (!this.pending || this.deferDepth > 0) {
      return;
    }
    this.pending = false;
    this.dispatch();
  }

  private dispatch(): void {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        this.onListenerError(err, this.listeners.size);
      }
    });
  }
}
