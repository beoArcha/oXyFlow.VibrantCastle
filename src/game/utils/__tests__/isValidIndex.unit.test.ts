import { describe, it, expect } from "bun:test";
import { isValidIndex } from "../isValidIndex";

describe("isValidIndex", () => {
  it("accepts the first and last element of a non-empty array", () => {
    expect(isValidIndex(0, 3)).toBe(true);
    expect(isValidIndex(2, 3)).toBe(true);
  });

  it("rejects the position one past the end", () => {
    expect(isValidIndex(3, 3)).toBe(false);
  });

  it("rejects any index on an empty array", () => {
    expect(isValidIndex(0, 0)).toBe(false);
  });

  it("rejects negative indices, including -1 (which .at() would wrongly map to the last element)", () => {
    expect(isValidIndex(-1, 3)).toBe(false);
    expect(isValidIndex(-3, 3)).toBe(false);
  });

  it("rejects fractional indices", () => {
    expect(isValidIndex(0.5, 3)).toBe(false);
    expect(isValidIndex(1.0000001, 3)).toBe(false);
  });

  it("rejects non-finite indices", () => {
    expect(isValidIndex(Number.NaN, 3)).toBe(false);
    expect(isValidIndex(Number.POSITIVE_INFINITY, 3)).toBe(false);
  });
});
