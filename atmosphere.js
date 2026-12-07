import { Container, Graphics, GraphicsContext } from 'pixi.js';

const TAU = Math.PI * 2;
const WIDTH = 2563;
const HEIGHT = 1440;
const CENTER = { x: 1214, y: 596 };
const TAIL = { x: 1638, y: 947 };
const ICE = 0xa3e4ff;
const STAR = 0xfff4d7;
const BLUE = 0x5dcaff;
const LAVENDER = 0xc4c7ff;

const CONTOUR = [
  [710, 222], [657, 278], [714, 359], [791, 445], [879, 512],
  [961, 585], [1026, 648], [1045, 734], [1073, 821], [1114, 906],
  [1160, 932], [1145, 845], [1142, 759], [1101, 672], [1171, 689],
  [1257, 712], [1344, 727], [1431, 755], [1512, 800], [1592, 855],
  [1562, 904], [1476, 906], [1389, 921], [1410, 948], [1496, 974],
  [1583, 968], [1670, 965], [1756, 963], [1759, 935], [1673, 916],
  [1641, 883], [1653, 796], [1626, 710], [1556, 624], [1470, 552],
  [1384, 501], [1447, 463], [1534, 434], [1620, 422], [1707, 400],
  [1751, 379], [1665, 375], [1578, 377], [1491, 381], [1405, 389],
  [1318, 403], [1231, 422], [1145, 393], [1058, 365], [971, 318],
  [885, 287], [798, 255],
];

const BURSTS = {
  star: { count: 25, spread: 290, lifetime: 0.94, peak: 0.97, color: STAR },
  title: { count: 17, spread: 155, lifetime: 0.72, peak: 0.76, color: STAR },
  halo: { count: 30, spread: 390, lifetime: 1.32, peak: 0.87, color: ICE },
};

const DISTANT_DOLPHINS = [
  { x: 936, y: 237, scale: 0.68, facing: 1 },
  { x: 1772, y: 499, scale: 0.73, facing: -1 },
  { x: 2190, y: 340, scale: 0.52, facing: 1 },
];

const random = (min, max) => min + Math.random() * (max - min);
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

function createShapes() {
  const dot = new GraphicsContext()
    .circle(0, 0, 4.6).fill({ color: 0xffffff, alpha: 0.12 })
    .circle(0, 0, 2.0).fill({ color: 0xffffff, alpha: 0.94 });
  const glint = new GraphicsContext()
    .circle(0, 0, 5).fill({ color: 0xffffff, alpha: 0.14 })
    .poly([0, -7, 1.1, -1.3, 5, 0, 1.1, 1.3, 0, 7, -1.1, 1.3, -5, 0, -1.1, -1.3])
    .fill(0xffffff);
  const ring = new GraphicsContext()
    .ellipse(0, 0, 38, 19).stroke({ color: 0xffffff, alpha: 0.15, width: 3.4 })
    .ellipse(0, 0, 38, 19).stroke({ color: 0xffffff, alpha: 0.85, width: 0.65 });
  const meteor = new GraphicsContext()
    .poly([-198, 0, -34, -4, 7, -1.3, 7, 1.3, -34, 4]).fill({ color: BLUE, alpha: 0.27 })
    .poly([-132, 0, 0, -1.6, 4, 0, 0, 1.6]).fill({ color: ICE, alpha: 0.9 })
    .circle(0, 0, 2.3).fill(0xffffff);
  const dolphin = new GraphicsContext()
    .moveTo(-34, -1)
    .bezierCurveTo(-39, -8, -46, -10, -53, -11)
    .bezierCurveTo(-51, -4, -46, 3, -41, 6)
    .bezierCurveTo(-45, 9, -50, 15, -51, 20)
    .bezierCurveTo(-43, 18, -36, 13, -32, 8)
    .bezierCurveTo(-25, 11, -15, 9, -4, 7)
    .bezierCurveTo(-2, 14, 5, 19, 12, 19)
    .bezierCurveTo(11, 15, 10, 10, 10, 6)
    .bezierCurveTo(22, 3, 28, -0.5, 33, -4)
    .bezierCurveTo(41, -3, 49, -5, 49, -8)
    .bezierCurveTo(49, -10, 39, -11, 34, -10)
    .bezierCurveTo(28, -22, 7, -24, -10, -20)
    .bezierCurveTo(-17, -27, -29, -29, -34, -23)
    .bezierCurveTo(-27, -21, -23, -17, -20, -15)
    .bezierCurveTo(-26, -12, -30, -6, -34, -1)
    .closePath().fill(0xffffff);
  return { dot, glint, ring, meteor, dolphin };
}

function makeGraphic(container, context, tint = 0xffffff) {
  const graphic = new Graphics(context);
  graphic.tint = tint;
  graphic.visible = false;
  container.addChild(graphic);
  return graphic;
}

export function createAtmosphere() {
  const { dot, glint, ring, meteor, dolphin } = createShapes();
  const back = new Container({ label: 'Sky particles' });
  const front = new Container({ label: 'Interactive particles' });
  back.eventMode = 'none';
  front.eventMode = 'none';

  const dust = Array.from({ length: 90 }, (_, i) => ({
    node: makeGraphic(i % 3 === 0 ? front : back, i % 11 === 0 ? glint : dot, i % 3 === 0 ? STAR : ICE),
    x: random(19, WIDTH - 19),
    y: random(28, HEIGHT - 18),
    phase: random(0, TAU),
    drift: random(8, 18),
    size: random(0.55, 1.38),
    pushX: 0,
    pushY: 0,
  }));

  const shed = CONTOUR.map(([x, y], i) => ({
    node: makeGraphic(front, i % 7 === 0 ? glint : dot, i % 4 === 0 ? STAR : BLUE),
    x, y,
    phase: random(0, 1),
    spread: random(23, 76),
    twist: random(-33, 33),
    speed: random(0.59, 0.88),
  }));

  const silhouettes = DISTANT_DOLPHINS.map(design => ({
    ...design, node: makeGraphic(back, dolphin, ICE),
  }));
  const summoned = Array.from({ length: 7 }, (_, i) => ({
    node: makeGraphic(front, dolphin, i % 3 === 0 ? STAR : ICE),
    phase: i * TAU / 7,
  }));
  const shootingStar = makeGraphic(back, meteor);
  const tailTrail = new Graphics({ label: 'Whale trail' });
  tailTrail.visible = false;
  back.addChild(tailTrail);
  const trail = [];
  const contourAnchor = {};
  const centerPoint = {};
  const tailPoint = {};
  let orbit = null;
  let meteorFlight = null;
  let nextMeteor = null;
  let scrollImpulse = 0;
  let time = 0;
  let mobile = false;
  let priorPointer = null;
  let lastPointerSpark = -Infinity;

  // Reuse the geometry and display objects so pointer movement does not allocate a Pixi scene on every frame.
  const sparks = Array.from({ length: 138 }, (_, i) => ({
    node: makeGraphic(front, i % 4 === 0 ? glint : dot),
    born: -Infinity,
  }));
  const rings = Array.from({ length: 12 }, () => ({
    node: makeGraphic(front, ring),
    born: -Infinity,
  }));
  let sparkCursor = 0;
  let ringCursor = 0;

  function addSpark(x, y, vx, vy, lifetime, opacity, color, size) {
    const spark = sparks[sparkCursor];
    sparkCursor = (sparkCursor + 1) % sparks.length;
    Object.assign(spark, { x, y, vx, vy, lifetime, opacity, size, born: time });
    spark.node.tint = color;
  }

  function addRings(x, y, options) {
    for (let i = 0; i < options.count; i++) {
      const effect = rings[ringCursor];
      ringCursor = (ringCursor + 1) % rings.length;
      Object.assign(effect, options, { x, y, born: time + i * options.delay });
      effect.node.tint = options.color;
      effect.node.rotation = options.tilt;
      effect.node.visible = false;
    }
  }

  function burst(x, y, kind = 'star') {
    const design = BURSTS[kind] || BURSTS.star;
    const count = mobile ? Math.ceil(design.count * 0.70) : design.count;
    for (let i = 0; i < count; i++) {
      const angle = i * TAU / count + random(-0.19, 0.19);
      const speed = design.spread * random(0.36, 1.12);
      addSpark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
        design.lifetime * random(0.66, 1.18), design.peak,
        i % 3 === 0 ? ICE : design.color, random(0.65, 1.85));
    }

    if (kind === 'halo') {
      addRings(x, y, { count: 3, delay: 0.15, lifetime: 1.19, extent: 6.7, peak: 0.88, color: ICE, tilt: -0.15 });
    }
    if (kind === 'star') {
      addRings(x, y, { count: 1, delay: 0, lifetime: 0.55, extent: 2.3, peak: 0.69, color: STAR, tilt: 0 });
    }
  }

  function whaleCall(x, y) {
    addRings(x, y, { count: 4, delay: 0.28, lifetime: 1.90, extent: 6.2, peak: 0.68, color: ICE, tilt: -0.24 });
  }

  function dolphins(x, y) {
    orbit = { x, y, born: time };
  }

  function updateDust(pointer, velocity, night, dt) {
    const count = mobile ? (night ? 63 : 48) : (night ? 90 : 69);
    const response = 1 - Math.exp(-dt * 8);
    scrollImpulse += (clamp(Math.abs(velocity) / 1.7, 0, 0.34) - scrollImpulse) * response;

    for (let i = 0; i < dust.length; i++) {
      const star = dust[i];
      star.node.visible = i < count;
      if (!star.node.visible) continue;

      const driftY = (star.y - (time * star.drift) % HEIGHT + HEIGHT) % HEIGHT;
      const driftX = star.x + Math.sin(time * 0.54 + star.phase) * 17;
      let xForce = 0;
      let yForce = 0;
      if (pointer) {
        const dx = driftX - pointer.x;
        const dy = driftY - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance > 0 && distance < 200) {
          const push = 99 * (1 - distance / 200) ** 2 / distance;
          xForce = dx * push;
          yForce = dy * push;
        }
      }
      star.pushX += (xForce - star.pushX) * response;
      star.pushY += (yForce - star.pushY) * response;
      const depth = 0.50 + (i % 6) * 0.10;
      star.node.position.set(
        driftX + star.pushX + (driftX - WIDTH / 2) * scrollImpulse * depth,
        driftY + star.pushY + (driftY - HEIGHT / 2) * scrollImpulse * depth,
      );
      const edge = Math.min(1, driftY / 65, (HEIGHT - driftY) / 65);
      star.node.scale.set(star.size);
      star.node.alpha = edge * (night ? 0.82 : 0.66) * (0.63 + 0.37 * Math.sin(time * 1.54 + star.phase));
    }
  }

  function updateContour(whale, center, night) {
    for (let i = 0; i < shed.length; i++) {
      const star = shed[i];
      star.node.visible = !mobile || i % 2 === 0;
      if (!star.node.visible) continue;

      const anchor = whale.point(star.x, star.y, contourAnchor);
      const angle = Math.atan2(anchor.y - center.y, anchor.x - center.x);
      const phase = (time * star.speed + star.phase) % 1;
      const curl = Math.sin(phase * Math.PI) ** 1.25;
      const drift = curl * star.spread;
      const cross = Math.sin(phase * TAU) * curl * star.twist;
      star.node.position.set(
        anchor.x + Math.cos(angle) * drift - Math.sin(angle) * cross,
        anchor.y + Math.sin(angle) * drift + Math.cos(angle) * cross,
      );
      star.node.scale.set(0.66 + curl * (i % 7 === 0 ? 1.05 : 0.49));
      star.node.alpha = Math.sin(phase * Math.PI) ** 0.53 * (night ? 0.93 : 0.76);
    }
  }

  function updateTailTrail(whale, progress, velocity) {
    const tail = whale.point(TAIL.x, TAIL.y, tailPoint);
    const last = trail.at(-1);
    const strength = clamp(Math.abs(velocity) * 0.96 + progress * 0.25);
    if (strength > 0.1 && (!last || time - last.time > 0.028)) {
      const distance = last ? Math.hypot(tail.x - last.x, tail.y - last.y) : 0;
      if (distance > 450) trail.length = 0;
      trail.push({ x: tail.x, y: tail.y, time, strength });
    }
    while (trail.length && (time - trail[0].time > 0.77 || trail.length > 22)) trail.shift();

    const hasTrail = trail.length > 1;
    if (!hasTrail && !tailTrail.visible) return;
    tailTrail.clear();
    tailTrail.visible = hasTrail;
    for (let i = 1; i < trail.length; i++) {
      const previous = trail[i - 1];
      const point = trail[i];
      const fade = clamp(1 - (time - point.time) / 0.77) * point.strength;
      tailTrail.moveTo(previous.x, previous.y).lineTo(point.x, point.y)
        .stroke({ color: BLUE, alpha: fade * 0.30, width: 16 * fade + 2, cap: 'round' });
      tailTrail.moveTo(previous.x, previous.y).lineTo(point.x, point.y)
        .stroke({ color: LAVENDER, alpha: fade * 0.68, width: 3.6 * fade + 0.5, cap: 'round' });
    }
  }

  function updatePointerTrail(pointer) {
    if (mobile || !pointer) {
      priorPointer = null;
      return;
    }

    if (priorPointer && time - lastPointerSpark > 0.037) {
      const dx = pointer.x - priorPointer.x;
      const dy = pointer.y - priorPointer.y;
      const travel = Math.hypot(dx, dy);
      if (travel > 11 && travel < 350) {
        addSpark(pointer.x, pointer.y, -dx * 0.68, -dy * 0.68, 0.64, 0.62, ICE, random(0.55, 1.18));
        lastPointerSpark = time;
        priorPointer = pointer;
      }
    } else if (!priorPointer) {
      priorPointer = pointer;
    }
    if (Math.hypot(pointer.x - priorPointer.x, pointer.y - priorPointer.y) >= 350) priorPointer = pointer;
  }

  function updateActiveEffects() {
    for (const spark of sparks) {
      const age = time - spark.born;
      const phase = age / spark.lifetime;
      spark.node.visible = phase >= 0 && phase < 1;
      if (!spark.node.visible) continue;

      const travel = (1 - Math.exp(-2.1 * age)) / 2.1;
      spark.node.position.set(spark.x + spark.vx * travel, spark.y + spark.vy * travel + 72 * age ** 2);
      spark.node.scale.set(spark.size * (1 - phase * 0.44));
      spark.node.alpha = spark.opacity * (1 - phase) ** 1.16;
    }

    for (const effect of rings) {
      const phase = (time - effect.born) / effect.lifetime;
      effect.node.visible = phase >= 0 && phase < 1;
      if (!effect.node.visible) continue;

      effect.node.position.set(effect.x, effect.y);
      effect.node.scale.set(0.12 + effect.extent * (1 - (1 - phase) ** 1.65));
      effect.node.alpha = Math.min(1, phase * 22) * (1 - phase) ** 1.16 * effect.peak;
    }
  }

  function updateDolphins(center, night) {
    for (let i = 0; i < silhouettes.length; i++) {
      const distant = silhouettes[i];
      const swing = time * 0.40 + i * 1.25;
      distant.node.visible = !mobile || i < 2;
      distant.node.position.set(distant.x + Math.sin(swing * 0.46) * 82, distant.y + Math.sin(swing) * 20);
      distant.node.rotation = Math.sin(swing) * 0.13;
      distant.node.scale.set(distant.scale * distant.facing, distant.scale * (0.91 + Math.sin(swing * 3) * 0.075));
      distant.node.alpha = (0.28 + Math.sin(swing) * 0.11) * (night ? 0.83 : 1);
    }

    const age = orbit ? time - orbit.born : Infinity;
    if (age >= 6.5) orbit = null;
    for (let i = 0; i < summoned.length; i++) {
      const swimmer = summoned[i];
      swimmer.node.visible = Boolean(orbit) && (!mobile || i < 5);
      if (!swimmer.node.visible) continue;

      const angle = swimmer.phase + age * 1.30;
      const depth = Math.sin(angle);
      const speedX = -Math.sin(angle);
      const speedY = Math.cos(angle) * 0.43;
      const direction = speedX >= 0 ? 1 : -1;
      const arrange = Math.min(1, age / 0.84);
      const eased = 1 - (1 - arrange) ** 3;
      const targetX = center.x + Math.cos(angle) * (412 + (i % 3) * 39);
      const targetY = center.y + depth * (167 + (i % 3) * 17) - 49;
      const radius = 0.80 + depth * 0.27;
      const layer = depth >= 0 ? front : back;
      if (swimmer.node.parent !== layer) layer.addChild(swimmer.node);

      swimmer.node.position.set(
        orbit.x + (targetX - orbit.x) * eased,
        orbit.y + (targetY - orbit.y) * eased,
      );
      swimmer.node.scale.set(radius * direction, radius * (0.98 + Math.sin(age * 8 + i) * 0.075));
      swimmer.node.rotation = Math.atan2(speedY, speedX) - (direction < 0 ? Math.PI : 0);
      swimmer.node.alpha = Math.min(1, age * 4, (6.5 - age) * 0.90) * (0.70 + depth * 0.16);
    }
  }

  function updateMeteor(night) {
    nextMeteor ??= time + (night ? 3.6 : 6.3);
    if (time >= nextMeteor) {
      meteorFlight = { x: random(1550, 2310), y: random(47, 287), born: time };
      nextMeteor = time + random(night ? 10 : 17, night ? 18 : 27);
    }

    const phase = meteorFlight ? (time - meteorFlight.born) / 0.86 : Infinity;
    shootingStar.visible = phase < 1;
    if (!shootingStar.visible) return;

    shootingStar.position.set(meteorFlight.x - phase * 820, meteorFlight.y + phase * 340);
    shootingStar.rotation = Math.atan2(340, -820);
    shootingStar.alpha = Math.sin(phase * Math.PI) ** 0.46 * (night ? 1 : 0.81);
    shootingStar.scale.set(0.58 + phase * 0.56);
  }

  function update(state) {
    time = state.time;
    mobile = state.mobile;
    const center = state.whale.point(CENTER.x, CENTER.y, centerPoint);
    updateDust(state.pointer, state.velocity, state.night, state.dt);
    updateContour(state.whale, center, state.night);
    updateTailTrail(state.whale, state.progress, state.velocity);
    tailTrail.alpha = 1 - state.departure;
    updatePointerTrail(state.pointer);
    updateActiveEffects();
    updateDolphins(center, state.night);
    updateMeteor(state.night);
  }

  function clear() {
    for (const spark of sparks) {
      spark.born = -Infinity;
      spark.node.visible = false;
    }
    for (const effect of rings) {
      effect.born = -Infinity;
      effect.node.visible = false;
    }
    for (const { node } of [...dust, ...shed, ...silhouettes, ...summoned]) node.visible = false;
    shootingStar.visible = false;
    tailTrail.clear();
    tailTrail.visible = false;
    trail.length = 0;
    orbit = null;
    meteorFlight = null;
    nextMeteor = null;
    scrollImpulse = 0;
    for (const star of dust) {
      star.pushX = 0;
      star.pushY = 0;
    }
    priorPointer = null;
    lastPointerSpark = -Infinity;
  }

  return { back, front, update, burst, dolphins, whaleCall, clear };
}
