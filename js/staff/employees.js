import { html, raw, $, $$, toast } from '../core/dom.js';
import { isManagement } from '../core/auth.js';
import { loadEmployees, loadEmployee, loadRanks, addRow, updateRow, inviteEmployee, uploadEmployeePhoto, photoUrl } from '../data/admin.js';
import { validateEmployee, validateImage, extFor } from '../logic/validation.js';
import { dateText, STATUS_LABEL, STATUS_DOT, ROLE_LABEL } from '../core/format.js';
import { openDrawer, closeDrawer, field, avatar, pageHead } from './ui.js';

const sel = (name, options, value, extra = '') => html`<select class="fld" name="${name}" ${raw(extra)}>${options.map(([v, l]) => html`<option value="${v}" ${v === (value ?? '') ? raw('selected') : ''}>${l}</option>`)}</select>`;
const ROLE_OPTS = [['mechanic', 'Mechanic'], ['management', 'Management']];
const STATUS_OPTS = [['active', 'Active'], ['on_leave', 'On leave'], ['former', 'Former']];

export async function render(ctx) {
  if (ctx.name === 'profile') return profile(ctx, ctx.me.id, false);
  if (!isManagement(ctx.me)) return { view: html`<p class="err">Management only.</p>` };
  if (ctx.arg) return profile(ctx, ctx.arg, true);
  return directory(ctx);
}

async function directory(ctx) {
  const emps = await loadEmployees();
  const urls = await Promise.all(emps.map((e) => photoUrl(e.photo_path)));
  const rows = emps.map((e, i) => html`<button class="tr t-emp" data-open="${e.id}">
    <span class="who">${avatar(e.character_name, urls[i])}<span><b>${e.character_name}</b><small class="mono">${e.employee_no}</small></span></span>
    <span>${e.rank?.name ?? html`<span style="color:var(--muted-2)">No rank</span>`}</span>
    <span class="badge"><span class="dot ${STATUS_DOT[e.status]}"></span>${STATUS_LABEL[e.status]}</span>
    <span>${ROLE_LABEL[e.access_role]}</span></button>`);
  return {
    view: html`<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap">${pageHead('Employees', 'Select a person to open their profile.')}
      <button class="pb btn" id="add">+ Add employee</button></div>
      <div class="th tr t-emp" style="border:0"><span>Name</span><span>Rank</span><span>Status</span><span>Access</span></div>
      <div class="table">${rows.length ? rows : html`<p class="empty">No employees yet.</p>`}</div>`,
    mount(root) {
      root.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) ctx.go('employees/' + b.dataset.open); });
      $('#add', root).addEventListener('click', () => addDrawer(ctx));
    },
  };
}

async function addDrawer(ctx) {
  const ranks = await loadRanks();
  openDrawer('Add employee', html`<form class="form" id="nf" novalidate>
    ${field('Character name', html`<input class="fld" name="character_name" required maxlength="80">`)}
    ${field('Rank', sel('rank_id', [['', 'No rank yet'], ...ranks.map((r) => [r.id, r.name])], ''))}
    ${field('Start date', html`<input class="fld" type="date" name="start_date">`)}
    ${field('Access role', sel('access_role', ROLE_OPTS, 'mechanic'))}
    <p class="hint">Rank is only a title. The access role decides what they can open.</p>
    ${field('Email (to send a sign-in invitation later)', html`<input class="fld" type="email" name="email" maxlength="120">`)}
    <p class="err" id="e" hidden></p><button class="pb btn" type="submit">Create employee</button></form>`, (root) => {
    $('#nf', root).addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(ev.target));
      const v = validateEmployee({ ...d, status: 'active' });
      if (!v.ok) { const m = $('#e', root); m.textContent = Object.values(v.errors)[0]; m.hidden = false; return; }
      try { const row = await addRow('employees', v.values); closeDrawer(); toast('Employee created'); ctx.go('employees/' + row.id); }
      catch (x) { const m = $('#e', root); m.textContent = x.message; m.hidden = false; }
    });
  });
}

async function profile(ctx, id, manage) {
  const [e, ranks] = await Promise.all([loadEmployee(id), manage ? loadRanks() : []]);
  if (!e) return { view: html`<p class="err">Employee not found.</p>` };
  const url = await photoUrl(e.photo_path);
  const head = html`${manage ? html`<p><a class="bl hint" href="#/employees">← Employees</a></p>` : ''}
    <div class="profile">${avatar(e.character_name, url, 'lg')}<div><h1 class="page-title" style="margin:0">${e.character_name}</h1>
      <p class="sub" style="margin:6px 0 0"><span class="mono">${e.employee_no}</span> · ${e.rank?.name ?? 'No rank'} · <span class="badge"><span class="dot ${STATUS_DOT[e.status]}"></span>${STATUS_LABEL[e.status]}</span></p>
      ${manage ? html`<label class="sb sm" style="display:inline-flex;align-items:center;margin-top:12px;cursor:pointer">Change photo<input id="photo" type="file" accept="image/jpeg,image/png,image/webp" hidden></label>` : ''}</div></div>`;

  if (!manage) {
    return { view: html`${head}<div class="panel"><dl class="kv"><dt>Employee ID</dt><dd class="mono">${e.employee_no}</dd><dt>Rank</dt><dd>${e.rank?.name ?? 'Not set'}</dd>
      <dt>Started</dt><dd>${e.start_date ? dateText(e.start_date) : 'Not set'}</dd><dt>Status</dt><dd>${STATUS_LABEL[e.status]}</dd><dt>Access</dt><dd>${ROLE_LABEL[e.access_role]}</dd></dl></div>
      <p class="hint">Attendance, training and your assigned jobs arrive in later phases.</p>` };
  }

  return {
    view: html`${head}<div class="panel"><h2>Details</h2><form class="form" id="ef" novalidate style="margin-top:16px">
      <div class="grid2">${field('Character name', html`<input class="fld" name="character_name" value="${e.character_name}" maxlength="80">`)}
      ${field('Rank', sel('rank_id', [['', 'No rank'], ...ranks.map((r) => [r.id, r.name])], e.rank_id))}
      ${field('Start date', html`<input class="fld" type="date" name="start_date" value="${e.start_date ?? ''}">`)}
      ${field('Employment status', sel('status', STATUS_OPTS, e.status))}
      ${field('Access role', sel('access_role', ROLE_OPTS, e.access_role))}
      ${field('Email', html`<input class="fld" type="email" name="email" value="${e.email ?? ''}" maxlength="120">`)}</div>
      <p class="hint">Rank is only a title. Access role decides what this person can open. Setting status to Former removes their access at once.</p>
      <p class="err" id="e" hidden></p><div><button class="pb btn sm" type="submit">Save changes</button></div></form></div>
      <div class="panel"><h2>Account access</h2>${e.user_id
        ? html`<p class="hint" style="margin-top:8px"><span class="dot green"></span> This person has a staff account${e.email ? ' (' + e.email + ')' : ''}. They can reset their own password from the sign-in page.</p>`
        : html`<p class="hint" style="margin:8px 0 14px">No account yet. Send an invitation email so they can choose a password.</p>
          <button class="pb btn sm" id="invite" ${e.email ? '' : raw('disabled')}>Send invitation</button>
          ${e.email ? '' : html`<p class="hint" style="margin-top:8px">Add and save an email address first.</p>`}`}</div>`,
    mount(root) {
      $('#ef', root).addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const v = validateEmployee(Object.fromEntries(new FormData(ev.target)));
        const m = $('#e', root);
        if (!v.ok) { m.textContent = Object.values(v.errors)[0]; m.hidden = false; return; }
        m.hidden = true;
        try { await updateRow('employees', e.id, v.values); toast('Saved'); ctx.rerender(); }
        catch (x) { m.textContent = x.message; m.hidden = false; }
      });
      $('#photo', root)?.addEventListener('change', async (ev) => {
        const f = ev.target.files[0], bad = validateImage(f, 2 * 1048576);
        if (bad) return toast(bad, true);
        try { await uploadEmployeePhoto(e.id, f, extFor(f.type)); toast('Photo updated'); ctx.rerender(); } catch (x) { toast(x.message, true); }
      });
      $('#invite', root)?.addEventListener('click', async (ev) => {
        ev.target.disabled = true;
        try { await inviteEmployee(e.id, e.email); toast('Invitation sent'); ctx.rerender(); }
        catch (x) { toast(x.message, true); ev.target.disabled = false; }
      });
    },
  };
}
