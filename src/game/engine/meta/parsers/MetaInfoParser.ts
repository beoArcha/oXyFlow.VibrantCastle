import { ISectionParser } from "./ISectionParser";
import { IMetaInfo, EntityType } from "../types";

export class MetaInfoParser implements ISectionParser<IMetaInfo> {
  public readonly sectionName = "info";

  public canParse(raw: unknown): boolean {
    return typeof raw === "object" && raw !== null;
  }

  public parse(raw: unknown): IMetaInfo {
    if (!this.canParse(raw)) {
      return {
        id: "unknown",
        entityType: "humanoid",
        version: "1.0",
        description: "",
      };
    }

    const doc = raw as Record<string, unknown>;
    const idValue = doc.id || doc.characterId || doc.entityId;
    const id = idValue ? String(idValue) : "unnamed_entity";
    const entityType: EntityType = typeof doc.entityType === "string" && doc.entityType !== "" ? doc.entityType : "humanoid";
    const version = String(doc.version || "1.0");
    const description = String(doc.description || "");

    return {
      id,
      entityType,
      version,
      description,
      characterId: typeof doc.characterId === "string" ? doc.characterId : undefined,
      entityId: typeof doc.entityId === "string" ? doc.entityId : undefined,
    };
  }
}

export const defaultMetaInfoParser = new MetaInfoParser();
