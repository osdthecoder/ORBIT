export const $ = (selector, root = document) => root.querySelector(selector);

export function setBusy(button, busy, label) {
  button.disabled = busy;
  if (label) button.textContent = busy ? 'Please wait\u2026' : label;
}

export function showMsg(root, text, kind = 'error') {
  const el = $('.msg', root);
  if (!el) return;
  el.textContent = text;
  el.className = 'msg msg-' + kind;
  el.hidden = !text;
}
