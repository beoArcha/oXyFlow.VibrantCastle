import { ISectionParser } from "./ISectionParser";
import { IVariantsConfig, IVariantTier } from "../types";
import { AssetQuality } from "../../../types";

export class VariantsParser implements ISectionParser<IVariantsConfig> {
  public readonly sectionName = "variants";

  public canParse(raw: unknown): boolean {
    if (typeof raw !== "object" || raw === null) return false;
    const doc = raw as Record<string, unknown>;
    return !!doc.variants || !!doc.atlas;
  }

  public parse(raw: unknown): IVariantsConfig {
    const doc = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const rawVariants = typeof doc.variants === "object" && doc.variants !== null
      ? doc.variants as Record<string, unknown>
      : {};

    const atlas = typeof doc.atlas === "object" && doc.atlas !== null
      ? doc.atlas as Record<string, unknown>
      : {};
    const baseWidth = Number(atlas.cellWidth) || 64;
    const baseHeight = Number(atlas.cellHeight) || 64;

    const parseTier = (quality: AssetQuality, defaultScale: number): IVariantTier => {
      const tier = rawVariants[quality];
      if (typeof tier === "object" && tier !== null) {
        const tierValues = tier as Record<string, unknown>;
        return {
          cellWidth: Math.max(1, Number(tierValues.cellWidth) || Math.round(baseWidth * defaultScale)),
          cellHeight: Math.max(1, Number(tierValues.cellHeight) || Math.round(baseHeight * defaultScale)),
          scale: Number(tierValues.scale) > 0 ? Number(tierValues.scale) : defaultScale,
        };
      }

      return {
        cellWidth: Math.round(baseWidth * defaultScale),
        cellHeight: Math.round(baseHeight * defaultScale),
        scale: defaultScale,
      };
    };

    return {
      variants: {
        low: parseTier("low", 0.67),
        mid: parseTier("mid", 1.0),
        high: parseTier("high", 1.5),
      },
    };
  }
}

export const defaultVariantsParser = new VariantsParser();
