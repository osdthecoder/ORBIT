import { go } from '../core/router.js';

const ico = (d) => `<span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></span>`;
// Only actions whose feature exists. Reminders and voice reminders are added when those features are built.
export const ACTIONS = [
  { id: 'note', label: 'Create note', screen: 'notes', d: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6' },
  { id: 'task', label: 'Add task', screen: 'tasks', d: 'M5 4h14v16H5zM9 12l2 2 4-4' },
  { id: 'reminder', label: 'Set reminder', screen: 'reminders', d: 'M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0' },
  { id: 'voice', label: 'Record voice note', screen: 'voice', d: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4' },
  { id: 'event', label: 'Create event', screen: 'planner', d: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4' },
  { id: 'goal', label: 'Add goal', screen: 'goals', d: 'M5 21V4M5 4h11l-2 4 2 4H5' },
  { id: 'habit', label: 'New habit', screen: 'track', pane: 'habits', d: 'M3 12a9 9 0 0 1 15-6.7M21 12a9 9 0 0 1-15 6.7M18 3v4h-4M6 21v-4h4' },
  { id: 'motivation', label: 'Add motivation', screen: 'motivation', d: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z' },
  { id: 'tracker', label: 'New tracker', screen: 'track', pane: 'trackers', d: 'M4 20V11M10 20V5M16 20v-7M22 20H2' },
];

export function openQuick() {
  if (document.querySelector('.qmenu')) return;
  const fab = document.getElementById('quick-fab');
  const m = document.createElement('div');
  m.className = 'qmenu';
  m.innerHTML = '<div class="qmenu-sheet" role="dialog" aria-label="Quick add"><div class="grab" aria-hidden="true"></div><h2>Quick add</h2><div class="qgrid"></div></div>';
  m.querySelector('.qgrid').innerHTML = ACTIONS.map((a, i) => `<button class="qitem" style="--i:${i}" data-q="${a.id}">${ico(a.d)}<span>${a.label}</span></button>`).join('');
  const close = () => { m.remove(); fab && fab.classList.remove('open'); };
  m.onclick = (e) => { if (e.target === m) close(); };
  m.querySelectorAll('[data-q]').forEach((b) => {
    b.onclick = () => {
      const a = ACTIONS.find((x) => x.id === b.dataset.q);
      close();
      go(a.screen);
      if (a.pane) document.dispatchEvent(new CustomEvent('orbit:track-pane', { detail: a.pane }));
      setTimeout(() => document.dispatchEvent(new CustomEvent('orbit:quick', { detail: a.id })), 0);
    };
  });
  // Swipe the sheet down (from its top edge) to close it.
  const sheet = m.querySelector('.qmenu-sheet');
  let y0 = null, dy = 0;
  sheet.addEventListener('touchstart', (e) => { if (e.target.closest('.grab, h2')) y0 = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', (e) => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transition = 'none'; sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sheet.addEventListener('touchend', () => { if (y0 === null) return; if (dy > 80) close(); else { sheet.style.transition = 'transform 0.25s'; sheet.style.transform = ''; } y0 = null; dy = 0; });
  m.setAttribute('data-qclose', '');
  document.body.append(m);
  fab && fab.classList.add('open');
}
