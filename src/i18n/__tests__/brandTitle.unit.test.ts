import { describe, it, expect } from "bun:test";
import { t } from "../index";

describe("Header brand title (VC-168)", () => {
  it("shows the Vibrant Castle brand in the header in both languages", () => {
    expect(t("pl", "title")).toBe("Vibrant Castle");
    expect(t("en", "title")).toBe("Vibrant Castle");
  });

  it("uses the Vibrant Castle brand in the help guide subtitle", () => {
    expect(t("pl", "helpGuideSubtitle")).toMatch(/^Vibrant Castle —/);
    expect(t("en", "helpGuideSubtitle")).toMatch(/^Vibrant Castle —/);
  });

  it("no longer shows the legacy Sunny Bastion titles", () => {
    for (const lang of ["pl", "en"] as const) {
      expect(t(lang, "title")).not.toContain("Bastion");
      expect(t(lang, "helpGuideSubtitle")).not.toContain("Bastion");
    }
  });
});
