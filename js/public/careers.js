import { html } from '../core/dom.js';
import { boot } from './layout.js';
import { loadOpenVacancies } from '../data/content.js';
import { isConfigured } from '../core/supabase.js';

boot('careers', async ({ info }) => {
  const roles = isConfigured() ? await loadOpenVacancies().catch(() => []) : [];
  const contact = [info.phone, info.discord].filter(Boolean).join(' · ');
  return html`<section class="wrap" style="padding-top:64px;padding-bottom:96px;max-width:860px;margin:0 auto">
    <h1 class="h1p up">Join the <span>team</span></h1>
    <p style="margin:0 0 28px;font-size:18px;color:var(--muted);line-height:1.6">Open roles at the workshop.</p>
    ${roles.length ? roles.map((r) => html`<article class="role-card"><h3>${r.title}</h3>
      ${r.description ? html`<p>${r.description}</p>` : ''}${r.employment_type ? html`<p class="meta">${r.employment_type}</p>` : ''}</article>`)
      : html`<p class="empty">No open roles right now. Check back soon.</p>`}
    <p class="hint" style="margin-top:24px">Online applications arrive in a later update.${contact ? ' For now, get in touch: ' + contact + '.' : ''}</p>
  </section>`;
});
