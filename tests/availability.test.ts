import { expect, test } from "vitest";
import { createPendingAppointment } from "@/lib/appointments";
import { findFreeTechnician, getAvailability } from "@/lib/availability";
import { setTechnicianActive } from "@/lib/technicians";
import { MONDAY, minutesAfter, NOW, SATURDAY, seededDb, SERVICE } from "./helpers";

const booking = (customerId: number, serviceId: number, date = MONDAY, slot = "10-12") => ({
  customerId, serviceId, date, slot, address: "1 Cedar Lane", notes: "",
});

test("availability lists only the slots for that day", async () => {
  const { db } = await seededDb();
  expect(getAvailability(db, SERVICE.trimming, SATURDAY, NOW).map((a) => a.slot)).toEqual(["10-12", "12-14", "14-16"]);
  expect(getAvailability(db, SERVICE.trimming, MONDAY, NOW).every((a) => a.available)).toBe(true);
});

test("a held slot blocks the only qualified technician until the hold expires", async () => {
  const { db, customerId, otherCustomerId } = await seededDb();
  expect(createPendingAppointment(db, booking(customerId, SERVICE.consultation), NOW).ok).toBe(true);
  expect(createPendingAppointment(db, booking(otherCustomerId, SERVICE.consultation), minutesAfter(NOW, 5))).toEqual({
    ok: false,
    reason: "slot_unavailable",
  });
  const later = minutesAfter(NOW, 31);
  expect(getAvailability(db, SERVICE.consultation, MONDAY, later).find((a) => a.slot === "10-12")?.available).toBe(true);
  expect(createPendingAppointment(db, booking(otherCustomerId, SERVICE.consultation), later).ok).toBe(true);
});

test("technicians shared between services are counted once", async () => {
  const { db, customerId } = await seededDb();
  // Tree Trimming auto-assigns Maya (lowest id), the only consultation technician.
  const result = createPendingAppointment(db, booking(customerId, SERVICE.trimming), NOW);
  expect(result.ok && result.appointment.technicianId).toBe(1);
  expect(getAvailability(db, SERVICE.consultation, MONDAY, NOW).find((a) => a.slot === "10-12")?.available).toBe(false);
  expect(getAvailability(db, SERVICE.trimming, MONDAY, NOW).find((a) => a.slot === "10-12")?.available).toBe(true);
});

test("inactive technicians are never free", async () => {
  const { db } = await seededDb();
  setTechnicianActive(db, 1, false);
  expect(findFreeTechnician(db, { serviceId: SERVICE.consultation, date: MONDAY, slot: "10-12", now: NOW })).toBeNull();
});

test("cancelled appointments free their technician", async () => {
  const { db, customerId } = await seededDb();
  const result = createPendingAppointment(db, booking(customerId, SERVICE.consultation), NOW);
  if (!result.ok) throw new Error("expected ok");
  db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ?").run(result.appointment.id);
  expect(findFreeTechnician(db, { serviceId: SERVICE.consultation, date: MONDAY, slot: "10-12", now: NOW })).toBe(1);
});
