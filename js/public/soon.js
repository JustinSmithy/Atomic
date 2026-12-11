import { html } from '../core/dom.js';
import { boot } from './layout.js';
const page = new URLSearchParams(location.search).get('p')?.slice(0, 40) || 'This page';
boot('', () => html`<section class="soon"><span class="chip on" style="margin-bottom:20px">Coming in a later update</span>
  <h1 class="h1p">${page}</h1><p style="color:var(--muted);line-height:1.6">This part of the website is not live yet. The workshop is being rebuilt step by step.</p>
  <p style="margin-top:28px"><a class="pb btn" style="display:inline-flex;align-items:center" href="index.html">Back home</a></p></section>`);
