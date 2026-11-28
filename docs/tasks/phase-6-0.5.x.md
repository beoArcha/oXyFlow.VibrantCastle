# Phase 6: metroidvania depth (0.5.x, planned)

Updated: 2026-11-28. Part of the [task folder](./README.md). Phases, gates and the card format are described in the [README](./README.md) and the [roadmap](./ROADMAP.md).

## About this phase

Phase 6 opens when the [phase 5](./phase-5-0.4.x.md) gate (VC-199) passes and the version is bumped to `0.5.0`. This file holds the cards the owner has already asked for. The rest of the phase is still an outline in [ROADMAP.md](./ROADMAP.md#later-phases-outline). The phase 5 gate adds cards moved over from phase 5 and writes the phase 6 gate card.

**Goal (so far):**
- the outline goals: ability pickups that gate routes, a map screen, maps 2-8 of the first worlds, a movement feel tuning pass;
- **Android**, a third hero built to be driven by an AI agent. It is also playable from the keyboard as player 1 or 2.

## O. Android: the AI-driven hero (owner request, 2026-11-28)

**The idea.** Android is a cyborg hero for testing AI agents. It comes in 4 variants, each with its own colour:

| Variant | Colour |
| :--- | :--- |
| Aurelia | violet |
| Valen | graphite |
| Best of Valen and Aurelia | pink |
| Worst of Valen and Aurelia | metallic |

Instead of spells it uses technology: pistols, grenades and lasers. The tone is a satirical late-1980s corporate-cyborg action film mixed with 1990s cyberpunk anime about machine minds. An agent controls it through a structured JSON observation and an action protocol. A human can play it from the keyboard like any other hero.

In phase 7 the AI writes its own controller program. See the [roadmap outline](./ROADMAP.md#later-phases-outline).

### VC-223 · Android design doc
- **Phase:** 6 · **Type:** plan · **Class:** large · **Status:** todo
- **Goal:** `docs/design/android.md` fixes the hero, its variants and the agent interface before any code is written.
- **How (AI):**
  1. Describe the lore hook (link `docs/lore/`).
  2. Define the 4 variants with their colours, and attribute spreads on the character-system scale. Best-of takes the higher of each Valen / Aurelia attribute; worst-of takes the lower.
  3. Describe the tech kit, which replaces the spell slots.
  4. Write the observation schema and the action protocol (VC-224, VC-225).
  5. Define tick budget, determinism and safety rules.
  6. List what phase 7 needs: program upload, the prompt, benchmarks and CPU metering.

### VC-224 · Observation API: what Android sees, as structured JSON
- **Phase:** 6 · **Type:** feat · **Class:** medium · **Status:** todo (depends on VC-223)
- **Goal:** every simulation tick (or every N ticks) the engine can emit a versioned JSON observation for Android.
- **Description:** the observation covers:
  - self state: position, velocity, vitals, cooldowns, ammo;
  - visible tiles / platforms in a view window;
  - hazards and enemies, with their kind, position and state;
  - pickups, portals and levers;
  - the current objective.
- **How (AI):**
  1. Build it in `src/game/` as a pure serializer over engine state. It must not allocate in the render loop and has no DOM.
  2. Write a JSON Schema in `docs/` and a schema version field.
  3. Add unit tests with snapshot fixtures.

### VC-225 · Action protocol: how an agent drives Android
- **Phase:** 6 · **Type:** feat · **Class:** medium · **Status:** todo (depends on VC-223)
- **Goal:** a versioned action message (move, jump, crouch, drop-through, fire, grenade, laser, interact, swap weapon) is mapped onto the same input layer the keyboard uses.
- **How (AI):**
  1. Add a transport-agnostic `AgentController` in the engine: input is an action queue, output is observations (VC-224).
  2. Add a first in-page transport (a `window` message / dev-dialog bridge) and log the actions in Tworzenie.
  3. Make the replay deterministic: the seed plus the action log gives the same run.
  4. Add integration tests.

### VC-226 · Android as a playable hero (keyboard, player 1 / 2)
- **Phase:** 6 · **Type:** feat · **Class:** medium · **Status:** todo (depends on VC-223)
- **Goal:** Android can be picked as a hero for player 1 or player 2 and played from the keyboard, with the same rules as Valen and Aurelia.
- **How (AI):**
  1. Add the character data in `src/data/`.
  2. Add a variant picker in the character selection.
  3. Add a switch for each player slot: human or agent.
  4. Add HUD and Postać (character) tab support.
  5. Add tests.

### VC-227 · Android tech kit: pistol, grenade, laser
- **Phase:** 6 · **Type:** feat · **Class:** medium · **Status:** todo (depends on VC-226, VC-037)
- **Goal:** Android's abilities are technology instead of magic.
  - **Pistol:** a hitscan or fast projectile, with ammo and reload.
  - **Grenade:** an arc throw with an explosion, using the explosion damage type.
  - **Laser:** a charged beam that costs energy instead of mana.
- **How (AI):**
  1. Write the data-driven definitions next to the skills data.
  2. Add an energy resource in place of MP.
  3. Add art hooks for the projectiles.
  4. Add unit tests for damage and cooldowns.

### VC-228 · Android sprites in 4 colour variants
- **Phase:** 6 · **Type:** art · **Class:** medium · **Status:** todo (depends on VC-223)
- **Goal:** Android sheets in the `hi8bit` / `hi16bit` / `high` tiers, in the 4 variant colours, with the full animation set including death (VC-212).
- **How (AI):**
  1. Paint one base sheet.
  2. Produce the variants by palette swap through the sprite pipeline (`scripts/sprites/compile.ts`). Do not paint 4 separate sheets.
  3. Run the seam / atlas checks.
