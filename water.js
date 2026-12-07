import { Mesh, MeshGeometry, Shader } from 'pixi.js';

const ART_WIDTH = 2563;
const ART_HEIGHT = 1440;
const WAVE_COUNT = 8;
const WAVE_LIFE = 2.15;

const vertex = `
in vec2 aPosition;
out vec2 vArt;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;

void main() {
  vArt = aPosition;
  vec3 position = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragment = `
in vec2 vArt;
out vec4 finalColor;
uniform sampler2D uPainting;
uniform sampler2D uBoy;
uniform vec4 uBoyBounds;
uniform vec4 uWaves[12];
uniform float uShore;
uniform float uTime;
uniform vec3 uTint;
uniform float uDaylight;

vec4 reflectionAt(vec2 position, float edge) {
  vec2 reflection = vec2(position.x, uShore + 20.0 - (position.y - uShore) * 1.58);
  vec2 uv = (reflection - uBoyBounds.xy) / uBoyBounds.zw;
  if (any(lessThan(uv, vec2(0.02))) || any(greaterThan(uv, vec2(0.98)))) return vec4(0.0);
  vec4 paint = texture(uBoy, uv) * 0.5;
  paint += texture(uBoy, uv + vec2(0.009, 0.004)) * 0.25;
  paint += texture(uBoy, uv - vec2(0.009, 0.004)) * 0.25;
  return paint * (0.18 * edge * (1.0 - smoothstep(uShore + 100.0, 1440.0, position.y)));
}

void main() {
  float depth = smoothstep(uShore, uShore + 28.0, vArt.y);
  vec2 displacement = vec2(
    sin(vArt.y * 0.086 + vArt.x * 0.003 + uTime * 1.6) * 3.0,
    sin(vArt.y * 0.052 - vArt.x * 0.008 - uTime * 1.8) * 1.3
  );
  float crests = 0.0;

  for (int i = 0; i < 12; i++) {
    vec4 wave = uWaves[i];
    if (wave.z < 0.0 || wave.z > 2.15) continue;
    vec2 delta = (vArt - wave.xy) * vec2(1.0, 3.8);
    float distanceFromTap = length(delta);
    float phase = distanceFromTap - wave.z * 182.0;
    float envelope = exp(-abs(phase) * 0.022) * exp(-wave.z * 1.08)
      * smoothstep(0.0, 0.10, wave.z) * (1.0 - smoothstep(1.65, 2.15, wave.z));
    float ripple = sin(phase * 0.115) * envelope * wave.w;
    displacement += normalize(delta + vec2(0.01)) * ripple * vec2(10.0, 5.7);
    crests += max(0.0, ripple) * 0.14;
  }

  vec2 samplePoint = vArt + clamp(displacement, vec2(-20.0), vec2(20.0)) * depth;
  vec2 uv = clamp(samplePoint, vec2(0.5, uShore + 0.5), vec2(2562.5, 1439.5)) / vec2(2563.0, 1440.0);
  vec3 paint = texture(uPainting, uv).rgb;
  vec4 reflection = reflectionAt(samplePoint, depth);
  paint = paint * (1.0 - reflection.a) + reflection.rgb * vec3(0.70, 0.89, 0.95);

  float shimmer = pow(max(0.0, sin(vArt.y * .11 + sin(vArt.x * .012) - uTime * 2.1)), 11.0);
  shimmer *= pow(max(0.0, sin(vArt.x * .025 - vArt.y * .031 + uTime * .66)), 9.0);
  paint *= uTint;
  paint += vec3(.69, .93, 1.0) * depth * (crests + shimmer * .13 * uDaylight);
  finalColor = vec4(paint * depth, depth);
}`;

export function createWater(texture, boyTexture, boy, shoreline) {
  const waves = new Float32Array((WAVE_COUNT + 4) * 4);
  const started = new Float32Array(WAVE_COUNT).fill(-WAVE_LIFE * 2);
  const tint = new Float32Array([1, 1, 1]);
  const shader = Shader.from({
    gl: { vertex, fragment },
    resources: {
      uPainting: texture.source,
      uBoy: boyTexture.source,
      waterUniforms: {
        uBoyBounds: { value: new Float32Array([boy.x, boy.y, boy.width, boy.height]), type: 'vec4<f32>' },
        uWaves: { value: waves, type: 'vec4<f32>', size: WAVE_COUNT + 4 },
        uShore: { value: shoreline, type: 'f32' },
        uTime: { value: 0, type: 'f32' },
        uTint: { value: tint, type: 'vec3<f32>' },
        uDaylight: { value: 1, type: 'f32' },
      },
    },
  });
  const mesh = new Mesh({
    shader,
    geometry: new MeshGeometry({
      positions: new Float32Array([0, shoreline, ART_WIDTH, shoreline, ART_WIDTH, ART_HEIGHT, 0, ART_HEIGHT]),
      indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
    }),
  });
  const uniforms = shader.resources.waterUniforms.uniforms;
  let next = 0;

  function splash(x, y, time, strength) {
    if (x < 0 || x > ART_WIDTH || y < shoreline || y > ART_HEIGHT) return;
    const offset = next * 4;
    waves.set([x, y, 0, strength], offset);
    started[next] = time;
    next = (next + 1) % WAVE_COUNT;
  }

  function update(time, color, night, contacts, progress) {
    contacts.forEach(({ x, y, start, strength }, index) => {
      waves.set([x, y, (progress - start) * 8, strength * 1.7], (WAVE_COUNT + index) * 4);
    });
    for (let index = 0; index < WAVE_COUNT; index++) waves[index * 4 + 2] = time - started[index];
    tint.set(color);
    uniforms.uTime = time;
    uniforms.uDaylight = 1 - night * .72;
  }

  function clear() {
    started.fill(-WAVE_LIFE * 2);
  }

  return { mesh, splash, update, clear };
}
