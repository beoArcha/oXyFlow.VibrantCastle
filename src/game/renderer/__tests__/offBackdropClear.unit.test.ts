import { describe, it, expect } from "bun:test";
import { GameRenderer } from "../renderer";
import { ParallaxSystem, PlaceholderRenderer } from "@game/parallax/render";
import type { IParallaxFlags, IParallaxLoader, IParallaxRegistry } from "@game/parallax/render";
import type { CameraState } from "@game/engine/cameraManager";
import type { LocationDefinition } from "@game/locations/types";
import { createMockCanvas, createMockContext2D } from "@test-utils";

const FAKE_REGISTRY: IParallaxRegistry = { resolve: () => undefined };
const FAKE_LOADER: IParallaxLoader = {
  getTexture: () => null,
  isTextureLoaded: () => false,
  loadTexture: async () => null,
};
const FAKE_FLAGS: IParallaxFlags = {
  isTierEnabled: () => true,
  showWireframes: () => false,
};

function makeOffLocation(): LocationDefinition {
  return {
    id: "custom_off_clear",
    nameKey: "locName",
    descriptionKey: "locDesc",
    openingNarrationKey: "locOpen",
    width: 3000,
    height: 1000,
    spawnPoint: { x: 100, y: 500 },
    p2SpawnOffset: { x: 40, y: 0 },
    theme: {
      bgGradientTop: "#111111",
      bgGradientBottom: "#000000",
      ambientParticle: "dust",
      fogColor: "rgba(0,0,0,0.2)",
      musicIntensity: 0.5,
    },
    parallaxBackground: {
      boxWidth: 3400,
      boxHeight: 1200,
      layers: [{ id: "layer_1", name: "Layer 1", type: "image", depth: 0.4, scrollSpeedX: 0.3, scrollSpeedY: 0.1 }],
    },
    createEntities: () => [],
    createEnemies: () => [],
  };
}

function createOffRenderer(canvas: HTMLCanvasElement): GameRenderer {
  const parallaxSystem = new ParallaxSystem({
    registry: FAKE_REGISTRY,
    loader: FAKE_LOADER,
    flags: FAKE_FLAGS,
    parallaxQuality: "off",
    placeholderRenderer: new PlaceholderRenderer({
      surfaceFactory: (width, height) => ({
        source: {} as CanvasImageSource,
        ctx: createMockContext2D(width, height),
      }),
    }),
  });
  return new GameRenderer(canvas, { parallaxSystem }, { hardwareAcceleration: false });
}

function camera(shakeOffsetX = 0): CameraState {
  return { x: 0, y: 0, shakeOffsetX, shakeOffsetY: 0 };
}

describe("GameRenderer canvas clear with off-mode backdrop", () => {
  it("skips the canvas clear when the off backdrop is opaque and full-viewport", () => {
    // Arrange
    const { canvas, ctx } = createMockCanvas(800, 600);
    const renderer = createOffRenderer(canvas);

    // Act
    renderer.setDimensions(800, 600, 1);
    renderer.render([], [], [], [], [], camera(), 3000, 1000, makeOffLocation());

    // Assert
    expect(ctx.getClearRectCalls().length).toBe(0);
  });

  it("does not rebuild the off backdrop surface when only the DPR changes", () => {
    // Arrange
    // The gradient is smooth, so it upscales to a higher DPR without visible loss. The surface
    // stays in logical viewport units and is reused.
    const { canvas } = createMockCanvas(800, 600);
    const surfaceSizes: [number, number][] = [];
    const parallaxSystem = new ParallaxSystem({
      registry: FAKE_REGISTRY,
      loader: FAKE_LOADER,
      flags: FAKE_FLAGS,
      parallaxQuality: "off",
      placeholderRenderer: new PlaceholderRenderer({
        surfaceFactory: (width, height) => {
          surfaceSizes.push([width, height]);
          return { source: {} as CanvasImageSource, ctx: createMockContext2D(width, height) };
        },
      }),
    });
    const renderer = new GameRenderer(canvas, { parallaxSystem }, { hardwareAcceleration: false });
    const location = makeOffLocation();

    // Act
    renderer.setDimensions(800, 600, 1);
    renderer.render([], [], [], [], [], camera(), 3000, 1000, location);
    const viewportAtDpr1 = renderer.viewportWidth;
    renderer.setDimensions(800, 600, 2);
    renderer.render([], [], [], [], [], camera(), 3000, 1000, location);

    // Assert
    expect(renderer.viewportWidth).toBeCloseTo(viewportAtDpr1, 5);
    expect(surfaceSizes.length).toBe(1);
  });

  it("keeps the canvas clear when camera shake offsets the backdrop", () => {
    // Arrange
    const { canvas, ctx } = createMockCanvas(800, 600);
    const renderer = createOffRenderer(canvas);

    // Act
    renderer.setDimensions(800, 600, 1);
    renderer.render([], [], [], [], [], camera(4), 3000, 1000, makeOffLocation());

    // Assert
    expect(ctx.getClearRectCalls().length).toBeGreaterThan(0);
  });
});
