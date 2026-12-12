import { describe, expect, it } from "vitest";
import {
  calculateBookingTotal,
  clampTicketCount,
  formatBookingEquation,
} from "../lib/booking";

describe("calculateBookingTotal", () => {
  it("computes exact 2dp totals without floating point drift", () => {
    expect(calculateBookingTotal("49.50", 3)).toBe("148.50");
    expect(calculateBookingTotal("19.99", 3)).toBe("59.97");
    expect(calculateBookingTotal("0.10", 3)).toBe("0.30");
    expect(calculateBookingTotal(75, 2)).toBe("150.00");
  });

  it("formats live booking equation string", () => {
    expect(formatBookingEquation("79.00", 2)).toBe("2 × ₹79.00 = ₹158.00");
  });
});

describe("clampTicketCount", () => {
  it("keeps count within [1, maxSeats]", () => {
    expect(clampTicketCount(0, 10)).toBe(1);
    expect(clampTicketCount(-3, 10)).toBe(1);
    expect(clampTicketCount(4, 10)).toBe(4);
    expect(clampTicketCount(15, 10)).toBe(10);
  });

  it("handles zero available seats and non-finite inputs", () => {
    expect(clampTicketCount(2, 0)).toBe(0);
    expect(clampTicketCount(Number.NaN, 5)).toBe(1);
  });
});
