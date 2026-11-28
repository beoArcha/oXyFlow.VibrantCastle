import type { LocationDefinition } from "@game/locations/types";
import type { ParallaxLayerSchema } from "@game/locations/schema/locationSchema";
import { getWorldPlaceholderColors } from "../loading/parallaxMetaPlaceholders";
import {
  BoundedLinearGradientCache,
  createLinearGradientSpec,
  prepareLinearGradientSpec,
  resetLinearGradientSpec,
} from "./gradientCache";
import type { IPlaceholderRenderer } from "./types";
import {
  type ICelestialRenderer,
  defaultCelestialRenderer,
} from "./placeholder/celestialRenderer";
import {
  type ICastleSilhouetteRenderer,
  defaultCastleSilhouetteRenderer,
} from "./placeholder/castleSilhouetteRenderer";
import {
  type IMountainRidgeRenderer,
  defaultMountainRidgeRenderer,
} from "./placeholder/mountainRidgeRenderer";
import {
  type IAtmosphericFogRenderer,
  defaultAtmosphericFogRenderer,
} from "./placeholder/atmosphericFogRenderer";
import {
  type ISceneryScaffoldRenderer,
  defaultSceneryScaffoldRenderer,
} from "./placeholder/sceneryScaffoldRenderer";

/** Minimal paint surface used to pre-render the opaque `off` gradient backdrop. */
export interface PlaceholderSurfaceTarget {
  readonly source: CanvasImageSource;
  readonly ctx: {
    fillStyle: string | CanvasGradient | CanvasPattern;
    fillRect(x: number, y: number, w: number, h: number): void;
    createLinearGradient(x0: number, y0: number, x1: number, y1: number): CanvasGradient;
  } | null;
  /** Optionally converts the painted surface into a faster-to-draw source (for example an ImageBitmap). */
  commit?: () => { readonly source: CanvasImageSource; readonly release?: () => void };
  readonly release?: () => void;
}

export type PlaceholderSurfaceFactory = (width: number, height: number) => PlaceholderSurfaceTarget | null;

const DEFAULT_GRADIENT_TOP = "#1c0b05";
const DEFAULT_GRADIENT_BOTTOM = "#0a0301";
const OPAQUE_HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function resolveGradientColor(metaColor: string | undefined, themeColor: string | undefined, fallback: string): string {
  return metaColor || themeColor || fallback;
}

export interface PlaceholderRendererDeps {
  /** Optional offscreen surface factory; enables the cached opaque gradient backdrop. */
  surfaceFactory?: PlaceholderSurfaceFactory;
  celestialRenderer?: ICelestialRenderer;
  castleSilhouetteRenderer?: ICastleSilhouetteRenderer;
  mountainRidgeRenderer?: IMountainRidgeRenderer;
  atmosphericFogRenderer?: IAtmosphericFogRenderer;
  sceneryScaffoldRenderer?: ISceneryScaffoldRenderer;
}

/**
 * Renders procedural non-image parallax layers (sky gradients, celestial bodies,
 * castle silhouettes, mountain ridges, scenery, fog, and custom shapes) as well as
 * zero-allocation world-meta placeholder backdrops for `off` and `simplified` modes.
 */
export class PlaceholderRenderer implements IPlaceholderRenderer {
  private readonly celestialRenderer: ICelestialRenderer;
  private readonly castleSilhouetteRenderer: ICastleSilhouetteRenderer;
  private readonly mountainRidgeRenderer: IMountainRidgeRenderer;
  private readonly atmosphericFogRenderer: IAtmosphericFogRenderer;
  private readonly sceneryScaffoldRenderer: ISceneryScaffoldRenderer;
  private readonly sortedLayersCache = new WeakMap<ParallaxLayerSchema[], ParallaxLayerSchema[]>();
  private readonly gradientCache = new BoundedLinearGradientCache();
  private readonly gradientSpec = createLinearGradientSpec();
  private readonly surfaceFactory?: PlaceholderSurfaceFactory;
  private opaqueSurface: PlaceholderSurfaceTarget | null = null;
  private opaqueSurfaceKey = "";
  private opaqueSurfaceWidth = -1;
  private opaqueSurfaceHeight = -1;
  private opaqueSurfaceScale = -1;
  private backingScale = 1;

  constructor(deps: PlaceholderRendererDeps = {}) {
    this.surfaceFactory = deps.surfaceFactory;
    this.celestialRenderer = deps.celestialRenderer || defaultCelestialRenderer;
    this.castleSilhouetteRenderer = deps.castleSilhouetteRenderer || defaultCastleSilhouetteRenderer;
    this.mountainRidgeRenderer = deps.mountainRidgeRenderer || defaultMountainRidgeRenderer;
    this.atmosphericFogRenderer = deps.atmosphericFogRenderer || defaultAtmosphericFogRenderer;
    this.sceneryScaffoldRenderer = deps.sceneryScaffoldRenderer || defaultSceneryScaffoldRenderer;
  }

  public clearCaches(): void {
    this.celestialRenderer.clearCaches?.();
    this.gradientCache.clear();
    resetLinearGradientSpec(this.gradientSpec);
    this.releaseOpaqueSurface();
  }

  /**
   * Sets the backing-store pixels per viewport unit (canvas scale factor). The cached surface is
   * rebuilt at the new resolution on the next draw.
   */
  public setBackingScale(scale: number): void {
    this.backingScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  }

  /**
   * Whether the gradient backdrop fully covers the viewport with opaque colours, so the
   * caller may skip clearing the canvas before drawing it.
   */
  public hasOpaqueGradientBackdrop(location: LocationDefinition): boolean {
    const metaColors = getWorldPlaceholderColors(location.worldId || location.id);
    const top = resolveGradientColor(metaColors?.top, location.theme?.bgGradientTop, DEFAULT_GRADIENT_TOP);
    const bottom = resolveGradientColor(
      metaColors?.bottom,
      location.theme?.bgGradientBottom,
      DEFAULT_GRADIENT_BOTTOM
    );
    return OPAQUE_HEX_COLOR.test(top) && OPAQUE_HEX_COLOR.test(bottom);
  }

  /**
   * Blits the full-viewport gradient from an offscreen surface. The surface is painted once per
   * (world colours, viewport size) and rebuilt on any change. Returns false when no surface
   * factory is available or the surface cannot be created, so the caller can fall back to a
   * direct gradient fill.
   */
  public renderCachedGradientBackdrop(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    viewportWidth: number,
    viewportHeight: number
  ): boolean {
    if (!this.surfaceFactory) return false;
    this.prepareGradient(location, viewportHeight);

    const cached = this.opaqueSurface;
    const isCurrent =
      cached !== null &&
      this.opaqueSurfaceKey === this.gradientSpec.key &&
      this.opaqueSurfaceWidth === viewportWidth &&
      this.opaqueSurfaceHeight === viewportHeight &&
      this.opaqueSurfaceScale === this.backingScale;
    const surface = isCurrent ? cached : this.buildOpaqueSurface(viewportWidth, viewportHeight);
    if (!surface) return false;

    ctx.drawImage(surface.source, 0, 0, viewportWidth, viewportHeight);
    return true;
  }

  public renderGradientBackdrop(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    viewportWidth: number,
    viewportHeight: number,
    showSilhouette = false
  ): void {
    this.prepareGradient(location, viewportHeight);

    ctx.save();
    ctx.fillStyle = this.gradientCache.getOrCreate(
      ctx,
      this.gradientSpec.key,
      0,
      0,
      0,
      viewportHeight,
      this.gradientSpec.stops
    );
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);

    if (showSilhouette) {
      const metaColors = getWorldPlaceholderColors(location.worldId || location.id);
      const silhouetteColor = metaColors?.silhouette || this.gradientSpec.bottomColor;
      const bandTop = Math.round(viewportHeight * 0.65);
      ctx.fillStyle = silhouetteColor;
      ctx.fillRect(0, bandTop, viewportWidth, viewportHeight - bandTop);
    }
    ctx.restore();
  }

  public render(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    levelWidth: number,
    levelHeight: number,
    viewportWidth: number,
    viewportHeight: number,
    cameraX: number,
    cameraY: number,
    tickCount: number
  ): void {
    const pb = location.parallaxBackground;
    if (!pb || !pb.layers || pb.layers.length === 0) {
      this.renderGradientBackdrop(ctx, location, viewportWidth, viewportHeight, true);
      return;
    }

    const boxWidth = Math.max(pb.boxWidth || 0, levelWidth + 400);
    const boxHeight = Math.max(pb.boxHeight || 0, levelHeight + 200);
    const extraWidth = Math.max(0, boxWidth - viewportWidth);
    const extraHeight = Math.max(0, boxHeight - viewportHeight);
    const maxCamX = Math.max(1, levelWidth - viewportWidth);
    const maxCamY = Math.max(1, levelHeight - viewportHeight);
    const progressX = Math.max(0, Math.min(1, cameraX / maxCamX));
    const progressY = Math.max(0, Math.min(1, cameraY / maxCamY));

    let sortedLayers = this.sortedLayersCache.get(pb.layers);
    if (!sortedLayers) {
      sortedLayers = [...pb.layers].sort((a, b) => (a.depth ?? 0) - (b.depth ?? 0));
      this.sortedLayersCache.set(pb.layers, sortedLayers);
    }

    for (let i = 0; i < sortedLayers.length; i++) {
      const layer = sortedLayers[i];
      ctx.save();
      ctx.globalAlpha = layer.opacity !== undefined ? layer.opacity : 1.0;

      const driftX = layer.autoDriftX ? tickCount * layer.autoDriftX : 0;
      const driftY = layer.autoDriftY ? tickCount * layer.autoDriftY : 0;
      const scrollX = progressX * extraWidth * layer.scrollSpeedX;
      const scrollY = progressY * extraHeight * layer.scrollSpeedY;

      this.renderProceduralLayer(
        ctx,
        location,
        layer,
        boxWidth,
        boxHeight,
        extraWidth,
        extraHeight,
        progressX,
        progressY,
        scrollX,
        scrollY,
        driftX,
        driftY,
        viewportWidth,
        viewportHeight,
        tickCount
      );

      ctx.restore();
    }
  }

  private renderProceduralLayer(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    layer: ParallaxLayerSchema,
    boxWidth: number,
    boxHeight: number,
    extraWidth: number,
    extraHeight: number,
    progressX: number,
    progressY: number,
    scrollX: number,
    scrollY: number,
    driftX: number,
    driftY: number,
    viewportWidth: number,
    viewportHeight: number,
    tickCount: number
  ): void {
    switch (layer.type) {
      case "sky_gradient":
        this.atmosphericFogRenderer.renderSkyGradient(
          ctx,
          location,
          layer,
          viewportWidth,
          viewportHeight,
          progressY,
          tickCount
        );
        break;
      case "celestial":
        this.celestialRenderer.render(
          ctx,
          layer,
          boxWidth,
          boxHeight,
          extraWidth,
          extraHeight,
          progressX,
          progressY,
          scrollX,
          scrollY,
          driftX,
          driftY,
          viewportWidth,
          viewportHeight,
          tickCount
        );
        break;
      case "castle_silhouettes":
        this.castleSilhouetteRenderer.render(
          ctx,
          location,
          layer,
          boxWidth,
          boxHeight,
          extraWidth,
          extraHeight,
          progressX,
          progressY,
          viewportWidth,
          viewportHeight,
          tickCount
        );
        break;
      case "mountain_ridges":
        this.mountainRidgeRenderer.render(
          ctx,
          location,
          layer,
          boxWidth,
          boxHeight,
          extraWidth,
          extraHeight,
          progressX,
          progressY,
          viewportWidth,
          viewportHeight
        );
        break;
      case "scenery_trees":
        this.sceneryScaffoldRenderer.renderScenery(
          ctx,
          location,
          layer,
          boxWidth,
          boxHeight,
          extraWidth,
          extraHeight,
          progressX,
          progressY,
          viewportWidth,
          viewportHeight,
          tickCount
        );
        break;
      case "fog_overlay":
        this.atmosphericFogRenderer.renderFogOverlay(
          ctx,
          layer,
          viewportWidth,
          viewportHeight,
          progressY,
          driftX,
          tickCount
        );
        break;
      case "custom_shapes":
        this.sceneryScaffoldRenderer.renderCustomShapes(
          ctx,
          layer,
          boxWidth,
          boxHeight,
          extraWidth,
          extraHeight,
          progressX,
          progressY,
          driftX,
          driftY,
          viewportWidth,
          viewportHeight
        );
        break;
    }
  }

  private prepareGradient(location: LocationDefinition, viewportHeight: number): void {
    const worldId = location.worldId || location.id;
    const metaColors = getWorldPlaceholderColors(worldId);
    prepareLinearGradientSpec(
      this.gradientSpec,
      "placeholder_",
      worldId,
      resolveGradientColor(metaColors?.top, location.theme?.bgGradientTop, DEFAULT_GRADIENT_TOP),
      resolveGradientColor(metaColors?.bottom, location.theme?.bgGradientBottom, DEFAULT_GRADIENT_BOTTOM),
      viewportHeight
    );
  }

  private buildOpaqueSurface(width: number, height: number): PlaceholderSurfaceTarget | null {
    const factory = this.surfaceFactory;
    if (!factory) return null;
    // The surface is sized in backing-store pixels and rounded up, so a fractional viewport or
    // scale never leaves a transparent last row or column. The paint covers the whole surface.
    const pixelWidth = Math.max(1, Math.ceil(width * this.backingScale));
    const pixelHeight = Math.max(1, Math.ceil(height * this.backingScale));
    const target = factory(pixelWidth, pixelHeight);
    if (!target) return null;
    const paint = target.ctx;
    if (!paint) {
      target.release?.();
      return null;
    }

    const spec = this.gradientSpec;
    const gradient = paint.createLinearGradient(0, 0, 0, pixelHeight);
    for (const [offset, color] of spec.stops) {
      gradient.addColorStop(offset, color);
    }
    paint.fillStyle = gradient;
    paint.fillRect(0, 0, pixelWidth, pixelHeight);

    // The committed source (for example an ImageBitmap) and the paint target both own resources,
    // so releasing the surface releases both.
    const committed = target.commit ? target.commit() : null;
    const ready: PlaceholderSurfaceTarget = {
      source: committed ? committed.source : target.source,
      ctx: null,
      release: () => {
        committed?.release?.();
        target.release?.();
      },
    };

    this.releaseOpaqueSurface();
    this.opaqueSurface = ready;
    this.opaqueSurfaceKey = spec.key;
    this.opaqueSurfaceWidth = width;
    this.opaqueSurfaceHeight = height;
    this.opaqueSurfaceScale = this.backingScale;
    return ready;
  }

  private releaseOpaqueSurface(): void {
    this.opaqueSurface?.release?.();
    this.opaqueSurface = null;
    this.opaqueSurfaceKey = "";
    this.opaqueSurfaceWidth = -1;
    this.opaqueSurfaceHeight = -1;
    this.opaqueSurfaceScale = -1;
  }
}

export const defaultPlaceholderRenderer = new PlaceholderRenderer();
