import { describe, it, expect } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  evaluateCoverageGate,
  mergeCoverageRecords,
  parseLcov,
} from "../coverage-gate";
import { CANONICAL_ENEMY_REGISTRY } from "../../src/game/locations/parser/locationParser";
import { validateLocation, type EnemyRegistry } from "../../src/tests/arch/helpers/levelLogic";
import { loadLocationCatalog } from "../../src/tests/arch/helpers/levelLogic/catalog";
import { runLevelValidation } from "../validate-level";
import { assembleWikiShell } from "../build-distribution";

const ROOT_DIR = resolve(import.meta.dirname, "../..");

describe("CI & Distribution Scripts", () => {
  describe("coverage-gate LCOV parser & evaluator", () => {
    it("merges duplicate source files across unit and integration LCOV reports without double counting", () => {
      const unitLcov = [
        "SF:src/game/example.ts",
        "FNDA:2,computeA",
        "FNDA:0,computeB",
        "DA:1,2",
        "DA:2,0",
        "DA:3,1",
        "end_of_record",
      ].join("\n");

      const integrationLcov = [
        "SF:src/game/example.ts",
        "FNDA:0,computeA",
        "FNDA:1,computeB",
        "DA:1,0",
        "DA:2,3",
        "DA:3,0",
        "end_of_record",
      ].join("\n");

      const records = [...parseLcov(unitLcov), ...parseLcov(integrationLcov)];
      const summary = mergeCoverageRecords(records);

      expect(summary.filesCount).toBe(1);
      expect(summary.linesFound).toBe(3);
      expect(summary.linesHit).toBe(3);
      expect(summary.linePct).toBe(100);
      expect(summary.functionsFound).toBe(2);
      expect(summary.functionsHit).toBe(2);
      expect(summary.functionPct).toBe(100);
    });

    it("fails the gate when coverage drops below configured thresholds", () => {
      const records = parseLcov(
        ["SF:src/a.ts", "FNDA:0,fnA", "DA:1,1", "DA:2,0", "DA:3,0", "DA:4,0", "end_of_record"].join("\n")
      );
      const summary = mergeCoverageRecords(records);
      const result = evaluateCoverageGate(
        { unit: summary, integration: null, combined: summary },
        { unitMin: 50, integrationMin: 40, combinedMin: 80 }
      );

      expect(result.passed).toBe(false);
      expect(result.unitPassed).toBe(false);
      expect(result.combinedPassed).toBe(false);
      expect(result.failures.length).toBe(2);
    });
  });

  describe("validate-level CLI runner", () => {
    it("validates all 8 shipped worlds cleanly", () => {
      const summary = runLevelValidation(["--all"]);
      expect(summary.checkedCount).toBeGreaterThanOrEqual(8);
      expect(summary.unknownIds).toEqual([]);
      expect(summary.passed).toBe(true);
    }, 60000);

    it("reports unknown location ids as a failure", () => {
      const summary = runLevelValidation(["non_existent_world"]);
      expect(summary.unknownIds).toEqual(["non_existent_world"]);
      expect(summary.passed).toBe(false);
    });

    it("warns, without failing, when an enemy's themes exclude the location's world", () => {
      // Arrange: courtyard places court_sentinel; tag it as belonging only to thorn_chasm.
      const catalog = loadLocationCatalog();
      const registry: EnemyRegistry = {
        ...CANONICAL_ENEMY_REGISTRY,
        court_sentinel: { ...CANONICAL_ENEMY_REGISTRY.court_sentinel, themes: ["thorn_chasm"] },
      };

      // Act
      const violations = validateLocation(catalog["courtyard"], registry, catalog);
      const mismatches = violations.filter((v) => v.code === "ENEMY_THEME_MISMATCH");

      // Assert
      expect(mismatches.map((v) => v.subject)).toContain("sentinel_arcade");
      expect(mismatches.every((v) => v.severity === "warn")).toBe(true);
    });

    it("ships no enemy placed outside its themes", () => {
      // Arrange + Act
      const summary = runLevelValidation(["--all"]);
      const mismatches = summary.reports.flatMap((r) =>
        r.warnings.filter((w) => w.code === "ENEMY_THEME_MISMATCH").map((w) => `${r.locationId}:${w.subject}`)
      );

      // Assert
      expect(mismatches).toEqual([]);
    }, 60000);
  });

  describe("Wiki shell distribution assembler", () => {
    it("emits .nojekyll, lifted wiki HTML/CSS/JS, and bilingual PL/EN chronicles", () => {
      const tempDir = mkdtempSync(join(tmpdir(), "vc-wiki-test-"));
      try {
        assembleWikiShell(tempDir);

        expect(existsSync(join(tempDir, ".nojekyll"))).toBe(true);
        const html = readFileSync(join(tempDir, "index.html"), "utf8");
        expect(html).toContain("Vibrant Castle");
        expect(html).toContain('id="game-viewport"');
        expect(html).toContain('id="viewport-splash"');
        expect(html).toContain('allow="fullscreen"');
        expect(html).not.toContain('allow="fullscreen; autoplay"');

        expect(existsSync(join(tempDir, "styles", "wiki.css"))).toBe(true);
        expect(existsSync(join(tempDir, "scripts", "wiki-app.js"))).toBe(true);
        expect(existsSync(join(tempDir, "i18n", "pl.json"))).toBe(true);
        expect(existsSync(join(tempDir, "i18n", "en.json"))).toBe(true);
        expect(existsSync(join(tempDir, "pl", "intro.md"))).toBe(true);
        expect(existsSync(join(tempDir, "en", "intro.md"))).toBe(true);
      } finally {
        rmSync(tempDir, { recursive: true, force: true });
      }
    });
  });

  describe("GitHub Actions 3-tier workflows", () => {
    it("provides composite Bun cache action and PR, Main, Release Promotion, and Pages Deploy workflows", () => {
      const files = [
        ".github/actions/setup-bun-cached/action.yml",
        ".github/workflows/ci-pr.yml",
        ".github/workflows/ci-main.yml",
        ".github/workflows/release-promote.yml",
        ".github/workflows/deploy-pages.yml",
      ];

      for (const rel of files) {
        expect(existsSync(join(ROOT_DIR, rel))).toBe(true);
      }

      const prYaml = readFileSync(join(ROOT_DIR, ".github/workflows/ci-pr.yml"), "utf8");
      expect(prYaml).toContain("pull_request:");
      expect(prYaml).toContain("cancel-in-progress: true");
      expect(prYaml).toContain("test:integration:coverage");
      expect(prYaml).toContain("coverage:gate");

      const mainYaml = readFileSync(join(ROOT_DIR, ".github/workflows/ci-main.yml"), "utf8");
      expect(mainYaml).toContain("coverage:gate");
      expect(mainYaml).toContain("build:pages");

      const releaseYaml = readFileSync(join(ROOT_DIR, ".github/workflows/release-promote.yml"), "utf8");
      expect(releaseYaml).not.toContain("schedule:"); // releases only at a phase gate (manual)
      expect(releaseYaml).toContain("workflow_dispatch:");
      expect(releaseYaml).toContain("workflow_dispatch:");
      expect(releaseYaml).toContain("gh release create");
      expect(releaseYaml).toContain("cancel-in-progress: false");
      expect(releaseYaml).toContain("uses: ./.github/workflows/deploy-pages.yml");
      expect(releaseYaml).toMatch(/^permissions:\r?\n  contents: read/m);
      expect(releaseYaml).toContain("ls-remote --tags origin");

      // Pages deploy happens once per promotion, via workflow_call only (no push trigger on release).
      const deployYaml = readFileSync(join(ROOT_DIR, ".github/workflows/deploy-pages.yml"), "utf8");
      expect(deployYaml).not.toMatch(/^on:\n  push:/m);
      expect(deployYaml).toContain("workflow_call:");
      expect(deployYaml).toMatch(/actions\/deploy-pages@[0-9a-f]{40} # v5\.\d+\.\d+/);
    });

    it("pins every third-party action to a full commit SHA", () => {
      const files = [
        ".github/actions/setup-bun-cached/action.yml",
        ".github/workflows/ci-pr.yml",
        ".github/workflows/ci-main.yml",
        ".github/workflows/deploy-pages.yml",
        ".github/workflows/release-promote.yml",
      ];

      for (const rel of files) {
        const yaml = readFileSync(join(ROOT_DIR, rel), "utf8");
        const usesLines = yaml.split(/\r?\n/).filter((line) => /^\s*(- )?uses:/.test(line));
        const thirdParty = usesLines.filter((line) => !line.includes("uses: ./"));
        for (const line of thirdParty) {
          expect(line).toMatch(/uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
        }
      }
    });

    it("should keep oxlint blocking and independent when parsing ci-pr.yml", () => {
      // Arrange
      const prYaml = readFileSync(join(ROOT_DIR, ".github/workflows/ci-pr.yml"), "utf8");
      const lines = prYaml.split(/\r?\n/);
      const jobsStart = lines.findIndex((line) => /^jobs:\s*$/.test(line));
      expect(jobsStart).toBeGreaterThanOrEqual(0);

      // Act: extract top-level job blocks under `jobs:` without relying on ambient Bun types.
      const jobBlocks = new Map<string, string[]>();
      let currentJob: string | null = null;
      for (const line of lines.slice(jobsStart + 1)) {
        const jobHeader = /^  ([a-zA-Z0-9_-]+):\s*$/.exec(line);
        if (jobHeader) {
          currentJob = jobHeader[1];
          jobBlocks.set(currentJob, []);
          continue;
        }
        if (currentJob && (/^ {4}/.test(line) || line.trim() === "")) {
          jobBlocks.get(currentJob)?.push(line);
        }
      }

      const oxlintLines = jobBlocks.get("oxlint-report") ?? [];
      const oxlintBlock = oxlintLines.join("\n");
      const dependentJobs = [...jobBlocks.entries()]
        .filter(([name, blockLines]) => {
          if (name === "oxlint-report") return false;
          return blockLines.some((line) => /^\s*needs:.*\boxlint-report\b/.test(line));
        })
        .map(([name]) => name);

      // Assert
      expect(oxlintLines.length).toBeGreaterThan(0);
      expect(oxlintBlock).not.toMatch(/^\s+continue-on-error:\s*true\s*$/m);
      expect(oxlintBlock).toMatch(/^\s+name:\s*Oxlint\s*$/m);
      expect(oxlintBlock).toMatch(/^\s+run:\s*bun run lint:oxlint\s*$/m);
      expect(dependentJobs).toEqual([]);
    });
  });
});
