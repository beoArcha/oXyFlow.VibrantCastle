import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { GameRenderer, IRendererDependencies } from "../renderer";
import { ProceduralBackdropCache } from "../proceduralBackdropCache";
import { createDefaultParallaxSystem } from "@game/parallax/parallaxWiring";
import { debugManager } from "@game/debug/debugManager";
import { CameraState } from "@game/engine/cameraManager";
import { LocationDefinition } from "@game/locations/types";
import { createMockCanvas, createMockContext2D } from "@test-utils";

function createTestLocation(
  overrides: Partial<LocationDefinition> & { id: string }
): LocationDefinition {
  return {
    nameKey: overrides.id,
    descriptionKey: `${overrides.id}_desc`,
    width: 3000,
    height: 1500,
    spawnPoint: { x: 0, y: 0 },
    p2SpawnOffset: { x: 40, y: 0 },
    theme: {
      bgGradientTop: "#2a150b",
      bgGradientBottom: "#0d0502",
      ambientParticle: "dust",
      fogColor: "#000000",
      musicIntensity: 0,
    },
    openingNarrationKey: `${overrides.id}_intro`,
    createEntities: () => [],
    createEnemies: () => [],
    ...overrides,
  };
}

describe("GameRenderer Integration & Verification", () => {
  beforeEach(() => {
    debugManager.state.showHitboxes = false;
    debugManager.state.showProfiler = false;
  });

  afterEach(() => {
    debugManager.state.showHitboxes = false;
    debugManager.state.showProfiler = false;
  });

  describe("Viewport, Resolution & Hardware Acceleration Configuration", () => {
    it("computes accurate scale factor and viewport bounds based on 1000 baseline units", () => {
      const { canvas, ctx } = createMockCanvas(1920, 1080);
      const renderer = new GameRenderer(canvas);

      renderer.setDimensions(1920, 1080, 1, "pixel");

      expect(renderer.scale).toBeCloseTo(1.92, 2);
      expect(renderer.viewportWidth).toBeCloseTo(1000, 1);
      expect(renderer.viewportHeight).toBeCloseTo(562.5, 1);
      expect(ctx.imageSmoothingEnabled).toBe(false);

      // Change to smooth mode
      renderer.setDimensions(1280, 720, 1, "smooth");
      expect(renderer.scale).toBeCloseTo(1.28, 2);
      expect(ctx.imageSmoothingEnabled).toBe(true);
    });

    it("clamps minimum canvas dimensions to 320x200 and scale factor to 0.2", () => {
      const { canvas } = createMockCanvas(100, 100);
      const renderer = new GameRenderer(canvas);

      renderer.setDimensions(100, 100, 1);

      expect(canvas.width).toBe(320);
      expect(canvas.height).toBe(200);
      expect(renderer.scale).toBeGreaterThanOrEqual(0.2);
    });

    it("supports toggling hardware acceleration mode dynamically", () => {
      const { canvas } = createMockCanvas(1000, 600);
      let resizeCalled = false;
      const mockBackdropCache = new ProceduralBackdropCache();
      const resize = mockBackdropCache.resize.bind(mockBackdropCache);
      mockBackdropCache.resize = (width, height) => {
        resizeCalled = true;
        resize(width, height);
      };
      const renderer = new GameRenderer(canvas, { proceduralBackdropCache: mockBackdropCache });

      expect(renderer.isHardwareAccelerated).toBe(true);

      renderer.setHardwareAcceleration(false);
      expect(renderer.isHardwareAccelerated).toBe(false);

      renderer.setHardwareAcceleration(true);
      expect(renderer.isHardwareAccelerated).toBe(true);
      expect(resizeCalled).toBe(true);
    });

    it("throws EngineError if canvas 2D context cannot be acquired", () => {
      const canvas = createMockCanvas(800, 600).canvas;
      const brokenCanvas = new Proxy(canvas, {
        get(target, property, receiver) {
          return property === "getContext" ? () => null : Reflect.get(target, property, receiver);
        },
      });

      expect(() => new GameRenderer(brokenCanvas)).toThrow();
    });
  });

  describe("Full Scene Orchestration & Strict State Preservation", () => {
    it("renders complete scene with parallax location without leaking canvas state", () => {
      const { canvas, ctx } = createMockCanvas(1000, 600);

      let parallaxRenderCalled = false;
      let structureRenderCalled = false;
      let actorRenderCalled = false;
      let fxRenderCalled = false;

      const deps: IRendererDependencies = {
        parallaxSystem: {
          isSupported: () => true,
          preload: () => {},
          clearCaches: () => {},
          render: () => {
            parallaxRenderCalled = true;
          },
        },
        structureRenderer: {
          render: () => {
            structureRenderCalled = true;
          },
        },
        actorRenderer: {
          renderPlayers: () => {
            actorRenderCalled = true;
          },
          renderEnemies: () => { },
        },
        fxRenderer: {
          renderParticles: () => {
            fxRenderCalled = true;
          },
          renderProjectiles: () => { },
        },
      };

      const renderer = new GameRenderer(canvas, deps);

      const camera: CameraState = {
        x: 200,
        y: 100,
        shakeOffsetX: 4,
        shakeOffsetY: -2,
      };

      const mockLocation = createTestLocation({
        id: "grand_bastion",
        parallaxBackground: {
          boxWidth: 3000,
          boxHeight: 1500,
          layers: [],
        },
      });

      renderer.render(
        [],
        [],
        [],
        [],
        [],
        camera,
        3000,
        1500,
        mockLocation,
        "en",
        120
      );

      expect(parallaxRenderCalled).toBe(true);
      expect(structureRenderCalled).toBe(true);
      expect(actorRenderCalled).toBe(true);
      expect(fxRenderCalled).toBe(true);
      expect(renderer.currentTickCount).toBe(120);
      expect(renderer.cameraX).toBe(200);
      expect(renderer.cameraY).toBe(100);

      // Canvas Save/Restore balance MUST be exactly 0
      expect(ctx.getSaveBalance()).toBe(0);
    });

    it("falls back to ProceduralBackdropCache when location has no parallaxBackground", () => {
      const { canvas, ctx } = createMockCanvas(1000, 600);

      let renderSkyCalled = false;
      let renderCastlesCalled = false;
      let renderTreeCalled = false;

      const backdrop = new ProceduralBackdropCache();
      backdrop.renderSky = () => { renderSkyCalled = true; };
      backdrop.renderCastles = () => { renderCastlesCalled = true; };
      backdrop.renderTree = () => { renderTreeCalled = true; };
      const renderer = new GameRenderer(canvas, { proceduralBackdropCache: backdrop });

      const camera: CameraState = {
        x: 0,
        y: 0,
        shakeOffsetX: 0,
        shakeOffsetY: 0,
      };

      renderer.render([], [], [], [], [], camera, 2000, 1000);

      expect(renderSkyCalled).toBe(true);
      expect(renderCastlesCalled).toBe(true);
      expect(renderTreeCalled).toBe(true);
      expect(ctx.getSaveBalance()).toBe(0);
    });

    it("uses clearRect when hardware acceleration is disabled", () => {
      const { canvas, ctx } = createMockCanvas(800, 600);
      const renderer = new GameRenderer(canvas, {}, { hardwareAcceleration: false });

      const camera: CameraState = {
        x: 0,
        y: 0,
        shakeOffsetX: 0,
        shakeOffsetY: 0,
      };

      renderer.render([], [], [], [], [], camera, 1000, 1000);

      expect(ctx.getClearRectCalls().length).toBeGreaterThan(0);
      expect(ctx.getSaveBalance()).toBe(0);
    });
  });

  describe("Debug & Profiler Overlays Integration", () => {
    it("renders FPS counter overlay when showFps is true and profiler is inactive", () => {
      const { canvas, ctx } = createMockCanvas(1000, 600);
      const renderer = new GameRenderer(canvas);

      const camera: CameraState = {
        x: 0,
        y: 0,
        shakeOffsetX: 0,
        shakeOffsetY: 0,
      };

      renderer.render(
        [],
        [],
        [],
        [],
        [],
        camera,
        1000,
        1000,
        undefined,
        "en",
        0,
        { targetFps: 60, measuredFps: 59, showFps: true }
      );

      const texts = ctx.getTextCalls();
      expect(texts.some((t: string) => t.includes("59 / 60 FPS • GPU"))).toBe(true);
      expect(ctx.getSaveBalance()).toBe(0);
    });

    it("routes to HitboxRenderer when debugManager showHitboxes is true", () => {
      const { canvas, ctx } = createMockCanvas(1000, 600);
      let hitboxesRendered = false;

      const mockHitboxRenderer = {
        renderHitboxes: () => {
          hitboxesRendered = true;
        },
        renderSensorRays: () => { },
        renderTileWireframe: () => { },
        renderProfiler: () => { },
      };

      const renderer = new GameRenderer(canvas, { hitboxRenderer: mockHitboxRenderer });

      debugManager.state.showHitboxes = true;

      const camera: CameraState = {
        x: 0,
        y: 0,
        shakeOffsetX: 0,
        shakeOffsetY: 0,
      };

      renderer.render([], [], [], [], [], camera, 1000, 1000);

      expect(hitboxesRendered).toBe(true);
      expect(ctx.getSaveBalance()).toBe(0);
    });

    it("routes to DebugProfilerOverlay and suppresses basic FPS badge when showProfiler is true", () => {
      const { canvas, ctx } = createMockCanvas(1000, 600);
      let profilerRendered = false;

      const mockProfilerOverlay = {
        render: () => {
          profilerRendered = true;
        },
      };

      const renderer = new GameRenderer(canvas, { debugProfilerOverlay: mockProfilerOverlay });

      debugManager.state.showProfiler = true;

      const camera: CameraState = {
        x: 0,
        y: 0,
        shakeOffsetX: 0,
        shakeOffsetY: 0,
      };

      renderer.render(
        [],
        [],
        [],
        [],
        [],
        camera,
        1000,
        1000,
        undefined,
        "en",
        0,
        { targetFps: 60, measuredFps: 60, showFps: true }
      );

      expect(profilerRendered).toBe(true);
      // Basic FPS badge should be suppressed
      const texts = ctx.getTextCalls();
      expect(texts.some((t: string) => t.includes("60 / 60 FPS • GPU"))).toBe(false);
      expect(ctx.getSaveBalance()).toBe(0);
    });
  });

  describe("ProceduralBackdropCache & MultiLayer System Extended Coverage", () => {
    it("bakes textures and performs GPU quad blits in ProceduralBackdropCache", () => {
      // Mock global document with canvas support for offscreen bake buffers
      const hadDocument = Object.prototype.hasOwnProperty.call(globalThis, "document");
      const origDoc: unknown = Reflect.get(globalThis, "document");
      const baseDoc = document;
      try {
        const mockDoc = new Proxy(baseDoc, {
          get(target, property, receiver) {
            if (property === "createElement") {
              return (tag: string) => {
                if (tag === "canvas") {
                  return createMockCanvas(500, 500).canvas;
                }
                return baseDoc.createElement(tag);
              };
            }
            return Reflect.get(target, property, receiver);
          },
        });
        Reflect.set(globalThis, "document", mockDoc);

        const cache = new ProceduralBackdropCache();
        const mainCtx = createMockContext2D();

        cache.resize(1200, 700);
        // Repeated resize with same dimensions should no-op
        cache.resize(1200, 700);

        cache.renderSky(mainCtx, 1200, 700, 100);
        cache.renderCastles(mainCtx, 1200, 100);
        cache.renderTree(mainCtx, 400, 300);

        expect(mainCtx.getDrawImageCalls().length).toBeGreaterThan(0);
      } finally {
        if (hadDocument) {
          Reflect.set(globalThis, "document", origDoc);
        } else {
          Reflect.deleteProperty(globalThis, "document");
        }
      }
    });

    it("renders repeating dynamic tiers and fallback backdrop in ParallaxSystem", () => {
      const parallax = createDefaultParallaxSystem();
      const ctx = createMockContext2D();

      const dummyImage = Object.defineProperties(document.createElement("img"), {
        complete: { configurable: true, value: true },
        naturalWidth: { configurable: true, value: 800 },
        naturalHeight: { configurable: true, value: 600 },
      });

      const locationWithLayers = createTestLocation({
        id: "grand_bastion",
        parallaxBackground: {
          boxWidth: 3000,
          boxHeight: 1500,
          layers: [
            {
              id: "far_sky",
              name: "Far Sky",
              type: "image",
              tier: "far",
              depth: 0.1,
              scrollSpeedX: 0.1,
              scrollSpeedY: 0.05,
              opacity: 0.8,
              imageUrl: "/assets/far.png",
              imageElement: dummyImage,
            },
            {
              id: "mid_clouds",
              name: "Mid Clouds",
              type: "image",
              tier: "mid",
              depth: 0.5,
              scrollSpeedX: 0.5,
              scrollSpeedY: 0.2,
              autoDriftX: 0.2,
              autoDriftY: 0,
              opacity: 0.9,
              imageUrl: "/assets/mid.png",
              imageElement: dummyImage,
            },
          ],
        },
      });

      debugManager.state.showHitboxes = true;

      parallax.render(
        ctx,
        locationWithLayers,
        3000,
        1500,
        1000,
        600,
        200,
        100,
        60
      );

      expect(ctx.getDrawImageCalls().length).toBeGreaterThan(0);
      expect(ctx.getSaveBalance()).toBe(0);

      // Also verify empty layers fallback
      const emptyLocation = createTestLocation({
        id: "empty_room",
        width: 1000,
        height: 1000,
        parallaxBackground: {
          boxWidth: 1000,
          boxHeight: 1000,
          layers: [],
        },
      });

      parallax.render(
        ctx,
        emptyLocation,
        1000,
        1000,
        800,
        600,
        0,
        0,
        0
      );
      expect(ctx.getSaveBalance()).toBe(0);
    });
  });
});
