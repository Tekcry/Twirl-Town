/* Twirl Town 3D - the cook book: big photos of every dish, pages that turn under your finger, tap one to cook it */
'use strict';
(function () {
  const G = window.G3, K = window.K3, { clamp } = K, V = G.V, Snd = G.Snd, girl = G.girl, el = document.querySelector('#book'), bk = el.querySelector('.bk'), PI = Math.PI;
  const DISH = [['pizza', ['tomato', 'cheese', 'shroom'], '#ffe2c4', '#ff8fa3'], ['pancakes', ['egg', 'milk', 'strawberry'], '#d9f0ff', '#8cc8ff'], ['spaghetti', ['tomato', 'pasta', 'basil'], '#e4f7dc', '#8fdc9a'], ['salad', ['lettuce', 'tomato', 'cucumber'], '#fff3c9', '#ffd66a'], ['smoothie', ['strawberry', 'banana', 'milk'], '#ffe0ef', '#ff9fcf'], ['toastie', ['bread', 'cheese', 'tomato'], '#e6e0ff', '#b79bff'], ['cookies', ['flour', 'butter', 'choc'], '#d8f5ec', '#8fe0cc'], ['cupcakes', ['flour', 'egg', 'cherry'], '#ffe9d6', '#ffb27a']], N = DISH.length;
  // the finished dish on a pretty cloth
  function plated(id, cloth) {
    const g = new THREE.Group(), f = g.focus = new THREE.Group(), P = K.PROP, put = (o, x, y, z, s = 1, r) => { o.position.set(x, y, z); o.scale.setScalar(s); if (r) o.rotation.set(...r); f.add(o); return o; }, fill = (c, y, r, h) => { const o = P.fill(c); put(o, 0, y, 0); o.scale.set(r, h, r); };
    const cl = K.mk(a => a(K.box(3.2, .02, 3.2, .005), '@1'), cloth, '#ffffff', { pat: 'checks', shadow: false, ink: false }); cl.position.y = -.012; g.add(cl, f);
    if (id === 'pizza') { put(P.board(), 0, 0, 0, 1.05); put(P.pizzabase('#e6ac5a'), 0, .03, 0); fill('#ff5a48', .049, .168, .15); fill('#ffd766', .055, .155, .3); [[-.08, -.06, 'pepperoni'], [.08, -.05, 'pepperoni'], [.0, .09, 'pepperoni'], [-.09, .05, 'mushroom'], [.09, .05, 'mushroom'], [.01, -.01, 'basil']].forEach(([x, z, k], i) => put(P[k](), x, .066, z, 1.25, [0, i, 0])); }
    else if (id === 'smoothie') { put(P.smoothie('#ff9fb8'), 0, .09, 0); put(P.strawberry(), .11, .05, .06, .9, [0, 0, .5]); put(P.banana(), -.11, .045, .06, .9, [-.5, .5, 0]); }
    else if (id === 'toastie') { put(P.plate(), 0, 0, 0, 1.2); put(P.sandwich(), 0, .10, 0, 1.1, [-.5, .3, 0]); put(P.tomatoS(), .15, .03, .08, 1); }
    else if (id === 'cookies') { put(P.plate(), 0, 0, 0, 1.25); [[-.08, .035, .03, 0], [.08, .035, .04, 1], [0, .035, -.08, 2], [.01, .062, .0, 3]].forEach(([x, y, z, r]) => put(P.cookie(), x, y, z, 1.05, [-PI / 2, 0, r])); }
    else if (id === 'cupcakes') { put(P.plate(), 0, 0, 0, 1.35); [[-.10, .04], [.10, .05], [0, -.08]].forEach(([x, z]) => put(P.cupcake(), x, .055, z, 1)); }
    else put(G.dish(id), 0, 0, 0);
    return g;
  }
  let made = null, jobs = [], at = 0, one = true, w = 0, h = 0, Lf = null, slots = [], drag = null, turning = null, P = null, choose = null, still = 0;
  const make = () => { made = DISH.map(([id, ing], i) => { const p = document.createElement('div'); p.className = 'pg'; p.setAttribute('aria-label', id); p.innerHTML = `<div class="ph"></div><div class="ing"></div><div class="gob"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.500 11h19M9.500 7.500c-1-1.500 1-2 0-3.500M14.500 7.500c-1-1.500 1-2 0-3.500"/></svg></div><div class="crl"></div>`; p.i = i; return p; }); DISH.forEach(([id, ing, bg, cl], i) => jobs.push(() => made[i].querySelector('.ph').append(G.picture(plated(id, cl), 560, 560, bg, .62, id === 'pizza' ? .80 : .88)))); DISH.forEach(([, ing], i) => ing.forEach(k => jobs.push(() => made[i].querySelector('.ing').append(G.picture(K.PROP[k](), 112, 112, '#fff1f8', .3, 1.0))))); };
  const div = (c, par, st) => { const d = document.createElement('div'); d.className = c; Object.assign(d.style, st || {}); par.append(d); return d; };
  function lay() { // one page on a phone, two side by side when there is room
    const { W, H } = G.size(); one = W / H < 1.05; h = one ? Math.min(H * .66, W * .80 * 1.50) : Math.min(H * .76, W * .88 / 2 / .76); w = one ? Math.min(W * .82, h / 1.36) : h * .76; bk.className = 'bk' + (one ? ' one' : ''); bk.style.width = (one ? w : w * 2) + 'px'; bk.style.height = h + 'px'; bk.textContent = ''; div('cov', bk); div('stk1', bk, one ? { left: '0', right: '-5px' } : { left: '-5px', right: '-5px' });
    const S = l => div('slot', bk, { left: l + 'px', width: w + 'px', height: h + 'px' }); slots = one ? [null, S(0)] : [S(0), S(w)]; if (!one) at -= at % 2; Lf = div('leaf', bk, { left: (one ? 0 : w) + 'px', width: w + 'px', height: h + 'px', display: 'none' }); Lf.f = div('face', Lf); Lf.b = div('face b', Lf); fillIn();
  }
  const set = (s, i, left) => { if (!s) return; s.textContent = ''; const p = made[i]; if (p) { p.className = 'pg' + (left ? ' l' : ''); s.append(p); p.querySelector('.crl').style.display = (one ? i < N - 1 : i < N - 1 && !left) ? '' : 'none'; } else div('pg' + (left ? ' l' : ''), s); }, per = () => one ? 1 : 2;
  function fillIn() { set(slots[0], at, true); set(slots[1], one ? at : at + 1); }
  // start turning a page: dir 1 = on, -1 = back
  function lift(dir) { const to = at + dir * per(); if (to < 0 || to >= N) return null; const lo = Math.min(at, to); set(Lf.f, one ? lo : lo + 1); if (one) { Lf.b.textContent = ''; div('pg l', Lf.b); } else set(Lf.b, lo + 2, true); Lf.sf = div('shd', Lf.f); Lf.sb = div('shd', Lf.b); set(slots[1], one ? lo + 1 : lo + 3); if (!one) set(slots[0], lo, true); Lf.style.display = 'block'; const t = { dir, to, p: dir > 0 ? 0 : 1 }; show(t); return t; }
  function show(t) { Lf.style.transform = `translateZ(1px) rotateY(${(-180 * t.p).toFixed(2)}deg)`; const s = Math.sin(t.p * PI); Lf.sf.style.opacity = s * .55; Lf.sb.style.opacity = s * .55; if (one) Lf.style.opacity = t.p > .5 ? clamp((1 - t.p) * 3.2) : 1; }
  function land(t, ok) { if (t.done) return; t.done = 1; t.goal = (t.dir > 0) === ok ? 1 : 0; t.ok = ok; turning = t; if (ok) Snd.noise(.22, 2600, .06, .8, .6); }
  const settle = () => { const t = turning; turning = null; if (t.ok) at = t.to; Lf.style.display = 'none'; Lf.style.opacity = 1; Lf.f.textContent = Lf.b.textContent = ''; fillIn(); };
  const flip = dir => { if (turning) { turning.p = turning.goal; settle(); } const t = lift(dir); if (!t) { Snd.no && Snd.no(); return; } still = 0; land(t, true); };
  el.addEventListener('pointerdown', e => { Snd.init(); if (!P || choose === 0) return; still = 0; if (turning) { turning.p = turning.goal; settle(); } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), t0: null, dx: 0 }; el.setPointerCapture && el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = drag.dx = e.clientX - drag.x; if (!drag.t0 && Math.abs(dx) > 9 && !drag.end) { drag.dir = dx < 0 ? 1 : -1; drag.t0 = lift(drag.dir); if (!drag.t0) drag.end = 1; } const t = drag.t0; if (t) { const q = clamp(-dx * t.dir / (w * (one ? .9 : 1.5))); t.p = t.dir > 0 ? q : 1 - q; show(t); } });
  const up = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.t0) { const q = d.t0.dir > 0 ? d.t0.p : 1 - d.t0.p, v = Math.abs(d.dx) / Math.max(1, performance.now() - d.t); land(d.t0, q > .32 || v > .45 && q > .04); return; } if (d.end || Math.abs(d.dx) > 12 || Math.abs(e.clientY - d.y) > 20 || e.type === 'pointercancel') return; const r = bk.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (x < -14 || y < -14 || x > r.width + 14 || y > r.height + 14) return; if (x > r.width - 58 && y > r.height - 58 && at + per() < N) return flip(1); const i = one ? at : at + (x > r.width / 2 ? 1 : 0); if (made[i]) { made[i].classList.add('hit'); Snd.sparkle(); const c = choose; choose = 0; G.later(.28, () => c && c(DISH[i][0])); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const close = () => { el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.classList.remove('show'); }, 480); };
  G.book = { flip, get at() { return at; }, get one() { return one; } };

  G.ACT.book = {
    run: async (Q, id) => {
      P = Q; if (!made) make(); made.forEach(p => p.classList.remove('hit')); const k = DISH.findIndex(d => d[0] === id); if (k >= 0) at = k; still = 0; turning = drag = null; const I = G.thing('island'), bx = I.localToWorld(V(.12, 0, 0)).x; el.classList.add('show'); lay(); G.onsize = () => { if (P) { turning = drag = null; lay(); } };
      let c = 0; Q.every = dt => { // photos are taken one at a time, the open page first
        still += dt; if (turning) { const t = turning, s = dt * (one ? 3.4 : 2.7); t.p = t.goal > t.p ? Math.min(t.goal, t.p + s) : Math.max(t.goal, t.p - s); show(t); if (t.p === t.goal) settle(); } if (jobs.length && ++c % 2 === 0) { const n = c < 6 ? at : 0; jobs.splice(Math.min(n, jobs.length - 1), 1)[0](); } };
      Q.guide = () => { const h2 = G.hand, r = bk.getBoundingClientRect(), t = (still - 1.6) % 4.2, on = still > 1.6 && !drag && !turning && at + per() < N && t < 1.5, k2 = K.smooth(.15, 1.1, t); h2.style.transform = `translate(${(r.right - 60 - k2 * r.width * .55).toFixed(1)}px,${(r.bottom - r.height * .30).toFixed(1)}px)`; h2.className = (on ? 'on' : '') + ' still'; };
      G.look(bx, 1.15, -1.0, 1.9, 1.9, { el: .16 }); girl.busyHands = true; girl.apply(); Snd.whoosh(); I.book.want = 0; await Q.wait(.05); el.classList.add('on'); G.ck.behind(Q, bx).then(() => G.ck.pose(Q, 'read')).catch(() => 0);
      choose = v => { const st = Q.step; if (st) { Q.step = null; st.res(v); } }; const m = await Q.use({ kind: 'free', finger: 1, at: () => V(bx, 1, -1), need: 1e9, ghost: false }); Q.leave = null; Q.next = () => G.start('cook', m); close(); await Q.wait(.18);
    }, off: (Q, ok) => { close(); P = null; choose = null; G.hand.className = ''; G.onsize = null; if (!ok) G.thing('island').book.want = 1; }
  };
})();
