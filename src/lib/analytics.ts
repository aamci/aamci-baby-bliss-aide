/**
 * Mesure d'audience respectueuse du RGPD.
 *
 * Principes :
 * - Aucune collecte tant que le consentement « Mesure d'audience » n'est pas donné.
 * - Aucun tiers : les événements sont stockés en first-party (Supabase, hébergement UE/HDS).
 * - Aucune donnée personnelle : pas d'user_id, pas d'IP, pas d'empreinte navigateur.
 * - Identifiant de session pseudonyme, aléatoire, conservé uniquement en sessionStorage
 *   (il disparaît à la fermeture de l'onglet) et régénéré au retrait du consentement.
 */
import { supabase } from "@/integrations/supabase/client";
import { getStoredConsent, CONSENT_CHANGED_EVENT } from "@/lib/legal";

const SESSION_KEY = "bb_analytics_session";
export { CONSENT_CHANGED_EVENT };

export const hasAnalyticsConsent = () => getStoredConsent()?.consent.analytics === true;

/** Identifiant de session anonyme, non rattachable à un compte. */
const getSessionId = () => {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
};

export const resetAnalyticsSession = () => {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* stockage indisponible : rien à nettoyer */
  }
};

/** Supprime tout identifiant d'URL susceptible d'être personnel (token, email…). */
const sanitizePath = (path: string) => {
  const clean = path.split("?")[0].split("#")[0];
  if (clean.startsWith("/article/")) return "/article/:slug";
  const known = ["/", "/home", "/onboarding", "/login", "/signup", "/reset-password", "/dashboard", "/tracking", "/contents", "/profile", "/assistant", "/reminders", "/notifications", "/notification-settings", "/appointments", "/my-appointments", "/calendar", "/news", "/documents", "/child-profile", "/coparenting", "/coparenting/accept", "/messages", "/saved-contents", "/teleconsultation", "/document-audit", "/legal/cgu", "/legal/mentions-legales", "/legal/confidentialite", "/legal/rgpd"];
  return known.includes(clean) ? clean : "/other";
};

export const trackEvent = async (
  event: string,
  properties: Record<string, string | number | boolean> = {},
  path: string = typeof window !== "undefined" ? window.location.pathname : ""
) => {
  if (!hasAnalyticsConsent()) return;
  try {
    const { error } = await supabase.from("analytics_events").insert({
      session_id: getSessionId(),
      event,
      path: sanitizePath(path),
      properties,
    });
    if (error) throw error;
  } catch (e) {
    // La mesure d'audience ne doit jamais bloquer l'usage de l'application.
    console.warn("analytics event dropped", e);
  }
};

export const trackPageView = (path: string) => trackEvent("page_view", {}, path);

export const notifyConsentChanged = () => {
  if (!hasAnalyticsConsent()) resetAnalyticsSession();
  window.dispatchEvent(new Event(CONSENT_CHANGED_EVENT));
};
