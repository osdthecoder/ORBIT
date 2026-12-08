// Living Orbital System. Pure HTML/CSS (see css/orbit.css): a still core, layered orbits and travelling nodes.
// Variants: 'full' (splash), 'mini' (dashboard, auth, onboarding), 'loader' (lightweight loading state).
const core = `<svg class="o-core" viewBox="0 0 40 40" fill="none" aria-hidden="true">
<circle class="c-ring" cx="20" cy="20" r="16" stroke-width="2.5"/><circle class="c-disc" cx="20" cy="20" r="10"/><circle class="c-dot" cx="20" cy="20" r="3.2"/></svg>`;

// tilt (deg), squash (vertical scale), clockwise?, seconds, start angle (deg), colour channel, node size (% of orbit box)
const ORBITS = {
  a: { tilt: -22, k: 0.38, dir: 1, dur: 22, a0: 20, c: 'var(--orbit-a-rgb)', n: 7, trail: true },
  b: { tilt: 34, k: 0.52, dir: -1, dur: 30, a0: 200, c: 'var(--orbit-b-rgb)', n: 5.5, trail: true },
  c: { tilt: 0, k: 1, dir: 1, dur: 13, a0: 300, c: 'var(--orbit-c-rgb)', n: 5, trail: false },
};
const SETS = { full: ['a', 'b', 'c'], mini: ['a', 'c'], loader: ['c'] };
const INSET = { a: 0, b: 12, c: 27 };

const orbit = (id) => {
  const o = ORBITS[id];
  return `<div class="o-plane o-${id}" style="--in:${INSET[id]}%;--tilt:${o.tilt}deg;--k:${o.k};--c:${o.c};--a0:${o.a0}deg;--dir:${o.dir};--dur:${o.dur}s;--n:${o.n}">` +
    '<i class="o-ring"></i>' +
    `<div class="o-spin">${o.trail ? `<i class="o-trail ${o.dir > 0 ? 'cw' : 'ccw'}"></i>` : ''}<i class="o-node"></i></div></div>`;
};

export function orbital(size = 120, variant = 'mini') {
  return `<div class="orbital o-${variant}" style="--s:${size}px" aria-hidden="true">` +
    (variant === 'loader' ? '' : '<i class="o-aura"></i><i class="o-glow"></i>') +
    SETS[variant].map(orbit).join('') + core + '</div>';
}

// Pause every orbital animation while the app is in the background.
export function pauseWhenHidden() {
  const sync = () => document.documentElement.classList.toggle('o-paused', document.hidden);
  document.addEventListener('visibilitychange', sync);
  sync();
}
