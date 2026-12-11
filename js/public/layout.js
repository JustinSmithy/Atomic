import { html, raw, mount, $, icon, ICONS } from '../core/dom.js';
import { isConfigured } from '../core/supabase.js';
import { loadContent, loadPublicInfo, CONTENT_DEFAULTS } from '../data/content.js';
import { imageUrl } from '../data/brand.js';
import { hoursText } from '../core/format.js';

// Pages that arrive in later phases link to a clear "coming soon" page.
const NAV = [
  ['index.html', 'Home', 'home'], ['services.html', 'Services', 'services'],
  ['soon.html?p=Book%20Now', 'Book Now', 'book'], ['soon.html?p=Parts%20Store', 'Parts Store', 'parts'],
  ['soon.html?p=Gallery', 'Gallery', 'gallery'], ['careers.html', 'Careers', 'careers'],
];

const header = (page, logo) => html`
<header class="site-head"><div class="wrap">
  <a href="index.html" aria-label="Home"><img src="${logo}" alt="Atomic Garage"></a>
  <nav class="site-nav" aria-label="Main">${NAV.map(([href, label, key]) =>
    html`<a href="${href}" ${key === page ? raw('aria-current="page"') : ''}>${label}</a>`)}</nav>
  <div style="display:flex;gap:12px;align-items:center">
    <a class="req-btn btn" href="soon.html?p=My%20Requests">${icon(ICONS.car, 20)}My Requests</a>
    <button class="burger" id="burger" aria-label="Menu">${icon('M4 7h16M4 12h16M4 17h16')}</button>
  </div>
</div></header>
<div class="sheet-menu" id="sheet"><nav aria-label="Menu">${NAV.map(([href, label, key]) =>
  html`<a href="${href}" ${key === page ? raw('aria-current="page"') : ''}>${label}</a>`)}
  <a href="soon.html?p=My%20Requests">My Requests</a></nav></div>`;

const footer = (info) => html`
<footer class="site-foot"><div class="wrap">
  <nav><a href="services.html">Services</a><a href="careers.html">Careers</a><a href="staff/login.html">Staff login</a></nav>
  <span>© ${info.business_name || 'Atomic Garage'} · Los Santos</span>
</div></footer>`;

export async function boot(page, bodyFn) {
  let info = { business_name: 'Atomic Garage' }, content = { ...CONTENT_DEFAULTS }, notice = '';
  if (isConfigured()) {
    try { [info, content] = await Promise.all([loadPublicInfo(), loadContent()]); }
    catch (e) { notice = 'Could not load the latest details. Showing defaults.'; console.error(e); }
  } else {
    notice = 'Not connected to a database yet. See docs/SETUP.md. Showing defaults.';
  }
  const img = (k) => imageUrl(content, k);
  mount($('#app'), html`${header(page, img('logo_public'))}
    ${notice ? html`<p class="hint wrap" style="padding-top:12px">${notice}</p>` : ''}
    <main id="main">${await bodyFn({ info, content, img })}</main>${footer(info)}`);
  const sheet = $('#sheet');
  $('#burger').addEventListener('click', () => sheet.classList.add('open'));
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.classList.remove('open'); });
  document.title = `${info.business_name || 'Atomic Garage'}${page === 'home' ? '' : ' · ' + (NAV.find((n) => n[2] === page)?.[1] ?? '')}`;
}
export const infoRows = (info) => [
  ['Where', info.address], ['Hours', hoursText(info.open_time, info.close_time)],
  ['Contact', [info.phone, info.discord].filter(Boolean).join(' · ')],
].filter((r) => r[1]);
