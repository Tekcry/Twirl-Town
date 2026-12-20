/* Twirl Town - act-beauty: the Nail Salon and the Makeup Table become hands-on, step by step.
   Wraps the scenes from app.js (their stage, hand/face drawing and drawer stay) and adds the steps on top. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx, Act = TT.Act, H = TT.H;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const $ = (s, r = document) => r.querySelector(s);

  /* ================= little synth sounds ================= */
  const lastT = {};
  const once = (k, ms, fn) => { const t = performance.now(); if (t - (lastT[k] || 0) < ms) return; lastT[k] = t; fn(); };
  const bubbleSnd = () => Sfx.tone(rnd(320, 760), .09, 'sine', .05, 0, 1.8);
  const swishSnd = () => Sfx.tone(rnd(170, 230), .08, 'triangle', .04, 0, 1.4);
  const raspSnd = () => { Sfx.tone(rnd(1500, 2100), .05, 'sawtooth', .012, 0, .5); Sfx.tone(rnd(300, 420), .05, 'triangle', .02, 0, .7); };
  const dabSnd = () => Sfx.tone(260, .12, 'sine', .09, 0, .55);
  const dingSnd = (k = 0) => Sfx.tone(784 * Math.pow(1.1225, k), .18, 'sine', .07);
  const whirrSnd = () => Sfx.tone(150, .18, 'sawtooth', .016, 0, 1.06);
  const giggleSnd = () => [0, 1, 2, 3].forEach(i => Sfx.tone(680 + i * 90, .07, 'sine', .06, i * .08, 1.25));
  const brushSnd = () => Sfx.tone(rnd(520, 640), .06, 'sine', .025, 0, 1.25);

  /* ================= shared helpers ================= */
  function timers() {
    const tos = new Set(), ivs = new Set(); let raf = 0;
    return {
      later(fn, ms) { const id = setTimeout(() => { tos.delete(id); fn(); }, ms); tos.add(id); return id; },
      every(fn, ms) { const id = setInterval(fn, ms); ivs.add(id); return id; },
      loop(fn) {
        cancelAnimationFrame(raf); let last = performance.now();
        const f = t => { const dt = Math.min(64, t - last); last = t; if (fn(dt) !== false) raf = requestAnimationFrame(f); };
        raf = requestAnimationFrame(f);
      },
      stopLoop() { cancelAnimationFrame(raf); },
      clear() { tos.forEach(clearTimeout); tos.clear(); ivs.forEach(clearInterval); ivs.clear(); cancelAnimationFrame(raf); },
    };
  }
  // step dots in the salon's top bar (tap any dot to jump there: nothing is locked)
  function dotsIn(sec, list, onTap) {
    const bar = sec.querySelector('.topbar');
    const el = document.createElement('div'); el.className = 'steps bt-steps';
    el.innerHTML = list.map((e, i) => `<i data-i="${i}" role="button" aria-label="${e}">${e}</i>`).join('');
    bar.insertBefore(el, bar.querySelector('.spacer') || null);
    el.addEventListener('click', e => { const d = e.target.closest('i'); if (!d) return; Sfx.init(); Sfx.tap(); onTap(+d.dataset.i); });
    return { set(cur) { el.querySelectorAll('i').forEach((d, k) => { d.classList.toggle('done', k < cur); d.classList.toggle('now', k === cur); }); } };
  }
  function div(parent, cls, html) { const d = document.createElement('div'); d.className = 'bt-x ' + cls; if (html) d.innerHTML = html; parent.appendChild(d); return d; }
  function btn(parent, emoji, cls, fn) {
    const b = document.createElement('button'); b.className = 'bt-x bt-btn ' + cls; if (/^[a-z]+$/.test(emoji)) { b.innerHTML = TT.icon(emoji); b.setAttribute('aria-label', emoji); } else { b.textContent = emoji; b.setAttribute('aria-label', emoji); }
    b.addEventListener('pointerdown', e => e.stopPropagation());
    b.addEventListener('click', e => { e.stopPropagation(); Sfx.init(); Sfx.pop(); fn(b); });
    parent.appendChild(b); return b;
  }
  // a draggable tool whose home can be moved later (on resize)
  function tool(stage, o) {
    const opt = Object.assign({}, o, { cls: 'bt-x ' + (o.noGlow ? '' : 'glow ') + (o.cls || '') });
    const t = Act.tool(stage, opt); t.opt = opt;
    t.home = (x, y, w, h) => { opt.x = Math.round(x); opt.y = Math.round(y); if (w) { t.style.width = w + 'px'; t.style.height = (h || w) + 'px'; } if (!t.classList.contains('held')) t.reset(); };
    return t;
  }
  function place(el, x, y, w, h) { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; if (w) el.style.width = Math.round(w) + 'px'; if (h) el.style.height = Math.round(h) + 'px'; }
  function sparkleAt(stage, x, y, n = 10) { const r = stage.getBoundingClientRect(); TT.sparkle(r.left + x, r.top + y, n); }
  function dust(stage, x, y, col, up) {
    const s = document.createElement('i'); s.className = 'bt-dust' + (up ? ' up' : '');
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', rnd(-46, 46) + 'px'); s.style.setProperty('--dy', rnd(-60, up ? -20 : 30) + 'px');
    if (col) s.style.background = col;
    stage.appendChild(s); setTimeout(() => s.remove(), 900);
  }
  function say(stage, txt, x, y, opt = {}) {
    stage.querySelectorAll('.emote').forEach(e => e.remove());
    const w = stage.clientWidth;
    return TT.emote(stage, txt, clamp(x, 70, w - 70), Math.max(64, y), Object.assign({ ms: 2200 }, opt));
  }
  function hop(el) { if (!el) return; el.classList.remove('bt-hop'); void el.getBoundingClientRect(); el.classList.add('bt-hop'); }
  const scrubProg = (s, need, base = .22, per = .16) => Math.min(1, s.total / need, base + s.flips * per);
  // hold a tile and carry a copy of just its picture; drop(x, y) gets screen px, returns true when used
  function tileDrag(tile, drop) {
    let g = null, id = null;
    const at = e => { g.style.transform = `translate(${e.clientX - 45}px, ${e.clientY - 70 - TT.lift(e)}px) scale(1.15)`; };
    tile.addEventListener('pointerdown', e => {
      if (e.button > 0) return; e.preventDefault(); e.stopPropagation(); Sfx.init(); Sfx.pop(); Act.unhint();
      id = e.pointerId; try { tile.setPointerCapture(id); } catch (_) { }
      g = document.createElement('div'); g.className = 'ghost'; g.style.width = g.style.height = '90px';
      g.appendChild(tile.querySelector('svg').cloneNode(true)); document.body.appendChild(g);
      tile.classList.add('bt-lift'); at(e);
    });
    tile.addEventListener('pointermove', e => { if (g && e.pointerId === id) at(e); });
    const end = e => {
      if (!g || e.pointerId !== id) return;
      const gg = g; g = null; tile.classList.remove('bt-lift');
      const ok = e.type === 'pointerup' && drop(e.clientX, e.clientY - TT.lift(e) - 25);
      if (ok) { gg.classList.add('drop'); gg.style.transform += ' scale(.3)'; }
      else { const r = tile.getBoundingClientRect(); gg.classList.add('back'); gg.style.transform = `translate(${r.left + r.width / 2 - 45}px, ${r.top + r.height / 2 - 45}px) scale(.8)`; }
      setTimeout(() => gg.remove(), 320);
    };
    tile.addEventListener('pointerup', end); tile.addEventListener('pointercancel', end);
  }
  // a drawer whose picks must be carried onto her: a plain tap only shows the way
  function dragOnlyDrawer(drawer, when, target, stage) {
    const apply0 = drawer.apply;
    drawer.apply = function (k, drop, el) {
      if (!drop && el && when()) { Sfx.tap(); Act.hint(el, stage, target); return false; }
      return apply0.call(this, k, drop, el);
    };
  }

  /* ================= art (drawn in code) ================= */
  const ol = c => TT.ol(c);
  const ART = {
    bowl: () => `<svg viewBox="0 0 160 112">
      <path d="M6,42 Q8,106 80,108 Q152,106 154,42Z" fill="#ffd0e8" stroke="#d98fb8" stroke-width="3" stroke-linejoin="round"/>
      <path d="M30,80 Q80,98 130,80" stroke="#fff" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/>
      ${[[44, 86], [80, 94], [116, 86]].map(([x, y]) => H.at(TT.HEART, x, y, 12, '#ff8fc7')).join('')}
      <ellipse cx="80" cy="42" rx="74" ry="27" fill="#ffe6f3" stroke="#d98fb8" stroke-width="3"/>
      <ellipse cx="80" cy="44" rx="62" ry="19" fill="#9fdcff"/>
      <ellipse cx="64" cy="39" rx="24" ry="5" fill="#fff" opacity=".65"/>
      ${[[52, 46, 6], [70, 52, 4], [98, 44, 7], [112, 52, 4], [84, 36, 3.5], [40, 40, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".85" stroke="#bfe6ff" stroke-width="1"/>`).join('')}
      <path d="M68,10 q4,-8 0,-14 M84,8 q5,-8 0,-15 M100,12 q4,-7 0,-13" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>
    </svg>`,
    pad: () => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43" fill="#ffffff" stroke="#dccbe6" stroke-width="3"/>
      <circle class="stain" cx="56" cy="54" r="24" fill="#ff8fc7" opacity="0"/>
      <circle cx="50" cy="50" r="33" fill="none" stroke="#efe2f5" stroke-width="2.5" stroke-dasharray="3 6"/>
      ${[[38, 38], [62, 38], [50, 50], [38, 62], [62, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#efe2f5"/>`).join('')}
      <ellipse cx="36" cy="30" rx="12" ry="6" fill="#fff" opacity=".9"/></svg>`,
    remover: () => `<svg viewBox="0 0 70 110"><rect x="25" y="4" width="20" height="18" rx="5" fill="#ffffff" stroke="#c9a7d8" stroke-width="3"/>
      <path d="M12,30 Q12,20 22,20 L48,20 Q58,20 58,30 L60,96 Q60,106 50,106 L20,106 Q10,106 10,96Z" fill="#e9f7ff" stroke="#9fc8e0" stroke-width="3"/>
      <path d="M14,56 L56,56 L58,96 Q58,104 50,104 L20,104 Q12,104 12,96Z" fill="#ffc4e1" opacity=".85"/>
      ${H.at(TT.HEART, 35, 78, 20, '#ff8fc7', '#d0569a', 1.5)}<path d="M18,30 L18,50" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>`,
    file: () => `<svg viewBox="0 0 170 50"><rect x="4" y="12" width="162" height="26" rx="13" fill="#d9c4ff" stroke="#8f6fd0" stroke-width="3"/>
      ${H.glitter(62, 16, 98, 18, 40, 7, ['#b89cf0', '#f4ecff', '#a888e8'])}
      <path d="M17,12 L60,12 L60,38 L17,38 A13,13 0 0 1 17,12Z" fill="#ff9fd0" stroke="#d0569a" stroke-width="3"/>
      ${H.at(TT.HEART, 34, 25, 14, '#fff', 'none', 0, 'opacity=".85"')}<path d="M70,17 L158,17" stroke="#fff" stroke-width="2.5" opacity=".6" stroke-linecap="round"/></svg>`,
    bottle: c => `<svg viewBox="0 0 80 100"><rect x="28" y="2" width="24" height="30" rx="6" fill="#3a3550"/><rect x="23" y="28" width="34" height="8" rx="3" fill="#5a4f70"/>
      <path d="M14,44 Q14,36 24,36 L56,36 Q66,36 66,44 L68,88 Q68,98 58,98 L22,98 Q12,98 12,88Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="3"/>
      <path d="M21,48 L21,84" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/></svg>`,
    openBottle: c => `<svg viewBox="0 0 80 100"><rect x="30" y="4" width="20" height="16" rx="3" fill="#f4f1fa" stroke="#b9b0cc" stroke-width="2.5"/>
      <path d="M14,28 Q14,18 24,18 L56,18 Q66,18 66,28 L68,88 Q68,98 58,98 L22,98 Q12,98 12,88Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="3"/>
      <path d="M21,32 L21,84" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/></svg>`,
    brush: c => `<svg viewBox="0 0 40 124"><g class="stem"><rect x="17" y="38" width="6" height="62" rx="3" fill="#3a3550"/>
      <path class="tip" d="M12.5,95 Q20,90 27.5,95 L25.5,115 Q20,124 14.5,115Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="2"/>
      <ellipse class="drip" cx="20" cy="119" rx="2.6" ry="3.2" fill="${TT.base(c)}"/></g>
      <rect x="7" y="0" width="26" height="42" rx="7" fill="#3a3550" stroke="#221e33" stroke-width="2"/><path d="M13,7 L13,35" stroke="#fff" stroke-width="3" opacity=".35" stroke-linecap="round"/></svg>`,
    fan: () => `<svg viewBox="0 0 120 150">
      <g class="wind">${[[-26, 0], [0, 10], [26, 0]].map(([dx, dy]) => `<path d="M${60 + dx},${104 + dy} q6,8 0,16 t0,16" fill="none" stroke="#9fdcff" stroke-width="4" stroke-linecap="round"/>`).join('')}
      <path d="M8,30 q-8,6 0,12 t0,12 M112,30 q8,6 0,12 t0,12" fill="none" stroke="#9fdcff" stroke-width="4" stroke-linecap="round"/></g>
      <rect x="50" y="90" width="20" height="56" rx="10" fill="#c9a7ff" stroke="#8f6fd0" stroke-width="3"/><circle cx="60" cy="128" r="5" fill="#ff8fc7"/>
      <circle cx="60" cy="52" r="46" fill="#ffffff" stroke="#ff9fd0" stroke-width="6"/>
      <g class="blades">${[0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a} 60 52)" d="M60,52 C50,30 62,14 72,20 C82,28 74,44 60,52Z" fill="#ffc4e1" stroke="#ff8fc7" stroke-width="2"/>`).join('')}</g>
      <circle cx="60" cy="52" r="8" fill="#ff6fb5" stroke="#d0569a" stroke-width="2"/>
      <circle cx="60" cy="52" r="40" fill="none" stroke="#e8dcf5" stroke-width="2" stroke-dasharray="2 7"/></svg>`,
    topcoat: () => `<svg viewBox="0 0 60 150"><g class="tc-sh">${H.at(TT.SPARK, 12, 30, 7, '#ffe066')}${H.at(TT.SPARK, 50, 52, 5, '#fff')}${H.at(TT.SPARK, 46, 14, 4, '#ffb3dd')}</g>
      <rect x="17" y="2" width="26" height="44" rx="7" fill="#c9a7ff" stroke="#8f6fd0" stroke-width="2.5"/><path d="M23,8 L23,38" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <rect x="27" y="44" width="6" height="74" rx="3" fill="#8f6fd0"/>
      <path d="M21.5,114 Q30,108 38.5,114 L36,136 Q30,146 24,136Z" fill="#fff6fb" stroke="#d0a8e8" stroke-width="2"/>
      ${[[27, 122], [33, 128], [29, 134], [34, 118]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${['#ff6fb5', '#7cc8ff', '#ffe066', '#9b6bff'][i]}"/>`).join('')}</svg>`,
    mirror: () => `<svg viewBox="0 0 100 150"><rect x="42" y="88" width="16" height="58" rx="8" fill="#ff8fc7" stroke="#d0569a" stroke-width="3"/>
      <ellipse cx="50" cy="50" rx="44" ry="48" fill="#ffe066" stroke="#c99a1e" stroke-width="3"/><ellipse cx="50" cy="50" rx="35" ry="39" fill="#e6f6ff" stroke="#c99a1e" stroke-width="2.5"/>
      <path d="M30,34 L48,18 M28,50 L60,20" stroke="#fff" stroke-width="6" opacity=".7" stroke-linecap="round"/>${H.at(TT.HEART, 50, 120, 10, '#fff', 'none', 0, 'opacity=".8"')}</svg>`,
    pump: () => `<svg viewBox="0 0 80 150"><g class="head"><path d="M50,16 L70,16 Q75,16 75,21 L75,25" stroke="#5fc8ae" stroke-width="6" fill="none" stroke-linecap="round"/>
      <rect x="31" y="10" width="18" height="28" rx="4" fill="#ffffff" stroke="#5fc8ae" stroke-width="3"/><rect x="22" y="2" width="36" height="13" rx="6.5" fill="#7de3c4" stroke="#3fb89a" stroke-width="3"/></g>
      <rect x="25" y="36" width="30" height="14" rx="3" fill="#e8f7ff" stroke="#5fc8ae" stroke-width="3"/>
      <rect x="10" y="48" width="60" height="98" rx="18" fill="#b8f5e6" stroke="#3fb89a" stroke-width="3"/>
      <ellipse cx="40" cy="98" rx="20" ry="22" fill="#fff" opacity=".85"/>${[[34, 92, 7], [46, 100, 5], [38, 108, 4], [48, 88, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#7cc8ff" stroke-width="2"/>`).join('')}
      <path d="M18,58 L18,132" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/></svg>`,
    jar: () => `<svg viewBox="0 0 120 112"><path d="M16,48 L104,48 L100,98 Q98,108 86,108 L34,108 Q22,108 20,98Z" fill="#d6c4ff" stroke="#8f6fd0" stroke-width="3"/>
      ${H.at(TT.HEART, 60, 80, 26, '#ff9fd0', '#d0569a', 1.5)}<path d="M26,58 L28,96" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/>
      <ellipse cx="60" cy="48" rx="44" ry="10" fill="#fffdf8" stroke="#8f6fd0" stroke-width="3"/><path d="M42,47 Q60,34 78,47 Q62,42 54,49" fill="#fff" stroke="#e6d8cc" stroke-width="2"/>
      <g class="lid"><rect x="12" y="28" width="96" height="22" rx="10" fill="#ff9fd0" stroke="#d0569a" stroke-width="3"/><rect x="40" y="16" width="40" height="14" rx="7" fill="#ffc4e1" stroke="#d0569a" stroke-width="3"/><path d="M22,36 L60,36" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/></g></svg>`,
    shadowBrush: c => `<svg viewBox="0 0 50 170"><rect x="19" y="64" width="12" height="102" rx="6" fill="#ff9fd0" stroke="#d0569a" stroke-width="2.5"/><path d="M23,72 L23,150" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <path d="M15,40 L35,40 L32,68 L18,68Z" fill="#e6e6f0" stroke="#9aa0b4" stroke-width="2.5"/>
      <path d="M13,42 C11,18 19,3 25,3 C31,3 39,18 37,42Z" fill="#fff6fa" stroke="#d8c0cc" stroke-width="2"/>
      <path class="tip" d="M14.5,22 C16,10 21,4 25,4 C29,4 34,10 35.5,22 Q25,27 14.5,22Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="1.2"/></svg>`,
    blushBrush: c => `<svg viewBox="0 0 80 176"><rect x="33" y="76" width="14" height="96" rx="7" fill="#ffcf4a" stroke="#c99a1e" stroke-width="2.5"/><path d="M38,84 L38,160" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <path d="M24,52 L56,52 L50,80 L30,80Z" fill="#e6e6f0" stroke="#9aa0b4" stroke-width="2.5"/>
      <path d="M14,54 C6,22 24,4 40,4 C56,4 74,22 66,54Z" fill="#fff6fa" stroke="#d8c0cc" stroke-width="2"/>
      <path class="tip" d="M12,30 C16,12 28,5 40,5 C52,5 64,12 68,30 Q40,38 12,30Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="1.2"/></svg>`,
    lipstick: c => `<svg viewBox="0 0 50 150"><rect x="9" y="82" width="32" height="64" rx="5" fill="#ffcf4a" stroke="#c99a1e" stroke-width="2.5"/><path d="M15,88 L15,140" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <rect x="13" y="56" width="24" height="28" fill="#e6e6f0" stroke="#9aa0b4" stroke-width="2.5"/>
      <path class="tip" d="M15,58 L15,22 Q15,8 35,4 L35,58Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="2.2"/><path d="M19,24 L19,52" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/></svg>`,
  };

  /* ================= CSS ================= */
  TT.css(`
.bt-on .title { display: none; }
.bt-steps i { cursor: pointer; position: relative; }
.bt-nodrawer .drawer { display: none; }
.bt-x { touch-action: none; }
.bt-hop { animation: hop .5s ease; }
.bt-btn { position: absolute; z-index: 9; width: 68px; height: 68px; border-radius: 50%; border: none; background: #fff; font-size: 34px; display: grid; place-items: center; padding: 0; box-shadow: 0 5px 0 rgba(150, 90, 170, .3), 0 0 0 5px rgba(255, 255, 255, .6); }
.bt-btn:active { transform: translateY(3px) scale(.95); }
.bt-btn.glow { animation: btglow 1.1s ease-in-out infinite; }
@keyframes btglow { 50% { transform: scale(1.1); box-shadow: 0 5px 0 rgba(150, 90, 170, .3), 0 0 0 9px #ffe066; } }
.bt-dust { position: absolute; z-index: 7; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: #fff6ea; box-shadow: 0 0 0 1.5px #f0d6c6; pointer-events: none; animation: btdust .85s ease-out forwards; }
.bt-dust.up { width: 14px; height: 14px; background: rgba(255,255,255,.75); box-shadow: 0 0 0 2px #9fdcff inset; }
@keyframes btdust { to { transform: translate(var(--dx), var(--dy)) scale(.4); opacity: 0; } }
.bt-panel { position: absolute; z-index: 6; background: rgba(255, 255, 255, .94); border-radius: 26px; box-shadow: 0 6px 20px rgba(120, 60, 140, .22); padding: 8px; }
.bt-tile { width: 62px; height: 62px; border-radius: 18px; border: 3px solid #f1e3fb; background: #fdf6ff; padding: 4px; display: grid; place-items: center; cursor: pointer; }
.bt-tile svg { width: 100%; height: 100%; pointer-events: none; overflow: visible; }
.bt-tile.on { border-color: #ff6fb5; background: #fff0f8; box-shadow: 0 0 0 3px #ffd1ea; }
.bt-tile:active { transform: scale(.94); }
.bt-shapes { display: grid; grid-template-columns: repeat(3, 62px); gap: 8px; }
.bt-land .bt-shapes { grid-template-columns: repeat(2, 66px); } .bt-land .bt-shapes .bt-tile { width: 66px; height: 66px; }
.bt-bottles { display: flex; gap: 8px; overflow-x: auto; overflow-y: hidden; touch-action: pan-x; scrollbar-width: none; }
.bt-bottles::-webkit-scrollbar { display: none; }
.bt-bottles .bt-tile { flex: none; width: 60px; height: 74px; }
.bt-land .bt-bottles { display: grid; grid-template-columns: repeat(3, 62px); overflow-x: hidden; overflow-y: auto; touch-action: pan-y; }
.bt-land .bt-bottles .bt-tile { width: 62px; height: 74px; }
.bt-fing { position: absolute; z-index: 7; width: 34px; height: 34px; margin: -17px 0 0 -17px; border-radius: 50%; background: rgba(255, 255, 255, .55); box-shadow: 0 0 0 3px rgba(255, 255, 255, .8); pointer-events: none; display: none; }
.bt-fing.on { display: block; }
/* every tool is alive: a gentle bob while it waits, a squash when it is picked up */
.bt-x.tool > svg { transform-origin: 50% 70%; animation: btidle 2.6s ease-in-out infinite; filter: drop-shadow(0 6px 6px rgba(90, 40, 110, .22)); }
.bt-x.tool.held > svg { animation: btgrab .35s ease-out; filter: none; }
.lowfx .bt-x.tool > svg { filter: none; }
.bt-x.tool.off::before { display: none; }
.bt-x.tool.off > svg, .lowfx .bt-x.tool:not(.held) > svg { animation: none; }
@keyframes btidle { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-5px) rotate(2deg); } }
@keyframes btgrab { 40% { transform: scale(1.12, .9); } 75% { transform: scale(.96, 1.05); } }
.bt-tile > svg { animation: btidle 3s ease-in-out infinite; }
.bt-tile:nth-child(2n) > svg { animation-delay: -1.3s; }
.lowfx .bt-tile > svg { animation: none; }
.bt-tile.bt-lift > svg { opacity: .3; animation: none; }
.bt-shapes .bt-tile { touch-action: none; }
.bt-spot { position: absolute; z-index: 3; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; pointer-events: none; }
.bt-pump.press .head { transform: translateY(9px); }

/* ----- nail salon ----- */
#s-nails .hand-svg { transition: transform .5s ease; transform-origin: 50% 80%; }
#s-nails.bt-dip .hand-svg { transform: translateY(2.5%) scale(.975); }
#s-nails .hand-svg.bt-wave { animation: btwave 1.3s ease-in-out; }
@keyframes btwave { 20% { transform: rotate(-6deg); } 45% { transform: rotate(5deg); } 70% { transform: rotate(-4deg); } 100% { transform: none; } }
#s-nails .hand-svg.bt-wiggle { animation: btwiggle .5s ease-in-out; }
@keyframes btwiggle { 25% { transform: translateX(-6px) rotate(-2deg); } 50% { transform: translateX(6px) rotate(2deg); } 75% { transform: translateX(-3px); } }
#s-nails .bt-layer { position: absolute; inset: 4px 0 0; width: 100%; height: calc(100% - 4px); pointer-events: none; overflow: visible; }
#s-nails .bt-under { z-index: 0; } #s-nails .bt-top { z-index: 2; }
#s-nails .bt-layer.out { transition: transform .6s ease-in, opacity .6s ease-in; transform: translateY(30%); opacity: 0; }
#s-nails .bt-layer.in { animation: btin .5s ease-out; }
@keyframes btin { from { transform: translateY(30%); opacity: 0; } }
#s-nails .bt-top .bub { transform-box: fill-box; transform-origin: center; animation: btbub 1.5s ease-in infinite; }
@keyframes btbub { 0% { transform: translateY(10px) scale(.4); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(-40px) scale(1.1); opacity: 0; } }
#s-nails .bt-top .rip { transform-box: fill-box; transform-origin: center; animation: btrip 1.8s ease-out infinite; }
@keyframes btrip { from { transform: scale(.3); opacity: .9; } to { transform: scale(1.3); opacity: 0; } }
#s-nails .bt-ov .shine { animation: btshine 1.2s ease-in-out infinite alternate; }
@keyframes btshine { from { opacity: .35; } to { opacity: .95; } }
.bt-bowl.done { display: none; }
.bt-brush .stem { transition: opacity .2s; }
.bt-brush:not(.held) .stem { opacity: 0; }
.bt-brush.dry .tip, .bt-brush.dry .drip { fill-opacity: .25; }
.bt-brush.dry .drip { display: none; }
.bt-open { position: absolute; z-index: 7; pointer-events: none; }
.bt-open svg, .bt-decor svg { width: 100%; height: 100%; }
.bt-open.glow { filter: drop-shadow(0 0 10px #ffe066); animation: glowpop 1s ease-in-out infinite; }
.bt-decor { position: absolute; z-index: 5; pointer-events: none; }
.bt-fan .wind { opacity: 0; transition: opacity .2s; }
.bt-fan.held .wind { opacity: 1; }
.bt-fan .wind path { stroke-dasharray: 7 9; animation: btwind .35s linear infinite; }
@keyframes btwind { to { stroke-dashoffset: -16; } }
.bt-fan .blades { transform-origin: 60px 52px; }
.bt-fan.held .blades { animation: btspin .22s linear infinite; }
@keyframes btspin { to { transform: rotate(360deg); } }
#s-nails.bt-deco .drawer .tab.bt-hide { display: none; }

/* ----- makeup table ----- */
#s-makeup.bt-on .stage { touch-action: none; }
#s-makeup.bt-on.bt-nodrawer:not(.bt-land) .face-svg { left: -18%; width: 136%; }
#s-makeup .face-svg { transition: transform .5s ease; }
#s-makeup .face-svg.bt-pose { animation: btpose 1.8s ease-in-out; }
@keyframes btpose { 25% { transform: rotate(-5deg) translateY(-6px); } 55% { transform: rotate(4deg) scale(1.03); } 80% { transform: rotate(-2deg); } }
#s-makeup .face-svg.bt-giggle { animation: btwiggle .5s ease-in-out; }
#s-makeup.bt-blink .lid { animation: btblink .45s ease-in-out 2; }
@keyframes btblink { 0%, 100% { transform: scaleY(0); } 50% { transform: scaleY(1); } }
#s-makeup .bt-ov .glow { animation: btshine .9s ease-in-out infinite alternate; }
.bt-pump .head { transition: transform .12s; }
.bt-pump.press .head { transform: translateY(9px); }
.bt-jar .lid { transition: transform .35s ease; transform-origin: 108px 40px; }
.bt-jar.open .lid { transform: translate(14px, -30px) rotate(28deg); }
.bt-x.tool.bt-squash > svg { animation: btsq .3s ease-out; }
@keyframes btsq { 40% { transform: scale(1.14, .86); } }
.bt-tap { position: absolute; z-index: 8; cursor: pointer; touch-action: manipulation; filter: drop-shadow(0 6px 8px rgba(90, 40, 110, .25)); }
.bt-tap svg { width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.bt-tap.glow { filter: drop-shadow(0 0 10px #ffe066); animation: glowpop 1s ease-in-out infinite; }
.bt-tap.spent { opacity: .6; }
.bt-mbrush.done { opacity: .6; }
@media (max-width: 440px) {
  .bt-steps { gap: 4px; margin-left: 0; }
  .bt-steps i { width: 36px; height: 36px; font-size: 19px; }
  .bt-steps i.done::after { margin: 22px 0 0 22px; font-size: 12px; }
  .bt-on .topbar { gap: 6px; }
}
`);

  /* =====================================================================
     NAIL SALON: soak -> clean -> file (+ shape) -> polish -> dry -> decorate
     ===================================================================== */
  (function nails() {
    const orig = A.SCENES.nails; if (!orig) return;
    const sec = document.getElementById('s-nails'), stage = sec.querySelector('.stage');
    const drawer = orig.drawer;
    const handSvg = () => stage.querySelector('.hand-svg');
    // the fingertips, in stage px (where tools need to go)
    const tips = () => { const h = handSvg(); if (!h) return null; const st = stage.getBoundingClientRect(), r = h.getBoundingClientRect(); return { x: r.left - st.left + r.width * .52, y: r.top - st.top + r.height * .3 }; };
    const STEPS = ['🫧', '🧽', '💅', '🖌️', '💨', '✨'];
    const T = timers();
    const dots = dotsIn(sec, STEPS, i => toStep(i));
    const L = () => S().nails.list;
    let F = null, step = -1, NI = [];

    const fresh = () => ({
      clean: [0, 0, 0, 0, 0], had: [false, false, false, false, false], cs: [],
      file: [0, 0, 0, 0, 0], filed: [false, false, false, false, false], fs: [],
      cov: [0, 0, 0, 0, 0], covC: [null, null, null, null, null], wet: [false, false, false, false, false], dry: [0, 0, 0, 0, 0],
      wetUntil: 0, color: null, paint: 1, painted: 0, onRub: null, layout: null,
    });

    /* ---------- geometry of the 5 nails (read from the drawn hand) ---------- */
    function readNails() {
      const svg = handSvg(); if (!svg) return [];
      return [...svg.querySelectorAll('g.nail[data-nail]')].map(g => {
        const vis = g.querySelector(':scope > path');
        let bb = { x: -10, y: 0, width: 20, height: 24 };
        try { const b = vis.getBBox(); if (b.width) bb = { x: b.x, y: b.y, width: b.width, height: b.height }; } catch (e) { }
        return { g, i: +g.dataset.nail, tr: g.getAttribute('transform'), d: vis ? vis.getAttribute('d') : '', bb };
      }).sort((a, b) => a.i - b.i);
    }
    const stRect = () => stage.getBoundingClientRect();
    function toLocal(n, p) {
      const svg = handSvg(), m = n.g.getScreenCTM(); if (!m) return null;
      const r = stRect(), q = svg.createSVGPoint(); q.x = p.x + r.left; q.y = p.y + r.top;
      return q.matrixTransform(m.inverse());
    }
    function nailStage(n, fy = .5) { // a point on the nail in stage px
      const svg = handSvg(), m = n.g.getScreenCTM(); if (!m) return { x: 0, y: 0 };
      const r = stRect(), q = svg.createSVGPoint(); q.x = n.bb.x + n.bb.width / 2; q.y = n.bb.y + n.bb.height * fy;
      const o = q.matrixTransform(m); return { x: o.x - r.left, y: o.y - r.top };
    }
    function nailPt(n, x, y) { // a point in a nail's own units -> the hand's coordinates
      const svg = handSvg(), m = svg.getScreenCTM().inverse().multiply(n.g.getScreenCTM());
      const q = svg.createSVGPoint(); q.x = x; q.y = y; return q.matrixTransform(m);
    }
    const nailInHand = n => nailPt(n, n.bb.x + n.bb.width / 2, n.bb.y + n.bb.height / 2);
    // which nail is under p (pads in the nail's own units); tip: only the free edge counts
    function nailUnder(p, pad = 8, tip = false) {
      let best = null, bd = 1e9;
      NI.forEach(n => {
        const l = toLocal(n, p); if (!l) return;
        const b = n.bb, cx = b.x + b.width / 2;
        const inX = Math.abs(l.x - cx) < b.width / 2 + pad;
        const inY = tip ? (l.y > b.y - pad - 10 && l.y < b.y + b.height * .55) : (l.y > b.y - pad && l.y < b.y + b.height + pad);
        if (inX && inY) { const dd = Math.hypot(l.x - cx, l.y - (b.y + b.height / 2)); if (dd < bd) { bd = dd; best = n; } }
      });
      return best;
    }
    function scale() { const svg = handSvg(); const m = svg && svg.getScreenCTM(); return m ? m.a : 1; }
    function zone() {
      const w = stage.clientWidth, h = stage.clientHeight, sc = Math.min(w / 400, (h - 4) / 500);
      const land = w > h * 1.1;
      sec.classList.toggle('bt-land', land);
      return { w, h, sc, land, side: (w - 400 * sc) / 2, below: (h - 500 * sc) / 2, U: clamp(Math.min(w, h) / 6.2, 70, 116) };
    }

    /* ---------- the overlay drawn on top of the nails ---------- */
    function drawOv() {
      const svg = handSvg(); if (!svg || !F) return;
      svg.querySelectorAll('.bt-ov').forEach(e => e.remove());
      NI = readNails();
      const now = performance.now();
      const wetK = clamp((F.wetUntil - now) / 4000);
      let s = `<g class="bt-ov" pointer-events="none"><defs><linearGradient id="btNgloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient></defs>`;
      NI.forEach(n => {
        const { i, tr, d, bb } = n; let g = '';
        const top = bb.y, hh = bb.height, cx = bb.x + bb.width / 2;
        // water from the soak: drops and a shine
        if (wetK > 0) g += `<g opacity="${wetK.toFixed(2)}"><path d="${d}" fill="url(#btNgloss)" opacity=".7"/><ellipse cx="${cx + bb.width * .3}" cy="${top + hh + 12}" rx="3.4" ry="4.4" fill="#bfe9ff" stroke="#7fc6ee" stroke-width="1"/><ellipse cx="${cx - bb.width * .28}" cy="${top + hh + 26}" rx="2.6" ry="3.4" fill="#bfe9ff" stroke="#7fc6ee" stroke-width="1"/><circle cx="${cx + bb.width * .26}" cy="${top + hh + 10.5}" r="1.1" fill="#fff"/></g>`;
        // old polish being wiped away: bare nail shows through
        if (F.had[i] && F.clean[i] > 0) g += `<path d="${d}" fill="#f8dcd6" stroke="#e0b0a8" stroke-width="1.6" opacity="${F.clean[i].toFixed(2)}"/>`;
        // rough tip before filing
        if (step === 2 && !F.filed[i]) g += `<clipPath id="btNtip${i}"><rect x="${bb.x - 10}" y="${top - 10}" width="${bb.width + 20}" height="${hh * .4 + 10}"/></clipPath><path clip-path="url(#btNtip${i})" d="${d}" fill="none" stroke="#fffaf2" stroke-width="3.4" stroke-dasharray="2.2 2.2" opacity="${(1 - F.file[i]).toFixed(2)}"/>`;
        // fresh polish rising from the cuticle up
        if (F.covC[i] && F.cov[i] > 0) {
          const c = F.covC[i], k = F.cov[i], y = top + (hh + 4) * (1 - k);
          g += `<clipPath id="btNcov${i}"><path d="M${bb.x - 8},${(y + 3).toFixed(1)} Q${bb.x + bb.width * .25},${(y - 2).toFixed(1)} ${cx},${(y + 1.5).toFixed(1)} T${bb.x + bb.width + 8},${y.toFixed(1)} L${bb.x + bb.width + 8},${top + hh + 8} L${bb.x - 8},${top + hh + 8}Z"/></clipPath>`;
          g += `<path d="${d}" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="1.6" clip-path="url(#btNcov${i})"/>`;
        }
        // wet polish: glossy shine until dried
        if (F.wet[i] && F.dry[i] < 1) g += `<g opacity="${(1 - F.dry[i]).toFixed(2)}"><path d="${d}" fill="url(#btNgloss)" opacity=".55"/><path class="shine" d="M${cx + bb.width * .18},${top + hh * .22} L${cx + bb.width * .18},${top + hh * .7}" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
        // filed: a little check badge
        s += `<g transform="${tr}">${g}</g>`;
        // filed: a little check badge (kept upright)
        if (step === 2 && F.filed[i]) { const c = nailPt(n, bb.x + bb.width + 3, top - 2); s += `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})"><circle r="8" fill="#6cd47e" stroke="#fff" stroke-width="2"/><path d="M-3.6,0.2 L-1,3 L3.8,-2.8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`; }
      });
      s += '</g>';
      svg.insertAdjacentHTML('beforeend', s);
    }
    function commit(bounce) { A.save(); if (bounce) TT.changed(); else A.renderAll(); }

    /* ---------- emotes: she shows what she feels next to her mini picture ---------- */
    function feel(txt, opt = {}) {
      const mm = stage.querySelector('.mini-me'), r = stRect();
      let x = stage.clientWidth / 2, y = 80;
      if (mm) { const m = mm.getBoundingClientRect(); x = m.left - r.left - 74; y = m.top - r.top + 62; hop(mm.querySelector('svg')); }
      return say(stage, txt, x, y, opt);
    }

    /* ---------- steps ---------- */
    function clearStep() {
      T.clear(); Act.unhint();
      stage.querySelectorAll('.bt-x, .bt-layer, .bt-dust').forEach(e => e.remove());
      sec.classList.remove('bt-dip', 'bt-deco');
      drawer.tabsEl.querySelectorAll('.tab').forEach(b => b.classList.remove('bt-hide'));
      if (F) { F.onRub = null; F.onRubEnd = null; F.layout = null; }
    }
    function toStep(i) {
      if (!F) return;
      clearStep(); step = i; dots.set(i);
      sec.classList.toggle('bt-nodrawer', i !== 5);
      requestAnimationFrame(() => { if (step !== i || !F) return; drawOv(); [stSoak, stClean, stFile, stPolish, stDry, stDeco][i](); });
    }
    const next = (ms = 1100) => { const s0 = step; T.later(() => { if (step === s0) toStep(s0 + 1); }, ms); };
    function relayout() { if (F && F.layout) F.layout(zone()); }

    // 1. soak in warm soapy water
    function stSoak() {
      const bowl = tool(stage, {
        cls: 'bt-bowl', html: ART.bowl(), x: 0, y: 0, w: 160, h: 112, grab: [.5, .4],
        move(p) { const q = Act.stageToSvg(handSvg(), p.x, p.y); bowl.classList.toggle('glow', q.y < 420 && q.x > 0 && q.x < 380); },
        up(p) {
          const q = Act.stageToSvg(handSvg(), p.x, p.y);
          if (q.y < 440 && q.x > -10 && q.x < 390) { bowl.classList.add('done'); soak(); return true; }
          return false;
        },
      });
      F.layout = z => {
        const w = z.U * 1.8, h = w * .7;
        if (z.land) bowl.home(z.side / 2 - w / 2, z.h * .55 - h / 2, w, h);
        else bowl.home(z.w / 2 - w / 2, z.h - h - 12, w, h);
      };
      relayout();
      T.later(() => { feel('🥣', { think: true }); Act.hint(bowl, stage, tips); }, 350);
    }
    function soak() {
      Sfx.whoosh();
      // the bowl, fitted around the fingertips, in the hand's own coordinates
      const pts = NI.map(nailInHand);
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2 + 4;
      const rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 58, ry = (Math.max(...ys) - Math.min(...ys)) / 2 + 52;
      const vb = handSvg().getAttribute('viewBox');
      const under = `<svg class="bt-layer bt-under in" viewBox="${vb}"><ellipse cx="${cx}" cy="${cy + 10}" rx="${rx + 6}" ry="${ry + 6}" fill="#000" opacity=".08"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#ffe6f3" stroke="#d98fb8" stroke-width="5"/><ellipse cx="${cx}" cy="${cy}" rx="${rx - 16}" ry="${ry - 16}" fill="#7fcdf5"/></svg>`;
      let bubs = '';
      for (let k = 0; k < 16; k++) { const a = rnd(0, Math.PI * 2), rr = Math.sqrt(Math.random()) * .8; bubs += `<circle class="bub" cx="${(cx + Math.cos(a) * (rx - 20) * rr).toFixed(1)}" cy="${(cy + Math.sin(a) * (ry - 20) * rr).toFixed(1)}" r="${rnd(4, 10).toFixed(1)}" fill="#fff" fill-opacity=".55" stroke="#fff" stroke-width="2" style="animation-delay:${rnd(0, 1.5).toFixed(2)}s"/>`; }
      let rips = ''; for (let k = 0; k < 3; k++) rips += `<ellipse class="rip" cx="${(cx + rnd(-rx, rx) * .4).toFixed(1)}" cy="${(cy + rnd(-ry, ry) * .4).toFixed(1)}" rx="${rx * .35}" ry="${ry * .2}" fill="none" stroke="#fff" stroke-width="3" style="animation-delay:${k * .6}s"/>`;
      let waves = ''; for (let k = 0; k < 4; k++) { const y = cy - ry * .45 + k * ry * .32, x = cx - rx * .55 + (k % 2) * rx * .2; waves += `<path d="M${x.toFixed(1)},${y.toFixed(1)} q${rx * .12},-8 ${rx * .24},0 t${rx * .24},0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`; }
      let foam = ''; for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; foam += `<circle cx="${(cx + Math.cos(a) * (rx - 18)).toFixed(1)}" cy="${(cy + Math.sin(a) * (ry - 18)).toFixed(1)}" r="${rnd(6, 11).toFixed(1)}" fill="#fff" opacity=".9"/>`; }
      const top = `<svg class="bt-layer bt-top in" viewBox="${vb}"><clipPath id="btNwater"><ellipse cx="${cx}" cy="${cy}" rx="${rx - 16}" ry="${ry - 16}"/></clipPath><g clip-path="url(#btNwater)"><ellipse cx="${cx}" cy="${cy}" rx="${rx - 16}" ry="${ry - 16}" fill="#7fd3ff" opacity=".08"/>${waves}${rips}${bubs}</g>${foam}<ellipse cx="${cx - rx * .35}" cy="${cy - ry * .55}" rx="${rx * .25}" ry="7" fill="#fff" opacity=".5"/></svg>`;
      const hs = handSvg();
      hs.insertAdjacentHTML('beforebegin', under); hs.insertAdjacentHTML('afterend', top);
      T.later(() => { sec.classList.add('bt-dip'); Sfx.tone(300, .25, 'sine', .08, 0, .5); }, 250);
      const r0 = () => { const a = Act.svgToStage(hs, cx - rx * .7, cy - ry * .5), b = Act.svgToStage(hs, cx + rx * .7, cy + ry * .5); return { x: rnd(a.x, b.x), y: rnd(a.y, b.y) }; };
      T.every(() => { bubbleSnd(); const p = r0(); TT.floaty(stage, '🫧', p.x, p.y, 'up', 1500); }, 260);
      T.later(() => feel('😌🫧'), 700);
      // swish the water round her fingers: bubbles, and the soak is done
      const spot = div(stage, 'bt-spot'), sw = { last: null, len: 0, t0: performance.now() };
      const swishTo = () => { const q = Act.svgToStage(hs, cx + rx * .55, cy - ry * .1); return q; };
      const placeSpot = () => { const q = Act.svgToStage(hs, cx - rx * .55, cy + ry * .1); spot.style.left = q.x + 'px'; spot.style.top = q.y + 'px'; };
      placeSpot(); F.layout = placeSpot;
      T.later(() => Act.hint(spot, stage, swishTo), 1400);
      F.onRub = (p, first) => {
        if (first || !sw.last) { sw.last = p; Act.unhint(); return; }
        const d = Math.hypot(p.x - sw.last.x, p.y - sw.last.y); sw.last = p; sw.len += d;
        once('swish', 90, () => { bubbleSnd(); TT.floaty(stage, '🫧', p.x, p.y, 'up', 1400); });
        if (sw.len > 650 && performance.now() - sw.t0 > 1800) soaked();
      };
      F.onRubEnd = () => { sw.last = null; if (F && F.onRub) T.later(() => { if (F && F.onRub && !stage.querySelector('.tool.held')) Act.hint(spot, stage, swishTo); }, 2500); };
      let fin = false;
      const soaked = () => {
        if (fin) return; fin = true; Act.unhint(); spot.remove(); F.onRubEnd = null; F.layout = null;
        sec.classList.remove('bt-dip'); Sfx.whoosh();
        stage.querySelectorAll('.bt-layer').forEach(l => { l.classList.remove('in'); l.classList.add('out'); });
        F.onRub = null; F.wetUntil = performance.now() + 4600; drawOv();
        const iv = T.every(() => drawOv(), 400);
        T.later(() => clearInterval(iv), 4800);
        NI.forEach(n => { const p = nailStage(n); sparkleAt(stage, p.x, p.y, 4); });
        Sfx.sparkle(); feel('✨💧');
        next(1500);
      };
    }

    // 2. old polish off with a cotton pad
    function stClean() {
      F.had = L().map(n => !!(n.c || n.art || n.gem));
      F.clean = [0, 0, 0, 0, 0]; F.cs = NI.map(() => Act.scrubber());
      drawOv();
      if (!F.had.some(Boolean)) { feel('✨👍'); next(1000); return; }
      const rem = div(stage, 'bt-decor', ART.remover());
      const pad = tool(stage, {
        cls: 'bt-pad', html: ART.pad(), x: 0, y: 0, w: 90, grab: [.5, .5],
        move(p, d) {
          const n = nailUnder(p, 10); if (!n || !F.had[n.i]) return;
          const i = n.i, s = F.cs[i], f0 = s.flips; s.feed(d.dx, d.dy);
          if (s.flips > f0) swishSnd();
          F.clean[i] = scrubProg(s, 240 * scale(), .2, .15);
          const old = L()[i].c || '#ff8fc7';
          const st = pad.querySelector('.stain'); st.setAttribute('fill', TT.isG(old) ? '#c9a7ff' : old); st.setAttribute('opacity', Math.min(.7, +st.getAttribute('opacity') + .01).toFixed(2));
          drawOv();
          if (F.clean[i] >= 1) {
            const n2 = L()[i]; n2.c = null; n2.art = null; n2.gem = null; F.had[i] = false; F.clean[i] = 0;
            commit(); const q = nailStage(NI[i]); sparkleAt(stage, q.x, q.y, 8); dingSnd(i);
            if (!F.had.some(Boolean)) { Sfx.sparkle(); feel('🤩'); pad.classList.add('off'); next(1200); }
          }
        },
      });
      F.layout = z => {
        const w = z.U * 1.05;
        if (z.land) { pad.home(z.side / 2 - w / 2, z.h * .5 - w / 2, w); place(rem, z.side / 2 - w * .3, z.h * .5 + w * .65, w * .6, w * .95); }
        else { pad.home(z.w * .5 - w * 1.1, z.h - w - 18, w); place(rem, z.w * .5 + w * .25, z.h - w * 1.05 - 14, w * .62, w * .98); }
      };
      relayout();
      T.later(() => { feel('🧽', { think: true }); Act.hint(pad, stage, tips); }, 350);
    }

    // 3. file each nail smooth, then choose a shape
    function stFile() {
      F.file = [0, 0, 0, 0, 0]; F.filed = [false, false, false, false, false]; F.fs = NI.map(() => Act.scrubber());
      drawOv();
      let moved = 0;
      const file = tool(stage, {
        cls: 'bt-file', html: ART.file(), x: 0, y: 0, w: 170, h: 50, grab: [.62, .5],
        move(p, d) {
          const n = nailUnder(p, 12, true); if (!n || F.filed[n.i]) return;
          const i = n.i, s = F.fs[i], f0 = s.flips, len = s.feed(d.dx, d.dy);
          if (s.flips > f0) raspSnd();
          moved += len; if (moved > 26) { moved = 0; for (let k = 0; k < 2; k++) dust(stage, p.x + rnd(-8, 8), p.y + rnd(-6, 6)); }
          F.file[i] = scrubProg(s, 200 * scale(), .15, .16); drawOv();
          if (F.file[i] >= 1) {
            F.filed[i] = true; drawOv(); dingSnd(i); const q = nailStage(NI[i], .1); sparkleAt(stage, q.x, q.y, 8);
            if (F.filed.every(Boolean)) { Sfx.sparkle(); feel('😊💅'); file.classList.add('off'); T.later(shapes, 700); }
          }
        },
      });
      F.layout = z => {
        const w = clamp(z.U * 1.9, 140, 200), h = w * 50 / 170;
        if (z.land) file.home(z.side / 2 - w / 2, z.h * .5 - h / 2, w, h);
        else file.home(z.w / 2 - w / 2, z.h - h - Math.max(24, z.below * .4), w, h);
      };
      relayout();
      T.later(() => { feel('💅', { think: true }); Act.hint(file, stage, tips); }, 350);
    }
    function shapes() {
      stage.querySelectorAll('.bt-file').forEach(e => e.remove());
      const panel = div(stage, 'bt-panel bt-shapepanel');
      const grid = document.createElement('div'); grid.className = 'bt-shapes'; panel.appendChild(grid);
      const nailPic = sh => `<svg viewBox="-26 -30 52 64"><g>${TT.drawNail({ c: '#ff8fc7' }, sh, 30, 34, 'btNsh' + sh, 1)}</g></svg>`;
      grid.innerHTML = TT.NAIL_SHAPES.map(sh => `<div class="bt-tile${S().nails.shape === sh ? ' on' : ''}" data-sh="${sh}" role="button" aria-label="${sh}">${nailPic(sh)}</div>`).join('');
      // carry a shape onto her hand: the nails take that shape, then on to the polish
      let goT = 0;
      grid.querySelectorAll('[data-sh]').forEach(t => tileDrag(t, (x, y) => {
        const hs = handSvg(); if (!hs) return false;
        const r = hs.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
        Sfx.sparkle(); S().nails.shape = t.dataset.sh; commit(true);
        grid.querySelectorAll('.bt-tile').forEach(b => b.classList.toggle('on', b === t));
        NI.forEach(n => { const q = nailStage(n, .2); sparkleAt(stage, q.x, q.y, 3); });
        hop(hs); feel('😍');
        clearTimeout(goT); goT = T.later(() => toStep(3), 2600);
        return true;
      }));
      F.layout = z => {
        if (z.land) place(panel, z.w - z.side / 2 - 80, z.h / 2 - 140);
        else place(panel, z.w / 2 - 112, z.h - 158);
      };
      relayout();
      const firstTile = () => grid.querySelector('.bt-tile:not(.on)') || grid.querySelector('.bt-tile');
      T.later(() => { feel('🤔💅', { think: true }); Act.hint(firstTile(), stage, tips); }, 200);
    }

    // 4. pick a polish, brush it on nail by nail
    function stPolish() {
      F.cov = [0, 0, 0, 0, 0]; F.covC = [null, null, null, null, null]; F.painted = 0;
      const panel = div(stage, 'bt-panel bt-bottles');
      panel.innerHTML = TT.POLISH.map((c, k) => `<div class="bt-tile" data-k="${k}" role="button" aria-label="polish">${ART.bottle(c)}</div>`).join('');
      const station = div(stage, 'bt-open'); station.style.display = 'none';
      let brush = null;
      const choose = c => {
        F.color = c; F.paint = 1;
        panel.querySelectorAll('.bt-tile').forEach(b => b.classList.toggle('on', TT.POLISH[+b.dataset.k] === c));
        station.innerHTML = ART.openBottle(c); station.style.display = '';
        if (brush) brush.remove();
        brush = tool(stage, {
          cls: 'bt-brush', html: ART.brush(c), x: 0, y: 0, w: 40, h: 124, grab: [.5, .93],
          down() { station.classList.remove('glow'); },
          move(p, d) {
            const n = nailUnder(p, 6); if (!n) return;
            const i = n.i, len = Math.hypot(d.dx, d.dy);
            if (L()[i].c === F.color && !F.covC[i]) return; // already this colour
            if (F.paint <= 0) { brush.classList.add('dry'); station.classList.add('glow'); return; }
            if (F.covC[i] !== F.color) { F.covC[i] = F.color; F.cov[i] = 0; }
            F.cov[i] = clamp(F.cov[i] + len / (150 * scale()));
            F.paint -= len / (330 * scale());
            once('brush', 110, brushSnd);
            drawOv();
            if (F.cov[i] >= 1) {
              const nn = L()[i]; nn.c = F.color; nn.art = null; nn.gem = null;
              F.cov[i] = 0; F.covC[i] = null; F.wet[i] = true; F.dry[i] = 0; F.painted++;
              commit(); dingSnd(i); const q = nailStage(NI[i]); sparkleAt(stage, q.x, q.y, 6);
              if (L().every((x, j) => F.wet[j] || (x.c && x.c === F.color))) { Sfx.sparkle(); feel('😍💅'); next(1500); }
              else if (F.painted === 1) feel('💖');
            }
            if (F.paint <= 0) { brush.classList.add('dry'); station.classList.add('glow'); }
          },
          up() { // back into the bottle: fresh polish on the brush
            if (F.paint < 1) { F.paint = 1; brush.classList.remove('dry'); station.classList.remove('glow'); Sfx.tone(520, .08, 'sine', .06, 0, .7); }
            return false;
          },
        });
        relayout();
        Act.hint(brush, stage, tips);
      };
      panel.addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (!t) return; Sfx.init(); Sfx.pop(); choose(TT.POLISH[+t.dataset.k]); });
      F.layout = z => {
        const bw = clamp(z.U * .95, 68, 96), bh = bw * 1.25, s = bw / 80;
        let bx, by;
        if (z.land) {
          place(panel, z.side / 2 - 108, 12, 216, z.h - 24);
          bx = z.w - z.side / 2 - bw / 2; by = z.h * .5;
        } else {
          place(panel, 8, z.h - 100, z.w - 16, 92);
          bx = 10; by = z.h - 100 - bh - 14;
        }
        place(station, bx, by, bw, bh);
        if (brush) brush.home(bx + 20 * s, by + 10 * s - 42 * s, 40 * s, 124 * s);
      };
      relayout();
      T.later(() => { feel('🎨', { think: true }); Act.hint(panel.children[1], stage); }, 350);
    }

    // 5. dry with a little fan
    function stDry() {
      if (!F.wet.some((w, i) => w && F.dry[i] < 1)) { feel('✨'); next(800); return; }
      let whir = 0;
      const fan = tool(stage, {
        cls: 'bt-fan', html: ART.fan(), x: 0, y: 0, w: 110, h: 138, grab: [.5, .38],
        down() { T.loop(dt => tick(dt)); },
        up() { T.stopLoop(); return false; },
      });
      const tick = dt => {
        if (!fan.classList.contains('held') || !fan._at) return;
        if ((whir += dt) > 170) { whir = 0; whirrSnd(); }
        const R = 150 * scale() + 40; let ch = false;
        NI.forEach(n => {
          const i = n.i; if (!F.wet[i] || F.dry[i] >= 1) return;
          const q = nailStage(n); const dd = Math.hypot(q.x - fan._at.x, q.y - fan._at.y);
          if (dd < R) {
            F.dry[i] = clamp(F.dry[i] + dt / 1500 * (dd < R * .5 ? 1.4 : .8)); ch = true;
            if (Math.random() < .08) dust(stage, q.x + rnd(-10, 10), q.y, null, true);
            if (F.dry[i] >= 1) { F.wet[i] = false; sparkleAt(stage, q.x, q.y, 10); dingSnd(i + 2); }
          }
        });
        if (ch) drawOv();
        if (!F.wet.some(Boolean)) { Sfx.sparkle(); fan.classList.add('off'); feel('😍✨'); next(1300); return false; }
      };
      F.layout = z => {
        const w = clamp(z.U * 1.1, 90, 130), h = w * 150 / 120;
        if (z.land) fan.home(z.side / 2 - w / 2, z.h * .5 - h / 2, w, h);
        else fan.home(z.w - w - 14, z.h - h - 10, w, h);
      };
      relayout();
      T.later(() => { feel('💨', { think: true }); Act.hint(fan, stage, tips); }, 350);
    }

    // 6. art and gems from the drawer, then show it off
    function stDeco() {
      sec.classList.add('bt-deco');
      let first = -1;
      drawer.tabs.forEach((t, k) => {
        const keep = /art|gem/i.test(t.label || '') || t.icon === '✨' || t.icon === '💎';
        const b = drawer.tabsEl.children[k]; if (b) b.classList.toggle('bt-hide', !keep);
        if (keep && first < 0) first = k;
      });
      drawer.show(first < 0 ? 0 : first);
      // finish with a sparkly top coat brushed over every nail
      const shone = [false, false, false, false, false];
      const coat = tool(stage, {
        cls: 'bt-coat off', noGlow: true, html: ART.topcoat(), x: 0, y: 0, w: 52, h: 130, grab: [.5, .9],
        move(p) {
          const n = nailUnder(p, 8); if (!n || shone[n.i]) return;
          shone[n.i] = true; const q = nailStage(n, .4); sparkleAt(stage, q.x, q.y, 8); dingSnd(n.i + 1); brushSnd();
          if (shone.every(Boolean)) { coat.classList.add('off'); coat.classList.remove('glow'); celebrate(); }
        },
      });
      const wake = () => { if (step !== 5 || !coat.classList.contains('off') || shone.some(Boolean)) return; coat.classList.remove('off'); coat.classList.add('glow'); Act.hint(coat, stage, tips); };
      F.wake = wake;
      T.later(wake, 15000); // nothing is locked: the top coat wakes up on its own too
      F.layout = z => { const h = clamp(z.U * 1.3, 100, 150), w = h * .4; if (z.land) coat.home(z.side / 2 - w / 2, z.h * .5 - h / 2, w, h); else coat.home(12, z.h * .3, w, h); };
      relayout();
      T.later(() => { feel('💎', { think: true }); const it = [...drawer.car.querySelectorAll('.item')][1]; if (it) Act.hint(it, stage, tips); }, 300);
    }
    function celebrate() {
      const hs = handSvg(); hs.classList.remove('bt-wave'); void hs.getBoundingClientRect(); hs.classList.add('bt-wave');
      dots.set(STEPS.length); Sfx.sparkle(); giggleSnd();
      const r = stRect();
      for (let i = 0; i < 6; i++) T.later(() => TT.sparkle(r.left + rnd(.15, .85) * r.width, r.top + rnd(.1, .7) * r.height, 12), i * 140);
      feel('😍💅', { ms: 2600 });
      T.later(() => { if (step === 5) dots.set(5); }, 2800);
    }

    // tickle the hand: it wiggles and she giggles
    stage.addEventListener('click', e => {
      if (!F || !e.target.closest('.hand-svg') || stage.querySelector('.tool.held')) return;
      if (step === 5) return; // decorating: taps are for the drawer
      const hs = handSvg(); hs.classList.remove('bt-wiggle'); void hs.getBoundingClientRect(); hs.classList.add('bt-wiggle');
      Sfx.init(); giggleSnd(); feel('🤭');
    });
    // rubbing the stage (used by the soak)
    let rub = null;
    stage.addEventListener('pointerdown', e => {
      if (!F || !F.onRub || e.target.closest('.tool, .bt-btn, .bt-panel')) return;
      rub = e.pointerId; try { stage.setPointerCapture(e.pointerId); } catch (_) { }
      const r = stRect(); F.onRub({ x: e.clientX - r.left, y: e.clientY - r.top }, true);
    });
    stage.addEventListener('pointermove', e => { if (rub !== e.pointerId || !F || !F.onRub) return; const r = stRect(); F.onRub({ x: e.clientX - r.left, y: e.clientY - r.top }); });
    ['pointerup', 'pointercancel'].forEach(ev => stage.addEventListener(ev, e => { if (rub !== e.pointerId) return; rub = null; if (F && F.onRubEnd) F.onRubEnd(); }));
    window.addEventListener('resize', () => { if (F && sec.classList.contains('active')) requestAnimationFrame(() => { drawOv(); relayout(); }); });

    A.SCENES.nails = Object.assign({}, orig, {
      enter(from) {
        F = fresh(); step = -1;
        sec.classList.add('bt-on', 'bt-nodrawer');
        orig.enter && orig.enter(from);
        document.getElementById('toast').classList.remove('show');
        toStep(0);
      },
      leave() {
        clearStep(); F = null; step = -1;
        sec.classList.remove('bt-on', 'bt-nodrawer', 'bt-deco', 'bt-dip');
        orig.leave && orig.leave();
      },
      render() { orig.render(); if (F) { drawOv(); if (step === 5 && F.wake) T.later(F.wake, 1500); } },
    });
    // art and gems are carried onto the nails
    dragOnlyDrawer(drawer, () => !!F && step === 5, tips, stage);
  })();

  /* =====================================================================
     MAKEUP TABLE: cleanse -> moisturise -> brush makeup on -> mirror pose
     ===================================================================== */
  (function makeup() {
    const orig = A.SCENES.makeup; if (!orig) return;
    const sec = document.getElementById('s-makeup'), stage = sec.querySelector('.stage');
    const drawer = orig.drawer;
    const face = () => stage.querySelector('.face-svg');
    const STEPS = ['🧼', '🧴', '💄', '🪞'];
    const T = timers();
    const dots = dotsIn(sec, STEPS, i => toStep(i));
    const M = () => S().makeup;
    let F = null, step = -1;
    const DIRT = [[106, 184], [194, 181], [150, 198], [150, 108], [137, 169]];
    const DABS = [[150, 106], [110, 173], [190, 173], [150, 196]];
    const FOAM = [[150, 104], [112, 172], [188, 172], [150, 197], [150, 158]];
    const ZONES = { shadow: [[127, 139, 19, 15], [173, 139, 19, 15]], blush: [[112, 171, 19, 14], [188, 171, 19, 14]], lips: [[150, 184, 19, 12]] };

    const fresh = () => {
      const spots = DIRT.slice().sort(() => Math.random() - .5).slice(0, 3);
      return {
        expr: null, look: 0, dirt: spots.map(([x, y]) => ({ x, y, k: 0, seed: Math.random() })),
        foam: [], regions: [], old: {}, stickerRub: 0,
        dabs: [], glowUntil: 0, part: null, applied: 0, onRub: null, onRubEnd: null, layout: null,
      };
    };

    /* ---------- drawing on top of her face ---------- */
    function drawOv() {
      const sv = face(); if (!sv || !F) return;
      sv.querySelectorAll('.bt-ov, .bt-under').forEach(e => e.remove());
      const m = M();
      // old makeup fading while it is wiped away
      const o = F.old, fade = (sel, k, base) => sv.querySelectorAll(sel).forEach(e => e.setAttribute('opacity', (base * (1 - k)).toFixed(2)));
      if (o.shadowL) fade('ellipse[cx="127"][cy="142"][rx="15.5"]', o.shadowL, .85);
      if (o.shadowR) fade('ellipse[cx="173"][cy="142"][rx="15.5"]', o.shadowR, .85);
      if (o.blushL && m.blush) sv.querySelectorAll('ellipse[cx="112"][cy="170"][rx="11"]').forEach(e => e.setAttribute('opacity', (.6 - .5 * o.blushL).toFixed(2)));
      if (o.blushR && m.blush) sv.querySelectorAll('ellipse[cx="188"][cy="170"][rx="11"]').forEach(e => e.setAttribute('opacity', (.6 - .5 * o.blushR).toFixed(2)));
      if (o.lips) { fade('path[d^="M136,179 Q143,174"]', o.lips, 1); fade('path[d^="M138,180 Q150,184"]', o.lips, 1); fade('ellipse[cx="155"][cy="186"]', o.lips, .6); }
      // makeup going on (under the eyes so it never covers them)
      const P = F.part;
      let under = '';
      if (P && P.kind === 'shadow') under += ZONES.shadow.map(([x], k) => `<ellipse cx="${x}" cy="142" rx="15.5" ry="13.5" fill="${TT.base(P.c)}" opacity="${(.85 * P.k[k]).toFixed(2)}"/>`).join('');
      if (P && P.kind === 'blush') under += ZONES.blush.map(([x], k) => `<ellipse cx="${x}" cy="170" rx="11" ry="6.5" fill="${TT.base(P.c)}" opacity="${(.6 * P.k[k]).toFixed(2)}"/>`).join('');
      const eye = sv.querySelector('ellipse[cx="127"][cy="148"][rx="11.5"]');
      if (under && eye) eye.insertAdjacentHTML('beforebegin', `<g class="bt-under">${under}</g>`);
      let s = '<g class="bt-ov" pointer-events="none">';
      if (P && P.kind === 'lips' && !F.expr) {
        const lc = TT.base(P.c), lo = TT.isG(P.c) ? '#a0306a' : TT.shade(P.c, -0.3);
        s += `<g opacity="${P.k[0].toFixed(2)}"><path d="M136,179 Q143,174 150,177 Q157,174 164,179 Q158,192 150,192 Q142,192 136,179Z" fill="${lc}" stroke="${lo}" stroke-width="1.6"/><path d="M138,180 Q150,184 162,180" stroke="${lo}" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`;
      }
      if (o.lips && m.lips && !F.expr) s += `<path d="M139,179 Q150,190 161,179" stroke="#c0566e" stroke-width="2.8" fill="none" stroke-linecap="round" opacity="${o.lips.toFixed(2)}"/>`;
      // dirt smudges
      F.dirt.forEach(d => {
        if (d.k >= 1) return; const r = H.rnd(Math.floor(d.seed * 999) + 3);
        let b = ''; for (let k = 0; k < 5; k++) b += `<ellipse cx="${(d.x + (r() - .5) * 12).toFixed(1)}" cy="${(d.y + (r() - .5) * 8).toFixed(1)}" rx="${(3 + r() * 4).toFixed(1)}" ry="${(2.4 + r() * 3).toFixed(1)}" fill="#9a7658" opacity=".45"/>`;
        b += `<circle cx="${d.x + 5}" cy="${d.y - 3}" r="1.2" fill="#7a5a40" opacity=".6"/><circle cx="${d.x - 4}" cy="${d.y + 3}" r="1" fill="#7a5a40" opacity=".6"/>`;
        s += `<g opacity="${(1 - d.k).toFixed(2)}">${b}</g>`;
      });
      // cleansing foam
      F.foam.forEach(f => {
        if (f.k >= 1 || !f.on) return;
        const r = H.rnd(f.seed); let b = '';
        for (let k = 0; k < 7; k++) b += `<circle cx="${(f.x + (r() - .5) * 16).toFixed(1)}" cy="${(f.y + (r() - .5) * 10).toFixed(1)}" r="${(3 + r() * 4).toFixed(1)}" fill="#fff" stroke="#cfeaff" stroke-width=".8"/>`;
        s += `<g opacity="${(1 - f.k).toFixed(2)}">${b}</g>`;
      });
      // moisturiser dabs, spreading thin as they are rubbed in
      F.dabs.forEach(d => {
        if (!d.on || d.k >= 1) return; const sc = 1 + d.k * .9;
        s += `<g transform="translate(${d.x} ${d.y}) scale(${sc.toFixed(2)})" opacity="${(1 - d.k * .9).toFixed(2)}"><path d="M-7,1 C-8,-5 -2,-8 1,-6 C5,-9 9,-4 7,0 C9,5 3,8 0,6 C-4,8 -8,5 -7,1Z" fill="#fffdf8" stroke="#eadfd4" stroke-width="1"/><path d="M-3,-3 Q0,-5 3,-3" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`;
      });
      // soft glow after moisturising
      if (F.glowUntil > performance.now()) s += `<g class="glow">${[[112, 166, 13], [188, 166, 13], [150, 108, 16], [150, 160, 6]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" fill="${TT.radial('btglow', '#ffffff', .9)}"/>`).join('')}${H.at(TT.SPARK, 122, 160, 4, '#fff')}${H.at(TT.SPARK, 182, 112, 3, '#fff')}${H.at(TT.SPARK, 198, 160, 3.5, '#fff')}</g>`;
      s += '</g>';
      sv.insertAdjacentHTML('beforeend', s);
      sv.querySelectorAll('.pupil').forEach(p => F.look ? p.setAttribute('transform', `translate(0 ${F.look})`) : p.removeAttribute('transform'));
    }
    function setExpr(e) { if (!F || F.expr === e) return; F.expr = e; A.renderAll(); }
    const toFace = p => Act.stageToSvg(face(), p.x, p.y);
    const faceToStage = (x, y) => Act.svgToStage(face(), x, y);
    const onFace = q => ((q.x - 150) / 64) ** 2 + ((q.y - 140) / 68) ** 2 < 1;
    const pxScale = () => { const m = face() && face().getScreenCTM(); return m ? m.a : 2; };
    function feel(txt, opt = {}) { const p = faceToStage(196, 78); hop(stage.querySelector('.mini-me svg')); return say(stage, txt, p.x, p.y, opt); }
    function zone() {
      const w = stage.clientWidth, h = stage.clientHeight, land = w > h * 1.1;
      sec.classList.toggle('bt-land', land);
      const r = face().getBoundingClientRect(), fw = 196 * Math.min(r.width / 196, r.height / 204);
      const faceBot = faceToStage(150, 214).y;
      return { w, h, land, side: Math.max(60, (w - fw) / 2), faceBot, U: clamp(Math.min(w, h) / 6.4, 68, 112) };
    }

    /* ---------- steps ---------- */
    function clearStep() {
      T.clear(); Act.unhint();
      stage.querySelectorAll('.bt-x, .bt-dust').forEach(e => e.remove());
      sec.classList.remove('bt-blink');
      if (F) { F.onRub = null; F.onRubEnd = null; F.layout = null; F.look = 0; F.part = null; F.expr = null; }
    }
    function toStep(i) {
      if (!F) return;
      clearStep(); step = i; dots.set(i);
      sec.classList.toggle('bt-nodrawer', i !== 2);
      if (i >= 1) { F.dirt.forEach(d => { d.k = 1; }); F.foam = []; F.old = {}; } // jumped ahead: start from a fresh face
      if (i >= 2) F.dabs = [];
      A.renderAll();
      requestAnimationFrame(() => { if (step !== i || !F) return; [stCleanse, stCream, stMakeup, stMirror][i](); });
    }
    const next = (ms = 1200) => { const s0 = step; T.later(() => { if (step === s0) toStep(s0 + 1); }, ms); };
    function relayout() { if (F && F.layout) F.layout(zone()); }

    // 1. wash off dirt and old makeup
    function stCleanse() {
      const m = M();
      F.regions = F.dirt.filter(d => d.k < 1).map(d => ({ x: d.x, y: d.y, r: 13, obj: d }));
      F.old = {};
      if (m.shadow) ZONES.shadow.forEach(([x, y], k) => F.regions.push({ x, y, r: 17, old: k ? 'shadowR' : 'shadowL' }));
      if (m.blush) ZONES.blush.forEach(([x, y], k) => F.regions.push({ x, y, r: 16, old: k ? 'blushR' : 'blushL' }));
      if (m.lips) F.regions.push({ x: 150, y: 184, r: 15, old: 'lips' });
      F.regions.forEach(r => { r.k = 0; });
      F.foam = FOAM.map(([x, y], k) => ({ x, y, k: 0, on: false, seed: k * 13 + 5 }));
      drawOv();
      const scr = Act.scrubber();
      // carry the foam pump to her face: every press squirts a puff of foam where it is
      let pumpN = 0, pumpT = 0;
      const squirt = q => {
        const f = F.foam.filter(f => !f.on).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; if (!f) return;
        f.on = true; F.regions.push({ x: f.x, y: f.y, r: 14, obj: f, k: 0 }); bubbleSnd(); drawOv();
        pump.classList.remove('press'); void pump.offsetWidth; pump.classList.add('press'); Sfx.tone(420, .12, 'sine', .08, 0, .6); T.later(() => pump.classList.remove('press'), 160);
        const p = faceToStage(f.x, f.y); for (let j = 0; j < 3; j++) TT.floaty(stage, '🫧', p.x + rnd(-14, 14), p.y, 'up', 1200);
        if (F.foam.every(f => f.on)) {
          pump.classList.add('off'); pump.classList.remove('glow'); pad.classList.remove('off'); pad.classList.add('glow');
          T.later(() => Act.hint(pad, stage, () => faceToStage(150, 168)), 500);
        }
      };
      const pump = tool(stage, {
        cls: 'bt-pump', html: ART.pump(), x: 0, y: 0, w: 60, h: 112, grab: [.5, .35],
        move(p) {
          const q = toFace({ x: p.x + pump.offsetWidth * .4, y: p.y - pump.offsetHeight * .2 }); if (!onFace(q)) return;
          if (performance.now() - pumpT > 260) { pumpT = performance.now(); pumpN++; squirt(q); }
        },
        up(p) { const q = toFace(p); if (onFace(q) && !F.foam.every(f => f.on)) { for (let k = 0; k < 5; k++) T.later(() => squirt(q), k * 200); } return false; },
      });
      const pad = tool(stage, {
        cls: 'bt-pad off', html: ART.pad(), x: 0, y: 0, w: 92, grab: [.5, .5],
        move(p, d) {
          const q = toFace(p);
          if (!onFace(q)) { if (F.expr) setExpr(null); return; }
          const f0 = scr.flips, len = scr.feed(d.dx, d.dy);
          if (scr.flips > f0) swishSnd();
          if (!M().lips && !M().shadow) setExpr('happy');
          const k = len / (190 * pxScale() / 2) * (scr.flips > 0 ? 1 : .45);
          F.regions.forEach(r => {
            if (r.k >= 1 || Math.hypot(q.x - r.x, q.y - r.y) > r.r + 9) return;
            r.k = clamp(r.k + k);
            if (r.obj) r.obj.k = r.k; if (r.old) F.old[r.old] = r.k;
            if (r.k >= 1) { const sp = faceToStage(r.x, r.y); sparkleAt(stage, sp.x, sp.y, 5); dingSnd(Math.floor(rnd(0, 5))); }
          });
          if (M().sticker && (F.stickerRub += len) > 140) {
            M().sticker = null; A.save(); Sfx.poof(); const sp = faceToStage(150, 160); TT.floaty(stage, '⭐', sp.x, sp.y, 'crumb', 900);
            A.renderAll();
          }
          const st = pad.querySelector('.stain'); st.setAttribute('fill', '#c8b49a'); st.setAttribute('opacity', Math.min(.45, +st.getAttribute('opacity') + .004).toFixed(3));
          if (Math.random() < .12) TT.floaty(stage, '🫧', p.x, p.y, 'foam', 900);
          drawOv();
          if (F.regions.every(r => r.k >= 1)) cleanDone();
        },
        up() { setExpr(null); return false; },
      });
      let finished = false;
      function cleanDone() {
        if (finished) return; finished = true;
        const mm = M(); if (F.old.shadowL || F.old.shadowR) mm.shadow = null; if (F.old.blushL || F.old.blushR) mm.blush = null; if (F.old.lips) mm.lips = null;
        mm.sticker = null; F.old = {}; F.foam = []; A.save(); F.expr = null; TT.changed();
        pad.classList.add('off'); pump.classList.add('off');
        Sfx.sparkle(); const p = faceToStage(150, 140); sparkleAt(stage, p.x, p.y, 16); feel('😊✨');
        next(1500);
      }
      F.layout = z => {
        const w = z.U * 1.05, pw = w * .62, ph = pw * 150 / 80;
        if (z.land) { pad.home(z.side / 2 - w / 2, z.h * .45 - w / 2, w); pump.home(z.w - z.side / 2 - pw / 2, z.h * .45 - ph / 2, pw, ph); }
        else { const y = Math.min(z.h - w - 14, z.faceBot + 10); pad.home(z.w * .3 - w / 2, y, w); pump.home(z.w * .7 - pw / 2, Math.min(z.h - ph - 10, y - 10), pw, ph); }
      };
      relayout();
      T.later(() => { feel('🧼', { think: true }); Act.hint(pump, stage, () => faceToStage(150, 150)); }, 350);
    }

    // 2. moisturiser: dab it on, rub it in with your finger
    function stCream() {
      F.dabs = DABS.map(([x, y]) => ({ x, y, k: 0, on: false }));
      drawOv();
      const fing = div(stage, 'bt-fing'), spot = div(stage, 'bt-spot');
      let done = false, dabbed = false;
      // carry the open jar to her face and touch each spot: a dab of cream lands there
      const nextDab = () => F.dabs.find(d => !d.on);
      const dabAt = d => faceToStage(d.x, d.y);
      const jar = tool(stage, {
        cls: 'bt-jar', html: ART.jar(), x: 0, y: 0, w: 110, h: 103, grab: [.5, .45],
        down() { jar.classList.add('open'); Sfx.tone(600, .1, 'sine', .06, 0, 1.4); },
        move(p) {
          const q = toFace({ x: p.x, y: p.y - jar.offsetHeight * .1 });
          F.dabs.forEach(d => {
            if (d.on || Math.hypot(q.x - d.x, q.y - d.y) > 26) return;
            d.on = true; dabSnd(); drawOv(); const sp = dabAt(d); TT.floaty(stage, '✨', sp.x, sp.y - 10, 'pop', 600); setExpr('happy');
            jar.classList.remove('bt-squash'); void jar.offsetWidth; jar.classList.add('bt-squash');
          });
          if (!dabbed && F.dabs.every(d => d.on)) {
            dabbed = true; jar.classList.add('off'); jar.classList.remove('glow');
            T.later(() => { setExpr(null); feel('👆💫', { think: true }); rubHint(); }, 400);
          }
        },
        up() { if (!dabbed) { jar.classList.remove('open'); setExpr(null); const d = nextDab(); if (d) T.later(() => Act.hint(jar, stage, () => dabAt(nextDab() || d)), 900); } return false; },
      });
      // then rub it in with a finger: the hand shows the rubbing
      const rubHint = () => {
        const left = F.dabs.filter(d => d.k < 1); if (!left.length || done) return;
        const d = left[0], o = dabAt(d); spot.style.left = o.x + 'px'; spot.style.top = o.y + 'px';
        Act.hint(spot, stage, () => { const a = dabAt(d); return { x: a.x + 46, y: a.y + 20 }; });
      };
      let last = null, rubLen = 0;
      F.onRub = (p, first) => {
        if (!dabbed) return;
        fing.style.left = p.x + 'px'; fing.style.top = p.y + 'px'; fing.classList.add('on');
        if (first || !last) { last = p; Act.unhint(); return; }
        const len = Math.hypot(p.x - last.x, p.y - last.y); last = p;
        const q = toFace(p); let hit = false;
        F.dabs.forEach(d => {
          if (!d.on || d.k >= 1 || Math.hypot(q.x - d.x, q.y - d.y) > 17 + d.k * 8) return;
          hit = true; d.k = clamp(d.k + len / (110 * pxScale() / 2));
          if (d.k >= 1) { const sp = faceToStage(d.x, d.y); sparkleAt(stage, sp.x, sp.y, 6); dingSnd(Math.floor(rnd(0, 4))); }
        });
        if (hit) { setExpr('happy'); if ((rubLen += len) > 40) { rubLen = 0; swishSnd(); } drawOv(); }
        if (!done && F.dabs.every(d => d.on && d.k >= 1)) {
          done = true; F.glowUntil = performance.now() + 3200; setExpr(null); drawOv();
          Sfx.sparkle(); const sp = faceToStage(150, 140); sparkleAt(stage, sp.x, sp.y, 18); feel('🥰✨');
          spot.remove(); T.later(() => drawOv(), 3300); next(2000);
        }
      };
      F.onRubEnd = () => { last = null; fing.classList.remove('on'); if (!done) { setExpr(null); if (dabbed) T.later(() => { if (!fing.classList.contains('on')) rubHint(); }, 2500); } };
      F.layout = z => {
        const w = z.U * 1.25, h = w * 112 / 120;
        if (z.land) jar.home(z.side / 2 - w / 2, z.h * .5 - h / 2, w, h);
        else jar.home(z.w / 2 - w / 2, Math.min(z.h - h - 12, z.faceBot + 16), w, h);
      };
      relayout();
      T.later(() => { feel('🧴', { think: true }); Act.hint(jar, stage, () => dabAt(nextDab() || F.dabs[0])); }, 350);
    }

    // 3. makeup goes on with brushes, not taps
    const brushArt = { shadow: ART.shadowBrush, blush: ART.blushBrush, lips: ART.lipstick };
    const brushSize = { shadow: [50, 170, .06], blush: [80, 176, .1], lips: [50, 150, .08] };
    let mirrorBtn = null;
    function stMakeup() {
      // drawer tabs: brush tabs first
      let first = drawer.tabs.findIndex(t => /shadow/i.test(t.label || '') || t.icon === '👁️');
      drawer.show(first < 0 ? 0 : first);
      // the hand mirror: carry it to her face to finish
      mirrorBtn = tool(stage, {
        cls: 'bt-hmirror' + (F.applied ? '' : ' off'), noGlow: !F.applied, html: ART.mirror(), x: 0, y: 0, w: 70, h: 105, grab: [.5, .35],
        up(p) { if (onFace(toFace(p))) { Sfx.sparkle(); toStep(3); return true; } return false; },
      });
      T.later(() => wakeMirror(false), 15000); // nothing is locked: it wakes up on its own too
      F.layout = z => {
        if (z.land) mirrorBtn.home(z.side / 2 - 35, z.h * .5 - 52, 70, 105); else mirrorBtn.home(8, z.h * .34, 62, 93);
        const b = stage.querySelector('.bt-mbrush');
        if (b) {
          const [bw, bh] = brushSize[b.dataset.kind], k = clamp(z.h / 560, .75, 1.25), w = bw * k, h = bh * k;
          if (z.land) b.home(z.w - z.side / 2 - w / 2, z.h * .5 - h / 2, w, h);
          else b.home(z.w - w - 8, Math.max(60, z.h * .5 - h / 2), w, h);
        }
      };
      relayout();
      T.later(() => { feel('💄', { think: true }); const it = drawer.car.children[1]; if (it) Act.hint(it, stage, () => faceToStage(150, 160)); }, 350);
    }
    function wakeMirror(hint) {
      if (!F || step !== 2 || !mirrorBtn || !mirrorBtn.isConnected) return;
      const was = mirrorBtn.classList.contains('off');
      mirrorBtn.classList.remove('off'); mirrorBtn.classList.add('glow');
      if ((hint || was) && !stage.querySelector('.bt-mbrush:not(.done)')) Act.hint(mirrorBtn, stage, () => faceToStage(150, 150));
    }
    function pickBrush(kind, c) {
      stage.querySelectorAll('.bt-mbrush').forEach(e => e.remove());
      F.part = { kind, c, k: ZONES[kind].map(() => 0) }; drawOv();
      const scr = Act.scrubber();
      const [, , gy] = brushSize[kind];
      const b = tool(stage, {
        cls: 'bt-mbrush', html: brushArt[kind](c), x: 0, y: 0, w: 50, h: 150, grab: [.5, gy],
        move(p, d) {
          const P = F.part; if (!P || P.kind !== kind || P.c !== c) return;
          const q = toFace(p); const f0 = scr.flips, len = scr.feed(d.dx, d.dy);
          let hit = false;
          ZONES[kind].forEach(([x, y, rx, ry], k) => {
            if (((q.x - x) / (rx + 4)) ** 2 + ((q.y - y) / (ry + 4)) ** 2 > 1) return;
            hit = true; P.k[k] = clamp(P.k[k] + len / (150 * pxScale() / 2) * (scr.flips > 0 ? 1 : .5));
          });
          const look = kind === 'shadow' && hit ? -3.5 : 0;
          if (look !== F.look) F.look = look;
          if (!hit) { drawOv(); return; }
          if (scr.flips > f0) brushSnd(); once('mk', 140, brushSnd);
          if (Math.random() < .15) { const col = TT.isG(c) ? '#fff' : c; dust(stage, p.x, p.y, col); }
          drawOv();
          if (P.k.every(v => v >= 1)) {
            M()[kind] = c; F.part = null; F.look = 0; F.applied++;
            TT.changed(); Sfx.sparkle();
            const [x, y] = ZONES[kind][0]; const sp = faceToStage(kind === 'lips' ? x : 150, y); sparkleAt(stage, sp.x, sp.y, 14);
            feel(kind === 'lips' ? '😘💋' : kind === 'blush' ? '☺️💗' : '😍✨');
            b.classList.add('done'); b.classList.remove('glow');
            T.later(() => wakeMirror(true), 1200);
          }
        },
        up() { if (F.look) { F.look = 0; drawOv(); } return false; },
      });
      b.dataset.kind = kind;
      relayout();
      Act.hint(b, stage, () => kind === 'lips' ? faceToStage(150, 185) : kind === 'blush' ? faceToStage(112, 170) : faceToStage(127, 140));
      feel(kind === 'lips' ? '💋' : kind === 'blush' ? '😊' : '👁️', { think: true, ms: 1200 });
    }
    // the drawer: brush colours hand you a brush instead of applying straight away
    const origApply = drawer.apply;
    drawer.apply = function (k, drop, el) {
      if (F && step === 2) {
        const it = this.items[k]; if (!it) return false;
        const m = M(), keep = JSON.stringify(m), keepS = { eyes: S().eyes, skin: S().skin }, MARK = '\u0000';
        m.shadow = m.blush = m.lips = MARK;
        let kind = null, val = null;
        try { it.apply(drop); } catch (e) { }
        for (const key of ['shadow', 'blush', 'lips']) if (m[key] !== MARK) { kind = key; val = m[key]; }
        // a trial run only: put everything back as it was
        const kp = JSON.parse(keep); Object.keys(m).forEach(k => { if (!(k in kp)) delete m[k]; }); Object.assign(m, kp); Object.assign(S(), keepS);
        if (kind && val) { Sfx.pop(); pickBrush(kind, val); return true; }
        if (!drop && el) { Sfx.tap(); Act.hint(el, stage, () => faceToStage(150, 150)); return false; }
      }
      return origApply.call(this, k, drop, el);
    };

    // 4. show it off in the mirror
    function stMirror() {
      dots.set(3);
      sec.classList.add('bt-blink'); Sfx.tone(900, .06, 'sine', .05); Sfx.tone(900, .06, 'sine', .05, .45);
      T.later(() => { sec.classList.remove('bt-blink'); setExpr('wink'); Sfx.tone(1200, .1, 'sine', .06, 0, 1.3); }, 950);
      T.later(() => {
        setExpr('happy'); const f = face(); f.classList.remove('bt-pose'); void f.getBoundingClientRect(); f.classList.add('bt-pose');
        Sfx.sparkle(); giggleSnd(); feel('😍💄', { ms: 2600 });
        const r = stage.getBoundingClientRect();
        for (let i = 0; i < 7; i++) T.later(() => TT.sparkle(r.left + rnd(.15, .85) * r.width, r.top + rnd(.1, .75) * r.height, 12), i * 140);
        dots.set(4);
      }, 1700);
      T.later(() => setExpr('love'), 3300);
      T.later(() => { setExpr(null); face().classList.remove('bt-pose'); }, 4700);
    }

    // tap her face once she's done: she giggles
    stage.addEventListener('click', e => {
      if (!F || step !== 3 || !e.target.closest('.face-svg')) return;
      const f = face(); f.classList.remove('bt-giggle'); void f.getBoundingClientRect(); f.classList.add('bt-giggle');
      Sfx.init(); giggleSnd(); setExpr('giggle'); feel('🤭'); T.later(() => setExpr(null), 900);
    });
    // finger rubbing on her face (moisturiser)
    let rub = null;
    const sp = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    stage.addEventListener('pointerdown', e => {
      if (!F || !F.onRub || e.target.closest('.tool, .bt-btn, .bt-tap, .mini-me')) return;
      rub = e.pointerId; try { stage.setPointerCapture(e.pointerId); } catch (_) { }
      Sfx.init(); F.onRub(sp(e), true);
    });
    stage.addEventListener('pointermove', e => { if (rub !== e.pointerId || !F || !F.onRub) return; F.onRub(sp(e)); });
    ['pointerup', 'pointercancel'].forEach(ev => stage.addEventListener(ev, e => { if (rub !== e.pointerId) return; rub = null; if (F && F.onRubEnd) F.onRubEnd(); }));
    window.addEventListener('resize', () => { if (F && sec.classList.contains('active')) requestAnimationFrame(relayout); });

    A.SCENES.makeup = Object.assign({}, orig, {
      enter(from) {
        F = fresh(); step = -1;
        sec.classList.add('bt-on', 'bt-nodrawer');
        orig.enter && orig.enter(from);
        toStep(0);
      },
      leave() {
        clearStep(); F = null; step = -1; mirrorBtn = null;
        sec.classList.remove('bt-on', 'bt-nodrawer', 'bt-blink');
        orig.leave && orig.leave();
      },
      render() {
        orig.render();
        if (F && F.expr) { const f = face(); if (f) f.innerHTML = TT.renderCharacter(S(), { expr: F.expr }); }
        if (F) drawOv();
      },
    });
  })();
})(window.TT);
