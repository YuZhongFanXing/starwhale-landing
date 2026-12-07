export const BREACH_START = .05;
export const BREACH_END = .87;

const clamp = value => Math.min(1, Math.max(0, value));

export function cue(progress, start, end) {
  const fraction = clamp((progress - start) / (end - start));
  return fraction * fraction * (3 - 2 * fraction);
}

export function divePose(progress, mobile = false) {
  // Keep the nose aligned with the tangent through ascent, crest, and entry.
  const t = clamp((progress - BREACH_START) / (BREACH_END - BREACH_START));
  const u = 1 - t;
  const x = 2220 * u ** 3 + 3 * u ** 2 * t * 2020 + 3 * u * t ** 2 * 625 + 390 * t ** 3;
  const y = 1740 * u ** 3 + 3 * u ** 2 * t * -185 + 3 * u * t ** 2 * 30 + 1700 * t ** 3;
  const dx = 200 * u ** 2 + 2790 * u * t + 235 * t ** 2;
  const dy = -1925 * u ** 2 + 430 * u * t + 1670 * t ** 2;
  const descent = cue(t, .46, .91);
  return {
    liftX: x - 1155,
    liftY: y - 535,
    size: mobile ? .61 : .76,
    divePitch: -.47 - Math.atan2(dy, dx) * .83,
    stillness: 1,
    arch: -78 * descent,
    strokePhase: 2.4 + t * 8.1,
  };
}

