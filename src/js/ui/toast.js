// A short message with an optional Undo, shown above the navigation.
let current = null;
export function toast(text, actionLabel, onAction, ms = 5000) {
  if (current) current.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.innerHTML = '<span data-t></span>' + (actionLabel ? '<button class="link" data-a></button>' : '');
  el.querySelector('[data-t]').textContent = text;
  if (actionLabel) {
    el.querySelector('[data-a]').textContent = actionLabel;
    el.querySelector('[data-a]').onclick = () => { el.remove(); onAction && onAction(); };
  }
  document.body.append(el);
  current = el;
  setTimeout(() => { if (current === el) { el.remove(); current = null; } }, ms);
}
