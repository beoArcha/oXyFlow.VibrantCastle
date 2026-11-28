import { ISlicingStrategy, SlicingContext } from "./ISlicingStrategy";
import { defaultGridCountSlicingStrategy } from "./GridCountSlicingStrategy";
import { defaultCellSizeSlicingStrategy } from "./CellSizeSlicingStrategy";
import { defaultFreeformRectSlicingStrategy } from "./FreeformRectSlicingStrategy";
import { defaultAutoIslandSlicingStrategy } from "./AutoIslandSlicingStrategy";
import { IPixelBuffer } from "./BackgroundProcessor";
import { LoggerManager, ILogger } from "@lib/logger";
import {
  SlicingMethod,
  ResolvedFrameRect,
  IAtlasBackgroundConfig,
} from "../types";

export interface AtlasSlicingEngineDependencies {
  strategies?: Map<SlicingMethod, ISlicingStrategy>;
  logger?: ILogger;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSlicingMethod(value: unknown): value is SlicingMethod {
  return (
    value === "by_count" ||
    value === "by_cell_size" ||
    value === "freeform_rects" ||
    value === "auto_islands"
  );
}

function isBackgroundConfig(value: unknown): value is IAtlasBackgroundConfig {
  if (!isRecord(value)) return false;
  return value.mode === "transparent" || value.mode === "color" || value.mode === "solid";
}

/**
 * Automatically resolves frame geometry across multiple slicing paradigms.
 */
export class AtlasSlicingEngine {
  private readonly strategies: Map<SlicingMethod, ISlicingStrategy>;
  private readonly logger: ILogger;

  constructor(deps: AtlasSlicingEngineDependencies = {}) {
    this.strategies = deps.strategies || new Map<SlicingMethod, ISlicingStrategy>();
    this.logger = deps.logger || LoggerManager.getInstance().getLogger("AtlasSlicing");

    if (!this.strategies.has("by_count")) {
      this.strategies.set("by_count", defaultGridCountSlicingStrategy);
    }
    if (!this.strategies.has("by_cell_size")) {
      this.strategies.set("by_cell_size", defaultCellSizeSlicingStrategy);
    }
    if (!this.strategies.has("freeform_rects")) {
      this.strategies.set("freeform_rects", defaultFreeformRectSlicingStrategy);
    }
    if (!this.strategies.has("auto_islands")) {
      this.strategies.set("auto_islands", defaultAutoIslandSlicingStrategy);
    }
  }

  public registerStrategy(strategy: ISlicingStrategy): void {
    this.strategies.set(strategy.method, strategy);
  }

  public getStrategy(method: SlicingMethod): ISlicingStrategy {
    const s = this.strategies.get(method);
    if (!s) {
      // Fallback to by_count
      return this.strategies.get("by_count") || defaultGridCountSlicingStrategy;
    }
    return s;
  }

  /**
   * Resolves all frame bounding rectangles for any metadata document and actual texture size.
   */
  public resolveFrames(
    metaDoc: unknown,
    textureWidth: number,
    textureHeight: number,
    pixelBuffer?: IPixelBuffer
  ): ResolvedFrameRect[] {
    const safeW = Math.max(1, textureWidth || 1);
    const safeH = Math.max(1, textureHeight || 1);
    const doc = isRecord(metaDoc) ? metaDoc : undefined;

    // Extract animations dictionary (supports both unified & nested structures)
    let animations = doc && isRecord(doc.animations) ? doc.animations : undefined;
    if (animations && isRecord(animations.animations)) {
      animations = animations.animations;
    }

    const layout = doc && isRecord(doc.layout) ? doc.layout : undefined;
    const backgroundConfig = doc && isBackgroundConfig(doc.backgroundConfig) ? doc.backgroundConfig : undefined;

    const context: SlicingContext = {
      textureWidth: safeW,
      textureHeight: safeH,
      animations,
      layout,
      pixelBuffer,
      backgroundConfig,
    };

    const startTime = performance.now();
    const slicing = doc && isRecord(doc.slicing) ? doc.slicing : undefined;
    const rawMethod = slicing?.method;
    let result: ResolvedFrameRect[];

    // 1. Explicit slicing config
    if (slicing && rawMethod) {
      result = this.resolveWithSlicing(slicing, rawMethod, doc?.atlas, context);
    } else if (doc && isRecord(doc.frameRects)) {
      result = this.resolvePackedFrameRects(doc, doc.frameRects, context, safeW, safeH);
    } else {
      // 2. Default backward-compatible fallback: by_count using atlas grid
      const defaultStrategy = this.getStrategy("by_count");
      result = defaultStrategy.slice(context, doc?.atlas);
    }

    const resolvedMethod = typeof rawMethod === "string" && rawMethod ? rawMethod : "by_count";
    const elapsedMs = Number((performance.now() - startTime).toFixed(2));
    this.logger.debug(
      `Resolved ${result.length} frames via strategy '${resolvedMethod}' in ${elapsedMs}ms`,
      {
        method: resolvedMethod,
        framesCount: result.length,
        elapsedMs,
        textureWidth: safeW,
        textureHeight: safeH,
      }
    );

    return result;
  }

  private resolveWithSlicing(
    slicing: Record<string, unknown>,
    rawMethod: unknown,
    atlas: unknown,
    context: SlicingContext
  ): ResolvedFrameRect[] {
    const method: SlicingMethod = isSlicingMethod(rawMethod) ? rawMethod : "by_count";
    const strategy = this.getStrategy(method);

    if (method === "by_cell_size") {
      return strategy.slice(context, slicing.cellSize);
    }
    if (method === "freeform_rects") {
      return strategy.slice(context, slicing.frames ?? slicing);
    }
    if (method === "by_count") {
      return strategy.slice(context, slicing.grid || atlas);
    }
    if (method === "auto_islands") {
      // If pre-computed bounding boxes exist in slicing.frames, use them directly (zero runtime CPU flood-fill!)
      if (isRecord(slicing.frames) && Object.keys(slicing.frames).length > 0) {
        return this.getStrategy("freeform_rects").slice(context, slicing.frames);
      }
      return strategy.slice(context, slicing.autoIslands || slicing);
    }
    return strategy.slice(context, slicing);
  }

  private resolvePackedFrameRects(
    doc: Record<string, unknown>,
    frameRects: Record<string, unknown>,
    context: SlicingContext,
    sheetW: number,
    sheetH: number
  ): ResolvedFrameRect[] {
    const variants = isRecord(doc.variants) ? doc.variants : undefined;
    const highVariant = variants && isRecord(variants.high) ? variants.high : undefined;
    const refW = typeof highVariant?.sheetWidth === "number" ? highVariant.sheetWidth : sheetW;
    const refH = typeof highVariant?.sheetHeight === "number" ? highVariant.sheetHeight : sheetH;
    const scaleX = refW > 0 ? sheetW / refW : 1;
    const scaleY = refH > 0 ? sheetH / refH : 1;

    const defaultStrategy = this.getStrategy("by_count");
    const gridFallback = defaultStrategy.slice(context, doc.atlas);
    const anims = context.animations ?? {};
    const resolved: ResolvedFrameRect[] = [];

    for (const [trackName, trackData] of Object.entries(anims)) {
      if (!isRecord(trackData)) continue;
      const frameCount = Math.max(1, Number(trackData.frames) || 1);
      const row = Number(trackData.row) || 0;
      const trackFrames: ResolvedFrameRect[] = [];
      let allPresent = true;

      for (let f = 0; f < frameCount; f++) {
        const entry = frameRects[`${trackName}_${f}`];
        if (!isRecord(entry)) {
          allPresent = false;
          break;
        }
        const rawW = typeof entry.width === "number" ? entry.width : typeof entry.w === "number" ? entry.w : 0;
        const rawH = typeof entry.height === "number" ? entry.height : typeof entry.h === "number" ? entry.h : 0;
        const rawX = typeof entry.x === "number" ? entry.x : 0;
        const rawY = typeof entry.y === "number" ? entry.y : 0;
        if (rawW <= 0 || rawH <= 0) {
          allPresent = false;
          break;
        }
        const pivot =
          isRecord(entry.pivot) && typeof entry.pivot.x === "number" && typeof entry.pivot.y === "number"
            ? { x: entry.pivot.x, y: entry.pivot.y }
            : undefined;
        trackFrames.push({
          id: `${trackName}_${f}`,
          trackName,
          frameIndex: f,
          row,
          x: Math.round(rawX * scaleX),
          y: Math.round(rawY * scaleY),
          width: Math.max(1, Math.round(rawW * scaleX)),
          height: Math.max(1, Math.round(rawH * scaleY)),
          pivot,
        });
      }

      if (allPresent) {
        resolved.push(...trackFrames);
      } else {
        resolved.push(...gridFallback.filter((frame) => frame.trackName === trackName));
      }
    }

    return resolved;
  }

  /**
   * Hit tests a texture pixel coordinate against the resolved frame list.
   */
  public findFrameAt(
    x: number,
    y: number,
    frames: readonly ResolvedFrameRect[]
  ): ResolvedFrameRect | null {
    for (let i = frames.length - 1; i >= 0; i--) {
      const f = frames[i];
      if (x >= f.x && x < f.x + f.width && y >= f.y && y < f.y + f.height) {
        return f;
      }
    }
    return null;
  }
}

export const defaultAtlasSlicingEngine = new AtlasSlicingEngine();
