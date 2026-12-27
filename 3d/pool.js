/* Twirl Town 3D - the swimming pool: an open-air pool with a changing cabin, a shower to rinse under first,
   a springboard, a water slide, rings to dive for by colour, rubber ducks to round up and count,
   a towel bench and a lifeguard who watches the water. Nobody goes in without a swimsuit and a rinse. */
'use strict';
(function () {
  const G = window.G3, K = window.K3, A = G.ACT, { clamp, lerp, smooth, damp, rnd, pick, ball, tube, box, cyl, lathe, flat, ring, mat, mk } = K, V = G.V, Snd = G.Snd, girl = G.girl, HO = K.HOUSE, KIDS = () => G.kids, save = G.save;
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, W = '#ffffff', GOLD = '#ffcf4a', PINK = '#ff8fc7', HOT = '#ff4fa3', SKY = '#7cc8ff', MINT = '#7de3c4', WOOD = '#e8b98a', SV = '#dfe6f2', X0 = { shadow: false };
  const X = 530, WY = -.12, FL = -1.25, BX0 = -4.6, BX1 = 6.4, BZ0 = -6.9, BZ1 = -2.3, BCX = (BX0 + BX1) / 2, BCZ = (BZ0 + BZ1) / 2, BY = .52;
  const AT = { car: [-8.7, -1.25], cabin: [-6.55, -1.62], shower: [-4.35, -1.72], rings: [-.55, -1.80], ducks: [1.75, -1.80], towels: [8.05, -1.78], board: [6.95, -4.6], slide: [-2.6, -8.0], guard: [4.7, -7.95] };
  const S = { suit: null, rinsed: 0, wet: 0, want: null, per: {} };
  const tl = () => { const { W: w, H: h } = G.size(); return h > w * 1.1; };
  let D = null, water = null;

  /* ---------- a number that pops up when something is counted (the park uses it too) ---------- */
  const NT = {}, numTex = n => NT[n] || (NT[n] = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.font = '900 104px ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 16; q.strokeStyle = W; q.strokeText(n, 64, 68); q.fillStyle = HOT; q.fillText(n, 64, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })());
  const NOTE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];
  G.sayNum = (P, n, p, s = .46) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: numTex(n), transparent: true, depthTest: false })); o.renderOrder = 20; o.quaternion.copy(G.cam.quaternion); P.add(o, p.clone(), 1); const y = o.position.y; Snd.tone(NOTE[(n - 1) % 10], .22, 'sine', .09); P.tween(.9, k => { o.position.y = y + s * .5 * k; }).then(() => P.fadeOut(o, .2)).catch(() => 0); };

  /* ---------- models ---------- */
  const duckM = () => { const d = K.duck((fn, a, b) => mk(fn, a || W, b || W)), g = new THREE.Group(); g.add(d); return g; };
  const RINGC = [['#ff4d6d', '🔴'], ['#ffcf2a', '🟡'], ['#3fc46a', '🟢'], ['#3f8fff', '🔵']];
  const hoopM = c => mk(a => a(ring(.17, .05, { n: 10, m: 26 }), c));

  function build(R, g, fix) {
    const M = new K.Mesher(), put = (p, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, line = 1) => M.add(p, c, { m: mat(x, y, z, rx, ry, rz), line });
    /* the ground: grass, a warm tiled deck in four slabs around the basin, and the basin itself */
    const Sg = new K.Mesher(), flr = (p, c, x, y, z) => Sg.add(p, c, { m: mat(x, y, z), line: 0 });
    [[-29, -4, 31, 40], [29, -4, 31, 40], [0, -19.5, 27.2, 9]].forEach(([x, z, w, d]) => flr(box(w, .1, d, .01), '#9bdc7c', x, -.09, z));
    flr(box(27, 1.5, 9.3, .03), '#ffeed6', 0, -.75, BZ1 + 4.65); flr(box(27, 1.5, 4.4, .03), '#ffeed6', 0, -.75, BZ0 - 2.2);
    flr(box(13.5 + BX0, 1.5, BZ1 - BZ0, .03), '#ffeed6', (-13.5 + BX0) / 2, -.75, BCZ); flr(box(13.5 - BX1, 1.5, BZ1 - BZ0, .03), '#ffeed6', (13.5 + BX1) / 2, -.75, BCZ);
    flr(box(BX1 - BX0, .1, BZ1 - BZ0, .01), '#a8e8fb', BCX, FL - .05, BCZ); [-5.4, -3.8].forEach(z => flr(box(BX1 - BX0 - 1.6, .012, .14, .004), '#4fb3e8', BCX, FL + .008, z));
    flr(box(BX1 - BX0, 1.3, .04, .01), '#c9efff', BCX, -.62, BZ0 + .02); [BX0 + .02, BX1 - .02].forEach(x => flr(box(.04, 1.3, BZ1 - BZ0, .01), '#c9efff', x, -.62, BCZ));
    // the rim: white stones with a blue line
    [[BCX, BZ1 + .17, BX1 - BX0 + .68, .34], [BCX, BZ0 - .17, BX1 - BX0 + .68, .34], [BX0 - .17, BCZ, .34, BZ1 - BZ0], [BX1 + .17, BCZ, .34, BZ1 - BZ0]].forEach(([x, z, w, d]) => { flr(box(w, .05, d, .02), W, x, .012, z); flr(box(Math.max(.08, w - .26), .012, Math.max(.08, d - .26), .004), SKY, x, .04, z); });
    // the deck tiles, a little darker every other one
    for (let i = -13; i < 13; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) flr(box(.96, .012, .96, .004), '#ffe6c4', i + .5, .002, BZ1 + .9 + j * 1.0);
    const ground = K.model(Sg, { ink: false }); ground.children.forEach(m => { m.castShadow = false; }); g.add(ground);
    /* hedges, trees and flags behind the pool */
    for (let i = 0; i < 15; i++) put(ball(1.15, .85 + .12 * (i % 3), .7, 14), i % 2 ? '#6cc46a' : '#7bd07a', -12.6 + i * 1.8, .25, BZ0 - 4.5, 0, 0, 0, 0);
    [[-11.5, -10.6, 1.25], [-4.5, -11.4, 1.0], [2.5, -11.0, 1.2], [10.5, -10.4, 1.1], [-13.4, -5.0, 1.1], [13.6, -5.6, 1.2]].forEach(([x, z, s]) => { put(tube([[0, 0, 0], [0, 1.5 * s, 0]], .16 * s, { n: 9, m: 2 }), '#c98f5e', x, 0, z); put(ball(1.15 * s, 1.05 * s, 1.0 * s, 16), '#5fbf6c', x, 2.2 * s, z); put(ball(.72 * s, .66 * s, .66 * s, 14), '#7bd68c', x + .6 * s, 2.85 * s, z + .2); });
    { const pts = Array.from({ length: 13 }, (_, i) => [-9.6 + i * 1.6, 2.72 - .34 * sin(i / 12 * PI), BZ0 - 3.4]); put(tube(pts, .012, { n: 5, m: 26 }), W, 0, 0, 0, 0, 0, 0, 0); [-9.6, 9.6].forEach(x => put(tube([[0, 0, 0], [0, 2.75, 0]], .05, { n: 8, m: 2 }), W, x, 0, BZ0 - 3.4)); const C = [PINK, GOLD, SKY, MINT, '#c9a7ff']; for (let i = 0; i < 24; i++) { const x = -9.2 + i * .8, y = 2.72 - .34 * sin((x + 9.6) / 19.2 * PI); put(box(.24, .24, .012, .01), C[i % 5], x, y - .17, BZ0 - 3.4, 0, 0, PI / 4, 0); } }
    // sun loungers and a parasol
    { const u = K.furnish('umbrella', 1); u.position.set(10.75, 0, -1.55); g.add(u); [[10.1, -.95, .35], [11.5, -1.0, -.3]].forEach(([x, z, r], i) => { const d = K.furnish('deckchair', i); d.position.set(x, 0, z); d.rotation.y = r; g.add(d); }); }
    g.add(K.model(M));
    // the sky
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(260, 90), new THREE.ShaderMaterial({ depthWrite: false, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ float h = clamp((p.y + 5.) / 34., 0., 1.); vec3 c = mix(vec3(.90, .97, 1.), vec3(.47, .78, 1.), pow(h, .7)); float d = length(p.xy - vec2(-18., 20.)); c = mix(c, vec3(1., .97, .78), (1. - smoothstep(3., 9., d)) * .6); c = mix(c, vec3(1., .88, .38), 1. - smoothstep(2.9, 3.05, d)); gl_FragColor = vec4(c, 1.); }' })); sky.position.set(0, 4, -62); sky.renderOrder = -5; g.add(sky);
    R.clouds = [[-24, 14, 1], [4, 19, .8], [26, 12, .9], [-8, 10, .6]].map(([x, y, s]) => { const c = new THREE.Mesh(mk(a => [[0, 0, 0, 2.4], [-2.4, -.4, .1, 1.7], [2.5, -.3, .1, 1.9], [.8, .7, .1, 1.9]].forEach(([x, y, z, r]) => a(ball(r, r * .72, .5, 18), W, x, y, z, 0, 0, 0, 0)), W, W, { ink: false, shadow: false }).children[0].geometry, new THREE.MeshBasicMaterial({ color: '#ffffff' })); c.position.set(x, y, -58); c.scale.setScalar(s); g.add(c); return c; });
    /* the water */
    water = R.water = K.water((BX1 - BX0) / 2, (BZ1 - BZ0) / 2, '#4fc9f2'); water.w.sq.value = 1; water.w.a.value = .5; water.position.set(BCX, WY, BCZ); water.renderOrder = 2; g.add(water);
    R.pool = { x: X + BCX, z: BCZ, rx: (BX1 - BX0) / 2, rz: (BZ1 - BZ0) / 2, sq: 1, y: () => WY, water, deep: 1, swim: 1 };
    /* ---------- things to use ---------- */
    { const c = fix('car', K.furnish('pinkcar', 0)); c.rotation.y = .5; c.scale.setScalar(1.15); }
    { const h = new THREE.Group(); h.add(mk(a => { for (let i = 0; i < 9; i++) a(box(.178, 1.86, .06, .015), i % 2 ? W : MINT, -.72 + i * .18, .98, -.52, 0, 0, 0, .6); [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) a(box(.06, 1.86, .178, .015), i % 2 ? W : MINT, s * .80, .98, -.43 + i * .18, 0, 0, 0, .6); a(box(.10, 1.95, .10, .02), W, s * .82, .98, .40); a(box(1.10, .08, 1.24, .03), HOT, s * .46, 2.12, -.07, 0, 0, -s * .62); }); a(box(1.70, .08, 1.05, .02), WOOD, 0, .04, -.07); a(box(1.70, .12, .08, .02), W, 0, 1.92, .40); a(cyl(.20, .20, .03, .01, 24), W, 0, 2.05, .44, PI / 2); })); const sg = K.garment('swim_classic_1'); sg.scale.set(.30, .30, .20); sg.position.set(0, 1.76, .47); h.add(sg); fix('cabin', h); }
    { const h = new THREE.Group(); h.add(mk(a => { a(cyl(.36, .40, .05, .015, 24), '#d7f3ff', 0, .025, .12); a(tube([[0, 0, -.16], [0, 2.02, -.16], [0, 2.16, -.08], [0, 2.16, .06]], .034, { n: 9, m: 14 }), SV); a(cyl(.16, .05, .08, .01, 20), SV, 0, 2.10, .12); a(tube([[0, 2.02, -.16], [.24, 2.02, -.10]], .014, { n: 6, m: 2 }), SV); })); const ch = h.chain = mk(a => { a(tube([[0, 0, 0], [0, -.52, 0]], .008, { n: 5, m: 2 }), SV, 0, 0, 0, 0, 0, 0, 0); a(ball(.045), HOT, 0, -.56, 0); }); ch.position.set(.24, 2.02, -.10); h.add(ch); h.rose = V(0, 2.06, .12); fix('shower', h); }
    { const h = new THREE.Group(); h.add(mk(a => { a(cyl(.24, .27, .05, .015, 22), WOOD, 0, .025, 0); a(tube([[0, 0, 0], [0, .62, 0]], .035, { n: 8, m: 2 }), WOOD); a(ball(.05), WOOD, 0, .64, 0); })); h.pegs = [0, 1, 2].map(i => { const o = hoopM(RINGC[i][0]); o.position.set(0, .10 + i * .10, 0); h.add(o); return o; }); fix('rings', h); }
    { const h = new THREE.Group(); h.add(mk(a => { a(lathe([[.001, 0], [.20, 0], [.30, .30], [.325, .30], [.325, .335], [.29, .335], [.19, .03], [.001, .03]], 24), '#ffd98a'); [.10, .20].forEach(y => a(ring(.235 + y * .3, .012, { n: 5, m: 22 }), WOOD, 0, y, 0, 0, 0, 0, 0)); })); [[-.09, .30, .05, .4], [.10, .31, -.02, -1.2], [0, .37, .0, 2.4]].forEach(([x, y, z, r]) => { const d = duckM(); d.position.set(x, y, z); d.rotation.y = r; d.scale.setScalar(.95); h.add(d); }); fix('ducks', h); }
    { const h = new THREE.Group(); h.add(mk(a => { a(box(1.20, .07, .44, .025), WOOD, 0, .44, 0); [-1, 1].forEach(s => { a(box(.07, .42, .40, .02), W, s * .50, .21, 0); }); [[-.30, PINK], [.02, SKY], [.34, '#ffe58a']].forEach(([x, c], i) => { a(box(.27, .07, .36, .03), c, x, .515, 0); a(box(.27, .07, .36, .03), W, x, .585, 0); if (i < 2) a(box(.27, .07, .36, .03), c, x, .655, 0); }); })); fix('towels', h); }
    /* the springboard: a block on the deck and a plank that bends */
    { const h = new THREE.Group(); h.add(mk(a => { a(box(1.15, BY - .06, .74, .04), W, .25, (BY - .06) / 2, 0); a(box(1.19, .06, .78, .02), SKY, .25, BY - .05, 0); [[.995, .33], [1.335, .16]].forEach(([x, y]) => a(box(.34, y, .62, .03), '#d7f3ff', x, y / 2, 0)); [-1, 1].forEach(s => a(tube([[.86, BY, s * .33], [.86, BY + .62, s * .33], [.30, BY + .62, s * .33], [.30, BY, s * .33]], .022, { n: 7, m: 14 }), SV)); })); const pl = h.pl = new THREE.Group(); pl.position.set(-.30, BY - .01, 0); pl.add(mk(a => { a(box(2.40, .06, .50, .025), SKY, -.55, 0, 0); [-1.62, -1.40, -1.18].forEach(x => a(box(.10, .012, .50, .004), W, x, .032, 0, 0, 0, 0, 0)); })); h.add(pl); h.bend = 0; h.bv = 0; fix('board', h); }
    /* the water slide, along the back of the pool */
    { const h = new THREE.Group(), PTS = [[.35, 1.74, .22], [1.05, 1.66, .45], [2.0, 1.12, .76], [3.0, .60, 1.08], [3.8, .38, 1.34], [4.35, .34, 1.52]], nx = -.312, nz = .95; h.add(mk(a => { [[-.42, -.34], [.42, -.34], [-.42, .34], [.42, .34]].forEach(([x, z]) => a(tube([[x, 0, z], [x, 1.70, z]], .05, { n: 8, m: 2 }), W)); a(box(1.02, .08, .86, .03), HOT, 0, 1.70, 0); [-1, 1].forEach(s => { a(tube([[-.42, 1.72, s * .40], [-.42, 2.36, s * .40], [.40, 2.36, s * .40], [.40, 1.72, s * .40]], .028, { n: 7, m: 12 }), GOLD); a(tube([[-.62, 0, s * .22], [-.50, 2.10, s * .22]], .032, { n: 7, m: 2 }), W); }); for (let i = 1; i < 8; i++) a(tube([[-.62 + i * .0145, i * .212, -.22], [-.62 + i * .0145, i * .212, .22]], .026, { n: 7, m: 2, up: [0, 1, 0] }), SKY); a(tube(PTS, () => [.34, .045], { n: 10, m: 40, up: [0, 1, 0] }), '#ff8fc7'); [-1, 1].forEach(s => a(tube(PTS.map(([x, y, z]) => [x + s * nx * .33, y + .10, z + s * nz * .33]), .05, { n: 8, m: 40 }), HOT)); [[2.0, .78], [3.4, 1.22]].forEach(([x, z], i) => a(tube([[x, 0, z], [x, [1.02, .42][i], z]], .05, { n: 8, m: 2 }), W)); })); h.curve = new THREE.CatmullRomCurve3(PTS.map(p => new THREE.Vector3(p[0], p[1] + .07, p[2]))); fix('slide', h); }
    /* the lifeguard's high chair */
    { const h = mk(a => { [[-.34, .28], [.34, .28], [-.34, -.28], [.34, -.28]].forEach(([x, z]) => a(tube([[x * 1.35, 0, z * 1.35], [x, 1.50, z]], .04, { n: 8, m: 2 }), W)); a(box(.84, .07, .70, .03), '#ff5f5f', 0, 1.52, 0); a(box(.84, .66, .07, .03), '#ff5f5f', 0, 1.88, -.33); [.38, .76, 1.14].forEach(y => a(tube([[-.42, y, .36], [.42, y, .36]], .024, { n: 7, m: 2, up: [0, 1, 0] }), W)); a(tube([[.46, 1.5, -.3], [.46, 3.05, -.3]], .022, { n: 7, m: 2 }), W); a(lathe([[.001, .30], [.95, 0], [.93, -.03], [.001, .26]], 12), W, .46, 3.0, -.3); a(flat('heart', .22, .02), HOT, 0, 1.92, -.285); }); fix('guard', h); }
    // the rubber ducks that live in the pool
    R.ducks = [[-2.6, -3.5], [.2, -5.6], [2.4, -3.3], [4.3, -5.9], [5.3, -4.0]].map(([x, z], i) => { const d = duckM(); d.scale.setScalar(1.25); d.position.set(x, WY, z); d.h = [x, z]; d.a = i * 1.7; d.on = 1; g.add(d); return d; });
    D.person({ skin: '#e2ad82', eyes: '#3d2617', hair: { style: 'ponytail', color: '#3d2a1c' }, makeup: { lashes: 'natural' } }, { top: 'top_tank_-2', bottom: 'bottom_shorts_-2' }, [AT.guard[0], AT.guard[1] + .04, 0], { s: 1.12, name: 'guard', y: 1.555 - .62 * 1.12, acts: ['wave'], far: 40 });
    const gb = D.who('guard').b, wh = mk(a => { a(ball(.022, .020, .020, 10), GOLD); a(box(.03, .014, .014, .004), GOLD, .024, .008, 0); }); wh.position.set(0, -.02, .15); gb.B.chest.add(wh); gb.poser = s => { s('legL', -1.45, 0, .10); s('legR', -1.45, 0, -.10); s('shinL', 1.3); s('shinR', 1.3); if (!gb.act) { s('armL', -.42, 0, .20); s('armR', -.42, 0, -.20); s('foreL', -.70, 0, -.3); s('foreR', -.70, 0, .3); } return { lift: 0, root: [0, 0, 0] }; };
    D.solid = [[-9.9, -7.5, -2.2, -.5, .2]];
  }

  /* ---------- who wears what ---------- */
  const worn = L => { const d = L && L.outfit && L.outfit.dress; return /^swim_/.test(d || '') ? d : null; };
  const wearOf = id => ({ outfit: typeof id === 'string' ? { dress: id } : Object.assign({}, id), hair: /long|wavy|mermaid|curlylong|lob|half/.test(G.L.hair.style) ? 'bun' : null });
  const kidsSwim = () => { if (S.kids) return; S.kids = 1; KIDS().list.forEach(k => k.wear('swim')); };
  { const so = G.swimOf, sw = G.swapped;
    G.swimOf = id => { if (G.place !== 'pool') return so(id); const s = (S.per[id] && S.per[id].suit) || (save.swim || {})[id] || K.PEOPLE[id].swim; return typeof s === 'string' ? { dress: s } : s; };
    G.swapped = (old, id) => { if (G.place !== 'pool') return sw(old, id); S.per[old] = { suit: S.suit, rinsed: S.rinsed, wet: S.wet }; const s = S.per[id] || {}; S.suit = s.suit || worn(G.lookOf(id)) || null; S.rinsed = s.rinsed || 0; S.wet = s.wet || 0; S.want = null; G.base = S.suit ? wearOf(S.suit) : null; girl.over = G.base; }; }
  // what comes first: a swimsuit, then a rinse under the shower. She says so, does it, and goes on with what was asked
  const need = async (P, id) => { const k = !S.suit ? 'poolsuit' : !S.rinsed ? 'rinse' : null; if (!k) return false; P.noStar = 1; S.want = id; P.next = () => G.start(k); P.say([k === 'poolsuit' ? '🩱' : '🚿'], 3); Snd.pop(); await P.wait(.5); return true; };
  const onward = P => { const w = S.want; if (!w) return false; if (!S.rinsed) { P.next = () => G.start('rinse'); return true; } S.want = null; P.next = () => G.start(w); return true; };

  /* ---------- the changing cabin ---------- */
  const SUITS = ['swim_classic_1', 'swim_halter_0', 'swim_ruffle_0', 'swim_tankini_2', 'swim_sporty_2', 'swim_swimdress_0'], TRUNKS = [-1, -3, -4, -5, -6, -7].map(i => ({ top: 'top_tank_' + i, bottom: 'bottom_shorts_' + i }));
  A.poolsuit = { off: () => { girl.over = G.base; }, run: async P => {
    P.noStar = 1; const x = D.px('cabin'), z = .15; await P.go([[x, z]], 0); girl.follow = .5; await P.look(V(x, .98, z + .2), 1.62, 2.05, { el: .06, tray: false, pad: 26, t: .45 });
    const all = G.who() === 'boy' ? TRUNKS : SUITS, rack = all.map((id, i) => { const g = new THREE.Group(), q = new THREE.Group(), m = new THREE.Group(); (typeof id === 'string' ? [id] : [id.top, id.bottom]).forEach(n => m.add(K.garment(n))); q.add(m); m.position.y = -1.0; g.add(q); g.q = q; g.w = rnd(-.3, .3); g.v = rnd(-2, 2); const c = i % 2 ? 1 : -1, r = Math.floor(i / 2); return P.add(g, V(x + c * (.46 + .03 * r), 1.50 - r * .50, z + .42 + r * .07), .60); });
    P.every = dt => rack.forEach(g => { g.v += (-g.w * 26 - g.v * 1.6) * dt; if (Math.random() < dt * .5) g.v += rnd(-1.6, 1.6); g.w += g.v * dt; g.q.rotation.z = g.w * .4; g.q.rotation.y = g.w; }); await P.wait(.3);
    const i = await P.tap(rack.map(g => ({ at: () => g.getWorldPosition(V()), r: .19 }))); rack.forEach(g => P.fadeOut(g, .2)); P.every = null; S.suit = all[i]; save.swim = Object.assign({}, save.swim, { [G.who()]: S.suit }); G.keep(); G.base = wearOf(S.suit); girl.over = G.base; girl.apply(); kidsSwim(); Snd.sparkle(); girl.do('twirl', 1300); G.burst(G.pal(), 18); await P.wait(S.want ? .8 : 1.3);
    if (!onward(P)) { girl.do('cheer', 700); await P.wait(.5); D.later(.9, () => { if (!G.busyAct() && D.on) D.hintAt('shower', 1.5); }); }
  } };

  /* ---------- a rinse under the shower before swimming: one pull on the chain ---------- */
  const drip = () => { if (Math.random() < .22) { const q = pick(['head', 'head', 'chest', 'foreL', 'foreR']); G.wet.drop(q === 'head' ? G.bone('head', rnd(-.3, .3), rnd(.1, .5), .30) : G.bone(q, 0, -.05, .07), V(), { on: 1, s: rnd(.010, .016), l: 1.5 }); } };
  A.rinse = { star: 1, off: P => { const h = D.R && D.R.fix.shower; if (h) h.chain.position.y = 2.02; }, run: async P => {
    if (!S.suit) { if (await need(P, S.want)) return; } const h = D.R.fix.shower, x = D.px('shower'), z = D.pz('shower') + .12, ch = h.chain; P.dots(2, 0);
    const lk = P.look(V(x, 1.18, z), 1.5, 2.6, { el: .10, tray: false }); lk.catch(() => 0); await P.go([[x, z]], 0); await lk;
    const knob = () => ch.localToWorld(V(0, -.56, 0)); P.hand.R = { at: knob, curl: .9, max: 1.7 }; await P.pull(knob, [0, -.24], { r: .32, any: 1, show: k => { ch.position.y = 2.02 - .10 * k; } }); P.hand.R = null; Snd.tone(520, .05, 'square', .03); P.dots(2, 1);
    let on = 1, amt = 0; const rose = h.localToWorld(h.rose.clone()); P.every = dt => { amt = damp(amt, on, 6, dt); ch.position.y = damp(ch.position.y, 2.02, 5, dt); if (amt > .1) { G.wet.spray(rose, V(0, -1, .02), 2.4, .04, Math.random() < amt * .9 ? 4 : 3, { r: .15, s: rnd(.011, .017), l: 1.9 }); if (Math.random() < .06) Snd.water(); } else drip(); };
    girl.poser = (s, F) => { F.shut = 1; F.happy = 1; F.smile = 1; F.open = .3; return {}; }; ['L', 'R'].forEach((q, i) => { const d = i ? -1 : 1; P.hand[q] = { at: () => G.bone('head', d * .39, .30 + sin(P.t * 7 + i * PI) * .05, .18), curl: .3, max: 1.8, elbow: [1, -.2, .1], dir: V(-d * .15, 1, 0), palm: V(-d, 0, 0) }; });
    await P.wait(1.0); girl.turn = PI; await P.wait(1.0); girl.turn = TAU; await P.wait(.9); girl.yaw -= TAU; girl.turn = 0; P.free(); on = 0; girl.poser = null; S.rinsed = 1; S.wet = 1; await P.wait(.5); P.dots(2, 2); P.every = null; Snd.sparkle(); G.burst(G.pal(), 14, 1.4);
    if (onward(P)) { await P.wait(.3); return; } await P.yay();
  } };

  /* ---------- in the water ---------- */
  const splash = (p, n = 14, sp = 1.5, r = .14) => { G.wet.splash(V(p.x, WY, p.z), n, sp, r, { l: .8, s: rnd(.014, .024) }); if (water) water.poke(V(p.x, WY, p.z), -Math.min(1, n / 18), .5 + r); }, slosh = (v = .16) => Snd.noise(.24, 900, v, .8, .7);
  // her middle is at c, she looks along yw, and leans tl forward (0: upright, 1.36: lying on the water)
  const lay = (c, yw, tl, k = .62) => { girl.pos.set(c.x - sin(yw) * sin(tl) * k, c.y - cos(tl) * k, c.z - cos(yw) * sin(tl) * k); girl.yaw = girl.turn = yw; girl.tilt = girl.tiltTo = tl; };
  const STROKE = st => (s, F) => { const q = (st.ph % TAU + TAU) % TAU, gl = smooth(0, 1.2, q) * (1 - smooth(1.9, 3.2, q)), pull = smooth(1.9, 3.4, q) * (1 - smooth(3.6, 4.6, q)), a = lerp(-1.75, -2.9, gl), o = .16 + .95 * pull; s('armL', a, 0, o); s('armR', a, 0, -o); s('foreL', -1.5 * (1 - gl) * (1 - pull * .5), 0, -.5 * (1 - gl) * (1 - pull)); s('foreR', -1.5 * (1 - gl) * (1 - pull * .5), 0, .5 * (1 - gl) * (1 - pull)); const f = smooth(3.6, 5.0, q) * (1 - smooth(5.1, 6.1, q)); s('legL', -.75 * f, 0, .10 + .45 * f); s('legR', -.75 * f, 0, -.10 - .45 * f); s('shinL', .12 + 1.4 * f); s('shinR', .12 + 1.4 * f); s('footL', .8); s('footR', .8); s('spine', -.10); F.smile = 1; F.open = .25 * pull; return { root: [0, 0, 0], k: 14, head: [-1.02 * smooth(.5, 1.3, st.tl), 0, 0] }; };
  const inB = c => { c.x = clamp(c.x, X + BX0 + .75, X + BX1 - .75); c.z = clamp(c.z, BZ0 + .6, BZ1 - .6); return c; };
  // a swimmer: st.step(dt, where to, how fast) moves her one frame
  const swimmer = (c, yw, tl = 1.36) => { const st = { c: c.clone(), yw, tl, v: 0, ph: 0, dy: 0 }; st.step = (dt, tg, vmax = 1.25, want = 1.36) => { const dx = tg ? tg.x - st.c.x : 0, dz = tg ? tg.z - st.c.z : 0, L = Math.hypot(dx, dz); st.v = damp(st.v, L > .14 ? Math.min(vmax, L * 1.5) : 0, 3, dt); if (L > .08) { let da = Math.atan2(dx, dz) - st.yw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; st.yw += da * (1 - Math.exp(-4.5 * dt)); } st.c.x += sin(st.yw) * st.v * dt; st.c.z += cos(st.yw) * st.v * dt; inB(st.c); const p0 = Math.floor(st.ph / TAU); st.ph += dt * (1.3 + 4.2 * st.v); if (Math.floor(st.ph / TAU) !== p0 && st.v > .2) { splash(V(st.c.x - sin(st.yw) * .7, 0, st.c.z - cos(st.yw) * .7), 6, 1.0, .10); slosh(.07); } if (st.v > .3 && Math.random() < dt * 8) G.wet.splash(V(st.c.x + sin(st.yw) * .5 + rnd(-.1, .1), WY, st.c.z + cos(st.yw) * .5), 2, .7, .05, { l: .6 }); st.tl = damp(st.tl, want, 4, dt); st.dy = damp(st.dy, 0, 3, dt); st.c.y = WY - .035 + .02 * sin(st.ph) + st.dy; lay(st.c, st.yw, st.tl); return L; }; st.pose = STROKE(st); return st; };
  // into the water from where she stands on the edge
  const jumpIn = async (P, x) => { await P.go([[x, -1.78]], PI); const a = girl.pos.clone(), to = V(x, WY - .55, BZ1 - .95); girl.do('leap', 800, { pre: .16, air: .5 }); await P.wait(.16); Snd.boing(1.2); await P.tween(.5, k => { girl.pos.lerpVectors(a, to, k); girl.pos.y = lerp(a.y, to.y, k) + 4 * k * (1 - k) * .45; }, 0); splash(to, 24, 2.0, .26); slosh(.2); Snd.water(); const st = swimmer(V(to.x, WY, to.z - .3), PI, .2); st.dy = -.25; girl.poser = st.pose; S.wet = 1; return st; };
  // she swims to the near edge, climbs out and drips
  const getOut = async (P, st, x = st.c.x) => { const tg = inB(V(x, 0, BZ1 - .6)); let L = 9; P.every = dt => { L = st.step(dt, tg, 1.3); }; for (let i = 0; i < 160 && L > .2; i++) await P.wait(.05); P.every = null; const a = girl.pos.clone(), to = V(tg.x, 0, BZ1 + .52); girl.poser = null; girl.tiltTo = 0; girl.turn = 0; splash(tg, 12, 1.3, .16); slosh(.12); await P.tween(.62, k => { girl.pos.lerpVectors(a, to, smooth(0, 1, k)); girl.pos.y = lerp(a.y, to.y, smooth(0, .8, k)) + .16 * sin(k * PI); girl.tilt = lerp(girl.tilt, 0, k); }, 0); girl.tilt = 0; for (let i = 0; i < 22; i++) G.wet.drop(girl.pos.clone().add(V(rnd(-.2, .2), rnd(.3, 1.2), rnd(-.1, .2))), V(rnd(-.9, .9), rnd(.2, 1), rnd(-.3, .9)), { l: .6 }); P.out = 1; S.wet = 1; S.swims = (S.swims || 0) + 1; };
  // leaving in the middle: she is back on the deck at once
  const off = P => { girl.poser = null; girl.tilt = girl.tiltTo = 0; G.wet.floor = 0; const R = D.R; if (R) { R.fix.board.bend = 0; R.ducks.forEach(d => { d.on = 1; d.visible = true; }); R.fix.rings.pegs.forEach(o => { o.visible = true; }); } G.friendsFree(); if (!P.out) { const x = clamp(girl.pos.x, D.lo + .6, D.hi - .6); girl.pos.set(x, 0, -1.3); girl.yaw = girl.turn = 0; girl.goal = null; G.cut(x); } P.moved = 1; };
  const watch = P => { const g = D.who('guard'); if (g) g.see = () => girl.headPos(); void P; }, friendsWatch = P => G.withFriends(P, [[clamp(girl.pos.x, X - 3.5, X + 5) - 1.1, -1.62], [clamp(girl.pos.x, X - 3.5, X + 5) + 1.1, -1.62]], (k, i, S2) => { k.see = () => girl.headPos(); S2.b.turn = PI; });
  const cheerAll = () => { D.cheer('guard'); KIDS().list.forEach(k => { if (!k.b.act) k.b.do(pick(['cheer', 'jump', 'giggle']), 1100); }); };

  /* ---------- the springboard: pull the end of the board down and let go. Three jumps, each a different one ---------- */
  A.dive = { off, run: async P => {
    if (await need(P, 'dive')) return; const h = D.R.fix.board, bx = D.px('board'), z = D.pz('board'), tipX = bx - .30 - 1.62, yOn = x => BY + .03 - sin(h.bend) * Math.max(0, bx - .30 - x); watch(P);
    const lk = P.look(V(bx - 1.35, .8, z), tl() ? 4.4 : 5.4, tl() ? 4.6 : 3.3, { el: tl() ? .5 : .16, tray: false }); lk.catch(() => 0); await P.go([[bx + 1.9, -1.1]], 0); await P.go([[bx + 1.8, z]], -PI / 2); await lk;
    for (let i = 0; i < 3; i++) {
      P.dots(3, i); { const a = girl.pos.clone(), to = V(bx + .25, BY + .03, z); girl.turn = -PI / 2; girl.do('leap', 760, { pre: .16, air: .42 }); await P.wait(.16); await P.tween(.42, k => { girl.pos.lerpVectors(a, to, k); girl.pos.y = lerp(a.y, to.y, k) + 4 * k * (1 - k) * .22; }, 0); }
      // she walks to the end, and the board dips under her
      let walk = 1; girl.goal = { x: tipX + .12, z, path: [[tipX + .12, z]], i: 0, v: 1.0, yaw: -PI / 2, done: () => { walk = 0; }, t: 0 }; P.every = dt => { const w = clamp((bx + .2 - girl.pos.x) / 1.9, 0, 1); h.bend = damp(h.bend, .035 * w, 8, dt); girl.pos.y = yOn(girl.pos.x); }; while (walk && girl.goal) await P.wait(.05);
      let pull = 0, sq = 0; girl.poser = (s, F) => { s('legL', -.9 * sq, 0, .05); s('legR', -.9 * sq, 0, -.05); s('shinL', 1.5 * sq); s('shinR', 1.5 * sq); s('armL', .5 * sq, 0, .25); s('armR', .5 * sq, 0, -.25); F.smile = 1; F.open = .3 * sq; F.wide = .6; return { lift: -.16 * sq, k: 16 }; }; P.every = dt => { sq = damp(sq, pull, 14, dt); h.bend = damp(h.bend, .035 + .15 * pull, 20, dt); girl.pos.y = yOn(girl.pos.x); };
      const tip = () => V(tipX, yOn(tipX) + .02, z + .25); await P.pull(tip, [0, -.42], { r: .55, any: 1, show: k => { pull = k; if (Math.random() < .08) Snd.creak(); } });
      // off she goes: straight as a pencil, curled up like a ball, or head first
      const a = V(girl.pos.x, girl.pos.y + .62, z), e = V(tipX - 1.35, WY, z), up = .95 + .45 * pull, c = V(); let tl = 0, air = 1; h.bv = -5.5; pull = 0; Snd.boing(.8); Snd.whoosh();
      girl.poser = (s, F) => { if (i === 1) { const k = smooth(.1, .4, air) * (1 - smooth(.92, 1, air)); s('legL', -2.0 * k, 0, .08); s('legR', -2.0 * k, 0, -.08); s('shinL', 2.2 * k); s('shinR', 2.2 * k); s('armL', -1.0 * k, 0, -.25 * k); s('armR', -1.0 * k, 0, .25 * k); s('foreL', -1.3 * k); s('foreR', -1.3 * k); s('spine', .35 * k); } else { s('armL', -3.0, 0, .10); s('armR', -3.0, 0, -.10); s('footL', .8); s('footR', .8); } F.smile = 1; F.open = .7; F.wide = 1; F.brow = .9; return { root: [0, 0, 0], k: 18 }; };
      P.every = dt => { h.bv += (-h.bend * 190 - h.bv * 5) * dt; h.bend += h.bv * dt; }; await P.tween(.95, k => { air = k; c.lerpVectors(a, e, k); c.y = lerp(a.y, e.y, k) + 4 * k * (1 - k) * up; tl = i === 2 ? 2.85 * smooth(.12, .9, k) : i === 1 ? -.5 * sin(k * PI) : 0; lay(c, -PI / 2, tl); }, 0);
      splash(e, i === 1 ? 40 : 26, i === 1 ? 2.8 : 2.1, i === 1 ? .38 : .26); slosh(i === 1 ? .3 : .2); Snd.water(); G.sayNum(P, i + 1, V(e.x, .75, e.z + .3)); cheerAll();
      // under, up again, and round to the steps
      const down = V(e.x - .25, WY - .75, z); await P.tween(.34, k => { c.lerpVectors(e, down, k); lay(c, -PI / 2, tl); }, 0); const st = swimmer(c, -PI / 2, i === 2 ? PI * .75 : tl); st.dy = c.y - WY; girl.poser = st.pose; let L = 9; const tg = V(X + BX1 - .8, 0, z + 1.05); P.every = dt => { h.bv += (-h.bend * 190 - h.bv * 5) * dt; h.bend += h.bv * dt; L = st.step(dt, tg, 1.5); }; for (let n = 0; n < 160 && L > .22; n++) await P.wait(.05);
      P.every = dt => { h.bv += (-h.bend * 190 - h.bv * 5) * dt; h.bend += h.bv * dt; }; { const a2 = girl.pos.clone(), to = V(X + BX1 + .62, 0, z + 1.05); girl.poser = null; girl.tiltTo = 0; girl.turn = -PI / 2; splash(st.c, 10, 1.2, .14); await P.tween(.6, k => { girl.pos.lerpVectors(a2, to, smooth(0, 1, k)); girl.pos.y = lerp(a2.y, 0, smooth(0, .8, k)) + .16 * sin(k * PI); girl.tilt = lerp(girl.tilt, 0, k); }, 0); girl.tilt = 0; } for (let n = 0; n < 14; n++) G.wet.drop(girl.pos.clone().add(V(rnd(-.2, .2), rnd(.3, 1.2), rnd(-.1, .2))), V(rnd(-.9, .9), rnd(.2, 1), rnd(-.3, .9)), { l: .6 });
      if (i < 2) { await P.go([[bx + 1.8, z + .9]], 0); await P.go([[bx + 1.8, z]], -PI / 2); }
    }
    P.dots(3, 3); P.every = null; h.bend = 0; S.wet = 1; S.swims = (S.swims || 0) + 1; await P.go([[bx + 1.9, -1.1]], 0); P.out = 1; await P.yay();
  } };

  /* ---------- the water slide: up the ladder, sit down, one push, and down into the pool feet first ---------- */
  A.waterslide = { off, run: async P => {
    if (await need(P, 'waterslide')) return; const h = D.R.fix.slide, sx = D.px('slide'), sz = D.pz('slide'), cur = h.curve, at = t => cur.getPoint(clamp(t, 0, 1)).add(V(sx, 0, sz)); watch(P); P.dots(2, 0);
    let wet = 0; const lk = P.look(() => (wet ? V(girl.pos.x, .2, girl.pos.z - .6) : V(sx + 1.9, 1.0, sz + .6)), tl() ? 4.9 : 5.8, tl() ? 4.6 : 3.4, { el: tl() ? .5 : .16, tray: false }); lk.catch(() => 0); await P.go([[X + BX0 - .9, -1.4]], 0); await P.go([[X + BX0 - .9, sz + .2]], 0); await P.go([[sx - 1.05, sz]], PI / 2); await lk;
    // up the ladder, one rung after the other
    let cl = 0; girl.poser = (s, F) => { const q = sin(cl * 9); s('armL', -2.2 + .35 * q, 0, .12); s('armR', -2.2 - .35 * q, 0, -.12); s('foreL', -.5 - .3 * q); s('foreR', -.5 + .3 * q); s('legL', -.55 - .5 * q, 0, .04); s('legR', -.55 + .5 * q, 0, -.04); s('shinL', .7 + .6 * q); s('shinR', .7 - .6 * q); F.smile = 1; return { k: 16 }; };
    { const a = girl.pos.clone(), to = V(sx - .78, 1.50, sz); await P.tween(1.5, k => { cl = k * 1.5; girl.pos.lerpVectors(a, to, k); if (Math.floor(k * 7) !== Math.floor((k - .02) * 7)) Snd.step ? Snd.step() : Snd.tap(); }, 0); const top = V(sx - .12, 1.76, sz); girl.poser = null; await P.tween(.36, k => { girl.pos.lerpVectors(to, top, k); girl.pos.y = lerp(to.y, top.y, smooth(0, .7, k)) + .06 * sin(k * PI); }, 0); }
    // she sits at the top with her feet in the chute
    const yw = Math.atan2(.95, .312), SIT = (s, F) => { s('legL', -1.42, 0, .07); s('legR', -1.42, 0, -.07); s('shinL', .22); s('shinR', .22); s('armL', -.5 - 1.9 * go, 0, .45); s('armR', -.5 - 1.9 * go, 0, -.45); s('foreL', -.5 * (1 - go)); s('foreR', -.5 * (1 - go)); F.smile = 1; F.open = .2 + .6 * go; F.wide = go; F.brow = .8; return { lift: 0, root: [0, 0, 0], k: 14 }; }; let go = 0, t = 0; const seat = k => { const p = at(t), d = cur.getTangent(clamp(t, .001, 1)); lay(V(p.x, p.y + .06, p.z), Math.atan2(d.x, d.z), -.28 - .25 * clamp(-d.y, 0, 1), .53); void k; };
    { const a = girl.pos.clone(); girl.poser = SIT; girl.turn = yw; await P.tween(.45, k => { seat(); const b = girl.pos.clone(); girl.pos.lerpVectors(a, b, smooth(0, 1, k)); }, 0); } P.every = () => seat(); P.dots(2, 1);
    await P.pull(() => G.bone('chest', 0, 0, .2), [.5, -.16], { r: .5, any: 1, show: k => { t = .03 * k; } });
    Snd.whoosh(); let v = .25; P.every = dt => { const d = cur.getTangent(clamp(t, .001, 1)); v = Math.min(3.4, v + (1.2 + 9 * clamp(-d.y, 0, 1)) * dt); t += v * dt / 4.9; go = damp(go, 1, 6, dt); seat(); if (Math.random() < dt * 22) { const p = at(t - .03); G.wet.splash(V(p.x, p.y + .05, p.z), 1, .8, .05, { l: .5 }); } }; for (let n = 0; n < 120 && t < 1; n++) await P.wait(.03);
    // off the end, and in with a splash
    P.every = null; const a = V(girl.pos.x, girl.pos.y, girl.pos.z), d = cur.getTangent(1), e = at(1).add(V(d.x * .95, 0, d.z * .95)); e.y = WY - .6; Snd.whoosh(); await P.tween(.36, k => { girl.pos.lerpVectors(a, V(e.x, e.y, e.z), k); girl.pos.y = lerp(a.y, e.y, k * k) + .10 * sin(k * PI); girl.tilt = girl.tiltTo = lerp(girl.tilt, 0, k); }, 0); splash(e, 34, 2.5, .34); slosh(.28); Snd.water(); P.dots(2, 2); cheerAll(); Snd.giggle(); wet = 1;
    const st = swimmer(V(e.x, WY, e.z), yw, .1); st.dy = -.45; girl.poser = st.pose; await getOut(P, st, e.x); girl.do('cheer', 1000); await P.yay();
  } };

  /* ---------- rings on the bottom: she thinks of a colour, you swim her over that ring, and down she goes ---------- */
  const poolLook = P => { const { W: w, H: h } = G.size(), tall = h > w * 1.1; return P.look(() => V(clamp(girl.pos.x, X - 2.8, X + 4.6), -.1, tall ? -4.45 : -4.1), tall ? 4.4 : 5.6, tall ? 5.4 : 3.5, { el: tall ? .98 : .62, tray: false, t: .7 }); }, edgeHint = (a, e, q) => { const k = smooth(.15, .8, q), { W: w, H: h } = G.size(); return { x: clamp(lerp(a.x, e.x, k), 34, w - 34), y: clamp(lerp(a.y, e.y, k) + LIFT * .5, 70, h - 40) }; };
  const LIFT = 58, aimAt = (f, tg) => { const p = G.onY(f.x, f.y - LIFT, WY); if (p) { tg.set(p.x, 0, p.z); inB(tg); } };
  A.rings = { off, run: async P => {
    if (await need(P, 'rings')) return; const R = D.R, peg = R.fix.rings; watch(P); await P.look(() => V(girl.pos.x, .9, girl.pos.z), 2.4, 2.4, { el: .10, tray: false, t: .4 });
    // she throws the rings in: they sink to the bottom
    await P.go([[D.px('rings') + .55, -1.55]], PI); const spots = [[X - 1.6, -3.7], [X + 1.4, -5.0], [X + 4.2, -3.9]].sort(() => Math.random() - .5), rs = peg.pegs.map((o, i) => { o.visible = false; const m = hoopM(RINGC[i][0]); m.i = i; m.scale.setScalar(1.35); const p0 = peg.localToWorld(V(0, .3 + i * .1, 0)); P.add(m, p0, 1); const to = V(spots[i][0], FL + .06, spots[i][1]); P.tween(.9 + i * .12, k => { const u = smooth(0, .55, k), d = smooth(.5, 1, k); m.position.lerpVectors(p0, V(to.x, WY, to.z), u); m.position.y = lerp(p0.y, WY, u) + 4 * u * (1 - u) * .9 - (WY - to.y) * d; m.rotation.x = k * 5 * (1 - d); }, 0).then(() => { m.rotation.x = 0; }).catch(() => 0); P.wait(.5 + i * .12).then(() => splash(to, 8, 1.2, .12)).catch(() => 0); return m; }); girl.do('reach', 800); await P.wait(1.3);
    const lk = poolLook(P); lk.catch(() => 0); const st = await jumpIn(P, D.px('rings') + .55), tg = st.c.clone(); let hold = 0, busy = 0; friendsWatch(P); await lk;
    const order = [0, 1, 2].sort(() => Math.random() - .5);
    for (let n = 0; n < 3; n++) {
      const m = rs[order[n]]; P.dots(3, n); P.say([RINGC[m.i][1]], 30); Snd.pop(); hold = 0;
      P.every = dt => { if (busy) return; if (P.f && P.f.on) aimAt(P.f, tg); st.step(dt, tg, 1.35); const near = Math.hypot(st.c.x - m.position.x, st.c.z - m.position.z) < .55; hold = near ? hold + dt : 0; rs.forEach(q => { if (!q.back && Math.random() < dt * 2.2) G.emit('puff', V(q.position.x + rnd(-.12, .12), WY + .02, q.position.z + rnd(-.12, .12)), 1, { r: .02, sp: .12, up: .55, l: [.5, .8], s: [.03, .055], c: RINGC[q.i][0] }); }); };
      await P.use({ kind: 'free', at: () => V(m.position.x, WY, m.position.z), need: 1, r: .6, hint: q => edgeHint(G.scr(st.c), G.scr(V(m.position.x, WY, m.position.z)), q), move: f => { aimAt(f, tg); P.step.idle = 0; }, up: f => { if (f.moved < 12) { const p = G.onY(f.x, f.y, WY); if (p) inB(tg.set(p.x, 0, p.z)); } }, tick: () => { if (hold > .25) P.endStep(); }, robot: () => V(m.position.x, WY, m.position.z), robotL: LIFT });
      // head down, feet up: she fetches it from the bottom
      busy = 1; P.say([], 0); const c0 = st.c.clone(), bot = V(m.position.x, FL + .62, m.position.z); splash(c0, 12, 1.4, .16); slosh(.14); await P.tween(.7, k => { st.c.lerpVectors(c0, bot, smooth(0, 1, k)); st.tl = lerp(1.36, 2.7, smooth(0, .6, k)); st.ph += .12; lay(st.c, st.yw, st.tl); }, 0); P.hand.R = { at: () => m.position.clone(), curl: .9, max: 1.7, fast: 30 }; await P.wait(.22); Snd.pop(); const follow = () => m.position.copy(G.handAt('R', 0, -.06, .02)); P.hand.R = null;
      await P.tween(.75, k => { st.c.lerpVectors(bot, V(c0.x, WY - .03, c0.z), smooth(0, 1, k)); st.tl = lerp(2.7, 1.0, smooth(.1, 1, k)); st.ph += .12; lay(st.c, st.yw, st.tl); follow(); }, 0); st.dy = 0; splash(st.c, 16, 1.6, .2); slosh(.16); Snd.good(); cheerAll(); G.burst(V(st.c.x, .3, st.c.z), 10, 1.1, .2);
      // and it flies back to its peg
      { m.back = 1; const a = m.position.clone(), to = peg.localToWorld(V(0, .10 + n * .10, 0)); P.tween(.7, k => { m.scale.setScalar(lerp(1.35, 1, k)); }).catch(() => 0); P.tween(.7, k => { m.position.lerpVectors(a, to, k); m.position.y = lerp(a.y, to.y, k) + 4 * k * (1 - k) * 1.1; m.rotation.z = k * TAU; }, 0).then(() => { m.rotation.set(0, 0, 0); Snd.tap(); }).catch(() => 0); } tg.copy(st.c); busy = 0; await P.wait(.5);
    }
    P.dots(3, 3); P.say([], 0); await getOut(P, st); girl.do('cheer', 1000); await P.yay();
  } };

  /* ---------- the ducks have swum off: she rounds them up, one, two, three, four, five ---------- */
  A.ducks = { off, run: async P => {
    if (await need(P, 'ducks')) return; const R = D.R; watch(P); const lk = poolLook(P); lk.catch(() => 0); const st = await jumpIn(P, D.px('ducks') - .6), tg = st.c.clone(); friendsWatch(P); await lk;
    const left = R.ducks.slice(); let n = 0, got = null; const nearest = () => left.reduce((a, b) => !a || Math.hypot(b.position.x + X - st.c.x, b.position.z - st.c.z) < Math.hypot(a.position.x + X - st.c.x, a.position.z - st.c.z) ? b : a, null), wp = d => V(d.position.x + X, WY, d.position.z);
    P.every = dt => { if (P.f && P.f.on) aimAt(P.f, tg); st.step(dt, tg, 1.4); if (!got) got = left.find(d => Math.hypot(d.position.x + X - st.c.x - sin(st.yw) * .45, d.position.z - st.c.z - cos(st.yw) * .45) < .5) || null; };
    while (left.length) {
      P.dots(5, n); got = null; await P.use({ kind: 'free', at: () => wp(nearest()), need: 1, r: .6, hint: q => edgeHint(G.scr(st.c), G.scr(wp(nearest())), q), move: f => { aimAt(f, tg); P.step.idle = 0; }, up: f => { if (f.moved < 12) { const p = G.onY(f.x, f.y, WY); if (p) inB(tg.set(p.x, 0, p.z)); } }, tick: () => { if (got) P.endStep(); }, robot: () => wp(nearest()), robotL: LIFT });
      // it hops out on to the edge and waits in the row
      const d = got; left.splice(left.indexOf(d), 1); d.on = 0; n++; Snd.squeak(); G.sayNum(P, n, wp(d).add(V(0, .45, .2))); const a = d.position.clone(), to = V(D.at.ducks[0] - 1.3 + n * .42, .04, BZ1 + .17); P.tween(.6, k => { d.position.lerpVectors(a, to, k); d.position.y = lerp(a.y, to.y, k) + 4 * k * (1 - k) * .7; d.rotation.y = k * TAU; d.rotation.z = 0; }, 0).catch(() => 0); splash(wp(d), 8, 1.2, .1); await P.wait(.35);
    }
    P.dots(5, 5); Snd.good(); cheerAll(); await getOut(P, st); girl.do('cheer', 1000); await P.wait(.4);
    // back in they go
    R.ducks.forEach((d, i) => { const a = d.position.clone(), to = V(d.h[0], WY, d.h[1]); P.tween(.7 + i * .08, k => { d.position.lerpVectors(a, to, k); d.position.y = lerp(a.y, to.y, k) + 4 * k * (1 - k) * .8; }, 0).then(() => { d.on = 1; splash(V(to.x + X, 0, to.z), 6, 1, .1); }).catch(() => { d.on = 1; }); }); await P.wait(1.2); await P.yay();
  } };

  /* ---------- the towel bench: she dries herself before she goes ---------- */
  A.dryoff = { star: 1, off: P => { if (P.towel && !P.towel.gone) { G.scene.remove(P.towel); } }, run: async P => {
    const x = D.px('towels'), z = -.55; P.noBath = 1; await P.go([[x, z]], 0); if (!S.suit || !S.wet) { P.noStar = 1; girl.do('giggle', 900); Snd.giggle(); await P.wait(.9); return; }
    await P.look(() => V(girl.pos.x, 1.08, girl.pos.z), 1.0, 2.25, { el: .1, t: .4 }); await G.dryOff(P); S.wet = 0; S.swims = 0; if (S.leave) { S.leave = 0; P.next = () => D.toTown(); return; } await P.yay();
  } };

  /* ---------- the place ---------- */
  const start = k => () => { S.want = null; G.start(k); };
  D = G.addPlace('pool', { i: 14, X, w: 20, open: 1, town: 'pool', spawn: [-7.6, .25], door: 'car', doorZ: .35, kidsAt: [[-5.2, .9], [2.6, .8]], ahead: 1.2, views: [-6, 0, 6], at: AT, build,
    hint: () => (S.suit ? S.rinsed ? null : ['shower', 1.5] : ['cabin', 1.3]),
    wants: fx => { if (!S.suit) return fx('cabin', '🩱', 2.0); if (!S.rinsed) return fx('shower', '🚿', 2.2); if (S.swims >= 2 && S.wet) return fx('towels', '🧺', .9); const q = pick([['board', '🤸', 1.0], ['slide', '🛝', 2.3], ['rings', ['🔴', '🟡', '🟢'], .9], ['ducks', '🦆', .7]]); fx(...q); },
    fx: { cabin: start('poolsuit'), shower: start('rinse'), rings: start('rings'), ducks: start('ducks'), towels: start('dryoff'), board: start('dive'), slide: start('waterslide'),
      guard: () => { const c = D.who('guard'); Snd.noise(.34, 2600, .16, 3, 1.1); Snd.tone(2350, .34, 'sine', .07); c.b.do('wave', 1500); girl.turn = 0; D.later(.5, () => { if (!G.busyAct()) girl.do('wave', 1200); }); } },
    plays: () => [
      ['edge', 3, async S2 => { if (!await S2.go(X + rnd(-3.6, 5.4), -1.72, { yaw: PI, near: 1 })) return; await S2.do('point', 1400, { side: 1 }); await S2.do(pick(['jump', 'giggle', 'cheer']), 1000); }],
      ['dip', 3, async S2 => { if (!S.kids) return S2.do('think', 1400); const x = X + rnd(-3.4, 5.2); if (!await S2.go(x, -1.72, { yaw: PI, near: 1 })) return; const b = S2.b, a = b.pos.clone(), to = V(a.x, WY - .78, BZ1 - .85), back = async () => { const c = b.pos.clone(); b.poser = null; await S2.tween(.6, k => { b.pos.lerpVectors(c, a, k); b.pos.y = lerp(c.y, 0, smooth(0, .8, k)) + .15 * sin(k * PI); }, 0); b.pos.y = 0; }; b.do('leap', 800, { pre: .16, air: .5 }); await S2.wait(.16); S2.k.exit = back; await S2.tween(.5, k => { b.pos.lerpVectors(a, to, k); b.pos.y = lerp(a.y, to.y, k) + 4 * k * (1 - k) * .45; }, 0); if (D.on && Math.abs(b.pos.x - G.camAt) < 6) { splash(to, 20, 1.9, .24); slosh(.12); } let t = 0; b.poser = (s, F) => { t += .016; const q = sin(t * 5); s('armL', -.9, 0, .9 + .25 * q); s('armR', -.9, 0, -.9 - .25 * q); s('foreL', -.5); s('foreR', -.5); s('legL', -.3 * q, 0, .1); s('legR', .3 * q, 0, -.1); F.smile = 1; F.open = .4; return { root: [0, .035 * sin(t * 2.6), 0], k: 12 }; }; await S2.wait(rnd(2.4, 4)); await S2.do('wave', 1200, { side: 1 }); S2.k.exit = null; await back(); for (let i = 0; i < 8; i++) G.wet.drop(b.pos.clone().add(V(rnd(-.2, .2), rnd(.3, 1.1), rnd(-.1, .2))), V(rnd(-.6, .6), rnd(.2, .8), rnd(-.2, .6)), { l: .6 }); await S2.do('giggle', 1000); }],
      ['run', 2, async S2 => { await S2.go(X + rnd(-6, 6), rnd(.3, 1.3), { v: 1.6 }); await S2.do(pick(['cheer', 'twirl', 'wave']), 1100); }],
      ['jump', 1.2, async S2 => { for (let i = 0; i < 2; i++) await S2.do('jump', 860); await S2.do('giggle', 1100); }]],
    enter: fresh => { if (fresh) { S.per = {}; S.suit = worn(G.L); S.rinsed = 0; S.wet = 0; S.swims = 0; S.kids = 0; S.want = null; S.leave = 0; } G.base = S.suit ? wearOf(S.suit) : null; girl.over = G.base; girl.apply(); Snd.bird(); },
    leave: () => { KIDS().list.forEach(k => { k.exit = null; k.b.poser = null; k.b.pos.y = 0; }); S.want = null; },
    tick: (dt, t) => { const R = D.R; water.w.t.value = t; if (!G.wet.pools.includes(R.pool)) water.wave(dt); R.clouds.forEach((c, i) => { c.position.x += dt * (.25 + i * .06); if (c.position.x > 44) c.position.x = -44; });
      R.ducks.forEach(d => { if (!d.on) return; d.a += dt * .5; const x = d.h[0] + .35 * sin(d.a * .7), z = d.h[1] + .22 * cos(d.a * .9); d.position.set(x, WY + .012 * sin(t * 2.2 + d.a) + water.level(V(x + X, WY, z)), z); d.rotation.y = d.a * .35; d.rotation.z = .06 * sin(t * 1.7 + d.a); });
      const h = R.fix.board; h.pl.rotation.z = h.bend; const c = D.who('guard'), inW = /dive|waterslide|rings|ducks/.test(G.job() || ''); if (!inW) c.see = Math.abs(girl.pos.x - c.b.pos.x) < 5 ? null : V(c.b.pos.x + 2.5 * sin(t * .35), .6, 2); if (inW && !c.b.act && Math.random() < dt * .1) c.b.do(pick(['wave', 'cheer']), 1200); },
  });
  // the pool is used by the water while an activity runs, so that drops land in it
  { const s0 = G.start; G.start = (id, arg) => { const r = s0(id, arg); if (G.place === 'pool' && D.R && /dive|waterslide|rings|ducks|rinse/.test(id) && !G.wet.pools.includes(D.R.pool)) G.wet.pools.push(D.R.pool); return r; }; }
  // going home wet: she dries herself first, then goes
  { const tt = D.toTown; D.toTown = () => { if (S.suit && S.wet && !G.busyAct()) { S.leave = 1; S.want = null; G.start('dryoff'); return; } tt(); }; }
  G.pool = D; D.S = S;
})();
