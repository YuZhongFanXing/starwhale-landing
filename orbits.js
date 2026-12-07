import './film-reel.js';

const scene = document.querySelector('.orbits');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const projects = scene.querySelector('#projects');
const projectButtons = [...projects.querySelectorAll('[data-select-project]')];
const cards = [...projects.querySelectorAll('.orbit-card')];
const particleCanvas = projects.querySelector('.orbit-preview canvas');
const particleContext = particleCanvas.getContext('2d');
let particleFrame;

function renderParticles(time) {
  const {width, height} = particleCanvas;
  particleContext.clearRect(0, 0, width, height);
  particleContext.fillStyle = '#b8faff';
  for (let i = 0; i < 90; i++) {
    const angle = i * 2.399 + time / 2400;
    const radius = (12 + i % 37) * (1.25 + Math.sin(time / 630 + i * .18) * .88);
    particleContext.fillRect(width / 2 + Math.cos(angle) * radius * 1.45, height / 2 + Math.sin(angle) * radius * .68, 1.3, 1);
  }
  particleFrame = requestAnimationFrame(renderParticles);
}

function syncParticles() {
  cancelAnimationFrame(particleFrame);
  if (!particleContext) return;
  particleContext.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
  if (!reduced.matches && !projects.hidden && !particleCanvas.closest('article').hidden) {
    particleFrame = requestAnimationFrame(renderParticles);
  }
}

function selectProject(id) {
  for (const button of projectButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.selectProject === id));
  }
  for (const card of cards) card.hidden = card.dataset.project !== id;
  syncParticles();
}

for (const button of projectButtons) {
  button.addEventListener('click', () => selectProject(button.dataset.selectProject));
}
new IntersectionObserver(syncParticles).observe(projects);
reduced.addEventListener('change', syncParticles);
selectProject('particles');

