import { isToday, isFuture, parseISO } from "date-fns";

export const isUpcomingAppointment = (appointment: { visit_date: string | null; status: string }, now = new Date()) => {
  if (!appointment.visit_date || ["done", "cancelled", "canceled"].includes(appointment.status)) return false;
  const date = parseISO(appointment.visit_date);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return date >= today;
};