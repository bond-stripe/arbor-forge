import { isWeekend } from "@/lib/calendar";

export const WEEKEND_PREMIUM_PERCENT = 25;

export type Price = { baseCents: number; premiumCents: number; totalCents: number };

/** Service price plus the weekend premium, in integer cents (premium rounded half-up). */
export function computePrice(baseCents: number, date: string): Price {
  const premiumCents = isWeekend(date) ? Math.floor((baseCents * WEEKEND_PREMIUM_PERCENT + 50) / 100) : 0;
  return { baseCents, premiumCents, totalCents: baseCents + premiumCents };
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function formatCents(cents: number): string {
  return usd.format(cents / 100);
}
