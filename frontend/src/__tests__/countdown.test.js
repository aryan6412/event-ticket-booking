import { describe, expect, it } from "vitest";
import { formatCountdown } from "../lib/countdown";

describe("formatCountdown", () => {
  it("formats remaining days, hours, minutes, and seconds zero-padded", () => {
    const now = Date.UTC(2026, 11, 12, 10, 0, 0);
    const target =
      now +
      2 * 24 * 3600 * 1000 +
      5 * 3600 * 1000 +
      9 * 60 * 1000 +
      4 * 1000;

    expect(formatCountdown(new Date(target).toISOString(), now)).toEqual({
      days: "02",
      hours: "05",
      minutes: "09",
      seconds: "04",
    });
  });

  it("returns null when the event has started or date is invalid", () => {
    const now = Date.UTC(2026, 11, 12, 10, 0, 0);
    expect(formatCountdown("2026-12-12T10:00:00Z", now)).toBeNull();
    expect(formatCountdown("2026-12-12T09:59:59Z", now)).toBeNull();
    expect(formatCountdown("not-a-date", now)).toBeNull();
  });
});
