import { html, raw } from '../core/dom.js';
import { isManagement } from '../core/auth.js';
import { imageUrl } from '../data/brand.js';
import { loadSettings, loadServicesAll, loadBays, loadRanks, loadEmployees } from '../data/admin.js';
import { dateText, ROLE_LABEL } from '../core/format.js';

export async function render({ me, content }) {
  const first = me.character_name.split(' ')[0];
  const banner = html`<section class="welcome"><img src="${imageUrl(content, 'banner_image', '../')}" alt="">
    <div><small>${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small>
    <h1>Welcome, <span>${first}.</span></h1><small>${me.rank?.name ?? ROLE_LABEL[me.access_role]} · ${me.employee_no}</small></div></section>`;

  if (!isManagement(me)) {
    return { view: html`${banner}<div class="stats">
      <div class="stat"><b>${me.employee_no}</b><span>Employee ID</span></div>
      <div class="stat"><b style="font-size:24px">${me.rank?.name ?? 'Not set'}</b><span>Rank</span></div>
      <div class="stat"><b style="font-size:24px">${me.start_date ? dateText(me.start_date) : 'Not set'}</b><span>Started</span></div></div>
      <p class="hint">Your assigned jobs, calendar and attendance will appear here in later phases.</p>` };
  }

  const [s, services, bays, ranks, emps] = await Promise.all([loadSettings(), loadServicesAll(), loadBays(), loadRanks(), loadEmployees()]);
  const steps = [
    ['Business name and contact details', Boolean(s.phone || s.email || s.discord || s.address)],
    ['Opening hours', Boolean(s.open_time)],
    ['Labour rate and booking capacity', s.labour_rate != null && s.booking_capacity != null],
    ['Services and prices', services.length > 0],
    ['Workshop bays', bays.length > 0],
    ['Employee ranks', ranks.length > 0],
  ];
  const todo = steps.filter((x) => !x[1]);
  return { view: html`${banner}<div class="stats">
    <div class="stat"><b>${emps.filter((e) => e.status !== 'former').length}</b><span>Employees</span></div>
    <div class="stat"><b>${services.filter((x) => x.is_active).length}</b><span>Services listed</span></div>
    <div class="stat"><b>${bays.length}</b><span>Workshop bays</span></div></div>
    ${todo.length ? html`<div class="panel"><h2>Set up the business</h2><p class="hint" style="margin-bottom:14px">These are empty. Fill them in under Management.</p>
      <ul style="margin:0;padding-left:20px;line-height:2;color:var(--text-2)">${todo.map((t) => html`<li>${t[0]}</li>`)}</ul>
      <p style="margin:16px 0 0"><a class="pb sm btn" style="display:inline-flex;align-items:center" href="#/management">Open Management</a></p></div>`
      : html`<p class="hint">The business basics are all set.</p>`}` };
}
