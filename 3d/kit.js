/* Twirl Town 3D - shape kit: every model is built in code from smooth surfaces, coloured per vertex,
   shaded like a cartoon and given a soft drawn outline. */
'use strict';
(function () {
  const K = window.K3 = {};
  const { Color, Matrix4, Vector3 } = THREE;
  const TAU = Math.PI * 2;
  K.TAU = TAU;
  K.clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.smooth = (a, b, x) => { const t = K.clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  K.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  K.rnd = (a, b) => a + Math.random() * (b - a);
  K.pick = a => a[Math.floor(Math.random() * a.length)];
  K.mat = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new Matrix4().compose(new Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s));
  /* Colours can be fixed ('#ff88aa') or a slot filled in later: '@1' fabric with its pattern, '@2' second colour,
     '@3' skin, '@4' first colour without pattern (hair, plain parts). '@1#cccccc' = the same, tinted. */
  const tokCache = {};
  const tok = h => tokCache[h] || (tokCache[h] = h[0] === '@' ? Object.assign(h.length > 2 ? new Color(h.slice(2)) : new Color(1, 1, 1), { kind: +h[1] }) : Object.assign(new Color(h), { kind: 0 }));
  const PC = (q, n) => Math.abs(n[1]) > .8 * Math.hypot(...n) ? [q[0] / .06, q[2] / .06] : [(q[0] + q[2] * .7) / .06, q[1] / .06];
  const colCache = {};
  const col = h => colCache[h] || (colCache[h] = new Color(h));
  K.mix = (a, b, t) => '#' + col(a).clone().lerp(col(b), t).getHexString();

  /* a smooth table: rows of [key, a, b, ...] read at any key */
  K.table = rows => x => {
    const n = rows.length; if (x <= rows[0][0]) return rows[0].slice(1); if (x >= rows[n - 1][0]) return rows[n - 1].slice(1);
    let i = 0; while (x > rows[i + 1][0]) i++;
    const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(n - 1, i + 2)], t = (x - b[0]) / (c[0] - b[0]);
    return b.slice(1).map((_, k) => {
      const j = k + 1, h = c[0] - b[0];
      const m0 = (c[j] - a[j]) / ((c[0] - a[0]) || 1) * h, m1 = (d[j] - b[j]) / ((d[0] - b[0]) || 1) * h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * b[j] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[j] + (t3 - t2) * m1;
    });
  };

  /* ---------- parts: { pos, idx, uv } ---------- */
  // f(u, v) -> [x, y, z]; u goes round (closed unless open), v along
  K.lod = 0; // below 1: a lighter model with fewer corners, for the people in the background
  // K.far: screen pixels per metre at the closest a thing is ever seen. While it is set, round shapes are built no finer than
  // that view can show (the outline stays within half a pixel of the true curve), and never finer than was asked for.
  K.far = 0;
  const seg = (n, r, lo = 6) => K.far ? Math.max(lo, Math.min(n, Math.ceil(Math.PI * Math.sqrt(Math.abs(r) * K.far)))) : n;
  K.afar = (z, fn) => { const was = K.far; K.far = z; try { return fn(); } finally { K.far = was; } };
  K.surf = (nu, nv, f, { open = false, flip = null, raw = 0 } = {}) => {
    if (K.lod && !raw) { if (nu > 12) nu = Math.max(12, Math.round(nu * K.lod)); if (!Array.isArray(nv) && nv > 9) nv = Math.max(9, Math.round(nv * K.lod)); }
    const vs = Array.isArray(nv) ? nv : Array.from({ length: nv + 1 }, (_, i) => i / nv), cols = open ? nu + 1 : nu, pos = [], uv = [], idx = [];
    vs.forEach(v => { for (let i = 0; i < cols; i++) { const p = f(i / nu, v); pos.push(p); uv.push([i / nu, v]); } });
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = j * cols + (i + 1) % cols, c = a + cols, d = b + cols;
      idx.push(a, c, b, b, c, d);
    }
    return { pos, uv, idx, flip, wide: open ? null : () => K.surf(nu, nv, (u, v) => f(u >= 1 ? 0 : u, v), { open: true, flip, raw: 1 }) };
  };
  K.ball = (rx, ry = rx, rz = rx, n = 18) => (n = seg(n, Math.max(rx, ry, rz)), K.surf(n, Math.max(K.far ? 4 : 6, Math.round(n * .6)), (u, v) => { const t = v * Math.PI, a = u * TAU; return [rx * Math.sin(t) * Math.sin(a), ry * Math.cos(t), rz * Math.sin(t) * Math.cos(a)]; }));
  // a tube along points; r(t) -> radius or [side, depth]; rounded ends; up = which way "depth" faces
  K.tube = (pts, r, { n = 10, m = 12, up = [0, 0, 1], cap0 = true, cap1 = true } = {}) => {
    if (K.far) { const q = typeof r === 'function' ? [0, .25, .5, .75, 1].map(r).flat() : [r].flat(), same = typeof r !== 'function'; n = seg(n, Math.max(...q), 5); if (same && pts.length === 2) m = 1; }
    if (K.lod) { if (n > 7) n = Math.max(7, Math.round(n * K.lod)); if (m > 7) m = Math.max(7, Math.round(m * K.lod)); }
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new Vector3(...p))), U = new Vector3(...up), R = t => { const q = typeof r === 'function' ? r(t) : r; return Array.isArray(q) ? q : [q, q]; };
    const rows = [];
    const cap = (t, s) => { for (let i = 0; i < 4; i++) { const a = (s < 0 ? i : 4 - i) / 4 * Math.PI / 2; rows.push({ t, k: Math.max(.001, Math.sin(a)), o: s * Math.cos(a) }); } };
    if (cap0) cap(0, -1);
    for (let i = 0; i <= m; i++) rows.push({ t: i / m, k: 1, o: 0 });
    if (cap1) cap(1, 1);
    if (cap1) { const tail = rows.splice(rows.length - 4, 4); for (let i = 1; i <= 4; i++) { const a = Math.PI / 2 * (1 - i / 4); tail[i - 1] = { t: 1, k: Math.max(.001, Math.sin(a)), o: Math.cos(a) }; } rows.push(...tail); }
    const fr = rows.map(q => { const c = cv.getPoint(q.t), T = cv.getTangent(q.t), s = new Vector3().crossVectors(U, T).normalize(), d = new Vector3().crossVectors(T, s), rr = R(q.t), e = Math.min(rr[0], rr[1]); return { c: c.addScaledVector(T, q.o * e), s, d, a: rr[0] * q.k, b: rr[1] * q.k, t: q.t }; });
    const part = K.surf(n, rows.map((_, i) => i), (u, i) => { const q = fr[i], x = Math.cos(u * TAU) * q.a, y = Math.sin(u * TAU) * q.b; return [q.c.x + q.s.x * x + q.d.x * y, q.c.y + q.s.y * x + q.d.y * y, q.c.z + q.s.z * x + q.d.z * y]; });
    part.wide = null; part.uv = part.uv.map(([u, i]) => [u, fr[i].t]);
    return part;
  };
  K.fromGeo = g => { const p = g.attributes.position, pos = [], idx = []; for (let i = 0; i < p.count; i++) pos.push([p.getX(i), p.getY(i), p.getZ(i)]); if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i)); else pos.forEach((_, i) => idx.push(i)); return { pos, idx, uv: pos.map(() => [0, 0]) }; };
  K.box = (w, h, d, r = .04, seg = 2) => K.fromGeo(new THREE.RoundedBoxGeometry(w, h, d, K.far && r * K.far < 2 ? 1 : seg, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)));
  K.cyl = (r0, r1, h, b = .02, n = 24) => K.surf(seg(n, Math.max(r0, r1)), [0, 1, 2, 3, 4, 5, 6, 7], (u, i) => { const [r, y] = [[.001, h / 2], [r0 - b, h / 2], [r0 - b * .3, h / 2 - b * .3], [r0, h / 2 - b], [r1, -h / 2 + b], [r1 - b * .3, -h / 2 + b * .3], [r1 - b, -h / 2], [.001, -h / 2]][i]; return [r * Math.sin(u * TAU), y, r * Math.cos(u * TAU)]; });
  // a shape turned on a wheel: [[radius, y], ...]
  K.lathe = (pf, n = 24, sx = 1, sz = 1) => K.surf(seg(n, Math.max(...pf.map(q => q[0])) * Math.max(sx, sz)), pf.map((_, i) => i), (u, i) => [Math.max(.0008, pf[i][0]) * sx * Math.sin(u * TAU), pf[i][1], Math.max(.0008, pf[i][0]) * sz * Math.cos(u * TAU)]);
  K.ring = (R, r, { n = 8, m = 24, sx = 1, sz = 1, y = 0, a0 = 0, a1 = TAU } = {}) => (m = Math.max(4, Math.round(seg(m / (a1 - a0) * TAU, R * Math.max(sx, sz), 8) * (a1 - a0) / TAU)), K.tube(Array.from({ length: m + 1 }, (_, i) => { const a = K.lerp(a0, a1, i / m); return [R * sx * Math.sin(a), y, R * sz * Math.cos(a)]; }), r, { n, m, up: [0, 1, 0] }));
  // flat shapes, as points round the edge
  K.SHAPE = {
    dot: Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * TAU) * .5, Math.sin(i / 14 * TAU) * .5]),
    heart: Array.from({ length: 24 }, (_, i) => { const t = i / 24 * TAU; return [16 * Math.pow(Math.sin(t), 3) / 33, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 33 + .06]; }),
    star: Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU + Math.PI / 2, k = i % 4, r = k === 0 ? .56 : k === 2 ? .27 : .4; return [Math.cos(a) * r, Math.sin(a) * r]; }),
    flower: Array.from({ length: 30 }, (_, i) => { const a = i / 30 * TAU, r = .34 + .16 * Math.cos(a * 5); return [Math.cos(a) * r, Math.sin(a) * r]; }),
  };
  // wrap a flat shape onto a surface function
  K.decal = (f, u0, v0, shape, su, sv, lift = .004) => {
    const pts = K.SHAPE[shape], pos = [], idx = [], at = (u, v) => new Vector3(...f(u, v)), down = f(u0, v0 + .02)[1] < f(u0, v0)[1] ? -1 : 1, away = at(u0, v0).sub(at(u0 + .5, v0));
    const put = (x, y) => { const u = u0 + x * su, v = v0 + down * y * sv, p = at(u, v), a = at(u + .004, v).sub(p), b = at(u, v + .01).sub(p), n = b.cross(a).normalize(); if (n.dot(away) < 0) n.negate(); pos.push([p.x + n.x * lift, p.y + n.y * lift, p.z + n.z * lift]); };
    put(0, 0); [.5, 1].forEach(k => pts.forEach(([x, y]) => put(x * k, y * k)));
    const n = pts.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(0, 1 + i, 1 + j, 1 + i, 1 + n + i, 1 + j, 1 + j, 1 + n + i, 1 + n + j); }
    const c = new Vector3(...pos[0]), e = new Vector3(...pos[1]), g = new Vector3(...pos[2]), out = c.clone().sub(at(u0, v0)); // face outwards
    if (e.sub(c).cross(g.sub(c)).dot(out) < 0) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    return { pos, idx, uv: pos.map(() => [0, 0]), flip: false };
  };
  K.flat = (shape, s, depth = .02) => { // a puffy flat shape (cushion hearts, stars)
    const pts = K.SHAPE[shape], n = pts.length;
    const out = K.surf(n, [0, 1, 2, 3, 4, 5, 6], (u, i) => { const p = pts[Math.round(u * n) % n], q = [[0, 1], [.86, 1], [.965, .8], [1, 0], [.965, -.8], [.86, -1], [0, -1]][i]; return [p[0] * s * Math.max(q[0], .001), p[1] * s * Math.max(q[0], .001), q[1] * depth]; }); out.noLine = shape === 'heart'; return out; // (an outline would draw a crack down the middle)
  };

  /* ---------- collect parts into one mesh ---------- */
  const flipOf = p => p.flip == null ? null : p.flip;
  K.Mesher = class {
    constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.f = []; this.si = []; this.sw = []; this.i = []; }
    add(part, color, { m = null, w = null, line = 1, pc = null } = {}) {
      if (part.noLine) line = 0;
      if (pc && part.wide) { const w0 = part.wide(), old = part; part = w0; if (flipOf(old) !== null) part.flip = old.flip; } // patterns need a real seam, not a squashed last column
      const v = new Vector3(), P = part.pos.map(q => { v.set(q[0], q[1], q[2]); if (m) v.applyMatrix4(m); return [v.x, v.y, v.z]; }), idx = part.idx.slice();
      let flip = part.flip;
      if (flip == null) { // make every closed shape face outwards
        const c = [0, 0, 0]; P.forEach(q => { c[0] += q[0]; c[1] += q[1]; c[2] += q[2]; }); c.forEach((_, k) => { c[k] /= P.length; });
        let vol = 0; for (let i = 0; i < idx.length; i += 3) { const a = P[idx[i]], b = P[idx[i + 1]], d = P[idx[i + 2]]; const ax = a[0] - c[0], ay = a[1] - c[1], az = a[2] - c[2], bx = b[0] - c[0], by = b[1] - c[1], bz = b[2] - c[2], dx = d[0] - c[0], dy = d[1] - c[1], dz = d[2] - c[2]; vol += ax * (by * dz - bz * dy) - ay * (bx * dz - bz * dx) + az * (bx * dy - by * dx); }
        flip = vol < 0;
      }
      if (flip) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
      const key = q => Math.round(q[0] * 2e4) + ',' + Math.round(q[1] * 2e4) + ',' + Math.round(q[2] * 2e4), N = {}, keys = P.map(key);
      for (let i = 0; i < idx.length; i += 3) {
        const a = P[idx[i]], b = P[idx[i + 1]], d = P[idx[i + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = d[0] - a[0], wy = d[1] - a[1], wz = d[2] - a[2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        const seen = new Set([keys[idx[i]], keys[idx[i + 1]], keys[idx[i + 2]]]); if (seen.size < 3) continue;
        seen.forEach(k => { const q = N[k] || (N[k] = [0, 0, 0]); q[0] += nx; q[1] += ny; q[2] += nz; });
      }
      const base = this.p.length / 3;
      P.forEach((q, i) => {
        const n = N[keys[i]] || [0, 1, 0], L = Math.hypot(...n) || 1, h = typeof color === 'function' ? color(q, part.uv[i]) : color, k = tok(h), e = pc ? pc(part.pos[i], part.uv[i]) : PC(q, n);
        this.p.push(q[0], q[1], q[2]); this.n.push(n[0] / L, n[1] / L, n[2] / L); this.c.push(k.r, k.g, k.b); this.l.push(line); this.f.push(k.kind, e[0], e[1]);
        if (w) { let ws = w(q, part.uv[i]).filter(e => e[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4), s = ws.reduce((a, e) => a + e[1], 0); for (let j = 0; j < 4; j++) { this.si.push(ws[j] ? ws[j][0] : 0); this.sw.push(ws[j] ? ws[j][1] / s : 0); } }
      });
      idx.forEach(i => this.i.push(base + i));
      return this;
    }
    geo() {
      const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
      g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aline', f(this.l, 1)); g.setAttribute('afab', f(this.f, 3));
      if (this.si.length) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.si), 4)); g.setAttribute('skinWeight', f(this.sw, 4)); }
      g.setIndex(new THREE.BufferAttribute(this.p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
      return g;
    }
  };

  /* ---------- cartoon materials ---------- */
  const ramp = (() => { // soft-edged light steps
    const n = 64, d = new Uint8Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1); d[i] = Math.round(255 * (.30 + .42 * K.smooth(.44, .56, x) + .28 * K.smooth(.74, .84, x))); }
    const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
  })();
  /* one shader for everything: fabric patterns, skin and hair colours are uniforms, so any colour can glide to another,
     and a whole piece can fade in or out pixel by pixel */
  const PATS = ['solid', 'stripes', 'dots', 'hearts', 'stars', 'glitter', 'floral', 'plaid', 'checks', 'clouds', 'denim', 'spots', 'wood', 'tile', 'grass', 'brick'];
  const CLOTH = `
    varying vec3 vFab; varying float vGy; uniform vec3 uC1, uC2, uSkin, uG0, uG1, uG2, uG3; uniform float uPat, uGn, uCut, uInv;
    float hsh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float heartD(vec2 p) { p.x = abs(p.x); p.y += .30; if (p.y + p.x > .62) return length(p - vec2(.155, .465)) - .219; float a = max(p.x + p.y, 0.) * .5; return sqrt(min(dot(p - vec2(0., .62), p - vec2(0., .62)), dot(p - a, p - a))) * sign(p.x - p.y); }
    float starD(vec2 p) { float a = atan(p.x, p.y), r = length(p), s = 1.2566; a = mod(a + s * .5, s) - s * .5; vec2 q = r * vec2(sin(abs(a)), cos(a)); vec2 A = vec2(0., .34), B = .15 * vec2(sin(s * .5), cos(s * .5)); vec2 e = B - A, w = q - A; return (e.x * w.y - e.y * w.x) / length(e) * -1.; }
    vec3 grad4(float t) { t = clamp(t, 0., 1.) * 3.; return t < 1. ? mix(uG0, uG1, t) : t < 2. ? mix(uG1, uG2, t - 1.) : mix(uG2, uG3, t - 2.); }
    vec3 fabric(vec2 c) {
      vec3 a = uGn > .5 ? grad4(vGy) : uC1, b = uC2; float w = max(fwidth(c.y), fwidth(c.x)) * .8 + .001;
      if (uPat < .5) return a;
      if (uPat < 1.5) return mix(a, b, smoothstep(-w, w, abs(fract(c.y * .62) - .5) - .25));
      vec2 k = c; k.x += mod(floor(k.y), 2.) * .5; vec2 id = floor(k), f = fract(k) - .5;
      if (uPat < 2.5) return mix(b, a, smoothstep(-w, w, length(f) - .24));
      if (uPat < 3.5) return mix(b, a, smoothstep(-w, w, heartD(f * 1.08)));
      if (uPat < 4.5) return mix(b, a, smoothstep(-w, w, starD(f)));
      if (uPat < 5.5) { vec2 g = c * 3.2, gi = floor(g); float h = hsh(gi); vec2 o = vec2(hsh(gi + 3.), hsh(gi + 7.)) * .6 - .3; float d = length(fract(g) - .5 - o) - .10 - .13 * h; return mix(mix(a, vec3(1.), .55 + .45 * h), a, smoothstep(-w * 3., w * 3., d) * step(.35, 1.) ) ; }
      if (uPat < 6.5) { float an = atan(f.x, f.y), rr = length(f); float d = rr - (.22 + .10 * cos(an * 5.)); vec3 o = mix(b, a, smoothstep(-w, w, d)); return mix(vec3(1., .82, .25), o, smoothstep(-w, w, rr - .09)); }
      if (uPat < 7.5) { vec2 q = abs(fract(c * .5) - .5); float x = smoothstep(.14 + w, .14 - w, q.x), y = smoothstep(.14 + w, .14 - w, q.y); vec3 o = mix(a, b, (x + y) * .42); float l = max(smoothstep(.02 + w, .02, abs(q.x - .32)), smoothstep(.02 + w, .02, abs(q.y - .32))); return mix(o, b, l * .5); }
      if (uPat < 8.5) { vec2 q = step(.5, fract(c * .5)); return mix(a, b, (q.x + q.y) * .5); }
      if (uPat < 9.5) { float d = min(length(f - vec2(-.13, -.04)) - .13, min(length(f - vec2(.03, .05)) - .17, length(f - vec2(.18, -.05)) - .12)); return mix(b, a, smoothstep(-w, w, max(d, -f.y - .15))); }
      if (uPat < 10.5) { float d = abs(fract((c.x + c.y) * 1.6) - .5); return mix(a * .90, a * 1.10, smoothstep(.12, .3, d)); }
      if (uPat > 11.5) {
        if (uPat < 12.5) { float px = floor(c.x * 1.6), ry = c.y * .42 + hsh(vec2(px, 3.)) * 5., py = floor(ry); vec3 o = a * (.93 + .12 * hsh(vec2(px, py))); vec2 e = abs(vec2(fract(c.x * 1.6), fract(ry)) - .5); float g = sin(c.x * 26. + sin(c.y * 1.7 + px) * 1.6); o *= 1. - .035 * smoothstep(.3, .9, g); return mix(o, b, max(smoothstep(.47 - w, .485, e.x), smoothstep(.488 - w, .495, e.y)) * .55); }
        if (uPat < 13.5) { vec2 q = fract(c) - .5, i2 = floor(c); vec3 o = mix(a, b, mod(i2.x + i2.y, 2.) * .55); float e = max(abs(q.x), abs(q.y)); return mix(o, vec3(1.), smoothstep(.455 - w, .475, e) * .85); }
        if (uPat < 14.5) { vec2 g = c * 2.2, gi = floor(g); float h = hsh(gi); vec2 q = fract(g) - .5 - vec2(hsh(gi + 2.), hsh(gi + 9.)) * .5 + .25; float d = max(abs(q.x + q.y * .25) - .05 * (.5 - q.y), abs(q.y) - .20); vec3 o = mix(a, b, .5 + .5 * sin(c.x * .9 + sin(c.y * .7) * 1.5)); return mix(o * mix(.88, 1.12, h), o, smoothstep(-w, w, d)); }
        float by = floor(c.y * 1.7), bx = c.x * .85 + mod(by, 2.) * .5; vec2 q = abs(vec2(fract(bx), fract(c.y * 1.7)) - .5); vec3 o = a * (.94 + .1 * hsh(vec2(floor(bx), by))); return mix(o, b, max(smoothstep(.465 - w, .48, q.x), smoothstep(.42 - w, .45, q.y)));
      }
      vec2 o = vec2(hsh(id), hsh(id + 5.)) * .3 - .15; float d = length((f - o) * vec2(1., 1.35)) - .13 - .13 * hsh(id + 9.); return mix(b, a, smoothstep(-w, w, d));
    }
    vec3 cloth(vec3 vc) {
      float k = vFab.x; if (k < .5) return vc; if (k < 1.5) return vc * fabric(vFab.yz); if (k < 2.5) return vc * uC2; if (k < 3.5) return vc * uSkin;
      vec3 a = uGn > .5 ? grad4(vGy) : uC1; if (k < 4.5) return vc * a; float L = clamp((sqrt(a.r) + sqrt(a.g) + sqrt(a.b)) * .5, 0., 1.); return mix(vc * a, vec3(1., .78, .50), clamp(vFab.y, 0., 1.) * (.12 + .34 * L));
    }
    void fadeCut() { if (uCut < .999) { float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (uInv > .5 ? n < uCut : n >= uCut) discard; } }
  `;
  const uv3 = h => ({ value: new Color(h) });
  K.skin = uv3('#f9d0b4'); // shared by everything that shows her skin
  K.uni = () => ({ uC1: uv3('#ffffff'), uC2: uv3('#ffffff'), uSkin: K.skin, uG0: uv3('#ffffff'), uG1: uv3('#ffffff'), uG2: uv3('#ffffff'), uG3: uv3('#ffffff'), uPat: { value: 0 }, uGn: { value: 0 }, uGr: { value: new THREE.Vector2(.4, 1.1) }, uCut: { value: 1 }, uInv: { value: 0 } });
  // colours: '#hex' or 'g:rainbow'
  K.GRADS = { rainbow: ['#ff5e7e', '#ffe066', '#69db7c', '#9775fa'], unicorn: ['#ffb3d9', '#d0b3ff', '#a6e8ff', '#b8f5d6'], sunset: ['#ffe066', '#ffb35e', '#ff8a76', '#ff5fa2'], ocean: ['#4dabf7', '#38d9c4', '#6fe0d0', '#b8f5e6'], ombre: ['#ff9ccf', '#e59be0', '#c990f0', '#a77bff'], gold: ['#fff0a8', '#ffcf4a', '#e9b233', '#ffe58a'], galaxy: ['#2a1b5c', '#6b3fa0', '#d16ba5', '#2a1b5c'] };
  K.paint = (U, c1, c2 = '#ffffff', pat = 'solid') => { const g = c1[0] === 'g' && K.GRADS[c1.slice(2)]; U.uGn.value = g ? 1 : 0; if (g) g.forEach((c, i) => U['uG' + (3 - i)].value.set(c)); U.uC1.value.set(g ? g[1] : c1); const g2 = c2 && c2[0] === 'g' && K.GRADS[c2.slice(2)]; U.uC2.value.set(g2 ? g2[1] : c2 || '#ffffff'); U.uPat.value = Math.max(0, PATS.indexOf(pat || 'solid')); return U; };
  const VHEAD = '#include <common>\nattribute vec3 afab; varying vec3 vFab; varying float vGy; uniform vec2 uGr;', VSET = '\n vFab = afab; vGy = (position.y - uGr.x) / (uGr.y - uGr.x);';
  K.toon = ({ rim = .22, map = null, vertexColors = true, color = 0xffffff, patch = null, key = '', U = null } = {}) => {
    const m = new THREE.MeshToonMaterial({ color, vertexColors, gradientMap: ramp, map }); if (!map) m.uni = U || K.uni();
    m.onBeforeCompile = sh => {
      if (!map) { Object.assign(sh.uniforms, m.uni); sh.vertexShader = sh.vertexShader.replace('#include <common>', VHEAD).replace('#include <begin_vertex>', '#include <begin_vertex>' + VSET); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH).replace('#include <clipping_planes_fragment>', 'fadeCut();').replace('#include <color_fragment>', 'diffuseColor.rgb = cloth(vColor.rgb);'); }
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        { float rimK = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * rimK * ${rim.toFixed(2)} * (.5 + .5 * normal.y) * 2.; }
        #include <opaque_fragment>`);
      if (patch) patch(sh);
    };
    m.customProgramCacheKey = () => 'toon' + rim + key + (map ? 'm' : '');
    return m;
  };
  K.ink = (t = .0065, U = null) => { // the drawn outline: a slightly bigger, darker shell seen from inside
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }); m.uni = U || K.uni();
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, m.uni);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', VHEAD + '\nattribute float aline;').replace('#include <begin_vertex>', `#include <begin_vertex>${VSET}\n transformed += normal * ${t.toFixed(4)} * aline;`).replace('#include <project_vertex>', '#include <project_vertex>\n if (aline < .01) gl_Position = vec4(2., 2., 2., 1.);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CLOTH).replace('#include <clipping_planes_fragment>', 'fadeCut();').replace('#include <color_fragment>', 'diffuseColor.rgb = vFab.x > .5 && vFab.x < 1.5 ? vColor.rgb * uC1 : cloth(vColor.rgb);\n diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.25)) * vec3(.34, .24, .30);');
    };
    m.customProgramCacheKey = () => 'ink' + t;
    return m;
  };
  // hair: uDye = a new colour is being brushed in, only where the brush has been (adye); uGlit = glitter in it
  K.hairPair = () => {
    const U = Object.assign(K.uni(), { uE: uv3('#ffffff'), uE0: uv3('#ffffff'), uE1: uv3('#ffffff'), uE2: uv3('#ffffff'), uE3: uv3('#ffffff'), uEn: { value: 0 }, uDye: { value: 0 }, uGlit: { value: 0 }, uGlC: uv3('#ffffff'), uT: { value: 0 } });
    const patch = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float adye; varying float vDye; varying vec3 vBp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vDye = adye; vBp = position;');
      sh.fragmentShader = sh.fragmentShader.replace('void fadeCut()', `varying float vDye; varying vec3 vBp; uniform vec3 uE, uE0, uE1, uE2, uE3, uGlC; uniform float uEn, uDye, uGlit, uT;
        vec3 dyed(vec3 vc) { vec3 a = uE; if (uEn > .5) { float t = clamp(vGy, 0., 1.) * 3.; a = t < 1. ? mix(uE0, uE1, t) : t < 2. ? mix(uE1, uE2, t - 1.) : mix(uE2, uE3, t - 2.); } float L = clamp((sqrt(a.r) + sqrt(a.g) + sqrt(a.b)) * .5, 0., 1.); return mix(vc * a, vec3(1., .78, .50), clamp(vFab.y, 0., 1.) * (.12 + .34 * L)); }
        void fadeCut()`).replace('diffuseColor.rgb = cloth(vColor.rgb);', `diffuseColor.rgb = cloth(vColor.rgb);
        if (vFab.x > 4.5) { float dk = smoothstep(.28, .60, vDye); if (uDye > .5 && uDye < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, dyed(vColor.rgb), dk);
          if (uGlit > .5) { vec3 q = vBp * 78., id = floor(q); float h = hsh(id.xy + id.z * 7.31); float s = step(.86, h) * smoothstep(.46, .16, length(fract(q) - .5)) * (.45 + .55 * sin(uT * 2.6 + h * 420.)) * (uDye > 1.5 ? dk : 1.); diffuseColor.rgb = mix(diffuseColor.rgb, uGlC, clamp(s * 1.25, 0., 1.)); } }`);
    };
    return { U, toon: K.toon({ U, patch, key: 'hair' }), ink: K.ink(.0065, U) };
  };
  // what colours hair: [solid] or the four steps of a gradient, from the tips up
  K.hairCols = (c, tip) => { const g = c[0] === 'g' && K.GRADS[c.slice(2)]; if (!tip) return g ? { g: g.slice().reverse(), c: g[1] } : { g: null, c }; const top = g ? g[0] : c, mid = g ? g[1] : c; return { g: [tip, tip, mid, top], c: mid }; };
  K.pair = (t = .0065, rim) => { const U = K.uni(); return { U, toon: K.toon({ U, rim }), ink: K.ink(t, U) }; };
  const MAT = K.MAT = { toon: K.toon(), ink: K.ink(), inkThin: K.ink(.0045) };
  // a plain (not skinned) model with its outline
  // a faded copy of something, to show where it belongs
  K.ghost = g => { const o = new THREE.Group(), src = []; g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(); g.traverse(m => { if (m.isMesh && m.material && m.material.uni && m.material.side !== THREE.BackSide && m.visible) src.push(m); }); const cut = { value: .4 }; src.forEach(m => { const P = K.pair(), a = m.material.uni; ['uC1', 'uC2', 'uG0', 'uG1', 'uG2', 'uG3'].forEach(k => P.U[k].value.copy(a[k].value)); P.U.uPat.value = a.uPat.value; P.U.uGn.value = a.uGn.value; P.U.uGr.value.copy(a.uGr.value); P.U.uCut = cut; const mk2 = mt => { const q = new THREE.Mesh(m.geometry, mt); q.matrixAutoUpdate = false; q.matrix.multiplyMatrices(inv, m.matrixWorld); o.add(q); }; P.toon = K.toon({ U: P.U }); P.ink = K.ink(.0065, P.U); mk2(P.toon); mk2(P.ink); }); o.cut = cut; return o; };
  // colours given (c1, c2, pattern) -> its own paint; otherwise it shares the common one
  K.model = (mesher, { ink = true, shadow = true, c1 = null, c2, pat, geo = null } = {}) => {
    const g = geo || mesher.geo(), P = c1 ? K.pair() : MAT, o = new THREE.Group(), a = new THREE.Mesh(g, P.toon); if (c1) { K.paint(P.U, c1, c2, pat); o.uni = P.U; if (!g.boundingBox) g.computeBoundingBox(); P.U.uGr.value.set(g.boundingBox.min.y, g.boundingBox.max.y); }
    a.castShadow = shadow; a.receiveShadow = true; o.add(a);
    if (ink) o.add(new THREE.Mesh(g, P.ink));
    return o;
  };
})();
