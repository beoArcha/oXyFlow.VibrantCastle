# Vibrant Castle — AI Operating Hub

## 1. Project Overview

*Vibrant Castle* is a 2D metroidvania. The direction is set in [`docs/tasks/VISION.md`](./docs/tasks/VISION.md):

* **Structure** is closer to 2D *Mario*: 8 worlds x 8 maps, with responsive, forgiving movement.
* **Maps, heroes and enemies** take elements of *Castlevania: Aria of Sorrow*.
* **Narration** follows *Bastion*. **Palette and mood** are autumn.
* **Controls** use a restricted pad layout (2 triggers, 4 face buttons, bumpers as selectors) or the keyboard.
* **Menus** are split: a game dialog and a separate dev dialog "Tworzenie" (dev builds only).
* **Assets** come in three tiers: `hi8bit` / `hi16bit` / `high`.
* **Characters** have six D&D-like attributes stored as D20 x10.

Codebase layout:

* **Simulation Core (`src/game/`)**: a deterministic Canvas 2D engine with a fixed-step loop (30/60/90/120 Hz). Pure TypeScript, zero UI dependencies.
* **Presentation Layer (`src/game-menu/`, `src/hud/`, `src/ui/`, `src/developer/`)**: a passive React 19 overlay. It reads immutable engine snapshots through React Context (`src/context/`).
* **Content Layer (`src/data/`, `src/assets/`)**: declarative JSON as the single source of truth, plus the PNG / SVG art tiers.
* **Tooling**: **Bun** only. Node.js and npm are not used.

---

## 2. Documentation Map

| Pillar | Location | Purpose |
| :--- | :--- | :--- |
| **Organizer** | [`AGENTS.md`](./AGENTS.md) | This hub: mission, tooling, invariants and where to look. |
| **Vision, roadmap, tasks** | [`docs/tasks/`](./docs/tasks) | [`VISION.md`](./docs/tasks/VISION.md): what we build. [`ROADMAP.md`](./docs/tasks/ROADMAP.md): phases, quality gates, planned / done cards. [`README.md`](./docs/tasks/README.md): card format and the index of phase files (`phase-N-0.M.x.md`) that hold the VC-xxx cards. |
| **Engineering rules** | [`.agents/rules/`](./.agents/rules) | Mandatory standards, listed below. |
| **Design docs** | [`docs/design/`](./docs/design) | Approved designs and contracts ([`menu-ux-plan.md`](./docs/design/menu-ux-plan.md), [`maps-contract.md`](./docs/design/maps-contract.md), [`character-system.md`](./docs/design/character-system.md), [`parallax.md`](./docs/design/parallax.md)) plus Phase 4 reviews and playtests. |

The engineering rules are:

* [`orchestration_and_phases.md`](./.agents/rules/orchestration_and_phases.md): delegation, merge, phases.
* [`development_workflow.md`](./.agents/rules/development_workflow.md): plan, execute, verify.
* [`code_cleanliness.md`](./.agents/rules/code_cleanliness.md): no `new Error`, no `any`.
* [`engine_architecture.md`](./.agents/rules/engine_architecture.md).
* [`frontend_ui.md`](./.agents/rules/frontend_ui.md).
* [`testing_standards.md`](./.agents/rules/testing_standards.md).
* [`content_and_assets.md`](./.agents/rules/content_and_assets.md).
* `graphify*.md`.

The system specifications live in [`docs/manifesto/`](./docs/manifesto) and the world lore in [`docs/lore/`](./docs/lore); [`docs/README.md`](./docs/README.md) indexes all docs. `docs/plan/` is git-ignored scratch space for local plans and never holds tracked files.

---

## 3. Orchestration, Phases and Merging

Full rules: [`.agents/rules/orchestration_and_phases.md`](./.agents/rules/orchestration_and_phases.md).

* A Claude **orchestrator** delegates task cards by model **class**: `tiny` / `small` / `medium` / `large` / `huge`. Docs name classes only, never models.
* The orchestrator reviews every result. It merges the PR itself once review and CI pass. It asks the owner only for decisions that shape future direction or carry great weight.
* One small PR per task card. Branch from `origin/main`. At most 4 concurrent delegated tasks that run builds or tests.
* Delegates never push or merge. Commits end with the `Co-Authored-By:` trailer.
* Work runs in **phases tied to versions**. Phase 5 = `0.4.x` (current); closing it starts phase 6 and `0.5.0`.
* Every phase ends with a **quality gate**, in this order:
  1. docs conformance check;
  2. docs update;
  3. general review;
  4. release;
  5. version bump.
* Releases and version bumps happen only at a gate.

---

## 4. Tooling Quick Reference (Bun Only)

```bash
bun dev               # Local dev server (Vite, port 3000)
bun run typecheck     # tsc --noEmit
bun run lint          # tsc --noEmit
bun run lint:oxlint   # Oxlint (non-blocking CI report until the fix plan reaches 0 errors)
bun test:unit         # Unit tests (AAA)
bun test:integration  # Integration tests (BDT)
bun test:scripts      # Tooling and script tests
bun test:arch         # AST architecture and boundary tests (src/tests/arch)
bun test:e2e          # Distribution smoke tests (need `bun run build:pages` first)
bun test              # Full suite
bun run coverage:gate # Coverage quality gate
bun run build:game    # Production game client
bun run build:pages   # Full distribution (dist/), game plus wiki
bun run preview:pages # Static local preview of dist/ under /oXyFlow.VibrantCastle/
bun scripts/version.ts # Build version: major.minor (package.json) + patch (first-parent commits since the minor bump)

bun scripts/validate-level.ts <id>     # Level-logic validator for one location (exit 1 on ERROR)
bun scripts/sprites/compile.ts <id>    # Compile hi8bit / hi16bit sprite sheets
bun scripts/repack-atlas.ts <id>       # Repack a painted sheet onto a clean grid
bun scripts/check-parallax-seams.ts    # Horizontal seam check on parallax PNGs
bun run perf:parallax                  # Headless parallax performance benchmark (VC-106)
bun run review:parallax                # Visual parallax contact-sheet gallery (VC-107)
bun run graph:build                    # Rebuild Graphify code knowledge graph (graphify-out/)
```

The pipeline is described in [`docs/manifesto/CONTENT_PIPELINE.md`](./docs/manifesto/CONTENT_PIPELINE.md).

Art quality tiers (`hi8bit` = code key `low`, `hi16bit` = `mid`, `high` = `high`) are defined in [`.agents/rules/content_and_assets.md`](./.agents/rules/content_and_assets.md) §6.1.

---

## 5. Current Phase and Backlog

Current phase: **phase 5, version 0.4.x**. The goals, exit criteria and card table are in [`docs/tasks/ROADMAP.md`](./docs/tasks/ROADMAP.md). The backlog is [`docs/tasks/phase-5-0.4.x.md`](./docs/tasks/phase-5-0.4.x.md), with the next phase in [`phase-6-0.5.x.md`](./docs/tasks/phase-6-0.5.x.md). Gaps against the pillars are listed in [`VISION.md`](./docs/tasks/VISION.md) and planned in the roadmap. Do not keep a second backlog here.

---

## 6. Hard Architectural Invariants

1. **Bun Runtime Discipline**: never run or propose `npm`, `npx`, `yarn` or `pnpm` commands.
2. **Layer Isolation**: the game engine (`src/game/`) stays pure TypeScript, with zero DOM or React imports.
3. **Passive UI Axiom**: React 19 is only a presentation overlay ($UI = f(\text{Snapshot})$). No gameplay state lives in React.
4. **Structured Error Hierarchy**: `new Error(...)` is forbidden in production code. Use domain classes that inherit from `GameBaseError`.
5. **Zero Render Allocations & FAR Opaque**: no object allocations inside `render()` loops. The parallax `FAR` layer is 100% opaque (`opaque: true`).
6. **Trademark-free text**: no console brand names anywhere in the repo (enforced by `src/tests/arch/trademarkNames.test.ts`). No local absolute user paths in docs, commits or PRs.
