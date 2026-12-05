import { orbital } from '../../ui/orbital.js';
import { BUILD } from '../../core/build-info.js';

export function showSplash(root, ms = 2400) {
  root.innerHTML =
    `<div class="splash">${orbital(Math.min(260, window.innerWidth - 80), 'full')}<h1>OBSYRA ORBIT</h1>` +
    `<p class="muted">Your Life. In Order.</p><p class="build" data-build></p></div>`;
  root.querySelector('[data-build]').textContent = 'Build ' + BUILD.id;
  return new Promise((resolve) => setTimeout(resolve, ms));
}
