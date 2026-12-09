import { store } from '../../core/storage.js';
import { normalize, safeBg, GLASS_PX } from './logic.js';

const KEY = 'appearance';
export const loadPrefs = () => normalize(store.get(KEY));
export const savePrefs = (p) => store.set(KEY, normalize(p));

// Puts the chosen look on the page. Called at startup and after every change.
export function applyAppearance(prefs = loadPrefs(), doc = document) {
  const r = doc.documentElement, p = normalize(prefs);
  r.dataset.dark = p.dark;
  r.dataset.glass = p.glass;
  r.style.setProperty('--glass-blur', GLASS_PX[p.glass] + 'px');
  const img = p.bg && safeBg(p.bg.baked);
  r.dataset.bg = img ? '1' : '0';
  r.style.setProperty('--bg-dim', String(img ? p.bg.dim / 100 : 0));
  const layer = doc.getElementById('bg-layer');
  if (layer) layer.style.backgroundImage = img ? `url("${img}")` : 'none';
}
