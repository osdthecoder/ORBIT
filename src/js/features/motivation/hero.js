import { esc } from '../../core/dom.js';
import { repo } from '../../core/repo.js';
import { go } from '../../core/router.js';
import { onStatus } from '../../core/sync.js';
import { safePhoto, pickPrimary } from './logic.js';

const mRepo = repo('motivations');
let root;

export async function mountHero(el) {
  root = el;
  onStatus((s) => { if (s === 'synced') refresh(); });
  document.addEventListener('orbit:data', (e) => { if (e.detail === 'motivations') refresh(); });
  document.addEventListener('orbit:reset', refresh);
  await refresh();
}

async function refresh() {
  const m = pickPrimary(await mRepo.list());
  const p = m ? safePhoto(m.photo) : '';
  root.innerHTML = m
    ? `<button class="card hero" data-hero>${p ? `<img class="hero-img" src="${p}" alt="">` : ''}<div class="hero-text"><div class="m">${esc(m.title || 'My motivation')}</div><div class="hero-msg">${esc(m.message || '')}</div></div></button>`
    : '<button class="card hero hero-empty" data-hero><div class="hero-text"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg></span><div class="t">What keeps you going?</div><div class="m">Add a photo of a person or thing that motivates you, with a few words of your own.</div><span class="pill">Add yours</span></div></button>';
  root.querySelector('[data-hero]').onclick = () => { go('motivation'); if (!m) setTimeout(() => document.dispatchEvent(new CustomEvent('orbit:quick', { detail: 'motivation' })), 0); };
}
