// Runs the real migrations in an in-memory Postgres (PGlite) with a minimal stand-in
// for Supabase's auth and storage schemas, so row level security can be tested for real.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../supabase');

const STUBS = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid);
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
alter table storage.objects enable row level security;
grant usage on schema public, auth, storage to anon, authenticated, service_role;
grant select, insert, update, delete on storage.objects to authenticated;
`;

export async function freshDb() {
  const db = new PGlite();
  await db.exec(STUBS);
  for (const f of readdirSync(path.join(root, 'migrations')).sort()) {
    await db.exec(readFileSync(path.join(root, 'migrations', f), 'utf8'));
  }
  // Supabase gives service_role full access by default; mirror that for the stand-in.
  await db.exec('grant all on all tables in schema public to service_role; grant all on all sequences in schema public to service_role;');
  return db;
}

// Run a statement as a given role / user, the way PostgREST does.
export async function as(db, who, sql, params = []) {
  const role = who === 'anon' ? 'anon' : who === 'server' ? 'service_role' : 'authenticated';
  const sub = who === 'anon' || who === 'server' ? '' : who;
  await db.exec(`select set_config('request.jwt.claim.sub', '${sub}', false); set role ${role};`);
  try { return await db.query(sql, params); }
  finally { await db.exec('reset role;'); }
}

export async function expectFail(promise, pattern) {
  try { await promise; } catch (e) { if (!pattern || pattern.test(e.message)) return e.message; throw e; }
  throw new Error('expected the statement to fail');
}
