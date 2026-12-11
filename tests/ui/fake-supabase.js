// UI SMOKE-TEST STAND-IN for js/core/supabase.js. An in-memory fake of the few supabase-js
// calls the app makes, so layouts and flows can be looked at without a real project.
// It does NOT enforce security: the real rules are tested in tests/db against Postgres.
const uid = () => crypto.randomUUID();
const WHO = new URLSearchParams(location.search).get('as') || localStorage.getItem('fake-as') || '';
const ranks = [{ id: 'r1', name: 'Mechanic', sort_order: 1 }, { id: 'r2', name: 'Owner', sort_order: 2 }];
const db = {
  business_settings: [{ id: true, business_name: 'Atomic Garage', address: null, phone: '555-0100', email: null, discord: null, open_time: '09:00:00', close_time: '18:00:00', labour_rate: 400, booking_capacity: null, invoice_note: null }],
  employee_ranks: ranks,
  employees: [
    { id: 'e1', employee_no: 'AG-0001', user_id: 'u1', character_name: 'Chalky Test', email: 'c@x.test', rank_id: 'r2', start_date: '2026-01-02', status: 'active', access_role: 'management', photo_path: null },
    { id: 'e2', employee_no: 'AG-0002', user_id: 'u2', character_name: 'Jay Morales', email: 'j@x.test', rank_id: 'r1', start_date: '2026-02-03', status: 'active', access_role: 'mechanic', photo_path: null },
    { id: 'e3', employee_no: 'AG-0003', user_id: null, character_name: 'New Person', email: null, rank_id: null, start_date: null, status: 'active', access_role: 'mechanic', photo_path: null },
  ],
  services: [{ id: 's1', name: 'Full service', category: 'Servicing', price: 1200, duration_minutes: 120, is_active: true, sort_order: 1 }, { id: 's2', name: 'Engine repair', category: 'Repairs', price: 3500, duration_minutes: 240, is_active: true, sort_order: 2 }],
  bays: [{ id: 'b1', name: 'Bay 1', sort_order: 1 }], vacancies: [{ id: 'v1', title: 'Mechanic', description: 'Servicing and repairs.', employment_type: 'Full time', is_open: true, sort_order: 1 }],
  website_content: [], audit_log: [{ id: 1, occurred_at: new Date().toISOString(), actor_name: 'Chalky Test', action: 'update', table_name: 'services', new_data: { name: 'Full service' }, old_data: null }],
};
const SESSION = WHO ? { user: { id: WHO === 'jay' ? 'u2' : 'u1' } } : null;
class Q {
  constructor(t) { this.t = t; this.f = []; this.op = 'select'; this.ord = []; this.sel = '*'; }
  select(c = '*') { this.sel = c; if (this.op === 'select') this.op = 'select'; return this; }
  eq(k, v) { this.f.push([k, v]); return this; } order(k, o = {}) { this.ord.push([k, o.ascending !== false]); return this; } limit(n) { this.lim = n; return this; }
  insert(r) { this.op = 'insert'; this.p = r; return this; } update(r) { this.op = 'update'; this.p = r; return this; }
  upsert(r) { this.op = 'upsert'; this.p = r; return this; } delete() { this.op = 'delete'; return this; }
  single() { this.one = 'single'; return this; } maybeSingle() { this.one = 'maybe'; return this; }
  then(res, rej) { return Promise.resolve(this.run()).then(res, rej); }
  join(r) {
    const m = this.sel.match(/(\w+):(\w+)\(/); if (!m) return r;
    const [, alias, tbl] = m; const fk = tbl === 'employee_ranks' ? 'rank_id' : null;
    return { ...r, [alias]: fk ? db[tbl].find((x) => x.id === r[fk]) ?? null : null };
  }
  run() {
    const rows = db[this.t]; const match = (r) => this.f.every(([k, v]) => r[k] === v);
    let out;
    if (this.op === 'insert') { const r = { id: uid(), sort_order: 0, is_active: true, is_open: true, status: 'active', access_role: 'mechanic', ...this.p }; if (this.t === 'employees') r.employee_no = 'AG-' + String(rows.length + 1).padStart(4, '0'); rows.push(r); out = [r]; }
    else if (this.op === 'update') { out = rows.filter(match); out.forEach((r) => Object.assign(r, this.p)); }
    else if (this.op === 'upsert') { let r = rows.find((x) => x.key === this.p.key); r ? Object.assign(r, this.p) : rows.push(r = { ...this.p }); out = [r]; }
    else if (this.op === 'delete') { out = rows.filter(match); out.forEach((r) => rows.splice(rows.indexOf(r), 1)); return { data: null, error: null }; }
    else { out = rows.filter(match); this.ord.forEach(([k, asc]) => out.sort((a, b) => (a[k] > b[k] ? 1 : -1) * (asc ? 1 : -1))); if (this.lim) out = out.slice(0, this.lim); }
    out = out.map((r) => this.join(r));
    if (this.one) return { data: out[0] ?? null, error: this.one === 'single' && !out[0] ? { message: 'no rows' } : null };
    return { data: out, error: null };
  }
}
export const isConfigured = () => true;
export const unwrap = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
export const friendly = (e) => e.message;
export const supabase = {
  from: (t) => new Q(t),
  auth: {
    getSession: async () => ({ data: { session: SESSION } }),
    onAuthStateChange: () => ({ data: { subscription: {} } }),
    signInWithPassword: async ({ email }) => { localStorage.setItem('fake-as', email.startsWith('jay') ? 'jay' : 'boss'); return { error: null }; },
    signOut: async () => { localStorage.removeItem('fake-as'); return {}; },
    resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => ({ error: null }),
  },
  storage: { from: () => ({ upload: async () => ({ error: null }), createSignedUrl: async () => ({ data: null }) }) },
  functions: { invoke: async () => ({ data: { ok: true }, error: null }) },
};
