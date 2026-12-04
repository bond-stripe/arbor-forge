import type Stripe from "stripe";
import { expect, test, vi } from "vitest";
import {
  createPendingAppointment,
  getAppointment,
  listAppointmentsForAdmin,
  refreshHold,
  setAppointmentStatus,
  setPaymentIntentId,
} from "@/lib/appointments";
import { findUserById } from "@/lib/auth/users";
import { getOrCreatePaymentIntent } from "@/lib/stripe/payments";
import { prepareCardConfirmation } from "@/lib/stripe/confirm";
import { appointmentStatus, confirmationState, customerAppointmentList } from "@/lib/status";
import { MONDAY, minutesAfter, NOW, seededDb, SERVICE } from "./helpers";

async function booking() {
  const ctx = await seededDb();
  const r = createPendingAppointment(
    ctx.db,
    { customerId: ctx.customerId, serviceId: SERVICE.trimming, date: MONDAY, slot: "10-12", address: "x", notes: "" },
    NOW,
  );
  if (!r.ok) throw new Error(r.reason);
  return { ...ctx, appointment: r.appointment, customer: findUserById(ctx.db, ctx.customerId)! };
}

function fakeStripe(status = "requires_payment_method") {
  const fake = {
    paymentIntents: {
      create: vi.fn(async () => ({ id: "pi_new", status, client_secret: "s" })),
      retrieve: vi.fn(async (id: string) => ({ id, status, client_secret: `${id}_secret`, metadata: {}, last_payment_error: null })),
      update: vi.fn(async (id: string) => ({ id })),
    },
    customers: { listPaymentMethods: vi.fn(async () => ({ data: [] })) },
  };
  return { fake, stripe: fake as unknown as Stripe };
}

// Finding 1: idempotency keys must not repeat across fresh databases.
test("idempotency keys differ for appointment #1 in two fresh databases", async () => {
  const a = await booking();
  const b = await booking();
  expect(a.appointment.id).toBe(b.appointment.id);
  const s1 = fakeStripe();
  const s2 = fakeStripe();
  await getOrCreatePaymentIntent(s1.stripe, a.db, a.appointment);
  await getOrCreatePaymentIntent(s2.stripe, b.db, b.appointment);
  const key = (f: typeof s1.fake) => (f.paymentIntents.create.mock.calls[0] as unknown as [unknown, { idempotencyKey: string }])[1].idempotencyKey;
  expect(key(s1.fake)).not.toBe(key(s2.fake));
  expect(key(s1.fake)).toMatch(/^appointment-1-/);
});

// Finding 2: status transitions are guarded and the confirmation page reflects reality.
test("only confirmed appointments can be completed; completed ones can't be cancelled", async () => {
  const { db, appointment } = await booking();
  expect(setAppointmentStatus(db, appointment.id, "completed")).toBe(false);
  expect(getAppointment(db, appointment.id)!.status).toBe("pending_payment");
  db.prepare("UPDATE appointments SET status = 'confirmed' WHERE id = ?").run(appointment.id);
  expect(setAppointmentStatus(db, appointment.id, "completed")).toBe(true);
  expect(setAppointmentStatus(db, appointment.id, "cancelled")).toBe(false);
  expect(getAppointment(db, appointment.id)!.status).toBe("completed");
});

test("the confirmation page only says 'paid' for paid appointments", async () => {
  const { db, appointment } = await booking();
  expect(confirmationState(getAppointment(db, appointment.id)!)).toBe("unpaid");
  setAppointmentStatus(db, appointment.id, "cancelled");
  expect(confirmationState(getAppointment(db, appointment.id)!)).toBe("cancelled");
  db.prepare("UPDATE appointments SET status = 'completed', paid_at = 'x' WHERE id = ?").run(appointment.id);
  expect(confirmationState(getAppointment(db, appointment.id)!)).toBe("paid");
  db.prepare("UPDATE appointments SET status = 'pending_payment', paid_at = NULL, payment_status = 'processing' WHERE id = ?").run(appointment.id);
  expect(confirmationState(getAppointment(db, appointment.id)!)).toBe("processing");
});

// Finding 3: a payment that succeeded but was never recorded is recovered, not retried.
test("preparing a payment whose PaymentIntent already succeeded records it instead of retrying", async () => {
  const { db, appointment, customer } = await booking();
  setPaymentIntentId(db, appointment.id, "pi_done");
  const { fake, stripe } = fakeStripe("succeeded");
  fake.paymentIntents.retrieve.mockResolvedValue({
    id: "pi_done", status: "succeeded", client_secret: "s", metadata: { appointment_id: String(appointment.id) }, last_payment_error: null,
  });
  const result = await prepareCardConfirmation(stripe, db, { appointmentId: appointment.id, customer, saveCard: true }, minutesAfter(NOW, 90));
  expect(result).toEqual({ ok: false, alreadyPaid: true, error: "This appointment is already paid." });
  expect(fake.paymentIntents.update).not.toHaveBeenCalled();
  expect(getAppointment(db, appointment.id)!.status).toBe("confirmed");
});

test("an expired booking that has a PaymentIntent stays visible to the customer and admin", async () => {
  const { db, appointment } = await booking();
  setPaymentIntentId(db, appointment.id, "pi_1");
  const later = minutesAfter(NOW, 60 * 48);
  const appt = getAppointment(db, appointment.id)!;
  expect(customerAppointmentList([appt], later, "2026-12-01").map((a) => a.id)).toEqual([appointment.id]);
  expect(appointmentStatus(appt, later)).toEqual({ label: "Payment incomplete", variant: "warning" });
  expect(listAppointmentsForAdmin(db, {}, later).map((a) => a.id)).toEqual([appointment.id]);
});

// Finding 4: a booking can't be paid once its date is no longer bookable.
test("refreshHold refuses an appointment whose date is today or past", async () => {
  const { db, appointment } = await booking();
  expect(refreshHold(db, appointment.id, new Date("2026-12-07T09:00:00"))).toEqual({ ok: false, reason: "date_passed" });
});

test("preparing a payment for a past date is refused", async () => {
  const { db, appointment, customer } = await booking();
  const { fake, stripe } = fakeStripe();
  const result = await prepareCardConfirmation(stripe, db, { appointmentId: appointment.id, customer, saveCard: false }, new Date("2026-12-08T09:00:00"));
  expect(result).toEqual({ ok: false, error: "This appointment's date has passed. Please book another time." });
  expect(fake.paymentIntents.update).not.toHaveBeenCalled();
});
