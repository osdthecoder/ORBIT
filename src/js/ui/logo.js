// ORBIT mark: stable centre rings, one orbiting dot with a short trail and a soft halo.
// Motion is transform-only (cheap on Android). Reduced motion is handled in base.css.
export const logo = (size = 72) =>
  `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">` +
  '<circle class="ring-far" cx="32" cy="32" r="29" stroke-width="1"/>' +
  '<circle class="ring-outer" cx="32" cy="32" r="22" stroke-width="2"/>' +
  '<circle class="ring-inner" cx="32" cy="32" r="12" stroke-width="2.5"/>' +
  '<g class="orbit"><path class="trail" d="M28.2 10.3 A22 22 0 0 1 50.5 21" stroke-width="2" stroke-linecap="round"/>' +
  '<circle class="halo" cx="50.5" cy="21" r="8"/><circle class="dot" cx="50.5" cy="21" r="4.5"/></g></svg>';
