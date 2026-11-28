# Accepted static-analysis findings

Codacy (free open-source plan) reported 795 findings on 2026-11-28 (cards VC-229 to VC-241 in [`phase-5-0.4.x.md`](../tasks/phase-5-0.4.x.md#p-static-analysis-critical-findings-2026-11-28)). This page is the one place that records the findings we keep open on purpose, each with a one-line reason. A finding that is fixed by a shared helper is listed in the first table; a finding that is a false positive or a deliberate pattern is listed in the second.

Counts come from the Codacy exports in the cards. Where the card did not record a count, the row says so.

## 1. Removed by shared helpers (VC-232)

| Group | Count | Where | Helper |
| :--- | ---: | :--- | :--- |
| Dynamic file paths in tests | ~92 | arch tests under `src/tests/arch/` (root-based `path.join` / `path.resolve`, about 37 sites in 14 files) | `repoPath(...segments)` in `src/tests/arch/helpers/repoPath.ts`: resolves under the repo root and throws `TypeError` if the result is outside it |
| Non-literal `RegExp` | 8 | `controlHints.test.ts`, `parallaxTaxonomy.test.ts` (2), `trademarkNames.test.ts` (2), `helpers/htmlTagBoundaryScanner.ts`, `assetReadinessAudit.unit.test.ts` (2), `atlasCatalog.unit.test.ts` | `escapeRegExp(text)` in `src/lib/utils.ts`, applied to every token interpolated into a pattern |

Files still flagged for dynamic paths after `repoPath` are scanner walkers (`getAllSourceFiles`, `collectFilesRecursive`) and paths built from directory entries that were just read. Those are accepted under section 2.

## 2. Accepted findings (kept open in Codacy)

| Group | Count | Where | Reason |
| :--- | ---: | :--- | :--- |
| Hardcoded token: `id-token: write` | 2 | `.github/workflows/deploy-pages.yml`, `.github/workflows/release-promote.yml` | GitHub OIDC permission that lets the job request a token. It is not a secret. |
| HTTP: `fetch(url)` | 1 | `scripts/perf/parallaxRunner.ts` | Polls the localhost preview server only; the URL is built from the local port. |
| Test RAF callbacks | 2 | `src/game/loop/__tests__/gameEngineLifecycle.unit.test.ts` | The test replaces `globalThis.requestAnimationFrame` with a stub and restores it. No input is untrusted. |
| HTML / XSS sinks | 118 | 96 in tests (`expect(html)`, `renderToString`, image mocks); `as HTMLElement`-style DOM types in `src/game/engine/extractors/`, `modal.tsx`, `tooltip.tsx`, `List.tsx`, `language-selector.tsx`, `ControlField.tsx`, `assetLoader.ts`, `propMeta.ts`, `tilesetMeta.ts`, `browserBitmapDecoder.ts` | The rule matches `HTML*` DOM type names and test assertions, not markup. `img.src = url` only receives bundled asset URLs. |
| Object injection: safe keys | ~190 | numeric loop indices over arrays; typed-union keys (`lang`, `tier`, `quality`, `variant`, `rarity`, `playerId`); `[lang]` in `src/i18n/index.ts`; test mocks | The key type is a closed union or a number, so it cannot be a prototype key. |
| Object injection: null-prototype dictionaries (VC-241, PR #160) | not recorded | parsed-data dictionaries written by the meta parsers and extractors (VC-234) | The target is `Object.create(null)` or a `Map`, so there is no prototype to pollute. |
| Path traversal in arch-test scanning (VC-241, PR #164) | not recorded | `src/tests/arch/**` file walkers | Reads fixed repo paths in test code only. Nothing user-supplied reaches them. |
| `repoPath` containment guard: `path.resolve` / `fs` on a dynamic input | not recorded | `src/tests/arch/helpers/repoPath.ts` | This is the guard itself: it resolves the input and throws `TypeError` if the result is outside the repo root, before any file access. Codacy flags the dynamic file access, which is the check working. |
| Array reads after a bounds check (VC-241, PR #179) | not recorded | the reads that follow a length check in PR #179 | The bounds check runs first. Revisit with VC-240 (`noUncheckedIndexedAccess`). |
| Weak RNG in audio synthesis | 2 | `src/game/engine/audio/bgmSynthesizer.ts` (`Math.random`), `src/game/engine/audio/sfxSynthesizer.ts` (noise sample) | Presentation-only. Audio is not part of the seeded simulation (VC-229). The call sites carry an inline note. |
| Environment guards | 16 | `window.AudioContext`, `localStorage`, `document.body`, `navigator.clipboard`, `navigator.getGamepads`, `typeof process` / `typeof document` | Feature detection. The types say "always truthy", but browsers and test runners can lack these APIs. |
| Typed-union keys (VC-241 item, part of "object injection: safe keys") | part of ~190 | see the row above | Closed union types; listed separately so the reviewer can see the group. |
| Unspecified "high" findings (VC-241, PR #167 and #180) | not recorded | PRs #167 and #180 | **Open.** The review did not name the rule. Look each one up in Codacy and either fix it or add a row here. |

## 3. How to mark in Codacy

Use the smallest mechanism that matches the finding.

1. **`.codacy.yml` `exclude_paths`** only for a whole path that is noise for every rule (for example generated output). The repo has no such path today, so no `.codacy.yml` is committed. Do not exclude `src/tests`: that hides real findings in test code along with the false positives.
2. **Per-pattern ignores in the Codacy UI** (free open-source plan): ignore one rule for one path or pattern, and record the reason in section 2 of this page.
3. **Inline comment in the underlying tool** where the finding comes from ESLint, Semgrep or a similar tool: add the tool's disable comment on the line, with a reason. Keep it to that line.
4. **Never exclude whole tests from analysis** just to hide their findings.

Every accepted item needs a row in section 2 with its reason. A row without a reason is not accepted.
