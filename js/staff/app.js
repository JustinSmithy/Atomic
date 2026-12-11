import { html, mount, $, $$, icon, ICONS, raw, toast } from '../core/dom.js';
import { isConfigured, supabase } from '../core/supabase.js';
import { currentEmployee, isManagement, signOut } from '../core/auth.js';
import { loadContent } from '../data/content.js';
import { imageUrl } from '../data/brand.js';
import { photoUrl } from '../data/admin.js';
import { avatar, closeDrawer } from './ui.js';
import { ROLE_LABEL } from '../core/format.js';
import * as overview from './overview.js';
import * as employees from './employees.js';
import * as management from './management.js';
import * as planned from './planned.js';

const app = $('#app');

// What each role can open. Pages marked with a phase are placeholders in Phase 1.
const ALL = {
  overview: ['Overview', ICONS.overview, overview],
  bookings: ['Bookings', ICONS.bookings, planned.page('Bookings', 2, 'Booking requests, approvals and assigning mechanics.')],
  calendar: ['Calendar', ICONS.calendar, planned.page('Calendar', 2, 'Day, week and month schedule across the workshop bays.')],
  workshop: ['Workshop', ICONS.workshop, planned.page('Workshop', 3, 'Assigned jobs, mechanic worksheets, approvals and invoices.')],
  inventory: ['Inventory', ICONS.inventory, planned.page('Inventory', 3, 'Parts stock and parts orders.')],
  employees: ['Employees', ICONS.employees, employees],
  profile: ['My profile', ICONS.profile, employees],
  handbook: ['Handbook', ICONS.handbook, planned.page('Handbook', 4, 'Handbook, training and attendance.')],
  management: ['Management', ICONS.management, management],
};
const NAV = {
  management: ['overview', 'bookings', 'calendar', 'workshop', 'inventory', 'employees', 'handbook', 'management'],
  mechanic: ['overview', 'calendar', 'workshop', 'profile', 'handbook'],
};

const ctx = { me: null, content: {}, photo: null, go: (r) => { location.hash = '#/' + r; } };

function route() {
  const [name = 'overview', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const allowed = NAV[ctx.me.access_role];
  return { name: allowed.includes(name) ? name : 'overview', arg };
}

function frame(current, contentHtml) {
  const items = NAV[ctx.me.access_role];
  const link = (k) => html`<a href="#/${k}" ${k === current ? raw('aria-current="page"') : ''} aria-label="${ALL[k][0]}" title="${ALL[k][0]}">${icon(ALL[k][1])}<span>${ALL[k][0]}</span></a>`;
  const tabs = items.slice(0, 3), more = items.slice(3);
  mount(app, html`<div class="portal">
    <aside class="side"><div class="brand"><img src="${imageUrl(ctx.content, 'logo_staff', '../')}" alt="Atomic Garage"><small>STAFF PORTAL</small></div>
      <nav class="nav" aria-label="Main">${items.map(link)}</nav>
      <div class="foot"><a class="bl" href="../index.html">← View public site</a></div></aside>
    <div class="main">
      <div class="topbar"><button class="me-btn" id="me-btn" aria-haspopup="true" aria-expanded="false">${avatar(ctx.me.character_name, ctx.photo)}<span class="me-name">${ctx.me.character_name.split(' ')[0]}</span></button>
        <div class="pan" id="me-pan" hidden><p>${ctx.me.character_name} · ${ctx.me.rank?.name ?? ROLE_LABEL[ctx.me.access_role]}</p>
          <a href="../index.html">View public site</a><button id="out">Sign out</button></div></div>
      <div id="view">${contentHtml}</div>
    </div>
    <nav class="tabbar" aria-label="Main">${tabs.map(link)}<button id="more-btn" aria-label="More">${icon(ICONS.more)}More</button></nav>
    <div id="more-sheet" hidden><div class="scrim" data-more></div><aside class="drawer" style="padding:16px"><nav class="nav">${more.map(link)}</nav></aside></div>
  </div>`);
  $('#me-btn').addEventListener('click', () => { const p = $('#me-pan'); p.hidden = !p.hidden; $('#me-btn').setAttribute('aria-expanded', String(!p.hidden)); });
  $('#out').addEventListener('click', async () => { await signOut(); location.href = 'login.html'; });
  $('#more-btn').addEventListener('click', () => { $('#more-sheet').hidden = false; });
  $('#more-sheet').addEventListener('click', (e) => { if (e.target.closest('[data-more],a')) $('#more-sheet').hidden = true; });
}

async function render() {
  closeDrawer();
  const { name, arg } = route();
  const page = ALL[name][2];
  frame(name, html`<p class="hint">Loading…</p>`);
  try {
    const out = await page.render({ ...ctx, name, arg, rerender: render, title: ALL[name][0] });
    mount($('#view'), out.view);
    out.mount?.($('#view'));
  } catch (e) {
    console.error(e);
    mount($('#view'), html`<p class="err">Something went wrong: ${e.message}</p>`);
  }
}

async function start() {
  if (!isConfigured()) {
    return mount(app, html`<div class="auth-wrap"><div class="auth-card"><h1>Not connected</h1><p class="sub">Follow docs/SETUP.md to connect a Supabase project.</p></div></div>`);
  }
  ctx.me = await currentEmployee();
  const { data } = await supabase.auth.getSession();
  if (!data.session) return location.replace('login.html');
  if (!ctx.me || ctx.me.status === 'former') {
    return mount(app, html`<div class="auth-wrap"><div class="auth-card"><h1>No staff access</h1>
      <p class="sub">This account is not linked to an active staff record. Ask management for help.</p>
      <button class="pb btn" id="out" style="width:100%">Sign out</button></div></div>`),
      $('#out').addEventListener('click', async () => { await signOut(); location.href = 'login.html'; });
  }
  ctx.content = await loadContent().catch(() => ({}));
  ctx.photo = await photoUrl(ctx.me.photo_path);
  // Signing out in another tab, or an expired session, sends this tab to sign-in.
  supabase.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.replace('login.html'); });
  window.addEventListener('hashchange', render);
  render();
}
start();
