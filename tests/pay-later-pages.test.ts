import { expect, test } from "vitest";
import type { Appointment } from "@/lib/appointments";
import { appointmentRows } from "@/lib/status";

const base = {
  id: 1, status: "booked", date: "2026-12-03", slot: "10-12", serviceName: "Tree Trimming", technicianName: "Maya Okafor",
  amountCents: 35000, paidAt: null, paymentStatus: null,
} as unknown as Appointment;
const appt = (over: Partial<Appointment>) => ({ ...base, ...over }) as Appointment;

test("every booked appointment can be paid, even after its date", () => {
  const [row] = appointmentRows([appt({ id: 7, date: "2026-12-03" })]);
  expect(row).toMatchObject({ id: 7, status: { label: "Booked · Unpaid" }, payHref: "/book/7/pay", total: "$350.00" });
});

test("paid and cancelled appointments have no pay link", () => {
  const rows = appointmentRows([appt({ id: 1, status: "confirmed" }), appt({ id: 2, status: "cancelled" })]);
  expect(rows.map((r) => r.payHref)).toEqual([null, null]);
});
