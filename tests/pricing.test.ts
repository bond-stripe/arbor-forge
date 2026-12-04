import { expect, test } from "vitest";
import { computePrice, formatCents } from "@/lib/pricing";

test("weekend bookings add a 25% premium", () => {
  expect(computePrice(35000, "2026-12-05")).toEqual({ baseCents: 35000, premiumCents: 8750, totalCents: 43750 });
});

test("weekday bookings have no premium", () => {
  expect(computePrice(35000, "2026-12-07")).toEqual({ baseCents: 35000, premiumCents: 0, totalCents: 35000 });
});

test("the premium rounds half-up to the nearest cent", () => {
  expect(computePrice(1002, "2026-12-05").premiumCents).toBe(251); // 250.5
  expect(computePrice(999, "2026-12-05").premiumCents).toBe(250); // 249.75
  expect(computePrice(1001, "2026-12-05").premiumCents).toBe(250); // 250.25
});

test("formatCents renders US dollars", () => {
  expect(formatCents(43750)).toBe("$437.50");
  expect(formatCents(15000)).toBe("$150.00");
});
