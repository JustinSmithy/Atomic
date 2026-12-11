import test from 'node:test';
import assert from 'node:assert/strict';
import { freshDb, as, expectFail } from './harness.mjs';

const BOSS = '11111111-1111-1111-1111-111111111111';
const MECH = '22222222-2222-2222-2222-222222222222';
const MECH2 = '33333333-3333-3333-3333-333333333333';

async function setup() {
  const db = await freshDb();
  await db.exec(`insert into auth.users (id, email) values
    ('${BOSS}','boss@x.test'),('${MECH}','m1@x.test'),('${MECH2}','m2@x.test');`);
  // The invitation service (server) links accounts to employee records.
  await as(db, 'server', `insert into public.employees (character_name, user_id, access_role) values
    ('Boss', '${BOSS}', 'management'), ('Mech One', '${MECH}', 'mechanic'), ('Mech Two', '${MECH2}', 'mechanic')`);
  await as(db, BOSS, `insert into public.services (name, price, duration_minutes, is_active) values
    ('Full service', 1200, 120, true), ('Hidden', 10, 30, false)`);
  await as(db, BOSS, `insert into public.vacancies (title, is_open) values ('Mechanic', true), ('Closed role', false)`);
  return db;
}

test('anonymous visitors see only public business info, active services and open vacancies', async () => {
  const db = await setup();
  const ok = await as(db, 'anon', 'select business_name, phone, open_time from public.business_settings');
  assert.equal(ok.rows.length, 1);
  await expectFail(as(db, 'anon', 'select labour_rate from public.business_settings'), /permission denied/);
  await expectFail(as(db, 'anon', 'select * from public.employees'), /permission denied/);
  await expectFail(as(db, 'anon', 'select * from public.audit_log'), /permission denied/);
  await expectFail(as(db, 'anon', 'select * from public.bays'), /permission denied/);
  assert.deepEqual((await as(db, 'anon', 'select name from public.services')).rows.map(r => r.name), ['Full service']);
  assert.deepEqual((await as(db, 'anon', 'select title from public.vacancies')).rows.map(r => r.title), ['Mechanic']);
  await expectFail(as(db, 'anon', `insert into public.services (name, price, duration_minutes) values ('x',1,30)`), /permission denied/);
});

test('a mechanic sees only their own employee record and cannot change business data', async () => {
  const db = await setup();
  const own = await as(db, MECH, 'select character_name from public.employees');
  assert.deepEqual(own.rows.map(r => r.character_name), ['Mech One']);
  const upd = await as(db, MECH, `update public.business_settings set business_name = 'Hacked' returning 1`);
  assert.equal(upd.rows.length, 0);
  await expectFail(as(db, MECH, `insert into public.services (name, price, duration_minutes) values ('x',1,30)`), /row-level security/);
  await expectFail(as(db, MECH, `insert into public.employee_ranks (name) values ('Boss')`), /row-level security/);
  const self = await as(db, MECH, `update public.employees set access_role = 'management' where user_id = '${MECH}' returning 1`);
  assert.equal(self.rows.length, 0, 'mechanics cannot promote themselves');
  assert.equal((await as(db, MECH, 'select * from public.audit_log')).rows.length, 0);
  assert.equal((await as(db, MECH, 'select * from public.bays')).rows.length, 0);
  assert.equal((await as(db, MECH, 'select labour_rate from public.business_settings')).rows.length, 1); // staff may read settings
});

test('management can administer and every change is audited', async () => {
  const db = await setup();
  await as(db, BOSS, `update public.business_settings set business_name='Atomic Garage', phone='555-0100', open_time='09:00', close_time='18:00', labour_rate=400, booking_capacity=12`);
  await as(db, BOSS, `insert into public.bays (name) values ('Bay 1'), ('Bay 2')`);
  await as(db, BOSS, `insert into public.employee_ranks (name, sort_order) values ('Mechanic', 1)`);
  const log = await as(db, BOSS, `select table_name, action, actor_name from public.audit_log order by id`);
  const tables = log.rows.map(r => r.table_name);
  assert.ok(tables.includes('business_settings') && tables.includes('bays') && tables.includes('employee_ranks'));
  assert.ok(log.rows.every(r => r.actor_name === 'Boss' || r.actor_name === null));
  await expectFail(as(db, BOSS, 'delete from public.audit_log'), /permission denied/);
  await expectFail(as(db, BOSS, `insert into public.audit_log (action, table_name) values ('x','y')`), /permission denied/);
});

test('database validation rejects bad values', async () => {
  const db = await setup();
  await expectFail(as(db, BOSS, `update public.business_settings set open_time='18:00', close_time='09:00'`), /hours_in_order/);
  await expectFail(as(db, BOSS, `update public.business_settings set open_time='09:00'`), /hours_both_or_neither/);
  await expectFail(as(db, BOSS, `update public.business_settings set booking_capacity=0`), /check/);
  await expectFail(as(db, BOSS, `insert into public.services (name, price, duration_minutes) values ('Neg', -5, 30)`), /check/);
  await expectFail(as(db, BOSS, `insert into public.services (name, price, duration_minutes) values ('full SERVICE', 5, 30)`), /services_name_key/);
  await expectFail(as(db, BOSS, `insert into public.website_content (key, value) values ('made_up','x')`), /check/);
  await expectFail(as(db, BOSS, `insert into public.employees (character_name, email) values ('A','not-an-email')`), /check/);
});

test('employee IDs are unique and sequential; ranks stay separate from access roles', async () => {
  const db = await setup();
  await as(db, BOSS, `insert into public.employee_ranks (name) values ('Trainee')`);
  const r = await as(db, BOSS, `insert into public.employees (character_name, rank_id, start_date)
    values ('New Hire', (select id from public.employee_ranks limit 1), '2026-12-01') returning employee_no, access_role`);
  assert.match(r.rows[0].employee_no, /^AG-\d{4}$/);
  assert.equal(r.rows[0].access_role, 'mechanic', 'a rank never grants management access');
  await expectFail(as(db, BOSS, `delete from public.employee_ranks`), /foreign key|violates/);
});

test('accounts cannot be linked or renumbered from the browser, and the last manager cannot be removed', async () => {
  const db = await setup();
  await expectFail(as(db, BOSS, `update public.employees set user_id = '${MECH2}' where character_name = 'Boss'`), /Account link/);
  await expectFail(as(db, BOSS, `update public.employees set employee_no = 'AG-9999' where character_name = 'Boss'`), /cannot be edited/);
  await expectFail(as(db, BOSS, `insert into public.employees (character_name, user_id) values ('Sneaky','${MECH2}')`), /invitation service/);
  await expectFail(as(db, BOSS, `update public.employees set access_role='mechanic' where user_id='${BOSS}'`), /one active management/);
  await expectFail(as(db, BOSS, `update public.employees set status='former' where user_id='${BOSS}'`), /one active management/);
  // with a second manager the first can step down
  await as(db, BOSS, `update public.employees set access_role='management' where user_id='${MECH}'`);
  const ok = await as(db, BOSS, `update public.employees set access_role='mechanic' where user_id='${BOSS}' returning 1`);
  assert.equal(ok.rows.length, 1);
});

test('former employees lose access immediately', async () => {
  const db = await setup();
  await as(db, BOSS, `update public.employees set status='former' where user_id='${MECH}'`);
  assert.equal((await as(db, MECH, 'select * from public.employees')).rows.length, 0);
  assert.equal((await as(db, MECH, 'select * from public.business_settings')).rows.length, 0);
});

test('storage: brand files are management-only to change; employee photos are private', async () => {
  const db = await setup();
  const emp = (await as(db, BOSS, `select id from public.employees where user_id='${MECH}'`)).rows[0].id;
  const other = (await as(db, BOSS, `select id from public.employees where user_id='${MECH2}'`)).rows[0].id;
  await as(db, BOSS, `insert into storage.objects (bucket_id, name) values ('brand','hero.jpg'), ('employee-photos','${emp}/photo.jpg'), ('employee-photos','${other}/photo.jpg')`);
  await expectFail(as(db, MECH, `insert into storage.objects (bucket_id, name) values ('brand','evil.jpg')`), /row-level security/);
  const mine = await as(db, MECH, `select name from storage.objects where bucket_id='employee-photos'`);
  assert.deepEqual(mine.rows.map(r => r.name), [`${emp}/photo.jpg`]);
  assert.equal((await as(db, 'anon', `select 1 from public.website_content`)).rows.length, 3);
  assert.equal((await as(db, BOSS, `select name from storage.objects where bucket_id='employee-photos'`)).rows.length, 2);
});

test('bootstrap script creates the first manager once and only once', async () => {
  const { readFileSync } = await import('node:fs');
  const db = await freshDb();
  await db.exec(`insert into auth.users (id, email) values ('${BOSS}','owner@x.test')`);
  const sql = readFileSync(new URL('../../supabase/bootstrap_first_admin.sql', import.meta.url), 'utf8')
    .replace('REPLACE WITH CHARACTER NAME', 'Owner Person').replace('REPLACE-WITH-EMAIL@example.com', 'owner@x.test');
  await db.exec(sql);
  await db.exec(sql);
  const r = await db.query(`select character_name, access_role, employee_no from public.employees`);
  assert.equal(r.rows.length, 1);
  assert.deepEqual([r.rows[0].access_role, r.rows[0].employee_no], ['management', 'AG-0001']);
});
