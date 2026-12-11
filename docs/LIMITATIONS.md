# Status and known limitations

## Working now (real backend)
Staff sign-in, sign-out, password reset, session persistence, invitations, role-based access,
employee directory and profiles with photos, all Management Settings, public Home/Services/Careers
pages reading live data, brand image replacement, audit trail, "Recent changes" view.

## Still prototype only (not built; shown as "Phase N" placeholders)
- Phase 2: public booking, My Requests tracking, Bookings, Calendar, scheduling.
- Phase 3: Workshop worksheets, approvals, stock, invoices and PDFs, Inventory, parts store.
- Phase 4: Attendance, training and handbook, ID card download, recruitment applications and interviews.
- Phase 5: Finances. Gallery.
Nothing in the live app uses sample data. Public Book Now, Parts Store, Gallery and My Requests
link to a "coming soon" page.

## Known limitations
- Not yet run against a live Supabase project (none exists yet). Database behaviour is verified on a
  real Postgres engine with a stand-in for Supabase's auth/storage schemas; the sign-in, reset,
  invitation and storage flows need a first pass once the project is connected.
- The browser loads supabase-js from jsDelivr (pinned). Vendor it into `js/vendor/` if you prefer.
- Mechanics see only their own record; there is no colleague directory for them.
- Invitation emails use Supabase's built-in mailer (rate-limited); configure custom SMTP for volume.
- Opening hours are a single daily range; capacity is a number for later phases to enforce.
- Removing a service or vacancy deletes it (recorded in the audit log, not recoverable in the UI).
