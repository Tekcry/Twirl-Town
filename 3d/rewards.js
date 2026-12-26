/* Twirl Town 3D - well done! Every task she finishes earns a star. Five stars open a present,
   and what is inside stands on the prize shelf in the living room for good. */
(() => {
  const G = window.G3, K = window.K3, { clamp, smooth, lerp } = K, V = G.V, Snd = G.Snd, save = G.save, sin = Math.sin, N = 5, row = document.querySelector('#stars'), btn = document.querySelector('#gift');
  if (typeof save.stars !== 'number') save.stars = 0; if (typeof save.prizes !== 'number') save.prizes = 0;
  const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.500 7 .9-5.100 4.800 1.300 7L12 17.700l-6.200 3.500 1.300-7L2 9.400l7-.9z"/></svg>'; row.innerHTML = STAR.repeat(N) + '<b>' + STAR + '</b>'; const slots = [...row.children].slice(0, N), big = row.lastChild;
  const shelf = () => G.thing('prizes'), due = () => Math.floor(save.stars / N) - save.prizes, show = () => { const s = shelf(); if (s) s.fill(save.prizes); }; let q = [], t = 0, gift = null, free = 0;
  const after = (s, f) => q.push({ t: t + s, f });
  // the row of five drops in, the new star jumps into its place, and the row goes away again
  G.reward = () => {
    const k = save.stars % N; save.stars++; G.keep(); slots.forEach((e, i) => e.classList.toggle('on', i < k)); row.classList.add('on'); big.className = ''; void big.offsetWidth;
    const a = slots[k].getBoundingClientRect(), r = row.getBoundingClientRect(); big.style.setProperty('--x', a.left + a.width / 2 - r.left - r.width / 2 + 'px'); big.className = 'go'; Snd.good();
    after(.95, () => { slots[k].classList.add('on'); [0, 1, 2].forEach(i => after(i * .07, () => Snd.tone([784, 988, 1175][i] * Math.pow(1.06, k), .16, 'triangle', .08))); });
    after(1.9, () => row.classList.remove('on'));
  };
  /* ---------- the present ---------- */
  const box = K.mk(a => { const T = .016, H = .24, Y = -.02, q = .15 - T / 2; [-1, 1].forEach(s => { a(K.box(T, H, .30 - T * 2 + .004, .004), '#ff6fb5', s * q, Y, 0); a(K.box(.30, H, T, .006), '#ff6fb5', 0, Y, s * q); a(K.box(.006, H - .012, .264, .002), '#b8306f', s * (.15 - T - .001), Y, 0, 0, 0, 0, 0); a(K.box(.264, H - .012, .006, .002), '#b8306f', 0, Y, s * (.15 - T - .001), 0, 0, 0, 0); a(K.box(.007, H + .002, .06, .003), '#ffe14f', s * .152, Y, 0, 0, 0, 0, .3); a(K.box(.06, H + .002, .007, .003), '#ffe14f', 0, Y, s * .152, 0, 0, 0, .3); }); a(K.box(.29, .014, .29, .004), '#8f1f57', 0, Y - H / 2 + .008, 0, 0, 0, 0, 0); [[-.07, -.06], [.06, -.07], [-.06, .06], [.07, .05], [0, 0]].forEach(([x, z], i) => a(K.ball(.062, .034, .062, 12), i % 2 ? '#fff3fa' : '#ffd3e8', x, -.105, z, .3 * (i % 3 - 1), i, 0, .3)); }, '#fff', '#fff', { shadow: false }), lid = K.mk(a => { a(K.box(.34, .07, .34, .02), '#ff8fc7'); a(K.box(.065, .075, .346, .01), '#ffe14f', 0, 0, 0, 0, 0, 0, .3); a(K.box(.346, .075, .065, .01), '#ffe14f', 0, 0, 0, 0, 0, 0, .3); [-1, 1].forEach(s => a(K.tube([[0, .04, 0], [s * .07, .12, 0], [s * .12, .08, 0], [0, .04, 0]], .017, { n: 8, m: 14 }), '#ffe14f')); }, '#fff', '#fff', { shadow: false });
  function present() { if (gift || G.busyNow()) return; const id = K.PRIZES[save.prizes % K.PRIZES.length], g = new THREE.Group(), it = K.prize(id, save.prizes >= K.PRIZES.length); it.visible = false; g.add(box, lid, it); box.visible = lid.visible = true; G.scene.add(g); gift = { g, it, t: 0, open: 0 }; btn.classList.add('on'); Snd.sparkle(); }
  const open = () => { if (!gift || gift.open || gift.t < .3) return; gift.open = .001; save.prizes++; G.keep(); Snd.boing(1.2); Snd.sparkle(); const p = gift.g.position; G.emit('star', p.clone(), 22, { s: [.03, .07], up: .8, sp: 1 }); G.burst(G.pal(), 24, 1.8); G.girl.do('cheer', 1100); };
  btn.addEventListener('click', open);
  const F = V(), U = V();
  G.rewardTick = dt => {
    t += dt; free = G.busyNow() || q.length ? 0 : free + dt; if (!gift && free > .25 && due() > 0) present(); // never in the middle of something
    const L = q.filter(e => e.t <= t); if (L.length) { q = q.filter(e => e.t > t); L.forEach(e => e.f()); } if (!gift) { return; }
    const o = gift, cam = G.cam; o.t += dt; if (o.t > 6) open(); cam.getWorldDirection(F); U.set(0, 1, 0).applyQuaternion(cam.quaternion); const d = 1.7, h = 2 * d * Math.tan(cam.fov * Math.PI / 360), s = Math.min(h, h * cam.aspect) * 1.0; o.g.position.copy(cam.position).addScaledVector(F, d).addScaledVector(U, h * .04); o.g.quaternion.copy(cam.quaternion); const pop = smooth(0, .3, o.t);
    if (!o.open) { const w = Math.max(0, sin(o.t * 2.6)); o.g.scale.setScalar(s * pop); box.rotation.set(.35, .5 + sin(o.t) * .12, 0); lid.rotation.copy(box.rotation); lid.position.set(0, .125 + w * .012, .05); box.position.y = lid.rotation.z = 0; o.g.rotateZ(sin(o.t * 22) * .06 * w); return; }
    o.open += dt; const k = o.open, u = clamp(k / .5); lid.position.set(u * .30, .125 + sin(u * 2.4) * .34, .05); lid.rotation.z = -u * 2.5; if (k > .75) lid.visible = false; lid.scale.setScalar(Math.max(.001, 1 - smooth(.45, .75, k))); o.it.visible = true; const e = smooth(.05, .5, k), bye = smooth(2.1, 2.5, k); const up = smooth(.16, .75, k), dn = smooth(0, .4, k); box.position.y = -.13 * dn; { const c = Math.cos(.35), q = -.07 + up * .25; o.it.position.set(0, box.position.y + q * c, q * sin(.35) + .10 * smooth(.45, .85, k)); } o.it.scale.setScalar(Math.max(.001, lerp(.5, 1.45, smooth(.2, .95, k)) * smooth(.02, .16, k) * (1 - bye))); o.it.rotation.y = (1 - e) * -5 + sin(k * 2.4) * .35; box.scale.setScalar(Math.max(.001, 1 - bye)); if (k > .12 && k < .9 && Math.random() < .5) G.emit('star', box.getWorldPosition(V()), 1, { r: .05, sp: .25, up: .9, s: [.012, .03], c: '#ffe58a' });
    if (k > 2.5) { G.scene.remove(o.g); box.scale.setScalar(1); lid.scale.setScalar(1); gift = null; btn.classList.remove('on'); show(); free = 0; }
  };
  G.prizeShow = show;
  // the shelf from close by: everything on it dances
  G.ACT.prizes = { run: async P => { P.noStar = 1; const s = shelf(), c = s.getWorldPosition(V()); G.look(c.x, c.y + .24, c.z, 1.12, .8, { el: .10 }); await P.wait(.3); for (let i = 0; i < 6; i++) { Snd.tone([523, 659, 784, 988, 784, 1047][i], .2, 'triangle', .07); await P.wait(.16); } if (save.prizes) G.burst(c.clone().add(V(0, .3, .2)), 14, 1.1); await P.tween(2, k => s.dance(P.t, Math.min(1, k * 6, (1 - k) * 5)), 0); await P.wait(.5); } };
})();
