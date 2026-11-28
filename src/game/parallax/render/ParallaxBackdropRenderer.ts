import type { LocationDefinition } from "@game/locations/types";
import type { ParallaxLayerSchema } from "@game/locations/schema/locationSchema";
import type { ISectorAtmosphericRenderer } from "@game/renderer/background/atmospheric/atmosphericSectorRenderer";
import { createLayerRect, resolveFarBackdropRect } from "@game/renderer/background/parallaxGeometry";
import { isDrawableReady, resolveNaturalHeight, resolveNaturalWidth } from "@game/engine/drawableReadiness";
import {
  BoundedLinearGradientCache,
  createLinearGradientSpec,
  prepareLinearGradientSpec,
  resetLinearGradientSpec,
  type LinearGradientStop,
} from "./gradientCache";
import {
  createResolvedParallaxSurface,
  resolveSourcePixelHeight,
  resolveSourcePixelWidth,
  type ParallaxSurfaceCache,
} from "./ParallaxSurfaceCache";

/**
 * Renders full-viewport parallax backdrops (far vista, fallback gradient, and boss arena overlays)
 * with precomputed bounded linear gradients and zero per-frame render allocations.
 */
export class ParallaxBackdropRenderer {
  private readonly farRect = createLayerRect();
  private readonly gradientCache = new BoundedLinearGradientCache();
  private readonly farGradientSpec = createLinearGradientSpec();
  private readonly fallbackGradientSpec = createLinearGradientSpec();
  private readonly resolvedSurface = createResolvedParallaxSurface();

  constructor(
    private readonly resolveImage: (layer: ParallaxLayerSchema) => HTMLImageElement | null,
    private readonly atmosphericRenderer: ISectorAtmosphericRenderer,
    private readonly surfaceCache?: ParallaxSurfaceCache
  ) {}

  public clearCaches(): void {
    this.gradientCache.clear();
    resetLinearGradientSpec(this.farGradientSpec);
    resetLinearGradientSpec(this.fallbackGradientSpec);
    this.surfaceCache?.clear();
  }

  public renderFarStaticBackdrop(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    farLayers: readonly ParallaxLayerSchema[],
    viewportWidth: number,
    viewportHeight: number,
    progressX: number,
    progressY: number,
    tickCount: number
  ): void {
    const hasOpaqueFar = this.hasDrawableOpaqueFar(farLayers);
    if (!hasOpaqueFar) {
      this.drawUnderFarGradient(ctx, location, viewportWidth, viewportHeight);
    }

    let imageRendered = false;
    for (let i = 0; i < farLayers.length; i++) {
      const layer = farLayers[i];
      const img = this.resolveImage(layer);
      if (!isDrawableReady(img)) continue;

      const isOpaqueFar = layer.opaque === true;
      const rawAlpha = layer.opacity !== undefined ? layer.opacity : 1;
      const targetAlpha = isOpaqueFar ? 1 : Math.max(0, Math.min(1, rawAlpha));
      const needsStateSave = targetAlpha < 1 || Boolean(layer.blendMode) || (isOpaqueFar && ctx.globalAlpha !== 1);

      if (needsStateSave) {
        ctx.save();
        ctx.globalAlpha = targetAlpha;
        if (layer.blendMode) {
          ctx.globalCompositeOperation = layer.blendMode;
        }
      }

      // Overscan slightly by 6% horizontally so the far horizon glides subtly without exposing viewport edges.
      resolveFarBackdropRect(this.farRect, resolveNaturalWidth(img), resolveNaturalHeight(img), viewportWidth * 1.06, viewportHeight * 1.03);
      const srcPixelW = resolveSourcePixelWidth(img);
      const srcPixelH = resolveSourcePixelHeight(img);
      const pixelScale = ctx.canvas ? ctx.canvas.width / Math.max(1, viewportWidth) : 1;
      const surface = this.surfaceCache
        ? this.surfaceCache.resolve(
            img,
            srcPixelW,
            srcPixelH,
            this.farRect.width * pixelScale,
            this.farRect.height * pixelScale,
            false,
            ctx.imageSmoothingEnabled,
            this.resolvedSurface
          )
        : null;
      const drawSource = surface ? surface.source : img;
      const drawSrcW = surface ? surface.width : srcPixelW;
      const drawSrcH = surface ? surface.height : srcPixelH;

      const maxPanX = Math.max(0, this.farRect.width - viewportWidth);
      const maxPanY = Math.max(0, this.farRect.height - viewportHeight);
      const dx = Math.round(-progressX * maxPanX);
      const dy = Math.round(-progressY * maxPanY);
      const visLeft = dx > 0 ? dx : 0;
      const visTop = dy > 0 ? dy : 0;
      const visRight = dx + this.farRect.width < viewportWidth ? dx + this.farRect.width : viewportWidth;
      const visBottom = dy + this.farRect.height < viewportHeight ? dy + this.farRect.height : viewportHeight;
      if (visRight > visLeft && visBottom > visTop) {
        if (
          visLeft === dx &&
          visTop === dy &&
          visRight === dx + this.farRect.width &&
          visBottom === dy + this.farRect.height
        ) {
          ctx.drawImage(drawSource, dx, dy, this.farRect.width, this.farRect.height);
        } else {
          const dw = visRight - visLeft;
          const dh = visBottom - visTop;
          const sx = ((visLeft - dx) / this.farRect.width) * drawSrcW;
          const sy = ((visTop - dy) / this.farRect.height) * drawSrcH;
          const sw = (dw / this.farRect.width) * drawSrcW;
          const sh = (dh / this.farRect.height) * drawSrcH;
          ctx.drawImage(drawSource, sx, sy, sw, sh, visLeft, visTop, dw, dh);
        }
      }

      if (needsStateSave) {
        ctx.restore();
      }
      imageRendered = true;
    }

    if (!imageRendered) {
      ctx.save();
      this.atmosphericRenderer.renderProceduralFarBackdrop(ctx, location, viewportWidth, viewportHeight, tickCount);
      ctx.restore();
    }
  }

  public renderBossBackdropTier(
    ctx: CanvasRenderingContext2D,
    bossLayers: readonly ParallaxLayerSchema[],
    tier: "boss_stage" | "boss_world",
    intensity: number,
    viewportWidth: number,
    viewportHeight: number,
    progressX: number,
    progressY: number,
    tickCount: number
  ): void {
    const pulse = 0.92 + Math.sin(tickCount * 0.04) * 0.08;
    const effectiveAlpha = intensity * pulse;

    for (let i = 0; i < bossLayers.length; i++) {
      const layer = bossLayers[i];
      const img = this.resolveImage(layer);
      if (!isDrawableReady(img)) continue;

      ctx.save();
      const baseOpacity = layer.opacity !== undefined ? layer.opacity : tier === "boss_world" ? 0.88 : 0.72;
      ctx.globalAlpha = Math.max(0, Math.min(1, baseOpacity * effectiveAlpha));
      if (layer.blendMode) {
        ctx.globalCompositeOperation = layer.blendMode;
      }

      resolveFarBackdropRect(this.farRect, resolveNaturalWidth(img), resolveNaturalHeight(img), viewportWidth * 1.06, viewportHeight * 1.04);
      const srcPixelW = resolveSourcePixelWidth(img);
      const srcPixelH = resolveSourcePixelHeight(img);
      const pixelScale = ctx.canvas ? ctx.canvas.width / Math.max(1, viewportWidth) : 1;
      const surface = this.surfaceCache
        ? this.surfaceCache.resolve(
            img,
            srcPixelW,
            srcPixelH,
            this.farRect.width * pixelScale,
            this.farRect.height * pixelScale,
            false,
            ctx.imageSmoothingEnabled,
            this.resolvedSurface
          )
        : null;
      const drawSource = surface ? surface.source : img;
      const drawSrcW = surface ? surface.width : srcPixelW;
      const drawSrcH = surface ? surface.height : srcPixelH;

      const shiftX = (0.5 - progressX) * viewportWidth * 0.04;
      const shiftY = (0.5 - progressY) * viewportHeight * 0.02;
      const dx = Math.round(this.farRect.x - viewportWidth * 0.03 + shiftX);
      const dy = Math.round(this.farRect.y - viewportHeight * 0.02 + shiftY);
      const visLeft = dx > 0 ? dx : 0;
      const visTop = dy > 0 ? dy : 0;
      const visRight = dx + this.farRect.width < viewportWidth ? dx + this.farRect.width : viewportWidth;
      const visBottom = dy + this.farRect.height < viewportHeight ? dy + this.farRect.height : viewportHeight;
      if (visRight > visLeft && visBottom > visTop) {
        const dw = visRight - visLeft;
        const dh = visBottom - visTop;
        const sx = ((visLeft - dx) / this.farRect.width) * drawSrcW;
        const sy = ((visTop - dy) / this.farRect.height) * drawSrcH;
        const sw = (dw / this.farRect.width) * drawSrcW;
        const sh = (dh / this.farRect.height) * drawSrcH;
        ctx.drawImage(drawSource, sx, sy, sw, sh, visLeft, visTop, dw, dh);
      }
      ctx.restore();
    }
  }

  public renderFallbackBackdrop(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    viewportWidth: number,
    viewportHeight: number
  ): void {
    const worldId = location.worldId || location.id;
    const topColor = location.theme?.bgGradientTop || "#1c0b05";
    const bottomColor = location.theme?.bgGradientBottom || "#0a0301";
    prepareLinearGradientSpec(this.fallbackGradientSpec, "fallback_", worldId, topColor, bottomColor, viewportHeight);

    ctx.save();
    ctx.fillStyle = this.getOrCreateLinearGradient(
      ctx,
      this.fallbackGradientSpec.key,
      0,
      0,
      0,
      viewportHeight,
      this.fallbackGradientSpec.stops
    );
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    ctx.restore();
  }

  public getOrCreateLinearGradient(
    ctx: CanvasRenderingContext2D,
    key: string,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    stops: readonly LinearGradientStop[]
  ): CanvasGradient {
    return this.gradientCache.getOrCreate(ctx, key, x0, y0, x1, y1, stops);
  }

  private hasDrawableOpaqueFar(farLayers: readonly ParallaxLayerSchema[]): boolean {
    for (let i = 0; i < farLayers.length; i++) {
      const layer = farLayers[i];
      if (layer.opaque !== true) continue;
      if (layer.blendMode && layer.blendMode !== "source-over") continue;
      const img = this.resolveImage(layer);
      if (isDrawableReady(img)) {
        return true;
      }
    }
    return false;
  }

  private drawUnderFarGradient(
    ctx: CanvasRenderingContext2D,
    location: LocationDefinition,
    viewportWidth: number,
    viewportHeight: number
  ): void {
    const worldId = location.worldId || location.id;
    const topColor = location.theme?.bgGradientTop || (worldId === "thorn_chasm" ? "#14041a" : "#2a150b");
    const bottomColor = location.theme?.bgGradientBottom || (worldId === "thorn_chasm" ? "#08010d" : "#0d0502");
    prepareLinearGradientSpec(this.farGradientSpec, "far_bg_", worldId, topColor, bottomColor, viewportHeight);

    ctx.save();
    ctx.fillStyle = this.getOrCreateLinearGradient(
      ctx,
      this.farGradientSpec.key,
      0,
      0,
      0,
      viewportHeight,
      this.farGradientSpec.stops
    );
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    ctx.restore();
  }
}
