import { html, mount, $ } from '../core/dom.js';
import { supabase, isConfigured } from '../core/supabase.js';
import { setPassword, signOut } from '../core/auth.js';
import { imageUrl } from '../data/brand.js';

const logo = imageUrl({}, 'logo_staff', '../');
const shell = (inner) => mount($('#app'), html`<div class="auth-wrap"><div class="auth-card"><img src="${logo}" alt="Atomic Garage">${inner}</div></div>`);

function form() {
  shell(html`<h1>Choose a password</h1><p class="sub">At least 10 characters.</p>
    <form class="form" id="f"><label class="lbl">New password<input class="fld" name="p" type="password" minlength="10" autocomplete="new-password" required></label>
    <label class="lbl">Repeat it<input class="fld" name="q" type="password" minlength="10" autocomplete="new-password" required></label>
    <p class="err" id="err" hidden></p><button class="pb btn" type="submit">Save password</button></form>`);
  $('#f').addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = new FormData(e.target), err = $('#err');
    err.hidden = true;
    try {
      if (d.get('p') !== d.get('q')) throw new Error('The two passwords do not match.');
      await setPassword(d.get('p'));
      location.href = './';
    } catch (x) { err.textContent = x.message; err.hidden = false; }
  });
}

if (!isConfigured()) shell(html`<h1>Not connected</h1>`);
else {
  shell(html`<h1>One moment…</h1>`);
  // The emailed link carries a one-time token; supabase-js turns it into a session.
  let shown = false;
  const show = () => { if (!shown) { shown = true; form(); } };
  supabase.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY' || ev === 'SIGNED_IN') show(); });
  setTimeout(async () => {
    if (shown) return;
    shell(html`<h1>Link expired</h1><p class="sub">This link is no longer valid. Ask for a new one from the sign-in page.</p>
      <p style="text-align:center"><a class="pb btn" style="display:inline-flex;align-items:center" href="login.html">Back to sign in</a></p>`);
  }, 4000);
}
