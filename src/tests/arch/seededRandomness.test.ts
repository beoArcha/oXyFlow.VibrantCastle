import { repoPath } from "./helpers/repoPath";
import { describe, it, expect } from "bun:test";
import fs from "fs";
import path from "path";
import { stripComments } from "./helpers/archScanner";

/**
 * ARCHITECTURAL TEST SUITE: Seeded Simulation Randomness
 *
 * Rationale & Invariants:
 * 1. The simulation in src/game/ is deterministic: same seed plus same input gives the same result.
 *    Randomness must come from the engine-owned SeededRng, never from Math.random.
 * 2. Audio synthesis is presentation-only. The two synthesizers below are the only accepted users of
 *    Math.random in src/game/ (accepted finding, VC-232).
 * 3. Test files are out of scope.
 */

const repoRoot = process.cwd();
const gameRoot = repoPath("src", "game");

const ALLOWED_FILES: ReadonlySet<string> = new Set([
  "src/game/engine/audio/bgmSynthesizer.ts",
  "src/game/engine/audio/sfxSynthesizer.ts",
]);

function listProductionSources(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      files.push(...listProductionSources(full));
    } else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) {
      files.push(full);
    }
  }
  return files;
}

describe("seeded simulation randomness", () => {
  it("forbids Math.random in src/game/ outside the accepted audio synthesizers", () => {
    const offenders: string[] = [];

    for (const file of listProductionSources(gameRoot)) {
      const relative = path.relative(repoRoot, file).split(path.sep).join("/");
      if (ALLOWED_FILES.has(relative)) continue;
      const lines = stripComments(fs.readFileSync(file, "utf8")).split(/\r?\n/);
      lines.forEach((line, index) => {
        if (line.includes("Math.random(")) offenders.push(`${relative}:${index + 1}`);
      });
    }

    expect(offenders).toEqual([]);
  });
});
