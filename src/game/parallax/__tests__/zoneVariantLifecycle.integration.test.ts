import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { LocationAssetLifecycle } from "@game/locations/locationAssetLifecycle";
import type { LocationDefinition, LocationId } from "@game/locations/types";
import { createMockContext2D } from "@test-utils";
import { ParallaxLoadQueue, type IParallaxTextureDecoder, type ParallaxDrawableTexture } from "../loading";
import { ParallaxRegistry, type ParallaxDiscoveryData } from "../registry";
import { ParallaxSystem } from "../render";

const COURTYARD = "courtyard" as LocationId;
const FAR_AWAY = "far_away" as LocationId;
const BOSS_VARIANT_KEY = "courtyard:var_d@boss";
const BOSS_HIGH_CACHE_KEY = `${BOSS_VARIANT_KEY}#high`;
const BOSS_MID_CACHE_KEY = `${BOSS_VARIANT_KEY}#mid`;
const BOSS_HIGH_URL = "courtyard_var_d_zone_boss_high.png";
const BOSS_MID_URL = "courtyard_var_d_zone_boss_hi16bit.png";

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function makeDiscovery(): ParallaxDiscoveryData {
  return {
    metas: {
      "/src/assets/parallax/courtyard/courtyard_parallax_meta.json": {
        worldId: "courtyard",
        placeholder: { top: "#2c1e33", bottom: "#d97706", silhouette: "#93595a" },
        layers: {
          far: { band: "far", opaque: true, depth: 0.08, speed: [0.04, 0.02] },
          var_d: { band: "close", depth: 0.86, speed: [0.78, 0.24], zones: { boss: {} } },
        },
        generated: {},
      },
    },
    images: {
      "/src/assets/parallax/courtyard/courtyard_far_high.png": "courtyard_far_high.png",
      "/src/assets/parallax/courtyard/courtyard_var_d_high.png": "courtyard_var_d_high.png",
      "/src/assets/parallax/courtyard/courtyard_var_d_zone_boss_hi16bit.png": BOSS_MID_URL,
      "/src/assets/parallax/courtyard/courtyard_var_d_zone_boss_high.png": BOSS_HIGH_URL,
    },
  };
}

function makeCourtyard(): LocationDefinition {
  return {
    id: COURTYARD,
    worldId: "courtyard",
    nameKey: "locName",
    descriptionKey: "locDesc",
    openingNarrationKey: "locOpen",
    width: 4800,
    height: 1040,
    spawnPoint: { x: 140, y: 780 },
    p2SpawnOffset: { x: 46, y: 0 },
    theme: {
      bgGradientTop: "#000000",
      bgGradientBottom: "#000000",
      ambientParticle: "leaf",
      fogColor: "rgba(0,0,0,0)",
      musicIntensity: 0.25,
    },
    portals: [],
    zones: [{ id: "boss_zone", kind: "boss", scope: "stage", x: 500, y: 200, width: 400, height: 400 }],
    parallaxBackground: {
      boxWidth: 5400,
      boxHeight: 1160,
      layers: [
        { id: "courtyard:far", name: "Far", tier: "far", layerKey: "courtyard:far", type: "image", depth: 0.08, scrollSpeedX: 0.04, scrollSpeedY: 0.02, opaque: true },
        { id: "courtyard:var_d", name: "Close", tier: "close", layerKey: "courtyard:var_d", type: "image", depth: 0.86, scrollSpeedX: 0.78, scrollSpeedY: 0.24 },
      ],
    },
    createEntities: () => [],
    createEnemies: () => [],
  } as unknown as LocationDefinition;
}

function makeFarAway(): LocationDefinition {
  return {
    id: FAR_AWAY,
    width: 800,
    height: 600,
    portals: [],
    parallaxBackground: { layers: [] },
    createEntities: () => [],
    createEnemies: () => [],
  } as unknown as LocationDefinition;
}

interface RecordingDecoder extends IParallaxTextureDecoder {
  readonly decodedUrls: string[];
  readonly released: ParallaxDrawableTexture[];
  failNextFor(url: string): void;
}

function makeRecordingDecoder(): RecordingDecoder {
  const decodedUrls: string[] = [];
  const released: ParallaxDrawableTexture[] = [];
  const failing = new Set<string>();
  return {
    decodedUrls,
    released,
    failNextFor(url: string) {
      failing.add(url);
    },
    async loadAndDecode(url) {
      decodedUrls.push(url);
      if (failing.delete(url)) return null;
      const texture = { tag: url, naturalWidth: 1024, naturalHeight: 512 } as unknown as ParallaxDrawableTexture;
      return { texture, width: 1024, height: 512, decodedBytes: 1024 * 512 * 4 };
    },
    release(texture) {
      released.push(texture);
    },
  };
}

function renderNearBoss(system: ParallaxSystem, location: LocationDefinition): void {
  // Camera centre (640, 360) sits inside the boss zone, so the zone variant becomes the near kind.
  system.render(createMockContext2D(), location, 4800, 1040, 1280, 720, 0, 0, 1);
}

describe("Zone variant parallax textures across enter, leave and quality upgrade (VC-200)", () => {
  const originalImage = (globalThis as { Image?: unknown }).Image;

  beforeEach(() => {
    (globalThis as { Image?: unknown }).Image = class {};
  });

  afterEach(() => {
    (globalThis as { Image?: unknown }).Image = originalImage;
  });

  it("loads the zone variant when entering a location and evicts it when leaving", async () => {
    // Given
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const decoder = makeRecordingDecoder();
    const queue = new ParallaxLoadQueue({ decoder, concurrency: 1 });
    const courtyard = makeCourtyard();
    const lifecycle = new LocationAssetLifecycle({
      registry,
      queue,
      parallaxQuality: "high",
      resolveLocation: (id) => (id === COURTYARD ? courtyard : id === FAR_AWAY ? makeFarAway() : undefined),
      scheduleIdle: (task) => task(),
    });
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "high" });

    // When
    await lifecycle.enterLocation(COURTYARD);
    renderNearBoss(system, courtyard);
    await flush();

    // Then
    expect(queue.getTexture(BOSS_HIGH_CACHE_KEY)).not.toBeNull();
    const loadedTexture = queue.getTexture(BOSS_HIGH_CACHE_KEY);

    // When
    await lifecycle.enterLocation(FAR_AWAY);

    // Then
    expect(queue.getTexture(BOSS_HIGH_CACHE_KEY)).toBeNull();
    expect(queue.getTexture(BOSS_HIGH_URL)).toBeNull();
    expect(decoder.released).toContain(loadedTexture as ParallaxDrawableTexture);
  });

  it("reloads the zone variant at the higher tier after a mid to high quality upgrade", async () => {
    // Given
    const registry = new ParallaxRegistry(makeDiscovery(), "mid");
    const decoder = makeRecordingDecoder();
    const queue = new ParallaxLoadQueue({ decoder, concurrency: 1 });
    const courtyard = makeCourtyard();
    const lifecycle = new LocationAssetLifecycle({
      registry,
      queue,
      parallaxQuality: "mid",
      resolveLocation: (id) => (id === COURTYARD ? courtyard : undefined),
      scheduleIdle: (task) => task(),
    });
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "mid" });
    await lifecycle.enterLocation(COURTYARD);
    renderNearBoss(system, courtyard);
    await flush();
    expect(queue.getTexture(BOSS_MID_CACHE_KEY)).not.toBeNull();

    // When
    registry.setParallaxQuality("high");
    system.setParallaxQuality("high");
    await lifecycle.setParallaxQuality("high");
    renderNearBoss(system, courtyard);
    await flush();

    // Then
    const upgraded = queue.getTexture(BOSS_HIGH_CACHE_KEY) as unknown as { tag: string } | null;
    expect(upgraded?.tag).toBe(BOSS_HIGH_URL);
    expect(decoder.decodedUrls.filter((url) => url === BOSS_HIGH_URL)).toHaveLength(1);
  });

  it("retries a zone variant whose load failed on the next frame", async () => {
    // Given
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const decoder = makeRecordingDecoder();
    decoder.failNextFor(BOSS_HIGH_URL);
    const queue = new ParallaxLoadQueue({ decoder, concurrency: 1 });
    const courtyard = makeCourtyard();
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "high" });
    renderNearBoss(system, courtyard);
    await flush();
    expect(queue.getTexture(BOSS_HIGH_CACHE_KEY)).toBeNull();

    // When
    renderNearBoss(system, courtyard);
    await flush();

    // Then
    expect(queue.getTexture(BOSS_HIGH_CACHE_KEY)).not.toBeNull();
    expect(decoder.decodedUrls.filter((url) => url === BOSS_HIGH_URL)).toHaveLength(2);
  });

  it("retries a zone variant on the direct loader path after a failed load", async () => {
    // Given: without a DOM Image the system loads variants through the injected loader, not the queue.
    (globalThis as { Image?: unknown }).Image = undefined;
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const attempts: string[] = [];
    let failNext = true;
    const loader = {
      getTexture: () => null,
      loadTexture(url: string): Promise<unknown> {
        if (url !== BOSS_HIGH_URL) return Promise.resolve({});
        attempts.push(url);
        if (failNext) {
          failNext = false;
          const failure: unknown = "network";
          return Promise.reject(failure);
        }
        return Promise.resolve({});
      },
    };
    const courtyard = makeCourtyard();
    const system = new ParallaxSystem({ registry, loader, parallaxQuality: "high" });
    renderNearBoss(system, courtyard);
    await flush();
    expect(attempts).toHaveLength(1);

    // When
    renderNearBoss(system, courtyard);
    await flush();

    // Then
    expect(attempts).toHaveLength(2);
  });

  it("evicts zone variant textures held by the external loader when quality drops to off", async () => {
    // Given
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const cached = new Set<string>();
    const evicted: string[] = [];
    const loader = {
      async loadTexture(url: string): Promise<unknown> {
        cached.add(url);
        return {};
      },
      evictTexture(url: string): boolean {
        evicted.push(url);
        return cached.delete(url);
      },
      getTextureStats: () => ({ textureCount: cached.size, decodedBytes: 0, pendingCount: 0 }),
    };
    const courtyard = makeCourtyard();
    const lifecycle = new LocationAssetLifecycle({
      registry,
      loader,
      parallaxQuality: "high",
      resolveLocation: (id) => (id === COURTYARD ? courtyard : undefined),
      scheduleIdle: (task) => task(),
    });
    await lifecycle.enterLocation(COURTYARD);
    await loader.loadTexture(BOSS_HIGH_URL);
    await loader.loadTexture(BOSS_MID_URL);

    // When
    await lifecycle.setParallaxQuality("off");

    // Then
    expect(evicted).toContain(BOSS_HIGH_URL);
    expect(evicted).toContain(BOSS_MID_URL);
    expect(cached.has(BOSS_HIGH_URL)).toBe(false);
    expect(cached.has(BOSS_MID_URL)).toBe(false);
  });
});
