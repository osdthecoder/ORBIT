import { $ } from '../../core/dom.js';
import { loadPrefs, savePrefs, applyAppearance } from './apply.js';
import { pickToDataUrl, bake } from './image.js';
import { DARK, GLASS, BLUR_LEVELS } from './logic.js';

const NAMES = { standard: 'Standard', dark: 'Darker', black: 'Black', off: 'Off', light: 'Light', full: 'Full', none: 'None', soft: 'Soft', strong: 'Strong' };
const chips = (attr, list, cur) => `<div class="chips wrap">${list.map((v) => `<button type="button" class="chip ${v === cur ? 'is-selected' : ''}" data-${attr}="${v}">${NAMES[v]}</button>`).join('')}</div>`;

export function mountAppearance(root) {
  let p = loadPrefs();
  const msg = (t) => { const m = $('.msg', root); if (m) { m.textContent = t; m.className = 'msg msg-error'; m.hidden = !t; } };
  const commit = (n) => { const ok = savePrefs(n); if (!ok) return msg('This phone has no room to save that. Try a smaller picture.'); p = loadPrefs(); applyAppearance(p); draw(); };
  function draw() {
    root.innerHTML =
      '<div class="card"><h2>Appearance</h2>' +
      `<div class="m">Darkness</div>${chips('dark', DARK, p.dark)}` +
      `<div class="m">Glass effect</div>${chips('glass', GLASS, p.glass)}<small class="m">Glass blurs what is behind cards. Off is the lightest for older phones.</small>` +
      '<div class="m" style="margin-top:12px">Background picture</div>' +
      (p.bg ? `<img class="bg-prev" src="${p.bg.baked}" alt="Your background"><label class="field"><span>Dim: <b data-dv>${p.bg.dim}</b>%</span><input class="input" type="range" min="0" max="85" step="5" data-dim value="${p.bg.dim}"></label><div class="m">Softness</div>${chips('blur', Object.keys(BLUR_LEVELS), p.bg.blur)}` : '<p class="m">Pick any picture. It stays on this phone.</p>') +
      `<div class="row"><button class="btn btn-ghost" data-pick>${p.bg ? 'Change picture' : 'Choose picture'}</button>${p.bg ? '<button class="btn btn-ghost" data-nobg>Remove</button>' : ''}</div>` +
      '<input type="file" accept="image/*" data-file hidden><p class="msg" role="alert" hidden></p></div>';
    root.querySelectorAll('[data-dark]').forEach((b) => { b.onclick = () => commit({ ...p, dark: b.dataset.dark }); });
    root.querySelectorAll('[data-glass]').forEach((b) => { b.onclick = () => commit({ ...p, glass: b.dataset.glass }); });
    root.querySelectorAll('[data-blur]').forEach((b) => { b.onclick = async () => { try { commit({ ...p, bg: { ...p.bg, blur: b.dataset.blur, baked: await bake(p.bg.src, b.dataset.blur) } }); } catch (e) { msg(e.message); } }; });
    const dim = $('[data-dim]', root);
    if (dim) { dim.oninput = () => { $('[data-dv]', root).textContent = dim.value; document.documentElement.style.setProperty('--bg-dim', String(dim.value / 100)); }; dim.onchange = () => commit({ ...p, bg: { ...p.bg, dim: Number(dim.value) } }); }
    const file = $('[data-file]', root);
    $('[data-pick]', root).onclick = () => file.click();
    file.onchange = async () => { try { const src = await pickToDataUrl(file.files[0]); commit({ ...p, bg: { src, baked: await bake(src, 'none'), blur: 'none', dim: p.bg ? p.bg.dim : 55 } }); } catch (e) { msg(e.message); } };
    const no = $('[data-nobg]', root);
    if (no) no.onclick = () => commit({ ...p, bg: null });
  }
  draw();
}
