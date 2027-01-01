// Small maths used everywhere. Everything is a pure function of its inputs, so a frame can be drawn in any order.
import * as T from './vendor/three.js';
export { T };
export const PI = Math.PI, TAU = PI * 2, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, mix = lerp;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) };
export const smoother = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10) };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3), easeIn = t => Math.pow(clamp(t), 3), easeIO = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 };
/** Spring from 0 to 1 that overshoots once and settles: how cartoon poses land. t in seconds. */
export const spring = (t, freq = 3.2, damp = .42) => { if (t <= 0) return 0; const w = TAU * freq, d = damp * w, wd = w * Math.sqrt(1 - damp * damp); return 1 - Math.exp(-d * t) * (Math.cos(wd * t) + d / wd * Math.sin(wd * t)) };
/** A short hit that dies out: impacts, pops, camera jolts. */
export const ring = (t, freq = 7, decay = 7) => t < 0 ? 0 : Math.exp(-decay * t) * Math.sin(TAU * freq * t);
export const hash = (...a) => { let h = 2166136261; for (const c of a.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
export class Rng {
  constructor(s = 1) { this.s = (typeof s === 'number' ? s : hash(s)) >>> 0 || 1 }
  f() { let t = this.s += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  u(a = 0, b = 1) { return a + (b - a) * this.f() }
  i(a, b) { return Math.floor(this.u(a, b + 1)) }
  n(m = 0, s = 1) { return m + s * Math.sqrt(-2 * Math.log(1 - this.f())) * Math.cos(TAU * this.f()) }
  pick(a) { return a[Math.floor(this.f() * a.length)] }
  sign() { return this.f() < .5 ? -1 : 1 }
  chance(p) { return this.f() < p }
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = this.i(0, i);[a[i], a[j]] = [a[j], a[i]] } return a }
}
const h1 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) };
/** Smooth wandering value in -1..1, for breathing, sway and the hand-held camera. */
export const wander = (t, seed = 0) => { const q = (t, s) => { const i = Math.floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10); return lerp(h1(i + s * 57.3), h1(i + 1 + s * 57.3), u) * 2 - 1 }; return q(t, seed) * .65 + q(t * 2.17 + 9, seed + 3) * .35 };
const h3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n) };
export const noise3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = a => a * a * (3 - 2 * a), u = s(x - i), v = s(y - j), w = s(z - k), L = lerp; return L(L(L(h3(i, j, k), h3(i + 1, j, k), u), L(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v), L(L(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), L(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w) * 2 - 1 };
export const fbm = (x, y, z, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5 } return s };
export const rgb = h => { if (Array.isArray(h)) return h; const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255] };
export const hex = c => '#' + c.map(v => Math.round(clamp(v) * 255).toString(16).padStart(2, '0')).join('');
export const lin = c => rgb(c).map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)), srgb = c => c.map(v => v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055);
export const mixc = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((v, i) => lerp(v, b[i], t)) }, shade = (c, t) => hex(mixc(c, t < 0 ? '#140c1c' : '#fff6e4', Math.abs(t)));
export const hsv = (h, s, v) => { const f = n => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)) }; return [f(5), f(3), f(1)] };
/** Catmull-Rom through points of any dimension. */
export const spline = (P, n = 8, closed = false) => { const k = P.length, o = [], g = closed ? i => P[(i % k + k) % k] : i => P[clamp(i, 0, k - 1)]; for (let i = 0; i < (closed ? k : k - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; o.push(b.map((_, q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))) } } if (!closed) o.push([...P[k - 1]]); return o };
export const at = (A, t) => { const x = clamp(t) * (A.length - 1), i = Math.min(Math.floor(x), A.length - 2), f = x - i; return A.length === 1 ? A[0] : lerp(A[i], A[i + 1], f) };
export const deg = PI / 180;
