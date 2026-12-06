import { scroll } from 'motion';

const scene = document.querySelector('.orbits');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const dialog = scene.querySelector('dialog');
const image = dialog.querySelector('img');
const originals = import.meta.glob('./art/orbits/*.{jpg,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});
for (const link of scene.querySelectorAll('.orbit-image')) {
  link.href = originals[link.getAttribute('href')];
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    image.src = link.href;
    image.alt = link.querySelector('img').alt.replace('，点击放大', '');
    dialog.showModal();
  });
}
dialog.addEventListener('close', () => {
  if (!dialog.open) image.removeAttribute('src');
});

const particleCanvas = scene.querySelector('.orbit-preview canvas');
const particleContext = particleCanvas.getContext('2d');
const techCards = [...scene.querySelectorAll('.orbit-card')];
const tracks = [...scene.querySelectorAll('.orbit-rail')].map((canvas, index) => ({
  canvas,
  context: canvas.getContext('2d'),
  nodes: [...canvas.parentElement.querySelectorAll('.orbit-card, .orbit-life-card')],
  direction: index === 0 ? 1 : -1,
}));
let frame;
let travel = 0;
let visible = false;
const stopScroll = scroll(progress => {
  travel = progress;
  scene.style.setProperty('--flight', reduced.matches ? 0 : progress);
}, { target: scene, offset: ['start end', 'end start'] });

function drawTrack(track, time) {
  const { canvas, context, nodes, direction } = track;
  if (!context) return;
  const section = canvas.parentElement.getBoundingClientRect();
  const width = section.width;
  const height = section.height;
  if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
    canvas.width = Math.round(width);
    canvas.height = Math.round(height);
  }
  const nodePoints = nodes.map(node => ({
    x: node.offsetLeft + (direction === 1 ? 0 : node.offsetWidth),
    y: node.offsetTop + node.offsetHeight * .52,
  }));
  const points = [{ x: width / 2, y: 84 }, ...nodePoints];
  const path = new Path2D();
  path.moveTo(points[0].x, points[0].y);
  const drawTo = Math.max(84, innerHeight * .8 - section.top);
  context.clearRect(0, 0, width, height);
  context.save();
  context.beginPath();
  context.rect(0, 0, width, drawTo);
  context.clip();
  const cold = direction === 1;
  const light = cold ? '#8aeaff' : '#ffc998';
  const gradient = context.createLinearGradient(0, 84, width, height);
  gradient.addColorStop(0, '#8298da50');
  gradient.addColorStop(.8, light);
  gradient.addColorStop(1, light);
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const mid = (from.y + to.y) / 2;
    path.bezierCurveTo(from.x, mid, to.x, mid, to.x, to.y);
  }
  context.strokeStyle = gradient;
  context.lineWidth = 1.5;
  context.shadowBlur = 12;
  context.shadowColor = light;
  context.stroke(path);
  context.setLineDash([2, 10]);
  context.lineWidth = 5;
  context.stroke(path);
  context.setLineDash([]);
  context.fillStyle = light;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    for (let spark = 0; spark < 5; spark++) {
      const t = (time / 2800 + spark / 5) % 1;
      const eased = t * t * (3 - 2 * t);
      const y = from.y + (to.y - from.y) * (1.5 * t - 1.5 * t * t + t * t * t);
      const x = from.x + (to.x - from.x) * eased;
      context.fillRect(x, y, 2, 4);
    }
  }
  if (cold) {
    for (const [first, second] of [[0, 2], [1, 3]]) {
      const a = nodePoints[first];
      const b = nodePoints[second];
      const active = [nodes[first], nodes[second]].some(node => node.matches('[data-active], :hover, :focus-within'));
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.bezierCurveTo(width * .19, a.y, width * .19, b.y, b.x, b.y);
      context.strokeStyle = active ? '#9ceaff9c' : '#9ceaff28';
      context.lineWidth = 1;
      context.stroke();
    }
  }
  context.restore();
}

function drawParticles(time) {
  if (!particleContext) return;
  const width = particleCanvas.width;
  const height = particleCanvas.height;
  particleContext.clearRect(0, 0, width, height);
  if (!particleCanvas.closest('article').matches('[data-active], :hover, :focus-within')) return;
  particleContext.fillStyle = '#b8faff';
  for (let i = 0; i < 90; i++) {
    const angle = i * 2.399 + time / 2400;
    const radius = (12 + i % 37) * (1.25 + Math.sin(time / 630 + i * .18) * .88);
    particleContext.fillRect(width / 2 + Math.cos(angle) * radius * 1.45, height / 2 + Math.sin(angle) * radius * .68, 1.3, 1);
  }
}

function render(time) {
  const closest = techCards.reduce((best, card) => {
    const box = card.getBoundingClientRect();
    const distance = Math.abs(box.top + box.height / 2 - innerHeight * .52);
    return distance < best.distance ? { card, distance } : best;
  }, { distance: innerHeight * .43 });
  for (const card of techCards) card.toggleAttribute('data-active', closest.card === card);
  scene.style.setProperty('--flight', travel);
  for (const track of tracks) drawTrack(track, time);
  drawParticles(time);
  frame = requestAnimationFrame(render);
}

function updateMotion() {
  cancelAnimationFrame(frame);
  if (visible && !reduced.matches) frame = requestAnimationFrame(render);
  else for (const card of techCards) card.removeAttribute('data-active');
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateMotion();
}).observe(scene);
reduced.addEventListener('change', updateMotion);
window.addEventListener('pagehide', event => {
  if (!event.persisted) stopScroll();
});
