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
  K.surf = (nu, nv, f, { open = false, flip = null } = {}) => {
    const vs = Array.isArray(nv) ? nv : Array.from({ length: nv + 1 }, (_, i) => i / nv), cols = open ? nu + 1 : nu, pos = [], uv = [], idx = [];
    vs.forEach(v => { for (let i = 0; i < cols; i++) { const p = f(i / nu, v); pos.push(p); uv.push([i / nu, v]); } });
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu; i++) {
      const a = j * cols + i, b = j * cols + (i + 1) % cols, c = a + cols, d = b + cols;
      idx.push(a, c, b, b, c, d);
    }
    return { pos, uv, idx, flip };
  };
  K.ball = (rx, ry = rx, rz = rx, n = 18) => K.surf(n, Math.max(6, Math.round(n * .6)), (u, v) => { const t = v * Math.PI, a = u * TAU; return [rx * Math.sin(t) * Math.sin(a), ry * Math.cos(t), rz * Math.sin(t) * Math.cos(a)]; });
  // a tube along points; r(t) -> radius or [side, depth]; rounded ends; up = which way "depth" faces
  K.tube = (pts, r, { n = 10, m = 12, up = [0, 0, 1], cap0 = true, cap1 = true } = {}) => {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => new Vector3(...p))), U = new Vector3(...up), R = t => { const q = typeof r === 'function' ? r(t) : r; return Array.isArray(q) ? q : [q, q]; };
    const rows = [];
    const cap = (t, s) => { for (let i = 0; i < 4; i++) { const a = (s < 0 ? i : 4 - i) / 4 * Math.PI / 2; rows.push({ t, k: Math.max(.001, Math.sin(a)), o: s * Math.cos(a) }); } };
    if (cap0) cap(0, -1);
    for (let i = 0; i <= m; i++) rows.push({ t: i / m, k: 1, o: 0 });
    if (cap1) cap(1, 1);
    if (cap1) { const tail = rows.splice(rows.length - 4, 4); for (let i = 1; i <= 4; i++) { const a = Math.PI / 2 * (1 - i / 4); tail[i - 1] = { t: 1, k: Math.max(.001, Math.sin(a)), o: Math.cos(a) }; } rows.push(...tail); }
    const fr = rows.map(q => { const c = cv.getPoint(q.t), T = cv.getTangent(q.t), s = new Vector3().crossVectors(U, T).normalize(), d = new Vector3().crossVectors(T, s), rr = R(q.t), e = Math.min(rr[0], rr[1]); return { c: c.addScaledVector(T, q.o * e), s, d, a: rr[0] * q.k, b: rr[1] * q.k, t: q.t }; });
    const part = K.surf(n, rows.map((_, i) => i), (u, i) => { const q = fr[i], x = Math.cos(u * TAU) * q.a, y = Math.sin(u * TAU) * q.b; return [q.c.x + q.s.x * x + q.d.x * y, q.c.y + q.s.y * x + q.d.y * y, q.c.z + q.s.z * x + q.d.z * y]; });
    part.uv = part.uv.map(([u, i]) => [u, fr[i].t]);
    return part;
  };
  K.fromGeo = g => { const p = g.attributes.position, pos = [], idx = []; for (let i = 0; i < p.count; i++) pos.push([p.getX(i), p.getY(i), p.getZ(i)]); if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i)); else pos.forEach((_, i) => idx.push(i)); return { pos, idx, uv: pos.map(() => [0, 0]) }; };
  K.box = (w, h, d, r = .04, seg = 2) => K.fromGeo(new THREE.RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)));
  K.cyl = (r0, r1, h, b = .02, n = 24) => K.surf(n, [0, 1, 2, 3, 4, 5, 6, 7], (u, i) => { const [r, y] = [[.001, h / 2], [r0 - b, h / 2], [r0 - b * .3, h / 2 - b * .3], [r0, h / 2 - b], [r1, -h / 2 + b], [r1 - b * .3, -h / 2 + b * .3], [r1 - b, -h / 2], [.001, -h / 2]][i]; return [r * Math.sin(u * TAU), y, r * Math.cos(u * TAU)]; });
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
  K.Mesher = class {
    constructor() { this.p = []; this.n = []; this.c = []; this.l = []; this.si = []; this.sw = []; this.i = []; }
    add(part, color, { m = null, w = null, line = 1 } = {}) {
      if (part.noLine) line = 0;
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
        const n = N[keys[i]] || [0, 1, 0], L = Math.hypot(...n) || 1, h = typeof color === 'function' ? color(q, part.uv[i]) : color, k = col(h);
        this.p.push(q[0], q[1], q[2]); this.n.push(n[0] / L, n[1] / L, n[2] / L); this.c.push(k.r, k.g, k.b); this.l.push(line);
        if (w) { let ws = w(q, part.uv[i]).filter(e => e[1] > .001).sort((a, b) => b[1] - a[1]).slice(0, 4), s = ws.reduce((a, e) => a + e[1], 0); for (let j = 0; j < 4; j++) { this.si.push(ws[j] ? ws[j][0] : 0); this.sw.push(ws[j] ? ws[j][1] / s : 0); } }
      });
      idx.forEach(i => this.i.push(base + i));
      return this;
    }
    geo() {
      const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
      g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aline', f(this.l, 1));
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
  K.toon = ({ rim = .22, map = null, vertexColors = true, color = 0xffffff, patch = null, key = '' } = {}) => {
    const m = new THREE.MeshToonMaterial({ color, vertexColors, gradientMap: ramp, map });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
        { float rimK = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.); outgoingLight += diffuseColor.rgb * rimK * ${rim.toFixed(2)} * (.5 + .5 * normal.y) * 2.; }
        #include <opaque_fragment>`);
      if (patch) patch(sh);
    };
    m.customProgramCacheKey = () => 'toon' + rim + key;
    return m;
  };
  K.ink = (t = .0065) => { // the drawn outline: a slightly bigger, darker shell seen from inside
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aline;').replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normal * ${t.toFixed(4)} * aline;`).replace('#include <project_vertex>', '#include <project_vertex>\n if (aline < .01) gl_Position = vec4(2., 2., 2., 1.);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.25)) * vec3(.34, .24, .30);');
    };
    m.customProgramCacheKey = () => 'ink' + t;
    return m;
  };
  const MAT = K.MAT = { toon: K.toon(), ink: K.ink(), inkThin: K.ink(.0045) };
  // a plain (not skinned) model with its outline
  K.model = (mesher, { ink = true, shadow = true } = {}) => {
    const g = mesher.geo(), o = new THREE.Group(), a = new THREE.Mesh(g, MAT.toon); a.castShadow = shadow; a.receiveShadow = true; o.add(a);
    if (ink) o.add(new THREE.Mesh(g, MAT.ink));
    return o;
  };
})();
