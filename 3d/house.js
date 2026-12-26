/* Twirl Town 3D - the house: six rooms side by side, wallpaper and floors to choose, furniture anywhere */
'use strict';
(function () {
  const K = window.K3, { TAU, lerp, smooth, clamp, rnd, mat, surf, ball, tube, box, cyl, flat, mk } = K, { Vector3 } = THREE;
  const sin = Math.sin, PI = Math.PI, W = '#ffffff', G = '#ffcf4a';
  const H = K.HOUSE = { w: 8.4, back: -2.2, front: 5.6, h: 4.4, rooms: 7, z0: -.30, z1: 1.55, BATH: 0, BED: 1, LIVING: 2, KITCHEN: 3, PLAY: 4, KIDS: 5, GARDEN: 6, BEACH: 7, bx: 120, SALON: 8, sx: 240, STORE: 9, mx: 286 };
  // wallpapers and floors: [first colour, second colour, pattern]
  H.PAPERS = [['#ffd9ea', '#ffffff', 'hearts'], ['#ffd9ea', '#ffcfe4', 'stripes'], ['#e6dcff', '#ffffff', 'stars'], ['#e6dcff', '#d6c8ff', 'stripes'], ['#d4f3ea', '#ffffff', 'dots'], ['#d4f3ea', '#c0eadd', 'stripes'], ['#d8efff', '#ffffff', 'clouds'], ['#d8efff', '#c2e4ff', 'stripes'], ['#fff3cf', '#ffd86a', 'stars'], ['#fff3cf', '#ffe9a8', 'stripes'], ['#ffe6d6', '#ff9a8a', 'floral'], ['#fdf0f6', '#ff8fc7', 'floral'], ['#fff6ec', '#ffc6a8', 'dots'], ['#ffc2dd', '#ffffff', 'dots'], ['#c9b8ff', '#ffffff', 'floral'], ['#bfe6ff', '#ffffff', 'checks'], ['#ffd0e6', '#ffffff', 'checks'], ['#fdf7f0', '#e8d8c8', 'brick'], ['#ffb9a0', '#ffe9dc', 'brick'], ['#4b3f86', '#ffe066', 'stars'], ['#f7c9de', '#ff6fb5', 'plaid'], ['#c8f0dc', '#5fc49a', 'plaid'], ['g:unicorn', '#ffffff', 'stars'], ['g:sunset', '#ffffff', 'clouds']];
  H.FLOORS = [['#f3cd9e', '#b0703c', 'wood'], ['#e2ab72', '#8f5a30', 'wood'], ['#fbe9dc', '#d8bca8', 'wood'], ['#ffc6dc', '#e08fb4', 'wood'], ['#cdbdf2', '#957fd0', 'wood'], ['#a8d8f5', '#6aa6d0', 'wood'], ['#c9f0e6', '#ffffff', 'tile'], ['#ffd6ea', '#ffffff', 'tile'], ['#d9e6ff', '#ffffff', 'tile'], ['#fff1c9', '#ffffff', 'tile'], ['#e9dcff', '#ffffff', 'tile'], ['#ffb3d4', '#ffd0e6', 'dots'], ['#b8a2f0', '#ffe066', 'stars'], ['#8fd87a', '#a8e690', 'grass'], ['#ffe2a8', '#ffeec8', 'grass'], ['#ffc2e0', '#ffd6ea', 'grass'], ['#ffd0e6', '#ff8fc7', 'hearts']];
  const it = (id, x, z, o = {}) => Object.assign({ id, x, z, r: 0, w: 0, s: 1 }, o), wl = (id, x, y, o = {}) => Object.assign({ id, x, y, z: 0, r: 0, w: 0, s: 1 }, o);
  // what each room looks like at the start
  H.START = [
    { paper: 7, floor: 8, items: [it('rugheart', -2.35, .55), it('vase', 2.22, -1.9, { w: 1 }), it('stool', -3.75, -.55, { w: 3 }), wl('heartmirror', .05, 2.95, { w: 0 })] },
    { paper: 0, floor: 0, items: [it('daybed', -2.86, -1.08), it('ruground', 0, .75), it('dresser', -.62, -1.86), it('radio', -.45, -1.82, { y: .93 }), it('plant', -3.72, .72), it('nightstand', -1.62, -1.9, { w: 1 }), wl('frame', -2.86, 2.75), wl('clock', 1.95, 3.35)] },
    { paper: 3, floor: 1, items: [it('sofa', -1.75, -1.35), it('rugstripe', -1.2, .72, { w: 4 }), it('tvstand', .52, -1.9), it('armchair', -3.45, -.95, { r: 1, w: 3 }), it('plant', 3.87, -1.6, { w: 1 }), wl('portrait', -3.4, 2.6), wl('birdcage', .5, 2.9)] },
    { paper: 5, floor: 6, items: [it('cactus', -3.80, -.62), wl('clock', 2.45, 3.0, { w: 1 }), it('stool', -1.15, .0, { w: 1 }), it('petbowls', 3.30, -.02)] },
    { paper: 8, floor: 3, items: [it('dollhouse', -3.35, -1.75), it('piano', -1.55, -1.75), it('easel', .15, -1.45), it('mic', .86, -1.55), it('camera', -.58, -1.60), it('toychest', 1.62, -1.75), it('beanbag', 3.45, -1.25), it('ruground', 0, .75, { w: 3 }), it('balloons', 2.55, -1.8), wl('cloudart', 1.7, 2.75), wl('shelf', -3.35, 2.5)] },
    { paper: 15, floor: 0, items: [it('kidbunk', -2.70, -1.08), it('desk', -.55, -1.86, { w: 1 }), it('bookshelf', .85, -1.95, { w: 1 }), it('catpost', 1.98, -1.62), it('catrod', 2.52, -1.72), it('petbed', 3.38, -1.35, { w: 1 }), it('rugstripe', .30, .80, { w: 1 }), wl('frame', .85, 2.75, { w: 1 }), wl('shelf', 2.9, 2.55, { w: 1 })] },
    { paper: 0, floor: 13, items: [it('tree', -2.85, -1.35), it('flowerbed', -1.15, -1.72), it('fountain', .55, -1.35), it('swing', 2.45, -1.35), it('bush', 3.95, -1.7), it('trampoline', -.95, .15, { s: .92 }), it('kennel', 3.62, -.35)] },
  ];
  H.FIX = [[['bathtub', -2.55, -1.45], ['shower', -.90, -1.66], ['basin', 1.15, -.88], ['toilet', 3.12, -1.62], ['towelrail', 3.12, -2.17, 1.78], ['bathmirror', 1.15, -2.16, 1.95]], [['wardrobe', 3.22, -1.84], ['vanity', .62, -1.86], ['dressmirror', 1.62, -1.42]], [['door', 2.35, -2.12], ['prizes', .78, -2.20, 1.40], ['leash', 3.62, -2.14, 2.02]], [['island', -.35, -.86], ['food', -.25, -.62, 1.74], ['fridge', -3.50, -1.82], ['pantry', -2.36, -2.07], ['pizzaoven', 2.95, -1.10], ['toaster', -.35 + 1.62, -.80, .80], ['blender', -.35 + 1.30, -.92, .80]], [], [], []];
  const WIN = [[-2.75, 2.35, 1.3], [-.62, 2.14, 1.5], [-1.75, 2.2, 1.7], [-.75, 2.2, 1.8], [-1.45, 2.45, 1.5], [-.55, 2.35, 1.5]];

  let skyT = null; H.R = []; const plane0 = (w, h, m, px, py) => { const M = new K.Mesher(); M.add({ pos: [[-w / 2, h / 2, 0], [w / 2, h / 2, 0], [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0]], uv: [[0, 1], [1, 1], [0, 0], [1, 0]], idx: [0, 2, 1, 1, 2, 3], flip: false }, '@1', { m, line: 0, pc: q => [(q[0] + w / 2) / px, (q[1] + h / 2) / py] }); return M.geo(); };
  H.buildRoom = (scene, layout, i) => {
    { skyT = skyT || sky(512, 512);
      const g = new THREE.Group(), X = i * H.w; g.position.x = X; scene.add(g); const R = { i, g, X, faces: { paper: [], floor: [] }, items: [], fix: {} }; H.R[i] = R;
      const data = layout[i], garden = i === H.GARDEN, hw = H.w / 2, L = H.front - H.back, mz = (H.front + H.back) / 2;
      const plane = (w, h, m, px, py, line) => { const M = new K.Mesher(); M.add({ pos: [[-w / 2, h / 2, 0], [w / 2, h / 2, 0], [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0]], uv: [[0, 1], [1, 1], [0, 0], [1, 0]], idx: [0, 2, 1, 1, 2, 3], flip: false }, '@1', { m, line: 0, pc: q => [(q[0] + w / 2) / px, (q[1] + h / 2) / py] }); return M.geo(); };
      const LF = L + 4.48, mf = mz + 2.24; /* the floor goes on in front, for a photo of everybody on a phone */ R.faces.floor.push(plane(H.w, LF, mat(0, 0, mf, -PI / 2), .56, .56)); if (garden) R.faces.floor.push(plane(8, LF, mat(H.w, 0, mf, -PI / 2), .56, .56));
      if (!garden) R.faces.paper.push(plane(H.w, H.h, mat(0, H.h / 2, H.back), .55, .55));
      // the walls between rooms stop halfway, so you can see through and she can walk past
      const side = (s, full) => plane(full ? L : 1.5, H.h, mat(s * (hw - .07), H.h / 2, full ? mz : H.back + .75, 0, -s * PI / 2), .55, .55);
      if (!garden) { R.faces.paper.push(side(-1, i === 0)); R.faces.paper.push(side(1, false)); }
      H.paint(R, 'floor', data.floor); H.paint(R, 'paper', data.paper);
      const S = new K.Mesher(), put = (p, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, line = 1) => S.add(p, c, { m: mat(x, y, z, rx, ry, rz), line });
      if (!garden) {
        const B = H.back; put(box(H.w - .1, .20, .07, .02), W, 0, .10, B + .035); [-1, 1].forEach(s => { const l = i === 0 && s < 0 ? L : 1.5, z = B + l / 2; put(box(.05, .20, l, .02), W, s * (hw - .095), .10, z); }); put(box(H.w, .12, .10, .03), W, 0, H.h - .06, B + .04);
        if (i === H.BED || i === H.LIVING || i === H.PLAY || i === H.KIDS) { put(box(H.w - .1, .07, .05, .02), W, 0, 1.05, B + .025); for (let k = 0; k < 9; k++) put(box(.74, .62, .03, .02), '#fffafc', -hw + .57 + k * .908, .60, B + .01, 0, 0, 0, .5); }
        if (i === H.BATH) { for (let k = 0; k < 28; k++) for (let j = 0; j < 4; j++) put(box(.285, .255, .02, .015, 1), (k + j) % 2 ? '#d9f1ff' : '#fdfeff', -hw + .24 + k * .294, .32 + j * .264, B + .012, 0, 0, 0, 0); put(box(H.w - .1, .06, .05, .02), '#8cc8ff', 0, 1.36, B + .025); }
        if (i === H.KIDS) put(box(H.w + .16, 1.2, .06, .01), '#ffe3f1', 0, H.h + .6, B + .03, 0, 0, 0, 0); // no sky above the last wall
        put(box(.16, H.h, .14, .03), W, hw, H.h / 2, B + 1.55); // rounded post at the end of the wall
        const w = WIN[i]; if (w) windowIn(S, put, g, w[0], w[1], w[2], skyT, i);
      }
      ([bath, bedroom, living, kitchen, playroom, kidsroom, gardenIn][i] || (() => 0))(S, put, g, skyT);
      const st = K.model(S); g.add(st); R.stat = st;
      H.FIX[i].forEach(([id, x, z, y]) => { const o = K.FIX[id](); o.position.set(x, y || 0, z); g.add(o); R.fix[id] = o; o.fixId = id; });
      data.items.forEach(q => H.place(R, q, 0)); return R;
    }
  };
  // new wallpaper or floor
  H.paint = (R, kind, n) => {
    const st = (kind === 'paper' ? H.PAPERS : H.FLOORS)[n] || H.FLOORS[0], old = R[kind + 'M'], U = K.uni(); K.paint(U, st[0], st[1], st[2]); U.uGr.value.set(0, H.h); const mt = K.toon({ U, rim: 0 }); mt.polygonOffset = true;
    const ms = R.faces[kind].map(geo => { const m = new THREE.Mesh(geo, mt); m.receiveShadow = true; R.g.add(m); return m; }); R[kind + 'M'] = { ms, U };
    if (old) old.ms.forEach(m => R.g.remove(m));
  };
  H.plane = plane0; H.place = (R, q, pop = 1) => {
    const f = K.FURN[q.id]; if (!f) return null; const o = K.furnish(q.id, q.w), h = new THREE.Group(); h.add(o); R.g.add(h); const e = { q, f, o, h, R, wob: 0, pop: pop ? 0 : 1, y: q.y || 0 }; R.items.push(e); H.sync(e, 1); if (q.pic) K.artShow(e); return e;
  };
  H.sync = (e, now) => { const { q, f, h } = e, x = q.x, y = f.mount === 'wall' ? q.y : f.mount === 'rug' ? .004 * (e.R.items.indexOf(e) % 8) : q.y || 0, z = f.mount === 'wall' ? H.back + .05 : q.z, r = f.mount === 'wall' ? 0 : q.r * PI / 4; e.to = { x, y, z, r }; if (now) { h.position.set(x, y, z); h.rotation.y = r; } };
  H.recolour = e => { const o = K.furnish(e.q.id, e.q.w), old = e.o; e.h.add(o); e.h.remove(old); e.o = o; if (e.q.pic) K.artShow(e); };
  H.remove = e => { e.gone = 1; e.R.items.splice(e.R.items.indexOf(e), 1); e.R.gone = e.R.gone || []; e.R.gone.push(e); };
  // little movements: things settle, sway, wobble when touched, fish swim ...
  H.tick = (dt, t, camX, see = 4) => H.R.forEach(R => {
    const near = Math.abs(R.X - camX) < (R.w || H.w) / 2 + see + .4; R.g.visible = near; if (!near) return;
    for (const k in R.fix) if (R.fix[k].tick) R.fix[k].tick(dt, t);
    R.items.forEach(e => {
      const { h, o, to, q } = e; e.pop = Math.min(1, e.pop + dt * 2.6); e.wob = K.damp(e.wob, 0, 2.4, dt); const k = e.pop < 1 ? (1 - Math.pow(1 - e.pop, 3)) * (1 + .25 * sin(e.pop * PI)) : 1, w = e.wob; e.sz = K.damp(e.sz || q.s, e.hide ? .001 : q.s, 10, dt); const s = Math.max(.001, k * e.sz);
      if (!e.held) { h.position.x = K.damp(h.position.x, to.x, 14, dt); h.position.y = K.damp(h.position.y, to.y, 14, dt); h.position.z = K.damp(h.position.z, to.z, 14, dt); } let da = to.r - h.rotation.y; while (da > PI) da -= TAU; while (da < -PI) da += TAU; h.rotation.y += da * (1 - Math.exp(-12 * dt));
      h.scale.set(s * (1 + .06 * w * sin(t * 22)), s * (1 - .06 * w * sin(t * 22)), s); o.rotation.z = e.f.mount === 'wall' ? .16 * w * sin(t * 14) : .03 * w * sin(t * 18);
      if (o.sway) o.sway.rotation.z = sin(t * 1.1 + q.x) * .018 + sin(t * 9) * .13 * w; if (o.fish) o.fish.forEach(({ f, y, i, small }) => { const v = t * (.5 + i * .13) + i * 2, r = small ? .10 : .36, x = sin(v) * r, d = Math.cos(v); f.position.x = x; f.position.y = y + sin(t * 1.7 + i) * .02 + (e.feed > 0 ? .06 : 0); f.rotation.y = d > 0 ? 0 : PI; }); if (e.feed > 0) e.feed -= dt;
      if (o.lid) o.lid.rotation.x = K.damp(o.lid.rotation.x, e.open ? -1.5 : 0, 7, dt); if (o.bloom) { e.bl = K.damp(e.bl || .001, e.bloomT > 0 ? 1 : .001, 5, dt); e.bloomT -= dt; o.bloom.scale.setScalar(Math.max(.001, e.bl)); }
      if (o.tv && o.tv.on) { o.tv.f = (o.tv.f || 0) + dt; if (o.tv.f > .07) { o.tv.f = 0; K.tvDraw(o.tv, t); } } if (o.bird) { o.bird.position.y = Math.abs(sin(t * (e.sing > 0 ? 9 : 1.2))) * (e.sing > 0 ? .05 : .008); o.bird.rotation.y = sin(t * .7) * .5; e.sing -= dt; } if (o.bird2) { e.b2 = K.damp(e.b2 || .001, e.sing > 0 ? 1 : .001, 6, dt); e.sing -= dt; o.bird2.scale.setScalar(e.b2); o.bird2.position.z = .10 + .14 * e.b2; o.bird2.rotation.x = sin(t * 12) * .1 * (e.sing > 0 ? 1 : 0); }
      if (o.arms) { e.cl = (e.cl || 0) + dt * (w > .1 ? 12 * w : .1); o.arms[0].rotation.z = -e.cl / 12 - 5.2; o.arms[1].rotation.z = -e.cl; } if (o.duck) { o.duck.position.y = .19 + sin(t * 1.8) * .012; o.duck.rotation.z = sin(t * 1.5) * .06; } if (o.dolls) o.dolls.forEach((d, i) => { d.rotation.y = w > .05 ? sin(t * 8 + i) * .8 * w : 0; d.position.y = (i ? .10 : .52) + Math.abs(sin(t * 10 + i * 2)) * .05 * Math.min(1, w * 2); });
      if (o.fl) o.fl.forEach((f, i) => { f.rotation.z = sin(t * 1.4 + i) * .05 + sin(t * 10 + i) * .16 * w; const g = 1 + (e.grow || 0) * .35; f.scale.setScalar(K.damp(f.scale.x, g, 3, dt)); }); if (o.apples) o.apples.forEach(a => { if (a.s === 1) { a.v -= 7 * dt; a.f.position.y += a.v * dt; if (a.f.position.y < .08) { a.f.position.y = .08; a.v *= -.35; if (Math.abs(a.v) < .3) { a.s = 2; a.t = 5; } } } else if (a.s === 2) { a.t -= dt; const z = clamp(a.t); a.f.scale.setScalar(Math.max(.001, z)); if (a.t <= 0) { a.s = 3; a.t = 0; a.f.position.set(...a.p); } } else if (a.s === 3) { a.t += dt * .5; a.f.scale.setScalar(clamp(a.t, .001, 1)); if (a.t >= 1) a.s = 0; } });
      if (o.seatG) { e.sw = (e.sw || 0); const acc = -5.6 * sin(e.sw) - .35 * (e.sv || 0); e.sv = (e.sv || 0) + acc * dt; e.sw += e.sv * dt; o.seatG.rotation.x = -e.sw; } if (o.mat) o.mat.position.y = .35 - .10 * (e.press || 0);
      if (o.wheels) o.wheels.forEach(q2 => { q2.rotation.z = -(e.roll || 0) / .16; });
    });
    if (R.gone) R.gone = R.gone.filter(e => { e.pop -= dt * 4; e.h.scale.setScalar(Math.max(.001, e.pop * e.q.s)); if (e.pop <= 0) { R.g.remove(e.h); return false; } return true; });
  });
  H.roomAt = x => x > H.mx - 15 && x < H.mx + 16 ? H.STORE : x > H.sx - 25 && x < H.sx + 30 ? H.SALON : x > H.bx - 30 ? H.BEACH : clamp(Math.round(x / H.w), 0, H.rooms - 1);

  /* ---------- bits that belong to each room ---------- */
  function sky(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7cc8ff'); s.addColorStop(.7, '#d8f1ff'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(405, 95, 62, 0, 7); g.fill(); g.fillStyle = '#ffdf5e'; g.beginPath(); g.arc(405, 95, 45, 0, 7); g.fill();
    g.fillStyle = '#fff'; [[110, 120, 1], [270, 205, .7]].forEach(([x, y, k]) => [[0, 0, 38], [42, -14, 46], [88, 2, 36], [44, 12, 40]].forEach(([a, b, r]) => { g.beginPath(); g.arc(x + a * k, y + b * k, r * k, 0, 7); g.fill(); }));
    g.fillStyle = '#a5e08c'; g.beginPath(); g.ellipse(120, 520, 300, 170, 0, 0, 7); g.fill(); g.fillStyle = '#86cf70'; g.beginPath(); g.ellipse(430, 540, 270, 160, 0, 0, 7); g.fill();
    g.fillStyle = '#a8703c'; g.fillRect(376, 340, 18, 70); g.fillStyle = '#5fbf62'; [[385, 310, 48], [355, 335, 34], [415, 335, 34]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    ['#ff8fc7', '#ffd24a', '#fff', '#ff8fc7', '#c9a7ff'].forEach((q, i) => { g.fillStyle = q; g.beginPath(); g.arc(50 + i * 62, 440 + (i % 2) * 26, 11, 0, 7); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // the same view after dark: moon, stars and sleeping hills
  function moonSky(w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1c2360'); s.addColorStop(.7, '#4a4f9e'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff6cf'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 197 + 31) % w, (i * 113 + 17) % 330, 2.5 + (i % 3) * 1.6, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,246,207,.18)'; g.beginPath(); g.arc(395, 105, 72, 0, 7); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(395, 105, 48, 0, 7); g.fill(); g.fillStyle = '#ecdca4'; [[380, 92, 9], [410, 118, 12], [402, 82, 6]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#35507a'; g.beginPath(); g.ellipse(120, 520, 300, 170, 0, 0, 7); g.fill(); g.fillStyle = '#2b4469'; g.beginPath(); g.ellipse(430, 540, 270, 160, 0, 0, 7); g.fill();
    g.fillStyle = '#3a2f4e'; g.fillRect(376, 340, 18, 70); g.fillStyle = '#27475c'; [[385, 310, 48], [355, 335, 34], [415, 335, 34]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  let moonM = null; const moons = []; H.night = k => { if (!moonM) return; moonM.opacity = k; moons.forEach(m => { m.visible = k > .004; }); };
  function windowIn(S, put, g, wx, wy, s, t, i) {
    const h = s * .94, z = H.back, c = ['#8cc8ff', '#ff9fd0', '#b79bff', '#ff9a8a', '#ffcf6a', '#7cc8ff'][i], q = s / 2, pane = new THREE.Mesh(new THREE.PlaneGeometry(s, h), new THREE.MeshBasicMaterial({ map: t })); pane.position.set(wx, wy, z + .012); g.add(pane); { moonM = moonM || new THREE.MeshBasicMaterial({ map: moonSky(512, 512), transparent: true, opacity: 0 }); const m = new THREE.Mesh(pane.geometry, moonM); m.position.set(wx, wy, z + .016); m.visible = false; g.add(m); moons.push(m); }
    [1, -1].forEach(k => put(box(s + .20, .11, .12, .03), W, wx, wy + k * h / 2, z + .06)); [1, -1].forEach(k => put(box(.11, h + .1, .12, .03), W, wx + k * q, wy, z + .06)); put(box(.055, h, .07, .02), W, wx, wy, z + .045); put(box(s, .055, .07, .02), W, wx, wy, z + .045); put(box(s + .40, .08, .24, .03), W, wx, wy - h / 2 - .08, z + .11);
    const y1 = wy + h / 2 + .24, L = h + .56; put(tube([[-q - .56, 0, 0], [q + .56, 0, 0]], .028, { n: 10, m: 4, up: [0, 1, 0] }), G, wx, y1, z + .18); [-1, 1].forEach(k => put(ball(.055), G, wx + k * (q + .60), y1, z + .18));
    if (i === H.BATH || i === H.KITCHEN) { const f = (u, v) => [wx + (u - .5) * (s + .5), y1 - .01 - v * (.40 + .05 * Math.abs(sin(u * PI * 6))), z + .17 + .03 * sin(u * PI * 18)]; [true, false].forEach(fl => S.add(surf(60, 8, f, { open: true, flip: fl }), (p, uv) => uv[1] > .84 ? W : c, { line: 0 })); return; } // short kitchen curtain
    [-1, 1].forEach(k => { const f = (u, v) => { const tie = Math.exp(-Math.pow((v - .62) / .16, 2)), w = lerp(.44, .50, v) * (1 - .55 * tie), cx = k * (q + .26 + .10 * tie); return [wx + cx + k * (u - .5) * w, y1 - .01 - v * L, z + .16 + .045 * sin(u * PI * 9) * (1 - .5 * tie)]; }; [true, false].forEach(fl => S.add(surf(40, 20, f, { open: true, flip: fl !== (k > 0) }), (p, uv) => uv[1] > .93 ? W : c, { line: 0 })); put(tube(Array.from({ length: 13 }, (_, n) => { const a = n / 12 * TAU; return [.15 * sin(a), 0, .075 * Math.cos(a)]; }), .022, { n: 8, m: 20, up: [0, 1, 0] }), G, wx + k * (q + .36), y1 - L * .62, z + .16); });
  }
  const bunting = (S, put, y) => { const f = t => [lerp(-3.9, 3.9, t), y - .30 * Math.abs(sin(t * PI * 3)), H.back + .06]; put(tube(Array.from({ length: 49 }, (_, i) => f(i / 48)), .010, { n: 6, m: 90, up: [0, 0, 1] }), W); for (let i = 0; i < 24; i++) { const p = f((i + .5) / 24); put(surf(24, [0, 1, 2, 3, 4], (u, k) => { const a = u * 3, e = Math.floor(a) % 3, t = a - Math.floor(a), P = [[-.12, 0], [.12, 0], [0, -.27]], A = P[e], B = P[(e + 1) % 3], c = [0, -.09], q = [[.001, .012], [.88, .012], [1, 0], [.88, -.012], [.001, -.012]][k]; return [c[0] + (lerp(A[0], B[0], t) - c[0]) * q[0], c[1] + (lerp(A[1], B[1], t) - c[1]) * q[0], q[1]]; }), ['#ff8fc7', '#ffe066', '#8fd8d0', '#b79bff', '#ffb38a'][i % 5], p[0], p[1] - .01, p[2] + .01); } };
  function bedroom(S, put) { bunting(S, put, 3.85); }
  function living() { }
  function kitchen(S, put) { // cupboards and shelves on the wall
    const B = H.back; [[1.05, .62], [1.70, .62]].forEach(([x, w]) => { put(box(w, .86, .34, .03), '#ffd6ea', x, 2.42, B + .18); put(box(w - .10, .74, .03, .025), W, x, 2.42, B + .36); put(ball(.024), G, x + (x < 1.3 ? .2 : -.2), 2.16, B + .39); });
    put(tube([[-.62, 0, 0], [.62, 0, 0]], .016, { n: 7, m: 3, up: [0, 1, 0] }), G, 2.95, 2.35, B + .10); [-.4, -.1, .2, .45].forEach((x, i) => { put(tube([[0, 0, 0], [0, -.30, 0]], .013, { n: 6, m: 3 }), '#e8b67c', 2.95 + x, 2.33, B + .11); put(i % 2 ? ball(.055, .07, .02, 10) : box(.09, .12, .015, .01), i % 2 ? '#cfd6e2' : '#ff8fc7', 2.95 + x, 1.98, B + .11); });
  }
  function bath(S, put) { const B = H.back; put(box(.95, .05, .24, .02), W, 2.42, 2.42, B + .13); [['#ff9fcf', 0], ['#8cc8ff', .16], ['#ffdf7a', .3]].forEach(([c, x]) => { put(cyl(.05, .06, .18), c, 2.09 + x, 2.54, B + .13); put(cyl(.02, .025, .05), W, 2.09 + x, 2.65, B + .13); }); [0, 1].forEach(i => put(box(.24, .07, .18, .03, 3), i ? '#ffd6ea' : '#c9f0e6', 2.69, 2.48 + i * .075, B + .13)); [[-3.6, 3.1, .13], [-3.35, 3.4, .09], [3.7, 3.3, .11], [3.45, 3.0, .07]].forEach(([x, y, r]) => { put(ball(r, r, .03, 18), '#ffffff', x, y, B + .02); put(ball(r * .3, r * .2, .02, 8), '#cfeeff', x - r * .3, y + r * .35, B + .045, 0, 0, .5, 0); }); }
  function kidsroom(S, put) { bunting(S, put, 3.95); [[2.1, 3.3, .34, '#ffd24a'], [2.75, 3.55, .20, '#ff8fc7'], [-3.5, 3.4, .24, '#ffffff'], [3.6, 3.2, .16, '#ffd24a']].forEach(([x, y, r, c], i) => put(flat('star', r, .03), c, x, y, H.back + .03, 0, 0, i * .35)); }
  function playroom(S, put) { bunting(S, put, 3.95); [[.6, 3.0, '#ff8fc7'], [3.3, 2.7, '#b79bff'], [3.75, 3.2, '#8fe0cc']].forEach(([x, y, c], i) => put(flat('star', .30 - i * .04, .03), c, x, y, H.back + .03, 0, 0, i * .3)); }
  function gardenIn(S, put, g, t) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const q = c.getContext('2d'), s = q.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#6fc3ff'); s.addColorStop(.75, '#def4ff'); q.fillStyle = s; q.fillRect(0, 0, 1024, 512); const cl = (x, y, k) => { q.fillStyle = '#fff'; [[0, 0, 30], [34, -12, 38], [72, 2, 30], [36, 10, 32]].forEach(([a, b, r]) => { q.beginPath(); q.arc(x + a * k, y + b * k, r * k, 0, 7); q.fill(); }); }; cl(120, 90, 1.1); cl(420, 60, .8); cl(700, 120, 1.2); cl(900, 60, .7); q.fillStyle = '#fff2b0'; q.beginPath(); q.arc(590, 90, 48, 0, 7); q.fill(); q.fillStyle = '#ffdf5e'; q.beginPath(); q.arc(590, 90, 36, 0, 7); q.fill(); [['#b8e8a0', 150, 520, 330, 170], ['#a5e08c', 560, 540, 380, 190], ['#96d67e', 930, 520, 300, 170]].forEach(([k, x, y, a, b]) => { q.fillStyle = k; q.beginPath(); q.ellipse(x, y, a, b, 0, 0, 7); q.fill(); });
    [[120, 370], [330, 400], [760, 360], [960, 385]].forEach(([x, y]) => { q.fillStyle = '#a8703c'; q.fillRect(x - 5, y, 10, 34); q.fillStyle = '#6cc46a'; [[0, -12, 26], [-16, 4, 19], [16, 4, 19]].forEach(([a, b, r]) => { q.beginPath(); q.arc(x + a, y + b, r, 0, 7); q.fill(); }); }); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), new THREE.MeshBasicMaterial({ map: tx })); m.position.set(4.6, 3.1, -4.2); g.add(m); const gr = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.4), new THREE.MeshBasicMaterial({ color: '#9be083' })); gr.rotation.x = -PI / 2; gr.position.set(5, -.01, -3.3); g.add(gr);
    put(box(.12, H.h, 1.56, .02), '#ffd9c8', -H.w / 2 + .06, H.h / 2, H.back + .78); for (let j = 0; j < 9; j++) for (let k = 0; k < 3; k++) put(box(.03, .20, .42, .02, 1), (j + k) % 3 ? '#ffc6b0' : '#ffe6da', -H.w / 2 + .125, .30 + j * .46, H.back + .3 + k * .48 + (j % 2) * .1, 0, 0, 0, .4); // outside of the house
    for (let i = 0; i < 34; i++) { const x = -3.9 + i * .34; put(box(.20, .86, .05, .03), W, x, .48, H.back - .10); put(surf(3, [0, 1], (u, v) => { const p = [[-.1, 0], [.1, 0], [0, .12]][Math.round(u * 3) % 3]; return [p[0], p[1], v ? .025 : -.025]; }), W, x, .905, H.back - .10); } [.32, .68].forEach(y => put(box(12, .07, .04, .02), W, 1.8, y, H.back - .15));
    [[-3.4, 1.9], [-1.8, 3.2], [1.4, 2.6], [3.6, 2.2], [4.6, .9], [-.2, 3.4]].forEach(([x, z], i) => { const h = .10; put(tube([[0, 0, 0], [0, h, 0]], .008, { n: 5, m: 2 }), '#5fbf62', x, 0, z); for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; put(ball(.026, .026, .012, 7), ['#ff8fc7', '#ffffff', '#b79bff'][i % 3], x + sin(a) * .032, h + .02 + Math.cos(a) * .032, z); } put(ball(.018, .018, .014, 7), '#ffe066', x, h + .02, z + .010, 0, 0, 0, 0); });
  }
})();
