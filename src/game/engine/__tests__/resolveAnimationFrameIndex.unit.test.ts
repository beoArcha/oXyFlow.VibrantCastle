import { describe, it, expect } from "bun:test";
import { resolveAnimationFrame } from "../portraitResolver";
import type { SpriteAtlasMap, SpriteFrame } from "../spriteTypes";

function frameAt(x: number): SpriteFrame {
  return { x, y: 0, w: 10, h: 10, originX: 5, originY: 10 } as SpriteFrame;
}

describe("resolveAnimationFrame frame index bounds", () => {
  // Declares three frames but only lists two, so index 2 is past the end of the frame list.
  const shortTrackMap = {
    meta: { sheetWidth: 30, sheetHeight: 10 },
    animations: {
      idle: { frameCount: 3, frames: [frameAt(0), frameAt(10)] },
    },
  } as unknown as SpriteAtlasMap;

  const noSheet = () => null;
  const noLoad = () => undefined;

  it("returns the frame at the requested index when it is listed", () => {
    const result = resolveAnimationFrame(shortTrackMap, "idle", 1, noSheet, noLoad);
    expect(result.frame?.x).toBe(10);
  });

  it("falls back to the first frame when the requested index is past the listed frames", () => {
    const result = resolveAnimationFrame(shortTrackMap, "idle", 2, noSheet, noLoad);
    expect(result.frame?.x).toBe(0);
  });

  it("falls back to the first frame for a fractional index, as the old lookup did", () => {
    const result = resolveAnimationFrame(shortTrackMap, "idle", 0.5, noSheet, noLoad);
    expect(result.frame?.x).toBe(0);
  });

  it("returns no frame when the track lists no frames at all", () => {
    const emptyTrackMap = {
      meta: { sheetWidth: 30, sheetHeight: 10 },
      animations: { idle: { frameCount: 3, frames: [] } },
    } as unknown as SpriteAtlasMap;

    const result = resolveAnimationFrame(emptyTrackMap, "idle", 1, noSheet, noLoad);
    expect(result.frame).toBeNull();
  });
});
