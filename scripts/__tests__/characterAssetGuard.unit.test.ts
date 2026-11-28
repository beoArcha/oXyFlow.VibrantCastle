import { describe, expect, it } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  isInsideDirectory,
  resolveCharacterAssetRequest,
} from "../lib/characterAssetGuard";

const BASE = path.resolve("/repo/src/assets/characters");
const identityRealpath = (absolutePath: string): string => absolutePath;

function fileSet(...files: string[]): (absolutePath: string) => boolean {
  const known = new Set(files.map((f) => path.resolve(BASE, f)));
  return (absolutePath) => known.has(absolutePath);
}

describe("character asset path guard", () => {
  it("resolves a valid asset inside the base directory", () => {
    // Arrange
    const isFile = fileSet("aurelia/aurelia_main.png");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/aurelia_main.png?v=2", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "found", filePath: path.resolve(BASE, "aurelia/aurelia_main.png") });
  });

  it("rejects a plain parent-directory traversal", () => {
    // Arrange
    const isFile = fileSet("../../../package.json");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/../../../package.json", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("rejects a URL-encoded traversal", () => {
    // Arrange
    const isFile = fileSet("../../../package.json");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/%2e%2e%2f%2e%2e%2fpackage.json", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("rejects an absolute path smuggled into the request", () => {
    // Arrange
    const isFile = fileSet();

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/%2Fetc%2Fpasswd.png", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("rejects extensions other than png and json", () => {
    // Arrange
    const isFile = fileSet("aurelia/notes.txt");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/notes.txt", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("reports malformed percent-encoding", () => {
    // Arrange
    const isFile = fileSet();

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/%E0%A4%A.png", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "malformed" });
  });

  it("resolves an alias to the level-named file", () => {
    // Arrange
    const isFile = fileSet("aurelia/aurelia_level_1_low.png");

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/aurelia_1_low.png", isFile, identityRealpath);

    // Assert
    expect(result).toEqual({ kind: "found", filePath: path.resolve(BASE, "aurelia/aurelia_level_1_low.png") });
  });

  it("rejects a file whose symlink target resolves outside the base", () => {
    // Arrange
    const outside = path.resolve("/outside/secret.png");
    const isFile = fileSet("aurelia/aurelia_main.png");
    const realpath = (absolutePath: string): string =>
      absolutePath === path.resolve(BASE, "aurelia/aurelia_main.png") ? outside : absolutePath;

    // Act
    const result = resolveCharacterAssetRequest(
      BASE,
      "/assets/characters/aurelia/aurelia_main.png",
      isFile,
      realpath,
    );

    // Assert
    expect(result).toEqual({ kind: "forbidden" });
  });

  it("reports a missing file inside the base as missing, not forbidden", () => {
    // Arrange
    const isFile = fileSet();

    // Act
    const result = resolveCharacterAssetRequest(BASE, "/assets/characters/aurelia/none.png", isFile, identityRealpath);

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

function canCreateSymlink(): boolean {
  const probeDir = mkdtempSync(path.join(tmpdir(), "vc-symlink-probe-"));
  try {
    const target = path.join(probeDir, "target.txt");
    writeFileSync(target, "");
    symlinkSync(target, path.join(probeDir, "link.txt"));
    return true;
  } catch {
    return false;
  } finally {
    rmSync(probeDir, { recursive: true, force: true });
  }
}

const symlinkDescribe = canCreateSymlink() ? describe : describe.skip;

symlinkDescribe("character asset guard with a real symlink", () => {
  it("rejects a symlink inside the base that points at a file outside it", () => {
    // Arrange
    const sandbox = mkdtempSync(path.join(tmpdir(), "vc-characters-"));
    try {
      const base = path.join(sandbox, "characters");
      const outsideFile = path.join(sandbox, "secret.png");
      writeFileSync(outsideFile, "");
      mkdirSync(base);
      symlinkSync(outsideFile, path.join(base, "leak.png"));
      const isFile = (p: string): boolean => existsSync(p);

      // Act
      const result = resolveCharacterAssetRequest(base, "/assets/characters/leak.png", isFile);

      // Assert
      expect(result).toEqual({ kind: "forbidden" });
    } finally {
      rmSync(sandbox, { recursive: true, force: true });
    }
  });
});
