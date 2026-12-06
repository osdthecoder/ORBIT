export const MAX_PHOTO_CHARS = 300000; // about 220 KB of image, keeps sync fast on the free tier
const SAFE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;

// Only our own resized JPEG data URLs are ever put into an <img src>.
export const safePhoto = (p) => (typeof p === 'string' && p.length <= MAX_PHOTO_CHARS && SAFE.test(p) ? p : '');

// The motivation shown on Home: the one marked primary, otherwise the most recently edited.
export const pickPrimary = (list) => list.find((m) => m.is_primary) || [...list].sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] || null;

export const validate = (m) => (!m.title.trim() && !m.message.trim() && !m.photo ? 'Add a photo or a few words.' : '');
