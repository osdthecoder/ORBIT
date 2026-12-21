// Note rules: checklist items, pictures, favourites, archive, search. Pure functions (no screen code).
import { safePhoto } from '../motivation/logic.js';

export const MAX_IMAGES = 4;
export const MAX_ITEMS = 100;
export const MAX_ITEM_CHARS = 200;
export const VIEWS = ['All', 'Favourites', 'Work', 'Study', 'Personal', 'Archived'];

export const blankNote = () => ({ title: '', body: '', category: 'Personal', tags: [], pinned: false, favorite: false, archived: false, checklist: [], images: [] });

const validItem = (i) => i && typeof i === 'object' && typeof i.id === 'string' && typeof i.text === 'string';
// Older notes (written before checklists and pictures existed) get safe defaults. Bad data is dropped, never shown.
export function normalize(n = {}) {
  return {
    ...blankNote(), ...n,
    tags: Array.isArray(n.tags) ? n.tags : [],
    pinned: !!n.pinned, favorite: !!n.favorite, archived: !!n.archived,
    checklist: Array.isArray(n.checklist) ? n.checklist.filter(validItem).slice(0, MAX_ITEMS).map((i) => ({ id: i.id, text: i.text.slice(0, MAX_ITEM_CHARS), done: !!i.done })) : [],
    images: Array.isArray(n.images) ? n.images.map(safePhoto).filter(Boolean).slice(0, MAX_IMAGES) : [],
  };
}

export const progress = (n) => ({ done: n.checklist.filter((i) => i.done).length, total: n.checklist.length });

export function addItem(list, id, text) {
  const t = String(text || '').trim().slice(0, MAX_ITEM_CHARS);
  return t && list.length < MAX_ITEMS ? [...list, { id, text: t, done: false }] : list;
}
export const toggleItem = (list, id) => list.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
export const setItemText = (list, id, text) => list.map((i) => (i.id === id ? { ...i, text: String(text).slice(0, MAX_ITEM_CHARS) } : i));
export const removeItem = (list, id) => list.filter((i) => i.id !== id);

// Each non-empty line of text becomes a checklist item (added after the ones already there).
export function linesToChecklist(body, list, newId) {
  let out = list;
  for (const line of String(body || '').split(/\r?\n/)) out = addItem(out, newId(), line.replace(/^\s*(?:[-*\u2022]|\[[ xX]?\])\s*/, ''));
  return out;
}
export const hasLines = (body) => /\S/.test(String(body || ''));

export const canAddImage = (n) => n.images.length < MAX_IMAGES;
export const addImage = (n, url) => (canAddImage(n) && safePhoto(url) ? { ...n, images: [...n.images, url] } : n);
export const removeImage = (n, i) => ({ ...n, images: n.images.filter((_, k) => k !== i) });

export const isEmpty = (n) => !n.title.trim() && !n.body.trim() && n.checklist.length === 0 && n.images.length === 0;

export function matches(n, q) {
  const t = String(q || '').trim().toLowerCase();
  return !t || [n.title, n.body, n.tags.join(' '), n.checklist.map((i) => i.text).join(' ')].join(' ').toLowerCase().includes(t);
}

// view: 'All' (not archived) | 'Favourites' | a category | 'Archived'
export function filterNotes(items, { q = '', view = 'All' } = {}) {
  return items.map(normalize)
    .filter((n) => (view === 'Archived' ? n.archived : !n.archived && (view === 'All' || (view === 'Favourites' ? n.favorite : n.category === view))))
    .filter((n) => matches(n, q))
    .sort((a, b) => (b.pinned - a.pinned) || String(b.updated_at).localeCompare(String(a.updated_at)));
}

export function snippet(n, len = 90) {
  const m = normalize(n), text = m.body.trim() || m.checklist.map((i) => i.text).join(', ');
  return text.length > len ? text.slice(0, len) + '\u2026' : text;
}
