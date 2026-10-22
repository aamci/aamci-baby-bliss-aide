# Project conventions

- Cookie consent changes emit one shared event from the legal storage helpers; analytics subscribes to it to stop collection immediately.
- The reminders dashboard reuses the care-plan engine and reads notification history with the signed-in user's ID; RLS remains the access boundary.
- Child creation relies on the database creator-link trigger, not a second client membership insert, to avoid partial-success errors.
- Co-parent invitation claims use a service-role-only transactional RPC after the edge function verifies the recipient's confirmed identity.
- Integration tests explicitly skip when required credentials or network access are unavailable; a skipped test is not production evidence.