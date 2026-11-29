// Original ORBIT mark: a ring, an inner ring and one orbiting dot. Colours come from CSS tokens (see screens.css).
export const logo = (size = 72) =>
  `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">` +
  `<circle class="ring-outer" cx="32" cy="32" r="22" stroke-width="2"/>` +
  `<circle class="ring-inner" cx="32" cy="32" r="12" stroke-width="2.5"/>` +
  `<g class="orbit"><circle class="dot" cx="50.5" cy="21" r="5"/></g></svg>`;
