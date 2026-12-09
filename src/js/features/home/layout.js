// Home layout: which widgets show, in what order, and how big. Pure functions plus a small saved preference.
export const SECTIONS = ['shortcuts', 'hero', 'today', 'reminders', 'tasks', 'events', 'goals', 'notes', 'explore'];
export const NAMES = { shortcuts: 'Notes and checklists', hero: 'My motivation', today: 'Today summary', reminders: 'Upcoming reminders', tasks: 'My tasks', events: 'Upcoming events', goals: 'Goals progress', notes: 'Recent notes', explore: 'All features' };
export const SIZED = ['reminders', 'tasks', 'events', 'goals', 'notes']; // widgets with a compact and a large size
const HIDDEN_BY_DEFAULT = ['goals', 'notes'];                // keep Home clean until the person turns these on

export const defaultLayout = () => ({ order: [...SECTIONS], hidden: [...HIDDEN_BY_DEFAULT], sizes: {} });

export function normalize(l) {
  if (!l || typeof l !== 'object') return defaultLayout();
  const known = Array.isArray(l.order) ? l.order.filter((s) => SECTIONS.includes(s)) : [];
  const order = [...new Set(known)];
  const hidden = new Set(Array.isArray(l.hidden) ? l.hidden.filter((s) => SECTIONS.includes(s)) : []);
  for (const s of SECTIONS) if (!order.includes(s)) { order.push(s); if (HIDDEN_BY_DEFAULT.includes(s)) hidden.add(s); } // new widgets arrive in a quiet state
  const sizes = {};
  for (const s of SIZED) if (l.sizes && (l.sizes[s] === 's' || l.sizes[s] === 'l')) sizes[s] = l.sizes[s];
  return { order, hidden: [...hidden], sizes };
}

export function move(layout, id, dir) {
  const order = [...layout.order], i = order.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return layout;
  [order[i], order[j]] = [order[j], order[i]];
  return { ...layout, order };
}

export const toggle = (layout, id) => ({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter((s) => s !== id) : [...layout.hidden, id] });
export const setSize = (layout, id, size) => (SIZED.includes(id) && (size === 's' || size === 'l') ? { ...layout, sizes: { ...layout.sizes, [id]: size } } : layout);
export const sizeOf = (layout, id) => layout.sizes[id] || 's';
