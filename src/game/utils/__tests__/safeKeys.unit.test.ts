import { describe, it, expect } from "bun:test";
import { isSafeKey, ownGet } from "../safeKeys";
import { getLocation } from "../../locations/registry";

describe("isSafeKey", () => {
  it("rejects the prototype keys", () => {
    expect(isSafeKey("__proto__")).toBe(false);
    expect(isSafeKey("constructor")).toBe(false);
    expect(isSafeKey("prototype")).toBe(false);
  });

  it("accepts ordinary keys, including ones that only contain a prototype name", () => {
    expect(isSafeKey("idle")).toBe(true);
    expect(isSafeKey("constructor_1")).toBe(true);
    expect(isSafeKey("__proto___1")).toBe(true);
  });
});

describe("ownGet", () => {
  it("returns the value of an own property", () => {
    const record: Record<string, number> = { idle: 3 };
    expect(ownGet(record, "idle")).toBe(3);
  });

  it("returns undefined for inherited names instead of Object.prototype members", () => {
    const record: Record<string, number> = {};
    expect(ownGet(record, "constructor")).toBeUndefined();
    expect(ownGet(record, "toString")).toBeUndefined();
    expect(ownGet(record, "__proto__")).toBeUndefined();
  });

  it("returns undefined for a missing key", () => {
    expect(ownGet({ a: 1 }, "b")).toBeUndefined();
  });
});

describe("registry lookups with an unknown or prototype id", () => {
  it("falls back to the default location for an unknown id", () => {
    expect(getLocation("no_such_location")).toBe(getLocation("another_missing_location"));
  });

  it("falls back to the default location for an inherited id such as constructor", () => {
    const fallback = getLocation("no_such_location");
    expect(getLocation("constructor")).toBe(fallback);
    expect(getLocation("__proto__")).toBe(fallback);
  });
});
