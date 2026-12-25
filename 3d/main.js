/* Twirl Town 3D - the game: camera, touch, things to do, thoughts and the clothes drawer */
'use strict';
(function () {
  const K = window.K3, { clamp, lerp, smooth, damp, rnd, pick } = K, { Vector3, Vector2 } = THREE, PI = Math.PI, $ = s => document.querySelector(s);
  const KEY = 'twirltown-3d-v1', SKINS = ['#ffe3d1', '#f9d0b4', '#f1bf98', '#e2a982', '#c98e66', '#a86f4c', '#8a5638', '#5e3a26'];
  const HAIRS = ['#2b2330', '#4a2f22', '#7a4b2a', '#a0522d', '#d9692f', '#f2cf6b', '#f8edc6', '#ff9ccf', '#ff4fa3', '#c3a6ff', '#8b5cf6', '#5aa9ff', '#7fe3c8'];
  const EYES = ['#7a4a2a', '#3d2617', '#3b82f6', '#2f9e5a', '#7b8794', '#8b5cf6', '#ec4899', '#14b8a6'];
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };

  /* ---------- sound: small made-up notes, nothing to download ---------- */
  const Snd = {
    ctx: null, on: true, live: 0,
    init() { try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); if (this.ctx.state === 'suspended') this.ctx.resume(); } catch (e) { } },
    tone(f, d, type = 'sine', vol = .12, when = 0, slide = 0) {
      const c = this.ctx; if (!c || !this.on || this.live > 16) return; const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); this.live++;
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .03); o.onended = () => { this.live--; o.disconnect(); g.disconnect(); };
    },
    giggle() { const b = rnd(560, 640); for (let i = 0; i < 5; i++) { this.tone(b * (1 + .10 * (i % 2)) * (1 - i * .025), .085, 'triangle', .13, i * .115, 1.28); this.tone(b * 2.02, .06, 'sine', .035, i * .115, 1.2); } },
    hi() { this.tone(520, .13, 'triangle', .12, 0, 1.35); this.tone(700, .22, 'triangle', .12, .13, .82); }, pop() { this.tone(480, .09, 'sine', .15, 0, 1.9); }, tap() { this.tone(760, .05, 'triangle', .07); },
    boing(k = 1) { this.tone(190 * k, .24, 'sine', .15, 0, 2.1); }, thud(v = 1) { this.tone(150, .10, 'sine', .14 * v, 0, .5); }, whoosh() { this.tone(320, .25, 'sine', .08, 0, 2); }, squeak() { this.tone(880, .09, 'triangle', .10, 0, 1.5); this.tone(1250, .11, 'triangle', .09, .10, .7); },
    sparkle() { [1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, .2, 'sine', .07, i * .055)); }, creak() { this.tone(240, .22, 'triangle', .05, 0, 1.4); }, bird() { [0, .16, .32].forEach(w => this.tone(2100, .09, 'sine', .05, w, 1.35)); }, step() { this.tone(210, .045, 'triangle', .028, 0, .6); },
  };

  /* ---------- picture ---------- */
  const canvas = $('#view'); let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return; } // very old device: the back button still works
  gl.setClearColor('#ffd9ea'); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.info.autoReset = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 40);
  const lights = s => { const h = new THREE.HemisphereLight('#ffffff', '#ffc4dc', 1.75), d = new THREE.DirectionalLight('#fff4e6', 1.75); d.position.set(-2.4, 5.2, 5); s.add(h, d, d.target); return d; };
  const sun = lights(scene); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.2, bottom: -3.4, near: .5, far: 14 }); sun.shadow.bias = -.0015; sun.shadow.normalBias = .03; sun.shadow.radius = 3;
  const things = K.buildRoom(scene), T = {}; things.forEach(t => { T[t.id] = t; });

  const save = read(KEY), main = read('twirltown-save-v1'), girl = new K.Girl(), L = girl.look, near = (v, list, d) => list.includes(v) ? v : d;
  L.skin = near(save.skin || main.skin, SKINS, SKINS[1]); L.eyes = near(save.eyes || main.eyes, EYES, EYES[0]); L.hairColor = near(save.hairColor || (main.hair || {}).color, HAIRS, '#7a4b2a'); L.hair = near(save.hair, K.HAIR_ORDER, 'long'); L.outfit = near(save.outfit, K.OUTFIT_ORDER, 'heart'); Snd.on = save.sound !== false && main.sound !== false;
  girl.build(); girl.pos.set(.2, 0, .55); girl.yaw = girl.turn = 0; scene.add(girl.group);
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign({ sound: Snd.on }, L))); } catch (e) { } };

  /* ---------- sparkles ---------- */
  const PN = 90, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), ps = new Float32Array(PN), parts = Array.from({ length: PN }, () => ({ l: 0, p: new Vector3(), v: new Vector3() })); let pi = 0;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aC', new THREE.BufferAttribute(pc, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(ps, 1));
  const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 800 } }, vertexShader: 'attribute vec3 aC; attribute float aS; varying vec3 vC; uniform float uH; void main(){ vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS*uH/-m.z; }', fragmentShader: 'varying vec3 vC; void main(){ vec2 p=gl_PointCoord*2.-1.; float a=atan(p.x,-p.y), r=length(p)*(1.+.42*cos(a*5.+3.1416)); if(r>.92) discard; gl_FragColor=vec4(mix(vC,vec3(1.),smoothstep(.55,.0,r)),1.); }' });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; scene.add(pts);
  const COL = ['#ff6fb5', '#ffd24a', '#7cc8ff', '#b79bff', '#8fe0c0'].map(c => { const k = new THREE.Color(c).convertLinearToSRGB(); return [k.r, k.g, k.b]; });
  const burst = (p, n = 16, sp = 1.6, r = .2) => { for (let i = 0; i < n; i++) { const q = parts[pi++ % PN], a = rnd(0, 6.28), e = rnd(-.3, 1); q.l = q.d = rnd(.5, 1); q.s = rnd(.05, .10); q.c = pick(COL); q.p.set(p.x + Math.sin(a) * r, p.y + rnd(-r, r), p.z + Math.cos(a) * r + .1); q.v.set(Math.sin(a) * sp * .6, e * sp + .5, Math.cos(a) * sp * .4); } };
  const tickParts = dt => { let any = false; parts.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.v.y -= 2.2 * dt; q.p.addScaledVector(q.v, dt); any = true; } ps[i] = q.l > 0 ? q.s * Math.sin(clamp(q.l / q.d) * PI) : 0; if (q.l > 0) { pp.set([q.p.x, q.p.y, q.p.z], i * 3); pc.set(q.c, i * 3); } }); pts.visible = any; if (any) ['position', 'aC', 'aS'].forEach(k => { pg.attributes[k].needsUpdate = true; }); };

  /* ---------- a butterfly that comes in through the window ---------- */
  const fly = new THREE.Group(), wings = [1, -1].map(s => { const M = new K.Mesher(); M.add(K.ball(.075, .006, .06, 14), '#ff8fc7', { m: K.mat(s * .075, 0, .035) }); M.add(K.ball(.055, .006, .045, 14), '#ffd24a', { m: K.mat(s * .058, 0, -.045) }); const g = K.model(M, { shadow: false }); fly.add(g); return g; });
  { const M = new K.Mesher(); M.add(K.ball(.012, .012, .07, 10), '#6a4a7a'); fly.add(K.model(M, { shadow: false })); } fly.visible = false; fly.rotation.x = .5; scene.add(fly); let flyT = 0;

  /* ---------- camera: goes where you swipe and stays there ---------- */
  let W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 2), dist = 5.2, zoom = 1, camX = .2, camV = 0, hold = 0, follow = false, focus = 0, focusTo = 0, drawerH = 0; const D = { x: .2, y: 1.12, d: 5.2 };
  const halfW = z => Math.tan(cam.fov * PI / 360) * (D.d - (z - .6)) * cam.aspect, limit = () => Math.max(.15, 3.75 - halfW(.6) * .72);
  const size = () => { W = innerWidth; H = innerHeight; gl.setPixelRatio(dpr); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); pm.uniforms.uH.value = H * dpr; };
  addEventListener('resize', size); size();
  function camera(dt) {
    if (mode === 'pan' && P.a) { if (hold) camV = hold * Math.min(2.6, 1.0 + (now - P.a.still) * .9); else camV = 0; camX += hold ? camV * dt : 0; }
    else { camX += camV * dt; camV *= Math.exp(-3.6 * dt); if (Math.abs(camV) < .02) camV = 0; }
    if (follow && mode !== 'pan') { const hw = halfW(girl.pos.z), m = Math.max(.12, Math.min(hw - .95, hw * .5)), dx = girl.pos.x - camX; if (Math.abs(dx) > m) camX = damp(camX, girl.pos.x - Math.sign(dx) * m, 5, dt); }
    const lim = limit(); if (focus < .5) camX = clamp(camX, -lim, lim);
    focus = damp(focus, focusTo ? 1 : 0, 5, dt); if (focusTo) fm = focusTo; const f = focus;
    const base = dist * zoom, fd = fm === 'mirror' ? Math.max(2.5, 2.1 / Math.min(1, cam.aspect * 1.25)) : 4.4, fy = fm === 'mirror' ? 1.42 : 1.0, vis = 2 * Math.tan(cam.fov * PI / 360) * fd;
    D.d = lerp(base, fd, f); D.y = lerp(lerp(1.35, 1.12, clamp(base / 5.2)), fy - vis * drawerH / H * .5 * (1 - (fm === 'mirror' ? .1 : 0)), f); D.x = lerp(camX, girl.pos.x, f); if (focusTo) camX = damp(camX, clamp(girl.pos.x, -lim, lim), 3, dt);
    const z = lerp(.6, girl.pos.z, f); cam.position.set(D.x, D.y + lerp(.42, .16, f), z + D.d); cam.lookAt(D.x, D.y, z); cam.updateMatrixWorld();
  }
  let fm = 'wardrobe';
  const scr = v => { const p = v.clone().project(cam); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, on: p.z < 1 }; };

  /* ---------- where the finger is pointing ---------- */
  const ray = new THREE.Raycaster(), v2 = new Vector2(), aim = (x, y) => { ray.setFromCamera(v2.set(x / W * 2 - 1, 1 - y / H * 2), cam); return ray.ray; };
  const planeZ = new THREE.Plane(new Vector3(0, 0, 1), 0), floorP = new THREE.Plane(new Vector3(0, 1, 0), 0), tmp = new Vector3(), sph = new THREE.Sphere();
  const bone = (n, x = 0, y = 0, z = 0) => girl.B[n].localToWorld(new Vector3(x, y, z));
  function part(x, y) { // which bit of her is under the finger
    const r = aim(x, y), px = p => { const s = scr(p); return Math.hypot(s.x - x, s.y - y); }, unit = H / (2 * Math.tan(cam.fov * PI / 360) * D.d);
    if (px(bone('head', 0, .262, .36)) < Math.max(20, .075 * unit)) return 'nose';
    for (const [n, p, rad] of [['head', bone('head', 0, .37, 0), .43], ['hand', bone('handL', 0, -.05, 0), .10], ['hand', bone('handR', 0, -.05, 0), .10], ['tummy', bone('spine', 0, .06, 0), .20], ['tummy', bone('chest', 0, .05, 0), .18], ['foot', bone('footL', 0, 0, .04), .12], ['foot', bone('footR', 0, 0, .04), .12], ['legs', bone('shinL', 0, 0, 0), .14], ['legs', bone('shinR', 0, 0, 0), .14], ['legs', bone('hips', 0, -.12, 0), .21]]) if (r.intersectsSphere(sph.set(p, rad))) return n;
    return null;
  }
  const toyAt = (x, y) => { const r = aim(x, y); let b = null, bd = 1e9; things.forEach(t => { if (t.toy && r.intersectsSphere(sph.set(t.obj.getWorldPosition(new Vector3()), t.r * 1.5))) { const d = t.pos.distanceTo(cam.position); if (d < bd) { bd = d; b = t; } } }); return b; };
  const thingAt = (x, y) => { const r = aim(x, y); let b = null, bd = 1e9; things.forEach(t => { if (!t.toy && r.intersectBox(t.box, tmp)) { const d = tmp.distanceTo(cam.position); if (d < bd) { bd = d; b = t; } } }); return b; };

  /* ---------- she walks, hops and plays ---------- */
  const seq = []; let now = 0, idle = 0, busyWith = null, music = 0, beat = 0, tickle = 0, lastUse = -9, held = null, tween = null;
  const later = (s, f) => seq.push({ at: now + s, f }), clear = () => { seq.length = 0; };
  const go = (x, z, done, o = {}) => { follow = true; if (x < -1.75) z = Math.max(z, .22); const far = Math.abs(girl.pos.x - x) > 2.4; girl.goal = { x: clamp(x, K.ROOM.walk.x0, K.ROOM.walk.x1), z: clamp(z, K.ROOM.walk.z0, K.ROOM.walk.z1), done, run: far, yaw: o.yaw }; };
  const hop = (to, done, h = .55) => { girl.do('jump', 640, { h: .001 }); Snd.boing(); tween = { a: girl.pos.clone(), b: to.clone(), t: 0, d: .56, h, done }; };
  const pal = () => girl.headPos().add(new Vector3(0, -.3, .3));
  function stop() { // whatever she was doing, she finishes it neatly
    clear(); music = 0; if (busyWith === 'bed' && girl.pos.y > .1 && !tween) { girl.act = null; hop(new Vector3(-1.45, 0, .45)); } busyWith = null; closeDrawer();
  }
  const FREE = [[-1.55, .45], [.2, .45], [1.75, .45]];
  function use(t) {
    stop(); idle = 0; lastUse = now; done.add(t.id); Snd.tap(); hint = null; if (tween) { later(.7, () => use(t)); return; }
    if (t.id === 'ball') return go(t.pos.x - .06, t.pos.z - .30, () => { girl.do('kick', 900); later(.36, () => { const s = girl.pos.x > 0 ? -1 : 1; t.v.set(s * rnd(1.4, 2.4), rnd(2.4, 3.2), rnd(.1, .6)); Snd.thud(); Snd.boing(1.5); burst(t.pos, 8, 1); }); later(1, () => girl.do('cheer', 1100)); }, { yaw: 0 });
    if (t.id === 'teddy') return go(t.pos.x + .02, t.pos.z - .26, () => { girl.do('curl', 500); later(.25, () => give(t)); }, { yaw: 0 });
    const S = { wardrobe: () => { t.want = 1; Snd.creak(); busyWith = 'wardrobe'; later(.35, () => openDrawer('wardrobe')); }, mirror: () => { busyWith = 'mirror'; Snd.sparkle(); openDrawer('mirror'); },
      bed: () => { busyWith = 'bed'; hop(t.on, () => { girl.do('bounce', 3650); for (let i = 1; i < 7; i++) later(i * .604, () => { Snd.boing(1 + .12 * (i % 3)); burst(girl.pos, 5, .9, .3); }); later(3.75, () => { hop(new Vector3(-1.45, 0, .45), () => { girl.do('cheer', 900); }); busyWith = null; }); }); },
      window: () => { girl.turn = PI; later(.55, () => { fly.visible = true; flyT = .001; Snd.bird(); }); later(1.5, () => { girl.turn = 0; }); later(2.4, () => girl.do('wave', 1700)); later(2.5, Snd.hi.bind(Snd)); },
      radio: () => { girl.do('reach', 500); later(.45, () => { music = 9; beat = 0; busyWith = 'radio'; go(.2, .55, () => girl.do('dance', 8000), { yaw: 0 }); }); },
      plant: () => { girl.do('reach', 700); later(.3, () => { t.wob = 1; t.grow = 1; Snd.whoosh(); Snd.sparkle(); burst(new Vector3(3.7, 1.35, -1), 16, 1.1, .3); }); later(.8, () => girl.do('cheer', 900)); later(14, () => { t.grow = 0; }); } }[t.id];
    go(t.stand[0], t.stand[1], () => S(), { yaw: { wardrobe: .2, mirror: .15, window: PI, radio: -2.3, plant: 1.9, bed: -1.5 }[t.id] });
  }
  function give(t) { if (held === t) return; if (held) drop(held); held = t; t.fromPos = t.obj.position.clone(); t.fromQ = t.obj.quaternion.clone(); t.k = 0; girl.hold = t.id; girl.hugT = 1.8; done.add(t.id); Snd.squeak(); later(.35, () => burst(pal(), 12, 1.1)); }
  function drop(t, v) { held = null; girl.hold = null; t.pos.copy(t.obj.position); t.v.set(v ? v.x : rnd(-.3, .3), v ? v.y : 0, v ? v.z : .8); }
  function squeeze() { if (held.id === 'ball') { const b = held; drop(b); b.v.set(rnd(-.2, .2), 3.1, .25); girl.do('cheer', 900); Snd.boing(1.5); later(.95, () => { if (!held && b !== carry && Math.abs(b.pos.x - girl.pos.x) < .7) give(b); }); } else { girl.hugT = 1.7; Snd.squeak(); burst(pal(), 9, 1); } }
  function touch(where, rub) {
    if (busyWith === 'bed' || tween) return; if (music) { Snd.giggle(); return; } idle = 0; done.add('tickle'); if (hint && hint.id === 'tickle') hint = null; girl.goal = null; girl.turn = 0;
    if (where === 'nose' && !rub) { girl.do('boop', 1100); Snd.tone(620, .12, 'square', .05, 0, 1.3); Snd.tone(420, .14, 'square', .05, .12); return; }
    if (where === 'head') { girl.do('pat', 1300); if (now - tickle > .8) { tickle = now; Snd.tone(620, .16, 'sine', .08, 0, 1.2); Snd.tone(780, .22, 'sine', .08, .16, 1.1); burst(girl.headPos().add(new Vector3(0, .35, .1)), 5, .7); } return; }
    if (where === 'hand' && !rub) { girl.do('wave', 1600); Snd.hi(); return; } if (where === 'foot' && !rub) { girl.do('jump', 860); Snd.boing(1.2); return; }
    if (girl.act && girl.act.name === 'giggle') girl.act.d = Math.min(girl.act.t + 1.1, girl.act.d + .5); else girl.do('giggle', 1300); if (now - tickle > .62) { tickle = now; Snd.giggle(); burst(pal(), 4, .8); }
  }

  /* ---------- touch ---------- */
  const P = { a: null, map: new Map(), pinch: null }; let mode = null, carry = null;
  const lift = e => e.pointerType === 'touch' ? 62 : 0;
  const handPos = e => { planeZ.constant = -carry.z; const p = aim(e.clientX, e.clientY - lift(e)).intersectPlane(planeZ, new Vector3()); if (p) carry.to.set(clamp(p.x, -4, 4), clamp(p.y, carry.t.r, 2.8), carry.z); };
  const overGirl = () => { const c = scr(carry.t.obj.position); return part(c.x, c.y) || part(c.x, c.y + 16); };
  canvas.addEventListener('pointerdown', e => {
    Snd.init(); idle = 0; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); P.map.set(e.pointerId, e);
    if (P.map.size === 2) { if (carry) letGo(); mode = 'pinch'; const [a, b] = [...P.map.values()]; P.pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom }; P.a = null; return; }
    if (P.map.size > 1) return; const x = e.clientX, y = e.clientY; P.a = { x, y, lx: x, t: now, still: now, moved: 0, id: e.pointerId, part: null, vx: 0 }; camV = 0; hold = 0; mode = 'press';
    const toy = toyAt(x, y); if (toy) { P.a.toy = toy; return; } P.a.part = part(x, y); if (!P.a.part) P.a.thing = thingAt(x, y);
  });
  canvas.addEventListener('pointermove', e => {
    if (P.map.has(e.pointerId)) P.map.set(e.pointerId, e); else { point(e); return; } point(e);
    if (mode === 'pinch' && P.pinch) { const [a, b] = [...P.map.values()]; if (b) zoom = clamp(P.pinch.z * P.pinch.d / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), .52, 1.18); return; }
    const a = P.a; if (!a || a.id !== e.pointerId) return; const dx = e.clientX - a.lx; a.lx = e.clientX; a.moved = Math.max(a.moved, Math.hypot(e.clientX - a.x, e.clientY - a.y));
    if (mode === 'press' && a.moved > 9) {
      if (a.toy) { mode = 'carry'; const t = a.toy; if (held === t) { held = null; girl.hold = null; } carry = { t, z: Math.max(.95, girl.pos.z + .38), to: t.obj.position.clone(), v: new Vector3() }; t.pos.copy(t.obj.position); hint = null; Snd.pop(); }
      else if (a.part) mode = 'rub'; else mode = 'pan';
    }
    if (mode === 'rub') { a.rub = (a.rub || 0) + Math.abs(dx); const p = part(e.clientX, e.clientY); if (p) { a.out = 0; if (a.rub > 26) { a.rub = 0; touch(p === 'nose' ? 'head' : p, true); } } else if ((a.out = (a.out || 0) + Math.abs(dx)) > 36) { mode = 'pan'; } }
    if (mode === 'pan') { if (focusTo && a.moved > 24) { stop(); } const k = halfW(.6) * 2 / W * 1.75; if (Math.abs(dx) > 1.5) { hold = 0; a.dir = dx < 0 ? 1 : -1; a.still = now; } camX -= dx * k; if (Math.abs(dx) > 1.5) { a.vx = now - (a.lm || now) > .12 ? 0 : lerp(a.vx, -dx * k * 60, .35); a.lm = now; } follow = false; a.panned = true; }
    if (mode === 'carry') handPos(e);
  });
  function letGo() { const c = carry; carry = null; if (!c) return; const t = c.t; t.pos.copy(t.obj.position); if (c.over) { give(t); return; } t.v.copy(c.v).multiplyScalar(.6).clampLength(0, 4); t.v.z = .25; t.land = true; }
  const up = e => {
    P.map.delete(e.pointerId); if (mode === 'pinch') { if (!P.map.size) mode = null; return; } const a = P.a; if (!a || a.id !== e.pointerId) return; P.a = null; const m = mode; mode = null; hold = 0;
    if (m === 'carry') return letGo(); if (m === 'pan') { camV = now - (a.lm || 0) < .09 ? clamp(a.vx * .5, -4.2, 4.2) : 0; return; } if (m !== 'press' || e.type === 'pointercancel') return;
    if (a.toy) return a.toy === held ? squeeze() : use(a.toy); if (a.part) return touch(a.part);
    if (a.thing) { if (busyWith === a.thing.id && a.thing.id !== 'bed') return stop(); return use(a.thing); }
    stop(); const p = aim(a.x, a.y).intersectPlane(floorP, new Vector3()); if (p && p.z > -.9 && !tween) { go(p.x, clamp(p.z, -.2, 1.3), null, { yaw: 0 }); burst(new Vector3(clamp(p.x, -3.6, 3.6), .06, clamp(p.z, -.2, 1.3)), 6, .6, .08); Snd.tap(); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); ['gesturestart', 'contextmenu', 'dblclick'].forEach(n => document.addEventListener(n, e => e.preventDefault()));
  const see = new Vector3(0, 1.4, 6); let seeT = -9; const point = e => { planeZ.constant = -(girl.pos.z + 1.6); if (aim(e.clientX, e.clientY).intersectPlane(planeZ, see)) seeT = now; };

  /* ---------- the drawer: tap to put on; pictures are taken of the real girl ---------- */
  const drawer = $('#drawer'), row = $('#row'), tabs = $('#tabs'), IC = { hair: '<path d="M4 20c0-3 1-5 1-9a7 7 0 0 1 14 0c0 4 1 6 1 9M8 12c3 0 5-1 7-4 0 2 1 3 2 4"/>', col: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" fill="currentColor"/>', skin: '<circle cx="12" cy="12" r="8.500"/><path d="M8.500 14c2 2.500 5 2.500 7 0M9 9.500v.500M15 9.500v.500"/>', eye: '<path d="M2.500 12c5-7 14-7 19 0-5 7-14 7-19 0z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>' };
  const MENU = { wardrobe: [['outfit', null, K.OUTFIT_ORDER]], mirror: [['hair', IC.hair, K.HAIR_ORDER], ['hairColor', IC.col, HAIRS], ['skin', IC.skin, SKINS], ['eyes', IC.eye, EYES]] };
  const shots = [], ts = new THREE.Scene(), tcam = new THREE.PerspectiveCamera(24, 92 / 104, .1, 20); lights(ts); let model = null, open = null;
  function snap(job) { // one small picture per frame, so nothing stutters
    if (!model) { model = new K.Girl(); ts.add(model.group); model.pos.set(0, 0, 0); tcam.updateProjectionMatrix(); } if (!job.cv.isConnected) return; Object.entries(Object.assign({}, L, job.k === 'outfit' ? { hair: 'buns' } : 0, { [job.k]: job.v })).forEach(([k, v]) => { if (model.look[k] !== v) model.set(k, v); });
    model.act = null; model.yaw = job.k === 'hair' ? (job.v === 'pony' ? .75 : .25) : .28; model.turn = null; model.blinkAt = 3; for (let i = 0; i < 24; i++) model.update(1 / 30);
    const h = job.k === 'hair', y = h ? 1.42 : .60, d = h ? 3.3 : 3.25; tcam.position.set(0, y + .12, d); tcam.lookAt(0, y, 0); const w = 184, q = 208, r = gl.getPixelRatio(); gl.setViewport(0, 0, w / r, q / r); gl.setScissor(0, 0, w / r, q / r); gl.setScissorTest(true); gl.setClearColor(h ? '#e4f2ff' : '#fff0f7'); gl.render(ts, tcam);
    job.cv.width = w; job.cv.height = q; job.cv.getContext('2d').drawImage(canvas, 0, canvas.height - q, w, q, 0, 0, w, q); job.cv.classList.add('on'); gl.setScissorTest(false); gl.setClearColor('#ffd9ea'); gl.setViewport(0, 0, W, H);
  }
  function fill(id, i) {
    const [k, , list] = MENU[id][i]; row.textContent = ''; shots.length = 0; [...tabs.children].forEach((b, j) => b.classList.toggle('on', j === i));
    list.forEach(v => { const b = document.createElement('button'); b.setAttribute('aria-label', k + ' ' + v); if (v[0] === '#') { b.className = 'dot'; b.style.background = `radial-gradient(circle at 34% 28%, ${K.mix(v, '#ffffff', .45)}, ${v} 58%)`; } else { b.className = 'it'; const cv = document.createElement('canvas'); b.append(cv); shots.push({ k, v, cv }); } b.classList.toggle('on', L[k] === v); b.onclick = () => wear(k, v, b); row.append(b); }); row.scrollLeft = 0;
  }
  function wear(k, v, b) { idle = 0; Snd.init(); if (L[k] === v) { Snd.tap(); return; } [...row.children].forEach(c => c.classList.toggle('on', c === b)); clearTimeout(wear.t); const put = () => { girl.set(k, v); keep(); Snd.sparkle(); burst(k === 'outfit' ? pal().add(new Vector3(0, -.45, 0)) : girl.headPos().add(new Vector3(0, .2, .2)), 22, 1.5, .34); }; if (k === 'outfit') { girl.do('twirl', 1250); Snd.whoosh(); later(.44, put); later(1.3, () => girl.do(pick(['curl', 'cheer', 'wave']), 1200)); } else if (k === 'hair') { girl.do('twirl', 1150); Snd.whoosh(); later(.42, put); } else { put(); girl.do('curl', 900); } }
  function openDrawer(id) { open = id; focusTo = id; tabs.textContent = ''; if (MENU[id].length > 1) MENU[id].forEach((m, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', m[0]); b.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${m[1]}</svg>`; b.onclick = () => { Snd.tap(); idle = 0; fill(id, i); }; tabs.append(b); }); fill(id, 0); drawer.classList.add('on'); drawerH = drawer.offsetHeight - 24; }
  function closeDrawer() { if (T.wardrobe.want) { T.wardrobe.want = 0; Snd.creak(); } if (!open) return; open = null; focusTo = 0; shots.length = 0; drawer.classList.remove('on'); }

  /* ---------- her thoughts, and a helping hand if nothing is happening ---------- */
  const cloud = $('#cloud'), hand = $('#hand'), done = new Set(); let thought = null, hint = null, nextThought = 5;
  const LIST = [{ id: 'tickle', icon: '🤗' }].concat(things);
  function think(dt) {
    if (idle > nextThought && !thought && !busyWith && !girl.goal && mode === null) { const fresh = LIST.filter(t => !done.has(t.id) && t !== held), t = pick(fresh.length ? fresh.slice(0, 3) : LIST); thought = { t, until: now + 7 }; cloud.querySelector('b').textContent = t.icon; if (!girl.busy) girl.do('think', 2400); Snd.pop(); hint = { id: t.id, t, at: now + 2.2 }; nextThought = idle + 13; }
    if (thought && (now > thought.until || busyWith || mode === 'carry' || idle < .1)) { thought = null; if (idle < .1) hint = null; } if (idle < .1) nextThought = 7; if (hint && now > hint.at + 5.5) hint = null;
    const q = scr(bone('head', .30, .66, 0)), left = q.x > W - 118; cloud.classList.toggle('flip', left); if (left) q.x = scr(bone('head', -.30, .66, 0)).x; cloud.style.transform = `translate(${q.x.toFixed(1)}px,${Math.max(112, q.y).toFixed(1)}px)`; cloud.classList.toggle('on', !!thought);
    if (hint && now > hint.at && !busyWith) { const t = hint.t, p = t.id === 'tickle' ? bone('spine', 0, .08, .15) : t.toy ? t.obj.position : new Vector3(...t.top), s = scr(p), off = s.x < 26 ? -1 : s.x > W - 26 ? 1 : 0; const x = off ? W / 2 : s.x, y = off ? H * .78 : s.y; hand.style.transform = `translate(${(x - 18).toFixed(1)}px,${y.toFixed(1)}px)`; hand.className = 'on' + (off ? ' swipe' + (off > 0 ? ' r' : '') : t.id === 'tickle' ? ' rub' : ''); } else hand.classList.remove('on');
  }

  /* ---------- toys roll, bounce and get carried ---------- */
  function toys(dt) {
    things.forEach(t => {
      if (t.tick) t.tick(dt, now); if (!t.toy) return; const o = t.obj;
      if (carry && carry.t === t) { const b = o.position.clone(); o.position.x = damp(o.position.x, carry.to.x, 18, dt); o.position.y = damp(o.position.y, carry.to.y, 18, dt); o.position.z = damp(o.position.z, carry.to.z, 14, dt); carry.v.lerp(o.position.clone().sub(b).multiplyScalar(1 / Math.max(dt, .004)), .4); o.rotation.set(0, 0, clamp(-carry.v.x * .12, -.5, .5)); carry.over = !!overGirl(); if (carry.over && !carry.was) { girl.do('reach', 700); Snd.tone(700, .08, 'sine', .07); } else if (carry.over && girl.act && girl.act.name === 'reach') girl.act.t = Math.min(girl.act.t, .3); carry.was = carry.over; return; }
      if (held === t) { t.k = Math.min(1, t.k + dt * 3); const p = bone('chest', 0, t.id === 'ball' ? -.03 : -.06, t.id === 'ball' ? .285 : .235), k = smooth(0, 1, t.k); o.position.lerpVectors(t.fromPos, p, k); o.position.y += Math.sin(k * PI) * .12; tq.setFromEuler(te.set(0, girl.yaw + girl.spinA, 0)); if (girl.hugT > 0) tq.multiply(tr.setFromEuler(te.set(0, 0, Math.sin(now * 5) * .10))); o.quaternion.slerpQuaternions(t.fromQ, tq, k); t.pos.copy(o.position); return; }
      const v = t.v, p = t.pos; if (p.y > t.r + .002 || v.lengthSq() > .0004) {
        v.y -= 9 * dt; p.addScaledVector(v, dt); if (p.y < t.r) { p.y = t.r; if (v.y < -.9) { Snd.thud(clamp(-v.y / 4)); if (t.land && t.id === 'teddy') burst(p, 4, .6); t.land = false; v.y *= t.roll ? -.62 : -.28; } else v.y = 0; const f = Math.exp(-(t.roll ? 1.1 : 7) * dt); v.x *= f; v.z *= f; }
        const x0 = -3.5, x1 = 3.12; if (p.x < x0) { p.x = x0; v.x = Math.abs(v.x) * .6; } if (p.x > x1) { p.x = x1; v.x = -Math.abs(v.x) * .6; } if (p.z < .2 && p.y < .9) { p.z = damp(p.z, .2, 12, dt); v.z = Math.abs(v.z) * .5; } if (p.z > 1.55) { p.z = 1.55; v.z = -Math.abs(v.z) * .5; }
        if (t.roll) { tq.setFromEuler(te.set(v.z * dt / t.r, 0, -v.x * dt / t.r)); o.quaternion.premultiply(tq); } else { o.rotation.x = damp(o.rotation.x, 0, 8, dt); o.rotation.y = damp(o.rotation.y, 0, 5, dt); o.rotation.z = damp(o.rotation.z, 0, 8, dt); }
      }
      const dx = p.x - girl.pos.x, dz = p.z - girl.pos.z, d = Math.hypot(dx, dz); if (d < t.r + .16 && p.y < .5 && girl.pos.y < .1 && girl.vel > .2) { v.x += dx / (d || 1) * 1.1; v.z += dz / (d || 1) * .7; if (t.roll) { v.y = 1; } }
      o.position.copy(p);
    });
  }
  const tq = new THREE.Quaternion(), tr = new THREE.Quaternion(), te = new THREE.Euler();

  /* ---------- a happy tune for dancing ---------- */
  const TUNE = [0, 4, 7, 4, 9, 7, 4, 7, 5, 9, 12, 9, 7, 4, 2, 4], BASS = [0, 0, -3, -3, 5, 5, -5, -5]; let bi = -1;
  function band(dt) { T.radio.beat = damp(T.radio.beat, music > 0 ? 1 : 0, 6, dt); if (music <= 0) { bi = -1; return; } music -= dt; beat += dt; const i = Math.floor(beat * 4); if (i !== bi) { bi = i; const n = f => 523 * Math.pow(2, f / 12); Snd.tone(n(TUNE[i % 16]), .20, 'triangle', .09); if (i % 2 === 0) Snd.tone(n(BASS[(i >> 1) % 8] - 24), .26, 'sine', .15); if (i % 4 === 2) Snd.tone(1900, .035, 'square', .014); if (i % 4 === 0) burst(new Vector3(-.5, 1.25, -1.7), 2, 1, .1); } if (music <= 0) { music = 0; if (busyWith === 'radio') busyWith = null; girl.do('cheer', 1000); } }

  /* ---------- every frame ---------- */
  let last = 0, acc = 0, frames = 0, slow = 0, stepPh = 0, moveAt = 0, waited = false; const fps = $('#fps'), Q = [dpr, 1.5, 1.25, 1].filter((q, i) => !i || q < dpr); let ql = 0;
  function step(dt) {
    now += dt; if (mode === null) idle += dt; else idle = 0;
    for (let i = 0; i < seq.length; i++) if (seq[i].at <= now) { const s = seq.splice(i--, 1)[0]; s.f(); }
    if (mode === 'pan' && P.a && P.a.panned && now - P.a.still > .28 && P.a.dir && !focusTo) hold = P.a.dir;
    if (mode === 'press' && P.a && P.a.part && now - P.a.t > .45) { P.a.t = now; touch(P.a.part === 'nose' ? 'head' : P.a.part, true); mode = 'rub'; }
    if (tween) { const w = tween; w.t = Math.min(1, w.t + dt / w.d); girl.pos.lerpVectors(w.a, w.b, smooth(0, 1, w.t)); girl.pos.y += Math.sin(w.t * PI) * w.h; if (w.t >= 1) { tween = null; Snd.thud(.6); girl.turn = 0; if (w.done) w.done(); } }
    // you look somewhere else: she comes too. She never waits in front of things to press
    if (!busyWith && !tween && !girl.goal && mode === null && !camV && girl.pos.y < .05) {
      const hw = halfW(girl.pos.z), dx = girl.pos.x - camX; if (!follow && Math.abs(dx) > hw - .25) { if (!waited) { waited = true; moveAt = now + .35; } if (now > moveAt) { waited = false; const f = FREE.filter(p => Math.abs(p[0] - camX) < hw - .45), t = f.sort((a, b) => Math.abs(a[0] - girl.pos.x) - Math.abs(b[0] - girl.pos.x))[0] || [camX - Math.sign(camX - girl.pos.x) * Math.max(0, hw - .6), .5]; go(t[0], t[1], () => girl.do('wave', 1300), { yaw: 0 }); follow = false; } }
      else { waited = false; if (now - lastUse > 5 && idle > 3.5 && !girl.busy && !FREE.some(p => Math.hypot(p[0] - girl.pos.x, p[1] - girl.pos.z) < .3)) { const f = FREE.filter(p => Math.abs(p[0] - camX) < hw - .35).sort((a, b) => Math.abs(a[0] - girl.pos.x) - Math.abs(b[0] - girl.pos.x))[0]; if (f) { go(f[0], f[1], null, { yaw: 0 }); lastUse = now; } } }
      if (idle > 3 && !girl.busy && !girl.goal && Math.random() < dt * .10) girl.do(pick(['curl', 'wave', 'cheer']), 1300);
    }
    if (girl.vel > .5) { const ph = Math.floor(girl.phase / PI + .5); if (ph !== stepPh) { stepPh = ph; Snd.step(); } }
    if (flyT) { flyT += dt; const f = flyT, k = smooth(0, 1.6, f), out = smooth(7.5, 9, f); fly.position.set(lerp(lerp(-.6, girl.pos.x + Math.sin(f * 1.4) * .62, k), -.6, out), lerp(lerp(2.2, 1.95 + Math.sin(f * 2.3) * .14, k), 2.3, out), lerp(lerp(-2.05, girl.pos.z + Math.cos(f * 1.4) * .5 + .15, k), -2.05, out)); fly.rotation.y = Math.sin(f * 1.4) * 1.2; wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (.2 + Math.abs(Math.sin(f * 13)) * 1.1); }); if (f > 9) { flyT = 0; fly.visible = false; } }
    // eyes: on the toy, the butterfly, your finger, or you
    const look = carry ? carry.t.obj.position : flyT > .6 ? fly.position : now - seeT < 1.6 ? see : cam.position; girl.lookAt = (girl.lookAt || new Vector3(0, 1.4, 5)).lerp(look, 1 - Math.exp(-9 * dt));
    girl.update(dt); toys(dt); band(dt); tickParts(dt); camera(dt); girl.group.updateMatrixWorld(true);
  }
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; if (raw > 1 || raw <= 0) return; step(Math.min(raw, .05)); think(raw);
    if (shots.length && drawer.classList.contains('on')) { if ((frames & 1) === 0) snap(shots.shift()); }
    gl.info.reset(); gl.render(scene, cam);
    acc += raw; frames++; if (acc > 1) { const f = frames / acc; fps.textContent = Math.round(f); acc = frames = 0; // struggling? make the picture a little softer, never slower
      slow = f < 50 && now > 3 && !shots.length ? slow + 1 : 0; if (slow >= 3) { slow = 0; if (ql < Q.length - 1) { dpr = Q[++ql]; size(); } else if (sun.castShadow && f < 40) sun.castShadow = false; } }
  }
  const snd = $('#snd'), drawSnd = () => { snd.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.500-4H4z" fill="currentColor"/>${Snd.on ? '<path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>' : '<path d="M16 9.500l5 5M21 9.500l-5 5"/>'}</svg>`; };
  snd.onclick = () => { Snd.on = !Snd.on; Snd.init(); drawSnd(); keep(); Snd.pop(); }; drawSnd();
  if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker && navigator.serviceWorker.register('sw.js').catch(() => { });
  requestAnimationFrame(t => { last = t; step(.016); gl.render(scene, cam); $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 700); girl.do('wave', 1900); requestAnimationFrame(frame); });
  window.T3D = { girl, look(x) { camX = x; camV = 0; follow = false; }, things: T, scr, use, step, gl, cam, get state() { return { camX, busyWith, held: held && held.id, open, hint: hint && hint.id, thought: thought && thought.t.id, mode, camV, dpr, x: girl.pos.x, z: girl.pos.z, act: girl.act && girl.act.name, info: { calls: gl.info.render.calls, tris: gl.info.render.triangles } }; }, bone, draw() { think(0); while (shots.length) snap(shots.shift()); gl.info.reset(); gl.render(scene, cam); } };
})();
