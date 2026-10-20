import { describe, it, expect } from "vitest";
import { isUpcomingAppointment } from "@/lib/appointmentSchedule";

describe("prochains rendez-vous", () => {
  const now = new Date("2026-10-20T12:00:00");
  it("inclut les rendez-vous du jour", () => {
    expect(isUpcomingAppointment({ visit_date: "2026-10-20", status: "confirmed" }, now)).toBe(true);
    expect(isUpcomingAppointment({ visit_date: "2026-10-19", status: "confirmed" }, now)).toBe(false);
  });
  it("exclut les rendez-vous annulés ou faits", () => {
    expect(isUpcomingAppointment({ visit_date: "2026-10-21", status: "cancelled" }, now)).toBe(false);
    expect(isUpcomingAppointment({ visit_date: "2026-10-21", status: "done" }, now)).toBe(false);
  });
});