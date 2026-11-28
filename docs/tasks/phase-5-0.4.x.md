# Phase 5: worlds and characters (0.4.x, current)

Updated: 2026-11-28. Part of the [task folder](./README.md). Phases, gates and the card format are described in the [README](./README.md) and the [roadmap](./ROADMAP.md).

## About this phase

Phase 5 opens when the [phase 4](./phase-4-0.3.x.md) gate (VC-090) passes and the version is bumped to `0.4.0`.

**Goal:**
- build on the contracts from phase 4: hybrid and fixed maps to the map contract;
- the attribute model in the engine, monsters on the same scale, progression trees and equipment;
- the `hi16bit` build-time bake;
- first gameplay gaps from the vision: enemy attacks, pad selector semantics, narrator wiring.

**Owner scope (2026-11-27).** Phase 5 must cover:
- **combat:** enemy damage (melee, firearm, magic, explosion, poison) and six-element Aether magic with a natural cycle: time, spirit, water, fire, earth, air;
- **maps:** a level-2 map for each of the 8 worlds;
- **monsters:** 1 universal monster in 8 world variants, plus 1 special monster per world;
- **engine:** zero allocations in the engine, a working FPS cap, 60 Hz physics as the base, algorithmic optimisation, SOLID;
- **lore and fun:** lore fixes and expansion, fun tuning, saving the game;
- **Tworzenie:** a bigger dev dialog;
- **menu:** fixes;
- **RPG:** a better character RPG system;
- **loot:** random lantern drops (details later), money, monster drops;
- **rest zone;**
- **repo, CI and site:** GitHub workflow optimisation and analysis, Dependabot, fixes to the github.io site, Google indexing, a security review, and GitHub repo quality.

The cards are in sections B2 to I below.

**Exit criteria:**
- 8 worlds each have a contract-compliant map 1;
- attributes drive HP/MP/Stamina and combat;
- enemies deal damage;
- the phase 5 quality gate passes.

**Quality gate checklist** (card `VC-199`, detail in [ROADMAP.md](./ROADMAP.md#quality-gate-end-of-every-phase-in-this-order)):
- [ ] 1. Docs quality and conformance check.
- [ ] 2. Docs update.
- [ ] 3. General review.
- [ ] 4. Release.
- [ ] 5. Version bump to `0.5.0`, approved by the owner.

**Cards still to be written:** pad layout with bumpers as selectors in gameplay; the reactive narrator wired to the engine (`VC-155` covers engine wiring). Moved from phase 4 at the gate: `VC-109b` and `VC-195`..`VC-197`.

---

## B. Assets and rendering

### VC-011 · hi16bit build step: SVG to PNG atlas
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo (after VC-010)
- **Goal:** no runtime SVG rasterisation, crisp pixels, faster frames.
- **Description:** SVG stays the editable source. The build bakes PNG atlases at integer scale, and the runtime decodes them once to `ImageBitmap`.
- **How (AI):**
  1. Add a script in `scripts/atlas` (playwright or resvg) plus a Vite hook or a pre-build step.
  2. Make the loader prefer the baked PNG.
  3. Add a benchmark note and tests.

### VC-109b · Repaint the 3 JPG parallax worlds as 3-tier PNGs
- **Phase:** 5 · **Type:** art · **Class:** medium · **Status:** todo (moved from Phase 4; after VC-109a #138)
- **Goal:** replace the 3 legacy JPG fars (`ashen_catacombs`, `alchemist_library`, `eclipse_crown`), their 3 JPG `var_b` mids, the 9 borrowed variation slots, and the remaining JPG fx files with original PNGs in `hi8bit`, `hi16bit`, and `high`, clearing `LEGACY_PARALLAX_JPG_ALLOWLIST`.
- **Description:** `VC-109a` (#138) derived `hi16bit` / `hi8bit` tiers for the 5 PNG worlds and generated `var_d_zone_boss` / `var_d_zone_rest` across all 8 worlds. The 8 files in `LEGACY_PARALLAX_JPG_ALLOWLIST` (`src/tests/arch/parallaxTaxonomy.test.ts`) and 9 borrowed `source` slots remain.
- **How (AI):**
  1. One world per PR: paint/generate the `far` (`2048x1152`, alpha-free PNG), own `var_a..d` (`1024 px` tall, true alpha, removing `screen` blend and `source` borrows), and derive `hi16bit` / `hi8bit` tiers.
  2. Replace `_shared/fx_sigil_high.jpg` and `eclipse_crown_fx_throne_high.jpg` with 3-tier PNGs (`_shared` / `eclipse_crown`).
  3. Re-run `bun scripts/parallax/buildMeta.ts` and `bun scripts/check-parallax-seams.ts`, shrink and empty `LEGACY_PARALLAX_JPG_ALLOWLIST`, and review contact sheets (`bun run review:parallax`) before merge.

---

## B2. Bestiary and world props

### VC-130 · Bestiary plan
- **Phase:** 5 · **Type:** plan · **Class:** large · **Status:** todo
- **Goal:** the phase 5 bestiary: **1 universal monster in 8 world variants**, plus **1 special monster per world** (8 + 8 = 16 entries). The long-term target of 8 base monsters x 8 worlds plus 2 unique per world stays the vision for later phases.
- **Owner update (2026-11-27):** the phase 5 scope is reduced to 1 universal (x8 variants) + 1 special per world.
- **How (AI):** design the universal monster, with each world variant fitting that world's lore (e.g. the owl: castle owl, clockwork owl, blizzard owl...), plus one special monster per world. Each entry uses damage sources from VC-037 and an element from VC-038. Write `docs/design/bestiary.md` with names PL/EN, world, role, attacks, element and tiers.

### VC-131 · Bestiary art and data, one PR per world
- **Phase:** 5 · **Type:** art / feat · **Class:** medium · **Status:** blocked (VC-130)
- **Goal:** every world's bestiary entries have sprites (`hi8bit`, `hi16bit` SVG; `high` PNG), metas, `enemies.json` entries and i18n, shipped one PR per world.
- **How (AI):** implement one world per PR following `docs/design/bestiary.md`: sprites (`hi8bit` and `hi16bit` SVG, `high` PNG), meta files, `enemies.json` entries and PL/EN i18n.

### VC-132 · World lanterns
- **Phase:** 5 · **Type:** art · **Class:** small · **Status:** todo
- **Goal:** each world gets its own lantern type with 3 tiers (`hi8bit`, `hi16bit`, `high`).
- **How (AI):** create a distinct lantern asset per world across all 3 tiers and wire it into the world's prop/asset registry.

### VC-133 · World props
- **Phase:** 5 · **Type:** art · **Class:** medium · **Status:** todo
- **Goal:** each world gets its own set of decorative elements across 3 tiers (`hi8bit`, `hi16bit`, `high`).
- **How (AI):** create world-specific decorative prop sets in all 3 tiers (`hi8bit`, `hi16bit`, `high`) matching each world's lore and palette.

---

## C. World and maps (8 worlds x 8 maps; today map 1 of each world)

### VC-021 … VC-025 · Hybrid maps: courtyard, thorn_chasm, clocktower, aether_sanctuary, grand_bastion
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo (after VC-020). One card per map.
- **Goal:** combine the baseline map's size and coherence with the newer map's interesting sections.
- **Description:** 8121dad has the bigger maps. HEAD has the smaller, more varied ones. Restore the lost levers (thorn_chasm, aether_sanctuary, the grand_bastion ward gate).
- **How (AI):**
  1. Diff both versions.
  2. Merge the layouts per the contract.
  3. Keep `locationLinks` and `validate-level` green.
  4. Attach a headless screenshot strip of the walk-through.

### VC-026 … VC-028 · Fix new maps: ashen_catacombs, alchemist_library, eclipse_crown
- **Phase:** 5 · **Type:** fix · **Class:** medium · **Status:** VC-026 ashen_catacombs, VC-027 alchemist_library done (2026-11-28); VC-028 todo (after VC-020). One card per map.
- **Goal:** bring the three new maps up to the contract (scale, flow, lever and gate, entries).
- **How (AI):** same as VC-021, against the contract only.

### VC-161 · Level-2 maps: one new map per world (8 PRs)
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo (after VC-020). One PR per world.
- **Goal:** each of the 8 worlds gets map 2, linked from map 1, following the map contract.
- **How (AI):**
  1. Design per the contract and the world dossier in `docs/lore/worlds/`.
  2. Add a lever-and-gate, a rest zone (VC-179) and narration beats (Tworzenie text tool, VC-075).
  3. Use enemies from the phase 5 bestiary.
  4. Keep `locationLinks` and `validate-level` green.
  5. Attach a headless walk-through strip.

---

## D. Characters, stats and equipment

### VC-031 · Attributes and automatic growth (engine)
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** blocked (VC-030)
- **Goal:** the attribute model drives HP/MP/Stamina and combat.
- **How (AI):**
  1. Extend `characterProfiles.ts` and `inventoryStats.ts`.
  2. Add a pure growth function with unit tests (curves from VC-030).
  3. Migrate saves.

### VC-032 · Monsters on the attribute scale
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** blocked (VC-030)
- **Goal:** enemies use the same 30-180 attribute scale.
- **How (AI):** convert `enemies.json` with a script and keep the time-to-kill per enemy within ±15%. Add a balance table to the PR.

### VC-037 · Enemies deal damage: contact, melee, ranged, magic, explosion, poison
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo
- **Goal:** every enemy can hurt the heroes through one or more damage sources, declared in data.
- **Description:** owner request (2026-11-27). The first set of sources:
  - **contact:** touching the enemy body;
  - **melee:** a cold weapon swing with a short hitbox in front of the enemy;
  - **ranged:** a firearm or thrown projectile;
  - **magic:** a spell projectile or area, carrying an Aether element (VC-038);
  - **explosion:** an area burst with falloff and knockback (bombs, exploding enemies);
  - **poison:** damage over time with a visible status icon and a duration; a cure item or a rest zone (VC-179) clears it.
  Each source has its own damage, knockback and telegraph (wind-up frames). Each uses the existing hero i-frames and the attribute scale (VC-032). Combat complexity stays at the level of the early castle games: readable patterns, few attacks per enemy.
- **How (AI):**
  1. Add a `damageSources` list per enemy in `enemies.json`: `{ kind: contact | melee | ranged | magic | explosion | poison, damage, knockback, windupMs, cooldownMs, range, element?, dot? }`. Give it a parser and a schema test.
  2. Resolve all kinds in `combatSystem.ts` through one hit pipeline.
  3. Ranged and magic reuse the projectile system.
  4. Write integration tests per kind (hit, knockback, i-frames, no double hit).
  5. Add at least one enemy per kind in the existing maps, with a screenshot strip.

### VC-038 · Aether elements: six schools with a natural cycle
- **Phase:** 5 · **Type:** plan + feat · **Class:** large · **Status:** todo
- **Goal:** Aether magic has six elements: **time, spirit, water, fire, earth, air**. They form a natural cycle of strengths and weaknesses, inspired by classic elemental-bending stories.
- **Description:** owner request (2026-11-27). Heroes' spells, enemy magic attacks (VC-037) and monster resistances (VC-130) all use the same element set. The cycle has to be readable: few rules, and each element has a clear counter. Time and spirit are the rare "higher" pair, tied to Aurelia's time-weaving and the Zone's spirit lore.
- **How (AI):**
  1. Write `docs/design/aether-elements.md`: the cycle diagram, the multipliers (e.g. x1.5 strong, x0.5 weak), the lore justification per element (link `docs/lore/`) and the status effects per element.
  2. Add a pure `elementMatrix` module with unit tests.
  3. Tag spells, enemy attacks and resistances in the data.
  4. Make the damage pipeline apply the multipliers.
  5. Add HUD and bestiary icons.

### VC-033 · Valen and Aurelia progression trees
- **Phase:** 5 · **Type:** plan · **Class:** large · **Status:** blocked (VC-030)
- **Goal:** distinct, lore-true growth paths with smaller stat gaps.
- **How (AI):** map skills and spells to tiers and attribute priorities, then update `skill_trees.json` in a follow-up `feat` card.

### VC-034 · Rational equipment model
- **Phase:** 5 · **Type:** plan · **Class:** large · **Status:** blocked (VC-030)
- **Goal:** clear slots and item rules.
- **Description:** slots, attribute bonuses, rarity, set rules, and a comparison stat.
- **How (AI):** write `docs/design/equipment.md` with the item schema and a migration of `items.json`.

### VC-036 · Inventory visuals
- **Phase:** 5 · **Type:** art · **Class:** medium · **Status:** blocked (VC-035)
- **Goal:** autumn and Aria-of-Sorrow look for slots, frames and icons.
- **How (AI):** start from a mock-up and reuse the theme tokens. Visual changes only.

### VC-160 · Better character RPG system (umbrella)
- **Phase:** 5 · **Type:** plan · **Class:** large · **Status:** blocked (VC-030)
- **Goal:** one coherent RPG system for Valen and Aurelia: attributes, growth, trees, equipment and elements, all working together.
- **How (AI):** tie VC-030, VC-031, VC-033, VC-034 and VC-038 into one design pass. Define the level curve, the attribute priorities 1/2/3 per hero, the element affinities and the gear slots. Split the result into small `feat` cards.

---

## E. Engine optimisation

### VC-162 · Zero allocations in the engine
- **Phase:** 5 · **Type:** refactor · **Class:** medium · **Status:** todo
- **Goal:** the simulation and render loops in `src/game/` allocate nothing per frame.
- **How (AI):**
  1. Write an allocation audit with the heap profiler over 1,000 frames per map.
  2. Fix every hot path with pools, preallocated buffers and no closures, template strings or array literals in loops.
  3. Add a CI guard: an allocation-spy integration test per subsystem.
  4. Extend the arch rule from `render()` to `update()`.

### VC-163 · FPS cap and 60 Hz physics base
- **Phase:** 5 · **Type:** fix / refactor · **Class:** medium · **Status:** done (2026-11-28)
- **Goal:** the configured FPS cap really holds (30 / 60 / 90 / 120). Physics always runs at a 60 Hz fixed step, independent of the render rate. Rendering interpolates between physics states.
- **How (AI):**
  1. Make the loop accumulator 60 Hz only, while the render pacing follows the cap.
  2. Add interpolation in the renderer.
  3. Write tests: at every cap, the physics results are identical and the frame pacing stays within +/-1 ms.
  4. Add a perf harness run per cap.

### VC-164 · Algorithmic optimisation and SOLID pass
- **Phase:** 5 · **Type:** refactor · **Class:** large · **Status:** todo
- **Goal:** fewer O(n^2) passes and clean module boundaries.
- **How (AI):**
  1. Add a spatial hash or grid broadphase for collisions and hits, and view culling for entities and props.
  2. Use cached lookups instead of linear scans.
  3. Write a SOLID review of `src/game/loop`, `engine` and `renderer`, with a cut into small PRs.
  4. Track the gain with the VC-106 harness before and after each PR.

---

## F. Lore, fun and saving

### VC-165 · Lore fixes and expansion
- **Phase:** 5 · **Type:** docs · **Class:** medium · **Status:** todo
- **Goal:** the lore stays coherent with the round 1-2 canon and grows: world dossiers for map 2, NPC goals and relationships, narrator notes per map, and the Aether elements (VC-038).
- **How (AI):** run discussion rounds with the owner (VC-082 style), then update `docs/lore/` and the wiki PL/EN.

### VC-166 · Fun tuning from the play-tests
- **Phase:** 5 · **Type:** tune · **Class:** medium · **Status:** todo (after VC-084, VC-085)
- **Goal:** the game feels like the vision: platformer-style jump, early castle-game combat, Bastion-like narration, Aria-of-Sorrow mood.
- **How (AI):** apply the ranked improvements from the VC-084 play-test (cards VC-150+) and the VC-085 feel metrics. Re-run both after each round.

### VC-167 · Save game
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo
- **Goal:** the player can save and load progress: location, hero stats and gear, inventory, money, opened gates and levers, defeated bosses, and settings.
- **How (AI):**
  1. Define a versioned save schema with migrations.
  2. Save at rest zones (VC-179) plus an autosave on map change.
  3. Add 3 slots in the menu.
  4. Write unit tests for serialisation and migration, and an integration test for save, reload, same state.

---

## G. Menu, Tworzenie and loot

### VC-168 · Menu fixes
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** partial (2026-11-28)
- **Goal:** fix the menu issues found in the phase 4 play-tests (VC-084, VC-089). Save/load entries (VC-167) are a later feature and are not part of this card.
- **How (AI):** collect the issues from the play-test docs and fix them one small PR at a time, with headless screenshots.
- **Description (2026-11-28, batch 1 on `fix/menu-batch-1`):** issues collected from `docs/design/gameplay-playtest.md` (VC-084), `docs/design/final-playtest-phase4.md` (VC-089) and `docs/design/gate-phase4-review.md`. Already fixed and skipped: VC-191, VC-192, VC-194, VC-201.

| Issue | Source | Still present | Status |
| :--- | :--- | :---: | :--- |
| Header brand shows `Słoneczny Bastion Zamku` / `Sunny Bastion of the Castle` (also in the help guide subtitle) | VC-084 §5, VC-089 §4 (VC-156) | yes | fixed in batch 1: `hud.ts` title and `helpGuideSubtitle` now read `Vibrant Castle` |
| Raw hex Tailwind classes in `src/game-menu/` (`GameLayout.tsx` x3, `DisplayTab.tsx`, `GraphicsQualitySection.tsx`) | gate-phase4-review M-5 (VC-210) | yes | fixed in batch 1: the five listed classes use `@ui` tokens. Other files still open (see checklist) |
| Dialog-open check via global `[data-slot="dialog-content"]` selector in `useMenuGamepad.ts` and `useAppHotkeys.ts` | gate-phase4-review Low 4 | yes | open (checklist) |

Not menu scope, so not tracked here: narrator banner over the play field (VC-084, VC-156 HUD part), `Quick potion slot` log noise (VC-193, done), HUD vitals sync (VC-190, done).

- **Remaining checklist (follow-up PRs):**
  - [ ] Replace the remaining raw hex classes in `src/game-menu/` (about 35 occurrences: `AtlasSheetViewer`, `CharacterStage`, `GamepadMapper`, `StatsWeaponsCard`, `VolumePresetBar`, `AudioTab`, `GameCombatTipsSection`, `GameConfigBarSection`, `GameSaveSection`, `LocationsTab`, `SkillDetailsCard`, `SkillNodeItem`, `SkillPlayerTabs`, `SkillPropertyMatrix`, `SkillRequirementRow`, `SkillRestrictionsBox`, `SkillTreeConstellation`). Add a token for `#0c0402`/`#1c0c07`-like tones if the nearest token is visibly off.
  - [ ] Extend `src/tests/arch/designSystemBoundaries.test.ts` to `src/game-menu/` and `src/hud/` once the list above is empty.
  - [ ] Replace the global dialog selector with an explicit open-dialog count from the modal manager (`useMenuGamepad.ts`, `useAppHotkeys.ts`).

### VC-169 · Tworzenie expansion
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo
- **Goal:** a bigger dev dialog. Restore the parity gaps (VC-140 to VC-145). Add authoring for map 2 (VC-161): place entities, zones and rest zones on the map browser. Add a loot-table editor (VC-178, VC-180).
- **How (AI):** one card per tool, building on the VC-075 map browser.

### VC-178 · Lantern drops (random)
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo (details from the owner later)
- **Goal:** breaking a lantern can drop random loot: money, potions, small items.
- **How (AI):** a seeded deterministic loot roll from a per-world loot table in data, a drop pickup entity and tests. Wait for the owner's details before tuning the tables.

### VC-179 · Rest zone
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo
- **Goal:** rest zones heal and cure (including poison from VC-037), save the game (VC-167) and switch the parallax to its `rest` variant (VC-103, VC-109a).
- **How (AI):** a zone kind `rest` in the map contract plus an interaction prompt, with a short narrator line on first visit. Add at least one rest zone per world.

### VC-180 · Money and monster drops
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo
- **Goal:** monsters drop money and items; money shows in the HUD and the inventory and is kept in saves.
- **How (AI):**
  1. Add a `drops` table per enemy in `enemies.json` (chance, item or money range) with a seeded roll.
  2. Add a pickup magnet and HUD counter.
  3. Write balance tests and a schema test.
  4. Share the loot roll with VC-178.

---

## H. Developer tools and review

### VC-080 · Balance review after c4758f3
- **Phase:** 5 · **Type:** review · **Class:** medium · **Status:** blocked (VC-030)
- **Goal:** check the rewritten enemy, skill, item and structure values.
- **How (AI):** produce a diff table against 8121dad, flag the outliers, and feed them into VC-032/VC-033.

### VC-140 · Data Studio bestiary gallery
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo
- **Goal:** restore the visual bestiary card gallery and entry inspector in Data Studio (`enemies` tab).
- **How (AI):** restore `BestiaryGalleryView`, `BestiaryCardItem`, `BestiaryFilters`, and `BestiaryEntryInspector` from `8121dad` (`src/developer/subtabs/datastudio/components/bestiary/`) and wire a catalog/editor mode toggle into `DataStudioSubtab.tsx`.

### VC-141 · Data Studio VN stage preview
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo
- **Goal:** restore the multi-character VN stage and dialogue bubble preview in Data Studio (`vn` tab).
- **How (AI):** restore `MultiCharacterStage`, `DialogueBubble`, and `SceneSelectorHeader` from `8121dad` (`src/developer/subtabs/datastudio/components/vn/` + `services/visualNovelService.ts`) and integrate them into `DataStudioSubtab.tsx`.

### VC-142 · Data Studio JSON export modal
- **Phase:** 5 · **Type:** feat · **Class:** tiny · **Status:** todo
- **Goal:** restore the inspectable JSON export modal across Data Studio editors.
- **How (AI):** restore `JsonExportModal` and `ExportToolbar` from `8121dad` (`src/developer/subtabs/datastudio/components/`) so devs can inspect formatted JSON, byte size, copy, and download from `DataStudioSubtab.tsx`.

### VC-143 · Debug live state dump card
- **Phase:** 5 · **Type:** feat · **Class:** tiny · **Status:** todo
- **Goal:** restore the on-screen live JSON state dump card in Engine Debug.
- **How (AI):** restore `DebugStateDumpCard` from `8121dad` (`src/developer/subtabs/debug/DebugStateDumpCard.tsx`) using `CopyableSnippet` and render it in `DebugSubtab.tsx`.

### VC-144 · Log item drawer with copyable context
- **Phase:** 5 · **Type:** feat · **Class:** tiny · **Status:** todo
- **Goal:** restore the structured log item drawer with copyable context and styled error stack traces in Log Stream.
- **How (AI):** restore `LogsItemDrawer` from `8121dad` (`src/developer/subtabs/logs/LogsItemDrawer.tsx`) using `CopyableSnippet` for both `context` and `error.stack`, replacing the plain `<pre>` expansion in `LogsSubtab.tsx`.

### VC-145 · Atlas hero pixel tier toggle
- **Phase:** 5 · **Type:** feat · **Class:** tiny · **Status:** todo
- **Goal:** restore the `hi8bit` / `hi16bit` / `high` tier switcher for hero sheets in the Atlas Slicer.
- **How (AI):** restore `AtlasTierToggle` and `heroPixelTiers.ts` from `8121dad` (`src/developer/subtabs/atlas/`) and wire it into `AtlasSlicerSubtab.tsx` / `AtlasPresetPicker.tsx`.

---

## I. Repo, CI and site

### VC-181 · GitHub workflow analysis and optimisation
- **Phase:** 5 · **Type:** ci · **Class:** medium · **Status:** analysed (2026-11-28): docs/design/ci-review.md
- **Goal:** faster and cheaper CI with the same safety: find the changes the workflows need and apply them.
- **How (AI):**
  1. Write `docs/design/ci-review.md`: the job graph, the duration per job from recent runs (`gh run list` / `gh run view --json`), duplicate work across ci-pr, ci-main, deploy-pages and release-promote, cache hit rates, concurrency groups, path filters, and the required checks against branch protection.
  2. Apply the safe wins one small PR at a time: dependency and build caching, shared build artifacts, `concurrency` with cancel-in-progress on PRs, path filters for docs-only changes (keeping the required checks satisfied), and pinned action versions by SHA.
  3. Report the before/after durations.

### VC-182 · Dependabot
- **Phase:** 5 · **Type:** ci · **Class:** small · **Status:** todo
- **Goal:** automated, grouped dependency and GitHub Actions updates.
- **How (AI):**
  1. Add `.github/dependabot.yml` for `bun` (or the npm ecosystem reading `package.json` / `bun.lock`, whichever Dependabot supports for Bun) and `github-actions`. Run weekly, group minor and patch updates, limit open PRs, and add labels.
  2. Document how update PRs go through the normal review and auto-merge rules.

### VC-183 · github.io site fixes
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28)
- **Goal:** the Pages site (the wiki plus the "Graj" game frame) works and looks right on desktop and mobile.
- **What was fixed:**
  - Wrapped `.wiki-header-inner` on mobile (`<= 768px`) with `.wiki-nav` on row 2 (`order: 3; flex-basis: 100%`) so nav links are never squeezed or click-intercepted, and eliminated horizontal overflow (`overflow=0` across all 9 pages in PL and EN at `1280×800` and `390×844`).
  - Removed the mobile `min-height: 300px` override on `.viewport-frame` and adjusted `.viewport-splash` mobile typography/padding so the game frame stays `16:9` (`362×204`, aspect `1.778`) on mobile.
  - Fixed nested bold+italic markdown rendering (`**...*...***`) in `scripts/wiki/wikiMarkdown.ts` so `intro.md` list headings render cleanly without stray asterisks.
  - Added offline link-check script test `scripts/__tests__/wikiLinks.test.ts` to `bun test:scripts`.
- **How (AI):**
  1. Run a headless pass over every wiki page PL/EN and the game page, using `bun run preview:pages`, then the live site.
  2. Fix broken links, assets, layout, language switching and the game frame sizing.
  3. Add a link-check script to `test:scripts`.

### VC-184 · Google indexing for the site
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo (Search Console verification needs the owner)
- **Goal:** the site is indexable and shows well in search results.
- **How (AI):**
  1. Generate a `sitemap.xml` and `robots.txt` in `build:pages`.
  2. Add per-page `<title>`, meta description, canonical, `hreflang` PL/EN, Open Graph tags and a basic JSON-LD (`VideoGame` / `WebSite`).
  3. Add a verification meta tag or file placeholder.
  4. The owner adds the property in Google Search Console and submits the sitemap.
  5. Add a script test that checks the sitemap and tags exist.

### VC-185 · Security review of the repo
- **Phase:** 5 · **Type:** review · **Class:** medium · **Status:** todo
- **Goal:** a written security review with the fixes applied.
- **How (AI):**
  1. Enable or confirm CodeQL code scanning, secret scanning and push protection, and Dependabot alerts.
  2. Audit the workflows: least-privilege `permissions`, no `pull_request_target` misuse, pinned actions, and safe use of `GITHUB_TOKEN` in release-promote.
  3. Review branch protection, the dependency audit (`bun audit` or an equivalent) and the site headers.
  4. Write `docs/design/security-review.md` with findings and severity, then fix them in small PRs.

### VC-186 · GitHub repo quality
- **Phase:** 5 · **Type:** chore · **Class:** small · **Status:** todo
- **Goal:** the repo page is clear and well kept.
- **How (AI):**
  1. Write a README with a description, screenshots, the play link and build steps (Bun).
  2. Add a license check, `CONTRIBUTING.md`, `SECURITY.md`, issue and PR templates, a `CODEOWNERS`, topics and description, and labels.
  3. Make the release notes template match VC-061.
  4. Clean up stale branches and worktrees, and keep only gate releases.

---

## J. Gameplay feel, combat, narration & HUD (from VC-084 playtest)

### VC-150 · Fix lever activation from sword reach and spell projectiles
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #168)
- **Goal:** slashing a lever within `40 px` sword reach or hitting it with a spell projectile flips the lever reliably without requiring player body overlap.
- **Description:** `CombatSystem.processMeleeAttacks` and `CombatSystem.updateProjectiles` delegate lever hits to `CollisionEngine.resolve`, which re-checks the player's body AABB instead of the sword `attackBox` or projectile (`src/game/physics/collisions.ts:242`).
- **How (AI):** extract a direct lever activation helper on `LeverCollisionStrategy` (or call `onLeverActivated` directly from `CombatSystem` when `isHit` is true), preserve `isActivated` idempotency + SFX/narration, and add AAA unit + integration tests for ranged sword and spell lever hits.

### VC-151 · Add player post-hit invulnerability frames (i-frames)
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #172)
- **Goal:** players gain `~60 ticks` (`1.0 s`) of invulnerability after taking hazard or enemy damage instead of losing `60+ HP` in `3 ticks` (`50 ms`).
- **How (AI):** add `invulnTimer` on `Player`, guard `HazardCollisionStrategy` and incoming enemy damage while `invulnTimer > 0`, decrement in `PlayerController`, blink/tint the player sprite during i-frames, and add unit tests.

### VC-152 · Implement enemy contact damage, knockback, and telegraphed attacks
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo
- **Goal:** active enemies deal contact damage with knockback and execute 1–2 readable, telegraphed 8-bit castle-action attacks per archetype.
- **Description:** today `EnemyAISystem` only patrols `patrolMinX..patrolMaxX`; enemies and bosses deal `0` damage even on full body overlap.
- **How (AI):** resolve player-enemy contact damage in the simulation step (respecting `invulnTimer` and `shieldActiveTime`), add simple wind-up -> active -> recovery attack states in `EnemyAISystem` (melee lunge, aerial dive, or single orb shot), and add unit + integration tests.

### VC-153 · Fix coyote/buffer 1-tick pre-decrement and tune windows to 117–133 ms
- **Phase:** 5 · **Type:** tune · **Class:** tiny · **Status:** done (2026-11-28)
- **Goal:** increase effective coyote time and jump buffer from `5 ticks` (`83.3 ms`) to `7–8 ticks` (`117–133 ms`), matching classic 2D platformer forgiveness.
- **Description:** `PlayerKinematics.update` decrements `coyoteTimer` and `jumpBufferTimer` before `processJumpTrigger` checks them, losing 1 tick of the configured `6`-tick window.
- **How (AI):** check `processJumpTrigger` before decrementing timers (or bump `maxCoyoteFrames` to `7` and `maxJumpBufferFrames` to `8`) in `src/game/physics/playerKinematics.ts`, update `playerKinematics.unit.test.ts`, and verify across 30/60/90/120 Hz.

### VC-154 · Add enemy hitstun/knockback and subtle melee hitstop
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo
- **Goal:** sword hits feel weighty with brief hitstop (`2–3 ticks`), enemy patrol pause during hitstun, and directional knockback on non-boss enemies.
- **How (AI):** pause enemy patrol movement while `enemy.damageTimer > 8`, nudge non-boss enemies away from the attacker while clamping to `patrolMinX..patrolMaxX`, add optional micro-hitstop in `CombatSystem`, and cover with unit tests.

### VC-155 · Wire `ReactiveNarratorManager` to `GameEngine` and replace legacy narration keys
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo (after VC-083)
- **Goal:** live *Bastion*-style reactive commentary fires from `GameEventBus` events (`HAZARD_DAMAGE`, `LOW_HEALTH`, `LEVER_ACTIVATED`, `SECRET_FOUND`, `ENEMY_DEFEATED`) and legacy pronoun/training lines are replaced.
- **Description:** `ReactiveNarratorManager` and `narrator_reactive.json` are currently unwired; Aurelia triggers `"between his fingers"`, Worlds 7–8 open with `trainingIntro`, and every defeat says `"training automaton"`.
- **How (AI):** wire `ReactiveNarratorManager` into `GameEngine` via `GameEventBus`, replace `"VOICE FROM THE BEYOND"`, `narrationMagicUsed`, `trainingIntro`, and defeat copy per `docs/lore/narrator.md` and `docs/design/demo-scenes/*.md`, and add integration tests.

### VC-156 · Reposition HUD narrator banner, expand control hints, and fix brand title
- **Phase:** 5 · **Type:** tune · **Class:** small · **Status:** todo
- **Goal:** narrator subtitles no longer occlude ground-level enemies/portals, on-screen control hints include Jump and Spells, and the header displays `"Vibrant Castle"`.
- **How (AI):** move `HUDNarratorBanner` to an unobtrusive upper band below the header, add Jump (`Space`) and Magic (`U`/`O`) to `HUDControlsHint`, update the app brand i18n key to `"Vibrant Castle"`, and verify with headless screenshots.

### VC-157 · Honor portal `activation: "interact"` and implement `checkpoint_mid` respawn
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28): part 1 (interact portals, #177) and part 2 (`checkpoint_mid` respawn, VC-238)
- **Goal:** portals require explicit interact input (preventing accidental back-portal exits) and players respawn at `checkpoint_mid` instead of restarting the whole map on a single pit fall.
- **Rule:** a hero who passes a location's `checkpoint_mid` while alive activates it. The defeat restart respawns there with full vitals and kept progression, or at the map start if none was passed. The settings "Restart location" always restarts at the map start and clears the checkpoint, as does any location change.
- **Progress (2026-11-28):** `activation: "interact"` portals fire only on overlap plus an Up press edge (Up pressed this tick, not held from before), with a HUD prompt badge. Interact portals ignore the post-load cooldown (the edge prevents a bounce); touch portals keep it. Part 2 (VC-238): `checkpoint_mid` runtime (`LevelLifecycleManager.updateCheckpointProgress`, `restartFromCheckpoint`), a defeat-only `onRestartFromCheckpoint` UI path, data on `courtyard` and `thorn_chasm`, and integration tests in `checkpointRespawn.integration.test.ts`. The other six maps still lack `checkpoint_mid` data.
- **How (AI):** require `up` / interact input when `portal.activation === "interact"` (with a clear on-screen prompt badge), add runtime activation + respawn for `checkpoint_mid` entries (`VC-020`), and add integration tests.

### VC-158 · Harmonize `aether_sanctuary` / `sanctuary_crystal` autumn palette and upgrade boss placeholders
- **Phase:** 5 · **Type:** tune · **Class:** small · **Status:** todo (coordinates with VC-122 / VC-131)
- **Goal:** replace neon cerulean/cyan in `aether_sanctuary` and `sanctuary_crystal` with twilight-autumn hues and prioritize `bastion_sentinel_boss` / `aether_sentinel` sprite upgrades.
- **How (AI):** tune `aether_sanctuary.json` theme gradient/fog and `sanctuary_crystal` tileset accents toward twilight indigo and warm amber/gold, and flag `bastion_sentinel_boss`, `shadow_knight`, and `aether_sentinel` in the `VC-122` / `VC-131` art queue.

### VC-159 · Smooth variable jump hold curve and add directional camera lookahead
- **Phase:** 5 · **Type:** tune · **Class:** small · **Status:** todo
- **Goal:** smoother mid-height hop modulation (`jumpHoldAcceleration`) and subtle camera lookahead so gaps and drops (`thorn_chasm`, `aether_sanctuary`) are visible before jumping.
- **How (AI):** refine `jumpHoldAcceleration` / `maxJumpHoldDuration` in `PlayerKinematics` for linear short-to-medium hop control, add velocity/facing lookahead + subtle downward peek in `CameraManager`, and verify with unit tests and `validate-level.ts`.

---

## K. Playtest polish & UI/devtools fixes (from VC-089)

### VC-190 · Sync initial player max HP/MP/Stamina with equipped starter gear
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #169)
- **Goal:** HUD vitals and Inventory derived stats show identical max HP, Mana, and Stamina right from initial spawn.
- **Description:** observed in VC-089 playtest: on fresh load in `courtyard`, the HUD shows `115 / 115` HP, `90 / 90` Mana, `115 / 115` Stamina while `InventoryStats` (`calculatePlayerDerivedStats`) displays `115 / 190`, `90 / 125`, `115 / 135`.
- **Decision:** `LevelDesigner.createPlayerEntity` runs the existing `syncPlayerMaxStats` (gear + skills, no duplicated formula) once on creation. A fresh spawn starts with current HP/MP/Stamina at the gear-aware max (full). The VC-213 respawn rule in `createLocationState` is unchanged; it reads the already synced `maxHealth`/`maxMana`/`maxStamina`, so a dead hero also respawns at the gear-aware max.
- **How (AI):** call the derived-stats recomputation/sync on initial player creation or level reset in `src/game/` (keeping HP/MP/Stamina clamped to max) and add a unit test asserting HUD snapshot and `calculatePlayerDerivedStats` match on spawn.

### VC-191 · Keep Inventory item inspector visible above the fold at 1280×800
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #173)
- **Goal:** selecting an item in the Inventory keeps the inspector card, stat comparison deltas, and action buttons visible without manual scrolling at `1280×800`.
- **Description:** observed in VC-089 (`13_inventory_compare.png`): inside `GameMenuDialog` (`h-[min(85vh,760px)]`), `InventoryItemDetails` sits partially below the fold at `1280×800`.
- **How (AI):** tighten vertical spacing in `InventoryPanel` / `InventoryPaperdoll` / `InventoryQuickBelt` (or auto-scroll the inspector into view on selection) and verify with a `1280×800` headless screenshot.

### VC-192 · Clean up raw hero id, duplicate vitals labels, and legacy P1 status title
- **Phase:** 5 · **Type:** fix · **Class:** tiny · **Status:** done (2026-11-28, #170)
- **Goal:** replace `P1 · valen` and duplicate progress-bar numbers in `DebugSubtab.tsx`, and replace `"Gracz 1 (Valen - Szkarłat)"` in `src/i18n/modules/hud.ts`.
- **Description:** observed in VC-089 (`19_dev_debug.png` and `06_dialog_tab_character.png`): `DebugSubtab.tsx` prints the raw `player.characterId` and repeats HP/MP/SP text above and inside `ProgressBar`, while `p1Status` still says `"Valen - Szkarłat"`.
- **How (AI):** resolve localized hero names in `DebugSubtab.tsx`, render each vitals readout once, update `p1Status` in `src/i18n/modules/hud.ts`, and update affected unit tests.

### VC-193 · Throttle or downgrade `Quick potion slot 1 is empty` warning
- **Phase:** 5 · **Type:** fix · **Class:** tiny · **Status:** done (2026-11-28, #171)
- **Goal:** empty quick-potion slot lookups no longer flood the `Logi` ring buffer with repeated `WARN` entries.
- **Description:** observed in VC-089 (`20_dev_logs.png`): `game:inventory` emits repeated `WARN Quick potion slot 1 is empty` records during gameplay/input checks.
- **How (AI):** downgrade empty-slot attempts to `DEBUG` (or rate-limit per slot) in the inventory potion handler and add a unit test.

### VC-194 · Deduplicate floating `Włącz Dźwięk` HUD pill against header audio toggle
- **Phase:** 5 · **Type:** fix · **Class:** tiny · **Status:** done (2026-11-28, #174)
- **Goal:** show only one audio-enable prompt in the header when audio is uninitialized, instead of both a header icon and a floating canvas pill.
- **Description:** observed in VC-089 (`02_wiki_graj_frame.png`): both the top header audio icon (`#top-audio-btn`) and the floating `Włącz Dźwięk` button on the right HUD edge render simultaneously.
- **How (AI):** remove the redundant floating canvas audio pill (or hide it when `#top-audio-btn` is present) and verify with a headless screenshot.
- **Decision (2026-11-28):** the floating pill was removed outright, not gated by a header flag. Every game layout mounts `GameLayout.Header` in `src/App.tsx`, and the wiki iframe loads that same app (`./game/index.html`), so no layout exists where the pill is the only prompt. `HUDControlsHint` no longer takes audio props, and the `enableAudio` i18n key was dropped. Unit tests: `HUDControlsHint` and `HUDOverlay` assert no audio prompt is rendered by the HUD.

---

## L. Parallax perf follow-ups (from VC-108 round 3)

### VC-195 · Measure Firefox parallax performance (`VC-108` follow-up)
- **Phase:** 5 · **Type:** test · **Class:** small · **Status:** todo
- **Goal:** run `bun run perf:parallax -- --browser firefox` against a matching Playwright Firefox build and verify desktop/low-power budgets.
- **Description:** in `VC-108` round 2/3 (`docs/perf/round-2.md`), the local Playwright cache held `firefox-1555` while `playwright-core@1.65.1` expects `firefox-1572`, failing `newContext` with a Juggler protocol mismatch (`Browser.setDownloadOptions`: unknown `legacyInterceptor`).
- **How (AI):** install the matching Playwright Firefox build (`firefox-1572`), run `bun run perf:parallax -- --browser firefox`, fix any Firefox-specific decode/composite bottlenecks if over budget, and append results to `docs/perf/`.

### VC-196 · Eliminate WebKit `grand_bastion` DPR 2 tail spike (`VC-108` follow-up)
- **Phase:** 5 · **Type:** perf · **Class:** small · **Status:** closed (2026-11-28): not reproducible. Four WebKit runs of `grand_bastion` at DPR 2 gave max <= 8 ms (perf flags are `--locations` / `--dprs`). Owner: the round-3 spike was probably an external factor (another app loading). Do not re-measure; stay vigilant, and reopen if a WebKit tail spike shows up again in a later perf round.
- **Goal:** bring WebKit `grand_bastion` DPR 2 `p99` (`52.60 ms`) and `max` (`64.00 ms`) within `<= 2 × p95` and `< 33 ms`.
- **Description:** observed in `VC-108` round 3 (`docs/perf/round-3.md`): `grand_bastion` DPR 2 passes `p95` (`7.00 ms <= 8.3 ms`) on WebKit 27.2, but hits a single-frame `64.00 ms` tail spike while all other 15 WebKit runs stay at `max <= 20.00 ms`.
- **How (AI):** profile `grand_bastion` DPR 2 under WebKit (`bun run perf:parallax -- --browser webkit --locations grand_bastion --dprs 2`), isolate whether the spike comes from `<canvas>` fallback surface transfer or first-draw image decode, smooth/defer the work, and re-measure.

### VC-197 · Fix parallax `off` mode slower than `low` on `clocktower` (`VC-108` follow-up)
- **Phase:** 5 · **Type:** perf · **Class:** small · **Status:** done (2026-11-28, #178)
- **Goal:** `parallaxQuality = "off"` renders faster than or equal to `"low"` across every map, eliminating the `clocktower` regression (`10.24 ms` vs `3.92 ms` tablet; `13.22 ms` vs `5.28 ms` laptop).
- **Description:** observed in `VC-108` round 3 (`docs/perf/round-3.md`): when `off` renders only the placeholder gradient, `GameRenderer` cannot skip the full-canvas clear and per-frame placeholder gradient fill on `clocktower` (`2440×1740`), making `off` ~2.5× slower than `low` (`hi8bit` opaque `far` bitmap).
- **How (AI):** cache the world's `off` placeholder backdrop onto a pre-rendered `ImageBitmap` / `<canvas>` surface (same opaque fast path as `far`), skip redundant canvas clears when opaque, and re-run `bun run perf:parallax -- --profile tablet --quality off` and `low-power-laptop`.

---

## M. Phase 4 general review (VC-090)

Follow-up cards created from [`docs/design/gate-phase4-review.md`](../design/gate-phase4-review.md) for all High and Medium findings (`VC-200`–`VC-211`).

### VC-200 · Evict and upgrade zone variant parallax textures cleanly
- **Phase:** 5 · **Type:** fix · **Class:** medium · **Status:** done (2026-11-28, #175)
- **Goal:** close and evict zone variant textures (`@boss`, `@rest`, `@secret`, `@story`) when leaving a location and allow quality upgrades (`mid` -> `high`) to reload higher tiers.
- **Description:** `LocationAssetLifecycle.unloadLocation` (`src/game/locations/locationAssetLifecycle.ts:486-503`) only evicts URLs in `location.parallaxBackground.layers`, while `buildResolvedParallax` (`src/game/locations/parser/locationParser.ts:76-140`) excludes zone variants and `ParallaxSystem.enqueueNearbyZoneVariant` (`src/game/parallax/render/ParallaxSystem.ts:990-1014`) loads them lazily. Moreover, `isManaged` (`ParallaxSystem.ts:997`) blocks upgrades when `setParallaxQuality` (`locationAssetLifecycle.ts:396-405`) skips `queue.clear()`, and `pendingVariantUrls` (`ParallaxSystem.ts:1018-1020`) is never cleared on failure.
- **How (AI):** track enqueued zone-variant keys per location and evict/close them on `unloadLocation`; invalidate or tier-key managed variant entries on quality upgrades; clear `pendingVariantUrls` in `.finally()`, and add an integrated `LocationAssetLifecycle` + `ParallaxSystem` test.

### VC-201 · Preserve `"create"` identity across repeated Map Text Tool draft edits
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #154)
- **Goal:** ensure editing a newly created narration trigger and clicking "Apply Draft" multiple times keeps it in exported `jsonPatch` / `layoutDiff`.
- **Description:** `handleCreateTriggerArea` (`src/developer/subtabs/levels/useMapBrowserState.ts:139-157`) creates triggers with `triggerIndex: undefined`, after which `handleApplyDraft` (`lines 178-200`) sets `mode: "edit-trigger"` (same on canvas selection via `mapEntities.ts:202-217` + `useMapBrowserState.ts:107-119`). Re-applying produces `kind: "edit"` with `originalIndex: undefined`, which `buildLocationTextPatch` (`src/developer/subtabs/levels/mapTextPatch.ts:173-175`) skips silently.
- **How (AI):** keep a pending-create draft key or `kind: "create"` state when `originalIndex` is `undefined`, update the created trigger entry in place, and add unit tests covering double-apply and canvas re-selection of new triggers.

### VC-202 · Dispose `ParallaxSystem` and `GameRenderer` listeners/caches on canvas reattach
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #158)
- **Goal:** prevent listener and offscreen surface leaks across `GameEngine.attachCanvas` calls and mounts.
- **Description:** `ParallaxSystem` (`src/game/parallax/render/ParallaxSystem.ts:237-239, 253-255`) drops unsubscribe callbacks from `subscribeQuality` and `subscribeRelease` (defaulting to global singletons) and exposes no `dispose()`. `GameEngine.attachCanvas` (`src/game/loop/engine.ts:184-195`) creates a fresh `GameRenderer` via `createDefaultParallaxSystem` (`src/game/parallax/parallaxWiring.ts:118-126`) without disposing any prior instance.
- **How (AI):** store unsubscribe handles and implement `dispose()` on `ParallaxSystem` and `GameRenderer`, call `this.renderer?.dispose()` in `GameEngine.attachCanvas`, and add a unit test verifying listener cleanup after reattach.

### VC-203 · Fix `release-promote.yml` duplicate Pages deploy, late tag check, and job permissions
- **Phase:** 5 · **Type:** ci · **Class:** small · **Status:** done (2026-11-28, #162)
- **Goal:** eliminate double `deploy-pages.yml` runs per release, verify tag availability before mutating `release`, and scope workflow permissions per job.
- **Description:** `.github/workflows/release-promote.yml:23-26` sets workflow-wide write permissions (`contents`, `pages`, `id-token`), `promote` pushes `refs/heads/release` (`line 140`, firing `deploy-pages.yml` `push` trigger at `deploy-pages.yml:3-18`) while `deploy-release` also calls `deploy-pages.yml` via `workflow_call` (`lines 158-170`), and tag collision (`lines 200-207`) is checked only after `promote` and `deploy-release` already ran.
- **How (AI):** move `permissions` down to each job (`contents: read` at workflow level), validate that `v${VERSION}` tag does not exist in `verify-main` before `promote`, and deduplicate the `deploy-pages.yml` trigger on promotion.

### VC-204 · Unify runtime parallax caching under `ParallaxLoadQueue`
- **Phase:** 5 · **Type:** fix · **Class:** medium · **Status:** done (2026-11-28, #180)
- **Goal:** eliminate split texture residency between `assetLoader.textureCache` and `defaultParallaxLoadQueue` so location unloads release all decoded parallax backdrops.
- **Description:** `createDefaultParallaxSystem` (`src/game/parallax/parallaxWiring.ts:118-126`) omits `loadQueue`, setting `useExplicitLoadQueue = false` (`src/game/parallax/render/ParallaxSystem.ts:234-235`). As a result `preload()` (`lines 333-359`) and `getImage()` fallback (`lines 695-701`) store textures in `assetLoader.textureCache` (`src/game/engine/assetLoader.ts:44`), which `defaultLocationAssetLifecycle` (`externalLoader = null` at `src/game/locations/locationAssetLifecycle.ts:360, 495`) never evicts.
- **How (AI):** route `createDefaultParallaxSystem` preload and fallback loads through `defaultParallaxLoadQueue` (or inject managed eviction for any remaining loader entries) and verify zero stale parallax entries remain in `assetLoader` after `unloadLocation`.

### VC-205 · Pin CI actions to SHAs, tighten artifact error handling, and run ESLint in `lint`
- **Phase:** 5 · **Type:** ci · **Class:** small · **Status:** partial (2026-11-28, #166; ESLint step deferred: `typescript-eslint` 8.x rejects the TypeScript 7.0 toolchain in `package.json`, so `eslint .` cannot run yet; `lint:eslint` added, `lint` unchanged)
- **Goal:** make CI builds reproducible and ensure ESLint rules (`eslint.config.js`) actually execute in `bun run lint` and PR checks.
- **Description:** Workflows (`ci-pr.yml`, `ci-main.yml`, `deploy-pages.yml`, `release-promote.yml`) and `.github/actions/setup-bun-cached/action.yml:8` use mutable tags (`@v4`, `@v2`, `@v5`, `@v3`) and `bun-version: latest`; `ci-pr.yml:94-105` and `ci-main.yml:97-108` set `continue-on-error: true` on coverage artifact downloads; `package.json:15` maps `"lint": "tsc --noEmit"` without running ESLint; `ci-main.yml` and `release-promote.yml:85-106` repeat the full suite.
- **How (AI):** pin all third-party workflow actions to full commit SHAs and pin a default Bun version, remove `continue-on-error: true` on `download-artifact`, wire ESLint cleanly alongside `tsc --noEmit`, and trim redundant sequential re-runs if artifact/SHA checks allow.

### VC-206 · Reset `ParallaxFrameTimeProbe` and sync `FPSManager` on target FPS changes
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #157)
- **Goal:** re-evaluate frame-time auto-downgrade whenever `setTargetFps()` changes the target refresh rate and sync initial FPS in the constructor.
- **Description:** `EngineSettingsController.setTargetFps` (`src/game/loop/engineSettingsController.ts:127-132`) updates `this.autoDowngradeProbe.setBudgetMs(...)` without resetting a finished probe or `hasProbeDowngraded`, and the constructor (`lines 59-87`) does not apply `initialTargetFps` to `fpsManager`.
- **How (AI):** reset the probe window and `hasProbeDowngraded` flag when target FPS changes in `setTargetFps`, apply `initialTargetFps` to `fpsManager` in the constructor, and add AAA unit tests covering `60 <-> 120` switches.

### VC-207 · Remove per-frame `render()` allocations and unify drawable readiness checks
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #163)
- **Goal:** eliminate repeated Promise/object/string allocations in `render()` hot paths and guard non-extensible `ImageBitmap` readiness checks.
- **Description:** `EngineFrameRenderer` (`src/game/loop/engineFrameRenderer.ts:40-42`) calls async `enterLocation()` every frame; `StructureRenderer.renderGoalPortal` (`src/game/renderer/structureRenderer.ts:183-192, 203`) allocates an options literal and fallback `cacheKey` string per portal per frame; `parallaxTiling.ts:227-228` and `ParallaxBackdropRenderer.ts:62, 155` check `.complete`/`.naturalWidth` directly even when `attachBitmapImageMetrics` (`browserBitmapDecoder.ts:58`) skips non-extensible bitmaps.
- **How (AI):** skip `enterLocation()` in `EngineFrameRenderer` when `currentLocation.id` has not changed, preallocate `goalOptions` and reuse cache keys in `StructureRenderer`, route readiness checks through shared drawable helpers, and verify with allocation tests.

### VC-208 · Eliminate remaining `: any` in atlas/meta parsers and raw `new Error` in scripts
- **Phase:** 5 · **Type:** refactor · **Class:** medium · **Status:** todo
- **Goal:** bring `src/game/engine/meta/**`, `spriteTypes.ts`, and asset/wiki scripts into full compliance with `code_cleanliness.md` §1.
- **Description:** `AtlasSlicingEngine.ts:71, 143`, `ISlicingStrategy.ts:7-8`, `MetaParser.ts:177`, `src/game/engine/meta/parsers/*.ts`, and `spriteTypes.ts:148-150` still use `: any` or `Record<string, any>`. `scripts/review/parallaxSheet.ts:103` and `scripts/wiki/{wikiContent.ts:163, wikiAppScript.ts:61, 97}` still throw raw `new Error(...)`.
- **How (AI):** replace all `: any` / `Record<string, any>` with `unknown` plus narrowing guards or typed interfaces, switch script throws to `AssetError` / `ParserError` where server-side imports apply, and verify `tsc --noEmit`, ESLint, and unit/script tests stay green.

### VC-209 · Decompose `LevelsSubtab.tsx`, extract i18n copy, and preserve map browser drafts across tab switches
- **Phase:** 5 · **Type:** refactor · **Class:** medium · **Status:** todo
- **Goal:** split the 857-line `LevelsSubtab.tsx` into focused modules under ~300 LOC, remove inline translations/styles, and prevent draft loss when switching sub-views.
- **Description:** `src/developer/subtabs/levels/LevelsSubtab.tsx` (857 LOC) mixes `matrix`, `browser`, `audit`, and `layers` views, hardcodes `isPl ? ... : ...` strings (`lines 184-240, 302-311, 397-403, 464-580, 628-754`), and uses `style={{ backgroundColor: world.accentHex }}` (`line 329`). Switching `viewMode` unmounts `MapBrowserPanel`, discarding `useMapBrowserState` drafts (`useMapBrowserState.ts:60-63`), and `line 227` leaves a `setTimeout` uncleaned on unmount.
- **How (AI):** extract `matrix`, `audit`, and `layers` view panels into separate files, move developer level copy into `src/i18n/modules/developer.ts`, keep or confirm unsaved draft state across view switches, and clean up the clipboard timer on unmount.

### VC-210 · Replace hardcoded hex styles in `src/game-menu/` with `@ui` design tokens and enforce in arch tests
- **Phase:** 5 · **Type:** refactor · **Class:** small · **Status:** todo
- **Goal:** align `src/game-menu/` styling with semantic design-system tokens and prevent regressions via `designSystemBoundaries.test.ts`.
- **Description:** `GameLayout.tsx:22, 41, 242`, `DisplayTab.tsx:55`, and `GraphicsQualitySection.tsx:137` use raw hex Tailwind classes (`bg-[#120704]`, `bg-[#160804]/95`, `bg-[#0c0402]`, `bg-[#140602]`, `border-[#5c2d18]`), while `src/tests/arch/designSystemBoundaries.test.ts:65, 121` only audits `datastudio` and `src/ui/`.
- **How (AI):** migrate the hardcoded hex classes to semantic `@ui` tokens/CSS variables, expand `designSystemBoundaries.test.ts` to cover `src/game-menu/` and `src/hud/`, and verify visually in headless browser screenshots.

### VC-211 · Align `simplified` layer URL lookup, tune idle-pump burst, and isolate default parallax singletons
- **Phase:** 5 · **Type:** fix · **Class:** medium · **Status:** done (2026-11-28, #165)
- **Goal:** make `LocationAssetLifecycle.getLayerUrls` match `simplified` load tasks, avoid 1.2s per-layer idle bottlenecks under active gameplay, and add test-reset support on default singletons.
- **Description:** `LocationAssetLifecycle.getLayerUrls` (`src/game/locations/locationAssetLifecycle.ts:430-443`) returns all layers when `parallaxQuality === "simplified"`, diverging from `buildLocationLoadTasks` (`lines 196-215`). `ParallaxLoadQueue.pump` (`src/game/parallax/loading/ParallaxLoadQueue.ts:349-352`) limits `priority > FAR` starts to 1 per idle slice (`timeout: 1200`), and module singletons (`defaultParallaxLoadQueue`, `defaultLocationAssetLifecycle`, `defaultParallaxRegistry`) have no shared reset hook for test isolation.
- **How (AI):** return only `far` in `getLayerUrls` for `"simplified"`, support bounded concurrent or batched non-far decodes per idle slice, add test reset helpers for defaults, and cover multi-layer/quality transitions in unit/integration tests.

---

## N. Owner requests (2026-11-28)

Bugs and fixes reported by the owner from play on 2026-11-28, followed by feature ideas for this phase.

### VC-212 · Play the hero death animation
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #161)
- **Goal:** when HP reaches 0 the hero plays a death animation, then the game shows the death / respawn flow. Today the hero has no death animation.
- **How (AI):**
  1. Add a `dead` / `dying` player state that locks input and physics actions.
  2. Map it to a death animation in the hero atlases for every tier. Use a fallback (fade and collapse) until VC-131 / hero art adds painted frames.
  3. Hold the respawn flow until the animation ends.
  4. Add unit tests for the state transition and an integration test for death, animation, then respawn.

### VC-213 · Map change after death must not revive the hero at 0 HP
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #155)
- **Goal:** after the hero dies, changing the map (menu Mapa, "Zmień Lokację") no longer revives them with 0 HP.
- **Rule:** a location change while the hero is dead is a respawn: alive, at the target location's spawn point, with health, mana and stamina restored to full (`LevelDesigner.createLocationState` carry-over); a living hero keeps their vitals across the change.
- **How (AI):**
  1. Find where a location change resets the player state, and route a dead hero through the respawn path instead.
  2. Respawn restores vitals to a defined value (full, or the rest-zone rule from VC-179) at the target location's spawn or checkpoint.
  3. Choose one rule: either block map change while the hero is dead, or make it a respawn. Document the rule.
  4. Add a regression test: die, change map, assert `hp > 0` and the alive state.

### VC-214 · Themed hazard pits per world instead of generic spikes
- **Phase:** 5 · **Type:** art / feat · **Class:** medium · **Status:** todo (coordinates with VC-133)
- **Goal:** pits and hazard strips look like they belong to their world. Today every world shows the same row of metal spikes, which is dull.
- **Description:** examples from the owner:
  - castle: a moat with sharpened wooden stakes and a floating skeleton;
  - thorn world: thorns, snakes and scorpions;
  - alchemist: poison pools and a human skeleton.

  Some places should not have spikes at all.
- **How (AI):**
  1. Add a per-world hazard skin (`hazardStyle`) to the tileset / world data, with art in the three tiers.
  2. Allow animated decor (floating skeleton, bubbling poison, moving snakes and scorpions) as non-colliding props over the hazard hitbox.
  3. Allow hazard kinds that reuse VC-037 damage types, e.g. poison deals poison damage.
  4. Review every map 1 and swap or remove spikes where they do not fit.

### VC-215 · Drop down through one-way platforms (crouch + jump)
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo
- **Goal:** the player can drop through semi-solid (one-way) platforms by pressing crouch + jump, as genre convention expects.
- **How (AI):**
  1. In the kinematics, when the hero stands on a one-way platform and presses down + jump, skip that platform's collision for a few ticks instead of jumping.
  2. Keep solid ground unaffected.
  3. Respect the fixed step at 30, 60, 90 and 120 Hz.
  4. Add the input to the control hints and the help tab.
  5. Add unit tests.

### VC-216 · Audit enemy placement against world themes
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #181) (coordinates with VC-130 / VC-131)
- **Goal:** every enemy fits the location it appears in.
- **Description:** some monsters do not fit their location. Example: the pale crystal / ice humanoid in a castle map belongs in an ice world or the alchemist's laboratory.
- **How (AI):**
  1. List enemies per location, with a theme tag per enemy in `src/data/enemies`.
  2. Move or replace mismatches in the location data.
  3. Add a validator rule (`scripts/validate-level.ts`) that warns when an enemy's theme tags do not include the location's world.
- **Outcome (2026-11-28):** `themes` (optional `string[]` of world ids) added to every enemy in `enemies.json`, to the enemy schema and codec, and to the level-logic enemy rule, which emits `ENEMY_THEME_MISMATCH` as a WARN. Four placements were mismatched and were swapped for existing types. No new art or enemy types were added. The shipped maps have no theme warnings.
- **Note on the example:** no pale crystal / ice enemy exists in `enemies.json` and no ice world exists. The closest match was the `aether_sentinel` (`sentinel_gate`) in the courtyard, which is the castle-map case the owner described. The same type was also off-theme in `thorn_chasm` and `ashen_catacombs`.

**Audit table (60 placements, `fits?` judged against the world's lore in `docs/lore/worlds/`):**

| Location | Placement (id: enemy) | Fits? | Action |
| :--- | :--- | :--- | :--- |
| courtyard | dummy_1: training_dummy | yes | keep |
| courtyard | dummy_terrace: training_target | yes | keep |
| courtyard | mite_crypt: gear_mite | yes | keep (maintenance bots) |
| courtyard | sentinel_arcade: court_sentinel | yes | keep |
| courtyard | mite_mid: gear_mite | yes | keep |
| courtyard | owl_courtyard: clockwork_owl_gargoyle | yes | keep (surveillance owls) |
| courtyard | grand_dummy_tower: grand_dummy | yes | keep |
| courtyard | sentinel_gate: aether_sentinel | **no** | replaced with `court_sentinel` (y 772 to 776 so feet stay on the same line) |
| courtyard | sentinel_final: court_sentinel | yes | keep |
| aether_sanctuary | sanc_wisp_1: aether_wisp | yes | keep |
| aether_sanctuary | sanc_sentinel_1: aether_sentinel | yes | keep |
| aether_sanctuary | sanc_owl_1: clockwork_owl_gargoyle | yes | keep (telemetry drones) |
| aether_sanctuary | sanc_sentinel_2: aether_sentinel | yes | keep |
| aether_sanctuary | sanc_warden_secret: lantern_warden | yes | keep |
| aether_sanctuary | sanc_wisp_2: aether_wisp | yes | keep |
| aether_sanctuary | sanc_archon_boss: aether_archon | yes | keep |
| alchemist_library | lib_sentinel_ground: aether_sentinel | yes | keep (containment unit) |
| alchemist_library | lib_wisp_west: aether_wisp | yes | keep |
| alchemist_library | lib_sentinel_mid: aether_sentinel | yes | keep |
| alchemist_library | lib_warden_stacks: lantern_warden | yes | keep |
| alchemist_library | lib_auto_stacks: clockwork_automaton | yes | keep (lab automation) |
| alchemist_library | lib_wisp_east: aether_wisp | yes | keep |
| alchemist_library | lib_knight_rotunda: shadow_knight | yes | keep |
| ashen_catacombs | cat_crawler_1: chasm_crawler | yes | keep |
| ashen_catacombs | cat_warden_1: lantern_warden | yes | keep |
| ashen_catacombs | cat_mite_alcove: gear_mite | yes | keep (service tunnels) |
| ashen_catacombs | cat_hound_hall: chrono_hound | yes | keep |
| ashen_catacombs | cat_wisp_well: aether_wisp | yes | keep |
| ashen_catacombs | cat_sentinel_lever: aether_sentinel | **no** | replaced with `chrono_hound` (similar ground unit, 85 HP / 22 ATK vs 110 / 24); y 1012 to 1058 |
| ashen_catacombs | cat_knight_chapel: shadow_knight | yes | keep |
| clocktower | tower_mite_base: gear_mite | yes | keep |
| clocktower | tower_hound_base: chrono_hound | yes | keep |
| clocktower | tower_auto_1: clockwork_automaton | yes | keep |
| clocktower | tower_owl_mid: clockwork_owl_gargoyle | yes | keep |
| clocktower | tower_target_nook: training_target | yes | keep |
| clocktower | tower_auto_2: clockwork_automaton | yes | keep |
| clocktower | tower_owl_upper: clockwork_owl_gargoyle | yes | keep |
| clocktower | tower_scout_summit: gargoyle_scout | yes | keep (roof gargoyle) |
| eclipse_crown | ec_hound_base: chrono_hound | yes | keep |
| eclipse_crown | ec_sentinel_spire: aether_sentinel | yes | keep (containment ring) |
| eclipse_crown | ec_warden_pinnacle: lantern_warden | yes | keep |
| eclipse_crown | ec_gargoyle_corona: bastion_gargoyle | yes | keep |
| eclipse_crown | ec_knight_pier: shadow_knight | yes | keep |
| eclipse_crown | ec_archon_throne: aether_archon | yes | keep |
| eclipse_crown | ec_monarch_boss: bastion_sentinel_boss | yes | keep |
| grand_bastion | bas_sentinel_1: court_sentinel | yes | keep |
| grand_bastion | bas_gargoyle_1: bastion_gargoyle | yes | keep |
| grand_bastion | bas_auto_1: clockwork_automaton | yes | keep |
| grand_bastion | bas_hound_1: chrono_hound | yes | keep |
| grand_bastion | bas_knight_keep: shadow_knight | yes | keep |
| grand_bastion | bas_gargoyle_2: bastion_gargoyle | yes | keep |
| grand_bastion | bas_commander_boss: bastion_sentinel_boss | yes | keep |
| thorn_chasm | crawler_west: chasm_crawler | yes | keep |
| thorn_chasm | gargoyle_gorge_1: chasm_gargoyle | yes | keep |
| thorn_chasm | creeper_mesa: thorn_creeper | yes | keep |
| thorn_chasm | crawler_mesa: chasm_crawler | yes | keep |
| thorn_chasm | scout_canopy: gargoyle_scout | yes | keep |
| thorn_chasm | mite_abyss: gear_mite | **no** | replaced with `chasm_crawler` (lore gives maintenance critters to the crawler); patrol max 3430 to 3400 so it stays on its ledge |
| thorn_chasm | gargoyle_east: chasm_gargoyle | yes | keep |
| thorn_chasm | warden_east: aether_sentinel | **no** | replaced with `chasm_gargoyle` (aerial, y 652 to 672 hovering just above the ledge) |

**Difficulty deltas (HP / ATK):** sentinel_gate 110/24 to 80/20; sentinel-to-hound at ashen 110/24 to 85/22; mite_abyss 35/10 to 55/15; warden_east 110/24 to 70/18. The first and last are slightly easier and the mite is harder. Review should confirm this is acceptable.

**Verification:** `bun scripts/validate-level.ts` on courtyard, thorn_chasm, ashen_catacombs and the other five maps shows no errors. `bun run typecheck`, `bun test:unit`, `bun test:integration`, `bun test:arch` and `bun test:scripts` all pass.

### VC-217 · Clear the save game, with a confirmation modal
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo (depends on VC-167)
- **Goal:** the menu has a "clear save" action that asks first in a confirmation modal ("Are you sure? This cannot be undone").
- **How (AI):**
  1. Add the entry under Gra / Ustawienia, using the shared modal component.
  2. Show PL/EN copy in i18n.
  3. Wipe the versioned save slot(s) from VC-167, then return to the start state.
  4. Add a test: the modal cancels with no change, and confirming wipes the slot.

### VC-218 · World travel to visited locations; location areas (boss, rest, speed race)
- **Phase:** 5 · **Type:** plan / feat · **Class:** large · **Status:** todo (idea)
- **Goal:** the Mapa tab becomes travel. It shows the 8 worlds as large points, each with its (target) 8 locations, and the player can travel only to locations already visited.
- **Description:** each location is split into areas: boss, rest (VC-179) and speed race.
- **How (AI):**
  1. Write a short design note in `docs/design/` (extend `maps-contract.md`): the world / location / area model, area kinds and visit tracking.
  2. Record visited locations and areas in the save (VC-167).
  3. Rebuild the Mapa tab as a world → location picker that locks unvisited entries. Keep a full unlock in the dev dialog Tworzenie.
  4. Split into follow-up PRs: data model, save, UI.

### VC-219 · Location timer
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo (idea)
- **Goal:** the HUD shows how long the player has spent in the current location. The timer is the base for speed-race areas (VC-218).
- **How (AI):**
  1. Count ticks in the engine (deterministic and paused with the game), not wall-clock time in React.
  2. Expose the count in the snapshot and show `mm:ss` in the HUD.
  3. Keep a best time per location in the save.
  4. Add unit tests.

### VC-220 · Restart level
- **Phase:** 5 · **Type:** feat · **Class:** small · **Status:** todo (idea)
- **Goal:** the game menu has a visible "Restart poziomu" (restart level) action. It reloads the current location from its start and resets the location timer (VC-219).
- **How (AI):**
  1. Add the action to the Gra tab and the pause flow, with a confirmation.
  2. Reuse the location load path.
  3. Add a test.

### VC-221 · Symbolic level map that fills in as you progress
- **Phase:** 5 · **Type:** feat · **Class:** medium · **Status:** todo (idea)
- **Goal:** a symbolic (node-and-path) map of worlds and levels. Nodes and paths are revealed as the player clears and passes through them, in the overworld style of 2D platformers.
- **How (AI):**
  1. Build the map from the world / location graph (VC-218) plus save progress.
  2. Render it in the Mapa tab as SVG with autumn styling.
  3. Show cleared, visited and locked states.
  4. Add tests for the reveal rules.

### VC-222 · Hand-drawn style zone map
- **Phase:** 5 · **Type:** art / feat · **Class:** medium · **Status:** todo (idea, overlaps the phase 6 map screen)
- **Goal:** each location has a zone map that looks like a hand-drawn sketch on parchment, revealing the rooms and areas the player has explored.
- **How (AI):**
  1. Generate a simplified room layout from the location geometry.
  2. Render it with a sketchy stroke style (jittered lines, ink and parchment palette).
  3. Track explored cells in the save.
  4. Mark the area kinds from VC-218.

---

## P. Static analysis: critical findings (2026-11-28)

The findings come from Codacy (the free open-source plan) and arrived in four exports, 795 findings in total. The earlier figure of 1398 was a typo.

| Export | Findings | Content | Cards |
| :--- | ---: | :--- | :--- |
| Security (CRITICAL) | 139 | file access, weak RNG, RegExp, dynamic lookup | VC-229 … VC-232 |
| HTML / XSS sinks | 118 | `HTML*` DOM type names, `expect(html)`, test mocks | all false positives, VC-232 |
| Object injection sinks | 388 | `obj[key]` reads and writes | VC-234; ~190 false positives, VC-232 |
| Unnecessary conditions | 150 | always truthy / falsy guards, `??`, `?.` on non-null types | VC-235, VC-236; 16 false positives, VC-232 |

Breakdown of the security export (139):

| Subcategory | Findings |
| :--- | ---: |
| File Access | 98 |
| Cryptography (weak RNG) | 21 |
| Denial of Service (non-literal `RegExp`) | 8 |
| Command Injection (dynamic function lookup) | 8 |
| Insecure Storage | 2 |
| HTTP | 1 |
| Insecure Modules / Libraries | 1 |

Most findings are false positives, for example test code that reads fixed repo paths. A few are real:
- `Math.random` in the deterministic engine;
- path traversal in the dev-server asset middleware;
- string keys from parsed JSON written into plain objects (prototype keys);
- guards and defaults that do not match the declared types.

The cards below fix the real issues and record the accepted false positives in one place, so the findings stay triaged and nothing is fixed one by one.

### VC-229 · Seeded RNG in the engine instead of `Math.random`
- **Phase:** 5 · **Type:** fix · **Class:** medium · **Status:** done (2026-11-28, #164)
- **Goal:** the simulation in `src/game/` is deterministic again. Same seed plus same input gives the same particles, camera shake and ids. This covers 21 "weak RNG" findings.
- **Description:** the weak-RNG findings are not a security risk. The real problem is determinism. Flagged files and lines:
  - `src/game/engine/particleSystem.ts`: 21–29, 36, 37, 44, 46, 59, 63, 66;
  - `src/game/engine/cameraManager.ts`: 82, 83;
  - `src/game/logic/magic.ts`: 167, a projectile id;
  - `src/game/engine/audio/bgmSynthesizer.ts`: 78;
  - `src/game/engine/audio/sfxSynthesizer.ts`: 99.

  There are 26 `Math.random` call sites in non-test `src/game/` code in total.
- **How (AI):**
  1. Add a small seeded PRNG module in `src/game/` (e.g. mulberry32 or xorshift). It must be allocation-free and owned by the engine, with a seed per session and per location.
  2. Route particles and camera shake through it.
  3. Replace random ids with a monotonic counter.
  4. Audio synthesis is presentation-only: either seed it too, or keep `Math.random` there with an accepted-finding note (VC-232).
  5. Add an arch test that forbids `Math.random` in `src/game/` outside the allowed files.
  6. Add unit tests: same seed gives the same sequence.

### VC-230 · Contain the dev-server character asset middleware
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #156)
- **Goal:** the `characterAssetsPlugin` middleware in `vite.config.ts` can no longer serve files outside `src/assets/characters`. This covers 6 findings: file access, `path.join` with user input, and `createReadStream`.
- **Description:** `req.url` is joined into a filesystem path with no containment check. On the dev server, a path with `..` segments could read any file the process can read. The production build is not affected. Line 48, which reads `package.json`, is a false positive.
- **How (AI):**
  1. Decode the URL and `path.resolve` it against the base directory.
  2. Answer `403` for any result that is not inside the base, and end the response there. Do not call `next()`, so the request cannot fall through to another handler. Do the same for the alias path.
  3. Allow only `.png` / `.json`.
  4. Replace the `any` middleware types with Connect / Vite types.
  5. Add a unit test for the path guard, extracted as a pure function: a traversal attempt is rejected and a valid asset resolves.
  6. Add an integration test on the middleware: a traversal request (plain and URL-encoded `..`) gets `403` and never reaches the next handler.

### VC-231 · Typed dispatch and allowlists for dynamic lookups
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #159)
- **Goal:** dynamic `obj[key](...)` calls and `obj[key] = value` writes in production code and scripts use closed, typed maps. This covers 6 "non-static function lookup" findings and 1 "prototype pollution" finding.
- **Description:** flagged sites:
  - `scripts/sprites/heroRender.ts`: 21;
  - `scripts/sprites/propRender.ts`: 16;
  - `scripts/sprites/render.ts`: 39;
  - `scripts/sprites/tilesetRender.ts`: 18;
  - `scripts/sprites/props/war_brazier.ts`: 601;
  - `src/game-menu/layout/GameMenuDialog.tsx`: 242;
  - `src/game/debug/debugCheatsController.ts`: 207 (`player[stat] = clamped`).

  The 2 findings in `src/game/loop/__tests__/gameEngineLifecycle.unit.test.ts` go to VC-232.
- **How (AI):**
  1. Use `Record<Tier, DrawFn>` / `Record<TabId, Handler>` with own-key checks (`Object.hasOwn`) or a `switch`.
  2. Write the debug stat setter as an explicit switch or allowlist over `PlayerStatKey`.
  3. Keep the behaviour the same. Existing tests must pass, and add one test for an unknown key.

### VC-232 · Record accepted static-analysis findings, with shared safe helpers
- **Phase:** 5 · **Type:** chore / fix · **Class:** small · **Status:** done (2026-11-28)
- **Outcome (2026-11-28):** `repoPath` (arch tests, about 37 root joins in 14 files) and `escapeRegExp` (8 token-built RegExp sites) are in place. The accepted list is [`docs/design/static-analysis-accepted.md`](../design/static-analysis-accepted.md). No `.codacy.yml` was added: no whole path is noise for every rule. The before / after Codacy counts are visible on this PR's Codacy check.
- **Goal:** about 430 Codacy findings are false positives. Each is either removed with a shared helper or listed as accepted, with a one-line reason.
- **Description:** the findings in this card:

  | Group | Findings | Where |
  | :--- | ---: | :--- |
  | Dynamic file paths in tests | ~92 | `src/tests/arch/**`, `src/tests/integration/engine/gameplayFeel.integration.test.ts` |
  | Non-literal `RegExp` | 8 | `src/tests/arch/controlHints.test.ts`, `parallaxTaxonomy.test.ts`, `trademarkNames.test.ts`, `helpers/htmlTagBoundaryScanner.ts`, `assetReadinessAudit.unit.test.ts`, `atlasCatalog.unit.test.ts` |
  | "Hardcoded token" | 2 | `id-token: write` in `deploy-pages.yml` and `release-promote.yml`: a GitHub OIDC permission, not a secret |
  | HTTP | 1 | `fetch(url)` in `scripts/perf/parallaxRunner.ts`, which polls the localhost preview |
  | Test RAF callbacks | 2 | `gameEngineLifecycle.unit.test.ts` |
  | HTML / XSS sinks | 118 | the rule matches `HTML*` DOM type names (`as HTMLElement`), `expect(html)` assertions, `renderToString` in tests, and image mock factories. 96 are in tests; the rest are in `src/game/engine/extractors/`, `modal.tsx`, `tooltip.tsx`, `List.tsx`, `language-selector.tsx`, `ControlField.tsx`, `assetLoader.ts`, `propMeta.ts`, `tilesetMeta.ts` and `browserBitmapDecoder.ts` (`img.src = url`) |
  | Object injection on safe keys | ~190 | numeric loop indices over arrays, typed-union keys (`lang`, `tier`, `quality`, `variant`, `rarity`, `playerId`), `[lang]` lookups in `src/i18n/index.ts`, test mocks |
  | Environment guards | 16 | feature detection the types call "always truthy": `window.AudioContext`, `localStorage`, `document.body`, `navigator.clipboard`, `navigator.getGamepads`, `typeof process` / `typeof document` |

- **How (AI):**
  1. Add a `repoPath(...segments)` helper in `src/tests/arch/helpers/` that resolves under the repo root and asserts containment. Use it in the arch tests where that is cheap.
  2. Add an `escapeRegExp` helper for patterns built from tokens.
  3. Record the exclusions for Codacy:
     - path exclusions in `.codacy.yml` (`exclude_paths`) only where a whole path is noise for every rule;
     - for single patterns, disable or ignore them in the Codacy UI (free open-source plan), or use the underlying tool's config or inline ignore comments.
     - Keep every accepted item, with its reason, in `docs/design/static-analysis-accepted.md`. Do not exclude whole tests from analysis just to hide findings.
  4. Re-run the Codacy analysis and note the before / after counts in the PR.

### VC-233 · Triage the rest of the static-analysis report
- **Phase:** 5 · **Type:** review · **Class:** small · **Status:** done (2026-11-28, in this section's update)
- **Goal:** the remaining Codacy exports are grouped by rule and area into a small number of cards or accepted entries.
- **Result:**
  - three more exports, 656 findings in all;
  - two hardening cards, VC-234 and VC-235;
  - one type-contract card, VC-236;
  - the rest added to the VC-232 accepted list.

  The total is 795, not 1398.

### VC-234 · Guard string-keyed writes and registry lookups against prototype keys
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #160)
- **Goal:** string keys from parsed JSON or the filesystem can no longer hit `__proto__`, `constructor` or `prototype`. This covers about 37 real, low-severity "object injection" findings; all content today is repo-authored.
- **Description:** two groups of sites.
  - **About 25 writes into plain `{}` objects:**
    - `src/game/engine/heroPixel/heroPixelMeta.ts`: 77, 99;
    - the meta parsers: `ConstraintsParser.ts`: 38; `InfoFramesParser.ts`: 24; `SlicingParser.ts`: 65, 84; `StateMappingParser.ts`: 26; `AnimationTracksParser.ts`: 88;
    - the extractors: `ObjectSpriteExtractor.ts`: 80, 198; `HumanoidSpriteExtractor.ts`: 145, 256; `MonsterSpriteExtractor.ts`: 84, 186;
    - `atlasTextureManager.ts`: 45, 51;
    - `atlasFileDiscovery.ts`: 79, 80;
    - `parallax/registry.ts`: 91, 92;
    - `tilesetMeta.ts`: 71, 78, 104.
  - **About 12 id-keyed registry reads with a fallback** (`X[id] || default`), where an inherited key such as `constructor` would win over the fallback:
    - `locations/registry.ts`: 38;
    - `SPELL_REGISTRY` in `logic/skills.ts`: 197 and `hud/hud.mapper.ts`: 90;
    - `HERO_THEMES` in `hud.mapper.ts`: 156;
    - `SKILL_ICON_MAP` in `SkillIcon.tsx`: 57;
    - `atmosphericSectorRenderer.ts`: 469, 485;
    - `atlasVariantResolver.ts`: 18.
- **How (AI):**
  1. Add one small shared helper in `src/game/`, e.g. `safeKey()` / `ownGet()`. It rejects prototype keys and reads only own properties (`Object.hasOwn`).
  2. Use `Map` or `Object.create(null)` for the parsed-data dictionaries.
  3. For registry reads, first check whether the id can come from a save file or a URL. Use `ownGet` there and mark the other reads as accepted (VC-232).
  4. The debug cheat dispatch (`debugCheatsController.ts`: 207, 276) belongs to VC-231.
  5. Add unit tests: a `__proto__` key is ignored, and an unknown id falls back.

### VC-235 · Remove dead guards the types call impossible
- **Phase:** 5 · **Type:** fix · **Class:** medium · **Status:** done (2026-11-28); parts 1, 2a, 2b
- **Goal:** the "unnecessary conditional, always truthy / falsy / no overlap" findings are each resolved: either remove the dead guard, or fix the type that hides a real case. This covers 83 findings (54 always truthy, 29 always falsy).
- **Description:**
  - The main clusters are in `src/game/debug/debugCheatsController.ts`, `src/game/controllers/playerCommandController.ts`, `src/game/engine/extractors/`, `src/game/locations/` (`levelLifecycleManager.ts`, `registry.ts`, `parser/locationParser.ts`), `engine/portraitResolver.ts`, `engine/spriteAnimator.ts`, `loop/input.ts` and `parallax/render/ParallaxSystem.ts`.
  - Many are `players[0]`-style index reads. The type says the value is always defined only because `noUncheckedIndexedAccess` is off, so the guard is real.
  - The 16 environment guards belong to VC-232.
- **How (AI):**
  1. Go site by site. Remove a guard only when the value truly cannot be missing.
  2. For index and record reads, replace the guard with an explicit length check or `find`, or narrow the type.
  3. Keep behaviour the same. The existing suites must pass, and add a test where a branch changes.
  4. Split into 2 PRs if needed: engine core, then controllers and debug.

### VC-236 · Make data and index types honest; drop redundant optional chaining
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28, #167)
- **Outcome (2026-11-28):**
  - Optional in the type, `??` kept: raw animation `row` / `frames` (`ISpriteSheetExtractor.ts`), because the meta parser falls back to layout values. Nullable: `SpriteAtlasMap.animations` (`Partial<Record<...>>`), `PixelBoundsScanner.findRowBoundaries(image)`, and the `ASPECT_RATIO_MAP` lookup.
  - `??` removed: `layer.depth` and `spawnPoint` in `locationAssetLifecycle.ts`. The location schema and the parallax layer schema require them. `??` removed from `modal.tsx` (overflow), `tooltip.tsx` (props), and `select.tsx` / `switch.tsx` kept, since `size` can be `null` through the cva variant type.
  - `?.` removed where the left side is non-null by type: `location.theme`, `variant`, `document.body` / focus in `modal.tsx`.
  - Not changed: `trackResolved[0]?.row`, `items[0]?.id` and similar index reads. Without `noUncheckedIndexedAccess` the type says non-null, but the runtime value can be undefined. These belong to VC-235. `navigator.clipboard?.`, `document.body?.` guards and `any`-typed values stay.
  - Codacy's exact list of 13 source `?.` sites was not in the repo. The sites above were found by stripping `?.` and checking which lines tsc still flags. Some sites may remain for the owner to check.
  - `noUncheckedIndexedAccess` (note, not enabled): `tsc --noEmit --noUncheckedIndexedAccess` gives 2357 errors, 1228 outside tests. Adopt it later under its own card, after VC-235, and fix the index reads in one pass.
- **Goal:** defaults (`??`) and optional chains match the real data contract. This covers 67 findings: 20 `??` on a non-nullable left side, 8 "no overlap" and 37 redundant `?.`, plus 2 unsafe auto-fixes.
- **Description:**
  - Several `??` defaults guard JSON-sourced fields that the types declare required: `animDef.frames` / `row`, `spawnPoint`, `layer.depth`. They appear in the extractors, `locationAssetLifecycle.ts`, `locationParser.ts`, and the UI files `select.tsx`, `switch.tsx`, `tooltip.tsx`, `modal.tsx` and `useResponsiveCanvas.ts`. The fix is to make those fields optional in the types, not to delete the defaults.
  - Of the 37 `?.` findings, 24 are in tests and 13 in source.
  - **Do not apply 2 suggested fixes:**
    - `playerAnimationState.ts`: 33. `animations[name]` can be missing.
    - `PixelBoundsScanner.ts`: 105. `image` is null-guarded in that branch.

    Make those types nullable instead.
- **How (AI):**
  1. Fix the types of the JSON-sourced fields to be optional where the data can omit them.
  2. Remove `?.` only where the value is truly non-null.
  3. Write a short note on whether to turn on `noUncheckedIndexedAccess` later. It causes a lot of `tsc` churn, so it gets a separate card if adopted.
  4. Typecheck and run the full suite.

### VC-237 · Adopt Oxlint as the lint tool
- **Phase:** 5 · **Type:** chore · **Class:** medium · **Status:** done (2026-11-28): Oxlint adopted, non-blocking report
- **Owner (2026-11-28):** Oxlint adopted; ESLint dropped; Oxlint runs as a non-blocking CI report until the fix plan reaches 0 errors, then it becomes blocking and part of `lint`.
- **Goal:** Oxlint is the project lint tool: pinned at 1.95.0, run by `bun run lint:oxlint` and in the `oxlint-report` CI job, with ESLint dropped.
- **Description:** ESLint could not run, because `typescript-eslint` 8.74 rejects the TypeScript 7 toolchain (see VC-205). Oxlint 1.95.0 is now wired: `lint:oxlint`, and the non-blocking `oxlint-report` CI job. Baseline on main: 447 findings (128 errors, 319 warnings) in 151 files, split into fix batches by VC-242 ([`docs/design/oxlint-fix-plan.md`](../design/oxlint-fix-plan.md)).
- **Oxlint trial (2026-11-28):** docs/design/oxlint-trial.md: 0.4 s vs ESLint not runnable; all enabled rules mapped; type-aware works on TS 7 with oxlint-tsgolint (about 3 s).
- **How (AI):**
  1. The remaining work is VC-242: the Oxlint fix batches OX-01 .. OX-19 in `docs/design/oxlint-fix-plan.md`.
  2. When VC-242 reaches 0 errors, make Oxlint blocking: remove `continue-on-error` from `oxlint-report` in `.github/workflows/ci-pr.yml` and add it to the required checks.
  3. Make `bun run lint` run Oxlint (keep `bun run typecheck` as the `tsc` check), and confirm the blocking CI job runs it.

### VC-238 · Respawn at `checkpoint_mid` after a defeat (VC-157 part 2)
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28)
- **Owner (2026-11-28):** the restart after death uses the checkpoint; the settings "Restart location" still restarts from the map start.
- **Rule:** a hero who passes a location's `checkpoint_mid` while alive activates it. The defeat restart respawns there with full vitals and kept progression, or at the map start if none was passed. The settings "Restart location" always restarts at the map start and clears the checkpoint, as does any location change.
- **Follow-up:** `checkpoint_mid` still missing on 6 maps (the contract requires it on every map); not saved in the save game.
- **Goal:** a defeat in a location that has a `checkpoint_mid` entry respawns the hero at that checkpoint.
- **Description:** VC-157 part 1 made `activation: "interact"` portals work. The `checkpoint_mid` respawn is still open: `handlePitFall` has only the lethal branch, and the defeat restart shares `restart()` with the "Restart location" button. No location data has a `checkpoint_mid` entry yet.
- **How (AI):**
  1. Add a defeat path that finds the checkpoint in the location and respawns there, using the respawn vitals rule from VC-213.
  2. Keep "Restart location" unchanged.
  3. Add unit tests: a defeat with a checkpoint respawns there, and a location without one falls back to its start.
  4. If the field is new, add it to the location contract in `docs/design/maps-contract.md`.

### VC-239 · Projectile hit tests: use an AABB and a swept test, not the centre point
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** todo
- **Goal:** projectiles hit levers and entities on edge overlap and when they cross a target between two ticks.
- **Description:** the projectile-vs-lever and projectile-vs-entity checks test only the projectile's centre point (Codacy review on #168). An edge overlap is missed, and a fast projectile can cross a thin lever or enemy in one tick and not hit it.
- **How (AI):**
  1. Test an AABB overlap with the projectile's real size.
  2. For fast projectiles, sweep the box from the previous to the current position.
  3. Keep the sword-reach rule from VC-150 unchanged.
  4. Add unit tests: an edge overlap hits, a high-speed crossing hits, and a clear miss stays a miss.
  5. Keep the tick allocation-free and the engine pure (`src/game/`).

### VC-240 · Enable `noUncheckedIndexedAccess` in stages
- **Phase:** 5 · **Type:** refactor · **Class:** large · **Status:** todo
- **Goal:** `noUncheckedIndexedAccess` is on in the main tsconfig and `tsc` passes.
- **Description:** `tsc --noEmit --noUncheckedIndexedAccess` gives 2357 errors, 1228 outside tests (see VC-236). Index reads such as `players[0]` then need real guards, the same area as VC-235.
- **How (AI):**
  1. Count the errors per directory and write a staged plan: for example `src/game/engine`, then `src/game/controllers` and `src/game/locations`, then UI, then tests.
  2. Enable the flag per stage with a temporary include list, so each stage compiles on its own.
  3. Handle each read with a length check, `find`, or a narrowed type. Do not silence it with `!`.
  4. One PR per stage. Turn the flag on for the whole project in the last stage.

### VC-241 · Record the remaining Codacy findings in the VC-232 accepted list
- **Phase:** 5 · **Type:** chore · **Class:** small · **Status:** partial (2026-11-28): open: unnamed high findings on #167/#180 need the Codacy UI to identify
- **Outcome (2026-11-28):** the first three groups are recorded in [`static-analysis-accepted.md`](../design/static-analysis-accepted.md) (section 2). The "high" findings on #167 and #180 are still open there: the review did not name the rule, and the Codacy lookup was not done in this change.
- **Goal:** the findings below are triaged, each with a one-line reason, in the accepted list that VC-232 creates (`docs/design/static-analysis-accepted.md`), so they stop showing as open.
- **Description:** left over from the Codacy review of PRs #160, #164, #167, #179 and #180:
  - the `obj[key]` write pattern on null-prototype dictionaries (#160): accepted, the target objects have no prototype to pollute;
  - the arch-test file scanning flagged as "path traversal" (#164): accepted, it reads fixed repo paths in tests only;
  - array reads after a bounds check (#179): accepted, the check runs first; revisit with VC-240;
  - the unspecified "high" findings on #167 and #180 (no rule name in the review): look each up in Codacy and either fix it or record it here.
- **How (AI):**
  1. Add the entries to the accepted list with the reason for each.
  2. Re-run the Codacy analysis and note the count in the PR.

### VC-242 · Oxlint fix batches OX-01..OX-19
- **Phase:** 5 · **Type:** chore · **Class:** medium · **Status:** todo; errors at 0 (2026-11-28), Oxlint made blocking
- **Goal:** every Oxlint finding on `main` is fixed, batch by batch, so Oxlint can become a blocking lint gate (VC-237).
- **Description:** the plan [`docs/design/oxlint-fix-plan.md`](../design/oxlint-fix-plan.md) splits the 447 findings (128 errors, 319 warnings, 151 files) into 19 batches (OX-01 .. OX-19). Batches with errors come first, and each file is in one batch only. The CI report job `oxlint-report` shows the remaining count until the last batch lands.
- **How (AI):**
  1. Luna implements one batch per PR, branched from `origin/main`, following that batch's section of the plan (files, rule notes, constraints, verify commands).
  2. Hydrogen reviews each PR against the batch's review checklist. The orchestrator merges after review and CI pass.
  3. When all 19 batches are merged and `bun run lint:oxlint` reports 0 errors, make Oxlint blocking and part of `lint` (VC-237).

### VC-243 · Immutable UI snapshots via `useSyncExternalStore`
- **Phase:** 5 · **Type:** refactor / fix · **Class:** medium · **Status:** done (2026-11-28)
- **Goal:** the React contexts read honest, immutable engine snapshots through `useSyncExternalStore` (UI = f(Snapshot)), with no revision counters and no `exhaustive-deps` suppressions; behaviour stays the same.
- **Description:** the engine mutates `engine.players` (and the nested inventory and skills) in place. `InventoryContext`, `SkillsContext` and `GameEngineContext` bumped a `stateVersion` / `tick` counter on every engine notification and listed it in `useMemo` deps it was not used in, silenced with `oxlint-disable` / `eslint-disable` comments. `ControlsContext` did the same with `bindingsRevision` over the mutable `gameInputs` singleton. A memo that forgot the counter showed stale data, for example a skill selection that survived a character switch.
- **How (AI):**
  1. `GameEngine.getUiSnapshot()` (`src/game/loop/engineUiSnapshot.ts`) returns the same deep-frozen copy of the UI-visible state (players, enemies, victory / defeat, pause, location, narration) until the next `notifyReact()`. `notifyReact()` only marks it stale; the copy is made lazily on the next read, at most once per notification and never per fixed step or rendered frame.
  2. `GameInputEngine.getBindingsSnapshot()` does the same for keyboard and pad bindings, invalidated by `onBindingsChange`.
  3. `useEngineUiSnapshot(engine)` wraps `useSyncExternalStore`. The four contexts memoize on the snapshot plus local state only; all counters and their disable comments are gone. The narration `subAnim` flag stays explicit UI state.
  4. Tests: unit tests for snapshot identity, freezing and the per-step allocation guard; BDT integration tests for inventory equip, skill unlock, vitals, no re-render without a notify, the selection reset on a character switch, and key / pad rebinding.

### VC-244 · Pause button needs two clicks
- **Phase:** 5 · **Type:** fix · **Class:** small · **Status:** done (2026-11-28)
- **Goal:** clicking the header pause button (`#top-pause-btn`) pauses on the very first click and resumes on the second, without requiring a prior interaction.
- **Root cause:** `GameLayout.Root` wired `onInteract` (`initializeAudio`) to `onPointerDown`. On the first press on `#top-pause-btn`, `pointerdown` bubbled to `#game-root-container`, initialized audio (`isAudioInitialized = true`), and unmounted `#top-audio-btn` immediately to the right of `#top-pause-btn` in the right-aligned header `Actions` flex row. That shifted `#top-pause-btn` ~85 px to the right between `pointerdown` and `pointerup`, so `mouseup` landed on `<header>` outside the button and the browser never fired `click` on `#top-pause-btn`.
- **Fix:**
  1. Bind `onInteract` to `onClick` (alongside `onKeyDown`) in `GameLayout.Root` (`src/game-menu/layout/GameLayout.tsx`) so `#top-audio-btn` unmounts after the target button's `click` handler completes instead of mid-gesture during `pointerdown`.
  2. Update `gameLayout.unit.test.tsx` to assert `onInteract` runs on `click`/`keydown` and not `pointerdown`, and add `pauseButtonFirstClick.integration.test.tsx` covering the full header pause/audio interaction.

---

## Z. Phase gate

### VC-199 · Phase 5 quality gate and 0.5.0
- **Phase:** 5 · **Type:** review / workflow · **Class:** large · **Status:** blocked (all other phase 5 cards done or moved)
- **Goal:** close phase 5 and open phase 6 with version `0.5.0`.
- **How (AI):** run the gate from `ROADMAP.md` in order:
  1. Docs quality and conformance check (docs against code).
  2. Docs update.
  3. General review.
  4. Release.
  5. Version bump to `0.5.0`, approved by the owner.

  Move unfinished cards to phase 6 and write the phase 6 gate card.

