/* Twirl Town 3D - the closet: a place for every kind of clothes, and a tall mirror that really shows her */
'use strict';
(function () {
  const K = window.K3, X = K.FIX, { TAU, lerp, clamp, damp, mat, surf, tube, ball, box, cyl, flat, mk } = K, PI = Math.PI, sin = Math.sin, cos = Math.cos, W = '#ffffff', GO = '#ffcf4a';
  // what hangs or stands where: kind, middle x, half width, bottom, top (from the middle of the closet, on the floor)
  const A = -.675, B = -.225, C = .225, D = .675, h = .205, S = K.CLOSET = [
    ['dress', A, h, .68, 1.94], ['top', B, h, 1.33, 1.94], ['bottom', B, h, .68, 1.28], ['jacket', C, h, 1.33, 1.94], ['swim', C, h, .68, 1.28],
    ['shoes', -.45, .43, .13, .63], ['socks', C, h, .13, .63], ['hat', A, h, 1.99, 2.31], ['hairacc', B, h, 1.99, 2.31], ['eyewear', C, h, 1.99, 2.31],
    ['back', D, h, 1.70, 2.31], ['bag', D, h, 1.20, 1.65], ['hand', D, h, .68, 1.15], ['neck', D, h, .13, .63]].map(([k, x, w, y0, y1]) => ({ k, x, w, y0, y1, wob: 0 }));
  K.HANG = ['dress', 'top', 'bottom', 'jacket', 'swim'];
  const TINT = { dress: '#ffd3e8', top: '#d6ecff', bottom: '#fff0c4', jacket: '#e4d8ff', swim: '#cdf3ea', shoes: '#ffe0d2', socks: '#ffd3e8', hat: '#fff0c4', hairacc: '#ffd3e8', eyewear: '#d6ecff', back: '#e4d8ff', bag: '#ffd3e8', hand: '#cdf3ea', neck: '#fff0c4' };
  // a real piece of clothing, sized to fit its place. y = where its top (hang) or its bottom (stand) is
  const real = id => { const [c, s] = id.split('_'), L = window.CLOTHES[c][s], n = Math.max(0, L.findIndex(q => q[2] === 'solid' && q[0][0] === '#' && q[0] !== '#ffffff')); return K.garment(`${c}_${s}_${n}`); };
  const fit = (G, o, x, y, z, w, hh, { hang = 0, ry = 0, rx = 0, max = 1.6 } = {}) => {
    const p = new THREE.Group(), q = new THREE.Group(); q.add(o); q.rotation.set(rx, ry, 0); q.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(q), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), k = Math.min(max, w / s.x, hh / s.y);
    q.position.set(-c.x * k, -(hang ? b.max.y : b.min.y) * k, -c.z * k); q.scale.setScalar(k); p.position.set(x, y, z); p.add(q); G.add(p); return p; };
  // the rest of the rail: clothes seen from the side, one behind the other
  const slab = (a, c, x, y, len, w, fl) => { a(surf(14, 9, (u, v) => { const t = u * TAU, r = (v < .10 ? .35 + v * 6.5 : 1) * lerp(1, fl, v); return [.026 * lerp(1, 1.5, v) * r * sin(t) * (1 + .25 * cos(t * 3) * v), -v * len, w * r * cos(t)]; }), c, x, y, -.03); };
  const hanger = (a, x, y, w) => { a(tube([[-w, -.045, 0], [-w * .4, -.012, 0], [0, .004, 0], [w * .4, -.012, 0], [w, -.045, 0]], .008, { n: 6, m: 12, up: [0, 0, 1] }), '#e8b67c', x, y, .10); a(tube([[0, 0, 0], [0, .035, 0], [.014, .055, 0], [0, .072, 0], [-.014, .060, 0]], .005, { n: 6, m: 10, up: [0, 0, 1] }), GO, x, y, .10); };
  const FILL = {
    dress: G => { G.add(mk(a => { [['#8fd8d0', -.17], ['#b79bff', -.115], ['#ffd95e', .125], ['#7cc8ff', .175]].forEach(([c, x], i) => slab(a, c, x, 1.80, i % 2 ? 1.02 : .92, .10, 1.45)); hanger(a, 0, 1.81, .085); })); fit(G, real('dress_party_0'), 0, 1.80, .10, .36, 1.05, { hang: 1, max: 1.35 }); },
    top: G => { G.add(mk(a => { [['#ff7f96', -.18], ['#ffd95e', -.13], ['#8fd8d0', .14], ['#c3a6ff', .185]].forEach(([c, x], i) => slab(a, c, x, 1.80, .40 + i % 2 * .03, .11, 1.05)); hanger(a, 0, 1.81, .075); })); fit(G, real('top_tee_0'), 0, 1.80, .10, .34, .44, { hang: 1 }); },
    bottom: G => { G.add(mk(a => { [['#6f9fe0', -.17], ['#ff8fc7', -.12], ['#ffd95e', .13], ['#b79bff', .18]].forEach(([c, x], i) => slab(a, c, x, 1.15, .34 + i % 2 * .05, .09, 1.2)); hanger(a, 0, 1.16, .075); })); fit(G, real('bottom_shorts_0'), 0, 1.14, .10, .26, .36, { hang: 1 }); },
    jacket: G => { G.add(mk(a => { [['#ffcf4a', -.18], ['#6f9fe0', .18]].forEach(([c, x]) => slab(a, c, x, 1.80, .46, .12, 1.05)); hanger(a, 0, 1.81, .075); })); fit(G, real('jacket_denim_0'), 0, 1.80, .10, .34, .46, { hang: 1 }); },
    swim: G => { G.add(mk(a => { [['#ff8f6a', -.15], ['#ffd95e', .15]].forEach(([c, x]) => slab(a, c, x, 1.15, .36, .07, .9)); hanger(a, 0, 1.16, .07); })); fit(G, real('swim_ruffle_0'), 0, 1.15, .10, .27, .42, { hang: 1 }); },
    shoes: G => { [['sneaker', -.27, 0], ['maryjanes', 0, 0], ['rainboots', .27, 0], ['sparkleheels', -.27, 1], ['ballet', 0, 1], ['bunnyslippers', .27, 1]].forEach(([s, x, r]) => fit(G, real(`shoes_${s}_0`), x, r ? .395 : .15, .08, .21, .19, { rx: .42, max: 1.1 })); },
    socks: G => { G.add(mk(a => { a(box(.33, .17, .30, .04), '#ff9fcf', 0, .225, .02); a(box(.35, .03, .32, .014), W, 0, .315, .02); a(flat('heart', .08, .015), W, 0, .225, .175); [['#8fd8d0', -.10, .10], ['#ffd95e', .02, -.06], ['#b79bff', .11, .08]].forEach(([c, x, r]) => { a(tube([[0, .10, 0], [0, .24, 0]], .038, { n: 10, m: 4 }), c, x, .27, .03, 0, 0, r); a(cyl(.043, .043, .035, .012, 14), W, x - sin(r) * .24, .27 + .235, .03, 0, 0, r); }); })); },
    hat: G => { fit(G, real('hat_sun_0'), 0, 1.985, .06, .38, .26, { rx: .35 }); },
    hairacc: G => { fit(G, real('hairacc_bigbow_0'), 0, 2.02, .08, .30, .22); },
    eyewear: G => { G.add(mk(a => a(box(.30, .05, .20, .02), W, 0, 2.01, .04))); fit(G, real('eyewear_heart_0'), 0, 2.045, .10, .30, .20); },
    back: G => { fit(G, real('back_butterfly_0'), 0, 1.75, .02, .40, .48, { ry: 0 }); },
    bag: G => { fit(G, K.bagModel('backpack', { a: '#ff6fb5', b: '#ffffff', p: 'solid', s: [] }), 0, 1.215, .06, .32, .36, { ry: .35 }); },
    hand: G => { fit(G, K.TOY.teddy.make(), 0, .69, .06, .32, .38); },
    neck: G => { G.add(mk(a => { a(cyl(.10, .13, .03), GO, 0, .155, .04); a(surf(20, [0, .15, .3, .45, .6, .75, .9, 1], (u, v) => { const t = u * TAU, r = lerp(.045, .125, Math.pow(v, 1.6)); return [r * sin(t), .52 - v * .34, r * .62 * cos(t)]; }), '#f3b9d6', 0, 0, .02); a(ball(.052, .02, .035, 14), GO, 0, .525, .02); for (let i = 0; i < 11; i++) { const t = (i / 10 - .5) * 2.5; a(ball(.0155, .0155, .0155, 8), i === 5 ? '#ff4f9b' : W, sin(t) * .078, .40 - cos(t) * .070, .085 + cos(t) * .018, 0, 0, 0, .6, i === 5 ? 1.6 : 1); } })); },
  };
  X.wardrobe = () => {
    const w = 1.80, H = 2.36, d = .62, zf = d / 2, g = mk(a => {
      a(box(w + .04, .11, d + .04, .03), W, 0, .055, 0); a(box(w + .10, .10, d + .08, .04), W, 0, H, 0); a(box(w, H - .1, .04, .015), '#fff3f9', 0, H / 2, -zf + .02);
      [-w / 2, -.45, 0, .45, w / 2].forEach((x, i) => { const low = i === 1 ? .655 : .1; a(box(.045, H - low, d, .015), '#fff3f9', x, (H + low) / 2, 0); });
      // the back of every place has its own colour
      S.forEach(s => a(box(s.w * 2, s.y1 - s.y0 + .05, .02, .006), TINT[s.k], s.x, (s.y0 + s.y1) / 2, -zf + .05, 0, 0, 0, 0));
      const plank = (x, y, l) => a(box(l, .035, d - .02, .012), W, x, y, 0); plank(-.45, .655, .88); plank(C, .655, .43); plank(D, .655, .43); [A, B, C].forEach(x => plank(x, 1.965, .43)); plank(D, 1.18, .43); plank(D, 1.68, .43); plank(-.45, .38, .88); [B, C].forEach(x => plank(x, 1.305, .43));
      [[A, 1.895], [B, 1.895], [C, 1.895], [B, 1.245], [C, 1.245]].forEach(([x, y]) => a(tube([[-.21, 0, 0], [.21, 0, 0]], .012, { n: 8, m: 3, up: [0, 1, 0] }), GO, x, y, .08));
      for (let i = 0; i < 9; i++) a(flat('heart', .07, .016), i % 2 ? '#ffb3d8' : '#ff6fb5', -.80 + i * .20, H, zf + .045);
    });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff6b8', transparent: true, opacity: 0, depthWrite: false })); glow.position.z = -zf + .075; g.add(glow);
    S.forEach(s => { const G = new THREE.Group(); FILL[s.k](G); const o = s.o = K.bake(G), m = new THREE.Group(), y = K.HANG.includes(s.k) ? s.y1 - .06 : s.y0; o.position.y = -y; m.add(o); m.position.set(s.x, y, 0); s.m = m; g.add(m); s.wob = 0; });
    let t0 = 0, turn = 0; g.sel = null; g.call = 0; // call: the places take turns to wiggle, so it is clear they can be pressed
    g.hop = k => { const s = S.find(q => q.k === k); if (s) s.wob = 1; };
    g.tick = (dt, t) => { if (g.call) { t0 -= dt; if (t0 < 0) { t0 = .42; S[turn = (turn + 5) % S.length].wob = 1; } } const q = S.find(s => s.k === g.sel); if (q) { glow.position.x = q.x; glow.position.y = (q.y0 + q.y1) / 2; glow.scale.set(q.w * 2, q.y1 - q.y0, 1); } glow.material.opacity = damp(glow.material.opacity, q ? .85 : 0, 12, dt); glow.visible = glow.material.opacity > .01;
      S.forEach(s => { if (!s.wob) return; s.wob = Math.max(0, s.wob - dt * 1.5); const hang = K.HANG.includes(s.k); s.m.rotation.z = sin(s.wob * 17) * s.wob * (hang ? .10 : .06); s.m.scale.setScalar(1 + (hang ? .02 : .07) * sin(s.wob * PI)); }); };
    return g;
  };
  // which place in the closet is under the finger
  K.closetAt = (g, ray) => { const p = new THREE.Vector3(), n = new THREE.Vector3(); g.getWorldPosition(p); const k = (p.z + .30 - ray.origin.z) / ray.direction.z; if (k < 0) return null; n.copy(ray.direction).multiplyScalar(k).add(ray.origin).sub(p); const s = S.find(s => Math.abs(n.x - s.x) < s.w + .025 && n.y > s.y0 - .03 && n.y < s.y1 + .04); return s ? s.k : null; };

  /* ---------- how every single thing is kept: on a hanger, a hook, a stand or the shelf. One picture is .82 wide and 1 high ---------- */
  K.RAIL = ['dress', 'top', 'jacket', 'swim', 'bottom', 'back', 'bag'];
  const RY = .415, WOOD = '#e8b67c', wide = (o, y0, y1) => { let w = 0; const v = new THREE.Vector3(); o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); if (v.y > y0 && v.y < y1) w = Math.max(w, Math.abs(v.x)); } }); return w; };
  // a plain head and shoulders for wigs
  K.bust = () => mk(a => { const T = K.TORSO, y = K.HEAD_Y + .36 * K.HS, q = .325 * K.HS; a(surf(28, 18, (u, v) => { const h = lerp(.86, 1.13, v), [p, z, c] = T(h), t = u * TAU, e = v < .02 ? .9 : 1; return [(p - .004) * e * sin(t), h, c + (z - .004) * e * cos(t)]; }), '#ffe3ee'); a(ball(q * .98, q * 1.02, q * .96, 30), '#ffe3ee', 0, y, .004); a(box(.20, .02, .15, .008), GO, 0, .852, 0); });
  K.HELD = [-.687, .343, .156, .621]; // how the hand turns when she holds something
  const hook = (a, y) => a(tube([[0, y, 0], [0, RY - .055, 0], [.030, RY - .020, 0], [.034, RY + .012, 0], [0, RY + .036, 0], [-.030, RY + .014, 0]], .0095, { n: 8, m: 22, up: [0, 0, 1] }), GO, 0, 0, 0);
  K.stow = (k, v, o) => {
    const G = new THREE.Group(), base = -.455, put = (o, w, hh, opt = {}) => fit(G, o, 0, opt.y ?? base, opt.z || 0, w, hh, Object.assign({ max: 9 }, opt)); o = o || K.garment(v);
    if (k === 'bottom') { // trousers and skirts are held by two clips
      const top = RY - .175, p = put(o, .70, .66, { hang: 1, y: top, ry: .18, max: 2 }), w = clamp(wide(p, top - .05, top + .01) * .74, .07, .26); G.add(mk(a => { hook(a, top + .035); a(tube([[-w - .035, top + .035, 0], [w + .035, top + .035, 0]], .012, { n: 8, m: 3, up: [0, 1, 0] }), WOOD); [-1, 1].forEach(s => a(box(.040, .085, .19, .012), GO, s * w, top + .004, .03)); }));
    } else if (k === 'back' || k === 'bag') { const s = /cape/.test(v); put(o, .74, .72, { hang: 1, y: RY - .10, ry: k === 'bag' ? .22 : s ? PI + .3 : PI }); G.add(mk(a => hook(a, RY - .15)));
    } else if (K.RAIL.includes(k)) {
      const top = RY - .165, p = put(o, .74, .66, { hang: 1, y: top, ry: .16, max: 2 }), w = clamp(wide(p, top - .07, top + .01) * .92, .09, .24), q = w * .34; G.add(mk(a => { hook(a, top - .01); a(tube([[-w, top - q, 0], [-w * .55, top - q * .52, 0], [0, top - .005, 0], [w * .55, top - q * .52, 0], [w, top - q, 0]], .017, { n: 8, m: 20, up: [0, 0, 1] }), WOOD); }));
    } else if (k === 'neck') { // on a little bust
      const B = new THREE.Group(), T = K.TORSO; B.add(o, mk(a => { a(surf(28, 16, (u, v) => { const y = lerp(.87, 1.12, v), [p, q, c] = T(y), t = u * TAU, e = v < .02 ? .9 : 1; return [(p - .002) * e * sin(t), y, c + (q - .002) * e * cos(t)]; }), '#ffe3ee'); a(ball(.042, .016, .042, 16), GO, 0, 1.12, -.004); a(box(.20, .02, .15, .008), GO, 0, .862, 0); })); put(B, .72, .74, { ry: .18, rx: .06 });
    } else if (k === 'hairacc' && /bow|clips|butterflies|hibiscus|scrunchie/.test(v)) { // little things lie on a cushion
      put(o, .70, .46, { ry: /_bow|clips|hibiscus/.test(v) ? -.45 : 0, y: -.225 }); G.add(mk(a => { a(ball(.36, .125, .20, 24), '#ffc9e2', 0, -.335, -.06); a(tube([[-.33, -.335, 0], [-.2, -.342, .10], [0, -.345, .135], [.2, -.342, .10], [.33, -.335, 0]], .012, { n: 6, m: 16, up: [0, 1, 0] }), GO); }));
    } else if (/^hat/.test(k) || k === 'hairacc') { // on a round head stand
      const B = new THREE.Group(), y = K.HEAD_Y + .37, r = .33; B.add(o, mk(a => { a(ball(r, r * .97, r * .97, 30), '#ffe3ee', 0, y, 0); a(cyl(.050, .065, .12), WOOD, 0, y - r - .04, 0); a(cyl(.17, .19, .035, .012), WOOD, 0, y - r - .10, 0); })); put(B, .76, .86, { ry: k === 'hat' ? .32 : .42, rx: .10 });
    } else if (k === 'eyewear') { const p = put(o, .66, .34, { ry: .30, rx: .12, y: -.24 }); G.add(mk(a => { a(box(.40, .17, .26, .05), '#ffffff', 0, -.365, -.05); a(box(.41, .03, .27, .012), '#ffb3d8', 0, -.30, -.05); }));
    } else if (k === 'socks') put(o, .60, .72, { ry: .55, rx: .12 }); else if (k === 'shoes') put(o, .74, .60, { ry: .5, rx: .36 }); else if (k === 'hand') { const q = new THREE.Group(); q.add(o); if (!/swimring/.test(v)) o.quaternion.fromArray(K.HELD); put(q, .68, .80, { ry: .25, rx: .08 }); }
    else if (k === 'bagS') put(o, .80, .84, { y: -.42 }); else if (k === 'bagP') put(o, .86, .92, { y: -.46, ry: .25 }); else if (k === 'tab') { const b = v === 'back'; put(o, .98, .90, { y: -.45, ry: b ? PI : .28, rx: v === 'shoes' ? .36 : .08 }); } else put(o, .74, .84, { ry: .35, rx: .10 }); // furniture
    return G;
  };

  /* ---------- the tall mirror ---------- */
  X.dressmirror = () => {
    const w = .37, top = 1.98, bot = .15, arch = w, P = []; for (let i = 0; i <= 24; i++) { const t = PI * i / 24; P.push([cos(t) * w, top - arch + sin(t) * arch]); } P.push([-w, bot + .06], [-w + .06, bot], [w - .06, bot], [w, bot + .06]);
    const g = mk(a => { a(tube(P.concat([P[0]]).map(([x, y]) => [x, y, 0]), .034, { n: 10, m: 90, up: [0, 0, 1] }), '#ffd6ea'); a(tube(P.concat([P[0]]).map(([x, y]) => [x * .955, bot + (y - bot) * .985 + .012, .022]), .010, { n: 8, m: 90, up: [0, 0, 1] }), GO); a(box(.86, .09, .34, .035), W, 0, .055, -.02); a(flat('heart', .15, .05), '#ff6fb5', 0, top + .05, .03); [-1, 1].forEach(s => a(tube([[s * .30, .08, -.16], [s * .20, 1.2, -.045]], .018, { n: 8, m: 4 }), '#ffd6ea')); });
    const geo = new THREE.BufferGeometry(), pos = [0, 1, .012], col = [.96, .93, 1], idx = []; P.forEach(([x, y], i) => { pos.push(x, y, .012); const k = clamp((y - .3) / 1.5); col.push(lerp(1, .88, k), lerp(.90, .95, k), lerp(.96, 1, k)); idx.push(0, i + 1, (i + 1) % P.length + 1); });
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); geo.setIndex(idx);
    g.glass = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(g.glass); g.rotation.y = .32; return g;
  };
  /* The reflection: she is drawn a second time through a mirrored camera, only where you can see the glass. */
  K.Mirror = class {
    constructor(gl, lights) {
      const c = this.c = gl.getContext(), ff = c.frontFace.bind(c); this.gl = gl; this.lights = lights; let last = c.CCW; this.flip = on => { c.frontFace = m => { last = m; ff(on ? (m === c.CW ? c.CCW : c.CW) : m); }; c.frontFace(last); }; this.flip(false);
      this.cam = new THREE.PerspectiveCamera(); this.cam.matrixAutoUpdate = this.cam.matrixWorldAutoUpdate = false; this.cam.layers.set(1); this.R = new THREE.Matrix4();
      this.mask = new THREE.Scene(); this.shine = new THREE.Scene(); this.hole = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 })); this.hole.matrixAutoUpdate = false; this.mask.add(this.hole);
      const strip = (x, w2) => [[x, .3], [x + w2, .3], [x + w2 + .5, 1.8], [x + .5, 1.8]], pos = [], idx = []; [[-.42, .10], [-.27, .035]].forEach(([x, w2]) => { const b = pos.length / 3; strip(x, w2).forEach(([p, y]) => pos.push(p, y, .02)); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }); const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); s.setIndex(idx);
      this.glint = new THREE.Mesh(s, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .20, depthTest: false, depthWrite: false })); this.glint.matrixAutoUpdate = false; this.shine.add(this.glint); this.n = new THREE.Vector3(); this.p = new THREE.Vector3();
    }
    // things = what can be seen in it
    draw(scene, cam, glass, things) {
      const { gl, c, n, p, hole, glint } = this; p.setFromMatrixPosition(glass.matrixWorld); const e = glass.matrixWorld.elements; n.set(e[8], e[9], e[10]).normalize(); p.addScaledVector(n, .012); const d = p.dot(n);
      if (cam.position.dot(n) < d) return; this.lights.concat(things).forEach(o => o && o.traverse(q => q.layers.enable(1)));
      this.R.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, 2 * d * n.x, -2 * n.x * n.y, 1 - 2 * n.y * n.y, -2 * n.y * n.z, 2 * d * n.y, -2 * n.x * n.z, -2 * n.y * n.z, 1 - 2 * n.z * n.z, 2 * d * n.z, 0, 0, 0, 1);
      const m = this.cam; m.projectionMatrix.copy(cam.projectionMatrix); m.projectionMatrixInverse.copy(cam.projectionMatrixInverse); m.matrixWorld.multiplyMatrices(this.R, cam.matrixWorld); m.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, this.R);
      hole.geometry = glass.geometry; hole.matrix.copy(glass.matrixWorld); hole.matrixWorldNeedsUpdate = true; glint.matrix.copy(glass.matrixWorld); glint.matrixWorldNeedsUpdate = true;
      const a0 = gl.autoClear, s0 = gl.shadowMap.autoUpdate; gl.autoClear = false; gl.shadowMap.autoUpdate = false; scene.matrixWorldAutoUpdate = false;
      c.enable(c.STENCIL_TEST); c.stencilMask(255); c.stencilFunc(c.ALWAYS, 1, 255); c.stencilOp(c.KEEP, c.KEEP, c.REPLACE); gl.render(this.mask, cam);
      c.stencilFunc(c.EQUAL, 1, 255); c.stencilOp(c.KEEP, c.KEEP, c.KEEP); gl.clearDepth(); this.flip(true); gl.render(scene, m); this.flip(false); gl.render(this.shine, cam);
      c.disable(c.STENCIL_TEST); gl.autoClear = a0; gl.shadowMap.autoUpdate = s0; scene.matrixWorldAutoUpdate = true;
    }
  };
})();
