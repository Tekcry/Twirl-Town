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
    // a tool that is fading away (its step is over) does nothing any more, even if it is still held
    const live = fn => fn && ((...a) => t.classList.contains('bt-dead') ? undefined : fn(...a));
    opt.down = live(o.down); opt.move = live(o.move); opt.up = live(o.up);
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
  // a drawer whose picks must be carried onto her: a plain tap only shows the way; "none" tiles are a tap.
  // Whatever lands blends in (a cross-fade of the picture), never a pop.
  function dragOnlyDrawer(drawer, when, target, stage, pic) {
    const apply0 = drawer.apply;
    drawer.apply = function (k, drop, el) {
      if (!when()) return apply0.call(this, k, drop, el);
      const it = this.items[k]; if (!it) return false;
      const none = it.thumb === TT.noneThumb;
      // a tap puts it on too (no carrying needed to pick a look); dropping on one spot still works
      if (none) Sfx.poof(); else Sfx.sparkle();
      const r = stage.getBoundingClientRect();
      TT.sparkle(drop ? drop.x : r.left + r.width / 2, drop ? drop.y - 25 : r.top + r.height * .4, none ? 6 : 12);
      xfade(pic(), () => { it.apply(drop); A.save(); A.renderAll(); this.refresh(it.rebuild); }, none ? 500 : 420);
      return true;
    };
  }
  // a drawer tucked away below the scene must never scroll the scene to show its tab
  function noScroll(sec, drawer) {
    const show0 = drawer.show;
    drawer.show = function (i) { const r = show0.call(this, i); sec.scrollTop = 0; sec.scrollLeft = 0; return r; };
    sec.addEventListener('scroll', () => { if (sec.scrollTop) sec.scrollTop = 0; });
  }
  /* A soft cross-fade: a copy of the picture as it was sits on top and fades away while the new one shows. */
  function xfade(svg, fn, ms = 450) {
    if (!svg || !svg.isConnected || !svg.getClientRects().length) { fn(); return; }
    const cl = svg.cloneNode(true);
    ['hop', 'morph', 'bt-wave', 'bt-wiggle', 'bt-pose', 'bt-giggle', 'bt-hop', 'nudge', 'nudge-svg', 'glow'].forEach(c => cl.classList.remove(c));
    cl.classList.add('bt-xf'); cl.removeAttribute('data-drop'); cl.setAttribute('aria-hidden', 'true');
    svg.after(cl);
    fn();
    cl.style.transition = `opacity ${ms}ms ease`; void cl.getBoundingClientRect(); cl.style.opacity = '0';
    setTimeout(() => cl.remove(), ms + 60);
  }
  // tools and panels leave by fading, not by vanishing
  function fadeAway(list) { list.forEach(e => { if (e.classList.contains('bt-dead')) return; e.classList.add('bt-dead'); setTimeout(() => e.remove(), 380); }); }
  // keep re-placing things for a moment while a drawer slides (the stage changes size)
  function settle(fn, ms = 560) { const t0 = performance.now(); const f = () => { fn(); if (performance.now() - t0 < ms) requestAnimationFrame(f); }; requestAnimationFrame(f); }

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
    pencil: c => `<svg viewBox="0 0 30 150"><rect x="5" y="37" width="20" height="96" rx="3" fill="#ff9fd0" stroke="#d0569a" stroke-width="2.2"/>
      <rect x="5" y="46" width="20" height="9" fill="${TT.base(c)}"/><path d="M10,62 L10,124" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      <rect x="5" y="128" width="20" height="17" rx="5" fill="#fff6fb" stroke="#c9a7d8" stroke-width="2"/>
      <path d="M10.2,17 L19.8,17 L25,38 L5,38Z" fill="#f6d7b0" stroke="#c99a6a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M15,1.5 L19.8,17.5 L10.2,17.5Z" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="1.2" stroke-linejoin="round"/></svg>`,
    wand: c => `<svg viewBox="0 0 30 150"><rect x="13.5" y="30" width="3" height="40" rx="1.5" fill="#9aa0b4"/>
      <ellipse cx="15" cy="18" rx="7.5" ry="15" fill="${TT.base(c)}" stroke="${ol(c)}" stroke-width="1.2"/>
      ${[6, 10, 14, 18, 22, 26, 30].map(y => `<path d="M${15 - 9 * Math.sin(Math.PI * (y - 2) / 30)},${y} L${15 + 9 * Math.sin(Math.PI * (y - 2) / 30)},${y - 1.5}" stroke="${TT.base(c)}" stroke-width="1.8" stroke-linecap="round"/>`).join('')}
      <rect x="6" y="66" width="18" height="80" rx="7" fill="#c9a7ff" stroke="#8f6fd0" stroke-width="2.5"/><path d="M11,74 L11,136" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>
      ${H.at(TT.HEART, 15, 108, 7, '#fff', 'none', 0, 'opacity=".85"')}</svg>`,
  };

  /* ================= CSS ================= */
  TT.css(`
.bt-on .title { display: none; }
.bt-steps i { cursor: pointer; position: relative; }
/* the drawer slides away and back instead of vanishing */
.bt-on .drawer { transition: margin .42s ease, opacity .32s ease; }
.bt-nodrawer .drawer { margin-bottom: calc(-1 * var(--bt-dh, 260px)); opacity: 0; pointer-events: none; }
.bt-x { touch-action: none; animation: btfadein .4s ease-out backwards; }
@keyframes btfadein { from { opacity: 0; } }
.bt-dead { opacity: 0 !important; pointer-events: none !important; transition: opacity .32s ease !important; }
.bt-xf { pointer-events: none !important; z-index: 2; }
.bt-x.tool { transition: opacity .35s ease, filter .35s ease; }
.bt-x.tool.back { transition: transform .28s ease, opacity .35s ease, filter .35s ease; }
.bt-tile { transition: border-color .25s ease, background-color .25s ease, box-shadow .25s ease; }
.bt-open > .bt-xf { position: absolute; left: 0; top: 0; }
/* makeup tools that come out of the drawer with a colour */
.bt-mtool { position: absolute; left: 0; top: 0; z-index: 12; pointer-events: none; will-change: transform; }
.bt-mtool .in { width: 100%; height: 100%; transform: rotate(-16deg); animation: btmin .22s ease-out; filter: drop-shadow(0 8px 8px rgba(90, 40, 110, .28)); }
.bt-mtool svg { width: 100%; height: 100%; overflow: visible; display: block; }
.bt-mtool.out .in { opacity: 0; transform: rotate(-16deg) scale(.7); transition: opacity .3s ease, transform .3s ease; }
@keyframes btmin { from { opacity: 0; transform: rotate(-16deg) scale(.6); } }
.lowfx .bt-mtool .in { filter: none; }
.bt-gw { animation: btgin .6s ease .5s backwards; } .bt-gw.quick { animation: btgin .3s ease; }
@keyframes btgin { from { opacity: 0; } }
.bt-seg { transition: opacity .15s ease; }
.bt-foamg { transition: opacity .3s ease; }
.bt-dab { transition: opacity .3s ease, transform .2s ease; }
.bt-glowg { opacity: 0; transition: opacity .6s ease; } .bt-glowg.on { opacity: 1; }
.bt-lfull, .bt-fin { transition: opacity .4s ease; }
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
.bt-land .bt-shapes { grid-template-columns: repeat(3, 62px); } .bt-land .bt-shapes .bt-tile { width: 62px; height: 62px; }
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
#s-nails .n-wet, #s-nails .n-pol { transition: opacity .3s ease; } #s-nails .n-rough { transition: opacity .2s ease; }
#s-nails .n-badge { transition: opacity .35s ease; } #s-nails .n-gloss { transition: opacity .25s ease; } #s-nails .n-shine { transition: opacity .45s ease; }
#s-nails .bt-top .fm { transition: opacity .45s ease; }
#s-nails .bt-ov .shine { animation: btshine 1.2s ease-in-out infinite alternate; }
@keyframes btshine { from { opacity: .35; } to { opacity: .95; } }
.bt-bowl.done { display: none; }
.bt-pbrush { position: absolute; left: 0; top: 0; z-index: 12; pointer-events: none; will-change: transform; }
.bt-pbrush .in { width: 100%; height: 100%; transform-origin: 50% 95%; animation: btpin .22s ease-out; filter: drop-shadow(0 8px 8px rgba(90, 40, 110, .28)); }
.bt-pbrush svg { width: 100%; height: 100%; overflow: visible; display: block; }
.bt-pbrush.out .in { opacity: 0; transform: scale(.7); transition: opacity .3s ease, transform .3s ease; }
@keyframes btpin { from { opacity: 0; transform: scale(.6); } }
.lowfx .bt-pbrush .in { filter: none; }
.bt-bottles .bt-tile { touch-action: pan-x; } .bt-land .bt-bottles .bt-tile { touch-action: pan-y; }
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
#s-makeup .face-svg { transition: transform .5s ease, left .42s ease, width .42s ease; }
/* a smaller drawer while making up, so her face gets the room (touch targets stay 56px+) */
#s-makeup.bt-on .drawer { --drawer-h: clamp(70px, 9vh, 82px); padding-top: 6px; border-radius: 24px 24px 0 0; }
#s-makeup.bt-on .tabs { gap: 6px; padding: 0 10px 4px; }
#s-makeup.bt-on .tab { height: 56px; min-width: 56px; border-radius: 16px; padding: 0 6px; }
#s-makeup.bt-on .tab span { font-size: 24px; }
#s-makeup.bt-on .carousel { gap: 8px; padding: 4px 12px; }
#s-makeup.bt-on .item { border-radius: 18px; border-width: 2.5px; }
#s-makeup.bt-on .item.on::after { width: 20px; height: 20px; font-size: 12px; top: -3px; right: -3px; }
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
    const drawer = orig.drawer; noScroll(sec, drawer);
    const handSvg = () => stage.querySelector('.hand-svg:not(.bt-xf)');
    // the fingertips, in stage px (where tools need to go)
    const tips = () => { const h = handSvg(); if (!h) return null; const st = stage.getBoundingClientRect(), r = h.getBoundingClientRect(); return { x: r.left - st.left + r.width * .52, y: r.top - st.top + r.height * .3 }; };
    const STEPS = ['🧽', '💅', '🫧', '🖌️', '💨', '✨'];
    const T = timers();
    const dots = dotsIn(sec, STEPS, i => toStep(i));
    const L = () => S().nails.list;
    let F = null, step = -1, NI = [];

    const fresh = () => ({
      clean: [0, 0, 0, 0, 0], had: [false, false, false, false, false], cs: [],
      file: [0, 0, 0, 0, 0], filed: [false, false, false, false, false], fs: [],
      cov: [0, 0, 0, 0, 0], covC: [null, null, null, null, null], wet: [false, false, false, false, false], dry: [0, 0, 0, 0, 0],
      wetOn: false, shone: null, E: null, color: null, paint: 1, painted: 0, onRub: null, layout: null,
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

    /* ---------- the overlay drawn on top of the nails ----------
       drawOv() builds it once (after the hand is redrawn); upd() only changes opacities / one clip edge while she works. */
    const covEdge = (bb, k) => {
      const top = bb.y, hh = bb.height, cx = bb.x + bb.width / 2, y = top + (hh + 4) * (1 - k);
      return `M${bb.x - 8},${(y + 3).toFixed(1)} Q${bb.x + bb.width * .25},${(y - 2).toFixed(1)} ${cx},${(y + 1.5).toFixed(1)} T${bb.x + bb.width + 8},${y.toFixed(1)} L${bb.x + bb.width + 8},${top + hh + 8} L${bb.x - 8},${top + hh + 8}Z`;
    };
    function drawOv() {
      const svg = handSvg(); if (!svg || !F) return;
      svg.querySelectorAll('.bt-ov').forEach(e => e.remove());
      NI = readNails();
      let s = `<g class="bt-ov" pointer-events="none"><defs><linearGradient id="btNgloss" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient></defs>`;
      NI.forEach(n => {
        const { i, tr, d, bb } = n; let g = '';
        const top = bb.y, hh = bb.height, cx = bb.x + bb.width / 2;
        // water from the soak: drops and a shine
        g += `<g class="n-wet" style="opacity:${F.wetOn ? 1 : 0}"><path d="${d}" fill="url(#btNgloss)" opacity=".7"/><ellipse cx="${cx + bb.width * .3}" cy="${top + hh + 12}" rx="3.4" ry="4.4" fill="#bfe9ff" stroke="#7fc6ee" stroke-width="1"/><ellipse cx="${cx - bb.width * .28}" cy="${top + hh + 26}" rx="2.6" ry="3.4" fill="#bfe9ff" stroke="#7fc6ee" stroke-width="1"/><circle cx="${cx + bb.width * .26}" cy="${top + hh + 10.5}" r="1.1" fill="#fff"/></g>`;
        // old polish being wiped away: bare nail shows through
        g += `<path class="n-clean" d="${d}" fill="#f8dcd6" stroke="#e0b0a8" stroke-width="1.6" style="opacity:0"/>`;
        // rough tip before filing: it smooths away as the file works
        g += `<clipPath id="btNtip${i}"><rect x="${bb.x - 10}" y="${top - 10}" width="${bb.width + 20}" height="${hh * .4 + 10}"/></clipPath><g class="n-rough" clip-path="url(#btNtip${i})" style="opacity:0"><path d="${d}" fill="none" stroke="#fffaf2" stroke-width="3.4" stroke-dasharray="2.2 2.2"/><path d="${d}" fill="none" stroke="#d9b8a8" stroke-width="1.2" stroke-dasharray="1.4 3" opacity=".8"/></g>`;
        // fresh polish rising from the cuticle up
        g += `<clipPath id="btNcov${i}"><path class="n-covp" d="${covEdge(bb, 0)}"/></clipPath><path class="n-pol" d="${d}" fill="#fff" stroke="#ccc" stroke-width="1.6" clip-path="url(#btNcov${i})" style="opacity:0"/>`;
        // wet polish: glossy shine until dried
        g += `<g class="n-gloss" style="opacity:0"><path d="${d}" fill="url(#btNgloss)" opacity=".55"/><path class="shine" d="M${cx + bb.width * .18},${top + hh * .22} L${cx + bb.width * .18},${top + hh * .7}" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
        // top coat: a sparkly gloss
        g += `<g class="n-shine" style="opacity:0"><path d="${d}" fill="url(#btNgloss)" opacity=".6"/>${H.at(TT.SPARK, cx - bb.width * .15, top + hh * .3, 3.2, '#fff')}${H.at(TT.SPARK, cx + bb.width * .2, top + hh * .62, 2.2, '#fff6b0')}</g>`;
        s += `<g transform="${tr}">${g}</g>`;
        // filed: a little check badge (kept upright)
        const c = nailPt(n, bb.x + bb.width + 3, top - 2);
        s += `<g transform="translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})"><g class="n-badge" style="opacity:0"><circle r="8" fill="#6cd47e" stroke="#fff" stroke-width="2"/><path d="M-3.6,0.2 L-1,3 L3.8,-2.8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>`;
      });
      s += '</g>';
      svg.insertAdjacentHTML('beforeend', s);
      const ov = svg.querySelector('.bt-ov'), all = c => [...ov.querySelectorAll(c)];
      const W = all('.n-wet'), C = all('.n-clean'), R = all('.n-rough'), CP = all('.n-covp'), PL = all('.n-pol'), G = all('.n-gloss'), SH = all('.n-shine'), B = all('.n-badge');
      F.E = NI.map((n, k) => ({ n, wet: W[k], clean: C[k], rough: R[k], covp: CP[k], pol: PL[k], gloss: G[k], shine: SH[k], badge: B[k], col: null }));
      upd();
    }
    function upd() {
      if (!F || !F.E) return;
      F.E.forEach(e => {
        const i = e.n.i;
        e.wet.style.opacity = F.wetOn ? '1' : '0';
        e.clean.style.opacity = F.had[i] ? F.clean[i].toFixed(2) : '0';
        e.rough.style.opacity = step === 1 && !F.filed[i] ? (1 - F.file[i] * .85).toFixed(2) : '0';
        e.badge.style.opacity = step === 1 && F.filed[i] ? '1' : '0';
        const c = F.covC[i];
        if (c && F.cov[i] > 0) {
          if (e.col !== c) { e.col = c; e.pol.setAttribute('fill', TT.base(c)); e.pol.setAttribute('stroke', ol(c)); }
          e.covp.setAttribute('d', covEdge(e.n.bb, F.cov[i])); e.pol.style.opacity = '1';
        } else e.pol.style.opacity = '0';
        e.gloss.style.opacity = F.wet[i] && F.dry[i] < 1 ? (1 - F.dry[i]).toFixed(2) : '0';
        e.shine.style.opacity = F.shone && F.shone[i] ? '1' : '0';
      });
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
      fadeAway(stage.querySelectorAll('.bt-x, .bt-layer'));
      stage.querySelectorAll('.bt-dust').forEach(e => e.remove());
      sec.classList.remove('bt-dip', 'bt-deco');
      drawer.tabsEl.querySelectorAll('.tab').forEach(b => b.classList.remove('bt-hide'));
      if (F) { F.onRub = null; F.onRubEnd = null; F.layout = null; }
    }
    function toStep(i) {
      if (!F) return;
      clearStep(); step = i; dots.set(i);
      sec.style.setProperty('--bt-dh', drawer.el.offsetHeight + 'px');
      const was = sec.classList.contains('bt-nodrawer');
      sec.classList.toggle('bt-nodrawer', i !== 5);
      requestAnimationFrame(() => { if (step !== i || !F) return; drawOv(); [stClean, stFile, stSoak, stPolish, stDry, stDeco][i](); if (was !== (i !== 5)) settle(() => { if (step === i) { drawOv(); relayout(); } }); });
    }
    const next = (ms = 1100) => { const s0 = step; T.later(() => { if (step === s0) toStep(s0 + 1); }, ms); };
    function relayout() { if (F && F.layout) F.layout(zone()); }

    // 3. soak in warm soapy water: washes the filing dust away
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
      let foam = ''; for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; foam += `<circle class="fm" cx="${(cx + Math.cos(a) * (rx - 18)).toFixed(1)}" cy="${(cy + Math.sin(a) * (ry - 18)).toFixed(1)}" r="${rnd(6, 11).toFixed(1)}" fill="#fff" opacity=".9" style="opacity:${k % 4 ? 0 : 1}"/>`; }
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
      // the more she swishes, the more foam froths up round the bowl (that is the progress)
      const fms = [...stage.querySelectorAll('.bt-top .fm')].filter((f, k) => k % 4).sort(() => Math.random() - .5);
      let shown = 0;
      F.onRub = (p, first) => {
        if (first || !sw.last) { sw.last = p; Act.unhint(); return; }
        const d = Math.hypot(p.x - sw.last.x, p.y - sw.last.y); sw.last = p; sw.len += d;
        const want = Math.round(clamp(sw.len / 650) * fms.length);
        while (shown < want) fms[shown++].style.opacity = '1';
        once('swish', 90, () => { bubbleSnd(); TT.floaty(stage, '🫧', p.x, p.y, 'up', 1400); });
        if (sw.len > 650 && performance.now() - sw.t0 > 1800) soaked();
      };
      F.onRubEnd = () => { sw.last = null; if (F && F.onRub) T.later(() => { if (F && F.onRub && !stage.querySelector('.tool.held')) Act.hint(spot, stage, swishTo); }, 2500); };
      let fin = false;
      const soaked = () => {
        if (fin) return; fin = true; Act.unhint(); spot.remove(); F.onRubEnd = null; F.layout = null;
        sec.classList.remove('bt-dip'); Sfx.whoosh();
        stage.querySelectorAll('.bt-layer').forEach(l => { l.classList.remove('in'); l.classList.add('out'); });
        F.onRub = null; F.wetOn = true; F.E && F.E.forEach(e => { e.wet.style.transition = 'opacity .4s ease'; }); upd();
        T.later(() => { if (!F) return; F.wetOn = false; F.E && F.E.forEach(e => { e.wet.style.transition = 'opacity 3.6s ease'; }); upd(); }, 900);
        NI.forEach(n => { const p = nailStage(n); sparkleAt(stage, p.x, p.y, 4); });
        Sfx.sparkle(); feel('✨💧');
        next(1500);
      };
    }

    // 1. old polish off with a cotton pad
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
          upd();
          if (F.clean[i] >= 1) {
            const n2 = L()[i]; n2.c = null; n2.art = null; n2.gem = null; F.had[i] = false; F.clean[i] = 0;
            xfade(handSvg(), () => commit()); const q = nailStage(NI[i]); sparkleAt(stage, q.x, q.y, 8); dingSnd(i);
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

    // 2. file each nail smooth, then choose a shape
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
          F.file[i] = scrubProg(s, 200 * scale(), .15, .16); upd();
          if (F.file[i] >= 1) {
            F.filed[i] = true; upd(); dingSnd(i); const q = nailStage(NI[i], .1); sparkleAt(stage, q.x, q.y, 8);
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
        Sfx.sparkle(); xfade(hs, () => { S().nails.shape = t.dataset.sh; commit(); }, 500);
        grid.querySelectorAll('.bt-tile').forEach(b => b.classList.toggle('on', b === t));
        NI.forEach(n => { const q = nailStage(n, .2); sparkleAt(stage, q.x, q.y, 3); });
        feel('😍');
        clearTimeout(goT); goT = T.later(() => toStep(2), 2000);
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

    // 4. polish: hold a bottle and drag; the brush comes out loaded with that colour and paints nail by nail
    function stPolish() {
      F.cov = [0, 0, 0, 0, 0]; F.covC = [null, null, null, null, null]; F.painted = 0;
      const panel = div(stage, 'bt-panel bt-bottles');
      panel.innerHTML = TT.POLISH.map((c, k) => `<div class="bt-tile" data-k="${k}" role="button" aria-label="polish">${ART.bottle(c)}</div>`).join('');
      let held = null, cur = null, lastTile = null;
      // the brush paints wherever its tip passes: polish rises from the cuticle on the nail under it
      const paint = (p, len) => {
        const n = nailUnder(p, 6); if (!n || !len) return;
        const i = n.i;
        if (L()[i].c === F.color && !F.covC[i]) return; // already this colour
        if (F.covC[i] !== F.color) { F.covC[i] = F.color; F.cov[i] = 0; }
        F.cov[i] = clamp(F.cov[i] + len / (150 * scale()));
        once('brush', 110, brushSnd);
        upd();
        if (F.cov[i] >= 1) {
          const nn = L()[i]; nn.c = F.color; nn.art = null; nn.gem = null;
          F.cov[i] = 0; F.covC[i] = null; F.wet[i] = true; F.dry[i] = 0; F.painted++;
          xfade(handSvg(), () => commit(), 300); dingSnd(i); const q = nailStage(NI[i]); sparkleAt(stage, q.x, q.y, 6);
          if (L().every((x, j) => F.wet[j] || (x.c && x.c === F.color))) { Sfx.sparkle(); feel('😍💅'); next(1500); }
          else if (F.painted === 1) feel('💖');
        }
      };
      const startBrush = (tile, e) => {
        const c = TT.POLISH[+tile.dataset.k]; F.color = c; lastTile = tile;
        panel.querySelectorAll('.bt-tile').forEach(b => b.classList.toggle('on', b === tile));
        tile.classList.add('bt-lift'); Act.unhint(); Sfx.pop();
        const k = clamp(zone().U / 80, .85, 1.3), w = 40 * k, h = 124 * k;
        const el = document.createElement('div'); el.className = 'bt-pbrush';
        el.style.width = w + 'px'; el.style.height = h + 'px';
        el.innerHTML = `<div class="in">${ART.brush(c)}</div>`;
        stage.appendChild(el);
        held = { el, tile, w, h, r: stage.getBoundingClientRect(), lift: 0, last: null }; // paints right under the finger (no lift)
        moveBrush(e);
      };
      const moveBrush = e => {
        const B = held; if (!B) return;
        const x = e.clientX - B.r.left, y = e.clientY - B.lift - B.r.top;
        B.el.style.transform = `translate3d(${(x - B.w * .5).toFixed(1)}px, ${(y - B.h * .955).toFixed(1)}px, 0)`;
        if (B.last) paint({ x, y }, Math.hypot(x - B.last.x, y - B.last.y));
        B.last = { x, y };
      };
      const endBrush = () => {
        const B = held; held = null; if (!B) return;
        B.el.classList.add('out'); setTimeout(() => B.el.remove(), 360);
        B.tile.classList.remove('bt-lift');
        const s0 = step; T.later(() => { if (step === s0 && !held && lastTile && lastTile.isConnected) Act.hint(lastTile, stage, tips); }, 2600);
      };
      // hold a bottle and drag it out of the row (a drag along the row scrolls it); a tap only shows how
      panel.addEventListener('pointerdown', e => {
        const t = e.target.closest('.bt-tile'); if (!t || e.button > 0 || cur) return;
        Sfx.init();
        const st = cur = { t, id: e.pointerId, x0: e.clientX, y0: e.clientY, mode: null, e };
        st.hold = setTimeout(() => { if (cur === st && !st.mode) { st.mode = 'brush'; try { panel.setPointerCapture(st.id); } catch (_) { } startBrush(t, st.e); } }, 230);
      });
      panel.addEventListener('pointermove', e => {
        const st = cur; if (!st || e.pointerId !== st.id) return;
        st.e = e;
        if (!st.mode) {
          const dx = Math.abs(e.clientX - st.x0), dy = Math.abs(e.clientY - st.y0), land = sec.classList.contains('bt-land');
          const across = land ? dx : dy, along = land ? dy : dx;
          if (across > 9 && across >= along) { st.mode = 'brush'; clearTimeout(st.hold); try { panel.setPointerCapture(st.id); } catch (_) { } startBrush(st.t, e); }
          else if (along > 9) { st.mode = 'scroll'; clearTimeout(st.hold); }
        } else if (st.mode === 'brush') { e.preventDefault(); moveBrush(e); }
      });
      const up = e => {
        const st = cur; if (!st || e.pointerId !== st.id) return;
        cur = null; clearTimeout(st.hold);
        if (st.mode === 'brush') endBrush();
        else if (!st.mode && e.type === 'pointerup') { Sfx.tap(); Act.hint(st.t, stage, tips); }
      };
      panel.addEventListener('pointerup', up); panel.addEventListener('pointercancel', up);
      F.layout = z => {
        if (z.land) place(panel, z.side / 2 - 108, 12, 216, z.h - 24);
        else place(panel, 8, z.h - 100, z.w - 16, 92);
      };
      relayout();
      T.later(() => { feel('🎨', { think: true }); Act.hint(panel.children[1], stage, tips); }, 350);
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
        if (ch) upd();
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
        cls: 'bt-coat off', noGlow: true, html: ART.topcoat(), x: 0, y: 0, w: 52, h: 130, grab: [.5, .93], direct: true, // brushes the nail right under the finger
        move(p) {
          const n = nailUnder(p, 8); if (!n || shone[n.i]) return;
          shone[n.i] = true; F.shone = shone; upd(); const q = nailStage(n, .4); sparkleAt(stage, q.x, q.y, 8); dingSnd(n.i + 1); brushSnd();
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
    dragOnlyDrawer(drawer, () => !!F && step === 5, tips, stage, handSvg);
  })();

  /* =====================================================================
     MAKEUP TABLE: cleanse -> moisturise -> makeup with real tools -> mirror pose
     ===================================================================== */
  (function makeup() {
    const orig = A.SCENES.makeup; if (!orig) return;
    const sec = document.getElementById('s-makeup'), stage = sec.querySelector('.stage');
    const drawer = orig.drawer; noScroll(sec, drawer);
    const face = () => stage.querySelector('.face-svg:not(.bt-xf)');
    const STEPS = ['🧼', '🧴', '💄', '🪞'];
    const T = timers();
    const dots = dotsIn(sec, STEPS, i => toStep(i));
    const M = () => S().makeup;
    let F = null, step = -1, partId = 0;
    const DIRT = [[106, 184], [194, 181], [150, 198], [150, 108], [137, 169]];
    const DABS = [[150, 106], [110, 173], [190, 173], [150, 196]];
    const FOAM = [[150, 104], [112, 172], [188, 172], [150, 197], [150, 158]];
    const ZONES = { shadow: [[127, 139, 19, 15], [173, 139, 19, 15]], blush: [[112, 171, 19, 14], [188, 171, 19, 14]], lips: [[150, 184, 19, 12]] };
    const LIPS_D = 'M136,179 Q143,174 150,177 Q157,174 164,179 Q158,192 150,192 Q142,192 136,179Z';
    const EYES = [[127, -1], [173, 1]];
    const NSEG = 8;
    // the lash line of each eye (same curve the character's liner uses)
    const lidPt = (x, t) => { const P = [[x - 13.5, 149], [x - 9.5, 136.5], [x + 9.5, 135], [x + 13.5, 147.5]], u = 1 - t; return [0, 1].map(j => u * u * u * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t * t * t * P[3][j]); };
    const linerKey = st => st === 'sparkle' ? '#ff4fa3' : st === 'rainbow' ? 'g:rainbow' : '#2b2330';
    const linerCol = st => TT.base(linerKey(st));
    const linerW = st => st === 'glam' ? 4.2 : 3.2;

    const fresh = () => {
      const spots = DIRT.slice().sort(() => Math.random() - .5).slice(0, 3);
      return {
        expr: null, look: 0, dirt: spots.map(([x, y]) => ({ x, y, k: 0, seed: Math.random() })),
        foam: [], regions: [], old: {}, stickerRub: 0, el: {},
        dabs: [], glow: false, part: null, applied: 0, onRub: null, onRubEnd: null, layout: null,
      };
    };

    /* ---------- drawing on top of her face ----------
       drawOv() builds the overlay once (after the face is redrawn); upd() only changes opacities while she works. */
    function drawOv() {
      const sv = face(); if (!sv || !F) return;
      sv.querySelectorAll('.bt-ov, .bt-under').forEach(e => { if (!e.classList.contains('bt-fo')) e.remove(); });
      const E = F.el = {};
      E.oldSh = [sv.querySelectorAll('ellipse[cx="127"][cy="142"][rx="15.5"]'), sv.querySelectorAll('ellipse[cx="173"][cy="142"][rx="15.5"]')];
      E.oldBl = [sv.querySelectorAll('ellipse[cx="112"][cy="170"][rx="11"]'), sv.querySelectorAll('ellipse[cx="188"][cy="170"][rx="11"]')];
      E.oldLips = [...sv.querySelectorAll('path[d^="M136,179 Q143,174"], path[d^="M138,180 Q150,184"]')];
      E.oldShine = [...sv.querySelectorAll('ellipse[cx="155"][cy="186"]')];
      let under = '', s = '<g class="bt-ov" pointer-events="none">';
      if (step === 0) {
        if (M().lips && !F.expr) s += `<path class="bt-smile" d="M139,179 Q150,190 161,179" stroke="#c0566e" stroke-width="2.8" fill="none" stroke-linecap="round" style="opacity:0"/>`;
        F.dirt.forEach(d => {
          const r = H.rnd(Math.floor(d.seed * 999) + 3);
          let b = ''; for (let k = 0; k < 5; k++) b += `<ellipse cx="${(d.x + (r() - .5) * 12).toFixed(1)}" cy="${(d.y + (r() - .5) * 8).toFixed(1)}" rx="${(3 + r() * 4).toFixed(1)}" ry="${(2.4 + r() * 3).toFixed(1)}" fill="#9a7658" opacity=".45"/>`;
          b += `<circle cx="${d.x + 5}" cy="${d.y - 3}" r="1.2" fill="#7a5a40" opacity=".6"/><circle cx="${d.x - 4}" cy="${d.y + 3}" r="1" fill="#7a5a40" opacity=".6"/>`;
          s += `<g class="bt-dirt">${b}</g>`;
        });
        F.foam.forEach(f => {
          const r = H.rnd(f.seed); let b = '';
          for (let k = 0; k < 7; k++) b += `<circle cx="${(f.x + (r() - .5) * 16).toFixed(1)}" cy="${(f.y + (r() - .5) * 10).toFixed(1)}" r="${(3 + r() * 4).toFixed(1)}" fill="#fff" stroke="#cfeaff" stroke-width=".8"/>`;
          s += `<g class="bt-foamg" style="opacity:${f.on ? 1 - f.k : 0}">${b}</g>`;
        });
      }
      if (step === 1) {
        F.dabs.forEach(d => { s += `<g transform="translate(${d.x} ${d.y})"><g class="bt-dab" style="opacity:${d.on ? 1 : 0}"><path d="M-7,1 C-8,-5 -2,-8 1,-6 C5,-9 9,-4 7,0 C9,5 3,8 0,6 C-4,8 -8,5 -7,1Z" fill="#fffdf8" stroke="#eadfd4" stroke-width="1"/><path d="M-3,-3 Q0,-5 3,-3" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g></g>`; });
        s += `<g class="bt-glowg${F.glow ? ' on' : ''}"><g class="glow">${[[112, 166, 13], [188, 166, 13], [150, 108, 16], [150, 160, 6]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" fill="${TT.radial('btglow', '#ffffff', .9)}"/>`).join('')}${H.at(TT.SPARK, 122, 160, 4, '#fff')}${H.at(TT.SPARK, 182, 112, 3, '#fff')}${H.at(TT.SPARK, 198, 160, 3.5, '#fff')}</g></g>`;
      }
      const P = step === 2 && F.part;
      if (P) { const m = partMarkup(P); under += m.under; s += m.top; }
      s += '</g>';
      const anchor = sv.querySelector('g[clip-path="url(#eyeclip127)"]');
      if (under && anchor) anchor.insertAdjacentHTML('beforebegin', `<g class="bt-under" pointer-events="none">${under}</g>`);
      sv.insertAdjacentHTML('beforeend', s);
      const ov = sv.querySelector('.bt-ov:not(.bt-fo)'), un = sv.querySelector('.bt-under:not(.bt-fo)');
      E.ov = ov; E.un = un;
      E.dirt = [...ov.querySelectorAll('.bt-dirt')]; E.foam = [...ov.querySelectorAll('.bt-foamg')];
      E.dabs = [...ov.querySelectorAll('.bt-dab')]; E.glow = ov.querySelector('.bt-glowg'); E.smile = ov.querySelector('.bt-smile');
      if (P) {
        const q = sel => [...sv.querySelectorAll(`.bt-ov:not(.bt-fo) ${sel}, .bt-under:not(.bt-fo) ${sel}`)];
        E.pk = q('.bt-pk'); E.pg = q('.bt-pg'); E.seg = q('.bt-seg'); E.fin = q('.bt-fin'); E.clip = sv.querySelector('#btLipC' + P.id); E.full = q('.bt-lfull')[0];
      }
      upd();
      sv.querySelectorAll('.pupil').forEach(p => F.look ? p.setAttribute('transform', `translate(0 ${F.look})`) : p.removeAttribute('transform'));
    }
    function upd() {
      const E = F && F.el; if (!E || !E.ov) return;
      if (step === 0) {
        const o = F.old, m = M(), op = (list, v) => list.forEach(e => { e.style.opacity = v; });
        E.oldSh.forEach((l, k) => { const v = o[k ? 'shadowR' : 'shadowL']; if (v) op(l, (.85 * (1 - v)).toFixed(2)); });
        if (m.blush) E.oldBl.forEach((l, k) => { const v = o[k ? 'blushR' : 'blushL']; if (v) op(l, (.6 - .5 * v).toFixed(2)); });
        if (o.lips) { op(E.oldLips, (1 - o.lips).toFixed(2)); op(E.oldShine, (.6 * (1 - o.lips)).toFixed(2)); if (E.smile) E.smile.style.opacity = o.lips.toFixed(2); }
        E.dirt.forEach((g, i) => { g.style.opacity = Math.max(0, 1 - F.dirt[i].k).toFixed(2); });
        E.foam.forEach((g, i) => { const f = F.foam[i]; g.style.opacity = f && f.on ? Math.max(0, 1 - f.k).toFixed(2) : '0'; });
      }
      if (step === 1) {
        E.dabs.forEach((g, i) => { const d = F.dabs[i]; if (!d || !d.on) return; g.style.opacity = (1 - d.k * .9).toFixed(2); g.style.transform = `scale(${(1 + d.k * .9).toFixed(2)})`; });
        if (E.glow) E.glow.classList.toggle('on', !!F.glow);
      }
      const P = step === 2 && F.part;
      if (P && E.pk) {
        if (P.kind === 'shadow' || P.kind === 'blush') {
          const full = P.kind === 'shadow' ? .85 : .6;
          E.pk.forEach((e, k) => { e.style.opacity = (full * P.k[k]).toFixed(3); });
          E.pg.forEach((e, k) => { e.style.opacity = (1 - P.k[k]).toFixed(2); });
        } else if (P.kind === 'lips') {
          E.pg.forEach(e => { e.style.opacity = (1 - P.cov * .7).toFixed(2); });
        } else if (P.kind === 'lashes') {
          E.seg.forEach((e, j) => { if (P.seg[Math.floor(j / NSEG)][j % NSEG]) e.style.opacity = '1'; });
          E.pg.forEach((e, k) => { e.style.opacity = (1 - P.k[k] * .8).toFixed(2); });
        }
      }
    }
    /* the makeup that is going on: a ghost of where it goes, and the colour building up */
    function partMarkup(P) {
      const c = P.c; let under = '', top = '';
      const gw = inner => `<g class="bt-gw${P.quick ? ' quick' : ''}">${inner}</g>`; // ghosts fade in after a moment
      if (P.kind === 'shadow') {
        const sc = TT.base(c), gc = TT.isG(c) ? '#9b6bff' : TT.shade(c, -0.15);
        EYES.forEach(([x]) => { under += `<ellipse class="bt-pk" cx="${x}" cy="142" rx="15.5" ry="13.5" fill="${sc}" style="opacity:0"/>`; });
        // ghost: a faint wash of the colour over the lid, edged with dots along its top
        under += gw(EYES.map(([x]) => `<g class="bt-pg"><ellipse cx="${x}" cy="142" rx="15.5" ry="13.5" fill="${sc}" opacity=".22"/><path d="M${x - 15.5},143 A15.5,13.5 0 0 1 ${x + 15.5},143" fill="none" stroke="${gc}" stroke-width="1.6" stroke-dasharray="0.1 3.2" stroke-linecap="round"/></g>`).join(''));
      }
      if (P.kind === 'blush') {
        const bc = TT.base(c), gc = TT.isG(c) ? '#e86a9a' : TT.shade(c, -0.12);
        [112, 188].forEach(x => { under += `<ellipse class="bt-pk" cx="${x}" cy="170" rx="11" ry="6.5" fill="${bc}" style="opacity:0"/>`; });
        under += gw([112, 188].map(x => `<ellipse class="bt-pg" cx="${x}" cy="170" rx="11.5" ry="7" fill="${bc}" fill-opacity=".12" stroke="${gc}" stroke-width="1.4" stroke-dasharray="0.1 3.2" stroke-linecap="round"/>`).join(''));
      }
      if (P.kind === 'lips') {
        const lc = TT.base(c), lo = TT.isG(c) ? '#a0306a' : TT.shade(c, -0.3);
        const lipsArt = `<path d="${LIPS_D}" fill="${lc}" stroke="${lo}" stroke-width="1.6"/><path d="M138,180 Q150,184 162,180" stroke="${lo}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
        top += gw(`<path class="bt-pg" d="${LIPS_D}" fill="${lc}" fill-opacity=".22" stroke="${lo}" stroke-width="1.7" stroke-dasharray="0.1 2.6" stroke-linecap="round"/>`);
        top += `<clipPath id="btLipC${P.id}">${P.stamps.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.4"/>`).join('')}</clipPath>`;
        top += `<g clip-path="url(#btLipC${P.id})">${lipsArt}</g>`;
        top += `<g class="bt-lfull" style="opacity:${P.fin ? 1 : 0}">${lipsArt}<ellipse cx="155" cy="186" rx="3.4" ry="1.6" fill="#fff" opacity=".6"/></g>`;
      }
      if (P.kind === 'lashes') {
        const st = c, lc = linerCol(st), lw = linerW(st);
        EYES.forEach(([x, dir], e) => {
          const g = []; for (let t = 0; t <= 1.001; t += .02) g.push(lidPt(x, t));
          top += gw(`<path class="bt-pg" d="M${g.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L')}" stroke="${lc}" stroke-width="1.6" fill="none" stroke-dasharray="0.1 3" stroke-linecap="round" transform="translate(0 -1.2)"/>`);
          for (let i = 0; i < NSEG; i++) {
            const pts = []; for (let j = 0; j <= 4; j++) pts.push(lidPt(x, (i + j / 4) / NSEG));
            top += `<path class="bt-seg" d="M${pts.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' L')}" stroke="${lc}" stroke-width="${lw}" fill="none" stroke-linecap="round" style="opacity:${P.seg[e][i] ? 1 : 0}"/>`;
          }
          top += `<g class="bt-fin" style="opacity:${P.done[e] ? 1 : 0}">${TT.drawLashes(x, dir, st)}</g>`;
        });
      }
      return { under, top };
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
      fadeAway(stage.querySelectorAll('.bt-x, .bt-mtool'));
      stage.querySelectorAll('.bt-dust').forEach(e => e.remove());
      sec.classList.remove('bt-blink');
      if (F) { F.onRub = null; F.onRubEnd = null; F.layout = null; F.look = 0; F.part = null; F.expr = null; }
    }
    function toStep(i) {
      if (!F) return;
      clearStep(); step = i; dots.set(i);
      sec.style.setProperty('--bt-dh', drawer.el.offsetHeight + 'px');
      const was = sec.classList.contains('bt-nodrawer');
      sec.classList.toggle('bt-nodrawer', i !== 2);
      if (i >= 1) { F.dirt.forEach(d => { d.k = 1; }); F.foam = []; F.old = {}; } // jumped ahead: start from a fresh face
      if (i >= 2) { F.dabs = []; F.glow = false; }
      xfade(face(), () => A.renderAll());
      requestAnimationFrame(() => { if (step !== i || !F) return; [stCleanse, stCream, stMakeup, stMirror][i](); if (was !== (i !== 2)) settle(relayout); });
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
      let pumpT = 0;
      const squirt = q => {
        const f = F.foam.filter(f => !f.on).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; if (!f) return;
        f.on = true; F.regions.push({ x: f.x, y: f.y, r: 14, obj: f, k: 0 }); bubbleSnd(); upd();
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
          if (performance.now() - pumpT > 260) { pumpT = performance.now(); squirt(q); }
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
          if ((M().sticker || (M().stickers || []).length) && (F.stickerRub += len) > 140) {
            Sfx.poof(); const sp = faceToStage(150, 160); TT.floaty(stage, '⭐', sp.x, sp.y, 'crumb', 900);
            xfade(face(), () => { M().sticker = null; M().stickers = []; A.save(); A.renderAll(); });
          }
          const st = pad.querySelector('.stain'); st.setAttribute('fill', '#c8b49a'); st.setAttribute('opacity', Math.min(.45, +st.getAttribute('opacity') + .004).toFixed(3));
          if (Math.random() < .12) TT.floaty(stage, '🫧', p.x, p.y, 'foam', 900);
          upd();
          if (F.regions.every(r => r.k >= 1)) cleanDone();
        },
        up() { setExpr(null); return false; },
      });
      let finished = false;
      function cleanDone() {
        if (finished) return; finished = true;
        const mm = M(); if (F.old.shadowL || F.old.shadowR) mm.shadow = null; if (F.old.blushL || F.old.blushR) mm.blush = null; if (F.old.lips) mm.lips = null;
        mm.sticker = null; mm.stickers = []; F.old = {}; F.foam = []; A.save(); F.expr = null;
        xfade(face(), () => TT.changed());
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
            d.on = true; dabSnd(); upd(); const sp = dabAt(d); TT.floaty(stage, '✨', sp.x, sp.y - 10, 'pop', 600); setExpr('happy');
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
        if (hit) { setExpr('happy'); if ((rubLen += len) > 40) { rubLen = 0; swishSnd(); } upd(); }
        if (!done && F.dabs.every(d => d.on && d.k >= 1)) {
          done = true; F.glow = true; setExpr(null); upd();
          Sfx.sparkle(); const sp = faceToStage(150, 140); sparkleAt(stage, sp.x, sp.y, 18); feel('🥰✨');
          spot.remove(); T.later(() => { F.glow = false; upd(); }, 3200); next(2000);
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

    /* 3. makeup: hold a colour and drag it out of the drawer; the right tool comes with it, loaded with that colour.
       Eyeliner draws along the lid as the pencil travels, lipstick fills the lips where it passes,
       eyeshadow and blush build up with every stroke. A faint dotted ghost shows where each one goes. */
    // tool art: [art, width, height, tip x, tip y] (tip = the part that touches her face, as a fraction of the box)
    const TOOLS = {
      shadow: c => [ART.shadowBrush(c), 44, 150, .5, .05],
      blush: c => [ART.blushBrush(c), 62, 136, .5, .06],
      lips: c => [ART.lipstick(c), 42, 126, .56, .05],
      lashes: st => (st === 'glam' || st === 'doll') ? [ART.wand(linerKey(st)), 30, 140, .5, .12] : [ART.pencil(linerKey(st)), 26, 140, .5, .015],
    };
    const PART_AT = { shadow: [127, 137], blush: [112, 170], lips: [150, 184], lashes: [127, 142] };
    const partPt = kind => faceToStage(...(PART_AT[kind] || [150, 150]));
    let mirrorBtn = null;
    function newPart(kind, c) {
      return { id: ++partId, kind, c, k: [0, 0], seg: [new Array(NSEG).fill(false), new Array(NSEG).fill(false)], done: [false, false], stamps: [], cov: 0, fin: false, grid: null, moved: 0 };
    }
    const progressed = P => P && (P.moved > 0);
    // start (or carry on with) a part; a different colour of half-done makeup fades away first
    function usePart(kind, c, ghostOnly) {
      const P = F.part;
      if (P && P.kind === kind && P.c === c && !P.fin) return P;
      if (P && progressed(P) && !P.fin) fadeOutPart();
      const quick = !!(P && P.kind === kind && !P.fin); // its ghost was already showing
      F.part = newPart(kind, c); F.part.ghostOnly = !!ghostOnly; F.part.quick = quick; F.part.t0 = performance.now(); drawOv();
      return F.part;
    }
    function fadeOutPart() {
      const sv = face(); if (!sv) return;
      sv.querySelectorAll('.bt-ov:not(.bt-fo), .bt-under:not(.bt-fo)').forEach(g => {
        g.classList.add('bt-fo'); g.style.transition = 'opacity .35s ease'; void g.getBoundingClientRect(); g.style.opacity = '0';
        setTimeout(() => g.remove(), 400);
      });
    }
    // the lips, as a grid of points (to know how much is coloured)
    let LIPGRID = null;
    function lipGrid() {
      if (LIPGRID) return LIPGRID;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', LIPS_D);
      const sv = face(); sv.appendChild(p); const g = [];
      for (let y = 175; y <= 192; y += 1.6) for (let x = 136; x <= 164; x += 1.6) { try { if (p.isPointInFill(new DOMPoint(x, y))) g.push([x, y]); } catch (e) { if (((x - 150) / 14) ** 2 + ((y - 184) / 7.5) ** 2 < 1) g.push([x, y]); } }
      p.remove(); return (LIPGRID = g);
    }
    // the tool touches her face at q (face coordinates), having moved len since last time
    function paintAt(q, len) {
      const P = F.part; if (!P || P.fin) return;
      const kind = P.kind; let hit = false;
      if (kind === 'shadow' || kind === 'blush') {
        ZONES[kind].forEach(([x, y, rx, ry], k) => {
          if (((q.x - x) / (rx + 3)) ** 2 + ((q.y - y) / (ry + 3)) ** 2 > 1 || P.k[k] >= 1) return;
          hit = true; P.k[k] = clamp(P.k[k] + len / 140);
          if (P.k[k] >= .72 && !P.done[k]) { P.done[k] = true; P.k[k] = 1; const e = F.el.pk && F.el.pk[k]; if (e) e.style.transition = 'opacity .4s ease'; const sp = faceToStage(x, y - 2); sparkleAt(stage, sp.x, sp.y, 6); dingSnd(k + 2); }
        });
        const look = kind === 'shadow' && hit ? -3.5 : 0;
        if (look !== F.look) { F.look = look; face().querySelectorAll('.pupil').forEach(p => look ? p.setAttribute('transform', `translate(0 ${look})`) : p.removeAttribute('transform')); }
        if (hit) { once('mk', 140, brushSnd); if (Math.random() < .12) dust(stage, ...Object.values(faceToStage(q.x, q.y)), TT.isG(P.c) ? '#fff' : P.c); }
        if (P.done.every(Boolean)) finishPart();
      }
      if (kind === 'lips') {
        if (q.x < 131 || q.x > 169 || q.y < 170 || q.y > 197) return;
        const last = P.stamps[P.stamps.length - 1];
        if (last && Math.hypot(last[0] - q.x, last[1] - q.y) < 1.6) return;
        P.stamps.push([+q.x.toFixed(1), +q.y.toFixed(1)]);
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', q.x.toFixed(1)); c.setAttribute('cy', q.y.toFixed(1)); c.setAttribute('r', '4.4');
        if (F.el.clip) F.el.clip.appendChild(c);
        const g = P.grid || (P.grid = lipGrid().map(p => [p[0], p[1], 0]));
        let n = 0; g.forEach(p => { if (!p[2] && (p[0] - q.x) ** 2 + (p[1] - q.y) ** 2 < 19) p[2] = 1; if (p[2]) n++; });
        P.cov = n / g.length; hit = true; once('mk', 120, () => Sfx.tone(rnd(330, 380), .07, 'sine', .04, 0, 1.2));
        if (P.cov >= .85) finishPart();
      }
      if (kind === 'lashes') {
        EYES.forEach(([x], e) => {
          if (P.done[e]) return;
          for (let i = 0; i < NSEG; i++) {
            if (P.seg[e][i]) continue;
            const m = lidPt(x, (i + .5) / NSEG);
            if ((m[0] - q.x) ** 2 + (m[1] - q.y) ** 2 < 34) { P.seg[e][i] = true; hit = true; once('ln', 70, () => Sfx.tone(900 + i * 60, .05, 'triangle', .03)); }
          }
          P.k[e] = P.seg[e].filter(Boolean).length / NSEG;
          if (P.k[e] >= .74) {
            P.done[e] = true; P.seg[e].fill(true);
            (F.el.seg || []).forEach((s, j) => { if (Math.floor(j / NSEG) === e) s.style.transition = 'opacity .4s ease'; });
            const f = F.el.fin && F.el.fin[e]; if (f) f.style.opacity = '1';
            const sp = faceToStage(x, 136); sparkleAt(stage, sp.x, sp.y, 7); dingSnd(e + 3);
          }
        });
        if (P.done.every(Boolean)) finishPart();
      }
      if (hit) { P.moved += len; upd(); }
    }
    // enough is on: the rest blends in smoothly, then it is hers
    function finishPart() {
      const P = F.part; if (!P || P.fin) return; P.fin = true;
      const E = F.el;
      (E.pk || []).forEach(e => { e.style.transition = 'opacity .4s ease'; });
      (E.seg || []).forEach(e => { e.style.transition = 'opacity .4s ease'; e.style.opacity = '1'; });
      (E.fin || []).forEach(e => { e.style.opacity = '1'; });
      (E.pg || []).forEach(e => { e.style.transition = 'opacity .4s ease'; e.style.opacity = '0'; });
      if (E.full) E.full.style.opacity = '1';
      if (P.kind === 'shadow' || P.kind === 'blush') { P.k = P.k.map(() => 1); upd(); }
      // the old colour underneath fades out at the same time, so the finished look equals what is drawn next
      const sv = face(), gone = P.kind === 'shadow' ? [...E.oldSh[0], ...E.oldSh[1]] : P.kind === 'blush' ? [...E.oldBl[0], ...E.oldBl[1]] : P.kind === 'lips' ? [...E.oldLips, ...E.oldShine] : oldLashEls(sv);
      gone.forEach(e => { e.style.transition = 'opacity .4s ease'; e.style.opacity = '0'; });
      Sfx.sparkle();
      const [x, y] = PART_AT[P.kind]; const sp = faceToStage(P.kind === 'lips' ? x : 150, y); sparkleAt(stage, sp.x, sp.y, 14);
      T.later(() => {
        if (F.part !== P) return;
        M()[P.kind] = P.c; F.part = null; F.look = 0; A.save(); A.renderAll(); drawer.refresh();
        F.applied++;
        feel(P.kind === 'lips' ? '😘💋' : P.kind === 'blush' ? '☺️💗' : '😍✨');
        T.later(() => wakeMirror(true), 1400);
      }, 420);
    }
    // her current liner and lashes, found in the drawing (to fade them out under new ones)
    function oldLashEls(sv) {
      const st = M().lashes || 'none'; if (!sv || st === 'none') return [];
      const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      tmp.innerHTML = EYES.map(([x, dir]) => TT.drawLashes(x, dir, st)).join('');
      const out = [];
      [...tmp.children].forEach(c => {
        const d = c.getAttribute('d'), tr = c.getAttribute('transform');
        const m = [...sv.querySelectorAll(c.tagName)].find(e => !e.closest('.bt-ov, .bt-under') && e.getAttribute('d') === d && e.getAttribute('transform') === tr && !out.includes(e));
        if (m) out.push(m);
      });
      return out;
    }
    // the tool that comes out of the drawer with the colour
    function toolStart(st, pk, x, y) {
      const [art, w0, h0, fx, fy] = TOOLS[pk.kind](pk.val), k = clamp(stage.clientHeight / 620, .85, 1.3), w = w0 * k, h = h0 * k;
      const el = document.createElement('div'); el.className = 'bt-mtool';
      el.style.width = w + 'px'; el.style.height = h + 'px';
      el.innerHTML = `<div class="in" style="transform-origin:${fx * 100}% ${fy * 100}%">${art}</div>`;
      stage.appendChild(el);
      const sv = face(), m = sv && sv.getScreenCTM();
      st.mk = { el, w, h, fx, fy, r: stage.getBoundingClientRect(), inv: m ? m.inverse() : null, last: null, pk };
      usePart(pk.kind, pk.val);
      Act.unhint();
      toolMove(st, x, y);
    }
    function toolMove(st, x, y) {
      // drawing tools mark right under the finger (no lift): children trace exactly where they touch.
      // The tip sits on the finger and the tool leans away down-right, so it never hides the mark.
      const t = st.mk, L = 0, px = x - t.r.left, py = y - L - t.r.top;
      t.el.style.transform = `translate3d(${(px - t.w * t.fx).toFixed(1)}px, ${(py - t.h * t.fy).toFixed(1)}px, 0)`;
      if (!t.inv) return;
      const q = new DOMPoint(x, y - L).matrixTransform(t.inv);
      if (t.last) { const len = Math.hypot(q.x - t.last.x, q.y - t.last.y); if (len > 0) paintAt(q, Math.min(len, 12)); }
      else paintAt(q, 0);
      t.last = q;
    }
    function toolEnd(st) {
      const t = st.mk; st.mk = null; if (!t) return;
      t.el.classList.add('out'); setTimeout(() => t.el.remove(), 360);
      if (F.look) { F.look = 0; const sv = face(); if (sv) sv.querySelectorAll('.pupil').forEach(p => p.removeAttribute('transform')); }
      const P = F.part;
      if (P && !P.fin && st.itemEl) { const it = st.itemEl; T.later(() => { if (F && F.part === P && !P.fin && it.isConnected) Act.hint(it, stage, () => partPt(P.kind)); }, 2600); }
    }
    // what does a drawer item do? (a trial run on her makeup, then everything is put back)
    function probe(k) {
      const it = drawer.items[k]; if (!it) return null;
      const m = M(), keep = JSON.stringify(m), keepS = { eyes: S().eyes, skin: S().skin }, MARK = '\u0000', KEYS = ['shadow', 'blush', 'lips', 'lashes', 'sticker'];
      KEYS.forEach(key => { m[key] = MARK; });
      let kind = null, val;
      try { it.apply(null); } catch (e) { }
      for (const key of KEYS) if (m[key] !== MARK) { kind = key; val = m[key]; }
      const kp = JSON.parse(keep); Object.keys(m).forEach(key => { if (!(key in kp)) delete m[key]; }); Object.assign(m, kp); Object.assign(S(), keepS);
      const none = it.thumb === TT.noneThumb || (kind && (val === null || val === 'none'));
      return { it, kind, val, none, tool: !!(kind && TOOLS[kind] && !none) };
    }
    // which makeup does the open tab hold? show its ghost and the way there
    function tabKind() { for (let k = 0; k < Math.min(3, drawer.items.length); k++) { const pk = probe(k); if (pk && pk.tool) return pk; } return null; }
    function onTab() {
      if (!F || step !== 2) return;
      const pk = tabKind(), P = F.part;
      if (pk) { if (!P || P.fin || P.kind !== pk.kind) usePart(pk.kind, pk.val, true); }
      else if (P && !P.fin) { if (progressed(P)) fadeOutPart(); F.part = null; drawOv(); }
      T.later(() => {
        if (step !== 2 || stage.querySelector('.bt-mtool:not(.out)')) return;
        const items = [...drawer.car.querySelectorAll('.item')], cur = pk && F.part && F.part.kind === pk.kind ? F.part.c : null;
        const it = items.find((e, k) => { const p = probe(k); return p && !p.none && (!cur || p.val === cur); }) || items[1] || items[0];
        if (it) Act.hint(it, stage, pk ? () => partPt(pk.kind) : null); // tools are carried, looks are a tap
      }, 300);
    }
    function stMakeup() {
      let first = drawer.tabs.findIndex(t => /shadow/i.test(t.label || '') || t.icon === '👁️');
      drawer.show(first < 0 ? 0 : first); // shows the ghost and the hint (onTab)
      // the hand mirror: carry it to her face to finish
      mirrorBtn = tool(stage, {
        cls: 'bt-hmirror' + (F.applied ? '' : ' off'), noGlow: !F.applied, html: ART.mirror(), x: 0, y: 0, w: 70, h: 105, grab: [.5, .35],
        up(p) { if (onFace(toFace(p))) { Sfx.sparkle(); toStep(3); return true; } return false; },
      });
      T.later(() => wakeMirror(false), 15000); // nothing is locked: it wakes up on its own too
      F.layout = z => { if (z.land) mirrorBtn.home(z.side / 2 - 35, z.h * .5 - 52, 70, 105); else mirrorBtn.home(8, z.h * .34, 62, 93); };
      relayout();
      T.later(() => feel('💄', { think: true }), 350);
    }
    function wakeMirror(hint) {
      if (!F || step !== 2 || !mirrorBtn || !mirrorBtn.isConnected) return;
      const was = mirrorBtn.classList.contains('off');
      mirrorBtn.classList.remove('off'); mirrorBtn.classList.add('glow');
      if ((hint || was) && !stage.querySelector('.bt-mtool:not(.out)')) Act.hint(mirrorBtn, stage, () => faceToStage(150, 150));
    }
    // a tap on "none" wipes that makeup away, softly
    function resetPart(pk) {
      const P = F.part;
      Sfx.poof();
      const at = pk.kind ? partPt(pk.kind) : faceToStage(150, 150); sparkleAt(stage, at.x, at.y, 6);
      xfade(face(), () => { pk.it.apply(null); if (P && P.kind === pk.kind) F.part = newPart(P.kind, P.c); A.save(); A.renderAll(); drawer.refresh(); }, 500);
    }
    // the drawer in the makeup step: colours bring their tool, "none" is a tap, stickers/eyes/skin are carried on and blend in
    const origApply = drawer.apply, sd0 = drawer.startDrag, md0 = drawer.moveDrag, ed0 = drawer.endDrag, show0 = drawer.show;
    drawer.apply = function (k, drop, el) {
      if (F && step === 2) {
        const pk = probe(k); if (!pk) return false;
        if (pk.none) { resetPart(pk); this.refresh(); return true; }
        if (pk.tool) { Sfx.tap(); usePart(pk.kind, pk.val, true); Act.hint(el, stage, () => partPt(pk.kind)); return false; }
        if (pk.kind === 'sticker') {
          // a tap sticks it on a free spot of her face; a drag puts it exactly where it lands
          const sr = stage.getBoundingClientRect();
          if (!drop) {
            const SPOTS = [[112, 166], [188, 166], [150, 100], [124, 112], [176, 112], [150, 196], [104, 146], [196, 146]], have = M().stickers || [];
            const sp0 = SPOTS.find(([x, y]) => !have.some(t => Math.hypot(t.x - x, t.y - y) < 16)) || SPOTS[Math.floor(rnd(0, SPOTS.length))];
            const at = faceToStage(sp0[0], sp0[1]); drop = { x: sr.left + at.x, y: sr.top + at.y };
          }
          const q = toFace({ x: drop.x - sr.left, y: drop.y - sr.top });
          if (!onFace(q)) { if (el) T.later(() => Act.hint(el, stage, () => faceToStage(150, 150)), 400); return false; }
          Sfx.sparkle(); TT.sparkle(drop.x, drop.y);
          const m = M(); m.sticker = null;
          m.stickers = (m.stickers || []).concat({ k: pk.val, x: q.x, y: q.y, r: Math.round(rnd(-14, 14)) }).slice(-14);
          xfade(face(), () => { A.save(); A.renderAll(); this.refresh(); }, 320);
          F.applied = (F.applied || 0) + 1; wakeMirror(false);
          return true;
        }
        // eyes, skin and the like: a tap changes them, softly
        Sfx.sparkle(); if (drop) TT.sparkle(drop.x, drop.y - 25); else { const r = stage.getBoundingClientRect(), c = faceToStage(150, 150); TT.sparkle(r.left + c.x, r.top + c.y, 10); }
        xfade(face(), () => { pk.it.apply(drop); A.save(); A.renderAll(); this.refresh(pk.it.rebuild); });
        return true;
      }
      return origApply.call(this, k, drop, el);
    };
    drawer.startDrag = function (st, x, y) {
      if (F && step === 2 && st.itemEl) {
        const pk = probe(+st.itemEl.dataset.k);
        if (pk && pk.none) { st.mode = 'none'; clearTimeout(st.hold); return; } // "none" is just a tap
        if (pk && pk.tool) { st.mode = 'drag'; st.itemEl.classList.add('lifted'); Sfx.pop(); toolStart(st, pk, x, y); return; }
      }
      return sd0.call(this, st, x, y);
    };
    drawer.moveDrag = function (st, x, y) { if (st.mk) { toolMove(st, x, y); return; } return md0.call(this, st, x, y); };
    drawer.endDrag = function (st, x, y, cancelled) { if (st.mk) { st.itemEl.classList.remove('lifted'); toolEnd(st); return; } return ed0.call(this, st, x, y, cancelled); };
    drawer.show = function (i) { show0.call(this, i); if (F && step === 2) onTab(); };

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
    // a sticker already on her face can be picked up and moved, or pulled off her face to peel it away
    let peel = null;
    stage.addEventListener('pointerdown', e => {
      if (!F || step !== 2 || peel || e.target.closest('.tool, .bt-btn, .bt-tap, .mini-me, .bt-mtool')) return;
      const list = M().stickers || []; if (!list.length) return;
      const p = sp(e), q = toFace(p);
      let i = -1, best = 15;
      for (let j = list.length - 1; j >= 0; j--) { const d = Math.hypot(list[j].x - q.x, list[j].y - q.y); if (d < best) { best = d; i = j; } }
      if (i < 0) return;
      e.preventDefault(); Sfx.init(); Sfx.pop();
      const t = list.splice(i, 1)[0];
      const a = faceToStage(0, 0), b = faceToStage(40, 0), k = Math.max(.5, (b.x - a.x) / 40);
      const el = document.createElement('div'); el.className = 'bt-peel';
      el.innerHTML = `<svg viewBox="-70 -40 140 80" width="${140 * k * 1.15}" height="${80 * k * 1.15}"><g transform="rotate(${t.r || 0})">${TT.stickerPiece(t.k)}</g></svg>`;
      stage.appendChild(el);
      peel = { id: e.pointerId, t, el, lift: TT.lift(e), dx: (t.x - q.x) * k, dy: (t.y - q.y) * k };
      const put = p2 => { el.style.transform = `translate(${p2.x + peel.dx}px, ${p2.y + peel.dy - peel.lift}px) translate(-50%, -50%)`; };
      peel.put = put; put(p);
      try { stage.setPointerCapture(e.pointerId); } catch (_) { }
      const sv = face(); if (sv) sv.innerHTML = TT.renderCharacter(S()); // the face without it, under the one in her hand
    });
    stage.addEventListener('pointermove', e => { if (!peel || peel.id !== e.pointerId) return; peel.put(sp(e)); });
    ['pointerup', 'pointercancel'].forEach(ev => stage.addEventListener(ev, e => {
      if (!peel || peel.id !== e.pointerId) return;
      const P = peel; peel = null;
      const p = sp(e), at = { x: p.x + P.dx, y: p.y + P.dy - P.lift }, q = toFace(at), m = M();
      if (ev === 'pointerup' && onFace(q)) {
        m.stickers = (m.stickers || []).concat(Object.assign(P.t, { x: q.x, y: q.y })).slice(-14); Sfx.sparkle(); sparkleAt(stage, at.x, at.y, 4);
        P.el.classList.add('in');
      } else if (ev === 'pointerup') {
        Sfx.poof(); TT.floaty(stage, '✨', at.x, at.y, 'crumb', 700); P.el.classList.add('gone');
      } else { m.stickers = (m.stickers || []).concat(P.t); P.el.classList.add('in'); }
      A.save(); A.renderAll(); drawer.refresh();
      setTimeout(() => P.el.remove(), 300);
    }));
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
