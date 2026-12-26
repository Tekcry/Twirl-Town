/* Twirl Town 3D - the school: a classroom with a teacher and classmates, and two lessons.
   What comes first? - picture cards of everyday jobs are put on the board in the order they are done.
   How many?         - a lunch box is packed with exactly as many pieces of fruit as the number card shows, then closed.
   Both grow with the child: two cards, then three, then four; numbers to three, then five, then ten. */
'use strict';
(function () {
  const G = window.G3, K = window.K3, A = G.ACT, { clamp, lerp, damp, rnd, pick, ball, tube, box, cyl, lathe, flat, ring, mk } = K, V = G.V, Snd = G.Snd, girl = G.girl, HO = K.HOUSE, KIDS = () => G.kids, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, W = '#ffffff', GOLD = '#ffcf4a', PINK = '#ff8fc7', HOT = '#ff4fa3', SKY = '#7cc8ff', MINT = '#7de3c4', WOOD = '#e8b98a', X0 = { shadow: false }, X = 440, TOP = .60;
  const shuffle = L => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, NOTE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];
  const FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif', EMO = '"Apple Color Emoji", "Noto Color Emoji", "Segoe UI Emoji", sans-serif';
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }, TEX = {};
  const picTex = e => TEX[e] || (TEX[e] = canvas(128, 128, q => { q.fillStyle = '#fffdf4'; q.fillRect(0, 0, 128, 128); q.font = '86px ' + EMO; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(e, 64, 70); }));
  const numTex = (n, dots) => canvas(192, 224, q => { q.fillStyle = '#fffdf4'; q.fillRect(0, 0, 192, 224); q.font = '900 ' + (dots ? 118 : 170) + 'px ' + FONT; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = HOT; q.fillText(n, 96, dots ? 72 : 120); if (dots) for (let i = 0; i < n; i++) { q.fillStyle = '#35b0e8'; q.beginPath(); q.arc(28 + (i % 5) * 34, 152 + (i < 5 ? 0 : 38), 13.5, 0, 7); q.fill(); } });
  const sayTex = n => TEX['n' + n] || (TEX['n' + n] = canvas(128, 128, q => { q.font = '900 104px ' + FONT; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 16; q.strokeStyle = W; q.strokeText(n, 64, 68); q.fillStyle = HOT; q.fillText(n, 64, 68); }));

  /* ---------- things ---------- */
  const cardM = e => { const g = mk(a => { a(box(.34, .34, .022, .03), W); a(box(.37, .37, .012, .035), SKY, 0, 0, -.008); }, W, W, X0), p = new THREE.Mesh(new THREE.PlaneGeometry(.285, .285), new THREE.MeshBasicMaterial({ map: picTex(e) })); p.position.z = .0125; g.add(p); return g; };
  // a chalk frame on the board for one card, with as many dots under it as its turn
  const frameM = n => mk(a => { [-1, 1].forEach(s => { a(box(.40, .014, .006, .003), '#f4fff8', 0, s * .195, 0, 0, 0, 0, 0); a(box(.014, .40, .006, .003), '#f4fff8', s * .195, 0, 0, 0, 0, 0, 0); }); for (let i = 0; i < n; i++) a(ball(.020, .020, .006, 10), '#ffe58a', (i - (n - 1) / 2) * .055, -.255, 0, 0, 0, 0, 0); }, W, W, X0);
  const CW = .168, CD = .086, lunchM = rows => mk(a => { const d = rows === 2 ? .39 : .22; a(box(.92, .035, d, .014), '#ffd76a', 0, .0175, 0); [-1, 1].forEach(s => { a(box(.92, .085, .02, .008), '#ffb84a', 0, .0425, s * d / 2); a(box(.02, .085, d, .008), '#ffb84a', s * .46, .0425, 0); }); for (let i = 0; i < rows * 5; i++) a(cyl(.066, .066, .006, .002, 20), '#fff6cf', ((i % 5) - 2) * CW, .038, rows === 2 ? (i < 5 ? -CD : CD) : 0, 0, 0, 0, 0); }, W, W, X0);
  const lidM = rows => mk(a => { const d = rows === 2 ? .43 : .26; a(box(.96, .14, d, .04), SKY, 0, .07, 0); a(box(.34, .024, .06, .012), W, 0, .148, 0); a(flat('heart', .085, .012), W, -.31, .142, 0, -PI / 2); a(flat('star', .085, .012), '#ffe58a', .31, .142, 0, -PI / 2); }, W, W, X0);
  const FRUIT = ['apple', 'orange', 'strawberry', 'pear', 'lemon', 'cookie'], fruitM = k => { const o = K.PROP[k](), b = G.boxOf(o), c = b.getSize(V()), h = new THREE.Group(); o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); h.add(o); h.fs = Math.min(.122 / Math.max(c.x, c.z, .02), .115 / Math.max(c.y, .02)); return h; };

  /* ---------- the classroom ---------- */
  function build(R, g, fix, D) {
    const B = HO.back; G.roomShell(R, { floor: 3, paper: 6, trim: W, panel: '#fff6dc', top: '#ffeccb' }); G.lamps(g, [-5.2, -1.2, 2.8, 6.2], [PINK, SKY, '#ffe58a', MINT]);
    // windows with the morning outside, a paper chain, and the children's pictures
    g.add(mk(a => { [.25, 3.35].forEach(x => { a(box(1.30, 1.16, .06, .03), W, x, 2.20, B + .03); a(box(1.16, 1.02, .02, .01), '#bfe9ff', x, 2.20, B + .062, 0, 0, 0, 0); a(ball(.16, .16, .01, 20), '#ffe58a', x + .34, 2.48, B + .074, 0, 0, 0, 0); a(ball(.42, .20, .01, 20), '#8fd98a', x - .2, 1.74, B + .074, 0, 0, 0, 0); a(ball(.36, .16, .01, 20), '#7bcf7a', x + .34, 1.72, B + .078, 0, 0, 0, 0); a(box(.04, 1.02, .03, .01), W, x, 2.20, B + .08); a(box(1.16, .04, .03, .01), W, x, 2.20, B + .08); a(box(1.42, .06, .16, .02), W, x, 1.60, B + .08); });
      const C = [PINK, SKY, '#ffe58a', MINT, '#c9a7ff', '#ff9a5c']; for (let i = 0; i < 44; i++) { const x = -7.6 + i * .36, y = 3.38 - .10 * Math.abs(sin(i * .52)); a(ring(.075, .020, { n: 6, m: 16 }), C[i % 6], x, y, B + .10, PI / 2, i % 2 ? .5 : -.5, 0, 0); }
      [[-6.15, 2.5, 'heart', PINK], [-5.55, 2.45, 'star', '#ffcf4a'], [-5.85, 1.95, 'flower', '#c9a7ff'], [5.2, 2.55, 'flower', PINK], [5.85, 2.5, 'tree', '#6cc46a'], [6.5, 2.55, 'star', SKY], [5.5, 2.0, 'heart', '#ff9a5c'], [6.2, 2.0, 'flower', '#ffcf4a']].forEach(([x, y, s, c], i) => { a(box(.44, .40, .02, .02), W, x, y, B + .02, 0, 0, (i % 3 - 1) * .06); a(flat(s, .24, .012), c, x, y, B + .035, 0, 0, (i % 3 - 1) * .06, 0); a(ball(.018), '#ff5f7a', x, y + .17, B + .04, 0, 0, 0, 0); });
    }, W, W, X0));
    // a clock whose hands go round
    { const o = mk(a => { a(cyl(.27, .27, .05, .015, 36), SKY, 0, 0, 0, PI / 2); a(cyl(.225, .225, .012, .004, 36), W, 0, 0, .028, PI / 2, 0, 0, 0); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; a(ball(i % 3 ? .010 : .018), i % 3 ? '#b9c3d6' : HOT, .185 * sin(t), .185 * cos(t), .036, 0, 0, 0, 0); } a(ball(.022), HOT, 0, 0, .05, 0, 0, 0, 0); }, W, W, X0); o.position.set(-1.30, 2.86, B + .05); g.add(o); const h = (l, w, c) => { const q = new THREE.Group(); q.add(mk(a => a(box(w, l, .010, .004), c, 0, l / 2 - .01, 0, 0, 0, 0, 0), W, W, X0)); q.position.z = .042; o.add(q); return q; }; R.clock = [h(.12, .028, '#5a5f7a'), h(.17, .020, '#5a5f7a')]; }
    // pegs and cubbies by the door, each with a bag
    g.add(mk(a => { const x = -5.45, z = B + .24; a(box(1.42, .06, .44, .02), WOOD, x, .98, z); a(box(1.42, .06, .44, .02), WOOD, x, .04, z); a(box(1.42, .05, .44, .02), WOOD, x, .50, z); [-.69, -.23, .23, .69].forEach(dx => a(box(.05, .98, .44, .02), WOOD, x + dx, .50, z)); a(box(1.42, .98, .03, .01), '#f6dcbd', x, .50, z - .21); [[-.46, .12, PINK], [0, .12, SKY], [.46, .12, '#ffe58a'], [-.46, .58, MINT], [.46, .58, '#c9a7ff']].forEach(([dx, y, c]) => { a(ball(.15, .17, .12, 14), c, x + dx, y + .15, z + .02); a(box(.16, .10, .04, .02), K.mix(c, W, .45), x + dx, y + .10, z + .13); a(tube([[-.07, .26, 0], [0, .35, 0], [.07, .26, 0]], .014, { n: 6, m: 8 }), K.mix(c, '#000000', .12), x + dx, y, z + .02); }); [0].forEach(() => { a(ball(.10, .10, .10, 16), '#ff9a5c', x, .68, z + .04); a(ball(.045, .03, .045, 8), '#7bcf7a', x, .78, z + .04); }); }));
    // the board, with a ledge for chalk
    { const o = mk(a => { a(box(2.86, 1.42, .06, .03), WOOD, 0, 1.56, 0); a(box(2.68, 1.24, .02, .01), '#3f8f6f', 0, 1.56, .028, 0, 0, 0, 0); a(box(2.86, .05, .16, .02), WOOD, 0, .86, .07); [[-1.15, '#ffffff'], [-1.02, PINK], [-.90, '#ffe58a']].forEach(([x, c]) => a(tube([[0, 0, 0], [.09, 0, 0]], .013, { n: 6, m: 2, up: [0, 1, 0] }), c, x, .90, .10)); a(box(.16, .05, .08, .02), '#8fa2c9', 1.10, .91, .09); a(box(.16, .025, .08, .01), '#f4f4f4', 1.10, .875, .09); [-1.12, 1.12].forEach(x => a(flat('star', .11, .008), '#ffe58a', x, 2.05, .040, 0, 0, 0, 0)); }); fix('board', o); }
    // the snack table: a number card on a little stand, and a bowl of fruit
    { const o = new THREE.Group(); o.add(mk(a => { a(box(1.62, .05, .84, .025), '#fff3dc', 0, TOP - .025, 0); a(box(1.50, .07, .72, .02), PINK, 0, TOP - .08, 0); [-1, 1].forEach(s => [-1, 1].forEach(q => a(tube([[s * .70, TOP - .1, q * .32], [s * .72, .02, q * .34]], .034, { n: 8, m: 2 }), SKY))); a(box(.30, .012, .16, .005), WOOD, -.30, TOP + .006, -.24); a(tube([[-.30, TOP, -.29], [-.30, TOP + .30, -.35]], .012, { n: 6, m: 2 }), WOOD); a(lathe([[.001, 0], [.07, .004], [.15, .05], [.17, .10], [.158, .10], [.14, .055], [.06, .016], [.001, .014]], 26), MINT, .60, TOP, -.24); }));
      ['apple', 'orange', 'pear'].forEach((k, i) => { const f = fruitM(k); f.scale.setScalar(f.fs * .9); f.position.set(.60 + [-.06, .065, 0][i], TOP + .035 + (i === 2 ? .035 : 0), -.24 + [.03, .03, -.05][i]); o.add(f); });
      const c = o.card = new THREE.Mesh(new THREE.PlaneGeometry(.30, .35), new THREE.MeshBasicMaterial({ map: numTex(1, 1) })), b = mk(a => a(box(.34, .39, .016, .02), SKY), W, W, X0); const h = o.stand = new THREE.Group(); h.add(b); c.position.z = .010; h.add(c); h.position.set(-.30, TOP + .215, -.265); h.rotation.x = -.22; h.visible = false; o.add(h); fix('count', o); }
    // a table for making things, with crayons and paper
    g.add(mk(a => { const x = 4.55, z = -1.22; a(cyl(.58, .58, .05, .02, 40), '#fff3dc', x, .55, z); a(cyl(.06, .08, .50, .01, 16), MINT, x, .28, z); a(cyl(.30, .34, .04, .015, 30), MINT, x, .03, z); a(box(.26, .008, .20, .003), W, x - .2, .58, z + .16, 0, .3, 0, 0); a(flat('heart', .09, .004), PINK, x - .2, .586, z + .16, -PI / 2, 0, .3, 0); a(box(.26, .008, .20, .003), W, x + .22, .58, z + .12, 0, -.2, 0, 0); a(flat('star', .09, .004), '#ffcf4a', x + .22, .586, z + .12, -PI / 2, 0, -.2, 0); a(cyl(.055, .048, .10, .01, 16), '#ff9a5c', x, .63, z - .12); [PINK, SKY, '#ffe58a', MINT, '#c9a7ff'].forEach((c, i) => a(tube([[0, 0, 0], [.02 * cos(i * 1.3), .11, .02 * sin(i * 1.3)]], .010, { n: 6, m: 2 }), c, x + .02 * cos(i * 1.3), .63, z - .12 + .02 * sin(i * 1.3))); }));
    // a globe
    g.add(mk(a => { const x = 3.02, z = -1.90; a(cyl(.16, .19, .04, .015, 24), WOOD, x, .98, z); a(tube([[0, 0, 0], [0, .12, 0]], .016, { n: 6, m: 2 }), WOOD, x, 1.0, z); a(ball(.19), '#59b7f0', x, 1.30, z); [[.10, .08, .12], [-.12, -.02, .13], [.02, -.11, .14], [-.03, .13, .12]].forEach(([p, q, r]) => a(ball(.085, .07, .03, 10), '#7bcf7a', x + p, 1.30 + q, z + r, 0, 0, 0, 0)); a(tube(Array.from({ length: 11 }, (_, i) => { const t = -PI / 2 + i / 10 * PI; return [.225 * cos(t) * .2 - .02, .225 * sin(t), -.225 * cos(t) * .5]; }), .010, { n: 6, m: 14 }), GOLD, x, 1.30, z); a(box(.56, .96, .40, .03), '#fff3dc', x, .48, z); [0, 1].forEach(i => a(box(.46, .38, .02, .02), [PINK, SKY][i], x, .26 + i * .44, z + .20)); [0, 1].forEach(i => a(ball(.022), GOLD, x, .26 + i * .44, z + .225)); }));
    fix('schooldoor', K.FIX.door());
    HO.place(R, { id: 'ruground', x: 5.75, z: .45, r: 0, w: 0, s: 1 }, 0); HO.place(R, { id: 'bookshelf', x: 6.75, z: -1.80, r: 0, w: 0, s: .95 }, 0); HO.place(R, { id: 'beanbag', x: 6.85, z: .15, r: -.6, w: 0, s: .9 }, 0); HO.place(R, { id: 'plant', x: -1.95, z: -1.82, r: 0, w: 0, s: .9 }, 0);
    D.solid = [[-6.25, -4.65, -2.2, -1.55, .2], [.75, 2.45, -1.52, -.58, .2], [2.7, 3.35, -2.2, -1.65, .12], [3.9, 5.2, -1.85, -.6, .2]];
    // the teacher, and two classmates busy at the round table
    D.person({ skin: '#f4c7a4', eyes: '#3f6b4a', hair: { style: 'bun', color: '#6a3d2a' }, makeup: { lashes: 'natural', blush: '#ffb0a8', lips: '#e5788f' } }, { top: 'top_long_0', bottom: 'bottom_skirt_1', shoes: 'shoes_sneaker_0', socks: 'socks_ankle_0', eyewear: 'eyewear_round_0' }, [-1.25, -1.30, .12], { s: 1.24, name: 'teacher', acts: ['wave', 'proud', 'sway', 'point', 'curl'] });
    D.person({ skin: '#c98d63', eyes: '#3a2416', hair: { style: 'afro', color: '#2e1d16' } }, { top: 'top_tee_2', bottom: 'bottom_overalls_0', shoes: 'shoes_sneaker_1', socks: 'socks_ankle_0' }, [3.92, -1.52, .55], { name: 'mate1', acts: ['reach', 'think', 'giggle', 'wave', 'reach'] });
    D.person({ skin: '#ffe0c8', eyes: '#4a7ac0', hair: { style: 'pigtails', color: '#e0a23c' } }, { top: 'top_long_3', bottom: 'bottom_joggers_3', shoes: 'shoes_hightops_1', socks: 'socks_ankle_0' }, [5.20, -1.55, -.5], { name: 'mate2', acts: ['reach', 'curl', 'think', 'giggle', 'reach'] });
  }

  const D = G.addPlace('school', { i: 13, X, w: 16, town: 'school', spawn: [-6.45, -.55], door: 'schooldoor', kidsAt: [[-4.9, .85], [3.4, .75]], ahead: .9,
    at: { schooldoor: [-7.05, -2.12], board: [-3.40, -2.11], count: [1.60, -1.05] }, build, hint: ['board', 1.6],
    wants: fx => { fx('board', ['1️⃣', '2️⃣'], 1.7); fx('count', ['🍎', '🔢'], 1.0); },
    fx: { board: () => G.start('lesson', 'order'), count: () => G.start('lesson', 'count') },
    plays: () => [['board', 2.5, async S => { if (!await S.go(X - 3.4 + rnd(-.9, .9), -.95, { yaw: PI })) return; await S.do('think', 1500); await S.do('point', 1200); }], ['read', 3, async S => { if (!await S.go(X + 5.75 + rnd(-.35, .35), .45 + rnd(-.2, .2), { yaw: rnd(-.5, .5) })) return; await S.do('think', 1600); await S.do('curl', 1000); await S.do('sway', 1500); }], ['make', 2.5, async S => { if (!await S.go(X + 4.55 + rnd(-.25, .25), -.42, { yaw: PI })) return; await S.do('reach', 900); await S.do('giggle', 1000); }], ['sit', 2, async S => { const e = D.R.items.find(q => q.f.id === 'beanbag'); if (e) await KIDS().sit(S, e); }]],
    tick: (dt, t) => { const R = D.R, c = R.clock; c[0].rotation.z = -t * .02; c[1].rotation.z = -t * .24; const s = R.fix.count.stand; s.w = damp(s.w || 0, 0, 4, dt); s.rotation.z = .10 * s.w * sin(t * 22); s.scale.setScalar(1 + .10 * s.w); },
  });
  G.school = D;

  /* ---------- what comes first? ---------- */
  const SEQ = [{ q: ['🧼', '💦', '🙌'] }, { q: ['🪥', '💧', '😁'], two: ['🪥', '😁'] }, { q: ['🛁', '🪥', '📖', '😴'] }, { q: ['☀️', '🥣', '🪥', '👗'] }, { q: ['🧼', '🔪', '🍳', '😋'] }, { q: ['🚽', '💧', '🧼'] }, { q: ['🌱', '💧', '🌷'], two: ['🌱', '🌷'] }, { q: ['🩱', '🧴', '🏊'], two: ['🩱', '🏊'] }, { q: ['🧦', '👟', '🚪'] }, { q: ['🛒', '💰', '🏠'], two: ['🛒', '🏠'] }, { q: ['🧸', '📦', '✨'] }, { q: ['🥚', '🥣', '🔥', '🍪'], two: ['🥣', '🍪'] }];
  async function order(P) {
    const bx = D.px('board'), bz = D.pz('board') + .078, by = 1.60, L = G.level(P.key()), T = D.who('teacher'), R = 3; T.see = () => V(bx, by, bz); await P.go([[bx - 2.0, -.95]], .6); girl.turn = .6;
    const picks = shuffle(SEQ).slice(0, R).map(s => { const n = Math.min(s.q.length, 2 + L); return n === 2 && s.two ? s.two : s.q.slice(0, n); }); P.pics = picks.map(q => q[q.length - 1]); P.dots(R, 0);
    for (let r = 0; r < R; r++) {
      const q = picks[r], N = q.length, gap = .46, x0 = bx - (N - 1) * gap / 2, slot = i => V(x0 + i * gap, by, bz); await P.look(V(bx, by - .12, bz), N * gap + .34, 1.10, { el: .03, t: r ? .35 : .55 });
      const frames = q.map((_, i) => { const f = frameM(i + 1); P.add(f, slot(i).add(V(0, 0, -.014)), 1); return f; }); let now = 0; P.every = (dt, t) => frames.forEach((f, i) => { if (t > .4) f.scale.setScalar(i === now ? 1 + .045 * sin(t * 6) : 1); });
      let ord = shuffle(q.map((_, i) => i)); if (ord.every((k, i) => k === i)) ord.reverse(); const cards = ord.map(k => ({ k, t: P.tool(cardM(q[k]), { s: 1, grip: null }) })); await P.wait(.35);
      for (let i = 0; i < N; i++) { now = i; for (let tries = 0; ; tries++) { const rest = cards.filter(c => !c.done), right = rest.find(c => c.k === i), t = await P.use({ kind: 'place', tool: [right.t, ...rest.filter(c => c !== right).map(c => c.t)], at: slot(i), r: .22, instant: 1, miss: tries ? 1 : 0 }); P.held = null;
        if (t === right.t) { right.done = 1; Snd.pop(); right.ob = await P.put(t, slot(i), { s: 1, h: .05 }); Snd.tone(NOTE[i], .22, 'sine', .08); G.burst(slot(i), 6, .6, .1); break; }
        P.ns--; if (!tries) P.nh = (P.nh || 0) + 1; t.st = 'tray'; t.wob = 1; Snd.boing(); } } // not yet: the card goes back and waits its turn
      now = -1; await P.wait(.25); for (let i = 0; i < N; i++) { const ob = cards.find(c => c.k === i).ob, y = ob.position.y; Snd.tone(NOTE[i], .2, 'sine', .08); await P.tween(.28, k => { ob.position.y = y + .05 * sin(k * PI); ob.scale.setScalar(1 + .12 * sin(k * PI)); }); } // read back in order
      Snd.good(); D.cheer('teacher'); G.burst(V(bx, by + .1, bz + .1), 12, 1, .3); P.dots(R, r + 1); await P.wait(.75); cards.forEach(c => P.fadeOut(c.ob)); frames.forEach(f => P.fadeOut(f)); P.every = null; await P.wait(.38);
    }
    await P.yay();
  }

  /* ---------- how many? ---------- */
  async function count(P) {
    const F = D.R.fix.count, tx = D.px('count'), tz = D.pz('count'), L = G.level(P.key()), T = D.who('teacher'), R = 3, Ns = shuffle([[1, 2, 3], [2, 3, 4, 5], [4, 5, 6, 7, 8, 9, 10]][L]).slice(0, R), f0 = Math.floor(Math.random() * FRUIT.length); T.see = () => V(tx, TOP, tz);
    await P.go([[tx + .30, tz - .70]], 0); girl.turn = 0; P.pics = Ns.map(String); P.dots(R, 0); const say = (n, p) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), new THREE.MeshBasicMaterial({ map: sayTex(n), transparent: true, depthTest: false })); o.renderOrder = 20; P.add(o, p.clone().add(V(0, .135, .05)), 1); const y = o.position.y; P.tween(.85, k => { o.position.y = y + .04 * k; }).then(() => P.fadeOut(o, .18)).catch(() => 0); };
    for (let r = 0; r < R; r++) {
      const N = Ns[r], rows = N > 5 ? 2 : 1, cap = rows * 5, kind = FRUIT[(f0 + r) % FRUIT.length], bx = tx, bzz = tz + .15, cell = i => V(bx + ((i % 5) - 2) * CW, TOP + .041, bzz + (rows === 2 ? (i < 5 ? -CD : CD) : 0)), lidAt = V(bx, TOP + .004, bzz);
      await P.look(V(tx, TOP + .15, tz + .02), 1.10, rows === 2 ? 1.02 : .94, { el: .50, t: r ? .3 : .55 });
      const m = F.card.material; if (m.map) m.map.dispose(); m.map = numTex(N, L < 2); m.needsUpdate = true; F.stand.visible = true; F.stand.w = 1; Snd.tone(784, .16, 'sine', .07); Snd.tone(1047, .22, 'sine', .07, .14);
      const bx0 = lunchM(rows); P.add(bx0, V(bx, TOP, bzz), 1); await P.wait(.4); const lid = P.tool(lidM(rows), { s: 1, grip: null }), obs = []; let n = 0, fr = null, help = 0, wrong = 0;
      for (;;) {
        if (!fr && n < cap) { const o = fruitM(kind); fr = P.tool(o, { s: o.fs, grip: null }); fr.fs = o.fs; } const first = n < N && fr ? fr : lid, t = await P.use({ kind: 'place', tool: [first, ...[fr, lid].filter(q => q && q !== first)], at: () => ((P.held || first) === lid ? lidAt : cell(Math.min(n, cap - 1))), r: .25, instant: 1, ghost: false, miss: help }); P.held = null; help = 0;
        if (t === fr) { const s = fr.fs; fr = null; Snd.pop(); obs.push(await P.put(t, cell(n), { s, h: .07 })); n++; Snd.tone(NOTE[n - 1], .22, 'sine', .09); say(n, cell(n - 1)); continue; }
        if (n === N) { Snd.pop(); P.lidOb = await P.put(t, lidAt, { s: 1, h: .12 }); Snd.thud(.7); break; }
        // not the right number yet: the lid waits, the number card says so, and anything too many comes back out, counted down
        P.ns--; if (!wrong++) P.nh = (P.nh || 0) + 1; t.st = 'tray'; t.wob = 1; F.stand.w = 1; Snd.boing(); help = 1;
        while (n > N) { const ob = obs.pop(), y = ob.position.y; n--; Snd.tone(NOTE[n], .16, 'sine', .07); await P.tween(.28, k => { ob.position.y = y + .16 * sin(k * PI * .5); }); P.fadeOut(ob, .18); say(n, cell(Math.max(0, n - 1))); await P.wait(.3); }
      }
      if (fr) P.finish(fr); Snd.good(); D.cheer('teacher'); G.burst(lidAt.clone().add(V(0, .15, 0)), 12, 1, .25); P.dots(R, r + 1); await P.wait(.8); obs.forEach(o => P.fadeOut(o, .2)); P.fadeOut(P.lidOb); P.fadeOut(bx0); await P.wait(.4);
    }
    F.stand.visible = false; await P.yay();
  }
  A.lesson = { off: P => { const t = D.who('teacher'); if (t) t.see = null; if (D.R) D.R.fix.count.stand.visible = false; void P; }, run: (P, what) => what === 'count' ? count(P) : order(P) };
})();
