import { MAX_PHOTO_CHARS } from './logic.js';

// Shrinks a chosen picture on the phone to a small JPEG. The original file is never uploaded.
export async function resizeToDataUrl(file, max = 720) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Please choose a picture.');
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * s));
  c.height = Math.max(1, Math.round(bmp.height * s));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  for (const q of [0.82, 0.65, 0.5]) {
    const url = c.toDataURL('image/jpeg', q);
    if (url.length <= MAX_PHOTO_CHARS) return url;
  }
  throw new Error('That picture is too large. Try a smaller one.');
}
