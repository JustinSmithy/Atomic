# Setup and deployment

You need: a new GitHub repository, a new Supabase project, and the Supabase CLI
(`npm i -g supabase` or see supabase.com/docs/guides/cli). Nothing here touches the original platform.

## 1. Supabase project
1. Create a new project (any name, e.g. `atomic-garage-2`). Save the database password.
2. **Authentication → Providers → Email**: keep enabled. Turn **off** "Allow new users to sign up"
   (Authentication → Sign In / Providers → User Signups). Staff are invited, never self-registered.
3. **Authentication → URL Configuration**: set *Site URL* to your Pages address
   (`https://<user>.github.io/<repo>`) and add `https://<user>.github.io/<repo>/staff/reset.html`
   to *Redirect URLs*.
4. **Project Settings → API**: note the Project URL and the `anon` public key.

## 2. Database
Option A (CLI): `supabase link --project-ref <ref>` then `supabase db push`.
Option B (dashboard): open **SQL Editor** and run `supabase/migrations/0001_foundation.sql`, then `0002_security.sql`.

Both are required, in that order. They create tables, constraints, row level security, the audit
trail and the storage buckets (`brand` public, `employee-photos` private). They add no people,
money or activity.

## 3. First management account
1. Authentication → Users → **Add user** → email + password, tick *Auto Confirm User*.
2. Edit `supabase/bootstrap_first_admin.sql` (character name and that email) and run it in the SQL editor.
   It refuses to run if any employee already exists.
3. Everyone after that is created inside the portal (Employees → Add employee → Send invitation).

## 4. Invitation function
```
supabase functions deploy invite-employee
supabase secrets set SITE_URL=https://<user>.github.io/<repo>
```
`SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are provided to functions
automatically. The service-role key lives only there, never in the website. Optionally also set
`SITE_ORIGIN` to your Pages origin to restrict browser calls.

## 5. Connect the website
Edit `js/config.js`: paste the Project URL and the **anon** key. Both are public by design (the key may be a legacy anon key or a newer sb_publishable_ key).
**Never** paste the service_role key anywhere in this repository.

## 6. GitHub Pages
1. Push to the `main` branch of the new repository.
2. Settings → Pages → *Source: GitHub Actions*. The included workflow runs the tests and publishes.
3. Sign in at `/staff/login.html`.

Local preview: `npm run serve`, then open http://localhost:8080 (add `http://localhost:8080/staff/reset.html`
to the Supabase redirect URLs while testing).

## Environments and demo data
`supabase/demo/demo_data.sql` holds fictional demonstration data. Run it only on a separate
development project, never on production.

## Replacing photos and logos
Signed in as management: Management → Settings → Website content → **Replace**. Files go to the
public `brand` storage bucket and the site switches to them. "Use built-in" returns to the files in
`assets/brand/`. To change the built-in defaults, replace the files in `assets/brand/` (same names).

## Testing
`npm test` runs the real migrations in an in-memory Postgres (PGlite) and checks row level security
for anonymous visitors, mechanics and management, plus validation rules. `python3 tests/ui/smoke.py`
is an optional visual check with a fake database client (needs Playwright).
