import { Application, Assets, Container, Graphics, Sprite, Texture } from 'pixi.js';
import { createAtmosphere } from './atmosphere.js';
import { createRig } from './rig.js';
import { BREACH_START, BREACH_END, cue, divePose } from './whale-motion.js';
import { createWater } from './water.js';
import layout from './art/scene-layout.json';
import baseUrl from './art/scene-base.webp?url';
import whaleUrl from './art/whale.webp?url';
import boyUrl from './art/boy.webp?url';
import cloudOneUrl from './art/cloud-1.webp?url';
import cloudTwoUrl from './art/cloud-2.webp?url';

const ART_WIDTH = 2563;
const ART_HEIGHT = 1440;
const WHALE = { x: 640, y: 204, width: 1184, height: 796 };
const DIVE_LINE = 1280;
const DIVE_ANCHORS = [
  { x: 682, y: 270, strength: 1 },
  { x: 1115, y: 658, strength: 1.35 },
  { x: 1634, y: 950, strength: .65 },
];
const DAY = [1, 1, 1];
const DUSK = [.87, .73, .85];
const NIGHT = [.28, .43, .68];
const MAX_DPR = 1.75;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (from, to, progress) => from + (to - from) * progress;

function findContacts(whale, mobile) {
  function findContact(anchor, before, after, rising) {
    for (let iteration = 0; iteration < 16; iteration++) {
      const middle = (before + after) / 2;
      whale.pose(0, divePose(middle, mobile));
      const aboveWater = whale.point(anchor.x, anchor.y).y < DIVE_LINE;
      if (aboveWater === rising) after = middle;
      else before = middle;
    }
    whale.pose(0, divePose(after, mobile));
    return { x: whale.point(anchor.x, anchor.y).x, y: DIVE_LINE, start: after, strength: anchor.strength };
  }

  const launch = findContact({ ...DIVE_ANCHORS[0], strength: 1.6 }, BREACH_START, .43, true);
  return [...DIVE_ANCHORS.map(anchor => findContact(anchor, .57, BREACH_END, false)), launch];
}

function drawSpray(spray, contacts, progress, night) {
  spray.clear();
  for (const contact of contacts) {
    const age = (progress - contact.start) * 8 + .055;
    if (progress < contact.start || age >= 2.15) continue;
    const spread = Math.min(210, 22 + age * 140) * contact.strength;
    const foam = cue(age, 0, .09) * (1 - cue(age, .35, 2.15));
    for (let index = 0; index < 14; index++) {
      const grain = (index * .61803399) % 1;
      const x = contact.x + (grain - .5) * (80 + spread * 2.5);
      const y = contact.y + 3 + (index % 4) * 5;
      const width = (13 + (index % 5) * 8 + spread * .13) * contact.strength;
      spray.moveTo(x - width, y)
        .quadraticCurveTo(x, y - 4 - grain * 9, x + width, y + 2)
        .stroke({ color: index % 2 === 0 ? 0xf4ffff : 0x9fdaf6,
          alpha: foam * (.29 + grain * .54) * (1 - night * .48), width: 1.4 + grain * 5, cap: 'round' });
    }
    for (let index = 0; index < 75; index++) {
      const seed = (index * .61803399) % 1;
      const grain = (index * .38196601 + .27) % 1;
      const direction = seed * 2 - 1;
      const flight = .24 + grain * .58;
      const height = age < flight ? age * (flight - age) * (490 + seed * 590) * contact.strength : 0;
      const x = contact.x + direction * (8 + spread) * (.45 + grain * .55);
      const y = contact.y + direction * direction * 16 + (grain - .5) * (8 + spread * .16) - height;
      spray.ellipse(x, y, 1.7 + grain * (height > 0 ? 3.8 : 6), 1 + grain * 3.8)
        .fill({ color: index % 3 === 0 ? 0xa6eaff : 0xe9fcff, alpha: foam * (.32 + grain * .62) * (1 - night * .43) });
    }
  }
}

function tintNumber(channels) {
  return channels.reduce((color, channel) => (color << 8) | Math.round(channel * 255), 0);
}

function makeSunlight() {
  const image = document.createElement('canvas');
  image.width = image.height = 128;
  const context = image.getContext('2d');
  const haze = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  haze.addColorStop(0, 'rgba(245,255,233,.75)');
  haze.addColorStop(.22, 'rgba(163,245,255,.32)');
  haze.addColorStop(1, 'rgba(113,221,255,0)');
  context.fillStyle = haze;
  context.fillRect(0, 0, 128, 128);
  const light = new Sprite(Texture.from(image));
  light.anchor.set(.5);
  light.position.set(272, 105);
  light.width = 1240;
  light.height = 1060;
  light.blendMode = 'add';
  return light;
}

export async function createScene(viewport, title) {
  const app = new Application();
  const mobileQuery = matchMedia('(max-width: 760px)');
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const urls = [baseUrl, whaleUrl, boyUrl, cloudOneUrl, cloudTwoUrl];
  const [, textures] = await Promise.all([
    app.init({ preference: 'webgl', autoStart: false, backgroundAlpha: 0, antialias: false,
      resolution: Math.min(devicePixelRatio, MAX_DPR), autoDensity: true }),
    Assets.load(urls),
  ]);
  const [painting, whaleTexture, boyTexture, ...cloudTextures] = urls.map(url => textures[url]);
  const world = new Container({ eventMode: 'none' });
  app.stage.addChild(world);
  const base = new Sprite(painting);
  const boy = createRig(boyTexture, layout.boy, 'boy');
  const whale = createRig(whaleTexture, WHALE, 'whale');
  const underwater = createRig(whaleTexture, WHALE, 'whale');
  const aboveWater = new Graphics().rect(0, 0, ART_WIDTH, DIVE_LINE).fill(0xffffff);
  const belowWater = new Graphics().rect(0, DIVE_LINE, ART_WIDTH, ART_HEIGHT - DIVE_LINE).fill(0xffffff);
  whale.mesh.mask = aboveWater;
  underwater.mesh.mask = belowWater;
  const spray = new Graphics();
  const desktopContacts = findContacts(whale, false);
  const mobileContacts = findContacts(whale, true);
  const water = createWater(painting, boyTexture, layout.boy, layout.waterline);
  const starfield = createAtmosphere();
  const sunlight = makeSunlight();
  const clouds = cloudTextures.map((texture, index) => {
    const sprite = new Sprite(texture);
    const { x, y, width, height } = layout.clouds[index];
    sprite.position.set(x, y);
    sprite.width = width;
    sprite.height = height;
    return sprite;
  });
  const atmosphereLayers = [base, ...clouds, whale.mesh, boy.mesh];
  world.addChild(base, sunlight, water.mesh, clouds[1], starfield.back, whale.mesh,
    clouds[0], underwater.mesh, spray, boy.mesh, starfield.front, aboveWater, belowWater);

  const view = app.canvas;
  view.className = 'scene-renderer';
  view.setAttribute('aria-hidden', 'true');
  viewport.prepend(view);
  let width = viewport.clientWidth;
  let height = viewport.clientHeight;
  let progress = 0;
  let lastProgress = 0;
  let velocity = 0;
  let time = 0;
  let night = Number(document.documentElement.hasAttribute('data-night'));
  let visible = false;
  let lost = false;
  let needsFirstFrame = true;
  let pointer = null;
  let pressed;
  let lastTap;
  let interactionTime = 0;
  let playedIdle = false;
  let movedAt = -1;
  let lastWake;
  let nextTitleBurst = 0;
  let attention = 0;

  function localPoint(event) {
    const bounds = viewport.getBoundingClientRect();
    const scale = world.scale.x;
    return { x: (event.clientX - bounds.left - world.x) / scale,
      y: (event.clientY - bounds.top - world.y) / scale };
  }

  function activity() {
    interactionTime = time;
    playedIdle = false;
  }

  viewport.addEventListener('pointermove', event => {
    if (!app.ticker.started || event.pointerType === 'touch') return;
    pointer = localPoint(event);
    if (pointer.y >= layout.waterline && time - movedAt > .105 &&
      (!lastWake || Math.hypot(pointer.x - lastWake.x, pointer.y - lastWake.y) > 36)) {
      water.splash(pointer.x, pointer.y, time, .46);
      movedAt = time;
      lastWake = pointer;
    }
    activity();
  }, { passive: true });
  viewport.addEventListener('pointerleave', () => {
    pointer = null;
    lastWake = null;
  });
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    pressed = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  viewport.addEventListener('pointercancel', () => { pressed = null; });
  viewport.addEventListener('pointerup', event => {
    const down = pressed;
    pressed = null;
    if (!app.ticker.started || down?.id !== event.pointerId ||
      Math.hypot(event.clientX - down.x, event.clientY - down.y) > 14) return;

    const point = localPoint(event);
    const secondTap = lastTap && time - lastTap.time < .34 &&
      Math.hypot(point.x - lastTap.x, point.y - lastTap.y) < 150;
    if (secondTap) {
      starfield.dolphins(point.x, point.y);
      lastTap = null;
    } else {
      starfield.burst(point.x, point.y, 'star');
      water.splash(point.x, point.y, time, 1.65);
      const arms = boy.point(1260, 1092);
      if (Math.abs(point.x - arms.x) < 237 && Math.abs(point.y - arms.y) < 125) {
        starfield.burst(arms.x, arms.y, 'halo');
      }
      lastTap = { ...point, time };
    }
    activity();
  });

  title.addEventListener('pointerenter', event => {
    if (!app.ticker.started || time < nextTitleBurst || event.pointerType === 'touch') return;
    const bounds = viewport.getBoundingClientRect();
    const titleBounds = title.getBoundingClientRect();
    const center = localPoint({
      clientX: clamp(event.clientX, titleBounds.left + 20, titleBounds.right - 20),
      clientY: Math.min(event.clientY, bounds.bottom - 12),
    });
    starfield.burst(center.x, center.y, 'title');
    nextTitleBurst = time + .75;
    activity();
  });

  function syncActivity() {
    const running = visible && !document.hidden && !motionQuery.matches && !lost;
    if (running) {
      app.start();
      return;
    }
    app.stop();
    pointer = null;
    pressed = lastTap = null;
    lastWake = null;
    starfield.clear();
    water.clear();
  }

  function frame(ticker) {
    const dt = Math.min(.042, ticker.deltaMS / 1000);
    const mobile = mobileQuery.matches;
    time += dt;
    const follow = 1 - Math.exp(-dt * 2.3);
    night = mix(night, Number(document.documentElement.hasAttribute('data-night')), 1 - Math.exp(-dt * 4));
    velocity = mix(velocity, clamp((progress - lastProgress) / Math.max(.008, dt), -5, 5), follow * 3);
    lastProgress = progress;
    const contacts = mobile ? mobileContacts : desktopContacts;
    const pose = divePose(progress, mobile);
    const dusk = cue(progress, .21, .88);
    const push = cue(progress, .06, .64);
    const pointerX = pointer ? clamp((pointer.x - 1280) / 1100, -1, 1) : 0;
    const pointerY = pointer ? clamp((pointer.y - 720) / 625, -1, 1) : 0;

    const scale = Math.min(width / ART_WIDTH, height / ART_HEIGHT);
    world.scale.set(scale);
    world.position.set((width - ART_WIDTH * scale) / 2, (height - ART_HEIGHT * scale) / 2);
    whale.pose(time, pose);
    underwater.pose(time, { ...pose, liftX: pose.liftX + 3 + Math.sin(time * 3) * 2 });
    underwater.mesh.alpha = .44 * (1 - cue(progress, contacts[2].start, .98));
    const head = boy.point(1270, 966);
    const interest = pointer ? 1 - clamp(Math.hypot(pointer.x - head.x, pointer.y - head.y) / 305) : 0;
    attention = mix(attention, interest, follow);
    boy.pose(time, { x: pointerX, y: pointerY, attention });
    for (const [index, cloud] of clouds.entries()) {
      const origin = layout.clouds[index];
      cloud.position.set(origin.x + Math.sin(time * (.13 + index * .025)) * (16 + index * 11) + push * 28,
        origin.y + Math.sin(time * .20 + index) * 7 - push * 12);
    }
    sunlight.alpha = (.18 + Math.sin(time * .61) * .055) * (1 - night * .91) * (1 - dusk * .45);
    const color = DAY.map((light, channel) => mix(mix(light, DUSK[channel], dusk), NIGHT[channel], night));
    const tint = tintNumber(color);
    for (const sprite of atmosphereLayers) sprite.tint = tint;
    underwater.mesh.tint = tintNumber(color.map((channel, index) => channel * [.28, .68, .79][index]));
    water.update(time, color, night, contacts, progress);
    drawSpray(spray, contacts, progress, night);
    starfield.update({ time, dt, pointer, progress, velocity, night: night > .48, mobile, whale, departure: 1 });
    if (!playedIdle && progress > contacts[3].start && progress < contacts[0].start && time - interactionTime > 12) {
      const mouth = whale.point(715, 315);
      starfield.whaleCall(mouth.x, mouth.y);
      playedIdle = true;
    }
    if (needsFirstFrame) {
      viewport.dataset.renderer = 'webgl';
      needsFirstFrame = false;
    }
  }

  app.ticker.add(frame);
  new ResizeObserver(([entry]) => {
    width = Math.max(1, entry.contentRect.width);
    height = Math.max(1, entry.contentRect.height);
    app.renderer.resize(width, height, Math.min(devicePixelRatio, MAX_DPR));
  }).observe(viewport);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) activity();
    syncActivity();
  }).observe(viewport);
  document.addEventListener('visibilitychange', syncActivity);
  motionQuery.addEventListener('change', syncActivity);
  view.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    viewport.dataset.renderer = 'poster';
    syncActivity();
  });
  view.addEventListener('webglcontextrestored', () => {
    lost = false;
    needsFirstFrame = true;
    syncActivity();
  });

  return {
    snapshot() {
      if (lost || needsFirstFrame) return null;
      app.render();
      return view.toDataURL('image/png');
    },
    setProgress(value) {
      if (Math.abs(progress - value) > .001) activity();
      progress = value;
    },
  };
}
