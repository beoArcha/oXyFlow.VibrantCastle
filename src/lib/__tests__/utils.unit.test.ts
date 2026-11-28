import { describe, it, expect } from "bun:test";
import { escapeRegExp } from "../utils";

describe("escapeRegExp Unit Tests", () => {
  it("escapes every RegExp metacharacter", () => {
    // Arrange
    const token = ".*+?^${}()|[]\\";

    // Act
    const escaped = escapeRegExp(token);

    // Assert
    expect(escaped).toBe("\\.\\*\\+\\?\\^\\$\\{\\}\\(\\)\\|\\[\\]\\\\");
  });

  it("returns plain text unchanged", () => {
    // Arrange
    const token = "Player1_high";

    // Act & Assert
    expect(escapeRegExp(token)).toBe("Player1_high");
  });

  it("matches the token literally inside a pattern", () => {
    // Arrange
    const pattern = new RegExp(`^a${escapeRegExp("b.c")}$`);

    // Act & Assert
    expect(pattern.test("ab.c")).toBe(true);
    expect(pattern.test("abxc")).toBe(false);
  });
});
