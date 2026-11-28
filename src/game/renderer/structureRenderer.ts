import { Entity, CollisionType } from "@game/types";
import { LanguageCode, t } from "@i18n";
import { ViewCuller } from "./viewCulling";
import { interpolateCoord } from "@game/utils/interpolation";
import {
  IAtlasSpriteRenderer,
  RenderAtlasFrameOptions,
  RenderAtlasRegionOptions,
  defaultAtlasSpriteRenderer,
} from "./atlasSpriteRenderer";
import { gateFullHeight, gateOpenProgress, isGateOpen } from "@game/physics/gateState";
import {
  HAZARD_ATLAS_ID,
  PORTCULLIS_ATLAS_ID,
  PORTCULLIS_SLICES,
  gateLiftOffset,
  hazardTileCount,
  planPortcullis,
  type PortcullisLayout,
} from "./structurePlans";
import { assetLoader } from "@game/engine/assetLoader";
import {
  buildTilePlan,
  createDiscoveredTilesetManager,
  PLAN_STRIDE,
  type ITilesetProvider,
  type TilePlan,
} from "@game/engine/tiles";

/** Cached fallback gradient key for one portal; rebuilt only when its colors or radius change. */
interface PortalCacheKeyEntry {
  inner: string;
  outer: string;
  radius: number;
  key: string;
}

export interface IStructureRenderer {
  render(
    ctx: CanvasRenderingContext2D,
    entities: Entity[],
    language: LanguageCode,
    tickCount: number,
    view?: ViewCuller,
    interpolationAlpha?: number
  ): void;
}

/**
 * Dedicated StructureRenderer (Single Responsibility Principle & Open-Closed Principle).
 * Renders interactive level mechanisms, portals, platforms, hazards, and levers.
 * Supports high-resolution sprite sheet atlases (e.g. Aether Gate) with procedural fallback.
 */
export class StructureRenderer implements IStructureRenderer {
  private readonly atlasRenderer: IAtlasSpriteRenderer;

  private readonly portalGradientCache: Map<string, CanvasGradient> = new Map();
  private readonly portalKeyCache: Map<string, PortalCacheKeyEntry> = new Map();
  /** Reused every frame by the goal portal atlas draw; fields are rewritten per portal. */
  private readonly portalOptions: RenderAtlasFrameOptions = {
    atlasId: "",
    animationName: "inactive",
    ticks: 0,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    scaleMultiplier: 1.1,
  };
  private readonly tilePlans: WeakMap<Entity, TilePlan> = new WeakMap();
  private tilesetProvider: ITilesetProvider | null;
  /** Reused every frame so slicing a gate allocates nothing. */
  private readonly region: RenderAtlasRegionOptions = {
    atlasId: "",
    animationName: "closed",
    ticks: 0,
    regionX: 0,
    regionY: 0,
    regionW: 1,
    regionH: 1,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  };
  private readonly gateLayout: PortcullisLayout = { lintelH: 0, spikesH: 0, postW: 0, bayH: 0 };
  private readonly hazardOptions = {
    atlasId: HAZARD_ATLAS_ID,
    animationName: "idle",
    ticks: 0,
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  };

  public clearCaches(): void {
    this.portalGradientCache.clear();
    this.portalKeyCache.clear();
  }

  /** `tilesets` defaults to the tilesets discovered under `src/assets/tiles`, created on first use. */
  constructor(atlasRenderer: IAtlasSpriteRenderer = defaultAtlasSpriteRenderer, tilesets?: ITilesetProvider) {
    this.atlasRenderer = atlasRenderer;
    this.tilesetProvider = tilesets ?? null;
  }

  private get tilesets(): ITilesetProvider {
    return (this.tilesetProvider ??= createDiscoveredTilesetManager(assetLoader.spriteSources));
  }

  /**
   * Fills a platform from its tileset at the active quality. Returns false (caller draws the procedural
   * platform) when the entity has no tileset or its sheet is not loaded. Allocation-free after the
   * first frame of an entity: the tile plan is cached and destination rects are integers.
   */
  private renderTiled(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    renderX: number,
    renderY: number
  ): boolean {
    if (!entity.tileset) return false;
    const tileset = this.tilesets.resolve(entity.tileset);
    if (!tileset) return false;

    let plan = this.tilePlans.get(entity);
    if (!plan || plan.width !== entity.width || plan.height !== entity.height) {
      plan = buildTilePlan(tileset.meta, entity.x, entity.y, entity.width, entity.height);
      this.tilePlans.set(entity, plan);
    }

    const k = tileset.tile / tileset.meta.worldTile;
    const tile = tileset.tile;
    const originX = Math.round(renderX);
    const originY = Math.round(renderY);
    const cells = plan.cells;
    const smoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < plan.count; i++) {
      const o = i * PLAN_STRIDE;
      const sw = Math.max(1, Math.round(cells[o + 4] * k));
      const sh = Math.max(1, Math.round(cells[o + 5] * k));
      ctx.drawImage(
        tileset.image,
        cells[o] * tile + Math.round(cells[o + 6] * k),
        cells[o + 1] * tile + Math.round(cells[o + 7] * k),
        sw,
        sh,
        originX + cells[o + 2],
        originY + cells[o + 3],
        cells[o + 4],
        cells[o + 5]
      );
    }
    ctx.imageSmoothingEnabled = smoothing;
    return true;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    entities: Entity[],
    language: LanguageCode,
    tickCount: number,
    view?: ViewCuller,
    interpolationAlpha: number = 1.0
  ): void {
    let drawn = 0;
    for (let i = 0; i < entities.length; i++) {
      const entity = entities[i];
      const renderX = interpolateCoord(entity.prevX, entity.x, interpolationAlpha);
      const renderY = interpolateCoord(entity.prevY, entity.y, interpolationAlpha);
      if (view && !view.intersects(renderX, renderY, entity.width, gateFullHeight(entity))) continue;
      drawn++;

      switch (entity.type) {
        case CollisionType.Goal:
          this.renderGoalPortal(ctx, entity, language, tickCount, renderX, renderY);
          break;

        case CollisionType.Lever:
          this.renderLever(ctx, entity, tickCount, renderX, renderY);
          break;

        case CollisionType.Solid:
          if (entity.structureId === PORTCULLIS_ATLAS_ID) {
            this.renderGate(ctx, entity, tickCount, renderX, renderY);
          } else if (!isGateOpen(entity)) {
            this.renderSolidPlatform(ctx, entity, renderX, renderY);
          }
          break;

        case CollisionType.OneWay:
          this.renderOneWayPlatform(ctx, entity, renderX, renderY);
          break;

        case CollisionType.Hazard:
          this.renderHazard(ctx, entity, tickCount, renderX, renderY);
          break;
      }
    }
    if (view) {
      view.entitiesTotal = entities.length;
      view.entitiesDrawn = drawn;
    }
  }

  private renderGoalPortal(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    language: LanguageCode,
    tickCount: number,
    renderX: number,
    renderY: number
  ): void {
    const cx = Math.round(renderX + entity.width / 2);

    // 1. Attempt Aether Gate Atlas Rendering
    const atlasId = entity.structureId || "aether_gate";
    let renderedWithAtlas = false;

    if (this.atlasRenderer.hasAtlas(atlasId)) {
      const o = this.portalOptions;
      o.atlasId = atlasId;
      o.animationName = entity.animationState || (entity.isActivated ? "active" : "inactive");
      o.ticks = entity.animationTicks !== undefined ? entity.animationTicks : tickCount;
      o.x = renderX;
      o.y = renderY;
      o.width = entity.width;
      o.height = entity.height;
      renderedWithAtlas = this.atlasRenderer.render(ctx, o);
    }

    // 2. Procedural Fallback if atlas not available
    if (!renderedWithAtlas) {
      const cy = renderY + entity.height / 2;
      const innerColor = entity.portalColors?.inner || "#ffffff";
      const outerColor = entity.portalColors?.outer || "#06b6d4";
      const borderColor = entity.portalColors?.border || "#d97706";

      const baseRadius = Math.max(10, Math.round(entity.width / 2));
      const cacheKey = this.resolvePortalCacheKey(entity.id, innerColor, outerColor, baseRadius);

      let gradient = this.portalGradientCache.get(cacheKey);
      if (!gradient) {
        gradient = ctx.createRadialGradient(0, 0, 2, 0, 0, baseRadius);
        gradient.addColorStop(0, innerColor);
        gradient.addColorStop(0.35, outerColor);
        gradient.addColorStop(0.75, "#7c3aed");
        gradient.addColorStop(1, "rgba(245, 158, 11, 0.05)");
        this.portalGradientCache.set(cacheKey, gradient);
      }

      const pulse = Math.sin((tickCount + renderX) * 0.05) * 3;

      ctx.save();
      ctx.translate(cx, cy);

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        Math.max(10, entity.width / 2 + pulse),
        Math.max(10, entity.height / 2),
        Math.sin((tickCount + renderX) * 0.03),
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Portal gothic arch border
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, entity.width / 2 + 2, entity.height / 2 + 2, 0, Math.PI, 0);
      ctx.stroke();

      ctx.restore();
    }

    // 3. Floating Destination Label Badge
    const displayLabel = entity.labelKey ? t(language, entity.labelKey) : entity.label;
    if (displayLabel) {
      this.renderPortalBadge(ctx, displayLabel, cx, renderY);
    }
  }

  /** Returns the cached `inner_outer_radius` key for a portal, allocating a new string only when its inputs change. */
  private resolvePortalCacheKey(portalId: string, inner: string, outer: string, radius: number): string {
    let entry = this.portalKeyCache.get(portalId);
    if (!entry || entry.inner !== inner || entry.outer !== outer || entry.radius !== radius) {
      entry = { inner, outer, radius, key: `${inner}_${outer}_${radius}` };
      this.portalKeyCache.set(portalId, entry);
    }
    return entry.key;
  }

  private renderPortalBadge(
    ctx: CanvasRenderingContext2D,
    displayLabel: string,
    cx: number,
    renderY: number
  ): void {
    ctx.save();
    ctx.font = "bold 11px system-ui, sans-serif";
    const textWidth = ctx.measureText(displayLabel).width;
    const badgeW = textWidth + 16;
    const badgeH = 20;
    const badgeX = cx - badgeW / 2;
    const badgeY = renderY - 28;

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fef08a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(displayLabel, cx, badgeY + badgeH / 2);
    ctx.restore();
  }

  private renderLever(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    tickCount: number,
    renderX: number,
    renderY: number
  ): void {
    const leverAtlasId = entity.structureId;
    if (leverAtlasId && this.atlasRenderer.hasAtlas(leverAtlasId)) {
      const rendered = this.atlasRenderer.render(ctx, {
        atlasId: leverAtlasId,
        animationName: entity.animationState || (entity.isActivated ? "active" : "inactive"),
        ticks: entity.animationTicks !== undefined ? entity.animationTicks : tickCount,
        x: renderX,
        y: renderY,
        width: entity.width,
        height: entity.height,
      });
      if (rendered) return;
    }

    ctx.fillStyle = "#5c3d2e";
    ctx.fillRect(renderX - 5, renderY + entity.height - 10, entity.width + 10, 10);

    ctx.lineWidth = 4;
    ctx.strokeStyle = "#c29547";
    ctx.beginPath();
    ctx.moveTo(renderX + entity.width / 2, renderY + entity.height - 5);

    if (entity.isActivated) {
      ctx.lineTo(renderX + entity.width + 10, renderY + 5);
    } else {
      ctx.lineTo(renderX - 10, renderY + 5);
    }
    ctx.stroke();

    ctx.fillStyle = entity.isActivated ? "#22c55e" : "#ef4444";
    ctx.beginPath();
    if (entity.isActivated) {
      ctx.arc(renderX + entity.width + 10, renderY + 5, 6, 0, Math.PI * 2);
    } else {
      ctx.arc(renderX - 10, renderY + 5, 6, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  private renderSolidPlatform(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    renderX: number,
    renderY: number
  ): void {
    if (this.renderTiled(ctx, entity, renderX, renderY)) return;
    ctx.fillStyle = entity.color || "#b35a38";
    ctx.fillRect(renderX, renderY, entity.width, entity.height);

    ctx.fillStyle = "#e2b653";
    ctx.fillRect(renderX, renderY, entity.width, 4);

    ctx.fillStyle = "rgba(0, 0, 0, 0.15)";
    for (let bx = renderX; bx < renderX + entity.width; bx += 40) {
      ctx.fillRect(bx, renderY, 2, entity.height);
    }
    for (let by = renderY; by < renderY + entity.height; by += 20) {
      ctx.fillRect(renderX, by, entity.width, 2);
    }
  }

  private renderOneWayPlatform(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    renderX: number,
    renderY: number
  ): void {
    if (this.renderTiled(ctx, entity, renderX, renderY)) return;
    ctx.fillStyle = entity.color || "#d98a55";
    ctx.fillRect(renderX, renderY, entity.width, entity.height);

    ctx.fillStyle = entity.borderColor || "#fde047";
    ctx.fillRect(renderX, renderY, entity.width, 4);

    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    for (let bx = renderX + 8; bx < renderX + entity.width - 8; bx += 22) {
      ctx.fillRect(bx, renderY + 4, 3, Math.max(6, entity.height - 4));
    }
  }

  /** Draws a column of tiled portcullis bays between `top` and `bottom`; the last tile is cut, not squashed. */
  private drawBays(
    ctx: CanvasRenderingContext2D,
    x: number,
    width: number,
    regionX: number,
    regionW: number,
    top: number,
    bottom: number,
    bayH: number,
    tickCount: number
  ): void {
    const r = this.region;
    for (let ty = top; ty < bottom; ty += bayH) {
      const visibleH = Math.min(bayH, bottom - ty);
      if (ty + visibleH <= 0) continue;
      r.regionX = regionX;
      r.regionW = regionW;
      r.regionY = PORTCULLIS_SLICES.bayY;
      r.regionH = (PORTCULLIS_SLICES.bayH * visibleH) / bayH;
      r.x = x;
      r.y = ty;
      r.width = width;
      r.height = visibleH;
      r.ticks = tickCount;
      this.atlasRenderer.renderRegion(ctx, r);
    }
  }

  /**
   * Gate solid drawn from the portcullis sheet: stone posts and lintel stay put while the iron grid
   * (bays and spikes) slides up into the lintel, clipped to the gate's closed rect. Falls back to the
   * procedural platform (which already shrinks with the collision height) when the atlas is missing.
   */
  private renderGate(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    tickCount: number,
    renderX: number,
    renderY: number
  ): void {
    const aspect = this.atlasRenderer.hasAtlas(PORTCULLIS_ATLAS_ID)
      ? this.atlasRenderer.getBodyAspect(PORTCULLIS_ATLAS_ID)
      : 0;
    if (aspect <= 0) {
      if (!isGateOpen(entity)) this.renderSolidPlatform(ctx, entity, renderX, renderY);
      return;
    }

    const x = Math.round(renderX);
    const y = Math.round(renderY);
    const w = Math.round(entity.width);
    const full = Math.round(gateFullHeight(entity));
    const layout = planPortcullis(w, aspect, this.gateLayout);
    const lift = gateLiftOffset(gateOpenProgress(entity), full);
    const postRegionW = PORTCULLIS_SLICES.postW;
    const gridX = x + layout.postW;
    const gridW = w - 2 * layout.postW;
    const r = this.region;
    r.atlasId = PORTCULLIS_ATLAS_ID;
    r.animationName = "closed";
    r.ticks = tickCount;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, full);
    ctx.clip();

    // stone posts, static
    this.drawBays(ctx, x, layout.postW, 0, postRegionW, y + layout.lintelH, y + full, layout.bayH, tickCount);
    this.drawBays(
      ctx,
      x + w - layout.postW,
      layout.postW,
      1 - postRegionW,
      postRegionW,
      y + layout.lintelH,
      y + full,
      layout.bayH,
      tickCount
    );

    // iron grid and spikes, lifted by the opening progress
    if (lift < full && gridW > 0) {
      const gridTop = y + layout.lintelH - lift;
      const gridBottom = y + full - layout.spikesH - lift;
      this.drawBays(ctx, gridX, gridW, postRegionW, 1 - 2 * postRegionW, gridTop, gridBottom, layout.bayH, tickCount);
      r.regionX = postRegionW;
      r.regionW = 1 - 2 * postRegionW;
      r.regionY = PORTCULLIS_SLICES.spikesY;
      r.regionH = PORTCULLIS_SLICES.spikesH;
      r.x = gridX;
      r.y = gridBottom;
      r.width = gridW;
      r.height = layout.spikesH;
      this.atlasRenderer.renderRegion(ctx, r);
    }

    // lintel on top hides the grid as it slides in
    r.regionX = 0;
    r.regionW = 1;
    r.regionY = 0;
    r.regionH = PORTCULLIS_SLICES.lintelH;
    r.x = x;
    r.y = y;
    r.width = w;
    r.height = layout.lintelH;
    this.atlasRenderer.renderRegion(ctx, r);

    ctx.restore();
  }

  /** Thorn strip tiled along the hazard width; procedural spikes when the atlas is missing. */
  private renderHazard(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    tickCount: number,
    renderX: number,
    renderY: number
  ): void {
    const aspect = this.atlasRenderer.hasAtlas(HAZARD_ATLAS_ID) ? this.atlasRenderer.getBodyAspect(HAZARD_ATLAS_ID) : 0;
    const count = hazardTileCount(entity.width, entity.height, aspect);
    if (count > 0) {
      const step = entity.width / count;
      const o = this.hazardOptions;
      const tileH = Math.min(entity.height, step / aspect);
      o.y = renderY + entity.height - tileH;
      o.height = tileH;
      o.width = step;
      let drawn = true;
      for (let i = 0; i < count && drawn; i++) {
        o.x = renderX + i * step;
        o.ticks = tickCount + i * 7;
        drawn = this.atlasRenderer.render(ctx, o);
      }
      if (drawn) return;
    }
    this.renderHazardSpikes(ctx, entity, renderX, renderY);
  }

  private renderHazardSpikes(
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    renderX: number,
    renderY: number
  ): void {
    const width = entity.width;
    const height = entity.height;
    const spikeWidth = 20;
    const numSpikes = Math.ceil(width / spikeWidth);

    ctx.fillStyle = "#e06c35";
    for (let i = 0; i < numSpikes; i++) {
      const sx = renderX + i * spikeWidth;
      const sy = renderY + height;

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + spikeWidth / 2, renderY);
      ctx.lineTo(sx + spikeWidth, sy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(sx + spikeWidth / 3, sy);
      ctx.lineTo(sx + spikeWidth / 2, renderY + height * 0.3);
      ctx.lineTo(sx + (2 * spikeWidth) / 3, sy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e06c35";
    }
  }
}

export const defaultStructureRenderer = new StructureRenderer();
