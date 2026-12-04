import { expect, test } from "vitest";
import {
  applyPaymentIntentStatus,
  assignTechnician,
  createPendingAppointment,
  getAppointment,
  getAppointmentForCustomer,
  listAppointmentsForAdmin,
  listAppointmentsForCustomer,
  refreshHold,
  setAppointmentStatus,
  setPaymentIntentId,
} from "@/lib/appointments";
import { setServiceActive } from "@/lib/services";
import { MONDAY, minutesAfter, NOW, SATURDAY, seededDb, SERVICE } from "./helpers";

const booking = (customerId: number, serviceId: number, date = MONDAY, slot = "10-12") => ({
  customerId, serviceId, date, slot, address: "1 Cedar Lane", notes: "Big maple out back",
});

async function bookedConsultation() {
  const ctx = await seededDb();
  const result = createPendingAppointment(ctx.db, booking(ctx.customerId, SERVICE.consultation), NOW);
  if (!result.ok) throw new Error(result.reason);
  setPaymentIntentId(ctx.db, result.appointment.id, "pi_1");
  return { ...ctx, id: result.appointment.id };
}

test("a new booking is pending payment with a 30-minute hold", async () => {
  const { db, customerId } = await seededDb();
  const result = createPendingAppointment(db, booking(customerId, SERVICE.trimming), NOW);
  if (!result.ok) throw new Error(result.reason);
  expect(result.appointment).toMatchObject({
    status: "pending_payment",
    holdExpiresAt: minutesAfter(NOW, 30).toISOString(),
    serviceName: "Tree Trimming",
    technicianId: 1,
    amountCents: 35000,
    premiumCents: 0,
  });
});

test("weekend bookings store the base price, premium and total", async () => {
  const { db, customerId } = await seededDb();
  const result = createPendingAppointment(db, booking(customerId, SERVICE.trimming, SATURDAY), NOW);
  if (!result.ok) throw new Error(result.reason);
  expect(result.appointment).toMatchObject({ basePriceCents: 35000, premiumCents: 8750, amountCents: 43750 });
});

test.each([
  ["a weekend 08-10 slot", { date: SATURDAY, slot: "08-10" }, "invalid_slot"],
  ["an unknown slot", { slot: "16-18" }, "invalid_slot"],
  ["today", { date: "2026-12-04" }, "invalid_date"],
  ["a past date", { date: "2026-11-30" }, "invalid_date"],
  ["a malformed date", { date: "12/07/2026" }, "invalid_date"],
  ["a blank address", { address: "   " }, "address_required"],
])("booking %s is rejected", async (_label, override, reason) => {
  const { db, customerId } = await seededDb();
  expect(createPendingAppointment(db, { ...booking(customerId, SERVICE.trimming), ...override }, NOW)).toEqual({
    ok: false,
    reason,
  });
});

test("booking an inactive or unknown service is rejected", async () => {
  const { db, customerId } = await seededDb();
  setServiceActive(db, SERVICE.hedge, false);
  expect(createPendingAppointment(db, booking(customerId, SERVICE.hedge), NOW)).toEqual({ ok: false, reason: "service_unavailable" });
  expect(createPendingAppointment(db, booking(customerId, 999), NOW)).toEqual({ ok: false, reason: "service_unavailable" });
});

test("success confirms once and is idempotent", async () => {
  const { db, id } = await bookedConsultation();
  const first = applyPaymentIntentStatus(db, { appointmentId: id, paymentIntentId: "pi_1", status: "succeeded" }, minutesAfter(NOW, 2));
  expect(first).toMatchObject({ status: "confirmed", paymentStatus: "succeeded", needsAttention: false });
  const second = applyPaymentIntentStatus(db, { appointmentId: id, paymentIntentId: "pi_1", status: "succeeded" }, minutesAfter(NOW, 9));
  expect(second.paidAt).toBe(first.paidAt);
});

test("a late failure never moves a confirmed appointment backwards", async () => {
  const { db, id } = await bookedConsultation();
  applyPaymentIntentStatus(db, { appointmentId: id, paymentIntentId: "pi_1", status: "succeeded" }, NOW);
  const after = applyPaymentIntentStatus(
    db,
    { appointmentId: id, paymentIntentId: "pi_1", status: "requires_payment_method", lastPaymentError: "Your card was declined." },
    NOW,
  );
  expect(after).toMatchObject({ status: "confirmed", paymentStatus: "succeeded", lastPaymentError: null });
});

test("a failure on a pending appointment records the error and keeps it pending", async () => {
  const { db, id } = await bookedConsultation();
  const after = applyPaymentIntentStatus(
    db,
    { appointmentId: id, paymentIntentId: "pi_1", status: "requires_payment_method", lastPaymentError: "Your card was declined." },
    NOW,
  );
  expect(after).toMatchObject({ status: "pending_payment", paymentStatus: "requires_payment_method", lastPaymentError: "Your card was declined." });
});

test("updates for a different PaymentIntent are ignored", async () => {
  const { db, id } = await bookedConsultation();
  const after = applyPaymentIntentStatus(db, { appointmentId: id, paymentIntentId: "pi_other", status: "succeeded" }, NOW);
  expect(after).toMatchObject({ status: "pending_payment", paymentStatus: null });
});

test("a payment that lands after the hold was lost is confirmed and flagged", async () => {
  const { db, id, otherCustomerId } = await bookedConsultation();
  const later = minutesAfter(NOW, 40);
  expect(createPendingAppointment(db, booking(otherCustomerId, SERVICE.consultation), later).ok).toBe(true);
  const after = applyPaymentIntentStatus(db, { appointmentId: id, paymentIntentId: "pi_1", status: "succeeded" }, later);
  expect(after).toMatchObject({ status: "confirmed", needsAttention: true });
});

test("refreshHold extends a live hold and re-reserves an expired one", async () => {
  const { db, id } = await bookedConsultation();
  expect(refreshHold(db, id, minutesAfter(NOW, 10))).toEqual({ ok: true });
  expect(getAppointment(db, id)!.holdExpiresAt).toBe(minutesAfter(NOW, 40).toISOString());
  expect(refreshHold(db, id, minutesAfter(NOW, 60))).toEqual({ ok: true });
  expect(getAppointment(db, id)!.holdExpiresAt).toBe(minutesAfter(NOW, 90).toISOString());
});

test("refreshHold fails when the slot was taken after the hold expired", async () => {
  const { db, id, otherCustomerId } = await bookedConsultation();
  const later = minutesAfter(NOW, 40);
  createPendingAppointment(db, booking(otherCustomerId, SERVICE.consultation), later);
  expect(refreshHold(db, id, later)).toEqual({ ok: false, reason: "slot_unavailable" });
});

test("refreshHold moves an expired hold to another free qualified technician", async () => {
  const { db, customerId, otherCustomerId } = await seededDb();
  const mine = createPendingAppointment(db, booking(customerId, SERVICE.trimming), NOW);
  if (!mine.ok) throw new Error(mine.reason);
  expect(mine.appointment.technicianId).toBe(1);
  const later = minutesAfter(NOW, 40);
  createPendingAppointment(db, booking(otherCustomerId, SERVICE.consultation), later); // takes Maya
  expect(refreshHold(db, mine.appointment.id, later)).toEqual({ ok: true });
  expect(getAppointment(db, mine.appointment.id)!.technicianId).toBe(2);
});

test("refreshHold refuses appointments that are no longer pending", async () => {
  const { db, id } = await bookedConsultation();
  applyPaymentIntentStatus(db, { appointmentId: id, paymentIntentId: "pi_1", status: "succeeded" }, NOW);
  expect(refreshHold(db, id, NOW)).toEqual({ ok: false, reason: "not_pending" });
});

test("assignTechnician checks qualification, activity and availability", async () => {
  const { db, customerId, otherCustomerId } = await seededDb();
  const a = createPendingAppointment(db, booking(customerId, SERVICE.trimming), NOW); // Maya
  const b = createPendingAppointment(db, booking(otherCustomerId, SERVICE.trimming), NOW); // Ben
  if (!a.ok || !b.ok) throw new Error("expected ok");
  expect(assignTechnician(db, a.appointment.id, 3, NOW)).toEqual({ ok: false, reason: "not_qualified" }); // Rosa
  expect(assignTechnician(db, a.appointment.id, 2, NOW)).toEqual({ ok: false, reason: "busy" });
  db.prepare("UPDATE technicians SET active = 0 WHERE id = 4").run();
  expect(assignTechnician(db, a.appointment.id, 4, NOW)).toEqual({ ok: false, reason: "inactive" });
  db.prepare("UPDATE technicians SET active = 1 WHERE id = 4").run();
  expect(assignTechnician(db, a.appointment.id, 4, NOW)).toEqual({ ok: true });
  expect(getAppointment(db, a.appointment.id)!.technicianName).toBe("Theo Park");
});

test("assigning a technician clears the needs-attention flag", async () => {
  const { db, id } = await bookedConsultation();
  db.prepare("UPDATE appointments SET needs_attention = 1 WHERE id = ?").run(id);
  assignTechnician(db, id, 1, NOW);
  expect(getAppointment(db, id)!.needsAttention).toBe(false);
});

test("customers can only load their own appointments", async () => {
  const { db, id, customerId, otherCustomerId } = await bookedConsultation();
  expect(getAppointmentForCustomer(db, id, customerId)?.id).toBe(id);
  expect(getAppointmentForCustomer(db, id, otherCustomerId)).toBeNull();
  expect(listAppointmentsForCustomer(db, otherCustomerId)).toEqual([]);
});

test("admin list filters by status and date and hides long-abandoned holds", async () => {
  const { db, id, customerId } = await bookedConsultation();
  const other = createPendingAppointment(db, booking(customerId, SERVICE.trimming, SATURDAY), NOW);
  if (!other.ok) throw new Error(other.reason);
  db.prepare("UPDATE appointments SET status = 'confirmed' WHERE id = ?").run(id);
  setAppointmentStatus(db, id, "completed");
  expect(listAppointmentsForAdmin(db, { status: "completed" }, NOW).map((a) => a.id)).toEqual([id]);
  expect(listAppointmentsForAdmin(db, { date: SATURDAY }, NOW).map((a) => a.id)).toEqual([other.appointment.id]);
  expect(listAppointmentsForAdmin(db, {}, minutesAfter(NOW, 60 * 25)).map((a) => a.id)).toEqual([id]);
});
