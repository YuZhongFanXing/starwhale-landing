import './film-reel.js';

const scene = document.querySelector('.orbits');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const projects = scene.querySelector('#projects');
const projectButtons = [...projects.querySelectorAll('[data-select-project]')];
const cards = [...projects.querySelectorAll('.studio-card')];
const picker = projects.querySelector('.studio-picker');
picker.addEventListener('click', () => {
  picker.setAttribute('aria-expanded', String(picker.getAttribute('aria-expanded') !== 'true'));
});

function selectProject(id) {
  for (const button of projectButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.selectProject === id));
  }
  for (const card of cards) card.hidden = card.dataset.project !== id;
  picker.setAttribute('aria-expanded', 'false');
}

for (const button of projectButtons) {
  button.addEventListener('click', () => selectProject(button.dataset.selectProject));
}
selectProject('wechat');
