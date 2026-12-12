import { describe, expect, it } from "vitest";
import { generateBarcodeBars } from "../lib/barcode";

describe("generateBarcodeBars", () => {
  it("returns deterministic bar widths for the same event_code", () => {
    const first = generateBarcodeBars("EVT-CONCERT-001");
    const second = generateBarcodeBars("EVT-CONCERT-001");

    expect(first).toEqual(second);
    expect(first.length).toBeGreaterThanOrEqual(16);
    first.forEach((bar) => {
      expect(bar.width).toBeGreaterThanOrEqual(1);
      expect(bar.width).toBeLessThanOrEqual(4);
      expect(bar.gap).toBeGreaterThanOrEqual(1);
      expect(bar.gap).toBeLessThanOrEqual(3);
    });
  });

  it("produces distinct patterns for different event codes", () => {
    const concert = generateBarcodeBars("EVT-CONCERT-001");
    const sports = generateBarcodeBars("EVT-SPORTS-001");

    expect(concert).not.toEqual(sports);
  });

  it("handles empty or missing event codes safely", () => {
    const fallback = generateBarcodeBars("");
    expect(fallback.length).toBeGreaterThanOrEqual(16);
  });
});
