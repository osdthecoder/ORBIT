import { store } from '../../core/storage.js';
import { NAMES, SIZED, normalize, move, toggle, setSize, defaultLayout, sizeOf } from './layout.js';

const KEY = 'home.layout';
export const loadLayout = () => normalize(store.get(KEY));

export function applyLayout(root) {
  const l = loadLayout();
  l.order.forEach((id, i) => {
    const el = root.querySelector(`[data-sec="${id}"]`);
    if (el) { el.style.order = i; el.hidden = l.hidden.includes(id); }
  });
  document.dispatchEvent(new CustomEvent('orbit:layout'));
}

// A sheet to reorder, hide and resize Home widgets. Saved on this phone.
export function openCustomize(root) {
  const d = document.createElement('div');
  d.className = 'dialog';
  let l = loadLayout();
  const draw = () => {
    d.innerHTML = '<div class="dialog-box" role="dialog" aria-label="Customize Home"><h2>Customize Home</h2><div data-list></div><div class="row"><button class="btn btn-ghost" data-reset>Restore default</button><button class="btn btn-primary" data-done>Done</button></div></div>';
    d.querySelector('[data-list]').innerHTML = l.order.map((id, i) =>
      `<div class="crow"><div class="t">${NAMES[id]}</div><div class="cctrl">` +
      `<button class="chip sq" data-up="${id}" ${i === 0 ? 'disabled' : ''} aria-label="Move ${NAMES[id]} up">\u2191</button><button class="chip sq" data-down="${id}" ${i === l.order.length - 1 ? 'disabled' : ''} aria-label="Move ${NAMES[id]} down">\u2193</button>` +
      (SIZED.includes(id) ? `<button class="chip" data-size="${id}" aria-label="Widget size">${sizeOf(l, id) === 'l' ? 'Large' : 'Compact'}</button>` : '') +
      `<button class="chip grow ${l.hidden.includes(id) ? '' : 'is-selected'}" data-vis="${id}">${l.hidden.includes(id) ? 'Hidden' : 'Shown'}</button></div></div>`).join('');
    const commit = (n) => { l = n; store.set(KEY, l); applyLayout(root); draw(); };
    d.querySelectorAll('[data-up]').forEach((b) => { b.onclick = () => commit(move(l, b.dataset.up, -1)); });
    d.querySelectorAll('[data-down]').forEach((b) => { b.onclick = () => commit(move(l, b.dataset.down, 1)); });
    d.querySelectorAll('[data-vis]').forEach((b) => { b.onclick = () => commit(toggle(l, b.dataset.vis)); });
    d.querySelectorAll('[data-size]').forEach((b) => { b.onclick = () => commit(setSize(l, b.dataset.size, sizeOf(l, b.dataset.size) === 'l' ? 's' : 'l')); });
    d.querySelector('[data-reset]').onclick = () => commit(defaultLayout());
    d.querySelector('[data-done]').onclick = () => d.remove();
  };
  draw();
  document.body.append(d);
}
