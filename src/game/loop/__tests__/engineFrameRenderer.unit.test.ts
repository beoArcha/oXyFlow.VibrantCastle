import { describe, it, expect, afterEach, spyOn } from "bun:test";
import { EngineFrameRenderer, IEngineFrameRenderHost } from "../engineFrameRenderer";
import { defaultLocationAssetLifecycle } from "../../locations/locationAssetLifecycle";
import type { LocationDefinition } from "../../locations";

function makeLocation(id: string): LocationDefinition {
  return { id } as unknown as LocationDefinition;
}

function makeHost(location: LocationDefinition | undefined): IEngineFrameRenderHost {
  const renderer = {
    viewportWidth: 800,
    viewportHeight: 600,
    render: () => {},
  };
  return {
    getRenderer: () => renderer as unknown as ReturnType<IEngineFrameRenderHost["getRenderer"]>,
    cameraManager: {
      getInterpolatedState: () => ({ x: 0, y: 0, shakeOffsetX: 0, shakeOffsetY: 0 }),
    } as unknown as IEngineFrameRenderHost["cameraManager"],
    particleSystem: { getParticles: () => [] } as unknown as IEngineFrameRenderHost["particleSystem"],
    players: [],
    enemies: [],
    entities: [],
    projectiles: [],
    levelWidth: 1000,
    levelHeight: 1000,
    currentLocation: location,
    settings: { language: "en", display: { showFpsCounter: false } } as unknown as IEngineFrameRenderHost["settings"],
    simulationTicks: 0,
    isPaused: true,
  };
}

/**
 * Spies on the real shared lifecycle without replacing it, so `currentLocationId` tracks what was entered.
 * Ids used here are unique per test because the lifecycle is a process-wide singleton.
 */
function spyEnterLocation() {
  return spyOn(defaultLocationAssetLifecycle, "enterLocation");
}

describe("EngineFrameRenderer location entry", () => {
  let enterSpy: ReturnType<typeof spyEnterLocation> | undefined;

  afterEach(() => {
    enterSpy?.mockRestore();
    enterSpy = undefined;
  });

  it("enters the location once across several frames of the same location", () => {
    enterSpy = spyEnterLocation();
    const frameRenderer = new EngineFrameRenderer();
    const host = makeHost(makeLocation("courtyard_frame_test"));

    for (let frame = 0; frame < 5; frame++) {
      frameRenderer.render(host);
    }

    expect(enterSpy.mock.calls.length).toBe(1);
    expect(enterSpy.mock.calls[0]?.[0]).toBe("courtyard_frame_test");
    expect(defaultLocationAssetLifecycle.currentLocationId).toBe("courtyard_frame_test");
  });

  it("enters again when the location id changes", () => {
    enterSpy = spyEnterLocation();
    const frameRenderer = new EngineFrameRenderer();
    const first = makeHost(makeLocation("loc_a_frame_test"));
    const second = makeHost(makeLocation("loc_b_frame_test"));

    frameRenderer.render(first);
    frameRenderer.render(first);
    frameRenderer.render(second);
    frameRenderer.render(second);

    expect(enterSpy.mock.calls.length).toBe(2);
    expect(enterSpy.mock.calls[1]?.[0]).toBe("loc_b_frame_test");
  });

  it("re-enters when the lifecycle's current location was changed elsewhere", () => {
    enterSpy = spyEnterLocation();
    const frameRenderer = new EngineFrameRenderer();
    const host = makeHost(makeLocation("loc_elsewhere_home_test"));

    frameRenderer.render(host);
    frameRenderer.render(host);
    expect(enterSpy.mock.calls.length).toBe(1);

    // Another consumer of the shared lifecycle moves it to a different location.
    void defaultLocationAssetLifecycle.enterLocation("loc_elsewhere_other_test");
    expect(defaultLocationAssetLifecycle.currentLocationId).toBe("loc_elsewhere_other_test");

    frameRenderer.render(host);
    expect(enterSpy.mock.calls.length).toBe(3);
    expect(enterSpy.mock.calls[2]?.[0]).toBe("loc_elsewhere_home_test");
    expect(defaultLocationAssetLifecycle.currentLocationId).toBe("loc_elsewhere_home_test");
  });

  it("does not re-enter from a second engine when the lifecycle already holds the location", () => {
    enterSpy = spyEnterLocation();
    const engineA = new EngineFrameRenderer();
    const engineB = new EngineFrameRenderer();
    const host = makeHost(makeLocation("shared_loc_frame_test"));

    engineA.render(host);
    engineB.render(host);

    expect(enterSpy.mock.calls.length).toBe(1);
  });
});
