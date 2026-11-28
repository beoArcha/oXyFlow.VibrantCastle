import { describe, expect, it } from "bun:test";
import path from "node:path";
import {
  isInsideDirectory,
  resolveCharacterAssetRequest,
} from "../lib/characterAssetGuard";

const BASE = path.resolve("/repo/src/assets/characters");

function fileSet(...files: string[]): (absolutePath: string) => boolean {
  const known = new Set(files.map((f) => path.resolve(BASE, f)));
  return (absolutePath) => known.has(absolutePath);
}

describe("character asset path guard", () => {
  it("resolves a valid asset inside the base directory", () => {
    // Arrange
    const isFile = fileSet("aurelia/aurelia_main.png");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/aurelia_main.png?v=2", isFile);

    // Assert
    expect(result).toEqual({ kind: "found", filePath: path.resolve(BASE, "aurelia/aurelia_main.png") });
  });

  it("rejects a plain parent-directory traversal", () => {
    // Arrange
    const isFile = fileSet("../../../package.json");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/../../../package.json", isFile);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("rejects a URL-encoded traversal", () => {
    // Arrange
    const isFile = fileSet("../../../package.json");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/%2e%2e%2f%2e%2e%2fpackage.json", isFile);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("rejects an absolute path smuggled into the request", () => {
    // Arrange
    const isFile = fileSet();

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/%2Fetc%2Fpasswd.png", isFile);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("rejects extensions other than png and json", () => {
    // Arrange
    const isFile = fileSet("aurelia/notes.txt");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/notes.txt", isFile);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("reports malformed percent-encoding", () => {
    // Arrange
    const isFile = fileSet();

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/%E0%A4%A.png", isFile);

    // Assert
    expect(result).toEqual({ kind: "malformed" });
  });

  it("resolves an alias to the level-named file", () => {
    // Arrange
    const isFile = fileSet("aurelia/aurelia_level_1_low.png");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/aurelia_1_low.png", isFile);

    // Assert
    expect(result).toEqual({ kind: "found", filePath: path.resolve(BASE, "aurelia/aurelia_level_1_low.png") });
  });

  it("reports a missing file inside the base as missing, not forbidden", () => {
    // Arrange
    const isFile = fileSet();

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/none.png", isFile);

    // Assert
    expect(result).toEqual({ kind: "missing" });
  });
});

describe("isInsideDirectory", () => {
  it("accepts the base itself and nested paths", () => {
    expect(isInsideDirectory(BASE, BASE)).toBe(true);
    expect(isInsideDirectory(BASE, path.join(BASE, "aurelia", "x.png"))).toBe(true);
  });

  it("accepts a file whose name starts with two dots", () => {
    expect(isInsideDirectory(BASE, path.join(BASE, "..notes.png"))).toBe(true);
  });

  it("rejects siblings and parents", () => {
    expect(isInsideDirectory(BASE, path.resolve(BASE, ".."))).toBe(false);
    expect(isInsideDirectory(BASE, path.resolve("/repo/src/assets/characters-evil/x.png"))).toBe(false);
  });
});
