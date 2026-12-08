import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CREDENTIALS, PHOTOS, STEPS, TESTIMONIALS, yearsInBusiness } from "@/lib/marketing-content";

const root = join(__dirname, "..");
const HEADER =
  "// FICTIONAL WORKSHOP CONTENT. Arbor Forge, its history, stats, credentials, organisations and reviews are invented for the Stripe upgrade workshop.";

describe("marketing content", () => {
  it("fictional header is present", () => {
    expect(readFileSync(join(root, "lib/marketing-content.ts"), "utf8").startsWith(HEADER)).toBe(true);
  });

  it("fifty years in 2026", () => {
    expect(yearsInBusiness(new Date("2026-12-08"))).toBe(50);
  });

  it("five credentials with unique ids", () => {
    expect(CREDENTIALS).toHaveLength(5);
    expect(new Set(CREDENTIALS.map((c) => c.id)).size).toBe(5);
  });

  it("no real trademarks", () => {
    expect(JSON.stringify(CREDENTIALS)).not.toMatch(
      /\b(ISA|TCIA|BBB)\b|International Society of Arboriculture|Tree Care Industry Association|Better Business Bureau/,
    );
  });

  it("photos exist", () => {
    for (const photo of Object.values(PHOTOS)) expect(existsSync(join(root, "public", photo.src)), photo.src).toBe(true);
  });

  it("three testimonials and three steps", () => {
    expect(TESTIMONIALS).toHaveLength(3);
    expect(STEPS).toHaveLength(3);
  });
});
