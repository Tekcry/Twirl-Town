/* Twirl Town 3D - what shall we cook? The bench is clear until the plate, knife and fork above it are pressed: then every dish stands on it, tap one and she makes it */
'use strict';
(function () {
  const G = window.G3, K = window.K3, { clamp, damp } = K, V = G.V, Snd = G.Snd, girl = G.girl, PI = Math.PI, sin = Math.sin, HO = K.HOUSE;
  const ALL = ['smoothie', 'cupcakes', 'cereal', 'yogurtbowl', 'spaghetti', 'salad', 'pizza', 'pancakes', 'toastie', 'cookies', 'toast', 'eggs'], MORNING = ['cereal', 'yogurtbowl', 'smoothie', 'pancakes', 'toast', 'eggs'];
  const TILT = { pizza: .72, cookies: .62, eggs: .66, toast: .40, toastie: .30, pancakes: .20, cupcakes: .12, smoothie: 0 }, ST = .20; // flat food leans towards you, so it can be seen
  const WH = { r: 1, g: 1, b: 1 };
  // one mesh for a whole dish: quick to draw
  K.bake = o => {
    o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), src = [], A = { position: [], normal: [], color: [], aline: [], afab: [] }, id = []; let n = 0; const v = V(), m = new THREE.Matrix4(), nm = new THREE.Matrix4();
    o.traverse(q => { if (q.isMesh && q.material.uni && q.material.side !== THREE.BackSide) src.push(q); });
    src.forEach(q => { const g = q.geometry, U = q.material.uni, p = g.attributes.position, c = p.count; m.multiplyMatrices(inv, q.matrixWorld); nm.copy(m).invert().transpose(); for (let i = 0; i < c; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); A.position.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i).transformDirection(nm); A.normal.push(v.x, v.y, v.z); const f = Math.round(g.attributes.afab.getX(i)), k = f === 2 ? U.uC2.value : f === 1 || f > 3 ? U.uC1.value : WH, C = g.attributes.color, c3 = [C.getX(i) * k.r, C.getY(i) * k.g, C.getZ(i) * k.b]; if (f === 5) { const L = clamp((Math.sqrt(k.r) + Math.sqrt(k.g) + Math.sqrt(k.b)) * .5), w = clamp(g.attributes.afab.getY(i)) * (.12 + .34 * L); [1, .78, .50].forEach((q2, j) => { c3[j] = K.lerp(c3[j], q2, w); }); } A.color.push(...c3); A.aline.push(g.attributes.aline.getX(i)); A.afab.push(0, 0, 0); } const x = g.index; for (let i = 0; i < x.count; i++) id.push(x.getX(i) + n); n += c; });
    const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(A[k]), k === 'aline' ? 1 : 3)); g.setIndex(id); return K.model(null, { geo: g, shadow: false });
  };
  // the finished dish, at its prettiest
  const plated = G.plated = id => {
    const f = new THREE.Group(), P = K.PROP, put = (o, x, y, z, s = 1, r) => { o.position.set(x, y, z); o.scale.setScalar(s); if (r) o.rotation.set(...r); f.add(o); return o; }, fill = (c, y, r, h) => { const o = P.fill(c); put(o, 0, y, 0); o.scale.set(r, h, r); };
    if (id === 'pizza') { put(P.board(), 0, 0, 0, 1.05); put(P.pizzabase('#e6ac5a'), 0, .03, 0); fill('#ff5a48', .049, .168, .15); fill('#ffd766', .055, .155, .3); [[-.08, -.06, 'pepperoni'], [.08, -.05, 'pepperoni'], [.0, .09, 'pepperoni'], [-.09, .05, 'mushroom'], [.09, .05, 'mushroom'], [.01, -.01, 'basil']].forEach(([x, z, k], i) => put(P[k](), x, .066, z, 1.25, [0, i, 0])); }
    else if (id === 'smoothie') { put(P.smoothie('#ff9fb8'), 0, .09, 0); put(P.strawberry(), .11, .05, .06, .9, [0, 0, .5]); put(P.banana(), -.11, .045, .06, .9, [-.5, .5, 0]); }
    else if (id === 'toastie') { put(P.plate(), 0, 0, 0, 1.1); put(P.sandwich(), 0, .10, 0, 1.1, [-.5, .3, 0]); put(P.tomatoS(), .13, .03, .08, 1); }
    else if (id === 'cookies') { put(P.plate(), 0, 0, 0, 1.15); [[-.08, .035, .03, 0], [.08, .035, .04, 1], [0, .035, -.08, 2], [.01, .062, .0, 3]].forEach(([x, y, z, r]) => put(P.cookie(), x, y, z, 1.05, [-PI / 2, 0, r])); }
    else if (id === 'cupcakes') { put(P.plate(), 0, 0, 0, 1.2); [[-.09, .04], [.09, .05], [0, -.08]].forEach(([x, z]) => put(P.cupcake(), x, .055, z, 1)); }
    else put(G.dish(id), 0, 0, 0);
    return f;
  };

  /* ---------- on the bench ---------- */
  const M = new THREE.Group(), set = {}, Y = K.ST.TOP; M.position.set(.09, Y, 0);
  const shelf = K.mk(a => { a(K.box(2.16, ST - .02, .32, .02), '#ffd3e6', 0, ST / 2 - .01, -.20); a(K.box(2.20, .026, .36, .012), '#ffffff', 0, ST - .012, -.20); for (let i = 0; i < 9; i++) a(K.flat('heart', .05, .012), '#ff8fc7', -.92 + i * .23, ST * .46, -.034); }, '#fff', '#fff', { shadow: false }); shelf.scale.y = .001; shelf.visible = false; M.add(shelf);
  const MN = G.menu = { on: false, k: 0, set, get list() { return G.morning() === 'eat' ? MORNING : ALL; }, wide: () => MN.list.length > 6 ? 2.25 : 1.35 };
  let cur = null, gone = null, wob = 2, seq = 0;
  const place = () => { const L = MN.list, n = L.length / 2; cur = L; L.forEach((id, i) => { const e = set[id]; if (!e) return; const back = i < n, c = i % n; e.x = (c - (n - 1) / 2) * (n > 3 ? .358 : .42); e.y = back ? ST : 0; e.z = back ? -.20 : .18; e.o.position.set(e.x, e.y, e.z); e.ord = c + (back ? 0 : .5); e.q.scale.setScalar(L.length > 6 ? .94 : 1.05); }); };
  const build = id => { const e = set[id] = { id, k: 0, w: 0, o: new THREE.Group(), q: new THREE.Group() }, d = K.bake(plated(id)), t = TILT[id] == null ? .16 : TILT[id], s = 1 * ({ pizza: .84, pancakes: 1.06, cookies: .94 }[id] || 1); d.scale.setScalar(s); d.rotation.x = t; d.position.y = Math.sin(t) * .155 * s + .004; d.position.z = .01; e.q.add(d); e.o.add(e.q); e.o.scale.setScalar(.001); e.o.visible = false; M.add(e.o); cur = null; e.full = d; };
  // something is missing for it: only a faded picture of the dish
  const lacks = (e, on) => { if (e.off === on) return; e.off = on; if (on && !e.gh) { e.gh = K.ghost(e.full); e.gh.cut.value = .42; e.gh.position.copy(e.full.position); e.gh.quaternion.copy(e.full.quaternion); e.gh.scale.copy(e.full.scale); e.q.add(e.gh); } e.full.visible = !on; if (e.gh) e.gh.visible = on; };
  const tick = (dt, t) => {
    const a = G.job && G.job(), want = Math.abs((G.camAt || 0) - HO.KITCHEN * HO.w) < 5.6 && a === 'menu' ? 1 : 0; MN.on = want;
    if (want && !gone && cur !== MN.list) place(); if (want && !MN.was) MN.list.forEach(id => set[id] && lacks(set[id], G.stock.miss(id).length > 0)); MN.was = want;
    if (want && (wob -= dt) < 0) { wob = 1.1; const L = MN.list, e = set[L[(seq += 5) % L.length]]; if (e) e.w = 1; } // now and then one of them does a little hop
    let any = 0; for (const id in set) { const e = set[id], on = want && MN.list.includes(id) && (!gone || gone === id); e.t = on ? (e.t || 0) + dt : 0; e.k = damp(e.k, on && e.t > .35 + e.ord * .045 ? 1 : 0, on ? 11 : 16, dt); e.w = Math.max(0, e.w - dt * 1.4); const k = e.k, u = 1 - e.w; e.o.visible = k > .01; any = Math.max(any, k); if (!e.o.visible) continue; e.o.scale.setScalar(Math.max(.001, k * (1 + (e.big || 0) * .25))); const h = e.w ? Math.abs(sin(u * PI * 2)) * (1 - u) : 0; e.q.position.y = h * .07; e.q.rotation.z = e.w ? sin(u * 26) * .10 * (1 - u) : 0; e.o.position.y = e.y + (e.big || 0) * .16; e.o.position.z = e.z + (e.big || 0) * .06; }
    MN.k = any; shelf.visible = any > .02; shelf.scale.set(1, Math.max(.001, any), 1); shelf.scale.x = MN.list.length > 6 ? 1 : .62;
  };
  MN.prep = () => ALL.forEach(id => { if (!set[id]) build(id); }); // made behind the curtain, so they are ready the moment they are asked for
  // the sign above the bench: a plate with a fork and a knife
  K.FIX.food = () => {
    const g = new THREE.Group(), TAU = PI * 2, o = K.mk(a => {
      const oval = (rx, ry, d, z, c) => a(K.surf(44, [0, 1, 2, 3, 4, 5], (u, i) => { const t = u * TAU, [k, h] = [[.001, 1], [.94, 1], [1, .55], [1, -.55], [.94, -1], [.001, -1]][i]; return [rx * k * sin(t), ry * k * Math.cos(t), z + h * d]; }, { flip: true }), c);
      oval(.375, .265, .030, 0, '#ffffff'); oval(.335, .228, .012, .030, '#ff6fb5'); oval(.160, .160, .012, .046, '#ffffff'); oval(.108, .108, .008, .056, '#ffe3f0');
      const bar = (p, r) => a(K.tube(p, r, { n: 10, m: 8, up: [0, 0, 1] }), '#ffffff', 0, 0, .056, 0, 0, 0, .5);
      bar([[-.245, -.130, 0], [-.245, .02, 0]], t => .016 - .003 * t); bar([[-.277, .125, 0], [-.277, .055, 0], [-.262, .025, 0], [-.245, .015, 0]], .0085); bar([[-.213, .125, 0], [-.213, .055, 0], [-.228, .025, 0], [-.245, .015, 0]], .0085); bar([[-.245, .125, 0], [-.245, .015, 0]], .0085);
      bar([[.238, -.130, 0], [.238, -.01, 0]], .016); a(K.surf(18, 12, (u, v) => { const t = u * TAU, y = K.lerp(-.02, .135, v), w = .030 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 5))); return [.236 + (sin(t) > 0 ? w : .010 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 9)))) * sin(t), y, .008 * Math.cos(t)]; }), '#ffffff', 0, 0, .056, 0, 0, 0, .5);
    }, '#fff', '#fff', { shadow: false }); g.add(o); g.k = 1; g.w = 0; let next = 3;
    g.hop = () => { g.w = 1; next = 4; };
    g.tick = (dt, t) => { const on = !(G.job && G.job()); g.k = damp(g.k, on ? 1 : 0, on ? 8 : 18, dt); o.visible = g.k > .02; if (on && (next -= dt) < 0) g.hop(); g.w = Math.max(0, g.w - dt * 1.3); const u = 1 - g.w; o.position.y = sin(t * 2) * .018 + (g.w ? Math.abs(sin(u * PI * 2)) * (1 - u) * .10 : 0); o.rotation.z = g.w ? sin(u * 20) * .12 * (1 - u) : 0; o.rotation.y = sin(t * 1.1) * .10; o.scale.setScalar(Math.max(.001, g.k)); };
    return g;
  };
  const make = K.FIX.island; K.FIX.island = () => { const g = make(), old = g.tick; g.add(M); g.tick = (dt, t) => { old(dt, t); tick(dt, t); }; return g; };
  MN.at = id => { const e = set[id]; return e ? e.o.localToWorld(V(0, .09, 0)) : M.localToWorld(V(0, .1, 0)); };
  // which dish is under the finger? big enough to hit on this screen, or null
  MN.hit = (x, y) => { let b = null, bd = 1e9, gap = 1e9; const L = MN.list.filter(q => set[q] && set[q].k > .6), S = L.map(q => G.scr(MN.at(q))); S.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = L[i]; } if (i) gap = Math.min(gap, Math.hypot(p.x - S[i - 1].x, p.y - S[i - 1].y)); }); return gap > 42 && bd < gap * .75 ? b : null; };

  // tap a faded dish: up pops what it still needs, and a trolley
  async function missing(P, id, m) {
    const at = MN.at(id), L = m.slice(0, 3), n = L.length + 1, g = new THREE.Group(); set[id].w = 1; Snd.tone(330, .16, 'sine', .08); Snd.tone(262, .24, 'sine', .08, .15); [...L.map(i => { const o = G.stock.thing(i), b = G.stock.make(i); o.scale.setScalar(.26 / Math.max(b.w, b.h)); return o; }), G.stock.cart()].forEach((o, i) => { o.position.set((i - (n - 1) / 2) * .27, 0, 0); g.add(o); });
    const bg = K.mk(a => { a(K.box(n * .27 + .10, .36, .02, .009), '#ffffff', 0, 0, -.10); a(K.box(n * .27 + .16, .42, .02, .009), '#ff8fc7', 0, 0, -.115); }, '#fff', '#fff', { shadow: false }); g.add(bg); const w = M.getWorldPosition(V()).x, hw = MN.wide() / 2 - n * .135 - .1; P.add(g, V(clamp(at.x, w - hw, w + hw), at.y + .38, at.z + .30), 1); g.quaternion.copy(G.cam.quaternion); G.stock.shop = 1; await P.wait(1.9); P.fadeOut(g);
  }

  G.ACT.menu = {
    run: async (P, id) => {
      const L = MN.list, c = M.localToWorld(V(0, .20, 0)); P.hide(true).catch(() => 0);
      if (!id || !L.includes(id)) { G.look(c.x, c.y + .10, c.z, MN.wide(), 1.35, { el: .30 }); for (;;) { const i = await P.tap(L.map(q => ({ at: () => MN.at(q), r: .20 })), { at: () => MN.at(L.find(q => !set[q].off) || L[0]) }); id = L[i]; const m = G.stock.miss(id); if (!m.length) break; await missing(P, id, m); } } else G.look(c.x, c.y + .10, c.z, MN.wide(), 1.5, { el: .30 });
      gone = id; const e = set[id]; e.w = 0; Snd.sparkle(); G.burst(MN.at(id), 14, 1.2); await P.tween(.3, k => { e.big = sin(k * PI / 2); }); await P.wait(.25); P.leave = null; P.next = () => G.start('cook', id);
    }, off: () => { gone = null; for (const k in set) { set[k].big = 0; } }
  };
})();
