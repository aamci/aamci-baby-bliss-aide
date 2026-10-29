ALTER POLICY "Anyone can record an anonymous analytics event" ON public.analytics_events WITH CHECK (
 event = 'page_view' AND properties = '{}'::jsonb
 AND session_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 AND path = ANY(ARRAY['/','/home','/onboarding','/login','/signup','/reset-password','/dashboard','/tracking','/contents','/profile','/assistant','/reminders','/notifications','/notification-settings','/appointments','/my-appointments','/calendar','/news','/documents','/child-profile','/coparenting','/coparenting/accept','/messages','/saved-contents','/teleconsultation','/document-audit','/legal/cgu','/legal/mentions-legales','/legal/confidentialite','/legal/rgpd','/article/:slug','/other'])
);