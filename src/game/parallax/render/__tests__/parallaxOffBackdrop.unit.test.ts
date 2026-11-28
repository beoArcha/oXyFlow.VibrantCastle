import { describe, it, expect } from "bun:test";
import { ParallaxSystem } from "../ParallaxSystem";
import { PlaceholderRenderer, type PlaceholderSurfaceTarget } from "../PlaceholderRenderer";
import type { IParallaxFlags, IParallaxLoader, IParallaxRegistry } from "../types";
import type { LocationDefinition } from "@game/locations/types";
import type { ParallaxLayerSchema } from "@game/locations/schema/locationSchema";
import { createMockContext2D, type MockContext2D } from "@test-utils";

function makeLocation(overrides: Partial<LocationDefinition> = {}): LocationDefinition {
  return {
    id: "custom_off_arena",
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
      layers: [
        {
          id: "layer_1",
          name: "Layer 1",
          type: "image",
          depth: 0.4,
          scrollSpeedX: 0.3,
          scrollSpeedY: 0.1,
        } as ParallaxLayerSchema,
      ],
    },
    createEntities: () => [],
    createEnemies: () => [],
    ...overrides,
  };
}

interface SurfaceSpy {
  factory: (width: number, height: number) => PlaceholderSurfaceTarget | null;
  created: MockContext2D[];
  sizes: [number, number][];
  released: number;
}

function createSurfaceSpy(): SurfaceSpy {
  const spy: SurfaceSpy = {
    created: [],
    sizes: [],
    released: 0,
    factory: (width, height) => {
      const ctx = createMockContext2D(width, height);
      spy.created.push(ctx);
      spy.sizes.push([width, height]);
      return {
        source: {} as CanvasImageSource,
        ctx,
        release: () => {
          spy.released++;
        },
      };
    },
  };
  return spy;
}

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

describe("PlaceholderRenderer cached off backdrop", () => {
  it("paints the gradient once across N frames and blits it each frame", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const renderer = new PlaceholderRenderer({ surfaceFactory: surfaces.factory });
    const location = makeLocation();
    const mainCtx = createMockContext2D(1000, 625);

    // Act
    for (let frame = 0; frame < 10; frame++) {
      renderer.renderCachedGradientBackdrop(mainCtx, location, 1000, 625);
    }

    // Assert
    expect(surfaces.created.length).toBe(1);
    expect(surfaces.created[0].getLinearGradientCount()).toBe(1);
    expect(mainCtx.getLinearGradientCount()).toBe(0);
    expect(mainCtx.getFillRectCalls().length).toBe(0);
    expect(mainCtx.getDrawImageCalls().length).toBe(10);
  });

  it("rebuilds the surface after a viewport resize and releases the old one", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const renderer = new PlaceholderRenderer({ surfaceFactory: surfaces.factory });
    const location = makeLocation();
    const mainCtx = createMockContext2D(1000, 625);
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1000, 625);

    // Act
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1200, 700);
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1200, 700);

    // Assert
    expect(surfaces.created.length).toBe(2);
    expect(surfaces.released).toBe(1);
    expect(surfaces.created[1].getLinearGradientCount()).toBe(1);
  });

  it("rebuilds the surface when the world colours change", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const renderer = new PlaceholderRenderer({ surfaceFactory: surfaces.factory });
    const mainCtx = createMockContext2D(1000, 625);
    const dusk = makeLocation({ theme: { ...makeLocation().theme, bgGradientTop: "#222222" } as LocationDefinition["theme"] });
    const night = makeLocation({ theme: { ...makeLocation().theme, bgGradientTop: "#333333" } as LocationDefinition["theme"] });

    // Act
    renderer.renderCachedGradientBackdrop(mainCtx, dusk, 1000, 625);
    renderer.renderCachedGradientBackdrop(mainCtx, dusk, 1000, 625);
    renderer.renderCachedGradientBackdrop(mainCtx, night, 1000, 625);

    // Assert
    expect(surfaces.created.length).toBe(2);
  });

  it("draws the committed bitmap and releases it when the surface is rebuilt", () => {
    // Arrange
    const bitmaps: { source: object; closed: number }[] = [];
    const renderer = new PlaceholderRenderer({
      surfaceFactory: (width, height) => {
        const ctx = createMockContext2D(width, height);
        return {
          source: {} as CanvasImageSource,
          ctx,
          commit: () => {
            const bitmap = { source: { bitmap: bitmaps.length } as unknown as CanvasImageSource, closed: 0 };
            bitmaps.push(bitmap);
            return {
              source: bitmap.source,
              release: () => {
                bitmap.closed++;
              },
            };
          },
        };
      },
    });
    const mainCtx = createMockContext2D(1000, 625);
    const location = makeLocation();

    // Act
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1000, 625);
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1200, 700);

    // Assert
    expect(bitmaps.length).toBe(2);
    expect(bitmaps[0].closed).toBe(1);
    expect(bitmaps[1].closed).toBe(0);
    expect(mainCtx.getDrawImageCalls()[1][0]).toBe(bitmaps[1].source);
  });

  it("sizes the surface to the rounded-up viewport and paints all of it", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const renderer = new PlaceholderRenderer({ surfaceFactory: surfaces.factory });
    const mainCtx = createMockContext2D(1000, 625);

    // Act
    renderer.renderCachedGradientBackdrop(mainCtx, makeLocation(), 1000.4, 625.6);

    // Assert
    expect(surfaces.sizes).toEqual([[1001, 626]]);
    expect(surfaces.created[0].getFillRectCalls()).toEqual([{ x: 0, y: 0, w: 1001, h: 626 }]);
  });

  it("rebuilds at the new resolution when the backing scale changes, and not otherwise", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const renderer = new PlaceholderRenderer({ surfaceFactory: surfaces.factory });
    const mainCtx = createMockContext2D(1000, 625);
    const location = makeLocation();
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1000, 625);

    // Act
    renderer.setBackingScale(2);
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1000, 625);
    renderer.setBackingScale(2);
    renderer.renderCachedGradientBackdrop(mainCtx, location, 1000, 625);

    // Assert
    expect(surfaces.sizes).toEqual([
      [1000, 625],
      [2000, 1250],
    ]);
    expect(surfaces.released).toBe(1);
  });

  it("releases both the committed bitmap and the paint target when the surface is rebuilt", () => {
    // Arrange
    let bitmapClosed = 0;
    let targetReleased = 0;
    const renderer = new PlaceholderRenderer({
      surfaceFactory: (width, height) => ({
        source: {} as CanvasImageSource,
        ctx: createMockContext2D(width, height),
        commit: () => ({
          source: {} as CanvasImageSource,
          release: () => {
            bitmapClosed++;
          },
        }),
        release: () => {
          targetReleased++;
        },
      }),
    });
    const mainCtx = createMockContext2D(1000, 625);
    renderer.renderCachedGradientBackdrop(mainCtx, makeLocation(), 1000, 625);

    // Act
    renderer.renderCachedGradientBackdrop(mainCtx, makeLocation(), 1200, 700);

    // Assert
    expect(bitmapClosed).toBe(1);
    expect(targetReleased).toBe(1);
  });

  it("returns false without a surface factory so the caller falls back to a direct fill", () => {
    // Arrange
    const renderer = new PlaceholderRenderer();
    const mainCtx = createMockContext2D(1000, 625);

    // Act
    const drawn = renderer.renderCachedGradientBackdrop(mainCtx, makeLocation(), 1000, 625);

    // Assert
    expect(drawn).toBe(false);
    expect(mainCtx.getDrawImageCalls().length).toBe(0);
  });

  it("reports opaque gradients only for six-digit hex colours", () => {
    // Arrange
    const renderer = new PlaceholderRenderer();
    const opaque = makeLocation();
    const translucent = makeLocation({
      theme: { ...makeLocation().theme, bgGradientTop: "rgba(0,0,0,0.5)" } as LocationDefinition["theme"],
    });

    // Act & Assert
    expect(renderer.hasOpaqueGradientBackdrop(opaque)).toBe(true);
    expect(renderer.hasOpaqueGradientBackdrop(translucent)).toBe(false);
  });
});

describe("ParallaxSystem off mode backdrop", () => {
  function createSystem(quality: "off" | "high", surfaces: SurfaceSpy): ParallaxSystem {
    return new ParallaxSystem({
      registry: FAKE_REGISTRY,
      loader: FAKE_LOADER,
      flags: FAKE_FLAGS,
      parallaxQuality: quality,
      placeholderRenderer: new PlaceholderRenderer({ surfaceFactory: surfaces.factory }),
    });
  }

  it("reports an opaque full backdrop only in off mode", () => {
    // Arrange
    const location = makeLocation();
    const offSystem = createSystem("off", createSurfaceSpy());
    const highSystem = createSystem("high", createSurfaceSpy());

    // Act & Assert
    expect(offSystem.hasOpaqueFullBackdrop(location)).toBe(true);
    expect(highSystem.hasOpaqueFullBackdrop(location)).toBe(false);
  });

  it("releases the cached off backdrop surface on dispose", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const system = createSystem("off", surfaces);
    const mainCtx = createMockContext2D(1000, 625);
    system.render(mainCtx, makeLocation(), 3000, 1000, 1000, 625, 0, 0, 0);

    // Act
    system.dispose();

    // Assert
    expect(surfaces.created.length).toBe(1);
    expect(surfaces.released).toBe(1);
  });

  it("blits the cached surface on every off-mode frame without per-frame gradients", () => {
    // Arrange
    const surfaces = createSurfaceSpy();
    const system = createSystem("off", surfaces);
    const location = makeLocation();
    const mainCtx = createMockContext2D(1000, 625);

    // Act
    for (let frame = 0; frame < 5; frame++) {
      system.render(mainCtx, location, 3000, 1000, 1000, 625, 0, 0, frame);
    }

    // Assert
    expect(surfaces.created.length).toBe(1);
    expect(surfaces.created[0].getLinearGradientCount()).toBe(1);
    expect(mainCtx.getLinearGradientCount()).toBe(0);
    expect(mainCtx.getDrawImageCalls().length).toBe(5);
  });
});
