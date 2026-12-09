// Background pictures are shrunk and optionally softened on the phone. Nothing is uploaded.
import { MAX_BG_CHARS, BLUR_LEVELS } from './logic.js';

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Could not read that picture.')); i.src = src; });

export async function pickToDataUrl(file, max = 1080) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose a picture.');
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * s));
  c.height = Math.max(1, Math.round(bmp.height * s));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.78, 0.62, 0.48]) { const u = c.toDataURL('image/jpeg', q); if (u.length <= MAX_BG_CHARS) return u; }
  throw new Error('That picture is too large. Try a smaller one.');
}

// Softens once, when chosen, so there is no live blur cost while using the app.
export async function bake(src, level) {
  const px = BLUR_LEVELS[level] || 0;
  if (!px) return src;
  const img = await load(src), c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d');
  x.filter = `blur(${px}px)`;
  x.drawImage(img, -px, -px, c.width + px * 2, c.height + px * 2);
  const u = c.toDataURL('image/jpeg', 0.7);
  return u.length <= MAX_BG_CHARS ? u : src;
}
