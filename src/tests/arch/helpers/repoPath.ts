import path from "path";

/** Absolute path of the repository root (this file lives in src/tests/arch/helpers/). */
export const REPO_ROOT = path.resolve(__dirname, "../../../..");

/**
 * Resolves path segments under the repository root and asserts the result stays inside it.
 * Use it in arch tests instead of joining raw variables onto a root directory.
 *
 * @throws {TypeError} when the segments resolve outside the repository root.
 */
export function repoPath(...segments: string[]): string {
  const resolved = path.resolve(REPO_ROOT, ...segments);
  const relative = path.relative(REPO_ROOT, resolved);
  const escapes =
    relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative);
  if (escapes) {
    throw new TypeError(`repoPath: "${segments.join("/")}" resolves outside the repository root`);
  }
  return resolved;
}
