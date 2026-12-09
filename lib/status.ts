import type { Appointment } from "@/lib/appointments";

export type StatusDisplay = { label: string; variant: "success" | "warning" | "error" | "neutral" };

export function appointmentStatus(appt: Appointment): StatusDisplay {
  switch (appt.status) {
    case "booked":
      return { label: "Booked · Unpaid", variant: "warning" };
    case "confirmed":
      return { label: "Paid", variant: "success" };
    case "completed":
      return { label: "Completed", variant: "neutral" };
    case "cancelled":
      return { label: "Cancelled", variant: "error" };
  }
}

/** Upcoming first (soonest first), then past (most recent first). */
export function customerAppointmentList(appts: Appointment[], today: string): Appointment[] {
  const key = (a: Appointment) => `${a.date} ${a.slot}`;
  const upcoming = appts.filter((a) => a.date >= today).sort((a, b) => key(a).localeCompare(key(b)));
  const past = appts.filter((a) => a.date < today).sort((a, b) => key(b).localeCompare(key(a)));
  return [...upcoming, ...past];
}

export type ConfirmationState = "paid" | "booked" | "processing" | "cancelled";

/** What the confirmation page should tell the customer. "Paid" only when a payment was recorded. */
export function confirmationState(appt: Appointment): ConfirmationState {
  if ((appt.status === "confirmed" || appt.status === "completed") && appt.paidAt) return "paid";
  if (appt.status === "cancelled") return "cancelled";
  if (appt.paymentStatus === "processing") return "processing";
  return "booked";
}
