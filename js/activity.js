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
    b.innerHTML = `<span>${emoji}</span>`;
    b.style.left = x + 'px'; b.style.top = y + 'px';
    parent.appendChild(b);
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
      sec.innerHTML = `<header class="topbar"><button class="btn-round exit-btn" aria-label="Leave">🚪</button><div class="steps"></div><div class="spacer"></div><button class="btn-round snd" aria-label="Sound"></button></header><div class="stage act-stage"></div>`;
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
      });
      const pt = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      const place = e => {
        const r = stage.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
        const x = e.clientX - r.left - w * gx, y = e.clientY - r.top - h * gy - (e.pointerType === 'touch' ? 24 : 0);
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
        if (!drag) return; drag = null; t.classList.remove('held');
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
    hint(el, stage) {
      TT.Act.unhint();
      if (!el) return;
      const h = document.createElement('div'); h.className = 'act-hint'; h.textContent = '👆';
      const place = () => { const r = stage.getBoundingClientRect(), e = el.getBoundingClientRect(); h.style.left = (e.left - r.left + e.width / 2) + 'px'; h.style.top = (e.top - r.top + e.height * .6) + 'px'; };
      stage.appendChild(h); place();
      TT.Act._hint = h; TT.Act._hintT = setTimeout(() => TT.Act.unhint(), 6000);
    },
    unhint() { clearTimeout(TT.Act._hintT); if (TT.Act._hint) { TT.Act._hint.remove(); TT.Act._hint = null; } },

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
