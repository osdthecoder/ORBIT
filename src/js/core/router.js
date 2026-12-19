const SCREENS = ['home', 'notes', 'tasks', 'planner', 'insights', 'track', 'profile', 'goals', 'motivation', 'vault', 'reminders', 'voice'];
let showFn = () => {};
export const go = (name) => showFn(name);
export const getCurrent = () => current;

import { stopAllAudio } from '../ui/audio-guard.js';
const stopAudio = () => stopAllAudio();
const ORDER = ['home', 'notes', 'tasks', 'planner', 'insights'];
let current = 'home';

export function initRouter() {
  const buttons = document.querySelectorAll('[data-nav]');

  function show(name) {
    if (!SCREENS.includes(name)) name = 'home';
    // Tabs slide in from the side they sit on; other screens rise in from the right.
    const dir = ORDER.indexOf(name) < ORDER.indexOf(current) && ORDER.includes(name) ? 'slide-l' : 'slide-r';
    stopAudio();
    current = name;
    document.querySelectorAll('.screen').forEach((s) => {
      const on = s.id === 'screen-' + name;
      s.classList.remove('slide-l', 'slide-r', 'entering');
      if (on) { s.classList.add(dir, 'entering'); setTimeout(() => s.classList.remove('entering'), 1000); }
      s.hidden = !on;
    });
    window.scrollTo(0, 0);
    const nav = document.querySelector('.bottom-nav'), at = ORDER.indexOf(name);
    if (nav) { nav.style.setProperty('--nav-i', String(Math.max(0, at))); nav.dataset.on = at >= 0 ? '1' : '0'; }
    buttons.forEach((b) => {
      const active = b.dataset.nav === name;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-current', active ? 'page' : 'false');
    });
    history.replaceState(null, '', '#' + name);
  }

  showFn = show;
  buttons.forEach((b) => b.addEventListener('click', () => show(b.dataset.nav)));
  show(location.hash.slice(1) || 'home');
}
