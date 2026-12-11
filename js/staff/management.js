import { html, raw, $, $$, toast } from '../core/dom.js';
import { isManagement } from '../core/auth.js';
import { loadSettings, saveSettings, loadServicesAll, loadBays, loadRanks, loadVacancies, addRow, updateRow, deleteRow, loadAudit } from '../data/admin.js';
import { loadContent, setContent, clearContent, CONTENT_DEFAULTS } from '../data/content.js';
import { DEFAULT_IMAGES, IMAGE_LABELS, imageUrl, uploadBrandImage } from '../data/brand.js';
import { validateBusiness, validateHours, validateService, validateNamed, validateImage, extFor } from '../logic/validation.js';
import { dateTimeText } from '../core/format.js';
import { pageHead } from './ui.js';

const CATEGORIES = ['Servicing', 'Repairs', 'Tuning', 'Wheels'];
const inp = (attrs, v) => html`<input class="fld" ${raw(attrs)} value="${v ?? ''}">`;
const sec = (title, hint, body) => html`<section class="sec"><h2>${title}</h2><p class="hint">${hint}</p>${body}</section>`;
const nextOrder = (rows) => rows.reduce((m, r) => Math.max(m, r.sort_order ?? 0), 0) + 1;

export async function render(ctx) {
  if (!isManagement(ctx.me)) return { view: html`<p class="err">Management only.</p>` };
  const tab = ctx.arg === 'changes' ? 'changes' : 'settings';
  const tabs = html`<div class="tabs"><a class="chip ${tab === 'settings' ? 'on' : ''}" href="#/management">Settings</a>
    <a class="chip ${tab === 'changes' ? 'on' : ''}" href="#/management/changes">Recent changes</a></div>`;
  if (tab === 'changes') return changes(ctx, tabs);
  return settings(ctx, tabs);
}

async function changes(ctx, tabs) {
  const rows = await loadAudit(40);
  const label = (r) => `${r.action} ${r.table_name.replace(/_/g, ' ')}${(r.new_data ?? r.old_data)?.name || (r.new_data ?? r.old_data)?.character_name || (r.new_data ?? r.old_data)?.title ? ': ' + ((r.new_data ?? r.old_data).name || (r.new_data ?? r.old_data).character_name || (r.new_data ?? r.old_data).title) : ''}`;
  return { view: html`${pageHead('Management', 'A record of important changes, newest first.')}${tabs}
    <div class="th tr t-aud" style="border:0"><span>When</span><span>Change</span><span>By</span><span></span></div>
    ${rows.length ? rows.map((r) => html`<div class="tr t-aud"><span class="mono" style="font-size:13px">${dateTimeText(r.occurred_at)}</span><span>${label(r)}</span><span>${r.actor_name ?? 'System'}</span><span></span></div>`)
      : html`<p class="empty">Nothing has been changed yet.</p>`}` };
}

async function settings(ctx, tabs) {
  const [s, services, bays, ranks, vacs, content] = await Promise.all([loadSettings(), loadServicesAll(), loadBays(), loadRanks(), loadVacancies(), loadContent()]);
  const cats = [...new Set([...CATEGORIES, ...services.map((x) => x.category).filter(Boolean)])];

  const serviceRow = (x) => html`<div class="rowline" data-table="services" data-id="${x.id}">
    <input class="fld" data-f="name" value="${x.name}" aria-label="Service name" maxlength="80">
    <input class="fld sm" data-f="category" list="cats" value="${x.category ?? ''}" aria-label="Category" placeholder="Category">
    <input class="fld sm" data-f="price" type="number" min="0" step="1" value="${x.price}" aria-label="Price">
    <input class="fld sm" data-f="duration_minutes" type="number" min="15" step="15" value="${x.duration_minutes}" aria-label="Minutes">
    <label class="switch"><input type="checkbox" data-f="is_active" ${x.is_active ? raw('checked') : ''}> Shown</label>
    <button class="x" data-del aria-label="Remove ${x.name}">✕</button></div>`;
  const namedRow = (table, label) => (x) => html`<div class="rowline" data-table="${table}" data-id="${x.id}">
    <input class="fld" data-f="name" value="${x.name}" aria-label="${label} name" maxlength="40"><button class="x" data-del aria-label="Remove ${x.name}">✕</button></div>`;
  const vacRow = (x) => html`<div class="rowline" data-table="vacancies" data-id="${x.id}">
    <input class="fld" data-f="title" value="${x.title}" aria-label="Role title" maxlength="80">
    <input class="fld sm" data-f="employment_type" value="${x.employment_type ?? ''}" aria-label="Type" placeholder="Full time" maxlength="30">
    <input class="fld" data-f="description" value="${x.description ?? ''}" aria-label="Description" placeholder="Short description" maxlength="400">
    <label class="switch"><input type="checkbox" data-f="is_open" ${x.is_open ? raw('checked') : ''}> Open</label>
    <button class="x" data-del aria-label="Remove ${x.title}">✕</button></div>`;

  const view = html`${pageHead('Management', 'One page for how the business runs. Changes save as you leave a field.')}${tabs}
  <datalist id="cats">${cats.map((c) => html`<option value="${c}">`)}</datalist>

  ${sec('Business information', 'Shown on the website and invoices.', html`<form id="biz" class="grid2" novalidate>
    <label class="lbl">Business name${inp('name="business_name" maxlength="80"', s.business_name)}</label>
    <label class="lbl">Address${inp('name="address" maxlength="200"', s.address)}</label></form>`)}
  ${sec('Contact details', 'How customers reach you.', html`<div class="grid2" data-biz-group>
    <label class="lbl">Phone${inp('data-biz="phone" maxlength="40"', s.phone)}</label>
    <label class="lbl">Email${inp('data-biz="email" type="email" maxlength="120"', s.email)}</label>
    <label class="lbl">Discord${inp('data-biz="discord" maxlength="60"', s.discord)}</label></div>`)}
  ${sec('Opening hours', 'The times the workshop is open, every day.', html`<div class="grid2">
    <label class="lbl">Opens<input class="fld" type="time" id="open" value="${(s.open_time ?? '').slice(0, 5)}"></label>
    <label class="lbl">Closes<input class="fld" type="time" id="close" value="${(s.close_time ?? '').slice(0, 5)}"></label></div>`)}
  ${sec('Services and prices', 'Appear on the Services page. Length is in minutes. Untick "Shown" to hide one without deleting it.', html`
    <div id="list-services">${services.map(serviceRow)}</div>
    <form class="rowline" data-add="services"><input class="fld" name="name" placeholder="New service name" aria-label="New service name" maxlength="80">
      <input class="fld sm" name="category" list="cats" placeholder="Category"><input class="fld sm" name="price" type="number" min="0" placeholder="Price">
      <input class="fld sm" name="duration_minutes" type="number" min="15" step="15" placeholder="Minutes"><button class="sb sm" type="submit">+ Add service</button></form>`)}
  ${sec('Labour rate', 'Charged per hour on worksheets and invoices (used from Phase 3).', html`<div class="grid2"><label class="lbl">Rate per hour ($)${inp('data-biz="labour_rate" type="number" min="0" step="1"', s.labour_rate)}</label></div>`)}
  ${sec('Booking capacity', 'The most bookings the workshop accepts in one day (used from Phase 2).', html`<div class="grid2"><label class="lbl">Bookings per day${inp('data-biz="booking_capacity" type="number" min="1" max="200" step="1"', s.booking_capacity)}</label></div>`)}
  ${sec('Invoice note', 'Printed on every invoice, e.g. how payment works in character.', html`<label class="lbl">Note${inp('data-biz="invoice_note" maxlength="400"', s.invoice_note)}</label>`)}
  ${sec('Workshop bays', 'Each bay is a column in the Calendar and takes one job at a time.', html`<div>${bays.map(namedRow('bays', 'Bay'))}</div>
    <form class="rowline" data-add="bays"><input class="fld" name="name" placeholder="New bay name" aria-label="New bay name" maxlength="30"><button class="sb sm" type="submit">+ Add bay</button></form>`)}
  ${sec('Employee ranks', 'Ranks are job titles only. They do not change what someone can access.', html`<div>${ranks.map(namedRow('employee_ranks', 'Rank'))}</div>
    <form class="rowline" data-add="employee_ranks"><input class="fld" name="name" placeholder="New rank name" aria-label="New rank name" maxlength="40"><button class="sb sm" type="submit">+ Add rank</button></form>`)}
  ${sec('Recruitment vacancies', 'Open roles appear on the Careers page.', html`<div>${vacs.map(vacRow)}</div>
    <form class="rowline" data-add="vacancies"><input class="fld" name="title" placeholder="New role title" aria-label="New role title" maxlength="80"><input class="fld sm" name="employment_type" placeholder="Full time"><button class="sb sm" type="submit">+ Add vacancy</button></form>`)}
  ${sec('Website content', 'Home page wording and pictures. Built-in images are used until you upload your own.', html`
    <div class="grid2" style="margin-bottom:20px">${[['hero_headline_1', 'Headline, first line'], ['hero_headline_2', 'Headline, second line (yellow)'], ['tagline', 'Tagline']].map(([k, l]) =>
      html`<label class="lbl">${l}<input class="fld" data-content="${k}" value="${content[k] ?? CONTENT_DEFAULTS[k]}" maxlength="120"></label>`)}</div>
    ${Object.keys(DEFAULT_IMAGES).map((k) => html`<div class="rowline" data-img="${k}"><img src="${imageUrl(content, k, '../')}" alt="" style="height:56px;width:96px;object-fit:contain;background:#000;border-radius:8px">
      <b style="flex:1">${IMAGE_LABELS[k]}</b><label class="sb sm" style="display:inline-flex;align-items:center;cursor:pointer">Replace<input type="file" accept="image/jpeg,image/png,image/webp" hidden></label>
      ${content[k] ? html`<button class="sb sm" data-reset>Use built-in</button>` : ''}</div>`)}`)}`;

  return { view, mount: (root) => wire(ctx, root, s) };
}

function wire(ctx, root, s) {
  const saved = () => toast('Saved');
  const fail = (e) => toast(e.message, true);

  // Business fields (name, address, contact, rate, capacity, note): one validated save.
  const bizPatch = () => {
    const f = { business_name: $('[name=business_name]', root).value, address: $('[name=address]', root).value };
    $$('[data-biz]', root).forEach((el) => { f[el.dataset.biz] = el.value; });
    return validateBusiness(f);
  };
  const onBiz = async (e) => {
    if (!e.target.matches('[name=business_name],[name=address],[data-biz]')) return;
    const v = bizPatch();
    if (!v.ok) return toast(Object.values(v.errors)[0], true);
    try { await saveSettings(v.values); saved(); } catch (x) { fail(x); }
  };
  const onHours = async () => {
    const v = validateHours($('#open', root).value, $('#close', root).value);
    if (!v.ok) return toast(v.errors.hours, true);
    try { await saveSettings(v.values); saved(); } catch (x) { fail(x); }
  };

  const validators = {
    services: (d) => validateService(d),
    bays: (d) => { const v = validateNamed(d.name, 30); return { ok: v.ok, errors: { name: v.error }, values: { name: v.value } }; },
    employee_ranks: (d) => { const v = validateNamed(d.name, 40); return { ok: v.ok, errors: { name: v.error }, values: { name: v.value } }; },
    vacancies: (d) => {
      const title = (d.title ?? '').trim();
      return { ok: !!title && title.length <= 80, errors: { title: 'Enter a role title.' },
        values: { title, description: (d.description ?? '').trim() || null, employment_type: (d.employment_type ?? '').trim() || null, is_open: d.is_open ?? true } };
    },
  };
  const readRow = (row) => { const d = {}; $$('[data-f]', row).forEach((el) => { d[el.dataset.f] = el.type === 'checkbox' ? el.checked : el.value; }); return d; };

  root.addEventListener('change', async (e) => {
    onBiz(e);
    if (e.target.id === 'open' || e.target.id === 'close') return onHours();
    const row = e.target.closest('[data-table]');
    if (row && e.target.matches('[data-f]')) {
      const t = row.dataset.table, v = validators[t](readRow(row));
      if (!v.ok) return toast(Object.values(v.errors).find(Boolean) ?? 'Check the values', true);
      try { await updateRow(t, row.dataset.id, v.values); saved(); } catch (x) { fail(x); ctx.rerender(); }
    }
    if (e.target.dataset.content) {
      const v = e.target.value.trim();
      try { v ? await setContent(e.target.dataset.content, v) : await clearContent(e.target.dataset.content); saved(); } catch (x) { fail(x); }
    }
    const imgRow = e.target.closest('[data-img]');
    if (imgRow && e.target.type === 'file') {
      const f = e.target.files[0], bad = validateImage(f, 5 * 1048576);
      if (bad) return toast(bad, true);
      try { await setContent(imgRow.dataset.img, await uploadBrandImage(imgRow.dataset.img, f, extFor(f.type))); toast('Image replaced'); ctx.rerender(); } catch (x) { fail(x); }
    }
  });

  root.addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const row = del.closest('[data-table]');
      if (!confirm('Remove this? This cannot be undone.')) return;
      try { await deleteRow(row.dataset.table, row.dataset.id); toast('Removed'); ctx.rerender(); } catch (x) { fail(x); }
    }
    const reset = e.target.closest('[data-reset]');
    if (reset) { try { await clearContent(reset.closest('[data-img]').dataset.img); toast('Using the built-in image'); ctx.rerender(); } catch (x) { fail(x); } }
  });

  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const t = e.target.dataset.add;
    if (!t) return;
    const d = Object.fromEntries(new FormData(e.target));
    const v = validators[t](d);
    if (!v.ok) return toast(Object.values(v.errors).find(Boolean) ?? 'Check the values', true);
    const siblings = $$(`[data-table="${t}"]`, root).length;
    try { await addRow(t, { ...v.values, sort_order: siblings + 1 }); toast('Added'); ctx.rerender(); } catch (x) { fail(x); }
  });
}
