/* Twirl Town 3D - how things move: water that hits her and runs off, waves in the bath and the sink, cloth that drapes over her,
   and hands that really take hold of what she uses. Small enough for an older tablet: it only works while something is wet or moving. */
'use strict';
(function () {
  const G = window.G3, K = window.K3, girl = G.girl, { clamp, lerp, smooth, damp, rnd } = K, { Vector3, Quaternion } = THREE, V = G.V, sin = Math.sin, cos = Math.cos, PI = Math.PI;

  /* ---------- her body, as a handful of round shapes that water and cloth can touch ---------- */
  const CAPS = [ // bone, from, to, thickness, name
    ['head', [0, .36, -.01], [0, .37, -.01], .375, 'head'], ['head', [0, .44, -.07], [0, .45, -.07], .405, 'head'], ['chest', [0, .16, 0], [0, .22, .01], .055, 'body'],
    ['chest', [-.045, .06, 0], [.045, .06, 0], .088, 'body'], ['hips', [-.030, .02, 0], [.030, .02, 0], .108, 'body'], ['spine', [0, .02, 0], [0, .14, 0], .106, 'body'],
    ...['L', 'R'].flatMap(s => [['arm' + s, [0, 0, 0], [0, -.185, 0], .043, 'arm'], ['fore' + s, [0, 0, 0], [0, -.165, 0], .036, 'arm'], ['hand' + s, [0, -.01, 0], [0, -.085, 0], .032, 'hand'],
      ['leg' + s, [0, 0, 0], [0, -.255, 0], .072, 'leg'], ['shin' + s, [0, 0, 0], [0, -.25, 0], .055, 'leg'], ['foot' + s, [0, -.02, 0], [0, -.02, .08], .042, 'leg']]),
    ['chest', [-.055, -.06, -.150], [-.055, .07, -.150], .072, 'bag'], ['chest', [.055, -.06, -.150], [.055, .07, -.150], .072, 'bag'], // her backpack, when she wears one
  ].map(([b, a, c, r, n]) => ({ b: girl.B[b], a0: V(...a), b0: V(...c), r0: b === 'head' ? r * K.HS : r, r: b === 'head' ? r * K.HS : r, n, a: V(), c: V() }));
  let capT = -1, clock = 0; const body = () => { if (capT === clock) return CAPS; capT = clock; CAPS.forEach(q => { if (q.n === 'bag') q.r = girl.bag ? q.r0 : -9; q.a.copy(q.a0).applyMatrix4(q.b.matrixWorld); q.c.copy(q.b0).applyMatrix4(q.b.matrixWorld); }); return CAPS; };
  const nr = V(); let nd = 0; // the way out of the nearest part of her
  const touch = (x, y, z, only) => { let best = 9; for (let i = 0; i < CAPS.length; i++) { const q = CAPS[i]; if (only && !only[q.n]) continue; const ax = q.a.x, ay = q.a.y, az = q.a.z, bx = q.c.x - ax, by = q.c.y - ay, bz = q.c.z - az, L = bx * bx + by * by + bz * bz, t = L ? clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / L) : 0, dx = x - ax - bx * t, dy = y - ay - by * t, dz = z - az - bz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (d - q.r < best) { best = d - q.r; nr.set(dx / d, dy / d, dz / d); } } nd = best; return best; };

  /* ---------- water ---------- */
  const N = 440, D = Array.from({ length: N }, () => ({ l: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: .02, st: 0, c: [0, 0, 0], age: 0, bw: null })), BLUE = [.50, .82, 1], WHITE = [.93, .98, 1];
  let di = 0, live = 0; const geo = new THREE.BufferGeometry(), fa = n => new THREE.BufferAttribute(new Float32Array(N * 4 * n), n), aP = fa(3), aV = fa(3), aC = fa(4), aQ = fa(2), ix = new Uint16Array(N * 6);
  for (let i = 0; i < N; i++) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], k) => aQ.setXY(i * 4 + k, x, y)); ix.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6); }
  geo.setAttribute('position', aP); geo.setAttribute('aV', aV); geo.setAttribute('aC', aC); geo.setAttribute('aQ', aQ); geo.setIndex(new THREE.BufferAttribute(ix, 1)); geo.setDrawRange(0, 0);
  const wet = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, vertexShader: `attribute vec3 aV; attribute vec4 aC; attribute vec2 aQ; varying vec2 q; varying vec3 c; void main(){ q = aQ; c = aC.rgb; vec4 p = modelViewMatrix * vec4(position, 1.); vec2 v = (modelViewMatrix * vec4(aV, 0.)).xy; float L = length(v); vec2 d = L > .02 ? v / L : vec2(0., 1.); float k = min(L * .42, 2.2); p.xy += aC.a * (d * aQ.y * (1. + k) + vec2(d.y, -d.x) * aQ.x * (1. - min(k * .16, .32))); p.z += .014; gl_Position = projectionMatrix * p; }`, fragmentShader: `varying vec2 q; varying vec3 c; void main(){ float r = length(q); if (r > 1.) discard; vec3 k = mix(c, c * vec3(.62, .82, .95), smoothstep(.72, .92, r)); k = mix(k, vec3(1.), smoothstep(.34, .22, length(q - vec2(-.30, .32)))); gl_FragColor = vec4(k, .92); }` }));
  wet.frustumCulled = false; wet.renderOrder = 3; wet.visible = false; G.scene.add(wet);
  const W = G.wet = { pools: [], taps: [], tops: [], floor: 0 };
  // one drop. o: size s, seconds l, colour c, already on her: on
  W.drop = (p, v, o = {}) => { const q = D[di = (di + 1) % N]; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = v.x; q.vy = v.y; q.vz = v.z; q.s = o.s || rnd(.011, .019); q.l = o.l || rnd(1.6, 2.6); q.st = o.on ? 1 : 0; q.c = o.c === 'foam' ? WHITE : o.c || BLUE; q.age = 0; q.bw = null; q.mini = o.mini || 0; return q; };
  const dv = V(), dp = V();
  // n drops from a point, along a direction, at a speed, spread out a little
  W.spray = (p, dir, sp, spread, n, o = {}) => { for (let i = 0; i < n; i++) { dv.copy(dir).multiplyScalar(sp * rnd(.85, 1.15)); dv.x += rnd(-1, 1) * spread * sp; dv.y += rnd(-1, 1) * spread * sp; dv.z += rnd(-1, 1) * spread * sp; dp.set(p.x + rnd(-1, 1) * (o.r || 0), p.y, p.z + rnd(-1, 1) * (o.r || 0)); W.drop(dp, dv, o); } };
  // a splash: up and outwards
  W.splash = (p, n, sp = 1.4, r = .1, o = {}) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), k = rnd(.4, 1); dp.set(p.x + sin(a) * r, p.y + .02, p.z + cos(a) * r); dv.set(sin(a) * sp * .55 * k, sp * rnd(.6, 1.25), cos(a) * sp * .55 * k); W.drop(dp, dv, o); } };
  W.clear = () => { W.pools.length = W.taps.length = W.tops.length = 0; W.floor = 0; };
  // where water can land. {x, z, rx, rz, y(): level, water: the waves, drain: 1 = it runs to the hole, deep}
  const inPool = (q, x, z) => { const u = (x - q.x) / q.rx, w = (z - q.z) / q.rz; return q.sq ? Math.abs(u) < 1 && Math.abs(w) < 1 : u * u + w * w < 1; };
  const step1 = (q, dt) => {
    if (q.bw) { // running down the inside of the sink to the hole
      const b = q.bw, k = 1 - Math.exp(-5.5 * dt), a = 5 * dt, dx = q.x - b.x, dz = q.z - b.z; q.vx = -dx * 1.4 - dz * .8; q.vz = -dz * 1.4 + dx * .8; q.vy = -.1; q.x += q.vx * dt * 1.6; q.z += q.vz * dt * 1.6; const u = clamp(Math.hypot((q.x - b.x) / b.rx, (q.z - b.z) / b.rz)); q.y = b.y0 - b.deep * (1 - u * u) + .012; if (u < .10) q.l = 0; return; }
    if (q.st) { // on her: it clings and runs down
      touch(q.x, q.y, q.z); const nx = nr.x, ny = nr.y, nz = nr.z; if (nd > .045) { q.st = 0; return; } const g = -5.2 * dt, dn = g * ny; q.vx += -nx * dn; q.vy += g - ny * dn; q.vz += -nz * dn; const f = Math.exp(-2.6 * dt); q.vx *= f; q.vy *= f; q.vz *= f; const vn = q.vx * nx + q.vy * ny + q.vz * nz; q.vx -= nx * vn; q.vy -= ny * vn; q.vz -= nz * vn; const e = nd - q.s * .35; q.x += q.vx * dt - nx * e; q.y += q.vy * dt - ny * e; q.z += q.vz * dt - nz * e; if (ny < -.30 && Math.random() < dt * (6 - ny * 14)) { q.st = 0; q.age = -.12; q.x += nx * .03; q.y += ny * .03; q.z += nz * .03; } return; }
    const y0 = q.y; q.vy -= 8.2 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.age += dt;
    if (q.age > 0) { touch(q.x, q.y, q.z); if (nd < q.s * .5) { const vn = q.vx * nr.x + q.vy * nr.y + q.vz * nr.z; q.x -= nr.x * nd; q.y -= nr.y * nd; q.z -= nr.z * nd; if (vn < -1.6 && Math.random() < .42) { q.vx = (q.vx - 1.35 * vn * nr.x) * .34 + rnd(-.3, .3); q.vy = (q.vy - 1.35 * vn * nr.y) * .34 + rnd(.1, .5); q.vz = (q.vz - 1.35 * vn * nr.z) * .34 + rnd(-.3, .3); q.s *= .8; q.age = -.05; } else { q.vx = (q.vx - vn * nr.x) * .35; q.vy = (q.vy - vn * nr.y) * .35; q.vz = (q.vz - vn * nr.z) * .35; q.st = 1; q.l = Math.max(q.l, .9); } return; } }
    for (let i = 0; i < W.pools.length; i++) { const b = W.pools[i], y = b.y(); if (q.y < y && y0 > y - .12 && inPool(b, q.x, q.z)) { if (b.water) b.water.poke(q, -Math.min(.9, -q.vy * .16) * (q.s / .016), .05); if (!q.mini && q.vy < -1 && Math.random() < .4) { dp.set(q.x, y + .01, q.z); dv.set(rnd(-.3, .3), rnd(.5, 1.1), rnd(-.3, .3)); W.drop(dp, dv, { s: q.s * .62, l: .5, mini: 1, c: q.c }); } if (b.drain && b.drain()) { q.bw = b; b.y0 = b.y0 || y; q.l = Math.max(.7, q.l * .6); } else q.l = 0; return; } }
    for (let i = 0; i < W.tops.length; i++) { const b = W.tops[i]; if (q.y < b.y && y0 > b.y - .1 && q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1) { q.l = 0; return; } }
    if (q.y < W.floor + .008) { if (!q.mini && q.vy < -1.2 && Math.random() < .5) { q.y = W.floor + .012; q.vy = rnd(.4, .9); q.vx = rnd(-.4, .4); q.vz = rnd(-.4, .4); q.s *= .6; q.mini = 1; } else q.l = 0; }
  };
  const down = V(0, -1, 0), tp = V(); let acc = 0;
  // a running tap: the stream stops where it meets her hands, and runs off them
  const taps = dt => W.taps.forEach(T => { const s = T.s; if (!s.on && s.k < .05) return; s.getWorldPosition(tp); const y1 = T.y(), hy = T.hit && T.hit(); let y = tp.y, hit = 0; if (hy) { y = hy; hit = 1; } else if (T.body !== false) while (y > y1) { touch(tp.x, y, tp.z, T.only); if (nd < .012) { hit = 1; break; } y -= Math.max(.010, nd * .8); } if (!hit) y = y1; s.len = Math.max(.03, tp.y - y); if (!s.on || s.k < .6) return; T.a = (T.a || 0) + dt * (hit ? 75 : 26); while (T.a > 1) { T.a--; dp.set(tp.x + rnd(-.02, .02), y + .012, tp.z + rnd(-.02, .02)); if (hit) { dv.set(rnd(-.5, .5), rnd(-.1, .5), rnd(-.4, .6)); W.drop(dp, dv, { s: rnd(.009, .016), l: 1.2 }).age = Math.random() < .5 ? 0 : -.08; } else { dv.set(rnd(-.4, .4), rnd(.3, .8), rnd(-.4, .4)); W.drop(dp, dv, { s: rnd(.007, .011), l: .5, mini: 1 }); } } if (!hit && T.water) T.water.poke(tp, -.5, .05); });
  W.step = dt => {
    taps(dt); live = 0; const h = dt / 2; let j = 0; for (let i = 0; i < N; i++) { const q = D[i]; if (q.l <= 0) continue; q.l -= dt; step1(q, h); if (q.l > 0) step1(q, h); if (q.l <= 0) continue; const s = q.s * Math.min(1, q.l * 5), v = q.st ? .8 : 1; for (let k = 0; k < 4; k++) { const n = j * 4 + k; aP.setXYZ(n, q.x, q.y, q.z); aV.setXYZ(n, q.vx * v, q.vy * v, q.vz * v); aC.setXYZW(n, q.c[0], q.c[1], q.c[2], s); } j++; }
    live = j; wet.visible = j > 0; geo.setDrawRange(0, j * 6); if (j) [aP, aV, aC].forEach(a => { a.clearUpdateRanges(); a.addUpdateRange(0, j * 4 * a.itemSize); a.needsUpdate = true; });
  };
  Object.defineProperty(W, 'live', { get: () => live });

  /* ---------- a sheet of cloth you can bend: two layers with a hem, so the drawn outline works ---------- */
  const sheet = (nu, nv, w, h, { c1 = '#8fe0cc', c2 = '#ffffff', pat = 'solid', thick = .012, scale = 8, hem = [1, 1] } = {}) => {
    const n = nu * nv, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), col = new Float32Array(n * 6).fill(1), al = new Float32Array(n * 2).fill(1), fb = new Float32Array(n * 6), id = [], P = new Float32Array(n * 3), at = (i, j) => j * nu + i;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (let k = 0; k < 2; k++) { const q = (at(i, j) + k * n) * 3; fb[q] = j < hem[0] || j >= nv - hem[1] ? 2 : 1; fb[q + 1] = i / (nu - 1) * w * scale; fb[q + 2] = j / (nv - 1) * h * scale; }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); id.push(a, d, b, b, d, c, a + n, b + n, d + n, b + n, c + n, d + n); }
    const side = (a, b) => id.push(a, b, a + n, b, b + n, a + n); for (let i = 0; i < nu - 1; i++) { side(at(i, 0), at(i + 1, 0)); side(at(i + 1, nv - 1), at(i, nv - 1)); } for (let j = 0; j < nv - 1; j++) { side(at(0, j + 1), at(0, j)); side(at(nu - 1, j), at(nu - 1, j + 1)); }
    const g = new THREE.BufferGeometry(), A = (a, m) => new THREE.BufferAttribute(a, m); g.setAttribute('position', A(pos, 3)); g.setAttribute('normal', A(nor, 3)); g.setAttribute('color', A(col, 3)); g.setAttribute('aline', A(al, 1)); g.setAttribute('afab', A(fb, 3)); g.setIndex(id);
    const M = K.pair(.006), o = new THREE.Group(); K.paint(M.U, c1, c2, pat); [M.toon, M.ink].forEach((m, i) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.castShadow = !i; q.receiveShadow = !i; o.add(q); });
    o.P = P; o.nu = nu; o.nv = nv; o.thick = thick; o.sync = () => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = at(Math.max(0, i - 1), j) * 3, b = at(Math.min(nu - 1, i + 1), j) * 3, c = at(i, Math.max(0, j - 1)) * 3, d = at(i, Math.min(nv - 1, j + 1)) * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[d] - P[c], vy = P[d + 1] - P[c + 1], vz = P[d + 2] - P[c + 2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L; const q = at(i, j) * 3, r = q + n * 3; pos[q] = P[q] + x * thick * .5; pos[q + 1] = P[q + 1] + y * thick * .5; pos[q + 2] = P[q + 2] + z * thick * .5; pos[r] = P[q] - x * thick * .5; pos[r + 1] = P[q + 1] - y * thick * .5; pos[r + 2] = P[q + 2] - z * thick * .5; nor[q] = x; nor[q + 1] = y; nor[q + 2] = z; nor[r] = -x; nor[r + 1] = -y; nor[r + 2] = -z; } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
    return o;
  };

  /* ---------- a towel: it hangs, swings and drapes over her ---------- */
  const things = []; G.cloths = things;
  G.cloth = (w, h, o = {}) => {
    const nu = o.nu || 13, nv = o.nv || 11, S = sheet(nu, nv, w, h, o), P = S.P, Q = new Float32Array(P.length), links = [], at = (i, j) => j * nu + i, add = (a, b, i, j, k) => links.push([a * 3, b * 3, Math.hypot(i * w / (nu - 1), j * h / (nv - 1)), k]);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { if (i < nu - 1) add(at(i, j), at(i + 1, j), 1, 0, 1); if (j < nv - 1) add(at(i, j), at(i, j + 1), 0, 1, 1); if (i < nu - 1 && j < nv - 1) { add(at(i, j), at(i + 1, j + 1), 1, 1, .5); add(at(i + 1, j), at(i, j + 1), 1, 1, .5); } if (i < nu - 2) add(at(i, j), at(i + 2, j), 2, 0, .12); if (j < nv - 2) add(at(i, j), at(i, j + 2), 0, 2, .12); }
    S.pins = []; // [[i, j, function giving the point], ...]
    S.set = f => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = f(i / (nu - 1), j / (nv - 1)), q = at(i, j) * 3; P[q] = Q[q] = p.x; P[q + 1] = Q[q + 1] = p.y; P[q + 2] = Q[q + 2] = p.z; } S.sync(); };
    S.move = (x, y, z) => { for (let q = 0; q < P.length; q += 3) { P[q] += x; Q[q] += x; P[q + 1] += y; Q[q + 1] += y; P[q + 2] += z; Q[q + 2] += z; } };
    S.step = dt => {
      const n = 3, h = dt / n, dg = -6.5 * h * h, pad = S.thick + .006; for (let s = 0; s < n; s++) {
        for (let q = 0; q < P.length; q += 3) for (let k = 0; k < 3; k++) { const c = P[q + k], v = clamp((c - Q[q + k]) * .985, -.05, .05); Q[q + k] = c; P[q + k] = c + v + (k === 1 ? dg : 0); }
        if (S.rub) S.rub.forEach(f => { const c = f(), o = f.o || c.clone(), mx = (c.x - o.x) / (n - s), my = (c.y - o.y) / (n - s), mz = (c.z - o.z) / (n - s); for (let q = 0; q < P.length; q += 3) { const d = Math.hypot(P[q] - c.x, P[q + 1] - c.y, P[q + 2] - c.z); if (d < .17) { const k = (1 - d / .17) * .8; P[q] += mx * k; P[q + 1] += my * k; P[q + 2] += mz * k; } } f.o = (f.o || c.clone()).add(V(mx, my, mz)); });
        const pins = S.pins.map(([i, j, f]) => [at(i, j) * 3, f(), 0]);
        for (let it = 0; it < 4; it++) { for (let l = 0; l < links.length; l++) { const [a, b, L, k] = links[l], dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5, e = (d - L) / d * .5 * k; P[a] += dx * e; P[a + 1] += dy * e; P[a + 2] += dz * e; P[b] -= dx * e; P[b + 1] -= dy * e; P[b + 2] -= dz * e; } pins.forEach(([q, p]) => { P[q] = p.x; P[q + 1] = p.y; P[q + 2] = p.z; }); }
        for (let q = 0; q < P.length; q += 3) { touch(P[q], P[q + 1], P[q + 2], S.only); if (nd < pad) { const e = pad - nd; P[q] += nr.x * e; P[q + 1] += nr.y * e; P[q + 2] += nr.z * e; for (let k = 0; k < 3; k++) Q[q + k] = lerp(Q[q + k], P[q + k], S.grip == null ? .45 : S.grip); } if (P[q + 1] < .012) { P[q + 1] = .012; Q[q] = P[q]; Q[q + 2] = P[q + 2]; } }
      } S.sync();
    };
    things.push(S); return S;
  };

  /* ---------- a blanket on a bed: it settles over whatever is under it ----------
     x, z = middle of the bed, y = top of the mattress, hw = half its width, zf = its foot end, drop = how far it hangs */
  G.blanket = ({ x, y, zf, hw, len, drop = .24, c1, c2, pat }) => {
    const nu = 27, nv = 25, w = 2 * (hw + drop), S = sheet(nu, nv, w, len + drop, { c1, c2, pat, thick: .035, scale: 5, hem: [3, 0] }), P = S.P, H = new Float32Array(nu * nv).fill(y + .02), VY = new Float32Array(nu * nv), at = (i, j) => j * nu + i, FT = len / (len + drop); S.edge = S.want = zf - .26; S.puff = 0; S.skip = { head: 1, arm: 1, hand: 1 };
    const over = (px, pz) => { let m = -9; for (let i = 0; i < CAPS.length; i++) { const q = CAPS[i]; if (S.free || q.r < 0 || S.skip[q.n] || Math.min(q.a.y, q.c.y) > y + .5) continue; const bx = q.c.x - q.a.x, bz = q.c.z - q.a.z, L = bx * bx + bz * bz, t = L > 1e-6 ? clamp(((px - q.a.x) * bx + (pz - q.a.z) * bz) / L) : 0, dx = px - q.a.x - bx * t, dz = pz - q.a.z - bz * t, r = q.r + .045, e = r * r - dx * dx - dz * dz; if (e > 0) m = Math.max(m, lerp(q.a.y, q.c.y, t) + Math.sqrt(e)); } return m; };
    S.step = dt => {
      const e0 = S.edge; S.edge = damp(S.edge, S.want, 14, dt); const sp = Math.abs(S.edge - e0) / Math.max(dt, .001), fold = clamp(1 - (zf - S.edge) / len), br = S.puff * (S.breath != null ? S.breath : .5 + .5 * sin(clock * 1.9)); CAPS[3].r = .088 + .012 * br; CAPS[5].r = .106 + .016 * br; const h = Math.min(dt, .02);
      for (let j = 0; j < nv; j++) { const v = j / (nv - 1), hang = v > FT ? (v - FT) * (len + drop) : 0, pz = hang ? zf + .02 : lerp(S.edge, zf, v / FT); for (let i = 0; i < nu; i++) { const u = i / (nu - 1), s = (u - .5) * w, a = Math.abs(s), q = at(i, j), side = a > hw ? a - hw : 0, px = side ? Math.sign(s) * (hw + .015 + .012 * sin(v * 26)) : s; let yy;
        const wr = fold * .070 * (1 + sin(v * 17 + sin(u * 5) * .5)) * .6 + .006 * sin(u * 9 + v * 13); // it bunches up when it is pushed together
        if (!side && !hang) { const l = H[at(i ? i - 1 : 0, j)], r = H[at(i < nu - 1 ? i + 1 : i, j)], f = H[at(i, j ? j - 1 : 0)], b = H[at(i, j < nv - 1 ? j + 1 : j)]; VY[q] += (((l + r + f + b) * .25 - H[q]) * 900 - 5.5) * h; VY[q] *= Math.exp(-9 * h); let n = H[q] + VY[q] * h; const lo = Math.max(y + .02, over(x + px, pz)); if (n < lo) { n = lerp(H[q], lo, .55); if (n < lo - .015) n = lo - .015; VY[q] = 0; } H[q] = n; yy = n + wr; }
        else { const ei = side ? (s > 0 ? Math.round((.5 + hw / w) * (nu - 1)) - 1 : Math.round((.5 - hw / w) * (nu - 1)) + 1) : i, ej = hang ? Math.floor(FT * (nv - 1)) : j, top = H[at(clamp(ei, 0, nu - 1), ej)]; H[q] = damp(H[q], top, 20, dt); yy = Math.max(H[q] - Math.max(side, hang), .03) + (side && hang ? -.02 : 0); }
        const o = q * 3, sway = (side || hang) * Math.min(.5, sp) * .10 * sin(clock * 9 + i + j); P[o] = x + px + (side ? sway : 0); P[o + 1] = yy; P[o + 2] = pz + (hang ? sway + .010 * sin(u * 30) : 0); } }
      S.sync();
    };
    S.at = v => { const j = clamp(Math.round(v * (nv - 1)), 0, nv - 1), i = (nu - 1) / 2, o = at(i, j) * 3; return V(P[o], P[o + 1], P[o + 2]); };
    S.end = () => { CAPS[3].r = .088; CAPS[5].r = .106; }; things.push(S); body(); for (let i = 0; i < 40; i++) S.step(1 / 60); return S;
  };

  /* ---------- hands that take hold of things ----------
     girl.ik[side] = { at: point, ax: the direction a handle runs (or null), dir: where the fingers point, curl: 0..1, max: how far she will stretch } */
  const ARM = [.185, .165], m4 = new THREE.Matrix4(), qa = new Quaternion(), qb = new Quaternion(), X = V(), Y = V(), Z = V(), S0 = V(), T = V(), A = V(), F = V(), E = V(), pole = V(), palm = V(), HM = new THREE.Matrix4();
  girl.ik = {}; const now = { L: { w: 0, p: V(), c: 0 }, R: { w: 0, p: V(), c: 0 } };
  const setW = (b, qw, w) => { b.parent.getWorldQuaternion(qb).invert(); qa.copy(qb).multiply(qw); b.quaternion.slerp(qa, w); b.updateMatrixWorld(true); }, q1 = new Quaternion(), q2 = new Quaternion(), q3 = new Quaternion();
  const basis = (dir, hinge, out) => { Y.copy(dir).negate(); X.copy(hinge).addScaledVector(Y, -hinge.dot(Y)).normalize(); Z.crossVectors(X, Y); return out.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); };
  G.handNow = now; G.capsules = () => body();
  G.shoulder = s => girl.B['arm' + s].getWorldPosition(V());
  const reach = dt => ['L', 'R'].forEach(sd => {
    const d = sd === 'L' ? 1 : -1, n = now[sd], arm = girl.B['arm' + sd], fore = girl.B['fore' + sd], hand = girl.B['hand' + sd], g = girl.ik[sd], t = g && (typeof g.at === 'function' ? g.at() : g.at);
    arm.getWorldPosition(S0); const far = t ? t.distanceTo(S0) : 9, ok = t && far < (g.max || 1.4) * .35 + .06; n.w = damp(n.w, ok ? 1 : 0, ok ? 13 : 9, dt); n.r = damp(n.r || .010, ok && g.r != null ? g.r : .010, 14, dt); n.far = 9; if (n.s && (!ok || g.body)) { n.p.x += S0.x - n.s.x; n.p.y += S0.y - n.s.y; n.p.z += S0.z - n.s.z; } (n.s || (n.s = V())).copy(S0); /* what she carries, and an arm coming back to her side, move along with her */ if (n.w < .01) { n.w = 0; n.g = null; fore.position.y = -ARM[0]; hand.position.y = -ARM[1]; return; }
    if (ok) { if (!n.g) hand.localToWorld(n.p.set(0, -.05, 0)); if (!n.g || n.key !== (g.on || 0)) { n.key = g.on || 0; n.got = 0; } n.g = g; const q0x = n.p.x, q0y = n.p.y, q0z = n.p.z; const k = g.fast || 22; n.p.x = damp(n.p.x, t.x, k, dt); n.p.y = damp(n.p.y, t.y, k, dt); n.p.z = damp(n.p.z, t.z, k, dt); if (!n.got) { const mx = n.p.x - q0x, my = n.p.y - q0y, mz = n.p.z - q0z, m = Math.hypot(mx, my, mz), lim = 3.4 * dt; if (m > lim) n.p.set(q0x + mx * lim / m, q0y + my * lim / m, q0z + mz * lim / m); } n.far = n.p.distanceTo(t); if (n.far < .03) n.got = 1; /* a hand reaches out at the speed of a hand */ if (g.on && (n.on !== g.on || (n.gw -= dt) < 0) && n.w > .5 && !g.palm) { n.on = g.on; n.gw = .4; g.r = Math.min(.09, G.gripWidth(sd, g.on, t)); } } else n.on = null; const o = n.g; if (!o) return;
    // which way the hand lies
    F.copy(n.p).sub(S0).normalize(); if (o.dir) F.copy(o.dir).normalize(); const ax = o.ax && (typeof o.ax === 'function' ? o.ax() : o.ax); if (ax) { A.copy(ax).normalize(); F.addScaledVector(A, -F.dot(A)).normalize(); if (o.up !== 0 && A.y < 0) A.negate(); Y.copy(F).negate(); X.crossVectors(Y, A).normalize(); Z.copy(A); } else { pole.set(1, 0, 0).applyQuaternion(girl.group.quaternion); if (o.palm) pole.copy(o.palm).multiplyScalar(-d); Y.copy(F).negate(); X.copy(pole).addScaledVector(Y, -pole.dot(Y)).normalize(); Z.crossVectors(X, Y); }
    q3.setFromRotationMatrix(m4.makeBasis(X, Y, Z)); palm.set(-d * (ax || o.on && !o.palm ? .011 + n.r : .012), o.tip ? -.10 : ax || o.on ? -.040 : -.052, .004).applyQuaternion(q3); T.copy(n.p).sub(palm); // the wrist
    let L = T.distanceTo(S0); const R = ARM[0] + ARM[1], st = clamp(L / (R * .995), 1, (o.max || 1.4) + .1), a = ARM[0] * st, b = ARM[1] * st; L = Math.min(L, a + b - .001); F.copy(T).sub(S0).normalize(); const ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sa = Math.sqrt(1 - ca * ca); pole.set(d * .55, -.8, -.25); if (o.elbow) pole.set(d * o.elbow[0], o.elbow[1], o.elbow[2]); pole.applyQuaternion(girl.group.quaternion); pole.addScaledVector(F, -pole.dot(F)).normalize(); E.copy(S0).addScaledVector(F, a * ca).addScaledVector(pole, a * sa); // the elbow
    const w = n.w; A.copy(E).sub(S0).normalize(); F.copy(T).sub(E).normalize(); const hinge = new Vector3().crossVectors(F, A); if (hinge.lengthSq() < 1e-5) hinge.set(1, 0, 0).applyQuaternion(girl.group.quaternion); hinge.normalize(); fore.position.y = -lerp(ARM[0], a, w); hand.position.y = -lerp(ARM[1], b, w); setW(arm, basis(A, hinge, q1), w); setW(fore, basis(F, hinge, q2), w); setW(hand, q3, w);
  });
  G.handAt = (s, x = 0, y = -.055, z = 0) => girl.B['hand' + s].localToWorld(V(x, y, z));

  /* ---------- every frame, after she and the camera have moved ---------- */
  G.phys = dt => {
    clock += dt; reach(dt); body(); G.soft(dt); W.step(dt); things.forEach(s => s.step(dt)); W.pools.forEach(p => { if (!p.water) return; if (p.swim) { const y = p.y(); CAPS.forEach(q => { const o = q.o || (q.o = q.c.clone()), v = Math.hypot(q.c.x - o.x, q.c.y - o.y, q.c.z - o.z) / Math.max(dt, .001); o.copy(q.c); if (v > .06 && v < 6 && Math.abs(q.c.y - y) < q.r + .03 && inPool(p, q.c.x, q.c.z)) p.water.poke(q.c, clamp(v * .22, 0, .35) * (Math.random() < .5 ? -1 : 1), q.r + .02); }); } p.water.wave(dt); });
  };
  G.unphys = () => { girl.ik = {}; W.clear(); things.splice(0).forEach(s => { if (s.end) s.end(); if (s.parent) s.parent.remove(s); s.children.forEach(m => m.geometry.dispose()); }); };
})();
