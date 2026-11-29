import { logo } from '../../ui/logo.js';

const SLIDES = [
  { title: 'Everything in one place', text: 'Notes, tasks, habits, goals and your schedule, organised in one calm space.' },
  { title: 'Plan with confidence', text: 'Reminders, a planner and trackers that show your real progress, with no made-up scores.' },
  { title: 'Your words, your pace', text: 'Write your own motivation. No forced quotes and no noise.' },
];

export function runOnboarding(root) {
  return new Promise((done) => {
    let i = 0;
    const draw = () => {
      const s = SLIDES[i];
      const last = i === SLIDES.length - 1;
      root.innerHTML =
        `<div class="onb"><button class="link skip" data-skip ${last ? 'hidden' : ''}>Skip</button>` +
        `<div class="onb-art">${logo(96)}</div><h1>${s.title}</h1><p class="muted">${s.text}</p>` +
        `<div class="dots">${SLIDES.map((_, n) => `<span class="${n === i ? 'on' : ''}"></span>`).join('')}</div>` +
        `<button class="btn btn-primary btn-block" data-next>${last ? 'Get started' : 'Next'}</button></div>`;
      root.querySelector('[data-next]').onclick = () => (last ? done() : (i++, draw()));
      root.querySelector('[data-skip]').onclick = () => done();
    };
    draw();
  });
}
