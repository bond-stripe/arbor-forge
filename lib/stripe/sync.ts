import type Stripe from "stripe";
import { applyPaymentIntentStatus, getAppointment, type Appointment } from "@/lib/appointments";
import type { Db } from "@/lib/db";

/**
 * Copies a PaymentIntent's status onto its appointment. Used by both the
 * confirmation page (no webhook needed) and the optional webhook.
 */
export function syncAppointmentFromPaymentIntent(db: Db, pi: Stripe.PaymentIntent, now: Date): Appointment | null {
  const appointmentId = Number(pi.metadata?.appointment_id);
  if (!Number.isInteger(appointmentId) || !getAppointment(db, appointmentId)) return null;
  return applyPaymentIntentStatus(
    db,
    { appointmentId, paymentIntentId: pi.id, status: pi.status, lastPaymentError: pi.last_payment_error?.message ?? null },
    now,
  );
}
