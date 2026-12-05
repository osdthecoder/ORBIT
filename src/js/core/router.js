const SCREENS = ['home', 'tasks', 'planner', 'track', 'profile', 'notes', 'goals'];
let showFn = () => {};
export const go = (name) => showFn(name);

export function initRouter() {
  const buttons = document.querySelectorAll('[data-nav]');

  function show(name) {
    if (!SCREENS.includes(name)) name = 'home';
    document.querySelectorAll('.screen').forEach((s) => {
      s.hidden = s.id !== 'screen-' + name;
    });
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
