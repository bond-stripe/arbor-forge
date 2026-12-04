import { expect, test } from "vitest";
import type { Appointment } from "@/lib/appointments";
import { appointmentStatus, customerAppointmentList } from "@/lib/status";

const NOW = new Date("2026-12-04T12:00:00Z");
const base = { status: "confirmed", holdExpiresAt: null, date: "2026-12-07", slot: "10-12" } as unknown as Appointment;
const appt = (over: Partial<Appointment>) => ({ ...base, ...over }) as Appointment;

test("status labels", () => {
  expect(appointmentStatus(appt({ status: "confirmed" }), NOW)).toEqual({ label: "Confirmed", variant: "success" });
  expect(appointmentStatus(appt({ status: "completed" }), NOW)).toEqual({ label: "Completed", variant: "neutral" });
  expect(appointmentStatus(appt({ status: "cancelled" }), NOW)).toEqual({ label: "Cancelled", variant: "error" });
  expect(appointmentStatus(appt({ status: "pending_payment", holdExpiresAt: "2026-12-04T12:10:00.000Z" }), NOW)).toEqual({
    label: "Awaiting payment",
    variant: "warning",
  });
  expect(appointmentStatus(appt({ status: "pending_payment", holdExpiresAt: "2026-12-04T11:00:00.000Z" }), NOW)).toEqual({
    label: "Expired",
    variant: "neutral",
  });
});

test("customers see upcoming appointments first, then past ones, without abandoned holds", () => {
  const list = customerAppointmentList(
    [
      appt({ id: 1, date: "2026-11-20" }),
      appt({ id: 2, date: "2026-12-10" }),
      appt({ id: 3, date: "2026-12-07" }),
      appt({ id: 4, date: "2026-11-25" }),
      appt({ id: 5, date: "2026-12-08", status: "pending_payment", holdExpiresAt: "2026-12-04T11:00:00.000Z" }),
    ],
    NOW,
    "2026-12-04",
  );
  expect(list.map((a) => a.id)).toEqual([3, 2, 4, 1]);
});
