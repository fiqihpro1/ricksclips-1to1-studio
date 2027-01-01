// Camera language. Every type is a continuous move: it drifts from the first to the last frame and never stands still.
import { T, V3, PI, clamp, lerp, smooth, smoother, spring, deg } from './util.js';
/** Where captions and subjects sit in a tall and in a wide picture. */
export const aspects = asp => asp < 1 ? { f: 1, g: 1, y: 0, cap: new T.Vector4(.5, .300, 1, .1354) } : { f: 1.32, g: .60, y: .02, cap: new T.Vector4(.5, .125, .5625, .2407) };
/** Frames a box: f / g = share of the picture height / width it may fill, y = how far down its middle sits. */
const fit = (x, names, part, o) => {
  const { film, n } = x, q = x.q, hi = q.headroom ??= (q.marks || []).some(m => ['bars', 'dial', 'info', 'news', 'measure', 'thought', 'bubble'].includes(m.kind)) ? 1 : 0, A = hi ? { ...x.A, f: x.A.f * .90, y: x.A.y + .065 } : x.A; let B = film.bounds(names, x.t, o.az, part, n); if (!o.glue) { const car = names.every(k => film.E[k].kind === 'vehicle'), Z = film.bounds(names, car ? q.b - .01 : q.a, o.az, part, n), k = car ? .86 : .22; if (Z.c.distanceTo(B.c) > .02) { B.c.lerp(Z.c, k); B.w = lerp(B.w, Z.w, Math.max(k, .5)); B.h = lerp(B.h, Z.h, .5) } } const H = Math.max(B.h / (o.f * A.f), B.w / (o.g * A.g * x.asp), o.min || 0) * (o.k ?? 1), d = H / 2 / Math.tan(o.fov * deg / 2) + B.d / 2 * (o.depth ?? .75), e = (o.el || 0) * deg, c = B.c.clone(), pos = V3(c.x + Math.sin(o.az) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(o.az) * Math.cos(e) * d), tgt = c.clone(); tgt.y -= (.5 - o.y - A.y) * H; if (x.asp < 1) for (const k of x.on) { const E = film.E[k]; if (E.kind === 'thing' || E.kind === 'vehicle' || part === 'head') continue; const h = film.head(k, x.t, n), f = .5 + (tgt.y - h[1]) / H; tgt.y -= Math.max(0, f - .56) * H * (1 - smooth(.78, 1.05, f)) } const r = V3(Math.cos(o.az), 0, -Math.sin(o.az)); if (o.side) { tgt.addScaledVector(r, o.side * H); pos.addScaledVector(r, o.side * H * (o.slide ?? 1)) } return { pos, tgt, fov: o.fov, roll: (o.roll || 0) * deg, focus: Math.max(.5, pos.distanceTo(c) - B.d * .25), ap: o.ap ?? .02, look: c, lowest: o.lowest, H }
};
const one = (x, o) => { const e = x.film.E[x.on[0]], k = e.kind; return fit(x, x.on, x.q.cam.part || (k === 'thing' || k === 'vehicle' ? 'all' : 'head'), { f: k === 'person' ? .47 : .52, g: k === 'person' ? .80 : .86, y: .41, fov: 30, ap: k === 'vehicle' ? .02 : .045, ...o }) };
const full = (x, o) => fit(x, x.on, x.q.cam.part || 'all', { f: .68, g: .88, y: .50, fov: 37, ap: .026, ...o }), wide = (x, o) => fit(x, x.all, 'all', { f: .52, g: .95, y: .49, fov: 50, ap: .008, min: 4.0, ...o });
const swing = (x, a) => x.az + x.sg * a * deg * (.5 - x.u), ease = u => smoother(clamp(u)) * .93 + clamp(u, -.5, 1.5) * .07;
const back = (x, d = 1) => { const a = x.film.where(x.on[0], x.t, x.n), e = x.film.E[x.on[0]], A = x.film.head(x.on[0], x.t, x.n), o = x.on[1] || [...x.q.names].find(k => k !== x.on[0] && ['person', 'animal', 'vehicle'].includes(x.film.E[k].kind) && !x.film.E[k].extra) || [...x.q.names].find(k => k !== x.on[0]), B = o ? x.film.head(o, x.t, x.n) : [A[0] + Math.sin(a.yaw) * 5, A[1] - .1, A[2] + Math.cos(a.yaw) * 5]; return { A, B, e, o } };
export const LENS = {
  close: x => one(x, { az: swing(x, 15), el: lerp(3, 0, x.u), k: lerp(1.13, .93, x.u) }),
  medium: x => full(x, { az: swing(x, 17), el: lerp(6, 3, x.u), k: lerp(1.12, .90, x.u) }),
  two: x => full(x, { az: swing(x, 15), el: lerp(6, 3, x.u), k: lerp(1.10, .92, x.u), f: .64, g: .93, y: .49, fov: 38 }),
  wide: x => wide(x, { az: swing(x, 20), el: lerp(13, 7, x.u), k: lerp(1.16, .92, x.u) }),
  reveal: x => x.film.blend(one(x, { az: swing(x, 24), el: 2, k: lerp(1, .94, x.u) }), wide(x, { az: swing(x, 24), el: 9, k: 1 }), ease(x.u), ease(x.u), [0, 0], 0),
  push: x => x.film.blend(wide(x, { az: swing(x, 26), el: 10, k: 1 }), one(x, { az: swing(x, 26), el: 2, k: 1.0 }), ease(x.u), ease(x.u), [0, 0], 0),
  low: x => full(x, { az: swing(x, 22), el: lerp(-13, -9, x.u), k: lerp(1.06, .88, x.u), f: .66, g: .94, y: .47, fov: 54, lowest: .20, ap: .014 }),
  ground: x => full(x, { az: swing(x, 18), el: -18, k: lerp(1.0, .80, x.u), f: .62, g: .94, y: .48, fov: 62, lowest: .10, ap: .020 }),
  top: x => wide(x, { az: swing(x, 26), el: lerp(56, 44, x.u), k: lerp(1.10, .94, x.u), f: .60, g: .90, fov: 42, min: 4.8 }),
  drone: x => wide(x, { az: swing(x, 34), el: lerp(33, 19, x.u), k: lerp(1.75, 1.10, ease(x.u)), fov: 46 }),
  crane: x => wide(x, { az: swing(x, 18), el: lerp(-3, 27, ease(x.u)), k: lerp(.86, 1.30, ease(x.u)), lowest: .4, fov: 48 }),
  follow: x => full(x, { az: swing(x, 26), el: lerp(7, 3, x.u), k: lerp(1.10, .92, x.u), f: .60, g: .90, fov: 44, glue: 1 }),
  track: x => full(x, { az: x.az, el: 4, k: 1, f: .62, g: .90, fov: 38, side: x.sg * lerp(-.22, .22, x.u), slide: 1.9 }),
  orbit: x => full(x, { az: x.az + x.sg * (x.u - .53) * Math.min(64, 40 * (x.q.b - x.q.a)) * deg, el: lerp(9, 4, x.u), k: lerp(1.04, .94, x.u), f: .62, fov: 38 }),
  insert: x => one(x, { az: swing(x, 24), el: lerp(21, 11, x.u), k: lerp(1.10, .88, x.u), f: .50, g: .84, y: .44, fov: 30, ap: .040 }),
  dutch: x => full(x, { az: swing(x, 16), el: 1, k: lerp(1.08, .88, x.u), roll: x.sg * lerp(8, 13, x.u), fov: 42 }),
  crash: x => one(x, { az: swing(x, 10), el: 1, k: lerp(2.7, 1.0, spring(x.u * (x.q.b - x.q.a) + .0, 1.9, .62)) * lerp(1, .93, x.u) }),
  over: x => { const { A, B, e } = back(x), a = Math.atan2(B[0] - A[0], B[2] - A[2]), [far, up] = x.q.past || [1, 0], s = x.sg * lerp(.56, .70, x.u) * far, b = lerp(1.95, 1.62, x.u), z = (e.kind === 'person' ? 1 : Math.max(1, e.h * .6)), pos = V3(A[0] - Math.sin(a) * b * z + Math.cos(a) * s * z, A[1] + (.20 + up) * z, A[2] - Math.cos(a) * b * z - Math.sin(a) * s * z), tgt = V3(B[0], lerp(A[1], B[1], .8) - .25, B[2]), D = pos.distanceTo(tgt); return { pos, tgt, fov: 46, roll: 0, focus: D, ap: .018, look: V3(lerp(A[0], B[0], .4), A[1] - .5, lerp(A[2], B[2], .4)) } },
  pov: x => { const { A, B, e } = back(x), a = Math.atan2(B[0] - A[0], B[2] - A[2]), D0 = Math.hypot(B[0] - A[0], B[2] - A[2]), f = Math.min(e.kind === 'person' ? .42 : e.h * .5, D0 - 2.3), pos = V3(A[0] + Math.sin(a) * f, A[1] + .05, A[2] + Math.cos(a) * f), tgt = V3(...B); pos.addScaledVector(V3().subVectors(tgt, pos).setY(0).normalize(), .35 * x.u); return { pos, tgt, fov: lerp(54, 46, x.u), roll: 0, focus: pos.distanceTo(tgt), ap: .010, look: tgt.clone(), keep: 1 } },
};
export const camNames = Object.keys(LENS);
