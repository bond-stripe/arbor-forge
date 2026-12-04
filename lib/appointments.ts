import { randomUUID } from "node:crypto";
import { isBookableDate, isValidSlotForDate, todayLocal, type SlotId } from "@/lib/calendar";
import { transaction, type Db } from "@/lib/db";
import { findFreeTechnician, isTechnicianBusy } from "@/lib/availability";
import { computePrice } from "@/lib/pricing";
import { getService } from "@/lib/services";
import { getTechnician } from "@/lib/technicians";

export const HOLD_MINUTES = 30;

export type AppointmentStatus = "pending_payment" | "confirmed" | "completed" | "cancelled";

export type Appointment = {
  id: number;
  customerId: number;
  customerEmail: string;
  serviceId: number;
  serviceName: string;
  technicianId: number | null;
  technicianName: string | null;
  date: string;
  slot: SlotId;
  address: string;
  notes: string;
  status: AppointmentStatus;
  holdExpiresAt: string | null;
  basePriceCents: number;
  premiumCents: number;
  amountCents: number;
  paymentKey: string | null;
  stripePaymentIntentId: string | null;
  paymentStatus: string | null;
  lastPaymentError: string | null;
  needsAttention: boolean;
  paidAt: string | null;
  createdAt: string;
};

type AppointmentRow = {
  id: number;
  customer_id: number;
  customer_email: string;
  service_id: number;
  service_name: string;
  technician_id: number | null;
  technician_name: string | null;
  date: string;
  slot: SlotId;
  address: string;
  notes: string;
  status: AppointmentStatus;
  hold_expires_at: string | null;
  base_price_cents: number;
  premium_cents: number;
  amount_cents: number;
  payment_key: string | null;
  stripe_payment_intent_id: string | null;
  payment_status: string | null;
  last_payment_error: string | null;
  needs_attention: number;
  paid_at: string | null;
  created_at: string;
};

const SELECT = `
  SELECT a.*, u.email AS customer_email, s.name AS service_name, t.name AS technician_name
  FROM appointments a
  JOIN users u ON u.id = a.customer_id
  JOIN services s ON s.id = a.service_id
  LEFT JOIN technicians t ON t.id = a.technician_id`;

const toAppointment = (r: AppointmentRow): Appointment => ({
  id: r.id,
  customerId: r.customer_id,
  customerEmail: r.customer_email,
  serviceId: r.service_id,
  serviceName: r.service_name,
  technicianId: r.technician_id,
  technicianName: r.technician_name,
  date: r.date,
  slot: r.slot,
  address: r.address,
  notes: r.notes,
  status: r.status,
  holdExpiresAt: r.hold_expires_at,
  basePriceCents: r.base_price_cents,
  premiumCents: r.premium_cents,
  amountCents: r.amount_cents,
  paymentKey: r.payment_key,
  stripePaymentIntentId: r.stripe_payment_intent_id,
  paymentStatus: r.payment_status,
  lastPaymentError: r.last_payment_error,
  needsAttention: r.needs_attention === 1,
  paidAt: r.paid_at,
  createdAt: r.created_at,
});

const holdUntil = (now: Date) => new Date(now.getTime() + HOLD_MINUTES * 60_000).toISOString();

export function getAppointment(db: Db, id: number): Appointment | null {
  const row = db.prepare(`${SELECT} WHERE a.id = ?`).get(id) as AppointmentRow | undefined;
  return row ? toAppointment(row) : null;
}

export function getAppointmentForCustomer(db: Db, id: number, customerId: number): Appointment | null {
  const row = db.prepare(`${SELECT} WHERE a.id = ? AND a.customer_id = ?`).get(id, customerId) as AppointmentRow | undefined;
  return row ? toAppointment(row) : null;
}

export type BookingInput = { customerId: number; serviceId: number; date: string; slot: string; address: string; notes: string };

export type BookingFailure = "invalid_date" | "invalid_slot" | "service_unavailable" | "slot_unavailable" | "address_required";

/**
 * Validates a booking, prices it on the server, assigns a free qualified
 * technician and holds the slot for HOLD_MINUTES while the customer pays.
 */
export function createPendingAppointment(
  db: Db,
  input: BookingInput,
  now: Date,
): { ok: true; appointment: Appointment } | { ok: false; reason: BookingFailure } {
  if (!isBookableDate(input.date, todayLocal(now))) return { ok: false, reason: "invalid_date" };
  if (!isValidSlotForDate(input.date, input.slot)) return { ok: false, reason: "invalid_slot" };
  const address = input.address.trim();
  if (!address) return { ok: false, reason: "address_required" };
  const service = getService(db, input.serviceId);
  if (!service?.active) return { ok: false, reason: "service_unavailable" };

  const price = computePrice(service.priceCents, input.date);
  const id = transaction(db, () => {
    const technicianId = findFreeTechnician(db, { serviceId: service.id, date: input.date, slot: input.slot, now });
    if (technicianId === null) return null;
    const { lastInsertRowid } = db
      .prepare(
        `INSERT INTO appointments (customer_id, service_id, technician_id, date, slot, address, notes, status,
           hold_expires_at, base_price_cents, premium_cents, amount_cents, payment_key, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending_payment', ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.customerId,
        service.id,
        technicianId,
        input.date,
        input.slot,
        address,
        input.notes.trim(),
        holdUntil(now),
        price.baseCents,
        price.premiumCents,
        price.totalCents,
        // Unique per booking, so Stripe idempotency keys never repeat when the
        // database is reset and appointment ids start over.
        randomUUID(),
        now.toISOString(),
      );
    return Number(lastInsertRowid);
  });
  if (id === null) return { ok: false, reason: "slot_unavailable" };
  return { ok: true, appointment: getAppointment(db, id)! };
}

export function setPaymentIntentId(db: Db, appointmentId: number, paymentIntentId: string): void {
  db.prepare("UPDATE appointments SET stripe_payment_intent_id = ? WHERE id = ?").run(paymentIntentId, appointmentId);
}

/**
 * Called right before the card is confirmed. Extends the hold; if it had
 * expired, re-reserves a technician (keeping the current one when possible).
 */
export function refreshHold(
  db: Db,
  appointmentId: number,
  now: Date,
): { ok: true } | { ok: false; reason: "slot_unavailable" | "not_pending" | "date_passed" } {
  return transaction(db, () => {
    const appt = getAppointment(db, appointmentId);
    if (!appt || appt.status !== "pending_payment") return { ok: false, reason: "not_pending" } as const;
    if (!isBookableDate(appt.date, todayLocal(now))) return { ok: false, reason: "date_passed" } as const;
    const slot = { date: appt.date, slot: appt.slot, now, excludeAppointmentId: appt.id };
    let technicianId = appt.technicianId;
    if (technicianId === null || isTechnicianBusy(db, technicianId, slot)) {
      technicianId = findFreeTechnician(db, { ...slot, serviceId: appt.serviceId });
      if (technicianId === null) return { ok: false, reason: "slot_unavailable" } as const;
    }
    db.prepare("UPDATE appointments SET technician_id = ?, hold_expires_at = ? WHERE id = ?").run(
      technicianId,
      holdUntil(now),
      appt.id,
    );
    return { ok: true } as const;
  });
}

/**
 * Records a PaymentIntent's status on its appointment. Shared by the webhook
 * and the confirmation page, so it must be idempotent: success moves
 * pending_payment → confirmed exactly once, and nothing moves backwards.
 */
export function applyPaymentIntentStatus(
  db: Db,
  update: { appointmentId: number; paymentIntentId: string; status: string; lastPaymentError?: string | null },
  now: Date,
): Appointment {
  return transaction(db, () => {
    const appt = getAppointment(db, update.appointmentId);
    if (!appt) throw new Error(`Appointment ${update.appointmentId} not found`);
    // Ignore events for a PaymentIntent this appointment doesn't own, and any
    // stale update arriving after the payment already succeeded.
    if (appt.stripePaymentIntentId !== update.paymentIntentId || appt.paymentStatus === "succeeded") return appt;

    if (update.status === "succeeded" && appt.status === "pending_payment") {
      const doubleBooked =
        appt.technicianId !== null &&
        isTechnicianBusy(db, appt.technicianId, { date: appt.date, slot: appt.slot, now, excludeAppointmentId: appt.id });
      db.prepare(
        `UPDATE appointments SET status = 'confirmed', payment_status = 'succeeded', paid_at = ?,
           last_payment_error = NULL, needs_attention = ? WHERE id = ?`,
      ).run(now.toISOString(), doubleBooked ? 1 : 0, appt.id);
    } else {
      db.prepare("UPDATE appointments SET payment_status = ?, last_payment_error = COALESCE(?, last_payment_error) WHERE id = ?").run(
        update.status,
        update.lastPaymentError ?? null,
        appt.id,
      );
    }
    return getAppointment(db, appt.id)!;
  });
}

export type AssignFailure = "not_qualified" | "busy" | "inactive" | "not_found";

export function assignTechnician(
  db: Db,
  appointmentId: number,
  technicianId: number,
  now: Date,
): { ok: true } | { ok: false; reason: AssignFailure } {
  return transaction(db, () => {
    const appt = getAppointment(db, appointmentId);
    const tech = getTechnician(db, technicianId);
    if (!appt || !tech) return { ok: false, reason: "not_found" } as const;
    if (!tech.serviceIds.includes(appt.serviceId)) return { ok: false, reason: "not_qualified" } as const;
    if (!tech.active) return { ok: false, reason: "inactive" } as const;
    if (isTechnicianBusy(db, tech.id, { date: appt.date, slot: appt.slot, now, excludeAppointmentId: appt.id })) {
      return { ok: false, reason: "busy" } as const;
    }
    db.prepare("UPDATE appointments SET technician_id = ?, needs_attention = 0 WHERE id = ?").run(tech.id, appt.id);
    return { ok: true } as const;
  });
}

const ALLOWED_FROM: Record<"completed" | "cancelled", AppointmentStatus[]> = {
  completed: ["confirmed"],
  cancelled: ["pending_payment", "confirmed"],
};

/** Marks an appointment completed (only once paid) or cancelled (only while open). Returns false if not allowed. */
export function setAppointmentStatus(db: Db, id: number, status: "completed" | "cancelled"): boolean {
  const from = ALLOWED_FROM[status];
  const { changes } = db
    .prepare(`UPDATE appointments SET status = ? WHERE id = ? AND status IN (${from.map(() => "?").join(", ")})`)
    .run(status, id, ...from);
  return Number(changes) > 0;
}

/** A pending booking whose hold has lapsed: it no longer reserves its slot. */
export function isHoldExpired(appt: Appointment, now: Date): boolean {
  return appt.status === "pending_payment" && (appt.holdExpiresAt ?? "") <= now.toISOString();
}

/**
 * An expired hold that never reached payment. Bookings with a PaymentIntent
 * stay visible: the payment may have gone through without being recorded.
 */
export function isAbandoned(appt: Appointment, now: Date): boolean {
  return isHoldExpired(appt, now) && !appt.stripePaymentIntentId;
}

export function listAppointmentsForCustomer(db: Db, customerId: number): Appointment[] {
  return (db.prepare(`${SELECT} WHERE a.customer_id = ? ORDER BY a.date, a.slot`).all(customerId) as AppointmentRow[]).map(
    toAppointment,
  );
}

export function listAppointmentsForAdmin(
  db: Db,
  filters: { status?: AppointmentStatus; date?: string },
  now: Date,
): Appointment[] {
  const cutoff = new Date(now.getTime() - 24 * 60 * 60_000).toISOString();
  const rows = db
    .prepare(
      `${SELECT}
       WHERE (:status IS NULL OR a.status = :status)
         AND (:date IS NULL OR a.date = :date)
         AND NOT (a.status = 'pending_payment' AND a.hold_expires_at <= :cutoff AND a.stripe_payment_intent_id IS NULL)
       ORDER BY a.date, a.slot, a.id`,
    )
    .all({ status: filters.status ?? null, date: filters.date ?? null, cutoff }) as AppointmentRow[];
  return rows.map(toAppointment);
}
