import { ISectionParser } from "./ISectionParser";
import { ISpatialLayout, FacingDirection } from "../types";

export class SpatialLayoutParser implements ISectionParser<ISpatialLayout> {
  public readonly sectionName = "layout";

  public canParse(raw: unknown): boolean {
    return typeof raw === "object" && raw !== null;
  }

  public parse(raw: unknown): ISpatialLayout {
    const doc = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
    const layout = typeof doc.layout === "object" && doc.layout !== null
      ? doc.layout as Record<string, unknown>
      : {};

    const ordering: string[] = Array.isArray(layout.ordering)
      ? layout.ordering
      : doc.animations
      ? Object.keys(doc.animations)
      : ["idle"];

    // Origin resolution
    const originRaw = typeof layout.origin === "object" && layout.origin !== null
      ? layout.origin as Record<string, unknown>
      : {};
    const normalizedOrigin = typeof originRaw.normalized === "object" && originRaw.normalized !== null
      ? originRaw.normalized as Record<string, unknown>
      : {};
    const anchorData = typeof doc.anchor === "object" && doc.anchor !== null
      ? doc.anchor as Record<string, unknown>
      : {};
    const originType = String(
      originRaw.type || (doc.entityType === "creature" ? "center" : "feet")
    );

    const normX = Number(normalizedOrigin.x ?? anchorData.x ?? 0.5);
    const defaultY = originType === "center" ? 0.55 : 1.0;
    const normY = Number(normalizedOrigin.y ?? anchorData.y ?? defaultY);

    // Natural facing resolution
    const naturalFacing: FacingDirection =
      doc.naturalFacing === "left" || doc.defaultFacing === "left" ? "left" : "right";
    const defaultFacing: FacingDirection =
      doc.defaultFacing === "left" || doc.defaultFacing === "right" ? doc.defaultFacing : naturalFacing;

    const anchor = doc.anchor
      ? { x: Number(anchorData.x) || normX, y: Number(anchorData.y) || normY }
      : { x: normX, y: normY };

    return {
      ordering,
      origin: {
        type: originType,
        normalized: {
          x: normX,
          y: normY,
        },
      },
      naturalFacing,
      defaultFacing,
      anchor,
    };
  }
}

export const defaultSpatialLayoutParser = new SpatialLayoutParser();
