import { ISectionParser } from "./ISectionParser";
import { IStateMapping } from "../types";
import { isSafeKey } from "../../../utils/safeKeys";

export class StateMappingParser implements ISectionParser<IStateMapping | undefined> {
  public readonly sectionName = "states";

  public canParse(raw: unknown): boolean {
    if (typeof raw !== "object" || raw === null) return false;
    const doc = raw as Record<string, unknown>;
    return !!doc.states && typeof doc.states === "object";
  }

  public parse(raw: unknown): IStateMapping | undefined {
    if (!this.canParse(raw)) return undefined;

    const doc = raw as Record<string, unknown>;
    const rawStates = typeof doc.states === "object" && doc.states !== null
      ? doc.states as Record<string, unknown>
      : {};

    const states: Record<string, { animation: string }> = {};

    Object.keys(rawStates).filter(isSafeKey).forEach((stateKey) => {
      const stateItem = rawStates[stateKey];
      if (typeof stateItem === "object" && stateItem !== null) {
        const animation = (stateItem as Record<string, unknown>).animation;
        if (animation) states[stateKey] = { animation: String(animation) };
      } else if (typeof stateItem === "string") {
        states[stateKey] = { animation: stateItem };
      }
    });

    return Object.keys(states).length > 0 ? { states } : undefined;
  }
}

export const defaultStateMappingParser = new StateMappingParser();
