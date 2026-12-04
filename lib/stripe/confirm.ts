import "server-only";
import type Stripe from "stripe";
import { getAppointmentForCustomer, refreshHold } from "@/lib/appointments";
import type { User } from "@/lib/auth/users";
import type { Db } from "@/lib/db";
import { getOrCreatePaymentIntent, listSavedCards, setSaveCard } from "@/lib/stripe/payments";

export type PrepareResult = { ok: true; clientSecret: string } | { ok: false; error: string };

/**
 * Runs right before the browser calls stripe.confirmCardPayment: re-checks
 * the slot hold, applies the "save this card" choice to the PaymentIntent,
 * and hands back its client secret.
 */
export async function prepareCardConfirmation(
  stripe: Stripe,
  db: Db,
  opts: { appointmentId: number; customer: User; saveCard: boolean; savedPaymentMethodId?: string },
  now: Date,
): Promise<PrepareResult> {
  const appointment = getAppointmentForCustomer(db, opts.appointmentId, opts.customer.id);
  if (!appointment) return { ok: false, error: "Appointment not found." };
  if (appointment.status !== "pending_payment") return { ok: false, error: "This appointment is already paid." };

  if (opts.savedPaymentMethodId) {
    const cards = opts.customer.stripeCustomerId ? await listSavedCards(stripe, opts.customer.stripeCustomerId) : [];
    if (!cards.some((c) => c.id === opts.savedPaymentMethodId)) {
      return { ok: false, error: "That saved card isn't available. Choose another card." };
    }
  }

  const hold = refreshHold(db, appointment.id, now);
  if (!hold.ok) {
    return hold.reason === "slot_unavailable"
      ? { ok: false, error: "Sorry — this time slot is no longer available. Please book another time." }
      : { ok: false, error: "This appointment is already paid." };
  }

  const paymentIntent = await getOrCreatePaymentIntent(stripe, db, appointment);
  // A saved card is already on the Customer, so never ask to save it again.
  await setSaveCard(stripe, paymentIntent.id, opts.savedPaymentMethodId ? false : opts.saveCard);
  return { ok: true, clientSecret: paymentIntent.client_secret! };
}
