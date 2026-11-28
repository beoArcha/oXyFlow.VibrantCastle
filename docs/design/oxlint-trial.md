# Oxlint trial (analysis only)

Status: trial, not wired. `package.json` scripts, `lint` (`tsc --noEmit`) and CI are unchanged.
Trial config: `.oxlintrc.json` at the repo root (picked up by a bare `bunx oxlint`, nothing else reads it).
Context: ESLint does not run here, because typescript-eslint 8.74 rejects TypeScript 7 (VC-237).

## Version and setup

* Oxlint **1.95.0** (`bunx oxlint@1.95.0`; `bunx oxlint@latest` resolved to the same).
* Project TypeScript **7.0.2** (`package.json` `typescript: ^7.0.2`).
* Type-aware run needed the extra package `oxlint-tsgolint`, which is not in `package.json`. It was installed only into the local `node_modules` for the trial.
* Machine: Windows 10, Bun. Numbers are wall-clock, one machine, no warm-up beyond one earlier run.

## Rule mapping (ESLint config -> Oxlint)

| ESLint rule (from `eslint.config.js`) | Oxlint rule | Status |
| :--- | :--- | :--- |
| `@typescript-eslint/no-explicit-any` (warn) | `typescript/no-explicit-any` | mapped |
| `@typescript-eslint/no-unused-vars` (error, `^_` ignores) | `eslint/no-unused-vars` (TS-aware) | mapped, ignore options accepted |
| `@typescript-eslint/no-require-imports` | `typescript/no-require-imports` | mapped |
| `@typescript-eslint/no-duplicate-enum-values` | `typescript/no-duplicate-enum-values` | mapped |
| `@typescript-eslint/no-empty-object-type` | `typescript/no-empty-object-type` | mapped |
| `@typescript-eslint/ban-ts-comment` | `typescript/ban-ts-comment` | mapped |
| `@typescript-eslint/no-array-constructor` | `eslint/no-array-constructor` | mapped |
| `@typescript-eslint/no-extra-non-null-assertion`, `no-misused-new`, `no-namespace`, `no-non-null-asserted-optional-chain`, `no-this-alias`, `no-unnecessary-type-constraint`, `no-unsafe-declaration-merging`, `no-unsafe-function-type`, `no-wrapper-object-types`, `prefer-namespace-keyword`, `prefer-as-const`, `triple-slash-reference` | same name under `typescript/` | mapped |
| `@typescript-eslint/no-unused-expressions` | `eslint/no-unused-expressions` | mapped |
| tseslint `eslint-recommended` overrides: `no-var`, `prefer-const`, `prefer-rest-params`, `prefer-spread` | `eslint/<same>` | mapped |
| `no-else-return` (warn) | `eslint/no-else-return` | mapped |
| `no-empty` (warn) | `eslint/no-empty` | mapped |
| `react-hooks/rules-of-hooks` | `react/rules-of-hooks` | mapped |
| `react-hooks/exhaustive-deps` | `react/exhaustive-deps` | mapped |
| `react-hooks` v7 compiler-based rules: `set-state-in-effect`, `refs`, `static-components` | `react/<same>` | mapped |
| `react-hooks` v7 rules: `purity`, `immutability`, `set-state-in-render`, `use-memo` | `react/<same>` | mapped by name; no findings |
| `react-hooks` v7 remaining rules in `recommended` | not enumerated | not verified |
| `react-refresh/only-export-components` (`allowConstantExport`) | `react/only-export-components` | mapped (no separate react-refresh plugin) |
| `globals.browser` | `env.browser` | mapped |
| `ignores` (`.agents`, `dist`, `lore`, `node_modules`) | `ignorePatterns` | mapped |

Missing: no rule enabled in `eslint.config.js` lacks an Oxlint equivalent. Gaps are only the v7 `react-hooks` rules that were not enumerated, and the full typescript-eslint `recommended` set was mirrored from its published list, not from a diff of the installed package.

## Timings (wall clock, 3 runs unless noted)

| Command | Result |
| :--- | :--- |
| `bunx oxlint@1.95.0 -c .oxlintrc.json .` | 0.36 s, 0.37 s, 0.43 s |
| `bun run typecheck` (`tsc --noEmit`, TS 7.0.2) | 4.3 s (first), 2.9 s (second) |
| Oxlint `--type-aware` with the trial config (no typed rules) | 1.5 s |
| Oxlint `--type-aware` with 5 typed rules added | 3.1 s, 3.3 s |
| ESLint | not measured (cannot run, VC-237) |

Oxlint is about 8x faster than `tsc` for the same tree, and about 10x faster for the non-typed run.

## Findings per rule vs ESLint

The ESLint figures are the earlier measurement on TypeScript 6 (from the task brief), not on current `main`. Treat the comparison as indicative.

| Rule | ESLint (earlier, TS 6) | Oxlint 1.95.0 (current main) |
| :--- | ---: | ---: |
| `no-explicit-any` | 193 | 191 |
| `no-unused-vars` | 107 | 106 |
| `only-export-components` | 88 | 94 |
| `exhaustive-deps` | 19 | 15 |
| `set-state-in-effect` | 8 | 8 |
| `rules-of-hooks` | 6 | 6 |
| `refs` | 5 | 5 |
| `no-else-return` | 5 | 5 |
| `no-require-imports` | 5 | 5 |
| `no-duplicate-enum-values` | 5 | 5 |
| `prefer-const` | 3 | 3 |
| `no-empty-object-type` | 3 | 3 |
| `static-components` | 1 | 1 |
| **Total** | **143 errors / 305 warnings** | **128 errors / 319 warnings (447)** |

Caveat: the per-rule ESLint figures in the brief do not add up to its totals (they give 129 errors and 319 warnings). Either some ESLint findings were not listed, or the figures came from different runs. The per-rule columns are the more reliable comparison.

Oxlint's `--type-check` flag reports 4 `TS2307` errors in `src/context/__tests__/LocaleContext.unit.test.tsx` (missing `bun:test` and path-alias modules), which `tsc` does not report. Not investigated; likely a tsconfig include or path-resolution difference.

## Type-aware mode

* Works on TypeScript 7 here: the `oxlint-tsgolint` backend ran over the whole repo without errors.
* Added five typed rules (`no-floating-promises` 11, `no-misused-promises` 11, `await-thenable` 5, `no-unnecessary-type-assertion` 167, `no-unsafe-argument` 64). ESLint never ran these, so there is no baseline to compare.
* Cost: about 3 s on top of the 0.4 s base run, still well under `tsc`.

## Risks

* Oxlint is pre-1.0 in version numbering (1.95). Rule names and options can change between releases; pin the version if adopted.
* The React v7 rule set is only partly mirrored. Findings could differ on rules not enumerated above.
* Parity of the `react-refresh` mapping is assumed from the rule name and option, not diffed on the code.
* Type-aware mode needs an extra package (`oxlint-tsgolint`) that is not in `package.json`.
* Type-check mode shows false `TS2307` errors that `tsc` does not.
* Nothing is gated. CI still runs `tsc` as `lint`, so an Oxlint result cannot block merges today.

## Recommendation

Options:

1. **Adopt Oxlint as the lint tool now.** Fastest feedback (about 0.4 s). Requires deciding the rule set as the new source of truth, pinning the version, and accepting the React v7 gap. Cons: drops the ESLint config as the reference.
2. **Run both.** Oxlint as a fast local and CI check for the rules it covers, ESLint kept as the reference for the React v7 rules once typescript-eslint works with TypeScript 7. Cons: two configs to keep in step.
3. **Wait for typescript-eslint** (VC-237), keep ESLint as the only lint tool, and skip Oxlint for now. Cons: the linter stays broken until that lands.

Recommendation: option 2 as the next step, since Oxlint covers the findings that matter (`no-explicit-any`, `no-unused-vars`, hooks rules, refresh) at a fraction of the cost, while ESLint stays the reference until VC-237 is closed. Adopting option 1 needs a separate owner decision because it changes the lint source of truth.
