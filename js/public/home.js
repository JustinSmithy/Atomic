import { html, raw, icon, ICONS } from '../core/dom.js';
import { boot, infoRows } from './layout.js';
import { hoursText } from '../core/format.js';

boot('home', ({ info, content, img }) => {
  const hours = hoursText(info.open_time, info.close_time);
  const rows = infoRows(info);
  const tiles = [['services.html', 'Services', ICONS.workshop], ['soon.html?p=Book%20Now', 'Book Now', ICONS.calendar],
    ['soon.html?p=Parts%20Store', 'Parts Store', ICONS.inventory], ['careers.html', 'Careers', ICONS.employees]];
  return html`
  <section class="hero">
    <img class="bg" src="${img('hero_image')}" alt="Atomic Garage workshop with cars on yellow lifts">
    <div class="corner"></div>
    <div class="wrap">
      ${hours ? html`<p class="open-pill up"><span class="dot green pulse"></span>Hours · ${hours}</p>` : ''}
      <h1 class="up d2">${content.hero_headline_1}<br><span>${content.hero_headline_2}</span></h1>
      <div class="rule up d3"></div>
      <p class="tagline up d3">${content.tagline}</p>
      <div class="cta-row up d3"><a class="pb btn" href="soon.html?p=Book%20Now">Book Now →</a><a class="ghost btn" href="services.html">Our Services →</a></div>
    </div>
  </section>
  <section class="section wrap"><div class="tiles">${tiles.map(([href, label, d]) =>
    html`<a class="tile" href="${href}"><span style="color:var(--yellow)">${icon(d, 32)}</span>${label}</a>`)}</div></section>
  <section class="wrap" style="padding-bottom:72px"><div class="band"><img src="${img('banner_image')}" alt="">
    <div><h2 class="mont" style="margin:0 0 10px;font-size:clamp(24px,3vw,36px)">Find the workshop</h2>
    ${rows.length ? html`<dl class="info-grid" style="margin:0">${rows.map(([k, v]) => html`<dt><b>${k}</b></dt><dd style="margin:0">${v}</dd>`)}</dl>`
      : html`<p class="hint">Contact details will appear here once the business adds them.</p>`}</div></div></section>`;
});
