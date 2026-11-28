import { ISectionParser } from "./ISectionParser";
import { IInfoFrames } from "../types";
import { isSafeKey } from "../../../utils/safeKeys";

export class InfoFramesParser implements ISectionParser<IInfoFrames | undefined> {
  public readonly sectionName = "infoFrames";

  public canParse(raw: unknown): boolean {
    if (typeof raw !== "object" || raw === null) return false;
    const doc = raw as Record<string, unknown>;
    const animations = typeof doc.animations === "object" && doc.animations !== null
      ? doc.animations as Record<string, unknown>
      : {};
    return !!doc.infoFrames || !!animations.bestiary;
  }

  public parse(raw: unknown): IInfoFrames | undefined {
    if (!this.canParse(raw)) return undefined;

    const doc = raw as Record<string, unknown>;
    const infoFrames: Record<string, number> = {};

    // 1. Direct infoFrames mapping (e.g. structures, gateways)
    if (typeof doc.infoFrames === "object" && doc.infoFrames !== null) {
      const rawInfoFrames = doc.infoFrames as Record<string, unknown>;
      Object.keys(rawInfoFrames).forEach((key) => {
        if (!isSafeKey(key)) return;
        const val = Number(rawInfoFrames[key]);
        if (!isNaN(val)) {
          infoFrames[key] = val;
        }
      });
    }

    // 2. Bestiary animation track extraction (e.g. enemies, training dummy)
    const animations = typeof doc.animations === "object" && doc.animations !== null
      ? doc.animations as Record<string, unknown>
      : {};
    if (animations.bestiary) {
      infoFrames["bestiary_default"] = 0;
    }

    return Object.keys(infoFrames).length > 0 ? { infoFrames } : undefined;
  }
}

export const defaultInfoFramesParser = new InfoFramesParser();
