import { logo } from '../../ui/logo.js';
import { BUILD } from '../../core/build-info.js';

export function showSplash(root, ms = 1300) {
  root.innerHTML =
    `<div class="splash">${logo(92)}<h1>OBSYRA ORBIT</h1>` +
    `<p class="muted">Your Life. In Order.</p><p class="build" data-build></p></div>`;
  root.querySelector('[data-build]').textContent = 'Build ' + BUILD.id;
  return new Promise((resolve) => setTimeout(resolve, ms));
}
