import { beforeEach, describe, expect, it, vi } from "vitest";
import { storeConsent, clearStoredConsent, DEFAULT_CONSENT } from "@/lib/legal";
import { hasAnalyticsConsent, trackPageView, resetAnalyticsSession } from "@/lib/analytics";

const { insert } = vi.hoisted(() => ({ insert: vi.fn().mockResolvedValue({ error: null }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));

describe("mesure d’audience et consentement", () => {
  beforeEach(() => { localStorage.clear(); sessionStorage.clear(); vi.clearAllMocks(); });
  it("ne collecte rien sans consentement", async () => {
    await trackPageView("/home");
    expect(insert).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);
  });
  it("collecte uniquement après acceptation et masque les paramètres personnels", async () => {
    storeConsent({ necessary: true, analytics: true, functional: false });
    await trackPageView("/home?email=private@example.com#token");
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ event: "page_view", path: "/home", properties: {} }));
    expect(insert.mock.calls[0][0]).not.toHaveProperty("user_id");
  });
  it("arrête immédiatement la collecte après refus", async () => {
    storeConsent({ necessary: true, analytics: true, functional: false });
    await trackPageView("/home");
    storeConsent(DEFAULT_CONSENT);
    resetAnalyticsSession();
    await trackPageView("/profile");
    expect(insert).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem("bb_analytics_session")).toBeNull();
  });
  it("refuse les consentements périmés et invalides", () => {
    localStorage.setItem("cookieConsent_v1", JSON.stringify({ version: "old", consent: { analytics: true } }));
    expect(hasAnalyticsConsent()).toBe(false);
  });
  it("signale le retrait des préférences", () => {
    const listener = vi.fn();
    window.addEventListener("bb:consent-changed", listener);
    clearStoredConsent();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("bb:consent-changed", listener);
  });
});