import { describe, it, expect } from "bun:test";
import { ParallaxSystem } from "../ParallaxSystem";
import type { IParallaxFadeQueue } from "../ParallaxSystem";
import type { IParallaxRegistry } from "../types";
import type { ParallaxDrawableTexture } from "../../loading";
import type { ResolvedParallaxQuality } from "@game/types";

function makeQualityRegistry() {
  const listeners = new Set<(quality: ResolvedParallaxQuality) => void>();
  const registry: IParallaxRegistry = {
    resolve: () => undefined,
    getParallaxQuality: () => "high",
    subscribeQuality: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return { registry, listeners };
}

function makeReleaseQueue() {
  const listeners = new Set<(texture: ParallaxDrawableTexture) => void>();
  const queue: IParallaxFadeQueue = {
    getTexture: () => null,
    isManaged: () => false,
    getFadeAlpha: () => 1,
    subscribeRelease: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return { queue, listeners };
}

describe("ParallaxSystem.dispose", () => {
  it("removes its quality and release listeners", () => {
    // Arrange
    const quality = makeQualityRegistry();
    const release = makeReleaseQueue();
    const before = { quality: quality.listeners.size, release: release.listeners.size };
    const system = new ParallaxSystem({
      registry: quality.registry,
      loadQueue: release.queue,
    });
    expect(quality.listeners.size).toBe(before.quality + 1);
    expect(release.listeners.size).toBe(before.release + 1);

    // Act
    system.dispose();

    // Assert
    expect(quality.listeners.size).toBe(before.quality);
    expect(release.listeners.size).toBe(before.release);
  });

  it("stops reacting to quality changes after dispose", () => {
    // Arrange
    const quality = makeQualityRegistry();
    const release = makeReleaseQueue();
    const system = new ParallaxSystem({
      registry: quality.registry,
      loadQueue: release.queue,
      parallaxQuality: "high",
    });
    system.dispose();

    // Act
    for (const listener of [...quality.listeners]) listener("low");

    // Assert
    expect(system.getParallaxQuality()).toBe("high");
  });

  it("is idempotent", () => {
    // Arrange
    const quality = makeQualityRegistry();
    const release = makeReleaseQueue();
    const system = new ParallaxSystem({
      registry: quality.registry,
      loadQueue: release.queue,
    });
    system.dispose();

    // Act
    system.dispose();

    // Assert
    expect(quality.listeners.size).toBe(0);
    expect(release.listeners.size).toBe(0);
  });

  it("does not touch the registry or queue for a second instance sharing them", () => {
    // Arrange
    const quality = makeQualityRegistry();
    const release = makeReleaseQueue();
    const first = new ParallaxSystem({ registry: quality.registry, loadQueue: release.queue });
    const second = new ParallaxSystem({ registry: quality.registry, loadQueue: release.queue });

    // Act
    first.dispose();

    // Assert
    expect(quality.listeners.size).toBe(1);
    expect(release.listeners.size).toBe(1);
    second.dispose();
    expect(quality.listeners.size).toBe(0);
    expect(release.listeners.size).toBe(0);
  });
});
