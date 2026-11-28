import { describe, it, expect } from "bun:test";
import path from "path";
import { REPO_ROOT, repoPath } from "../repoPath";

describe("repoPath Helper Unit Tests", () => {
  it("resolves a nested path inside the repository root", () => {
    // Arrange
    const segments = ["src", "game", "types.ts"];

    // Act
    const resolved = repoPath(...segments);

    // Assert
    expect(resolved).toBe(path.join(REPO_ROOT, "src", "game", "types.ts"));
  });

  it("returns the repository root when called without segments", () => {
    // Arrange & Act
    const resolved = repoPath();

    // Assert
    expect(resolved).toBe(REPO_ROOT);
  });

  it("rejects a parent-directory traversal that leaves the root", () => {
    // Arrange
    const traversal = ["..", "..", "etc", "passwd"];

    // Act & Assert
    expect(() => repoPath(...traversal)).toThrow(TypeError);
  });

  it("rejects a traversal hidden in the middle of the segments", () => {
    // Arrange
    const segments = ["src", "..", "..", "outside.txt"];

    // Act & Assert
    expect(() => repoPath(...segments)).toThrow(TypeError);
  });

  it("rejects an absolute path segment outside the root", () => {
    // Arrange
    const absolute = path.resolve(REPO_ROOT, "..", "elsewhere");

    // Act & Assert
    expect(() => repoPath(absolute)).toThrow(TypeError);
  });

  it("accepts a file whose name starts with two dots", () => {
    // Arrange
    const name = "..cache.json";

    // Act
    const resolved = repoPath("src", name);

    // Assert
    expect(resolved).toBe(path.join(REPO_ROOT, "src", name));
  });
});
