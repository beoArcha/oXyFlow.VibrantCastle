import path from "node:path";
import { realpathSync } from "node:fs";

/** Resolves symlinks in a path. Injected so the guard stays pure and testable. */
export type RealpathFn = (absolutePath: string) => string;

/** File extensions the dev-server character asset middleware may serve. */
export const CHARACTER_ASSET_EXTENSIONS: readonly string[] = [".png", ".json"];

/** Request prefix that the dev-server character asset middleware handles. */
export const CHARACTER_ASSET_URL_PREFIX = "/assets/characters/";

export type CharacterAssetResolution =
  | { readonly kind: "found"; readonly filePath: string }
  | { readonly kind: "missing" }
  | { readonly kind: "malformed" }
  | { readonly kind: "forbidden" };

/** Returns true when `candidate` is `base` itself or lies inside it. */
export function isInsideDirectory(base: string, candidate: string): boolean {
  const relative = path.relative(base, candidate);
  if (relative === "") {
    return true;
  }
  return !path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(`..${path.sep}`);
}

/**
 * Resolves a dev-server request URL under `/assets/characters/` to a file inside `baseDir`.
 *
 * Pure: the filesystem is reached only through `isFile` and `realpath`, so the guard can be tested with fakes.
 * Order of checks: decode, containment (plain path, then the alias), extension allowlist, existence,
 * and finally containment of the symlink-resolved real paths (so a link inside the base cannot point outside it).
 */
export function resolveCharacterAssetRequest(
  baseDir: string,
  requestUrl: string,
  isFile: (absolutePath: string) => boolean,
  realpath: RealpathFn = realpathSync,
): CharacterAssetResolution {
  const withoutQuery = requestUrl.slice(CHARACTER_ASSET_URL_PREFIX.length).split("?")[0] ?? "";

  let relative: string;
  try {
    relative = decodeURIComponent(withoutQuery);
  } catch {
    return { kind: "malformed" };
  }
  if (relative.includes("\0")) {
    return { kind: "forbidden" };
  }

  const primary = resolveGuarded(baseDir, relative);
  if (primary.kind !== "inside") {
    return { kind: "forbidden" };
  }
  if (!isAllowedExtension(primary.filePath)) {
    return { kind: "forbidden" };
  }
  if (isFile(primary.filePath)) {
    return confirmOnDisk(baseDir, primary.filePath, realpath);
  }

  // Alias: aurelia_1_low -> aurelia_level_1_low.
  const aliased = relative.replace(/_1_/, "_level_1_");
  const alias = resolveGuarded(baseDir, aliased);
  if (alias.kind !== "inside" || !isAllowedExtension(alias.filePath)) {
    return { kind: "forbidden" };
  }
  if (isFile(alias.filePath)) {
    return confirmOnDisk(baseDir, alias.filePath, realpath);
  }

  return { kind: "missing" };
}

/** Re-checks containment on symlink-resolved paths. Any failure to resolve counts as forbidden. */
function confirmOnDisk(baseDir: string, filePath: string, realpath: RealpathFn): CharacterAssetResolution {
  try {
    const realBase = realpath(path.resolve(baseDir));
    const realFile = realpath(filePath);
    return isInsideDirectory(realBase, realFile)
      ? { kind: "found", filePath }
      : { kind: "forbidden" };
  } catch {
    return { kind: "forbidden" };
  }
}

type GuardedPath = { readonly kind: "inside"; readonly filePath: string } | { readonly kind: "outside" };

function resolveGuarded(baseDir: string, relative: string): GuardedPath {
  const base = path.resolve(baseDir);
  const filePath = path.resolve(base, relative);
  return isInsideDirectory(base, filePath) ? { kind: "inside", filePath } : { kind: "outside" };
}

function isAllowedExtension(filePath: string): boolean {
  return CHARACTER_ASSET_EXTENSIONS.includes(path.extname(filePath).toLowerCase());
}
