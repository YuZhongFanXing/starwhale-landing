import { scroll } from 'motion';

const timeline = document.querySelector('.timeline');
const stage = timeline.querySelector('.timeline-stage');
const portals = stage.querySelector('.timeline-portals');
const caption = stage.querySelector('.timeline-current');
const enlarge = stage.querySelector('.timeline-enlarge');
const count = stage.querySelector('.timeline-count');
const previous = stage.querySelector('[data-step="-1"]');
const next = stage.querySelector('[data-step="1"]');
const progressBar = stage.querySelector('.timeline-progress');
const dialog = document.querySelector('.timeline-dialog');
const dialogImage = dialog.querySelector('img');
const dialogTitle = dialog.querySelector('h2');
const originalLink = dialog.querySelector('a');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 760px)');
const originals = import.meta.glob('./art/journey/*.{jpg,png}', {
  eager: true,
  query: '?url',
  import: 'default',
});

function viewOriginal(entry) {
  dialogTitle.textContent = entry.label;
  dialogImage.alt = entry.preview.alt;
  dialogImage.src = entry.url;
  originalLink.href = entry.url;
  dialog.showModal();
}

dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  }
});
dialog.addEventListener('close', () => dialogImage.removeAttribute('src'));

function createEnlargeButton(label, action, className) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  return button;
}

const entries = Array.from(timeline.querySelectorAll('.milestone'), milestone => {
  const info = milestone.querySelector('.milestone-copy');
  const title = info.querySelector('h3').textContent;
  const date = info.querySelector('time').textContent;
  const preview = milestone.querySelector('img');
  const entry = { info, preview, label: `${date} ${title}`, url: originals[`./art/journey/${milestone.dataset.original}`] };

  const open = createEnlargeButton(`查看原图，${entry.label}`, () => viewOriginal(entry), 'milestone-open');
  open.textContent = '查看原图 ↗';
  info.append(open);

  const frame = document.createElement('div');
  frame.className = 'timeline-frame';
  const gate = document.createElement('div');
  gate.className = 'timeline-gate';
  gate.setAttribute('aria-hidden', 'true');
  const plane = document.createElement('div');
  plane.className = 'timeline-plane';
  const photo = preview.cloneNode();
  photo.className = 'timeline-photo';
  photo.alt = '';
  photo.loading = 'eager';
  const reflection = photo.cloneNode();
  reflection.className = 'timeline-reflection';
  reflection.setAttribute('aria-hidden', 'true');
  const hit = createEnlargeButton(`查看原图，${entry.label}`, () => viewOriginal(entry), 'timeline-photo-hit');
  // The caption button provides the equivalent action in the tab order.
  hit.tabIndex = -1;
  plane.append(photo, reflection, hit);
  frame.append(gate, plane);
  portals.prepend(frame);
  const segment = document.createElement('span');
  progressBar.append(segment);
  return { ...entry, frame, hit, segment, caption: Array.from(info.children).slice(0, 3) };
});

const last = entries.length - 1;
timeline.style.setProperty('--timeline-stops', String(last));
let selected = -1;
let goal = null;
let unsubscribe;
let goalTimer;

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
function easeStops(position) {
  const whole = Math.floor(position);
  const local = clamp((position - whole - .12) / .76);
  return whole + local * local * (3 - 2 * local);
}

function render(value) {
  const position = easeStops(clamp(value) * last);
  const active = Math.round(position);
  for (const [index, entry] of entries.entries()) {
    const depth = index - position;
    const scale = depth < 0 ? 1 - depth * .82 : 1 / (1 + depth * .53);
    const visibility = depth < 0 ? clamp(1 + depth * 1.16) : Math.max(.15, 1 - depth * .095);
    const imageVisibility = clamp(1 - Math.abs(depth) * .91);
    entry.frame.style.setProperty('--portal-scale', scale.toFixed(4));
    entry.frame.style.setProperty('--portal-alpha', visibility.toFixed(3));
    entry.frame.style.setProperty('--portal-drop', `${(scale - 1) * (mobile.matches ? 22 : 48)}px`);
    entry.frame.style.setProperty('--portal-side', mobile.matches ? '0px' : `${index % 2 ? -17 : 17}vw`);
    entry.frame.style.setProperty('--photo-alpha', imageVisibility.toFixed(3));
  }
  if (active !== selected) {
    selected = active;
    for (const [index, entry] of entries.entries()) {
      entry.frame.toggleAttribute('data-active', index === active);
      entry.hit.disabled = index !== active;
      entry.segment.toggleAttribute('data-reached', index <= active);
    }
    const entry = entries[active];
    caption.replaceChildren(...entry.caption.map(node => node.cloneNode(true)));
    enlarge.setAttribute('aria-label', `查看原图，${entry.label}`);
    count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(entries.length).padStart(2, '0')}`;
    previous.setAttribute('aria-disabled', String(active === 0));
    next.setAttribute('aria-disabled', String(active === last));
  }
}

function move(step) {
  goal = clamp((goal ?? selected) + step, 0, last);
  const start = timeline.getBoundingClientRect().top + window.scrollY;
  const travel = timeline.offsetHeight - stage.offsetHeight;
  window.scrollTo({ top: start + travel * goal / last, behavior: 'smooth' });
  clearTimeout(goalTimer);
  goalTimer = setTimeout(() => { goal = null; }, 900);
}

for (const button of [previous, next]) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') !== 'true') move(Number(button.dataset.step));
  });
}
enlarge.addEventListener('click', () => viewOriginal(entries[selected]));
stage.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  move(event.key === 'ArrowLeft' ? -1 : 1);
});
window.addEventListener('scrollend', () => { goal = null; });
timeline.addEventListener('wheel', () => { goal = null; }, { passive: true });

function configure() {
  unsubscribe?.();
  unsubscribe = undefined;
  goal = null;
  timeline.classList.toggle('is-immersive', !reducedMotion.matches);
  if (reducedMotion.matches) return;
  render(0);
  unsubscribe = scroll(render, { target: timeline, offset: ['start start', 'end end'] });
}
reducedMotion.addEventListener('change', configure);

// Redirect the earlier navigation anchor if a saved link still points to it.
if (location.hash === '#academic') history.replaceState(null, '', '#journey');
configure();
if (location.hash === '#journey') {
  requestAnimationFrame(() => timeline.scrollIntoView({ behavior: 'instant' }));
}
