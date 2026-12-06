import { store } from '../../core/storage.js';
import { SECTIONS, NAMES, normalize, move, toggle } from './layout.js';

const KEY = 'home.layout';
const load = () => normalize(store.get(KEY));

export function applyLayout(root) {
  const l = load();
  l.order.forEach((id, i) => {
    const el = root.querySelector(`[data-sec="${id}"]`);
    if (el) { el.style.order = i; el.hidden = l.hidden.includes(id); }
  });
}

// A small sheet to reorder and hide Home sections. Saved on this phone.
export function openCustomize(root) {
  const d = document.createElement('div');
  d.className = 'dialog';
  let l = load();
  const draw = () => {
    d.innerHTML = '<div class="dialog-box" role="dialog" aria-label="Customize Home"><h2>Customize Home</h2><div data-list></div><div class="row"><button class="btn btn-ghost" data-reset>Reset</button><button class="btn btn-primary" data-done>Done</button></div></div>';
    d.querySelector('[data-list]').innerHTML = l.order.map((id, i) =>
      `<div class="item"><div class="grow t">${NAMES[id]}</div><button class="chip" data-up="${id}" ${i === 0 ? 'disabled' : ''} aria-label="Move up">\u2191</button><button class="chip" data-down="${id}" ${i === l.order.length - 1 ? 'disabled' : ''} aria-label="Move down">\u2193</button><button class="chip ${l.hidden.includes(id) ? '' : 'is-selected'}" data-vis="${id}">${l.hidden.includes(id) ? 'Hidden' : 'Shown'}</button></div>`).join('');
    const commit = (n) => { l = n; store.set(KEY, l); applyLayout(root); draw(); };
    d.querySelectorAll('[data-up]').forEach((b) => { b.onclick = () => commit(move(l, b.dataset.up, -1)); });
    d.querySelectorAll('[data-down]').forEach((b) => { b.onclick = () => commit(move(l, b.dataset.down, 1)); });
    d.querySelectorAll('[data-vis]').forEach((b) => { b.onclick = () => commit(toggle(l, b.dataset.vis)); });
    d.querySelector('[data-reset]').onclick = () => commit({ order: [...SECTIONS], hidden: [] });
    d.querySelector('[data-done]').onclick = () => d.remove();
  };
  draw();
  document.body.append(d);
}
