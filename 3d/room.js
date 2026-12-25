/* Twirl Town 3D - her bedroom: everything here is built from the shape kit */
'use strict';
(function () {
  const K = window.K3, { TAU, lerp, smooth, clamp, rnd, mat, surf, ball, tube, box, cyl, flat } = K, { Vector3 } = THREE;
  const sin = Math.sin, cos = Math.cos, PI = Math.PI;
  const R = K.ROOM = { x: 4.2, back: -2.2, front: 5.6, h: 4.4, walk: { x0: -3.6, x1: 3.6, z0: -.35, z1: 1.5 } };
  const canvasTex = (w, h, draw, rx, ry) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t; };
  const heart2d = (g, x, y, s) => { g.beginPath(); K.SHAPE.heart.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * s, y - b * s)); g.closePath(); g.fill(); };

  K.buildRoom = scene => {
    const things = []; // what she can play with
    /* ---------- walls and floor ---------- */
    const floorT = canvasTex(512, 512, (g, w, h) => { for (let i = 0; i < 4; i++) { const x = i * 128; ['#f0c795', '#ebbd88', '#f3cd9e', '#e8b880'].forEach((c, k) => { if (k === i) { g.fillStyle = c; g.fillRect(x, 0, 128, h); } }); g.strokeStyle = 'rgba(176,112,60,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); const y = [90, 330, 210, 450][i]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 128, y); g.stroke(); g.strokeStyle = 'rgba(190,128,72,.28)'; g.lineWidth = 3; for (let q = 0; q < 3; q++) { const a = x + 28 + q * 34; g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(a + 10, h * .3, a - 10, h * .6, a, h); g.stroke(); } } }, 5, 4.6);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(R.x * 2, R.front - R.back), K.toon({ map: floorT, vertexColors: false, rim: 0, key: 'map' })); floor.rotation.x = -PI / 2; floor.position.set(0, 0, (R.front + R.back) / 2); floor.receiveShadow = true; scene.add(floor);
    const paper = (rx, ry) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffd9ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffcfe4'; g.fillRect(0, 0, 128, h); g.fillStyle = 'rgba(255,255,255,.75)'; heart2d(g, 64, 64, 36); heart2d(g, 192, 192, 36); }, rx, ry);
    const wall = (w, h, x, y, z, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), K.toon({ map: paper(rx, h / 1.3), vertexColors: false, rim: 0, key: 'map' })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; scene.add(m); };
    wall(R.x * 2, R.h, 0, R.h / 2, R.back, 0, R.x * 2 / 1.3); wall(R.front - R.back, R.h, -R.x, R.h / 2, (R.front + R.back) / 2, PI / 2, 6); wall(R.front - R.back, R.h, R.x, R.h / 2, (R.front + R.back) / 2, -PI / 2, 6);

    const S = new K.Mesher(); // everything that never moves is one single model (quick to draw)
    const put = (part, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, line = 1, s = 1) => S.add(part, c, { m: mat(x, y, z, rx, ry, rz, s), line });
    const L = R.front - R.back, mz = (R.front + R.back) / 2;
    put(box(R.x * 2, .20, .07, .02), '#ffffff', 0, .10, R.back + .035); put(box(.07, .20, L, .02), '#ffffff', -R.x + .035, .10, mz); put(box(.07, .20, L, .02), '#ffffff', R.x - .035, .10, mz);
    put(box(R.x * 2, .07, .05, .02), '#ffffff', 0, 1.05, R.back + .025); put(box(.05, .07, L, .02), '#ffffff', -R.x + .025, 1.05, mz); put(box(.05, .07, L, .02), '#ffffff', R.x - .025, 1.05, mz);
    // panelling under the rail
    for (let i = 0; i < 9; i++) put(box(.74, .62, .03, .02), '#fff3f9', -R.x + .47 + i * .908, .60, R.back + .01, 0, 0, 0, .6);

    /* ---------- rug ---------- */
    const rug = (r0, r1, y, c, sc = 0) => put(surf(72, [0, 1, 2, 3], (u, i) => { const t = u * TAU, w = 1 + sc * Math.abs(sin(t * 12)), k = [[.001, y], [1, y], [1.012, y - .012], [1, 0]][i]; return [r0 * w * k[0] * sin(t), k[1], r1 * w * k[0] * cos(t)]; }), c, 0, 0, .75);
    rug(1.62, 1.02, .020, '#ffffff', .055); rug(1.50, .93, .026, '#ff9fd0'); rug(1.22, .74, .031, '#ffd0e8'); rug(.62, .37, .036, '#ff9fd0');

    /* ---------- bed ---------- */
    const bx = -2.72, bz = -1.08;
    put(box(1.62, .30, 2.12, .08), '#ff9fcf', bx, .27, bz);
    [[-.72, -.98], [.72, -.98], [-.72, .98], [.72, .98]].forEach(([x, z]) => put(cyl(.07, .05, .16), '#ffffff', bx + x, .07, bz + z));
    put(surf(48, [0, 1, 2, 3, 4, 5], (u, i) => { const a = u * TAU, c = cos(a), s = sin(a), x = Math.sign(c) * Math.pow(Math.abs(c), .6), y = Math.sign(s) * Math.pow(Math.abs(s), .62), q = [[.001, .07], [.88, .07], [1, .03], [1, -.03], [.88, -.07], [.001, -.07]][i], bump = s > 0 ? .10 * Math.abs(cos(a * 3)) : 0; return [x * .86 * q[0], (y * .62 + bump) * q[0], q[1]]; }), '#ff8fc7', bx, .80, bz - 1.02);
    put(flat('heart', .46, .05), '#ffffff', bx, 1.10, bz - .94);
    put(box(1.50, .22, 1.98, .10, 3), '#ffffff', bx, .50, bz);
    // a soft quilt that hangs over the sides
    const quilt = (u, v) => { const x = (u - .5) * 2, z = v, ax = Math.abs(x), puff = .016 * Math.abs(sin(u * PI * 6) * sin(v * PI * 6)), over = smooth(.80, 1, ax), oz = smooth(.90, 1, z); return [bx + Math.sign(x) * (Math.min(ax, .86) / .86 * .80 + .02 * over), .640 + puff - over * .24 - oz * .20 + .02 * (1 - ax * ax), bz - .42 + Math.min(z, .92) / .92 * 1.46 + oz * .02]; };
    S.add(surf(40, 30, quilt, { open: true, flip: true }), (q, uv) => uv[1] < .10 ? '#ffffff' : (Math.floor(uv[0] * 6) + Math.floor(uv[1] * 6)) % 2 ? '#c9b2ff' : '#b79bff', { line: 0 });
    S.add(surf(40, 30, quilt, { open: true, flip: false }), '#a98af0', { line: 0 });
    [-.36, .36].forEach((d, i) => put(surf(24, 14, (u, v) => { const a = v * PI, t = u * TAU, s = p => Math.sign(p) * Math.pow(Math.abs(p), .62); return [.32 * s(sin(a)) * s(sin(t)), .10 * cos(a), .20 * s(sin(a)) * s(cos(t))]; }), i ? '#ffe3f1' : '#fff6d6', bx + d, .70, bz - .72, -.35));

    /* ---------- window with a sunny view ---------- */
    const wx = -.62, wy = 2.14, wz = R.back;
    const sky = canvasTex(512, 512, (g, w, h) => {
      const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#7cc8ff'); s.addColorStop(.7, '#d8f1ff'); g.fillStyle = s; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(405, 95, 62, 0, 7); g.fill(); g.fillStyle = '#ffdf5e'; g.beginPath(); g.arc(405, 95, 45, 0, 7); g.fill();
      g.fillStyle = '#fff'; [[110, 120, 1], [270, 205, .7]].forEach(([x, y, k]) => { [[0, 0, 38], [42, -14, 46], [88, 2, 36], [44, 12, 40]].forEach(([a, b, r]) => { g.beginPath(); g.arc(x + a * k, y + b * k, r * k, 0, 7); g.fill(); }); });
      g.fillStyle = '#a5e08c'; g.beginPath(); g.ellipse(120, 520, 300, 170, 0, 0, 7); g.fill(); g.fillStyle = '#86cf70'; g.beginPath(); g.ellipse(430, 540, 270, 160, 0, 0, 7); g.fill();
      g.fillStyle = '#a8703c'; g.fillRect(376, 340, 18, 70); g.fillStyle = '#5fbf62'; [[385, 310, 48], [355, 335, 34], [415, 335, 34]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      ['#ff8fc7', '#ffd24a', '#fff', '#ff8fc7', '#c9a7ff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(50 + i * 62, 440 + (i % 2) * 26, 11, 0, 7); g.fill(); });
    }, 1, 1);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 1.42), new THREE.MeshBasicMaterial({ map: sky })); pane.position.set(wx, wy, wz + .012); scene.add(pane);
    const fr = '#ffffff'; [[0, .74, 1.62, .11], [0, -.74, 1.62, .11]].forEach(([x, y, w, h]) => put(box(w, h, .12, .03), fr, wx + x, wy + y, wz + .06)); [[-.76, 0], [.76, 0]].forEach(([x]) => put(box(.11, 1.58, .12, .03), fr, wx + x, wy, wz + .06)); put(box(.055, 1.44, .07, .02), fr, wx, wy, wz + .045); put(box(1.44, .055, .07, .02), fr, wx, wy, wz + .045); put(box(1.86, .08, .24, .03), fr, wx, wy - .82, wz + .11);
    put(tube([[-1.28, 0, 0], [1.28, 0, 0]], .028, { n: 10, m: 4, up: [0, 1, 0] }), '#ffd24a', wx, wy + .98, wz + .18); [-1.32, 1.32].forEach(x => put(ball(.055), '#ffd24a', wx + x, wy + .98, wz + .18));
    [-1, 1].forEach(s => { const f = (u, v) => { const x = u, tie = Math.exp(-Math.pow((v - .62) / .16, 2)), w = lerp(.50, .56, v) * (1 - .55 * tie), cx = s * (1.02 + .10 * tie); return [wx + cx + s * (x - .5) * w, wy + .97 - v * 1.98, wz + .16 + .045 * sin(u * PI * 9) * (1 - .5 * tie)]; }; [true, false].forEach(fl => S.add(surf(44, 22, f, { open: true, flip: fl !== (s > 0) }), (q, uv) => uv[1] > .93 ? '#ffffff' : '#ff9fd0', { line: 0 })); put(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [.15 * sin(a), 0, .075 * cos(a)]; }), .022, { n: 8, m: 20, up: [0, 1, 0] }), '#ffd24a', wx + s * 1.12, wy - .26, wz + .16); });

    /* ---------- bunting ---------- */
    const bun = t => [lerp(-3.9, 3.9, t), 3.62 - .30 * Math.abs(sin(t * PI * 3)), R.back + .06]; put(tube(Array.from({ length: 49 }, (_, i) => bun(i / 48)), .010, { n: 6, m: 90, up: [0, 0, 1] }), '#ffffff');
    for (let i = 0; i < 24; i++) { const p = bun((i + .5) / 24); put(surf(24, [0, 1, 2, 3, 4], (u, k) => { const a = u * 3, e = Math.floor(a) % 3, t = a - e, P = [[-.12, 0], [.12, 0], [0, -.27]], A = P[e], B = P[(e + 1) % 3], c = [0, -.09], q = [[.001, .012], [.88, .012], [1, 0], [.88, -.012], [.001, -.012]][k]; return [c[0] + (lerp(A[0], B[0], t) - c[0]) * q[0], c[1] + (lerp(A[1], B[1], t) - c[1]) * q[0], q[1]]; }), ['#ff8fc7', '#ffe066', '#8fd8d0', '#b79bff', '#ffb38a'][i % 5], p[0], p[1] - .01, p[2] + .01); }

    /* ---------- little cupboard under the window ---------- */
    put(box(1.30, .62, .50, .05), '#ffffff', wx, .37, R.back + .30); [-.32, .32].forEach(x => { put(box(.56, .46, .03, .025), '#d9f3ee', wx + x, .37, R.back + .555); put(flat('heart', .075, .02), '#ff8fc7', wx + x, .38, R.back + .585); }); put(box(1.40, .06, .58, .025), '#ffcfe4', wx, .71, R.back + .31);
    [['#ff8fc7', .30], ['#7cc8ff', .34], ['#ffd24a', .28], ['#8fd8d0', .32]].forEach(([c, h], i) => put(box(.065, h, .22, .012), c, wx - .52 + i * .075, .74 + h / 2, R.back + .26));

    /* ---------- vanity with a mirror ---------- */
    const vx = 1.02, vz = R.back + .34;
    put(box(1.12, .08, .56, .03), '#ffffff', vx, .82, vz); put(box(1.02, .24, .48, .04), '#ffd0e8', vx, .68, vz); [-.25, .25].forEach(x => { put(box(.44, .16, .03, .02), '#ffffff', vx + x, .68, vz + .245); put(ball(.026), '#ffd24a', vx + x, .68, vz + .275); });
    [[-.46, -.18], [.46, -.18], [-.46, .18], [.46, .18]].forEach(([x, z]) => put(tube([[0, .58, 0], [x > 0 ? .03 : -.03, .30, 0], [0, .02, 0]], t => .040 - .016 * t, { n: 10, m: 8 }), '#ffffff', vx + x, 0, vz + z));
    const oval = (rx, ry, d, c, y, z) => put(surf(48, [0, 1, 2, 3, 4], (u, i) => { const t = u * TAU, q = [[.001, d], [.93, d], [1, 0], [.93, -d], [.001, -d]][i]; return [rx * q[0] * sin(t), ry * q[0] * cos(t), q[1]]; }), c, vx, y, z);
    oval(.47, .62, .05, '#ff9fd0', 1.55, vz - .17); oval(.40, .55, .02, '#ffffff', 1.55, vz - .125);
    S.add(surf(48, [0, 1, 2, 3], (u, i) => { const t = u * TAU, q = [.001, .4, .8, 1][i]; return [vx + .375 * q * sin(t), 1.55 + .52 * q * cos(t), vz - .092]; }, { flip: true }), q => { const k = q[1] - 1.55 + (q[0] - vx) * .9; return K.mix('#bfe6ff', '#eafaff', clamp(.5 + k)); }, { line: 0 });
    [[-.16, .16], [-.06, .10]].forEach(([x, w]) => put(box(w * .35, .52, .004, .002), '#ffffff', vx + x, 1.62, vz - .087, 0, 0, -.62, 0));
    put(flat('heart', .17, .045), '#ff5fa8', vx, 2.20, vz - .15);
    put(cyl(.045, .055, .14), '#c9a7ff', vx - .40, .93, vz + .05); put(ball(.032), '#ffd24a', vx - .40, 1.02, vz + .05); put(cyl(.035, .035, .09), '#ff6fa8', vx - .28, .905, vz + .12); put(cyl(.022, .028, .05), '#e8304a', vx - .28, .97, vz + .12);
    put(cyl(.09, .09, .045), '#ffe3f1', vx + .34, .885, vz + .08); put(ball(.055, .035, .055), '#ff9fd0', vx + .34, .92, vz + .08);
    put(tube([[0, 0, 0], [0, 0, .16]], .013, { n: 8, m: 3, up: [0, 1, 0] }), '#8b5cf6', vx + .12, .885, vz + .02, 0, .6); put(box(.10, .035, .14, .016), '#8b5cf6', vx + .06, .885, vz - .06, 0, .6);

    /* ---------- pictures ---------- */
    [[2.52, 3.02, 'star', '#ffe066', '#7cc8ff'], [-3.55, 2.55, 'flower', '#ff8fc7', '#d9f3ee'], [-2.72, 2.72, 'heart', '#ff5fa8', '#fff6d6']].forEach(([x, y, s, c, b]) => { if (s === 'star') return; put(box(.58, .58, .05, .03), '#ffffff', x, y, R.back + .03); put(box(.47, .47, .03, .02), b, x, y, R.back + .05); put(flat(s, .30, .02), c, x, y, R.back + .075); });

    /* ---------- toy chest by the side wall ---------- */
    const cx = 3.62, cz = .55; put(box(.62, .44, .98, .06), '#8fd8d0', cx, .25, cz); put(box(.68, .14, 1.04, .06), '#ffffff', cx, .52, cz); put(flat('star', .24, .02), '#ffe066', cx - .325, .27, cz, 0, -PI / 2);

    scene.add(K.model(S));

    /* ---------- wardrobe: two doors that open ---------- */
    {
      const M = new K.Mesher(), a = (p, c, x, y, z, line = 1) => M.add(p, c, { m: mat(x, y, z), line }), wx2 = 2.62, z0 = R.back + .38, W = 1.42, H = 2.36;
      a(box(W, .10, .72, .04), '#ffffff', 0, .13, 0); a(box(W, .10, .72, .04), '#ffffff', 0, H, 0); a(box(.07, H - .2, .68, .02), '#fff3f9', -W / 2 + .035, H / 2 + .06, 0); a(box(.07, H - .2, .68, .02), '#fff3f9', W / 2 - .035, H / 2 + .06, 0); a(box(W - .1, H - .2, .04, .01), '#f3c6dd', 0, H / 2 + .06, -.31);
      a(surf(40, [0, 1, 2, 3, 4], (u, i) => { const t = u * TAU, c = cos(t), s = sin(t), q = [[.001, .05], [.95, .05], [1, 0], [.95, -.05], [.001, -.05]][i]; return [.62 * Math.sign(c) * Math.pow(Math.abs(c), .8) * q[0], (s > 0 ? .24 * s : .04 * s) * q[0], q[1]]; }), '#ff9fcf', 0, H + .06, .28); a(flat('heart', .20, .04), '#ffffff', 0, H + .19, .36);
      a(tube([[-.60, 0, 0], [.60, 0, 0]], .018, { n: 8, m: 3, up: [0, 1, 0] }), '#ffd24a', 0, 2.08, 0);
      ['#ff8fc7', '#7cc8ff', '#ffd95e', '#b79bff', '#8fd8d0', '#ff7f96', '#c3a6ff'].forEach((c, i) => { const x = -.50 + i * .168; a(surf(16, 10, (u, v) => { const t = u * TAU, w = lerp(.05, .085, v) * (v < .12 ? .5 + v * 4 : 1); return [w * sin(t), 1.98 - v * (i % 3 ? .82 : 1.12), (w * 1.9) * cos(t) * (1 + .08 * cos(t * 4) * v)]; }), c, x, 0, 0); });
      [['#ff6fb5', -.42], ['#ffd24a', -.12], ['#8b5cf6', .20], ['#5aa9ff', .48]].forEach(([c, x]) => { a(ball(.055, .045, .11, 12), c, x - .055, .225, .08); a(ball(.055, .045, .11, 12), c, x + .055, .225, .08); });
      const g = K.model(M); g.position.set(wx2, 0, z0); scene.add(g);
      const doors = [-1, 1].map(s => { const D = new K.Mesher(), w = W / 2 - .02; D.add(box(w, H - .24, .055, .025), '#ffd0e8', { m: mat(-s * w / 2, 0, 0) }); [[.50, .78], [-.52, .72]].forEach(([y, h]) => D.add(box(w - .16, h, .03, .025), '#fff3f9', { m: mat(-s * w / 2, y, .026) })); D.add(flat('heart', .15, .025), '#ff8fc7', { m: mat(-s * w / 2, .50, .048) }); D.add(ball(.036), '#ffd24a', { m: mat(-s * (w - .06), -.02, .055) }); const d = K.model(D); d.position.set(wx2 + s * (W / 2 - .01), H / 2 + .06, z0 + .37); scene.add(d); return d; });
      things.push({ id: 'wardrobe', icon: '👗', box: new THREE.Box3(new Vector3(wx2 - .78, 0, z0 - .4), new Vector3(wx2 + .78, 2.7, z0 + .5)), stand: [1.98, -.28], look: new Vector3(wx2, 1.2, z0), obj: g, doors, top: [wx2, 2.35, z0 + .4], want: 0, open: 0, tick(dt) { this.open = K.damp(this.open, this.want, 6, dt); doors.forEach((d, i) => { d.rotation.y = (i ? 1.62 : -1.9) * this.open; }); } });
    }
    things.push({ id: 'mirror', icon: '💇‍♀️', box: new THREE.Box3(new Vector3(vx - .58, 0, vz - .3), new Vector3(vx + .58, 2.3, vz + .32)), stand: [vx - .55, -.35], look: new Vector3(vx, 1.4, vz), top: [vx, 1.85, vz] });
    things.push({ id: 'bed', icon: '🛏️', box: new THREE.Box3(new Vector3(bx - .85, 0, bz - 1.1), new Vector3(bx + .85, 1.0, bz + 1.1)), stand: [-1.52, .10], top: [bx, .95, bz], on: new Vector3(bx + .05, .66, bz + .15) });
    things.push({ id: 'window', icon: '☀️', box: new THREE.Box3(new Vector3(wx - .8, 1.35, wz), new Vector3(wx + .8, 3.0, wz + .3)), stand: [wx + .35, -.35], top: [wx, 2.3, wz + .1] });

    /* ---------- radio that plays a dance ---------- */
    {
      const M = new K.Mesher(), a = (p, c, x, y, z, o = {}) => M.add(p, c, Object.assign({ m: mat(x, y, z) }, o));
      a(box(.50, .27, .17, .07, 3), '#ff7f96', 0, .15, 0); [-.15, .15].forEach(x => { a(surf(28, [0, 1, 2, 3], (u, i) => { const t = u * TAU, q = [[.001, .02], [.9, .02], [1, 0], [1, -.03]][i]; return [.088 * q[0] * sin(t), .088 * q[0] * cos(t), q[1]]; }), '#fff6d6', x, .14, .092); a(ball(.036, .036, .02, 14), '#5a4a6a', x, .14, .112); });
      a(box(.10, .06, .02, .01), '#bfe6ff', 0, .20, .088); a(ball(.018, .018, .014, 10), '#ffd24a', 0, .11, .092); a(tube([[-.17, .27, 0], [-.15, .37, 0], [.15, .37, 0], [.17, .27, 0]], .014, { n: 8, m: 16, up: [0, 0, 1] }), '#ffffff', 0, 0, 0); a(tube([[.18, .27, -.03], [.27, .56, -.03]], .006, { n: 6, m: 3 }), '#c9ced9', 0, 0, 0); a(ball(.018), '#ffd24a', .272, .57, -.03);
      const g = K.model(M); g.position.set(wx + .12, .74, R.back + .34); scene.add(g);
      things.push({ id: 'radio', icon: '🎵', box: new THREE.Box3(new Vector3(wx - .18, .74, R.back + .1), new Vector3(wx + .46, 1.32, R.back + .62)), stand: [wx + .72, -.1], obj: g, top: [wx + .12, 1.15, R.back + .4], beat: 0, tick(dt, t) { const k = this.beat; g.scale.set(1 + k * .07 * Math.max(0, sin(t * PI * 4)), 1 + k * .10 * Math.max(0, -sin(t * PI * 4)), 1); g.rotation.z = k * .06 * sin(t * PI * 2); } });
    }
    /* ---------- a plant that likes being tapped ---------- */
    {
      const g = new THREE.Group(), pot = new K.Mesher(); pot.add(surf(28, [0, 1, 2, 3, 4, 5, 6], (u, i) => { const t = u * TAU, [r, y] = [[.001, 0], [.17, 0], [.24, .32], [.27, .32], [.27, .40], [.23, .40], [.001, .36]][i]; return [r * sin(t), y, r * cos(t)]; }), (q, uv) => uv[1] > 5.5 ? '#8a5a3c' : uv[1] > 2.5 ? '#ffffff' : '#ff9fd0'); [-.10, .10].forEach(x => pot.add(ball(.018, .024, .01, 10), '#4a2f3a', { m: mat(x * .75, .19, .205), line: 0 })); pot.add(tube([[-.035, .155, .203], [0, .138, .206], [.035, .155, .203]], .007, { n: 6, m: 6, up: [0, 1, 0] }), '#4a2f3a', { line: 0 }); g.add(K.model(pot));
      const lf = new K.Mesher(); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + (i % 2) * .2, h = i % 2 ? .95 : .66, o = i % 2 ? .13 : .26; lf.add(tube([[0, .34, 0], [sin(a) * o * .35, .34 + h * .55, cos(a) * o * .35], [sin(a) * o, .34 + h * .95, cos(a) * o], [sin(a) * (o + .12), .34 + h * .82, cos(a) * (o + .12)]], t => [.10 * Math.pow(sin(Math.min(1, .12 + t * .9) * PI), .8), .012], { n: 10, m: 14, up: [sin(a), .4, cos(a)] }), i % 2 ? '#5fc47a' : '#7bd88f'); }
      const leaves = K.model(lf); g.add(leaves); const fl = new K.Mesher(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; fl.add(ball(.062, .062, .028, 12), '#ff8fc7', { m: mat(sin(a) * .07, cos(a) * .07, 0) }); } fl.add(ball(.045, .045, .035, 12), '#ffe066', { m: mat(0, 0, .018) }); fl.add(tube([[0, 0, -.03], [.03, -.28, -.05], [.05, -.60, -.10]], .016, { n: 8, m: 8 }), '#5fc47a'); const flower = K.model(fl); flower.position.set(-.05, 1.42, .12); flower.scale.setScalar(.001); g.add(flower);
      g.position.set(3.80, 0, -1.02); scene.add(g);
      things.push({ id: 'plant', icon: '🌸', box: new THREE.Box3(new Vector3(3.3, 0, -1.7), new Vector3(4.15, 1.5, -.8)), stand: [3.05, -.30], obj: g, top: [3.72, 1.2, -1], wob: 0, grow: 0, tick(dt, t) { this.wob = K.damp(this.wob, 0, 1.6, dt); leaves.rotation.z = sin(t * 9) * .12 * this.wob + sin(t * 1.1) * .015; this.fs = K.damp(this.fs || .001, this.grow ? 1 : .001, 5, dt); flower.scale.setScalar(Math.max(.001, this.fs)); flower.rotation.z = sin(t * 2) * .15; } });
    }
    /* ---------- toys she can hold ---------- */
    const toy = (id, icon, M, r, p, o) => { const g = K.model(M), th = Object.assign({ id, icon, toy: true, obj: g, r, pos: new Vector3(...p), v: new Vector3(), roll: id === 'ball', rest: 0 }, o); g.position.copy(th.pos); scene.add(g); things.push(th); return th; };
    { // teddy: middle of his tummy at the origin
      const M = new K.Mesher(), c = '#d59a63', l = '#f6d9b0', a = (p, k, x, y, z, line = 1, rx = 0, ry = 0, rz = 0) => M.add(p, k, { m: mat(x, y, z, rx, ry, rz), line });
      a(ball(.105, .115, .095, 18), c, 0, 0, 0); a(ball(.07, .08, .03, 14), l, 0, -.005, .073, 0); a(ball(.105, .095, .092, 18), c, 0, .175, .01); [-1, 1].forEach(s => { a(ball(.042, .042, .024, 12), c, s * .082, .250, 0); a(ball(.024, .024, .012, 10), l, s * .082, .250, .018, 0); a(ball(.036, .070, .036, 12), c, s * .115, .03, .03, 1, -.5, 0, s * .8); a(ball(.045, .042, .07, 12), c, s * .065, -.095, .055); a(ball(.026, .026, .01, 10), l, s * .068, -.092, .122, 0); a(ball(.012, .015, .008, 8), '#3a2622', s * .038, .195, .094, 0); }); a(ball(.045, .034, .03, 12), l, 0, .150, .085, 0); a(ball(.015, .011, .01, 8), '#3a2622', 0, .165, .114, 0);
      [-1, 1].forEach(s => a(tube([[0, 0, 0], [s * .045, .012, 0]], t => [.008 + .026 * t, .012], { n: 8, m: 5 }), '#ff6fb5', 0, .085, .098)); a(ball(.013), '#d9508f', 0, .085, .106);
      toy('teddy', '🧸', M, .135, [-1.05, .135, .15], { spin: 0 });
    }
    { const M = new K.Mesher(), C = ['#ff6fb5', '#ffffff', '#7cc8ff', '#ffffff', '#ffd95e', '#ffffff']; M.add(surf(48, 20, (u, v) => { const a = v * PI, t = u * TAU; return [.17 * sin(a) * sin(t), .17 * cos(a), .17 * sin(a) * cos(t)]; }), (q, uv) => C[Math.floor(uv[0] * 6 + .001) % 6]); [1, -1].forEach(s => M.add(ball(.035, .012, .035, 14), '#ff6fb5', { m: mat(0, s * .166, 0) })); toy('ball', '⚽', M, .17, [1.35, .17, .85], {}); }
    return things;
  };
})();
