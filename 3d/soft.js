/* Twirl Town 3D - soft things: hair and clothes that swing, fall and rest on her body, and fingers that close around
   whatever is really in her hand. A few dozen points in all, so it stays light for an older tablet. */
'use strict';
(function () {
  const G = window.G3, K = window.K3, girl = G.girl, { clamp, lerp, smooth, damp, rnd } = K, { Vector3, Quaternion, Matrix4 } = THREE, V = G.V, sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = K.TAU;

  /* ---------- chains: strands of hair, the hem of a skirt, a cape ----------
     k: how strongly it returns to its shape, down the chain; m: how far it may ever swing out; g: how much it hangs straight down; d: how fast it calms; air: drag */
  const SD = ['L', 'R'], KIND = {
    hair: { m: [.50, .62, .72, .82, .9], k: [130, 98, 74, 56, 44], g: [.35, .5, .62, .70, .76], d: 5.0, air: 1.1, pad: .042, hit: { body: 1, arm: 1, hand: 1, leg: 1, bag: 1, head: 1 }, wob: .5 },
    tail: { m: [.7, .8, .9], k: [120, 85, 65], g: [.3, .5, .6], d: 4.2, air: 1.0, pad: .055, hit: { body: 1, arm: 1, hand: 1, bag: 1 }, wob: .5 },
    kilt: { m: [1.7, 1.7, 1.7], k: [150, 105, 80], g: [.10, .16, .2], d: 6.5, air: 1.8, pad: .016, hit: { leg: 1, hand: 1 }, wob: .3 },
    cape: { m: [.9, 1.0, 1.1], k: [80, 55, 45], g: [.3, .4, .5], d: 4.0, air: 2.6, pad: .030, hit: { body: 1, leg: 1, arm: 1 }, wob: 1 },
    scarf: { m: [.8, 1], k: [110, 80], g: [.4, .6], d: 4.5, air: 1.6, pad: .018, hit: { body: 1, arm: 1, hand: 1 }, wob: .6 },
    ears: { m: [.6, .8], k: [260, 170], g: [0, 0], d: 5.0, air: .8, pad: 0, hit: null, wob: .4 },
  };
  /* ---------- her clothes as her hair feels them ----------
     how far everything she wears stands out behind and in front of her, on a coarse grid, and how thick her sleeves are. Worked out once for each piece of clothing */
  const NX = 17, NY = 14, CX = .04, Y0 = .60, SB = 7, BD = K.BODY, INV = { L: BD.REST.armL.clone().invert(), R: BD.REST.armR.clone().invert() }, TB = {}, AB = {}; ['hips', 'spine', 'chest', 'wl', 'wr'].forEach(n => { TB[BD.IX[n]] = 1; }); for (let i = 0; i < 8; i++) TB[BD.IX['k' + i + 0]] = 1; SD.forEach(s => { AB[BD.IX['arm' + s]] = AB[BD.IX['fore' + s]] = s; });
  const shellOf = geo => {
    if (geo.shell) return geo.shell; const S = geo.shell = { b: new Float32Array(NX * NY), f: new Float32Array(NX * NY), a: new Float32Array(SB) }, p = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, ix = geo.index; if (!si) return S; const v = V();
    const kind = new Int8Array(p.count); for (let i = 0; i < p.count; i++) { let t = 0, a = 0; for (let j = 0; j < 4; j++) { const b = si.array[i * 4 + j], w = sw.array[i * 4 + j]; if (TB[b]) t += w; else if (AB[b]) a += w; } kind[i] = t > .5 ? 1 : a > .5 ? 2 : 0; if (kind[i] === 2) { v.fromBufferAttribute(p, i).applyMatrix4(INV[v.x > 0 ? 'L' : 'R']); const k = clamp(Math.round((-v.y + .05) / .065), 0, SB - 1); S.a[k] = Math.max(S.a[k], Math.hypot(v.x, v.z) - (v.y < -.185 ? .036 : .043)); } }
    const put = (x, y, z) => { const i = Math.round(x / CX) + 8, j = Math.round((y - Y0) / CX); if (i < 0 || i >= NX || j < 0 || j >= NY) return; const n = j * NX + i; if (-z > S.b[n]) S.b[n] = -z; if (z > S.f[n]) S.f[n] = z; }, P = p.array;
    for (let i = 0; i < ix.count; i += 3) { const a = ix.array[i], b = ix.array[i + 1], c = ix.array[i + 2]; if (kind[a] !== 1 || kind[b] !== 1 || kind[c] !== 1) continue; for (let k = 0; k < 7; k++) { const u = [1, 0, 0, .5, .5, 0, .34][k], w = [0, 1, 0, .5, 0, .5, .33][k], t = 1 - u - w; put(P[a * 3] * u + P[b * 3] * w + P[c * 3] * t, P[a * 3 + 1] * u + P[b * 3 + 1] * w + P[c * 3 + 1] * t, P[a * 3 + 2] * u + P[b * 3 + 2] * w + P[c * 3 + 2] * t); } }
    return S;
  };
  const CHEST0 = V().setFromMatrixPosition(BD.REST.chest), HIPS0 = V().setFromMatrixPosition(BD.REST.hips);
  const softOf = (girl, capsOf, lite) => { // everything soft on one person
  const CH = girl.chains.map(c => { const n = c.nodes.length, N = c.nodes.map(p => V(...p)); const hs = c.kind === 'hair' || c.kind === 'tail' || c.kind === 'ears' ? K.HS : 1; return Object.assign({}, c, KIND[c.kind], { hs, pad: KIND[c.kind].pad * hs, n, N, R: N.map(() => V()), R1: N.map(() => V()), P: N.map(() => V()), Q: N.map(() => V()), len: N.map((p, i) => i ? p.distanceTo(N[i - 1]) : 0), dir: N.map((p, i) => i ? p.clone().sub(N[i - 1]).normalize() : V()), B: c.names.map(b => girl.B[b]), PB: girl.B[c.parent], on: 0, ph: rnd(0, 6) }); });
  const RING = CH.filter(c => c.kind === 'kilt'), LAP = { L: { a: V(), b: V(), d: V(), up: 0 }, R: { a: V(), b: V(), d: V(), up: 0 }, d: V() }, LOCKS = CH.filter(c => c.kind === 'hair'), q0 = new Quaternion(), q1 = new Quaternion(), iq = new Quaternion(), t0 = V(), t1 = V(), t2 = V(), o = V(), ax = V(), DOWN = V(0, -1, 0), sc = V(), po = V();
  // everything she wears now, put together
  const SH = { rev: -1, b: new Float32Array(NX * NY), f: new Float32Array(NX * NY), a: new Float32Array(SB) }, CP = CH.find(c => c.kind === 'cape'), MC = girl.B.chest, MH = girl.B.hips, lp = V(), wp = V();
  const dress = () => { if (SH.rev === girl.rev) return; SH.rev = girl.rev; SH.b.fill(0); SH.f.fill(0); SH.a.fill(0); ['body', 'under', 'top', 'bottom', 'dress', 'jacket', 'back', 'neck'].forEach(k => { const q = girl.parts[k]; if (!q) return; const s = shellOf(q.geo); for (let i = 0; i < SH.b.length; i++) { if (s.b[i] > SH.b[i]) SH.b[i] = s.b[i]; if (s.f[i] > SH.f[i]) SH.f[i] = s.f[i]; } if (k !== 'body') for (let i = 0; i < SB; i++) if (s.a[i] > SH.a[i]) SH.a[i] = s.a[i]; }); capsOf().forEach(q => { if (q.n === 'arm') q.sl = q.b === girl.B.foreL || q.b === girl.B.foreR ? .185 : 0; }); };
  const thick = s => { const k = clamp((s + .05) / .065, 0, SB - 1.001), i = Math.floor(k); return Math.max(0, lerp(SH.a[i], SH.a[i + 1], k - i)); };
  const deep = (A, x, y) => { const u = clamp(x / CX + 8, 1, NX - 2.001), v = clamp((y - Y0) / CX, 0, NY - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, at = (a, b2) => { const n = b2 * NX + a; return Math.max(A[n], A[n - 1] * .92, A[n + 1] * .92); }; return lerp(lerp(at(i, j), at(i + 1, j), f), lerp(at(i, j + 1), at(i + 1, j + 1), f), g); };
  // hair lies on top of whatever she wears: a collar, a cape, wings, a sack, puffed sleeves
  const over = c => { for (let i = 1; i < c.used; i++) { const p = c.P[i]; lp.copy(p); MC.worldToLocal(lp); lp.add(CHEST0); let M = MC, O = CHEST0; if (lp.y < .78) { lp.copy(p); MH.worldToLocal(lp); lp.add(HIPS0); M = MH; O = HIPS0; } let z = lp.z; if (lp.y > .58 && lp.y < 1.16 && Math.abs(lp.x) < .34) { const front = c.az != null && cos(c.az) > .2, d = deep(front ? SH.f : SH.b, lp.x, lp.y); if (d > .012) { const need = d + c.pad * .9; if (front ? z < need : z > -need) z = front ? need : -need; } }
      if (CP.on && z < .02) { for (let k = 0; k < 3; k++) { const a = CP.P[k], b = CP.P[k + 1]; if (p.y > a.y && k || p.y < b.y && k < 2) continue; const t = clamp((a.y - p.y) / ((a.y - b.y) || 1)); wp.lerpVectors(a, b, t); M.worldToLocal(wp); wp.add(O); const need = wp.z - .034 + Math.pow(lp.x - wp.x, 2) * 2.2; if (z > need) z = need; break; } }
      if (z === lp.z) continue; wp.copy(p); lp.z = z; lp.sub(O); M.localToWorld(lp); const a = c.P[i - 1], L = c.len[i] * girl.group.scale.x * c.hs; lp.sub(a).normalize(); p.copy(a).addScaledVector(lp, L); c.Q[i].add(p).sub(wp); } };
  const live = c => { const s = girl.soft || {}; return c.kind === 'kilt' ? !!s.kilt : !!s[c.kind]; };
  const nodesUsed = c => { if (c.kind !== 'kilt') return c.n; const y = girl.soft.kilt.y; return y > .52 ? 2 : y > .33 ? 3 : 4; }; // a short skirt needs fewer
  let T = 0, lapUp = 0, tuck = 0, wideL = 0; CH.forEach(c => { let s = 0; c.arc = c.len.map(l => s += l); });
  // when she sits or lifts a knee, the front of the skirt lies along her thighs instead of hanging down between them
  const laps = () => ['L', 'R'].forEach(s => { const q = LAP[s]; girl.B['leg' + s].getWorldPosition(q.a); girl.B['shin' + s].getWorldPosition(q.b); q.d.subVectors(q.b, q.a); q.len = q.d.length() || 1; q.d.divideScalar(q.len); q.up = smooth(-.80, -.35, q.d.y); });
  // push one point out of her arms, legs and body
  const hit = (c, i, p, caps, up) => {
    const kilt = c.kind === 'kilt', off = kilt ? clamp((girl.world.KILT[i][1]) - (girl.soft.kilt.r[i - 1] || .3), -.30, .06) : 0;
    for (let j = 0; j < caps.length; j++) { const q = caps[j]; if (!c.hit[q.n]) continue; const ax0 = q.a.x, ay = q.a.y, az = q.a.z, bx = q.c.x - ax0, by = q.c.y - ay, bz = q.c.z - az, L = bx * bx + by * by + bz * bz, t = L ? clamp(((p.x - ax0) * bx + (p.y - ay) * by + (p.z - az) * bz) / L) : 0; let dx = p.x - ax0 - bx * t, dy = p.y - ay - by * t, dz = p.z - az - bz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4, r = Math.max(.012, q.r + (q.n === 'head' ? -.004 : c.pad) + (c.kind === 'hair' && q.sl != null ? thick(q.sl + t * .175) : 0) + (kilt && girl.wide ? .022 : 0) + (q.n === 'leg' ? off : off * .5));
      if (d >= r) continue; if (!kilt && q.n !== 'body' && q.n !== 'head' && q.n !== 'bag') r = Math.min(r, d + .035); dx /= d; dy /= d; dz /= d;
      if (kilt && dx * o.x + dy * (o.y + .6) + dz * o.z < 0) { // it is on the wrong side of her leg: out over the top, never through
        ax.set(bx, by, bz).normalize(); t2.set(o.x, o.y + .6, o.z); t2.addScaledVector(ax, -t2.dot(ax)).normalize(); dx = t2.x; dy = t2.y; dz = t2.z; }
      p.x = ax0 + bx * t + dx * r; p.y = ay + by * t + dy * r; p.z = az + bz * t + dz * r; }
  };
  function chains(dt) {
    dress(); tuck = damp(tuck, !lite && G.riding && G.riding() ? 1 : 0, 8, dt); // on the swing and the slide her skirt is tucked round her legs
    wideL = damp(wideL, !lite && G.lapWide && G.lapWide() ? 1 : 0, 7, dt); laps(); const caps = capsOf(), scale = girl.group.scale.x, n = Math.max(1, Math.min(lite ? 3 : 6, Math.ceil(dt / (lite ? .0125 : .0085)))), h = dt / n; T += dt;
    CH.forEach(c => { const on = live(c); if (!on) { if (c.on) { c.on = 0; c.B.forEach(b => b.quaternion.identity()); } return; } c.used = nodesUsed(c); c.N.forEach((p, i) => { c.R1[i].copy(c.R[i]); c.R[i].copy(p).applyMatrix4(c.PB.matrixWorld); }); if (!c.on || c.R[0].distanceToSquared(c.R1[0]) > .12 || scale < .9) { c.on = 1; c.R.forEach((p, i) => { c.P[i].copy(p); c.Q[i].copy(p); c.R1[i].copy(p); }); } });
    if (scale < .9 || !dt) return;
    for (let s = 1; s <= n; s++) { const f = s / n; CH.forEach(c => {
      if (!c.on) return; c.PB.matrixWorld.decompose(po, q0, sc); const up = t0.set(0, 1, 0).applyQuaternion(q0).y, lean = smooth(.05, .75, up), vx = (c.R[0].x - c.R1[0].x) / dt, vy = (c.R[0].y - c.R1[0].y) / dt, vz = (c.R[0].z - c.R1[0].z) / dt; if (c.az != null) o.set(sin(c.az), 0, cos(c.az)).applyQuaternion(q0);
      c.P[0].lerpVectors(c.R1[0], c.R[0], f);
      for (let i = 1; i < c.used; i++) { const p = c.P[i], q = c.Q[i], a = c.P[i - 1], L = c.len[i] * scale * c.hs; let ux = (p.x - q.x) / h, uy = (p.y - q.y) / h, uz = (p.z - q.z) / h; q.copy(p);
        t0.copy(c.dir[i]).applyQuaternion(q0); const g = c.g[i - 1] * lean; t0.lerp(DOWN, g).normalize(); lapUp = 0; if (c.kind === 'kilt') { const sd = sin(c.az), fr = smooth(-.35, .35, cos(c.az)), wl = clamp(.5 + sd * 1.4), up = (LAP.L.up * wl + LAP.R.up * (1 - wl)) * fr * clamp(1 - (c.arc[i] - .42) / .10); if (up > .01) { LAP.d.copy(LAP.L.d).multiplyScalar(wl).addScaledVector(LAP.R.d, 1 - wl).normalize(); t0.lerp(LAP.d, up).normalize(); lapUp = up; } if (tuck > .01) { // a neat tube round both legs
          t2.copy(LAP.L.a).add(LAP.R.a).multiplyScalar(.5); LAP.d.copy(LAP.L.d).add(LAP.R.d).normalize(); ax.set(1, 0, 0).applyQuaternion(q0); t1.crossVectors(LAP.d, ax).normalize(); t2.addScaledVector(LAP.d, Math.max(.02, c.arc[i] - .12)).addScaledVector(ax, sin(c.az) * (.152 + wideL * (.02 + c.arc[i] * .72))).addScaledVector(t1, -cos(c.az) * (.092 + wideL * .012)).sub(a).normalize(); t0.lerp(t2, tuck).normalize(); } } t0.multiplyScalar(L).add(a); // where it would like to be
        const k = c.k[i - 1] * (c.kind === 'kilt' ? 1 + tuck * 2 : 1), w = sin(T * 1.7 + c.ph + i * .8) * c.wob * (G.breeze || .25); ux += ((t0.x - p.x) * k - (ux - vx) * c.d - ux * c.air + w) * h; uy += ((t0.y - p.y) * k - (uy - vy) * c.d - uy * c.air) * h; uz += ((t0.z - p.z) * k - (uz - vz) * c.d - uz * c.air + w * .5) * h;
        const m = Math.hypot(ux, uy, uz), cap = m > 7 ? 7 / m : 1; p.x += ux * cap * h; p.y += uy * cap * h; p.z += uz * cap * h;
        if (c.hit && !(c.kind === 'kilt' && tuck > .5)) hit(c, i, p, caps, up); if (c.kind === 'cape') { const e = girl.B.hips.matrixWorld.elements, kl = girl.soft.kilt, hy = p.y - e[13] + .62, rr = !kl || hy < kl.y ? .15 : hy > .70 ? .14 : hy > .54 ? lerp(kl.r[0], .14, (hy - .54) / .16) : hy > .36 ? lerp(kl.r[1], kl.r[0], (hy - .36) / .18) : lerp(kl.r[2], kl.r[1], clamp((hy - .14) / .22)), dx = p.x - e[12], dz = p.z - e[14], bx = -e[8], bz = -e[10], out = dx * bx + dz * bz, need = rr + .075; if (e[5] > .6 && out < need) { p.x += bx * (need - out); p.z += bz * (need - out); } } if (lapUp > .3 && tuck < .5 && cos(c.az) > -.2) { let y = -9; for (const s of SD) { const q = LAP[s], tt = (p.x - q.a.x) * q.d.x + (p.z - q.a.z) * q.d.z, h2 = q.d.x * q.d.x + q.d.z * q.d.z || 1; y = Math.max(y, q.a.y + q.d.y * clamp(tt / h2, 0, q.len)); } y += .082; if (p.y < y) p.y = lerp(p.y, y, clamp((lapUp - .3) * 2.5)); } if (p.y < .03) p.y = .03;
        t1.subVectors(p, a).normalize(); t0.copy(c.R[i]).sub(c.R[i - 1]).normalize(); const co = clamp(t1.dot(t0), -1, 1), lim = (c.kind === 'kilt' && lapUp < .05 && tuck < .1 ? .75 : c.m[i - 1]) + (1 - lean) * .8 + (c.kind === 'hair' || c.kind === 'tail' ? Math.acos(clamp(-t0.y, -1, 1)) * .9 : 0), an = Math.acos(co); if (an > lim) { t2.copy(t1).addScaledVector(t0, -co).normalize(); t1.copy(t0).multiplyScalar(cos(lim)).addScaledVector(t2, sin(lim)); q.lerp(p, .5); } p.copy(a).addScaledVector(t1, L); }
    });
      if (LOCKS[0].on) for (let i = 1; i < 6; i++) for (let j = 0; j < 7; j++) { const c = LOCKS[j], a = LOCKS[Math.max(0, j - 1)], b = LOCKS[Math.min(6, j + 1)]; t0.set((a.P[i].x - a.R[i].x + b.P[i].x - b.R[i].x) * .5, (a.P[i].y - a.R[i].y + b.P[i].y - b.R[i].y) * .5, (a.P[i].z - a.R[i].z + b.P[i].z - b.R[i].z) * .5).add(c.R[i]); c.P[i].lerp(t0, .12 + i * .03); } // strands next to each other stay together
      if (LOCKS[0].on) LOCKS.forEach(over); const TL = CH[CH.length - 1]; if (TL.on) over(TL);
      if (RING[0].on) for (let i = 1; i < RING[0].used; i++) for (let j = 0; j < 8; j++) { const a = RING[(j + 7) % 8], b = RING[(j + 1) % 8], c = RING[j]; t0.set((a.P[i].x - a.R[i].x + b.P[i].x - b.R[i].x) * .5, (a.P[i].y - a.R[i].y + b.P[i].y - b.R[i].y) * .5, (a.P[i].z - a.R[i].z + b.P[i].z - b.R[i].z) * .5).add(c.R[i]); c.P[i].lerp(t0, .10); } // the cloth between two folds pulls on both
    }
    CH.forEach(c => { if (!c.on) return; c.PB.matrixWorld.decompose(po, q0, sc); for (let i = 1; i < c.n; i++) { const b = c.B[i - 1]; if (i < c.used) { t0.subVectors(c.P[i], c.P[i - 1]).normalize().applyQuaternion(iq.copy(q0).invert()); b.quaternion.setFromUnitVectors(c.dir[i], t0); q0.multiply(b.quaternion); } else { b.quaternion.identity(); } } });
  }
  return { chains, CH, SH }; };
  const q0 = new Quaternion(), q1 = new Quaternion(), iq = new Quaternion(), t2 = V(), ax = V(), mineS = softOf(girl, G.capsules), CH = mineS.CH, chains = mineS.chains;
  G.strand = i => CH[i];

  /* ---------- fingers ---------- */
  const FG = girl.FING, hands = {}; SD.forEach(s => { hands[s] = { c: [.2, .2, .2, .2], b: [.3, .3, .3, .3], t: 0, u: 0, sp: 0, st: 0, fit: null, F: FG.map((_, i) => girl.B['f' + s + i]), G: FG.map((_, i) => girl.B['g' + s + i]), g0: FG.map((_, i) => girl.B['g' + s + i].position.clone()), T: girl.B['thm' + s], U: girl.B['thn' + s], H: girl.B['hand' + s] }; });
  const TQ = {}; SD.forEach(s => { const d = s === 'L' ? 1 : -1; TQ[s] = new Quaternion().setFromUnitVectors(V(-d * .2, -.8, .55).normalize(), V(-d * .82, -.30, .40).normalize()); });
  // [bend at the knuckle x4], [bend in the middle x4], thumb over (0..1), thumb bend, spread
  const SHAPE = {
    open: [[-.10, -.06, -.06, -.10], [.06, .06, .06, .08], 0, 0, .22], flat: [[.05, .05, .06, .08], [.10, .10, .12, .14], .08, .05, .05], soft: [[.24, .34, .42, .50], [.34, .44, .52, .58], .18, .15, .04],
    fist: [[1.30, 1.36, 1.38, 1.40], [1.45, 1.45, 1.45, 1.45], .95, .7, 0], loose: [[.62, .72, .80, .86], [.85, .92, .98, 1.02], .42, .35, 0], point: [[.02, 1.22, 1.32, 1.36], [.06, 1.40, 1.42, 1.42], .85, .6, 0],
    dainty: [[.10, .30, .24, -.02], [.18, .42, .34, .08], .25, .1, .14], thumb: [[1.30, 1.36, 1.38, 1.40], [1.45, 1.45, 1.45, 1.45], -.35, 0, 0], vee: [[-.04, .02, 1.34, 1.38], [.04, .05, 1.45, 1.45], .85, .62, .30], reach: [[-.02, .04, .08, .10], [.24, .28, .30, .32], .10, .05, .14],
  };
  const ACT = { wave: { R: 'open' }, giggle: 'flat', pat: 'soft', jump: 'open', leap: 'open', bounce: 'open', cheer: 'open', twirl: 'dainty', kick: 'loose', curl: 'fist', no: { R: 'point' }, think: { R: 'point' }, point: 'point', nails: 'open', proud: 'fist', sway: 'dainty', boop: 'open', dizzy: 'open', reach: 'reach', kickup: 'dainty', wink: 'soft' };

  // the triangles of a thing that are near her hand, measured from her hand
  const m1 = new Matrix4(), m2 = new Matrix4(), va = V(), vb = V(), vc = V();
  const near = (obj, H, reach = .17) => {
    const out = [], seen = new Set(); m2.copy(H.matrixWorld).invert(); obj.updateWorldMatrix(true, true);
    obj.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry || !m.geometry.attributes.position || m.isSkinnedMesh) return; const key = m.geometry.uuid + (m.parent ? m.parent.uuid : ''); if (seen.has(key)) return; seen.add(key); m1.multiplyMatrices(m2, m.matrixWorld); const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count; if (n > 60000) return; tris(out, p, ix, n, m1, reach); }); return out;
  };
  const tris = (out, p, ix, n, M, reach) => { const e = M.elements, C = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); C[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; C[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; C[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = 0; i < n; i += 3) { const a = (ix ? ix.getX(i) : i) * 3, b = (ix ? ix.getX(i + 1) : i + 1) * 3, c = (ix ? ix.getX(i + 2) : i + 2) * 3, x = (C[a] + C[b] + C[c]) / 3, y = (C[a + 1] + C[b + 1] + C[c + 1]) / 3, z = (C[a + 2] + C[b + 2] + C[c + 2]) / 3, r = Math.sqrt(Math.max((C[a] - x) ** 2 + (C[a + 1] - y) ** 2 + (C[a + 2] - z) ** 2, (C[b] - x) ** 2 + (C[b + 1] - y) ** 2 + (C[b + 2] - z) ** 2, (C[c] - x) ** 2 + (C[c + 1] - y) ** 2 + (C[c + 2] - z) ** 2)); if (Math.hypot(x, y + .05, z) - r > reach) continue; out.push([C[a], C[a + 1], C[a + 2], C[b], C[b + 1], C[b + 2], C[c], C[c + 1], C[c + 2], x, y, z, r]); } return out; };
  const cp = V(), Ray = new THREE.Raycaster().ray.constructor;
  // how far a point is from a triangle, squared
  const d2tri = (t, x, y, z) => { const ax = t[0], ay = t[1], az = t[2], ux = t[3] - ax, uy = t[4] - ay, uz = t[5] - az, wx = t[6] - ax, wy = t[7] - ay, wz = t[8] - az, px = x - ax, py = y - ay, pz = z - az, d1 = ux * px + uy * py + uz * pz, d2 = wx * px + wy * py + wz * pz; let v = 0, w = 0;
    if (!(d1 <= 0 && d2 <= 0)) { const bx = px - ux, by = py - uy, bz = pz - uz, d3 = ux * bx + uy * by + uz * bz, d4 = wx * bx + wy * by + wz * bz, qx = px - wx, qy = py - wy, qz = pz - wz, d5 = ux * qx + uy * qy + uz * qz, d6 = wx * qx + wy * qy + wz * qz, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
      if (d3 >= 0 && d4 <= d3) v = 1; else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3 || 1e-9); else if (d6 >= 0 && d5 <= d6) w = 1; else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6 || 1e-9); else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / ((d4 - d3) + (d5 - d6) || 1e-9); v = 1 - w; } else { const k = 1 / (va + vb + vc || 1e-9); v = vb * k; w = vc * k; } }
    return (px - ux * v - wx * w) ** 2 + (py - uy * v - wy * w) ** 2 + (pz - uz * v - wz * w) ** 2; };
  const touching = (L, x, y, z, r) => { for (let i = 0; i < L.length; i++) { const t = L[i], dx = x - t[9], dy = y - t[10], dz = z - t[11], R = r + t[12]; if (dx * dx + dy * dy + dz * dz > R * R) continue; if (d2tri(t, x, y, z) < r * r) return true; } return false; };
  // how far a thing sticks out of its middle towards her palm: her hand goes on its outside
  const girth = (L, d, y0, z0) => { let best = 0; const D = V(d, 0, 0), O = V(-d * .001, y0, z0), ray = new Ray(O, D); for (const t of L) { if (Math.abs(t[10] - y0) > t[12] + .001 || Math.abs(t[11] - z0) > t[12] + .001) continue; if (ray.intersectTriangle(va.set(t[0], t[1], t[2]), vb.set(t[3], t[4], t[5]), vc.set(t[6], t[7], t[8]), false, cp)) best = Math.max(best, Math.abs(cp.x - O.x)); } return best; };
  /* close each finger until it meets the thing. L = triangles, all measured from her hand */
  const FR = .0088, wrap = (s, L, st, want) => {
    const d = s === 'L' ? 1 : -1, h = hands[s], c = [], b = []; let got = 0;
    FG.forEach(([z, l], i) => { const by = -.055, bz = z * .92, l1 = .003 + l * .5, l2 = (l * .5) * (1 + st * .5), z1 = z * 1.05, z2 = z * 1.08; let a = -.22, prev = -.22, ok = false; const at = (a, r, k) => [-d * sin(a) * l1 * k, by - cos(a) * l1 * k, lerp(bz, z1, k)];
      for (; a <= 1.50; a += .09) { const p = at(a, 0, 1), m = at(a, 0, .55); if (touching(L, p[0], p[1], p[2], FR) || touching(L, m[0], m[1], m[2], FR)) { ok = true; break; } prev = a; } if (!ok) prev = want;
      let e = 0, pe = 0, hit2 = false; const p1 = at(prev, 0, 1); for (; e <= 1.62; e += .10) { const q = prev + e; let bad = false; for (const k of [.5, 1]) { if (touching(L, p1[0] - d * sin(q) * l2 * k, p1[1] - cos(q) * l2 * k, lerp(z1, z2, k), FR - .0008)) { bad = true; break; } } if (bad) { hit2 = true; break; } pe = e; } if (!hit2 && !ok) pe = want * .9; if (ok || hit2) got++; c.push(prev); b.push(hit2 ? pe : Math.min(pe, 1.45)); });
    // the thumb comes round from the other side
    let t = 0, k = 0; const A = [-d * .004, -.018, .020], Bv = [-d * .006, -.022, .006], qd = new Quaternion(); for (; k <= 1.001; k += .1) { qd.identity().slerp(TQ[s], k); va.set(...A).applyQuaternion(qd); vb.set(...Bv).applyQuaternion(qd).add(va); if (touching(L, va.x, va.y - .018, va.z + .024, .0095) || touching(L, vb.x, vb.y - .018, vb.z + .024, .0095)) break; t = k; }
    return { c, b, t, u: got ? .25 : .15, got };
  };
  const rel = new Matrix4(), RP = V(), RQ = new Quaternion(), RS = V();
  const fitTo = (s, obj, st, want, dt) => { const h = hands[s]; rel.copy(h.H.matrixWorld).invert().multiply(obj.matrixWorld).decompose(RP, RQ, RS); const f = h.fit; h.ft = (h.ft || 0) - dt; if (f && f.obj === obj && (h.ft > 0 || (f.p.distanceTo(RP) < .006 && Math.abs(f.q.dot(RQ)) > .997))) return f; const L = near(obj, h.H); h.ft = .16; const w = wrap(s, L, st, want); return h.fit = Object.assign(w, { obj, p: RP.clone(), q: RQ.clone(), n: L.length }); };
  // something from the wardrobe that lives in her hand, such as a wand
  let worn = null; const wornFit = () => { const p = girl.parts.hand; if (!p || !girl.carry) { worn = null; return null; } if (worn && worn.key === p.key) return worn.f; const g = p.geo, L = tris([], g.attributes.position, g.index, g.index.count, m1.copy(girl.skel.boneInverses[girl.bones.indexOf(girl.B.handR)]), .17); worn = { key: p.key, f: wrap('R', L, 1, 1.0) }; return worn.f; };
  G.gripWidth = (s, obj, at) => { const H = hands[s].H; m2.copy(H.matrixWorld).invert(); const p = at.clone().applyMatrix4(m2), L = near(obj, H, .30); L.forEach(t => { t[0] -= p.x; t[3] -= p.x; t[6] -= p.x; t[9] -= p.x; }); return girth(L, s === 'L' ? 1 : -1, p.y, p.z); };

  function fingers(dt) {
    const A = girl.act && girl.act.name, w = clamp(girl.vel / .9), run = clamp((girl.vel - 1.8) / .8);
    SD.forEach(s => {
      const h = hands[s], n = G.handNow[s], d = s === 'L' ? 1 : -1, g = n.w > .02 && girl.ik[s]; let S = SHAPE.soft, c, b, t, u, sp, st = 0, k = 13;
      if (g) {
        const obj = g.on, near2 = n.far < .035 && n.w > .8;
        if (obj && near2) { const f = fitTo(s, obj, g.ax || g.wrap ? 1 : 0, g.curl == null ? 1.1 : g.curl * 1.2, dt); ({ c, b, t, u } = f); st = g.ax || g.wrap ? 1 : .0; sp = 0; k = 20; if (g.shape) { const q = SHAPE[g.shape]; c = q[0]; b = q[1]; t = q[2]; u = q[3]; } }
        else if (g.shape) S = SHAPE[g.shape]; else if (obj && !near2) S = SHAPE.reach;
        else if (g.ax) { const th = clamp((n.r - .008) / .012); c = [1.38, 1.42, 1.42, 1.42]; const m = 1.45 - th * .55; b = [m, m, m, m]; t = 1; u = .2; sp = 0; st = 1; }
        else { const q = g.curl == null ? 1 : g.curl; S = q < .05 ? SHAPE.flat : null; if (!S) { c = [1.0, 1.08, 1.14, 1.2].map(v => v * q); b = [.9, .95, 1, 1.05].map(v => v * q + .1); t = q * .6; u = q * .3; sp = .10 * (1 - q); } }
      } else {
        h.fit = null; const f = s === 'R' && wornFit(); if (f && f.got) { ({ c, b, t, u } = f); st = 1; sp = 0; }
        else { const q = ACT[A]; const nm = q && (typeof q === 'string' ? q : q[s]); if (nm && !(A === 'point' && (girl.act.o.side > 0 ? 'L' : 'R') !== s)) S = SHAPE[nm]; else if (A === 'dance') { const m = Math.floor(girl.act.t / 2) % 3; S = SHAPE[m === 1 ? 'fist' : m === 2 ? 'point' : 'open']; } else if (girl.handPose) S = SHAPE[girl.handPose]; }
      }
      if (S && !c) { [c, b, t, u, sp] = S; if (S === SHAPE.soft) { // never quite still, and closing a little as she runs
        const j = girl.t * .9 + (d > 0 ? 0 : 1.7); c = c.map((v, i) => v + .07 * sin(j + i * .7) + .10 * w + .45 * run); b = b.map((v, i) => v + .06 * sin(j * 1.1 + i * .6 + 1) + .10 * w + .45 * run); t += .3 * run; } }
      // the little finger leads, the pointing finger follows
      h.st = damp(h.st, st, 14, dt); h.t = damp(h.t, t, k * .8, dt); h.u = damp(h.u, u, k * .8, dt); h.sp = damp(h.sp, sp || 0, 10, dt);
      for (let i = 0; i < 4; i++) { h.c[i] = damp(h.c[i], c[i], k * (.8 + i * .13), dt); h.b[i] = damp(h.b[i], b[i], k * (.7 + i * .13), dt); h.F[i].rotation.set((i - 1.4) * h.sp * .55, 0, -d * h.c[i]); h.G[i].rotation.z = -d * h.b[i]; h.G[i].position.y = h.g0[i].y * (1 + .35 * h.st); }
      if (h.t < 0) h.T.quaternion.setFromAxisAngle(va.set(1, 0, 0), h.t * 3.2); else h.T.quaternion.identity().slerp(TQ[s], h.t); h.U.rotation.set(0, d * h.u * .4, -d * h.u * .8);
    });
  }

  /* ---------- outside an activity: hands that hold a toy, press a button, stroke her hair ---------- */
  const rc = new THREE.Raycaster(), box = new THREE.Box3(), life = G.life = { at: null };
  // the outside of a thing, seen from a direction: a point on it and the way in
  const side = (obj, mid, dir) => { rc.set(mid.clone().addScaledVector(dir, 1.2), dir.clone().negate()); rc.near = 0; rc.far = 1.3; const h = rc.intersectObject(obj, true).find(q => q.object.visible); return h ? h.point : mid.clone().addScaledVector(dir, .1); };
  life.hold = t => { // where her two hands go on this toy, kept as places on the toy
    const o2 = t.obj, flat = t.id === 'book', mid = box.setFromObject(o2).getCenter(V()), yaw = girl.yaw, out = {}; if (!flat) mid.y = lerp(box.min.y, box.max.y, .40); SD.forEach(s => { const d = s === 'L' ? 1 : -1, dir = (flat ? V(d, -.25, 0) : t.mode === 'cradle' ? V(d * .62, -.74, s === 'L' ? -.05 : .26) : V(d * .92, -.16, .42)).normalize().applyAxisAngle(V(0, 1, 0), yaw), p = side(o2, mid, dir); if (flat) p.addScaledVector(V(0, 0, .02).applyAxisAngle(V(0, 1, 0), yaw), 1); out[s] = { p: o2.worldToLocal(p.clone()), n: dir.clone().negate().applyQuaternion(iq.copy(o2.getWorldQuaternion(q0)).invert()) }; }); t.pts = out; };
  const grasp = (t, s) => { const q = t.pts[s], d = s === 'L' ? 1 : -1; return t['ik' + s] = t['ik' + s] || { on: t.obj, body: 1, max: 2.1, fast: 20, curl: .5, at: () => t.obj.localToWorld(q.p.clone()), get palm() { return q.n.clone().applyQuaternion(t.obj.getWorldQuaternion(q1)); }, get dir() { return V(-d * .55, .12, .9).applyAxisAngle(V(0, 1, 0), girl.yaw + girl.spinA); }, elbow: [.9, -.6, -.15] }; };
  life.touch = (obj, up) => { life.obj = obj; life.p = null; life.up = up; }; // up: it is a toy in your hand, held out to her
  life.step = dt => {
    const ik = {}, t = G.heldToy() || life.pick, A = girl.act; if (t) { if (!t.pts) life.hold(t); SD.forEach(s => { if (!(A && s === 'R' && A.name === 'wave') && !t.air) ik[s] = grasp(t, s); }); }
    else if (life.pet) { // her hand glides over the fur, from its head down its back, and comes round again
      const w = life.pet, p = w.p; if (!w.s) w.s = G.shoulder('L').distanceTo(p.fur(.5)) < G.shoulder('R').distanceTo(p.fur(.5)) ? 'L' : 'R'; w.t += dt; const u = w.t / 1.25, n = Math.floor(u), f = u - n, on = f < .68, k = on ? smooth(0, .68, f) : 1 - smooth(.68, 1, f), up = on ? 0 : sin((f - .68) / .32 * Math.PI) * .07; if (n !== w.n) { w.n = n; G.pets.pat(p, n % 2 ? 1 : 2); } else if (on) p.lov = 1;
      ik[w.s] = w.ik = w.ik || { at: () => w.at, shape: 'flat', max: 1.9, fast: 16, body: 1, palm: V(0, -1, 0), elbow: [1, .1, -.2], get dir() { return p.B.head.getWorldPosition(V()).sub(G.shoulder(w.s)).setY(-.05).normalize(); } }; w.at = p.fur(k * .95).add(V(0, .022 + up, 0)); life.p = null; girl.leanTo = 0;
    }
    else if (A && A.name === 'reach' && life.obj) { // the nearest hand goes to the thing itself
      if (!life.p) { box.setFromObject(life.obj); const c = V(), L = G.shoulder('L'), R = G.shoulder('R'), m = L.clone().add(R).multiplyScalar(.5); c.copy(m); c.y -= .08; box.clampPoint(c, c); const mid = box.getCenter(V()); mid.y = clamp(c.y, box.min.y + .04, box.max.y - .04); rc.set(m, mid.clone().sub(m).normalize()); rc.near = 0; rc.far = 3; const h = rc.intersectObject(life.obj, true).find(q => q.object.visible); life.p = h ? h.point : c; life.s = life.p.distanceTo(L) < life.p.distanceTo(R) ? 'L' : 'R'; life.gap = life.p.distanceTo(m); }
      if (life.up) { life.p.copy(life.obj.position); life.gap = .42; } const p = life.p; if (life.gap < 1.15) for (const s of life.up ? SD : [life.s]) ik[s] = { at: () => { const o2 = G.shoulder(s), v = p.clone().sub(o2), l = v.length(); return l > .62 ? o2.addScaledVector(v, .62 / l) : p; }, tip: 1, shape: 'reach', max: 1.9, get dir() { return p.clone().sub(G.shoulder(s)).add(V(0, -.05, 0)).normalize(); }, palm: V(0, -1, 0) }; girl.leanTo = clamp((life.gap - .42) * 1.1, 0, .5); }
    else { life.p = null; girl.leanTo = 0; if (A && A.name === 'hair' && CH[0].on) { const s = A.o.side > 0 ? 'L' : 'R', c = CH[A.o.side > 0 ? 0 : 6], k = smooth(.15, .85, (A.t / A.d) * 1.5 % 1); ik[s] = { at: () => t2.lerpVectors(c.P[0], c.P[1], .2 + k * 1.1).clone().add(V(0, 0, .055)), curl: .28, dir: V(0, .5, .2), palm: V(0, 0, -1).applyAxisAngle(V(0, 1, 0), girl.yaw), max: 1.6, elbow: [1, -.4, .2] }; } }
    if (G.mk && G.mk.ik) Object.assign(ik, G.mk.ik); if (G.frIk) Object.assign(ik, G.frIk); girl.ik = ik;
  };
  // her friends' hair, skirts and capes move the same way
  const others = new Map(); const pals = dt => { if (!G.kids) return; G.kids.list.forEach(k => { const b = k.b; let s = others.get(b); if (!s) others.set(b, s = softOf(b, G.capsFor(b), 1)); if (!b.group.visible) return; if (Math.abs(b.group.position.x - G.cam.position.x) > 6) return; b.group.updateMatrixWorld(true); s.chains(dt); }); }; G.softOf = (b, dt) => { let s = others.get(b); if (!s) others.set(b, s = softOf(b, G.capsFor(b), 1)); b.group.updateMatrixWorld(true); s.chains(dt); };
  G.soft = dt => { fingers(dt); G.breeze = G.blow || (girl.pos.x > 5 * 8.4 - 4.2 && G.place !== 'salon' && G.place !== 'store' && !(G.placeNow() && !G.placeNow().open) ? G.placeNow() ? .6 : 1.1 : .22); chains(dt); pals(dt); }; G.softState = b => b ? others.get(b) : mineS;
  G.handShapes = SHAPE; G.hands = hands;
})();
