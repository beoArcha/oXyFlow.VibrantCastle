import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { assetLoader } from "@game/engine/assetLoader";
import {
  __resetDefaultsForTests,
  defaultLocationAssetLifecycle,
} from "@game/locations/locationAssetLifecycle";
import { LOCATION_REGISTRY } from "@game/locations/registry";
import type { LocationDefinition, LocationId } from "@game/locations/types";
import { createMockContext2D } from "@test-utils";
import { defaultParallaxLoadQueue } from "../loading";
import { createDefaultParallaxSystem } from "../parallaxWiring";

const COURTYARD = "courtyard" as LocationId;
const ALCHEMIST_LIBRARY = "alchemist_library" as LocationId;

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Image stand-in: resolves `onload` on the next microtask so the real default decoder can finish. */
class FakeImage {
  crossOrigin = "";
  naturalWidth = 1024;
  naturalHeight = 512;
  width = 1024;
  height = 512;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private source = "";

  get src(): string {
    return this.source;
  }

  set src(value: string) {
    this.source = value;
    if (value) queueMicrotask(() => this.onload?.());
  }
}

function fakeCreateImageBitmap(source: { naturalWidth: number; naturalHeight: number }) {
  return Promise.resolve({
    width: source.naturalWidth,
    height: source.naturalHeight,
    close: () => {},
  });
}

function layerUrls(location: LocationDefinition): string[] {
  return defaultLocationAssetLifecycle.getLayerUrls(location.id, "high");
}

async function settle(): Promise<void> {
  for (let i = 0; i < 5; i++) await flush();
}

describe("Default parallax wiring shares one cache with the location lifecycle (VC-204)", () => {
  const originalImage = (globalThis as { Image?: unknown }).Image;
  const originalCreateImageBitmap = (globalThis as { createImageBitmap?: unknown }).createImageBitmap;

  beforeEach(() => {
    (globalThis as { Image?: unknown }).Image = FakeImage;
    (globalThis as { createImageBitmap?: unknown }).createImageBitmap = fakeCreateImageBitmap;
    __resetDefaultsForTests();
  });

  afterEach(() => {
    __resetDefaultsForTests();
    (globalThis as { Image?: unknown }).Image = originalImage;
    (globalThis as { createImageBitmap?: unknown }).createImageBitmap = originalCreateImageBitmap;
  });

  it("evicts every parallax backdrop of a left location from the queue and the asset loader", async () => {
    // Given: courtyard is entered and its backdrops are rendered and preloaded through the default system
    const courtyard = LOCATION_REGISTRY[COURTYARD];
    const alchemist = LOCATION_REGISTRY[ALCHEMIST_LIBRARY];
    const layers = courtyard.parallaxBackground?.layers ?? [];
    const urls = layerUrls(courtyard);
    expect(urls.length).toBeGreaterThan(0);

    const system = createDefaultParallaxSystem();
    await defaultLocationAssetLifecycle.enterLocation(COURTYARD);
    system.render(createMockContext2D(), courtyard, 4800, 1040, 1280, 720, 0, 0, 1);
    system.preload(layers);
    await settle();

    const loadedKeys = urls.filter((url) => defaultParallaxLoadQueue.getTexture(url) !== null);
    expect(loadedKeys.length).toBeGreaterThan(0);

    // When: alchemist_library is entered and courtyard is not one of its direct neighbours
    await defaultLocationAssetLifecycle.enterLocation(ALCHEMIST_LIBRARY);
    system.render(createMockContext2D(), alchemist, 800, 600, 800, 600, 0, 0, 1);
    await settle();

    // Then: no courtyard-only texture survives in the shared queue or in the asset loader.
    // Textures the new location still needs (e.g. the shared fx sigil) are legitimately kept.
    const retained = new Set<string>([
      ...alchemist.parallaxBackground!.layers.map((layer) => layer.layerKey || layer.id),
      ...layerUrls(alchemist),
    ]);
    for (const layer of layers) {
      const key = layer.layerKey || layer.id;
      if (retained.has(key)) continue;
      expect(defaultParallaxLoadQueue.getTexture(key)).toBeNull();
      expect(defaultParallaxLoadQueue.isManaged(key)).toBe(false);
    }
    for (const url of urls.filter((url) => !retained.has(url))) {
      expect(defaultParallaxLoadQueue.getTexture(url)).toBeNull();
      expect(defaultParallaxLoadQueue.isManaged(url)).toBe(false);
      expect(assetLoader.getTexture(url)).toBeNull();
      expect(assetLoader.isTextureLoaded(url)).toBe(false);
    }
  });
});
