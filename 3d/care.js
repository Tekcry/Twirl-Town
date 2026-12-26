/* Twirl Town 3D - looking after her things and her feelings: toys go back into the toy chest, and what helps when she is sad, cross or scared */
'use strict';
(function () {
  const G = window.G3, K = window.K3, A = G.ACT, { clamp, lerp, rnd, tube, flat, mk } = K, V = G.V, Snd = G.Snd, girl = G.girl, bone = G.bone, save = G.save, PI = Math.PI, sin = Math.sin, cos = Math.cos, ball = K.ball, did = k => G.ck.did(k);

  /* ---------- the toy chest: what has been put away stays in it until it is taken out again ---------- */
  const TOYS = G.toys, keepBox = () => { save.box = TOYS.filter(t => t.box).map(t => t.id); G.keep(); };
  (Array.isArray(save.box) ? save.box : []).forEach(id => { const t = TOYS.find(q => q.id === id); if (t) { t.box = 1; t.obj.visible = false; } });
  G.loose = () => TOYS.filter(t => !t.box && !t.tidy && !t.eat && !t.mouth && !t.kid && t.id !== 'dogball' && t.obj.visible && t !== G.heldToy() && t.pos.y < .6);
  G.boxed = () => TOYS.filter(t => t.box); G.unbox = t => { t.box = 0; t.obj.visible = true; keepBox(); };
  G.messy = () => G.loose().length >= 4; // then the chest is for tidying; with fewer toys out, it gives one

  A.tidy = {
    run: async (P, e) => {
      const c = e.h.getWorldPosition(V()); await P.go([[c.x - .8, clamp(c.z + 1.0, -1.2, 1.2)]], .5); await P.wait(.2);
      const L = P.L0 = G.loose().sort((a, b) => Math.abs(a.pos.x - c.x) - Math.abs(b.pos.x - c.x)).slice(0, 6); P.e = e; if (!L.length) { P.noStar = P.noLearn = 1; return; }
      girl.do('reach', 600); await P.wait(.3); e.open = true; Snd.creak(); P.pics = L.map(t => t.icon); P.dots(L.length, 0); await P.look(V(c.x - .1, .62, c.z + .35), 2.2, 1.7, { el: .26 });
      const top = V(c.x, .66, c.z + .04);
      for (let i = 0; i < L.length; i++) {
        const t = L[i]; if (Math.abs(t.pos.x - c.x) < 4) G.emit('puff', t.pos.clone(), 5, { r: .08, sp: .4, up: .5, s: [.05, .09], c: '#ffffff' }); t.tidy = 1; t.obj.visible = false; // it leaves the floor and lies ready
        const tool = P.tool(t.make(), { s: .8, grip: null }); Snd.pop(); const ob = await P.place(tool, top, { r: .40, s: .72, h: .24 }), y0 = ob.position.y;
        P.tween(.32, k => { ob.position.y = y0 - .30 * k; ob.scale.setScalar(.72 * (1 - .45 * k)); }).then(() => P.fadeOut(ob, .12)).catch(() => 0); // down into the chest
        t.tidy = 0; t.box = 1; t.v.set(0, 0, 0); t.pos.set(c.x, t.r, c.z); t.obj.position.copy(t.pos); keepBox(); e.wob = .35; Snd.good(); G.burst(top, 7, .7, .12); P.dots(L.length, i + 1); await P.wait(.22);
      }
      await P.wait(.3); e.open = false; Snd.thud(.8); did('tidy'); await P.wait(.25); await P.yay();
    },
    off: P => { (P.L0 || []).forEach(t => { if (t.tidy) { t.tidy = 0; t.obj.visible = true; } }); if (P.e) P.e.open = false; keepBox(); }
  };

  /* ---------- feelings: she shows how she feels, and one thing that helps ----------
     Now and then, at home, a feeling comes over her. It passes by itself after a few seconds; touching her starts the little helping job. */
  const FACE = { sad: { smile: -.9, open: 0, wide: .3, brow: .35, tilt: 1, pout: .45, shut: .28 }, angry: { smile: -.75, open: 0, wide: .35, brow: -.2, tilt: -1, pout: .55, shut: .12 }, scared: { smile: -.35, open: .42, wide: 1, brow: 1, tilt: .8, pout: 0, shut: 0 }, glad: { smile: 1, open: .12, wide: .45, brow: .55, tilt: .5, pout: 0, shut: 0 } };
  const ICON = { sad: '😢', angry: '😠', scared: '😨' }, STEPS = { sad: ['🧸'], angry: ['🌸', '🌬️', '🌸', '🌬️'], scared: ['🧣'] };
  // how she stands: k = 1 is the full feeling, 0 is herself again
  const stand = (kind, s, t, k, hug) => {
    const a = (n, x, y, z) => s(n, x, y, z), h = hug || 0;
    if (kind === 'sad') { a('armL', lerp(.06, -.50, h), 0, lerp(.16, .28, h)); a('armR', lerp(.06, -.50, h), 0, -lerp(.16, .28, h)); a('foreL', lerp(-.12, -1.45, h), 0, lerp(0, -.62, h)); a('foreR', lerp(-.12, -1.45, h), 0, lerp(0, .62, h)); a('spine', .10 * k); a('chest', .10 * k); return { head: [.30 * k + .10 * h, 0, sin(t * 1.1) * .03] }; }
    if (kind === 'angry') { const q = sin(t * 31) * .012 * k; a('armL', .14 * k + .04, 0, .14 + .12 * (1 - k)); a('armR', .14 * k + .04, 0, -.14 - .12 * (1 - k)); a('foreL', -.42 * k - .15); a('foreR', -.42 * k - .15); a('spine', -.03 * k); return { head: [.10 * k - .14 * h, q, q] }; }
    const q = sin(t * 38) * .010 * k, m = Math.max(k, h); a('armL', lerp(.05, -.42, m), 0, .12); a('armR', lerp(.05, -.42, m), 0, -.12); a('foreL', lerp(-.2, -1.85, m), 0, -.38 * m); a('foreR', lerp(-.2, -1.85, m), 0, .38 * m); a('spine', -.07 * k); return { head: [-.04 * k, q, 0], lift: q * .3 };
  };
  const look = (F, kind, k) => { const a = FACE[kind], b = FACE.glad; for (const n in a) F[n] = lerp(b[n], a[n], k); F.happy = 1 - k; };
  const tear = () => { [-1, 1].forEach(s => G.emit('drop', bone('head', s * .058, .118, .335), 1, { r: .001, sp: .01, up: -.5, g: 1.6, s: [.011, .015], l: [.5, .8], c: '#8fd0ff' })); };

  // in free play: the feeling shows on her for as long as its cloud is there
  let lastT = performance.now() / 1000 + 50, turn = Math.floor(Math.random() * 3), n = 0;
  G.feelDue = () => { const now = performance.now() / 1000, k = G.feelNow; if (!k && (G.away || G.morning() || now - lastT < 170 || n >= 4 || Math.random() < .5)) return null; lastT = now + 150; n++; G.feelNow = null; const kind = k || ['sad', 'angry', 'scared'][turn++ % 3]; return { id: 'feel-' + n, icon: ICON[kind], keep: 1, feel: kind, p: () => bone('spine', 0, .08, .15) }; };
  G.feelShow = kind => { let t0 = 0, drip = 0; const mine = girl.poser = (s, F, t, dt) => { const th = G.thinking(); if (!th || th.feel !== kind || G.job()) { if (girl.poser === mine) girl.poser = null; return {}; } t0 += dt; const k = Math.min(1, t0 * 2.5); look(F, kind, k); if (kind === 'sad' && (drip -= dt) < 0) { drip = 1.1; tear(); } return stand(kind, s, t, k, 0); }; Snd.tone(kind === 'angry' ? 180 : 330, .25, 'sine', .05, 0, kind === 'scared' ? 1.3 : .8); };

  const flower = () => mk(a => { a(tube([[0, -.19, 0], [.012, -.09, 0], [0, 0, -.004]], .0075, { n: 6, m: 8 }), '#4fb36a'); a(ball(.034, .013, .022, 10), '#5cc47a', .038, -.105, 0, 0, 0, .55); a(flat('flower', .105, .022), '#ff8fc7', 0, 0, 0); a(ball(.024, .024, .014, 12), '#ffd95e', 0, 0, .014); });
  const wheel = () => { const g = new THREE.Group(), C = ['#ff6fb5', '#7cc8ff', '#ffd95e', '#8fe0b0']; g.add(mk(a => a(tube([[0, -.21, 0], [0, 0, 0]], .0075, { n: 6, m: 4 }), '#f3ead8'))); const h = g.head = mk(a => { C.forEach((c, i) => { const th = i * PI / 2; a(ball(.052, .024, .008, 12), c, cos(th + .5) * .046, sin(th + .5) * .046, 0, 0, 0, th + .5); }); a(ball(.012, .012, .010, 8), '#ffffff', 0, 0, .008); }); h.position.set(0, 0, .014); g.add(h); return g; };
  const shawl = () => mk(a => { const p = []; for (let i = 0; i <= 18; i++) { const th = lerp(-2.95, 2.95, i / 18), f = Math.max(0, Math.abs(th) - 2.0); p.push([sin(th) * (.150 - f * .03), .010 * cos(th * 2) - f * .15, -cos(th) * .125 + .012 + f * .02]); } a(tube(p, t => [.066, .048], { n: 10, m: 36 }), '#ffd3e8'); a(tube(p, t => [.069, .012], { n: 8, m: 36 }), '#ff9fcb', 0, -.016, 0); [-1, 1].forEach(s => a(flat('heart', .05, .012), '#ff6fb5', s * .075, -.07, .165)); });
  const scarfTool = () => mk(a => { a(K.box(.20, .05, .13, .022), '#ffd3e8'); a(K.box(.20, .05, .13, .022), '#ffb9d9', .012, .045, .004); a(K.box(.205, .012, .135, .005), '#ff9fcb', .006, .022, .002); });

  const HELP = {
    // a cuddle: her teddy comes into her arms, and she rocks it until the tears have gone
    sad: async (P, up, step) => { const t = P.tool(K.TOY.teddy.make(), { s: .8, grip: null }); Snd.pop(); const ob = await P.place(t, () => bone('chest', 0, -.01, .17), { r: .26, s: .74, h: .08 }); step(); P.cry = 0; P.every = () => { ob.position.copy(bone('chest', 0, -.03, .155)); ob.rotation.set(-.08, girl.yaw || 0, girl.tilt || 0); };
      await P.tween(.35, k => { P.hug = k; }); Snd.tone(392, .5, 'sine', .05); await P.tween(2.3, k => { up(k); girl.tiltTo = sin(k * PI * 3) * .10 * (1 - k * .4); if (Math.random() < .07) G.emit('heart', bone('head', rnd(-.24, .24), .40, 0), 1, { r: .03, sp: .12, up: .5, s: [.045, .07], l: [.8, 1.2], c: '#ff8fc7' }); }, 0); girl.tiltTo = 0; },
    // slow breaths: smell the flower (in through the nose), then blow the windmill (out through the mouth) - twice
    angry: async (P, up, step) => { P.br = 0; for (let i = 0; i < 2; i++) {
      const f = P.tool(flower(), { s: 1, grip: null }); Snd.pop(); P.face = F => { F.shut = Math.max(F.shut, P.br); F.pout = .15; }; await P.pour(f, () => bone('head', 0, .118, .42), 1.25, { r: .17, near: { rz: 0 }, on: dt => { P.br = Math.min(1, P.br + dt * 1.1); if (Math.random() < dt * 6) Snd.noise(.2, 500, .02, .5); return dt; } }); P.finish(f); Snd.good(); step(); up(.25 + i * .5);
      const w = P.tool(wheel(), { s: 1, grip: null }); Snd.pop(); P.face = F => { F.pout = .9; F.open = .18; F.shut = .2; }; await P.pour(w, () => bone('head', 0, .098, .47), 1.25, { r: .17, near: { rz: 0 }, on: dt => { P.br = Math.max(0, P.br - dt * 1.1); w.o.head.rotation.z -= dt * 16; if (Math.random() < dt * 14) G.emit('puff', bone('head', 0, .098, .38), 1, { r: .01, sp: .25, up: 0, s: [.02, .035], l: [.3, .5], c: '#ffffff' }); if (Math.random() < dt * 8) Snd.noise(.12, 1400, .03, .6, .7); return dt; } }); P.finish(w); Snd.good(); P.face = null; step(); up(.5 + i * .5); } },
    // something warm and safe around her shoulders
    scared: async (P, up, step) => { const t = P.tool(scarfTool(), { s: 1, grip: null }); Snd.pop(); await P.place(t, () => bone('chest', 0, .09, .12), { r: .26, keep: false }); const sh = P.shawl = shawl(); sh.scale.setScalar(.001); girl.B.chest.add(sh); sh.position.set(0, .105, 0); Snd.whoosh(); step(); await P.tween(.4, k => { sh.scale.setScalar(Math.max(.001, k)); P.hug = k; }); Snd.tone(392, .5, 'sine', .05);
      await P.tween(2.0, k => { up(k); girl.tiltTo = sin(k * PI * 2) * .05; if (Math.random() < .06) G.emit('heart', bone('head', rnd(-.24, .24), .40, 0), 1, { r: .03, sp: .12, up: .5, s: [.045, .07], l: [.8, 1.2], c: '#ff8fc7' }); }, 0); girl.tiltTo = 0; }
  };

  A.feel = {
    run: async (P, kind) => {
      kind = HELP[kind] ? kind : 'sad'; P.kind = kind; P.calm = 0; P.hug = 0; let drip = .2, i = 0; const pc = P.pics = [ICON[kind]].concat(STEPS[kind], '😊'), N = pc.length, step = () => P.dots(N, ++i + 1);
      girl.goal = null; girl.turn = 0; girl.busyHands = true; girl.apply(); girl.follow = .3;
      girl.poser = (s, F, t, dt) => { const k = 1 - P.calm; look(F, kind, k); if (kind === 'sad' && k > .5 && (drip -= dt) < 0) { drip = 1.0; tear(); } if (P.face) P.face(F, t); const o = stand(kind, s, t, k, P.hug); if (kind === 'angry' && P.br) { o.head[0] -= .13 * P.br; o.lift = .012 * P.br; } return o; };
      P.dots(N, 0); await P.look(() => bone('chest', 0, .10, .1), 1.05, 1.25, { el: .04 }); await P.wait(.9); P.dots(N, 1);
      await HELP[kind](P, k => { P.calm = Math.max(P.calm, k * .92); }, step); await P.tween(.4, k => { P.calm = Math.max(P.calm, lerp(.92, 1, k)); }); Snd.giggle(); P.dots(N, N - 1); did('feel'); await P.wait(.5); P.dots(N, N); P.every = null; await P.yay({ how: 'curl' });
    },
    off: P => { P.every = null; girl.tiltTo = 0; if (P.shawl && P.shawl.parent) P.shawl.parent.remove(P.shawl); }
  };
})();
