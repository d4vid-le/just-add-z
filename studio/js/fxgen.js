// Effect pictures for game skills: flipbook sheets (a grid of frames on pure
// black, like the sheets an image model draws), made by small GPU programs so
// the frames flow into each other. Also: check and fix a sheet, build a sheet
// from pictures or a video, and a transparent copy. Runs in the page, no downloads.

export const RAMPS = {
  fire:      [[0, 0, 0], [0.62, 0.07, 0.01], [1.0, 0.47, 0.06], [1.0, 0.94, 0.74]],
  frost:     [[0, 0, 0], [0.04, 0.2, 0.55], [0.36, 0.76, 1.0], [0.93, 0.98, 1.0]],
  poison:    [[0, 0, 0], [0.12, 0.36, 0.02], [0.47, 0.86, 0.1], [0.9, 1.0, 0.62]],
  arcane:    [[0, 0, 0], [0.3, 0.05, 0.56], [0.7, 0.32, 1.0], [0.96, 0.86, 1.0]],
  holy:      [[0, 0, 0], [0.56, 0.4, 0.05], [1.0, 0.85, 0.36], [1.0, 1.0, 0.9]],
  shadow:    [[0, 0, 0], [0.16, 0.03, 0.22], [0.42, 0.12, 0.52], [0.86, 0.66, 0.95]],
  blood:     [[0, 0, 0], [0.38, 0.0, 0.02], [0.78, 0.06, 0.08], [1.0, 0.62, 0.56]],
  lightning: [[0, 0, 0], [0.14, 0.2, 0.62], [0.5, 0.72, 1.0], [1.0, 1.0, 1.0]],
  heal:      [[0, 0, 0], [0.05, 0.42, 0.16], [0.42, 1.0, 0.52], [0.92, 1.0, 0.92]],
  smoke:     [[0, 0, 0], [0.22, 0.21, 0.2], [0.52, 0.5, 0.48], [0.88, 0.86, 0.84]],
  silk:      [[0, 0, 0], [0.3, 0.3, 0.34], [0.74, 0.75, 0.8], [1.0, 1.0, 1.0]],
};
export const RAMP_NAMES = { fire: 'Fire', frost: 'Frost', poison: 'Poison', arcane: 'Arcane', holy: 'Holy', shadow: 'Shadow', blood: 'Blood', lightning: 'Lightning', heal: 'Heal', smoke: 'Smoke', silk: 'Silk' };

// Every slider is 0..1; each program maps it to its own range.
// loop: 'always' (made to repeat), 'never' (one shot) or 'choice' (either).
export const PRESETS = [
  { id: 'fire-puff', name: 'Fire puff', group: 'Fire', loop: 'never', ramp: 'fire', style: 'burst',
    params: [['size', 'Size', 0.75], ['turbulence', 'Turbulence', 0.6], ['detail', 'Detail', 0.5], ['rise', 'Rise', 0.35], ['softness', 'Softness', 0.35], ['hotness', 'Hot core', 0.7]] },
  { id: 'flame', name: 'Standing flame', group: 'Fire', loop: 'always', ramp: 'fire', style: 'one', facing: 'camera', base: true,
    params: [['size', 'Height', 0.8], ['turbulence', 'Sway', 0.55], ['detail', 'Detail', 0.5], ['speed', 'Speed', 0.5], ['width', 'Width', 0.5], ['hotness', 'Hot core', 0.7]] },
  { id: 'explosion', name: 'Explosion', group: 'Fire', loop: 'never', ramp: 'fire', style: 'one',
    params: [['size', 'Size', 0.85], ['turbulence', 'Turbulence', 0.65], ['detail', 'Detail', 0.55], ['rise', 'Rise', 0.4], ['smoke', 'Smoke', 0.5], ['flash', 'Flash', 0.6]] },
  { id: 'smoke', name: 'Smoke puff', group: 'Smoke and dust', loop: 'never', ramp: 'smoke', style: 'burst', blend: 'smoke',
    params: [['size', 'Size', 0.8], ['turbulence', 'Turbulence', 0.6], ['detail', 'Detail', 0.55], ['rise', 'Rise', 0.45], ['softness', 'Softness', 0.6], ['density', 'Density', 0.6]] },
  { id: 'dust', name: 'Ground dust', group: 'Smoke and dust', loop: 'never', ramp: 'smoke', style: 'one', base: true, blend: 'smoke',
    params: [['size', 'Width', 0.85], ['turbulence', 'Turbulence', 0.55], ['detail', 'Detail', 0.5], ['height', 'Height', 0.4], ['softness', 'Softness', 0.6], ['density', 'Density', 0.6]] },
  { id: 'impact', name: 'Impact burst', group: 'Hits', loop: 'never', ramp: 'fire', style: 'one',
    params: [['size', 'Size', 0.8], ['spikes', 'Spikes', 0.5], ['sharpness', 'Sharpness', 0.6], ['ring', 'Ring', 0.6], ['flash', 'Flash', 0.7], ['turbulence', 'Breakup', 0.5]] },
  { id: 'sparks', name: 'Sparks', group: 'Hits', loop: 'never', ramp: 'fire', style: 'one',
    params: [['count', 'Count', 0.5], ['speed', 'Speed', 0.6], ['gravity', 'Gravity', 0.4], ['length', 'Streak length', 0.5], ['spread', 'Spread', 1.0], ['width', 'Thickness', 0.3]] },
  { id: 'shockwave', name: 'Shockwave ring', group: 'Hits', loop: 'never', ramp: 'arcane', style: 'one', facing: 'ground',
    params: [['size', 'Size', 0.85], ['thickness', 'Thickness', 0.4], ['breakup', 'Breakup', 0.5], ['inner', 'Inner glow', 0.3], ['ease', 'Snap', 0.5]] },
  { id: 'slash', name: 'Slash arc', group: 'Hits', loop: 'never', ramp: 'holy', style: 'one',
    params: [['size', 'Size', 0.8], ['arc', 'Arc', 0.6], ['thickness', 'Thickness', 0.4], ['trail', 'Trail', 0.6], ['streaks', 'Streaks', 0.5], ['tilt', 'Tilt', 0.35]] },
  { id: 'web', name: 'Spider web', group: 'Hits', loop: 'never', ramp: 'silk', style: 'one', facing: 'ground',
    params: [['size', 'Size', 0.85], ['spokes', 'Spokes', 0.5], ['rings', 'Rings', 0.55], ['sag', 'Sag', 0.5], ['spread', 'Spread speed', 0.6], ['linger', 'Stays', 0.6]] },
  { id: 'lightning', name: 'Lightning', group: 'Magic', loop: 'choice', ramp: 'lightning', style: 'one',
    params: [['branches', 'Branches', 0.5], ['roughness', 'Jaggedness', 0.55], ['length', 'Length', 1.0], ['glow', 'Glow', 0.5], ['core', 'Core', 0.5], ['flicker', 'Flicker', 0.5]] },
  { id: 'orb', loopDefault: true, name: 'Energy orb', group: 'Magic', loop: 'choice', ramp: 'arcane', style: 'one',
    params: [['size', 'Size', 0.7], ['turbulence', 'Plasma', 0.6], ['detail', 'Detail', 0.5], ['rim', 'Rim', 0.6], ['pulse', 'Pulse', 0.3], ['core', 'Core', 0.6]] },
  { id: 'swirl', loopDefault: true, name: 'Vortex', group: 'Magic', loop: 'choice', ramp: 'shadow', style: 'one',
    params: [['size', 'Size', 0.85], ['arms', 'Arms', 0.4], ['twist', 'Twist', 0.5], ['speed', 'Speed', 0.3], ['turbulence', 'Turbulence', 0.5], ['core', 'Core', 0.5]] },
  { id: 'beam', loopDefault: true, name: 'Light pillar', group: 'Magic', loop: 'choice', ramp: 'holy', style: 'one', base: true,
    params: [['width', 'Width', 0.4], ['turbulence', 'Turbulence', 0.5], ['speed', 'Speed', 0.5], ['streaks', 'Streaks', 0.6], ['base', 'Base glow', 0.6], ['top', 'Height', 0.5]] },
  { id: 'runes', loopDefault: true, name: 'Rune circle', group: 'Magic', loop: 'choice', ramp: 'arcane', style: 'one', facing: 'ground',
    params: [['size', 'Size', 0.85], ['rings', 'Inner ring', 0.5], ['runes', 'Runes', 0.6], ['speed', 'Turn', 0.5], ['glow', 'Glow', 0.5], ['pulse', 'Pulse', 0.3]] },
  { id: 'sparkles', loopDefault: true, name: 'Healing sparkles', group: 'Magic', loop: 'choice', ramp: 'heal', style: 'one', base: true,
    params: [['count', 'Count', 0.5], ['size', 'Size', 0.5], ['rise', 'Rise', 0.5], ['spread', 'Spread', 0.6], ['twinkle', 'Twinkle', 0.6], ['stars', 'Stars', 0.5]] },
  { id: 'frost', name: 'Frost burst', group: 'Magic', loop: 'never', ramp: 'frost', style: 'one',
    params: [['size', 'Size', 0.8], ['shards', 'Shards', 0.5], ['sharpness', 'Sharpness', 0.6], ['mist', 'Mist', 0.5], ['shatter', 'Shatter', 0.5]] },
  { id: 'bubbles', loopDefault: true, name: 'Poison bubbles', group: 'Magic', loop: 'choice', ramp: 'poison', style: 'one', base: true,
    params: [['count', 'Count', 0.5], ['size', 'Size', 0.5], ['rise', 'Rise', 0.5], ['spread', 'Spread', 0.6], ['mist', 'Mist', 0.5], ['pop', 'Pop height', 0.5]] },
];
export const presetById = id => PRESETS.find(p => p.id === id) || null;
export function defaultParams(preset) {
  return Object.fromEntries((preset ? preset.params : []).map(([k, , d]) => [k, d]));
}
export function presetLoops(preset, choice) {
  if (!preset) return false;
  return preset.loop === 'always' ? true : preset.loop === 'never' ? false : choice == null ? !!preset.loopDefault : !!choice;
}
export function gridFor(frames) {
  const cols = Math.ceil(Math.sqrt(frames));
  return { cols, rows: Math.ceil(frames / cols) };
}

// ---------------------------------------------------------------- GLSL
const HEAD = `#version 300 es
precision highp float;
uniform vec4 uCell;
uniform float uT;
uniform float uSeed;
uniform float uP[8];
uniform int uLoop;
uniform int uMode;
uniform float uGain;
uniform vec3 uRamp[4];
uniform vec4 uSeg[64];
uniform float uSegW[64];
uniform int uSegN;
uniform float uFlash;
out vec4 outColor;
const float TAU = 6.2831853;
vec3 S;
float hash11(float n) { return fract(sin(n * 127.1 + 311.7) * 43758.5453); }
float sdSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0); return length(pa - ba * h); }
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
float fbm(vec3 p, int oct) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * snoise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
float ridge(vec3 p, int oct) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * (1.0 - abs(snoise(p))); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
  return s;
}
// Noise that drifts by vel and changes at rate evo. When the sheet loops, two
// copies one period apart are blended so the last frame runs into the first.
float flow(vec2 p, vec2 vel, float evo, float t, int oct) {
  float a = fbm(vec3(p - vel * t, evo * t) + S, oct);
  if (uLoop == 0) return a;
  float b = fbm(vec3(p - vel * (t - 1.0), evo * (t - 1.0)) + S, oct);
  return ((1.0 - t) * a + t * b) / sqrt((1.0 - t) * (1.0 - t) + t * t);
}
#define P(i) uP[i]
`;

const MAIN = `
vec3 ramp(float h) {
  h = clamp(h, 0.0, 1.0) * 3.0;
  if (h < 1.0) return mix(uRamp[0], uRamp[1], h);
  if (h < 2.0) return mix(uRamp[1], uRamp[2], h - 1.0);
  return mix(uRamp[2], uRamp[3], h - 2.0);
}
void main() {
  S = vec3(uSeed * 13.17, uSeed * 7.31, uSeed * 3.77);
  vec2 uv = (gl_FragCoord.xy - uCell.xy) / uCell.zw;
  vec2 p = uv * 2.0 - 1.0;
  float h = max(fx(p, uT), 0.0) * uGain;
  h *= smoothstep(1.0, 0.95, max(abs(p.x), abs(p.y)));
  h = clamp(h, 0.0, 1.0);
  outColor = vec4(uMode == 0 ? ramp(h) : vec3(h), 1.0);
}
`;

const BODIES = {
  'fire-puff': `
float fx(vec2 p, float t) {
  float size = mix(0.5, 1.0, P(0)), turb = P(1), freq = mix(1.6, 3.8, P(2)), rise = P(3), soft = P(4), hot = P(5);
  float e = 1.0 - pow(1.0 - t, 2.0);
  vec2 q = p - vec2(0.0, -0.3 * size + rise * e * 0.45);
  float R = size * mix(0.3, 0.78, e);
  float n = flow(q * freq * vec2(1.0, 0.7), vec2(0.0, 1.6), 1.8, t, 5);
  float n2 = fbm(vec3(q * freq * 2.3, t * 3.0) + S + 5.0, 3);
  float r = length(q * vec2(1.0, 0.85 + 0.15 * smoothstep(-0.2, 0.6, q.y / R)));
  float d = 1.0 - r / R;
  float dens = d + turb * 0.55 * n + 0.15 * n2;
  float erode = smoothstep(0.35, 1.0, t) * 0.75;
  float body = smoothstep(erode, erode + 0.25 + 0.3 * soft, dens);
  float core = smoothstep(0.35, 1.0, d) * hot * (1.0 - smoothstep(0.1, 0.8, t));
  float h = body * (0.5 + 0.4 * n2 + core * 0.9) * mix(1.0, 0.55, t);
  h *= smoothstep(-0.08, 0.06, t) * (1.0 - smoothstep(0.88, 1.0, t));
  return h * 1.15;
}`,
  flame: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 1.0, P(0)), turb = P(1), freq = mix(1.6, 4.2, P(2)), speed = mix(0.8, 3.2, P(3)), width = mix(0.22, 0.6, P(4)), hot = P(5);
  float y = (p.y + 0.94) / (1.85 * size);
  float n = flow(p * freq * vec2(1.0, 0.65), vec2(0.0, speed), speed * 0.7, t, 5);
  float n2 = flow(p * freq * 2.4 + 9.0, vec2(0.0, speed * 1.7), speed, t, 3);
  float yy = clamp(y, 0.0, 1.0);
  float x = p.x + turb * 0.32 * n * yy;
  float w = width * size * pow(1.0 - yy, 0.55) * smoothstep(-0.06, 0.14, y) * (1.0 + 0.25 * n2);
  float body = 1.0 - smoothstep(w * 0.3, w + 0.02, abs(x));
  float top = 1.0 - smoothstep(0.3 + 0.35 * n2, 0.95, y + 0.22 * n);
  float inner = 1.0 - smoothstep(0.0, w + 0.02, abs(x)) * 0.6;
  float h = body * top * smoothstep(-0.04, 0.06, y) * (0.45 + hot * 1.1 * (1.0 - yy) * inner) * (0.85 + 0.35 * n2);
  return h * 1.15;
}`,
  explosion: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 1.0, P(0)), turb = P(1), freq = mix(1.3, 3.4, P(2)), rise = P(3), smoke = P(4), flash = P(5);
  float e = 1.0 - pow(1.0 - t, 3.0);
  vec2 q = p; q.y += 0.2 * size - rise * e * 0.45;
  float R = size * mix(0.2, 0.76, e);
  float r = length(q);
  float n = flow(q * freq, vec2(0.0, 1.0), 2.0, t, 5);
  float bill = ridge(vec3(q * freq * 1.5, t * 1.6) + S, 4);
  float edge = R * (1.0 + turb * 0.5 * n);
  float shape = 1.0 - smoothstep(edge * 0.55, edge, r);
  float core = 1.0 - smoothstep(0.0, edge * 0.7, r);
  float heat = 1.0 - smoothstep(0.05, 0.75, t);
  float h = shape * (mix(0.25 * smoke + 0.12, 1.0, heat) * (0.55 + 0.6 * bill) + core * heat * 0.6);
  h += exp(-r * r / max(0.002, 0.08 * size * (1.0 - t))) * flash * (1.0 - smoothstep(0.0, 0.25, t)) * 1.5;
  h -= smoothstep(0.55, 1.0, t) * (0.4 + 0.6 * (1.0 - bill)) * 0.7;
  h *= 1.0 - smoothstep(0.85, 1.0, t);
  return h;
}`,
  smoke: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 1.0, P(0)), turb = P(1), freq = mix(1.2, 3.0, P(2)), rise = P(3), soft = P(4), dens = mix(0.45, 1.2, P(5));
  float e = 1.0 - pow(1.0 - t, 1.7);
  vec2 q = p - vec2(0.0, -0.3 * size + rise * e * 0.45);
  float R = size * mix(0.28, 0.8, e);
  float n = flow(q * freq, vec2(0.0, 0.8), 1.2, t, 5);
  float bill = fbm(vec3(q * freq * 1.7, t * 1.3) + S + 2.0, 4);
  float d = 1.0 - length(q) / R;
  float body = smoothstep(0.0, 0.3 + 0.5 * soft, d + turb * 0.45 * n);
  float shade = 0.7 + 0.4 * clamp(-q.y / R, -1.0, 1.0);
  float h = body * (0.6 + 0.5 * bill) * shade * dens;
  h -= smoothstep(0.5, 1.0, t) * (0.5 + 0.5 * bill) * 0.45;
  h *= smoothstep(-0.1, 0.1, t) * (1.0 - smoothstep(0.7, 1.0, t));
  return h * 0.9;
}`,
  dust: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 1.0, P(0)), turb = P(1), freq = mix(1.4, 3.6, P(2)), height = mix(0.3, 0.8, P(3)), soft = P(4), dens = mix(0.5, 1.2, P(5));
  float e = 1.0 - pow(1.0 - t, 2.2);
  vec2 q = vec2(p.x, p.y + 0.92);
  float W = size * mix(0.35, 0.95, e), H = size * height * mix(0.4, 1.0, e) * 2.0;
  float n = flow(p * freq, vec2(0.0, 0.5), 1.2, t, 5);
  float bill = fbm(vec3(p * freq * 1.8, t * 1.4) + S + 6.0, 4);
  float d = 1.0 - length(vec2(q.x / W, q.y / H));
  float body = smoothstep(0.0, 0.25 + 0.5 * soft, d + turb * 0.4 * n) * step(-0.03, q.y);
  float h = body * (0.55 + 0.5 * bill) * dens;
  h -= smoothstep(0.4, 1.0, t) * (0.5 + 0.5 * (1.0 - bill)) * 0.6;
  h *= smoothstep(-0.1, 0.08, t) * (1.0 - smoothstep(0.78, 1.0, t));
  return h;
}`,
  impact: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 0.95, P(0)), spikes = floor(mix(5.0, 22.0, P(1))), sharp = P(2), ring = P(3), flash = P(4), brk = P(5);
  float r = length(p), a = atan(p.y, p.x);
  float e = 1.0 - pow(1.0 - t, 3.0);
  float core = exp(-r * r / (0.01 + 0.2 * e * size)) * (1.0 - smoothstep(0.0, 0.45, t)) * flash * 1.6;
  float an = fbm(vec3(cos(a) * 2.0, sin(a) * 2.0, uSeed * 0.37), 3);
  float ang = pow(abs(sin(a * spikes * 0.5 + an * 2.0)), mix(2.0, 18.0, sharp));
  float len = size * e * (0.55 + 0.45 * an);
  float rays = ang * (1.0 - smoothstep(len * 0.3, len + 0.001, r)) * (1.0 - smoothstep(0.2, 0.75, t));
  float R = size * mix(0.1, 0.92, e);
  float rg = exp(-pow((r - R) / (0.03 + 0.06 * t), 2.0)) * ring * (1.0 - smoothstep(0.3, 1.0, t));
  float n = fbm(vec3(p * 4.0, t * 3.0) + S, 3);
  rg *= mix(1.0, 0.6 + 0.8 * (0.5 + 0.5 * n), brk);
  return core + rays * 0.9 + rg * 0.8;
}`,
  sparks: `
float fx(vec2 p, float t) {
  int N = int(mix(6.0, 48.0, P(0)));
  float speed = mix(0.55, 1.0, P(1)), grav = P(2) * 1.4, len = mix(0.03, 0.3, P(3)), spread = mix(0.3, 1.0, P(4)), wid = mix(0.006, 0.022, P(5));
  float h = 0.0;
  for (int i = 0; i < 48; i++) {
    if (i >= N) break;
    float fi = float(i) + uSeed * 31.0;
    float a = 1.5708 + (hash11(fi) - 0.5) * TAU * spread;
    float life = 0.45 + 0.55 * hash11(fi + 7.7);
    float sp = speed * (0.35 + 0.65 * hash11(fi + 3.3)) * 0.9 / life;
    float tt = t / life;
    if (tt >= 1.0) continue;
    vec2 v = vec2(cos(a), sin(a)) * sp;
    vec2 pos = v * t + 0.5 * vec2(0.0, -grav) * t * t;
    vec2 vel = v + vec2(0.0, -grav) * t;
    float d = sdSeg(p, pos, pos - vel * len);
    float w = wid * (1.0 - 0.5 * tt);
    h += exp(-d * d / (w * w)) * (1.0 - smoothstep(0.55, 1.0, tt)) * (0.7 + 0.6 * hash11(fi + 9.1));
  }
  h += exp(-dot(p, p) * 60.0) * (1.0 - smoothstep(0.0, 0.2, t)) * 1.2;
  return h;
}`,
  shockwave: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 0.95, P(0)), thick = mix(0.02, 0.12, P(1)), brk = P(2), inner = P(3), ease = mix(1.5, 4.0, P(4));
  float e = 1.0 - pow(1.0 - t, ease);
  float R = size * e, r = length(p);
  float w = thick * (1.0 - 0.6 * t) + 0.008;
  float ring = exp(-pow((r - R) / w, 2.0));
  float a = atan(p.y, p.x);
  float n = fbm(vec3(cos(a) * 2.5, sin(a) * 2.5, t * 1.5) + S, 4);
  ring *= mix(1.0, smoothstep(-0.35, 0.35, n + 0.25 - t * 0.6), brk);
  float fill = (1.0 - smoothstep(0.0, R + 0.001, r)) * inner * 0.35 * (0.7 + 0.5 * fbm(vec3(p * 4.0, t) + S + 3.0, 3));
  return (ring + fill) * (1.0 - smoothstep(0.6, 1.0, t)) * smoothstep(0.0, 0.04, t) * 1.2;
}`,
  slash: `
float fx(vec2 p, float t) {
  float R = mix(0.45, 0.85, P(0)), sweep = mix(1.6, 4.7, P(1)), thick = mix(0.03, 0.14, P(2)), trail = mix(0.4, 1.0, P(3)), streak = P(4), tilt = (P(5) - 0.5) * 1.6;
  float c = cos(tilt), s = sin(tilt);
  vec2 q = mat2(c, -s, s, c) * p;
  q.y *= 1.35;
  float r = length(q), a = atan(q.y, q.x);
  float prog = clamp(t / 0.55, 0.0, 1.0);
  float head = 1.5708 + sweep * 0.5 - sweep * (1.0 - pow(1.0 - prog, 2.0));
  float behind = mod(a - head + 3.14159, TAU) - 3.14159;
  float L = sweep * trail * (0.35 + 0.65 * prog);
  if (behind < -0.05 || behind > L) return 0.0;
  float k = 1.0 - behind / L;
  float w = thick * (0.25 + 0.75 * k);
  float band = exp(-pow((r - R) / w, 2.0));
  float n = fbm(vec3(r * 18.0, behind * 2.5, t * 2.0) + S, 3);
  band *= mix(1.0, 0.55 + 0.9 * (0.5 + 0.5 * n), streak);
  float headGlow = exp(-pow(behind / 0.08, 2.0)) * smoothstep(0.0, 0.1, prog) * (1.0 - prog * 0.6);
  float h = band * pow(k, 0.8) * (1.0 + headGlow * 0.6) * smoothstep(-0.05, 0.02, behind);
  return h * (1.0 - smoothstep(0.55, 1.0, t)) * 1.3;
}`,
  web: `
float thread(float d, float w) { return exp(-pow(d / w, 2.0)) + 0.22 * exp(-pow(d / (3.5 * w), 2.0)); }
float fx(vec2 p, float t) {
  float size = mix(0.5, 0.95, P(0)), N = floor(mix(6.0, 16.0, P(1)) + 0.5), rings = floor(mix(3.0, 10.0, P(2)) + 0.5);
  float sag = mix(0.0, 0.3, P(3)), grow = mix(0.4, 0.12, P(4)), linger = mix(0.35, 0.85, P(5));
  float e = 1.0 - pow(1.0 - clamp(t / grow, 0.0, 1.0), 3.0);
  float R = size * mix(0.12, 1.0, e);
  float r = length(p);
  // Angles bent a little, the same way for spokes and rings, so the web is not too regular.
  float a0 = atan(p.y, p.x) + 3.14159;
  float a = a0 + 0.22 * sin(2.0 * a0 + S.x) + 0.12 * sin(3.0 * a0 + S.y);
  float k = 1.0 + 0.44 * cos(2.0 * a0 + S.x) + 0.36 * cos(3.0 * a0 + S.y);
  float sector = TAU / N, u = fract(a / sector);
  float w = 0.008 + 0.008 * size;
  float spoke = thread(r * sin(min(u, 1.0 - u) * sector) / k, w) * (1.0 - smoothstep(R * 0.9, R * 1.02, r));
  // Rings: threads from spoke to spoke that sag toward the middle between them.
  float c = cos(sector * 0.5) / cos((u - 0.5) * sector) * (1.0 - sag * sin(3.14159 * u));
  float gap = R / rings, q = r / (c * gap), j = floor(q + 0.5);
  float ring = thread(abs(q - j) * gap * c, w) * step(0.5, j) * step(j, rings + 0.01);
  float hub = exp(-r * r / (0.002 + 0.006 * size));
  float n = fbm(vec3(p * 5.0, 0.0) + S, 3);
  float h = max(spoke, ring * 0.85) * (0.72 + 0.4 * n) + hub * 0.9;
  // Bright as it lands, then it stays, then the threads break apart and fade.
  h *= 1.0 + 0.7 * (1.0 - smoothstep(0.0, grow * 1.3, t));
  float gone = smoothstep(linger, 1.0, t);
  h *= 1.0 - smoothstep(-0.25, 0.25, gone * 1.4 - 0.55 - 0.5 * n);
  return h * smoothstep(0.0, 0.04, t);
}`,
  lightning: `
float fx(vec2 p, float t) {
  float glow = mix(0.02, 0.1, P(3)), core = mix(0.004, 0.014, P(4));
  float c = 0.0, g = 0.0;
  for (int i = 0; i < 64; i++) {
    if (i >= uSegN) break;
    float d = sdSeg(p, uSeg[i].xy, uSeg[i].zw);
    float k = uSegW[i];
    c = max(c, k * exp(-d * d / (core * core * k * k + 1e-6)));
    g = max(g, k * exp(-d / glow));
  }
  return (c * 1.4 + g * 0.5) * uFlash;
}`,
  orb: `
float fx(vec2 p, float t) {
  float size = mix(0.4, 0.85, P(0)), turb = P(1), freq = mix(1.5, 4.0, P(2)), rim = P(3), pulses = floor(mix(0.0, 3.0, P(4)) + 0.5), core = P(5);
  float r = length(p) / size;
  float n = flow(p * freq / size, vec2(0.0), 2.2, t, 5);
  float n2 = flow(p * freq * 2.0 / size + 4.0, vec2(0.0), 3.0, t, 3);
  float inside = 1.0 - smoothstep(0.92, 1.0, r);
  float plasma = pow(clamp(0.5 + 0.5 * n * (0.6 + turb), 0.0, 1.0), 1.6);
  float fil = pow(1.0 - abs(n2), 6.0) * turb;
  float h = inside * (0.18 + 0.7 * plasma + 0.5 * fil + core * 0.8 * exp(-r * r * 4.0));
  h += rim * exp(-pow((r - 0.96) / 0.07, 2.0)) * 0.8;
  h += 0.3 * exp(-max(r - 1.0, 0.0) * 7.0) * step(1.0, r);
  h *= 0.88 + 0.12 * cos(t * TAU * pulses);
  if (uLoop == 0) h *= smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.8, 1.0, t));
  return h;
}`,
  swirl: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 0.95, P(0)), arms = floor(mix(2.0, 6.0, P(1)) + 0.5), twist = mix(1.0, 8.0, P(2)), turns = floor(mix(1.0, 3.0, P(3)) + 0.5), turb = P(4), core = P(5);
  float r = length(p) / size, a = atan(p.y, p.x);
  float spiral = sin(arms * a + twist * r * 3.0 - t * TAU * turns);
  float n = flow(p * 3.0, vec2(0.0), 1.5, t, 4);
  float s = smoothstep(0.2, 1.0, spiral + turb * n * 0.8);
  float mask = (1.0 - smoothstep(0.65, 1.0, r)) * smoothstep(0.05, 0.25, r);
  float h = s * mask * (0.6 + 0.5 * (1.0 - r)) + exp(-r * r * 18.0) * 0.8 * core;
  if (uLoop == 0) h *= smoothstep(0.0, 0.2, t) * (1.0 - smoothstep(0.75, 1.0, t));
  return h;
}`,
  beam: `
float fx(vec2 p, float t) {
  float width = mix(0.08, 0.4, P(0)), turb = P(1), speed = mix(0.8, 3.0, P(2)), streak = P(3), baseG = P(4), topY = mix(0.3, 0.95, P(5));
  float n = flow(p * vec2(3.0, 0.8), vec2(0.0, speed), speed * 0.5, t, 4);
  float n2 = flow(p * vec2(9.0, 0.6) + 3.0, vec2(0.0, speed * 1.6), speed, t, 3);
  float w = width * (1.0 + 0.25 * turb * n);
  float x = abs(p.x + 0.04 * turb * n);
  float body = exp(-pow(x / w, 2.0)) * 0.7 + exp(-pow(x / (w * 0.3), 2.0)) * 0.6;
  body *= mix(1.0, 0.6 + 0.8 * smoothstep(-0.2, 0.6, n2), streak);
  body *= 1.0 - smoothstep(topY, 1.0, (p.y + 1.0) * 0.5);
  body *= smoothstep(-0.98, -0.9, p.y);
  float base = baseG * exp(-pow(p.x / (width * 2.2), 2.0) - pow((p.y + 0.88) / 0.08, 2.0)) * 0.9;
  float h = body + base;
  if (uLoop == 0) h *= smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.8, 1.0, t));
  return h;
}`,
  runes: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 0.95, P(0)), rings = P(1), runes = P(2), turns = floor(mix(0.0, 2.0, P(3)) + 0.5), glow = P(4), pulses = floor(mix(0.0, 3.0, P(5)) + 0.5);
  float r = length(p) / size, a = atan(p.y, p.x);
  float lw = 0.014 / size;
  float h = exp(-pow((r - 0.98) / lw, 2.0)) + exp(-pow((r - 0.86) / lw, 2.0)) * 0.8;
  h += rings * exp(-pow((r - 0.55) / lw, 2.0)) * 0.8;
  float seg = 24.0;
  float cell = (a + t * TAU * turns / seg) / TAU * seg;
  float fc = fract(cell), ic = mod(floor(cell), seg);
  float v = hash11(ic + uSeed * 7.0);
  vec2 g = vec2((fc - 0.5) * 2.0, (r - 0.735) / 0.055);
  float band = step(abs(g.y), 1.0) * step(abs(g.x), 0.8);
  float stroke = exp(-pow(g.x / 0.12, 2.0));
  float bar = exp(-pow((g.y - (v - 0.5) * 1.2) / 0.16, 2.0)) * step(abs(g.x), 0.55);
  vec2 dd = g - vec2(0.45 * sign(v - 0.5), 0.55);
  float dotv = exp(-dot(dd, dd) / 0.03) * step(0.3, fract(v * 7.0));
  h += runes * band * max(max(stroke, bar), dotv) * 0.95;
  float star = 0.0;
  float b = -t * TAU * turns / 6.0;
  for (int i = 0; i < 6; i++) {
    float a0 = b + float(i) * TAU / 6.0, a1 = a0 + 2.0 * TAU / 6.0;
    vec2 A = vec2(cos(a0), sin(a0)) * 0.55, B = vec2(cos(a1), sin(a1)) * 0.55;
    star = max(star, exp(-pow(sdSeg(p / size, A, B) / lw, 2.0)));
  }
  h += rings * star * 0.7;
  h += glow * 0.35 * exp(-abs(r - 0.92) * 6.0) * step(r, 1.3);
  h *= 0.85 + 0.15 * cos(t * TAU * pulses);
  if (uLoop == 0) h *= smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.8, 1.0, t));
  return h;
}`,
  sparkles: `
float fx(vec2 p, float t) {
  int N = int(mix(6.0, 40.0, P(0)));
  float sz = mix(0.02, 0.07, P(1)), rise = mix(0.9, 1.65, P(2)), spread = mix(0.3, 0.85, P(3)), tw = P(4), starAmt = P(5);
  float h = 0.0;
  for (int i = 0; i < 40; i++) {
    if (i >= N) break;
    float fi = float(i) + uSeed * 17.0;
    float ph = fract(t + hash11(fi));
    if (uLoop == 0) { ph = t * (0.8 + 0.4 * hash11(fi + 1.0)) - hash11(fi + 2.0) * 0.4; if (ph < 0.0 || ph > 1.0) continue; }
    float x = (hash11(fi + 4.2) - 0.5) * 2.0 * spread + sin(ph * 6.0 + fi) * 0.05;
    float y = -0.85 + ph * rise * 1.1;
    vec2 d = p - vec2(x, y);
    float life = sin(3.14159 * ph);
    float twk = mix(1.0, 0.5 + 0.5 * sin(ph * 40.0 + fi * 3.0), tw);
    float s = sz * (0.6 + 0.8 * hash11(fi + 6.1));
    float dotv = exp(-dot(d, d) / (s * s * 0.35));
    float star = exp(-abs(d.x) / (s * 0.08)) * exp(-abs(d.y) / (s * 1.4)) + exp(-abs(d.y) / (s * 0.08)) * exp(-abs(d.x) / (s * 1.4));
    h += life * twk * (dotv * 0.9 + step(1.0 - starAmt, hash11(fi + 8.8)) * star * 0.8);
  }
  return h;
}`,
  frost: `
float fx(vec2 p, float t) {
  float size = mix(0.5, 0.95, P(0)), sharp = P(2), mist = P(3), shatter = P(4);
  int N = int(mix(5.0, 18.0, P(1)));
  float grow = 1.0 - pow(1.0 - clamp(t / 0.35, 0.0, 1.0), 3.0);
  float h = 0.0;
  for (int i = 0; i < 18; i++) {
    if (i >= N) break;
    float fi = float(i) + uSeed * 11.0;
    float a = (float(i) + hash11(fi) * 0.8) / float(N) * TAU;
    float L = size * (0.45 + 0.55 * hash11(fi + 2.0)) * grow;
    vec2 dir = vec2(cos(a), sin(a));
    float along = dot(p, dir), across = abs(dot(p, vec2(-dir.y, dir.x)));
    float k = clamp(along / max(L, 1e-3), 0.0, 1.0);
    float width = mix(0.07, 0.025, sharp) * size * (1.0 - k) * (0.6 + 0.8 * hash11(fi + 3.0)) + 1e-4;
    float inside = step(0.0, along) * step(along, L) * (1.0 - smoothstep(width * 0.6, width, across));
    float edge = 0.6 + 0.4 * smoothstep(width * 0.2, width * 0.7, across);
    h = max(h, inside * edge * (0.6 + 0.5 * (1.0 - k)));
  }
  float r = length(p);
  float n = fbm(vec3(p * 3.0, t) + S, 4);
  float m = mist * (1.0 - smoothstep(0.0, size * (0.4 + 0.6 * grow), r)) * (0.5 + 0.5 * n) * 0.5;
  float core = exp(-r * r * 30.0) * (1.0 - smoothstep(0.0, 0.3, t)) * 1.2;
  float shards = h * (1.0 - smoothstep(0.5, 1.0, t) * shatter * smoothstep(-0.2, 0.4, n));
  return (shards * 1.1 + m + core) * (1.0 - smoothstep(0.55, 1.0, t)) * smoothstep(0.0, 0.03, t);
}`,
  bubbles: `
float fx(vec2 p, float t) {
  int N = int(mix(5.0, 28.0, P(0)));
  float sz = mix(0.03, 0.11, P(1)), rise = mix(0.6, 1.5, P(2)), spread = mix(0.3, 0.85, P(3)), mist = P(4), popAt = mix(0.6, 0.95, P(5));
  float h = 0.0;
  for (int i = 0; i < 28; i++) {
    if (i >= N) break;
    float fi = float(i) + uSeed * 23.0;
    float ph = fract(t + hash11(fi));
    if (uLoop == 0) { ph = t - hash11(fi) * 0.5; if (ph < 0.0 || ph > 1.0) continue; }
    float x = (hash11(fi + 1.3) - 0.5) * 2.0 * spread + sin(ph * 9.0 + fi) * 0.04;
    float y = -0.8 + ph * rise * 1.1;
    float s = sz * (0.5 + 0.8 * hash11(fi + 5.5)) * smoothstep(0.0, 0.15, ph);
    float d = length(p - vec2(x, y));
    float alive = 1.0 - step(popAt, ph);
    float ring = exp(-pow((d - s) / (s * 0.18 + 0.004), 2.0));
    float fill = (1.0 - smoothstep(0.0, s + 1e-4, d)) * 0.18;
    vec2 hl = p - vec2(x - s * 0.35, y + s * 0.35);
    float spec = exp(-dot(hl, hl) / (s * s * 0.03 + 1e-5));
    float popRing = (1.0 - alive) * exp(-pow((d - s * (1.0 + (ph - popAt) * 6.0)) / (s * 0.15 + 0.004), 2.0)) * (1.0 - smoothstep(popAt, popAt + 0.08, ph));
    h += alive * (ring * 0.8 + fill + spec * 0.9) + popRing * 0.7;
  }
  float n = flow(p * 2.5, vec2(0.0, 0.5), 0.8, t, 4);
  h += mist * (1.0 - smoothstep(-0.95, -0.2, p.y)) * (0.35 + 0.3 * n) * (1.0 - smoothstep(0.4, 1.0, abs(p.x)));
  return h;
}`,
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Small seeded random numbers (same seed, same picture).
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One jagged bolt (plus branches) per frame, as line segments for the shader.
function boltSegments(frame, seed, P) {
  const rnd = rng(seed * 7919 + frame * 104729 + 17);
  const segs = [];
  const rough = 0.25 + P[1] * 0.9;
  const bottomY = 0.92 - 1.84 * (0.35 + 0.65 * P[2]);
  const bolt = (a, b, depth, w) => {
    let pts = [a, b];
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const len = Math.hypot(x1 - x0, y1 - y0) || 1e-3;
        const off = (rnd() - 0.5) * rough * len;
        next.push([(x0 + x1) / 2 - ((y1 - y0) / len) * off, (y0 + y1) / 2 + ((x1 - x0) / len) * off], pts[i + 1]);
      }
      pts = next;
    }
    for (let i = 0; i < pts.length - 1 && segs.length < 64; i++) segs.push([...pts[i], ...pts[i + 1], w]);
    return pts;
  };
  const main = bolt([(rnd() - 0.5) * 0.3, 0.92], [(rnd() - 0.5) * 0.3, bottomY], 5, 1);
  const branches = Math.round(P[0] * 4);
  for (let b = 0; b < branches && segs.length < 56; b++) {
    const s = main[4 + Math.floor(rnd() * Math.max(1, main.length - 10))];
    const ang = (rnd() < 0.5 ? -1 : 1) * (0.35 + rnd() * 0.6);
    const L = 0.2 + rnd() * 0.35;
    bolt(s, [s[0] + Math.sin(ang) * L, s[1] - Math.cos(ang) * L], 3, 0.55);
  }
  return segs;
}

// ---------------------------------------------------------------- renderer
let gl = null, glCanvas = null, quad = null;
const programs = new Map();

function context() {
  if (gl) return gl;
  glCanvas = document.createElement('canvas');
  gl = glCanvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false, alpha: false });
  if (!gl) throw new Error('This browser has no WebGL 2, so effect pictures cannot be drawn.');
  quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  return gl;
}

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error('Effect program error: ' + log);
  }
  return s;
}

function program(id) {
  if (programs.has(id)) return programs.get(id);
  const body = BODIES[id];
  if (!body) throw new Error('Unknown effect: ' + id);
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, HEAD + body + MAIN));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Effect program error: ' + gl.getProgramInfoLog(p));
  const u = {};
  for (const n of ['uCell', 'uT', 'uSeed', 'uP', 'uLoop', 'uMode', 'uGain', 'uRamp', 'uSeg', 'uSegW', 'uSegN', 'uFlash']) u[n] = gl.getUniformLocation(p, n);
  const entry = { p, u };
  programs.set(id, entry);
  return entry;
}

/** Every effect program compiles (for a self-check). Returns the ids that failed with their errors. */
export function selfTest() {
  context();
  const bad = [];
  for (const p of PRESETS) { try { program(p.id); } catch (e) { bad.push({ id: p.id, error: e.message }); } }
  return bad;
}

/**
 * Draws a flipbook sheet. spec: { preset, params {key: 0..1}, frames, cell, seed,
 * color 'color'|'heat', ramp, gain, loop }. Returns { canvas, cols, rows, ... }.
 */
export function renderSheet(spec) {
  const preset = presetById(spec.preset);
  if (!preset) throw new Error(`Unknown effect "${spec.preset}". Effects: ${PRESETS.map(p => p.id).join(', ')}`);
  const frames = Math.max(1, Math.min(64, Math.round(spec.frames || 16)));
  const cell = Math.max(32, Math.min(512, Math.round(spec.cell || 256)));
  const { cols, rows } = gridFor(frames);
  const loop = presetLoops(preset, spec.loop);
  const seed = Math.round(spec.seed ?? 1);
  const values = preset.params.map(([k, , d]) => {
    const v = spec.params && spec.params[k] != null ? +spec.params[k] : d;
    return Math.max(0, Math.min(1, isFinite(v) ? v : d));
  });
  const ramp = RAMPS[spec.ramp] || RAMPS[preset.ramp] || RAMPS.fire;
  context();
  const W = cols * cell, H = rows * cell;
  if (glCanvas.width !== W || glCanvas.height !== H) { glCanvas.width = W; glCanvas.height = H; }
  const { p, u } = program(preset.id);
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.SCISSOR_TEST);
  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.SCISSOR_TEST);
  const P8 = new Float32Array(8); P8.set(values.slice(0, 8));
  gl.uniform1fv(u.uP, P8);
  gl.uniform1f(u.uSeed, (seed % 997) + 0.5);
  gl.uniform1i(u.uLoop, loop ? 1 : 0);
  gl.uniform1i(u.uMode, spec.color === 'heat' ? 1 : 0);
  gl.uniform1f(u.uGain, Math.max(0.1, Math.min(3, spec.gain ?? 1)));
  gl.uniform3fv(u.uRamp, new Float32Array(ramp.flat()));
  const flick = rng(seed * 31 + 7);
  for (let f = 0; f < frames; f++) {
    const cx = f % cols, cy = Math.floor(f / cols);
    const x = cx * cell, y = H - (cy + 1) * cell;
    gl.viewport(x, y, cell, cell);
    gl.scissor(x, y, cell, cell);
    // one-shot: first frame t=0, last frame t=1; loop: t runs 0..1 without repeating the first frame
    gl.uniform1f(u.uT, loop ? f / frames : frames > 1 ? f / (frames - 1) : 0);
    gl.uniform4f(u.uCell, x, y, cell, cell);
    if (preset.id === 'lightning') {
      const segs = boltSegments(f, seed, values);
      const S = new Float32Array(64 * 4), Wt = new Float32Array(64);
      segs.forEach((s, i) => { S.set(s.slice(0, 4), i * 4); Wt[i] = s[4]; });
      gl.uniform4fv(u.uSeg, S);
      gl.uniform1fv(u.uSegW, Wt);
      gl.uniform1i(u.uSegN, segs.length);
      const fl = values[5];
      let flash = 1 - fl * 0.6 * flick();
      if (!loop) flash *= f < 2 ? 1.25 : Math.max(0.15, 1 - (f / frames) * 0.9) * (flick() < 0.25 ? 1.2 : 1);
      gl.uniform1f(u.uFlash, flash);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  gl.disable(gl.SCISSOR_TEST);
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  out.getContext('2d', { willReadFrequently: true }).drawImage(glCanvas, 0, 0); // read back later: kept in ordinary memory
  return {
    canvas: out, cols, rows, frames, cell, loop, seed, fps: spec.fps || 24,
    preset: preset.id, params: Object.fromEntries(preset.params.map(([k], i) => [k, +values[i].toFixed(3)])),
    color: spec.color === 'heat' ? 'heat' : 'color', ramp: spec.ramp || preset.ramp, gain: spec.gain ?? 1,
  };
}

// ---------------------------------------------------------------- sheet tools
export function canvasFrom(img) {
  if (img instanceof HTMLCanvasElement) return img;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth || img.videoWidth || img.width;
  c.height = img.naturalHeight || img.videoHeight || img.height;
  c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0);
  return c;
}

/** Guess the grid from a file name like "vfx-flame-puff-4x4.png". */
export function gridFromName(name) {
  const m = String(name || '').match(/(\d{1,2})\s*x\s*(\d{1,2})/i);
  if (!m) return null;
  const cols = +m[1], rows = +m[2];
  return cols >= 1 && rows >= 1 && cols <= 16 && rows <= 16 ? { cols, rows } : null;
}

const luma = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];

/**
 * Measures a sheet the way a game needs it: every frame inside its cell and
 * centred, black really black. Returns the numbers and a verdict.
 */
// centred: false for an effect the studio drew itself, whose frames sit where the effect puts
// them (a slash sweeps, a bolt wanders): off centre is then a note, not a problem.
export function checkSheet(img, cols, rows, { centred = true } = {}) {
  const c = canvasFrom(img);
  const W = c.width, H = c.height;
  const cw = Math.floor(W / cols), ch = Math.floor(H / rows);
  const data = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
  const frames = [];
  // Grey is counted on the outer two pixels of each cell: grey there is what shows as a square in
  // the game. A glow that comes close to the rim and fades to black at it is fine.
  let rimGrey = 0, rimN = 0, baseGrey = 0, baseN = 0;
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    let sx = 0, sy = 0, sw = 0, minX = cw, minY = ch, maxX = -1, maxY = -1, edge = 0, edgeN = 0;
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const i = ((cy * ch + y) * W + cx * cw + x) * 4;
      const l = luma(data, i);
      if (x < 2 || y < 2 || x >= cw - 2 || y >= ch - 2) {
        edgeN++; if (l > 24) edge++;
        const g = l > 3 && l <= 24 ? 1 : 0;
        if (y >= ch - 2) { baseN++; baseGrey += g; } else { rimN++; rimGrey += g; }
      }
      if (l > 12) {
        sx += x * l; sy += y * l; sw += l;
        if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
      }
    }
    const empty = sw < cw * ch * 0.4;
    const off = empty ? [0, 0] : [(sx / sw - cw / 2) / cw, (sy / sw - ch / 2) / ch];
    frames.push({
      index: cy * cols + cx, empty,
      touchesEdge: edge > edgeN * 0.02,
      offCenter: !empty && Math.hypot(off[0], off[1]) > 0.12,
      off: off.map(v => +v.toFixed(3)),
      box: empty ? null : [minX, minY, maxX - minX + 1, maxY - minY + 1],
    });
  }
  const problems = [], notes = [];
  // a ground effect (a standing flame, dust) sits on the bottom of its cell on purpose
  const full = frames.filter(f => !f.empty);
  const standing = full.length > 0 && full.filter(f => Math.abs(f.off[0]) < 0.12 && f.off[1] > 0.06).length >= full.length * 0.8;
  if (standing) {
    for (const f of frames) if (f.offCenter && Math.abs(f.off[0]) < 0.12 && f.off[1] > 0) f.offCenter = false;
    notes.push('The frames stand on the bottom of their cells, like a ground effect; that is kept.');
  }
  // A ground effect keeps its base line (mist or flame reaching the floor), so only its other three sides count.
  const greyN = rimN + (standing ? 0 : baseN);
  const grey = greyN ? (rimGrey + (standing ? 0 : baseGrey)) / greyN : 0;
  const cut = frames.filter(f => f.touchesEdge).length, offc = frames.filter(f => f.offCenter).length;
  // empty frames at the start (it has not begun) or the end (it faded out) are normal; in the middle they are not
  let lead = 0, tail = 0;
  while (lead < frames.length && frames[lead].empty) lead++;
  while (tail < frames.length - lead && frames[frames.length - 1 - tail].empty) tail++;
  const holes = frames.filter(f => f.empty).length - lead - tail;
  if (cut) problems.push(`${cut} frame${cut > 1 ? 's touch' : ' touches'} the edge of ${cut > 1 ? 'their cells' : 'its cell'} (it would be cut off in the game).`);
  if (offc && centred) problems.push(`${offc} frame${offc > 1 ? 's are' : ' is'} not centred.`);
  else if (offc) notes.push(`${offc} frame${offc > 1 ? 's sit' : ' sits'} off centre: this effect is drawn that way, and it is kept.`);
  if (holes > 0) problems.push(`${holes} empty frame${holes > 1 ? 's' : ''} in the middle (it would blink).`);
  if (grey > 0.03) problems.push(`The background is not pure black (${Math.round(grey * 100)}% of the cell edges are dark grey).`);
  if (lead === frames.length) problems.push('Every frame is empty.');
  else {
    if (tail) notes.push(`The last ${tail === 1 ? 'frame is' : tail + ' frames are'} empty: fine for an effect that fades out.`);
    if (lead) notes.push(`The first ${lead === 1 ? 'frame is' : lead + ' frames are'} empty.`);
  }
  if (W % cols || H % rows) notes.push(`${W}×${H} does not split evenly into ${cols}×${rows}; the last ${W % cols} px across and ${H % rows} px down are left out.`);
  return {
    width: W, height: H, cols, rows, cell: [cw, ch], frames,
    cutOff: cut, offCenter: offc, empty: frames.filter(f => f.empty).length, holes: Math.max(0, holes), greyEdges: +grey.toFixed(3), standing,
    verdict: problems.length ? 'needs fixing' : 'good', problems, notes,
  };
}

/**
 * A fixed copy: crushes near-black to black, centres each frame on its
 * brightness, and fades every cell to black at its rim. Keeps bottom-standing
 * frames (flames) on their base line when keepBase is set.
 */
export function fixSheet(img, cols, rows, { center = true, keepBase = false, rim = 0.08, black = 7 } = {}) {
  const c = canvasFrom(img);
  const W = c.width, H = c.height;
  const cw = Math.floor(W / cols), ch = Math.floor(H / rows);
  const src = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H);
  const out = document.createElement('canvas');
  out.width = cw * cols; out.height = ch * rows;
  const ctx = out.getContext('2d');
  const dst = ctx.createImageData(out.width, out.height);
  const s = src.data, d = dst.data;
  const report = checkSheet(c, cols, rows);
  for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) {
    const f = report.frames[cy * cols + cx];
    let dx = 0, dy = 0;
    if (center && !f.empty) {
      dx = Math.round(-f.off[0] * cw);
      dy = keepBase ? 0 : Math.round(-f.off[1] * ch);
    }
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      const sxp = x - dx, syp = y - dy;
      const o = ((cy * ch + y) * out.width + cx * cw + x) * 4;
      d[o + 3] = 255;
      if (sxp < 0 || syp < 0 || sxp >= cw || syp >= ch) continue;
      const i = ((cy * ch + syp) * W + cx * cw + sxp) * 4;
      const ex = Math.min(x, cw - 1 - x) / cw, ey = Math.min(y, ch - 1 - y) / ch;
      const k = Math.min(1, Math.min(ex, keepBase && y > ch / 2 ? 1 : ey) / rim);
      const fade = k * k * (3 - 2 * k);
      for (let ch3 = 0; ch3 < 3; ch3++) {
        const v = s[i + ch3];
        d[o + ch3] = Math.max(0, Math.round(((v - black) / (255 - black)) * 255 * fade));
      }
    }
  }
  ctx.putImageData(dst, 0, 0);
  return out;
}

/** A transparent copy: alpha = brightest channel, colour divided by it (black becomes see-through). */
export function unmult(img) {
  const c = canvasFrom(img);
  const out = document.createElement('canvas');
  out.width = c.width; out.height = c.height;
  const ctx = out.getContext('2d');
  const id = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = Math.max(d[i], d[i + 1], d[i + 2]);
    if (a === 0) { d[i + 3] = 0; continue; }
    d[i] = Math.round((d[i] * 255) / a); d[i + 1] = Math.round((d[i + 1] * 255) / a); d[i + 2] = Math.round((d[i + 2] * 255) / a);
    d[i + 3] = a;
  }
  ctx.putImageData(id, 0, 0);
  return out;
}

/** Frames of a video (url) at evenly spaced times between start and end (seconds). */
export async function videoFrames(url, { count = 16, start = 0, end = null } = {}) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
  await new Promise((res, rej) => {
    v.onloadeddata = res;
    v.onerror = () => rej(new Error('This video cannot be read here. Use an MP4 or WebM, or export the shot as PNG frames.'));
  });
  const dur = v.duration || 0;
  const a = Math.max(0, Math.min(start || 0, dur));
  const b = end == null ? dur : Math.max(a, Math.min(end, dur));
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? a + ((b - a - 0.001) * i) / (count - 1) : a;
    await new Promise(res => { v.onseeked = res; v.currentTime = Math.max(0, t); });
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0);
    out.push(c);
  }
  return { frames: out, duration: dur, width: v.videoWidth, height: v.videoHeight };
}

/**
 * Builds a sheet from pictures (any size): crops all of them to the same square
 * around what is bright in any frame, lifts black to pure black, scales to the cell.
 */
export function framesToSheet(list, { frames = 16, cell = 256, black = 0.06, white = 1, crop = 'auto', margin = 0.06 } = {}) {
  if (!list.length) throw new Error('No frames.');
  const pick = [];
  for (let i = 0; i < frames; i++) pick.push(list[Math.min(list.length - 1, Math.round((i * (list.length - 1)) / Math.max(1, frames - 1)))]);
  const srcs = pick.map(canvasFrom);
  const W = srcs[0].width, H = srcs[0].height;
  let box = [0, 0, W, H];
  if (crop === 'auto') {
    let minX = W, minY = H, maxX = -1, maxY = -1;
    const thr = Math.max(12, black * 255 + 6);
    for (const c of srcs) {
      const step = Math.max(1, Math.floor(Math.min(W, H) / 400));
      const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data;
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
        if (luma(d, (y * W + x) * 4) > thr) { if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y; }
      }
    }
    if (maxX >= 0) {
      const side = Math.max(maxX - minX, maxY - minY) * (1 + margin * 2) + 2;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      box = [cx - side / 2, cy - side / 2, side, side];
    }
  } else {
    const side = Math.min(W, H);
    box = [(W - side) / 2, (H - side) / 2, side, side];
  }
  const { cols, rows } = gridFor(frames);
  const out = document.createElement('canvas');
  out.width = cols * cell; out.height = rows * cell;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, out.width, out.height);
  srcs.forEach((c, i) => ctx.drawImage(c, box[0], box[1], box[2], box[3], (i % cols) * cell, Math.floor(i / cols) * cell, cell, cell));
  const id = ctx.getImageData(0, 0, out.width, out.height);
  const d = id.data, lo = black * 255, span = Math.max(1, (white - black) * 255);
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, Math.round(((d[i + k] - lo) / span) * 255)));
  ctx.putImageData(id, 0, 0);
  return { canvas: fixSheet(out, cols, rows, { center: false, rim: 0.05, black: 0 }), cols, rows, frames, cell };
}

/** Pixi / TexturePacker "hash" JSON for a sheet, with the studio's own settings under meta.studio. */
export function sheetJson(name, sheet, extra = {}) {
  const { cols, rows, frames } = sheet;
  const cw = Math.floor(sheet.canvas.width / cols), ch = Math.floor(sheet.canvas.height / rows);
  const out = { frames: {}, animations: { [name]: [] }, meta: { app: 'Just Add Z', version: '1', image: `${name}.png`, format: 'RGBA8888', size: { w: sheet.canvas.width, h: sheet.canvas.height }, scale: '1' } };
  for (let f = 0; f < frames; f++) {
    const key = `${name}_${String(f).padStart(3, '0')}`;
    out.frames[key] = { frame: { x: (f % cols) * cw, y: Math.floor(f / cols) * ch, w: cw, h: ch }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: cw, h: ch }, sourceSize: { w: cw, h: ch } };
    out.animations[name].push(key);
  }
  out.meta.studio = { cols, rows, frames, fps: sheet.fps || 24, loop: !!sheet.loop, background: 'black', blend: 'additive', ...extra };
  return out;
}
