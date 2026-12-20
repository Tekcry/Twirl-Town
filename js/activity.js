/* Twirl Town - shared kit for hands-on activities: scene frame, draggable tools, scrubbing, emoji bubbles, needs. */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx, A = TT.App, S = A.S;

  // add a block of CSS from a script (each activity keeps its styles next to its code)
  TT.css = function (text) { const st = document.createElement('style'); st.textContent = text; document.head.appendChild(st); return st; };

  /* ================= needs (no text, just feelings) ================= */
  const NEEDS = { food: '🍓', clean: '🛁', teeth: '🪥', energy: '😴', fun: '🎈' };
  const RATE = { food: 1 / 4, clean: 1 / 6, teeth: 1 / 8, energy: 1 / 7, fun: 1 / 4 }; // points lost per minute
  TT.Needs = {
    ICONS: NEEDS,
    get: k => S().needs[k],
    bump(k, n) { const N = S().needs; N[k] = Math.max(10, Math.min(100, N[k] + n)); A.save(); },
    set(k, v) { S().needs[k] = Math.max(10, Math.min(100, v)); A.save(); },
    decay() {
      const N = S().needs, now = Date.now(), mins = Math.max(0, Math.min(600, (now - (N.t || now)) / 60000));
      for (const k in RATE) N[k] = Math.max(10, N[k] - mins * RATE[k]);
      N.t = now;
    },
    // the most wanted thing, or null when she's happy
    want(th = 45) { const N = S().needs; let best = null; for (const k in NEEDS) if (N[k] < th && (!best || N[k] < N[best])) best = k; return best; },
  };

  /* ================= emoji bubbles ================= */
  // pop a bubble with emoji over a spot (x, y are px inside parent)
  TT.emote = function (parent, emoji, x, y, opt = {}) {
    const b = document.createElement('div');
    b.className = 'emote' + (opt.think ? ' think' : '') + (opt.cls ? ' ' + opt.cls : '');
    b.innerHTML = `<span>${emoji}</span>` + (opt.think ? '<i class="puff p1"></i><i class="puff p2"></i>' : '');
    b.style.left = x + 'px'; b.style.top = y + 'px';
    parent.appendChild(b);
    // keep the cloud on screen: slide it sideways, the puffs still lead back to her head
    const pw = parent.clientWidth, w = b.offsetWidth + 24, h = b.offsetHeight + (opt.think ? 52 : 12);
    let dx = 0; if (x - w / 2 < 6) dx = 6 - (x - w / 2); else if (pw && x + w / 2 > pw - 6) dx = pw - 6 - (x + w / 2);
    if (y - h < 4) b.style.top = (h + 4) + 'px'; // no room above her head: bring it down over her hair
    if (dx) { const sp = b.querySelector('span'); sp.style.translate = dx + 'px 0'; const p1 = b.querySelector('.p1'); if (p1) p1.style.translate = dx / 3 + 'px 0'; if (!opt.think) b.style.setProperty('--tail', -dx + 'px'); }
    const ms = opt.ms || 1800;
    if (ms > 0) setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 300); }, ms);
    return b;
  };
  // floating particles: hearts, bubbles, crumbs...
  TT.floaty = function (parent, txt, x, y, cls = 'up', ms = 1500) {
    const s = document.createElement('span'); s.className = 'bp ' + cls; s.textContent = txt;
    s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
    parent.appendChild(s); setTimeout(() => s.remove(), ms); return s;
  };

  /* ================= activity scene frame ================= */
  // Minimal frame: a door to leave, a row of step dots, and the stage.
  TT.Act = {
    scene(id, { back = 'house', steps = [], cls = '' } = {}) {
      const sec = document.createElement('section');
      sec.className = `scene act ${id} ${cls}`; sec.id = 's-' + id;
      sec.innerHTML = `<header class="topbar"><button class="btn-round exit-btn" aria-label="Back">${TT.icon('back')}</button><div class="steps"></div><div class="spacer"></div><button class="btn-round snd" aria-label="Sound"></button></header><div class="stage act-stage"></div>`;
      document.getElementById('app').appendChild(sec);
      const stage = sec.querySelector('.stage');
      const stepsEl = sec.querySelector('.steps');
      const api = {
        sec, stage, back, visit: 0,
        steps(list) { api.list = list; stepsEl.innerHTML = list.map(e => `<i>${e}</i>`).join(''); api.step(0); },
        step(i) { api.cur = i; stepsEl.querySelectorAll('i').forEach((el, k) => { el.classList.toggle('done', k < i); el.classList.toggle('now', k === i); }); },
        exit() { Sfx.tap(); A.go(api.back); },
        // little celebration then (optionally) head back
        finish(leaveAfter = 0) {
          api.step(api.list ? api.list.length : 0); Sfx.sparkle();
          const r = stage.getBoundingClientRect();
          for (let i = 0; i < 6; i++) setTimeout(() => TT.sparkle(r.left + Math.random() * r.width, r.top + Math.random() * r.height * .7, 12), i * 140);
          // only leave if this is still the same visit (re-entering bumps the visit counter)
          const visit = api.visit;
          if (leaveAfter) setTimeout(() => { if (api.visit === visit && sec.classList.contains('active')) A.go(api.back); }, leaveAfter);
        },
      };
      sec.querySelector('.exit-btn').addEventListener('click', () => api.exit());
      // every time the scene is shown counts as a new visit
      let wasOn = false;
      new MutationObserver(() => { const on = sec.classList.contains('active'); if (on && !wasOn) api.visit++; wasOn = on; }).observe(sec, { attributes: true, attributeFilter: ['class'] });
      if (steps.length) api.steps(steps);
      return api;
    },

    /* A tool you pick up and move with your finger. Returns the element.
       opt: { html, x, y (px or % strings for its home spot), w, h, grab: [gx, gy] fraction of the tool that sits under the finger,
              down(p), move(p, d), up(p) -> return true to keep it where it was dropped }
       p = { x, y } stage px of the grab point; d = { dx, dy } since last move */
    tool(stage, opt) {
      const t = document.createElement('div');
      t.className = 'tool ' + (opt.cls || '');
      t.style.width = opt.w + 'px'; t.style.height = (opt.h || opt.w) + 'px';
      t.innerHTML = opt.html;
      const home = () => { t.style.left = typeof opt.x === 'number' ? opt.x + 'px' : opt.x; t.style.top = typeof opt.y === 'number' ? opt.y + 'px' : opt.y; t.style.transform = ''; };
      home(); stage.appendChild(t);
      const [gx, gy] = opt.grab || [.5, .5];
      let drag = null;
      t.addEventListener('pointerdown', e => {
        if (t.classList.contains('off')) return;
        e.preventDefault(); Sfx.init();
        try { t.setPointerCapture(e.pointerId); } catch (_) { }
        const r = stage.getBoundingClientRect(), tr = t.getBoundingClientRect();
        drag = { ox: tr.left - r.left, oy: tr.top - r.top, lx: e.clientX, ly: e.clientY };
        t.classList.add('held'); TT.Act.unhint();
        Sfx.pop();
        place(e);
        opt.down && opt.down(pt(e));
        // opt.repeat: held still, the tool keeps acting (food held at her mouth keeps being eaten)
        if (opt.repeat) { clearInterval(t._rep); t._rep = setInterval(() => { if (!drag || !t.isConnected) { clearInterval(t._rep); return; } if (t._at) opt.move(t._at, { dx: 0, dy: 0, held: true }); }, 150); }
      });
      const pt = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const place = e => {
        const r = stage.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
        // carried things float above the finger; drawing tools (opt.direct) mark right where the finger is
        const x = e.clientX - r.left - w * gx, y = e.clientY - r.top - h * gy - (opt.direct ? 0 : TT.lift(e));
        t.style.transform = `translate(${x - drag.ox}px, ${y - drag.oy}px)`;
        t._at = { x: x + w * gx, y: y + h * gy };
      };
      t.addEventListener('pointermove', e => {
        if (!drag) return;
        place(e);
        const d = { dx: e.clientX - drag.lx, dy: e.clientY - drag.ly }; drag.lx = e.clientX; drag.ly = e.clientY;
        opt.move && opt.move(t._at, d);
      });
      const end = e => {
        if (!drag) return; drag = null; t.classList.remove('held'); clearInterval(t._rep);
        const keep = opt.up && opt.up(t._at || pt(e));
        if (!keep) { t.classList.add('back'); home(); setTimeout(() => t.classList.remove('back'), 300); }
      };
      t.addEventListener('pointerup', end); t.addEventListener('pointercancel', end);
      t.reset = home;
      return t;
    },

    /* Scrub detector: feed it movements; it counts real back-and-forth rubbing. */
    scrubber() {
      let dir = 0, run = 0;
      return {
        total: 0, flips: 0,
        feed(dx, dy) {
          const m = Math.abs(dx) > Math.abs(dy) ? dx : dy, len = Math.hypot(dx, dy);
          this.total += len; run += len;
          const nd = Math.sign(m);
          if (nd && nd !== dir) { if (run > 6) this.flips++; dir = nd; run = 0; }
          return len;
        },
      };
    },

    // a pointing hand that shows a small child what to touch next
    /* Show a child what to do next.
       el: the thing to use. It jumps and wiggles.
       to: where it goes (an element, {x, y} in stage px, or a function returning either).
           With a target, a dashed arrow appears and a hand carries a see-through copy along it.
           Without one, a hand taps the thing.
       It replays while nobody touches the screen, quickly at first then every ~10s, and never gives up
       while that step is still waiting, so kids are never left stuck. */
    hint(el, stage, to) {
      TT.Act.unhint();
      if (!el) return;
      const g = TT.Guide;
      const cur = g.cur = { el, stage, to: to !== undefined ? to : el._to, plays: 0, at: performance.now() };
      // give the child half a second to try first, then fade the help in
      TT.Act._hintDelay = setTimeout(() => { if (g.cur !== cur) return; cur.at = performance.now(); g.play(cur); g.spot(cur); }, 500);
      TT.Act._hintT = setInterval(() => {
        const c = g.cur; if (!c) return;
        // gone for good (removed, or the scene was left): stop. Just busy (held, dimmed): wait and try again.
        const sec = c.el.isConnected && c.el.closest('.scene');
        if (!c.el.isConnected || (sec && !sec.classList.contains('active'))) { TT.Act.unhint(); return; }
        g.spotMove(c);
        if (!g.usable(c.el)) return;
        const idle = performance.now() - g.lastTouch, gap = c.plays < 4 ? 4500 : 9500;
        if (idle > gap && performance.now() - (c.at || 0) > gap) { c.at = performance.now(); g.play(c); }
      }, 1000);
    },
    unhint() {
      clearInterval(TT.Act._hintT); clearTimeout(TT.Act._hintT); clearTimeout(TT.Act._hintDelay);
      TT.Guide.cur = null; TT.Guide.stop(); TT.Guide.spotOff();
      if (TT.Act._hint) { TT.Act._hint.remove(); TT.Act._hint = null; }
    },
    // remember where a tool should be taken, for hints
    target(el, to) { if (el) el._to = to; return el; },

    // is point p (stage px) inside element el?
    over(p, el, pad = 0) {
      if (!p || !el) return false;
      const st = el.closest('.stage').getBoundingClientRect(), r = el.getBoundingClientRect();
      return p.x > r.left - st.left - pad && p.x < r.right - st.left + pad && p.y > r.top - st.top - pad && p.y < r.bottom - st.top + pad;
    },
    // map a point in an SVG's own coordinates to stage px
    svgToStage(svg, x, y) {
      const p = svg.createSVGPoint(); p.x = x; p.y = y; const m = svg.getScreenCTM(); const st = svg.closest('.stage').getBoundingClientRect();
      if (!m) return { x: 0, y: 0 }; const q = p.matrixTransform(m); return { x: q.x - st.left, y: q.y - st.top };
    },
    stageToSvg(svg, x, y) {
      const st = svg.closest('.stage').getBoundingClientRect(); const p = svg.createSVGPoint(); p.x = x + st.left; p.y = y + st.top;
      const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    },
  };
})(window.TT);

/* ================= the guide: wiggles, arrows and a helping hand ================= */
(function () {
  const G = TT.Guide = { cur: null, lastTouch: 0, layer: null, raf: 0 };
  document.addEventListener('pointerdown', () => { G.lastTouch = performance.now(); G.stop(); }, true);

  // is this thing on screen and ready to use?
  G.usable = el => {
    if (!el || !el.isConnected) return false;
    if (el.closest('.off, .gone, .held, [hidden]')) return false;
    const sec = el.closest('.scene'); if (sec && !sec.classList.contains('active')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) return false;
    const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0;
  };
  const centre = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  // where should it go, in screen px?
  function resolve(to, stage) {
    if (typeof to === 'function') to = to();
    if (!to) return null;
    if (to instanceof Element) return G.usable(to) || to.getBoundingClientRect().width ? centre(to) : null;
    if (typeof to.x === 'number') { const r = ((stage && stage.closest('.stage')) || stage || document.body).getBoundingClientRect(); return { x: r.left + to.x, y: r.top + to.y }; }
    return null;
  }

  // jump and wiggle (uses translate/rotate so it never fights the element's own transform)
  G.wiggle = el => {
    if (!el || !el.isConnected) return;
    const svg = el instanceof SVGElement && !(el instanceof SVGSVGElement);
    const cls = svg ? 'nudge-svg' : 'nudge';
    el.classList.remove('nudge', 'nudge-svg'); void el.getBoundingClientRect(); el.classList.add(cls);
    clearTimeout(el._nudgeT); el._nudgeT = setTimeout(() => el.classList.remove(cls), 1000);
  };

  // fade the helping hand and arrow out rather than cutting them off
  // a see-through copy of just the item's picture (never its card)
  G.copy = (el, cls) => {
    const r = el.getBoundingClientRect();
    if (!(r.width < 260 && r.height < 260) || r.width < 2) return null;
    const ghost = document.createElement('div'); ghost.className = cls;
    const src = el.classList.contains('item') && el.querySelector('svg') || el;
    const cl = src.cloneNode(true); cl.removeAttribute('id'); cl.classList.remove('nudge', 'nudge-svg', 'glow', 'held', 'off');
    if (el instanceof SVGElement && !(el instanceof SVGSVGElement)) {
      const owner = el.ownerSVGElement, vb = el.getBBox ? el.getBBox() : null;
      if (!owner || !vb) return null;
      const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.width} ${vb.height}`); cl.removeAttribute('transform'); sv.appendChild(cl); ghost.appendChild(sv);
    } else { cl.style.cssText = ''; cl.style.width = '100%'; cl.style.height = '100%'; ghost.appendChild(cl); }
    ghost.style.width = r.width + 'px'; ghost.style.height = r.height + 'px';
    return ghost;
  };

  G.stop = () => {
    cancelAnimationFrame(G.raf);
    const l = G.layer; G.layer = null;
    if (l) { l.classList.add('out'); setTimeout(() => l.remove(), 260); }
  };

  /* A faded outline of the item stays on the spot where it has to go, for as long as the step waits,
     so kids can always see the goal (it follows the spot if it moves, e.g. her mouth). */
  G.spot = c => {
    G.spotOff();
    const a = G.usable(c.el) ? centre(c.el) : null, b = resolve(c.to, c.stage);
    if (!b || (a && Math.hypot(b.x - a.x, b.y - a.y) < 30)) return;
    // a faded outline of the actual item, sitting where it has to go
    const d = G.copy(c.el, 'guide-spot'); if (!d) return;
    d.style.transform = `translate(${b.x}px, ${b.y}px)`;
    document.body.appendChild(d); G.spotEl = d;
    requestAnimationFrame(() => d.classList.add('in'));
  };
  G.spotMove = c => {
    const d = G.spotEl; if (!d) return;
    const sec = c.el.isConnected && c.el.closest('.scene');
    const b = sec && sec.classList.contains('active') ? resolve(c.to, c.stage) : null;
    if (!b) { d.classList.remove('in'); return; }
    d.classList.add('in'); d.style.transform = `translate(${b.x}px, ${b.y}px)`;
  };
  G.spotOff = () => { const d = G.spotEl; G.spotEl = null; if (!d) return; d.classList.remove('in'); setTimeout(() => d.remove(), 320); };

  G.play = c => {
    if (!G.usable(c.el)) return;
    c.plays++;
    G.stop(); G.wiggle(c.el);
    const a = centre(c.el), b = resolve(c.to, c.stage);
    const lay = G.layer = document.createElement('div'); lay.className = 'guide';
    document.body.appendChild(lay);
    const hand = document.createElement('div'); hand.className = 'guide-hand'; hand.textContent = '👆';
    if (!b || Math.hypot(b.x - a.x, b.y - a.y) < 30) {
      // a thing to tap: the hand taps it a few times
      hand.classList.add('tap'); hand.style.left = a.x + 'px'; hand.style.top = a.y + 'px';
      lay.appendChild(hand); setTimeout(() => { if (G.layer === lay) G.stop(); }, 2600);
      return;
    }
    // a thing to carry: dashed arrow + hand carrying a see-through copy
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    const lift = Math.min(140, d * .3), mx = (a.x + b.x) / 2 - dy / d * lift * .3, my = (a.y + b.y) / 2 - lift;
    const path = `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`;
    lay.innerHTML = `<svg class="guide-svg" width="100%" height="100%"><path class="g-shadow" d="${path}" pathLength="100"/><path class="g-line" d="${path}" pathLength="100"/></svg>`;
    // arrow head at the end, pointing along the curve
    const ang = Math.atan2(b.y - my, b.x - mx) * 180 / Math.PI;
    const head = document.createElement('div'); head.className = 'guide-head';
    head.style.left = b.x + 'px'; head.style.top = b.y + 'px'; head.style.setProperty('--a', ang + 'deg');
    lay.appendChild(head);
    const ring = document.createElement('div'); ring.className = 'guide-ring'; ring.style.left = b.x + 'px'; ring.style.top = b.y + 'px'; lay.appendChild(ring);
    const ghost = G.copy(c.el, 'guide-ghost');
    if (ghost) lay.appendChild(ghost);
    lay.appendChild(hand);
    const t0 = performance.now(), TRIP = 1500, LOOPS = 2;
    const at = t => { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * mx + t * t * b.x, y: u * u * a.y + 2 * u * t * my + t * t * b.y }; };
    const step = now => {
      if (G.layer !== lay) return;
      const e = now - t0, k = Math.floor(e / (TRIP + 400));
      if (k >= LOOPS) { G.stop(); return; }
      const f = (e % (TRIP + 400)) / TRIP;
      const press = f < .18, carry = f >= .18 && f <= 1;
      const tt = carry ? (f - .18) / .82 : f > 1 ? 1 : 0;
      const ez = tt < .5 ? 2 * tt * tt : 1 - Math.pow(-2 * tt + 2, 2) / 2;
      const p = at(ez);
      hand.style.left = p.x + 'px'; hand.style.top = p.y + 'px';
      hand.style.transform = `translate(-30%, 0) scale(${press ? 1 - f * 1.2 : f > 1 ? 1.1 : .8})`;
      hand.style.opacity = f > 1 ? String(Math.max(0, 1 - (f - 1) * 4)) : '1';
      if (ghost) { ghost.style.left = p.x + 'px'; ghost.style.top = p.y + 'px'; ghost.style.opacity = f > 1 ? '0' : press ? String(f * 3) : '.55'; }
      ring.classList.toggle('pop', f > .95);
      G.raf = requestAnimationFrame(step);
    };
    G.raf = requestAnimationFrame(step);
  };

  /* Drawers (wardrobe, salons, toys, decorating): every so often a clothing item
     jumps and a hand shows it being dragged onto her. */
  let idleSince = performance.now();
  document.addEventListener('pointerdown', () => { idleSince = performance.now(); }, true);
  setInterval(() => {
    if (G.cur || G.layer) return;
    const now = performance.now(); if (now - idleSince < 7000) return;
    const sec = document.querySelector('.scene.active'); if (!sec) return;
    const dr = sec.querySelector('.drawer');
    const closed = dr && (sec.classList.contains('drawer-closed') || dr.getBoundingClientRect().top > innerHeight - 20);
    if (!dr || closed || !G.usable(dr)) {
      // no drawer: the scene can say what to point at (house spots, town signs, game cards)
      const sc = TT.App.SCENES[sec.id.replace(/^s-/, '')], h = sc && sc.idleHint && sc.idleHint();
      if (h && h.el && G.usable(h.el)) { idleSince = now + 2000; G.play({ el: h.el, stage: null, to: h.to || null, plays: 0 }); }
      return;
    }
    const items = [...dr.querySelectorAll('.carousel .item:not(.on)')].filter(i => { const r = i.getBoundingClientRect(), cr = dr.querySelector('.carousel').getBoundingClientRect(); return r.left >= cr.left - 2 && r.right <= cr.right + 2 && r.width > 10; });
    if (!items.length) return;
    const item = items[Math.floor(Math.random() * items.length)];
    const tgt = sec.querySelector('.stage .char-svg:not([style*="none"]), .stage .b-char, .stage svg.hand-svg, .stage [data-drop]') || sec.querySelector('.stage');
    idleSince = now;
    // only tools and things to place are carried; picking a look is a tap, so the hand just taps it
    const sc = TT.App.SCENES[sec.id.replace(/^s-/, '')], tab = sc && sc.drawer && sc.drawer.tab;
    const carry = sc && sc.dragHint ? sc.dragHint() : !!(tab && (tab.drag || /^(Polish|Eyeshadow|Lips|Blush|Lashes|Paint|Stickers)$/.test(tab.label || '') || ((tab.zone || []).includes('house') && !/^(Walls|Floors)$/.test(tab.label || ''))));
    G.play({ el: item, stage: null, to: carry ? tgt : null, plays: 0 });
  }, 1000);
})();
