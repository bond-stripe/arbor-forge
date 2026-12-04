import { isAbandoned, type Appointment } from "@/lib/appointments";

export type StatusDisplay = { label: string; variant: "success" | "warning" | "error" | "neutral" };

export function appointmentStatus(appt: Appointment, now: Date): StatusDisplay {
  switch (appt.status) {
    case "confirmed":
      return { label: "Confirmed", variant: "success" };
    case "completed":
      return { label: "Completed", variant: "neutral" };
    case "cancelled":
      return { label: "Cancelled", variant: "error" };
    case "pending_payment":
      return isAbandoned(appt, now) ? { label: "Expired", variant: "neutral" } : { label: "Awaiting payment", variant: "warning" };
  }
}

/** Upcoming first (soonest first), then past (most recent first). Abandoned holds are hidden. */
export function customerAppointmentList(appts: Appointment[], now: Date, today: string): Appointment[] {
  const key = (a: Appointment) => `${a.date} ${a.slot}`;
  const visible = appts.filter((a) => !isAbandoned(a, now));
  const upcoming = visible.filter((a) => a.date >= today).sort((a, b) => key(a).localeCompare(key(b)));
  const past = visible.filter((a) => a.date < today).sort((a, b) => key(b).localeCompare(key(a)));
  return [...upcoming, ...past];
}
