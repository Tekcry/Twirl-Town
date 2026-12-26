/* Twirl Town 3D - a cat and a dog that live in the house: they walk about, sit, nap, stretch, come when called and love to be stroked */
'use strict';
(function () {
  const K = window.K3, { clamp, lerp, smooth, damp, rnd, pick, mat, ball, tube, TAU } = K, { Vector3, Quaternion, Bone } = THREE, PI = Math.PI, sin = Math.sin, cos = Math.cos, V = (x, y, z) => new Vector3(x, y, z), INK = '#3a2430', PINK = '#ff9fb8';
  const LEGS = ['FL', 'FR', 'HL', 'HR'], NAMES = ['hips', 'chest', 'head', 'eye', 'tong', 't1', 't2', 't3', ...LEGS.flatMap(l => ['u' + l, 'd' + l])], ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
  // sizes of each animal, in metres. L = both halves of a leg, bh = how high the back is, len = hips to shoulders
  const SZ = { cat: { L: .088, bh: .168, len: .20, w: .046, r: .068, head: [0, .115, .085], hr: .088, tail: .085, v: .52, name: 'cat' }, dog: { L: .110, bh: .208, len: .235, w: .056, r: .080, head: [0, .125, .10], hr: .098, tail: .062, v: .60, name: 'dog' } };

  /* ---------- how they look: one smooth skin over a few bones ---------- */
  function build(kind) {
    const S = SZ[kind], cat = kind === 'cat', A = cat ? '#aeb4c6' : '#fffaf2', B2 = cat ? '#fbfbff' : '#a8683f', DK = cat ? '#7f869c' : '#84492a', bones = {}, mk = (n, p, at) => { const b = bones[n] = new Bone(); b.name = n; b.position.set(...at); if (p) bones[p].add(b); return b; };
    mk('hips', null, [0, S.bh, -S.len / 2]); mk('chest', 'hips', [0, 0, S.len]); mk('head', 'chest', S.head); const ey = S.hr * .10, ez = S.hr * .80; mk('eye', 'head', [0, ey, ez]); mk('tong', 'head', [0, -S.hr * .44, S.hr * .98]);
    mk('t1', 'hips', [0, S.r * .35, -S.r * .75]); mk('t2', 't1', [0, 0, -S.tail]); mk('t3', 't2', [0, 0, -S.tail]);
    LEGS.forEach(l => { const f = l[0] === 'F', d = l[1] === 'L' ? 1 : -1; mk('u' + l, f ? 'chest' : 'hips', [d * S.w, -.008, 0]); mk('d' + l, 'u' + l, [0, -S.L, 0]); });
    bones.hips.updateMatrixWorld(true); const at = n => bones[n].getWorldPosition(V()), M = new K.Mesher(), put = (part, c, w, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, line = 1) => M.add(part, c, { m: mat(x, y, z, rx, ry, rz), w: typeof w === 'string' ? () => [[ID[w], 1]] : w, line });
    const h = at('head'), hr = S.hr, H = (part, c, x, y, z, rx, ry, rz, line) => put(part, c, 'head', h.x + x, h.y + y, h.z + z, rx, ry, rz, line), body = q => { const k = smooth(-S.len * .32, S.len * .36, q[2]); return [[0, 1 - k], [1, k]]; };
    // body: a soft bean from the hips to the shoulders, and the neck
    put(tube([[0, S.bh + .004, -S.len * .60], [0, S.bh, -S.len * .2], [0, S.bh + .002, S.len * .25], [0, S.bh + .006, S.len * .62]], t => { const r = S.r * (cat ? .92 : 1) * (.90 + .16 * t - .10 * sin(t * PI)); return [r, r * 1.04]; }, { n: 20, m: 14, up: [0, 1, 0] }), A, body);
    put(ball(S.r * .74, S.r * .80, S.r * .60, 14), cat ? B2 : A, 'chest', 0, S.bh - .012, S.len / 2 + S.r * .62, 0, 0, 0, 0);
    if (!cat) { put(ball(S.r * .86, S.r * .52, S.len * .34, 16), B2, body, .006, S.bh + S.r * .58, -S.len * .12, 0, 0, 0, 0); } else [-.34, -.10, .14].forEach(z => put(ball(S.r * .72, S.r * .30, .011, 12), DK, body, 0, S.bh + S.r * .76, S.len * z, 0, 0, 0, 0));
    put(tube([[0, S.bh + S.r * .2, S.len * .5], [0, h.y - .01, h.z - .02]], S.r * .70, { n: 14, m: 6 }), A, q => { const k = smooth(S.bh + .02, h.y, q[1]); return [[1, 1 - k * .7], [2, k * .7]]; });
    // collar with a bell or a bone
    { const c = cat ? '#ff6fb5' : '#4aa8ff', y = lerp(S.bh + S.r * .2, h.y, .52), z = lerp(S.len * .5, h.z - .02, .52); put(K.ring(S.r * .74, .010, { n: 8, m: 24 }), c, q => [[1, .6], [2, .4]], 0, y, z, .62); put(cat ? ball(.017, .017, .017, 10) : K.flat('heart', .044, .008), '#ffd24a', q => [[1, .6], [2, .4]], 0, y - S.r * .50, z + S.r * .60); }
    // head
    H(ball(hr, hr * .90, hr * .92, 24), A, 0, 0, 0); if (!cat) [-1, 1].forEach(s => H(ball(hr * .50, hr * .56, hr * .42, 14), B2, s * hr * .56, hr * .22, hr * .42, 0, s * .5, s * -.2, 0));
    H(ball(hr * (cat ? .44 : .46), hr * (cat ? .30 : .36), hr * (cat ? .30 : .52), 16), cat ? B2 : A, 0, -hr * .30, hr * (cat ? .78 : .84)); H(ball(hr * (cat ? .11 : .19), hr * (cat ? .08 : .14), hr * .09, 10), cat ? '#ff8fb5' : INK, 0, -hr * (cat ? .17 : .12), hr * (cat ? 1.055 : 1.31), 0, 0, 0, 0);
    { const my = -hr * (cat ? .33 : .36), mz = hr * (cat ? 1.075 : 1.33); [-1, 1].forEach(s => H(tube([[0, my + hr * .10, mz], [s * hr * .06, my - hr * .02, mz - .001], [s * hr * .19, my + hr * .02, mz - hr * .06]], .0030, { n: 5, m: 8 }), INK, 0, 0, 0, 0, 0, 0, 0)); }
    [-1, 1].forEach(s => { const e = at('eye'); put(ball(hr * .155, hr * .20, hr * .07, 14), INK, 'eye', s * hr * .40, e.y, e.z + hr * .015, 0, s * .42, 0, 0); put(ball(hr * .055, hr * .06, hr * .03, 8), '#ffffff', 'eye', s * hr * .40 - hr * .04, e.y + hr * .075, e.z + hr * .085, 0, 0, 0, 0); H(ball(hr * .13, hr * .07, hr * .03, 9), '#ffb3c8', s * hr * .62, -hr * .18, hr * .68, 0, s * .75, 0, 0);
      if (cat) { H(tube([[0, 0, 0], [0, hr * .80, 0]], t => [hr * .40 * (1 - t * .93), hr * .16 * (1 - t * .6)], { n: 12, m: 7 }), A, s * hr * .56, hr * .56, -hr * .02, 0, s * .25, -s * .30); H(tube([[0, hr * .10, 0], [0, hr * .60, 0]], t => [hr * .24 * (1 - t * .92), hr * .06], { n: 8, m: 5 }), PINK, s * hr * .56, hr * .56, hr * .115, 0, s * .25, -s * .30, 0); [0, 1].forEach(i => H(tube([[s * hr * .36, -hr * (.26 + i * .10), hr * .98], [s * hr * 1.12, -hr * (.16 + i * .26), hr * .74]], .0018, { n: 4, m: 3 }), '#ffffff', 0, 0, 0, 0, 0, 0, .3)); }
      else H(tube([[0, 0, 0], [s * hr * .34, -hr * .10, .004], [s * hr * .44, -hr * .62, .012], [s * hr * .34, -hr * 1.02, .018]], t => [hr * (.18 + .22 * sin(Math.min(1, t * 1.05 + .06) * PI)), hr * .12], { n: 12, m: 12 }), DK, s * hr * .62, hr * .50, -hr * .02); });
    if (cat) [-1, 0, 1].forEach(i => H(ball(hr * .055, hr * .20, hr * .05, 8), DK, i * hr * .20, hr * .72, hr * .46, -.75, 0, 0, 0));
    if (!cat) { const t = at('tong'); put(ball(hr * .15, hr * .26, hr * .05, 10), '#ff7f9f', 'tong', 0, t.y - hr * .18, t.z + hr * .18, -.25, 0, 0, 0); }
    // legs with round paws
    LEGS.forEach(l => { const u = at('u' + l), f = l[0] === 'F', L = S.L, r = S.r * (f ? .36 : .40), wl = q => { const k = smooth(u.y - L + .022, u.y - L - .022, q[1]); return [[ID['u' + l], 1 - k], [ID['d' + l], k]]; }; put(tube([[u.x, u.y + (f ? .018 : .022), u.z], [u.x, u.y - L * .5, u.z], [u.x, u.y - L, u.z], [u.x, u.y - L * 1.55, u.z], [u.x, u.y - L * 1.96 + .012, u.z]], t => r * (f ? 1.08 - .32 * t : 1.45 - .75 * Math.min(1, t * 1.5)), { n: 12, m: 16 }), A, wl); put(ball(r * 1.12, r * .74, r * 1.38, 14), cat ? B2 : A, 'd' + l, u.x, u.y - 2 * L + r * .52, u.z + r * .42); });
    // tail
    { const a = at('t1'), T = S.tail, wt = q => { const d = (a.z - q[2]) / T, i = clamp(Math.floor(d), 0, 2), k = smooth(.70, 1.0, d - i); return i < 2 ? [[ID['t' + (i + 1)], 1 - k * .5], [ID['t' + (i + 2)], k * .5]] : [[ID.t3, 1]]; }; put(tube([[0, a.y, a.z + .02], [0, a.y, a.z - T], [0, a.y, a.z - T * 2], [0, a.y, a.z - T * 2.9]], t => cat ? .018 + .004 * sin(t * PI) : .024 - .010 * t, { n: 10, m: 20, up: [0, 1, 0] }), (q => (a.z - q[2]) / T > 2.25 ? (cat ? B2 : A) : cat ? A : B2), wt); }
    const L2 = NAMES.map(n => bones[n]), g = M.geo(), P = K.pair(), o = new THREE.Group(), body2 = new THREE.Group(); body2.add(bones.hips); o.add(body2); const sk = new THREE.Skeleton(L2); [P.toon, P.ink].forEach((mt, i) => { const m = new THREE.SkinnedMesh(g, mt); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = !i; m.receiveShadow = true; body2.add(m); }); return { o, body: body2, B: bones, S };
  }

  /* ---------- how they move ---------- */
  const POSE = { // where the hips are, how the back leans, where the paws stand: [front z, hind z], how wide
    stand: S => ({ y: S.bh, z: -S.len / 2, p: 0, f: S.len / 2 + .004, h: -S.len / 2 + .004, wf: 0, wh: 0, nod: 0 }),
    sit: S => ({ y: S.L * .86, z: -S.len * .42, p: -.86, f: S.len * .42, h: -S.len * .02, wf: -.006, wh: .020, nod: 0 }),
    lie: S => ({ y: S.r * .92, z: -S.len / 2, p: .02, f: S.len * .5 + S.L * 1.15, h: -S.len * .14, wf: 0, wh: .016, nod: .10 }),
    nap: S => ({ y: S.r * .84, z: -S.len / 2, p: .05, f: S.len * .5 + S.L * .95, h: -S.len * .16, wf: .004, wh: .020, nod: .62 }),
    bow: S => ({ y: S.bh * 1.02, z: -S.len / 2 - .02, p: .52, f: S.len * .5 + S.L * 1.15, h: -S.len / 2 + .01, wf: .008, wh: 0, nod: -.35 }),
  };
  const q0 = new Quaternion();
  class Pet {
    constructor(kind, x, z) { const m = build(kind); Object.assign(this, m, { kind, id: 'pet-' + kind, pos: V(x, 0, z), yaw: rnd(-.6, .6), v: 0, ph: 0, pose: 'sit', w: { stand: 0, sit: 1, lie: 0, nap: 0, bow: 0 }, st: 'rest', t: rnd(1, 4), path: null, wag: 0, love: 0, blink: rnd(1, 4), look: V(0, 0, 0), hy: 0, hp: 0, lk: 0, last: V(x, 0, z), hopT: null, bed: null, tail: 0, snd: 0, spin: 0 }); this.head = this.B.head; this.o.position.copy(this.pos); }
    // where you stroke it: from the top of the head to the shoulders
    fur(k, out = V()) { const a = this.B.head.localToWorld(V(0, this.S.hr * .92, -this.S.hr * .15)), b = this.B.chest.localToWorld(V(0, this.S.r * 1.10, -this.S.len * .28)); return out.lerpVectors(a, b, k); }
    drive(dt, now, eye) {
      const S = this.S, B = this.B, w = this.w; let sum = 0; for (const k in w) { w[k] = damp(w[k], k === this.pose ? 1 : 0, this.hopT ? 12 : 5.2, dt); sum += w[k]; } const o = { y: 0, z: 0, p: 0, f: 0, h: 0, wf: 0, wh: 0, nod: 0 }; for (const k in w) if (w[k] > .001) { const q = POSE[k](S), n = w[k] / sum; for (const i in o) o[i] += q[i] * n; }
      // its steps follow how far it really went
      const mv = Math.hypot(this.pos.x - this.last.x, this.pos.z - this.last.z); this.last.copy(this.pos); const sp = this.hopT ? 0 : mv / Math.max(dt, .001); this.sp = damp(this.sp || 0, sp, 14, dt); const gait = smooth(.02, .16, this.sp) * (w.stand / sum), reach = S.L * lerp(.62, 1.05, smooth(.2, 1.3, this.sp)); this.ph += mv / (2 * reach) * PI;
      const br = sin(now * (this.pose === 'nap' ? 1.7 : 2.6) + S.L * 90) * .0028, bob = gait * Math.abs(sin(this.ph)) * .010 * (1 + this.sp), pitch = o.p + gait * sin(this.ph * 2) * .03, roll = gait * sin(this.ph) * .035 + this.love * sin(now * 3) * .05;
      B.hips.position.set(0, o.y + br + bob, o.z); B.hips.rotation.set(pitch, 0, roll); B.chest.rotation.set(-pitch * .22, clamp(this.bend || 0, -.4, .4), -roll * .6); this.body.position.y = 0;
      // paws: each stands on the floor, or swings forward
      const cy = o.y + br + bob, py = pitch; LEGS.forEach((l, i) => { const f = i < 2, d = i % 2 ? -1 : 1, hz = f ? o.z + S.len * cos(py) : o.z, hy = f ? cy - S.len * sin(py) - .008 : cy - .008, a = this.ph + (i === 0 || i === 3 ? 0 : PI), z = (f ? o.f : o.h) - gait * reach * cos(a) * -1 * -1, y = gait * Math.max(0, sin(a)) * S.L * .42 + (this.hopT ? .02 : 0) + .004, ab = f ? py * .78 : py;
        let dy = y + S.r * .16 - hy, dz = z - hz, D = clamp(Math.hypot(dy, dz), S.L * .35, S.L * 1.985); const al = Math.atan2(-dz, -dy), k = Math.acos(clamp(D / (2 * S.L), -1, 1)), s = f ? 1 : -1, t1 = al + s * k, t2 = al - s * k, b1 = B['u' + l], b2 = B['d' + l]; b1.rotation.set(t1 - ab, 0, d * ((f ? o.wf : o.wh) / S.L) - roll); b2.rotation.set(t2 - t1, 0, 0); });
      // head: level, and turned to what it looks at
      const hd = B.head; let ty = 0, tp = 0; if (eye && this.pose !== 'nap') { const h = hd.getWorldPosition(V()), dx = eye.x - h.x, dz = eye.z - h.z; let a = Math.atan2(dx, dz) - this.yaw; a = Math.atan2(sin(a), cos(a)); if (Math.abs(a) < 2.0) { ty = clamp(a, -1.05, 1.05); tp = -clamp(Math.atan2(eye.y - h.y, Math.hypot(dx, dz)), -.5, .55); } }
      this.hy = damp(this.hy, ty, 4.5, dt); this.hp = damp(this.hp, tp - this.love * .16, 4.5, dt); hd.rotation.set(-pitch * .78 + o.nod + this.hp + gait * sin(this.ph * 2 + 1) * .04, this.hy, this.love * sin(now * 2.2) * .16 + (this.pose === 'nap' ? .16 : 0), 'YXZ');
      if ((this.blink -= dt) < -.13) this.blink = rnd(2, 5.5); const shut = this.pose === 'nap' ? 1 : Math.max(this.love > .4 ? 1 : 0, this.blink < 0 ? 1 : 0); this.lk = damp(this.lk, shut, 20, dt); B.eye.scale.set(1, lerp(1, .13, this.lk), 1);
      const dog = this.kind === 'dog'; if (dog) { const pant = this.pose === 'nap' ? 0 : clamp(this.love + smooth(.6, 1.2, this.sp) + (this.happy || 0)); this.tg = damp(this.tg || 0, pant, 6, dt); B.tong.scale.set(1, Math.max(.001, this.tg * (1 + .14 * sin(now * 11))), Math.max(.001, this.tg)); }
      // tail
      const nap = w.nap / sum, up = lerp(dog ? .75 : this.love > .3 || this.sp > .15 ? 1.05 : .25, dog ? -.1 : -.12, nap) - pitch * .9; this.wag = damp(this.wag, dog ? clamp(.25 + this.love * 1.0 + (this.happy || 0) + smooth(.3, 1, this.sp) * .3) * (1 - nap) : .22 * (1 - nap), 5, dt); this.wp = (this.wp || 0) + dt * (dog ? 6 + 9 * this.wag : 1.7 + this.love * 2.5); this.tu = damp(this.tu == null ? up : this.tu, up, 4, dt); const s = sin(this.wp) * this.wag, c = nap * 1.15; B.t1.rotation.set(this.tu, s * .8 + c, 0); B.t2.rotation.set(dog ? .28 : .16 + .20 * sin(this.wp * .7), sin(this.wp - .7) * this.wag * .7 + c, 0); B.t3.rotation.set(dog ? .2 : -.25 + .3 * sin(this.wp * .7 - .8), sin(this.wp - 1.4) * this.wag * .7 + c, 0);
      this.o.position.copy(this.pos); this.o.rotation.y = this.yaw;
    }
  }
  K.Pet = Pet;

  /* ---------- what they do all day ---------- */
  K.pets = (G, C) => { // C = what main.js lends: girl, HO, NAV, X0, X1, toysOnFloor(), busy(), camX(), save, keep
    const { girl, HO, NAV } = C, L = [], sv = C.save.pets || {}, start = { cat: [2 * HO.w + 1.0, .9], dog: [HO.w - 1.1, 1.05] };
    ['cat', 'dog'].forEach(k => { const p = sv[k], q = new Pet(k, p ? clamp(+p[0] || 0, C.X0 + .3, C.X1) : start[k][0], p ? clamp(+p[1] || .8, -.2, 1.5) : start[k][1]); G.scene.add(q.o); L.push(q); });
    const other = p => L.find(q => q !== p), RAD = p => p.S.len * .5 + .10, near = (p, d) => Math.hypot(girl.pos.x - p.pos.x, girl.pos.z - p.pos.z) < d, build2 = (p, her = 1) => { const m = C.toysOnFloor().map(([x, z, r]) => [x, z, r - .04]), o = other(p); m.push([o.pos.x, o.pos.z, .30]); if (her && girl.pos.y < .3) m.push([girl.pos.x, girl.pos.z, .40]); NAV.build(C.X0 + .1, C.X1, m); };
    const room = x => HO.roomAt(x), beds = i => HO.R[i] ? HO.R[i].items.filter(e => e.f.id === 'petbed' && e.q.y < .1) : [];
    const goTo = (p, x, z, then, v) => { build2(p); const r = NAV.path(p.pos.x, p.pos.z, clamp(x, C.X0 + .3, C.X1), clamp(z, -.25, 1.6)); if (!r) return false; p.path = r.pts; p.i = 0; p.st = 'walk'; p.pose = 'stand'; p.then = then || null; p.vm = v || p.S.v; p.stuck = 0; return true; };
    const rest = (p, pose, t) => { p.st = 'rest'; p.pose = pose; p.t = t; p.path = null; p.then = null; }, hop = (p, to, then) => { p.hopT = { a: p.pos.clone(), b: to, t: 0, then }; p.pose = 'stand'; p.st = 'hop'; p.path = null; if (Math.hypot(to.x - p.pos.x, to.z - p.pos.z) > .05) p.face = Math.atan2(to.x - p.pos.x, to.z - p.pos.z); };
    const out = (p, then) => { const b = p.bed; p.bed = null; build2(p); const f = NAV.free(p.pos.x + rnd(-.3, .3), Math.max(.1, p.pos.z + .6)) || [p.pos.x, .9]; void b; hop(p, V(f[0], 0, f[1]), then); };
    const intoBed = (p, e) => { const at = e.h.getWorldPosition(V()), b = NAV.build(C.X0 + .1, C.X1), f = NAV.free(at.x, at.z + .55) || [at.x, at.z + .6]; void b; return goTo(p, f[0], f[1], () => { const c = e.h.getWorldPosition(V()); if (other(p).bed === e || !HO.R.some(R => R.items.includes(e))) return rest(p, 'sit', 2); hop(p, V(c.x, .155 * e.q.s, c.z + .01), () => { p.bed = e; p.face = p.kind === 'cat' ? .9 : -.9; rest(p, 'nap', rnd(18, 34)); }); }); };
    // what next?
    function decide(p) {
      if (p.bed) return out(p, () => rest(p, 'bow', 1.4)); const i = room(p.pos.x), hi = room(girl.pos.x), r = Math.random(), was = p.pose; const S = C.save.pets = C.save.pets || {}; S[p.kind] = [+p.pos.x.toFixed(2), +p.pos.z.toFixed(2)];
      if (was === 'nap') return rest(p, 'bow', 1.5); if (was === 'bow') return rest(p, 'stand', .5);
      if (Math.abs(i - hi) === 1 && r < .40 || Math.abs(i - hi) > 1 && r < .55) { const s = Math.sign(p.pos.x - girl.pos.x), t = hi * HO.w + clamp(girl.pos.x - hi * HO.w + s * rnd(.7, 1.4), -3.4, 3.4); if (goTo(p, t, rnd(.4, 1.4), () => rest(p, 'sit', rnd(4, 8)), p.S.v * 1.35)) return; }
      const b = beds(i).filter(e => other(p).bed !== e)[0]; if (b && r > .86 && intoBed(p, b)) return;
      if (i === hi && r < .22) { const s = Math.sign(p.pos.x - girl.pos.x) || 1; if (goTo(p, girl.pos.x + s * rnd(.55, .8), clamp(girl.pos.z + rnd(-.1, .35), 0, 1.5), () => rest(p, 'sit', rnd(4, 9)))) return; }
      if (r < .30) { const n = clamp(i + pick([-1, 1]), 0, HO.rooms - 1); if (n !== i && goTo(p, n * HO.w + rnd(-2.6, 2.6), rnd(.3, 1.4), () => rest(p, 'sit', rnd(3, 6)))) return; }
      if (r < .72) { for (let k = 0; k < 4; k++) { const x = i * HO.w + rnd(-3.5, 3.5), z = rnd(0, 1.5); if (Math.abs(x - p.pos.x) > .7 && goTo(p, x, z, () => rest(p, pick(['sit', 'sit', 'stand', 'lie']), rnd(3, 8)))) return; } }
      rest(p, pick(p.kind === 'cat' ? ['lie', 'nap', 'sit', 'nap'] : ['lie', 'sit', 'nap', 'lie']), rnd(6, 15));
    }
    const A = { list: L, SZ };
    A.at = (r, camX) => { let b = null, bd = 1e9; const s = new THREE.Sphere(), h = V(); L.forEach(p => { if (!p.o.visible) return; [[p.B.head, p.S.hr * 1.25], [p.B.chest, p.S.r * 1.7], [p.B.hips, p.S.r * 1.7]].forEach(([q, rad]) => { q.getWorldPosition(h); if (r.intersectsSphere(s.set(h, rad))) { const d = h.distanceTo(G.cam.position); if (d < bd) { bd = d; b = p; } } }); }); return b; };
    A.sound = p => { if (p.kind === 'cat') G.Snd.meow(); else G.Snd.woof(); };
    // she is on her way: it waits and looks at her
    A.call = p => { p.path = null; p.then = null; p.love = 0; p.happy = .6; const wait = () => { rest(p, 'sit', 14); p.st = 'wait'; }; if (p.bed) p.t = 14, p.st = 'wait'; else if (p.hopT) p.hopT.then = wait; else wait(); };
    // a place for her beside it, a little behind, so that you see both of them
    A.spot = p => { NAV.build(C.X0 + .1, C.X1, C.toysOnFloor()); const s0 = girl.pos.x < p.pos.x ? 1 : -1, d = p.kind === 'cat' ? .36 : .40; for (const [s, z] of [[s0, -.22], [-s0, -.22], [s0, 0], [-s0, 0], [s0, .20], [-s0, .20]]) { const x = p.pos.x - s * d, q = p.pos.z + z; if (!NAV.hit(x, q, .9) && q > HO.z0) return [x, q]; } const f = NAV.free(p.pos.x - s0 * d, Math.max(HO.z0, p.pos.z)); return f || [p.pos.x - s0 * d, Math.max(p.pos.z, .3)]; };
    A.stroke = (p, on) => { if (on) { p.st = 'pet'; p.path = null; if (!p.bed) p.pose = 'sit'; const s = Math.sign(girl.pos.x - p.pos.x) || 1; if (!p.bed) p.face = s * .42; } else if (p.st === 'pet' || p.st === 'wait') { p.st = 'rest'; p.t = p.bed ? 12 : rnd(1.2, 2.6); p.happy = 1; } };
    A.free = () => L.forEach(p => A.stroke(p, 0));
    // a finger or her hand strokes it: hearts, purring, wagging
    A.pat = (p, n = 1) => { p.lov = 1.1; p.happy = 1; if (n) G.emit('heart', p.B.head.getWorldPosition(V()).add(V(0, p.S.hr * 1.1, .03)), n, { r: .06, sp: .18, up: .75, s: [.06, .10], l: [.8, 1.3], c: pick(['#ff5fa8', '#ff8fc0', '#ff4f7e']) }); if (p.snd <= 0) { p.snd = p.kind === 'cat' ? .34 : rnd(.9, 1.6); if (p.kind === 'cat') { G.Snd.noise(.30, 120, .10, 1.2, .9); G.Snd.tone(62, .30, 'triangle', .07, 0, .92); } else G.Snd.tone(rnd(420, 520), .12, 'triangle', .06, 0, 1.35); } };
    A.nap = e => { const p = L.filter(q => !q.bed).sort((a, b) => Math.abs(a.pos.x - e.h.getWorldPosition(V()).x) - Math.abs(b.pos.x - e.h.getWorldPosition(V()).x))[0]; if (p) { A.sound(p); intoBed(p, e); if (p.path) p.vm = p.S.v * 1.8; } };
    A.tick = (dt, now) => {
      const cx = C.camX(), hw = C.halfW(), view = C.view(), busy = C.busy(); L.forEach(p => {
        p.snd -= dt; p.lov = Math.max(0, (p.lov || 0) - dt); p.love = damp(p.love, p.lov > 0 ? 1 : 0, p.lov > 0 ? 9 : 3, dt); p.happy = Math.max(0, (p.happy || 0) - dt * .22);
        // something was put where it lies
        if (p.bed && !HO.R.some(R => R.items.includes(p.bed) && !p.bed.held)) { p.bed = null; const f = NAV.free(p.pos.x, Math.max(0, p.pos.z)); if (f) hop(p, V(f[0], 0, f[1]), () => rest(p, 'sit', 3)); } else if (p.bed && p.st !== 'hop') { p.bed.h.getWorldPosition(p.pos); p.pos.y = .155 * p.bed.q.s; p.pos.z += .01; }
        if (p.hopT) { const q = p.hopT; q.t = Math.min(1, q.t + dt / .42); p.pos.lerpVectors(q.a, q.b, smooth(0, 1, q.t)); p.pos.y = lerp(q.a.y, q.b.y, q.t) + sin(q.t * PI) * .20; if (q.t >= 1) { p.hopT = null; p.st = 'rest'; p.t = .5; if (q.then) q.then(); } }
        else if (p.st === 'walk' && p.path) {
          const q = p.path[p.i], dx = q[0] - p.pos.x, dz = q[1] - p.pos.z, d = Math.hypot(dx, dz), last = p.i === p.path.length - 1; if (d < (last ? .03 : .09)) { p.i++; if (p.i >= p.path.length) { p.path = null; p.v = 0; const f = p.then; p.then = null; if (f) f(); else rest(p, 'sit', 3); } }
          else { const to = Math.atan2(dx, dz), a = Math.atan2(sin(to - p.yaw), cos(to - p.yaw)); p.yaw += clamp(a * (1 - Math.exp(-7 * dt)), -4.2 * dt, 4.2 * dt); p.bend = damp(p.bend || 0, clamp(a * .5, -.35, .35), 6, dt); const want = p.vm * smooth(1.5, .3, Math.abs(a)) * (last ? smooth(-.02, .22, d) * .85 + .15 : 1); p.v = damp(p.v, want, 5, dt); const o = other(p), nx = p.pos.x + dx / d * .25, nz = p.pos.z + dz / d * .25, blocked = Math.hypot(girl.pos.x - nx, girl.pos.z - nz) < .34 && girl.pos.y < .3 || Math.hypot(o.pos.x - nx, o.pos.z - nz) < .20; if (blocked) { p.v = damp(p.v, 0, 14, dt); p.stuck += dt; if (p.stuck > .7) { const e = p.path[p.path.length - 1], f = p.then, v = p.vm; if (!goTo(p, e[0], e[1], f, v)) rest(p, 'sit', 2.5); } } const m = Math.min(d, p.v * dt); p.pos.x += lerp(sin(p.yaw), dx / d, .75) * m; p.pos.z += lerp(cos(p.yaw), dz / d, .75) * m; }
        } else { p.v = 0; p.bend = damp(p.bend || 0, 0, 5, dt); if (p.face != null) { const a = Math.atan2(sin(p.face - p.yaw), cos(p.face - p.yaw)); p.yaw += clamp(a * (1 - Math.exp(-5 * dt)), -3 * dt, 3 * dt); if (Math.abs(a) < .03) p.face = null; } if (p.st === 'wait' && !p.bed && p.face == null) { const a = Math.atan2(girl.pos.x - p.pos.x, girl.pos.z - p.pos.z), s = clamp(a, -1.2, 1.2); if (Math.abs(Math.atan2(sin(s - p.yaw), cos(s - p.yaw))) > .5) p.face = s; } if (p.st !== 'pet' && (p.t -= dt) < 0) decide(p); }
        // it never stands inside her: it steps aside
        if (!p.bed && !p.hopT && p.st !== 'pet' && girl.pos.y < .5) { const dx = p.pos.x - girl.pos.x, dz = p.pos.z - girl.pos.z, d = Math.hypot(dx, dz), R = p.S.len * .5 + .17; if (d < R) { const k = Math.min(1.1 * dt, R - d), x = p.pos.x + (d > .01 ? dx / d : 1) * k, z = p.pos.z + (d > .01 ? dz / d : 0) * k; if (!NAV.hit(x, z, .7)) { p.pos.x = x; p.pos.z = clamp(z, -1, 1.7); } else p.pos.x += Math.sign(dx || 1) * k; if (p.pose !== 'stand' && p.st === 'rest') { p.pose = 'stand'; p.t = Math.min(p.t, .4); } } }
        // in a close-up it goes out of the picture
        if (view && busy && p.st !== 'pet' && !p.bed && !p.hopT && Math.abs(p.pos.x - view.x) < view.w * .5 + .45 && p.pos.z > view.z - .5 && !(p.st === 'walk' && p.away)) { const i = room(view.x), s = p.pos.x < view.x ? -1 : 1, x = clamp(view.x + s * (view.w * .5 + 1.1), i * HO.w - 3.6, i * HO.w + 3.6); p.away = 1; if (!goTo(p, x, 1.2, () => { p.away = 0; rest(p, 'lie', 12); }, 1.25)) { p.away = 0; p.t = 1; } } else if (p.st !== 'walk') p.away = 0;
        const c = G.cam.position; p.o.visible = Math.abs(p.pos.x - cx) < hw + .6 && !(view && busy && Math.hypot(c.x - p.pos.x, c.y - .2, c.z - p.pos.z) < 1.15 && p.st !== 'pet'); const eye = p.st === 'pet' ? girl.headPos().lerp(G.cam.position, .45) : p.st === 'wait' || near(p, 1.8) ? girl.headPos() : p.st === 'walk' ? null : C.eye(); if (p.o.visible || p.st === 'walk') p.drive(dt, now, eye);
      });
    };
    return A;
  };
})();
