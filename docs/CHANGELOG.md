# Changelog

## Phase 1 — Technical foundations
- New independent project structure: static site + Supabase, no framework or build step.
- Staff authentication: sign in, sign out, password reset, persistent sessions, invitation by email,
  protected portal. The prototype's account switcher is removed.
- Two access roles (management, mechanic) enforced by row level security. Ranks are separate labels.
- Schema: employees, ranks, business settings, services (with durations), bays, opening hours,
  booking capacity, vacancies, website content, audit log. Constraints validate all values.
- Audit trail for changes to settings, services, bays, ranks, employees, vacancies and content.
- Safeguards: accounts can only be linked by the server; the last management account cannot be
  removed; former employees lose access immediately.
- Management Settings connected to the database, autosaving, using the prototype layout.
- Employee directory, profiles, photo upload (private bucket), account invitations.
- Brand images moved out of the source into `assets/brand/`; replaceable via uploads.
- Responsive desktop, tablet (icon rail) and mobile (tab bar) layouts kept.
- Tests: 9 database security tests, 6 unit tests, optional visual smoke test.

### Deliberate differences from the prototype
- Rank "management access / takes jobs" toggles are gone: access is now the separate access role.
- Settings that were prototype defaults (hours, rate, capacity, services, bays, ranks) start empty
  and are filled in by management; demo values live in `supabase/demo/`.
- Opening hours are one daily range, as in the prototype (no per-day hours yet).
