import { MeshSimple } from 'pixi.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function smoothstep(start, end, value) {
  const progress = clamp((value - start) / (end - start), 0, 1);
  return progress * progress * (3 - 2 * progress);
}

function band(enter, start, end, exit, value) {
  return smoothstep(enter, start, value) * (1 - smoothstep(end, exit, value));
}

// Weight the tail and fins by their location in the original painting.
function whaleWeights(x, y) {
  return {
    spine: smoothstep(780, 1500, x) * smoothstep(380, 730, y),
    tail: smoothstep(1160, 1380, x) * smoothstep(620, 930, y),
    upperFin: smoothstep(1180, 1745, x) * band(310, 356, 400, 508, y),
    lowerFin: band(967, 1040, 1160, 1240, x) * smoothstep(630, 955, y),
  };
}

function boyWeights(x, y) {
  const head = band(1174, 1226, 1320, 1371, x) * (1 - smoothstep(960, 1025, y));
  return {
    head,
    hair: head * (1 - smoothstep(905, 978, y)),
    shoulder: band(1140, 1210, 1320, 1450, x) * band(982, 1010, 1055, 1110, y),
    hem: band(1050, 1095, 1170, 1300, x) * band(1086, 1138, 1220, 1268, y),
  };
}

export function createRig(texture, bounds, kind) {
  const isWhale = kind === 'whale';
  const columns = isWhale ? 32 : 28;
  const rows = isWhale ? 24 : 32;
  const stride = columns + 1;
  const vertices = new Float32Array(stride * (rows + 1) * 2);
  const uvs = new Float32Array(vertices.length);
  const indices = new Uint32Array(columns * rows * 6);
  const weights = [];

  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const index = row * stride + column;
      const u = column / columns;
      const v = row / rows;
      const x = bounds.width * u;
      const y = bounds.height * v;
      vertices[index * 2] = x;
      vertices[index * 2 + 1] = y;
      uvs[index * 2] = u;
      uvs[index * 2 + 1] = v;
      const weightsAtPoint = isWhale ? whaleWeights : boyWeights;
      weights.push({ x: bounds.x + x, y: bounds.y + y, ...weightsAtPoint(bounds.x + x, bounds.y + y) });
    }
  }

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const corner = row * stride + column;
      indices.set([
        corner, corner + 1, corner + stride,
        corner + 1, corner + stride + 1, corner + stride,
      ], (row * columns + column) * 6);
    }
  }

  const mesh = new MeshSimple({ texture, vertices, uvs, indices });
  mesh.position.set(bounds.x, bounds.y);
  mesh.eventMode = 'none';
  mesh.autoUpdate = false;
  const positionBuffer = mesh.geometry.getBuffer('aPosition');

  function poseWhale(time, { x, y, liftX, liftY, effort, divePitch, stillness, facing, size, arch, strokePhase }) {
    const phase = time * 1.08;
    const motion = 1 - stillness;
    const glide = Math.sin(phase) * motion;
    const pitch = .026 * glide + .055 * x - .032 * y + .12 * effort + divePitch;
    const pitchSin = Math.sin(pitch);
    const pitchCos = Math.cos(pitch);
    const forwardFin = Math.sin(phase - .68) * (25 + 13 * effort) * motion;
    const rearFin = Math.sin(phase - 1.03) * (18 + 8 * effort) * motion;
    const centerX = 1155 + liftX + glide * 8 + x * 9 - bounds.x;
    const centerY = 535 + liftY + Math.sin(phase + .44) * 16 * motion + y * 6 - bounds.y;

    for (let index = 0; index < weights.length; index++) {
      const vertex = weights[index];
      const stroke = phase - .45 - 1.62 * vertex.tail;
      const bend = vertex.tail * (.16 + .06 * effort) * (Math.sin(stroke) * motion + Math.sin(strokePhase - 1.8 * vertex.tail) * stillness);
      const bendSin = Math.sin(bend);
      const bendCos = Math.cos(bend);
      const tailX = vertex.x - 1472;
      const tailY = vertex.y - 738;
      const torsoX = 1472 + tailX * bendCos - tailY * bendSin;
      const torsoY = 738 + tailX * bendSin + tailY * bendCos;
      const wingX = rearFin * vertex.lowerFin;
      const wingY = forwardFin * vertex.upperFin;
      const localX = (torsoX + wingX - 1155) * facing * size;
      const bodyCurve = arch * ((vertex.x - 1155) / 560) ** 2;
      const localY = (torsoY + wingY + bodyCurve + vertex.spine * Math.sin(phase - .60) * 10 * motion - 535) * size;
      vertices[index * 2] = centerX + localX * pitchCos - localY * pitchSin;
      vertices[index * 2 + 1] = centerY + localX * pitchSin + localY * pitchCos;
    }
  }

  function poseBoy(time, { x, attention }) {
    const wind = Math.sin(time * 1.48);
    const windGust = Math.sin(time * 2.45 + .63);
    const headTilt = attention * x * .075 + wind * .009;
    const tiltCos = Math.cos(headTilt);
    const tiltSin = Math.sin(headTilt);

    for (let index = 0; index < weights.length; index++) {
      const vertex = weights[index];
      const localX = vertex.x - 1274;
      const localY = vertex.y - 1016;
      const headX = localX * tiltCos - localY * tiltSin - localX + attention * x * 3.5;
      const headY = localX * tiltSin + localY * tiltCos - localY - attention * 6;
      vertices[index * 2] = vertex.x - bounds.x + vertex.head * headX
        + vertex.hair * (wind * 4.8 + windGust * 2.8) - vertex.hem * wind * 7.5;
      vertices[index * 2 + 1] = vertex.y - bounds.y + vertex.head * headY
        + vertex.hair * windGust * 2.5 - vertex.hem * (wind * 11 + windGust * 3.5)
        - vertex.shoulder * attention * 2.4;
    }
  }

  function pose(time, { x = 0, y = 0, liftX = 0, liftY = 0, effort = 0, attention = 0, divePitch = 0, stillness = 0, facing = 1, size = 1, arch = 0, strokePhase = 0 } = {}) {
    if (isWhale) {
      poseWhale(time, { x, y, liftX, liftY, effort, divePitch, stillness, facing, size, arch, strokePhase });
    } else {
      poseBoy(time, { x, attention });
    }
    positionBuffer.update();
  }

  // Use the same triangles as the renderer so attached effects follow the warped art.
  function point(x, y, result = {}) {
    const columnPosition = clamp((x - bounds.x) / bounds.width, 0, 1) * columns;
    const rowPosition = clamp((y - bounds.y) / bounds.height, 0, 1) * rows;
    const column = Math.min(Math.floor(columnPosition), columns - 1);
    const row = Math.min(Math.floor(rowPosition), rows - 1);
    const u = columnPosition - column;
    const v = rowPosition - row;
    const corner = (row * stride + column) * 2;
    const topRight = corner + 2;
    const bottomLeft = corner + stride * 2;
    const bottomRight = bottomLeft + 2;

    if (u + v <= 1) {
      const originWeight = 1 - u - v;
      result.x = bounds.x + vertices[corner] * originWeight + vertices[topRight] * u + vertices[bottomLeft] * v;
      result.y = bounds.y + vertices[corner + 1] * originWeight + vertices[topRight + 1] * u + vertices[bottomLeft + 1] * v;
    } else {
      const farWeight = u + v - 1;
      result.x = bounds.x + vertices[bottomRight] * farWeight + vertices[topRight] * (1 - v) + vertices[bottomLeft] * (1 - u);
      result.y = bounds.y + vertices[bottomRight + 1] * farWeight + vertices[topRight + 1] * (1 - v) + vertices[bottomLeft + 1] * (1 - u);
    }
    return result;
  }

  return { mesh, pose, point };
}
