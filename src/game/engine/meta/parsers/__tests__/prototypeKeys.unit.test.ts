import { describe, it, expect } from "bun:test";
import { defaultAnimationTracksParser } from "../AnimationTracksParser";
import { defaultStateMappingParser } from "../StateMappingParser";

describe("meta parsers ignore prototype keys from parsed JSON", () => {
  it("drops a __proto__ animation track and keeps the ordinary one", () => {
    const raw: unknown = JSON.parse('{"animations":{"__proto__":{"row":2},"idle":{"row":1}}}');

    const result = defaultAnimationTracksParser.parse(raw);

    expect(Object.keys(result.animations)).toEqual(["idle"]);
    expect(result.animations.idle.row).toBe(1);
    expect(Object.getPrototypeOf(result.animations)).toBe(Object.prototype);
  });

  it("drops a __proto__ state and keeps the ordinary one", () => {
    const raw: unknown = JSON.parse('{"states":{"__proto__":{"animation":"x"},"idle":"idle_anim"}}');

    const result = defaultStateMappingParser.parse(raw);

    expect(result?.states).toEqual({ idle: { animation: "idle_anim" } });
    expect(Object.getPrototypeOf(result?.states)).toBe(Object.prototype);
  });
});
