import { ISectionParser } from "./ISectionParser";
import { IAtlasGrid } from "../types";

export class AtlasGridParser implements ISectionParser<IAtlasGrid> {
  public readonly sectionName = "atlas";

  public canParse(raw: unknown): boolean {
    if (typeof raw !== "object" || raw === null) return false;
    const doc = raw as Record<string, unknown>;
    return !!doc.atlas || !!doc.columns;
  }

  public parse(raw: unknown): IAtlasGrid {
    const doc = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const atlas = (typeof doc.atlas === "object" && doc.atlas !== null ? doc.atlas : doc) as Record<string, unknown>;

    const columns = Math.max(1, Number(atlas.columns) || 6);
    const rows = Math.max(1, Number(atlas.rows) || 4);

    // Fallbacks for cellWidth / cellHeight from variants if not specified at atlas level
    const variants = typeof doc.variants === "object" && doc.variants !== null
      ? doc.variants as Record<string, unknown>
      : {};
    const midVariant = typeof variants.mid === "object" && variants.mid !== null
      ? variants.mid as Record<string, unknown>
      : undefined;
    const highVariant = typeof variants.high === "object" && variants.high !== null
      ? variants.high as Record<string, unknown>
      : undefined;
    const lowVariant = typeof variants.low === "object" && variants.low !== null
      ? variants.low as Record<string, unknown>
      : undefined;

    const fallbackWidth =
      Number(highVariant?.cellWidth) || Number(midVariant?.cellWidth) || Number(lowVariant?.cellWidth) || 64;
    const fallbackHeight =
      Number(highVariant?.cellHeight) || Number(midVariant?.cellHeight) || Number(lowVariant?.cellHeight) || 64;

    const cellWidth = Math.max(1, Number(atlas.cellWidth) || fallbackWidth);
    const cellHeight = Math.max(1, Number(atlas.cellHeight) || fallbackHeight);

    const spacing = Math.max(0, Number(atlas.spacing) || 0);
    const safeMargin = Math.max(0, Number(atlas.safeMargin) || 0);
    const background = String(atlas.background || "transparent");
    const image = atlas.image ? String(atlas.image) : undefined;
    const noOverflow = atlas.noOverflow !== undefined ? Boolean(atlas.noOverflow) : true;
    const noOverlap = atlas.noOverlap !== undefined ? Boolean(atlas.noOverlap) : true;

    return {
      columns,
      rows,
      cellWidth,
      cellHeight,
      spacing,
      safeMargin,
      background,
      image,
      noOverflow,
      noOverlap,
    };
  }
}

export const defaultAtlasGridParser = new AtlasGridParser();
