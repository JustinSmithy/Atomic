import { html } from '../core/dom.js';
import { pageHead } from './ui.js';

// Honest placeholder for screens that arrive in a later phase. No sample data.
export const page = (title, phase, blurb) => ({
  async render() {
    return { view: html`${pageHead(title)}<div class="soonbox"><b>Phase ${phase}</b><p style="margin:0 0 8px;font-size:18px">${blurb}</p>
      <p class="hint">Not built yet. The approved design is in the prototype and will be connected in Phase ${phase}.</p></div>` };
  },
});
