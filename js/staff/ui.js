import { html, mount, $, raw } from '../core/dom.js';

let closeFn = null;
export function closeDrawer() { closeFn?.(); closeFn = null; }

// Slide-in details drawer (bottom sheet on phones). `body` is HTML; `onMount(root)` wires it up.
export function openDrawer(title, body, onMount) {
  closeDrawer();
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="scrim" data-close></div><aside class="drawer" role="dialog" aria-modal="true" aria-label="${title.replace(/"/g, '')}"></aside>`;
  const aside = wrap.querySelector('aside');
  mount(aside, html`<header><h2>${title}</h2><button class="x" data-close aria-label="Close">✕</button></header>${body}`);
  document.body.append(wrap);
  const esc = (e) => { if (e.key === 'Escape') closeDrawer(); };
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeDrawer(); });
  document.addEventListener('keydown', esc);
  closeFn = () => { wrap.remove(); document.removeEventListener('keydown', esc); };
  onMount?.(aside);
  aside.querySelector('input,select,textarea,button')?.focus();
  return aside;
}

export const field = (label, control, error) => html`<label class="lbl">${label}${control}${error ? html`<span class="err">${error}</span>` : ''}</label>`;
export const avatar = (name, url, cls = '') => url
  ? html`<span class="avatar ${cls}"><img src="${url}" alt=""></span>`
  : html`<span class="avatar ${cls}" aria-hidden="true">${name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('')}</span>`;
export const pageHead = (title, sub) => html`<h1 class="page-title">${title}</h1>${sub ? html`<p class="sub">${sub}</p>` : ''}`;
