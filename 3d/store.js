/* Twirl Town 3D - the grocery shop: push the trolley past the shelves, put food in it, slide everything over the scanner and pay. The bags go home to the fridge (stock.js) */
'use strict';
(function () {
  const G = window.G3, K = window.K3, A = G.ACT, S = G.stock, { clamp, lerp, smooth, damp, rnd, pick, mat, surf, ball, tube, box, cyl, lathe, flat, ring, mk } = K, V = G.V, Snd = G.Snd, girl = G.girl, save = G.save, HO = K.HOUSE, KIDS = () => G.kids, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, W = '#ffffff', GOLD = '#ffcf4a', WOOD = '#e2ab72', X = HO.mx, H9 = HO.STORE, B = HO.back;
  const PINK = '#ff8fc7', HOT = '#ff5fa8', MINT = '#8fe0cc', SKY = '#8cc8ff', GREEN = '#35b97a', SIL = '#d5dce8', LANE = -.12, FULL = 12, PITCH = .60, T0 = X + 5.6, END = T0 - 2.0, LO = X - 6.2;
  let R = null, tt = 0, cashier = null, cart = null, till = null, C = [], doors = null; const SH = G.store = { X, on: false }, listEl = document.querySelector('#list'), num = document.querySelector('#num');
  const count = n => { num.textContent = n; num.classList.remove('on'); void num.offsetWidth; num.classList.add('on'); Snd.tone(523 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12][(n - 1) % 8] / 12), .2, 'triangle', .11); };

  /* ---------- the trolley ---------- */
  const cartMesh = () => mk(a => {
    const bar = (p, r = .009, c = HOT, m = 8) => a(tube(p, r, { n: 6, m }), c, 0, 0, 0, 0, 0, 0, .6), y0 = .44, y1 = .78, x0 = -.30, x1 = .36, z = .21;
    a(box(.64, .02, .40, .01), '#ffc6de', .03, y0 - .012, 0); [y1, .665, .555].forEach((y, i) => { const k = (y - y0) / (y1 - y0) * .03; bar([[x0 - k, y, -z - k], [x1 + k, y, -z - k], [x1 + k, y, z + k], [x0 - k, y, z + k], [x0 - k, y, -z - k]], i ? .007 : .014, i ? PINK : HOT, 40); });
    for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6); [-1, 1].forEach(s => bar([[x, y0, s * z], [x + (i - 3) * .008, y1, s * (z + .03)]], .006, PINK, 2)); } for (let i = 1; i < 4; i++) { const q = lerp(-z, z, i / 4); bar([[x0, y0, q], [x0 - .03, y1, q]], .006, PINK, 2); bar([[x1, y0, q], [x1 + .03, y1, q]], .006, PINK, 2); }
    [-1, 1].forEach(s => { bar([[-.30, .12, s * .18], [-.30, .43, s * .19], [-.35, .80, s * .20], [-.43, .88, s * .20]], .014, SIL, 18); bar([[-.30, .14, s * .18], [.30, .14, s * .16], [.32, .43, s * .18]], .013, SIL, 18); }); a(tube([[-.43, .88, -.22], [-.43, .88, .22]], .024, { n: 10, m: 4 }), W); a(tube([[-.43, .88, -.13], [-.43, .88, .13]], .026, { n: 10, m: 4 }), HOT);
    [[-.30, .18], [-.30, -.18], [.29, .16], [.29, -.16]].forEach(([x, z]) => { a(cyl(.055, .055, .035, .008, 18), '#5a4a6e', x, .06, z, PI / 2); a(cyl(.022, .022, .042, .004, 12), W, x, .06, z, PI / 2, 0, 0, 0); });
  });
  S.cart = () => { const o = cartMesh(), g = new THREE.Group(); o.scale.setScalar(.27); o.position.set(.01, -.12, 0); o.rotation.y = -.35; g.add(o); return g; };
  // a flat little trolley for pins and signs
  S.cartM = (a, x, y, z, s, c) => { const t = (p, r = .11) => a(tube(p.map(q => [q[0] * s, q[1] * s, 0]), r * s * .8, { n: 7, m: 12, up: [0, 0, 1] }), c, x, y, z, 0, 0, 0, .3); t([[-.62, .42], [-.42, .42], [-.22, -.22], [.40, -.22]]); a(surf(4, [0, 1, 2, 3], (u, i) => { const P = [[-.36, .24], [.58, .24], [.42, -.12], [-.25, -.12]][Math.round(u * 4) % 4], k = [.001, 1, 1, .001][i]; return [(.1 + (P[0] - .1) * k) * s, (.06 + (P[1] - .06) * k) * s, (i < 2 ? .10 : -.05) * s]; }, { flip: true }), c, x, y, z, 0, 0, 0, .3); [-.12, .30].forEach(d => a(ball(.10 * s, .10 * s, .07 * s, 12), c, x + d * s, y - .42 * s, z, 0, 0, 0, .3)); };

  /* ---------- the shop in the toy town ---------- */
  G.storeM = () => { const o = new K.Mesher(), a = (p, c, dx = 0, y = 0, dz = 0, rx = 0, ry = 0, rz = 0, line = 1) => o.add(p, c, { m: mat(dx, y, dz, rx, ry, rz), line });
    a(box(2.14, .08, 1.56, .03), '#eafaf0', 0, .04, 0); a(box(1.80, .86, 1.02, .05), '#a8e6c4', 0, .49, -.08); a(box(1.92, .12, 1.14, .04), W, 0, .96, -.08); a(box(1.62, .06, .9, .03), '#5fcf98', 0, 1.04, -.08);
    [-.55, .05].forEach(x => { a(box(.52, .44, .03, .02), W, x, .46, .435); a(box(.45, .37, .03, .01), '#c8efff', x, .46, .445, 0, 0, 0, 0); }); a(box(.40, .62, .04, .02), GREEN, .62, .38, .44); [-1, 1].forEach(s => a(box(.15, .48, .03, .01), '#c8efff', .62 + s * .085, .38, .455, 0, 0, 0, 0));
    for (let i = 0; i < 9; i++) a(box(.208, .035, .36, .012), i % 2 ? W : '#ff7a5a', -.832 + i * .208, .80, .56, .42, 0, 0, .5);
    a(box(.86, .46, .07, .05), W, 0, 1.30, .28); a(box(.78, .38, .075, .04), GREEN, 0, 1.30, .283, 0, 0, 0, 0); S.cartM(a, 0, 1.31, .335, .24, W); [-1, 1].forEach(s => a(box(.05, .12, .05, .01), W, s * .28, 1.05, .28));
    [[-.62, '#ff9640'], [-.24, '#ff4f5e'], [.14, '#ffe04a']].forEach(([x, c]) => { a(box(.32, .13, .22, .02), WOOD, x, .15, .64); for (let i = 0; i < 6; i++) a(ball(.055), c, x - .10 + (i % 3) * .10, .235, .60 + Math.floor(i / 3) * .09, 0, 0, 0, .5); }); return K.model(o); };

  /* ---------- shelves ---------- */
  const BAYS = [{ x: -3.70, kind: 'veg', ids: [['apple', 'banana', 'strawberry', 'grapes', 'melon', 'chilli'], ['tomato', 'cucumber', 'lettuce', 'carrot', 'broccoli', 'shroom']], sign: 'apple' }, { x: -.35, kind: 'cold', ids: [['yogurt', 'cheese', 'egg', 'icecream'], ['milk', 'juice', 'bacon', 'pepperoni']], sign: 'milk' }, { x: 2.45, kind: 'dry', ids: [['bread', 'croissant', 'cookie', 'donut'], ['cerealbox', 'pasta', 'flour', 'jam']], sign: 'bread' }], AT = {}, TIER = [[1.20, -1.70], [.70, -1.34]];
  function bay(g, b) {
    const n = b.ids[0].length, w = n * PITCH + .16, cold = b.kind === 'cold', veg = b.kind === 'veg', c1 = cold ? '#e8f6ff' : veg ? '#c9e9b4' : '#ffd3e6', c2 = cold ? '#9fd8ff' : veg ? '#7fd06a' : PINK, x = b.x, food = new THREE.Group();
    g.add(mk(a => {
      a(box(w, .66, .82, .04), c1, x, .34, -1.72); a(box(w, .50, .46, .03), c1, x, .92, -1.93); a(box(w + .06, .10, .86, .02), c2, x, .05, -1.72); a(box(w, .62, .04, .01), cold ? '#bfe6ff' : veg ? '#eaf8df' : '#fff0f7', x, 1.50, B + .05); [-1, 1].forEach(s => a(box(.07, 1.86, .52, .03), c2, x + s * (w / 2 + .02), .95, -1.94));
      for (let i = 0; i < n; i++) a(box(PITCH - .10, .36, .02, .02), W, x + (i - (n - 1) / 2) * PITCH, .36, -1.305);
      TIER.forEach(([y, z]) => { a(box(w - .02, .03, .36, .01), veg ? WOOD : W, x, y - .012, z - .12); a(box(w - .02, .09, .03, .012), veg ? '#d99c60' : c2, x, y + .025, z + .07); for (let i = 1; i < n; i++) a(box(.018, .10, .34, .006), veg ? '#d99c60' : c2, x + (i - n / 2) * PITCH, y + .03, z - .10); });
    }));
    g.add(mk(a => {
      if (cold) { a(box(w + .1, .26, .62, .05), W, x, 1.92, -1.88); a(box(w - .1, .05, .02, .01), '#aee6ff', x, 1.80, -1.56, 0, 0, 0, 0); for (let i = 0; i < 4; i++) a(flat('star', .13, .02), SKY, x - .72 + i * .48, 1.93, -1.555); } else for (let i = 0, m = Math.round(w / .24); i < m; i++) a(box(w / m, .035, .56, .012), i % 2 ? W : veg ? '#6fcf6a' : HOT, x - w / 2 + (i + .5) * w / m, 1.90, -1.86, .42, 0, 0, .5);
      a(ball(.30, .30, .04, 36), W, x, 2.52, B + .09); a(ball(.255, .255, .045, 36), cold ? '#d6efff' : veg ? '#e4f7d6' : '#ffe3f0', x, 2.52, B + .095, 0, 0, 0, 0);
    }, W, W, { shadow: false })); { const m = S.make(b.sign), o = S.thing(b.sign), s = .36 / Math.max(m.w, m.h), c = m.b.getCenter(V()); o.scale.setScalar(s); o.position.set(x - c.x * s, 2.52 - c.y * s, B + .20); food.add(o); }
    b.ids.forEach((L, t) => L.forEach((id, i) => {
      const m = S.make(id), s = Math.min(1.35, .50 / m.w, .30 / m.h), k = clamp(Math.floor(.53 / (m.w * s + .008)), 1, 3), [y, z] = TIER[t], cx = x + (i - (n - 1) / 2) * PITCH, dz = clamp((m.b.max.z - m.b.min.z) * s, .07, .15); AT[id] = { id, x: X + cx, y: y - m.b.min.y * s, z: z - .02, s, mid: y + m.h * s * .5 };
      for (let r = 1; r >= 0; r--) for (let j = 0; j < k; j++) { if (r && m.o.children[0].geometry.index.count > 9000) continue; const o = S.thing(id); o.scale.setScalar(s); o.position.set(cx + (j - (k - 1) / 2) * (m.w * s + .008), y - m.b.min.y * s + r * (veg ? .045 : .02), z - .02 - r * dz); food.add(o); }
    })); const f = K.bake(food); g.add(f);
  }

  /* ---------- the till: a belt, a scanner, a screen, and somebody friendly behind it ---------- */
  function tillM() {
    const g = new THREE.Group(); g.position.set(5.6, 0, 0); g.add(mk(a => {
      a(box(3.30, .76, .60, .05), '#ffd3e6', 0, .39, -.95); a(box(3.36, .10, .64, .02), PINK, 0, .06, -.95); a(box(3.40, .05, .68, .02), W, 0, .785, -.95); for (let i = 0; i < 6; i++) a(box(.44, .44, .02, .03), i % 2 ? W : '#fff0f7', -1.36 + i * .545, .42, -.645); [-1.09, 0, 1.09].forEach(x => a(flat('heart', .2, .03), HOT, x + .27, .42, -.625));
      a(box(1.42, .02, .42, .008), '#5b5270', -.92, .815, -.95, 0, 0, 0, .5); [-1.63, -.21].forEach(x => a(cyl(.016, .016, .42, .004, 10), SIL, x, .816, -.95, PI / 2)); a(box(.34, .022, .42, .01), SIL, .0, .815, -.95); a(box(.24, .012, .30, .005), '#3d3550', .0, .826, -.95, 0, 0, 0, 0);
      a(cyl(.022, .026, .34, .005, 12), SIL, .47, .97, -1.17); a(box(.44, .32, .05, .03), '#6a5b86', .47, 1.24, -1.17, -.10); a(box(.26, .10, .18, .02), '#6a5b86', .47, .86, -1.12);
      // a sign over the till
      [-.5, .5].forEach(x => a(tube([[x, HO.h, 0], [x, 2.66, 0]], .010, { n: 6, m: 2 }), GOLD, 0, 0, -1.1)); a(box(1.36, .56, .07, .06), W, 0, 2.42, -1.1); a(box(1.26, .46, .075, .05), GREEN, 0, 2.42, -1.098, 0, 0, 0, 0); S.cartM(a, -.28, 2.43, -1.04, .27, W); a(cyl(.15, .15, .03, .008, 26), GOLD, .32, 2.42, -1.04, PI / 2); a(flat('heart', .15, .02), '#fff2b8', .32, 2.42, -1.015);
    }));
    const bars = g.bars = mk(a => { for (let i = 0; i < 7; i++) a(box(.012, .004, .40, .001, 1), '#7a7094', -1.52 + i * .2, .8265, -.95, 0, 0, 0, 0); }, W, W, { ink: false, shadow: false }); g.add(bars); g.beam = new THREE.Mesh(new THREE.PlaneGeometry(.035, .30), new THREE.MeshBasicMaterial({ color: '#ff5a6e' })); g.beam.rotation.x = -PI / 2; g.beam.position.set(0, .834, -.95); g.add(g.beam); g.u = 0; g.go = 0;
    const c = document.createElement('canvas'); c.width = 192; c.height = 132; const q = c.getContext('2d'), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const sc = new THREE.Mesh(new THREE.PlaneGeometry(.38, .26), new THREE.MeshBasicMaterial({ map: tx })); sc.position.set(.47, 1.243, -1.142); sc.rotation.x = -.10; g.add(sc);
    g.show = (n, coin) => { q.fillStyle = coin ? '#fff6cf' : '#e6fbff'; q.fillRect(0, 0, 192, 132); q.font = '900 92px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#ff4fa3'; q.fillText(n, coin ? 56 : 96, 70); if (coin) { q.fillStyle = '#e9a820'; q.beginPath(); q.arc(134, 66, 40, 0, 7); q.fill(); q.fillStyle = '#ffd95a'; q.beginPath(); q.arc(134, 66, 32, 0, 7); q.fill(); } tx.needsUpdate = true; }; g.show(0);
    g.bags = [.82, 1.26].map(x => { const o = S.bagM(); o.scale.setScalar(1.12); o.position.set(x, .81, -.96); g.add(o); return o; }); return g;
  }
  K.PROP.coin = () => mk(a => { a(cyl(.045, .045, .014, .004, 28), GOLD, 0, 0, 0, PI / 2); a(ring(.036, .004, { n: 6, m: 28 }), '#e9a820', 0, 0, .008, PI / 2); a(flat('heart', .042, .006), '#fff2b8', 0, 0, .009); }, W, W, { shadow: false });

  function build() {
    const w = 17, hw = w / 2, g = new THREE.Group(); g.position.x = X; G.scene.add(g); R = HO.R[H9] = { i: H9, g, X, w, items: [], fix: {}, faces: { paper: [], floor: [] } }; const Lz = HO.front - B, LF = Lz + 4.48, mz = (HO.front + B) / 2;
    R.faces.floor.push(HO.plane(w + 8, LF, mat(0, 0, mz + 2.24, -PI / 2), .56, .56)); R.faces.paper.push(HO.plane(w + 8, HO.h, mat(0, HO.h / 2, B), .55, .55)); HO.paint(R, 'floor', 3); HO.paint(R, 'paper', 2);
    g.add(mk(a => { a(box(w + 8, .20, .07, .02), W, 0, .10, B + .035); a(box(w + 8, .12, .10, .03), W, 0, HO.h - .06, B + .04); a(box(w + 8, 1.6, .06, .01), '#eafaf0', 0, HO.h + .8, B + .03, 0, 0, 0, 0);
      // sliding glass doors, the mat in front, and more trolleys
      a(box(1.98, 2.36, .10, .04), GREEN, -7.2, 1.18, B + .06); a(box(1.76, 2.14, .11, .02), '#c8efff', -7.2, 1.10, B + .062, 0, 0, 0, 0); a(box(1.5, .03, .86, .01), '#8b7ca8', -7.2, .015, -1.4); a(box(1.98, .34, .16, .06), W, -7.2, 2.52, B + .10); S.cartM(a, -7.2, 2.54, B + .20, .15, GREEN);
    }));
    g.add(mk(a => { [-5.4, -3.7, -1.9, -.35, 1.2, 2.45].forEach((x, i) => { a(tube([[x, HO.h, -.6], [x, 3.12, -.6]], .010, { n: 6, m: 2 }), GOLD); a(lathe([[.001, .16], [.05, .15], [.17, .02], [.18, 0], [.16, 0], [.04, .12], [.001, .13]], 24), [GREEN, HOT, SKY, GOLD, MINT, PINK][i], x, 2.98, -.6); a(ball(.055), '#fff6c8', x, 3.02, -.6, 0, 0, 0, 0); }); }, W, W, { shadow: false }));
    doors = new THREE.Group(); [-1, 1].forEach(s => { const d = mk(a => { a(box(.86, 2.08, .04, .02), W, 0, 1.08, 0); a(box(.72, 1.90, .045, .01), '#d9f4ff', 0, 1.10, 0, 0, 0, 0, 0); [-.12, 0].forEach((x, i) => a(box(i ? .03 : .07, 1.3, .006, .002), W, x, 1.2, .026, 0, 0, -.35, 0)); a(tube([[0, .9, 0], [0, 1.3, 0]], .018, { n: 8, m: 2 }), GOLD, -s * .32, 0, .05); }); d.s = s; doors.add(d); }); doors.position.set(-7.2, 0, B + .15); doors.k = 1; g.add(doors);
    [0, 1].forEach(i => { const o = cartMesh(); o.position.set(-5.86 + i * .22, 0, -1.72); g.add(o); }); BAYS.forEach(b => bay(g, b)); till = tillM(); g.add(till);
    K.navFix.FIX[H9] = [[-5.6, 3.8, -2.2, -1.25, .2], [3.9, 7.3, -2.2, -.6, .2]];
    cashier = new K.Girl(.62); Object.assign(cashier.look, { skin: '#f2c19a', eyes: '#3f6e8a', hair: { style: K.HAIR_ORDER.includes('bun') ? 'bun' : 'ponytail', color: '#d9d3e6' } }); cashier.look.outfit = { top: 'top_tee_1', bottom: 'bottom_skirt_1' }; cashier.apply(); cashier.group.scale.setScalar(1.16); cashier.pos.set(T0 + .02, 0, -1.66); cashier.yaw = cashier.turn = 0; G.scene.add(cashier.group);
    cart = new THREE.Group(); cart.add(cartMesh()); cart.load = new THREE.Group(); cart.add(cart.load); G.scene.add(cart); cart.x = LO; cart.v = 0; cart.a = cart.at = 0; cart.av = [0, 0, 0]; cart.lean = 0; cart.lv = 0;
  }

  /* ---------- coming in and leaving ---------- */
  G.toStore = fresh => {
    if (!R) build(); G.away = 1; G.place = 'store'; document.body.classList.add('away'); G.area(X - 8, X + 8); G.kidBeach = []; G.base = null; girl.over = null; girl.vel = 0; girl.tilt = girl.tiltTo = 0; girl.apply(); G.unlook(); SH.on = true; cashier.group.visible = cart.visible = true;
    if (fresh) { KIDS().area(1, [[X - 6.75, -.35], [X + 7.75, -.35]], 'day'); C.forEach(c => cart.load.remove(c.o)); C = []; SH.L = S.list(5).map(id => ({ id, ok: 0 })); cart.x = LO; } cart.at = cart.a = 0; cart.v = 0; stand(0); if (!SH.warm) { SH.warm = 1; G.warm([R.g, cashier.group, cart], [[X - 4, 1.2, -1, 4.2], [X, 1.2, -1, 4.2], [X + 5, 1.2, -1, 4.2]]); }
    G.cut(cart.x + .3); G.dogOut(X - 7.5, .12); doors.k = 1; Snd.tone(1175, .3, 'sine', .07); Snd.tone(1568, .5, 'sine', .06, .12);
  };
  G.storeOff = () => { SH.on = false; if (cashier) cashier.group.visible = cart.visible = false; C.forEach(c => cart.load.remove(c.o)); C = []; };
  { const f0 = G.fixUse, w0 = G.awayWants; G.fixUse = (k, e) => G.place === 'store' ? (G.start('shopping'), true) : f0(k, e); G.awayWants = fx => G.place === 'store' ? null : w0(fx); }

  // back from the town map without going anywhere: she just carries on shopping
  { const f = A.town.off; A.town.off = (P, ok) => { if (f) f(P, ok); if (!ok && !P.went && G.place === 'store') quitTo.push(() => { if (G.place === 'store' && !G.job()) G.start('shopping'); }); }; }

  // she walks behind the trolley with both hands on its handle
  function stand(dt) {
    cart.a = dt ? K.glide(cart.a, cart.av, 0, cart.at, 7, dt) : cart.at; const c = cos(cart.a), s = sin(cart.a); cart.position.set(cart.x, 0, LANE); cart.rotation.y = cart.a; cart.load.rotation.z = cart.lean; girl.pos.set(cart.x - c * .70, 0, LANE + s * .70); girl.turn = cart.a + PI / 2; if (!dt) girl.yaw = girl.turn; girl.push = Math.abs(cart.v) + Math.abs(cart.av[0]) * .6;
  }
  const grip = z => ({ at: () => cart.localToWorld(V(-.43, .885, z)), ax: V(sin(cart.a), 0, cos(cart.a)), curl: .85, max: 1.5, r: .026 });
  const planeZ = new THREE.Plane(V(0, 0, 1), 0), ptAt = (x, y, z) => { planeZ.constant = -z; return G.aim(x, y).intersectPlane(planeZ, V()); };

  /* ---------- food in the trolley: it drops in and settles on the pile ---------- */
  const SLOT = i => { const l = Math.floor(i / 6), k = i % 6; return [-.17 + (k % 3) * .19 + l * .03, .45 + l * .125, (k < 3 ? .10 : -.09) + (l ? .01 : 0)]; };
  function drop(id, from, fast) {
    const m = S.make(id), o = S.thing(id), s = Math.min(1.12, .22 / m.w, .25 / m.h), [x, y, z] = SLOT(C.length); cart.updateMatrixWorld(true); o.position.copy(cart.load.worldToLocal(from.clone())); o.scale.setScalar(s); cart.load.add(o); const c = { id, o, m, s, t: 0, p0: o.position.clone(), x, z, y: y - m.b.min.y * s, vy: 0, n: 0, st: fast ? 1 : 0, r: rnd(-.5, .5) }; if (fast) c.p0.set(x, Math.max(.95, o.position.y), z); C.push(c); return c;
  }
  const fall = dt => C.forEach(c => { if (c.st === 2) return; const o = c.o, p = o.position; c.t += dt; if (c.st === 0) { const k = smooth(0, .42, c.t); p.set(lerp(c.p0.x, c.x, k), lerp(c.p0.y, 1.02, k) + sin(k * PI) * .12, lerp(c.p0.z, c.z, k)); if (k >= 1) c.st = 1; return; } p.x = damp(p.x, c.x, 16, dt); p.z = damp(p.z, c.z, 16, dt); o.rotation.y = damp(o.rotation.y, c.r, 8, dt); c.vy -= 9 * dt; p.y += c.vy * dt; if (p.y < c.y) { p.y = c.y; if (!c.n) { Snd.thud(.6); cart.lv += rnd(-.5, .5); } c.vy = c.vy < -.6 && c.n++ < 2 ? -c.vy * .32 : 0; if (!c.vy) c.st = 2; } });

  const drawList = () => { listEl.textContent = ''; SH.L.forEach(q => { const d = document.createElement('div'); d.append(S.pic(q.id)); d.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13l5.500 5.500L20 6.500" stroke="#fff" stroke-width="7"/><path d="M4 13l5.500 5.500L20 6.500" stroke="#35b97a" stroke-width="4"/></svg>'); q.el = d; d.className = q.ok ? 'ok' : ''; listEl.append(d); }); listEl.classList.add('on'); };
  const quitTo = []; { const e0 = G.extra; G.extra = (dt, now) => { if (e0) e0(dt, now); while (quitTo.length) quitTo.pop()(); if (!SH.on || G.place !== 'store') return; tt += dt; doors.k = damp(doors.k, girl.pos.x < X - 6.6 ? 1 : 0, 2.2, dt); doors.children.forEach(d => { d.position.x = d.s * (.44 + .40 * doors.k); }); cart.lv += (-cart.lean * 90 - cart.lv * 7) * dt; cart.lean = clamp(cart.lean + cart.lv * dt, -.12, .12); fall(dt); if (till.go) { till.u = (till.u + dt * .5) % .2; till.bars.position.x = till.u; } till.beam.material.color.set(till.hot > 0 ? '#7dffb0' : '#ff5a6e'); till.hot = (till.hot || 0) - dt; till.beam.scale.x = till.hot > 0 ? 5 : 1 + .3 * sin(tt * 6); till.bags.forEach(b => { b.w = damp(b.w || 0, 0, 5, dt); b.rotation.z = .10 * b.w * sin(tt * 26); });
    if (Math.abs(cashier.pos.x - G.camAt) < 6) { cashier.lk = (cashier.lk || V(T0, 1, 3)).lerp(SH.see || girl.headPos(), 1 - Math.exp(-4 * dt)); cashier.lookAt = cashier.lk; cashier.update(dt); } }; }

  A.shopping = {
    run: async P => {
      if (!SH.L || !C.length && SH.L.every(q => q.ok)) SH.L = S.list(5).map(id => ({ id, ok: 0 })); let cx = cart.x + .3, camV = 0, lead = 1, gx = cart.x + .5, held = null, hw = 1.4, told = 0, idle = 0, stop = 0, reach = 0; const still = [], LIM = () => [X - 7.6 + hw, X + 8.0 - hw]; SH.see = null; cashier.do('wave', 1500); drawList(); P.hand.L = grip(-.11); P.hand.R = grip(.11);
      const px = () => { const a = G.scr(V(cx, .9, LANE)), b = G.scr(V(cx + 1, .9, LANE)); return Math.abs(b.x - a.x) || 200; }, tall = G.size().H > G.size().W, L = G.look(cx, tall ? 1.02 : 1.06, -.7, tall ? 2.55 : 4.0, tall ? 2.3 : 2.62, { el: .13, tray: false, top: 70, pad: 12 }), left = () => SH.L.filter(q => !q.ok), full = () => C.length >= FULL, ready = () => C.length && (!left().length || full());
      const over = p => p && Math.abs(p.x - cart.x) < .56 && p.y > .25 && p.y < 1.75;
      const got = id => { const q = SH.L.find(q => q.id === id && !q.ok); if (q) { q.ok = 1; q.el.className = 'ok'; Snd.good(); if (!left().length) { P.wait(.5).then(() => { Snd.sparkle(); G.burst(girl.headPos(), 18, 1.4); G.say('💰', 3.5); }).catch(() => 0); } } else Snd.pop(); };
      const no = () => { if (told > 0) return; told = 2; Snd.tone(330, .16, 'sine', .08); Snd.tone(262, .24, 'sine', .08, .15); girl.do('no', 1300); G.say(full() ? ['🛒', '💰'] : S.ICON[(left()[0] || SH.L[0]).id], 3); };
      // a tap: she rolls up to it and puts it in herself
      const fetch = a => { if (full()) return no(); const go = { id: a.id, a }; still.push(go); lead = 1; };
      const goTill = () => { if (!C.length) return no(); stop = 1; lead = 1; gx = END; };
      P.grab = (x, y) => { idle = 0; if (stop) return { k: 'none' }; camV = 0; let b = null, bd = 58; for (const id in AT) { const a = AT[id], s = G.scr(V(a.x, a.mid, a.z)), r = Math.hypot((s.x - x) * .8, s.y - y); if (r < bd) { bd = r; b = a; } } const p = ptAt(x, y, LANE), t = G.scr(V(T0, 1.0, -.9)); if (b) return { k: 'item', a: b, x, y }; if (p && p.y > -.06 && (Math.abs(p.x - cart.x) < .50 && p.y < 1.0 || Math.abs(p.x - girl.pos.x) < .26 && p.y < 1.35)) { Snd.pop(); lead = 1; return { k: 'cart', d: p.x - cart.x }; } return { k: 'pan', lx: x, x, go: 0, st: P.t, v: 0, till: Math.abs(t.x - x) < 1.5 * px() && x > t.x - 1.7 * px() }; };
      P.letGo = (m, f) => { if (m.k === 'item') { if (!m.o) { if (f.moved < 14) fetch(m.a); return; } const p = m.o.position; m.o.parent.remove(m.o); held = null; if (over(p) || p.x > cart.x - .9 && p.x < cart.x + .9 && p.y < 1.25) { if (full()) return no(); drop(m.a.id, p, Math.abs(p.x - cart.x) < .4); got(m.a.id); } else { const o = m.o; G.scene.add(o); P.junk.push(o); P.moveTo(o, V(m.a.x, m.a.y, m.a.z), { d: .3, h: .1, s: m.a.s }).then(() => { G.scene.remove(o); Snd.pop(); }).catch(() => 0); } } else if (m.k === 'pan') { if (f.moved < 12) { if (m.till) goTill(); else { const p = ptAt(f.x, f.y, LANE); if (p) { lead = 1; gx = p.x; } } } else camV = Math.abs(m.v) > .3 && P.t - m.st < .12 ? clamp(m.v, -6, 6) : 0; } };
      P.every = dt => {
        const f = P.f, m = f && f.toy; idle += dt; told -= dt; { const a = ptAt(G.size().W, G.size().H / 2, LANE); if (a) hw = clamp(a.x - (G.camAt || cx), .8, 5); }
        if (m && m.k === 'item') { idle = 0; if (!m.o && f.moved > 9 && !m.dead) { if (full()) { m.dead = 1; no(); } else { m.o = S.thing(m.a.id); m.o.position.set(m.a.x, m.a.y, m.a.z); m.o.scale.setScalar(m.a.s); G.scene.add(m.o); P.junk.push(m.o); held = m.o; m.t = 0; Snd.pop(); } }
          if (m.o) { m.t += dt; const p = ptAt(f.x, f.y - G.lift(f.e), LANE + .16), o = m.o; if (p) { const y0 = S.make(m.a.id), y = p.y - (y0.b.min.y + y0.h / 2) * m.a.s, k = m.t < .25 ? 14 : 30; const vx = o.position.x; o.position.set(damp(o.position.x, p.x, k, dt), damp(o.position.y, Math.max(.05, y), k, dt), damp(o.position.z, LANE + .16, 12, dt)); o.rotation.z = damp(o.rotation.z, clamp((vx - o.position.x) * 14, -.5, .5), 10, dt); o.scale.setScalar(damp(o.scale.x, 1.25 * (1 + .03 * sin(P.t * 9)), 10, dt));
            if (over(o.position) && o.position.y > .5) { m.in = (m.in || 0) + dt; if (m.in > .16) { o.parent.remove(o); held = null; drop(m.a.id, o.position, 1); got(m.a.id); f.toy = { k: 'none' }; } } else m.in = 0; } } }
        if (m && m.k === 'cart') { idle = 0; const p = ptAt(f.x, f.y, LANE); if (p) gx = p.x - m.d + (f.x > G.size().W - 46 ? .9 : f.x < 46 ? -.9 : 0); }
        if (m && m.k === 'pan') { idle = 0; const dx = f.x - m.lx; m.lx = f.x; if (f.moved > 9) { lead = 0; const d = -dx / px() * 1.75; cx += d; m.v = lerp(m.v, d / dt, .3); if (Math.abs(dx) > 1.5) { m.dir = dx < 0 ? 1 : -1; m.st = P.t; } else if (m.dir && P.t - m.st > .25) cx += m.dir * Math.min(3, 1.1 + (P.t - m.st)) * dt; } } else if (!lead) { cx += camV * dt; camV *= Math.exp(-3.4 * dt); }
        // what she was asked to fetch
        const w = still[0]; if (w) { idle = 0; const d = w.a.x - cart.x; if (Math.abs(d) > .85) { lead = 1; gx = w.a.x - Math.sign(d) * .35; w.t = (w.t || 0) + dt; if (w.t > 6) still.shift(); } else { w.r = (w.r || 0) + dt; const hp = V(w.a.x, w.a.mid, w.a.z + .05), c = w.c; if (!c) { reach = .75; w.c = c => c; } P.hand.R = { at: () => w.o ? w.o.o.getWorldPosition(V()) : hp, curl: .5, max: 1.7, fast: 12 }; if (w.r > .22 && !w.o) { if (full()) { still.shift(); no(); } else { Snd.boing(1.3); w.o = drop(w.id, V(w.a.x, w.a.y, w.a.z)); w.o.o.scale.setScalar(w.o.s); got(w.id); } } if (w.r > .60) { still.shift(); P.hand.R = grip(.11); } } }
        const [a, b] = LIM(); cx = clamp(cx, a, Math.max(a, b)); if (!lead) gx = clamp(gx, cx - hw + 1.12, Math.max(cx - hw + 1.2, cx + hw - .55)); gx = clamp(gx, LO - .3, END);
        const D = gx - cart.x, f1 = cos(cart.at); if (Math.abs(D) > .6 && Math.sign(D) !== Math.sign(f1)) cart.at = f1 > 0 ? PI : 0; const turn = Math.abs(cart.at - cart.a), v0 = cart.v, want = clamp(D * 3.4, -1, 1) * Math.min(Math.abs(D) > 3 ? 2.7 : 1.9, Math.abs(D) * 3.4) * (turn > .5 ? .12 : 1); cart.v = damp(cart.v, want, 6, dt); if (Math.abs(D) < .01 && Math.abs(cart.v) < .05) cart.v = 0; cart.x += cart.v * dt; cart.lv += (cart.v - v0) * 1.3 * cos(cart.a); if (Math.abs(cart.v) > .3 && Math.random() < dt * 5) Snd.tone(rnd(150, 190), .05, 'square', .012);
        if (lead) { const lo = cart.x - (hw - .55), hi = cart.x + (hw - 1.12); cx = clamp(damp(cx, clamp(cx, Math.min(lo, hi), Math.max(lo, hi)), 6, dt), a, Math.max(a, b)); } L.x = cx; stand(dt); P.see = held ? held.position : null;
        if (!stop && ready() && cart.x > END - .35 && Math.abs(cart.v) < 1.2) goTill(); if (stop && Math.abs(cart.x - END) < .05 && cart.at === 0 && turn < .1 && P.step) P.endStep();
      };
      // the helping hand: the next thing on the list, or which way to push
      const hint = c => { if (stop || still.length) return { x: 0, y: 0, o: 0 }; const n = left().sort((p, q) => Math.abs(AT[p.id].x - cart.x) - Math.abs(AT[q.id].x - cart.x))[0], { W: SW } = G.size(), k = smooth(.12, .72, c), a = n && !full() && AT[n.id], s = a && G.scr(V(a.x, a.mid, a.z)); if (s && s.x > 40 && s.x < SW - 40) { const b = G.scr(V(cart.x, .85, LANE)); return { x: lerp(s.x, b.x, k), y: lerp(s.y, b.y, k) - sin(k * PI) * 40 + G.liftNow() * k }; } const dir = a ? Math.sign(a.x - cart.x) : 1, b = G.scr(V(cart.x, .70, LANE)); return { x: clamp(b.x + dir * SW * .30 * k, 24, SW - 24), y: b.y }; };
      await P.use({ kind: 'free', at: () => V(cart.x, .8, LANE), hint }); P.every = null; P.grab = null; listEl.classList.remove('on');
      num.style.left = '24%'; await checkout(P); P.next = () => G.start('town', 'store');
    },
    off: (P, ok) => { num.style.left = ''; listEl.classList.remove('on'); girl.push = null; P.hand = {}; P.moved = 1; SH.see = null; if (till) { till.go = 0; till.show(0); } if (!ok) quitTo.push(() => { if (G.place === 'store') G.start('town', 'store'); }); }
  };

  /* ---------- the till ---------- */
  async function checkout(P) {
    cart.v = 0; stand(1 / 60); girl.push = 0; const N = C.length, BY = .828, belt = [], all = C.slice().reverse(), ids = C.map(c => c.id), Fx = -.36, GAP = .27; cashier.do('wave', 1300); till.show(0); till.go = 1; let n = 0, cur = null, fin = 0, free = 0, sw = 0;
    const lk = P.look(V(T0 - .02, 1.0, -.95), 2.45, 1.30, { el: .36, tray: false, pad: 40, top: 60 }), feed = () => { while (belt.length < 5 && all.length) { const c = all.shift(), w = c.o.getWorldPosition(V()); cart.load.remove(c.o); G.scene.add(c.o); P.junk.push(c.o); c.o.position.copy(w); c.o.rotation.set(0, 0, 0); c.b = { w, t: -(belt.length ? .13 * belt.filter(q => q.b.t < 1).length : 0) }; belt.push(c); } };
    feed(); await lk; const wx = () => { const p = P.f && ptAt(P.f.x, P.f.y, -.9); return p ? p.x - T0 : null; }, y0 = c => BY - c.m.b.min.y * c.s, S2 = 1.18;
    const scan = c => { cur = null; belt.splice(belt.indexOf(c), 1); n++; till.hot = .28; Snd.tone(1320, .10, 'square', .05); count(n); till.show(n); const bg = till.bags[n % 2 ? 0 : 1], to = V(T0 + bg.position.x + rnd(-.06, .06), 1.12 + Math.min(.03, n * .004), -.96), o = c.o; free = .16; P.moveTo(o, to, { d: .34, h: .16, rot: [0, 0, rnd(-.3, .3)] }).then(() => P.moveTo(o, V(to.x, 1.0 + (n / N) * .12, to.z), { d: .16, h: 0 })).then(() => { bg.w = 1; Snd.thud(.4); o.position.y -= .02; fin++; if (n > 4 && !o.gone) { const old = P.bagged[P.bagged.length - 5]; if (old) old.visible = false; } }).catch(() => 0); (P.bagged = P.bagged || []).push(o); feed(); };
    P.grab = (x, y) => ({ k: 'scan', x, y }); P.letGo = (m, f) => { if (cur) { const c = cur; cur = null; c.back = 1; } if (f.moved < 14 && !sw && belt[0]) { const s = G.scr(belt[0].o.position); if (Math.hypot(s.x - f.x, s.y - f.y) < 110) sw = 1e-3; } };
    P.every = dt => {
      free -= dt; const x = wx(), c0 = belt[0]; if (sw && c0) { sw += dt / .45; c0.at = lerp(Fx, .06, smooth(0, 1, sw)); if (sw >= 1) { sw = 0; scan(c0); } } else sw = 0;
      if (P.f && !cur && !sw && c0 && c0.b.t >= 1 && free < 0 && x != null && Math.abs(x - (c0.at == null ? Fx : c0.at)) < .24) { cur = c0; cur.dx = clamp(x - (c0.at == null ? Fx : c0.at), -.12, .12); Snd.pop(); P.idle = 0; }
      if (cur && x != null) { cur.at = damp(cur.at == null ? Fx : cur.at, Math.max(Fx - .12, Math.min(.3, x - cur.dx)), 28, dt); if (cur.at > .0) scan(cur); }
      belt.forEach((c, i) => { const o = c.o, b = c.b; b.t += dt / .42; if (c !== cur && !(sw && i === 0)) c.at = damp(c.at == null ? Fx - i * GAP : c.at, Fx - i * GAP, 7, dt); const k = clamp(b.t), e = smooth(0, 1, k), up = c === cur || sw && i === 0 ? .05 : 0; c.up = damp(c.up || 0, up, 12, dt); o.scale.setScalar(lerp(c.s, c.s * S2, e)); o.position.set(lerp(b.w.x, T0 + c.at, e), lerp(b.w.y, y0(c) + c.up + .01, e) + sin(k * PI) * .35, lerp(b.w.z, -.95, e)); if (k < 1) return; o.rotation.z = i === 0 && c !== cur ? .07 * sin(P.t * 16) * Math.max(0, sin(P.t * 2.4)) ** 6 : damp(o.rotation.z, 0, 10, dt); }); P.see = c0 ? c0.o.position : null; SH.see = P.see; if (!belt.length && !all.length && fin >= N && P.step) P.endStep();
    };
    await P.use({ kind: 'free', at: () => V(T0 + Fx, .95, -.92), hint: c => { const c0 = belt[0]; if (!c0 || sw || cur) return { x: 0, y: 0, o: 0 }; const a = G.scr(V(T0 + Fx, .92, -.9)), b = G.scr(V(T0 + .30, .92, -.9)), k = smooth(.12, .72, c); return { x: lerp(a.x, b.x, k), y: a.y }; } });
    P.every = null; P.grab = null; till.go = 0; P.see = null; await P.wait(.25);
    // paying: count the coins into their places
    const m = clamp(Math.ceil(N / 2), 2, 5), at = i => V(T0 + .02 + (i - (m - 1) / 2) * .125, .826, -.70), tray = P.add(mk(a => { a(box(m * .125 + .06, .014, .15, .006), '#ffe3f0', 0, 0, 0); for (let i = 0; i < m; i++) a(ring(.048, .004, { n: 6, m: 26 }), HOT, (i - (m - 1) / 2) * .125, .008, 0, 0, 0, 0, .4); }, W, W, { shadow: false }), V(T0 + .02, .815, -.70)); till.show(m, 1); Snd.sparkle(); cashier.do('point', 1000); await P.look(V(T0 + .14, 1.13, -.86), 1.10, 1.02, { el: .42, pad: 132, top: 60 });
    const coins = Array.from({ length: m }, () => P.tool('coin', { s: 1 })), paid = []; for (let i = 0; i < m; i++) { const o = await P.place(coins.filter(c => !c.gone), at(i), { r: .11, s: 1, rot: [-PI / 2, 0, 0], h: .04, near: { rz: 0 } }); paid.push(o); count(i + 1); till.show(m - i - 1, 1); Snd.tone(1760, .18, 'sine', .07); }
    await P.wait(.3); await Promise.all(paid.map((o, i) => P.moveTo(o, V(T0 + .40, .90, -1.05), { d: .35 + i * .05, h: .10, s: .5 }))); paid.forEach(o => G.scene.remove(o)); Snd.tone(1047, .12, 'square', .05); Snd.tone(1568, .35, 'sine', .10, .10); till.hot = .5; P.fadeOut(tray); G.burst(V(T0 + .3, 1.1, -.8), 16, 1.2);
    // she takes the shopping and says goodbye
    save.bags = save.bags || {}; ids.forEach(i => { save.bags[i] = (save.bags[i] || 0) + 1; }); G.keep(); C = []; const [b1, b2] = till.bags; G.look(T0 + .75, 1.0, -.6, 2.3, 1.75, { el: .12, tray: false, pad: 20 }); P.hand = {}; girl.push = null; cashier.do('wave', 1800); await P.go([[cart.x + .1, .42], [T0 + 1.04, -.12]], 0); girl.turn = 0;
    const carry = [b1, b2].map((b, i) => { const o = S.bagM(), f = b.position.clone().add(V(T0, 0, 0)); o.scale.setScalar(1.12); o.position.copy(f); G.scene.add(o); P.junk.push(o); b.visible = false; o.s = i ? 1 : -1; return o; }); (P.bagged || []).forEach(o => { if (o.visible) P.fadeOut(o, .2); }); Snd.boing(); ['L', 'R'].forEach((h, i) => { const q = i ? -1 : 1; P.hand[h] = { at: () => V(girl.pos.x + q * .27, .62, girl.pos.z + .14 + .015 * sin(P.t * 3)), curl: 1, max: 1.7 }; }); const hang = o => { const h = G.bone('hand' + (o.s > 0 ? 'L' : 'R'), 0, -.05, 0); return h.add(V(o.s * .02, -.40, .02)); };
    await Promise.all(carry.map(o => P.moveTo(o, () => hang(o), { d: .5, h: .25, s: .78 }))); P.every = () => carry.forEach(o => { o.position.copy(hang(o)); }); await P.wait(.25); await P.yay({ how: 'proud' }); await P.wait(.3); G.later(1.2, () => till.bags.forEach(b => { b.visible = true; }));
  }
  SH.cart = () => cart; SH.items = () => C; SH.AT = AT; SH.R = () => R; SH.build = () => { if (!R) build(); };
})();
