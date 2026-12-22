/* Twirl Town - kitchen activities:
   #eat  - snack time at the table: open the fridge, fill the plate, feed her bite by bite, wipe her face.
   #bake - bake cupcakes: mix, fill the cases, bake in the oven, decorate, then feed her one. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, R, L, at } = TT.H;
  const { shade, HEART, STAR } = TT;

  /* ================= little helpers ================= */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ol = f => shade(f, -0.3);
  const o = (d, f, x = '') => P(d, f, ol(f), x);
  const oc = (cx, cy, r, f, x = '') => C(cx, cy, r, f, ol(f), x);
  const oe = (cx, cy, rx, ry, f, x = '') => E(cx, cy, rx, ry, f, ol(f), x);
  const shine = (x, y, rx, ry, op = .55) => E(x, y, rx, ry, '#ffffff', '', `opacity="${op}"`);
  const div = (cls, html, parent) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; if (parent) parent.appendChild(d); return d; };
  const hex = h => { h = h.replace('#', ''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, '0')).join(''); };
  let UID = 0; const uid = p => p + (++UID);
  const near = (p, q, r) => Math.hypot(p.x - q.x, p.y - q.y) < r;
  // every tool has its own little idle life, out of step with the others
  const stagger = t => { const w = t.firstElementChild; if (w) w.style.animationDelay = `-${(Math.random() * 2.6).toFixed(2)}s`; return t; };
  // a quick reaction (squash, plop); restarts if it is already playing
  function react(el, cls, ms = 400) { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); clearTimeout(el['_r' + cls]); el['_r' + cls] = setTimeout(() => el.classList.remove(cls), ms); }
  function using(el, ms = 200) { el.classList.add('use'); clearTimeout(el._useT); el._useT = setTimeout(() => el.classList.remove('use'), ms); }
  // drag with the finger: progress 0..1 along a pull, for doors that swing open or shut
  function pull(el, { start, move, end }) {
    let d = null;
    el.addEventListener('pointerdown', e => {
      if (!start(e)) return;
      e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint();
      try { el.setPointerCapture(e.pointerId); } catch (_) { }
      d = { x: e.clientX, y: e.clientY };
    });
    el.addEventListener('pointermove', e => { if (d && move(e.clientX - d.x, e.clientY - d.y) === true) d = null; });
    const up = () => { if (!d) return; d = null; end(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  // a bag of timers that can all be stopped when a scene is left
  function Clock() {
    const ts = new Set();
    return {
      after(ms, fn) { const t = setTimeout(() => { ts.delete(t); fn(); }, ms); ts.add(t); return t; },
      every(ms, fn) { const t = setInterval(fn, ms); ts.add(t); return t; },
      stop(t) { clearTimeout(t); clearInterval(t); ts.delete(t); },
      clear() { ts.forEach(t => { clearTimeout(t); clearInterval(t); }); ts.clear(); },
    };
  }

  // keep a tool's home spot and size in step with the screen
  function placeTool(t, x, y, w, h) {
    t.opt.x = Math.round(x); t.opt.y = Math.round(y);
    if (w) { t.style.width = w + 'px'; t.style.height = (h || w) + 'px'; t.opt.w = w; t.opt.h = h || w; }
    if (!t.classList.contains('held')) t.reset();
  }
  // fade something away (then hide/remove it) instead of cutting it off
  function vanish(el, remove) { el.classList.add('k-vanish'); setTimeout(() => { el.classList.remove('k-vanish'); if (remove) el.remove(); else el.classList.add('gone'); }, 320); }
  // a small progress bar near the work (the fill is a scaleX transform: cheap)
  function bar(parent) {
    const b = div('k-bar', '<i></i>', parent), fill = b.firstChild;
    return { el: b, at(x, y) { b.style.left = x + 'px'; b.style.top = y + 'px'; }, set(f) { fill.style.transform = `scaleX(${clamp(f, 0, 1).toFixed(3)})`; }, show(on) { b.classList.toggle('on', !!on); } };
  }
  const box = (el, x, y, w, h) => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; };

  /* ================= sounds ================= */
  const K = {
    crunch() { for (let i = 0; i < 5; i++) Sfx.tone(110 + Math.random() * 230, .045, 'square', .045, i * .04, .5); },
    chew() { Sfx.tone(170 + Math.random() * 50, .07, 'triangle', .05, 0, .7); },
    gulp() { Sfx.tone(240, .13, 'sine', .14, 0, .5); Sfx.tone(380, .1, 'sine', .07, .15, .6); },
    crack() { Sfx.tone(1500, .025, 'square', .06); Sfx.tone(620, .06, 'triangle', .08, .02, .5); },
    splat() { Sfx.tone(320, .14, 'sine', .12, 0, .4); },
    pour() { Sfx.tone(500 + Math.random() * 400, .06, 'sine', .025, 0, 1.4); },
    tick(h) { Sfx.tone(h ? 1700 : 1300, .025, 'square', .035); },
    ding() { Sfx.tone(1568, .7, 'sine', .14); Sfx.tone(2093, .9, 'sine', .1, .18); },
    hum() { Sfx.tone(150, .3, 'sine', .07, 0, 1.6); },
    clunk() { Sfx.tone(150, .12, 'triangle', .12, 0, .6); },
    squish() { Sfx.tone(260 + Math.random() * 120, .07, 'sine', .045, 0, 1.5); },
    rattle() { for (let i = 0; i < 3; i++) Sfx.tone(2200 + Math.random() * 1600, .015, 'square', .02, i * .03); },
    whisk() { Sfx.tone(700 + Math.random() * 400, .05, 'triangle', .03, 0, .6); },
    giggle() { [0, 1, 2, 3, 4].forEach(i => Sfx.tone(720 + (i % 2) * 90 + Math.random() * 40, .08, 'sine', .07, i * .085, 1.25)); },
    yum() { Sfx.tone(520, .12, 'sine', .08, 0, 1.3); Sfx.tone(780, .16, 'sine', .07, .12, 1.2); },
    brr() { for (let i = 0; i < 6; i++) Sfx.tone(220 + (i % 2) * 30, .05, 'triangle', .05, i * .05); },
    hot() { Sfx.tone(900, .3, 'sawtooth', .03, 0, .5); },
  };

  /* ================= particles ================= */
  function fly(parent, cls, x0, y0, x1, y1, ms = 500, ease = 'ease-in', style = '') {
    const d = div('k-pt ' + cls, '', parent);
    d.style.cssText = `left:${x0}px;top:${y0}px;${style}`;
    const a = d.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-50% + ${y1 - y0}px))` }], { duration: ms, easing: ease, fill: 'forwards' });
    a.onfinish = () => d.remove();
    return d;
  }
  function puff(parent, x, y, color = '#ffffff', size = 30, up = 30) {
    const d = div('k-puff', '', parent);
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color}`;
    d.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .95 }, { transform: `translate(calc(-50% + ${rnd(-30, 30)}px), calc(-50% - ${rnd(up * .4, up)}px)) scale(1.9)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  function crumbs(parent, x, y, color, n = 5) {
    for (let i = 0; i < n; i++) { const s = TT.floaty(parent, '●', x + rnd(-16, 16), y + rnd(0, 10), 'crumb', 800); s.style.color = color; s.style.fontSize = rnd(7, 14) + 'px'; s.style.zIndex = 9; }
  }
  function confetti(parent, n = 40) {
    const r = parent.getBoundingClientRect(), cols = ['#ff4fa3', '#ffcf4a', '#7cc8ff', '#9b6bff', '#7de3c4', '#ff7a7a'];
    for (let i = 0; i < n; i++) {
      const d = div('k-conf', '', parent), x = Math.random() * r.width;
      d.style.cssText = `left:${x}px;top:-20px;background:${cols[i % cols.length]}`;
      d.animate([{ transform: `translate(0,0) rotate(0)` }, { transform: `translate(${rnd(-60, 60)}px, ${r.height * rnd(.6, 1)}px) rotate(${rnd(360, 900)}deg)` }], { duration: rnd(1400, 2400), delay: rnd(0, 400), easing: 'ease-in', fill: 'forwards' }).onfinish = () => d.remove();
    }
  }

  // drag a floating copy of something (food out of the fridge)
  function floatDrag(stage, e, html, size, onMove, onUp) {
    e.preventDefault(); Sfx.init(); Sfx.pop(); TT.Act.unhint();
    const src = e.currentTarget; try { src.setPointerCapture(e.pointerId); } catch (_) { }
    const f = div('k-float', html, stage); f.style.width = f.style.height = size + 'px';
    const off = TT.lift(e);
    const pos = ev => { const r = stage.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top - off }; };
    const put = p => { f.style.transform = `translate(${p.x - size / 2}px, ${p.y - size / 2}px)`; };
    put(pos(e));
    const mv = ev => { const p = pos(ev); put(p); onMove && onMove(p); };
    const end = ev => {
      src.removeEventListener('pointermove', mv); src.removeEventListener('pointerup', end); src.removeEventListener('pointercancel', end);
      const keep = onUp(pos(ev), f);
      if (!keep) vanish(f, true);
    };
    src.addEventListener('pointermove', mv); src.addEventListener('pointerup', end); src.addEventListener('pointercancel', end);
  }

  /* ================= food facts ================= */
  const FOODC = { apple: '#ff4d5e', banana: '#ffd84a', strawberry: '#ff3f6a', watermelon: '#ff5f7e', grapes: '#9b6bff', orange: '#ffa53a', carrot: '#ff8a2a', broccoli: '#3fae5a', corn: '#ffd84a', pizza: '#e8463e', sandwich: '#f0c070', pancakes: '#b8641e', spaghetti: '#c0502a', sushi: '#ff8a6a', taco: '#ffcf5a', cupcake: '#ff9fd0', donut: '#ff8fc7', icecream: '#ff9fd0', cookie: '#8a5228', cake: '#ff9fd0', lollipop: '#ff8fc7', popcorn: '#f6e7b0', lemon: '#fff04a', chilli: '#ff3b3b' };
  const MESSY = { watermelon: 1, pizza: 1, pancakes: 1, spaghetti: 1, taco: 1, cupcake: 1, donut: 1, icecream: 1, cake: 1, chilli: 1, strawberry: 1, lollipop: 1, cookie: 1, orange: 1 };
  const DRINK = { milk: '#ffffff', juice: '#ffa53a', milkshake: '#ffa3cf' };
  const VEG = { carrot: '🥕💪', broccoli: '🥦💪', corn: '🌽💪' };
  const LOOK = { love: '😍', yum: '😋', veg: '🙂', sour: '🤔', spicy: '😳', cold: '😋', party: '🤩', drink: '😋' };
  // bites come off the top of the food: [cx, cy, r] circles cut by a mask
  const BITES = [
    [[50, 0, 20], [31, 8, 12], [69, 7, 12]],
    [[47, 22, 21], [28, 30, 13], [68, 28, 13]],
    [[52, 44, 22], [30, 52, 13], [72, 50, 13]],
  ];
  const foodHtml = (art, mid) => `<svg viewBox="0 0 100 100"><defs><mask id="${mid}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><g class="bm"></g></mask></defs><g mask="url(#${mid})">${art}</g></svg>`;
  const biteMark = (el, n) => { const g = el.querySelector('.bm'), b = BITES[n - 1]; if (g && b) g.insertAdjacentHTML('beforeend', b.map(([x, y, r]) => `<circle cx="${x + rnd(-3, 3)}" cy="${y}" r="${r}" fill="#000"/>`).join('')); };

  /* ================= the girl sitting at a table ================= */
  const MOUTH = { x: 150, y: 185 };
  function Diner(stage, T) {
    const wrap = div('k-diner', `<svg class="k-char" viewBox="30 28 240 330" aria-label="Me"><g class="k-lean"><g class="k-fx"><g class="k-breath"><g class="k-chair"></g><g class="k-body"></g><g class="k-bib"></g><g class="k-mess"></g><g class="k-arms"></g></g></g></g></svg>`, stage);
    const table = div('k-table', '<i></i>', stage);
    const svg = wrap.querySelector('svg');
    const part = n => svg.querySelector('.k-' + n);
    const D = { wrap, table, svg, expr: null, mouthV: 0, chewing: false, busy: false, full: false, messes: [], stains: [], poseName: null, lookPt: null, g: null };
    let exprTok = 0, poseTok = 0, leanT = 0, bubble = null, lastRefuse = 0, refuseN = 0;

    const chair = () => R(62, 214, 176, 150, 34, '#ff9fd0', ol('#ff9fd0'), 'stroke-width="3"') + R(74, 226, 152, 130, 26, '#ffc4e1') + at(HEART, 150, 262, 26, '#ffffff', 'none', 0, 'opacity=".7"');
    const bib = () => {
      let s = P('M124,219 Q150,238 176,219 L188,232 Q194,292 150,308 Q106,292 112,232 Z', '#ffffff', '#ff9fd0', 'stroke-width="3"') +
        P('M118,240 Q116,284 150,298 Q184,284 182,240', 'none', '#ffc4e1', 'stroke-width="3" stroke-dasharray="2 6"') +
        at(HEART, 150, 262, 18, '#ff8fc7', '#e0559c', 1.4);
      D.stains.forEach(m => { s += C(m.x, m.y, m.r, m.c, '', 'opacity=".75"'); });
      return s;
    };
    function drawMess() {
      D.messes = D.messes.filter(m => m.a > .04);
      const g = part('mess');
      g.innerHTML = D.messes.map((m, i) =>
        `<g data-i="${i}" class="${m.fresh ? 'k-mess-new' : ''}" opacity="${(m.a * .9).toFixed(2)}">${E(m.x, m.y, m.rx, m.ry, m.c, shade(m.c, -0.2), 'stroke-width="1"')}${C(m.x + m.rx * .6, m.y + m.ry + 2, m.ry * .55, m.c)}${E(m.x - m.rx * .35, m.y - m.ry * .3, m.rx * .3, m.ry * .25, '#ffffff', '', 'opacity=".5"')}</g>`).join('');
      D.messes.forEach((m, i) => { m.fresh = false; m.el = g.children[i]; });
    }
    // a small child's hand, wrist at 0,0, fingers up, palm towards us
    function hand(sk, d) {
      const shapes = `<path d="M-9.5,2 C-12,-8 -11.5,-16 -9.5,-21 L9.5,-21 C11.5,-16 12,-8 9.5,2 Z"/>` +
        [[-7, 9.5], [-2.3, 12], [2.4, 11.5], [7, 8.5]].map(([x, h]) => `<rect x="${x - 2.5}" y="${-19 - h}" width="5" height="${h + 4}" rx="2.5"/>`).join('') +
        `<rect x="-3" y="-12" width="6" height="12" rx="3" transform="translate(-9 -3) rotate(-52)"/>`;
      return `<g fill="${sk}" stroke="${d}" stroke-width="3.4" stroke-linejoin="round">${shapes}</g><g fill="${sk}">${shapes}</g>` + L('M-5,-10 Q0,-7 5,-10', d, 1, 'opacity=".4"');
    }
    function forearm(ex, ey, wx, wy, rot, sk, d, cls) {
      return `<g class="k-arm ${cls}" style="transform-origin:${ex}px ${ey}px"><path d="M${ex},${ey} L${wx},${wy}" stroke="${d}" stroke-width="20" stroke-linecap="round"/><path d="M${ex},${ey} L${wx},${wy}" stroke="${sk}" stroke-width="16" stroke-linecap="round"/><g transform="translate(${wx} ${wy}) rotate(${rot})">${hand(sk, d)}</g></g>`;
    }
    function drawArms() {
      const sk = S().skin, d = shade(sk, -0.22), p = D.poseName;
      let s = '';
      if (p === 'stop') s = forearm(207, 334, 228, 266, 14, sk, d, 'up');
      if (p === 'fan') s = forearm(93, 334, 106, 264, -28, sk, d, 'wave') + forearm(207, 334, 194, 264, 28, sk, d, 'wave rev');
      if (p === 'cheer') s = forearm(93, 334, 72, 266, -22, sk, d, 'bounce') + forearm(207, 334, 228, 266, 22, sk, d, 'bounce rev');
      part('arms').innerHTML = s;
    }
    function applyMouth() {
      const tm = svg.querySelector('.tm'); if (!tm) return;
      const v = D.mouthV;
      tm.setAttribute('transform', `scale(${(1 + .5 * v).toFixed(2)} ${(v * 1.55).toFixed(2)})`);
    }
    D.render = () => {
      part('chair').innerHTML = chair();
      part('body').innerHTML = TT.renderCharacter(S(), { expr: D.expr });
      part('bib').innerHTML = bib();
      drawMess(); drawArms(); D.lookAt(D.lookPt); applyMouth();
    };
    D.mouth = v => { D.mouthV = clamp(v, 0, 1); applyMouth(); };
    D.lookAt = q => {
      D.lookPt = q;
      svg.querySelectorAll('.pupil').forEach((pp, i) => {
        if (!q) { pp.removeAttribute('transform'); return; }
        const ex = i ? 173 : 127;
        pp.setAttribute('transform', `translate(${(clamp((q.x - ex) / 30, -1, 1) * 3.6).toFixed(1)} ${(clamp((q.y - 150) / 50, -1, 1) * 3.4).toFixed(1)})`);
      });
    };
    D.setExpr = (e, ms) => {
      D.expr = e; D.render(); const tk = ++exprTok;
      if (ms) T.after(ms, () => { if (tk === exprTok) { D.expr = null; D.render(); } });
    };
    D.pose = (p, ms) => { D.poseName = p; drawArms(); const tk = ++poseTok; if (ms) T.after(ms, () => { if (tk === poseTok) { D.poseName = null; drawArms(); } }); };
    D.fx = (cls, ms) => { const f = part('fx'); f.setAttribute('class', 'k-fx'); void f.getBoundingClientRect(); f.classList.add(cls); T.after(ms, () => f.classList.remove(cls)); };
    D.lean = deg => { part('lean').style.transform = deg ? `rotate(${deg}deg)` : ''; };
    D.toSvg = p => TT.Act.stageToSvg(svg, p.x, p.y);
    D.toStage = (x, y) => TT.Act.svgToStage(svg, x, y);
    D.say = (emoji, opt = {}) => {
      if (bubble) bubble.remove();
      const p = D.toStage(236, 70), W = stage.clientWidth;
      bubble = TT.emote(stage, emoji, clamp(p.x, 64, W - 64), Math.max(p.y, 64), { ms: opt.ms || 1600, think: opt.think });
      bubble.style.zIndex = 26;
    };
    D.float = (txt, x, y, cls = 'up', n = 1, spread = 30) => {
      for (let i = 0; i < n; i++) T.after(i * 120, () => { const p = D.toStage(x + rnd(-spread, spread), y + rnd(-8, 8)); const s = TT.floaty(stage, txt, p.x, p.y, cls); s.style.zIndex = 9; });
    };
    // follow food with the eyes and open wide when it comes close. p = stage point of the food's bite edge
    D.track = (p, want = true) => {
      const q = D.toSvg(p);
      const dist = Math.hypot(q.x - MOUTH.x, (q.y - MOUTH.y) * 1.1);
      if (D.full && !want) D.lookAt({ x: 300 - q.x, y: 118 }); else D.lookAt(q);
      if (!D.chewing) D.mouth(want ? clamp(1 - (dist - 26) / 120, 0, 1) : 0);
      return dist;
    };
    D.untrack = () => { D.lookAt(null); if (!D.chewing) D.mouth(0); };
    D.chew = (n, done) => {
      D.chewing = true;
      for (let i = 0; i < n; i++) T.after(i * 210, () => { D.mouth(i % 2 ? .1 : .45); if (!(i % 2)) { K.chew(); D.fx('munch', 200); } });
      T.after(n * 210, () => { D.mouth(0); D.chewing = false; done && done(); });
    };
    D.refuse = px => {
      const c = D.toStage(150, 200).x;
      D.lean(px < c ? 9 : -9); D.mouth(0);
      clearTimeout(leanT); leanT = T.after(900, () => D.lean(0));
      if (Date.now() - lastRefuse > 1700) {
        lastRefuse = Date.now(); refuseN++;
        D.say(refuseN % 2 ? '🙅‍♀️' : '🤚😌'); D.pose('stop', 1500); Sfx.nope();
      }
    };
    D.addMess = c => {
      const SP = [[133, 193, 6, 4], [167, 193, 6, 4], [118, 178, 7, 5], [183, 178, 7, 5], [150, 199, 5, 3.5], [125, 186, 5, 4], [176, 186, 5, 4]];
      const free = SP.filter(s => !D.messes.some(m => m.a > .04 && m.x === s[0] && m.y === s[1]));
      if (free.length) { const [x, y, rx, ry] = pick(free); D.messes.push({ x, y, rx, ry, c, a: 1, fresh: true }); }
      if (D.stains.length < 8 && Math.random() < .6) D.stains.push({ x: rnd(126, 174), y: rnd(244, 294), r: rnd(2.5, 5), c });
      D.render();
    };
    D.messy = () => D.messes.filter(m => m.a > .04).length;
    D.clean = (q, amt) => {
      let hit = false;
      // wiping fades each blob a little at a time (just its opacity, no redraw)
      D.messes.forEach(m => { if (m.a > .04 && Math.hypot(m.x - q.x, m.y - q.y) < 30) { m.a = Math.max(0, m.a - amt); hit = true; if (m.el) m.el.setAttribute('opacity', m.a > .04 ? (m.a * .9).toFixed(2) : '0'); } });
      return hit;
    };
    D.isOnHer = p => {
      const q = D.toSvg(p);
      return (Math.hypot((q.x - 150) / 72, (q.y - 128) / 78) < 1) || (q.x > 96 && q.x < 204 && q.y > 196 && q.y < 312);
    };
    D.tickle = () => {
      if (D.busy) return;
      D.setExpr('giggle', 1300); D.fx('giggle', 900); K.giggle();
      D.say(pick(['😆', '🤭', '😂', '🥰'])); D.float('💕', 150, 90, 'up', 2, 50);
    };
    D.react = (kind, id) => {
      switch (kind) {
        case 'love': D.setExpr('love', 1700); D.say(pick(['😍', '🥰', '😍💕'])); D.float('💖', 150, 80, 'up', 4, 60); K.yum(); break;
        case 'veg': D.setExpr('happy', 1400); D.say(VEG[id] || '🥦💪'); D.pose('cheer', 1300); D.float('💪', 150, 90, 'pop', 1, 40); K.yum(); break;
        case 'sour': D.setExpr('yuck', 1600); D.fx('shudder', 700); D.say('😖'); Sfx.nope(); break;
        case 'spicy':
          D.setExpr('spicy', 2800); D.pose('fan', 2800); D.say('🥵🔥', { ms: 1500 }); K.hot(); D.fx('shiver', 900);
          D.float('🔥', 150, 205, 'up', 2, 10);
          for (let i = 0; i < 8; i++) T.after(i * 300, () => { D.float('💨', 82, 150, 'up', 1, 4); D.float('💨', 218, 150, 'up', 1, 4); });
          D.wantDrink = true;
          T.after(1900, () => { if (D.wantDrink) D.say('🥛❓', { think: true, ms: 2400 }); });
          break;
        case 'cold': D.setExpr('surprised', 1400); D.fx('shiver', 1100); D.say('🥶'); D.float('❄️', 150, 110, 'up', 3, 70); K.brr(); break;
        case 'party': D.setExpr('happy', 1800); D.pose('cheer', 1700); D.say('🎉🥳'); confetti(stage); Sfx.sparkle(); break;
        case 'drink': D.setExpr('happy', 1300); D.say('😌'); break;
        default: D.setExpr('happy', 1200); D.fx('hop', 500); D.say(pick(['😋', '😋👍', '🤤'])); K.yum();
      }
    };
    D.idle = () => {
      if (D.busy || D.chewing || D.lookPt || D.expr) return;
      const r = Math.random();
      if (r < .35) { const q = { x: pick([60, 240]), y: rnd(120, 220) }; D.lookAt(q); T.after(900, () => { if (D.lookPt === q) D.lookAt(null); }); }
      else if (r < .55) { D.setExpr('happy', 900); D.fx('hop', 500); }
      else if (r < .7) D.say(pick(['🎵', '😊', '💖', '✨']));
    };
    D.layout = (W, H) => {
      const port = W < H;
      const ch = port ? Math.min(H * .55, W * .82 * 330 / 240) : Math.min(H * .64, W * .42 * 330 / 240);
      const k = ch / 330, cw = 240 * k, left = (W - cw) / 2, top = port ? 8 : 6;
      box(wrap, left, top, cw, ch);
      const tableTop = top + 290 * k;
      table.style.top = tableTop + 'px';
      const tH = H - tableTop, pw = port ? Math.min(W * .62, 270) : Math.min(W * .3, 330);
      return (D.g = { W, H, port, k, cw, ch, left, top, tableTop, tH, pw, pcx: W / 2, pcy: tableTop + tH * (port ? .34 : .4), fs: pw * .4 });
    };
    D.reset = () => { D.expr = null; D.mouthV = 0; D.chewing = false; D.busy = false; D.full = false; D.messes = []; D.stains = []; D.poseName = null; D.lookPt = null; D.wantDrink = false; D.lean(0); refuseN = 0; };
    return D;
  }

  // shared plate art
  const plateSvg = () => `<svg viewBox="0 0 200 88" preserveAspectRatio="none">${E(100, 48, 97, 38, 'rgba(120,60,140,.15)')}${E(100, 43, 97, 38, '#ffffff', '#e7b6cf', 'stroke-width="3"')}${E(100, 45, 70, 25, '#fff4fa', '#f6d6e8', 'stroke-width="2"')}${E(100, 43, 88, 33, 'none', '#ffc4e1', 'stroke-width="3" stroke-dasharray="3 9"')}</svg>`;

  /* ================= CSS ================= */
  TT.css(`
  #s-eat .stage, #s-bake .stage { background: #fff4ea; }
  .k-room { position: absolute; inset: 0; z-index: 0; background: linear-gradient(#ffeef6, #ffe1ee); }
  .k-room::before { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(90deg, rgba(255,255,255,.55) 0 28px, transparent 28px 56px); }
  .k-win { position: absolute; width: clamp(120px, 22vmin, 210px); aspect-ratio: 1; right: 5%; top: 3%; }
  .k-win svg, .k-plate svg, .k-bowl svg, .k-tray svg, .k-cc svg, .k-oven svg, .k-case svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .k-diner { position: absolute; z-index: 3; pointer-events: none; }
  .k-diner svg { width: 100%; height: 100%; overflow: visible; }
  .k-lean { transform-box: view-box; transform-origin: 150px 330px; transition: transform .45s cubic-bezier(.3,1.4,.5,1); }
  .k-fx, .k-breath { transform-box: view-box; transform-origin: 150px 330px; }
  .k-breath { animation: kbreathe 3.4s ease-in-out infinite; }
  @keyframes kbreathe { 50% { transform: scale(1.012, .99); } }
  .k-fx.hop { animation: khop .5s ease; }
  @keyframes khop { 35% { transform: translateY(-12px); } }
  .k-fx.shiver { animation: kshiver .09s linear 12; }
  @keyframes kshiver { 25% { transform: translateX(-2.5px); } 75% { transform: translateX(2.5px); } }
  .k-fx.shudder { animation: kshud .7s ease; }
  @keyframes kshud { 20% { transform: rotate(-3deg) scale(.98); } 40% { transform: rotate(3deg); } 60% { transform: rotate(-2deg); } }
  .k-fx.giggle { animation: kgig .9s ease; }
  @keyframes kgig { 10%, 30%, 50%, 70%, 90% { transform: translateY(-5px) rotate(-1.5deg); } 20%, 40%, 60%, 80% { transform: translateY(0) rotate(1.5deg); } }
  .k-fx.munch { animation: kmunch .2s ease; }
  @keyframes kmunch { 50% { transform: scale(1.012, .985); } }
  .k-arm { transform-box: view-box; }
  .k-arm.up { animation: kup .3s ease-out; }
  @keyframes kup { from { transform: translateY(46px); } }
  .k-arm.wave { animation: kwave .28s ease-in-out infinite alternate; }
  .k-arm.wave.rev { animation-direction: alternate-reverse; }
  @keyframes kwave { from { transform: rotate(-12deg); } to { transform: rotate(12deg); } }
  .k-arm.bounce { animation: kbounce .4s ease-in-out infinite alternate; }
  @keyframes kbounce { from { transform: translateY(6px); } to { transform: translateY(-6px) rotate(4deg); } }
  .k-table { position: absolute; left: -2%; right: -2%; bottom: 0; z-index: 4; border-radius: 26px 26px 0 0; border-top: 12px solid #ff9fd0;
    background: repeating-conic-gradient(#ffd3e8 0 25%, #fff 0 50%) 0 0 / 46px 46px; box-shadow: 0 -6px 16px rgba(120,60,140,.18); }
  .k-table i { position: absolute; left: 0; right: 0; top: 0; height: 16px; background: linear-gradient(rgba(255,255,255,.7), transparent); }
  .k-plate { position: absolute; z-index: 5; pointer-events: none; }
  .k-plate.wig { animation: bshake .3s 2; }
  .k-fridge { position: absolute; z-index: 2; perspective: 1100px; transition: left .4s ease, top .4s ease, width .4s ease, height .4s ease; }
  .k-fridge.top { z-index: 16; }
  .k-fin { position: absolute; inset: 0; border-radius: 22px; border: 5px solid #e9a9c9; background: linear-gradient(#f7fcff, #d9efff); box-shadow: inset 0 0 26px rgba(120,180,230,.5); padding: 30px 10px 10px; overflow: hidden; }
  .k-fin::before { content: ''; position: absolute; left: 20%; right: 20%; top: 6px; height: 14px; border-radius: 10px; background: #fffbe0; box-shadow: 0 0 22px 8px rgba(255,250,200,.9); }
  .k-grid { display: grid; width: 100%; height: 100%; grid-template-columns: repeat(var(--c, 5), 1fr); grid-template-rows: repeat(var(--r, 6), 1fr); }
  .k-fd { position: relative; display: grid; place-items: center; touch-action: none; cursor: grab; border-bottom: 6px solid rgba(160,210,245,.9); min-width: 0; min-height: 0; }
  .k-fd svg { height: 84%; width: auto; max-width: 92%; aspect-ratio: 1; overflow: visible; pointer-events: none; transition: transform .15s; }
  .k-fd:active svg { transform: scale(1.15); }
  .k-door { position: absolute; inset: 0; border-radius: 22px; border: 5px solid #e9a9c9; background: linear-gradient(100deg, #ffffff, #ffe6f3); transform-origin: 0 50%; transition: transform .5s ease; cursor: pointer; box-shadow: inset -8px 0 0 rgba(255,159,208,.25); }
  .k-door::before { content: ''; position: absolute; left: 0; right: 0; top: 30%; height: 5px; background: #f3c2da; }
  .k-door b { position: absolute; right: 12px; width: 12px; border-radius: 8px; background: linear-gradient(90deg, #ffb3d9, #ff8fc7); box-shadow: 0 2px 0 #e0559c; }
  .k-door b.h1 { top: 9%; height: 14%; } .k-door b.h2 { top: 38%; height: 26%; }
  .k-door span { position: absolute; font-size: clamp(18px, 4vmin, 30px); filter: drop-shadow(0 2px 0 rgba(0,0,0,.12)); pointer-events: none; }
  .k-fridge.open .k-door { transform: rotateY(-112deg); pointer-events: none; }
  .k-fridge.open .k-door.glow, .k-door.glow { animation: kdglow 1s ease-in-out infinite; }
  @keyframes kdglow { 50% { box-shadow: 0 0 0 6px #ffe066, inset -8px 0 0 rgba(255,159,208,.25); } }
  .k-fclose { position: absolute; right: -6px; top: -6px; width: 58px; height: 58px; border-radius: 50%; border: none; background: #fff; box-shadow: 0 4px 0 rgba(150,90,170,.3); font-size: 26px; display: grid; place-items: center; z-index: 3; opacity: 0; transform: scale(.6); pointer-events: none; transition: opacity .35s ease, transform .35s ease; }
  .k-fridge.open .k-fclose { opacity: 1; transform: none; pointer-events: auto; }
  .k-float { position: absolute; left: 0; top: 0; z-index: 25; pointer-events: none; filter: drop-shadow(0 12px 12px rgba(90,40,110,.35)); transition: opacity .25s; }
  .k-float svg { width: 100%; height: 100%; overflow: visible; }
  .k-float.gone { opacity: 0; }
  .k-in svg { animation: kin .4s cubic-bezier(.3,1.6,.5,1); }
  @keyframes kin { from { transform: scale(.3) translateY(-30px); opacity: 0; } }
  .k-pt { position: absolute; z-index: 9; pointer-events: none; }
  .k-grain { width: 5px; height: 5px; border-radius: 2px; background: #fff; box-shadow: 0 0 0 1px #cfd3e6; }
  .k-dot { width: 7px; height: 7px; border-radius: 50%; background: #fffdf5; }
  .k-drop { width: 13px; height: 16px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; box-shadow: inset -2px -2px 0 rgba(0,0,0,.15); }
  .k-spr { width: 8px; height: 3px; border-radius: 2px; }
  .k-puff { position: absolute; border-radius: 50%; z-index: 9; pointer-events: none; filter: blur(1.5px); }
  .k-conf { position: absolute; width: 9px; height: 14px; border-radius: 2px; z-index: 30; pointer-events: none; }
  .k-ti { width: 100%; height: 100%; transition: transform .25s ease; transform-origin: 50% 50%; }
  .k-ti svg { width: 100%; height: 100%; overflow: visible; display: block; }
  .tool.tilt .k-ti { transform: rotate(var(--tilt, -110deg)); }
  .tool.stir .k-ti { animation: kstir .25s linear infinite; }
  @keyframes kstir { 25% { transform: rotate(-8deg) translateX(-3px); } 75% { transform: rotate(8deg) translateX(3px); } }
  .tool.wob .k-ti { animation: kwob .25s ease; }
  @keyframes kwob { 30% { transform: rotate(-14deg); } 70% { transform: rotate(10deg); } }
  .tool.squeeze .k-ti { animation: ksq .3s ease-in-out infinite alternate; }
  @keyframes ksq { to { transform: scale(.92, 1.04); } }
  .tool.gone { display: none; }
  #s-eat .tool, #s-bake .tool { transition: opacity .4s ease, filter .4s ease; }
  #s-eat .tool.back, #s-bake .tool.back { transition: transform .28s ease, opacity .4s ease, filter .4s ease; }
  .k-vanish { opacity: 0 !important; scale: .85; transition: opacity .3s ease, scale .3s ease !important; pointer-events: none !important; }
  .k-fadein { animation: kFadeIn .45s ease-out backwards; }
  @keyframes kFadeIn { from { opacity: 0; } }
  .k-bar { position: absolute; z-index: 12; width: 96px; height: 14px; margin: -7px 0 0 -48px; border-radius: 8px; background: rgba(255,255,255,.9); box-shadow: 0 0 0 3px #ffb3d9; overflow: hidden; pointer-events: none !important; opacity: 0; transition: opacity .4s ease; }
  .k-bar.on { opacity: 1; }
  .k-bar i { position: absolute; inset: 0; background: linear-gradient(90deg, #ff8fc7, #ffd24a); transform-origin: 0 50%; transform: scaleX(0); transition: transform .15s linear; }
  /* steps cross-fade: the old things fade out, the new ones fade in */
  #s-bake .k-layer, #s-bake .k-diner, #s-bake .k-table, #s-bake .k-counter { transition: opacity .32s ease; }
  #s-bake .stage.k-swap .k-layer, #s-bake .stage.k-swap .k-diner, #s-bake .stage.k-swap .k-table, #s-bake .stage.k-swap .k-counter { opacity: 0; }
  .k-mess-new { animation: kFadeIn .5s ease-out backwards; }
  .ck1, .ck2 { transition: opacity .25s; }
  /* idle life (individual transform properties, so the tilt / stir transforms still work on the same wrapper) */
  .k-idle { width: 100%; height: 100%; }
  .k-idle > svg { width: 100%; height: 100%; overflow: visible; display: block; }
  .tool:not(.held):not(.off) .k-idle, .tool:not(.held):not(.off) .k-ti { animation: kIdle 2.8s ease-in-out infinite; }
  @keyframes kIdle { 0%, 100% { translate: 0 0; rotate: -2deg; } 50% { translate: 0 -5px; rotate: 2deg; } }
  .tool:not(.held) .k-idle, .tool:not(.held) .k-ti { filter: drop-shadow(0 5px 5px rgba(90,40,110,.22)); }
  #s-bake .k-dial.kglow { filter: none; }
  .tool.chomp .k-idle { animation: kChomp .32s ease; }
  @keyframes kChomp { 35% { scale: 1.14 .84; } 70% { scale: .95 1.06; } }
  .tool.use .k-idle { animation: kRub .13s ease-in-out infinite alternate; }
  @keyframes kRub { from { rotate: -9deg; scale: 1.04 .96; } to { rotate: 9deg; scale: .96 1.04; } }
  .k-fridge.open .k-fd svg { animation: kFd 2.6s ease-in-out infinite; }
  .k-fridge.open .k-fd:nth-child(3n+1) svg { animation-delay: -.9s; }
  .k-fridge.open .k-fd:nth-child(3n+2) svg { animation-delay: -1.7s; }
  @keyframes kFd { 0%, 100% { translate: 0 0; } 50% { translate: 0 -4px; } }
  .k-fd.lift svg { opacity: .25; }
  .k-door span { animation: kMag 3s ease-in-out infinite; }
  .k-door span:nth-of-type(2n) { animation-delay: -1.4s; }
  @keyframes kMag { 50% { rotate: 8deg; translate: 0 -2px; } }
  .k-door b.h2 { transition: scale .2s; }
  .k-door.glow b { animation: kHandle .8s ease-in-out infinite; }
  @keyframes kHandle { 50% { scale: 1.35 1.06; translate: 4px 0; } }
  #s-bake .k-bowl { animation: kIdle 3.2s ease-in-out infinite; }
  #s-bake .k-bowl.plop { animation: kPlop .45s ease; }
  @keyframes kPlop { 30% { scale: 1.06 .9; } 65% { scale: .97 1.04; } }
  #s-bake .k-oven.plop { animation: kPlop .45s ease; }
  #s-bake .k-dial.pop { animation: kccpop .35s ease; }
  #s-bake .k-case.pop { animation: kccpop .35s ease; }
  #s-bake .k-cc:not(.pop):not(.lift) { animation: kFd 3s ease-in-out infinite; }
  #s-bake .k-cc:nth-of-type(2n) { animation-delay: -1.3s; }
  #s-bake .k-cc.ready { pointer-events: auto; cursor: grab; touch-action: none; }
  #s-bake .k-cc.lift { opacity: .3; }
  /* a curved arrow round the dial says "turn me" (never a ring on a target) */
  .k-turn { position: absolute; inset: -24%; border-radius: 50%; border: 5px solid #ff6fb5; border-left-color: transparent; border-bottom-color: transparent; pointer-events: none; opacity: 0; transition: opacity .4s ease; }
  .k-turn::after { content: ''; position: absolute; right: -11px; bottom: 0; border: 9px solid transparent; border-top: 14px solid #ff6fb5; }
  .k-dial.kglow .k-turn { opacity: .95; animation: kTurn 1.8s ease-in-out infinite; }
  @keyframes kTurn { 0% { rotate: 40deg; } 60%, 100% { rotate: -40deg; } }
  .k-ftray { transition: opacity .3s ease; }
  .k-dial::before { content: ''; position: absolute; inset: -30%; border-radius: 50%; }
  .k-serve { position: absolute; z-index: 4; opacity: 0; transform: scale(.7); pointer-events: none; transition: opacity .45s ease, transform .45s ease; }
  .k-serve.on { opacity: 1; transform: none; pointer-events: auto; }
  .k-serve.on svg { animation: kServe 1.4s ease-in-out infinite; }
  .k-serve svg { width: 100%; height: 100%; display: block; overflow: visible; }
  @keyframes kServe { 50% { scale: 1.06; } }
  .k-oven .k-cav .k-ovtray { animation: none; }
  .k-oven.hot .k-ovtray.in { animation: kRise 1.2s ease-in-out infinite; }
  @keyframes kRise { 50% { translate: 0 -2px; } }
  .lowfx .tool .k-idle, .lowfx .tool .k-ti { filter: none; }
  .lowfx .tool:not(.held):not(.off) .k-idle, .lowfx .tool:not(.held):not(.off) .k-ti, .lowfx .k-fridge.open .k-fd svg, .lowfx .k-door span, .lowfx #s-bake .k-bowl,
  .lowfx #s-bake .k-cc:not(.pop):not(.lift), .lowfx .k-oven.hot .k-ovtray.in { animation: none; }
  .k-stream { position: absolute; z-index: 6; width: 11px; border-radius: 0 0 8px 8px; opacity: 0; pointer-events: none; box-shadow: inset -3px 0 0 rgba(0,0,0,.08); transition: opacity .15s ease; }
  .k-stream.on { opacity: 1; }
  /* baking */
  .k-bwall { position: absolute; inset: 0; z-index: 0; background-color: #fff7fb;
    background-image: linear-gradient(90deg, rgba(255,159,208,.22) 2px, transparent 2px), linear-gradient(rgba(255,159,208,.22) 2px, transparent 2px); background-size: 48px 48px; }
  .k-bunt { position: absolute; left: 0; right: 0; top: 0; height: 34px; background: radial-gradient(circle at 50% 0, #ff9fd0 0 14px, transparent 15px) 0 0 / 56px 34px, radial-gradient(circle at 50% 0, #7cc8ff 0 14px, transparent 15px) 28px 0 / 56px 34px; opacity: .8; }
  .k-counter { position: absolute; left: 0; right: 0; bottom: 0; z-index: 1; background: linear-gradient(#ffe1b8, #f6cd96 40px, #ffe9cc 41px, #fff3e2); border-top: 16px solid #ffffff; box-shadow: 0 -5px 12px rgba(120,60,140,.16); }
  .k-counter::after { content: ''; position: absolute; left: 4%; right: 4%; top: 60px; bottom: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(25% - 6px), rgba(230,160,190,.35) calc(25% - 6px) 25%); }
  .k-layer { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
  .k-layer > * { pointer-events: auto; }
  .k-layer > .k-pt, .k-layer > .k-puff, .k-layer > .k-stream, .k-layer > .bp { pointer-events: none; }
  .k-bowl, .k-tray, .k-cc, .k-case { position: absolute; z-index: 4; }
  .k-bowl { pointer-events: none; }
  .k-case { pointer-events: none; }
  .k-cc { pointer-events: none; transition: transform .2s; }
  .k-cc.pop { animation: kccpop .35s ease; }
  @keyframes kccpop { 40% { transform: scale(1.12); } }
  .k-oven { position: absolute; z-index: 3; perspective: 900px; perspective-origin: 50% -30%; }
  .k-oven > svg { position: absolute; inset: 0; }
  .k-cav { position: absolute; left: 8.7%; top: 28.5%; width: 82.6%; height: 62.5%; border-radius: 14px; overflow: hidden; background: linear-gradient(#3d2a4e, #5e4174); }
  .k-cav::before { content: ''; position: absolute; left: 6%; right: 6%; top: 18%; height: 4px; border-radius: 2px; background: #8a6aa0; box-shadow: 0 0 0 0 transparent; }
  .k-cav::after { content: ''; position: absolute; left: 4%; right: 4%; bottom: 12%; height: 5px; border-radius: 3px; background: repeating-linear-gradient(90deg, #c8c0d8 0 6px, transparent 6px 14px); }
  .k-oven.hot .k-cav::before { background: #ff7a3a; box-shadow: 0 0 12px 4px #ff9a3c; }
  .k-glow { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 65%, rgba(255,190,80,.85), rgba(255,130,40,.3) 60%, transparent 80%); opacity: 0; transition: opacity .6s; }
  .k-oven.hot .k-glow { opacity: 1; animation: kglw 1s ease-in-out infinite alternate; }
  @keyframes kglw { from { opacity: .75; } to { opacity: 1; } }
  .k-ovtray { position: absolute; left: 8%; right: 8%; bottom: 8%; opacity: 0; transition: opacity .4s ease; }
  .k-ovtray.k-tghost { opacity: .35; }
  .k-ovtray.in { opacity: 1; }
  .k-dghost { position: absolute; left: 6.2%; top: 26.5%; width: 87.6%; height: 67%; z-index: 1; pointer-events: none; opacity: 0; transition: opacity .5s ease; }
  .k-dghost svg { width: 100%; height: 100%; display: block; }
  .k-oven.open.shut .k-dghost { opacity: .32; }
  .k-cghost { pointer-events: none; opacity: .9; transition: opacity .35s ease; }
  .k-cav::before { transition: background .5s, box-shadow .5s; }
  .k-lamp { transition: background .4s, box-shadow .4s !important; }
  .k-odoor { position: absolute; left: 6.2%; top: 26.5%; width: 87.6%; height: 67%; transform-origin: 50% 100%; transition: transform .55s ease; cursor: pointer; z-index: 2; }
  .k-oven.open .k-odoor { transform: rotateX(-102deg); }
  .k-dial { position: absolute; width: 19%; aspect-ratio: 1; left: 76%; top: 1.5%; z-index: 3; touch-action: none; cursor: grab; border-radius: 50%; }
  .k-dial svg { transition: transform .15s; }
  .k-timer { position: absolute; width: 17%; aspect-ratio: 1; left: 6%; top: 2.5%; z-index: 3; pointer-events: none; }
  .k-lamp { position: absolute; width: 5%; aspect-ratio: 1; left: 47.5%; top: 8%; border-radius: 50%; background: #e7c6da; z-index: 3; pointer-events: none; transition: background .3s; }
  .k-oven.hot .k-lamp { background: #ff5f5f; box-shadow: 0 0 10px 3px #ff8a8a; }
  .kglow { filter: drop-shadow(0 0 8px #ffe066); animation: kglow2 1s ease-in-out infinite; }
  @keyframes kglow2 { 50% { scale: 1.05; } }
  .k-ftray { position: absolute; z-index: 19; opacity: 0; pointer-events: none; }
  .k-ftray.on { opacity: 1; }
  @media (max-width: 460px) { #s-bake .steps { gap: 4px; margin-left: 2px; } #s-bake .steps i { width: 38px; height: 38px; font-size: 20px; } #s-bake .topbar { gap: 6px; } }
  `);

  /* ======================================================================
     SNACK TIME  (#eat)
     ====================================================================== */
  (function () {
    const act = TT.Act.scene('eat', { back: 'house', steps: ['🧊', '🍽️', '😋'] });
    const st = act.stage, T = Clock();
    div('k-room', `<div class="k-win">${windowSvg()}</div>`, st);
    const fr = div('k-fridge', `<div class="k-fin"><div class="k-grid"></div></div><div class="k-door"><b class="h1"></b><b class="h2"></b><span style="left:14%;top:12%">🍓</span><span style="left:18%;top:46%">⭐</span><span style="left:40%;top:64%">🌈</span><span style="left:14%;top:78%">🐱</span></div><button class="k-fclose" aria-label="Close the fridge">${TT.icon('close')}</button>`, st);
    const door = fr.querySelector('.k-door'), grid = fr.querySelector('.k-grid');
    const D = Diner(st, T);
    const plate = div('k-plate', plateSvg(), st);
    let G = null, E0 = null, cupT, napT, gridBuilt = false;

    /* ---------- cup ---------- */
    const cupId = uid('kcup');
    function cupSvg() {
      const c = E0 ? E0.cup : { kind: null, level: 0 }, col = DRINK[c.kind] || '#ffffff', y = 90 - 64 * c.level / 100;
      let s = `<svg viewBox="0 0 100 100"><defs><clipPath id="${cupId}"><path d="M26,20 L74,20 L69,90 L31,90 Z"/></clipPath></defs>`;
      s += P('M24,16 L76,16 L70,92 Q50,97 30,92 Z', '#eef8ff', '', 'opacity=".8"');
      if (c.level > 0) {
        s += `<g clip-path="url(#${cupId})"><rect x="18" y="${y}" width="64" height="80" fill="${col}"/>${E(50, y, 24, 3.4, shade(col, c.kind === 'milk' ? -0.06 : .3))}</g>`;
        s += L('M60,2 L53,70', '#ff6fb5', 6) + L('M60,2 L53,70', '#ffffff', 2, 'stroke-dasharray="4 6"');
        if (c.kind === 'milkshake' && c.level > 60) s += o('M24,18 Q26,4 40,8 Q48,-2 60,6 Q76,4 76,18 Z', '#ffffff') + oc(46, 2, 5, '#ff3f6a');
      }
      s += P('M24,16 L76,16 L70,92 Q50,97 30,92 Z', 'none', '#8fc0e6', 'stroke-width="3"') + L('M32,26 L35,80', '#ffffff', 4, 'opacity=".8"') + E(50, 16, 26, 3.5, 'none', '#8fc0e6', 'stroke-width="2.4"');
      return s + '</svg>';
    }
    const napSvg = () => `<svg viewBox="0 0 100 100">${o('M12,30 Q50,18 88,30 L84,84 Q50,94 16,84 Z', '#ffffff')}${P('M12,30 Q50,18 88,30 L84,84 Q50,94 16,84 Z', 'url(#knap)', '')}${o('M12,30 Q50,40 88,30 Q70,50 50,46 Q30,50 12,30 Z', '#ffe1f0')}${at(HEART, 50, 64, 14, '#ff8fc7')}<defs><pattern id="knap" width="14" height="14" patternUnits="userSpaceOnUse"><rect width="7" height="14" fill="#ffd3e8" opacity=".6"/><rect width="14" height="7" fill="#ffd3e8" opacity=".5"/></pattern></defs></svg>`;

    const mkT = opt => { const t = TT.Act.tool(st, opt); t.opt = opt; return stagger(t); };
    cupT = mkT({
      html: `<div class="k-ti" style="--tilt:-24deg">${cupSvg()}</div>`, x: 0, y: 0, w: 80, h: 92, grab: [.5, .62], cls: 'k-cup',
      down() { cupT.classList.remove('glow'); closeFridge(); E0.cupArm = true; E0.holding = true; },
      move(p) {
        const edge = { x: p.x + cupT.offsetWidth * .1, y: p.y - cupT.offsetHeight * .62 };
        const want = E0.cup.level > 0;
        const dist = D.track(edge, want);
        cupT.classList.toggle('tilt', want && dist < 100);
        if (dist < 52 && want && !D.busy) gulp();
      }, repeat: true,
      up() { E0.holding = false; cupT.classList.remove('tilt'); D.untrack(); T.after(320, refresh); return false; },
    });
    napT = mkT({
      html: `<div class="k-idle">${napSvg()}</div>`, x: 0, y: 0, w: 84, h: 84, grab: [.5, .5], cls: 'k-nap',
      down() { napT.classList.remove('glow'); closeFridge(); E0.holding = true; },
      move(p, d) {
        const q = D.toSvg(p), len = Math.hypot(d.dx, d.dy);
        if (Math.hypot(q.x - 150, q.y - 182) < 62) {
          if (D.messy()) {
            if (D.clean(q, len * .014)) { using(napT); if (Math.random() < .25) { K.squish(); TT.floaty(st, '✨', p.x + rnd(-20, 20), p.y - 10, 'pop', 700); } }
            if (!D.messy()) cleaned();
          } else if (Math.random() < .03 && !D.busy) D.tickle();
        }
      },
      up() { E0.holding = false; T.after(320, refresh); return false; },
    });
    // things that can't be used yet wait dimmed: the cup until it has a drink, the napkin until her face is messy
    function refresh() {
      if (!E0) return;
      if (!cupT.classList.contains('held')) cupT.classList.toggle('off', !(E0.cup.level > 0));
      if (!napT.classList.contains('held')) napT.classList.toggle('off', !D.messy());
    }

    function setCup() { cupT.querySelector('.k-ti').innerHTML = cupSvg(); }
    function fillCup(kind) {
      E0.cup.kind = kind; E0.cup.level = 0; Sfx.whoosh();
      let lv = 0; const iv = T.every(50, () => { lv += 8; E0.cup.level = Math.min(100, lv); setCup(); if (lv % 24 === 0) K.pour(); if (lv >= 100) T.stop(iv); });
      if (act.cur < 2) act.step(2);
      cupT.classList.remove('off'); cupT.classList.add('glow'); react(cupT, 'chomp', 400);
      T.after(500, () => D.say(kind === 'milkshake' ? '😍' : '😋'));
    }
    function gulp() {
      E0.cupArm = false; D.busy = true;
      const to = Math.max(0, E0.cup.level - 25); K.gulp();
      const iv = T.every(50, () => { E0.cup.level = Math.max(to, E0.cup.level - 3); setCup(); if (E0.cup.level <= to) T.stop(iv); });
      D.mouth(.3); T.after(260, () => D.mouth(0));
      const m = D.toStage(150, 196); TT.floaty(st, '💧', m.x + 20, m.y, 'pop', 600);
      TT.Needs.bump('food', 2);
      if (D.wantDrink) { D.wantDrink = false; D.setExpr('happy', 1400); D.say('😌💧'); D.pose(null); }
      T.after(650, () => {
        if (E0.cup.level <= 0) { D.react(E0.cup.kind === 'milkshake' ? 'love' : 'drink', E0.cup.kind); E0.cup.kind = null; setCup(); }
        T.after(400, () => { D.busy = false; checkFull(); });
      });
    }

    /* ---------- fridge ---------- */
    function buildGrid() {
      if (gridBuilt || !TT.BUDDY_ART) return;
      gridBuilt = true;
      TT.BUDDY_ART.FOOD.forEach(food => {
        const c = div('k-fd', `<svg viewBox="0 0 100 100">${food[3]()}</svg>`, grid);
        c.addEventListener('pointerdown', e => {
          if (!E0.open) return;
          E0.holding = true; c.classList.add('lift');
          floatDrag(st, e, `<svg viewBox="0 0 100 100">${food[3]()}</svg>`, G.fs * .9, null, (p, f) => { E0.holding = false; c.classList.remove('lift'); return dropFood(food, p, f); });
        });
      });
    }
    function fridgeRects() {
      const g = G, port = g.port;
      const cy = g.top + g.ch * .14;
      const closed = port ? { x: 4, y: cy, w: Math.max(100, g.left + g.cw * .18), h: g.tableTop - cy + 30 } : { x: Math.max(14, g.left - 330), y: 40, w: Math.min(300, g.left - 40), h: g.tableTop - 40 + 30 };
      const open = port ? { x: 6, y: 6, w: g.W - 12, h: g.tableTop + 26 } : { x: closed.x, y: 8, w: closed.w, h: g.H - 16 };
      return { closed, open };
    }
    function placeFridge() {
      const r = fridgeRects()[E0.open ? 'open' : 'closed'];
      box(fr, r.x, r.y, r.w, r.h);
      grid.style.setProperty('--c', G.port ? 5 : 4); grid.style.setProperty('--r', G.port ? 6 : 7);
    }
    function openFridge() {
      if (E0.open || E0.done) return;
      E0.open = true; fr.classList.add('open', 'top'); door.classList.remove('glow'); placeFridge();
      K.hum(); Sfx.whoosh(); TT.Act.unhint();
      if (act.cur < 1) act.step(1);
      D.lookAt({ x: 40, y: 170 }); T.after(700, () => D.lookAt(null));
      if (!D.full) D.say('🤩');
    }
    function closeFridge() {
      if (!E0.open) return;
      E0.open = false; fr.classList.remove('open'); placeFridge(); Sfx.whoosh(); K.clunk();
      T.after(420, () => { if (!E0.open) fr.classList.remove('top'); });
    }
    // pull the door open by its handle (a drag, not a tap): it swings with the finger
    let doorT = 0;
    pull(door, {
      start: () => { if (E0.open || E0.done) return false; door.style.transition = 'none'; door.classList.remove('glow'); return true; },
      move(dx, dy) {
        const f = clamp(Math.hypot(dx, dy) / Math.max(80, fr.offsetWidth * .5), 0, 1);
        door.style.transform = `rotateY(${(-112 * f).toFixed(1)}deg)`;
        if (f > .05 && performance.now() - doorT > 110) { doorT = performance.now(); Sfx.tone(160 + f * 240, .09, 'sine', .03, 0, 1.15); }
        if (f >= .55) { door.style.transition = ''; door.style.transform = ''; openFridge(); return true; }
      },
      end() { door.style.transition = ''; door.style.transform = ''; K.clunk(); T.after(500, () => { if (!E0.open) hintDoor(); }); },
    });
    const handle = door.querySelector('.h2');
    function hintDoor() {
      if (E0.open || E0.done) return;
      door.classList.add('glow');
      TT.Act.hint(handle, st, () => { const r = handle.getBoundingClientRect(), sr = st.getBoundingClientRect(); return { x: r.right - sr.left + Math.min(130, G.W * .3), y: r.top - sr.top + r.height * .6 }; });
    }
    fr.querySelector('.k-fclose').addEventListener('click', () => { Sfx.tap(); closeFridge(); });

    function dropFood(food, p, f) {
      const [id, , reaction] = food;
      const inFridge = E0.open && TT.Act.over(p, fr, -4);
      if (inFridge) return false;
      if (DRINK[id]) { fillCup(id); vanish(f, true); return true; }
      const i = [0, 1, 2].find(k => !E0.slots[k]);
      if (i === undefined) { Sfx.nope(); plate.classList.remove('wig'); void plate.offsetWidth; plate.classList.add('wig'); return false; }
      vanish(f, true); addToPlate(i, food);
      if (!D.full) D.say(LOOK[reaction] || '😋');
      if (act.cur < 2) act.step(2);
      if (E0.slots.every(Boolean)) T.after(650, closeFridge);
      return true;
    }

    /* ---------- food on the plate ---------- */
    function slotXY(i) { const off = [0, -1, 1][i]; return { x: G.pcx + off * G.fs * .8 - G.fs / 2, y: G.pcy - G.fs * .8 + (off ? -G.fs * .06 : 0) }; }
    function addToPlate(i, food) {
      const [id, , reaction, draw] = food, mid = uid('kbm');
      const it = { id, reaction, bites: 0, armed: true, color: FOODC[id] || '#e6b06a', slot: i };
      const xy = slotXY(i);
      const opt = {
        html: `<div class="k-idle">${foodHtml(draw(), mid)}</div>`, x: xy.x, y: xy.y, w: G.fs, h: G.fs, grab: [.5, .55], cls: 'k-food k-in',
        down() { closeFridge(); it.armed = true; E0.holding = true; it.t.classList.remove('glow'); },
        move(p, d) { feedMove(it, p, d); }, repeat: true,
        up() { E0.holding = false; D.untrack(); return false; },
      };
      it.t = stagger(TT.Act.tool(st, opt)); it.t.opt = opt;
      E0.slots[i] = it; Sfx.pop();
      T.after(450, () => it.t && it.t.classList.remove('k-in'));
    }
    function feedMove(it, p, d) {
      if (!it.t) return;
      const edge = { x: p.x, y: p.y - G.fs * (.5 - .2 * it.bites) };
      // the nearest part of the food counts (top, bitten edge or middle), so a few bites in it still reaches her
      const dist = Math.min(D.track({ x: p.x, y: p.y - G.fs * .5 }, !D.full), D.track(p, !D.full), D.track(edge, !D.full));
      if (D.full) { if (dist < 110 && !(d && d.held)) D.refuse(p.x); return; }
      // anywhere near her mouth she takes a bite; held there, she keeps eating bite after bite
      if (dist < 52 && !D.busy) bite(it);
    }
    function bite(it) {
      it.armed = false; it.bites++; D.busy = true;
      biteMark(it.t, it.bites); react(it.t, 'chomp', 340);
      const m = D.toStage(150, 192);
      K.crunch(); crumbs(st, m.x, m.y + 8, it.color, 6);
      TT.Needs.bump('food', 4); E0.bites++;
      if (MESSY[it.id] && Math.random() < .45 && D.messy() < 5) { D.addMess(it.color); refresh(); }
      const last = it.bites >= 4;
      if (last) { E0.slots[it.slot] = null; vanish(it.t, true); it.t = null; E0.holding = false; TT.sparkle(m.x + st.getBoundingClientRect().left, m.y + st.getBoundingClientRect().top, 8); E0.eaten++; }
      D.mouth(1);
      T.after(140, () => D.chew(4, () => {
        if (it.reaction !== 'spicy' || !D.wantDrink || last) D.react(it.reaction, it.id); else { D.setExpr('spicy', 1600); D.float('💨', 82, 150, 'up'); D.float('💨', 218, 150, 'up'); D.say('🥵'); }
        T.after(last ? 1100 : 420, () => { D.busy = false; checkFull(); });
      }));
    }
    function checkFull() {
      if (E0.full || E0.done) return;
      if (!E0.eaten || E0.slots.some(Boolean)) return; // the snack is over when the plate she was given is empty
      if (D.wantDrink) { if (E0.cup.level <= 0 && !E0.open) { hintDoor(); D.say('🥛❓', { think: true, ms: 2400 }); } return; } // something spicy: a drink first
      {
        TT.Needs.bump('food', 100);
        E0.full = D.full = true;
        D.setExpr('happy', 1600); D.say('😌🍽️', { ms: 2000 }); D.fx('hop', 500);
        T.after(2300, () => {
          if (D.messy()) { D.say('🤭', { ms: 2000 }); refresh(); napT.classList.add('glow'); TT.Act.hint(napT, st, () => D.toStage(118, 178)); }
          else end();
        });
      }
    }
    function cleaned() {
      D.setExpr('happy', 1500); D.say('✨😊'); Sfx.sparkle(); napT.classList.remove('glow'); T.after(400, refresh);
      if (E0.full) T.after(1200, end);
    }
    function end() {
      if (E0.done) return; E0.done = true;
      TT.Needs.bump('fun', 8); closeFridge();
      D.setExpr('love', 2600); D.pose('cheer', 1800); D.float('💖', 150, 80, 'up', 5, 70);
      T.after(2600, () => TT.Act.washUp(st, () => act.finish(TT.Act.recap(st, ['🧼', '🍽️', '😋', '🧽']))));
    }

    /* ---------- hints & idle ---------- */
    function nudge() {
      if (E0.holding || D.busy || E0.done || document.querySelector('#s-eat .tool.held')) return;
      const food = E0.slots.find(Boolean);
      if (E0.full) { if (D.messy()) TT.Act.hint(napT, st, () => D.toStage(118, 178)); return; }
      if (D.wantDrink && E0.cup.level > 0 && !E0.open) { TT.Act.hint(cupT, st, () => D.toStage(150, 190)); return; }
      if (!E0.open && !food && E0.cup.level <= 0) { hintDoor(); D.say(D.wantDrink ? '🥛❓' : pick(['🍓❓', '😋❓', '🍕❓']), { think: true }); return; }
      if (E0.open && !food) { const cells = grid.children, k = Math.max(0, [0, 1, 2].findIndex(j => !E0.slots[j])); TT.Act.hint(cells[D.wantDrink ? Math.max(0, TT.BUDDY_ART.FOOD.findIndex(f => f[0] === 'milk')) : Math.floor(Math.random() * cells.length)], st, () => { const xy = slotXY(k); return { x: xy.x + G.fs / 2, y: xy.y + G.fs / 2 }; }); return; }
      if (!E0.open && food) { TT.Act.hint(food.t, st, () => D.toStage(150, 190)); return; }
      if (!E0.open && E0.cup.level > 0) TT.Act.hint(cupT, st, () => D.toStage(150, 190));
    }

    function layout() {
      const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
      G = D.layout(W, H);
      box(plate, G.pcx - G.pw / 2, G.pcy - G.pw * .22, G.pw, G.pw * .44);
      E0.slots.forEach((it, i) => { if (it && it.t) { const xy = slotXY(i); placeTool(it.t, xy.x, xy.y, G.fs, G.fs); } });
      const cw = G.port ? 72 : 96, nw = G.port ? 80 : 104;
      const cy = G.port ? G.pcy + G.pw * .22 + 40 : G.pcy - cw * .5;
      const cx = G.port ? W * .8 : G.pcx + G.pw * .5 + 90, nx = G.port ? W * .2 : G.pcx - G.pw * .5 - 90;
      placeTool(cupT, cx - cw / 2, cy, cw, cw * 1.15);
      placeTool(napT, nx - nw / 2, cy + (G.port ? 6 : 20), nw, nw);
      const win = st.querySelector('.k-win');
      win.style.right = G.port ? '2%' : '7%'; win.style.top = G.port ? '1%' : '4%';
      placeFridge();
    }

    function onDown(e) {
      if (E0.done || e.target.closest('.tool,.k-fridge,button')) return;
      const r = st.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (D.isOnHer(p)) { Sfx.init(); D.tickle(); }
    }
    st.addEventListener('pointerdown', onDown);

    A.SCENES.eat = {
      // clean hands before eating
      enter() { this.start(); if (!TT.Act.handsClean()) { T.clear(); TT.Act.washHands(st, () => this.start()); } },
      start() {
        T.clear(); TT.Act.unhint();
        if (E0) E0.slots.forEach(it => it && it.t && it.t.remove());
        st.querySelectorAll('.k-float').forEach(f => f.remove());
        E0 = { slots: [null, null, null], cup: { kind: null, level: 0 }, open: false, bites: 0, eaten: 0, full: false, done: false, holding: false, cupArm: true };
        D.reset(); setCup(); buildGrid();
        fr.classList.remove('open', 'top'); door.classList.remove('glow'); napT.classList.remove('glow'); cupT.classList.remove('glow');
        door.style.transform = ''; door.style.transition = '';
        act.step(0);
        requestAnimationFrame(layout);
        T.after(700, () => { D.say(TT.Needs.get('food') < 70 ? '😋❓' : '🍓❓', { think: true, ms: 2200 }); });
        T.after(2600, () => { if (!E0.open && !E0.slots.some(Boolean)) hintDoor(); });
        refresh();
        T.every(7000, nudge);
        T.every(4300, () => { if (!E0.holding) D.idle(); });
      },
      leave() { T.clear(); TT.Act.unhint(); D.reset(); },
      render() { layout(); D.render(); },
    };
    window.addEventListener('resize', () => { if (act.sec.classList.contains('active')) layout(); });
  })();

  function windowSvg() {
    return `<svg viewBox="0 0 120 120">${R(6, 6, 108, 108, 16, '#ffffff', '#e7b6cf', 'stroke-width="4"')}${R(14, 14, 92, 92, 10, '#bfe6ff')}${E(40, 46, 18, 9, '#ffffff', '', 'opacity=".9"')}${E(78, 70, 14, 7, '#ffffff', '', 'opacity=".8"')}${C(86, 34, 10, '#ffe066')}${L('M60,14 V106 M14,60 H106', '#ffffff', 5)}` +
      `${P('M8,8 Q30,10 34,60 Q22,90 10,112 Z', '#ff9fd0', '#e0559c')}${P('M112,8 Q90,10 86,60 Q98,90 110,112 Z', '#ff9fd0', '#e0559c')}${R(2, 2, 116, 10, 5, '#c9a7ff', '#9b6bff')}</svg>`;
  }

  /* ======================================================================
     BAKE CUPCAKES  (#bake)
     ====================================================================== */
  const FLAV = { pink: { bat: '#ffb3cb', baked: '#e79a8f', liq: '#ff5f95', em: '🍓' }, choc: { bat: '#9a5f3c', baked: '#6b3e22', liq: '#6e3f24', em: '🍫' }, van: { bat: '#ffe9a6', baked: '#e9b45c', liq: '#fff2c4', em: '🍦' } };
  const LINERS = ['#ff9fd0', '#7cc8ff', '#ffe066', '#7de3c4', '#c9a7ff', '#ffb38a'];
  const ICING = ['#ff9fd0', '#c9a7ff', '#9fd8ff', '#a6f0d8', '#8a5232'];
  const SPRC = ['#ff4d6d', '#ffd84a', '#7cc8ff', '#7de3c4', '#9b6bff', '#ffffff', '#ff9a3c'];
  const TIERS = [
    ['M19,55 Q17,43 33,42 Q50,36 67,42 Q83,43 81,55 Q74,61 66,57 Q58,63 50,58 Q42,63 34,57 Q26,61 19,55 Z', 50, 58, [50, 49, 27, 6]],
    ['M26,45 Q25,33 40,32 Q50,27 60,32 Q75,33 74,45 Q66,50 58,46 Q50,51 42,46 Q34,50 26,45 Z', 50, 48, [50, 39, 21, 5]],
    ['M33,35 Q33,24 44,24 Q50,20 56,24 Q67,24 67,35 Q60,39 50,36 Q40,39 33,35 Z', 50, 37, [50, 30, 14, 4]],
    ['M41,26 Q43,15 51,9 Q55,16 59,26 Q50,29 41,26 Z', 50, 27, [50, 20, 6, 3]],
  ];
  const TOPS = {
    cherry: y => L(`M50,${y - 5} Q52,${y - 14} 59,${y - 18}`, '#4fae5a', 2.4) + oc(50, y, 7.5, '#ff3355') + shine(47, y - 3, 2, 2.6),
    berry: y => o(`M50,${y + 9} C40,${y + 4} 38,${y - 5} 43,${y - 7} C46,${y - 9} 54,${y - 9} 57,${y - 7} C62,${y - 5} 60,${y + 4} 50,${y + 9}Z`, '#ff3f6a') + [[46, -2], [54, -2], [50, 3]].map(([x, dy]) => E(x, y + dy, 1, 1.5, '#ffe27a')).join('') + o(`M42,${y - 7} L46,${y - 12} L50,${y - 8} L54,${y - 12} L58,${y - 7} Q50,${y - 4} 42,${y - 7}Z`, '#4fc36a'),
    heart: y => at(HEART, 50, y, 17, '#ff5fa8', '#c2407e', 1.6) + shine(46, y - 3, 2.2, 1.6),
  };
  const topY = c => c.fr >= .85 ? 14 : c.fr >= .6 ? 25 : c.fr >= .3 ? 34 : c.fr > 0 ? 44 : 36;

  // one cupcake in a 100x100 frame (no ids, so it can be repeated anywhere)
  function cupG(c, fl) {
    const F = FLAV[fl] || FLAV.van, lc = c.liner;
    let s = E(50, 56, 28, 8, shade(lc, -0.3), ol(lc));
    if (c.rise <= 0 && c.fill > 0) { const f = clamp(c.fill, 0, 1); s += E(50, 58 - f * 5, 9 + 18 * f, 3 + 5 * f, F.bat, shade(F.bat, -0.2), 'stroke-width="1.6"') + E(44, 56 - f * 6, 5 * f, 1.6 * f, '#ffffff', '', 'opacity=".55"'); }
    if (c.rise > 0) { const h = 5 + 22 * c.rise, col = mix(F.bat, F.baked, c.bake); s += o(`M21,58 Q20,${58 - h} 50,${57 - h} Q80,${58 - h} 79,58 Z`, col) + E(38, 56 - h * .6, 7, 2.4, '#ffffff', '', `opacity="${.35 - .2 * c.bake}"`); }
    s += o('M21,56 L79,56 L71,94 L29,94 Z', lc) + L('M31,58 L35,92 M40,58 L42.5,93 M50,58 L50,93 M60,58 L57.5,93 M69,58 L65,92', shade(lc, -0.22), 1.6) + L('M21,56 L79,56', '#ffffff', 2, 'opacity=".6"');
    TIERS.forEach(([d, cx, cy], k) => {
      const g = clamp((c.fr - k * .25) / .25, 0, 1); if (g <= 0) return;
      const col = c.fc[k] || c.fc[c.fc.length - 1] || ICING[0];
      s += `<g transform="translate(${cx} ${cy}) scale(${(.35 + .65 * g).toFixed(2)}) translate(${-cx} ${-cy})">${o(d, col)}${L(d.split('Q')[0] + 'Q' + d.split('Q')[1], '#ffffff', 2.4, 'opacity=".45"')}</g>`;
    });
    c.spr.forEach(([x, y, r, ci]) => { s += `<rect x="${x - 3}" y="${y - 1.1}" width="6" height="2.2" rx="1.1" fill="${SPRC[ci]}" transform="rotate(${r} ${x} ${y})"/>`; });
    if (c.top && TOPS[c.top]) s += TOPS[c.top](topY(c));
    return s;
  }
  const cupSvg = (c, fl, mid) => mid ? `<svg viewBox="0 0 100 100"><defs><mask id="${mid}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><g class="bm"></g></mask></defs><g mask="url(#${mid})">${cupG(c, fl)}</g></svg>` : `<svg viewBox="0 0 100 100">${cupG(c, fl)}</svg>`;
  // the baking tray with its six cups. wells at x 55/150/245, y 62/150
  const WELLS = [[55, 62], [150, 62], [245, 62], [55, 150], [150, 150], [245, 150]];
  function trayG(cups, fl, withCups = true) {
    let s = R(4, 18, 292, 178, 22, '#cfd6e6', '#9aa4bc', 'stroke-width="3"') + R(14, 28, 272, 158, 16, '#e3e8f3');
    WELLS.forEach(([x, y]) => { s += E(x, y + 16, 34, 14, '#b9c2d6', '#9aa4bc'); });
    if (withCups) WELLS.forEach(([x, y], i) => { s += `<g transform="translate(${x - 50} ${y - 64})">${cupG(cups[i], fl)}</g>`; });
    return s;
  }
  const traySvg = (cups, fl) => `<svg viewBox="0 -12 300 210">${trayG(cups, fl)}</svg>`;

  function bowlSvg(B, id, level) {
    const bc = '#9fd6ff', bo = ol(bc), F = B.flav ? FLAV[B.flav] : null, bat = F ? F.bat : '#fff0c4';
    let c = '';
    if (level !== undefined) {
      if (level > 0) { const k = .6 + .4 * level; c += E(100, 40 + 12 * (1 - level), 82 * k, 19 * k, bat, shade(bat, -0.15), 'stroke-width="2"') + E(78, 36 + 12 * (1 - level), 16 * k, 3, '#ffffff', '', 'opacity=".4"'); }
    } else {
      const op = `opacity="${(1 - B.mix).toFixed(2)}"`;
      if (B.milk > 0) c += E(100, 50, 30 + 44 * B.milk, 7 + 10 * B.milk, '#fbfdff', '#d6e4f2', op);
      if (B.flour > 0) { const f = B.flour; c += `<path d="M${76 - 32 * f},54 Q${76 - 12 * f},${52 - 34 * f} ${76},${52 - 30 * f} Q${76 + 12 * f},${52 - 34 * f} ${76 + 32 * f},54 Z" fill="#fffdf5" stroke="#e6dac2" stroke-width="2" ${op}/>`; }
      if (B.sugar > 0) { const f = B.sugar; c += `<path d="M${128 - 24 * f},52 Q128,${52 - 30 * f} ${128 + 24 * f},52 Z" fill="#ffffff" stroke="#d3d8ea" stroke-width="2" ${op}/>`; for (let i = 0; i < 9 * f; i++) c += C(128 + Math.sin(i * 2.3) * 14 * f, 46 - (i % 3) * 5 * f, 1.4, '#c9d4f0', '', op); }
      if (B.egg) c += `<g ${op}>${E(104, 55, 16, 6.5, '#fffbea', '#eadfb0')}${C(104, 53.5, 7, '#ffc928', '#e0a010')}${E(101.5, 51.5, 2.4, 1.5, '#fff', '', 'opacity=".7"')}</g>`;
      if (B.col > 0 && F) [[88, 54], [116, 44], [136, 56], [70, 46]].forEach(([x, y], i) => { if (B.col > i * .25) c += E(x, y, 6, 3.4, F.liq, shade(F.liq, -0.3), op); });
      if (B.mix > 0) {
        c += E(100, 46, 84, 21, bat, '', `opacity="${Math.min(1, B.mix * 1.5).toFixed(2)}"`);
        let d = ''; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * Math.PI * 4.5, r = 6 + 66 * t; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); }
        c += `<g transform="translate(100 46) scale(1 .25) rotate(${((B.swirl || 0) * 57.3).toFixed(0)})" opacity="${(.25 + .45 * B.mix).toFixed(2)}"><path d="${d}" fill="none" stroke="${shade(bat, .45)}" stroke-width="7" stroke-linecap="round"/></g>`;
        if (B.mix < 1) for (let i = 0; i < 6 * (1 - B.mix); i++) c += C(60 + i * 15, 44 + (i % 2) * 7, 4 * (1 - B.mix) + 1, i % 2 ? '#fffdf5' : '#ffe9a8', '', `opacity="${(1 - B.mix).toFixed(2)}"`);
      }
    }
    return `<svg viewBox="0 0 200 160"><defs><clipPath id="${id}"><path d="M8,40 A92,24 0 0 0 192,40 L192,-20 L8,-20 Z"/></clipPath></defs>` +
      E(100, 40, 92, 24, shade(bc, .6), bo, 'stroke-width="3"') +
      `<g clip-path="url(#${id})">${c}</g>` +
      P('M8,40 A92,24 0 0 0 192,40 Q190,142 100,152 Q10,142 8,40 Z', bc, bo, 'stroke-width="3"') +
      [[40, 82], [72, 104], [104, 116], [138, 104], [166, 80], [56, 120], [124, 136], [154, 122]].map(([x, y]) => C(x, y, 5, '#ffffff', '', 'opacity=".7"')).join('') +
      P('M8,40 A92,24 0 0 0 192,40', 'none', shade(bc, .45), 'stroke-width="4"') + L('M24,64 Q34,108 70,132', '#ffffff', 5, 'opacity=".5"') + '</svg>';
  }

  // ingredient & tool art (each in its own little box)
  const ART = {
    flour: () => `<svg viewBox="0 0 80 100">${o('M14,22 L66,22 L70,94 Q40,99 10,94 Z', '#f4e6c8')}${o('M14,22 L20,8 L60,8 L66,22 Z', '#e9d7b0')}${E(40, 8, 20, 3, '#fffdf5')}${C(40, 58, 18, '#ffffff', '#e0cfa8')}${L('M40,70 V46 M40,52 l-6,-6 M40,52 l6,-6 M40,60 l-6,-6 M40,60 l6,-6', '#e0a526', 2.6)}${L('M20,30 L22,88', '#ffffff', 3, 'opacity=".5"')}</svg>`,
    sugar: () => `<svg viewBox="0 0 80 100">${o('M12,24 L68,24 L68,94 L12,94 Z', '#a6d8ff')}${o('M12,24 L24,10 L56,10 L68,24 Z', '#c9e8ff')}${o('M28,46 L44,40 L58,46 L58,64 L42,70 L28,64 Z', '#ffffff')}${L('M28,46 L42,52 L58,46 M42,52 V70', '#cfd8ee', 2)}${o('M20,72 L32,68 L42,72 L42,86 L30,90 L20,86 Z', '#ffffff')}</svg>`,
    egg: () => `<svg viewBox="0 0 80 100">${oe(40, 54, 25, 32, '#fff6e4')}${shine(31, 40, 5, 9)}<g class="ck1" opacity="0">${L('M18,52 L26,47 L31,55 L38,48', '#b89a6a', 2.2)}</g><g class="ck2" opacity="0">${L('M38,48 L45,56 L52,47 L61,53', '#b89a6a', 2.2)}</g></svg>`,
    milk: () => `<svg viewBox="0 0 80 100">${o('M22,24 L58,24 L62,92 Q40,98 18,92 Z', '#ffffff')}${o('M22,24 L28,10 L52,10 L58,24 Z', '#7cc8ff')}${o('M24,10 L18,4 L30,6 Z', '#7cc8ff')}${o('M27,46 Q40,36 53,46 L53,72 Q40,78 27,72 Z', '#d6efff')}${P('M40,50 Q46,58 40,64 Q34,58 40,50Z', '#7cc8ff')}${L('M58,30 Q74,40 60,62', '#e0e8f4', 6)}</svg>`,
    bottle: fl => { const F = FLAV[fl]; const pic = fl === 'pink' ? TOPS.berry(64) : fl === 'choc' ? R(42, 56, 16, 16, 3, '#6e3f24', '#4a2a14') + L('M50,56 V72 M42,64 H58', '#8a5232', 1.6) : at(TT.FLOWER, 50, 64, 8, '#ffffff', '#e0c070', 1) + C(50, 64, 2.6, '#ffd84a'); return `<svg viewBox="0 0 100 100">${o('M30,34 Q30,26 40,24 L40,12 L60,12 L60,24 Q70,26 70,34 L70,90 Q50,96 30,90 Z', '#f2fbff')}${P('M32,46 L68,46 L68,89 Q50,94 32,89 Z', F.liq)}${o('M38,4 L62,4 L62,14 L38,14 Z', fl === 'van' ? '#e0b86a' : F.liq)}${C(50, 64, 13, '#ffffff', '#e8d6e2')}${pic}${L('M36,32 L36,84', '#ffffff', 3, 'opacity=".6"')}</svg>`; },
    whisk: () => `<svg viewBox="0 0 60 150">${R(21, 2, 18, 62, 9, '#ff9fd0', '#e0559c')}${R(19, 58, 22, 9, 4, '#d9dfeb', '#9aa4bc')}${['18', '11', '4'].map(rx => `<ellipse cx="30" cy="104" rx="${rx}" ry="42" fill="none" stroke="#aab4c8" stroke-width="3.4"/>`).join('')}${L('M26,10 L26,56', '#ffffff', 3, 'opacity=".5"')}</svg>`,
    mitt: () => `<svg viewBox="0 0 100 110">${o('M24,96 L24,40 Q24,10 50,10 Q74,10 74,36 L74,52 Q90,40 94,56 Q96,70 76,82 L76,96 Z', '#ff8fc7')}${o('M18,92 L82,92 L82,108 L18,108 Z', '#ffe066')}${at(HEART, 48, 50, 22, '#ffffff')}${[[36, 30], [60, 26], [34, 74], [62, 72]].map(([x, y]) => C(x, y, 3, '#ffd3e8')).join('')}</svg>`,
    bag: col => `<svg viewBox="0 0 60 100">${o('M10,16 L50,16 L35,84 L25,84 Z', col)}${o('M12,16 Q30,4 48,16 Q30,22 12,16 Z', shade(col, .35))}${L('M18,22 L28,78', '#ffffff', 3, 'opacity=".55"')}${o('M25,84 L35,84 L33,97 L27,97 Z', '#d9dfeb')}${o('M22,8 Q30,-2 38,8 L34,12 Q30,8 26,12 Z', shade(col, -0.1))}</svg>`,
    jar: () => `<svg viewBox="0 0 80 100">${o('M16,28 L64,28 L64,90 Q40,98 16,90 Z', '#eef8ff')}${Array.from({ length: 22 }, (_, i) => `<rect x="${20 + (i * 37) % 40}" y="${46 + (i * 13) % 40}" width="7" height="2.6" rx="1.3" fill="${SPRC[i % SPRC.length]}" transform="rotate(${(i * 47) % 180} ${23 + (i * 37) % 40} ${47 + (i * 13) % 40})"/>`).join('')}${o('M12,12 L68,12 L68,30 L12,30 Z', '#ff9fd0')}${[24, 34, 46, 56].map(x => C(x, 20, 2.4, '#c2407e')).join('')}${L('M22,36 L22,84', '#ffffff', 3, 'opacity=".6"')}</svg>`,
    top: k => `<svg viewBox="30 11 40 40">${TOPS[k](32)}</svg>`,
  };

  (function () {
    const act = TT.Act.scene('bake', { back: 'house', steps: ['🥣', '🧁', '🔥', '🎨', '😋'] });
    const st = act.stage, T = Clock();
    div('k-bwall', '<div class="k-bunt"></div>', st);
    const counter = div('k-counter', '', st);
    const layer = div('k-layer', '', st);
    const D = Diner(st, T);
    let B = null, step = -1, relayout = () => { }, hold = false, raf = 0;
    const geo = () => { const W = st.clientWidth, H = st.clientHeight, port = W < H; const ct = H * (port ? .56 : .55); counter.style.top = ct + 'px'; return { W, H, port, ct, u: Math.min(W / 100, H / 100 * .78) }; };
    const tool = o => { const opt = Object.assign({ x: 0, y: 0, w: 80, h: 80, grab: [.5, .5] }, o); const t = TT.Act.tool(layer, opt); t.opt = opt; return stagger(t); };
    const later = fn => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; fn(); }); };
    const showDiner = on => { D.wrap.style.display = D.table.style.display = on ? '' : 'none'; counter.style.display = on ? 'none' : ''; layer.style.zIndex = on ? 7 : 5; };

    function go(i) {
      const first = step < 0;
      step = i; T.clear(); TT.Act.unhint(); hold = false;
      const build = () => {
        layer.innerHTML = '';
        act.step(i); showDiner(i === 4);
        [buildMix, buildFill, buildBake, buildDeco, buildEat][i]();
        relayout();
        T.every(7000, safeNudge);
      };
      if (first) { st.classList.remove('k-swap'); build(); return; }
      // the old step fades out, then the new one fades in
      st.classList.add('k-swap');
      T.after(340, () => { build(); requestAnimationFrame(() => requestAnimationFrame(() => st.classList.remove('k-swap'))); });
    }
    let nudge = () => { };
    const safeNudge = () => { if (!hold && !document.querySelector('#s-bake .tool.held')) nudge(); };
    const done = (next, ms = 1300) => { Sfx.sparkle(); T.after(ms, () => go(next)); };

    /* ---------------- 1. MIX ---------------- */
    function buildMix() {
      const bowl = div('k-bowl', '', layer), stream = div('k-stream', '', layer);
      const bid = uid('kbw');
      let bg = null;
      const draw = () => { bowl.innerHTML = bowlSvg(B, bid); };
      draw();
      const t = {};
      // pouring things: flour, sugar, milk and the flavour bottles
      function pourer(key, html, w, h, tilt, onPour) {
        let iv = 0, tilted = false, last = null;
        const spout = p => { const r = h * .46, a = tilt * Math.PI / 180; return { x: p.x + r * Math.sin(a), y: p.y - r * Math.cos(a) }; };
        const stop = () => { if (iv) { T.stop(iv); iv = 0; } stream.classList.remove('on'); };
        const tt = tool({
          html: `<div class="k-ti" style="--tilt:${tilt}deg">${html}</div>`, w, h, cls: 'k-ing',
          down() { hold = true; tt.classList.remove('glow'); },
          move(p) {
            last = p;
            const over = bg && p.x > bg.x - 30 && p.x < bg.x + bg.w + w && p.y < bg.sy + 20 && p.y > bg.y - h * 2.2;
            if (over !== tilted) { tilted = over; tt.classList.toggle('tilt', over); if (!over) stop(); }
            if (over && !iv) iv = T.every(50, () => {
              const s = spout(last);
              if (s.x > bg.cx - bg.rx * .95 && s.x < bg.cx + bg.rx * .95 && s.y < bg.sy) { if (onPour(s, stream)) { stop(); tt.classList.remove('tilt'); tt.classList.add('off'); tilted = false; draw(); react(bowl, 'plop', 450); check(); } else later(draw); }
              else stream.classList.remove('on');
            });
          },
          up() { hold = false; stop(); tilted = false; tt.classList.remove('tilt'); return false; },
        });
        t[key] = tt; return tt;
      }
      let n = 0;
      pourer('flour', ART.flour(), 80, 100, -112, s => {
        B.flour = Math.min(1, B.flour + .035);
        if (n++ % 2 === 0) puff(layer, s.x + rnd(-10, 10), bg.sy - rnd(0, 14), '#fffaf0', rnd(22, 36), 50);
        fly(layer, 'k-dot', s.x, s.y, s.x + rnd(-8, 8), bg.sy - 8, 300);
        if (n % 4 === 0) K.pour();
        return B.flour >= 1;
      });
      pourer('sugar', ART.sugar(), 80, 100, -112, s => {
        B.sugar = Math.min(1, B.sugar + .04);
        for (let i = 0; i < 3; i++) fly(layer, 'k-grain', s.x + rnd(-4, 4), s.y, s.x + rnd(-16, 16), bg.sy - rnd(4, 12), rnd(260, 380));
        if (n++ % 3 === 0) K.rattle();
        return B.sugar >= 1;
      });
      pourer('milk', ART.milk(), 80, 100, -105, (s, sm) => {
        B.milk = Math.min(1, B.milk + .035);
        sm.style.background = '#ffffff'; sm.style.left = (s.x - 5) + 'px'; sm.style.top = s.y + 'px'; sm.style.height = Math.max(0, bg.sy - s.y) + 'px'; sm.classList.add('on');
        if (n++ % 3 === 0) { K.pour(); fly(layer, 'k-dot', s.x, bg.sy - 4, s.x + rnd(-24, 24), bg.sy - rnd(10, 26), 300, 'ease-out'); }
        return B.milk >= 1;
      });
      ['pink', 'choc', 'van'].forEach(fl => pourer('fl_' + fl, ART.bottle(fl), 64, 84, -125, s => {
        if (B.flav && B.flav !== fl) return true;
        if (!B.flav) { B.flav = fl; ['pink', 'choc', 'van'].forEach(k => { if (k !== fl) t['fl_' + k].classList.add('off'); }); }
        const F = FLAV[fl];
        if (n++ % 6 === 0) { fly(layer, 'k-drop', s.x, s.y, s.x + rnd(-4, 4), bg.sy - 6, 360, 'ease-in', `background:${F.liq};border:2px solid ${shade(F.liq, -0.25)}`); Sfx.tone(900 + Math.random() * 200, .06, 'sine', .06, 0, .6); }
        B.col = Math.min(1, B.col + .05);
        return B.col >= 1;
      }));
      // the egg: tap it on the rim of the bowl to crack it
      let cracks = 0, armed = true;
      const egg = tool({
        html: `<div class="k-ti">${ART.egg()}</div>`, w: 64, h: 80, cls: 'k-ing',
        down() { hold = true; egg.classList.remove('glow'); },
        move(p) {
          if (!bg || cracks >= 3) return;
          const rimY = bg.y + 40 * bg.s, bottom = p.y + egg.offsetHeight * .42;
          const inX = p.x > bg.x + 14 * bg.s && p.x < bg.x + 186 * bg.s;
          if (bottom < rimY - 14) armed = true;
          if (armed && inX && bottom >= rimY - 2 && bottom < rimY + 50) { armed = false; crack(p); }
        },
        up(p) {
          hold = false;
          if (cracks < 3 && bg && TT.Act.over(p, bowl, 10)) { [0, 380, 760].slice(0, 3 - cracks).forEach((ms, i) => T.after(ms, () => crack(p))); return true; }
          return false;
        },
      });
      t.egg = egg;
      function crack(p) {
        if (cracks >= 3) return;
        cracks++; K.crack(); egg.classList.remove('wob'); void egg.offsetWidth; egg.classList.add('wob');
        const g = egg.querySelector('.ck' + Math.min(2, cracks)); if (g) g.setAttribute('opacity', 1);
        fly(layer, 'k-grain', p.x + rnd(-10, 10), p.y + 20, p.x + rnd(-30, 30), p.y + 60, 400, 'ease-out', 'background:#fff6e4');
        if (cracks >= 3) {
          const r = egg.getBoundingClientRect(), sr = st.getBoundingClientRect(), ex = r.left - sr.left + r.width / 2, ey = r.top - sr.top + r.height / 2;
          vanish(egg);
          [-1, 1].forEach(sd => { const h = div('k-pt', `<svg viewBox="0 0 60 40" width="44" height="30">${P(sd < 0 ? 'M4,4 Q4,36 30,36 Q56,36 56,4 L46,10 L38,2 L30,10 L22,2 L14,10Z' : 'M4,4 Q4,36 30,36 Q56,36 56,4 L46,10 L38,2 L30,10 L22,2 L14,10Z', '#fff6e4', '#d8c39a')}</svg>`, layer); h.style.cssText = `left:${ex}px;top:${ey}px`; h.animate([{ transform: `translate(-50%,-50%) rotate(${sd < 0 ? 180 : 0}deg)` }, { transform: `translate(calc(-50% + ${sd * 60}px), calc(-50% - 30px)) rotate(${sd * 60 + (sd < 0 ? 180 : 0)}deg)`, opacity: 0 }], { duration: 700, easing: 'ease-out', fill: 'forwards' }).onfinish = () => h.remove(); });
          const y = fly(layer, 'k-pt', ex, ey, bg.cx + 8 * bg.s, bg.sy, 420, 'ease-in');
          y.innerHTML = `<svg viewBox="0 0 40 40" width="40" height="40">${E(20, 22, 17, 10, '#fffbea', '#eadfb0')}${C(20, 20, 8, '#ffc928', '#e0a010')}</svg>`;
          T.after(420, () => { B.egg = 1; K.splat(); draw(); react(bowl, 'plop', 450); check(); });
        }
      }
      // the whisk: stir round and round
      let acc = 0, prevA = null, nTick = 0;
      const whisk = tool({
        html: `<div class="k-ti">${ART.whisk()}</div>`, w: 60, h: 150, grab: [.5, .2], cls: 'k-ing off',
        down() { hold = true; whisk.classList.remove('glow'); prevA = null; },
        move(p) {
          if (!bg || B.mix >= 1) return;
          const tip = { x: p.x, y: p.y + whisk.offsetHeight * .7 };
          const nx = (tip.x - bg.cx) / bg.rx, ny = (tip.y - bg.sy) / (bg.ry * 2.8), nd = Math.hypot(nx, ny);
          const inB = nd < 1.3;
          whisk.classList.toggle('stir', inB);
          if (inB && nd > .1) {
            const a = Math.atan2(ny, nx);
            if (prevA !== null) {
              let da = a - prevA; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
              acc += Math.abs(da); B.swirl += da; B.mix = clamp(acc / (Math.PI * 2 * 3), 0, 1);
              if (nTick++ % 4 === 0) K.whisk();
              if (Math.random() < .06) { const F = FLAV[B.flav] || FLAV.van; fly(layer, 'k-dot', tip.x, bg.sy, tip.x + rnd(-60, 60), bg.sy - rnd(30, 70), 420, 'ease-out', `background:${F.bat}`); }
              later(draw);
              if (B.mix >= 1) { whisk.classList.remove('stir'); whisk.classList.add('off'); draw(); TT.sparkle(bg.cx + st.getBoundingClientRect().left, bg.sy + st.getBoundingClientRect().top, 18); done(1); }
            }
            prevA = a;
          } else prevA = null;
        },
        up() { hold = false; whisk.classList.remove('stir'); return false; },
      });
      t.whisk = whisk;
      const ready = () => B.flour >= 1 && B.sugar >= 1 && B.egg && B.milk >= 1 && B.col >= 1;
      function check() {
        if (ready() && whisk.classList.contains('off') && B.mix < 1) { whisk.classList.remove('off'); whisk.classList.add('glow'); Sfx.sparkle(); T.after(300, () => TT.Act.hint(whisk, st, bowl)); }
      }
      nudge = () => {
        if (ready()) { TT.Act.hint(whisk, st, bowl); return; }
        const next = ['flour', 'sugar', 'egg', 'milk'].find(k => !t[k].classList.contains('off')) || ['fl_pink', 'fl_choc', 'fl_van'].find(k => !t[k].classList.contains('off'));
        if (next) { t[next].classList.add('glow'); TT.Act.hint(t[next], st, bowl); }
      };
      T.after(1200, safeNudge);
      relayout = () => {
        const g = geo(), { W, H, port, ct, u } = g;
        const bw = port ? Math.min(W * .74, 300) : Math.min(W * .34, H * .55, 400), bh = bw * .8;
        bg = { x: (W - bw) / 2, y: ct - bh * .42, w: bw, h: bh, s: bw / 200 };
        Object.assign(bg, { cx: bg.x + bw / 2, sy: bg.y + 44 * bg.s, rx: 80 * bg.s, ry: 19 * bg.s });
        box(bowl, bg.x, bg.y, bw, bh);
        const ts = port ? Math.min(W / 4.3, 96) : Math.min(u * 20, 132);
        if (port) {
          ['flour', 'sugar', 'egg', 'milk'].forEach((k, i) => { const cx = W * (i + .5) / 4; placeTool(t[k], cx - ts * .4, 12, k === 'egg' ? ts * .72 : ts * .8, k === 'egg' ? ts * .9 : ts); });
          ['fl_pink', 'fl_choc', 'fl_van'].forEach((k, i) => placeTool(t[k], W * (.15 + i * .23) - ts * .4, 26 + ts * 1.12, ts * .8, ts));
          placeTool(t.whisk, W * .87 - ts * .33, 20 + ts * 1.05, ts * .66, ts * 1.65);
        } else {
          const lx = bg.x / 2;
          ['flour', 'sugar', 'egg', 'milk'].forEach((k, i) => { const cx = lx + (i % 2 ? .5 : -.5) * ts * 1.2, cy = H * (.08 + Math.floor(i / 2) * .3); placeTool(t[k], cx - ts * .4, cy, k === 'egg' ? ts * .72 : ts * .8, k === 'egg' ? ts * .9 : ts); });
          const rx = bg.x + bw + (W - bg.x - bw) / 2;
          ['fl_pink', 'fl_choc', 'fl_van'].forEach((k, i) => placeTool(t[k], rx + (i - 1) * ts * .95 - ts * .4, H * .12, ts * .8, ts));
          placeTool(t.whisk, rx - ts * .3, H * .38, ts * .6, ts * 1.5);
        }
      };
    }

    /* ---------------- 2. FILL ---------------- */
    function buildFill() {
      const tray = div('k-tray', `<svg viewBox="0 -12 300 210">${trayG(B.cups, B.flav, false)}</svg>`, layer);
      const cases = B.cups.map(c => div('k-case', cupSvg(c, B.flav), layer));
      const ghosts = B.cups.map(c => div('k-case k-cghost', `<svg viewBox="0 0 100 100">${E(50, 53, 27, 8, 'none', '#ff6fb5', 'stroke-width="2.4" stroke-dasharray="5 5"')}</svg>`, layer));
      const stream = div('k-stream', '', layer);
      const F = FLAV[B.flav] || FLAV.van, bid = uid('kbw');
      stream.style.background = F.bat; stream.style.width = '14px';
      let tg = null, iv = 0, last = null, target = -1;
      const left = () => 1 - B.cups.filter(c => c.fill >= 1).length / 6 * .85;
      const bowl = tool({
        html: `<div class="k-ti" style="--tilt:-38deg">${bowlSvg(B, bid, left())}</div>`, w: 180, h: 144, grab: [.12, .45], cls: 'k-bowlt',
        down() { hold = true; bowl.classList.remove('glow'); if (!iv) iv = T.every(45, pour); },
        move(p) { last = p; },
        up() { hold = false; T.stop(iv); iv = 0; target = -1; bowl.classList.remove('tilt'); stream.classList.remove('on'); return false; },
      });
      function pour() {
        if (!last || !tg) return;
        // the finger holds the bowl near its left rim, so the batter pours out right by the finger
        const w = bowl.offsetWidth, h = bowl.offsetHeight, s = w / 200;
        const ctr = { x: last.x + .38 * w, y: last.y + .05 * h };
        const lip = { x: ctr.x - 98 * s, y: ctr.y + 18 * s };
        // which case is under the lip?
        target = -1; let best = 1e9;
        tg.cases.forEach((r, i) => { const dy = r.top + r.w * .5 - lip.y; if (B.cups[i].fill < 1 && Math.abs(lip.x - r.cx) < r.w * .34 && dy > 0 && dy < 320 && dy < best) { best = dy; target = i; } });
        const near = tg.cases.some(r => Math.abs(lip.x - r.cx) < r.w * .9 && lip.y < r.top + r.w * .8 && lip.y > r.top - 320);
        bowl.classList.toggle('tilt', near);
        const c = B.cups[target];
        if (target < 0 || !near || c.fill >= 1) { stream.classList.remove('on'); return; }
        const r = tg.cases[target];
        stream.style.left = (lip.x - 7) + 'px'; stream.style.top = lip.y + 'px'; stream.style.height = Math.max(0, r.top + r.w * .55 - lip.y) + 'px'; stream.classList.add('on');
        c.fill = Math.min(1, c.fill + .04); cases[target].innerHTML = cupSvg(c, B.flav);
        if (Math.random() < .3) K.pour();
        if (c.fill >= 1) {
          { const q = cases[target].getBoundingClientRect(), r = st.getBoundingClientRect(); TT.count(st, B.cups.filter(k => k.fill >= 1).length, q.left - r.left + q.width / 2, q.top - r.top); }
          Sfx.pop(); stream.classList.remove('on'); bowl.querySelector('.k-ti').innerHTML = bowlSvg(B, bid, left()); react(cases[target], 'pop', 360); vanish(ghosts[target]);
          TT.sparkle(r.cx + st.getBoundingClientRect().left, r.top + r.w * .5 + st.getBoundingClientRect().top, 6);
          if (B.cups.every(k => k.fill >= 1)) { T.stop(iv); iv = 0; bowl.classList.add('off'); bowl.classList.remove('tilt'); done(2); }
        }
      }
      // the faded bowl shows where it sits to pour: its lip just over the next empty case
      nudge = () => { bowl.classList.add('glow'); TT.Act.hint(bowl, st, () => { const r = tg.cases[Math.max(0, B.cups.findIndex(c => c.fill < 1))], w = bowl.offsetWidth; return { x: r.cx + .49 * w, y: r.top - 30 - .09 * w }; }); };
      T.after(900, safeNudge);
      relayout = () => {
        const { W, H, port, ct } = geo();
        const tw = port ? Math.min(W * .9, 360) : Math.min(W * .42, 470), th = tw * 210 / 300, k = tw / 300;
        const tx = port ? (W - tw) / 2 : W * .56 - tw / 2, ty = port ? ct + (H - ct - th) * .55 : ct + (H - ct - th) * .5;
        box(tray, tx, ty, tw, th);
        tg = { cases: WELLS.map(([x, y]) => { const left = tx + (x - 50) * k, top = ty + (y - 64 + 12) * k; return { left, top, w: 100 * k, cx: left + 50 * k }; }) };
        cases.forEach((el, i) => box(el, tg.cases[i].left, tg.cases[i].top, tg.cases[i].w, tg.cases[i].w));
        ghosts.forEach((el, i) => box(el, tg.cases[i].left, tg.cases[i].top, tg.cases[i].w, tg.cases[i].w));
        const bw = port ? Math.min(W * .5, 200) : Math.min(W * .2, 240);
        placeTool(bowl, port ? W / 2 - bw * .3 : W * .16, port ? ct - bw * 1.05 : ct - bw * .7, bw, bw * .8);
      };
    }

    /* ---------------- 3. BAKE ---------------- */
    function buildBake() {
      const oven = div('k-oven', `<svg viewBox="0 0 300 270" preserveAspectRatio="none">${R(4, 4, 292, 258, 28, '#ffd6ea', '#e0559c', 'stroke-width="4"')}${R(4, 4, 292, 62, 28, '#ffffff', '#e0559c', 'stroke-width="4"')}${R(8, 44, 284, 20, 0, '#ffffff')}${R(16, 70, 268, 186, 18, '#ffc4e1')}${R(30, 262, 40, 8, 4, '#c9a7ff')}${R(230, 262, 40, 8, 4, '#c9a7ff')}${[110, 130, 150, 170, 190].map(x => R(x - 6, 22, 12, 4, 2, '#ffd6ea')).join('')}</svg>` +
        `<div class="k-cav"><div class="k-glow"></div><div class="k-ovtray k-tghost"></div></div><div class="k-dghost"></div><div class="k-odoor"></div><div class="k-lamp"></div><div class="k-timer"></div><div class="k-dial"></div>`, layer);
      const cav = oven.querySelector('.k-cav'), ovtray = oven.querySelector('.k-ovtray'), odoor = oven.querySelector('.k-odoor'), dial = oven.querySelector('.k-dial'), timer = oven.querySelector('.k-timer');
      odoor.innerHTML = `<svg viewBox="0 0 264 186" preserveAspectRatio="none"><path fill-rule="evenodd" d="M16,4 H248 Q260,4 260,16 V170 Q260,182 248,182 H16 Q4,182 4,170 V16 Q4,4 16,4 Z M40,40 H224 Q232,40 232,48 V150 Q232,158 224,158 H40 Q32,158 32,150 V48 Q32,40 40,40 Z" fill="#fff0f7" stroke="#e0559c" stroke-width="4"/>${R(32, 40, 200, 118, 8, 'rgba(255,240,250,.12)', '#c2407e', 'stroke-width="3"')}${L('M60,52 L44,80 M90,52 L58,110', '#ffffff', 5, 'opacity=".35"')}${R(50, 12, 164, 14, 7, '#c9a7ff', '#9b6bff')}</svg>`;
      const dialSvg = () => `<svg viewBox="0 0 60 60">${C(30, 30, 27, '#ffffff', '#c2407e', 'stroke-width="3"')}<g class="kd">${C(30, 30, 19, '#ff8fc7', '#c2407e')}${R(27, 9, 6, 20, 3, '#ffffff')}</g>${[0, 60, 120, 180, 240, 300].map(a => `<circle cx="${30 + Math.sin(a / 57.3) * 25}" cy="${30 - Math.cos(a / 57.3) * 25}" r="1.8" fill="#c2407e"/>`).join('')}</svg>`;
      dial.innerHTML = dialSvg();
      const CIRC = 2 * Math.PI * 21;
      const timerSvg = f => `<svg viewBox="0 0 60 60">${C(30, 30, 28, '#ffffff', '#c2407e', 'stroke-width="3"')}${C(30, 30, 21, 'none', '#ffe1f0', 'stroke-width="12"')}<circle cx="30" cy="30" r="21" fill="none" stroke="#ff6fb5" stroke-width="12" stroke-dasharray="${(CIRC * f).toFixed(1)} 999" transform="rotate(-90 30 30)"/>${L(`M30,30 L${(30 + Math.sin(f * 6.283) * 17).toFixed(1)},${(30 - Math.cos(f * 6.283) * 17).toFixed(1)}`, '#5a3d6e', 3)}${C(30, 30, 3.4, '#5a3d6e')}</svg>`;
      timer.innerHTML = timerSvg(0);
      oven.querySelector('.k-dghost').innerHTML = odoor.innerHTML;
      const ftray = div('k-ftray', '', layer);
      const drawTrays = () => { const s = traySvg(B.cups, B.flav); ovtray.innerHTML = s; ftray.innerHTML = s; trayT.querySelector('.k-ti').innerHTML = s; };
      let state = 'empty', og = null, carrying = false, home = null;
      oven.classList.add('open');
      const trayT = tool({
        html: `<div class="k-ti"></div>`, w: 240, h: 168, grab: [.5, .4], cls: 'k-trayt',
        down() { hold = true; trayT.classList.remove('glow'); },
        up(p) {
          hold = false;
          if (state === 'empty' && TT.Act.over(p, cav, 40)) {
            state = 'in'; vanish(trayT); ovtray.classList.remove('k-tghost'); ovtray.classList.add('in'); K.clunk();
            T.after(350, () => { odoor.classList.add('kglow'); oven.classList.add('shut'); hintDoor(); });
            return true;
          }
          return false;
        },
      });
      const mitt = tool({
        html: `<div class="k-ti">${ART.mitt()}</div>`, w: 96, h: 106, grab: [.5, .4], cls: 'gone',
        down() { hold = true; mitt.classList.remove('glow'); },
        move(p) {
          if (!carrying && state === 'baked' && oven.classList.contains('open') && TT.Act.over(p, cav, 10)) { carrying = true; ovtray.classList.remove('in'); ftray.classList.add('on'); K.clunk(); }
          if (carrying) { ftray.style.left = (p.x - ftray.offsetWidth / 2) + 'px'; ftray.style.top = (p.y + 10) + 'px'; if (Math.random() < .2) puff(layer, p.x + rnd(-60, 60), p.y + 20, 'rgba(255,255,255,.8)', 26, 70); }
        },
        up(p) {
          hold = false;
          if (!carrying) return false;
          carrying = false;
          const g = geo();
          if (p.y > g.ct - 60 && !TT.Act.over(p, oven, -10)) {
            state = 'out'; ftray.style.transition = 'left .35s ease, top .35s ease, opacity .3s'; box(ftray, home.x, home.y, home.w, home.h); vanish(mitt); Sfx.pop();
            for (let i = 0; i < 8; i++) T.after(i * 180, () => puff(layer, home.x + rnd(.1, .9) * home.w, home.y + home.h * .2, 'rgba(255,255,255,.85)', 30, 90));
            T.after(300, () => Sfx.sparkle()); T.after(1700, () => go(3));
          } else { ftray.classList.remove('on'); ovtray.classList.add('in'); }
          return false;
        },
      });
      // the door is pulled with the finger: push it up to shut it, pull it down to open it
      const isOpen = () => oven.classList.contains('open');
      const doorAng = f => { odoor.style.transform = `rotateX(${(-102 * f).toFixed(1)}deg)`; };
      let creakT = 0, wasOpen = true;
      pull(oven, {
        start(e) {
          if (e.target.closest('.k-dial')) return false;
          const can = (state === 'in' && isOpen()) || (state === 'baked' && !isOpen());
          if (!can) {
            react(oven, 'plop', 450);
            if (state === 'empty') TT.Act.hint(trayT, st, ovtray); else if (state === 'closed') hintDial(); else if (state === 'baked') TT.Act.hint(mitt, st, cav);
            return false;
          }
          wasOpen = isOpen(); odoor.style.transition = 'none'; odoor.classList.remove('kglow'); return true;
        },
        move(dx, dy) {
          const f = clamp((wasOpen ? -dy : dy) / Math.max(60, odoor.offsetHeight * .55), 0, 1);
          doorAng(wasOpen ? 1 - f : f);
          if (f > .05 && performance.now() - creakT > 120) { creakT = performance.now(); Sfx.tone(150 + f * 220, .09, 'triangle', .03, 0, 1.2); }
          if (f < .7) return;
          odoor.style.transition = ''; odoor.style.transform = '';
          if (wasOpen) closeOven(); else openOven();
          return true;
        },
        end() { odoor.style.transition = ''; odoor.style.transform = ''; T.after(450, () => { if (state === 'in' || state === 'baked' && !isOpen()) { odoor.classList.add('kglow'); hintDoor(); } }); },
      });
      function closeOven() { oven.classList.remove('open', 'shut'); K.clunk(); react(oven, 'plop', 450); state = 'closed'; T.after(500, () => { dial.classList.add('kglow'); hintDial(); }); }
      function openOven() {
        oven.classList.add('open'); K.clunk(); puff(layer, oven.offsetLeft + oven.offsetWidth / 2, oven.offsetTop + oven.offsetHeight * .5, 'rgba(255,255,255,.9)', 60, 80);
        mitt.classList.remove('gone'); mitt.classList.add('glow', 'k-fadein'); T.after(400, () => TT.Act.hint(mitt, st, cav));
      }
      // hints: an arrow up (shut) or down (open) along the door, and round the dial
      function hintDoor() {
        const r = () => { const o = oven.getBoundingClientRect(), sr = st.getBoundingClientRect(); return { x: o.left - sr.left + o.width / 2, top: o.top - sr.top, bot: o.bottom - sr.top, h: o.height }; };
        if (state === 'in' && isOpen()) { oven.classList.add('shut'); TT.Act.hint(cav, st, () => { const q = r(); return { x: q.x, y: q.top + q.h * .12 }; }); }
        else if (state === 'baked' && !isOpen()) TT.Act.hint(odoor, st, () => { const q = r(); return { x: q.x, y: q.bot + Math.min(70, q.h * .3) }; });
      }
      function hintDial() { TT.Act.hint(dial, st); }
      // turn the dial round with the finger (either way round counts)
      dial.insertAdjacentHTML('beforeend', '<i class="k-turn"></i>');
      let ang = 0, dd = null;
      const setDial = a => { ang = a; dial.querySelector('.kd').setAttribute('transform', `rotate(${a.toFixed(0)} 30 30)`); };
      const turnBy = da => { if (state !== 'closed') return; setDial(Math.min(200, ang + da)); if (Math.random() < .5) K.tick(1); if (ang >= 180) startBake(); };
      dial.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint();
        if (state !== 'closed') { react(dial, 'pop', 360); if (state === 'in') hintDoor(); return; }
        try { dial.setPointerCapture(e.pointerId); } catch (_) { }
        const r = dial.getBoundingClientRect(); dd = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, a: null, moved: 0 };
        dd.a = Math.atan2(e.clientY - dd.cy, e.clientX - dd.cx);
      });
      dial.addEventListener('pointermove', e => {
        if (!dd) return;
        const a = Math.atan2(e.clientY - dd.cy, e.clientX - dd.cx); let da = a - dd.a; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI; dd.a = a;
        const r = Math.hypot(e.clientX - dd.cx, e.clientY - dd.cy);
        // right over the middle the angle jumps about: a small slide still turns it a little
        const turn = r > 8 ? Math.min(.5, Math.abs(da)) : Math.min(.3, Math.hypot(e.movementX || 0, e.movementY || 0) / 40);
        if (turn > 0) { dd.moved += turn; turnBy(turn * 57.3); }
      });
      const dialUp = () => { if (!dd) return; if (dd.moved < .3 && state === 'closed') hintDial(); dd = null; };
      dial.addEventListener('pointerup', dialUp); dial.addEventListener('pointercancel', dialUp);
      dial.addEventListener('click', e => e.stopPropagation());
      function startBake() {
        state = 'baking'; dial.classList.remove('kglow'); oven.classList.add('hot'); K.hum();
        const t0 = Date.now(), DUR = 6000; let k = 0;
        const iv = T.every(100, () => {
          const f = clamp((Date.now() - t0) / DUR, 0, 1), e = 1 - Math.pow(1 - f, 2);
          B.cups.forEach(c => { c.rise = e; c.bake = f; });
          timer.innerHTML = timerSvg(1 - f); setDial(200 * (1 - f));
          if (k++ % 2 === 0) { drawTrays(); }
          if (k % 5 === 0) K.tick(k % 10 === 0);
          if (f >= 1) {
            T.stop(iv); oven.classList.remove('hot'); state = 'baked'; drawTrays(); K.ding();
            const r = timer.getBoundingClientRect(), sr = st.getBoundingClientRect();
            TT.floaty(layer, '🔔', r.left - sr.left + r.width / 2, r.top - sr.top, 'pop', 1200);
            T.after(500, () => { odoor.classList.add('kglow'); hintDoor(); });
          }
        });
      }
      drawTrays();
      nudge = () => {
        if (state === 'empty') { trayT.classList.add('glow'); TT.Act.hint(trayT, st, ovtray); }
        else if (state === 'in' || state === 'baked' && !isOpen()) { odoor.classList.add('kglow'); hintDoor(); }
        else if (state === 'closed') { dial.classList.add('kglow'); hintDial(); }
        else if (state === 'baked') TT.Act.hint(mitt, st, cav);
      };
      T.after(900, safeNudge);
      relayout = () => {
        const { W, H, port, ct } = geo();
        const ow = port ? Math.min(W * .86, 340) : Math.min(W * .4, (H - 40) / .9, 460), oh = ow * .9;
        og = port ? { x: (W - ow) / 2, y: 10 } : { x: W * .52, y: Math.max(10, ct + 40 - oh) };
        box(oven, og.x, og.y, ow, oh);
        const tw = port ? Math.min(W * .66, 270) : Math.min(W * .3, 340), th = tw * .7;
        home = port ? { x: (W - tw) / 2, y: ct + (H - ct - th) * .5, w: tw, h: th } : { x: W * .1, y: ct + (H - ct - th) * .5, w: tw, h: th };
        placeTool(trayT, home.x, home.y, tw, th);
        const mw = port ? 90 : 110;
        placeTool(mitt, port ? W * .78 - mw / 2 : W * .36, port ? ct + 6 : ct - mw * 1.2, mw, mw * 1.1);
        ftray.style.width = tw + 'px'; ftray.style.height = th + 'px';
        if (state === 'out') box(ftray, home.x, home.y, home.w, home.h);
      };
    }

    /* ---------------- 4. DECORATE ---------------- */
    function buildDeco() {
      B.cups.forEach(c => { c.rise = 1; c.bake = 1; c.fill = 1; });
      const ccs = B.cups.map(c => div('k-cc', cupSvg(c, B.flav), layer));
      // a plate to serve on: tap a finished cupcake and it hops onto the plate by itself, then off to eat it
      const serve = div('k-serve', plateSvg(), layer);
      let cg = [], nudges = 0, serving = false;
      ccs.forEach((el, i) => el.addEventListener('pointerdown', e => {
        if (!el.classList.contains('ready') || hold || serving) return;
        e.preventDefault(); Sfx.init(); serving = true; TT.Act.unhint();
        const a = el.getBoundingClientRect(), b = serve.getBoundingClientRect();
        const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height * .32 - (a.top + a.height / 2);
        el.style.zIndex = 9; Sfx.pop(); Sfx.whoosh();
        el.animate([{ transform: 'none' }, { transform: `translate(${dx * .5}px, ${dy * .5 - 60}px) scale(1.12)` }, { transform: `translate(${dx}px, ${dy}px) scale(.95)` }],
          { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
        T.after(660, () => { B.pick = i; Sfx.pop(); TT.sparkle(b.left + b.width / 2, b.top + b.height / 2, 10); serve.classList.remove('on'); T.after(260, () => go(4)); });
      }));
      // until it is iced, each cupcake shows a dashed outline of the finished swirl; it fades as the icing builds
      const icingGhost = c => c.fr >= 1 ? '' : `<g opacity="${(.8 * (1 - c.fr)).toFixed(2)}">${TIERS.map(t => P(t[0], 'none', '#ff6fb5', 'stroke-width="1.6" stroke-dasharray="3 3"')).join('')}</g>`;
      const draw = i => { ccs[i].innerHTML = `<svg viewBox="0 0 100 100">${cupG(B.cups[i], B.flav)}${icingGhost(B.cups[i])}</svg>`; };
      // at most one redraw per frame per cupcake
      const pendR = new Set(); let rafR = 0;
      const redraw = i => { pendR.add(i); if (!rafR) rafR = requestAnimationFrame(() => { rafR = 0; pendR.forEach(draw); pendR.clear(); }); };
      B.cups.forEach((c, i) => draw(i));
      const under = (x, y, top0 = .02, top1 = .66) => cg.findIndex(r => x > r.x + r.w * .14 && x < r.x + r.w * .86 && y > r.y + r.w * top0 && y < r.y + r.w * top1);
      const complete = () => B.cups.filter(c => c.fr >= 1 && c.top).length;
      function checkDone() {
        const n = complete();
        B.cups.forEach((c, i) => ccs[i].classList.toggle('ready', c.fr >= 1 && !!c.top));
        if (n >= 1 && !serve.classList.contains('on')) { serve.classList.add('on'); Sfx.sparkle(); }
        if (n >= 6 && !B.allDone) { B.allDone = true; done(4, 1600); }
      }
      // piping bags
      const bags = ICING.map(col => {
        let pend = 0;
        const t = tool({
          // icing goes on right where the finger is: the nozzle sits under the finger (no lift), the bag rises above it
          html: `<div class="k-ti">${ART.bag(col)}</div>`, w: 60, h: 100, grab: [.5, .98], direct: true, cls: 'k-bag',
          down() { hold = true; t.classList.remove('glow'); },
          move(p, d) {
            const tip = { x: p.x, y: p.y };
            const i = under(tip.x, tip.y);
            t.classList.toggle('squeeze', i >= 0);
            if (i < 0) return;
            const c = B.cups[i], len = Math.hypot(d.dx, d.dy);
            if (c.fr >= 1) return;
            const before = Math.floor(c.fr / .25);
            c.fr = Math.min(1, c.fr + len / (cg[i].w * 4.2));
            const k = Math.min(3, Math.floor(c.fr / .25));
            for (let j = 0; j <= k; j++) if (!c.fc[j] && (c.fr > j * .25)) c.fc[j] = col;
            if (Math.floor(c.fr / .25) !== before) { K.squish(); ccs[i].classList.remove('pop'); void ccs[i].offsetWidth; ccs[i].classList.add('pop'); }
            pend += len; if (pend > 14) { pend = 0; fly(layer, 'k-dot', tip.x, tip.y, tip.x + rnd(-6, 6), tip.y + 10, 200, 'ease-in', `background:${col};width:10px;height:10px`); if (Math.random() < .4) K.squish(); }
            redraw(i);
            if (c.fr >= 1) { TT.sparkle(tip.x + st.getBoundingClientRect().left, tip.y + st.getBoundingClientRect().top, 8); checkDone(); }
          },
          up() { hold = false; t.classList.remove('squeeze'); return false; },
        });
        return t;
      });
      // sprinkles: shake the jar over the cupcakes
      let shake = 0;
      const jar = tool({
        html: `<div class="k-ti" style="--tilt:160deg">${ART.jar()}</div>`, w: 70, h: 88, grab: [.5, .5], cls: 'k-jar',
        down() { hold = true; jar.classList.remove('glow'); },
        move(p, d) {
          const over = cg.some(r => p.x > r.x - 10 && p.x < r.x + r.w + 10 && p.y < r.y + r.w * .5 && p.y > r.y - r.w * 1.6);
          jar.classList.toggle('tilt', over);
          if (!over) return;
          shake += Math.hypot(d.dx, d.dy);
          while (shake > 9) {
            shake -= 9;
            const mx = p.x + rnd(-14, 14), my = p.y + jar.offsetHeight * .4;
            const i = cg.findIndex(r => mx > r.x + r.w * .18 && mx < r.x + r.w * .82 && my < r.y + r.w * .5);
            if (Math.random() < .35) K.rattle();
            if (i < 0) { fly(layer, 'k-spr', mx, my, mx + rnd(-6, 6), my + 120, 500, 'ease-in', `background:${pick(SPRC)};opacity:.9`); continue; }
            const c = B.cups[i], r = cg[i];
            const vis = TIERS.map((t, k) => (c.fr - k * .25) > .05 ? t[3] : null).filter(Boolean);
            const [ex, ey, erx, ery] = vis.length ? pick(vis) : [50, 46, 25, 7];
            const sx = clamp(ex + rnd(-erx, erx) * .85, 22, 78), sy = ey + rnd(-ery, ery) * .8;
            const tx = r.x + sx * r.w / 100, ty = r.y + sy * r.w / 100;
            const ci = Math.floor(Math.random() * SPRC.length);
            fly(layer, 'k-spr', mx, my, tx, ty, 260, 'ease-in', `background:${SPRC[ci]}`);
            T.after(250, () => { if (c.spr.length < 40) { c.spr.push([+sx.toFixed(1), +sy.toFixed(1), Math.round(rnd(0, 180)), ci]); redraw(i); } });
          }
        },
        up() { hold = false; jar.classList.remove('tilt'); return false; },
      });
      // toppings: drag one onto a cupcake
      const tops = Object.keys(TOPS).map(k => {
        const t = tool({
          html: `<div class="k-ti">${ART.top(k)}</div>`, w: 70, h: 70, grab: [.5, .5], cls: 'k-top',
          down() { hold = true; t.classList.remove('glow'); },
          up(p) {
            hold = false;
            const i = under(p.x, p.y, -.25, .8);
            if (i >= 0) { B.cups[i].top = k; redraw(i); Sfx.pop(); ccs[i].classList.remove('pop'); void ccs[i].offsetWidth; ccs[i].classList.add('pop'); TT.sparkle(p.x + st.getBoundingClientRect().left, p.y + st.getBoundingClientRect().top, 6); checkDone(); }
            return false;
          },
        });
        return t;
      });
      nudge = () => {
        // once one is ready, every other nudge shows it can go on the plate
        const r = B.cups.findIndex(c => c.fr >= 1 && c.top);
        if (r >= 0 && nudges++ % 2) { TT.Act.hint(ccs[r], st, null); return; } // a tap: it goes onto the plate by itself
        const i = B.cups.findIndex(c => c.fr < 1);
        // the faded bag sits with its nozzle on the cupcake top; the faded topping sits where it lands
        if (i >= 0) { const b = bags[Math.floor(Math.random() * bags.length)]; b.classList.add('glow'); TT.Act.hint(b, st, () => ({ x: cg[i].x + cg[i].w / 2, y: cg[i].y + cg[i].w * .4 - b.offsetHeight * .48 })); return; }
        const j = B.cups.findIndex(c => !c.top);
        if (j >= 0) { tops[0].classList.add('glow'); TT.Act.hint(tops[Math.floor(Math.random() * 3)], st, () => ({ x: cg[j].x + cg[j].w / 2, y: cg[j].y + cg[j].w * topY(B.cups[j]) / 100 })); return; }
        if (r >= 0) TT.Act.hint(ccs[r], st, null);
      };
      T.after(900, safeNudge);
      relayout = () => {
        const { W, H, port, ct } = geo();
        const cs = port ? Math.min(W * .3, 124) : Math.min(H * .29, W * .15, 190);
        const gx = W / 2 - cs * 1.55, gy = port ? H * .5 - cs : H * .58 - cs;
        cg = B.cups.map((c, i) => ({ x: gx + (i % 3) * cs * 1.05, y: gy + Math.floor(i / 3) * cs * 1.02, w: cs }));
        ccs.forEach((el, i) => box(el, cg[i].x, cg[i].y, cs, cs));
        const bw = port ? Math.min(W / 6.2, 64) : 74, bh = bw * 1.66;
        if (port) {
          bags.forEach((b, i) => placeTool(b, W * (i + .5) / 5 - bw / 2, 10, bw, bh));
          const ts = Math.min(W / 5.2, 78);
          [jar, ...tops].forEach((t, i) => placeTool(t, W * (i + .5) / 4 - ts / 2, H - ts * 1.2 - 8, ts, t === jar ? ts * 1.2 : ts));
          const pw = Math.min(W * .46, 190); box(serve, W / 2 - pw / 2, Math.max(bh + 18, gy - pw * .44 - 14), pw, pw * .44);
        } else {
          bags.forEach((b, i) => placeTool(b, W * (i < 3 ? .07 : .17) + (i < 3 ? 0 : 0) - bw / 2 + (i % 3) * 0, H * (.1 + (i % 3) * .28) + (i >= 3 ? H * .14 : 0), bw, bh));
          const ts = 88;
          [jar, ...tops].forEach((t, i) => placeTool(t, W * (i % 2 ? .92 : .81) - ts / 2, H * (.14 + Math.floor(i / 2) * .3), ts, t === jar ? ts * 1.2 : ts));
          const pw = Math.min(W * .22, 240); box(serve, W / 2 - pw / 2, Math.max(12, gy - pw * .44 - 18), pw, pw * .44);
        }
      };
      checkDone();
    }

    /* ---------------- 5. EAT ---------------- */
    function buildEat() {
      D.reset(); D.render();
      const plate = div('k-plate', plateSvg(), layer);
      let order = B.cups.map((c, i) => i).sort((a, b) => (B.cups[b].fr + (B.cups[b].top ? 1 : 0) + B.cups[b].spr.length / 40) - (B.cups[a].fr + (B.cups[a].top ? 1 : 0) + B.cups[a].spr.length / 40));
      if (B.pick != null) order = [B.pick].concat(order.filter(i => i !== B.pick));
      const best = B.cups[order[0]];
      const others = order.slice(1).map(i => div('k-cc', cupSvg(B.cups[i], B.flav), layer));
      const mid = uid('kbm');
      let bites = 0, armed = true, G = null, finished = false;
      const cake = tool({
        html: `<div class="k-idle">${cupSvg(best, B.flav, mid)}</div>`, w: 110, h: 110, grab: [.5, .55], cls: 'k-food k-in',
        down() { hold = true; armed = true; cake.classList.remove('glow'); },
        move(p) {
          if (finished) return;
          const edge = { x: p.x, y: p.y - cake.offsetHeight * (.42 - .18 * bites) };
          const dist = Math.min(D.track({ x: p.x, y: p.y - cake.offsetHeight * .42 }, true), D.track(p, true), D.track(edge, true));
          if (dist < 52 && !D.busy) bite();
        }, repeat: true,
        up() { hold = false; D.untrack(); return false; },
      });
      function bite() {
        armed = false; bites++; D.busy = true;
        biteMark(cake, bites); react(cake, 'chomp', 340);
        const m = D.toStage(150, 192);
        K.crunch(); crumbs(st, m.x, m.y + 8, FLAV[B.flav] ? FLAV[B.flav].baked : '#e9b45c', 6);
        if (bites === 2) D.addMess((best.fc[0] || ICING[0]));
        const last = bites >= 4;
        if (last) { finished = true; vanish(cake, true); hold = false; TT.sparkle(m.x + st.getBoundingClientRect().left, m.y + st.getBoundingClientRect().top, 12); }
        D.mouth(1);
        T.after(140, () => D.chew(6, () => {
          D.react('love');
          if (last) {
            TT.Needs.bump('food', 30); TT.Needs.bump('fun', 20);
            S().bake = { flav: B.flav, cups: B.cups.map(c => ({ fr: c.fr, fc: c.fc.slice(), spr: c.spr.slice(0, 40), top: c.top, liner: c.liner })), t: Date.now() };
            A.save();
            T.after(900, () => { D.setExpr('love', 3000); D.pose('cheer', 2000); D.say('😍💖', { ms: 2400 }); D.float('💖', 150, 80, 'up', 6, 80); T.after(2200, () => TT.Act.washUp(st, () => act.finish(TT.Act.recap(st, ['🧼', '🥣', '🧁', '🔥', '🎨', '😋', '🧽'])))); });
          } else T.after(700, () => { D.busy = false; });
        }));
      }
      st.addEventListener('pointerdown', tickle);
      nudge = () => { if (!finished) { cake.classList.add('glow'); TT.Act.hint(cake, st, () => D.toStage(150, 190)); } };
      T.after(600, () => D.say('🧁😍', { ms: 2000 }));
      T.after(1800, safeNudge);
      T.every(4300, () => { if (!hold) D.idle(); });
      relayout = () => {
        const W = st.clientWidth, H = st.clientHeight; G = D.layout(W, H);
        box(plate, G.pcx - G.pw / 2, G.pcy - G.pw * .22, G.pw, G.pw * .44);
        const fs = G.fs * 1.15;
        placeTool(cake, G.pcx - fs / 2, G.pcy - fs * .78, fs, fs);
        // the other cupcakes wait in a row at the front of the table
        const os = G.port ? Math.min(G.W / 5.4, 72) : Math.min(G.tH * .3, 96);
        others.forEach((el, i) => box(el, G.W / 2 + (i - 2) * os * 1.15 - os / 2, G.H - os - (G.port ? 18 : 10), os, os));
      };
    }
    function tickle(e) {
      if (step !== 4 || e.target.closest('.tool,button,.k-done')) return;
      const r = st.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (D.isOnHer(p)) { Sfx.init(); D.tickle(); }
    }

    A.SCENES.bake = {
      enter() {
        B = { flour: 0, sugar: 0, egg: 0, milk: 0, col: 0, flav: null, mix: 0, swirl: 0, cups: LINERS.map(l => ({ fill: 0, rise: 0, bake: 0, fr: 0, fc: [], spr: [], top: null, liner: l })) };
        st.removeEventListener('pointerdown', tickle);
        layer.innerHTML = '';
        // clean hands before cooking
        TT.Act.washHands(st, () => requestAnimationFrame(() => go(0)));
      },
      leave() { T.clear(); TT.Act.unhint(); layer.innerHTML = ''; st.classList.remove('k-swap'); step = -1; st.removeEventListener('pointerdown', tickle); if (raf) cancelAnimationFrame(raf); raf = 0; },
      render() { if (step === 4) D.render(); },
    };
    window.addEventListener('resize', () => { if (act.sec.classList.contains('active') && step >= 0) relayout(); });
  })();
})(window.TT);
