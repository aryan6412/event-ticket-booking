import { describe, expect, it } from "vitest";
import { getSeatStatus } from "../lib/seats";

describe("getSeatStatus", () => {
  it("returns House full and empty tone when seats are 0", () => {
    const status = getSeatStatus(0);
    expect(status.tone).toBe("empty");
    expect(status.percent).toBe(0);
    expect(status.label).toBe("House full");
  });

  it("returns critical red tone and Selling fast below 15%", () => {
    const status = getSeatStatus(10, 100);
    expect(status.tone).toBe("critical");
    expect(status.label).toContain("Selling fast");
    expect(status.label).toContain("10");
  });

  it("returns amber tone between 15% and 40%", () => {
    const status = getSeatStatus(25, 100);
    expect(status.tone).toBe("warn");
    expect(status.label).toBe("25 seats left");
  });

  it("returns healthy teal tone at or above 40%", () => {
    const status = getSeatStatus(40, 100);
    expect(status.tone).toBe("healthy");
    expect(status.label).toBe("40 seats left");

    const large = getSeatStatus(250, 100);
    expect(large.tone).toBe("healthy");
    expect(large.percent).toBe(100);
  });
});
