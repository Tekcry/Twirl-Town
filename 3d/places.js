/* Twirl Town 3D - what every new place in town has in common: a room built on the first visit, a door, people who work there, things to press, and a clothes shop with its own rails */
'use strict';
(function () {
  const G = window.G3, K = window.K3, A = G.ACT, { clamp, lerp, smooth, damp, rnd, pick, mat, box, tube, ball, lathe, ring, mk } = K, V = G.V, Snd = G.Snd, girl = G.girl, HO = K.HOUSE, KIDS = () => G.kids, PI = Math.PI, W = '#ffffff', GOLD = '#ffcf4a', X0 = { shadow: false };
  const PL = G.PLACES = {}, T = [], later = (d, f) => T.push({ t: d, f }), byTown = {};
  /* D = { i, X, w, open: outside, town: its name on the map, spawn, door, at: {thing: [x, z]}, build(R, g, fix, D), crew, kidsAt, plays, fx, wants, hint, solid, enter, leave, tick } */
  G.addPlace = (name, D) => {
    D.name = name; D.lo = D.lo == null ? D.X - D.w / 2 + .5 : D.lo; D.hi = D.hi == null ? D.X + D.w / 2 - .5 : D.hi; D.crew = []; D.t = 0; PL[name] = D; byTown[D.town] = D; D.px = k => D.X + D.at[k][0]; D.pz = k => D.at[k][1]; D.later = later;
    D.build0 = () => {
      const w = D.w, g = new THREE.Group(); g.position.x = D.X; G.scene.add(g); const R = D.R = HO.R[D.i] = { i: D.i, g, X: D.X, w, items: [], fix: {}, faces: { paper: [], floor: [] } };
      const fix = (k, o, y = 0) => { o.position.set(D.at[k][0], y, D.at[k][1]); g.add(o); o.fixId = k; R.fix[k] = o; return o; }; D.build(R, g, fix, D); K.navFix.FIX[D.i] = D.solid || [];
    };
    // somebody who works here. home = [x, z, which way they look]
    D.person = (look, outfit, home, o = {}) => { const b = new K.Girl(o.d || .62); Object.assign(b.look, look); if (!look.nail && !look.nails) { b.look.nail = K.mix(b.look.skin, '#ffc4b4', .35); b.look.nails = null; } b.look.makeup = Object.assign({}, b.look.makeup, look.makeup); b.look.outfit = outfit; b.apply(); const s = o.s || 1; Array.isArray(s) ? b.group.scale.set(...s) : b.group.scale.setScalar(s); b.pos.set(D.X + home[0], o.y || 0, home[1]); b.yaw = b.turn = home[2] || 0; b.group.visible = false; G.scene.add(b.group); const c = { b, home, acts: o.acts || ['wave', 'sway', 'curl', 'proud'], n: rnd(2, 6), see: null, o, name: o.name }; D.crew.push(c); return c; };
    D.who = n => D.crew.find(c => c.name === n);
    D.enter0 = fresh => {
      if (!D.R) D.build0(); D.R.g.visible = true; G.away = 1; G.place = name; document.body.classList.add('away'); G.area(D.lo, D.hi); const s = D.spawn; girl.pos.set(D.X + s[0] + (fresh ? .55 : .1), 0, s[1]); if (fresh) KIDS().area(1, D.kidsAt.map(q => [D.X + q[0], q[1]]), 'day'); G.kidBeach = D.plays ? D.plays() : []; G.base = null; girl.over = null; girl.vel = 0; girl.yaw = girl.turn = 0; girl.tilt = girl.tiltTo = 0; girl.apply(); G.unlook(); D.on = 1;
      D.crew.forEach(c => { c.b.group.visible = true; }); if (!D.warm) { D.warm = 1; const v = D.views || [-w3(D), 0, w3(D)]; G.warm([D.R.g, ...D.crew.map(c => c.b.group)], v.map(x => [D.X + x, 1.2, -1, 4.2])); }
      G.cut(girl.pos.x + (D.ahead == null ? .9 : D.ahead)); G.dogOut(girl.pos.x + .7, girl.pos.z + .55); const d = D.R.fix[D.door]; if (d && d.want !== undefined) { d.open = .8; d.want = 0; } Snd.tone(1175, .3, 'sine', .07); Snd.tone(1568, .5, 'sine', .06, .12); later(.9, () => { if (!G.busyAct() && !girl.goal) girl.do('wave', 1300); }); if (D.hint) later(1.9, () => { const q = typeof D.hint === 'function' ? D.hint() : D.hint; if (q) D.hintAt(...q); }); if (D.enter) D.enter(fresh);
    };
    D.leave0 = () => { D.on = 0; D.crew.forEach(c => { c.b.group.visible = false; }); G.wet.clear(); if (D.leave) D.leave(); if (D.R) D.R.g.visible = false; };
    D.hintAt = (k, y = .8) => { const o = D.R.fix[k]; if (o) G.setHint({ id: k, p: () => o.getWorldPosition(V()).add(V(0, y, .3)), at: G.nowT() + .3 }); };
    D.near = (k, dx, z, f, yaw) => { const x = D.px(k) + dx; G.setBusy(k); G.goto(clamp(x, D.lo + .1, D.hi - .1), z, () => { if (yaw != null) girl.turn = yaw; G.setBusy(null); f(); }); };
    D.toTown = () => D.near(D.door, 0, D.doorZ == null ? -1.2 : D.doorZ, () => { const d = D.R.fix[D.door]; if (d && d.want !== undefined) { d.want = 1; Snd.creak(); } G.start('town', name); });
    D.cheer = n => { const c = n ? D.who(n) : D.crew[0]; if (c && !c.b.act) c.b.do(pick(['cheer', 'wave', 'proud']), 1200); };
    return D;
  };
  const w3 = D => D.w * .3;
  G.placeNow = () => PL[G.place]; G.townOf = () => G.placeNow() ? G.placeNow().town : null; G.placeFor = k => byTown[k];
  { const r0 = HO.roomAt; HO.roomAt = x => { for (const n in PL) { const D = PL[n]; if (x > D.X - D.w / 2 - 8 && x < D.X + D.w / 2 + 8) return D.i; } return r0(x); }; }
  { const f0 = G.fixUse, w0 = G.awayWants; G.fixUse = (k, e) => { const D = G.placeNow(); if (!D) return f0(k, e); if (k === D.door) D.toTown(); else if (D.fx[k]) D.fx[k](e); return true; }; G.awayWants = fx => { const D = G.placeNow(); return D ? D.wants && D.wants((k, i, y) => fx(D.i, k, i, y)) : w0(fx); }; }
  { const e0 = G.extra; G.extra = (dt, now) => { if (e0) e0(dt, now); for (let i = 0; i < T.length; i++) { T[i].t -= dt; if (T[i].t <= 0) { const f = T[i].f; T.splice(i--, 1); f(); } } const D = G.placeNow(); if (!D || !D.on) return; D.t += dt;
    D.crew.forEach(c => { const b = c.b, d = Math.abs(b.pos.x - G.camAt), v = c.hide ? false : d < (c.o.far || 5.6); b.group.visible = v; if (!v) return; if (c.run) c.run(dt, D.t); else if (!b.act && !c.still) { c.n -= dt; if (c.n < 0) { c.n = rnd(3.5, 8); const a = pick(c.acts); b.do(a, { wave: 1300, curl: 1000, proud: 1400, cheer: 1100, giggle: 1000, nod: 900 }[a] || 1600, { side: 1, idle: 1 }); } } c.lk = (c.lk || b.headPos().add(V(0, 0, 2))).lerp(c.see ? typeof c.see === 'function' ? c.see() : c.see : girl.headPos(), 1 - Math.exp(-4 * dt)); b.lookAt = c.lk; b.update(dt); if (G.softOf && d < 4) G.softOf(b, dt); });
    if (D.tick) D.tick(dt, D.t); }; }

  /* ---------- a room with four walls missing one: floor, wallpaper, skirting, lamps ---------- */
  G.roomShell = (R, o) => { const w = R.w, hw = w / 2, B = HO.back, Lz = HO.front - B, LF = Lz + 4.48, mz = (HO.front + B) / 2; R.faces.floor.push(HO.plane(w + 8, LF, mat(0, 0, mz + 2.24, -PI / 2), .56, .56)); R.faces.paper.push(HO.plane(w + 8, HO.h, mat(0, HO.h / 2, B), .55, .55)); HO.paint(R, 'floor', o.floor); HO.paint(R, 'paper', o.paper);
    R.g.add(mk(a => { a(box(w + 8, .20, .07, .02), o.trim || W, 0, .10, B + .035); a(box(w + 8, .12, .10, .03), o.trim || W, 0, HO.h - .06, B + .04); a(box(w + 8, 1.6, .06, .01), o.top || '#ffe3f1', 0, HO.h + .8, B + .03, 0, 0, 0, 0); if (o.panel) { a(box(w + 8, .07, .05, .02), o.trim || W, 0, 1.16, B + .025); const n = Math.ceil((w + 8) / .9); for (let i = 0; i < n; i++) a(box(.80, .74, .03, .02), o.panel, -(w + 8) / 2 + .45 + i * .9, .66, B + .01, 0, 0, 0, .4); } [-1, 1].forEach(s => a(box(.20, HO.h, .18, .04), o.trim || W, s * (hw + .1), HO.h / 2, B + .12)); })); };
  G.lamps = (g, xs, cols, y = 2.98, z = -.6) => g.add(mk(a => xs.forEach((x, i) => { a(tube([[x, HO.h, z], [x, y + .14, z]], .010, { n: 6, m: 2 }), GOLD); a(lathe([[.001, .16], [.05, .15], [.17, .02], [.18, 0], [.16, 0], [.04, .12], [.001, .13]], 24), cols[i % cols.length], x, y, z); a(ball(.055), '#fff6c8', x, y + .04, z, 0, 0, 0, 0); }), W, W, X0));
  // one of the friends comes and does something in the middle of an activity
  G.withFriends = (P, spots, f) => { const ks = KIDS().list.slice().sort((a, b) => a.pos.x - b.pos.x); ks.forEach((k, i) => { if (k.toy) G.friend.put(k.toy); const s = spots[i]; if (s) KIDS().bring(k, s[0], s[1], async S => { if (f) f(k, i, S); await S.wait(1e6); }); }); return ks; };
  G.friendsFree = () => { KIDS().list.forEach(k => { k.b.eat = 0; k.b.ik = {}; if (k.part || !k.exit) k.b.poser = null; k.see = null; }); KIDS().free(); };

  /* ---------- a treat for everybody: each friend holds one and helps themselves, and you give yours a bite (or a sip) at a time ----------
     make() gives one treat, bites: how many, drink: a cup. She already stands where she eats. The friends stand beside her */
  G.treat = async (P, o) => {
    const ks = KIDS().list.slice().sort((a, b) => a.pos.x - b.pos.x), gap = o.gap || .60, x = girl.pos.x, z = girl.pos.z, rest = (b, d) => V(b.pos.x + d * .15, b.pos.y + (o.y || 1.0), b.pos.z + .30), things = [];
    ks.forEach((k, i) => { const d = i ? 1 : -1, bx = o.seats ? o.seats[i] : [x + d * gap, z - .02]; if (!o.seats) KIDS().bring(k, bx[0], bx[1], async S => { await S.wait(1e6); }); const g = o.make(i + 1); P.add(g, V(bx[0] + d * .15, (o.y || 1.0), bx[1] + .32), o.s || 1); things.push({ k, g, d: -d, t: -.5 * i, n: 0, E: null, p: g.position.clone() }); });
    const lick = dt => things.forEach(q => { const b = q.k.b; q.t += dt; const u = q.t < 1 ? 0 : (q.t - 1) % 1.7, up = q.t < 1 ? 0 : smooth(0, .40, u) * (1 - smooth(1.05, 1.5, u)), m = b.B.head.localToWorld(V(0, .164, .36)), top = o.drink ? o.rim : q.E ? q.E.tip() : o.tip, r = rest(b, q.d), to = r.lerp(m.clone().add(V(-top[0] * (o.s || 1), -top[1] * (o.s || 1), o.drink ? .05 : .03)), up); ['x', 'y', 'z'].forEach(n => { q.p[n] = damp(q.p[n], to[n], 12, dt); }); q.g.position.copy(q.p); if (o.drink) q.g.rotation.x = -.55 * smooth(.85, 1, up); b.eat = 1; q.k.see = up > .5 ? q.g.position : girl.headPos();
      if (up > .9 && !q.lk && q.g.visible) { q.lk = 1; b.do(o.drink ? 'gulp' : 'munch', 460); if (Math.abs(b.pos.x - G.camAt) < 3) o.drink ? Snd.gulp ? Snd.gulp() : Snd.water() : Snd.munch(); if (!o.drink && q.n < o.bites) { if (!q.E) q.E = K.biter(q.g, o.bites, o.inside, null, o.dir || 'y'); q.E.bite(); q.n++; } } if (up < .3) q.lk = 0; b.ik = { [q.d > 0 ? 'L' : 'R']: { at: q.g.localToWorld(V(...(o.hold || [0, 0, 0]))), ax: V(0, 1, 0).applyQuaternion(q.g.quaternion), curl: .8, max: 1.5, body: 1, fast: 40 } }; });
    const e1 = P.every; P.every = (dt, t) => { if (e1) e1(dt, t); lick(dt); };
    await P.look(() => V(x, 1.10 + girl.pos.y, z + .1), o.w || 1.66, o.h || 1.10, { el: .07, tray: false, pad: 24, t: .5 });
    const mine = o.make(0), top0 = o.drink ? o.rim : o.tip, t = P.tool(mine, { tip: top0, s: o.s || 1, grip: { at: o.hold || [0, 0, 0], ax: [0, 1, 0], curl: .8 }, home: () => rest(girl, 1).add(V(0, t.tip[1] * (o.s || 1), 0)) }); let E = null, n = 0; const N = o.drink ? 3 : o.bites, mouth = () => bone0(0, .164, .37); P.mouth = 1; P.dots(N, 0);
    while (n < N) { await P.use({ kind: 'hold', tool: t, at: mouth, r: .22, need: o.drink ? .55 : .30, near: { rz: 0 }, ghost: false, on: dt => dt }); n++; P.dots(N, n); if (o.drink) { girl.do('gulp', 620); Snd.gulp ? Snd.gulp() : Snd.water(); if (o.sip) o.sip(mine, n / N); } else { girl.do('munch', 620); Snd.munch(); if (!E) E = K.biter(mine, o.bites, o.inside, null, o.dir || 'y'); E.bite(); const q = E.tip && E.tip(); if (q) t.tip = q; G.emit('puff', mouth(), 3, { r: .03, sp: .2, up: -.2, s: [.006, .014], c: o.inside[0] }); } await P.wait(.45); }
    P.mouth = 0; P.finish(t); if (o.drink && o.after) o.after(ks); things.forEach(q => P.fadeOut(q.g)); P.every = e1; girl.do('curl', 1000); ks.forEach(k => { k.b.eat = 0; k.b.ik = {}; k.b.do('curl', 1000); }); G.emit('heart', girl.headPos().add(V(0, .25, .2)), 4, { r: .2, sp: .2, up: .6, l: [.9, 1.3], s: [.08, .12], c: '#ff6fb5' }); await P.wait(.7);
  }; const bone0 = (x, y, z) => G.bone('head', x, y, z);

  /* ---------- a shop's own clothes rails: the same drawer as the wardrobe, with only what this shop sells ---------- */
  G.clothesShop = (id, o) => {
    const L = K.GALA[id], ORD = ['dress', 'hairacc', 'hat', 'top', 'bottom', 'jacket', 'shoes', 'socks', 'neck', 'eyewear', 'back', 'hand'].filter(c => L[c]);
    G.MENU[id] = ORD.map(c => ({ ic: c, k: c, list: () => L[c], foc: { shoes: 'low', socks: 'low', hat: 'head', hairacc: 'head', eyewear: 'head', neck: 'head', top: 'top', jacket: 'top', back: 'full' }[c] || 'full' }));
    G.sl.def(id, { focus: T2 => { const f = G.FOC[T2.foc || 'full'], { W: w, H, dh } = Object.assign(G.size(), { dh: G.view().dh }), wide = w > (H - dh) * 1.15; G.look(girl.pos.x + (wide ? .22 : 0), f[1], girl.pos.z + f[2], Math.max(f[3], wide ? 0 : 1.1), f[4], { drawer: 1, free: 1, el: .05 }); girl.pose1 = T2.foc; }, wear: k => { if (o.wear) o.wear(k); return false; }, close: () => { if (o.close) o.close(); }, tap: () => { if (!girl.act) { girl.do('giggle', 1000); Snd.giggle(); } } });
  };
})();
