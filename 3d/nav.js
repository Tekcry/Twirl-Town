/* Twirl Town 3D - finding a way: she walks around furniture and walls, never through them */
'use strict';
(function () {
  const K = window.K3, H = K.HOUSE, C = .10, Z0 = -1.80, Z1 = 2.10, NZ = Math.round((Z1 - Z0) / C) + 1;
  // built-in things, per room: left, right, back, front, how much room she needs
  const N0 = K.navFix = {}, FIX = { 1: [[2.30, 4.14, -2.2, -1.50, .36], [.06, 1.18, -2.2, -1.58, .38], [1.24, 2.00, -2.2, -1.26, .30]], 0: [[-3.53, -1.57, -2, -.92, .22], [-1.41, -.39, -2.2, -2.12, .20], [-.43, -.36, -2.2, -1.18, .36], [.53, 1.77, -1.19, -.57, .17], [2.84, 3.40, -2, -1.21, .22]], 3: [[-2.19, 1.49, -1.21, -.50, .17], [-4.0, -3.0, -2.2, -1.32, .38], [2.28, 3.62, -2.2, -.66, .38]] }; N0.FIX = FIX;
  const FOOT = { tree: [.5, .5], palm: [.45, .45], umbrella: [.3, .3] }; // only the trunk stands on the ground
  let obs = [], X0 = 0, NX = 0, seen = null;
  const N = K.nav = { r: h => h > 1.15 ? .38 : h > .7 ? .27 : .21 };
  N.build = (a, b, more = []) => {
    X0 = a; NX = Math.round((b - a) / C) + 1; obs = []; const add = (x, z, hw, hd, r, t = 0) => obs.push({ x, z, hw, hd, r, c: Math.cos(t), s: Math.sin(t), R: Math.hypot(hw, hd) + r });
    H.R.forEach(R => {
      (FIX[R.i] || []).forEach(([l, r, k, f, w]) => add(R.X + (l + r) / 2, (k + f) / 2, (r - l) / 2, (f - k) / 2, w));
      R.items.forEach(e => { if (e.f.mount !== 'floor' || e.q.y > .1 || e.held) return; const s = e.q.s, F = FOOT[e.q.id]; add(R.X + e.q.x, e.q.z, (F ? F[0] : e.f.w) * s / 2, (F ? F[1] : e.f.d) * s / 2, N.r(e.f.h * s), e.q.r * Math.PI / 4); });
      if (R.i < H.rooms - 1) add(R.X + H.w / 2, -1.45, .09, .86, .36);
    });
    more.forEach(([x, z, r]) => add(x, z, 0, 0, r));
    if (!seen || seen.length !== NX * NZ) seen = new Int8Array(NX * NZ); seen.fill(0);
  };
  // is this spot taken? k < 1 allows her a little closer
  N.hit = (x, z, k = 1) => { if (x < X0 || x > X0 + (NX - 1) * C || z < Z0 - .02 || z > Z1) return true; for (const o of obs) { const dx = x - o.x, dz = z - o.z; if (Math.abs(dx) > o.R || Math.abs(dz) > o.R) continue; const u = Math.max(0, Math.abs(dx * o.c - dz * o.s) - o.hw), v = Math.max(0, Math.abs(dx * o.s + dz * o.c) - o.hd), r = o.r * k; if (u * u + v * v < r * r) return true; } return false; };
  const cell = i => { if (!seen[i]) seen[i] = N.hit(X0 + (i % NX) * C, Z0 + Math.floor(i / NX) * C) ? 1 : 2; return seen[i] === 1; };
  const sees = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .05); for (let i = 1; i < n; i++) if (N.hit(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, .97)) return false; return true; };
  // the free spot closest to a point
  N.free = (x, z) => { if (!N.hit(x, z)) return [x, z]; const ci = Math.round((x - X0) / C), cj = Math.round((z - Z0) / C); let b = null, bd = 9; for (let r = 0; r < 26; r++) { if (b && r * C > bd + C) break; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const p = ci + i, q = cj + j; if (p < 0 || q < 0 || p >= NX || q >= NZ || cell(q * NX + p)) continue; const px = X0 + p * C, pz = Z0 + q * C, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; b = [px, pz]; } } } return b; };
  // a walk from a to b: a short list of corners, or null if everything is blocked. exact = she has to end up right there
  N.path = (ax, az, bx, bz, exact) => {
    const A = N.free(ax, az), B = N.free(bx, bz); if (!A || !B) return null; const end = exact || Math.hypot(B[0] - bx, B[1] - bz) < .02 ? [bx, bz] : B, pts = [];
    if (sees(A, B)) pts.push(B); else {
      const id = p => Math.round((p[1] - Z0) / C) * NX + Math.round((p[0] - X0) / C), near = p => { let i = id(p); if (!cell(i)) return i; for (const d of [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) if (i + d >= 0 && i + d < NX * NZ && !cell(i + d)) return i + d; return i; }, s = near(A), t = near(B), tx = t % NX, tz = Math.floor(t / NX), g = new Map([[s, 0]]), from = new Map(), shut = new Set(), h = [];
      const push = (f, i) => { h.push([f, i]); let k = h.length - 1; while (k) { const p = (k - 1) >> 1; if (h[p][0] <= h[k][0]) break; [h[p], h[k]] = [h[k], h[p]]; k = p; } }, pop = () => { const o = h[0], l = h.pop(); if (h.length) { h[0] = l; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1][0] < h[c][0]) c++; if (h[k][0] <= h[c][0]) break; [h[k], h[c]] = [h[c], h[k]]; k = c; } } return o[1]; };
      const est = i => { const a = Math.abs(i % NX - tx), b = Math.abs(Math.floor(i / NX) - tz); return Math.max(a, b) + .414 * Math.min(a, b); }; push(est(s), s); let ok = false;
      while (h.length) { const i = pop(); if (i === t) { ok = true; break; } if (shut.has(i)) continue; shut.add(i); const x = i % NX, z = Math.floor(i / NX), gi = g.get(i); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { if (!dx && !dz) continue; const p = x + dx, q = z + dz; if (p < 0 || q < 0 || p >= NX || q >= NZ) continue; const n = q * NX + p; if (shut.has(n) || cell(n) || dx && dz && (cell(z * NX + p) || cell(q * NX + x))) continue; const c = gi + (dx && dz ? 1.414 : 1); if (c < (g.has(n) ? g.get(n) : 1e9)) { g.set(n, c); from.set(n, i); push(c + est(n), n); } } }
      if (!ok) return null; const raw = [B]; for (let i = t; i !== s; i = from.get(i)) raw.push([X0 + (i % NX) * C, Z0 + Math.floor(i / NX) * C]); raw.push(A); raw.reverse();
      for (let i = 0; i < raw.length - 1;) { let j = Math.min(raw.length - 1, i + 60); while (j > i + 1 && !sees(raw[i], raw[j])) j--; pts.push(raw[j]); i = j; } // straight lines where nothing is in the way
    }
    if (A[0] !== ax || A[1] !== az) pts.unshift(A); if (end[0] !== B[0] || end[1] !== B[1]) pts.push(end);
    let len = 0, p = [ax, az]; pts.forEach(q => { len += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }); return { pts, len };
  };
})();
