import { html, mount, $, toast } from '../core/dom.js';
import { supabase, isConfigured } from '../core/supabase.js';
import { signIn, requestReset, getSession } from '../core/auth.js';
import { imageUrl } from '../data/brand.js';

const logo = imageUrl({}, 'logo_staff', '../');
const app = $('#app');

function shell(inner) {
  mount(app, html`<div class="auth-wrap"><div class="auth-card"><img src="${logo}" alt="Atomic Garage">${inner}
    <p style="text-align:center;margin:20px 0 0"><a class="hint" href="../index.html">← Back to the website</a></p></div></div>`);
}

function loginView() {
  shell(html`<h1>Staff portal</h1><p class="sub">Sign in with your staff account.</p>
    <form class="form" id="f" novalidate>
      <label class="lbl">Email<input class="fld" name="email" type="email" autocomplete="username" required></label>
      <label class="lbl">Password<input class="fld" name="password" type="password" autocomplete="current-password" required></label>
      <p class="err" id="err" role="alert" hidden></p>
      <button class="pb btn" type="submit">Sign in</button>
      <button class="bl hint" type="button" id="forgot" style="text-align:center">Forgot your password?</button>
    </form>`);
  const err = $('#err');
  $('#f').addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = new FormData(e.target), btn = e.submitter;
    err.hidden = true; btn.disabled = true;
    try { await signIn(d.get('email'), d.get('password')); location.href = './'; }
    catch (x) { err.textContent = x.message; err.hidden = false; btn.disabled = false; }
  });
  $('#forgot').addEventListener('click', resetView);
}

function resetView() {
  shell(html`<h1>Reset password</h1><p class="sub">We will email you a link to choose a new one.</p>
    <form class="form" id="f"><label class="lbl">Email<input class="fld" name="email" type="email" required autocomplete="username"></label>
    <p class="err" id="err" hidden></p><button class="pb btn" type="submit">Send reset link</button>
    <button class="bl hint" type="button" id="back" style="text-align:center">Back to sign in</button></form>`);
  $('#back').addEventListener('click', loginView);
  $('#f').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = new FormData(e.target).get('email');
    try {
      await requestReset(email, new URL('reset.html', location.href).href);
      // Same message whether or not the address exists, so accounts cannot be discovered.
      toast('If that account exists, a reset link is on its way.');
    } catch (x) { $('#err').textContent = x.message; $('#err').hidden = false; }
  });
}

if (!isConfigured()) shell(html`<h1>Not connected</h1><p class="sub">This site has no database connection yet. Follow docs/SETUP.md.</p>`);
else if (await getSession()) location.replace('./');
else loginView();
