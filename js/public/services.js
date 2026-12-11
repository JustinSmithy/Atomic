import { html } from '../core/dom.js';
import { boot } from './layout.js';
import { loadServices } from '../data/content.js';
import { money, durationText } from '../core/format.js';
import { isConfigured } from '../core/supabase.js';

boot('services', async () => {
  const services = isConfigured() ? await loadServices().catch(() => []) : [];
  const groups = Object.entries(services.reduce((g, s) => ((g[s.category || 'Other'] ??= []).push(s), g), {}));
  return html`<section class="wrap" style="padding-top:64px;padding-bottom:96px">
    <h1 class="h1p up">Our <span>services</span></h1>
    <p style="margin:0;font-size:18px;color:var(--muted);max-width:520px;line-height:1.6">Straightforward work at clear prices. Final cost is confirmed by the workshop.</p>
    ${groups.length ? groups.map(([cat, list]) => html`<div class="svc-group"><h2>${cat}</h2>${list.map((s) => html`
      <div class="svc-row"><div><b>${s.name}</b><small>${durationText(s.duration_minutes)}</small></div><span class="price">from ${money(s.price)}</span></div>`)}</div>`)
      : html`<p class="empty" style="margin-top:32px">Services will be listed here once the workshop adds them.</p>`}
  </section>`;
});
