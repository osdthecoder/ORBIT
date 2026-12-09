export const DARK = ['standard', 'dark', 'black'];
export const GLASS = ['off', 'light', 'full'];
export const BLUR_LEVELS = { none: 0, soft: 6, strong: 14 };   // baked into the picture when it is chosen
export const GLASS_PX = { off: 0, light: 8, full: 16 };
export const DEFAULTS = { dark: 'dark', glass: 'light', bg: null };

const SAFE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
export const MAX_BG_CHARS = 450000;                             // keeps the picture within phone storage
export const safeBg = (src) => (typeof src === 'string' && src.length <= MAX_BG_CHARS && SAFE.test(src) ? src : '');

export function normalize(p) {
  const o = p && typeof p === 'object' ? p : {};
  const bg = o.bg && typeof o.bg === 'object' && safeBg(o.bg.baked) ? {
    src: safeBg(o.bg.src) || safeBg(o.bg.baked),
    baked: o.bg.baked,
    blur: Object.keys(BLUR_LEVELS).includes(o.bg.blur) ? o.bg.blur : 'none',
    dim: Math.max(0, Math.min(85, Math.round(Number(o.bg.dim ?? 55)) || 0)),
  } : null;
  return { dark: DARK.includes(o.dark) ? o.dark : DEFAULTS.dark, glass: GLASS.includes(o.glass) ? o.glass : DEFAULTS.glass, bg };
}
