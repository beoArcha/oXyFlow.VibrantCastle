import { describe, expect, it, spyOn } from "bun:test";
import type { LocationDefinition, LocationId } from "@game/locations/types";
import { createMockContext2D } from "@test-utils";
import { ParallaxLoadQueue, type IParallaxTextureDecoder, type ParallaxDrawableTexture } from "../../loading";
import { ParallaxRegistry, type ParallaxDiscoveryData } from "../../registry";
import { ParallaxSystem } from "../ParallaxSystem";

const FAR_KEY = "courtyard:far";
const FRAMES = 10;

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function makeDiscovery(): ParallaxDiscoveryData {
  return {
    metas: {
      "/src/assets/parallax/courtyard/courtyard_parallax_meta.json": {
        worldId: "courtyard",
        placeholder: { top: "#2c1e33", bottom: "#d97706", silhouette: "#93595a" },
        layers: {
          far: { band: "far", opaque: true, depth: 0.08, speed: [0.04, 0.02] },
        },
        generated: {},
      },
    },
    images: {
      "/src/assets/parallax/courtyard/courtyard_far_high.png": "courtyard_far_high.png",
    },
  };
}

function makeLocation(): LocationDefinition {
  return {
    id: "courtyard" as LocationId,
    worldId: "courtyard",
    width: 4800,
    height: 1040,
    theme: { bgGradientTop: "#000000", bgGradientBottom: "#000000", ambientParticle: "leaf", fogColor: "", musicIntensity: 0 },
    portals: [],
    parallaxBackground: {
      boxWidth: 5400,
      boxHeight: 1160,
      layers: [
        { id: FAR_KEY, name: "Far", tier: "far", layerKey: FAR_KEY, type: "image", depth: 0.08, scrollSpeedX: 0.04, scrollSpeedY: 0.02, opaque: true },
      ],
    },
  } as unknown as LocationDefinition;
}

function renderFrame(system: ParallaxSystem, location: LocationDefinition, tick: number): void {
  system.render(createMockContext2D(), location, 4800, 1040, 1280, 720, 0, 0, tick);
}

function makeDecoder(decode: IParallaxTextureDecoder["loadAndDecode"]): IParallaxTextureDecoder {
  return { loadAndDecode: decode, release: () => {} };
}

describe("ParallaxSystem render-time miss enqueueing", () => {
  it("enqueues a pending far-layer miss exactly once across 10 render frames", () => {
    // Given: a decoder that never settles, so the first miss stays pending or in flight
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const queue = new ParallaxLoadQueue({ decoder: makeDecoder(() => new Promise(() => {})), concurrency: 1 });
    const enqueue = spyOn(queue, "enqueue");
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "high" });
    const location = makeLocation();

    // When
    for (let tick = 0; tick < FRAMES; tick++) renderFrame(system, location, tick);

    // Then
    const farEnqueues = enqueue.mock.calls.filter(([task]) => task.cacheKey === FAR_KEY);
    expect(farEnqueues).toHaveLength(1);
  });

  it("does not re-enqueue a failed miss on later frames until quality changes", async () => {
    // Given: a decoder that always fails for the far layer
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const queue = new ParallaxLoadQueue({ decoder: makeDecoder(async () => null), concurrency: 1 });
    const enqueue = spyOn(queue, "enqueue");
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "high" });
    const location = makeLocation();
    const farEnqueueCount = () => enqueue.mock.calls.filter(([task]) => task.cacheKey === FAR_KEY).length;

    // When: the first frame misses and the decode fails, then nine more frames render
    renderFrame(system, location, 0);
    await flush();
    expect(farEnqueueCount()).toBe(1);
    for (let tick = 1; tick < FRAMES; tick++) {
      renderFrame(system, location, tick);
      await flush();
    }

    // Then: the failed key is not re-enqueued on the following frames
    expect(farEnqueueCount()).toBe(1);

    // When: quality changes, which clears the failed set
    system.setParallaxQuality("mid");
    renderFrame(system, location, FRAMES);
    await flush();

    // Then
    expect(farEnqueueCount()).toBe(2);
  });
});
