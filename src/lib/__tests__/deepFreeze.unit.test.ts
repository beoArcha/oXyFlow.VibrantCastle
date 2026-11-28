import { describe, it, expect } from "bun:test";
import { deepFreeze } from "../deepFreeze";

describe("deepFreeze", () => {
  it("should freeze nested objects and arrays when given a plain-data tree", () => {
    // Arrange
    const value = { items: [{ id: "a" }, null], meta: { tags: ["x"] } };

    // Act
    const frozen = deepFreeze(value);

    // Assert
    expect(frozen).toBe(value);
    expect(Object.isFrozen(frozen.items)).toBe(true);
    expect(Object.isFrozen(frozen.items[0])).toBe(true);
    expect(Object.isFrozen(frozen.meta.tags)).toBe(true);
  });

  it("should return primitives unchanged when given a non-object", () => {
    // Arrange
    const value = 42;

    // Act
    const result = deepFreeze(value);

    // Assert
    expect(result).toBe(42);
  });
});
