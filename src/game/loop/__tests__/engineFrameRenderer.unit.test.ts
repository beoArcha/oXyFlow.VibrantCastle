import { describe, it, expect, beforeEach, afterEach, spyOn } from "bun:test";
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
    cameraManager: { update: () => ({ x: 0, y: 0 }) } as unknown as IEngineFrameRenderHost["cameraManager"],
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

describe("EngineFrameRenderer location entry", () => {
  let enterSpy: ReturnType<typeof spyOn>;

  beforeEach(() => {
    enterSpy = spyOn(defaultLocationAssetLifecycle, "enterLocation").mockImplementation(() => Promise.resolve());
  });

  afterEach(() => {
    enterSpy.mockRestore();
  });

  it("enters the location once across several frames of the same location", () => {
    const frameRenderer = new EngineFrameRenderer();
    const host = makeHost(makeLocation("courtyard_frame_test"));

    for (let frame = 0; frame < 5; frame++) {
      frameRenderer.render(host);
    }

    expect(enterSpy).toHaveBeenCalledTimes(1);
    expect(enterSpy).toHaveBeenCalledWith("courtyard_frame_test");
  });

  it("enters again when the location id changes", () => {
    const frameRenderer = new EngineFrameRenderer();
    const first = makeHost(makeLocation("loc_a_frame_test"));
    const second = makeHost(makeLocation("loc_b_frame_test"));

    frameRenderer.render(first);
    frameRenderer.render(first);
    frameRenderer.render(second);
    frameRenderer.render(second);

    expect(enterSpy).toHaveBeenCalledTimes(2);
    expect(enterSpy).toHaveBeenLastCalledWith("loc_b_frame_test");
  });

  it("re-enters the same location after the location was cleared", () => {
    const frameRenderer = new EngineFrameRenderer();
    const withLocation = makeHost(makeLocation("loc_reset_frame_test"));
    const withoutLocation = makeHost(undefined);

    frameRenderer.render(withLocation);
    frameRenderer.render(withoutLocation);
    frameRenderer.render(withLocation);

    expect(enterSpy).toHaveBeenCalledTimes(2);
  });

  it("keeps the last-entered id per instance so two engines do not share it", () => {
    const engineA = new EngineFrameRenderer();
    const engineB = new EngineFrameRenderer();
    const host = makeHost(makeLocation("shared_loc_frame_test"));

    engineA.render(host);
    engineB.render(host);

    expect(enterSpy).toHaveBeenCalledTimes(2);
  });
});
