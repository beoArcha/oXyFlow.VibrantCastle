/**
 * Minimal shape shared by drawable image sources: `HTMLImageElement` and `ImageBitmap`.
 * Non-extensible bitmaps carry no `complete` / `naturalWidth` (see attachBitmapImageMetrics),
 * so readiness falls back to their pixel `width` / `height`.
 */
export interface DrawableSizeSource {
  readonly width: number;
  readonly height: number;
  readonly complete?: boolean;
  readonly naturalWidth?: number;
  readonly naturalHeight?: number;
}

function hasImageMetrics(source: DrawableSizeSource): boolean {
  return "complete" in source || "naturalWidth" in source;
}

/** Natural (world-space) width; falls back to the pixel width for bitmaps without metrics. */
export function resolveNaturalWidth(source: DrawableSizeSource): number {
  return source.naturalWidth ?? source.width;
}

/** Natural (world-space) height; falls back to the pixel height for bitmaps without metrics. */
export function resolveNaturalHeight(source: DrawableSizeSource): number {
  return source.naturalHeight ?? source.height;
}

/**
 * True when the source can be drawn: an image element must be decoded (`complete`) with a non-zero
 * natural size; a bitmap without image metrics is ready when its pixel size is non-zero.
 */
export function isDrawableReady(source: DrawableSizeSource | null | undefined): source is DrawableSizeSource {
  if (!source) return false;
  if (!hasImageMetrics(source)) return source.width > 0 && source.height > 0;
  return source.complete === true && resolveNaturalWidth(source) > 0 && resolveNaturalHeight(source) > 0;
}
