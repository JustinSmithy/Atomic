# Atomic Garage 2.0

Website and staff portal for the Atomic Garage workshop (GTA World, roleplay). A completely
separate project from the original Atomic Garage: own repository, own Supabase project.

**Phase 1 — Technical foundations.** Real staff sign-in, management/mechanic roles enforced in
the database, employee directory and profiles, and the Management Settings page.

- Plain HTML, CSS and JavaScript modules. No framework, no build step.
- Supabase (Postgres, Auth, Storage, one Edge Function).
- Hosted on GitHub Pages.

```
index.html services.html careers.html soon.html   public pages
staff/            login.html  reset.html  index.html (portal)
css/              tokens, base, public, staff
js/core/          supabase client, auth, dom helpers, formatting
js/data/          database access (settings, content, brand images, admin)
js/logic/         pure validation rules (unit tested)
js/public/        public page scripts       js/staff/   portal pages
assets/brand/     built-in photos and logos (replaceable, see below)
supabase/         migrations, Edge Function, bootstrap + demo SQL
tests/            database security tests, unit tests, optional visual smoke test
docs/             SETUP.md  CHANGELOG.md  LIMITATIONS.md
```

Start with [docs/SETUP.md](docs/SETUP.md). Run `npm install && npm test` for the tests.
