import { slotsForDate, type SlotId } from "@/lib/calendar";
import type { Db } from "@/lib/db";

// An appointment occupies its technician while it is confirmed or completed,
// or while it is awaiting payment and its hold hasn't expired.
const OCCUPYING = `(a.status IN ('confirmed', 'completed') OR (a.status = 'pending_payment' AND a.hold_expires_at > :now))`;

export type SlotQuery = { date: string; slot: string; now: Date; excludeAppointmentId?: number };

export function isTechnicianBusy(db: Db, technicianId: number, { date, slot, now, excludeAppointmentId }: SlotQuery): boolean {
  return Boolean(
    db
      .prepare(
        `SELECT 1 FROM appointments a
         WHERE a.technician_id = :tech AND a.date = :date AND a.slot = :slot AND a.id != :exclude AND ${OCCUPYING}`,
      )
      .get({ tech: technicianId, date, slot, exclude: excludeAppointmentId ?? -1, now: now.toISOString() }),
  );
}

/** The lowest-id active technician qualified for the service and free in the slot, or null. */
export function findFreeTechnician(db: Db, query: SlotQuery & { serviceId: number }): number | null {
  const row = db
    .prepare(
      `SELECT t.id FROM technicians t
       JOIN technician_services ts ON ts.technician_id = t.id
       WHERE ts.service_id = :service AND t.active = 1
         AND NOT EXISTS (
           SELECT 1 FROM appointments a
           WHERE a.technician_id = t.id AND a.date = :date AND a.slot = :slot AND a.id != :exclude AND ${OCCUPYING}
         )
       ORDER BY t.id LIMIT 1`,
    )
    .get({
      service: query.serviceId,
      date: query.date,
      slot: query.slot,
      exclude: query.excludeAppointmentId ?? -1,
      now: query.now.toISOString(),
    }) as { id: number } | undefined;
  return row?.id ?? null;
}

export function getAvailability(db: Db, serviceId: number, date: string, now: Date): { slot: SlotId; available: boolean }[] {
  return slotsForDate(date).map((slot) => ({ slot, available: findFreeTechnician(db, { serviceId, date, slot, now }) !== null }));
}
