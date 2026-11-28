import { ISectionParser } from "./ISectionParser";
import { IInteractionConfig, IInteractionTrigger, IInteractionEffects } from "../types";

export class InteractionParser implements ISectionParser<IInteractionConfig | undefined> {
  public readonly sectionName = "interaction";

  public canParse(raw: unknown): boolean {
    if (typeof raw !== "object" || raw === null) return false;
    const doc = raw as Record<string, unknown>;
    return !!doc.interaction;
  }

  public parse(raw: unknown): IInteractionConfig | undefined {
    if (!this.canParse(raw)) return undefined;

    const doc = raw as Record<string, unknown>;
    const rawInteraction = typeof doc.interaction === "object" && doc.interaction !== null
      ? doc.interaction as Record<string, unknown>
      : {};

    const type = String(rawInteraction.type || "generic_interaction");

    let trigger: IInteractionTrigger | undefined;
    if (typeof rawInteraction.trigger === "object" && rawInteraction.trigger !== null) {
      const rawTrigger = rawInteraction.trigger as Record<string, unknown>;
      trigger = {
        onPlayerEnterRadius: Boolean(rawTrigger.onPlayerEnterRadius),
        onPlayerInteract: Boolean(rawTrigger.onPlayerInteract),
        radius: Number(rawTrigger.radius) || 100,
      };
    }

    let effects: IInteractionEffects | undefined;
    if (typeof rawInteraction.effects === "object" && rawInteraction.effects !== null) {
      effects = { ...(rawInteraction.effects as IInteractionEffects) };
    }

    return {
      type,
      trigger,
      effects,
    };
  }
}

export const defaultInteractionParser = new InteractionParser();
