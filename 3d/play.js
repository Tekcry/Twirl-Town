/* Twirl Town 3D - how every activity works: a close-up, a tray of things to use, a gliding hand that shows what to do,
   a faded copy of the thing where it belongs, and progress you can see. An activity is a small story: await one step after another. */
'use strict';
(function () {
  const G = window.G3, K = window.K3, { clamp, lerp, smooth, damp, rnd } = K, { Vector3, Quaternion } = THREE, PI = Math.PI, TAU = PI * 2, V = G.V, Snd = G.Snd, $ = s => document.querySelector(s), QUIT = { quit: 1 };
  const dotsEl = $('#dots'), hand = G.hand, Z = new Vector3(0, 0, 1), q0 = new Quaternion(), q1 = new Quaternion(), m4 = new THREE.Matrix4();
  // the tray at the bottom
  let trayM = null; const tray = () => { if (trayM) return trayM; trayM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 }, uS: { value: new THREE.Vector2(200, 112) } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 vU; uniform vec2 uS; uniform float uA; void main(){ vec2 q=abs(vU*uS)-uS*.5+30.; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-30.; float a=smoothstep(1.,-1.,d), e=smoothstep(-5.,-3.,d); gl_FragColor=vec4(mix(vec3(1.,.965,.985),vec3(1.,.72,.86),e),a*uA); }' })); trayM.visible = false; G.scene.add(trayM); return trayM; };

  // she fades out of the picture while only the worktop matters, and back in when she is needed
  const veil = { k: 1, to: 1, w: 1 }; G.veil = veil;
  const going = []; G.shrink = (o, d = .28) => { if (!going.some(q => q.o === o)) going.push({ o, d, t: 0, s: o.scale.clone() }); }; // things left over at the end grow small, they do not blink out
  G.veilTick = dt => { for (let i = 0; i < going.length; i++) { const q = going[i]; q.t += dt; const k = Math.min(1, q.t / q.d); q.o.scale.copy(q.s).multiplyScalar(Math.max(.001, 1 - k * k)); if (k >= 1) { going.splice(i--, 1); if (q.o.parent) q.o.parent.remove(q.o); } } if (veil.k === veil.to && veil.w === veil.to) return; veil.w = veil.k; veil.k = clamp(veil.k + Math.sign(veil.to - veil.k) * dt / .28); const g = G.girl.group; g.visible = veil.k > .02; if (g.visible) g.traverse(m => { const u = m.isMesh && m.material && m.material.uni; if (u && u.uCut && m.material !== K.MAT.toon && m.material !== K.MAT.ink) u.uCut.value = veil.k >= 1 ? 1 : veil.k; }); };

  class Tool {
    constructor(P, o, opt) { Object.assign(this, { P, o, s: 1, tip: [0, 0], rest: 0, tilt: 0, direct: false, on: true }, opt); this.g = new THREE.Group(); this.i = new THREE.Group(); this.g.add(this.i); this.i.add(o); o.traverse(m => { m.castShadow = false; }); G.scene.add(this.g); this.st = 'tray'; this.rz = this.rest; this.k = 0; this.wob = rnd(0, 6); this.vis = .01; this.dim = 0; const b = G.boxOf(this.i), c = b.getSize(V()); this.size = Math.max(c.x, c.y, .04); this.mid = b.getCenter(V()); this.box = c; if (this.grip === undefined) { // the end away from the working end
      const tx = this.tip[0] - this.mid.x, ty = this.tip[1] - this.mid.y, side = Math.abs(tx) > Math.abs(ty) + .02 && c.x > c.y; this.grip = side ? { at: [tx > 0 ? b.min.x + Math.min(.05, c.x * .25) : b.max.x - Math.min(.05, c.x * .25), this.mid.y, 0], ax: [1, 0, 0], r: .013 } : ty < -.02 ? { at: [this.mid.x, b.max.y - Math.min(.06, c.y * .25), 0], ax: c.x < .1 && c.y > .2 ? [0, 1, 0] : null } : { at: [this.mid.x, b.min.y + Math.min(.05, c.y * .3), 0] };
    } P.tools.push(this); }
    get tipW() { return this.i.localToWorld(V(this.tip[0], this.tip[1], 0)); }
    drop() { const i = this.P.tools.indexOf(this); if (i >= 0) this.P.tools.splice(i, 1); this.gone = true; }
    out() { this.drop(); this.P.fadeOut(this.g); }
  }

  G.play = (def, arg) => {
    const P = { tools: [], ticks: [], see: null, step: null, dead: false, junk: [], anim: [], hand: {}, t: 0, idle: 0, slotH: 118, dir: V(), right: V(), upv: V(), arg, G, K, V, Snd, girl: G.girl, props: K.PROP };
    const reject = []; const guard = p => new Promise((res, rej) => { if (P.dead) return rej(QUIT); reject.push(rej); p.then(v => { const i = reject.indexOf(rej); if (i >= 0) reject.splice(i, 1); P.dead ? rej(QUIT) : res(v); }, rej); });
    const cur = a => a.isVector3 ? a : typeof a === 'function' ? a() : a.isObject3D ? a.getWorldPosition(V()) : a;
    const px = () => G.size().H / (2 * G.TAN * Math.max(.2, P.dist)); // pixels in one metre, at the thing we look at

    /* ---------- moving things nicely ---------- */
    P.tween = (d, f, ease = 1) => guard(new Promise(res => P.anim.push({ t: 0, d, f: k => f(ease ? smooth(0, 1, k) : k), res })));
    P.wait = d => P.tween(d, () => 0);
    P.add = (o, at, s = 1, parent) => { (parent || G.scene).add(o); if (at) o.position.set(at.x, at.y, at.z); o.scale.setScalar(.001); P.junk.push(o); P.anim.push({ t: 0, d: .32, f: k => o.scale.setScalar(s * (.001 + .999 * (1 - Math.pow(1 - k, 3)) * (1 + .18 * Math.sin(k * PI)))) }); return o; }; // something appears with a little pop
    P.fadeOut = (o, d = .3) => { if (!o || o.userData.bye) return; o.userData.bye = 1; const s = o.scale.clone(); P.anim.push({ t: 0, d, fade: o, f: k => o.scale.copy(s).multiplyScalar(Math.max(.001, 1 - k * k)), end: () => o.parent && o.parent.remove(o) }); };
    P.moveTo = (o, to, { d = .45, h = .15, s = null, rot = null, parent = null } = {}) => { const a = o.position.clone(), b = cur(to).clone(), s0 = o.scale.x, r0 = o.quaternion.clone(), r1 = rot ? new Quaternion().setFromEuler(new THREE.Euler(...rot)) : r0; return P.tween(d, k => { o.position.lerpVectors(a, b, k); o.position.y += Math.sin(k * PI) * h; if (s != null) o.scale.setScalar(lerp(s0, s, k)); o.quaternion.slerpQuaternions(r0, r1, k); }); };
    P.look = (at, w, h, o = {}) => { const a = cur(at), L = G.look(a.x, a.y, a.z, w, h, Object.assign({ pad: o.tray === false ? 0 : P.slotH + 14 }, o)); P.track = typeof at === 'function' ? { L, at, t: P.t + 1.6 } : null; return P.wait(o.t == null ? .55 : o.t); };
    P.go = (pts, yaw = 0) => guard(new Promise(res => G.route(pts, res, yaw)));
    P.hop = (to, h) => guard(new Promise(res => G.hop(to, res, h)));
    P.do = (n, ms, o) => { G.girl.do(n, ms, o); return P.wait(ms / 1000); };
    P.wear = (outfit, hair) => { G.girl.over = outfit ? { outfit, hair } : G.base; G.girl.apply(); Snd.sparkle(); };
    P.say = (e, s) => { if (!P.solo) G.say(e, s); };
    P.hide = on => { P.solo = on; veil.to = on ? 0 : 1; return P.wait(on === (veil.k < .5) ? .01 : .3); };
    P.good = (at, big) => { G.burst(cur(at || G.pal()), big ? 26 : 12, big ? 1.8 : 1.1, .15); Snd.good(); };

    /* ---------- tools on the tray ---------- */
    P.tool = (o, opt = {}) => { const t = new Tool(P, typeof o === 'string' ? K.PROP[o](opt.c1, opt.c2) : o, opt); return t; };
    P.clear = () => { P.tools.slice().forEach(t => t.out()); };
    // something in the picture becomes a tool you can pick up
    P.take = (ob, opt = {}) => { const w = ob.getWorldPosition(V()), i = P.junk.indexOf(ob); if (i >= 0) P.junk.splice(i, 1); ob.position.set(0, 0, 0); ob.rotation.set(0, 0, 0); ob.scale.setScalar(1); if (ob.parent) ob.parent.remove(ob); const t = P.tool(ob, opt); t.sc = 1; t.vis = 1; t.g.position.copy(w); return t; };
    P.finish = t => { if (!t.gone) t.out(); };
    // take a tool out of your hand and leave it somewhere in the picture
    P.put = (t, to, o = {}) => { t.drop(); t.g.updateMatrixWorld(true); const ob = t.o; ob.updateWorldMatrix(true, false); const p = ob.getWorldPosition(V()), q = ob.getWorldQuaternion(new Quaternion()), s = ob.getWorldScale(V()).x; G.scene.add(ob); ob.position.copy(p); ob.quaternion.copy(q); ob.scale.setScalar(s); G.scene.remove(t.g); P.junk.push(ob); return P.moveTo(ob, to, Object.assign({ d: .3, h: .06, s: 1, rot: [0, 0, 0] }, o)).then(() => ob); };

    /* ---------- one hands-on step ----------
       tool  : one tool or several (any of them may be used)
       at    : where it is used (a point, an object or a function giving a point)
       r     : how close is close enough (metres)
       on    : (dt, moved, tool) => how much was done; need = how much is enough; show(p) draws the progress
       near  : how the tool tips when it is in the right place
       finger: true when no tool is needed, only a finger */
    const run = st => { P.step = Object.assign({ t: P.t, amt: 0, need: 1, r: .1, idle: 0, shown: 0 }, st); P.idle = 0; if (P.step.tool && !Array.isArray(P.step.tool)) P.step.tool = [P.step.tool]; if (!P.step.tool && /rub|hold/.test(P.step.kind)) { P.step.finger = 1; P.step.tool = null; } P.tools.forEach(t => { t.on = !P.step.tool || P.step.tool.includes(t); }); if (P.step.show) P.step.show(0); mkGhost(P.step); return guard(new Promise(res => { P.step.res = res; })); };
    const mkGhost = st => { let g = st.ghost; if (g === false || !st.tool && !g) return; const t = st.tool && st.tool[0]; if (g && g.isObject3D) { st.gh = K.ghost(g); } else if (t) { st.gh = K.ghost(t.o); st.ghT = t; } if (!st.gh) return; st.gh.visible = false; G.scene.add(st.gh); };
    const end = v => { const st = P.step; if (!st) return; P.step = null; if (st.gh) { const g = st.gh; P.anim.push({ t: 0, d: .2, f: k => { g.cut.value = (st.gc || .3) * (1 - k); }, end: () => G.scene.remove(g) }); } hand.classList.remove('on'); st.res(v); };
    const add = n => { const st = P.step; if (!st || !(n > 0)) return; st.idle = 0; st.amt = Math.min(st.need, st.amt + n); if (st.show) st.show(st.amt / st.need); if (st.amt >= st.need - 1e-6) end(P.held || P.own && P.own.t); };
    P.use = run; P.endStep = end;
    // bring it there and it settles in by itself
    P.place = (tool, at, { r = .17, to = null, keep = true, rot = [0, 0, 0], s = 1, h = .08, ghost, near, lift } = {}) => run({ kind: 'place', tool, at, r, ghost, near, instant: 1, lift }).then(async t => { P.held = null; Snd.pop(); if (!keep) { t.out(); return t; } const ob = await P.put(t, to || at, { rot, s, h }); Snd.thud(.6); return ob; });
    // hold it there: pouring, squeezing, spraying, feeding
    P.pour = (tool, at, sec, o = {}) => run(Object.assign({ kind: 'hold', tool, at, r: .14, need: sec, near: { rz: 1.9 }, on: dt => dt }, o));
    // rub to and fro. need = metres to rub
    P.rub = (tool, at, need, o = {}) => run(Object.assign({ kind: 'rub', tool, at, r: .13, need, on: (dt, mv) => Math.min(mv, .12) }, o));
    // her hands: P.hand.L / .R = { at, ax, dir, curl } - see phys.js. free() lets go
    P.free = () => { P.hand = {}; };
    // several spots, each fades as it is rubbed
    P.rubMany = (tool, spots, o = {}) => { const left = spots.map(() => 1), per = o.per || .35; return run(Object.assign({ kind: 'rub', tool, r: o.r || .09, need: spots.length, at: () => { const i = left.findIndex(v => v > 0); return cur(spots[Math.max(0, i)]); }, any: spots, on: (dt, mv, t, tip) => { let d = 0; const s0 = G.scr(tip); spots.forEach((p, i) => { if (left[i] <= 0) return; const s = G.scr(cur(p)); if (Math.hypot(s.x - s0.x, s.y - s0.y) < Math.max(26, (o.r || .09) * px())) { const n = Math.min(left[i], Math.min(mv, .1) / per); left[i] -= n; if (left[i] < .02) { d += left[i]; left[i] = 0; if (o.done) o.done(i, cur(p)); } d += n; if (o.each) o.each(i, left[i]); } }); return d; } }, o)); };
    // tap a thing on the tray (or the place it goes) and it does its job by itself
    P.pick = (tools, o = {}) => { const L = tools.filter(t => !t.gone), q = P.queued; P.queued = null; if (q && P.t - q.t < 1.6 && L.includes(q.b)) return P.wait(.01).then(() => q.b); return run(Object.assign({ kind: 'pick', tool: L, at: () => (L.find(t => !t.gone) || L[0]).g.getWorldPosition(V()), ghost: false }, o)); };
    P.auto = async (t, at, sec, { rz = 0, show, fx, keep } = {}) => { t.st = 'auto'; t.goal = { at, rz }; await P.wait(.26); await P.tween(sec, k => { if (show) show(k); if (fx) fx(t.tipW, k); }, 0); if (!keep) t.out(); };
    // press down through it: chopping. n cuts
    P.chop = (tool, at, n, o = {}) => { let up = true; return run(Object.assign({ kind: 'chop', tool, at, r: .20, need: n, down: 1, near: { rz: 0 }, on: (dt, mv, t, tip) => { const a = G.scr(cur(P.step.at)), b = G.scr(tip), dy = (b.y - a.y) / px(); if (up && dy > -.045) { up = false; Snd.chop(); if (o.cut) o.cut(Math.round(P.step.amt) + 1); return 1; } if (!up && dy < -.085) up = true; return 0; }, hit: t => { const st = P.step, p0 = P.t; t.st = 'auto'; t.goal = { at: () => cur(st.at).clone().add(V(0, .10 * Math.max(0, 1 - Math.abs((P.t - p0) / .30 - .3) * 1.4), 0)), rz: 0 }; P.wait(.30).then(() => { if (!t.gone && t.st === 'auto') t.st = 'tray'; if (P.step !== st) return; Snd.chop(); if (o.cut) o.cut(Math.round(st.amt) + 1); add(1); }).catch(() => 0); } }, o)); };
    // turn something round with a finger. show(p) turns the knob
    P.turn = (ob, at, turns, o = {}) => run(Object.assign({ kind: 'turn', finger: 1, at: at || ob, r: .16, need: Math.abs(turns), dirn: Math.sign(turns), ghost: false, base: ob.rotation[o.axis || 'z'], ob, tick: () => 0 }, o));
    // pull something along: a handle, lever, door, cord, plug, page. v = which way (metres, on the screen)
    P.pull = (at, v, o = {}) => run(Object.assign({ kind: 'pull', finger: 1, at, v, r: .16, need: 1, ghost: false }, o));
    // tap one of these
    P.tap = (list, o = {}) => run(Object.assign({ kind: 'tap', finger: 1, list: Array.isArray(list) ? list : [list], at: () => cur(P.step.list[0].at || P.step.list[0]), ghost: false, r: .14 }, o));

    /* ---------- fingers ---------- */
    const planeAt = (p, e, up) => { const n = P.dir, pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, p); return G.aim(e.x, e.y - up).intersectPlane(pl, V()); };
    P.down = e => {
      if (P.fin) return; P.f = { id: e.pointerId, x: e.clientX, y: e.clientY, e, moved: 0, lx: e.clientX, ly: e.clientY }; P.idle = 0; const st = P.step, x = e.clientX, y = e.clientY; if (P.grab && (P.f.toy = P.grab(x, y))) { if (st) st.idle = 0; return; } if (!st) { P.tools.forEach(t => { if (t.st !== 'tray') return; const s = G.scr(t.g.getWorldPosition(V())); if (Math.hypot(s.x - x, s.y - y) < Math.max(46, t.pxR || 0)) { P.queued = { b: t, t: P.t }; t.wob = 1; } }); return; }
      // the nearest usable tool under the finger; a tap near it is fine
      let b = null, bd = 1e9; P.tools.forEach(t => { if (!t.on || t.st === 'fly' || t.st === 'auto') return; const s = G.scr(t.g.getWorldPosition(V())), q = t.home ? G.scr(t.tipW) : s, d = Math.min(Math.hypot(s.x - x, s.y - y), Math.hypot(q.x - x, q.y - y)); if (d < (t.home ? 110 : Math.max(46, t.pxR || 0)) && d < bd) { bd = d; b = t; } });
      if (st.kind === 'pick') { if (!b && st.goal) { const a = G.scr(cur(st.goal)); if (Math.hypot(a.x - x, a.y - y) < 90) b = st.tool.find(t => !t.gone); } if (b) { Snd.pop(); end(b); } return; }
      if (!b && st.tool && st.kind !== 'tap') { if (st.tool.length === 1 && (st.tool[0].direct || P.solo) && [st.at].concat(Array.isArray(st.any) ? st.any : []).some(q => { const a = G.scr(cur(q)); return Math.hypot(a.x - x, a.y - y) < Math.max(76, st.r * px() * 1.5); })) b = st.tool[0]; } // touching the right place picks a drawing tool up
      if (b) { if (P.own) { P.own.t.st = 'tray'; P.own = null; } P.held = b; b.st = 'held'; b.wob = 0; Snd.pop(); st.idle = 0; if (b.home) { const q = G.scr(b.tipW); b.off = { x: q.x - x, y: q.y - y }; } return; }
      if (st.kind === 'tap') { let best = null, d0 = 1e9; st.list.forEach((q, i) => { const s = G.scr(cur(q.at || q)), d = Math.hypot(s.x - x, s.y - y), R = Math.max(40, (q.r || st.r) * px()); if (d < R && d < d0) { d0 = d; best = i; } }); if (best != null) { Snd.pop(); st.list.length > 1 || end(best); if (P.step === st) end(best); } return; }
      if (st.finger) { const s = G.scr(cur(st.at)); P.f.x0 = x; P.f.y0 = y; P.f.a1 = st.amt; P.f.near = Math.hypot(s.x - x, s.y - y) < Math.max(st.kind === 'pull' ? 95 : 70, st.r * px() * 1.6); if (st.any === 1 || P.f.near) { P.f.on = true; P.f.a0 = st.amt; P.f.ang = Math.atan2(y - s.y, x - s.x); P.f.cx = s.x; P.f.cy = s.y; st.idle = 0; if (st.start) st.start(); } }
      if (st.kind === 'free') { P.f.on = true; }
    };
    P.move = e => {
      const f = P.f; if (!f || f.id !== e.pointerId) return; const dx = e.clientX - f.lx, dy = e.clientY - f.ly; f.lx = f.x = e.clientX; f.ly = f.y = e.clientY; f.e = e; f.moved += Math.hypot(dx, dy); if (f.toy) return; const st = P.step; if (!st) return; P.idle = 0;
      if (st.kind === 'turn' && f.on) { const a = Math.atan2(f.y - f.cy, f.x - f.cx); let d = a - f.ang; while (d > PI) d -= TAU; while (d < -PI) d += TAU; f.ang = a; const n = d * st.dirn / TAU; st.amt = clamp(st.amt + (n > 0 ? n : 0), 0, st.need); st.idle = 0; if (Math.abs(n) > 0 && Math.floor(st.amt * 8) !== st.clk) { st.clk = Math.floor(st.amt * 8); Snd.tone(620, .03, 'square', .02); } if (st.ob) st.ob.rotation[st.axis || 'z'] = st.base - st.amt * st.dirn * TAU * (st.gear || 1); if (st.show) st.show(st.amt / st.need); if (st.amt >= st.need) end(); }
      if (st.kind === 'pull' && f.on) { const L = Math.hypot(...st.v) * px(), ux = st.v[0] / Math.hypot(...st.v), uy = -st.v[1] / Math.hypot(...st.v); st.idle = 0; const p = st.any === 1 ? Math.max(st.amt, clamp((f.a1 || 0) + Math.hypot(e.clientX - f.x0, e.clientY - f.y0) / Math.min(L, 120), 0, 1)) : clamp(st.amt + (dx * ux + dy * uy) / Math.min(L, 210), 0, 1); st.amt = p; if (st.show) st.show(p); if (p >= .985) end(); }
      if (st.kind === 'rub' && st.finger && f.on !== undefined) { const c = planeAt(cur(st.at), f, 0); if (c) rubAt(c, Math.hypot(dx, dy) / px(), null); }
      if (st.kind === 'free' && f.on && st.move) st.move(f, dx, dy);
    };
    const rubAt = (tip, mv, t) => { const st = P.step; if (!st) return; const a = G.scr(cur(st.at)), b = G.scr(tip), near = st.any ? 1 : Math.hypot(a.x - b.x, a.y - b.y) < Math.max(38, st.r * px()); if (near) { if (st.fx) st.fx(tip, mv); add(st.on(0, mv, t, tip)); } };
    P.up = e => { const f = P.f; if (!f || f.id !== e.pointerId) return; P.f = null; if (f.toy) { P.letGo(f.toy, f); return; } const st = P.step; if (P.held) { const t = P.held; P.held = null; if (!t.gone && t.st === 'held') { if (st && st.free && t.isNear && f.moved >= 12) { t.land = t.tipW; t.st = 'fly'; end(t); return; } t.st = 'tray'; if (f.moved < 12 && st && st.hit && st.tool.includes(t)) st.hit(t); if (f.moved < 12 && st && /hold|place/.test(st.kind) && st.tool.includes(t)) self(t, st); } } if (st && st.kind === 'free' && st.up) st.up(f); if (st && st.kind === 'pull' && (st.amt > (st.any === 1 ? .22 : .55) || st.any === 1 && f.near && f.moved < 12)) { const a9 = st.amt; P.tween(.12 + .22 * (1 - a9), k => st.show && st.show(lerp(a9, 1, k))).catch(() => 0); if (P.step === st) end(); } };

    /* ---------- the hand that shows what to do ---------- */
    P.guide = dt => {
      const st = P.step; if (!st || P.held || (P.f && (P.f.on || P.f.toy)) || st.nohint) { hand.classList.remove('on'); if (st && st.gh && P.held) ghost(st, dt, 1); else if (st && st.gh) ghost(st, dt, 0); return; }
      st.idle += dt; const w = st.idle - .5; if (st.gh) ghost(st, dt, w > 0 ? 1 : 0); if (w < 0) { hand.classList.remove('on'); return; } const c = (w % 3.4) / (st.circle ? 2.4 : 2.2), on = c < 1.0; const th = P.toyHint && Math.floor(w / 3.4) % 4 === 0 && P.toyHint(); if (th) { const a = G.scr(th[0]), b = G.scr(th[1]), k = smooth(.14, .74, c); hand.style.transform = `translate(${(lerp(a.x, b.x, k) - 18).toFixed(1)}px,${(lerp(a.y, b.y, k) - Math.sin(k * PI) * 30).toFixed(1)}px)`; hand.className = (on ? 'on' : '') + ' still'; return; } const B = G.scr(cur(st.gpos || st.at)); let x, y, cls = '';
      if (st.kind === 'tap' || st.kind === 'pick') { x = B.x; y = B.y; } else if (st.kind === 'turn') { const a = -PI / 2 + st.dirn * clamp(c, 0, 1) * TAU * .8, R = Math.max(34, .07 * px()); x = B.x + Math.cos(a) * R; y = B.y + Math.sin(a) * R; cls = ' still'; } else if (st.kind === 'pull') { const k = smooth(.1, .85, c), m = Math.min(1, 200 / (Math.hypot(...st.v) * px())); x = B.x + st.v[0] * px() * m * k; y = B.y - st.v[1] * px() * m * k; cls = ' still'; } else if (st.finger) { x = B.x + (st.kind === 'rub' ? Math.sin(c * TAU * 2) * 34 : 0); y = B.y; cls = ' still'; if (st.hint) { const q = st.hint(clamp(c)); x = q.x; y = q.y; } }
      else { const t = st.tool.find(q => !q.gone) || st.tool[0]; if (!t) return; const A = G.scr(t.g.getWorldPosition(V())), k = smooth(.12, .72, c), e = c > .72 && /rub|chop/.test(st.kind) ? 1 : 0; x = lerp(A.x, B.x, k) + (st.kind === 'rub' && e ? (st.circle ? Math.cos((c - .72) * 24) * 26 : Math.sin((c - .72) * 45) * 22) : 0); y = lerp(A.y, B.y, k) - Math.sin(k * PI) * 26 + (st.kind === 'chop' && e ? -Math.abs(Math.sin((c - .72) * 24)) * 34 : st.circle && e ? Math.sin((c - .72) * 24) * 20 : 0); cls = ' still'; if (st.way) { const p = G.scr(st.way(0)), k1 = smooth(.05, .35, c); if (c < .35) { x = lerp(A.x, p.x, k1); y = lerp(A.y, p.y, k1); } else { const q = G.scr(st.way(smooth(.38, .95, c))); x = q.x; y = q.y; } } if (st.gh || st.way) y += G.liftNow() * (st.way ? smooth(.05, .35, c) : k); if (c < .1) t.wob = Math.max(t.wob, .6); t.show = on && k > 0 && k < 1; }
      hand.style.transform = `translate(${(x - 18).toFixed(1)}px,${y.toFixed(1)}px)`; hand.className = (on ? 'on' : '') + cls;
    };
    // a faded copy of the thing, waiting where it belongs
    function ghost(st, dt, want) { const g = st.gh, k = st.gc = damp(st.gc || 0, want ? .34 + .10 * Math.sin(P.t * 3.4) : 0, 6, dt); g.visible = k > .02; g.cut.value = k; if (st.ghT) { const t = st.ghT, a = cur(st.at), s = t.s, rz = st.near && st.near.rz != null ? st.near.rz : t.tilt; q0.copy(G.cam.quaternion).multiply(q1.setFromAxisAngle(Z, rz)); g.quaternion.copy(q0); g.scale.setScalar(s); const o = V(t.tip[0], t.tip[1], 0).multiplyScalar(s).applyQuaternion(q0); g.position.copy(a).sub(o); if (st.gpos) { g.position.copy(cur(st.gpos)); g.quaternion.set(0, 0, 0, 1); } g.position.addScaledVector(P.dir, .04); } }

    // whatever is in use, she holds it: the nearest hand goes to its handle
    const sin2 = Math.sin, hold = () => { G.girl.eat = P.mouth ? 1 : 0; if (P.solo) { G.girl.ik = {}; return; } let far = 0; const ik = {}; ['L', 'R'].forEach(s => { if (P.hand[s]) ik[s] = P.hand[s]; }); P.tools.forEach(t => { const use = P.held === t || t.st === 'auto' || t.home; if (!use || !t.grip) { if (!use && !t.fix) t.side = null; return; } t.g.updateMatrixWorld(true); const h = t.grip, p = t.i.localToWorld(V(...h.at)); if (!t.side) { t.side = p.distanceTo(G.shoulder('L')) < p.distanceTo(G.shoulder('R')) ? 'L' : 'R'; if (ik[t.side]) t.side = t.side === 'L' ? 'R' : 'L'; } if (ik[t.side]) return; t.hk = t.hk || { curl: h.curl == null ? .85 : h.curl, max: h.max || 1.38, fast: 40, on: h.on === 0 ? null : t.i, wrap: 1, up: h.up }; t.hk.at = p; if (h.ax) t.hk.ax = V(...h.ax).applyQuaternion(t.g.quaternion); if (P.bench) { t.hk.max = 1.75; far = Math.max(far, p.distanceTo(G.shoulder(t.side))); } ik[t.side] = t.hk; if (h.two) { const o = t.side === 'L' ? 'R' : 'L', q = t.i.localToWorld(V(...h.two)), a = p.x > q.x === (t.side === 'L'); if (!ik[o]) ik[o] = Object.assign({}, t.hk, { at: a ? q : p }); if (!a) ik[t.side] = Object.assign({}, t.hk, { at: q }); } }); if (P.bench) P.lean = damp(P.lean || 0, far > .34 && !P.mouth ? clamp((far - .30) / .30) : 0, 7, 1 / 60); G.girl.ik = ik; };
    /* ---------- every frame ---------- */
    P.tick = dt => {
      P.t += dt; if (P.dead) return; if (P.track) { const q = P.track, a = q.at(); q.L.x = a.x; q.L.y = a.y; q.L.z = a.z; if (P.t > q.t) P.track = null; }
      for (let i = 0; i < P.anim.length; i++) { const a = P.anim[i]; a.t += dt; const k = Math.min(1, a.t / a.d); a.f(k); if (k >= 1) { P.anim.splice(i--, 1); if (a.end) a.end(); if (a.res) a.res(); } }
      { const L = G.view(); if (L) K.HOUSE.R.forEach(R => R.items.forEach(e => { if (e === arg || e.f.mount !== 'floor') return; const z = e.q.z + e.f.d * e.q.s * .3; e.hide = z > Math.max(L.z, -.4) && Math.abs(R.X + e.q.x - L.x) < L.w * .6 + e.f.w * .5 || (e.q.z > -.75 && Math.hypot(R.X + e.q.x - G.girl.pos.x, e.q.z - G.girl.pos.z) < .5); })); } // whatever stands in front steps out of the picture
      if (P.own) { const { t, st } = P.own; if (P.step !== st || t.gone) { if (!t.gone && t.st === 'auto') t.st = 'tray'; P.own = null; } else if ((P.own.w -= dt) < 0) { st.idle = 0; t.isNear = true; if (st.kind === 'place') { t.st = 'fly'; end(t); } else { if (st.fx) st.fx(t.tipW, dt); add(st.on(dt, 0, t, t.tipW)); } } }
      if (P.wig) P.wig.rotation.z = Math.sin(P.t * 15) * .12 * Math.max(0, Math.sin(P.t * 2.6)) ** 4;
      if (P.f && !P.held && !P.f.toy && !(P.f.on && P.step && P.step.finger)) { const w = G.wet.pools.find(q => q.swim); if (w && P.f.wx !== P.f.x + P.f.y) { P.f.wx = P.f.x + P.f.y; const pl = new THREE.Plane(new Vector3(0, 1, 0), -w.y()), h = G.aim(P.f.x, P.f.y).intersectPlane(pl, V()); if (h && Math.abs(h.x - w.x) < w.rx && Math.abs(h.z - w.z) < w.rz) { w.water.poke(h, -.7, .09); if (Math.random() < .5) G.wet.splash(h, 3, 1.3, .03); if (Math.random() < .12) Snd.water(); } } } // splash the bath with a finger
      for (const f of P.ticks) f(dt); if (P.every) P.every(dt, P.t); if (P.step && P.step.tick) P.step.tick(dt); if (P.step && P.step.need && P.step.kind !== 'free' && P.step.amt >= P.step.need) end(P.held || P.own && P.own.t);
    };
    // a quick tap is enough: the thing goes there and does its job by itself
    const self = P.self = (t, st) => { t.st = 'auto'; t.goal = { at: () => cur(st.at), rz: st.near && st.near.rz != null ? st.near.rz : t.tilt }; P.own = { t, st, w: .3 }; };
    P.after = dt => { // tools follow the camera, so this happens last
      const cam = G.cam, { W, H } = G.size(); P.dir.set(0, 0, 1).applyQuaternion(cam.quaternion); P.right.set(1, 0, 0).applyQuaternion(cam.quaternion); P.upv.set(0, 1, 0).applyQuaternion(cam.quaternion); P.dist = G.dist(); const st = P.step, n = P.tools.filter(t => t.st !== 'set' && t.st !== 'auto' && !t.home && !t.park).length, dT = P.dist * .5, uT = H / (2 * G.TAN * dT), pitch = Math.min(118, (W - 24) / Math.max(1, n)), big = Math.min(92, pitch * .86);
      const T = tray(), wantTray = n > 0 && !P.fin ? 1 : 0; P.tk = damp(P.tk || 0, wantTray, 8, dt); T.visible = P.tk > .02; const at = (sx, sy, d) => cam.position.clone().addScaledVector(P.dir, -d).addScaledVector(P.right, (sx - W / 2) / (H / (2 * G.TAN * d))).addScaledVector(P.upv, (H / 2 - sy) / (H / (2 * G.TAN * d))); const yT = H - 66 - (P.sab || 0);
      if (T.visible) { P.tw = damp(P.tw || 200, n * pitch + 26, 8, dt); T.position.copy(at(W / 2, yT + (1 - P.tk) * 160, dT * 1.04)); T.quaternion.copy(cam.quaternion); const u = H / (2 * G.TAN * dT * 1.04); T.scale.set(P.tw / u, 112 / u, 1); T.material.uniforms.uS.value.set(P.tw, 112); T.material.uniforms.uA.value = .86 * P.tk; }
      let i = 0; P.tools.forEach(t => {
        const held = P.held === t; let to, s, rz; if (t.st === 'set') return; const slot = t.st === 'auto' || t.home || t.park ? i : i++; if (t.flat) t.i.rotation.x = damp(t.i.rotation.x, t.st === 'tray' ? t.flat : 0, 12, dt); t.vis = damp(t.vis, 1, 9, dt); const fit = Math.min(big / Math.max(t.box.x, .01), 92 / Math.max(t.box.y, .01));
        if (t.st === 'auto') { t.k = damp(t.k, 1, 14, dt); s = t.s; rz = t.goal.rz; to = cur(t.goal.at).clone().addScaledVector(P.dir, .06).sub(V(t.tip[0], t.tip[1], 0).multiplyScalar(s).applyQuaternion(q0.copy(cam.quaternion).multiply(q1.setFromAxisAngle(Z, t.rz)))); }
        else if (held && P.f && st) {
          const a = cur(st.at), up = G.lift(P.f.e), c = t.home && t.off && G.clear(t.off, P.f.e, dt) ? planeAt(a.clone().addScaledVector(P.dir, st.lift == null ? .04 : st.lift), { x: P.f.x + t.off.x, y: P.f.y + t.off.y }, 0) : planeAt(a.clone().addScaledVector(P.dir, st.lift == null ? .10 : st.lift), P.f, up); if (!c) return; const sa = G.scr(a), tw = t.tipW, sb = G.scr(tw), D = Math.hypot(sa.x - sb.x, sa.y - sb.y), R = Math.max(st.kind === 'rub' ? 38 : 46, st.r * px()), near = st.any ? D < R * 2.2 : D < R; t.isNear = near;
          rz = near && st.near && st.near.rz != null ? st.near.rz : t.tilt; s = t.s; const o = V(t.tip[0], t.tip[1], 0).multiplyScalar(s).applyQuaternion(q0.copy(cam.quaternion).multiply(q1.setFromAxisAngle(Z, t.rz))); to = c.sub(o); if (near && st.kind === 'hold') to.lerp(a.clone().addScaledVector(P.dir, .08).sub(o), .55); // helps small hands
          const old = t.lt || tw.clone(), mv = tw.distanceTo(old); t.lt = tw.clone(); P.see = (P.see || V()).copy(tw); if (near || st.any) { if (st.kind === 'place') { t.stay = (t.stay || 0) + dt; if (t.stay > .06 && !st.free) { P.held = null; t.st = 'fly'; end(t); return; } } else if (st.kind === 'hold') { if (near) { if (st.fx) st.fx(tw, dt); add(st.on(dt, mv, t, tw)); } } else if (st.kind === 'rub') { if (mv > .0004) { if (st.fx && near) st.fx(tw, mv); add(st.on(dt, mv, t, tw)); } } else add(st.on(dt, mv, t, tw)); } else { t.stay = 0; if (st.off) st.off(); }
          if (st.held) st.held(t, near, dt); t.k = damp(t.k, 1, 14, dt);
        } else if (t.park) { // it waits in the picture, where it belongs
          t.lt = null; t.stay = 0; t.isNear = false; s = t.s; const w = t.on && st ? 1 : 0, hop = w * Math.max(0, Math.sin(P.t * 2.4 + t.wob)) ** 8; rz = t.rest + w * Math.sin(P.t * 17) * .05 * hop; to = cur(t.park).clone().add(V(0, hop * .018, 0)).sub(V(t.tip[0], t.tip[1], 0).multiplyScalar(s).applyQuaternion(q0.copy(cam.quaternion).multiply(q1.setFromAxisAngle(Z, t.rz)))); t.k = damp(t.k, 1, 14, dt); t.pxR = t.pxR || 78;
        } else if (t.home) { // she keeps it in her hand
          t.lt = null; t.stay = 0; t.isNear = false; s = t.s; rz = t.rest + (t.on && st ? sin2(P.t * 5) * .05 : 0); to = cur(t.home).clone().sub(V(t.tip[0], t.tip[1], 0).multiplyScalar(s).applyQuaternion(q0.copy(cam.quaternion).multiply(q1.setFromAxisAngle(Z, t.rz)))); t.k = damp(t.k, 1, 14, dt);
        } else { t.lt = null; t.stay = 0; t.isNear = false; const sx = W / 2 + (slot - (n - 1) / 2) * pitch; to = at(sx, yT, dT); s = fit / uT * (t.on ? 1 : .8); rz = t.rest; t.k = damp(t.k, 0, 14, dt); t.pxR = big * .55; const w = t.on && st ? 1 : 0; t.wob = Math.max(0, t.wob - dt * .8); const hop = w * Math.max(0, Math.sin(P.t * 2.6 + slot * .9)) ** 6; to.addScaledVector(P.upv, (hop * 9 + Math.sin(P.t * 2 + slot) * 1.5) / uT); rz += w * (Math.sin(P.t * 17) * .10 * hop + Math.sin(P.t * 15) * .16 * Math.min(1, t.wob)); const m = t.mid.clone().multiplyScalar(s).applyQuaternion(q0.copy(cam.quaternion).multiply(q1.setFromAxisAngle(Z, t.rz))); to.sub(m); if (!t.on) to.addScaledVector(P.dir, -.002); }
        if (held !== t.wasH) { t.wasH = held; t.hs = 0; } t.hs = (t.hs || 0) + dt; const ease = held ? smooth(0, .24, t.hs) : 1; const first = !t.sc; if (first) { t.sc = s; t.g.position.copy(to); if (!t.home && !t.park) t.g.position.addScaledVector(P.upv, -120 / uT); } t.sc = damp(t.sc, s, 16, dt); t.rz = damp(t.rz, rz, 12, dt); const fol = held ? lerp(11, t.direct || (st && st.direct) ? 60 : 26, ease) : t.from && t.hs < .9 ? 8 : t.home ? 14 : 24, tv = t.v || (t.v = [0, 0, 0]); ['x', 'y', 'z'].forEach((n, j) => { const a = t.g.position; if (held) { const b = a[n]; a[n] = damp(b, to[n], fol, dt); tv[j] = clamp((a[n] - b) / Math.max(dt, .004), -3, 3); } else a[n] = K.glide(a[n], tv, j, to[n], fol, dt); }); t.g.quaternion.copy(cam.quaternion).multiply(q1.setFromAxisAngle(Z, t.rz)); const sq = held ? 1 + .04 * Math.sin(P.t * 12) * (t.isNear ? 1 : 0) : 1; t.g.scale.set(t.sc * t.vis * sq, t.sc * t.vis / sq, t.sc * t.vis);
      });
      hold(); if (!P.held) { if (P.step && P.f && P.f.on) P.see = cur(P.step.at).clone(); else if (!P.keepSee) P.see = null; }
    };

    /* ---------- how far along, and a little cheer at the end ---------- */
    P.dots = (n, i) => { if (dotsEl.childElementCount !== n) { dotsEl.textContent = ''; for (let k = 0; k < n; k++) dotsEl.append(document.createElement('i')); } [...dotsEl.children].forEach((d, k) => { d.className = k < i ? 'ok' : k === i ? 'now' : ''; }); dotsEl.classList.add('on'); };
    // done! she is happy for a moment, and that is it
    P.yay = async (o = {}) => { P.clear(); dotsEl.classList.remove('on'); const g = G.girl; Snd.sparkle(); G.burst(G.pal(), 20, 1.6); g.do(o.how || 'cheer', 850); await P.wait(.85); };
    const tidy = () => { veil.to = 1; dotsEl.classList.remove('on'); P.tools.splice(0).forEach(t => { t.gone = true; G.shrink(t.g); }); if (P.step && P.step.gh) G.scene.remove(P.step.gh); P.step = null; const j = P.junk, o = P.tools; P.junk = []; P.anim.forEach(a => a.fade ? G.shrink(a.fade) : a.end && a.end()); P.anim = []; j.forEach(x => x.parent && G.shrink(x)); if (trayM) trayM.visible = false; hand.className = ''; G.unphys(); };
    P.quit = () => { if (P.dead) return; P.dead = true; reject.splice(0).forEach(r => r(QUIT)); };
    (async () => { try { await null; await def.run(P, arg); P.done = true; } catch (e) { if (e !== QUIT) console.error(e); } P.dead = true; const her = G.girl, was = { p: her.pos.clone(), tilt: her.tilt, yaw: her.yaw }; try { if (def.off) def.off(P, P.done); } catch (e) { console.error(e); } tidy(); const out = P.leave; G.ended(); if (!P.moved) G.settle(was, !!out); if (out) { G.route(out, null, 0); } const nx = P.done && P.next; if (P.done && !P.noStar && G.reward) G.reward(); if (nx) nx(); })();
    return P;
  };
})();
