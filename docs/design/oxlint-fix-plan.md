# Oxlint fix plan (OX-01 .. OX-19)

Status: plan, not started. Owner decision (2026-11-28): Oxlint is the project lint tool. It is wired as a non-blocking CI report (`oxlint-report`, see [CICD.md](../manifesto/CICD.md), added by the wiring PR chore/oxlint-wiring) until this plan reaches 0 errors. Then it becomes blocking and part of `bun run lint`.

Source: `bunx oxlint@1.95.0 --format json` on `origin/main` (commit 3020f7d) with the repo `.oxlintrc.json`. Raw output was kept outside the repo. The numbers below are the exact findings of that run: 447 findings in 151 files (128 errors, 319 warnings).

Ordering rules (owner): every file with at least one error comes first, and its batch holds all of that file's findings, errors and warnings. Warning-only files come after. Batches hold about 15-25 findings, keep files from one folder together where possible, and never split a file. Files that exceed 25 findings on their own are one-file batches: OX-06, OX-19.

Rule names below are the Oxlint names as printed by the JSON output (`eslint(no-unused-vars)` = `eslint/no-unused-vars` in `.oxlintrc.json`).

## Summary

| Batch | Folder | Files | Errors | Warnings | Rules |
|---|---|---:|---:|---:|---|
| OX-01 | scripts/sprites/structures/helpers, src/context/__tests__, src/context, src/game-menu/inventory, src/game-menu/layout/__tests__, src/game-menu/menu/tabs/__tests__, src/game-menu/skills/__tests__, src/game/controllers | 10 | 14 | 10 | no-unused-vars (9), exhaustive-deps (7), only-export-components (2), no-empty-object-type (2), rules-of-hooks (2), no-require-imports (1), set-state-in-effect (1) |
| OX-02 | src/game/debug/__tests__, src/game/debug, src/game/engine/__tests__, src/game/engine, src/game/engine/extractors, src/game/engine/meta/__tests__, src/game/engine/meta/registry, src/game/engine/meta/slicing | 10 | 21 | 4 | no-unused-vars (19), no-explicit-any (4), no-require-imports (2) |
| OX-03 | src/game/logic/save/__tests__, src/game/logic/save, src/game/logic/stats/__tests__ | 3 | 9 | 12 | no-explicit-any (12), no-unused-vars (9) |
| OX-04 | src/game/loop/__tests__, src/game/loop | 4 | 6 | 12 | no-explicit-any (12), no-unused-vars (6) |
| OX-05 | src/game/loop/__tests__, src/game/parallax/loading/__tests__, src/game/parallax, src/game/parallax/render/__tests__, src/game/parallax/render/placeholder, src/game/physics/__tests__, src/game/renderer | 7 | 8 | 13 | no-explicit-any (13), no-unused-vars (6), prefer-const (2) |
| OX-06 | src/game/renderer/__tests__ | 1 | 7 | 24 | no-explicit-any (24), no-unused-vars (7) |
| OX-07 | src/game/renderer/__tests__, src/game/types, src/hud/__tests__, src/hud, src/lib/codecs/__tests__, src/lib/errors/__tests__, src/lib/schemas | 10 | 18 | 0 | no-unused-vars (12), no-duplicate-enum-values (5), rules-of-hooks (1) |
| OX-08 | src/lib/schemas/__tests__, src/tests/arch, src/tests/arch/helpers, src/tests/integration/context | 8 | 25 | 0 | no-unused-vars (25) |
| OX-09 | src/tests/integration/engine, src/ui/__tests__, src/ui/controls/modal, src/ui/core/dialog/__tests__, src/ui/core/input/__tests__, src/ui/core/select/__tests__, src/ui/core/slider/__tests__, src/ui/core/switch/__tests__, src/ui/core/tabs/__tests__, src/ui/core/tabs, src/ui/rpg/error-boundary/__tests__ | 13 | 20 | 5 | no-unused-vars (13), no-explicit-any (5), rules-of-hooks (3), no-require-imports (2), prefer-const (1), no-empty-object-type (1) |
| OX-10 | src/game/engine/meta/__tests__, src/game/engine/meta, src/game/engine, src/game/logic/__tests__, src/game/logic | 8 | 0 | 14 | no-explicit-any (11), no-else-return (3) |
| OX-11 | src/ui/primitives, src/ui/rpg/item-icon, src/ui/typography | 10 | 0 | 20 | only-export-components (20) |
| OX-12 | src/context, src/context/hooks, src/developer/subtabs/atlas, src/developer/subtabs/atlas/hooks, src/developer/subtabs/datastudio | 10 | 0 | 22 | only-export-components (16), refs (2), no-else-return (2), set-state-in-effect (2) |
| OX-13 | src/game/loop/__tests__ | 2 | 0 | 22 | no-explicit-any (22) |
| OX-14 | src/game/physics/__tests__, src/game/renderer/__tests__, src/hud/__tests__, src/test-utils, src/tests/arch, src/tests/integration/context | 7 | 0 | 23 | no-explicit-any (22), only-export-components (1) |
| OX-15 | src/app, src/context | 5 | 0 | 24 | only-export-components (22), static-components (1), exhaustive-deps (1) |
| OX-16 | src/developer/subtabs/levels, src/developer/subtabs/logs, src/game-menu/character, src/game-menu/controls/hooks, src/game-menu/controls, src/game-menu/layout, src/game-menu/modal/views, src/game/controllers/__tests__ | 10 | 0 | 24 | only-export-components (8), exhaustive-deps (7), set-state-in-effect (5), refs (3), no-explicit-any (1) |
| OX-17 | src/game/engine/meta/parsers, src/game/engine/meta/slicing/__tests__, src/game/engine/meta/slicing | 13 | 0 | 25 | no-explicit-any (25) |
| OX-18 | src/ui/controls, src/ui/controls/field, src/ui/core/select, src/ui/core/slider, src/ui/core/switch, src/ui/core/tooltip, src/ui/layout | 19 | 0 | 25 | only-export-components (25) |
| OX-19 | src/types | 1 | 0 | 40 | no-explicit-any (40) |
| **Total** | | **151** | **128** | **319** | |

## How to run a batch

1. Pick the batch (`OX-NN`), read its section fully, then open each listed file.
2. Fix only the listed findings, following the rule notes for that rule. Keep the diff minimal.
3. Run the verify commands at the end of the batch. Commit as `chore(lint): OX-NN <folder> Oxlint fixes (VC-242)` with the Co-Authored-By trailer.
4. Hydrogen reviews the diff against the checklist of the batch. One batch = one PR, branched from `origin/main`.

Shared rule notes and constraints are repeated in each batch on purpose, so a batch can be executed without this introduction.

## OX-01

- Folder: scripts/sprites/structures/helpers, src/context/__tests__, src/context, src/game-menu/inventory, src/game-menu/layout/__tests__, src/game-menu/menu/tabs/__tests__, src/game-menu/skills/__tests__, src/game/controllers
- Files: 10, errors: 14, warnings: 10, total 24
- Rules: no-unused-vars (9), exhaustive-deps (7), only-export-components (2), no-empty-object-type (2), rules-of-hooks (2), no-require-imports (1), set-state-in-effect (1)

### Files and findings

- `scripts/sprites/structures/helpers/aether_gate_high.ts` (1 error, 0 warnings)
  - L15 `no-unused-vars`: Variable 'IRON_SPEC' is declared but never used. Unused variables should start with a '_'.
- `scripts/sprites/structures/helpers/training_dummy_art.ts` (1 error, 0 warnings)
  - L60 `no-unused-vars`: Variable 'WOOD_RAMP' is declared but never used. Unused variables should start with a '_'.
- `src/context/__tests__/controlsContext.unit.test.ts` (1 error, 0 warnings)
  - L121 `no-require-imports`: Expected "import" statement instead of "require" call
- `src/context/InventoryContext.tsx` (2 errors, 4 warnings)
  - L4 `no-unused-vars`: Identifier 'GameEngine' is imported but never used.
  - L37 `no-empty-object-type`: Do not use an empty interface declaration.
  - L67 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L71 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L86 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L164 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/SkillsContext.tsx` (2 errors, 6 warnings)
  - L4 `no-unused-vars`: Identifier 'GameEngine' is imported but never used.
  - L47 `no-empty-object-type`: Do not use an empty interface declaration.
  - L69 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L71 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L72 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L73 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: stateVersion
  - L90 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
  - L217 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/game-menu/inventory/useInventorySelection.ts` (1 error, 0 warnings)
  - L92 `rules-of-hooks`: React Hook "usePotion" cannot be called inside a callback. React Hooks must be called in a React function component or a custom React Hook function.
- `src/game-menu/layout/__tests__/devToolsFlag.unit.test.tsx` (1 error, 0 warnings)
  - L16 `no-unused-vars`: Variable 'isPaused' is declared but never used. Unused variables should start with a '_'.
- `src/game-menu/menu/tabs/__tests__/audioTab.unit.test.tsx` (1 error, 0 warnings)
  - L1 `no-unused-vars`: Identifier 'mock' is imported but never used.
- `src/game-menu/skills/__tests__/skillDetailsCard.unit.test.tsx` (3 errors, 0 warnings)
  - L2 `no-unused-vars`: Identifier 'act' is imported but never used.
  - L4 `no-unused-vars`: Identifier 'UiTestProviders' is imported but never used.
  - L7 `no-unused-vars`: Identifier 'SkillTreeConstellation' is imported but never used.
- `src/game/controllers/playerCommandController.ts` (1 error, 0 warnings)
  - L82 `rules-of-hooks`: React Hook "useQuickPotion" cannot be called in a class component. React Hooks must be called in a React function component or a custom React Hook function.

### How to fix each rule in this codebase

**`no-unused-vars`** (9 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`only-export-components`** (2 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

**`set-state-in-effect`** (1 in this batch)

- A `setState` called directly in an effect causes an extra render. Remove the effect and derive the value during render, or initialize the state from its inputs (lazy initializer), or set it in the event handler that caused the change.
- Keep an effect only when it synchronizes with an external system (DOM, subscription, timer, network). In that case, move the `setState` into the callback of that system, not the effect body.
- Check the rendered result in the unit tests of the component; the output must be the same.

**`exhaustive-deps`** (7 in this batch)

- For an unnecessary dependency (such as `stateVersion` used only to invalidate a `useMemo` reading mutable engine state): do not drop it blindly if doing so freezes stale memoized values. Either read an immutable snapshot / derived field directly inside the memo, pass the changing data value itself as the dependency, or keep the explicit revision trigger with a clear comment and reviewer sign-off only when no cleaner reactive input exists.
- For a missing dependency: add it when doing so does not cause a render loop, or memoize an unstable object/array dependency (`useMemo` / `useCallback`) or move its creation inside the memo callback.
- Do not add `// oxlint-disable` or `eslint-disable` for this rule unless the reason is written next to it, and the reviewer agrees. Never disable it silently.

**`rules-of-hooks`** (2 in this batch)

- First check whether the flagged `use*` call is an actual React hook or a non-hook domain/controller/callback method (for example `usePotion` or `useQuickPotion`).
  - If it is a domain or controller method rather than a React hook: rename the method (e.g., `consumePotion`, `triggerQuickPotion`) and update its callers, preserving exact execution timing. Never move a side-effecting method call above an early return.
  - If it is a real React hook running after an early `return` or inside an `if`/`&&`: move the hook above the first condition or return, then branch on the value in JSX or inside the hook callback.
- Run the relevant unit and integration tests to confirm identical behaviour across every state.

**`no-empty-object-type`** (2 in this batch)

- An empty `interface X {}` or `type X = {}` says nothing. If it extends one type, use `type X = Y` (or `interface X extends Y {}` becomes `type X = Y`). If it is a props type for a component with no props, remove the props parameter from the component and from its callers in the batch.

**`no-require-imports`** (1 in this batch)

- Replace `require('x')` with a static `import` at the top of the file. If the `require` sat inside a function to break an import cycle, check first whether the cycle still exists after moving the import; keep the behaviour identical and report any doubt.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 scripts/sprites/structures/helpers/aether_gate_high.ts scripts/sprites/structures/helpers/training_dummy_art.ts src/context/__tests__/controlsContext.unit.test.ts src/context/InventoryContext.tsx src/context/SkillsContext.tsx src/game-menu/inventory/useInventorySelection.ts src/game-menu/layout/__tests__/devToolsFlag.unit.test.tsx src/game-menu/menu/tabs/__tests__/audioTab.unit.test.tsx src/game-menu/skills/__tests__/skillDetailsCard.unit.test.tsx src/game/controllers/playerCommandController.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-02

- Folder: src/game/debug/__tests__, src/game/debug, src/game/engine/__tests__, src/game/engine, src/game/engine/extractors, src/game/engine/meta/__tests__, src/game/engine/meta/registry, src/game/engine/meta/slicing
- Files: 10, errors: 21, warnings: 4, total 25
- Rules: no-unused-vars (19), no-explicit-any (4), no-require-imports (2)

### Files and findings

- `src/game/debug/__tests__/debugCheats.unit.test.ts` (1 error, 1 warning)
  - L302 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L386 `no-unused-vars`: Variable 'initialX' is declared but never used. Unused variables should start with a '_'.
- `src/game/debug/debugManager.ts` (8 errors, 0 warnings)
  - L1 `no-unused-vars`: Identifier 'Player' is imported but never used.
  - L1 `no-unused-vars`: Identifier 'Enemy' is imported but never used.
  - L1 `no-unused-vars`: Identifier 'Entity' is imported but never used.
  - L1 `no-unused-vars`: Identifier 'Projectile' is imported but never used.
  - L1 `no-unused-vars`: Identifier 'PlayerId' is imported but never used.
  - L1 `no-unused-vars`: Identifier 'Vector2D' is imported but never used.
  - L2 `no-unused-vars`: Identifier 'statsManager' is imported but never used.
  - L3 `no-unused-vars`: Identifier 'SPELL_REGISTRY' is imported but never used.
- `src/game/engine/__tests__/seededRandomness.unit.test.ts` (1 error, 0 warnings)
  - L2 `no-unused-vars`: Identifier 'DEFAULT_SIMULATION_SEED' is imported but never used.
- `src/game/engine/assetLoader.ts` (1 error, 0 warnings)
  - L7 `no-unused-vars`: Identifier 'SpriteFrame' is imported but never used.
- `src/game/engine/characterManifests.ts` (1 error, 0 warnings)
  - L9 `no-unused-vars`: Identifier 'CharacterPortraitMood' is imported but never used.
- `src/game/engine/extractors/ISpriteSheetExtractor.ts` (1 error, 0 warnings)
  - L3 `no-unused-vars`: Identifier 'CharacterAnimationFrame' is imported but never used.
- `src/game/engine/meta/__tests__/portraitMetaParser.unit.test.ts` (1 error, 1 warning)
  - L2 `no-unused-vars`: Identifier 'MetaParser' is imported but never used.
  - L110 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/registry/AtlasAssetRegistry.ts` (2 errors, 0 warnings)
  - L48 `no-require-imports`: Expected "import" statement instead of "require" call
  - L49 `no-require-imports`: Expected "import" statement instead of "require" call
- `src/game/engine/meta/slicing/AtlasSlicingEngine.ts` (4 errors, 2 warnings)
  - L2 `no-unused-vars`: Identifier 'GridCountSlicingStrategy' is imported but never used.
  - L3 `no-unused-vars`: Identifier 'CellSizeSlicingStrategy' is imported but never used.
  - L4 `no-unused-vars`: Identifier 'FreeformRectSlicingStrategy' is imported but never used.
  - L5 `no-unused-vars`: Identifier 'AutoIslandSlicingStrategy' is imported but never used.
  - L71 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L143 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/slicing/BackgroundProcessor.ts` (1 error, 0 warnings)
  - L1 `no-unused-vars`: Identifier 'IAtlasBackgroundConfig' is imported but never used.

### How to fix each rule in this codebase

**`no-unused-vars`** (19 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`no-explicit-any`** (4 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

**`no-require-imports`** (2 in this batch)

- Replace `require('x')` with a static `import` at the top of the file. If the `require` sat inside a function to break an import cycle, check first whether the cycle still exists after moving the import; keep the behaviour identical and report any doubt.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/debug/__tests__/debugCheats.unit.test.ts src/game/debug/debugManager.ts src/game/engine/__tests__/seededRandomness.unit.test.ts src/game/engine/assetLoader.ts src/game/engine/characterManifests.ts src/game/engine/extractors/ISpriteSheetExtractor.ts src/game/engine/meta/__tests__/portraitMetaParser.unit.test.ts src/game/engine/meta/registry/AtlasAssetRegistry.ts src/game/engine/meta/slicing/AtlasSlicingEngine.ts src/game/engine/meta/slicing/BackgroundProcessor.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-03

- Folder: src/game/logic/save/__tests__, src/game/logic/save, src/game/logic/stats/__tests__
- Files: 3, errors: 9, warnings: 12, total 21
- Rules: no-explicit-any (12), no-unused-vars (9)

### Files and findings

- `src/game/logic/save/__tests__/saveSubsystem.unit.test.ts` (3 errors, 12 warnings)
  - L1 `no-unused-vars`: Identifier 'beforeEach' is imported but never used.
  - L1 `no-unused-vars`: Identifier 'afterEach' is imported but never used.
  - L10 `no-unused-vars`: Identifier 'Player' is imported but never used.
  - L20 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L86 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L87 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L90 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L91 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L133 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L136 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L314 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L326 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L328 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L329 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L335 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/logic/save/GameSaveSystem.ts` (4 errors, 0 warnings)
  - L10 `no-unused-vars`: Identifier 'SaveValidator' is imported but never used.
  - L11 `no-unused-vars`: Identifier 'SaveCompiler' is imported but never used.
  - L12 `no-unused-vars`: Identifier 'SaveApplicator' is imported but never used.
  - L14 `no-unused-vars`: Identifier 'SaveExporter' is imported but never used.
- `src/game/logic/stats/__tests__/statsStorage.unit.test.ts` (2 errors, 0 warnings)
  - L4 `no-unused-vars`: Identifier 'sanitizeSessionStats' is imported but never used.
  - L141 `no-unused-vars`: Variable 'savedInMock' is assigned a value but never used. Unused variables should start with a '_'.

### How to fix each rule in this codebase

**`no-unused-vars`** (9 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`no-explicit-any`** (12 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/logic/save/__tests__/saveSubsystem.unit.test.ts src/game/logic/save/GameSaveSystem.ts src/game/logic/stats/__tests__/statsStorage.unit.test.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-04

- Folder: src/game/loop/__tests__, src/game/loop
- Files: 4, errors: 6, warnings: 12, total 18
- Rules: no-explicit-any (12), no-unused-vars (6)

### Files and findings

- `src/game/loop/__tests__/engineResilience.unit.test.ts` (1 error, 12 warnings)
  - L99 `no-unused-vars`: Variable 'onTripCalled' is assigned a value but never used. Unused variables should start with a '_'.
  - L169 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L170 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L176 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L177 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L187 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L188 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L193 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L194 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L200 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L201 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L211 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L212 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/loop/engine.ts` (2 errors, 0 warnings)
  - L8 `no-unused-vars`: Identifier 'gamePhysics' is imported but never used.
  - L25 `no-unused-vars`: Identifier 'PlayerController' is imported but never used.
- `src/game/loop/enginePlayerUpdateStep.ts` (2 errors, 0 warnings)
  - L2 `no-unused-vars`: Identifier 'GameInputEngine' is imported but never used.
  - L5 `no-unused-vars`: Identifier 'IPlayerCommandController' is imported but never used.
- `src/game/loop/engineSubsystemFactory.ts` (1 error, 0 warnings)
  - L3 `no-unused-vars`: Identifier 'IDebugCheatsContext' is imported but never used.

### How to fix each rule in this codebase

**`no-unused-vars`** (6 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`no-explicit-any`** (12 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/loop/__tests__/engineResilience.unit.test.ts src/game/loop/engine.ts src/game/loop/enginePlayerUpdateStep.ts src/game/loop/engineSubsystemFactory.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-05

- Folder: src/game/loop/__tests__, src/game/parallax/loading/__tests__, src/game/parallax, src/game/parallax/render/__tests__, src/game/parallax/render/placeholder, src/game/physics/__tests__, src/game/renderer
- Files: 7, errors: 8, warnings: 13, total 21
- Rules: no-explicit-any (13), no-unused-vars (6), prefer-const (2)

### Files and findings

- `src/game/loop/__tests__/inputManager.unit.test.ts` (1 error, 13 warnings)
  - L2 `no-unused-vars`: Identifier 'ConnectedGamepadInfo' is imported but never used.
  - L7 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L8 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L19 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L23 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L30 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L36 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L37 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L153 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L182 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L183 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L317 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L339 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/parallax/loading/__tests__/parallaxLoadQueue.unit.test.ts` (1 error, 0 warnings)
  - L238 `prefer-const`: `fakeNow` is never reassigned.
- `src/game/parallax/registry.ts` (1 error, 0 warnings)
  - L2 `no-unused-vars`: Type 'BackgroundLayerTier' is imported but never used.
- `src/game/parallax/render/__tests__/parallaxZones.unit.test.ts` (1 error, 0 warnings)
  - L269 `prefer-const`: `fakeNow` is never reassigned.
- `src/game/parallax/render/placeholder/sceneryScaffoldRenderer.ts` (1 error, 0 warnings)
  - L104 `no-unused-vars`: Parameter 'viewportHeight' is declared but never used. Unused parameters should start with a '_'.
- `src/game/physics/__tests__/environmentCollisionSystem.unit.test.ts` (1 error, 0 warnings)
  - L6 `no-unused-vars`: Identifier 'PlayerId' is imported but never used.
- `src/game/renderer/renderer.ts` (2 errors, 0 warnings)
  - L12 `no-unused-vars`: Identifier 'ActorRenderer' is imported but never used.
  - L13 `no-unused-vars`: Identifier 'FxRenderer' is imported but never used.

### How to fix each rule in this codebase

**`no-unused-vars`** (6 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`prefer-const`** (2 in this batch)

- Change `let` to `const` for a binding that is never reassigned. Check that no later line assigns it.

**`no-explicit-any`** (13 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/loop/__tests__/inputManager.unit.test.ts src/game/parallax/loading/__tests__/parallaxLoadQueue.unit.test.ts src/game/parallax/registry.ts src/game/parallax/render/__tests__/parallaxZones.unit.test.ts src/game/parallax/render/placeholder/sceneryScaffoldRenderer.ts src/game/physics/__tests__/environmentCollisionSystem.unit.test.ts src/game/renderer/renderer.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-06

- Folder: src/game/renderer/__tests__
- Files: 1, errors: 7, warnings: 24, total 31
- Rules: no-explicit-any (24), no-unused-vars (7)

### Files and findings

- `src/game/renderer/__tests__/gameRenderer.integration.test.ts` (7 errors, 24 warnings)
  - L6 `no-unused-vars`: Identifier 'Player' is imported but never used.
  - L6 `no-unused-vars`: Identifier 'Enemy' is imported but never used.
  - L6 `no-unused-vars`: Identifier 'Entity' is imported but never used.
  - L6 `no-unused-vars`: Identifier 'Projectile' is imported but never used.
  - L6 `no-unused-vars`: Identifier 'Particle' is imported but never used.
  - L6 `no-unused-vars`: Identifier 'PlayerId' is imported but never used.
  - L9 `no-unused-vars`: Identifier 'assetLoader' is imported but never used.
  - L26 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L43 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L64 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L65 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L79 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L111 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L117 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L123 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L126 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L141 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L189 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L190 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L210 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L229 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L271 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L272 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L300 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L301 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L339 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L341 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L364 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L372 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L410 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L436 `no-explicit-any`: Unexpected `any`. Specify a different type.

### How to fix each rule in this codebase

**`no-unused-vars`** (7 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`no-explicit-any`** (24 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/renderer/__tests__/gameRenderer.integration.test.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-07

- Folder: src/game/renderer/__tests__, src/game/types, src/hud/__tests__, src/hud, src/lib/codecs/__tests__, src/lib/errors/__tests__, src/lib/schemas
- Files: 10, errors: 18, warnings: 0, total 18
- Rules: no-unused-vars (12), no-duplicate-enum-values (5), rules-of-hooks (1)

### Files and findings

- `src/game/renderer/__tests__/rendererAllocations.unit.test.ts` (1 error, 0 warnings)
  - L2 `no-unused-vars`: Identifier 'GameRenderer' is imported but never used.
- `src/game/types/enums.ts` (5 errors, 0 warnings)
  - L31 `no-duplicate-enum-values`: Duplicate enum value `'sfx_hit'`
  - L32 `no-duplicate-enum-values`: Duplicate enum value `'sfx_save'`
  - L33 `no-duplicate-enum-values`: Duplicate enum value `'sfx_unlock'`
  - L34 `no-duplicate-enum-values`: Duplicate enum value `'sfx_magic_bolt'`
  - L36 `no-duplicate-enum-values`: Duplicate enum value `'sfx_potion'`
- `src/hud/__tests__/hudPotionSlotButton.unit.test.tsx` (1 error, 0 warnings)
  - L17 `no-unused-vars`: Parameter 'slotIndex' is declared but never used. Unused parameters should start with a '_'.
- `src/hud/__tests__/HUDQuickBelt.unit.test.tsx` (1 error, 0 warnings)
  - L88 `no-unused-vars`: Parameter 'slotIndex' is declared but never used. Unused parameters should start with a '_'.
- `src/hud/HUDOverlay.tsx` (1 error, 0 warnings)
  - L96 `rules-of-hooks`: React Hook "useQuickPotion" cannot be called inside a callback. React Hooks must be called in a React function component or a custom React Hook function.
- `src/lib/codecs/__tests__/spellAndSkillCodec.unit.test.ts` (2 errors, 0 warnings)
  - L4 `no-unused-vars`: Identifier 'DomainSpell' is imported but never used.
  - L5 `no-unused-vars`: Identifier 'DomainSkillNode' is imported but never used.
- `src/lib/errors/__tests__/result.unit.test.ts` (3 errors, 0 warnings)
  - L3 `no-unused-vars`: Identifier 'andThen' is imported but never used.
  - L10 `no-unused-vars`: Identifier 'map' is imported but never used.
  - L11 `no-unused-vars`: Identifier 'mapErr' is imported but never used.
- `src/lib/schemas/commonSchema.ts` (1 error, 0 warnings)
  - L199 `no-unused-vars`: Variable 'T' is declared but never used. Unused variables should start with a '_'.
- `src/lib/schemas/openapiExporter.ts` (1 error, 0 warnings)
  - L4 `no-unused-vars`: Identifier 'VN_SPEAKER_POSITIONS' is imported but never used.
- `src/lib/schemas/structureSchema.ts` (2 errors, 0 warnings)
  - L14 `no-unused-vars`: Identifier 'validateOptionalString' is imported but never used.
  - L17 `no-unused-vars`: Identifier 'validateArray' is imported but never used.

### How to fix each rule in this codebase

**`no-unused-vars`** (12 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`rules-of-hooks`** (1 in this batch)

- First check whether the flagged `use*` call is an actual React hook or a non-hook domain/controller/callback method (for example `usePotion` or `useQuickPotion`).
  - If it is a domain or controller method rather than a React hook: rename the method (e.g., `consumePotion`, `triggerQuickPotion`) and update its callers, preserving exact execution timing. Never move a side-effecting method call above an early return.
  - If it is a real React hook running after an early `return` or inside an `if`/`&&`: move the hook above the first condition or return, then branch on the value in JSX or inside the hook callback.
- Run the relevant unit and integration tests to confirm identical behaviour across every state.

**`no-duplicate-enum-values`** (5 in this batch)

- Two enum members share one string value. Before changing anything, grep the member name and the string value across `src/` and `src/data/`: a duplicate value can be a real bug (two sounds or keys that resolve to the same asset) or a value that is saved in player data.
- If the value is persisted or used as a lookup key, keep the existing value on the member that the lookup uses and give the other member a new unique value, then update every lookup for that member in the same change. Do not rename values that are saved in player data without a migration; report to the reviewer instead.
- If the member has no uses at all, delete it.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/renderer/__tests__/rendererAllocations.unit.test.ts src/game/types/enums.ts src/hud/__tests__/hudPotionSlotButton.unit.test.tsx src/hud/__tests__/HUDQuickBelt.unit.test.tsx src/hud/HUDOverlay.tsx src/lib/codecs/__tests__/spellAndSkillCodec.unit.test.ts src/lib/errors/__tests__/result.unit.test.ts src/lib/schemas/commonSchema.ts src/lib/schemas/openapiExporter.ts src/lib/schemas/structureSchema.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-08

- Folder: src/lib/schemas/__tests__, src/tests/arch, src/tests/arch/helpers, src/tests/integration/context
- Files: 8, errors: 25, warnings: 0, total 25
- Rules: no-unused-vars (25)

### Files and findings

- `src/lib/schemas/__tests__/enemySkillsReferential.unit.test.ts` (2 errors, 0 warnings)
  - L39 `no-unused-vars`: Variable 'enemyId' is declared but never used. Unused variables should start with a '_'.
  - L55 `no-unused-vars`: Variable 'enemyId' is declared but never used. Unused variables should start with a '_'.
- `src/lib/schemas/__tests__/rpgMechanicsData.unit.test.ts` (5 errors, 0 warnings)
  - L127 `no-unused-vars`: Variable 'enemyId' is declared but never used. Unused variables should start with a '_'.
  - L154 `no-unused-vars`: Variable 'enemyId' is declared but never used. Unused variables should start with a '_'.
  - L170 `no-unused-vars`: Variable 'enemyId' is declared but never used. Unused variables should start with a '_'.
  - L174 `no-unused-vars`: Variable 'element' is declared but never used. Unused variables should start with a '_'.
  - L203 `no-unused-vars`: Variable 'enemyId' is declared but never used. Unused variables should start with a '_'.
- `src/lib/schemas/__tests__/schemas.unit.test.ts` (1 error, 0 warnings)
  - L10 `no-unused-vars`: Identifier 'SkillNodeJsonSchema' is imported but never used.
- `src/lib/schemas/__tests__/visualNovelSchema.unit.test.ts` (8 errors, 0 warnings)
  - L7 `no-unused-vars`: Identifier 'validateVisualNovelNode' is imported but never used.
  - L9 `no-unused-vars`: Identifier 'validateVisualNovelDocument' is imported but never used.
  - L67 `no-unused-vars`: Variable 'sceneId' is declared but never used. Unused variables should start with a '_'.
  - L68 `no-unused-vars`: Variable 'nodeId' is declared but never used. Unused variables should start with a '_'.
  - L84 `no-unused-vars`: Variable 'sceneId' is declared but never used. Unused variables should start with a '_'.
  - L90 `no-unused-vars`: Variable 'nodeId' is declared but never used. Unused variables should start with a '_'.
  - L115 `no-unused-vars`: Variable 'sceneId' is declared but never used. Unused variables should start with a '_'.
  - L119 `no-unused-vars`: Variable 'nodeId' is declared but never used. Unused variables should start with a '_'.
- `src/tests/arch/designSystemBoundaries.test.ts` (2 errors, 0 warnings)
  - L4 `no-unused-vars`: Identifier 'ArchitectureError' is imported but never used.
  - L32 `no-unused-vars`: Variable 'componentsDir' is declared but never used. Unused variables should start with a '_'.
- `src/tests/arch/helpers/dependencyGraph.ts` (1 error, 0 warnings)
  - L80 `no-unused-vars`: Variable 'srcDir' is declared but never used. Unused variables should start with a '_'.
- `src/tests/arch/locationBlueprints.test.ts` (5 errors, 0 warnings)
  - L72 `no-unused-vars`: Variable 'filename' is declared but never used. Unused variables should start with a '_'.
  - L85 `no-unused-vars`: Variable 'filename' is declared but never used. Unused variables should start with a '_'.
  - L98 `no-unused-vars`: Variable 'filename' is declared but never used. Unused variables should start with a '_'.
  - L157 `no-unused-vars`: Variable 'filename' is declared but never used. Unused variables should start with a '_'.
  - L159 `no-unused-vars`: Variable 'key' is declared but never used. Unused variables should start with a '_'.
- `src/tests/integration/context/saveAndRestoreLifecycle.integration.test.ts` (1 error, 0 warnings)
  - L111 `no-unused-vars`: Variable 'success' is declared but never used. Unused variables should start with a '_'.

### How to fix each rule in this codebase

**`no-unused-vars`** (25 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/lib/schemas/__tests__/enemySkillsReferential.unit.test.ts src/lib/schemas/__tests__/rpgMechanicsData.unit.test.ts src/lib/schemas/__tests__/schemas.unit.test.ts src/lib/schemas/__tests__/visualNovelSchema.unit.test.ts src/tests/arch/designSystemBoundaries.test.ts src/tests/arch/helpers/dependencyGraph.ts src/tests/arch/locationBlueprints.test.ts src/tests/integration/context/saveAndRestoreLifecycle.integration.test.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-09

- Folder: src/tests/integration/engine, src/ui/__tests__, src/ui/controls/modal, src/ui/core/dialog/__tests__, src/ui/core/input/__tests__, src/ui/core/select/__tests__, src/ui/core/slider/__tests__, src/ui/core/switch/__tests__, src/ui/core/tabs/__tests__, src/ui/core/tabs, src/ui/rpg/error-boundary/__tests__
- Files: 13, errors: 20, warnings: 5, total 25
- Rules: no-unused-vars (13), no-explicit-any (5), rules-of-hooks (3), no-require-imports (2), prefer-const (1), no-empty-object-type (1)

### Files and findings

- `src/tests/integration/engine/audioSubsystemBridge.integration.test.ts` (3 errors, 0 warnings)
  - L12 `no-unused-vars`: Variable 'playedBgmTracks' is assigned a value but never used. Unused variables should start with a '_'.
  - L25 `no-unused-vars`: Parameter 'ctx' is declared but never used. Unused parameters should start with a '_'.
  - L25 `no-unused-vars`: Parameter 'dest' is declared but never used. Unused parameters should start with a '_'.
- `src/tests/integration/engine/characterSelection.integration.test.ts` (1 error, 2 warnings)
  - L5 `no-unused-vars`: Identifier 'createDefaultInventory' is imported but never used.
  - L114 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L132 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/ui/__tests__/genericControls.unit.test.tsx` (3 errors, 0 warnings)
  - L3 `no-unused-vars`: Identifier 'X' is imported but never used.
  - L3 `no-unused-vars`: Identifier 'Search' is imported but never used.
  - L149 `prefer-const`: `query` is never reassigned.
- `src/ui/__tests__/modal.unit.test.tsx` (1 error, 0 warnings)
  - L36 `no-unused-vars`: Variable 'container' is declared but never used. Unused variables should start with a '_'.
- `src/ui/controls/modal/ModalCloseButton.tsx` (1 error, 0 warnings)
  - L7 `no-empty-object-type`: Do not use an empty interface declaration.
- `src/ui/core/dialog/__tests__/dialog.unit.test.tsx` (1 error, 0 warnings)
  - L17 `no-unused-vars`: Variable 'container' is declared but never used. Unused variables should start with a '_'.
- `src/ui/core/input/__tests__/input.unit.test.tsx` (1 error, 0 warnings)
  - L78 `no-unused-vars`: Parameter 'val' is declared but never used. Unused parameters should start with a '_'.
- `src/ui/core/select/__tests__/select.unit.test.tsx` (1 error, 0 warnings)
  - L1 `no-unused-vars`: Identifier 'mock' is imported but never used.
- `src/ui/core/slider/__tests__/slider.unit.test.tsx` (1 error, 0 warnings)
  - L40 `no-unused-vars`: Parameter 'val' is declared but never used. Unused parameters should start with a '_'.
- `src/ui/core/switch/__tests__/switch.unit.test.tsx` (1 error, 0 warnings)
  - L31 `no-unused-vars`: Parameter 'checked' is declared but never used. Unused parameters should start with a '_'.
- `src/ui/core/tabs/__tests__/tabs.unit.test.tsx` (1 error, 0 warnings)
  - L38 `no-unused-vars`: Parameter 'id' is declared but never used. Unused parameters should start with a '_'.
- `src/ui/core/tabs/tabs.tsx` (3 errors, 0 warnings)
  - L96 `rules-of-hooks`: React Hook "useState" is called conditionally. React Hooks must be called in the exact same order in every component render.
  - L100 `rules-of-hooks`: React Hook "useCallback" is called conditionally. React Hooks must be called in the exact same order in every component render.
  - L110 `rules-of-hooks`: React Hook "useMemo" is called conditionally. React Hooks must be called in the exact same order in every component render.
- `src/ui/rpg/error-boundary/__tests__/error-boundary-internals.unit.test.tsx` (2 errors, 3 warnings)
  - L146 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L154 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L157 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L181 `no-require-imports`: Expected "import" statement instead of "require" call
  - L187 `no-require-imports`: Expected "import" statement instead of "require" call

### How to fix each rule in this codebase

**`no-unused-vars`** (13 in this batch)

- Delete the unused import, variable or type. Read the whole file first: a value may be used only in a type position or inside a test helper.
- A function parameter that the signature requires (callback, interface method, React prop position) may be renamed with a leading `_`, which the config ignores. Do not rename any other parameter.
- Do not delete a value whose only use is a side effect (an import that registers a module); if unsure, add nothing and report it to the reviewer.

**`prefer-const`** (1 in this batch)

- Change `let` to `const` for a binding that is never reassigned. Check that no later line assigns it.

**`rules-of-hooks`** (3 in this batch)

- First check whether the flagged `use*` call is an actual React hook or a non-hook domain/controller/callback method (for example `usePotion` or `useQuickPotion`).
  - If it is a domain or controller method rather than a React hook: rename the method (e.g., `consumePotion`, `triggerQuickPotion`) and update its callers, preserving exact execution timing. Never move a side-effecting method call above an early return.
  - If it is a real React hook running after an early `return` or inside an `if`/`&&`: move the hook above the first condition or return, then branch on the value in JSX or inside the hook callback.
- Run the relevant unit and integration tests to confirm identical behaviour across every state.

**`no-empty-object-type`** (1 in this batch)

- An empty `interface X {}` or `type X = {}` says nothing. If it extends one type, use `type X = Y` (or `interface X extends Y {}` becomes `type X = Y`). If it is a props type for a component with no props, remove the props parameter from the component and from its callers in the batch.

**`no-explicit-any`** (5 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

**`no-require-imports`** (2 in this batch)

- Replace `require('x')` with a static `import` at the top of the file. If the `require` sat inside a function to break an import cycle, check first whether the cycle still exists after moving the import; keep the behaviour identical and report any doubt.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/tests/integration/engine/audioSubsystemBridge.integration.test.ts src/tests/integration/engine/characterSelection.integration.test.ts src/ui/__tests__/genericControls.unit.test.tsx src/ui/__tests__/modal.unit.test.tsx src/ui/controls/modal/ModalCloseButton.tsx src/ui/core/dialog/__tests__/dialog.unit.test.tsx src/ui/core/input/__tests__/input.unit.test.tsx src/ui/core/select/__tests__/select.unit.test.tsx src/ui/core/slider/__tests__/slider.unit.test.tsx src/ui/core/switch/__tests__/switch.unit.test.tsx src/ui/core/tabs/__tests__/tabs.unit.test.tsx src/ui/core/tabs/tabs.tsx src/ui/rpg/error-boundary/__tests__/error-boundary-internals.unit.test.tsx
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-10

- Folder: src/game/engine/meta/__tests__, src/game/engine/meta, src/game/engine, src/game/logic/__tests__, src/game/logic
- Files: 8, errors: 0, warnings: 14, total 14
- Rules: no-explicit-any (11), no-else-return (3)

### Files and findings

- `src/game/engine/meta/__tests__/metaParsers.unit.test.ts` (0 errors, 1 warning)
  - L226 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/MetaParser.ts` (0 errors, 1 warning)
  - L177 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/spriteAnimator.ts` (0 errors, 1 warning)
  - L50 `no-else-return`: Unnecessary `else` after `return`.
- `src/game/engine/spriteTypes.ts` (0 errors, 3 warnings)
  - L148 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L149 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L150 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/logic/__tests__/domainLogging.unit.test.ts` (0 errors, 2 warnings)
  - L261 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L275 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/logic/__tests__/domainResults.unit.test.ts` (0 errors, 3 warnings)
  - L51 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L67 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L71 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/logic/__tests__/skills.unit.test.ts` (0 errors, 1 warning)
  - L133 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/logic/magic.ts` (0 errors, 2 warnings)
  - L57 `no-else-return`: Unnecessary `else` after `return`.
  - L65 `no-else-return`: Unnecessary `else` after `return`.

### How to fix each rule in this codebase

**`no-else-return`** (3 in this batch)

- Remove the `else` after a `return` and de-indent its body: an early `return` followed by the code that used to sit in the `else`. This is a pure refactor.

**`no-explicit-any`** (11 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/engine/meta/__tests__/metaParsers.unit.test.ts src/game/engine/meta/MetaParser.ts src/game/engine/spriteAnimator.ts src/game/engine/spriteTypes.ts src/game/logic/__tests__/domainLogging.unit.test.ts src/game/logic/__tests__/domainResults.unit.test.ts src/game/logic/__tests__/skills.unit.test.ts src/game/logic/magic.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-11

- Folder: src/ui/primitives, src/ui/rpg/item-icon, src/ui/typography
- Files: 10, errors: 0, warnings: 20, total 20
- Rules: only-export-components (20)

### Files and findings

- `src/ui/primitives/Badge.tsx` (0 errors, 2 warnings)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L2 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/primitives/Button.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/primitives/IconButton.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/primitives/ItemIcon.tsx` (0 errors, 4 warnings)
  - L7 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L8 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L9 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L10 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/primitives/KbdGroup.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/primitives/KbdKey.tsx` (0 errors, 2 warnings)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L2 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/primitives/ProgressBar.tsx` (0 errors, 2 warnings)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L2 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/rpg/item-icon/item-icon.tsx` (0 errors, 4 warnings)
  - L63 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L67 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L71 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L95 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/typography/List.tsx` (0 errors, 2 warnings)
  - L5 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L33 `only-export-components`: Fast refresh only works when a file only exports components. Move your React context(s) to a separate file.
- `src/ui/typography/MetaItem.tsx` (0 errors, 1 warning)
  - L7 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.

### How to fix each rule in this codebase

**`only-export-components`** (20 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/ui/primitives/Badge.tsx src/ui/primitives/Button.tsx src/ui/primitives/IconButton.tsx src/ui/primitives/ItemIcon.tsx src/ui/primitives/KbdGroup.tsx src/ui/primitives/KbdKey.tsx src/ui/primitives/ProgressBar.tsx src/ui/rpg/item-icon/item-icon.tsx src/ui/typography/List.tsx src/ui/typography/MetaItem.tsx
bun run typecheck
bun test:unit
bun test:arch
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration is optional unless the change touches game logic.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-12

- Folder: src/context, src/context/hooks, src/developer/subtabs/atlas, src/developer/subtabs/atlas/hooks, src/developer/subtabs/datastudio
- Files: 10, errors: 0, warnings: 22, total 22
- Rules: only-export-components (16), refs (2), no-else-return (2), set-state-in-effect (2)

### Files and findings

- `src/context/GameSessionContext.tsx` (0 errors, 5 warnings)
  - L30 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L31 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L32 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L33 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L115 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/hooks/useEngineSubscription.ts` (0 errors, 1 warning)
  - L13 `refs`: Cannot access refs during render
- `src/context/I18nContext.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/context/LocaleContext.tsx` (0 errors, 3 warnings)
  - L23 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L132 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L140 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/SaveGameContext.tsx` (0 errors, 3 warnings)
  - L78 `no-else-return`: Unnecessary `else` after `return`.
  - L119 `no-else-return`: Unnecessary `else` after `return`.
  - L218 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/SettingsContext.tsx` (0 errors, 1 warning)
  - L199 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/ViewportContext.tsx` (0 errors, 5 warnings)
  - L11 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L25 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L50 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L80 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L179 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/developer/subtabs/atlas/AtlasSlicerSubtab.tsx` (0 errors, 1 warning)
  - L60 `refs`: Cannot access refs during render
- `src/developer/subtabs/atlas/hooks/useAtlasPlayback.ts` (0 errors, 1 warning)
  - L54 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
- `src/developer/subtabs/datastudio/DataStudioSubtab.tsx` (0 errors, 1 warning)
  - L170 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders

### How to fix each rule in this codebase

**`no-else-return`** (2 in this batch)

- Remove the `else` after a `return` and de-indent its body: an early `return` followed by the code that used to sit in the `else`. This is a pure refactor.

**`only-export-components`** (16 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

**`refs`** (2 in this batch)

- Do not read `ref.current` during render. Move the read into an effect, an event handler, or a subscription callback. If the UI depends on the value, store it in state (or derive it from a snapshot in the hook) so the render is a pure function of its inputs.
- Check the hooks in `src/context/hooks` and `src/game-menu/controls` for the same snapshot semantics after the change: the snapshot a component renders must not change.

**`set-state-in-effect`** (2 in this batch)

- A `setState` called directly in an effect causes an extra render. Remove the effect and derive the value during render, or initialize the state from its inputs (lazy initializer), or set it in the event handler that caused the change.
- Keep an effect only when it synchronizes with an external system (DOM, subscription, timer, network). In that case, move the `setState` into the callback of that system, not the effect body.
- Check the rendered result in the unit tests of the component; the output must be the same.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/context/GameSessionContext.tsx src/context/hooks/useEngineSubscription.ts src/context/I18nContext.tsx src/context/LocaleContext.tsx src/context/SaveGameContext.tsx src/context/SettingsContext.tsx src/context/ViewportContext.tsx src/developer/subtabs/atlas/AtlasSlicerSubtab.tsx src/developer/subtabs/atlas/hooks/useAtlasPlayback.ts src/developer/subtabs/datastudio/DataStudioSubtab.tsx
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-13

- Folder: src/game/loop/__tests__
- Files: 2, errors: 0, warnings: 22, total 22
- Rules: no-explicit-any (22)

### Files and findings

- `src/game/loop/__tests__/engineTechnicalErrors.unit.test.ts` (0 errors, 4 warnings)
  - L73 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L75 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L86 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L96 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/loop/__tests__/gameEngineLifecycle.unit.test.ts` (0 errors, 18 warnings)
  - L12 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L13 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L21 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L25 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L32 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L33 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L38 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L41 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L45 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L50 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L53 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L343 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L351 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L375 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L501 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L526 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L563 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L564 `no-explicit-any`: Unexpected `any`. Specify a different type.

### How to fix each rule in this codebase

**`no-explicit-any`** (22 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/loop/__tests__/engineTechnicalErrors.unit.test.ts src/game/loop/__tests__/gameEngineLifecycle.unit.test.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-14

- Folder: src/game/physics/__tests__, src/game/renderer/__tests__, src/hud/__tests__, src/test-utils, src/tests/arch, src/tests/integration/context
- Files: 7, errors: 0, warnings: 23, total 23
- Rules: no-explicit-any (22), only-export-components (1)

### Files and findings

- `src/game/physics/__tests__/physicsEngine.unit.test.ts` (0 errors, 4 warnings)
  - L104 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L105 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L493 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L510 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/renderer/__tests__/enemyAndActorRenderer.unit.test.ts` (0 errors, 8 warnings)
  - L11 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L16 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L16 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L23 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L53 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L81 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L108 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L139 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/renderer/__tests__/rendererProfilerAndBackdrop.unit.test.ts` (0 errors, 1 warning)
  - L178 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/hud/__tests__/hud.mapper.unit.test.ts` (0 errors, 4 warnings)
  - L47 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L127 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L178 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L228 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/test-utils/domTestUtils.tsx` (0 errors, 1 warning)
  - L5 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/tests/arch/atlasMetaConsistency.test.ts` (0 errors, 4 warnings)
  - L128 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L129 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L147 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L245 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/tests/integration/context/engineToReactStateFlow.integration.test.ts` (0 errors, 1 warning)
  - L87 `no-explicit-any`: Unexpected `any`. Specify a different type.

### How to fix each rule in this codebase

**`only-export-components`** (1 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

**`no-explicit-any`** (22 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/physics/__tests__/physicsEngine.unit.test.ts src/game/renderer/__tests__/enemyAndActorRenderer.unit.test.ts src/game/renderer/__tests__/rendererProfilerAndBackdrop.unit.test.ts src/hud/__tests__/hud.mapper.unit.test.ts src/test-utils/domTestUtils.tsx src/tests/arch/atlasMetaConsistency.test.ts src/tests/integration/context/engineToReactStateFlow.integration.test.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-15

- Folder: src/app, src/context
- Files: 5, errors: 0, warnings: 24, total 24
- Rules: only-export-components (22), static-components (1), exhaustive-deps (1)

### Files and findings

- `src/app/developerSuiteSlot.tsx` (0 errors, 2 warnings)
  - L15 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L43 `static-components`: Cannot create components during render
- `src/context/AudioSessionContext.tsx` (0 errors, 1 warning)
  - L75 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/ControlsContext.tsx` (0 errors, 8 warnings)
  - L20 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L21 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L27 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L53 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L60 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L71 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L231 `exhaustive-deps`: React Hook useMemo has unnecessary dependency: bindingsRevision
  - L256 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/context/GameContext.tsx` (0 errors, 12 warnings)
  - L44 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L45 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L46 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L47 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L48 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L49 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L50 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L51 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L52 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L53 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L54 `only-export-components`: This rule can't verify that `export *` only exports components.
  - L55 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/context/GameEngineContext.tsx` (0 errors, 1 warning)
  - L196 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.

### How to fix each rule in this codebase

**`only-export-components`** (22 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

**`static-components`** (1 in this batch)

- A component declared inside another component's render resets its state on every render. Move it to module scope and pass the data it needs as props.

**`exhaustive-deps`** (1 in this batch)

- For an unnecessary dependency (such as `stateVersion` used only to invalidate a `useMemo` reading mutable engine state): do not drop it blindly if doing so freezes stale memoized values. Either read an immutable snapshot / derived field directly inside the memo, pass the changing data value itself as the dependency, or keep the explicit revision trigger with a clear comment and reviewer sign-off only when no cleaner reactive input exists.
- For a missing dependency: add it when doing so does not cause a render loop, or memoize an unstable object/array dependency (`useMemo` / `useCallback`) or move its creation inside the memo callback.
- Do not add `// oxlint-disable` or `eslint-disable` for this rule unless the reason is written next to it, and the reviewer agrees. Never disable it silently.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/app/developerSuiteSlot.tsx src/context/AudioSessionContext.tsx src/context/ControlsContext.tsx src/context/GameContext.tsx src/context/GameEngineContext.tsx
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-16

- Folder: src/developer/subtabs/levels, src/developer/subtabs/logs, src/game-menu/character, src/game-menu/controls/hooks, src/game-menu/controls, src/game-menu/layout, src/game-menu/modal/views, src/game/controllers/__tests__
- Files: 10, errors: 0, warnings: 24, total 24
- Rules: only-export-components (8), exhaustive-deps (7), set-state-in-effect (5), refs (3), no-explicit-any (1)

### Files and findings

- `src/developer/subtabs/levels/LevelPreviewCanvas.tsx` (0 errors, 1 warning)
  - L42 `refs`: Cannot access refs during render
- `src/developer/subtabs/levels/MapBrowserCanvas.tsx` (0 errors, 1 warning)
  - L77 `refs`: Cannot access refs during render
- `src/developer/subtabs/levels/useMapBrowserState.ts` (0 errors, 8 warnings)
  - L73 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
  - L83 `exhaustive-deps`: React hook useMemo depends on `draftTriggers`, which changes every render
  - L83 `exhaustive-deps`: React hook useMemo depends on `draftPortalsMap`, which changes every render
  - L96 `exhaustive-deps`: React hook useMemo depends on `draftTriggers`, which changes every render
  - L122 `exhaustive-deps`: React hook useCallback depends on `draftPortalsMap`, which changes every render
  - L122 `exhaustive-deps`: React hook useCallback depends on `draftTriggers`, which changes every render
  - L201 `exhaustive-deps`: React hook useMemo depends on `draftPortalsMap`, which changes every render
  - L201 `exhaustive-deps`: React hook useMemo depends on `draftTriggers`, which changes every render
- `src/developer/subtabs/logs/LogsSubtab.tsx` (0 errors, 1 warning)
  - L77 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
- `src/game-menu/character/CharacterStage.tsx` (0 errors, 1 warning)
  - L67 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
- `src/game-menu/controls/hooks/useGamepad.ts` (0 errors, 2 warnings)
  - L57 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
  - L62 `set-state-in-effect`: Calling setState synchronously within an effect can trigger cascading renders
- `src/game-menu/controls/useMenuGamepad.ts` (0 errors, 1 warning)
  - L122 `refs`: Cannot access refs during render
- `src/game-menu/layout/GameLayout.tsx` (0 errors, 7 warnings)
  - L12 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
  - L35 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
  - L56 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
  - L105 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
  - L120 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
  - L161 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
  - L236 `only-export-components`: Fast refresh only works when a file only exports components. Move your component(s) to a separate file.
- `src/game-menu/modal/views/ControlsMenuTab.tsx` (0 errors, 1 warning)
  - L27 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/game/controllers/__tests__/playerCommandController.unit.test.ts` (0 errors, 1 warning)
  - L283 `no-explicit-any`: Unexpected `any`. Specify a different type.

### How to fix each rule in this codebase

**`only-export-components`** (8 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

**`refs`** (3 in this batch)

- Do not read `ref.current` during render. Move the read into an effect, an event handler, or a subscription callback. If the UI depends on the value, store it in state (or derive it from a snapshot in the hook) so the render is a pure function of its inputs.
- Check the hooks in `src/context/hooks` and `src/game-menu/controls` for the same snapshot semantics after the change: the snapshot a component renders must not change.

**`set-state-in-effect`** (5 in this batch)

- A `setState` called directly in an effect causes an extra render. Remove the effect and derive the value during render, or initialize the state from its inputs (lazy initializer), or set it in the event handler that caused the change.
- Keep an effect only when it synchronizes with an external system (DOM, subscription, timer, network). In that case, move the `setState` into the callback of that system, not the effect body.
- Check the rendered result in the unit tests of the component; the output must be the same.

**`exhaustive-deps`** (7 in this batch)

- For an unnecessary dependency (such as `stateVersion` used only to invalidate a `useMemo` reading mutable engine state): do not drop it blindly if doing so freezes stale memoized values. Either read an immutable snapshot / derived field directly inside the memo, pass the changing data value itself as the dependency, or keep the explicit revision trigger with a clear comment and reviewer sign-off only when no cleaner reactive input exists.
- For a missing dependency: add it when doing so does not cause a render loop, or memoize an unstable object/array dependency (`useMemo` / `useCallback`) or move its creation inside the memo callback.
- Do not add `// oxlint-disable` or `eslint-disable` for this rule unless the reason is written next to it, and the reviewer agrees. Never disable it silently.

**`no-explicit-any`** (1 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/developer/subtabs/levels/LevelPreviewCanvas.tsx src/developer/subtabs/levels/MapBrowserCanvas.tsx src/developer/subtabs/levels/useMapBrowserState.ts src/developer/subtabs/logs/LogsSubtab.tsx src/game-menu/character/CharacterStage.tsx src/game-menu/controls/hooks/useGamepad.ts src/game-menu/controls/useMenuGamepad.ts src/game-menu/layout/GameLayout.tsx src/game-menu/modal/views/ControlsMenuTab.tsx src/game/controllers/__tests__/playerCommandController.unit.test.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-17

- Folder: src/game/engine/meta/parsers, src/game/engine/meta/slicing/__tests__, src/game/engine/meta/slicing
- Files: 13, errors: 0, warnings: 25, total 25
- Rules: no-explicit-any (25)

### Files and findings

- `src/game/engine/meta/parsers/AnimationTracksParser.ts` (0 errors, 2 warnings)
  - L13 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L18 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/AtlasGridParser.ts` (0 errors, 3 warnings)
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L14 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L15 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/BackgroundParser.ts` (0 errors, 2 warnings)
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L15 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/InfoFramesParser.ts` (0 errors, 2 warnings)
  - L10 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L17 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/InteractionParser.ts` (0 errors, 2 warnings)
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L16 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/MetaInfoParser.ts` (0 errors, 1 warning)
  - L21 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/PortraitMatrixParser.ts` (0 errors, 2 warnings)
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L20 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/RenderDirectivesParser.ts` (0 errors, 2 warnings)
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L16 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/SpatialLayoutParser.ts` (0 errors, 1 warning)
  - L12 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/StateMappingParser.ts` (0 errors, 2 warnings)
  - L10 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L17 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/parsers/VariantsParser.ts` (0 errors, 2 warnings)
  - L10 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L15 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/slicing/__tests__/atlasPresetsAndStudio.unit.test.ts` (0 errors, 2 warnings)
  - L63 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L84 `no-explicit-any`: Unexpected `any`. Specify a different type.
- `src/game/engine/meta/slicing/ISlicingStrategy.ts` (0 errors, 2 warnings)
  - L7 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L8 `no-explicit-any`: Unexpected `any`. Specify a different type.

### How to fix each rule in this codebase

**`no-explicit-any`** (25 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/game/engine/meta/parsers/AnimationTracksParser.ts src/game/engine/meta/parsers/AtlasGridParser.ts src/game/engine/meta/parsers/BackgroundParser.ts src/game/engine/meta/parsers/InfoFramesParser.ts src/game/engine/meta/parsers/InteractionParser.ts src/game/engine/meta/parsers/MetaInfoParser.ts src/game/engine/meta/parsers/PortraitMatrixParser.ts src/game/engine/meta/parsers/RenderDirectivesParser.ts src/game/engine/meta/parsers/SpatialLayoutParser.ts src/game/engine/meta/parsers/StateMappingParser.ts src/game/engine/meta/parsers/VariantsParser.ts src/game/engine/meta/slicing/__tests__/atlasPresetsAndStudio.unit.test.ts src/game/engine/meta/slicing/ISlicingStrategy.ts
bun run typecheck
bun test:unit
bun test:arch
bun test:integration   # required: this batch touches game logic, context or integration code
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration must pass too.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-18

- Folder: src/ui/controls, src/ui/controls/field, src/ui/core/select, src/ui/core/slider, src/ui/core/switch, src/ui/core/tooltip, src/ui/layout
- Files: 19, errors: 0, warnings: 25, total 25
- Rules: only-export-components (25)

### Files and findings

- `src/ui/controls/ControlField.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/controls/Dialog.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/controls/field/ControlField.tsx` (0 errors, 1 warning)
  - L8 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/GameErrorBoundary.tsx` (0 errors, 1 warning)
  - L16 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/controls/Input.tsx` (0 errors, 1 warning)
  - L4 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/ItemSlot.tsx` (0 errors, 1 warning)
  - L5 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/Modal.tsx` (0 errors, 1 warning)
  - L8 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/controls/Select.tsx` (0 errors, 1 warning)
  - L7 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/Slider.tsx` (0 errors, 3 warnings)
  - L4 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L5 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L6 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/Switch.tsx` (0 errors, 3 warnings)
  - L4 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L5 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L6 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/Tabs.tsx` (0 errors, 3 warnings)
  - L9 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L10 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
  - L14 `only-export-components`: This rule can't verify that `export *` only exports components.
- `src/ui/controls/Textarea.tsx` (0 errors, 1 warning)
  - L4 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/Toast.tsx` (0 errors, 1 warning)
  - L6 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/controls/Tooltip.tsx` (0 errors, 1 warning)
  - L5 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/core/select/select.tsx` (0 errors, 1 warning)
  - L160 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/core/slider/slider.tsx` (0 errors, 1 warning)
  - L106 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/core/switch/switch.tsx` (0 errors, 1 warning)
  - L110 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/core/tooltip/tooltip.tsx` (0 errors, 1 warning)
  - L135 `only-export-components`: Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components.
- `src/ui/layout/Card.tsx` (0 errors, 1 warning)
  - L1 `only-export-components`: This rule can't verify that `export *` only exports components.

### How to fix each rule in this codebase

**`only-export-components`** (25 in this batch)

- Move every non-component export (constants, hooks, helper functions, context objects) to a sibling file with a clear name, for example `tooltip.constants.ts` or `useX.ts`, and import it from the component file. Type-only exports may stay.
- Update every importer of a moved export (grep the repo first). Keep the public barrel `index.ts` export list complete so no caller breaks.
- For `export *` (test utilities), replace it with explicit named exports so the rule can verify the file. Do not change what is exported.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/ui/controls/ControlField.tsx src/ui/controls/Dialog.tsx src/ui/controls/field/ControlField.tsx src/ui/controls/GameErrorBoundary.tsx src/ui/controls/Input.tsx src/ui/controls/ItemSlot.tsx src/ui/controls/Modal.tsx src/ui/controls/Select.tsx src/ui/controls/Slider.tsx src/ui/controls/Switch.tsx src/ui/controls/Tabs.tsx src/ui/controls/Textarea.tsx src/ui/controls/Toast.tsx src/ui/controls/Tooltip.tsx src/ui/core/select/select.tsx src/ui/core/slider/slider.tsx src/ui/core/switch/switch.tsx src/ui/core/tooltip/tooltip.tsx src/ui/layout/Card.tsx
bun run typecheck
bun test:unit
bun test:arch
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration is optional unless the change touches game logic.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## OX-19

- Folder: src/types
- Files: 1, errors: 0, warnings: 40, total 40
- Rules: no-explicit-any (40)

### Files and findings

- `src/types/bun-test.d.ts` (0 errors, 40 warnings)
  - L8 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L9 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L10 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L11 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L30 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L31 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L32 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L34 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L36 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L36 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L37 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L37 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L38 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L38 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L41 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L42 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L43 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L46 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L47 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L48 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L54 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L54 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L54 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L54 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L57 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L58 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L69 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L70 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L78 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L78 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L86 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L86 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L91 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L101 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L101 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L101 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L101 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L103 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L103 `no-explicit-any`: Unexpected `any`. Specify a different type.
  - L105 `no-explicit-any`: Unexpected `any`. Specify a different type.

### How to fix each rule in this codebase

**`no-explicit-any`** (40 in this batch)

- Replace `any` with the real type. Game types live in `src/game/types` (for example `Player`, `Enemy`, `Entity`); UI and context types live next to their module. Export the type from its owner module if it is not exported yet.
- If the real type is unknown at this point, use `unknown` and narrow it with a type guard (`typeof`, `in`, `Array.isArray`, or a small `isX(value): value is X` guard). Do not use `as unknown as X`.
- In tests, build fakes as typed object literals or with a typed factory (`Partial<T>` merged onto a complete base value). Do not cast a fake to the real type.
- For `src/types/bun-test.d.ts` (declaration file), use generics with the real call shape (`<T>(value: T) => ...`) or `unknown` parameters. Keep the declared names and signatures that `bun:test` callers use.

### Constraints

- Behaviour must not change. This is a lint-only refactor: no feature, no default value, no rendering change, no new public API.
- No `new Error(...)` in `src/` production code: use a `GameBaseError` subclass.
- `src/game/` stays free of DOM and React imports. No allocations inside `render()` loops.
- Bun only (`bun`, `bunx`). Never `npm`, `npx`, `yarn` or `pnpm`.
- Do not fix unrelated lint findings in files outside this batch (other batches own them). Creating required sibling files for `only-export-components` and updating importers of moved or renamed symbols is permitted, provided no new lint findings are introduced.
- Do not add `oxlint-disable` comments, `eslint-disable` comments or config changes to make a finding go away.
- Keep files UTF-8 without BOM, with the existing line endings of each file.

### Verify

```bash
bunx oxlint@1.95.0 src/types/bun-test.d.ts
bun run typecheck
bun test:unit
bun test:arch
```

Expected: the oxlint command prints 0 findings for these files; typecheck, unit and arch pass. Integration is optional unless the change touches game logic.

### Hydrogen review checklist

- [ ] Behaviour unchanged: the diff is a rename, a deletion, a type, a move or a dependency fix with the same runtime effect.
- [ ] No new casts: no `as unknown as`, no new `as X` added to get past a type error.
- [ ] Types are honest: `unknown` plus narrowing, or the real type from its owner module. No `any` replacement that hides the problem.
- [ ] No silenced rules: no new disable comment, and no `--max-warnings` or config change, unless the reason is written and approved.
- [ ] Tests still meaningful: no assertion removed or weakened to make a test compile; a fake still behaves like the real value.
- [ ] Changes stay scoped to this batch (plus any required sibling files / importer updates for moves or renames), and `bunx oxlint@1.95.0 <files>` reports 0 findings for every touched file.

## After the batches

- When all batches are merged, run `bun run lint:oxlint` and check 0 errors. Then make `oxlint` blocking: remove `continue-on-error` from `oxlint-report` in `.github/workflows/ci-pr.yml`, add it to required checks, and make `bun run lint` run Oxlint (see VC-237).
- Warnings are not blocking at that point. Warnings that remain are tracked here, not silenced.

