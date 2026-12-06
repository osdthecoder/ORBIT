// Home layout: which sections show and in what order. Pure functions plus a small saved preference.
export const SECTIONS = ['hero', 'today', 'explore'];
export const NAMES = { hero: 'My motivation', today: 'Today summary', explore: 'Explore tiles' };

export function normalize(l) {
  const order = Array.isArray(l?.order) ? l.order.filter((s) => SECTIONS.includes(s)) : [];
  for (const s of SECTIONS) if (!order.includes(s)) order.push(s);
  const hidden = Array.isArray(l?.hidden) ? l.hidden.filter((s) => SECTIONS.includes(s)) : [];
  return { order: [...new Set(order)], hidden: [...new Set(hidden)] };
}

export function move(layout, id, dir) {
  const order = [...layout.order], i = order.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return layout;
  [order[i], order[j]] = [order[j], order[i]];
  return { ...layout, order };
}

export const toggle = (layout, id) => ({ ...layout, hidden: layout.hidden.includes(id) ? layout.hidden.filter((s) => s !== id) : [...layout.hidden, id] });
