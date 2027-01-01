// Shapes. Every shape has rounded edges, real-world texture coordinates in metres and a small random tone,
// because perfectly sharp, perfectly even boxes are what makes a computer scene look cheap.
import { T, PI, TAU, clamp, lerp, Rng, rgb, spline, noise3, fbm } from './util.js';
import { resolve } from './surface.js';

class Grow { constructor(A, n) { this.A = A; this.a = new A(n); this.n = 0 } need(k) { if (this.n + k > this.a.length) { const b = new this.A(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b } } cut() { return this.a.slice(0, this.n) } }
const _v = new T.Vector3(), _e = new T.Euler(), _q = new T.Quaternion(), _s = new T.Vector3(), _m = new T.Matrix4();
export const M4 = (at = [0, 0, 0], rot = [0, 0, 0], s = 1) => new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(rot[0], rot[1], rot[2], 'YXZ')), Array.isArray(s) ? new T.Vector3(...s) : new T.Vector3(s, s, s));

export class Mesher {
  constructor(seed = 1) { this.r = new Rng(seed); this.P = new Grow(Float32Array, 3e4); this.N = new Grow(Float32Array, 3e4); this.U = new Grow(Float32Array, 2e4); this.C = new Grow(Uint8Array, 4e4); this.M = new Grow(Uint8Array, 4e4); this.E = new Grow(Uint8Array, 4e4); this.I = new Grow(Uint32Array, 6e4); this.nv = 0; this.X = new T.Matrix4(); this.Nm = new T.Matrix3(); this.stack = []; this.det = 1; this.use('white') }
  // ---- placing
  push(at, rot, s) { this.stack.push(this.X.clone()); this.X.multiply(at && at.isMatrix4 ? at : M4(at, rot, s)); return this._n() }
  pop() { this.X.copy(this.stack.pop()); return this._n() }
  _n() { this.Nm.getNormalMatrix(this.X); this.det = this.X.determinant() < 0 ? -1 : 1; return this }
  at(at, rot, fn, s) { this.push(at, rot, s); fn(this); return this.pop() }
  /** 0 near the action, 1 further off, 2 far away: how much detail is worth making there. Places set `far` in metres. */
  _lod(at) { if (!this.far) return 0; _v.set(at[0], at[1], at[2]).applyMatrix4(this.X); const d = Math.hypot(_v.x, _v.z); return d > this.far * 2.2 ? 2 : d > this.far ? 1 : 0 }
  // ---- surface: a name ('wood'), a colour ('#aa3322' = painted) or {tex, col, rough, metal, wear, glow, tile}
  use(m, tone) { this.s = resolve(m); this.tone = tone ?? .10; return this }
  v(p, n, uv, edge = 0, rnd = .5, tint = 1) {
    const { P, N, U, C, M, E, s } = this; P.need(3); N.need(3); U.need(2); C.need(4); M.need(4); E.need(4);
    _v.set(p[0], p[1], p[2]).applyMatrix4(this.X); P.a[P.n++] = _v.x; P.a[P.n++] = _v.y; P.a[P.n++] = _v.z;
    _v.set(n[0], n[1], n[2]).applyMatrix3(this.Nm).normalize(); N.a[N.n++] = _v.x; N.a[N.n++] = _v.y; N.a[N.n++] = _v.z;
    U.a[U.n++] = s.atlas ? uv[0] : uv[0] / s.m + s.ou; U.a[U.n++] = s.atlas ? uv[1] : uv[1] / s.m + s.ov;
    const k = tint * (1 + (rnd - .5) * 2 * this.tone); for (let i = 0; i < 3; i++) C.a[C.n++] = clamp(s.c[i] * k) * 255; C.a[C.n++] = clamp(s.glow / 8) * 255;
    M.a[M.n++] = s.layer; M.a[M.n++] = clamp(s.rough) * 255; M.a[M.n++] = clamp(s.metal) * 255; M.a[M.n++] = clamp(s.wear) * 255;
    E.a[E.n++] = edge * 255; E.a[E.n++] = rnd * 255; E.a[E.n++] = s.flag; E.a[E.n++] = 255; return this.nv++
  }
  tri(a, b, c) { const I = this.I; I.need(3); if (this.det < 0) [b, c] = [c, b]; I.a[I.n++] = a; I.a[I.n++] = b; I.a[I.n++] = c }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d) }
  // ---- solid shapes
  /** Eight corners: bottom (0-3, counter-clockwise from above, front-left first) then top. Edges are rounded by `bev`. */
  hexa(c, bev = .02, grain) {
    const F = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a), nr = a => { const l = len(a) || 1; return a.map(x => x / l) }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const rnd = this.r.f(), ou = this.r.u(0, 7), ov = this.r.u(0, 7), fi = [], ei = [], map = {};
    F.forEach((f, k) => {
      const q = f.map(i => c[i]), n = nr(cr(sub(q[2], q[0]), sub(q[3], q[1]))); let ax = sub(q[1], q[0]), ay = sub(q[3], q[0]); const along = grain === undefined ? len(ax) >= len(ay) : Math.abs(nr(ax)[grain]) > .7; let U = nr(ax), W = nr(cr(n, U)); if (!along) [U, W] = [W, U.map(x => -x)];
      const ids = [], es = []; f.forEach((i, j) => { const p = q[j], a = sub(q[(j + 1) % 4], p), b = sub(q[(j + 3) % 4], p), la = len(a), lb = len(b), ba = Math.min(bev, la * .45), bb = Math.min(bev, lb * .45), r = p.map((x, t) => x + (la ? a[t] / la * ba : 0) + (lb ? b[t] / lb * bb : 0)), uv = [r[0] * U[0] + r[1] * U[1] + r[2] * U[2] + ou, r[0] * W[0] + r[1] * W[1] + r[2] * W[2] + ov]; ids.push(this.v(r, n, uv, 0, rnd)); const e = bev > 0 ? this.v(r, n, uv, 1, rnd) : ids[j]; es.push(e); map[k + '_' + i] = e });
      this.quad(...ids); fi.push(ids); ei.push(es)
    });
    if (bev > 0) {
      const E = {}; F.forEach((f, k) => f.forEach((a, j) => { const b = f[(j + 1) % 4], key = a < b ? a + '_' + b : b + '_' + a; (E[key] ??= []).push([k, a, b]) }));
      for (const [[k, a, b], [l]] of Object.values(E)) this.quad(map[k + '_' + b], map[k + '_' + a], map[l + '_' + a], map[l + '_' + b]);
      [[0, 0, 5, 2], [1, 0, 2, 3], [2, 0, 3, 4], [3, 0, 4, 5], [4, 1, 2, 5], [5, 1, 3, 2], [6, 1, 4, 3], [7, 1, 5, 4]].forEach(([i, a, b, d]) => this.tri(map[a + '_' + i], map[b + '_' + i], map[d + '_' + i]))
    } return this
  }
  /** Box: width x, height y, depth z, centred on `at`. taper = [x, z] scale of the top. */
  box(w, h, d, at = [0, 0, 0], o = {}) {
    const far = this._lod(at), go = () => { const x = w / 2, y = h / 2, z = d / 2, [tx, tz] = o.taper || [1, 1], s = o.shift || [0, 0], f = (a, b, c, u, v, sx = 0, sz = 0) => [a * u + sx, b, c * v + sz], c = [f(-x, -y, z, 1, 1), f(x, -y, z, 1, 1), f(x, -y, -z, 1, 1), f(-x, -y, -z, 1, 1), f(-x, y, z, tx, tz, ...s), f(x, y, z, tx, tz, ...s), f(x, y, -z, tx, tz, ...s), f(-x, y, -z, tx, tz, ...s)]; this.hexa(c, far ? 0 : o.bev ?? Math.min(.02, Math.min(w, h, d) * .18), o.grain) };
    if (o.m) this.use(o.m, o.tone); return o.rot ? this.at(at, o.rot, go) : this.at(at, [0, 0, 0], go)
  }
  /** Turned shape. profile = [[radius, height], ...] bottom to top; corners sharper than ~38 degrees stay crisp. */
  lathe(prof, at = [0, 0, 0], o = {}) {
    if (o.m) this.use(o.m, o.tone); if ((o.crease ?? 40) >= 50 && !o.raw && prof.length > 3 && prof.length < 14) { const e = prof[prof.length - 1][0] < 1e-4; prof = spline(prof, 4).map(p => [Math.max(0, p[0]), p[1]]); if (e) prof[prof.length - 1][0] = 0 } const far = this._lod(at), go = () => {
      const seg = far ? Math.max(6, Math.round((o.seg ?? 24) * (far > 1 ? .4 : .62))) : o.seg ?? 24, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, k = prof.length, rnd = this.r.f(), ou = this.r.u(0, 7), N = []; let len = 0; const L = [0]; for (let i = 1; i < k; i++) { const dr = prof[i][0] - prof[i - 1][0], dy = prof[i][1] - prof[i - 1][1], l = Math.hypot(dr, dy) || 1e-6; N.push([dy / l, -dr / l]); len += l; L.push(len) }
      const rmax = Math.max(...prof.map(p => p[0])), sq = o.sq ?? 2, sup = a => { const c = Math.cos(a), s = Math.sin(a), q = sq === 2 ? 1 : Math.pow(Math.pow(Math.abs(c), sq) + Math.pow(Math.abs(s), sq), -1 / sq); return [c * q, s * q] };
      const ringOf = (i, n, e) => { const R = []; for (let j = 0; j <= seg; j++) { const a = a0 + (a1 - a0) * j / seg, [c, s] = sup(a); R.push(this.v([prof[i][0] * c, prof[i][1], prof[i][0] * s * (o.flat ?? 1)], [n[0] * Math.cos(a), n[1], n[0] * Math.sin(a) / (o.flat ?? 1)], [a * rmax + ou, L[i]], e, rnd)) } return R };
      const sm = Math.cos((o.crease ?? 40) * PI / 180); for (let i = 0; i < k - 1; i++) { const n = N[i], p = N[i - 1], q = N[i + 1], na = p && p[0] * n[0] + p[1] * n[1] > sm ? [n[0] + p[0], n[1] + p[1]] : n, nb = q && q[0] * n[0] + q[1] * n[1] > sm ? [n[0] + q[0], n[1] + q[1]] : n, e = L[i + 1] - L[i] < .03 * (o.edge ?? 1) ? 1 : 0, A = ringOf(i, na, e), B = ringOf(i + 1, nb, e); for (let j = 0; j < seg; j++) { if (prof[i][0] > 1e-5) this.tri(A[j], B[j], A[j + 1]); if (prof[i + 1][0] > 1e-5) this.tri(A[j + 1], B[j], B[j + 1]) } }
    }; return this.at(at, o.rot || [0, 0, 0], go)
  }
  cyl(r, h, at = [0, 0, 0], o = {}) { const r2 = o.r2 ?? r, b = Math.min(o.bev ?? .015, r * .3 + 1e-4, h * .3), y = h / 2; return this.lathe([[0, -y], [Math.max(0, r - b), -y], [r, -y + b], [r2, y - b], [Math.max(0, r2 - b), y], [0, y]], at, { ...o, seg: o.seg ?? (r > .5 ? 36 : r > .12 ? 24 : r > .04 ? 14 : 8) }) }
  ball(r, at = [0, 0, 0], o = {}) { const far = this._lod(at), n = far ? Math.max(4, Math.round((o.rings ?? 12) * (far > 1 ? .45 : .65))) : o.rings ?? 12, R = Array.isArray(r) ? r : [r, r, r], p = []; for (let i = 0; i <= n; i++) { const a = -PI / 2 + PI * i / n * (o.cut ?? 1); p.push([Math.max(0, Math.cos(a)), Math.sin(a)]) } if (o.m) this.use(o.m, o.tone); return this.at(at, o.rot || [0, 0, 0], () => this.push([0, 0, 0], [0, 0, 0], R).lathe(p, [0, 0, 0], { seg: o.seg ?? n * 2, crease: 80, edge: 0, raw: 1 }).pop()) }
  /** Pipe through points. r = number or list along the length. */
  tube(pts, r, o = {}) {
    if (o.m) this.use(o.m, o.tone); const P = o.raw ? pts : spline(pts, o.n ?? 6), k = P.length, far = this._lod(P[0]), seg = far ? Math.max(4, Math.round((o.seg ?? 9) * (far > 1 ? .45 : .65))) : o.seg ?? 9, rnd = this.r.f(), R = i => typeof r === 'number' ? r : (() => { const x = i / (k - 1) * (r.length - 1), a = Math.min(Math.floor(x), r.length - 2); return lerp(r[a], r[a + 1], x - a) })(); let u = null, L = 0, prev; const rings = [];
    for (let i = 0; i < k; i++) {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(k - 1, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); if (!u) u = Math.abs(t.y) < .9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0); u.sub(t.clone().multiplyScalar(u.dot(t))).normalize(); const w = t.clone().cross(u), q = R(i), ringv = []; if (i) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]);
      for (let j = 0; j <= seg; j++) { const g = TAU * j / seg, c = Math.cos(g), s = Math.sin(g) * (o.flat ?? 1), n = [u.x * c + w.x * s, u.y * c + w.y * s, u.z * c + w.z * s]; ringv.push(this.v([P[i][0] + n[0] * q, P[i][1] + n[1] * q, P[i][2] + n[2] * q], n, [L, g * q], 0, rnd)) } rings.push(ringv)
    }
    for (let i = 0; i < k - 1; i++) for (let j = 0; j < seg; j++) this.quad(rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]);
    if (o.caps !== false) for (const [i, d] of [[0, -1], [k - 1, 1]]) { const a = P[i], b = P[i === 0 ? 1 : k - 2], n = new T.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(), q = R(i), c = this.v([a[0] + n.x * q * (o.round ? .8 : 0), a[1] + n.y * q * (o.round ? .8 : 0), a[2] + n.z * q * (o.round ? .8 : 0)], [n.x, n.y, n.z], [0, 0], 0, rnd); for (let j = 0; j < seg; j++) d > 0 ? this.tri(c, rings[i][j], rings[i][j + 1]) : this.tri(c, rings[i][j + 1], rings[i][j]) }
    return this
  }
  /** Skin over a list of rings with the same number of points: car bodies, hulls, fuselages. */
  loft(rings, o = {}) {
    if (o.m) this.use(o.m, o.tone); const k = rings.length, n = rings[0].length, closed = o.closed ?? true, w = closed ? n + 1 : n, rnd = this.r.f(), g = (i, j) => rings[clamp(i, 0, k - 1)][closed ? (j + n) % n : clamp(j, 0, n - 1)], ids = []; const Lu = Array(w).fill(0), flip = o.flip ? -1 : 1;
    const NN = []; for (let i = 0; i < k; i++) { const R = []; for (let j = 0; j < w; j++) { const a = g(i - 1, j), b = g(i + 1, j), c = g(i, j - 1), d = g(i, j + 1), ex = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ey = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], nn = [(ey[1] * ex[2] - ey[2] * ex[1]) * flip, (ey[2] * ex[0] - ey[0] * ex[2]) * flip, (ey[0] * ex[1] - ey[1] * ex[0]) * flip], l = Math.hypot(...nn); R.push(l > 1e-12 ? nn.map(x => x / l) : null) } NN.push(R) }
    const nor = (i, j) => { if (NN[i][j]) return NN[i][j]; const s = [0, 0, 0]; for (let q = 0; q < w; q++) for (const e of [i - 1, i + 1]) if (NN[e]?.[q] && (q === j || !NN[i][q])) for (let z = 0; z < 3; z++) s[z] += NN[e][q][z]; for (const e of [j - 1, j + 1]) if (NN[i][e]) for (let z = 0; z < 3; z++) s[z] += NN[i][e][z]; const l = Math.hypot(...s); return l > 1e-6 ? s.map(x => x / l) : [0, 1, 0] };       // points where rows meet (poles, centres) take the mean of their neighbours
    for (let i = 0; i < k; i++) { const row = []; let lv = 0; for (let j = 0; j < w; j++) { const p = g(i, j); if (j) { const e = g(i, j - 1); lv += Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) } if (i) { const e = g(i - 1, j); Lu[j] += Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) } row.push(this.v(p, nor(i, j), [Lu[j], lv], 0, rnd, p[3] ?? 1)) } ids.push(row) }
    for (let i = 0; i < k - 1; i++) for (let j = 0; j < w - 1; j++) { if (o.skip && o.skip(i, j)) continue; flip > 0 ? this.quad(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1], ids[i + 1][j]) : this.quad(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j + 1]) }
    if (o.caps) for (const [i, s] of [[0, 1], [k - 1, -1]]) { const R = rings[i], c = [0, 1, 2].map(q => R.reduce((a, p) => a + p[q], 0) / n), a = R[0], b = R[Math.floor(n / 3)], d = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], e = [b[0] - c[0], b[1] - c[1], b[2] - c[2]]; let nn = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]; const l = (Math.hypot(...nn) || 1) * -s * flip; nn = nn.map(x => x / l); const cc = this.v(c, nn, [0, 0], 0, rnd), q = R.map(p => this.v(p, nn, [p[0], p[1]], 0, rnd)); for (let j = 0; j < n; j++) s * flip > 0 ? this.tri(cc, q[(j + 1) % n], q[j]) : this.tri(cc, q[j], q[(j + 1) % n]) } return this
  }
  /** Flat outline (x, y) pushed out along z, front face at +z. holes = list of outlines. */
  slab(pts, depth, at = [0, 0, 0], o = {}) {
    if (o.m) this.use(o.m, o.tone); const V2 = a => a.map(p => new T.Vector2(p[0], p[1])); let c = V2(pts); if (T.ShapeUtils.isClockWise(c)) c = c.reverse(); const H = (o.holes || []).map(h => { let q = V2(h); return T.ShapeUtils.isClockWise(q) ? q : q.reverse() }), F = T.ShapeUtils.triangulateShape(c, H), all = [...c, ...H.flat()], rnd = this.r.f(), ou = this.r.u(0, 5), z = depth / 2; return this.at(at, o.rot || [0, 0, 0], () => {
      const a = all.map(p => this.v([p.x, p.y, z], [0, 0, 1], o.grain ? [p.y + ou, p.x] : [p.x + ou, p.y], 0, rnd)), b = o.back === false ? null : all.map(p => this.v([p.x, p.y, -z], [0, 0, -1], [p.x + ou, p.y], 0, rnd)); for (const f of F) { this.tri(a[f[0]], a[f[1]], a[f[2]]); if (b) this.tri(b[f[0]], b[f[2]], b[f[1]]) }
      for (const L of [c, ...H]) for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l, 0], e = depth < .03 ? 1 : 0; this.quad(this.v([p.x, p.y, z], n, [0, 0], e, rnd), this.v([p.x, p.y, -z], n, [depth, 0], e, rnd), this.v([q.x, q.y, -z], n, [depth, l], e, rnd), this.v([q.x, q.y, z], n, [0, l], e, rnd)) }
    })
  }
  /** Surface from a function (u, v in 0..1) -> [x, y, z]. */
  sheet(fn, nu, nv, o = {}) {
    const R = []; for (let i = 0; i <= nu; i++) { const a = []; for (let j = 0; j <= nv; j++) a.push(fn(i / nu, j / nv)); R.push(a) } let f = o.flip ? -1 : 1; if (o.up || o.fix || Mesher.lint) { const s = [0, 0, 0], c = [0, 0, 0]; let vol = 0, ar = 0; for (const r of R) for (const p of r) for (let q = 0; q < 3; q++) c[q] += p[q] / (R.length * r.length); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = R[i][j], b = R[i][j + 1], d = R[i + 1][j + 1], e = R[i + 1][j], u = [0, 1, 2].map(q => d[q] - a[q]), v = [0, 1, 2].map(q => e[q] - b[q]), n = [(u[1] * v[2] - u[2] * v[1]), (u[2] * v[0] - u[0] * v[2]), (u[0] * v[1] - u[1] * v[0])].map(x => x * -f / -1); for (let q = 0; q < 3; q++) { s[q] += n[q]; vol += n[q] * ((a[q] + d[q]) / 2 - c[q]) } ar += Math.hypot(...n) } const ny = s[1] / (ar || 1); vol /= ar || 1; const big = Math.hypot(...s) / (ar || 1); if (o.up) { if (s[1] < 0) f = -f } else if (o.fix && Math.abs(ny) > .7) { if (ny < 0) f = -f } else if (o.fix && big < .45) { if (vol < 0) f = -f } else if (Mesher.lint) Mesher.lint({ n: s.map(x => x / (ar || 1)), vol, at: new Error().stack.split('\n').slice(2, 5).map(x => (x.match(/(\w+)\.js\?*[^:]*:(\d+):(\d+)/) || []).slice(1).join(':')).join(' < ') }) } return this.loft(R, { closed: false, ...o, flip: f < 0 })
  }
  /** One picture (sign, poster, dial) on a flat or bent card. art = region from Signs. */
  card(w, h, art, at = [0, 0, 0], o = {}) { const keep = this.s; this.s = { ...resolve('paper'), atlas: true, layer: 255, c: [1, 1, 1], rough: o.rough ?? .8, metal: 0, glow: o.glow ?? 0, wear: o.wear ?? 0, flag: o.cut ? 4 : 0 }; const t = this.tone; this.tone = 0; const [u0, v0, u1, v1] = art.uv, n = o.bend ? 10 : 1; this.at(at, o.rot || [0, 0, 0], () => { for (const sd of o.double ? [1, -1] : [1]) { const ids = []; for (let i = 0; i <= n; i++) { const a = i / n - .5, b = o.bend || 0, x = b ? Math.sin(a * b) / b * w : a * w, z = b ? (Math.cos(a * b) - 1) / b * w : 0, nn = [Math.sin(a * b) * sd, 0, Math.cos(a * b) * sd], U = sd > 0 ? lerp(u0, u1, i / n) : lerp(u0, u1, i / n); ids.push([this.v([x, -h / 2, z + sd * .002], nn, [U, v0]), this.v([x, h / 2, z + sd * .002], nn, [U, v1])]) } for (let i = 0; i < n; i++) sd > 0 ? this.quad(ids[i][0], ids[i + 1][0], ids[i + 1][1], ids[i][1]) : this.quad(ids[i + 1][0], ids[i][0], ids[i][1], ids[i + 1][1]) } }); this.s = keep; this.tone = t; return this }
  /** One picture on any surface fn(u, v) -> [x, y, z]: banners, labels round a tin, curling paper. */
  print(fn, nu, nv, art, o = {}) { const keep = this.s, tn = this.tone, [u0, v0, u1, v1] = art.uv; this.s = { ...resolve('paper'), atlas: true, layer: 255, c: [1, 1, 1], rough: o.rough ?? .8, metal: 0, glow: o.glow ?? 0, wear: 0, flag: o.cut ? 4 : 0 }; this.tone = 0; const id = [], e = .004, q = (a, b) => b.map((v, i) => v - a[i]); for (let i = 0; i <= nu; i++) { const row = []; for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = fn(u, v), a = q(fn(Math.max(0, u - e), v), fn(Math.min(1, u + e), v)), b = q(fn(u, Math.max(0, v - e)), fn(u, Math.min(1, v + e))), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; row.push(this.v(p, n.map(x => x / l), [lerp(u0, u1, u), lerp(v0, v1, v)])) } id.push(row) } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this.quad(id[i][j], id[i + 1][j], id[i + 1][j + 1], id[i][j + 1]); this.s = keep; this.tone = tn; return this }
  /** Uneven stone. */
  rock(r, at = [0, 0, 0], o = {}) { if (o.m) this.use(o.m, o.tone); const R = Array.isArray(r) ? r : [r, r * .72, r], q = this.r.u(0, 99), nu = o.n ?? 7, nv = nu * 2, f = (o.rough ?? .34); return this.at(at, o.rot || [0, this.r.u(0, 6), 0], () => this.sheet((u, v) => { const a = -PI / 2 + PI * u, b = -TAU * v, d = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)], k = 1 + f * noise3(d[0] * 1.5 + q, d[1] * 1.5, d[2] * 1.5) + f * .5 * noise3(d[0] * 3.6 + q, d[1] * 3.6, d[2] * 3.6); return [d[0] * R[0] * k, d[1] * R[1] * k, d[2] * R[2] * k] }, nu, nv)) }
  // ---- small parts
  /** Row of domed rivets or hex bolts from a to b. */
  rivets(a, b, n, r = .012, dir = [0, 0, 1], o = {}) { if (this._lod(a) > 1) return this; const k = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...dir).normalize()); if (o.m) this.use(o.m); for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1), p = a.map((x, j) => lerp(x, b[j], t)); this.push(new T.Matrix4().compose(new T.Vector3(...p), k, new T.Vector3(1, 1, 1))); o.hex ? this.lathe([[r, 0], [r, r * .8], [r * .8, r * 1.05], [0, r * 1.05]], [0, 0, 0], { seg: 6, crease: 5 }) : this.lathe([[r, 0], [r * .8, r * .5], [r * .35, r * .8], [0, r * .85]], [0, 0, 0], { seg: 7, crease: 70, edge: 0 }); this.pop() } return this }
  // ---- result
  get empty() { return this.I.n === 0 }
  geometry(smoothNormals = false) {
    const g = new T.BufferGeometry(), A = (n, B, k, norm) => g.setAttribute(n, new T.BufferAttribute(B.cut(), k, norm)); A('position', this.P, 3); A('normal', this.N, 3); A('uv', this.U, 2); A('aCol', this.C, 4, true); A('aMat', this.M, 4, true); A('aExt', this.E, 4, true); g.setIndex(new T.BufferAttribute(this.I.cut(), 1)); if (smoothNormals) weld(g); return g
  }
}
/** Averages normals of points that share a place, so an ink outline has no gaps at corners. */
export function weld(g, d = 1e4) { const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, m = new Map(), id = new Int32Array(n), S = []; for (let i = 0; i < n; i++) { const k = Math.round(P[3 * i] * d) + '_' + Math.round(P[3 * i + 1] * d) + '_' + Math.round(P[3 * i + 2] * d); let j = m.get(k); if (j === undefined) { m.set(k, j = S.length); S.push([0, 0, 0]) } id[i] = j; const s = S[j]; s[0] += N[3 * i]; s[1] += N[3 * i + 1]; s[2] += N[3 * i + 2] } const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const s = S[id[i]], l = Math.hypot(...s) || 1; o[3 * i] = s[0] / l; o[3 * i + 1] = s[1] / l; o[3 * i + 2] = s[2] / l } g.setAttribute('aSm', new T.BufferAttribute(o, 3)); return g }

/** The same vertices cut into patches of ground, so that only what the lens (or the sun) can see is drawn. */
export function chunks(g, min = 5000) {
  const P = g.attributes.position.array, I = g.index.array, n = I.length / 3; if (n < min) return [g]; const K = new Float64Array(n), M = new Map(); for (let i = 0; i < n; i++) { const a = 3 * I[3 * i], b = 3 * I[3 * i + 1], c = 3 * I[3 * i + 2], x = (P[a] + P[b] + P[c]) / 3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3, d = Math.max(Math.abs(x), Math.abs(z)), s = d < 24 ? 8 : d < 72 ? 24 : 96, k = K[i] = s * 1e6 + (Math.floor(x / s) + 500) * 1000 + Math.floor(z / s) + 500; M.set(k, (M.get(k) || 0) + 1) }
  const out = []; for (const [k, c] of M) M.set(k, { I: new Uint32Array(c * 3), n: 0, lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9] }); for (let i = 0; i < n; i++) { const q = M.get(K[i]); for (let j = 0; j < 3; j++) { const v = I[3 * i + j]; q.I[q.n++] = v; for (let a = 0; a < 3; a++) { const p = P[3 * v + a]; if (p < q.lo[a]) q.lo[a] = p; if (p > q.hi[a]) q.hi[a] = p } } }
  for (const q of M.values()) { const h = new T.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(new T.BufferAttribute(q.I, 1)); h.boundingBox = new T.Box3(new T.Vector3(...q.lo), new T.Vector3(...q.hi)); h.boundingSphere = h.boundingBox.getBoundingSphere(new T.Sphere()); out.push(h) } return out
}
