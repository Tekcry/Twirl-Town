/* Twirl Town 3D - putting makeup on by hand. Tap a colour and its tool appears beside her face, loaded with it.
   The tool floats a little above your finger so you can see its tip, and the colour goes on where the tip rubs. It stays only where you have been until that part is covered. Nail polish works the same, nail by nail */
'use strict';
(function () {
  const G = window.G3, K = window.K3, { clamp, lerp, smooth, damp, mat, ball, tube, lathe, cyl } = K, V = G.V, Snd = G.Snd, girl = G.girl, U = girl.U, sin = Math.sin, cos = Math.cos, PI = Math.PI, $ = s => document.querySelector(s), hand = G.hand, N = 128, SPAN = .72;
  const px = new Uint8Array(N * N * 4), tex = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true; U.uMask.value = tex;
  const val = new Float32Array(N * N), show = () => { for (let i = 0; i < val.length; i++) px[i * 4] = val[i] * 255; tex.needsUpdate = true; }, wipe = () => { val.fill(0); show(); }, get = (x, y) => { const a = clamp(Math.round((x / SPAN + .5) * N - .5), 0, N - 1), b = clamp(Math.round((y / SPAN + .5) * N - .5), 0, N - 1); return val[b * N + a]; };
  const stamp = (x, y, r, a) => { const cx = (x / SPAN + .5) * N - .5, cy = (y / SPAN + .5) * N - .5, R = r / SPAN * N; for (let j = Math.max(0, Math.floor(cy - R)); j <= Math.min(N - 1, cy + R); j++) for (let i = Math.max(0, Math.floor(cx - R)); i <= Math.min(N - 1, cx + R); i++) { const d = Math.hypot(i - cx, j - cy) / R; if (d < 1) { const q = j * N + i; val[q] = Math.min(1, val[q] + a * (1 - d * d * d)); } } };

  /* ---------- where things are on her face (the same sums as in the face shader) ---------- */
  const RX = .073, eyeTop = ex => { const c = lerp(-.030, .030, U.uHappy.value), hT = lerp(.076, c, U.uBlink.value); return hT * Math.sqrt(clamp(1 - ex * ex / (RX * RX), .0005, 1)); }, slant = ex => ex * (.10 - U.uTilt.value * .15) * (1 - U.uBlink.value * 1.9);
  // a point on the lid: ex = along the eye, up = above the lash line. It stays the same place with her eyes open or shut
  const lidAt = (s, ex, up) => ({ x: s * (ex + .148), y: eyeTop(ex) + up + slant(ex) - .022 }), lidOf = (x, y) => { const s = x < 0 ? -1 : 1, ex = Math.abs(x) - .148; return { s, ex, up: y + .022 - slant(ex) - eyeTop(ex) }; };
  const lipsAt = (u, v) => { const w = lerp(.066, .096, U.uWide.value), x = u * w, mx = clamp(1 - u * u), cv = U.uSmile.value * .036, mid = -cv * mx + cv * .55, up = .0185 * Math.pow(mx, .72), dn = .0255 * Math.pow(mx, .66); return { x, y: -.200 + mid + (v > 0 ? v * up : v * dn) }; };
  const grid = (n, m, f) => { const L = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = f((i + .5) / n * 2 - 1, (j + .5) / m * 2 - 1); if (p) L.push(p); } return L; };
  const both = f => [1, -1].map(f), KIND = {
    lips: { mode: 1, r: .024, a: .8, tool: 'lipstick', parts: () => [grid(13, 4, (u, v) => lipsAt(u * .92, v * .8))], c: () => [{ x: 0, y: -.205 }], sw: [.075, 0] },
    blush: { mode: 2, r: .046, a: .42, tool: 'makeup', s: 1.5, parts: () => both(s => grid(8, 6, (u, v) => u * u + v * v < 1 ? { x: s * .232 + u * .066, y: -.128 + v * .046 } : null)), c: () => both(s => ({ x: s * .232, y: -.128 })), sw: [.045, .018] },
    shadow: { mode: 3, r: .026, a: .6, tool: 'makeup', shut: 1, lid: 1, parts: () => both(s => grid(11, 4, (u, v) => ({ x: s * (u * RX * .98 + .148), y: .021 + v * .019 }))), c: () => both(s => lidAt(s, 0, .022)), sw: [.070, .004] },
    liner: { mode: 4, r: .019, a: 1, tool: 'liner', shut: 1, lid: 1, parts: () => both(s => grid(16, 1, u => ({ x: s * (u * RX * 1.12 + .008 + .148), y: 0 }))), c: () => both(s => lidAt(s, 0, 0)), sw: [.078, .010] },
    lash: { mode: 5, tool: 'mascara', c: () => both(s => { const p = lidAt(s, .045, .012); return p; }), sw: [.018, .045] },
    nail: { tool: 'polish' },
  };
  // the tools that are not in the kitchen or bathroom drawer
  K.PROP.mascara = () => K.mk(a => { a(tube([[0, .055, 0], [0, .20, 0]], .015, { n: 8, m: 4 }), '#ff5fa8'); a(cyl(.0155, .0155, .012, .003, 14), '#ffcf4a', 0, .058, 0); a(tube([[0, .05, 0], [0, .0, 0]], .004, { n: 6, m: 3 }), '#2b2030'); for (let i = 0; i < 7; i++) a(K.ring(.007 + .003 * sin((i + 1) / 8 * PI), .0035, { m: 10, y: -.030 + i * .010 }), '#2b2030'); a(ball(.006, .010, .006, 8), '#2b2030', 0, -.030, 0); }, '#fff', '#fff', { shadow: false });
  K.PROP.polish = c => K.mk(a => { a(tube([[0, .040, 0], [0, .125, 0]], t => .016 - .003 * t, { n: 10, m: 4 }), '#4a3a5a'); a(cyl(.0165, .0165, .010, .003, 14), '#ffcf4a', 0, .042, 0); a(tube([[0, .04, 0], [0, .010, 0]], .0035, { n: 6, m: 3 }), '#c9ced8'); a(lathe([[.001, -.012], [.0065, -.006], [.0070, .006], [.0045, .014], [.001, .014]], 12), '@4'); }, c, '#fff', { shadow: false });

  /* ---------- the job in hand ---------- */
  let J = null; const M = G.mk = { on: false, ik: null }, head = girl.B.head, q1 = new THREE.Quaternion(), ZZ = V(0, 0, 1), hp = (x, y, z = 0) => { const f = K.faceAt(x, y); return head.localToWorld(V(f.p.x, f.p.y + .36, f.p.z + z)); };
  // where the finger is on her face
  const onFace = (x, y) => { const r = G.aim(x, y), i = head.matrixWorld.clone().invert(), o = r.origin.clone().applyMatrix4(i), d = r.direction.clone().transformDirection(i); let z = .33, X = 0, Y = 0; for (let k = 0; k < 4; k++) { const t = (z - o.z) / d.z; X = o.x + d.x * t; Y = o.y + d.y * t - .36; if (Math.hypot(X / .37, Y / .35) > .93) return null; z = K.faceAt(X, Y).p.z; } return { x: X, y: Y }; };
  M.take = (k, v) => { // a colour was tapped: here is its tool
    const kind = k === 'lash' && v === 'liner' ? 'liner' : k; if (!KIND[kind] || !v || v === 'none' || G.isOn(k, v)) { M.drop(); return false; }
    const same = J && J.kind === kind && J.k === k && !J.end; if (same) { if (kind !== 'nail' && kind !== 'lash') wipe(); if (kind === 'nail') J.nails.forEach(n => { n.k = 0; n.o.scale.setScalar(.001); n.done = 0; n.o.uni.uC1.value.set(v); }); if (kind === 'nail') { J.side = 'L'; show1(); } G.scene.remove(J.t); } else M.drop();
    const D = KIND[kind], t = new THREE.Group(), c = kind === 'lash' || kind === 'liner' ? undefined : v, o = K.PROP[D.tool](c); o.position.y = { lipstick: .012, makeup: .036, mascara: .010, polish: .010 }[D.tool] || 0; t.add(o); o.traverse(m => { m.castShadow = false; }); G.scene.add(t); t.scale.setScalar(.001);
    if (!same) { J = { kind, D, k, t0: 0, part: 0, idle: 0, amt: [], rz: -2.75 }; if (D.mode) { wipe(); J.amt = D.c().map(() => 0); U.uLashK.value.set(0, 0); } if (kind === 'nail') nails(v); } else { J.amt = J.amt.map(() => 0); J.idle = 0; J.part = kind === 'nail' ? J.part : 0; U.uLashK.value.set(0, 0); }
    Object.assign(J, { v, t, o, at: null, vis: .01, s: D.s || 1, wob: 1 }); if (D.mode) { U.uPk.value = D.mode; if (kind === 'lash') U.uLashN.value = { natural: 1, long: 1.6, glam: 2.2 }[v]; else if (kind !== 'liner') girl.tint(U.uNew, v, 1); if (D.parts) J.pts = D.parts(); }
    M.on = true; girl.turn = 0; girl.shutTo = D.shut || 0; G.markPick(k, v); Snd.pop(); Snd.tone(1180, .1, 'sine', .06, .05, 1.3); return true;
  };
  M.drop = () => { if (!J) return; const j = J; J = null; M.on = false; M.ik = null; G.scene.remove(j.t); girl.shutTo = 0; U.uPk.value = 0; U.uGh.value = 0; wipe(); if (j.nails) { j.nails.forEach(n => n.g.parent && n.g.parent.remove(n.g)); G.refocus(); } hand.classList.remove('on'); G.mark(j.k); };

  /* ---------- nails: one hand held up at a time, close by ---------- */
  function nails(col) {
    J.side = 'L'; J.nails = []; const inv = b => girl.skel.boneInverses[girl.bones.indexOf(b)]; ['L', 'R'].forEach(S => { const d = S === 'L' ? 1 : -1, H = inv(girl.B['hand' + S]).clone().invert(), add = (bn, m, r) => { const b = girl.B[bn], o = K.mk(a => a(ball(...r, 10), '@4'), col, '#fff', { shadow: false, ink: false }), g = new THREE.Group(); g.matrixAutoUpdate = true; inv(b).clone().multiply(H).multiply(m).decompose(g.position, g.quaternion, g.scale); g.add(o); b.add(g); o.scale.setScalar(.001); J.nails.push({ S, o, g, k: 0, done: 0 }); }; girl.FING.forEach(([z, l], i) => add('g' + S + i, mat(d * -.0035, -.0555 - l, z * 1.08, 0, 0, d * -.2), [.0052, .0100, .0080])); add('thn' + S, mat(-d * .010, -.060, .0595), [.0075, .0105, .0055]); });
    show1();
  }
  // looking at the nails: she holds a hand up close, whether it is being painted or not
  M.hand = () => { if (!M.on) show1(M.last || 'L'); };
  function show1(side = J.side) { const d = side === 'L' ? 1 : -1, at = V(), base = () => at.set(girl.pos.x + d * .05, .915, girl.pos.z + .36); M.ik = { [side]: { at: base, dir: V(-d * .10, 1, .10), palm: V(0, 0, -1), curl: 0, shape: 'open', max: 1.7, elbow: [.8, -.9, .1], fast: 9 } }; G.look(girl.pos.x + d * .078, .935, girl.pos.z + .36, .29, .30, { drawer: 1, free: 1, el: .05 }); }

  /* ---------- the finger ---------- */
  // where the tip of the tool is: clear of the finger
  const grab = (e, near) => { const s = G.scr(J.t.position), o = near ? { x: s.x - e.clientX, y: s.y - e.clientY } : { x: 0, y: -G.lift(e) }; J.f = { x: 0, y: 0, fx: e.clientX, fy: e.clientY, o, e }; hold(0); J.last = null; }, hold = dt => { const f = J.f; if (dt) { const L = G.lift(f.e), k = 1 - Math.exp(-16 * dt); f.o.x += -f.o.x * k; f.o.y += (-L - f.o.y) * k; } f.x = f.fx + f.o.x; f.y = f.fy + f.o.y; };
  M.down = e => { if (!J || J.end) return false; const t = G.scr(J.t.position), d = Math.hypot(e.clientX - t.x, e.clientY - t.y), c = G.scr(J.t.localToWorld(V(0, .10, 0))), d2 = Math.hypot(e.clientX - c.x, e.clientY - c.y); J.idle = 0; const pk = J.park, near = Math.min(d, d2) < 46 || pk && Math.hypot(e.clientX - pk.x, e.clientY - pk.y) < 60; if (J.kind !== 'nail' && !near && !onFace(e.clientX, e.clientY) && !onFace(e.clientX, e.clientY - G.lift(e))) return false; girl.turn = 0; grab(e, near); Snd.pop(); return true; };
  M.move = e => { if (J && J.f) { J.f.fx = e.clientX; J.f.fy = e.clientY; J.f.e = e; hold(0); } };
  M.up = () => { if (J) { J.f = null; J.last = null; J.idle = 0; } };
  // pulling a colour up out of the drawer picks its tool up straight away
  const row = $('#row'); let rp = null; row.addEventListener('pointerdown', e => { const b = e.target.closest('button'); rp = b && b.k ? { b, x: e.clientX, y: e.clientY } : null; }); row.addEventListener('pointermove', e => { if (!rp) return; const dx = e.clientX - rp.x, dy = e.clientY - rp.y; if (Math.abs(dx) > 14) { rp = null; return; } if (dy < -16) { const b = rp.b; rp = null; if (G.canPaint(b.k) && M.take(b.k, b.v)) { J.skip = 1; grab(e); G.mkGrab(e); } } }); ['pointerup', 'pointercancel'].forEach(n => row.addEventListener(n, () => { rp = null; }));
  row.addEventListener('click', e => { if (J && J.skip) { J.skip = 0; if (J.f || J.touched) { e.stopPropagation(); e.preventDefault(); } } }, true);

  const sound = () => { if (Math.random() < .22) J.kind === 'blush' || J.kind === 'shadow' ? Snd.noise(.07, 2600, .03, .7, 1.4) : Snd.tone(720 + J.amt.reduce((a, c) => a + c, 0) * 260, .04, 'sine', .035); };
  function good(p, all) { G.emit('star', p, all ? 12 : 6, { sp: .5, up: .6, s: [.02, .04] }); Snd.tone(980, .1, 'sine', .08, 0, 1.4); if (all) Snd.tone(1480, .16, 'sine', .06, .08); }
  function finish() { J.end = .0001; J.f = null; hand.classList.remove('on'); }
  function paint(dt) { // one frame of rubbing
    const D = J.D, f = J.f;
    if (J.kind === 'nail') { let hit = 0; J.nails.forEach(n => { if (n.S !== J.side || n.done) return; const s = G.scr(n.g.getWorldPosition(V())), d = segD(s.x, s.y, J.last || f, f), R = Math.max(17, G.pxAt(s) * .017); if (d < R) { hit = 1; n.k = Math.min(1, n.k + dt * 3.2 + (J.last ? Math.hypot(f.x - J.last.x, f.y - J.last.y) / R * .16 : .05)); n.o.scale.set(1, Math.max(.001, smooth(0, .8, n.k)), Math.max(.001, smooth(0, .5, n.k))); if (n.k >= 1) { n.done = 1; good(n.g.getWorldPosition(V())); } } }); J.last = { x: f.x, y: f.y }; if (hit) { J.touched = 1; sound(); } if (J.nails.every(n => n.S !== J.side || n.done)) { if (J.side === 'L') { J.side = 'R'; J.f = null; J.idle = 0; show1(); Snd.sparkle(); } else finish(); } return; }
    const q = onFace(f.x, f.y); if (!q) { J.last = null; return; } const l = J.last || q, dist = Math.hypot(q.x - l.x, q.y - l.y); J.last = q;
    if (J.kind === 'lash') { const L = lidOf(q.x, q.y), i = L.s > 0 ? 0 : 1; if (Math.abs(L.ex) < .13 && L.up > -.06 && L.up < .08 && J.amt[i] < 1) { J.touched = 1; J.amt[i] = Math.min(1, J.amt[i] + dist * 3.6); sound(); U.uLashK.value.set(smooth(0, 1, J.amt[0]), smooth(0, 1, J.amt[1])); if (J.amt[i] >= 1) good(hp(L.s * .19, .05, .03)); } if (J.amt[0] >= 1 && J.amt[1] >= 1) finish(); return; }
    const n = Math.max(1, Math.min(10, Math.ceil(dist / (D.r * .4)))), a = D.a * (dist > .0008 ? 1 : dt * 5); for (let i = 1; i <= n; i++) { const x = lerp(l.x, q.x, i / n), y = lerp(l.y, q.y, i / n); if (D.lid) { const g = lidOf(x, y); if (Math.abs(g.ex) < .13 && g.up > -.05 && g.up < .10) stamp(g.s * (g.ex + .148), g.up, D.r, a); } else stamp(x, y, D.r, a); } show();
    J.pts.forEach((L, i) => { const was = J.amt[i], c = L.reduce((s, p) => s + (get(p.x, p.y) > .45 ? 1 : 0), 0) / L.length; J.amt[i] = c; if (c > was) { J.touched = 1; sound(); } if (c >= .76 && was < .76) { L.forEach(p => stamp(p.x, p.y, D.r * .9, .5)); if (J.pts.length > 1) { const s = D.c()[i]; good(hp(s.x, s.y, .02)); } } }); if (J.amt.every(c => c >= .76)) finish();
  }
  const segD = (x, y, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = clamp(((x - a.x) * dx + (y - a.y) * dy) / Math.max(1e-6, dx * dx + dy * dy)); return Math.hypot(x - a.x - dx * t, y - a.y - dy * t); };
  // the next place that still needs some, on the screen
  const next = () => { if (J.kind === 'nail') { const n = J.nails.find(n => n.S === J.side && !n.done); return n && { p: n.g.getWorldPosition(V()), dx: 9, dy: 9 }; } const i = J.amt.findIndex(a => a < (J.kind === 'lash' ? 1 : .76)); if (i < 0) return null; const c = J.D.c()[i], p = hp(c.x, c.y), e = hp(c.x + J.D.sw[0], c.y), s = G.scr(p), t = G.scr(e); return { p, dx: Math.abs(t.x - s.x), dy: J.D.sw[1] / J.D.sw[0] * Math.abs(t.x - s.x) }; };

  M.tick = dt => {
    girl.shutK = damp(girl.shutK || 0, girl.shutTo || 0, 11, dt); if (!J) return; J.t0 += dt; J.idle += dt; if (J.f && !J.end) { J.idle = 0; hold(dt); paint(dt); if (!J) return; }
    U.uGh.value = J.D.mode && !J.end ? .15 + .11 * sin(J.t0 * 3.4) : 0;
    if (J.end) { // the last bits blend in, then it is really on
      J.end += dt; const k = clamp(J.end / .32); if (J.D.mode && J.kind !== 'lash') { for (let i = 0; i < val.length; i++) val[i] = Math.max(val[i], k); show(); } else if (J.nails) J.nails.forEach(n => { n.o.scale.setScalar(1); }); if (k >= 1) { const j = J, p = j.kind === 'nail' ? girl.B['hand' + j.side].getWorldPosition(V()) : hp(0, -.05, .05); J = null; M.on = false; M.ik = null; girl.shutTo = 0; U.uPk.value = 0; wipe(); G.scene.remove(j.t); good(p, 1); G.wear(j.k, j.v); if (j.nails) { M.last = j.side; j.nails.forEach(n => n.g.parent && n.g.parent.remove(n.g)); G.refocus(); if (G.reward) G.reward(); } } return; }
    // the tool is in your hand, or waits beside her
    const { W, H, dh } = G.view(), f = J.f || J.demo, own = !!J.f; if (J.f) J.demo = null; let to, s = J.s; if (f) { const q = J.kind === 'nail' ? null : onFace(f.x, f.y); to = q ? hp(q.x, q.y, .004) : G.onPlane(f.x, f.y, girl.pos.z + (J.kind === 'nail' ? .455 : .36)); } else { J.park = { x: Math.min(W - 74, W / 2 + Math.max(96, (H - dh) * .30)), y: (H - dh) * (J.kind === 'nail' ? .62 : .60) }; to = G.onPlane(J.park.x, J.park.y, girl.pos.z + (J.kind === 'nail' ? .455 : .40)); }
    const u = J.kind === 'nail' ? .62 : 1; if (!J.at) J.at = to.clone(); const k = own ? 45 : f ? 22 : 10; J.at.set(damp(J.at.x, to.x, k, dt), damp(J.at.y, to.y, k, dt), damp(J.at.z, to.z, k, dt)); J.vis = damp(J.vis, 1, 10, dt); J.wob = Math.max(0, J.wob - dt); const hop = f ? 0 : Math.max(0, sin(J.t0 * 2.2)) * .10 * (J.idle % 3 < 1.4 ? 1 : 0); J.t.position.copy(J.at); J.rz = damp(J.rz, f ? J.kind === 'lash' ? -1.9 : -2.2 : -2.75, 10, dt); J.t.quaternion.copy(G.cam.quaternion).multiply(q1.setFromAxisAngle(ZZ, J.rz + hop)); J.t.scale.setScalar(s * u * J.vis * (1 + hop * .5));
  };
  // the helping hand: it takes the tool to the place and shows the movement. The tool floats above it, just as it will above a finger
  M.guide = () => { const n = J && !J.end && !J.f && J.idle > .5 && next(), c = J && (J.idle - .5) % 3.4; if (!n || c > 2.7 || !J.park) { if (J) J.demo = null; hand.classList.remove('on'); return; } const a = J.park, b = G.scr(n.p), k = smooth(.15, .85, c), w = c > .85 ? sin((c - .85) * 7) : 0, x = lerp(a.x, b.x, k) + w * n.dx, y = lerp(a.y, b.y, k) + (J.D.sw && J.D.sw[1] > J.D.sw[0] ? w : sin((c - .85) * 14) * (c > .85 ? .6 : 0)) * n.dy; J.demo = k > .01 ? { x, y } : null; hand.style.transform = `translate(${(x - 18).toFixed(1)}px,${(y + Math.max(30, G.liftNow()) * k).toFixed(1)}px)`; hand.className = 'on still'; };
  M.job = () => J; M.next = () => J && !J.end && next(); // for tests
})();
