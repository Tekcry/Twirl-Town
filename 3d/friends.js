/* Twirl Town 3D - the three friends together: who you play, playing with each other, sharing toys */
'use strict';
(function () {
  const G = window.G3, K = window.K3, { clamp, smooth, damp, rnd, lerp } = K, V = G.V, Snd = G.Snd, girl = G.girl, KIDS = G.kids, F = G.friend = {}, PI = Math.PI, sin = Math.sin, $ = q => document.querySelector(q);

  /* ---------- their faces, top right: press one to be that person ---------- */
  const bar = $('#who'), btn = {}, key = {}, todo = []; let n = 0;
  G.ids.forEach(id => { const b = document.createElement('button'), c = document.createElement('canvas'), x = document.createElement('i'); b.setAttribute('aria-label', 'person ' + id); x.innerHTML = '<svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M2 2l8 8M10 2l-8 8"/></svg>'; b.append(c, x); b.onclick = e => { if (F.onFace) return F.onFace(id, e.target.closest('i')); G.become(id); }; bar.append(b); btn[id] = b; b.cv = c; });
  F.bar = bar; F.btn = btn;
  F.faces = () => { G.ids.forEach(id => { const L = G.lookOf(id), o = L.outfit, k = [L.skin, L.eyes, L.hair.style, L.hair.color, o.hat, o.hairacc, o.eyewear, o.dress || o.top, o.neck, JSON.stringify(L.makeup)].join(); if (key[id] !== k) { key[id] = k; if (!todo.includes(id)) todo.push(id); } if (!F.onFace) btn[id].classList.toggle('on', id === G.who()); }); };
  F.shoot = () => { if (++n % 12 === 1 && !G.busyAct()) F.faces(); if (todo.length && !G.busyAct()) do { const id = todo.shift(); G.portrait(G.lookOf(id), btn[id].cv); } while (n === 1 && todo.length); }; // the very first time all of them at once

  /* ---------- playing together ---------- */
  let M = null, turnI = 0; const WAYS = ['five', 'hug', 'dance', 'jump', 'giggle', 'twirl'], GAP = { five: .64, hug: .43, hand: .62, dance: .95, jump: .85, giggle: .62, twirl: 1.0 };
  const end = () => { const m = M; if (!m) return; M = null; G.frIk = null; G.eyeOn = null; m.k.b.ik = {}; m.k.see = null; if (girl.poser === m.pose) girl.poser = null; if (m.k.b.poser === m.pose) m.k.b.poser = null; if (G.busyW() === 'friend') { G.setBusy(null); girl.turn = 0; } };
  // a few steps to exactly the right place beside each other
  const nudge = (b, x, z, yaw) => { b.goal = { x, z, path: [[x, z]], i: 0, v: 1.2, yaw, t: 0 }; };
  const clap = p => { Snd.noise(.05, 1700, .30, .8, .6); Snd.tone(900, .06, 'sine', .05); G.emit('star', p, 9, { r: .05, sp: 1.1, up: 1.1, g: 2, s: [.05, .09] }); };
  F.meet = (k, how) => {
    if (G.busyAct() || G.wish()) return; const b = k.b; G.stop(); end(); G.setBusy('friend'); const t = how === 'hand' ? G.held() : null; if (how === 'hand' && !t) return G.setBusy(null); if (k.toy && how !== 'hand') F.put(k.toy); Snd.pop();
    const S = KIDS.take(k, async S => {
      const m = M; if (!m) return; await S.until(() => !G.tweening()); if (M !== m) return; b.turn = 0; const side = girl.pos.x < b.pos.x ? -1 : 1, gap = GAP[how], z = clamp(b.pos.z, .15, 1.25); let at = 0; if (Math.abs(b.pos.z - z) > .05) nudge(b, b.pos.x, z, 0); m.near = 1;
      const x0 = b.pos.x + side * Math.max(gap, .80); if (Math.hypot(girl.pos.x - x0, girl.pos.z - z) > .25) G.goto(x0, z, () => { at = 1; }, { yaw: 0, near: 1 }); else at = 1;
      for (let i = 0; i < 60 && !at; i++) { await S.wait(.12); if (!girl.goal && !G.fading()) break; } if (Math.abs(girl.pos.x - b.pos.x) > 1.5 || Math.abs(girl.pos.z - b.pos.z) > .6) { girl.do('wave', 1300); b.do('wave', 1300); Snd.hi(); return S.wait(1.4); } // no way through: they wave
      const s = girl.pos.x < b.pos.x ? -1 : 1, ly = how === 'hug' || how === 'dance' || how === 'jump' ? 0 : how === 'five' ? 1.12 : .9; nudge(girl, b.pos.x + s * gap, b.pos.z, -s * ly); await S.until(() => !girl.goal); girl.turn = -s * ly; b.turn = s * ly; await S.wait(.3);
      const P1 = girl.pos, P2 = b.pos, mid = V((P1.x + P2.x) / 2, 0, (P1.z + P2.z) / 2), left = s < 0 ? girl : b, right = s < 0 ? b : girl, hands = (l, r) => { const a = {}, c = {}; if (l) a[l[0]] = l[1]; if (r) c[r[0]] = r[1]; G.frIk = left === girl ? a : c; b.ik = left === girl ? c : a; };
      if (how === 'five') { // up with the hands, and clap!
        m.pose = null; const p = V(mid.x, 1.16, mid.z + .15), q = { d: .13 }, H = d => ({ at: () => V(p.x + d * q.d, p.y - q.d * .15, p.z), dir: V(-d * .15, 1, .05), palm: V(-d, 0, 0), shape: 'flat', max: 1.7, fast: 34, body: 1, elbow: [.9, -.5, -.2] }); hands(['R', H(-1)], ['L', H(1)]); m.face = 1; await S.wait(.45);
        for (let i = 0; i < 2; i++) { await S.tween(.12, u => { q.d = lerp(i ? .12 : .13, .014, u); }); clap(p); await S.wait(.14); await S.tween(.20, u => { q.d = lerp(.014, .12, u); }); await S.wait(.06); } hands(); await S.wait(.25); girl.do('cheer', 1000); b.do('cheer', 1000); G.emit('heart', mid.clone().setY(1.5), 5, { r: .2, sp: .2, up: .7, l: [.9, 1.4], s: [.08, .13], c: '#ff6fb5' }); Snd.sparkle(); await S.wait(1.1);
      } else if (how === 'hug') { // side by side, an arm around each other, swaying together
        const t0 = girl.t, H = (o, d) => ({ at: () => V(o.pos.x + d * .02, o.pos.y + 1.0, o.pos.z - .135), dir: V(d, .1, -.1), palm: V(0, 0, 1), shape: 'soft', max: 1.9, body: 1, elbow: [.6, -.6, -.5] }); m.pose = (s2, F2) => { const w = sin((girl.t - t0) * 2.4) * .045; s2('hips', 0, 0, w); s2('spine', 0, 0, w * .5); F2.smile = 1; F2.happy = 1; F2.shut = Math.sin((girl.t - t0) * 1.2) > .2 ? 1 : 0; return { k: 6, head: [0, 0, w * .8] }; };
        girl.poser = b.poser = m.pose; hands(['L', H(right, 1)], ['R', H(left, -1)]); for (let i = 0; i < 4; i++) { await S.wait(.6); G.emit('heart', mid.clone().setY(1.62), 2, { r: .22, sp: .15, up: .6, l: [1, 1.5], s: [.09, .15], c: ['#ff6fb5', '#ff9fcf', '#b79bff', '#ff6fb5'][i] }); Snd.tone([523, 659, 784, 1047][i], .3, 'sine', .05); } hands(); girl.poser = b.poser = null; await S.wait(.4); girl.do('giggle', 1000); b.do('giggle', 1000); Snd.giggle(); await S.wait(1); nudge(b, b.pos.x - s * .42, clamp(b.pos.z + .1, 0, 1.4), 0); await S.wait(.6);
      } else if (how === 'hand') { const H = G.held(); if (H) { girl.do('reach', 900); b.do('reach', 800); await S.wait(.4); if (G.held() === H) { G.dropToy(); F.give(k, H, 1); } await S.wait(.7); girl.do('curl', 1000); await S.wait(.9); } }
      else if (how === 'dance') { [0, 4, 7, 9, 7, 4, 2, 4, 0, 4, 7, 12].forEach((v, i) => S.later(i * .36, () => Snd.tone(523 * Math.pow(2, v / 12), .22, 'triangle', .07))); girl.do('dance', 4400); b.do('dance', 4400); await S.wait(4.5); girl.do('cheer', 900); b.do('cheer', 900); await S.wait(1); }
      else if (how === 'jump') { for (let i = 0; i < 3; i++) { girl.do('jump', 860); S.later(i % 2 ? 0 : .06, () => b.do('jump', 860)); Snd.boing(1.2 + i * .15); await S.wait(.92); } girl.do('giggle', 1000); b.do('giggle', 1000); Snd.giggle(); await S.wait(1); }
      else if (how === 'twirl') { girl.do('twirl', 1300); b.do('twirl', 1300); Snd.sparkle(); await S.wait(1.4); girl.do('proud', 1100); b.do('proud', 1100); await S.wait(1.1); }
      else { m.face = 1; b.do('giggle', 1300); Snd.giggle(); await S.wait(.5); girl.do('giggle', 1600); await S.wait(.7); Snd.giggle(); G.burst(mid.setY(1.4), 6, .8); await S.wait(1.1); }
    }); M = { k, S, how, pose: null }; };
  F.tap = k => { if (G.busyAct() || G.wish()) return; if (k.bed) return KIDS.tap(k); if (M && M.k === k) { k.b.do('giggle', 900); return; } if (G.held()) return F.meet(k, 'hand'); F.meet(k, WAYS[turnI++ % WAYS.length]); };
  let tick0 = 0; F.tickle = k => { const b = k.b; if (b.act && b.act.name === 'giggle') b.act.d = Math.min(b.act.t + 1.1, b.act.d + .5); else if (!b.act || b.act.o.idle || /wave|curl|think|sway|hair/.test(b.act.name)) b.do('giggle', 1200); const t = G.nowT(); if (t - tick0 > .62) { tick0 = t; Snd.giggle(); G.burst(b.headPos().add(V(0, -.3, .3)), 4, .8); } };

  /* ---------- a toy for a friend: they hold it, play with it, and put it down again ---------- */
  const q1 = new THREE.Quaternion(), e1 = new THREE.Euler(), p1 = V();
  F.offer = (k, t) => { void t; if (!k.b.busy && !k.bed) k.b.do('reach', 700); Snd.tone(700, .08, 'sine', .07); };
  F.take = t => { const k = t.kid; if (!k) return; t.kid = null; k.toy = null; k.b.hold = null; k.b.ik = {}; k.b.apply(); };
  F.put = (t, v) => { const k = t.kid; F.take(t); t.pos.copy(t.obj.position); t.v.set(v ? v[0] : rnd(-.2, .2), v ? v[1] : 0, v ? v[2] : .85); void k; };
  F.give = (k, t, quiet) => {
    if (t.kid) F.take(t); if (k.toy) F.put(k.toy); const b = k.b; if (t.eat) { const go = () => G.bite(t, b); if (k.up && !k.exit && !b.poser) KIDS.take(k, async S => { b.turn = 0; go(); await S.wait(4); }); else go(); return; }
    t.kid = k; k.toy = t; t.k = 0; t.v.set(0, 0, 0); b.group.updateMatrixWorld(true); t.fromL = b.B.chest.worldToLocal(t.obj.position.clone()); t.fromQ = t.obj.quaternion.clone(); b.hold = t.id; b.hugT = 1.8; b.apply(); if (!quiet) Snd.squeak(); G.later(.35, () => G.burst(b.headPos().add(V(0, -.3, .3)), 10, 1.1));
    if (!k.up || k.exit || b.poser || M && M.k === k) { t.till = G.nowT() + 16; if (M && M.k === k) M.after = t; return; } play(k, t); };
  const play = (k, t) => { const b = k.b; KIDS.take(k, async S => {
    k.part = 0; b.turn = 0; await S.wait(1.6); if (t.id === 'ball' || t.id === 'dogball') { await S.do('sway', 1500); F.put(t, [0, 0, .5]); await S.wait(.7); if (t.kid || G.held() === t) return; b.turn = 0; if (Math.abs(t.pos.x - b.pos.x) < .5 && t.pos.z - b.pos.z < .7) { b.do('kick', 900); await S.wait(.36); const s = b.pos.x > G.HO0.R[G.HO0.roomAt(b.pos.x)].X ? -1 : 1; t.v.set(s * rnd(1, 2), rnd(2, 2.7), rnd(.1, .5)); Snd.thud(); Snd.boing(1.5); await S.wait(.8); } return S.do('cheer', 1000); }
    for (const [n, ms] of [['sway', 2600], ['curl', 1200], ['giggle', 1200], ['sway', 3200], ['proud', 1200]]) { if (t.kid !== k) return; await S.do(n, ms); b.hugT = 1.4; await S.wait(1); } if (t.kid === k) { F.put(t); await S.wait(.4); await S.do('wave', 1300); } }); };
  F.holds = (t, dt) => { // it goes along with their chest
    const k = t.kid, b = k.b, o = t.obj; if (t.till && G.nowT() > t.till && !(M && M.k === k)) { t.till = 0; F.put(t); return; } t.k = Math.min(1, t.k + dt * 1.9); const u = smooth(0, 1, t.k), H = G.HOLD.hug, big = t.id === 'ball'; p1.set(H.p[0], H.p[1] + (big ? .03 : 0), H.p[2] + (big ? .04 : 0)); o.position.lerpVectors(t.fromL, p1, u); b.B.chest.updateWorldMatrix(true, false); b.B.chest.localToWorld(o.position); q1.setFromEuler(e1.set(0, b.yaw + b.spinA, b.hugT > 0 ? sin(G.nowT() * 2.6) * .07 : 0)); o.quaternion.slerpQuaternions(t.fromQ, q1, u); o.visible = b.group.visible; t.pos.copy(o.position); };

  // while a photo is made: the ring = who is posed, the little x = out of the picture, grey with a plus = back in again
  F.photo = o => { const p = !!o; bar.classList.toggle('photo', !!o && o !== 'off'); if (o === 'off') return; G.ids.forEach(id => { const c = btn[id].classList; c.toggle('off', p && !o.on.includes(id)); c.toggle('one', p && o.on.length < 2); c.toggle('on', p ? o.sel === id && o.on.includes(id) : id === G.who()); }); };
  F.drop = () => KIDS.list.forEach(k => { if (k.toy) F.put(k.toy); });
  /* ---------- eating together: two friends stand beside her, and whoever is nearest to the food takes the bite ---------- */
  let TB = null; const mouthOf = b => b.B.head.localToWorld(V(0, .164, .37)), COUNTER = k => (s, FC, t) => { s('armL', -.62, 0, .20); s('armR', -.62, 0, -.20); s('foreL', -.95, 0, -.25); s('foreR', -.95, 0, .25); s('spine', .04); FC.smile = .9; FC.brow = .5; if (TB && TB.near === k.b && !(k.b.act && /munch|gulp/.test(k.b.act.name))) { FC.open = .85; FC.wide = .5; FC.brow = .65; } return { head: [0, 0, .03 * sin(t * 1.3 + k.ph)] }; };
  F.table = (P, gap, o = {}) => { const X = girl.pos.x, z = girl.pos.z, ks = KIDS.list.slice().sort((a, b) => a.pos.x - b.pos.x); ks.forEach(k => { if (k.toy) F.put(k.toy); }); TB = { P, ks, c: new Map(), turn: girl, near: null, stay: o.stay }; ks.forEach((k, i) => { const S = o.stay ? null : KIDS.bring(k, X + (i ? gap : -gap), z - .02, async S => { k.b.poser = COUNTER(k); await S.wait(1e6); }); void S; k.b.eat = 1; }); return TB; };
  // the mouth nearest to what is held; when nothing is held, the mouth of whoever has had the least
  const pickNear = P => { if (!P.held || !P.f) return P.held && TB.last || TB.turn; const x = P.f.x, y = P.f.y - G.lift(P.f.e); let b = null, bd = 1e9; [girl, ...TB.ks.map(k => k.b)].forEach(q => { const m = G.scr(mouthOf(q)), d = Math.hypot(m.x - x, m.y - y) - (q === TB.last ? 14 : 0); if (d < bd) { bd = d; b = q; } }); return TB.last = b; };
  const now1 = P => { if (!TB) return girl; const f = G.nowT(); if (TB.f !== f) { TB.f = f; TB.b = pickNear(P || TB.P); } return TB.b || girl; };
  F.at = P => { const b = TB && TB.P === P ? now1(P) : girl; return b === girl ? null : b; };
  F.mouth = () => mouthOf(now1());
  F.chew = (P, n, ms) => { const b = F.at(P) || girl; b.do(n, ms); if (!TB) return; const c = TB.c; c.set(b, (c.get(b) || 0) + 1); TB.turn = [girl, ...TB.ks.map(k => k.b)].sort((a, q) => (c.get(a) || 0) - (c.get(q) || 0))[0]; };
  F.happy = () => { if (TB) TB.ks.forEach(k => { k.b.do('curl', 1000); }); };
  F.leave = () => { const T = TB; if (!T) return; TB = null; const back = girl.pos.z < -1; T.ks.forEach((k, i) => { const b = k.b; b.eat = 0; b.ik = {}; k.see = null; b.poser = null; if (T.stay) { k.part = 0; k.idle(.6); return; } KIDS.reset(k); k.start(async S => { if (!back) return S.wait(.3); k.hid = 1; await S.wait(.3); const x = clamp(b.pos.x + (i ? 1.3 : -1.3), G.HO0.R[3].X - 3.4, G.HO0.R[3].X + 3.4); K.nav.build(G.HO0.R[3].X - 3.9, G.HO0.R[3].X + 3.9); const f = K.nav.free(x, .95) || [x, .95]; b.pos.set(f[0], 0, f[1]); k.hid = 0; await S.wait(.4); }); }); };

  const e0 = G.extra; G.extra = (dt, now) => { if (e0) e0(dt, now);
    if (TB) { const P = TB.P; if (P.dead || !G.busyAct()) F.leave(); else { const b = now1(P), t = P.held; TB.near = t && t.isNear ? b : null; TB.ks.forEach(k => { if (k.b !== b || !t) k.b.ik = k.b.ikOwn || {}; k.see = t && t.lt ? t.lt : k.b === TB.turn ? null : girl.headPos(); }); } }
    G.toys.forEach(t => { if (t.kid && t.till === undefined) t.till = 0; });
    if (M) { const m = M; if (!m.S.live() || G.busyW() !== 'friend') { const t = m.after, k = m.k; end(); if (t && t.kid === k) play(k, t); } else { const h = m.k.b.headPos(); G.eyeOn = m.how === 'hug' ? null : h; m.k.see = m.how === 'hug' ? null : girl.headPos(); } } };
})();
