import { describe, expect, it } from "vitest";
import {
  buildSearchQuery,
  DEFAULT_FILTERS,
  hasActiveFilters,
} from "../lib/search";

describe("search filter helpers", () => {
  it("detects default filters as inactive and produces empty query", () => {
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
    expect(buildSearchQuery(DEFAULT_FILTERS)).toBe("");
  });

  it("builds combined query parameters for q, category, and maxPrice", () => {
    const filters = {
      q: "  jazz arena ",
      category: "concert",
      datePreset: "all",
      maxPrice: "120",
    };
    expect(hasActiveFilters(filters)).toBe(true);
    const params = new URLSearchParams(buildSearchQuery(filters));
    expect(params.get("q")).toBe("jazz arena");
    expect(params.get("category")).toBe("concert");
    expect(params.get("max_price")).toBe("120");
    expect(params.get("date_from")).toBeNull();
    expect(params.get("date_to")).toBeNull();
  });

  it("computes today date bounds", () => {
    const thursday = new Date(2026, 11, 10, 14, 30, 0);
    const params = new URLSearchParams(
      buildSearchQuery({ ...DEFAULT_FILTERS, datePreset: "today" }, thursday)
    );
    const from = new Date(params.get("date_from"));
    const to = new Date(params.get("date_to"));
    expect(from.getFullYear()).toBe(2026);
    expect(from.getMonth()).toBe(11);
    expect(from.getDate()).toBe(10);
    expect(from.getHours()).toBe(0);
    expect(to.getDate()).toBe(10);
    expect(to.getHours()).toBe(23);
  });

  it("computes upcoming weekend date bounds from weekday and sunday", () => {
    const thursday = new Date(2026, 11, 10, 14, 30, 0);
    const weekdayParams = new URLSearchParams(
      buildSearchQuery({ ...DEFAULT_FILTERS, datePreset: "weekend" }, thursday)
    );
    const sat = new Date(weekdayParams.get("date_from"));
    const sun = new Date(weekdayParams.get("date_to"));
    expect(sat.getDay()).toBe(6);
    expect(sat.getDate()).toBe(12);
    expect(sun.getDay()).toBe(0);
    expect(sun.getDate()).toBe(13);

    const sunday = new Date(2026, 11, 13, 10, 0, 0);
    const sundayParams = new URLSearchParams(
      buildSearchQuery({ ...DEFAULT_FILTERS, datePreset: "weekend" }, sunday)
    );
    const sunFrom = new Date(sundayParams.get("date_from"));
    const sunTo = new Date(sundayParams.get("date_to"));
    expect(sunFrom.getDate()).toBe(13);
    expect(sunTo.getDate()).toBe(13);
  });
});
