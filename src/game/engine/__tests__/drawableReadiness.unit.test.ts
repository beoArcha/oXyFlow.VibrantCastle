import { describe, it, expect } from "bun:test";
import { isDrawableReady, resolveNaturalHeight, resolveNaturalWidth } from "../drawableReadiness";

describe("isDrawableReady", () => {
  it("treats a decoded HTMLImageElement-like source with natural size as ready", () => {
    const image = { complete: true, naturalWidth: 1024, naturalHeight: 512, width: 1024, height: 512 };

    expect(isDrawableReady(image)).toBe(true);
  });

  it("treats an HTMLImageElement-like source that is still loading as not ready", () => {
    const loading = { complete: false, naturalWidth: 0, naturalHeight: 0, width: 0, height: 0 };

    expect(isDrawableReady(loading)).toBe(false);
  });

  it("treats an image element with a zero natural dimension as not ready", () => {
    const degenerate = { complete: true, naturalWidth: 0, naturalHeight: 512, width: 0, height: 512 };

    expect(isDrawableReady(degenerate)).toBe(false);
  });

  it("treats a non-extensible ImageBitmap-like source without metrics as ready when sized", () => {
    const bitmap = { width: 640, height: 320 };

    expect(isDrawableReady(bitmap)).toBe(true);
  });

  it("treats a bitmap-like source with zero pixel size as not ready", () => {
    const empty = { width: 0, height: 0 };

    expect(isDrawableReady(empty)).toBe(false);
  });

  it("treats null and undefined as not ready", () => {
    expect(isDrawableReady(null)).toBe(false);
    expect(isDrawableReady(undefined)).toBe(false);
  });
});

describe("resolveNaturalWidth / resolveNaturalHeight", () => {
  it("prefers natural metrics when present", () => {
    const image = { width: 10, height: 20, naturalWidth: 1024, naturalHeight: 512 };

    expect(resolveNaturalWidth(image)).toBe(1024);
    expect(resolveNaturalHeight(image)).toBe(512);
  });

  it("falls back to pixel size for a bitmap without natural metrics", () => {
    const bitmap = { width: 640, height: 320 };

    expect(resolveNaturalWidth(bitmap)).toBe(640);
    expect(resolveNaturalHeight(bitmap)).toBe(320);
  });
});
