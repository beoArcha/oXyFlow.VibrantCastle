import { describe, expect, it } from "bun:test";
import { getLocation } from "@game/locations";
import { extractMapEntities } from "../mapEntities";
import {
  buildLocationTextPatch,
  upsertTriggerDraft,
  type DraftTriggerEntry,
  type TriggerDraftForm,
} from "../mapTextPatch";

const CREATED_ID = "trig_narr_1";

function createForm(overrides?: Partial<TriggerDraftForm>): TriggerDraftForm {
  return {
    entityId: CREATED_ID,
    triggerIndex: undefined,
    bounds: { x: 1200, y: 680, width: 180, height: 140 },
    i18nKey: "narr_courtyard_gate_1",
    plText: "Stara brama drży.",
    enText: "The old gate shudders.",
    oneShot: true,
    ...overrides,
  };
}

function courtyardBlueprint() {
  const blueprint = getLocation("courtyard").jsonBlueprint;
  if (!blueprint) throw new TypeError("fixture missing: courtyard jsonBlueprint");
  return blueprint;
}

describe("mapTextPatch - Created trigger identity across Apply Draft", () => {
  it("should keep a created trigger once as kind create when Apply Draft runs twice", () => {
    // Arrange
    const blueprint = courtyardBlueprint();
    const firstApply = upsertTriggerDraft([], createForm());
    const secondApply = upsertTriggerDraft(
      firstApply,
      createForm({ plText: "Brama drży pod ciężarem.", enText: "The gate shudders under the weight." })
    );

    // Act
    const patch = buildLocationTextPatch(blueprint, { triggers: secondApply, portals: [] });

    // Assert
    expect(secondApply).toHaveLength(1);
    expect(secondApply[0].kind).toBe("create");
    expect(secondApply[0].originalIndex).toBeUndefined();
    expect(patch.layoutDiff.addedTriggers).toHaveLength(1);
    expect(patch.layoutDiff.addedTriggers[0].id).toBe(CREATED_ID);
    expect(patch.layoutDiff.updatedTriggers).toHaveLength(0);
    expect(patch.jsonPatch.filter((op) => op.op === "add" && op.path === "/layout/triggers/-")).toHaveLength(1);
    expect(patch.jsonPatch.some((op) => op.op === "replace")).toBe(false);
    expect(patch.i18n.en).toEqual({ narr_courtyard_gate_1: "The gate shudders under the weight." });
  });

  it("should keep a created trigger once as kind create when it is re-selected on the canvas and applied again", () => {
    // Arrange
    const location = getLocation("courtyard");
    const blueprint = courtyardBlueprint();
    const drafts = upsertTriggerDraft([], createForm());
    const extracted = extractMapEntities(location, drafts);
    const createdEntity = extracted.entities.find((entity) => entity.uid === `trigger:${CREATED_ID}`);
    if (!createdEntity) throw new TypeError(`fixture missing: entity trigger:${CREATED_ID}`);

    // Act: re-selecting the created trigger on the canvas prefills the form from its entity.
    const reselectedForm = createForm({
      triggerIndex: createdEntity.sourceIndex,
      plText: "Brama już szepcze.",
      enText: "The gate already whispers.",
      oneShot: false,
    });
    const reapplied = upsertTriggerDraft(drafts, reselectedForm);
    const patch = buildLocationTextPatch(blueprint, { triggers: reapplied, portals: [] });

    // Assert
    expect(createdEntity.sourceIndex).toBeUndefined();
    expect(reapplied).toHaveLength(1);
    expect(reapplied[0].kind).toBe("create");
    expect(patch.layoutDiff.addedTriggers).toHaveLength(1);
    expect(patch.layoutDiff.addedTriggers[0]).toEqual({
      id: CREATED_ID,
      x: 1200,
      y: 680,
      width: 180,
      height: 140,
      triggerId: "narr_courtyard_gate_1",
    });
    expect(patch.jsonPatch.some((op) => op.op === "replace")).toBe(false);
  });

  it("should update a created draft in place without reordering other drafts", () => {
    // Arrange
    const first: DraftTriggerEntry = upsertTriggerDraft([], createForm({ entityId: "trig_narr_1" }))[0];
    const second = upsertTriggerDraft([first], createForm({ entityId: "trig_narr_2", i18nKey: "narr_courtyard_gate_2" }));

    // Act
    const updated = upsertTriggerDraft(second, createForm({ entityId: "trig_narr_1", enText: "Changed." }));

    // Assert
    expect(updated.map((draft) => draft.id)).toEqual(["trig_narr_1", "trig_narr_2"]);
    expect(updated[0].enText).toBe("Changed.");
  });

  it("should emit a replace edit only for a blueprint trigger with a known source index", () => {
    // Arrange
    const blueprint = courtyardBlueprint();
    const drafts = upsertTriggerDraft(
      [],
      createForm({ entityId: "trig_movement", triggerIndex: 0, i18nKey: "narr_courtyard_move_1" })
    );

    // Act
    const patch = buildLocationTextPatch(blueprint, { triggers: drafts, portals: [] });

    // Assert
    expect(drafts[0].kind).toBe("edit");
    expect(patch.jsonPatch).toHaveLength(1);
    expect(patch.jsonPatch[0]).toMatchObject({ op: "replace", path: "/layout/triggers/0" });
    expect(patch.layoutDiff.addedTriggers).toHaveLength(0);
  });
});
