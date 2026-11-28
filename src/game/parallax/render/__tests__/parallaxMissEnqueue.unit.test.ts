import { describe, expect, it, spyOn } from "bun:test";
import type { LocationDefinition, LocationId } from "@game/locations/types";
import { createMockContext2D } from "@test-utils";
import { ParallaxLoadQueue, type IParallaxTextureDecoder } from "../../loading";
import { ParallaxRegistry, type ParallaxDiscoveryData } from "../../registry";
import { ParallaxSystem } from "../ParallaxSystem";

const FAR_KEY = "courtyard:far";

async function flushMicrotasks(turns = 6): Promise<void> {
  for (let i = 0; i < turns; i++) {
    await Promise.resolve();
  }
}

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

function renderFrame(
  ctx: CanvasRenderingContext2D,
  system: ParallaxSystem,
  location: LocationDefinition,
  tick: number
): void {
  system.render(ctx, location, 4800, 1040, 1280, 720, 0, 0, tick);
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
    const ctx = createMockContext2D();

    // When
    for (let tick = 0; tick < 10; tick++) renderFrame(ctx, system, location, tick);

    // Then
    expect(enqueue.mock.calls.filter(([task]) => task.cacheKey === FAR_KEY)).toHaveLength(1);
  });

  it("retries a failed miss after 120 and 240 frames, then stops at three attempts", async () => {
    // Given: a decoder that always fails for the far layer; microtasks flush only when a new enqueue occurs
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const queue = new ParallaxLoadQueue({ decoder: makeDecoder(() => Promise.resolve(null)), concurrency: 1 });
    const enqueue = spyOn(queue, "enqueue");
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "high" });
    const location = makeLocation();
    const ctx = createMockContext2D();
    const farEnqueues = () => enqueue.mock.calls.filter(([task]) => task.cacheKey === FAR_KEY).length;
    const countAtFrame: number[] = [];
    let prevEnqueues = 0;

    // When: 700 frames render; countAtFrame[n - 1] is the enqueue count after frame n
    for (let frame = 1; frame <= 700; frame++) {
      renderFrame(ctx, system, location, frame);
      const currentEnqueues = farEnqueues();
      if (currentEnqueues > prevEnqueues) {
        await flushMicrotasks();
        prevEnqueues = currentEnqueues;
      }
      countAtFrame.push(currentEnqueues);
    }

    // Then: attempt 1 at frame 1; retry 1 only once 120 frames have passed; retry 2 after a further 240;
    // no enqueue after the third attempt
    expect(countAtFrame[0]).toBe(1);
    expect(countAtFrame[119]).toBe(1);
    expect(countAtFrame[120]).toBe(2);
    expect(countAtFrame[359]).toBe(2);
    expect(countAtFrame[360]).toBe(3);
    expect(countAtFrame[699]).toBe(3);
  });

  it("resets the failed-miss retry state when parallax quality changes", async () => {
    // Given: one failed attempt, so the key is inside its backoff window
    const registry = new ParallaxRegistry(makeDiscovery(), "high");
    const queue = new ParallaxLoadQueue({ decoder: makeDecoder(() => Promise.resolve(null)), concurrency: 1 });
    const enqueue = spyOn(queue, "enqueue");
    const system = new ParallaxSystem({ registry, loadQueue: queue, parallaxQuality: "high" });
    const location = makeLocation();
    const ctx = createMockContext2D();
    renderFrame(ctx, system, location, 1);
    await flushMicrotasks();
    renderFrame(ctx, system, location, 2);
    await flushMicrotasks();
    expect(enqueue.mock.calls.filter(([task]) => task.cacheKey === FAR_KEY)).toHaveLength(1);

    // When: quality changes
    system.setParallaxQuality("mid");
    renderFrame(ctx, system, location, 3);
    await flushMicrotasks();

    // Then: the key is enqueued again without waiting out the backoff
    expect(enqueue.mock.calls.filter(([task]) => task.cacheKey === FAR_KEY)).toHaveLength(2);
  });
});
