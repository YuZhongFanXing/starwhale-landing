import './film-reel.css';
import { edgeAt, surfaceTransform } from './film-track.js';

const assets = import.meta.glob('./art/orbits/{qr.png,flip*,travel-*,memory-*}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const asset = name => assets['./art/orbits/' + name];
const homeStill = new URL('./art/opening-poster.webp', import.meta.url).href;
let capturedHome = homeStill;
const photos = [
  ['flip2.webp', '门楼前的腾空瞬间', 'flip2.jpg'],
  ['flip1.webp', '校园广场', 'flip1.jpg'],
  ['flip3.webp', '草坪上的单手翻', 'flip3.jpg'],
  ['flip4.webp', '教学楼大厅', 'flip4.jpg'],
  ['qr.png', '微信公众号 · 雨中繁星'],
  ...['红砖街角', '层层绿意', '月面展陈', '舞台灯光', '人形机器人', '木栈道上的狐猴',
    '仰望高楼', '河岸与游船', '水巷灯火', '灰瓦与摇橹船', '游乐园留影', '山间留影',
    '云上草原', '山谷吊桥'].map((title, index) => [
    'travel-' + String(index + 1).padStart(2, '0') + '.webp', title,
  ]),
  ...['捧花的镜中留影', '白色卫衣', 'NUS 校园留影', '军训时光', '紫光瀑布', 'ISKE 会议报告'].map((title, i) => {
    const stem = 'memory-' + String(i + 1).padStart(2, '0');
    return [stem + '.webp', title, stem + '.jpg'];
  }),
  ['home', '首页 · 鲸跃瞬间'],
];
const reel = document.querySelector('.film-reel');
const stage = reel.querySelector('.film-stage');
const trackElement = stage.querySelector('.film-track');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const caption = reel.querySelector('.film-caption');
const dialog = document.querySelector('.orbit-dialog');
const image = dialog.querySelector('img');
const qr = photos.findIndex(([name]) => name === 'qr.png');
const angleStep = 2 * Math.PI / photos.length;
let rotation = 0;
let selected = 0;
let pointer;
let suppressClick = false;
let geometry;
let animation = 0;
let velocity = 0;
let lastTick = 0;

const slicesPerFrame = 12;
const sliceWidth = 20;
const filmHeight = 144;
const surfaces = [];
const portraitFraming = {
  'memory-01.webp': '50% 18%',
  'memory-02.webp': '50% 21%',
  'memory-03.webp': '50% 40%',
  'memory-04.webp': '50% 16%',
  'travel-07.webp': '50% 62%',
};

const frames = photos.map(([name, title], index) => {
  const frame = document.createElement('button');
  frame.type = 'button';
  frame.className = 'film-frame';
  frame.setAttribute('aria-label', title);
  frame.classList.toggle('film-frame-qr', index === qr);
  const thumbnail = new Image();
  thumbnail.dataset.src = name === 'home' ? homeStill : asset(name);
  if (portraitFraming[name]) thumbnail.style.objectPosition = portraitFraming[name];
  thumbnail.alt = '';
  thumbnail.draggable = false;
  thumbnail.decoding = 'async';
  thumbnail.loading = 'lazy';
  const shade = document.createElement('span');
  shade.className = 'film-shade';
  shade.setAttribute('aria-hidden', 'true');
  const texture = document.createElement('span');
  texture.className = 'film-texture';
  texture.append(thumbnail, shade);
  const pieces = [];
  for (let i = 0; i < slicesPerFrame; i++) {
    const piece = document.createElement('span');
    piece.className = 'film-piece';
    const tile = i === slicesPerFrame-1 ? texture : texture.cloneNode(true);
    tile.style.left = -i * sliceWidth + 'px';
    piece.append(tile);
    frame.append(piece);
    pieces.push(piece);
  }
  surfaces.push(pieces);
  frame.addEventListener('click', () => select(index));
  trackElement.append(frame);
  return frame;
});

function resize(width, height) {
  if (!width || !height) return;
  const compact = width < 600;
  const radius = Math.min(width * .50, height * (compact ? .96 : 1.12));
  geometry = {
    radius,
    thickness: compact ? .20 : .145,
    elevation: radius * (compact ? 1.63 : 1.05),
    radiansPerPixel: Math.PI / (width * (compact ? .77 : 1)),
  };
  render();
}

function render() {
  if (!geometry) return;
  const increment = angleStep / slicesPerFrame;
  let phase = rotation - angleStep / 2;
  let left = edgeAt(phase, geometry);
  surfaces.forEach(pieces => {
    pieces.forEach(piece => {
      phase += increment;
      const right = edgeAt(phase, geometry);
      piece.style.transform = surfaceTransform(left, right, sliceWidth, filmHeight);
      piece.style.zIndex = Math.round((2 + left.z + right.z)*1000);
      const shade = .12*(1-left.z) + .16*Math.abs(Math.sin(left.bank));
      piece.style.setProperty('--shade', shade.toFixed(3));
      left = right;
    });
  });
}function stopMotion() {
  cancelAnimationFrame(animation);
  animation = 0;
  velocity = 0;
  lastTick = 0;
  stage.classList.remove('is-moving');
}

function tick(time) {
  animation = 0;
  if (!pointer && lastTick) {
    const elapsed = Math.min(time - lastTick, 34);
    rotation += velocity * elapsed;
    velocity *= Math.exp(-elapsed / 145);
  }
  render();
  if (!pointer && Math.abs(velocity) > .00013) {
    lastTick = time;
    scheduleFrame();
  } else if (!pointer) {
    stopMotion();
  }
}

function scheduleFrame() {
  if (!animation) animation = requestAnimationFrame(tick);
}

function beginCoast(speed) {
  velocity = speed;
  lastTick = performance.now();
  scheduleFrame();
}

function select(index) {
  selected = (index + photos.length) % photos.length;
  frames.forEach((frame, i) => {
    frame.tabIndex = i === selected ? 0 : -1;
    frame.setAttribute('aria-pressed', String(i === selected));
  });
  caption.textContent = String(selected + 1).padStart(2, '0') + ' / ' + photos.length + '　' + photos[selected][1];
}
function step(offset) {
  stopMotion();
  const index = selected + offset;
  const target = -index * angleStep;
  rotation += Math.atan2(Math.sin(target - rotation), Math.cos(target - rotation));
  render();
  select(index);
}
function preview(index) {
  const [name, title, original = name] = photos[index];
  image.src = name === 'home' ? capturedHome : asset(original);
  image.alt = title;
  dialog.showModal();
}
dialog.addEventListener('close', () => {
  if (!dialog.open) image.removeAttribute('src');
});
reel.querySelector('[data-film-preview]').addEventListener('click', () => preview(selected));
reel.querySelector('[data-film-qr]').addEventListener('click', () => preview(qr));
for (const button of reel.querySelectorAll('[data-film-step]')) {
  button.addEventListener('click', () => step(Number(button.dataset.filmStep)));
}
stage.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  step(event.key === 'ArrowRight' ? 1 : -1);
  frames[selected].focus();
});
stage.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || !geometry) return;
  stopMotion();
  suppressClick = false;
  pointer = {
    id: event.pointerId, x: event.clientX, y: event.clientY,
    lastX: event.clientX, lastTime: event.timeStamp, speed: 0, dragging: false,
  };
});
stage.addEventListener('pointermove', event => {
  if (event.pointerId !== pointer?.id) return;
  const dx = event.clientX - pointer.x;
  if (!pointer.dragging) {
    if (Math.abs(dx) < Math.max(6, Math.abs(event.clientY - pointer.y))) return;
    pointer.dragging = true;
    stage.setPointerCapture(pointer.id);
    stage.classList.add('is-moving');
    suppressClick = true;
  }
  const delta = (event.clientX - pointer.lastX) * geometry.radiansPerPixel;
  const elapsed = Math.max(8, event.timeStamp - pointer.lastTime);
  const speed = Math.max(-.018, Math.min(.018, delta / elapsed));
  pointer.speed = pointer.speed * .4 + speed * .6;
  pointer.lastX = event.clientX;
  pointer.lastTime = event.timeStamp;
  rotation += delta;
  scheduleFrame();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'pointerleave']) {
  stage.addEventListener(type, event => {
    if (event.pointerId !== pointer?.id) return;
    if (type === 'pointerleave' && pointer.dragging) return;
    const { dragging, lastTime, speed } = pointer;
    pointer = undefined;
    if (!dragging) return;
    if (type === 'pointerup' && event.timeStamp - lastTime < 90 && !reducedMotion.matches) {
      beginCoast(speed);
    } else {
      render();
      stopMotion();
    }
  });
}
stage.addEventListener('click', event => {
  if (!suppressClick || event.detail === 0) return;
  event.stopImmediatePropagation();
  suppressClick = false;
}, true);
new ResizeObserver(([entry]) => {
  resize(entry.contentRect.width, entry.contentRect.height);
}).observe(stage);
reducedMotion.addEventListener('change', () => {
  if (!pointer && reducedMotion.matches) stopMotion();
});
select(0);
function loadFilmImages() {
  for (const img of trackElement.querySelectorAll('img[data-src]')) {
    img.src = img.dataset.src;
    delete img.dataset.src;
  }
}
document.querySelector('#about').addEventListener('chapter:shown', loadFilmImages);

export function prepareHomeFrame(url) {
  capturedHome = url || homeStill;
  const index = photos.length - 1;
  for (const img of frames[index].querySelectorAll('img')) {
    img.src = capturedHome;
    delete img.dataset.src;
  }
  loadFilmImages();
  stopMotion();
  rotation = -index * angleStep;
  resize(stage.clientWidth, stage.clientHeight);
  select(index);
  const pieces = surfaces[index];
  const bounds = pieces.map(piece => piece.getBoundingClientRect());
  const left = Math.min(...bounds.map(r => r.left));
  const right = Math.max(...bounds.map(r => r.right));
  const top = Math.min(...bounds.map(r => r.top));
  const bottom = Math.max(...bounds.map(r => r.bottom));
  return {x:(left+right)/2, y:(top+bottom)/2, width:right-left, height:bottom-top};
}
