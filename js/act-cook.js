/* Twirl Town - the cooking kitchen (#cook).
   She thinks of a meal (thought cloud), the child taps a recipe card, then cooks it station by station:
   cutting board, mixing bowl, stovetop, oven, pizza oven, blender, toaster and sink. Every step is a small
   hands-on mini game (chop, roll, pour, whisk, flip, blend, toast...). Then the dish is plated and she eats
   it bite by bite at the table. Meals: pizza, pancakes, spaghetti, salad, smoothie, toastie, cookies
   (+ the cupcake card opens #bake). */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, R, L, at } = TT.H;
  const { shade, HEART } = TT;

  /* ================= little helpers ================= */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const ol = f => shade(f, -0.3);
  const o = (d, f, x = '') => P(d, f, ol(f), x);
  const oc = (cx, cy, r, f, x = '') => C(cx, cy, r, f, ol(f), x);
  const oe = (cx, cy, rx, ry, f, x = '') => E(cx, cy, rx, ry, f, ol(f), x);
  const orr = (x, y, w, h, r, f, xx = '') => R(x, y, w, h, r, f, ol(f), xx);
  const shine = (x, y, rx, ry, op = .55) => E(x, y, rx, ry, '#ffffff', '', `opacity="${op}"`);
  const div = (cls, html, parent) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; if (parent) parent.appendChild(d); return d; };
  const mix = (a, b, t) => TT.mix(a, b, clamp(t, 0, 1));
  let UID = 0; const uid = p => 'ck' + p + (++UID);
  const box = (el, b) => { el.style.left = b.x + 'px'; el.style.top = b.y + 'px'; el.style.width = b.w + 'px'; el.style.height = b.h + 'px'; };
  // the biggest box of a given aspect (w/h) inside b, scaled by frac, aligned by ax/ay
  const fitIn = (b, aspect, frac = 1, ay = .5, ax = .5) => { let w = b.w * frac, h = w / aspect; if (h > b.h * frac) { h = b.h * frac; w = h * aspect; } return { x: b.x + (b.w - w) * ax, y: b.y + (b.h - h) * ay, w, h }; };
  const vmap = (b, vw, vh) => (x, y) => ({ x: b.x + x * b.w / vw, y: b.y + y * b.h / vh });
  const mid = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const inB = (p, b, pad = 0) => !!(p && b && p.x > b.x - pad && p.x < b.x + b.w + pad && p.y > b.y - pad && p.y < b.y + b.h + pad);
  const sub = (b, fx, fy, fw, fh) => ({ x: b.x + b.w * fx, y: b.y + b.h * fy, w: b.w * fw, h: b.h * fh });
  const seeded = TT.H.rnd;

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
  function placeTool(t, b) {
    if (!t || !b) return;
    t.opt.x = Math.round(b.x); t.opt.y = Math.round(b.y); t.opt.w = b.w; t.opt.h = b.h;
    t.style.width = b.w + 'px'; t.style.height = b.h + 'px';
    if (!t.classList.contains('held')) t.reset();
  }

  /* ================= sounds ================= */
  const K = {
    chop() { Sfx.tone(150, .1, 'triangle', .17, 0, .5); Sfx.tone(1900, .02, 'square', .03); },
    sizzle(n = 6) { for (let i = 0; i < n; i++) Sfx.tone(2600 + Math.random() * 4200, .025, 'square', .011, i * .03 + Math.random() * .02, .7); },
    bubble() { Sfx.tone(260 + Math.random() * 320, .07, 'sine', .05, 0, 1.9); },
    whirr() { Sfx.tone(105 + Math.random() * 10, .24, 'sawtooth', .03, 0, 1.2); Sfx.tone(230 + Math.random() * 40, .22, 'square', .012, 0, 1.1); },
    ding() { Sfx.tone(1568, .7, 'sine', .14); Sfx.tone(2093, .9, 'sine', .1, .18); },
    tick(h) { Sfx.tone(h ? 1700 : 1300, .025, 'square', .035); },
    click() { Sfx.tone(900, .04, 'square', .05); Sfx.tone(500, .05, 'triangle', .06, .03); },
    crack() { Sfx.tone(1500, .025, 'square', .06); Sfx.tone(620, .06, 'triangle', .08, .02, .5); },
    splat() { Sfx.tone(320, .14, 'sine', .12, 0, .4); },
    pour() { Sfx.tone(500 + Math.random() * 400, .06, 'sine', .025, 0, 1.4); },
    clunk() { Sfx.tone(150, .12, 'triangle', .12, 0, .6); },
    hum() { Sfx.tone(150, .3, 'sine', .07, 0, 1.6); },
    squish() { Sfx.tone(260 + Math.random() * 120, .07, 'sine', .045, 0, 1.5); },
    rattle() { for (let i = 0; i < 3; i++) Sfx.tone(2200 + Math.random() * 1600, .015, 'square', .02, i * .03); },
    whisk() { Sfx.tone(700 + Math.random() * 400, .05, 'triangle', .03, 0, .6); },
    roll() { Sfx.tone(120 + Math.random() * 40, .09, 'triangle', .05, 0, .8); },
    giggle() { [0, 1, 2, 3, 4].forEach(i => Sfx.tone(720 + (i % 2) * 90 + Math.random() * 40, .08, 'sine', .07, i * .085, 1.25)); },
    yum() { Sfx.tone(520, .12, 'sine', .08, 0, 1.3); Sfx.tone(780, .16, 'sine', .07, .12, 1.2); },
    crunch() { for (let i = 0; i < 5; i++) Sfx.tone(110 + Math.random() * 230, .045, 'square', .045, i * .04, .5); },
    chew() { Sfx.tone(170 + Math.random() * 50, .07, 'triangle', .05, 0, .7); },
    gulp() { Sfx.tone(240, .13, 'sine', .14, 0, .5); Sfx.tone(380, .1, 'sine', .07, .15, .6); },
    splash() { for (let i = 0; i < 8; i++) Sfx.tone(500 + Math.random() * 1500, .05, 'sine', .04, i * .035, .5); },
    boing() { Sfx.tone(260, .28, 'sine', .1, 0, 2.4); },
    flip() { Sfx.tone(380, .16, 'triangle', .09, 0, 2.2); Sfx.tone(720, .1, 'sine', .06, .18, .6); },
    fire() { for (let i = 0; i < 4; i++) Sfx.tone(70 + Math.random() * 110, .09, 'sawtooth', .025, i * .05); },
    pop() { Sfx.tone(650, .09, 'sine', .15, 0, 2.2); },
  };

  /* ================= particles ================= */
  function fly(parent, cls, x0, y0, x1, y1, ms = 500, ease = 'ease-in', style = '') {
    const d = div('ck-pt ' + cls, '', parent);
    d.style.cssText = `left:${x0}px;top:${y0}px;${style}`;
    const a = d.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-50% + ${y1 - y0}px))` }], { duration: ms, easing: ease, fill: 'forwards' });
    a.onfinish = () => d.remove();
    return d;
  }
  function puff(parent, x, y, color = '#ffffff', size = 30, up = 30) {
    const d = div('ck-puff', '', parent);
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color}`;
    d.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .95 }, { transform: `translate(calc(-50% + ${rnd(-30, 30)}px), calc(-50% - ${rnd(up * .4, up)}px)) scale(1.9)`, opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = () => d.remove();
  }
  function crumbs(parent, x, y, color, n = 5) {
    for (let i = 0; i < n; i++) { const s = TT.floaty(parent, '●', x + rnd(-16, 16), y + rnd(0, 10), 'crumb', 800); s.style.color = color; s.style.fontSize = rnd(7, 14) + 'px'; s.style.zIndex = 30; }
  }
  function confetti(parent, n = 40) {
    const r = parent.getBoundingClientRect(), cols = ['#ff4fa3', '#ffcf4a', '#7cc8ff', '#9b6bff', '#7de3c4', '#ff7a7a'];
    for (let i = 0; i < n; i++) {
      const d = div('ck-conf', '', parent), x = Math.random() * r.width;
      d.style.cssText = `left:${x}px;top:-20px;background:${cols[i % cols.length]}`;
      d.animate([{ transform: `translate(0,0) rotate(0)` }, { transform: `translate(${rnd(-60, 60)}px, ${r.height * rnd(.6, 1)}px) rotate(${rnd(360, 900)}deg)` }], { duration: rnd(1400, 2400), delay: rnd(0, 400), easing: 'ease-in', fill: 'forwards' }).onfinish = () => d.remove();
    }
  }
  const sparkAt = (stage, p, n = 10) => { const r = stage.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, n); };

  /* ================= CSS ================= */
  TT.css(`
  #s-cook .stage { background: #fff4f9; }
  .ck-room { position: absolute; inset: 0; z-index: 0; overflow: hidden; background: #fff7fb; }
  .ck-pan { position: absolute; left: 0; top: 0; bottom: 0; transition: transform .75s cubic-bezier(.45,0,.3,1); }
  .ck-tiles { position: absolute; inset: 0; background-color: #fff7fb; background-image: linear-gradient(90deg, rgba(255,159,208,.2) 2px, transparent 2px), linear-gradient(rgba(255,159,208,.2) 2px, transparent 2px); background-size: 44px 44px; }
  .ck-bunt { position: absolute; left: 0; right: 0; top: 0; height: 30px; background: radial-gradient(circle at 50% 0, #ff9fd0 0 13px, transparent 14px) 0 0 / 52px 30px, radial-gradient(circle at 50% 0, #7cc8ff 0 13px, transparent 14px) 26px 0 / 52px 30px; opacity: .75; }
  .ck-dec { position: absolute; }
  .ck-dec svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .ck-floor { position: absolute; left: 0; right: 0; bottom: 0; height: 12%; background: repeating-linear-gradient(90deg, #f7d3e5 0 60px, #f2c3da 60px 120px); border-top: 6px solid #ffffff; }
  .ck-desk { position: absolute; z-index: 1; border-radius: 30px; background: linear-gradient(#fff6ea, #ffe8cf); border: 5px solid #ffffff; box-shadow: 0 8px 20px rgba(120,60,140,.16), inset 0 -12px 0 rgba(240,190,140,.3); }
  .ck-shelfbg { position: absolute; z-index: 1; border-radius: 26px; background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 4px #ffe1f0; }
  .ck-shelfbg i { position: absolute; left: 8px; right: 8px; height: 9px; border-radius: 6px; background: linear-gradient(#ffd3e8, #f7b6d6); box-shadow: 0 3px 0 rgba(200,90,150,.2); }
  .ck-layer { position: absolute; inset: 0; z-index: 5; pointer-events: none; transition: transform .38s ease, opacity .38s ease; }
  .ck-layer > * { pointer-events: auto; }
  .ck-layer > .ck-pt, .ck-layer > .ck-puff, .ck-layer > .ck-stream, .ck-layer > .bp, .ck-layer > .ck-np { pointer-events: none; }
  .ck-layer.out { transform: translateX(-38%); opacity: 0; }
  .ck-layer.out > * { pointer-events: none; }
  .ck-layer.in { transform: translateX(38%); opacity: 0; transition: none; }
  .ck-el { position: absolute; z-index: 3; }
  .ck-el > svg, .ck-np > svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .ck-np { position: absolute; z-index: 3; }
  .ck-ti { width: 100%; height: 100%; transition: transform .25s ease; transform-origin: 50% 50%; }
  .ck-ti svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .tool.tilt .ck-ti { transform: rotate(var(--tilt, -110deg)); }
  .tool.stir .ck-ti { animation: ckstir .25s linear infinite; }
  @keyframes ckstir { 25% { transform: rotate(-8deg) translateX(-3px); } 75% { transform: rotate(8deg) translateX(3px); } }
  .tool.wob .ck-ti { animation: ckwob .25s ease; }
  @keyframes ckwob { 30% { transform: rotate(-14deg); } 70% { transform: rotate(10deg); } }
  .tool.gone, .ck-gone { display: none !important; }
  /* nothing pops in or out: tools dim, fade and grow back smoothly */
  .ck-layer .tool { transition: opacity .4s ease, filter .4s ease; }
  .ck-layer .tool.back { transition: transform .28s ease, opacity .4s ease, filter .4s ease; }
  .ck-vanish { opacity: 0 !important; scale: .85; transition: opacity .3s ease, scale .3s ease !important; pointer-events: none !important; }
  .ck-fin { animation: ckFin .45s ease-out backwards; }
  @keyframes ckFin { from { opacity: 0; } }
  .ck-fout { opacity: 0 !important; transition: opacity .3s ease !important; pointer-events: none !important; }
  .ck-layer.fade { opacity: 0; transition: opacity .26s ease; }
  .ck-layer.fade > * { pointer-events: none; }
  .ck-flm { opacity: 0; transform: scale(.55); transition: opacity .4s ease, transform .4s ease; }
  .ck-flm.on { opacity: 1; transform: none; }
  .ck-ghostp { opacity: .32; }
  .ck-fade { transition: opacity .45s ease; }
  .ck-bar { position: absolute; z-index: 12; width: 96px; height: 14px; margin: -7px 0 0 -48px; border-radius: 8px; background: rgba(255,255,255,.92); box-shadow: 0 0 0 3px #ffb3d9; overflow: hidden; pointer-events: none !important; opacity: 0; transition: opacity .4s ease; }
  .ck-bar.on { opacity: 1; }
  .ck-bar i { position: absolute; inset: 0; background: linear-gradient(90deg, #ff8fc7, #ffd24a); transform-origin: 0 50%; transform: scaleX(0); transition: transform .15s linear; }
  .ck-hotl { position: absolute; inset: 0; opacity: 0; transition: opacity .5s ease; pointer-events: none; }
  .ck-hotl.on { opacity: 1; }
  .ck-hotl svg { width: 100%; height: 100%; display: block; overflow: visible; }
  /* glow without a filter (a filter around animating parts is redrawn every frame on older iPads) */
  .ckg { animation: ckglow 1s ease-in-out infinite; }
  .ckg::before { content: ''; position: absolute; inset: -16%; z-index: -1; border-radius: 50%; background: radial-gradient(closest-side, rgba(255,224,102,.9), rgba(255,224,102,0)); pointer-events: none; }
  .ck-card.ckg::before { display: none; }
  @keyframes ckglow { 50% { scale: 1.08; } }
  .ck-chef { position: absolute; z-index: 4; pointer-events: none; }
  .ck-chef svg, .ck-diner svg { width: 100%; height: 100%; overflow: visible; }
  .ck-fx, .ck-br { transform-box: view-box; transform-origin: 150px 340px; }
  .ck-br { animation: ckbreathe 3.4s ease-in-out infinite; }
  @keyframes ckbreathe { 50% { transform: scale(1.012, .99); } }
  .ck-fx.hop { animation: ckhop .5s ease; }
  @keyframes ckhop { 35% { transform: translateY(-14px); } }
  .ck-fx.bighop { animation: ckbig .9s ease; }
  @keyframes ckbig { 25% { transform: translateY(-46px) scale(1.03, .97); } 50% { transform: translateY(0) scale(1.04, .94); } 70% { transform: translateY(-16px); } }
  .ck-fx.giggle { animation: ckgig .9s ease; }
  @keyframes ckgig { 10%, 30%, 50%, 70%, 90% { transform: translateY(-5px) rotate(-1.5deg); } 20%, 40%, 60%, 80% { transform: translateY(0) rotate(1.5deg); } }
  .ck-fx.munch { animation: ckmunch .2s ease; }
  @keyframes ckmunch { 50% { transform: scale(1.012, .985); } }
  .ck-arm { transform-box: view-box; }
  .ck-arm.bounce { animation: ckbounce .4s ease-in-out infinite alternate; }
  .ck-arm.bounce.rev { animation-direction: alternate-reverse; }
  @keyframes ckbounce { from { transform: translateY(6px); } to { transform: translateY(-6px) rotate(4deg); } }
  .ck-diner { position: absolute; z-index: 3; pointer-events: none; }
  .ck-table { position: absolute; left: -2%; right: -2%; bottom: 0; z-index: 4; border-radius: 26px 26px 0 0; border-top: 12px solid #ff9fd0;
    background: repeating-conic-gradient(#ffd3e8 0 25%, #fff 0 50%) 0 0 / 46px 46px; box-shadow: 0 -6px 16px rgba(120,60,140,.18); }
  .ck-table i { position: absolute; left: 0; right: 0; top: 0; height: 16px; background: linear-gradient(rgba(255,255,255,.7), transparent); }
  .ck-pt { position: absolute; z-index: 9; pointer-events: none; }
  .ck-dot { width: 7px; height: 7px; border-radius: 50%; background: #fffdf5; }
  .ck-grain { width: 5px; height: 5px; border-radius: 2px; background: #fff; box-shadow: 0 0 0 1px #cfd3e6; }
  .ck-drop { width: 13px; height: 16px; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; box-shadow: inset -2px -2px 0 rgba(0,0,0,.15); }
  .ck-spr { width: 8px; height: 3px; border-radius: 2px; }
  .ck-puff { position: absolute; border-radius: 50%; z-index: 9; pointer-events: none; filter: blur(1.5px); }
  .ck-conf { position: absolute; width: 9px; height: 14px; border-radius: 2px; z-index: 30; pointer-events: none; }
  .ck-stream { position: absolute; z-index: 6; width: 11px; border-radius: 0 0 8px 8px; opacity: 0; pointer-events: none; box-shadow: inset -3px 0 0 rgba(0,0,0,.08); transition: opacity .15s ease; }
  .ck-stream.on { opacity: 1; }
  .ck-card { position: absolute; z-index: 6; border-radius: 50%; border: 6px solid #fff; display: grid; place-items: center; cursor: pointer; touch-action: manipulation;
    box-shadow: 0 7px 0 rgba(150,90,170,.25), 0 10px 18px rgba(120,60,140,.18); transition: transform .2s, opacity .3s; }
  .ck-card span { font-size: var(--fs, 48px); line-height: 1; filter: drop-shadow(0 3px 0 rgba(0,0,0,.12)); pointer-events: none; }
  .ck-card:active { transform: scale(.94); }
  .ck-card.pickd { animation: ckpick .7s ease; z-index: 8; }
  @keyframes ckpick { 30% { transform: scale(1.3) rotate(-8deg); } 60% { transform: scale(1.15) rotate(6deg); } }
  .ck-card.fade { opacity: .25; transform: scale(.85); }
  .ck-card.ckg { filter: none; box-shadow: 0 7px 0 rgba(150,90,170,.25), 0 0 0 9px #ffe066, 0 0 26px 10px rgba(255,224,102,.8); animation: ckcard 1.1s ease-in-out infinite; }
  @keyframes ckcard { 50% { scale: 1.08; } }
  .ck-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: ckflick .18s ease-in-out infinite alternate; }
  @keyframes ckflick { to { transform: scaleY(1.25) scaleX(.9); } }
  .ck-spin { transform-box: fill-box; transform-origin: 50% 50%; animation: ckspin .45s linear infinite; }
  @keyframes ckspin { to { transform: rotate(360deg); } }
  .ck-buzz { animation: ckbuzz .07s linear infinite alternate; }
  @keyframes ckbuzz { from { transform: translate(-1.5px, .5px); } to { transform: translate(1.5px, -.5px); } }
  .ck-jump { animation: ckjump .6s cubic-bezier(.3,1.5,.5,1); }
  @keyframes ckjump { 40% { transform: translateY(-40px) scale(1.06); } }
  .ck-flipa { animation: ckflip .7s ease-in-out; }
  @keyframes ckflip { 0% { transform: translateY(0) scaleY(1); } 45% { transform: translateY(-90px) scaleY(-1); } 100% { transform: translateY(0) scaleY(1); } }
  .ck-in { animation: ckin .45s cubic-bezier(.3,1.6,.5,1); }
  @keyframes ckin { from { transform: scale(.3) translateY(-30px); opacity: 0; } }
  .ck-knob, .ck-lever, .ck-switch, .ck-ohand { cursor: grab; touch-action: none; }
  .karr { opacity: 0; transition: opacity .4s ease; }
  .ck-knob.rev > svg { transform: scaleX(-1); }
  .ck-knob.ckg .karr { opacity: 1; animation: ckarr 1.4s ease-in-out infinite; transform-box: view-box; transform-origin: 30px 30px; }
  @keyframes ckarr { 0% { transform: rotate(-40deg); opacity: 0; } 30% { opacity: 1; } 100% { transform: rotate(40deg); opacity: 0; } }
  .ck-knob.ckg .kw { animation: ckknob 1.4s ease-in-out infinite; transform-box: view-box; transform-origin: 30px 30px; }
  @keyframes ckknob { 50% { transform: rotate(28deg); } }
  /* every tool is alive: a gentle bob while it waits, a squash when it is picked up */
  .ck-layer .tool:not(.ck-keep) > .ck-ti > svg, .ck-layer .tool:not(.ck-keep) > svg { transform-origin: 50% 70%; animation: ckidle 2.6s ease-in-out infinite; filter: drop-shadow(0 6px 6px rgba(90, 40, 110, .22)); }
  .ck-layer .tool.held > .ck-ti > svg, .ck-layer .tool.held > svg, .lowfx .ck-layer .tool > .ck-ti > svg, .lowfx .ck-layer .tool > svg { filter: none; }
  .ck-layer .tool:nth-child(2n) > .ck-ti > svg { animation-delay: -1.2s; }
  .ck-layer .tool.held > .ck-ti > svg, .ck-layer .tool.held > svg { animation: ckgrab .35s ease-out; }
  .ck-layer .tool.off > .ck-ti > svg, .ck-layer .tool.off > svg, .lowfx .ck-layer .tool:not(.held) > .ck-ti > svg, .lowfx .ck-layer .tool:not(.held) > svg,
  .lowfx .ck-knob .karr, .lowfx .ck-knob .kw { animation: none; }
  @keyframes ckidle { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-5px) rotate(2deg); } }
  @keyframes ckgrab { 40% { transform: scale(1.1, .9); } 75% { transform: scale(.96, 1.04); } }
  .ck-btn { cursor: pointer; touch-action: none; }
  .ck-hot { filter: drop-shadow(0 0 10px rgba(255,140,60,.75)); animation: ckhot .8s ease-in-out infinite alternate; }
  @keyframes ckhot { to { scale: 1.015; } }
  @keyframes ckfade { to { opacity: .55; } }
  @media (max-width: 460px) { #s-cook .steps { gap: 3px; margin-left: 2px; } #s-cook .steps i { width: 36px; height: 36px; font-size: 19px; } #s-cook .topbar { gap: 4px; } }
  `);

  /* ================= art: things to chop (each food in a 200x100 box) ================= */
  const FOOD = {
    tomato: {
      x0: 62, x1: 138, cy: 54, face: '#ff8f80', ry: x => Math.sqrt(Math.max(0, 42 * 42 - (x - 100) * (x - 100))) * .92,
      art: () => oc(100, 54, 42, '#ff4d4d') + shine(84, 38, 11, 7) + o('M100,18 L90,8 L97,15 L84,13 L100,22 L116,13 L103,15 L110,8 Z', '#4fae5a'),
      piece: () => oc(0, 0, 11, '#ff4d4d') + C(0, 0, 8, '#ff8f80') + [0, 72, 144, 216, 288].map(a => E(Math.cos(a / 57.3) * 4.5, Math.sin(a / 57.3) * 4.5, 1.3, 2, '#ffe08a')).join(''),
    },
    cucumber: {
      x0: 34, x1: 170, cy: 50, face: '#dcf6bc', ry: () => 22,
      art: () => o('M18,50 Q18,26 46,26 L158,26 Q184,26 184,50 Q184,74 158,74 L46,74 Q18,74 18,50Z', '#3f9e4a') + L('M44,36 L160,36 M50,62 L150,62', '#6cc070', 3, 'opacity=".7"') + shine(70, 33, 26, 3, .4),
      piece: () => oc(0, 0, 11, '#3f9e4a') + C(0, 0, 8.5, '#dcf6bc') + [0, 90, 180, 270].map(a => E(Math.cos(a / 57.3) * 3.5, Math.sin(a / 57.3) * 3.5, 1.2, 1.8, '#9fd68a')).join(''),
    },
    carrot: {
      x0: 46, x1: 172, cy: 50, face: '#ffbe70', ry: x => clamp(14 - (x - 44) / 140 * 9, 4, 14),
      art: () => L('M28,48 Q10,30 12,20 M28,50 Q6,50 4,40 M28,52 Q12,66 6,66', '#4fae5a', 6) + o('M24,50 Q26,36 44,36 L182,46 Q190,50 182,54 L44,64 Q26,64 24,50Z', '#ff8a2a') + L('M70,42 L76,46 M110,44 L104,48 M140,47 L146,50 M90,58 L96,55', '#e0661a', 2),
      piece: () => oc(0, 0, 10, '#ff8a2a') + C(0, 0, 6, '#ffbe70'),
    },
    mushroom: {
      x0: 56, x1: 144, cy: 52, face: '#fff3dc', ry: x => Math.max(8, 36 - Math.abs(x - 100) * .4),
      art: () => o('M82,56 L80,90 Q100,96 120,90 L118,56Z', '#fff3dc') + o('M44,58 Q44,12 100,12 Q156,12 156,58 Q100,68 44,58Z', '#d4a679') + [[72, 34, 6], [100, 24, 7], [128, 36, 6], [96, 46, 4]].map(([x, y, r]) => E(x, y, r, r * .7, '#f2d6b4')).join('') + shine(70, 26, 10, 5, .35),
      piece: () => o('M-3,2 L-4,10 Q0,12 4,10 L3,2Z', '#fff3dc') + o('M-11,3 Q-11,-10 0,-10 Q11,-10 11,3 Q0,6 -11,3Z', '#d4a679'),
    },
    pepper: {
      x0: 50, x1: 150, cy: 52, face: '#d4f7c0', ry: x => Math.max(10, 34 - Math.abs(x - 100) * .3),
      art: () => o('M36,46 Q34,18 66,20 Q100,8 134,20 Q166,18 164,46 Q168,76 140,86 Q100,94 60,86 Q32,76 36,46Z', '#4fc36a') + o('M96,14 Q96,2 108,0 L112,6 Q102,8 104,16Z', '#3a8a40') + L('M80,24 Q76,56 82,84 M120,24 Q124,56 118,84', '#3aa856', 3, 'opacity=".6"') + shine(62, 34, 12, 7, .4),
      piece: () => C(0, 0, 9, 'none', '#3a9a50', 'stroke-width="7"') + C(0, 0, 9, 'none', '#5fd07a', 'stroke-width="3.5"'),
    },
  };
  // a food cut into pieces at the given x positions; pieces drift apart by `spread`
  function cutFood(key, cuts, spread) {
    const f = FOOD[key], cs = [-60, ...cuts.slice().sort((a, b) => a - b), 260], n = cs.length - 1, idp = uid('cut');
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = cs[i], b = cs[i + 1], dx = (i - (n - 1) / 2) * spread, rot = n > 1 ? (i - (n - 1) / 2) * spread * .4 : 0;
      s += `<clipPath id="${idp}_${i}"><rect x="${a}" y="-30" width="${b - a}" height="160"/></clipPath>`;
      s += `<g transform="translate(${dx.toFixed(1)} 0) rotate(${rot.toFixed(1)} ${(a + b) / 2} 60)"><g clip-path="url(#${idp}_${i})">${f.art()}` +
        (i > 0 ? E(a, f.cy, 5, f.ry(a), f.face, shade(f.face, -0.15)) : '') + (i < n - 1 ? E(b, f.cy, 5, f.ry(b), f.face, shade(f.face, -0.15)) : '') + '</g></g>';
    }
    return `<svg viewBox="0 0 200 100">${s}</svg>`;
  }
  const piece = (key, x, y, s = 1, rot = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot | 0}) scale(${s})">${FOOD[key].piece()}</g>`;
  // a little heap of chopped pieces (100x100)
  const heapSvg = (key, n = 7, seed = 3) => { const r = seeded(seed); let s = ''; for (let i = 0; i < n; i++) s += piece(key, 26 + r() * 48, 40 + r() * 34, 1.35, r() * 360); return `<svg viewBox="0 0 100 100">${s}</svg>`; };

  /* ================= art: tools & ingredients ================= */
  const ART = {
    board: () => `<svg viewBox="0 0 300 200">${R(6, 14, 288, 182, 30, 'rgba(120,60,90,.18)')}${orr(4, 6, 280, 180, 30, '#f2c58c', 'stroke-width="4"')}${R(18, 20, 252, 152, 22, '#f7d4a4')}${L('M40,60 Q140,52 250,62 M36,110 Q150,100 254,112 M44,150 Q140,144 240,152', '#e8b878', 3, 'opacity=".7"')}${oc(250, 40, 10, '#e2ad70')}${C(250, 40, 6, '#fff6ea')}</svg>`,
    // a kitchen knife lying on its side: handle on the right (where the finger holds it), tip to the left, sharp edge facing down
    knife: () => `<svg viewBox="0 0 170 60">${orr(110, 17, 58, 26, 12, '#ff8fc7', 'stroke-width="3"')}${[126, 142, 156].map(x => C(x, 30, 3, '#ffd3e8')).join('')}${orr(102, 13, 11, 34, 4, '#c9a7ff')}${P('M104,14 L32,14 Q12,15 3,23 Q12,44 40,48 L104,48 Z', '#eef2fa', '#9aa4bc', 'stroke-width="3"')}${L('M34,20 L98,20', '#ffffff', 4, 'opacity=".9"')}${L('M42,43.5 L100,43.5', '#c8d0e2', 2, 'opacity=".9"')}</svg>`,
    pin: () => `<svg viewBox="0 0 240 60">${orr(4, 22, 36, 16, 8, '#ff8fc7', 'stroke-width="3"')}${orr(200, 22, 36, 16, 8, '#ff8fc7', 'stroke-width="3"')}${orr(36, 6, 168, 48, 24, '#f2d2a6', 'stroke-width="3"')}${L('M52,16 L188,16', '#ffffff', 5, 'opacity=".6"')}</svg>`,
    ladle: col => `<svg viewBox="0 0 70 160">${orr(29, 2, 12, 100, 6, '#c9a7ff', 'stroke-width="3"')}${P('M8,110 Q8,150 35,152 Q62,150 62,110 Z', '#dfe5f1', '#9aa4bc', 'stroke-width="3"')}${col ? E(35, 112, 25, 6, col) : ''}${E(35, 110, 27, 7, 'none', '#9aa4bc', 'stroke-width="3"')}</svg>`,
    shaker: () => `<svg viewBox="0 0 70 100">${o('M14,30 L56,30 L58,92 Q35,98 12,92 Z', '#fff7d0')}${[[24, 50], [40, 62], [30, 76], [46, 82], [22, 64]].map(([x, y]) => R(x, y, 8, 4, 2, '#ffd24a')).join('')}${o('M12,14 Q35,4 58,14 L58,32 L12,32 Z', '#ffcf4a')}${[22, 30, 38, 46].map(x => C(x, 20, 2.2, '#b9850a')).join('')}${L('M18,38 L18,86', '#ffffff', 3, 'opacity=".7"')}</svg>`,
    log: () => `<svg viewBox="0 0 130 64">${orr(14, 12, 104, 40, 20, '#c98a5a', 'stroke-width="3"')}${L('M30,24 Q60,20 92,26 M28,38 Q62,42 96,36', '#a8693f', 3)}${E(108, 32, 14, 19, '#f2c58e', '#a8693f', 'stroke-width="3"')}${E(108, 32, 7, 10, 'none', '#c98a5a', 'stroke-width="2.5"')}${P('M46,12 Q50,2 58,4 Q54,10 56,13Z', '#8be07a', '#5aa05a', 'stroke-width="2"')}</svg>`,
    peel: () => `<svg viewBox="0 0 160 240">${orr(68, 120, 24, 116, 10, '#d9a066', 'stroke-width="3"')}${o('M10,70 Q10,8 80,8 Q150,8 150,70 Q150,128 96,132 L64,132 Q10,128 10,70Z', '#f0c58e')}${L('M30,40 Q80,26 130,40', '#ffffff', 4, 'opacity=".45"')}</svg>`,
    whisk: () => `<svg viewBox="0 0 60 150">${orr(21, 2, 18, 62, 9, '#ff9fd0')}${orr(19, 58, 22, 9, 4, '#d9dfeb')}${['18', '11', '4'].map(rx => `<ellipse cx="30" cy="104" rx="${rx}" ry="42" fill="none" stroke="#aab4c8" stroke-width="3.4"/>`).join('')}${L('M26,10 L26,56', '#ffffff', 3, 'opacity=".5"')}</svg>`,
    spoon: () => `<svg viewBox="0 0 50 160">${orr(19, 2, 12, 110, 6, '#e8b070', 'stroke-width="3"')}${oe(25, 132, 17, 25, '#f0c58e')}${E(21, 126, 5, 10, '#ffffff', '', 'opacity=".4"')}</svg>`,
    saladSpoons: () => `<svg viewBox="0 0 90 160"><g transform="rotate(-10 45 80)">${orr(22, 4, 10, 100, 5, '#7de3c4', 'stroke-width="3"')}${oe(27, 128, 16, 24, '#a6f0d8')}</g><g transform="rotate(10 45 80)">${orr(58, 4, 10, 100, 5, '#7de3c4', 'stroke-width="3"')}${oe(63, 128, 16, 24, '#a6f0d8')}${[[56, 120], [63, 128], [70, 120], [63, 138]].map(([x, y]) => C(x, y, 2.6, '#5fbf9f')).join('')}</g></svg>`,
    spatula: () => `<svg viewBox="0 0 70 170">${orr(29, 2, 12, 96, 6, '#ff8fc7', 'stroke-width="3"')}${orr(26, 92, 18, 14, 4, '#d9dfeb')}${o('M8,104 L62,104 L66,164 Q35,170 4,164 Z', '#ffd84a')}${L('M22,114 L20,156 M35,114 L35,158 M48,114 L50,156', '#e0b020', 3)}</svg>`,
    // a butter knife held flat for spreading: handle on the right, round blade to the left, butter on its lower edge
    butterKnife: () => `<svg viewBox="0 0 160 50">${orr(90, 15, 68, 20, 10, '#7cc8ff', 'stroke-width="3"')}${P('M92,16 L22,17 Q4,18 4,28 Q4,38 22,38 L92,36 Z', '#eef2fa', '#9aa4bc', 'stroke-width="3"')}${L('M24,22 L86,21', '#ffffff', 3, 'opacity=".9"')}${E(26, 37, 13, 6, '#fff2a8', '#e6cf6a', 'stroke-width="1.5" opacity=".95"')}</svg>`,
    egg: () => `<svg viewBox="0 0 80 100">${oe(40, 54, 25, 32, '#fff6e4')}${shine(31, 40, 5, 9)}<g class="ck1" opacity="0">${L('M18,52 L26,47 L31,55 L38,48', '#b89a6a', 2.2)}</g><g class="ck2" opacity="0">${L('M38,48 L45,56 L52,47 L61,53', '#b89a6a', 2.2)}</g></svg>`,
    milk: () => `<svg viewBox="0 0 80 100">${o('M22,24 L58,24 L62,92 Q40,98 18,92 Z', '#ffffff')}${o('M22,24 L28,10 L52,10 L58,24 Z', '#7cc8ff')}${o('M24,10 L18,4 L30,6 Z', '#7cc8ff')}${o('M27,46 Q40,36 53,46 L53,72 Q40,78 27,72 Z', '#d6efff')}${P('M40,50 Q46,58 40,64 Q34,58 40,50Z', '#7cc8ff')}</svg>`,
    flour: () => `<svg viewBox="0 0 80 100">${o('M14,22 L66,22 L70,94 Q40,99 10,94 Z', '#f4e6c8')}${o('M14,22 L20,8 L60,8 L66,22 Z', '#e9d7b0')}${C(40, 58, 18, '#ffffff', '#e0cfa8')}${L('M40,70 V46 M40,52 l-6,-6 M40,52 l6,-6 M40,60 l-6,-6 M40,60 l6,-6', '#e0a526', 2.6)}</svg>`,
    sugar: () => `<svg viewBox="0 0 80 100">${o('M12,24 L68,24 L68,94 L12,94 Z', '#a6d8ff')}${o('M12,24 L24,10 L56,10 L68,24 Z', '#c9e8ff')}${o('M28,46 L44,40 L58,46 L58,64 L42,70 L28,64 Z', '#ffffff')}${L('M28,46 L42,52 L58,46 M42,52 V70', '#cfd8ee', 2)}</svg>`,
    chips: () => `<svg viewBox="0 0 80 100">${o('M12,20 L68,20 L72,94 Q40,99 8,94 Z', '#ffb38a')}${o('M12,20 L18,8 L62,8 L68,20 Z', '#ff9a6a')}${C(40, 58, 20, '#fff1e6', '#e0a080')}${[[34, 52], [46, 54], [38, 64], [48, 66], [30, 62]].map(([x, y]) => P(`M${x - 4},${y + 3} L${x},${y - 4} L${x + 4},${y + 3}Z`, '#6b3e22')).join('')}</svg>`,
    bottle: (liq, cap, pic = '') => `<svg viewBox="0 0 80 110">${o('M22,40 Q22,30 32,28 L32,14 L48,14 L48,28 Q58,30 58,40 L58,100 Q40,106 22,100 Z', '#f2fbff')}${P('M24,56 L56,56 L56,99 Q40,104 24,99 Z', liq)}${orr(30, 4, 20, 12, 3, cap)}${C(40, 76, 11, '#ffffff', '#e8d6e2')}${pic}${L('M28,38 L28,94', '#ffffff', 3, 'opacity=".6"')}</svg>`,
    pasta: () => `<svg viewBox="0 0 70 120">${Array.from({ length: 9 }, (_, i) => L(`M${16 + i * 4.5},6 L${22 + i * 3.4},114`, '#f6d36a', 4)).join('')}${orr(12, 50, 46, 18, 8, '#7cc8ff', 'stroke-width="3"')}${at(HEART, 35, 59, 8, '#ffffff')}</svg>`,
    mitt: () => `<svg viewBox="0 0 100 110">${o('M24,96 L24,40 Q24,10 50,10 Q74,10 74,36 L74,52 Q90,40 94,56 Q96,70 76,82 L76,96 Z', '#ff8fc7')}${o('M18,92 L82,92 L82,108 L18,108 Z', '#ffe066')}${at(HEART, 48, 50, 22, '#ffffff')}</svg>`,
    jar: () => `<svg viewBox="0 0 80 100">${o('M16,28 L64,28 L64,90 Q40,98 16,90 Z', '#eef8ff')}${Array.from({ length: 22 }, (_, i) => `<rect x="${20 + (i * 37) % 40}" y="${46 + (i * 13) % 40}" width="7" height="2.6" rx="1.3" fill="${SPRC[i % SPRC.length]}" transform="rotate(${(i * 47) % 180} ${23 + (i * 37) % 40} ${47 + (i * 13) % 40})"/>`).join('')}${o('M12,12 L68,12 L68,30 L12,30 Z', '#ff9fd0')}${[24, 34, 46, 56].map(x => C(x, 20, 2.4, '#c2407e')).join('')}</svg>`,
    straw: () => `<svg viewBox="0 0 40 160">${R(14, 4, 12, 152, 6, '#ffffff', '#ff6fb5', 'stroke-width="2.5"')}${L('M14,20 L26,32 M14,44 L26,56 M14,68 L26,80 M14,92 L26,104 M14,116 L26,128 M14,140 L26,152', '#ff6fb5', 5)}</svg>`,
    strawberry: () => `<svg viewBox="0 0 80 80">${o('M40,72 C22,62 12,40 20,28 C26,20 54,20 60,28 C68,40 58,62 40,72Z', '#ff3f6a')}${[[32, 38], [46, 38], [38, 50], [50, 52], [30, 54], [40, 62]].map(([x, y]) => E(x, y, 1.4, 2.2, '#ffe27a')).join('')}${o('M24,26 L32,16 L40,24 L48,16 L56,26 Q40,32 24,26Z', '#4fc36a')}${shine(30, 34, 3, 5, .5)}</svg>`,
    banana: () => `<svg viewBox="0 0 80 80">${o('M12,30 Q16,66 54,66 Q70,64 72,54 Q46,58 30,40 Q22,30 20,22 Z', '#ffd84a')}${o('M14,22 L20,20 L22,28 L16,30Z', '#8a6a2a')}${L('M26,40 Q40,56 64,58', '#f0b820', 2.4)}</svg>`,
    berries: () => `<svg viewBox="0 0 80 80">${[[28, 46], [50, 44], [38, 30], [40, 56], [58, 28], [20, 30]].map(([x, y]) => oc(x, y, 11, '#5a6cff') + C(x + 3, y - 3, 3, '#a9b4ff') + P(`M${x - 3},${y - 9} l3,3 l3,-3`, 'none', '#3a3a9a')).join('')}</svg>`,
    bread: (toast = 0, butter = 0) => { const c = mix('#fff1d0', '#e7a04e', toast), cr = mix('#e0a868', '#a85a20', toast); return `<svg viewBox="0 0 100 100">${o('M14,40 Q8,10 34,12 Q50,0 66,12 Q92,10 86,40 L84,90 Q50,96 16,90 Z', cr)}${P('M22,42 Q18,20 38,20 Q50,10 62,20 Q82,20 78,42 L76,84 Q50,88 24,84 Z', c)}${butter > 0 ? P('M26,44 Q24,26 40,26 Q50,18 60,26 Q76,26 74,44 L72,78 Q50,82 28,78 Z', '#fff2a0', '', `opacity="${(butter * .8).toFixed(2)}"`) + E(46, 40, 10 * butter, 4 * butter, '#ffffff', '', 'opacity=".5"') : ''}${toast > .3 ? L('M30,40 L70,40 M30,56 L70,56 M30,72 L70,72', shade(c, -0.12), 3, `opacity="${(toast * .5).toFixed(2)}"`) : ''}</svg>`; },
    cheese: () => `<svg viewBox="0 0 100 100">${o('M10,22 L90,22 L88,82 L12,82 Z', '#ffd84a')}${[[30, 40, 7], [62, 36, 5], [70, 64, 8], [36, 66, 5]].map(([x, y, r]) => oc(x, y, r, '#f0bc20')).join('')}</svg>`,
    lettuce: () => `<svg viewBox="0 0 100 100">${o('M10,54 Q8,30 28,30 Q34,14 50,22 Q66,12 74,30 Q94,30 90,54 Q96,70 76,74 Q64,88 50,78 Q36,88 24,74 Q4,70 10,54Z', '#8be07a')}${L('M50,26 L50,76 M50,44 L32,36 M50,44 L68,36 M50,60 L30,56 M50,60 L70,56', '#5fbf5a', 3)}</svg>`,
    tomSlices: () => `<svg viewBox="0 0 100 100">${piece('tomato', 30, 50, 1.9)}${piece('tomato', 70, 50, 1.9)}</svg>`,
  };
  const SPRC = ['#ff4d6d', '#ffd84a', '#7cc8ff', '#7de3c4', '#9b6bff', '#ffffff', '#ff9a3c'];

  // shared plate art
  const plateSvg = () => `<svg viewBox="0 0 200 88" preserveAspectRatio="none">${E(100, 48, 97, 38, 'rgba(120,60,140,.15)')}${E(100, 43, 97, 38, '#ffffff', '#e7b6cf', 'stroke-width="3"')}${E(100, 45, 70, 25, '#fff4fa', '#f6d6e8', 'stroke-width="2"')}${E(100, 43, 88, 33, 'none', '#ffc4e1', 'stroke-width="3" stroke-dasharray="3 9"')}</svg>`;

  /* a mixing bowl (200x160). B = { adds: [{kind, col, f, n}], mix, swirl, bat, extra(), bc } */
  function bowlSvg(B, id) {
    const bc = B.bc || '#9fd6ff', bo = ol(bc), m = B.mix || 0, op = `opacity="${(1 - m).toFixed(2)}"`;
    let c = '';
    (B.adds || []).forEach((a, i) => {
      const f = a.f; if (!(f > 0)) return;
      const sx = [72, 128, 100, 56, 146][i % 5], sy = [50, 50, 56, 46, 46][i % 5];
      if (a.kind === 'egg') for (let k = 0; k < (a.n || 1); k++) c += `<g ${op}>${E(sx + k * 22, sy + k * 3, 15, 6, '#fffbea', '#eadfb0')}${C(sx + k * 22, sy - 1 + k * 3, 6.5, '#ffc928', '#e0a010')}</g>`;
      else if (a.kind === 'grains') c += `<path d="M${sx - 30 * f},${sy + 4} Q${sx - 10 * f},${sy + 4 - 32 * f} ${sx},${sy + 4 - 28 * f} Q${sx + 10 * f},${sy + 4 - 32 * f} ${sx + 30 * f},${sy + 4} Z" fill="${a.col}" stroke="${shade(a.col, -0.12)}" stroke-width="2" ${op}/>`;
      else if (a.kind === 'chunks') { const r = seeded(7 + i); for (let k = 0; k < 16 * f; k++) c += P(`M${sx - 30 + r() * 60},${sy + 2 - r() * 10} l4,-7 l4,7z`, a.col, '', op); }
      else c += E(100, 48, 30 + 50 * f, 7 + 11 * f, a.col, shade(a.col, -0.1), op);
    });
    if (m > 0) {
      const bat = B.bat || '#fff0c4';
      c += E(100, 46, 84, 21, bat, '', `opacity="${Math.min(1, m * 1.5).toFixed(2)}"`);
      let d = ''; for (let i = 0; i <= 44; i++) { const t = i / 44, a = t * Math.PI * 4.5, r = 6 + 66 * t; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r).toFixed(1); }
      c += `<g transform="translate(100 46) scale(1 .25) rotate(${((B.swirl || 0) * 57.3).toFixed(0)})" opacity="${(.25 + .45 * m).toFixed(2)}"><path d="${d}" fill="none" stroke="${shade(bat, .45)}" stroke-width="7" stroke-linecap="round"/></g>`;
      if (B.chunk) { const r = seeded(11); for (let k = 0; k < 14 * m; k++) c += P(`M${36 + r() * 128},${40 + r() * 14} l4,-6 l4,6z`, B.chunk); }
    }
    if (B.extra) c += B.extra();
    return `<svg viewBox="0 0 200 160"><defs><clipPath id="${id}"><path d="M8,40 A92,24 0 0 0 192,40 L192,-60 L8,-60 Z"/></clipPath></defs>` +
      E(100, 40, 92, 24, shade(bc, .6), bo, 'stroke-width="3"') + `<g clip-path="url(#${id})">${c}</g>` +
      P('M8,40 A92,24 0 0 0 192,40 Q190,142 100,152 Q10,142 8,40 Z', bc, bo, 'stroke-width="3"') +
      [[40, 82], [72, 104], [104, 116], [138, 104], [166, 80], [56, 120], [124, 136], [154, 122]].map(([x, y]) => C(x, y, 5, '#ffffff', '', 'opacity=".7"')).join('') +
      P('M8,40 A92,24 0 0 0 192,40', 'none', shade(bc, .45), 'stroke-width="4"') + L('M24,64 Q34,108 70,132', '#ffffff', 5, 'opacity=".5"') + '</svg>';
  }

  /* ================= art: dishes ================= */
  // pizza (200x200). Z = { roll, sauce, cheese, tops: [{k, x, y, r}], bake }
  function pizzaG(Z) {
    const rr = 30 + 58 * Z.roll, b = Z.bake || 0;
    const crust = b <= 1 ? mix('#f7e2b0', '#e6a04c', b) : mix('#e6a04c', '#c07a34', (b - 1) / .4);
    let s = E(100, 106, rr + 4, (rr + 4) * (.25 + .75 * Z.roll) * .95 + 4, 'rgba(120,60,90,.18)');
    const ry = rr * (.72 + .28 * Z.roll);
    s += oe(100, 100, rr, ry, crust) + E(100, 100 - (1 - Z.roll) * 6, rr * .86, ry * .86, mix(crust, '#fff3d6', .35 * (1 - b * .6)));
    if (Z.roll < 1) s += shine(100 - rr * .35, 100 - ry * .45, rr * .3 * (1 - Z.roll * .7), ry * .16, .5);
    if (Z.sauce > 0) {
      const rs = (rr - 12) * Z.sauce; let d = '';
      for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, k = 1 + .06 * Math.sin(a * 5 + 1); d += (i ? 'L' : 'M') + (100 + Math.cos(a) * rs * k).toFixed(1) + ',' + (100 + Math.sin(a) * rs * k * ry / rr).toFixed(1); }
      s += P(d + 'Z', mix('#e8463e', '#c8321e', b * .6), '');
    }
    if (Z.cheese > 0) {
      const r = seeded(5), n = Math.round(Z.cheese * 54), cc = mix('#fff3b0', '#ffcf4a', b);
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * (rr - 18), x = 100 + Math.cos(a) * d, y = 100 + Math.sin(a) * d * ry / rr;
        s += b > .35 ? E(x, y, 5 + 5 * Math.min(1, b), 3.5 + 3 * Math.min(1, b), cc, '', 'opacity=".95"') : `<rect x="${(x - 5).toFixed(1)}" y="${(y - 1.5).toFixed(1)}" width="10" height="3" rx="1.5" fill="${cc}" transform="rotate(${(r() * 180) | 0} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      }
    }
    (Z.tops || []).forEach(t => { s += piece(t.k, 100 + t.x * (rr - 16), 100 + t.y * (rr - 16) * ry / rr, 1.5, t.r); });
    return s;
  }
  const pizzaSvg = Z => `<svg viewBox="0 0 200 200">${pizzaG(Z)}</svg>`;

  // pancakes seen from the top (in the pan) - c = cooked amount of the side we see
  const pcol = c => c <= 1 ? mix('#fbe6a8', '#e8a24a', c) : mix('#e8a24a', '#b8692a', (c - 1) / .5);
  function pancakeTop(c, size, bubbles) {
    const col = pcol(c), r = 46 * size;
    let s = oe(50, 50, r, r, col) + E(50 - r * .3, 50 - r * .35, r * .35, r * .18, '#ffffff', '', 'opacity=".3"');
    if (bubbles > 0) { const rn = seeded(9); for (let i = 0; i < 10 * bubbles; i++) { const a = rn() * 6.28, d = rn() * r * .75; s += C(50 + Math.cos(a) * d, 50 + Math.sin(a) * d, 2 + rn() * 2.5, shade(col, -0.18), shade(col, -0.3), 'stroke-width="1"'); } }
    return `<svg viewBox="0 0 100 100">${s}</svg>`;
  }
  // a stack of pancakes on a plate, side view (200x160)
  function stackSvg(n, syrup = 0, berry = false) {
    let s = '';
    for (let i = 0; i < n; i++) { const y = 128 - i * 22; s += oe(100, y, 78, 16, pcol(1 + (i % 2) * .1)) + E(100, y - 5, 72, 11, pcol(.75)); }
    const ty = 128 - (n - 1) * 22 - 5;
    if (syrup > 0 && n) {
      s += E(100, ty, 60 * syrup, 9 * syrup, '#c77a1e', '', 'opacity=".9"') + E(86, ty - 2, 14 * syrup, 3 * syrup, '#ffd08a', '', 'opacity=".7"');
      if (syrup > .5) [60, 104, 138].forEach((x, i) => { s += P(`M${x - 5},${ty + 4} L${x + 5},${ty + 4} L${x + 3},${ty + 18 + i * 6} Q${x},${ty + 24 + i * 6} ${x - 3},${ty + 18 + i * 6} Z`, '#c77a1e', '', 'opacity=".9"'); });
    }
    if (berry && n) s += `<g transform="translate(78 ${ty - 34}) scale(.55)">${ART.strawberry().replace(/<\/?svg[^>]*>/g, '')}</g>` + C(120, ty - 6, 5, '#ffffff', '#e8e8f0');
    return `<svg viewBox="0 0 200 160">${s}</svg>`;
  }
  // cookie (100x100): b = baked, spr = [[x,y,r,ci]]
  function cookieG(b, spr = [], cx = 50, cy = 50, k = 1) {
    let s = `<g transform="translate(${cx} ${cy}) scale(${k})">`;
    const col = mix('#f7deb0', '#d99a4e', b);
    s += o(b > 0 ? 'M0,-30 C20,-32 34,-14 32,4 C34,22 16,34 0,32 C-22,34 -34,18 -32,0 C-34,-18 -18,-32 0,-30Z' : 'M0,-22 C14,-22 22,-12 22,0 C22,14 12,22 0,22 C-14,22 -22,14 -22,0 C-22,-12 -12,-22 0,-22Z', col);
    if (b <= 0) s += shine(-8, -9, 7, 4, .5);
    [[-12, -10], [10, -14], [14, 8], [-10, 12], [2, 0], [-18, 2]].forEach(([x, y]) => { const q = b > 0 ? 1.35 : 1; s += E(x * q * .8, y * q * .8, 3.6, 3, '#6a3a1a'); });
    spr.forEach(([x, y, r, ci]) => { s += `<rect x="${x - 3.5}" y="${y - 1.2}" width="7" height="2.4" rx="1.2" fill="${SPRC[ci]}" transform="rotate(${r} ${x} ${y})"/>`; });
    return s + '</g>';
  }
  // spaghetti on a plate (200x120): cook 0..1, sauce 0..1, cheese 0..1
  function spagG(cook, sauce, cheese) {
    let s = '';
    const r = seeded(4), col = mix('#f6d36a', '#f9e2a0', cook);
    for (let i = 0; i < 16; i++) { const x = 60 + r() * 80, y = 40 + r() * 36; s += L(`M${x - 30},${y} q15,${-14 + r() * 8} 30,0 t30,0`, col, 4.5); }
    if (sauce > 0) { s += P('M70,46 Q100,26 132,44 Q150,58 126,70 Q100,80 74,68 Q54,58 70,46Z', '#d8342a', '', `opacity="${(.4 + .6 * sauce).toFixed(2)}" transform="translate(100 56) scale(${(.4 + .6 * sauce).toFixed(2)}) translate(-100 -56)"`); if (sauce > .6) [[86, 50], [110, 46], [100, 62], [120, 58]].forEach(([x, y]) => { s += C(x, y, 4, '#ff6a50'); }); }
    if (cheese > 0) { const q = seeded(8); for (let i = 0; i < 30 * cheese; i++) s += R(70 + q() * 60, 40 + q() * 30, 5, 2.4, 1.2, '#fff6c8'); }
    return s;
  }

  /* ================= art: appliances ================= */
  // stovetop (320x240): burners at (90,92) and (230,92), knobs at (90,204) and (230,204)
  const STOVE = { b: [[90, 92], [230, 92]], k: [[90, 204], [230, 204]] };
  const stoveSvg = () => `<svg viewBox="0 0 320 240">${R(8, 14, 308, 224, 28, 'rgba(120,60,140,.16)')}${orr(4, 4, 312, 176, 28, '#f3ecfb', 'stroke-width="4"')}${R(14, 14, 292, 156, 20, '#e7dcf5')}` +
    STOVE.b.map(([x, y]) => C(x, y, 64, '#5e4a6e', '#4a3a58', 'stroke-width="3"') + C(x, y, 50, 'none', '#7a6690', 'stroke-width="4"') + C(x, y, 30, 'none', '#7a6690', 'stroke-width="4"') + C(x, y, 10, '#7a6690')).join('') +
    `${orr(4, 170, 312, 66, 22, '#ffd6ea', 'stroke-width="4"')}${STOVE.k.map(([x, y]) => C(x, y, 24, '#ffffff', '#e0559c', 'stroke-width="3"')).join('')}</svg>`;
  const flameSvg = () => { let s = ''; for (let i = 0; i < 14; i++) { const a = i / 14 * 360; s += `<g transform="rotate(${a}) translate(0 -60)"><path class="ck-flame" style="animation-delay:${(i % 3) * .06}s" d="M-7,4 Q-6,-6 0,-16 Q6,-6 7,4 Z" fill="#5aa0ff" stroke="#ffb347" stroke-width="2"/></g>`; } return `<svg viewBox="-80 -80 160 160">${s}</svg>`; };
  const knobSvg = () => `<svg viewBox="0 0 60 60"><g class="karr"><path d="M30,-6 A36,36 0 0 1 64,22" fill="none" stroke="#ff6fb5" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 6"/><path d="M58,16 L66,26 L70,13 Z" fill="#ff6fb5"/></g>${C(30, 30, 27, '#ffffff', '#c2407e', 'stroke-width="3"')}<g class="kw"><g class="kd">${C(30, 30, 19, '#ff8fc7', '#c2407e')}${R(27, 9, 6, 20, 3, '#ffffff')}</g></g>${[0, 60, 120, 180].map(a => `<circle cx="${30 + Math.sin(a / 57.3) * 25}" cy="${30 - Math.cos(a / 57.3) * 25}" r="1.8" fill="#c2407e"/>`).join('')}</svg>`;
  // a frying pan from the top (240x200; pan centre 100,100)
  const panSvg = () => `<svg viewBox="0 0 240 200">${orr(172, 90, 66, 20, 10, '#ff8fc7', 'stroke-width="3"')}${C(100, 100, 82, '#8a7ea0', '#5e5274', 'stroke-width="4"')}${C(100, 100, 70, '#4a4258')}${E(70, 66, 22, 8, '#ffffff', '', 'opacity=".12" transform="rotate(-30 70 66)"')}</svg>`;
  // a pot from the top (240x200). W = { water, hot, pasta, cook, sauce, toms }
  function potSvg(W, small) {
    const rr = small ? 66 : 84, ri = rr - 12;
    let s = (small ? orr(160, 92, 76, 18, 9, '#7cc8ff', 'stroke-width="3"') : orr(4, 88, 30, 24, 10, '#c9a7ff', 'stroke-width="3"') + orr(166, 88, 30, 24, 10, '#c9a7ff', 'stroke-width="3"')) +
      C(100, 100, rr, '#dfe5f1', '#9aa4bc', 'stroke-width="4"') + C(100, 100, ri, '#b9c2d6');
    if (W.water) s += C(100, 100, ri - 2, mix('#bfe6ff', '#9fd6ff', W.hot || 0), '', `opacity="${(.95 * Math.min(1, W.water)).toFixed(2)}"`);
    if (W.sauce !== undefined) s += C(100, 100, ri - 2, mix('#ffb0a0', '#d8342a', W.sauce), '', `opacity="${(.25 + .75 * W.sauce).toFixed(2)}"`);
    if (W.toms) { const r = seeded(6); for (let i = 0; i < W.toms; i++) s += piece('tomato', 100 + (r() - .5) * ri * 1.2, 100 + (r() - .5) * ri * 1.2, 1.6 * (1 - (W.sauce || 0) * .55), r() * 360); }
    if (W.pasta) {
      const r = seeded(3), c = W.cook || 0, col = mix('#f6d36a', '#f9e2a0', c);
      let g = '';
      for (let i = 0; i < 14; i++) { const x = 100 + (r() - .5) * ri, y = 100 + (r() - .5) * ri, a = r() * 360; g += `<path d="M${(x - 20).toFixed(1)},${y.toFixed(1)} q10,${(-12 * c).toFixed(1)} 20,0 t20,0" transform="rotate(${(a * (1 - c)).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="none" stroke="${col}" stroke-width="4.5" stroke-linecap="round"/>`; }
      s += `<g opacity="${Math.min(1, W.pasta).toFixed(2)}">${g}</g>`;
    }
    if (W.hot > .5 && W.water) { const r = seeded(2); for (let i = 0; i < 9 * W.hot; i++) s += C(100 + (r() - .5) * ri * 1.4, 100 + (r() - .5) * ri * 1.4, 3 + r() * 4, 'none', '#ffffff', 'stroke-width="2" opacity=".8"'); }
    return `<svg viewBox="0 0 240 200">${s}</svg>`;
  }
  // oven front (300x270): door window area, timer at (36,34), dial at (258,34)
  const ovenSvg = () => `<svg viewBox="0 0 300 270" preserveAspectRatio="none">${R(4, 4, 292, 258, 28, '#ffd6ea', '#e0559c', 'stroke-width="4"')}${R(4, 4, 292, 62, 28, '#ffffff', '#e0559c', 'stroke-width="4"')}${R(8, 44, 284, 20, 0, '#ffffff')}${R(16, 70, 268, 186, 18, '#ffc4e1')}${R(30, 262, 40, 8, 4, '#c9a7ff')}${R(230, 262, 40, 8, 4, '#c9a7ff')}${[110, 130, 150, 170, 190].map(x => R(x - 6, 22, 12, 4, 2, '#ffd6ea')).join('')}</svg>`;
  const ovenDoorSvg = () => `<svg viewBox="0 0 264 186" preserveAspectRatio="none"><path fill-rule="evenodd" d="M16,4 H248 Q260,4 260,16 V170 Q260,182 248,182 H16 Q4,182 4,170 V16 Q4,4 16,4 Z M40,40 H224 Q232,40 232,48 V150 Q232,158 224,158 H40 Q32,158 32,150 V48 Q32,40 40,40 Z" fill="#fff0f7" stroke="#e0559c" stroke-width="4"/>${R(32, 40, 200, 118, 8, 'rgba(255,240,250,.12)', '#c2407e', 'stroke-width="3"')}${L('M60,52 L44,80 M90,52 L58,110', '#ffffff', 5, 'opacity=".35"')}${R(50, 12, 164, 14, 7, '#c9a7ff', '#9b6bff')}</svg>`;
  const CIRC = 2 * Math.PI * 21;
  const timerSvg = (f, green) => `<svg viewBox="0 0 60 60">${C(30, 30, 28, '#ffffff', '#c2407e', 'stroke-width="3"')}${C(30, 30, 21, 'none', '#ffe1f0', 'stroke-width="12"')}${green ? `<circle cx="30" cy="30" r="21" fill="none" stroke="#8fe08a" stroke-width="12" stroke-dasharray="${(CIRC * (green[1] - green[0])).toFixed(1)} 999" transform="rotate(${-90 + green[0] * 360} 30 30)"/>` : ''}<circle cx="30" cy="30" r="21" fill="none" stroke="#ff6fb5" stroke-width="7" stroke-dasharray="${(CIRC * clamp(f, 0, 1)).toFixed(1)} 999" transform="rotate(-90 30 30)"/>${L(`M30,30 L${(30 + Math.sin(f * 6.283) * 17).toFixed(1)},${(30 - Math.cos(f * 6.283) * 17).toFixed(1)}`, '#5a3d6e', 3)}${C(30, 30, 3.4, '#5a3d6e')}</svg>`;
  // a baking tray (300x200) with 6 cookie spots
  const SPOTS = [[60, 64], [150, 64], [240, 64], [60, 140], [150, 140], [240, 140]];
  const traySvg = (cookies, b) => `<svg viewBox="0 0 300 200">${orr(4, 10, 292, 184, 22, '#cfd6e6', 'stroke-width="3"')}${R(16, 22, 268, 160, 16, '#e3e8f3')}${SPOTS.map(([x, y], i) => cookies[i] ? cookieG(b, cookies[i].spr, x, y, 1.15) : `<g opacity=".3">${cookieG(0, [], x, y, 1.15)}</g>`).join('')}</svg>`;
  // pizza oven (300x260): mouth arch x 92..208, y 120..226; timer ring at (150,70)
  const pizzaOvenSvg = () => {
    let bricks = ''; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const x = 34 + c * 38 + (r % 2) * 19, y = 70 + r * 26; if (x < 270) bricks += R(x, y, 30, 18, 5, '#f09a7e', '', 'opacity=".55"'); }
    return `<svg viewBox="0 0 300 260">${orr(130, 0, 40, 46, 8, '#b9a2c8', 'stroke-width="3"')}${R(10, 222, 280, 36, 12, '#c9a7ff', '#9b6bff', 'stroke-width="3"')}${o('M18,230 Q16,50 150,36 Q284,50 282,230 Z', '#e8846a')}${bricks}<path d="M92,228 L92,172 Q92,120 150,120 Q208,120 208,172 L208,228 Z" fill="#3d2a3e" stroke="#b8604a" stroke-width="5"/>${E(70, 90, 26, 12, '#ffffff', '', 'opacity=".25" transform="rotate(-30 70 90)"')}</svg>`;
  };
  const fireSvg = () => `<svg viewBox="0 0 120 80">${E(60, 70, 54, 14, '#ff9a3c', '', 'opacity=".6"')}${[[30, 1], [60, 1.3], [90, 1], [45, .8], [75, .9]].map(([x, k], i) => `<path class="ck-flame" style="animation-delay:${i * .05}s" d="M${x - 14 * k},74 Q${x - 16 * k},${74 - 34 * k} ${x},${74 - 60 * k} Q${x + 16 * k},${74 - 34 * k} ${x + 14 * k},74 Z" fill="${i % 2 ? '#ffd84a' : '#ff7a3a'}"/>`).join('')}</svg>`;
  // blender (160x300): jug 30..130 x 40..214, button at (80,262)
  function blenderSvg(B, cid, mode = 'full') {
    let c = '';
    if (B.mixed > 0) {
      const lvl = 214 - B.level * 150;
      c += R(20, lvl, 120, 214 - lvl + 4, 0, mix(B.layers.length ? B.layers[0].col : '#ffffff', B.col, B.mixed));
      if (B.mixed < 1) B.layers.forEach((l, i) => { c += E(60 + (i % 3) * 22, lvl + 20 + i * 12, 16, 9, l.col, '', `opacity="${(1 - B.mixed).toFixed(2)}"`); });
      c += `<g class="${B.spin ? 'ck-spin' : ''}"><path d="M80,${lvl + 40} m-30,0 a30,14 0 1,0 60,0 a30,14 0 1,0 -60,0" fill="none" stroke="#ffffff" stroke-width="4" opacity=".45" stroke-dasharray="20 14"/></g>`;
    } else {
      let y = 214; B.layers.forEach(l => { const h = l.h * 150; c += l.kind === 'liquid' ? R(20, y - h, 120, h + 4, 0, l.col, '', 'opacity=".9"') : l.art(y - h / 2); y -= h * (l.kind === 'liquid' ? 1 : .8); });
    }
    const base = `${R(26, 212, 108, 24, 8, '#d9dfeb', '#9aa4bc', 'stroke-width="3"')}${orr(14, 230, 132, 66, 24, '#ff9fd0', 'stroke-width="4"')}${R(26, 238, 108, 10, 5, '#ffc4e1')}`;
    const jug = `<g clip-path="url(#${cid})">${c}</g>` +
      `${P('M28,36 L132,36 L120,214 L40,214 Z', 'rgba(220,240,255,.28)', '#8fc0e6', 'stroke-width="4"')}${L('M44,52 L52,196', '#ffffff', 5, 'opacity=".7"')}${orr(130, 70, 22, 90, 10, '#bfe6ff', 'stroke-width="3" fill-opacity=".6"')}${C(80, 214, 7, '#9aa4bc')}`;
    return `<svg viewBox="0 0 160 300"><defs><clipPath id="${cid}"><path d="M32,40 L128,40 L117,212 L43,212 Z"/></clipPath></defs>` + (mode !== 'jug' ? base : '') + (mode !== 'base' ? jug : '') + '</svg>';
  }
  // blender lid (120x50) and the slide switch (100x40; the knob slides 56 to the right)
  const lidSvg = () => `<svg viewBox="0 0 120 50">${orr(4, 18, 112, 26, 12, '#ff9fd0', 'stroke-width="3"')}${orr(44, 2, 32, 20, 8, '#ffc4e1', 'stroke-width="3"')}${L('M16,26 L60,26', '#ffffff', 4, 'opacity=".6"')}</svg>`;
  const switchSvg = () => `<svg viewBox="0 0 100 40">${orr(4, 6, 92, 28, 14, '#ffffff', 'stroke-width="3"')}${R(10, 12, 80, 16, 8, '#ffe1f0')}${R(66, 12, 24, 16, 8, '#7de3c4')}<path d="M70,20 L86,20 M80,14 L86,20 L80,26" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g class="swk">${oc(22, 20, 17, '#ff6fb5', 'stroke-width="3"')}${C(18, 15, 5, '#ffffff', '', 'opacity=".6"')}</g></svg>`;
  // toaster (240x210): slots at x 50..110 / 130..190 (top y 64), lever track x 216..234 y 92..176
  const toasterSvg = (hot) => `<svg viewBox="0 0 240 210">${R(14, 192, 212, 14, 7, 'rgba(120,60,140,.16)')}${orr(10, 60, 212, 138, 40, '#ff9fd0', 'stroke-width="4"')}${R(24, 74, 184, 18, 9, '#ffc4e1')}` +
    `${R(48, 56, 64, 16, 8, hot ? '#ff7a3a' : '#5e4a6e', '#c2407e', 'stroke-width="3"')}${R(128, 56, 64, 16, 8, hot ? '#ff7a3a' : '#5e4a6e', '#c2407e', 'stroke-width="3"')}${R(214, 88, 20, 92, 10, '#e7c6da', '#c2407e', 'stroke-width="3"')}${at(HEART, 116, 140, 24, '#ffffff', 'none', 0, 'opacity=".7"')}${[64, 96, 128, 160].map(x => C(x, 176, 4, hot ? '#ff5f5f' : '#ffe1f0')).join('')}</svg>`;
  const leverSvg = () => `<svg viewBox="0 0 60 40">${orr(4, 6, 52, 28, 12, '#7cc8ff', 'stroke-width="3"')}${L('M16,14 L44,14', '#ffffff', 4, 'opacity=".7"')}</svg>`;
  // sink (300x200): basin centre (150,110)
  const sinkSvg = () => `<svg viewBox="0 0 300 200">${orr(4, 30, 292, 166, 28, '#e7dcf5', 'stroke-width="4"')}${P('M40,70 Q40,56 56,56 L244,56 Q260,56 260,70 L254,168 Q254,180 240,180 L60,180 Q46,180 46,168 Z', '#b9c2d6', '#9aa4bc', 'stroke-width="4"')}${C(150, 168, 8, '#7a8298')}${L('M136,36 L136,8 Q136,0 150,0 L196,0 Q206,0 206,12 L206,26', '#dfe5f1', 9)}${orr(194, 24, 24, 12, 5, '#c9a7ff')}</svg>`;
  // colander (200x130) with optional pasta
  const colanderSvg = (pasta, cook = 1, a = 1) => `<svg viewBox="0 0 200 130">${orr(2, 30, 30, 16, 8, '#ff8fc7', 'stroke-width="3"')}${orr(168, 30, 30, 16, 8, '#ff8fc7', 'stroke-width="3"')}${P('M22,34 Q24,120 100,122 Q176,120 178,34 Z', '#7cc8ff', '#4f9ad6', 'stroke-width="3"')}${[[60, 60], [80, 70], [100, 74], [120, 70], [140, 60], [70, 92], [100, 100], [130, 92]].map(([x, y]) => C(x, y, 4, '#d6efff')).join('')}${E(100, 34, 78, 16, '#bfe6ff', '#4f9ad6', 'stroke-width="3"')}${pasta ? `<g transform="translate(0 -24)" opacity="${a.toFixed(2)}">${spagG(cook, 0, 0)}</g>` : ''}</svg>`;
  // a glass (80x130)
  const glassSvg = (lvl, col, straw) => `<svg viewBox="0 0 80 130">${straw ? `<g transform="rotate(12 40 60)">${R(36, -16, 9, 110, 4.5, '#ffffff', '#ff6fb5', 'stroke-width="2"')}${L('M36,-4 L45,6 M36,16 L45,26 M36,36 L45,46', '#ff6fb5', 4)}</g>` : ''}${lvl > 0 ? P(`M${14 + 4 * (1 - lvl)},${120 - 100 * lvl} L${66 - 4 * (1 - lvl)},${120 - 100 * lvl} L62,120 Q40,126 18,120 Z`, col) + E(40, 120 - 100 * lvl, 26 - 4 * (1 - lvl), 4, shade(col, .3)) : ''}${P('M10,14 L70,14 L62,122 Q40,128 18,122 Z', 'rgba(220,240,255,.3)', '#8fc0e6', 'stroke-width="3"')}${L('M20,24 L25,110', '#ffffff', 4, 'opacity=".7"')}</svg>`;

  /* ================= her apron & the counter in front of her ================= */
  const apron = () => L('M131,238 Q127,214 138,204 M169,238 Q173,214 162,204', '#ff8fc7', 5) +
    P('M124,236 L176,236 Q178,262 184,288 Q196,330 204,372 L96,372 Q104,330 116,288 Q122,262 124,236 Z', '#ffffff', '#ff8fc7', 'stroke-width="3"') +
    P('M130,244 L170,244 Q172,264 176,284 L124,284 Q128,264 130,244 Z', 'none', '#ffc4e1', 'stroke-width="2.5" stroke-dasharray="2 6"') +
    L('M108,292 Q150,302 192,292', '#ff8fc7', 7) + at(HEART, 150, 262, 15, '#ff8fc7', '#e0559c', 1.4) +
    P('M134,312 L166,312 L164,336 Q150,342 136,336 Z', '#ffe1f0', '#ff9fd0', 'stroke-width="2"');
  const counterStrip = () => R(26, 326, 248, 60, 14, '#ffc4e1', '#e0a0c0', 'stroke-width="3"') + R(22, 318, 256, 18, 9, '#ffffff', '#e7b6cf', 'stroke-width="3"') + L('M40,348 H260', '#ffffff', 3, 'opacity=".6"');

  /* ================= the girl, standing at the counter while cooking ================= */
  function Chef(stage, T) {
    const wrap = div('ck-chef', `<svg viewBox="40 34 220 326" aria-label="Me"><g class="ck-fx"><g class="ck-br"><g class="ck-body"></g><g class="ck-ap"></g></g></g><g class="ck-ctr"></g></svg>`, stage);
    const svg = wrap.querySelector('svg'), q = n => svg.querySelector('.ck-' + n);
    const Ch = { wrap, svg, expr: null, look: null };
    let exprTok = 0, cloud = null, bub = null, lookT = 0;
    Ch.render = () => { q('body').innerHTML = TT.renderCharacter(S(), { expr: Ch.expr }); q('ap').innerHTML = apron(); q('ctr').innerHTML = counterStrip(); Ch.lookAt(Ch.look); };
    Ch.setExpr = (e, ms) => { Ch.expr = e; Ch.render(); const tk = ++exprTok; if (ms) T.after(ms, () => { if (tk === exprTok) { Ch.expr = null; Ch.render(); } }); };
    Ch.fx = (cls, ms = 600) => { const f = q('fx'); f.setAttribute('class', 'ck-fx'); void f.getBoundingClientRect(); f.classList.add(cls); T.after(ms, () => f.classList.remove(cls)); };
    Ch.lookAt = p => {
      Ch.look = p;
      const pv = p && wrap.style.display !== 'none' ? TT.Act.stageToSvg(svg, p.x, p.y) : null;
      svg.querySelectorAll('.pupil').forEach((pp, i) => {
        if (!pv) { pp.removeAttribute('transform'); return; }
        const ex = i ? 173 : 127;
        pp.setAttribute('transform', `translate(${(clamp((pv.x - ex) / 40, -1, 1) * 3.6).toFixed(1)} ${(clamp((pv.y - 150) / 60, -1, 1) * 3.2).toFixed(1)})`);
      });
    };
    Ch.watch = p => { Ch.lookAt(p); T.stop(lookT); lookT = T.after(1500, () => Ch.lookAt(null)); };
    const W = () => stage.clientWidth;
    // thoughts come out of the top of her head as a cloud
    Ch.think = (emoji, ms = 2400) => {
      if (cloud) cloud.remove();
      const h = TT.Act.svgToStage(svg, 150, 66);
      cloud = TT.emote(stage, emoji, clamp(h.x, 84, W() - 84), Math.max(h.y, 150), { think: true, ms });
      cloud.style.zIndex = 40;
      return cloud;
    };
    Ch.unthink = () => { if (cloud) { cloud.remove(); cloud = null; } };
    // in-the-moment reactions: a plain bubble beside her face
    Ch.say = (emoji, ms = 1500) => {
      if (bub) bub.remove();
      const h = TT.Act.svgToStage(svg, 212, 120);
      bub = TT.emote(stage, emoji, clamp(h.x + 20, 60, W() - 60), Math.max(h.y, 70), { ms });
      bub.style.zIndex = 39;
    };
    Ch.happy = (emoji = pick(['😊', '😄', '💖', '✨']), big) => { Ch.setExpr('happy', 1300); Ch.fx(big ? 'bighop' : 'hop', big ? 900 : 500); Ch.say(emoji); };
    Ch.giggle = () => { Ch.setExpr('giggle', 1300); Ch.fx('giggle', 900); K.giggle(); Ch.say(pick(['😆', '🤭', '😂', '🥰'])); };
    Ch.isOn = p => { const v = TT.Act.stageToSvg(svg, p.x, p.y); return Math.hypot((v.x - 150) / 70, (v.y - 128) / 76) < 1 || (v.x > 100 && v.x < 200 && v.y > 196 && v.y < 318); };
    Ch.layout = b => box(wrap, b);
    Ch.show = on => { fadeShow(wrap, on); if (!on) { Ch.unthink(); if (bub) { bub.remove(); bub = null; } } };
    Ch.reset = () => { Ch.expr = null; Ch.look = null; Ch.unthink(); if (bub) { bub.remove(); bub = null; } };
    return Ch;
  }

  /* ================= the girl sitting at the table to eat ================= */
  const MOUTH = { x: 150, y: 185 };
  const BITES = [[[50, 0, 22], [30, 8, 13], [70, 7, 13]], [[48, 26, 23], [27, 34, 14], [70, 32, 14]], [[52, 50, 24], [28, 58, 14], [74, 56, 14]]];
  const foodHtml = (art, mid) => `<svg viewBox="0 0 100 100"><defs><mask id="${mid}" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><rect x="-20" y="-20" width="140" height="140" fill="#fff"/><g class="bm"></g></mask></defs><g mask="url(#${mid})">${art}</g></svg>`;
  const biteMark = (el, n) => { const g = el.querySelector('.bm'), b = BITES[n - 1]; if (g && b) g.insertAdjacentHTML('beforeend', b.map(([x, y, r]) => `<circle cx="${x + rnd(-3, 3)}" cy="${y}" r="${r}" fill="#000"/>`).join('')); };
  function Diner(stage, T) {
    const wrap = div('ck-diner', `<svg viewBox="30 28 240 330" aria-label="Me"><g class="ck-fx"><g class="ck-br"><g class="ck-chair"></g><g class="ck-body"></g><g class="ck-ap"></g><g class="ck-arms"></g></g></g></svg>`, stage);
    const table = div('ck-table', '<i></i>', stage);
    const svg = wrap.querySelector('svg'), part = n => svg.querySelector('.ck-' + n);
    const D = { wrap, table, svg, expr: null, mouthV: 0, chewing: false, busy: false, cheer: false, lookPt: null, g: null };
    let exprTok = 0, bubble = null;
    const chair = () => R(62, 214, 176, 150, 34, '#ff9fd0', ol('#ff9fd0'), 'stroke-width="3"') + R(74, 226, 152, 130, 26, '#ffc4e1') + at(HEART, 150, 262, 26, '#ffffff', 'none', 0, 'opacity=".7"');
    function hand(sk, d) {
      const shapes = `<path d="M-9.5,2 C-12,-8 -11.5,-16 -9.5,-21 L9.5,-21 C11.5,-16 12,-8 9.5,2 Z"/>` + [[-7, 9.5], [-2.3, 12], [2.4, 11.5], [7, 8.5]].map(([x, h]) => `<rect x="${x - 2.5}" y="${-19 - h}" width="5" height="${h + 4}" rx="2.5"/>`).join('') + `<rect x="-3" y="-12" width="6" height="12" rx="3" transform="translate(-9 -3) rotate(-52)"/>`;
      return `<g fill="${sk}" stroke="${d}" stroke-width="3.4" stroke-linejoin="round">${shapes}</g><g fill="${sk}">${shapes}</g>`;
    }
    const forearm = (ex, ey, wx, wy, rot, sk, d, cls) => `<g class="ck-arm ${cls}" style="transform-origin:${ex}px ${ey}px"><path d="M${ex},${ey} L${wx},${wy}" stroke="${d}" stroke-width="20" stroke-linecap="round"/><path d="M${ex},${ey} L${wx},${wy}" stroke="${sk}" stroke-width="16" stroke-linecap="round"/><g transform="translate(${wx} ${wy}) rotate(${rot})">${hand(sk, d)}</g></g>`;
    const drawArms = () => { const sk = S().skin, d = shade(sk, -0.22); part('arms').innerHTML = D.cheer ? forearm(93, 334, 72, 266, -22, sk, d, 'bounce') + forearm(207, 334, 228, 266, 22, sk, d, 'bounce rev') : ''; };
    const applyMouth = () => { const tm = svg.querySelector('.tm'); if (tm) tm.setAttribute('transform', `scale(${(1 + .5 * D.mouthV).toFixed(2)} ${(D.mouthV * 1.55).toFixed(2)})`); };
    D.render = () => { part('chair').innerHTML = chair(); part('body').innerHTML = TT.renderCharacter(S(), { expr: D.expr }); part('ap').innerHTML = apron(); drawArms(); D.lookAt(D.lookPt); applyMouth(); };
    D.mouth = v => { D.mouthV = clamp(v, 0, 1); applyMouth(); };
    D.lookAt = q => {
      D.lookPt = q;
      svg.querySelectorAll('.pupil').forEach((pp, i) => {
        if (!q) { pp.removeAttribute('transform'); return; }
        const ex = i ? 173 : 127;
        pp.setAttribute('transform', `translate(${(clamp((q.x - ex) / 30, -1, 1) * 3.6).toFixed(1)} ${(clamp((q.y - 150) / 50, -1, 1) * 3.2).toFixed(1)})`);
      });
    };
    D.setExpr = (e, ms) => { D.expr = e; D.render(); const tk = ++exprTok; if (ms) T.after(ms, () => { if (tk === exprTok) { D.expr = null; D.render(); } }); };
    D.pose = (on, ms) => { D.cheer = on; drawArms(); if (ms) T.after(ms, () => { D.cheer = false; drawArms(); }); };
    D.fx = (cls, ms) => { const f = part('fx'); f.setAttribute('class', 'ck-fx'); void f.getBoundingClientRect(); f.classList.add(cls); T.after(ms, () => f.classList.remove(cls)); };
    D.toSvg = p => TT.Act.stageToSvg(svg, p.x, p.y);
    D.toStage = (x, y) => TT.Act.svgToStage(svg, x, y);
    D.say = (emoji, opt = {}) => {
      if (bubble) bubble.remove();
      const W = stage.clientWidth;
      if (opt.think) { const h = D.toStage(150, 66); bubble = TT.emote(stage, emoji, clamp(h.x, 84, W - 84), Math.max(h.y, 150), { ms: opt.ms || 2200, think: true }); }
      else { const p = D.toStage(232, 96); bubble = TT.emote(stage, emoji, clamp(p.x, 64, W - 64), Math.max(p.y, 64), { ms: opt.ms || 1600 }); }
      bubble.style.zIndex = 40;
    };
    D.float = (txt, x, y, cls = 'up', n = 1, spread = 30) => { for (let i = 0; i < n; i++) T.after(i * 120, () => { const p = D.toStage(x + rnd(-spread, spread), y + rnd(-8, 8)); const s = TT.floaty(stage, txt, p.x, p.y, cls); s.style.zIndex = 30; }); };
    D.track = p => { const q = D.toSvg(p), dist = Math.hypot(q.x - MOUTH.x, (q.y - MOUTH.y) * 1.1); D.lookAt(q); if (!D.chewing) D.mouth(clamp(1 - (dist - 26) / 120, 0, 1)); return dist; };
    D.untrack = () => { D.lookAt(null); if (!D.chewing) D.mouth(0); };
    D.chew = (n, done) => {
      D.chewing = true;
      for (let i = 0; i < n; i++) T.after(i * 210, () => { D.mouth(i % 2 ? .1 : .45); if (!(i % 2)) { K.chew(); D.fx('munch', 200); } });
      T.after(n * 210, () => { D.mouth(0); D.chewing = false; done && done(); });
    };
    D.isOnHer = p => { const q = D.toSvg(p); return (Math.hypot((q.x - 150) / 72, (q.y - 128) / 78) < 1) || (q.x > 96 && q.x < 204 && q.y > 196 && q.y < 312); };
    D.tickle = () => { if (D.busy) return; D.setExpr('giggle', 1300); D.fx('giggle', 900); K.giggle(); D.say(pick(['😆', '🤭', '😂', '🥰'])); D.float('💕', 150, 90, 'up', 2, 50); };
    D.yum = (love) => { if (love) { D.setExpr('love', 1500); D.say(pick(['😍', '🥰', '😋💕'])); D.float('💖', 150, 80, 'up', 3, 60); } else { D.setExpr('happy', 1200); D.fx('hop', 500); D.say(pick(['😋', '😋👍', '🤤'])); } K.yum(); };
    D.layout = (W, H) => {
      const port = W < H;
      const ch = port ? Math.min(H * .55, W * .82 * 330 / 240) : Math.min(H * .64, W * .42 * 330 / 240);
      const k = ch / 330, cw = 240 * k, left = (W - cw) / 2, top = port ? 8 : 6;
      box(wrap, { x: left, y: top, w: cw, h: ch });
      const tableTop = top + 290 * k; table.style.top = tableTop + 'px';
      const tH = H - tableTop, pw = port ? Math.min(W * .74, 300) : Math.min(W * .34, 380);
      return (D.g = { W, H, port, k, tableTop, tH, pw, pcx: W / 2, pcy: tableTop + tH * (port ? .36 : .42), fs: pw * .36 });
    };
    D.show = on => { fadeShow(wrap, on); fadeShow(table, on); if (!on && bubble) { bubble.remove(); bubble = null; } };
    D.reset = () => { D.expr = null; D.mouthV = 0; D.chewing = false; D.busy = false; D.cheer = false; D.lookPt = null; };
    return D;
  }

  TT.css(`
  .ck-oven { position: absolute; z-index: 3; perspective: 900px; perspective-origin: 50% -30%; }
  .ck-oven > svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .ck-cav { position: absolute; left: 8.7%; top: 28.5%; width: 82.6%; height: 62.5%; border-radius: 14px; overflow: hidden; background: linear-gradient(#3d2a4e, #5e4174); }
  .ck-cav::after { content: ''; position: absolute; left: 4%; right: 4%; bottom: 12%; height: 5px; border-radius: 3px; background: repeating-linear-gradient(90deg, #c8c0d8 0 6px, transparent 6px 14px); }
  .ck-oglow { position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 65%, rgba(255,190,80,.85), rgba(255,130,40,.3) 60%, transparent 80%); opacity: 0; transition: opacity .6s; }
  .ck-oven.hot .ck-oglow { opacity: 1; animation: ckfade 1s ease-in-out infinite alternate; }
  .ck-otray { position: absolute; left: 10%; right: 10%; bottom: 6%; height: 62%; opacity: 0; transition: opacity .4s ease; }
  .ck-otray.ck-tghost { opacity: .32; }
  .ck-otray.in { opacity: 1; }
  .ck-dghost { position: absolute; left: 6.2%; top: 26.5%; width: 87.6%; height: 67%; z-index: 1; pointer-events: none; opacity: 0; transition: opacity .5s ease; }
  .ck-dghost svg { width: 100%; height: 100%; display: block; }
  .ck-oven.open.shut .ck-dghost { opacity: .32; }
  .ck-otray svg { width: 100%; height: 100%; }
  .ck-odoor { position: absolute; left: 6.2%; top: 26.5%; width: 87.6%; height: 67%; transform-origin: 50% 100%; transition: transform .55s ease; cursor: pointer; z-index: 2; }
  .ck-odoor svg, .ck-dial svg, .ck-otimer svg { width: 100%; height: 100%; display: block; }
  .ck-oven.open .ck-odoor { transform: rotateX(-102deg); }
  .ck-dial { position: absolute; width: 19%; aspect-ratio: 1; left: 76%; top: 1.5%; z-index: 3; border-radius: 50%; }
  .ck-otimer { position: absolute; width: 17%; aspect-ratio: 1; left: 6%; top: 2.5%; z-index: 3; pointer-events: none; }
  .ck-keep.off { opacity: 1 !important; filter: none !important; }
  .ck-bread { z-index: 2 !important; transition: transform .35s ease; }
  .ck-ohand { position: absolute; z-index: 4; display: grid; place-items: center; }
  .ck-ohand i { width: 70%; height: 30%; max-height: 22px; border-radius: 12px; background: #c9a7ff; border: 3px solid #9b6bff; box-shadow: inset 0 3px 0 rgba(255,255,255,.5); }
  .ck-oven.open .ck-ohand { display: block; }
  .ck-oven.open .ck-ohand i { position: absolute; left: 7%; width: 86%; top: 88%; height: 10%; max-height: none; }
  `);

  /* ======================================================================
     THE SCENE
     ====================================================================== */
  const act = TT.Act.scene('cook', { back: 'house', steps: ['🍽️'] });
  const st = act.stage, T = Clock();
  const room = div('ck-room', `<div class="ck-pan"><div class="ck-tiles"></div><div class="ck-bunt"></div><div class="ck-floor"></div></div>`, st);
  const pan = room.querySelector('.ck-pan');
  const desk = div('ck-desk', '', st), shelfBg = div('ck-shelfbg', '', st);
  const layer = div('ck-layer', '', st);
  // a dish waiting to be served is tapped, not dragged: catch the touch before the tool starts a drag
  layer.addEventListener('pointerdown', e => {
    const t = e.target.closest && e.target.closest('.tool');
    if (!t || !t._tapServe || !isCur(t) || t.classList.contains('off')) return;
    e.stopPropagation(); e.preventDefault(); Sfx.init(); t._free = true; t._tapServe();
  }, true);
  const chef = Chef(st, T);
  const D = Diner(st, T);
  // where each station is along the kitchen wall (the background slides there)
  const STN = { pick: 0, bowl: 1, board: 1.6, stove: 2.6, sink: 3.6, oven: 4.6, pizza: 5.6, blender: 6.6, toaster: 7.6, table: 8.6 };

  // the wall decorations: windows, pans, jars, clocks, plants - placed along a long strip
  const DECOR = {
    win: () => `<svg viewBox="0 0 120 120">${R(6, 6, 108, 108, 16, '#ffffff', '#e7b6cf', 'stroke-width="4"')}${R(14, 14, 92, 92, 10, '#bfe6ff')}${E(40, 46, 18, 9, '#ffffff', '', 'opacity=".9"')}${C(86, 34, 10, '#ffe066')}${L('M60,14 V106 M14,60 H106', '#ffffff', 5)}${P('M8,8 Q30,10 34,60 Q22,90 10,112 Z', '#ff9fd0', '#e0559c')}${P('M112,8 Q90,10 86,60 Q98,90 110,112 Z', '#ff9fd0', '#e0559c')}${R(2, 2, 116, 10, 5, '#c9a7ff', '#9b6bff')}</svg>`,
    pans: () => `<svg viewBox="0 0 160 120">${R(4, 8, 152, 8, 4, '#c9a7ff', '#9b6bff')}${[[30, '#ff9fd0', 24], [80, '#7cc8ff', 30], [130, '#ffd84a', 22]].map(([x, c, r]) => L(`M${x},16 L${x},${40 - r * .2}`, '#9b6bff', 3) + orr(x - 4, 30, 8, 26, 4, c) + oc(x, 56 + r * .6, r, c) + C(x, 56 + r * .6, r * .6, shade(c, .4))).join('')}</svg>`,
    jars: () => `<svg viewBox="0 0 160 110">${R(0, 92, 160, 10, 5, '#ffd3e8', '#e0a0c0')}${[[22, '#ffb3cb', 40], [62, '#ffe9a6', 52], [102, '#a6f0d8', 44], [138, '#d0b3ff', 34]].map(([x, c, h]) => orr(x - 16, 92 - h, 32, h, 8, '#f2fbff') + R(x - 13, 92 - h * .7, 26, h * .7 - 3, 6, c) + orr(x - 17, 86 - h, 34, 10, 4, '#ff9fd0')).join('')}</svg>`,
    clock: () => `<svg viewBox="0 0 100 100">${oc(50, 50, 44, '#ffffff')}${C(50, 50, 36, 'none', '#ffd3e8', 'stroke-width="4"')}${L('M50,50 L50,24 M50,50 L68,58', '#9b6bff', 5)}${C(50, 50, 5, '#ff6fb5')}</svg>`,
    plant: () => `<svg viewBox="0 0 100 120">${o('M30,80 L70,80 L64,116 L36,116 Z', '#ffb38a')}${[[-40, '#5fbf5a'], [-10, '#7de07a'], [20, '#4fae5a'], [45, '#8be07a']].map(([a, c]) => `<path d="M50,80 Q${50 + a * .4},40 ${50 + a},${20 + Math.abs(a) * .3} Q${50 + a * .9},55 50,80Z" fill="${c}" stroke="${ol(c)}" stroke-width="2"/>`).join('')}</svg>`,
  };
  const DEC_AT = [['win', .02, .08], ['clock', .13, .1], ['jars', .2, .3], ['pans', .3, .07], ['win', .42, .08], ['plant', .53, .3], ['jars', .6, .1], ['clock', .7, .1], ['pans', .78, .07], ['win', .88, .08], ['plant', .97, .3]];
  const decEls = DEC_AT.map(([k]) => div('ck-dec', DECOR[k](), pan));

  let R0 = null;          // the current cooking run
  let cur = null;         // what the child should do next: { el, to }
  let relayout = () => { }, G = null, raf = 0, lastLook = 0;
  // redraws while dragging: at most one per frame and no more than ~20 a second
  let lastLater = 0, laterT = 0;
  const later = fn => {
    if (raf || laterT) return;
    const wait = 50 - (performance.now() - lastLater);
    const run = () => { lastLater = performance.now(); fn(); };
    if (wait > 0) laterT = setTimeout(() => { laterT = 0; raf = requestAnimationFrame(() => { raf = 0; run(); }); }, wait);
    else raf = requestAnimationFrame(() => { raf = 0; run(); });
  };
  // fade something out, then hide (or remove) it
  const vanish = (e, rm) => { if (!e) return; e.classList.add('ck-vanish'); setTimeout(() => { e.classList.remove('ck-vanish'); if (rm) e.remove(); else e.classList.add('gone'); }, 320); };
  const isGone = e => e.classList.contains('gone') || e.classList.contains('ck-vanish');
  // show (fade in) something that was hidden
  const unhide = e => { e.classList.remove('gone', 'ck-vanish'); e.classList.remove('ck-fin'); void e.offsetWidth; e.classList.add('ck-fin'); setTimeout(() => e.classList.remove('ck-fin'), 500); };
  // show / hide by display, with a fade either way
  function fadeShow(e, on) {
    clearTimeout(e._fadeT);
    if (on) { if (e.style.display === 'none' || e.classList.contains('ck-fout')) { e.classList.remove('ck-fout'); e.style.display = ''; e.classList.remove('ck-fin'); void e.offsetWidth; e.classList.add('ck-fin'); e._fadeT = setTimeout(() => e.classList.remove('ck-fin'), 500); } }
    else if (e.style.display !== 'none') { e.classList.add('ck-fout'); e._fadeT = setTimeout(() => { e.style.display = 'none'; e.classList.remove('ck-fout'); }, 320); }
  }
  // a little progress bar near the work (the fill is a scaleX transform)
  function bar() {
    const b = div('ck-bar', '<i></i>', layer), f = b.firstChild;
    return { el: b, at(x, y) { b.style.left = x + 'px'; b.style.top = y + 'px'; }, set(v) { f.style.transform = `scaleX(${clamp(v, 0, 1).toFixed(3)})`; }, show(on) { b.classList.toggle('on', !!on); } };
  }

  function geo() {
    const W = st.clientWidth, H = st.clientHeight, port = W < H * .95;
    let girl, work, shelf;
    if (port) {
      const gw = Math.min(W * .34, 200), gh = gw * 326 / 220;
      girl = { x: 0, y: H - gh, w: gw, h: gh };
      shelf = { x: gw + 4, y: H - gh + 6, w: W - gw - 10, h: gh - 12 };
      work = { x: 6, y: 6, w: W - 12, h: H - gh - 10 };
    } else {
      const gh = Math.min(H * .7, W * .23 * 326 / 220), gw = gh * 220 / 326;
      girl = { x: 2, y: H - gh, w: gw, h: gh };
      const sw = clamp(W * .21, 190, 290);
      shelf = { x: W - sw - 8, y: 10, w: sw, h: H - 20 };
      work = { x: gw + 10, y: 10, w: W - gw - sw - 28, h: H - 20 };
    }
    return { W, H, port, girl, work, shelf };
  }
  function panTo(stn) { if (G) pan.style.transform = `translateX(${(-(STN[stn] || 0) * G.W * .3).toFixed(0)}px)`; }
  function doLayout() {
    if (!R0) return;
    const W = st.clientWidth, H = st.clientHeight; if (!W || !H) return;
    G = geo();
    chef.layout(G.girl); box(desk, G.work); box(shelfBg, G.shelf);
    pan.style.width = (G.W * 3.9) + 'px';
    const ds = Math.min(G.W, G.H) * .2;
    decEls.forEach((el, i) => { const [k, x, y] = DEC_AT[i]; const w = ds * (k === 'pans' || k === 'jars' ? 1.4 : k === 'clock' ? .7 : 1); box(el, { x: x * G.W * 3.9, y: G.H * y, w, h: w * (k === 'pans' ? .75 : k === 'jars' ? .7 : k === 'plant' ? 1.2 : 1) }); });
    panTo(R0.station);
    if (D.wrap.style.display !== 'none') D.layout(G.W, G.H);
    relayout();
  }

  /* ---------- tools on the shelf ---------- */
  function shelf(list) {
    list = list.filter(Boolean);
    const s = G.shelf, n = list.length; shelfBg.innerHTML = '';
    if (!n) return;
    const cols = G.port ? (n === 4 ? 2 : Math.min(3, n)) : (n > 3 ? 2 : 1), rows = Math.ceil(n / cols);
    const cw = s.w / cols, rh = Math.min(s.h / rows, G.port ? s.h : cw * 1.25), y0 = s.y + (s.h - rh * rows) / 2;
    shelfBg.innerHTML = Array.from({ length: rows }, (_, r) => `<i style="top:${(y0 - s.y + (r + 1) * rh - 12).toFixed(0)}px"></i>`).join('');
    const cap = (G.port ? 104 : 150);
    list.forEach((t, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const cell = { x: s.x + c * cw, y: y0 + r * rh + 4, w: cw, h: rh - 18 };
      const b = fitIn(cell, t._asp, .9, .6), k = Math.min(1, cap * (t._big || 1) / Math.max(b.w, b.h));
      placeTool(t, { x: b.x + b.w * (1 - k) / 2, y: b.y + b.h * (1 - k) * .6, w: b.w * k, h: b.h * k });
    });
  }

  /* ---------- guiding: one thing glows, the rest waits ---------- */
  function hintNow() {
    if (!cur || !R0 || R0.hold || document.querySelector('#s-cook .tool.held')) return;
    R0.lastHint = Date.now();
    TT.Act.hint(cur.hel || cur.el, st, cur.to);
  }
  function want(el, to, also = [], hel) {
    if (!R0) return;
    if (to === undefined && el && el._to) to = el._to;
    if (cur && cur.el && cur.el !== el) cur.el.classList.remove('glow', 'ckg');
    cur = el ? { el, to, hel } : null;
    R0.tools.forEach(t => { if (!t._free) t.classList.toggle('off', t !== el && !also.includes(t)); });
    TT.Act.unhint();
    if (!el) return;
    if (!el.classList.contains('held')) el.classList.add(el.classList.contains('tool') ? 'glow' : 'ckg');
    const tk = R0.tk = (R0.tk || 0) + 1;
    T.after(Math.max(250, R0.readyAt - Date.now()), () => { if (R0 && R0.tk === tk) hintNow(); });
  }
  const isCur = el => !!(cur && cur.el === el);
  function loops() {
    T.every(900, () => {
      if (!cur || !R0 || R0.hold || TT.Guide.cur || TT.Guide.layer) return;
      if (performance.now() - TT.Guide.lastTouch < 4200 || Date.now() - (R0.lastHint || 0) < 4200) return;
      hintNow();
    });
    T.every(5600, idle);
  }
  function idle() {
    if (!R0 || R0.hold || R0.done || chef.expr || chef.wrap.style.display === 'none') return;
    const r = Math.random();
    if (r < .35) { const q = { x: rnd(G.work.x, G.work.x + G.work.w), y: rnd(G.work.y, G.work.y + G.work.h) }; chef.watch(q); }
    else if (r < .5) chef.fx('hop', 500);
    else if (r < .65 && R0.rec) chef.think(R0.rec.emo + pick(['💖', '😋', '✨']), 2000);
  }

  /* ---------- a tool for this phase ---------- */
  function tool(o) {
    const opt = Object.assign({ x: 0, y: 0, w: 80, h: 80, grab: [.5, .5] }, o);
    const down0 = o.down, move0 = o.move, up0 = o.up;
    let t = null;
    opt.down = p => { R0.hold = true; t.classList.remove('glow'); chef.watch(p); down0 && down0(p); };
    opt.move = (p, d) => { if (Date.now() - lastLook > 120) { lastLook = Date.now(); chef.watch(p); } move0 && move0(p, d); };
    opt.up = p => { R0.hold = false; let k = up0 ? up0(p) : false; if (!k && t._serve && !t.classList.contains('off')) k = t._serve(p); if (isCur(t) && !t.classList.contains('off')) setTimeout(() => { if (isCur(t) && !t.classList.contains('held')) t.classList.add('glow'); }, 320); return k; };
    t = TT.Act.tool(layer, opt); t.opt = opt; t._asp = o.w / o.h; t._big = o.big || 1;
    if (o.keep) t.classList.add('ck-keep');
    R0.tools.push(t);
    return t;
  }
  const el = (html, cls = '') => div('ck-el ' + cls, html, layer);
  const np = (html, cls = '') => div('ck-np ' + cls, html, layer);
  // a tap target that only answers when it is the thing to do
  function tapEl(e0, fn) {
    e0.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sfx.init(); if (isCur(e0)) { TT.Act.unhint(); fn(e); } else if (cur) hintNow(); });
    return e0;
  }
  const next = (ms = 1300) => { const ph = R0.ph; Sfx.sparkle(); T.after(ms, () => { if (R0 && R0.ph === ph) go(ph + 1); }); };
  const stageXY = e => { const r = st.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  /* ---------- mini game: tip a container over something to pour ---------- */
  // o: { art, w, h, tilt, mouth() -> {cx, y, rx}, kind: stream|grains|chunks|drops, col, onPour(spout) -> true when full, can(), done() }
  function pourer(o) {
    let iv = 0, last = null, tilted = false, fin = false, n = 0;
    const stream = div('ck-stream', '', layer);
    const reach = () => t.offsetHeight * .46, ang = o.tilt * Math.PI / 180;
    const spoutOf = p => ({ x: p.x + reach() * Math.sin(ang), y: p.y - reach() * Math.cos(ang) });
    const stop = () => { if (iv) { T.stop(iv); iv = 0; } stream.classList.remove('on'); };
    const t = tool({
      html: `<div class="ck-ti" style="--tilt:${o.tilt}deg">${o.art}</div>`, w: o.w, h: o.h, big: o.big, keep: o.keep,
      move(p) {
        last = p; if (fin) return;
        const m = o.mouth(), s = spoutOf(p);
        const over = Math.abs(s.x - m.cx) < m.rx + 50 && s.y < m.y + 40 && s.y > m.y - 260;
        if (over !== tilted) { tilted = over; t.classList.toggle('tilt', over); if (!over) stop(); }
        if (over && !iv) iv = T.every(50, tick);
      },
      up() { stop(); tilted = false; t.classList.remove('tilt'); return t.classList.contains('ck-vanish'); },
    });
    function tick() {
      if (!last || fin) return;
      if (o.can && !o.can()) { stream.classList.remove('on'); return; }
      const s = spoutOf(last), m = o.mouth();
      if (!(Math.abs(s.x - m.cx) < m.rx * .95 && s.y < m.y + 10)) { stream.classList.remove('on'); return; }
      n++;
      const bottom = m.y + (m.dy || 8);
      if (o.kind === 'stream') { stream.style.background = o.col; stream.style.width = (o.sw || 11) + 'px'; stream.style.left = (s.x - (o.sw || 11) / 2) + 'px'; stream.style.top = s.y + 'px'; stream.style.height = Math.max(0, bottom - s.y) + 'px'; stream.classList.add('on'); if (n % 3 === 0) K.pour(); }
      else if (o.kind === 'grains') { if (n % 2 === 0) puff(layer, s.x + rnd(-10, 10), bottom - rnd(0, 14), o.col, rnd(18, 30), 40); for (let i = 0; i < 2; i++) fly(layer, 'ck-dot', s.x + rnd(-4, 4), s.y, s.x + rnd(-12, 12), bottom, rnd(260, 360), 'ease-in', `background:${o.col}`); if (n % 4 === 0) K.rattle(); }
      else if (o.kind === 'chunks') { if (n % 2 === 0) { fly(layer, 'ck-dot', s.x, s.y, s.x + rnd(-14, 14), bottom, 340, 'ease-in', `background:${o.col};width:10px;height:10px;border-radius:3px`); K.rattle(); } }
      else { if (n % 3 === 0) { fly(layer, 'ck-drop', s.x, s.y, s.x + rnd(-6, 6), bottom, 380, 'ease-in', `background:${o.col};border:2px solid ${shade(o.col, -0.25)}`); Sfx.tone(900 + Math.random() * 200, .06, 'sine', .05, 0, .6); } }
      if (o.onPour(s)) { stop(); t.classList.remove('tilt'); tilted = false; if (!o.reuse) { fin = true; t.classList.add('off'); } o.done && o.done(); }
    }
    // where to carry it so the spout is over the mouth
    t.pourTo = () => { const m = o.mouth(); return { x: m.cx - reach() * Math.sin(ang), y: m.y - 34 + reach() * Math.cos(ang) }; };
    return t;
  }

  /* ---------- mini game: knock an egg on the rim ---------- */
  function egg(o) {
    let cracks = 0, armed = true, left = o.n || 1, busy = false;
    const t = tool({
      html: `<div class="ck-ti">${ART.egg()}</div>`, w: 64, h: 80,
      move(p) {
        if (busy) return;
        const m = o.mouth(), bottom = p.y + t.offsetHeight * .42, inX = Math.abs(p.x - m.cx) < m.rx;
        if (bottom < m.y - 16) armed = true;
        if (armed && inX && bottom >= m.y - 4 && bottom < m.y + 60) { armed = false; crack(p); }
      },
      up(p) {
        const m = o.mouth();
        if (!busy && cracks < 3 && Math.abs(p.x - m.cx) < m.rx + 20 && p.y > m.y - 140 && p.y < m.y + 90) { busy = true; for (let i = cracks; i < 3; i++) T.after((i - cracks) * 300, () => crack(p, true)); return true; }
        return false;
      },
    });
    function crack(p, auto) {
      if (cracks >= 3) return;
      cracks++; K.crack(); t.classList.remove('wob'); void t.offsetWidth; t.classList.add('wob');
      const g = t.querySelector('.ck' + Math.min(2, cracks)); if (g) g.setAttribute('opacity', 1);
      if (cracks < 3) return;
      busy = true;
      const r = t.getBoundingClientRect(), sr = st.getBoundingClientRect(), ex = r.left - sr.left + r.width / 2, ey = r.top - sr.top + r.height / 2, m = o.mouth();
      vanish(t);
      [-1, 1].forEach(sd => { const h = div('ck-pt', `<svg viewBox="0 0 60 40" width="44" height="30">${P('M4,4 Q4,36 30,36 Q56,36 56,4 L46,10 L38,2 L30,10 L22,2 L14,10Z', '#fff6e4', '#d8c39a')}</svg>`, layer); h.style.cssText = `left:${ex}px;top:${ey}px`; h.animate([{ transform: `translate(-50%,-50%) rotate(${sd < 0 ? 180 : 0}deg)` }, { transform: `translate(calc(-50% + ${sd * 60}px), calc(-50% - 30px)) rotate(${sd * 60 + (sd < 0 ? 180 : 0)}deg)`, opacity: 0 }], { duration: 700, easing: 'ease-out', fill: 'forwards' }).onfinish = () => h.remove(); });
      const y = fly(layer, 'ck-pt', ex, ey, m.cx + rnd(-20, 20), m.y + 6, 420, 'ease-in');
      y.innerHTML = `<svg viewBox="0 0 40 40" width="40" height="40">${E(20, 22, 17, 10, '#fffbea', '#eadfb0')}${C(20, 20, 8, '#ffc928', '#e0a010')}</svg>`;
      T.after(430, () => {
        K.splat(); o.onCrack(); left--;
        if (left > 0) { cracks = 0; busy = false; armed = true; t.querySelectorAll('.ck1,.ck2').forEach(g2 => g2.setAttribute('opacity', 0)); t.reset(); t.classList.remove('gone', 'ck-vanish'); t.classList.add('ck-in'); T.after(500, () => t.classList.remove('ck-in')); hintNow(); }
        else { t.classList.add('off'); o.done(); }
      });
    }
    return t;
  }

  /* ---------- mini game: stir round and round ---------- */
  // o: { art, w, h, grab, tip (fraction of h below the finger), area() -> {cx, cy, rx, ry}, turns, prog(f, da, tip), done() }
  function stirrer(o) {
    let acc = 0, prevA = null, fin = false;
    const t = tool({
      html: `<div class="ck-ti">${o.art}</div>`, w: o.w, h: o.h, grab: o.grab || [.5, .2], big: o.big, direct: o.direct,
      down() { prevA = null; },
      move(p) {
        if (fin) return;
        const a0 = o.area(), tip = { x: p.x, y: p.y + t.offsetHeight * (o.tip === undefined ? .62 : o.tip) };
        const nx = (tip.x - a0.cx) / a0.rx, ny = (tip.y - a0.cy) / a0.ry, nd = Math.hypot(nx, ny);
        const inside = nd < 1.3;
        t.classList.toggle('stir', inside);
        if (inside && nd > .06) {
          const a = Math.atan2(ny, nx);
          if (prevA !== null) {
            let da = a - prevA; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
            acc += Math.min(Math.abs(da), 1.2);
            const f = clamp(acc / (Math.PI * 2 * o.turns), 0, 1);
            o.prog(f, da, tip);
            if (f >= 1) { fin = true; t.classList.remove('stir'); t.classList.add('off'); o.done(); }
          }
          prevA = a;
        } else prevA = null;
      },
      up() { t.classList.remove('stir'); return false; },
    });
    t.stirTo = () => { const a0 = o.area(); return { x: a0.cx + a0.rx * .3, y: a0.cy - t.offsetHeight * (o.tip === undefined ? .62 : o.tip) * .6 }; };
    return t;
  }

  /* ---------- mini game: rub back and forth (rolling pin, butter knife) ---------- */
  // o: { art, w, h, grab, area() -> box, need (px of rubbing), prog(f, p), done() }
  function rubber(o) {
    const sc = TT.Act.scrubber(); let fin = false;
    const t = tool({
      html: `<div class="ck-ti">${o.art}</div>`, w: o.w, h: o.h, grab: o.grab || [.5, .5], big: o.big,
      move(p, d) {
        if (fin) return;
        const q = o.point ? o.point(p, t) : p;
        if (!inB(q, o.area(), 16)) return;
        sc.feed(d.dx, d.dy);
        const f = clamp(sc.total / o.need, 0, 1);
        o.prog(f, q);
        if (f >= 1) { fin = true; t.classList.add('off'); o.done(); }
      },
    });
    return t;
  }

  /* ---------- mini game: turn a knob round with a finger ---------- */
  function knob(k, onDone) {
    let ang = 0, dd = null, fin = false, rev = false;
    // the same knob later turns the flame off again
    k._off = cb => { rev = true; fin = false; onDone = cb; k.classList.add('rev'); set(ang); };
    k.innerHTML = knobSvg(); k.classList.add('ck-knob');
    // the hint is a tap on the knob; its curved arrow shows which way to turn
    const set = a => { ang = a; k.querySelector('.kd').setAttribute('transform', `rotate(${(rev ? -a : a).toFixed(0)} 30 30)`); };
    const turn = da => { if (fin) return; set(clamp(ang + (rev ? -da : da), 0, 170)); if (Math.random() < .5) K.tick(1); if (rev ? ang <= 12 : ang >= 150) { fin = true; k.classList.remove('ckg'); K.click(); onDone(); } };
    k.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint();
      if (fin || !isCur(k)) { if (cur) hintNow(); return; }
      try { k.setPointerCapture(e.pointerId); } catch (_) { }
      const r = k.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      dd = { cx, cy, a: Math.atan2(e.clientY - cy, e.clientX - cx), moved: 0 }; R0.hold = true;
    });
    k.addEventListener('pointermove', e => {
      if (!dd) return;
      const a = Math.atan2(e.clientY - dd.cy, e.clientX - dd.cx); let da = a - dd.a; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI; dd.a = a;
      dd.moved += Math.abs(da); turn(Math.abs(da) * 57.3);
    });
    const up = () => { if (!dd) return; dd = null; R0.hold = false; if (!fin) { T.after(400, () => { if (!fin && isCur(k)) hintNow(); }); } };
    k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
    return k;
  }

  /* ======================================================================
     moving from step to step (and station to station)
     ====================================================================== */
  function go(i) {
    if (!R0 || !R0.rec) return;
    const ph = R0.rec.phases[i]; if (!ph) return;
    T.clear(); TT.Act.unhint(); cur = null; R0.hold = false; R0.ph = i; R0.tk = (R0.tk || 0) + 1;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (laterT) { clearTimeout(laterT); laterT = 0; }
    layer.classList.remove('fade');
    if (chef.expr) { chef.expr = null; chef.render(); }
    const build = () => {
      layer.innerHTML = ''; R0.tools = []; relayout = () => { }; shelfBg.innerHTML = '';
      R0.station = ph.st; act.step(i);
      const eat = ph.st === 'table';
      chef.show(!eat); D.show(eat); fadeShow(desk, !eat); fadeShow(shelfBg, !eat);
      if (eat) { D.reset(); D.render(); }
      doLayout();
      ph.build(R0.z);
      doLayout(); loops();
    };
    if (!R0.station || ph.st !== R0.station) {
      layer.classList.add('out'); Sfx.whoosh(); chef.fx('hop', 500);
      R0.readyAt = Date.now() + 950;
      panTo(ph.st);
      T.after(400, () => { build(); layer.classList.remove('out'); layer.classList.add('in'); void layer.offsetWidth; layer.classList.remove('in'); });
    } else {
      // same station: the old step fades out and the new one fades in
      layer.classList.remove('out', 'in'); layer.classList.add('fade'); R0.readyAt = Date.now() + 600;
      T.after(280, () => { build(); void layer.offsetWidth; layer.classList.remove('fade'); });
    }
  }

  // vegetables are washed before they are cut
  const vegPhase = foods => ({ veg: true, st: 'sink', icon: '💦', build: () => TT.Act.washVeg(st, foods.map(k => FOOD[k].art()), () => next(100)) });

  /* ---------- CUTTING BOARD: put the food on the board, cut it, carry the pieces ---------- */
  // dest: { html(), aspect, add(key) }
  const KN_EDGE = .42; // where along the knife (fraction of its width) the cut lands
  function chopPhase(foods, dest, onDone) {
    const board = el(ART.board()), dEl = el(dest.html()), onb = np('');
    onb.style.zIndex = 4;
    let qi = 0, cuts = [], onBoard = false, pile = null, armed = false, bb, fb, db;
    const items = foods.map((k, i) => tool({
      html: `<div class="ck-ti"><svg viewBox="0 -20 200 140">${FOOD[k].art()}</svg></div>`, w: 120, h: 84, big: 1.2,
      up(p) { if (i === qi && !onBoard && inB(p, bb, 24)) putOn(); return false; },
    }));
    const knife = tool({
      // held by the handle (right); the middle of the sharp edge (left of the finger, lower down) does the cutting
      html: `<div class="ck-ti">${ART.knife()}</div>`, w: 170, h: 60, grab: [.8, .5], big: 1.5,
      move(p) {
        if (!onBoard || pile) return;
        const tip = { x: p.x - knife.offsetWidth * (.8 - KN_EDGE), y: p.y + knife.offsetHeight * .3 };
        if (tip.y < fb.y + fb.h * .42) armed = true;
        if (armed && tip.y > fb.y + fb.h * .58 && tip.x > fb.x + fb.w * .1 && tip.x < fb.x + fb.w * .9) { armed = false; cut(tip); }
      },
    });
    function drawFood() { onb.innerHTML = cutFood(foods[qi], cuts, cuts.length ? 2 + cuts.length * 2 : 0); }
    function putOn() {
      onBoard = true; cuts = []; armed = false; vanish(items[qi]); drawFood(); relayout();
      onb.classList.remove('ck-in'); void onb.offsetWidth; onb.classList.add('ck-in'); K.clunk();
      // the faded copy waits just above the food, edge down, ready to chop
      want(knife, () => ({ x: fb.x + fb.w * .5 + knife.offsetWidth * (.5 - KN_EDGE), y: fb.y + fb.h * .12 - knife.offsetHeight * .3 }));
    }
    function cut(tip) {
      const f = FOOD[foods[qi]];
      let vx = clamp((tip.x - fb.x) / fb.w * 200, f.x0 + 8, f.x1 - 8);
      if (cuts.some(c => Math.abs(c - vx) < 16)) {
        const cand = [.25, .5, .75, .38, .62, .14, .86].map(t => f.x0 + (f.x1 - f.x0) * t).filter(c => !cuts.some(q => Math.abs(q - c) < 16));
        if (!cand.length) return;
        vx = cand.sort((a, b) => Math.abs(a - vx) - Math.abs(b - vx))[0];
      }
      cuts.push(vx); drawFood(); K.chop();
      onb.classList.remove('ck-in');
      for (let i = 0; i < 4; i++) fly(layer, 'ck-dot', tip.x, fb.y + fb.h * .5, tip.x + rnd(-36, 36), fb.y + fb.h * rnd(.7, 1.2), 380, 'ease-out', `background:${f.face}`);
      if (cuts.length === 1) chef.say('😮');
      if (cuts.length >= 3) { want(null); chef.happy('🔪✨'); T.after(600, makePile); }
    }
    function makePile() {
      const k = foods[qi]; onb.innerHTML = '';
      pile = tool({
        html: `<div class="ck-ti">${heapSvg(k, 7, qi + 2)}</div>`, w: 100, h: 100, big: 1.3,
        up(p) {
          if (!inB(p, db, 30)) return false;
          vanish(pile); dest.add(k); dEl.innerHTML = dest.html();
          dEl.classList.remove('ck-in'); void dEl.offsetWidth; dEl.classList.add('ck-in');
          K.pop(); sparkAt(st, mid(db), 8); pile = null; onBoard = false; qi++; want(null); T.after(450, nextFood);
          return true;
        },
      });
      pile.classList.add('ck-in');
      relayout(); want(pile, dEl);
    }
    function nextFood() { if (qi < foods.length) { relayout(); want(items[qi], () => mid(fb)); } else { chef.happy('😋', true); onDone(); } }
    relayout = () => {
      const w = G.work;
      bb = fitIn(sub(w, 0, 0, 1, .64), 1.5, .98, .5);
      fb = { x: bb.x + bb.w * .13, y: bb.y + bb.h * .27, w: bb.w * .66, h: bb.w * .33 };
      db = fitIn(sub(w, .1, .65, .8, .35), dest.aspect, .95, .5);
      box(board, bb); box(onb, fb); box(dEl, db);
      items.forEach((t, i) => { const g = i !== qi; if (!g && t.classList.contains('ck-gone')) unhide(t); t.classList.toggle('ck-gone', g); });
      shelf([items[qi], knife]);
      if (pile) { const s = fb.h * 1.5; placeTool(pile, { x: fb.x + fb.w / 2 - s / 2, y: fb.y + fb.h / 2 - s / 2, w: s, h: s }); }
    };
    nextFood();
  }
  // a little dish of chopped things (200x100)
  const dishSvg = keys => { const r = seeded(4); let s = E(100, 62, 92, 34, 'rgba(120,60,140,.14)') + oe(100, 56, 92, 34, '#ffffff') + E(100, 58, 68, 22, '#fff0f7', '#ffd3e8'); keys.forEach((k, j) => { for (let i = 0; i < 6; i++) s += piece(k, 60 + j * 70 + r() * 30 - 15, 52 + r() * 14, 1.6, r() * 360); }); return `<svg viewBox="0 0 200 100">${s}</svg>`; };

  /* ---------- MIXING BOWL: add things one by one, then stir ---------- */
  // specs: [{ type: 'pour', art, kind, col, rate } | { type: 'egg', n } | { type: 'stir', art, turns, bat, chunk }]
  function bowlPhase(B, specs, onDone, opt = {}) {
    const bowl = el(''), bid = uid('bw');
    const draw = () => { bowl.innerHTML = bowlSvg(B, bid); };
    let bg = null;
    const mouth = () => ({ cx: bg.cx, y: bg.sy, rx: bg.rx });
    B.adds = B.adds || [];
    let k = 0; const list = [];
    const step = () => { if (k < list.length) { const t = list[k]; want(t, t.pourTo || t.stirTo || (() => ({ x: bg.cx, y: bg.sy - 30 }))); } else onDone(); };
    const fin = () => { k++; want(null); chef.happy(); draw(); T.after(500, step); };
    specs.forEach(sp => {
      if (sp.type === 'egg') { const a = { kind: 'egg', n: 0, f: 0 }; B.adds.push(a); list.push(egg({ n: sp.n, mouth, onCrack() { a.n++; a.f = 1; draw(); }, done: fin })); }
      else if (sp.type === 'stir') list.push(stirrer({
        art: sp.art || ART.whisk(), w: sp.w || 60, h: sp.h || 150, turns: sp.turns || 4, big: 1.3,
        area: () => ({ cx: bg.cx, cy: bg.sy + 2, rx: bg.rx * .85, ry: bg.ry * 2.4 }),
        prog(f, da, tip) {
          B.mix = f; B.swirl = (B.swirl || 0) + da; if (sp.bat) B.bat = sp.bat; if (sp.chunk) B.chunk = sp.chunk;
          if (Math.random() < .25) K.whisk();
          if (Math.random() < .05) fly(layer, 'ck-dot', tip.x, bg.sy, tip.x + rnd(-60, 60), bg.sy - rnd(30, 70), 420, 'ease-out', `background:${B.bat || '#fff'}`);
          later(draw);
        },
        done() { draw(); sparkAt(st, { x: bg.cx, y: bg.sy }, 16); fin(); },
      }));
      else {
        const a = { kind: sp.kind, col: sp.col, f: 0 }; B.adds.push(a);
        list.push(pourer({ art: sp.art, w: sp.w || 80, h: sp.h || 100, tilt: sp.tilt || -112, kind: sp.kind, col: sp.col, mouth, big: 1.1, onPour() { a.f = Math.min(1, a.f + (sp.rate || .035)); later(draw); return a.f >= 1; }, done: fin }));
      }
    });
    draw();
    relayout = () => {
      const w = G.work, bw = Math.min(w.w * .86, w.h * .7 * 200 / 160, G.port ? 330 : 440), bh = bw * .8;
      const b = { x: w.x + (w.w - bw) / 2, y: w.y + w.h - bh - w.h * .05, w: bw, h: bh }; box(bowl, b);
      const s = bw / 200; bg = { cx: b.x + bw / 2, sy: b.y + 44 * s, rx: 80 * s, ry: 19 * s, b };
      shelf(list);
    };
    step();
    return { bowl, draw, bg: () => bg };
  }

  /* ---------- served: tap the dish and it glides onto the plate by itself ---------- */
  function serveTo(dish, plate, onDone, ghost) {
    if (ghost && !plate.querySelector('.ck-ghostp')) plate.insertAdjacentHTML('beforeend', `<div class="ck-onp ck-ghostp ck-fin">${ghost}</div>`);
    want(dish, null); // a tap, not a drag: the helping hand taps the dish
    let gone = false;
    const glide = () => {
      if (gone || !R0) return; gone = true; dish._free = true;
      want(null); TT.Act.unhint(); dish.classList.remove('glow'); dish.classList.add('ck-glide');
      const pb = { x: plate.offsetLeft, y: plate.offsetTop, w: plate.offsetWidth, h: plate.offsetHeight }, c = mid(pb);
      const dx = c.x - (dish.offsetLeft + dish.offsetWidth / 2), dy = c.y - (dish.offsetTop + dish.offsetHeight / 2);
      const k = Math.min(1, pb.w * .8 / Math.max(1, dish.offsetWidth));
      K.pop(); Sfx.whoosh();
      // up in a little arc, then down onto the plate
      dish.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${dx * .5}px, ${dy * .5 - 50}px) scale(${(1 + k) / 2 * 1.06})` }, { transform: `translate(${dx}px, ${dy}px) scale(${k})` }],
        { duration: 650, easing: 'ease-in-out', fill: 'forwards' });
      T.after(620, () => {
        vanish(dish); K.pop(); sparkAt(st, c, 14);
        chef.setExpr('love', 1500); chef.fx('bighop', 900); chef.say('😋💖'); K.yum();
        onDone(); next(1600);
      });
    };
    dish._tapServe = glide;
    // a drop on the plate still works too (if a child drags it there anyway)
    dish._serve = p => {
      if (!inB(p, { x: plate.offsetLeft, y: plate.offsetTop, w: plate.offsetWidth, h: plate.offsetHeight }, 40)) return false;
      glide(); return true;
    };
  }
  /* ======================================================================
     EATING at the table, bite by bite
     ====================================================================== */
  function buildEat() {
    const E0 = R0.rec.eat(R0.z), plate = np(plateSvg()), N = E0.drink ? 4 : 3;
    plate.style.zIndex = 5;
    let left = E0.pieces.length;
    const its = E0.pieces.map(art => {
      const it = { bites: 0, armed: true, mid: uid('bm') };
      it.t = tool({
        html: E0.drink ? `<div class="ck-ti">${art(1)}</div>` : foodHtml(art(), it.mid), w: 100, h: E0.drink ? 150 : 100, grab: [.5, .55],
        down() { it.armed = true; },
        move(p) {
          if (!it.t) return;
          const edge = { x: p.x, y: p.y - it.t.offsetHeight * (E0.drink ? .45 : .5 - .2 * it.bites) };
          const dist = Math.min(D.track({ x: p.x, y: p.y - it.t.offsetHeight * .5 }), D.track(p), D.track(edge));
          if (dist < 56 && !D.busy) bite(it, art); // near her mouth: a bite; held there, she keeps eating
        }, repeat: true,
        up() { D.untrack(); return false; },
      });
      it.t._free = true;
      return it;
    });
    function bite(it, art) {
      it.armed = false; it.bites++; D.busy = true;
      const m = D.toStage(150, 192), last = it.bites >= N;
      if (E0.drink) { it.t.querySelector('.ck-ti').innerHTML = art(1 - it.bites / N); K.gulp(); TT.floaty(st, '💧', m.x + 20, m.y, 'pop', 600); D.mouth(.3); T.after(260, () => D.mouth(0)); }
      else { biteMark(it.t, it.bites); K.crunch(); crumbs(st, m.x, m.y + 8, E0.col, 6); D.mouth(1); }
      if (last) { R0.hold = false; vanish(it.t, true); R0.tools = R0.tools.filter(t => t !== it.t); it.t = null; left--; sparkAt(st, m, 8); }
      const after = () => {
        if (left <= 0) return celebrate();
        D.yum(last); T.after(450, () => { D.busy = false; guide(); });
      };
      if (E0.drink) T.after(500, after); else T.after(140, () => D.chew(4, after));
    }
    function guide() { const it = its.find(i => i.t); if (it) want(it.t, () => D.toStage(150, 190), its.map(i => i.t).filter(Boolean)); }
    relayout = () => {
      const g = D.layout(G.W, G.H);
      box(plate, { x: g.pcx - g.pw / 2, y: g.pcy - g.pw * .22, w: g.pw, h: g.pw * .44 });
      const live = its.filter(i => i.t), n = live.length, fs = g.pw * (n > 2 ? .34 : .42);
      live.forEach((it, i) => { const off = n === 1 ? 0 : (i - (n - 1) / 2) * fs * .92; const h = E0.drink ? fs * 1.5 : fs; placeTool(it.t, { x: g.pcx + off - fs / 2, y: g.pcy - h * .8, w: fs, h }); });
    };
    T.after(700, () => D.say(R0.rec.emo + '😋', { think: true, ms: 2200 }));
    guide();
  }
  function celebrate() {
    R0.done = true; want(null);
    D.busy = true; D.setExpr('love', 3200); D.pose(true, 2600); D.fx('hop', 500); D.say('🥰💖', { ms: 2400 });
    D.float('💖', 150, 80, 'up', 6, 70); confetti(st); Sfx.sparkle(); K.yum();
    TT.Needs.bump('food', 40); TT.Needs.bump('fun', 15);
    // all eaten: wash up, then see the whole job again in order
    const icons = ['🧼', ...R0.rec.phases.map(p => p.icon), '🧽'];
    T.after(2600, () => TT.Act.washUp(st, () => act.finish(TT.Act.recap(st, icons))));
  }

  /* ======================================================================
     PICK A MEAL: she thinks of one, the child taps a card
     ====================================================================== */
  const MENU = [['pizza', '🍕', '#ffd3b0'], ['pancakes', '🥞', '#ffe9a6'], ['spaghetti', '🍝', '#ffd6d0'], ['salad', '🥗', '#d6f5c8'], ['smoothie', '🍓', '#ffd3e8'], ['toastie', '🥪', '#fff0c4'], ['cookies', '🍪', '#f3dcc0'], ['cupcakes', '🧁', '#e9d6ff']];
  function buildPick() {
    const wantIx = Math.floor(Math.random() * MENU.length);
    let chosen = false;
    act.steps(['🤔']); act.step(0);
    chef.show(true); D.show(false); fadeShow(desk, false); fadeShow(shelfBg, false);
    const cards = MENU.map(([id, emo, bg], i) => {
      const c = div('ck-card', `<span>${emo}</span>`, layer);
      c.style.background = `radial-gradient(circle at 35% 30%, #ffffff, ${bg} 70%)`;
      c.setAttribute('role', 'button'); c.setAttribute('aria-label', id);
      c.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.init(); choose(i); });
      return c;
    });
    function choose(i) {
      if (chosen) return; chosen = true; want(null); chef.unthink();
      const [id] = MENU[i];
      cards.forEach((c, k) => c.classList.add(k === i ? 'pickd' : 'fade'));
      Sfx.pop();
      if (i === wantIx) { chef.setExpr('love', 1600); chef.fx('bighop', 900); chef.say('😍💖'); K.yum(); sparkAt(st, mid({ x: cards[i].offsetLeft, y: cards[i].offsetTop, w: cards[i].offsetWidth, h: cards[i].offsetHeight }), 20); }
      else chef.happy('😋', true);
      T.after(1500, () => { if (id === 'cupcakes') A.go('bake'); else startRecipe(id); });
    }
    relayout = () => {
      const port = G.port;
      const area = port ? { x: 8, y: 8, w: G.W - 16, h: G.H - G.girl.h - 150 } : { x: G.girl.w + 16, y: 12, w: G.W - G.girl.w - 28, h: G.H - 24 };
      const cols = port ? 3 : 4, rows = Math.ceil(MENU.length / cols), cw = area.w / cols, chh = area.h / rows;
      const d = Math.min(cw, chh) * .8;
      cards.forEach((c, i) => { const cx = area.x + (i % cols + .5) * cw, cy = area.y + (Math.floor(i / cols) + .5) * chh; box(c, { x: cx - d / 2, y: cy - d / 2, w: d, h: d }); c.style.setProperty('--fs', (d * .5) + 'px'); });
      if (!chosen) chef.think('🤔' + MENU[wantIx][1], 0);
    };
    R0.readyAt = Date.now() + 1400;
    want(cards[wantIx]);
  }
  function startRecipe(id) {
    const rec = RECIPES[id];
    R0.rec = rec; R0.z = rec.init();
    act.steps(rec.phases.map(p => p.icon));
    TT.Act.unhint();
    TT.Act.washHands(st, () => go(0), { keepOn: !!rec.phases[0].veg }); // clean hands before cooking (then the vegetables go under the same water)
  }

  /* ======================================================================
     more small helpers for the recipes
     ====================================================================== */
  const inner = s => s.replace(/<\/?svg[^>]*>/g, '');
  const tb = t => ({ x: t.opt.x, y: t.opt.y, w: t.opt.w, h: t.opt.h });   // a tool's home box
  const elB = e => ({ x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight });
  // put a dish on a plate element (the dish sits in a square above the plate's middle)
  const onPlate = (plate, html) => { plate.innerHTML = plateSvg() + `<div class="ck-onp">${html}</div>`; plate.classList.remove('ck-in'); void plate.offsetWidth; plate.classList.add('ck-in'); };
  TT.css(`.ck-onp { position: absolute; left: 18%; right: 18%; bottom: 22%; aspect-ratio: 1; } .ck-onp svg { width: 100%; height: 100%; display: block; overflow: visible; }
  .tool.held .ck-roll { animation: ckspin 1.2s linear infinite; transform-box: fill-box; transform-origin: center; }`);
  const potBox = (cx, cy, pr, Rr) => ({ x: cx - pr * 100 / Rr, y: cy - pr * 100 / Rr, w: pr * 240 / Rr, h: pr * 200 / Rr });
  const sq = (c, s) => ({ x: c.x - s / 2, y: c.y - s / 2, w: s, h: s });

  // shake a jar or shaker over an area: bits fly down onto it
  // o: { art, w, h, tilt, area() -> box, step, bit(x, y) -> {x, y, c} | null, full(), done() }
  function shaker(o) {
    let acc = 0, fin = false;
    const t = tool({
      html: `<div class="ck-ti" style="--tilt:${o.tilt || 160}deg">${o.art}</div>`, w: o.w, h: o.h, big: o.big,
      move(p, d) {
        if (fin) return;
        const a = o.area(), over = p.x > a.x - 10 && p.x < a.x + a.w + 10 && p.y < a.y + a.h * .75 && p.y > a.y - a.h - 140;
        t.classList.toggle('tilt', over); if (!over) return;
        acc += Math.hypot(d.dx, d.dy);
        while (acc > (o.step || 10)) {
          acc -= (o.step || 10);
          const sx = p.x + rnd(-10, 10), sy = p.y + t.offsetHeight * .3, tg = o.bit(sx, sy);
          if (tg) fly(layer, 'ck-spr', sx, sy, tg.x, tg.y, 260, 'ease-in', `background:${tg.c}`);
          if (Math.random() < .35) K.rattle();
        }
        if (o.full()) { fin = true; t.classList.remove('tilt'); t.classList.add('off'); T.after(300, o.done); }
      },
      up() { t.classList.remove('tilt'); return false; },
    });
    return t;
  }
  // the stovetop with its two burners and knobs; returns geometry helpers
  function Stove() {
    const s = { el: el(stoveSvg()), fl: [np(flameSvg()), np(flameSvg())], kn: [el(''), el('')], b: null };
    s.fl.forEach(f => { f.classList.add('ck-flm'); f.style.zIndex = 2; });
    s.kn.forEach(k => { k.innerHTML = knobSvg(); });
    s.light = (i, on = true) => { s.fl[i].classList.toggle('on', on); if (on) { K.click(); K.fire(); } };
    s.lay = box0 => {
      const b = s.b = fitIn(box0, 320 / 240, .98, 0), vm = vmap(b, 320, 240), k = b.w / 320;
      box(s.el, b);
      s.burn = STOVE.b.map(([x, y]) => ({ ...vm(x, y), r: 64 * k }));
      STOVE.k.forEach(([x, y], i) => { const c = vm(x, y); box(s.kn[i], sq(c, 56 * k)); });
      s.burn.forEach((c, i) => box(s.fl[i], sq(c, 160 * c.r * 1.08 / 60)));
      return s.burn;
    };
    return s;
  }
  const flameOn = (i, s) => { s.light(i); for (let k = 0; k < 4; k++) T.after(k * 160, () => K.sizzle(3)); };

  /* ======================================================================
     PIZZA  🔪 chop -> 🫓 roll -> 🍅 sauce -> 🧀 cheese & toppings -> 🔥 pizza oven -> 😋
     ====================================================================== */
  function pizzaBoard(z, mode) {
    const board = el(ART.board()), pz = np(pizzaSvg(z));
    pz.style.zIndex = 4;
    let pb = null;
    const draw = () => { pz.innerHTML = pizzaSvg(z); };
    const disk = () => { const k = pb.w / 200, rr = (30 + 58 * z.roll) * k; return { cx: pb.x + pb.w / 2, cy: pb.y + pb.h / 2, r: rr, ri: rr - 16 * k }; };
    // a dashed outline shows the size to roll to / where the sauce goes; it fades when that is done
    const gh = np(''), dash = (r, col) => `<svg viewBox="0 0 200 200">${C(100, 100, r, 'none', col, 'stroke-width="3" stroke-dasharray="7 7"')}</svg>`;
    gh.style.zIndex = 5; gh.classList.add('ck-fade');
    let dabsEl = null;
    if (mode === 'roll') gh.innerHTML = dash(88, '#ff6fb5');
    else if (mode === 'sauce') gh.innerHTML = dash(76, '#e8463e');
    let list = [];
    if (mode === 'roll') {
      const pin = rubber({
        art: ART.pin(), w: 240, h: 60, big: 1.7, area: () => pb, need: 1600,
        prog(f, q) { z.roll = Math.max(z.roll, f); later(draw); if (Math.random() < .2) K.roll(); if (Math.random() < .07) puff(layer, q.x + rnd(-40, 40), q.y + 10, '#fffaf0', 22, 30); },
        done() { draw(); gh.style.opacity = 0; sparkAt(st, mid(pb), 14); chef.happy('🤩'); next(); },
      });
      list = [pin]; want(pin, () => mid(pb));
      T.after(600, () => chef.think('🫓↔️', 2200));
    } else if (mode === 'sauce') {
      // sauce goes on where the ladle goes: a dab is added along its path (capped), then it all smooths out
      const dabs = np(`<svg viewBox="0 0 200 200"><defs><clipPath id="${uid('sc')}"><circle cx="100" cy="100" r="76"/></clipPath></defs><g></g></svg>`);
      dabs.style.zIndex = 4; dabs.classList.add('ck-fade'); dabsEl = dabs;
      const dg = dabs.querySelector('g'); dg.setAttribute('clip-path', `url(#${dabs.querySelector('clipPath').id})`);
      let nd = 0, lastD = null;
      const dab = tip => {
        if (nd >= 140) return;
        const x = (tip.x - pb.x) / pb.w * 200, y = (tip.y - pb.y) / pb.h * 200;
        if (lastD && Math.hypot(x - lastD.x, y - lastD.y) < 7) return;
        lastD = { x, y }; nd++;
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', (15 + Math.random() * 5).toFixed(1)); c.setAttribute('fill', '#e8463e');
        dg.appendChild(c);
      };
      const ladle = stirrer({
        // the sauce goes on right under the finger: the finger holds the ladle's bowl (no lift), the handle rises above it
        art: ART.ladle('#e8463e'), w: 70, h: 160, grab: [.5, .9], tip: 0, direct: true, turns: 3, big: 1.3,
        area: () => { const d = disk(); return { cx: d.cx, cy: d.cy, rx: d.r * .75, ry: d.r * .75 }; },
        prog(f, da, tip) { dab(tip); if (Math.random() < .15) K.squish(); },
        done() { z.sauce = 1; draw(); gh.style.opacity = 0; T.after(60, () => { dabs.style.opacity = 0; }); chef.happy('😋'); next(); },
      });
      ladle.stirTo = () => { const d = disk(); return { x: d.cx + d.r * .25, y: d.cy - ladle.offsetHeight * .4 }; };
      list = [ladle]; want(ladle, ladle.stirTo);
      T.after(600, () => chef.think('🍅🔄', 2200));
    } else {
      const shk = shaker({
        art: ART.shaker(), w: 70, h: 100, tilt: 150, big: 1.1, area: () => pb, step: 9,
        bit() { const d = disk(), a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * d.ri; z.cheese = Math.min(1, z.cheese + .02); later(draw); return { x: d.cx + Math.cos(a) * r, y: d.cy + Math.sin(a) * r, c: '#fff3b0' }; },
        full: () => z.cheese >= 1,
        done() { chef.happy('🧀😋'); T.after(500, () => want(dishes[0], spot(), dishes)); },
      });
      let placed = 0;
      const kinds = z.chopped.filter((k, i, a) => a.indexOf(k) === i);
      // one fixed landing spot per hint (so the faded copy does not jump about)
      const spot = () => { const a = rnd(0, 6.28), f = rnd(.2, .7); return () => { const d = disk(), r = d.ri * f; return { x: d.cx + Math.cos(a) * r, y: d.cy + Math.sin(a) * r }; }; };
      const dishes = kinds.map((k, j) => {
        const t = tool({
          html: `<div class="ck-ti">${heapSvg(k, 6, 3 + j)}</div>`, w: 90, h: 90,
          up(p) {
            const d = disk(), dx = (p.x - d.cx) / d.ri, dy = (p.y - d.cy) / d.ri, n = Math.hypot(dx, dy);
            if (n > 1.25 || placed >= 14) return false;
            z.tops.push({ k, x: n > .92 ? dx * .92 / n : dx, y: n > .92 ? dy * .92 / n : dy, r: rnd(0, 360) }); placed++;
            draw(); K.pop(); sparkAt(st, p, 4); TT.count(st, placed, p.x, p.y - 20);
            if (placed === 4) { want(null); chef.setExpr('love', 1500); chef.say('🍕😍'); next(1700); }
            else if (placed < 4) want(dishes[placed % dishes.length], spot(), dishes);
            return false;
          },
        });
        return t;
      });
      list = [shk, ...dishes]; want(shk, () => mid(pb));
    }
    relayout = () => {
      const bb = fitIn(G.work, 1.5, .98, .5);
      box(board, bb);
      const s = Math.min(bb.h * .94, bb.w * .7); pb = sq(mid(bb), s); box(pz, pb); box(gh, pb);
      if (dabsEl) box(dabsEl, pb);
      shelf(list);
    };
  }
  function pizzaOven(z) {
    const ov = el(pizzaOvenSvg()), fire = np(fireSvg()), inov = np(''), ring = np(timerSvg(0, [.55, .8])), plate = el(plateSvg());
    fire.style.zIndex = 4; inov.style.zIndex = 5; ring.style.zIndex = 5; ov.style.zIndex = 2;
    inov.style.transformOrigin = '50% 100%'; inov.style.transform = 'scaleY(.36)';
    // a faded pizza already sits in the oven mouth: that is where the peel goes
    inov.innerHTML = pizzaSvg(z); inov.style.opacity = .32; inov.style.transition = 'opacity .4s ease';
    let mouthB = null, fireB = null, state = 'ready', f = 0, n = 0, heat = 0, said = {};
    // the fire is only embers until she feeds it logs; the pizza bakes only while it is hot
    const flames = () => { const sv = fire.firstElementChild; if (!sv) return; const k = clamp(heat / 2.2, 0, 1); sv.style.transition = 'transform .4s, opacity .4s'; sv.style.transformOrigin = '50% 100%'; sv.style.transform = `scale(${(.5 + .45 * k).toFixed(2)})`; sv.style.opacity = (.55 + .45 * k).toFixed(2); };
    const fireTo = () => ({ x: fireB.x + fireB.w / 2, y: fireB.y + fireB.h * .4 });
    const peelHtml = withPizza => `<div class="ck-ti"><svg viewBox="0 0 160 240">${inner(ART.peel())}${withPizza ? `<g transform="translate(80 70) scale(.62) translate(-100 -100)">${pizzaG(z)}</g>` : ''}</svg></div>`;
    const pad = p => ({ x: p.x, y: p.y - peel.offsetHeight * .56 });
    const peelTo = () => ({ x: mouthB.x + mouthB.w / 2, y: mouthB.y + mouthB.h * .55 + peel.offsetHeight * .56 });
    const peel = tool({
      html: peelHtml(true), w: 160, h: 240, grab: [.5, .85], big: 1.9,
      move(p) { if (state === 'baking' && f >= .25 && inB(pad(p), mouthB, 14)) take(); },
      up(p) { if (state === 'ready' && inB(pad(p), mouthB, 30)) putIn(); return false; },
    });
    const logT = tool({
      html: `<div class="ck-ti">${ART.log()}</div>`, w: 130, h: 64, grab: [.5, .5], big: 1.1, cls: 'off',
      up(p) { if (state === 'baking' && (inB(p, fireB, 40) || inB(p, mouthB, 20))) addLog(); return false; },
    });
    function addLog() {
      heat = Math.min(heat + 3.4, 6); flames(); K.fire(); Sfx.whoosh();
      const c = fireTo(); sparkAt(st, c, 10);
      for (let i = 0; i < 3; i++) T.after(i * 120, () => puff(layer, c.x + rnd(-24, 24), c.y - 10, 'rgba(255,190,120,.8)', 22, 70));
      fire.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18,1.3)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' });
      if (!said.l1) { said.l1 = 1; chef.happy('🔥😊'); }
    }
    function putIn() {
      state = 'baking'; peel.innerHTML = peelHtml(false); inov.innerHTML = pizzaSvg(z); inov.style.opacity = 1; Sfx.whoosh();
      chef.think('🪵🔥', 2400);
      want(logT, fireTo);
      let cold = 0;
      const iv = T.every(100, () => {
        if (state !== 'baking') { T.stop(iv); return; }
        if (heat > 0) {
          heat = Math.max(0, heat - .1); cold = 0;
          f = clamp(f + .1 / 9, 0, 1); z.bake = f * 1.35;
          ring.innerHTML = timerSvg(f, [.55, .8]);
          if (n++ % 4 === 0) inov.innerHTML = pizzaSvg(z);
          if (Math.random() < .07) K.fire();
          if (Math.random() < .12) puff(layer, mouthB.x + mouthB.w * rnd(.3, .7), mouthB.y + 10, 'rgba(255,255,255,.7)', 26, 60);
          if (n % 3 === 0) flames();
        } else if (cold++ === 0) {
          flames();
          // fire went low before the pizza is ready: ask for another log
          if (f < .55) { chef.think('🪵❓', 1800); want(logT, fireTo); }
        }
        if (f >= .55 && !said.g) { said.g = 1; K.ding(); chef.think('🍕✨', 1800); want(peel, peelTo); }
        if (f >= .9 && !said.l) { said.l = 1; chef.giggle(); }
      });
    }
    function take() {
      state = 'out'; heat = 0; flames(); logT.classList.add('off'); inov.style.transition = 'none'; inov.style.opacity = 0; peel.innerHTML = peelHtml(true); K.clunk();
      for (let i = 0; i < 5; i++) T.after(i * 150, () => puff(layer, mouthB.x + mouthB.w / 2 + rnd(-30, 30), mouthB.y + mouthB.h * .5, 'rgba(255,255,255,.85)', 34, 80));
      if (f < .55) { chef.happy('😊'); }
      else if (f <= .8) { chef.setExpr('love', 1600); chef.fx('bighop', 900); chef.say('🤩'); K.ding(); sparkAt(st, mid(mouthB), 18); }
      else { chef.giggle(); T.after(1400, () => chef.say('🤭👍')); }
      serveTo(peel, plate, () => { peel.innerHTML = peelHtml(false); onPlate(plate, pizzaSvg(z)); }, pizzaSvg(z));
    }
    relayout = () => {
      const w = G.work, ob = fitIn(sub(w, 0, 0, 1, .74), 300 / 260, .98, 0), vm = vmap(ob, 300, 260);
      box(ov, ob);
      const a = vm(92, 120), b = vm(208, 228); mouthB = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
      const fa = vm(100, 150), fb2 = vm(200, 228); fireB = { x: fa.x, y: fa.y, w: fb2.x - fa.x, h: fb2.y - fa.y }; box(fire, fireB);
      const pw = mouthB.w * .8; box(inov, { x: mouthB.x + (mouthB.w - pw) / 2, y: mouthB.y + mouthB.h - pw - 4, w: pw, h: pw });
      box(ring, sq(vm(150, 76), ob.w * .2));
      box(plate, fitIn(sub(w, .15, .76, .7, .24), 200 / 88, .95));
      shelf([peel, logT]);
      flames();
    };
    want(peel, peelTo);
    T.after(600, () => chef.think('🍕🔥', 2000));
  }
  function sliceArt(z) {
    const id = uid('sl');
    return `<defs><clipPath id="${id}"><path d="M50,98 L10,14 Q50,-4 90,14 Z"/></clipPath></defs><g clip-path="url(#${id})"><g transform="translate(50 98) scale(.98) translate(-100 -100)">${pizzaG(z)}</g></g>${L('M50,98 L10,14 M50,98 L90,14', shade('#e6a04c', -0.2), 2)}`;
  }

  const RECIPES = {};
  RECIPES.pizza = {
    emo: '🍕',
    init: () => ({ roll: 0, sauce: 0, cheese: 0, tops: [], bake: 0, chopped: [] }),
    phases: [
      vegPhase(['mushroom', 'pepper']),
      { st: 'board', icon: '🔪', build: z => chopPhase(['mushroom', 'pepper'], { aspect: 2, html: () => dishSvg(z.chopped), add: k => z.chopped.push(k) }, () => next()) },
      { st: 'board', icon: '🫓', build: z => pizzaBoard(z, 'roll') },
      { st: 'board', icon: '🍅', build: z => pizzaBoard(z, 'sauce') },
      { st: 'board', icon: '🧀', build: z => pizzaBoard(z, 'top') },
      { st: 'pizza', icon: '🔥', build: pizzaOven },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: z => ({ col: '#e6a04c', pieces: [0, 1, 2].map(() => () => sliceArt(z)) }),
  };

  /* ======================================================================
     PANCAKES  🥚 eggs, milk, flour -> 🥣 whisk -> 🍳 pour, wait, flip, stack (x3) -> 🥞 syrup & berry -> 😋
     ====================================================================== */
  function pancakeStove(z) {
    const sv = Stove(), panE = np(panSvg()), cake = np(''), plate = el(plateSvg()), stack = np('');
    cake.style.zIndex = 4; panE.style.zIndex = 3; stack.style.zIndex = 4;
    let pc = null, plB = null, pk = null, state = 'off', upAcc = 0, carrying = false, iv = 0;
    const B = Object.assign({}, z.B, { mix: 1 }), pb = bar();
    const drawCake = () => { if (!pk || carrying) { cake.innerHTML = ''; return; } cake.innerHTML = pancakeTop(pk.side ? pk.a : pk.a * .3, pk.r, pk.side ? 0 : clamp((pk.a - .25) / .5, 0, 1)); };
    const knob0 = knob(sv.kn[1], () => { flameOn(1, sv); state = 'pour'; newCake(); });
    const batter = pourer({
      art: bowlSvg(B, uid('bw')), w: 150, h: 120, tilt: -70, kind: 'stream', col: '#fbe6a8', sw: 16, reuse: true, big: 1.5,
      mouth: () => ({ cx: pc.x, y: pc.y + pc.r * .15, rx: pc.r * .7, dy: 0 }),
      can: () => state === 'pour',
      onPour() { pk.r = Math.min(1, pk.r + .05); drawCake(); if (Math.random() < .3) K.sizzle(3); return pk.r >= 1; },
      done() { state = 'cookA'; want(null); chef.think('🫧❓', 2400); },
    });
    const spatHtml = withCake => `<div class="ck-ti"><svg viewBox="0 0 70 170">${inner(ART.spatula())}${withCake ? E(35, 146, 36, 13, pcol(pk.b), ol(pcol(pk.b))) + E(35, 141, 31, 9, pcol(pk.a)) : ''}</svg></div>`;
    const tipOf = p => ({ x: p.x, y: p.y + spat.offsetHeight * .72 });
    const scoopTo = () => ({ x: pc.x, y: pc.y - spat.offsetHeight * .55 });
    const inPan = q => Math.hypot(q.x - pc.x, q.y - pc.y) < pc.r * 1.1;
    const spat = tool({
      html: spatHtml(false), w: 70, h: 170, grab: [.5, .2], big: 1.25,
      down() { upAcc = 0; },
      move(p, d) {
        const q = tipOf(p);
        upAcc = upAcc * .75 + Math.max(0, -d.dy);
        if (state === 'cookA' && pk.a >= .5 && inPan(q) && upAcc > 20) flip();
        else if (state === 'cookB' && pk.b >= .55 && inPan(q) && !carrying) scoop();
      },
      up(p) {
        if (carrying) {
          if (inB(p, plB, 40) || inB(tipOf(p), plB, 30)) { toPlate(); return false; }
          carrying = false; spat.innerHTML = spatHtml(false); drawCake(); want(spat, scoopTo); return false;
        }
        if (state === 'cookA' && pk.a >= .5 && inPan(tipOf(p))) flip();
        return false;
      },
    });
    function newCake() { pk = { r: 0, a: 0, b: 0, side: 0 }; drawCake(); T.after(500, () => want(batter, batter.pourTo)); }
    function flip() {
      state = 'flip'; K.flip(); want(null);
      cake.classList.remove('ck-flipa'); void cake.offsetWidth; cake.classList.add('ck-flipa');
      T.after(320, () => { pk.side = 1; drawCake(); });
      T.after(720, () => { cake.classList.remove('ck-flipa'); state = 'cookB'; chef.happy('🤩'); K.sizzle(8); });
    }
    function scoop() { carrying = true; drawCake(); spat.innerHTML = spatHtml(true); K.pop(); want(spat, plate); }
    function toPlate() {
      carrying = false; state = 'pour'; z.n++; spat.innerHTML = spatHtml(false);
      stack.innerHTML = stackSvg(z.n); stack.classList.remove('ck-in'); void stack.offsetWidth; stack.classList.add('ck-in');
      K.pop(); sparkAt(st, mid(plB), 10); TT.count(st, z.n, mid(plB).x, plB.y); chef.happy(z.n >= 2 ? '🥞😍' : '😋', z.n >= 2);
      pb.show(false);
      if (z.n >= 2) { state = 'done'; T.after(700, () => { chef.think('🔥🚫', 2000); knob0._off(() => { T.stop(iv); sv.light(1, false); chef.happy('👍'); next(1000); }); want(knob0); }); }
      else { pk = null; drawCake(); T.after(700, newCake); }
    }
    // the hob cooks whatever is in the pan
    iv = T.every(100, () => {
      if (!pk || carrying) return;
      // a bar by the pan fills while each side cooks (the bottom side cannot be seen)
      if (state === 'cookA') { pb.show(true); pb.set(pk.a / .5); } else if (state === 'cookB') { pb.show(true); pb.set(pk.b / .55); } else pb.show(false);
      if (state === 'cookA' || state === 'flip') {
        pk.a = Math.min(1.3, pk.a + .1 / 3); drawCake();
        if (pk.a >= .5 && !pk.askA) { pk.askA = 1; want(spat, () => ({ x: pc.x, y: pc.y - spat.offsetHeight * .5 })); chef.think('🥞⬆️', 2200); }
        if (pk.a > 1.2 && !pk.lol) { pk.lol = 1; chef.giggle(); }
      } else if (state === 'cookB') {
        pk.b = Math.min(1.3, pk.b + .1 / 2.4);
        if (pk.b >= .55 && !pk.askB) { pk.askB = 1; want(spat, scoopTo); }
      }
      if (state !== 'off' && state !== 'pour' && Math.random() < .3) K.sizzle(2);
      if (state !== 'off' && pk.r > .3 && Math.random() < .1) puff(layer, pc.x + rnd(-30, 30), pc.y - pc.r * .3, 'rgba(255,255,255,.8)', 24, 60);
    });
    relayout = () => {
      const w = G.work, burn = sv.lay(sub(w, 0, 0, 1, .7)), c = burn[1], pr = c.r * 1.15;
      box(panE, potBox(c.x, c.y, pr, 82));
      pc = { x: c.x, y: c.y, r: pr * 70 / 82 };
      box(cake, sq(pc, pc.r * 1.9)); pb.at(pc.x, pc.y + pc.r * 1.12);
      plB = fitIn(sub(w, .1, .72, .8, .28), 200 / 88, .95); box(plate, plB);
      const sw = plB.w * .6; box(stack, { x: plB.x + (plB.w - sw) / 2, y: plB.y + plB.h * .55 - sw * .8, w: sw, h: sw * .8 });
      shelf([batter, spat]);
    };
    if (z.n) stack.innerHTML = stackSvg(z.n);
    want(knob0);
    T.after(500, () => chef.think('🔥❓', 2000));
  }
  function pancakeFinish(z) {
    const plate = el(plateSvg()), stk = np(stackSvg(z.n, 0, false));
    stk.style.zIndex = 4;
    let sbx = null;
    const top = () => ({ cx: sbx.x + sbx.w / 2, y: sbx.y + sbx.h * (128 - (z.n - 1) * 22 - 5) / 160, rx: sbx.w * .3 });
    const syrup = pourer({
      art: ART.bottle('#c77a1e', '#8a5232', C(40, 76, 6, '#c77a1e')), w: 80, h: 110, tilt: -135, kind: 'stream', col: '#c77a1e', sw: 9, mouth: top, big: 1.1,
      onPour() { z.syrup = Math.min(1, z.syrup + .03); later(() => { stk.innerHTML = stackSvg(z.n, z.syrup, z.berry); }); return z.syrup >= 1; },
      done() { chef.happy('🤤'); T.after(500, () => want(berry, () => { const t0 = top(); return { x: t0.cx, y: t0.y - sbx.w * .1 }; })); },
    });
    const berry = tool({
      html: `<div class="ck-ti">${ART.strawberry()}</div>`, w: 80, h: 80,
      up(p) { if (!inB(p, sbx, 30)) return false; z.berry = true; stk.innerHTML = stackSvg(z.n, z.syrup, true); bump(stk); vanish(berry); K.pop(); sparkAt(st, p, 12); want(null); chef.setExpr('love', 1500); chef.say('🥞😍'); next(1600); return true; },
    });
    relayout = () => {
      const pl = fitIn(sub(G.work, .05, .4, .9, .55), 200 / 88, .92); box(plate, pl);
      const sw = pl.w * .72; sbx = { x: pl.x + (pl.w - sw) / 2, y: pl.y + pl.h * .55 - sw * .8, w: sw, h: sw * .8 }; box(stk, sbx);
      shelf([syrup, berry]);
    };
    want(syrup, syrup.pourTo);
  }
  const pancakeBite = berry => { let s = ''; for (let i = 0; i < 3; i++) s += oe(50, 82 - i * 14, 40, 11, pcol(1)) + E(50, 78 - i * 14, 35, 7, pcol(.8)); s += E(50, 52, 28, 6, '#c77a1e') + P('M30,54 L36,54 L34,66 Q33,70 31,66Z M64,55 L70,55 L68,70 Q67,74 65,70Z', '#c77a1e'); if (berry) s += `<g transform="translate(36 22) scale(.36)">${inner(ART.strawberry())}</g>`; return s; };
  RECIPES.pancakes = {
    emo: '🥞',
    init: () => ({ B: { adds: [] }, n: 0, syrup: 0, berry: false }),
    phases: [
      { st: 'bowl', icon: '🥚', build: z => bowlPhase(z.B, [{ type: 'egg', n: 2 }, { type: 'pour', art: ART.milk(), kind: 'stream', col: '#ffffff' }, { type: 'pour', art: ART.flour(), kind: 'grains', col: '#fffaf0' }], () => next()) },
      { st: 'bowl', icon: '🥣', build: z => bowlPhase(z.B, [{ type: 'stir', turns: 4, bat: '#fbe6a8' }], () => { chef.happy('🤩', true); next(); }) },
      { st: 'stove', icon: '🍳', build: pancakeStove },
      { st: 'board', icon: '🥞', build: pancakeFinish },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: z => ({ col: '#e8a24a', pieces: [0, 1, 2].map(i => () => pancakeBite(i === 1 && z.berry)) }),
  };

  /* ======================================================================
     SPAGHETTI  🔪 tomatoes -> 🍳 boil water, pasta in, stir; cook the sauce -> 🚰 drain, onto the plate -> 🍅 sauce & cheese -> 😋
     ====================================================================== */
  function spagStove(z) {
    const sv = Stove(), pot = np(potSvg(z.pot)), sp = np(potSvg(z.sp, true));
    pot.style.zIndex = 3; sp.style.zIndex = 3;
    let pc = null, sc = null, heatP = false, heatS = false;
    const drawPot = () => { pot.innerHTML = potSvg(z.pot); }, drawSp = () => { sp.innerHTML = potSvg(z.sp, true); };
    const pasta = tool({
      html: `<div class="ck-ti">${ART.pasta()}</div>`, w: 70, h: 120,
      up(p) {
        if (!inB(p, sq(pc, pc.r * 2.2), 10)) return false;
        z.pot.pasta = 1; vanish(pasta); drawPot(); K.splash();
        for (let i = 0; i < 6; i++) fly(layer, 'ck-dot', pc.x, pc.y, pc.x + rnd(-70, 70), pc.y - rnd(20, 70), 400, 'ease-out', 'background:#bfe6ff');
        chef.happy('😮'); want(null); T.after(600, () => want(spoon, spoon.stirTo));
        return true;
      },
    });
    const spoon = stirrer({
      art: ART.spoon(), w: 50, h: 160, grab: [.5, .12], tip: .78, turns: 3, big: 1.25,
      area: () => ({ cx: pc.x, cy: pc.y, rx: pc.r * .8, ry: pc.r * .8 }),
      prog(f) { z.pot.cook = f; later(drawPot); if (Math.random() < .2) K.bubble(); },
      done() { z.pot.cook = 1; drawPot(); chef.happy('😋'); T.after(600, () => { knob0._off(() => { sv.light(0, false); heatP = false; toSauce(); }); want(knob0); chef.think('🔥🚫', 2000); }); },
    });
    // pasta is cooked and its flame is off: now the sauce
    const toSauce = () => T.after(400, () => { vanish(spoon); spoon2.classList.remove('gone'); unhide(spoon2); relayout(); want(knob1); chef.think('🍅🔥', 2000); });
    const spoon2 = stirrer({
      art: ART.spoon(), w: 50, h: 160, grab: [.5, .12], tip: .78, turns: 2, big: 1.25,
      area: () => ({ cx: sc.x, cy: sc.y, rx: sc.r * .8, ry: sc.r * .8 }),
      prog(f) { z.sp.sauce = Math.max(z.sp.sauce, f); later(drawSp); if (Math.random() < .2) K.squish(); },
      done() { z.sp.sauce = 1; drawSp(); chef.happy('🍝😍', true); T.after(600, () => { knob1._off(() => { sv.light(1, false); heatS = false; next(900); }); want(knob1); chef.think('🔥🚫', 2000); }); },
    });
    spoon2.classList.add('gone');
    const knob0 = knob(sv.kn[0], () => { flameOn(0, sv); heatP = true; want(null); chef.think('🫧❓', 2600); });
    const knob1 = knob(sv.kn[1], () => { flameOn(1, sv); heatS = true; z.sp.hot = 0; want(null); T.after(1200, () => want(spoon2, spoon2.stirTo)); });
    T.every(100, () => {
      if (heatP && z.pot.hot < 1) { z.pot.hot = Math.min(1, z.pot.hot + .1 / 2.6); drawPot(); if (Math.random() < .3) K.bubble(); if (z.pot.hot >= 1) { K.ding(); chef.think('🍝❓', 2000); want(pasta, () => pc); } }
      if (heatP && Math.random() < (z.pot.hot > .5 ? .2 : .05)) puff(layer, pc.x + rnd(-pc.r * .6, pc.r * .6), pc.y - pc.r * .4, 'rgba(255,255,255,.85)', 30, 70);
      if (heatP && z.pot.hot >= 1 && Math.random() < .15) K.bubble();
      if (heatS && Math.random() < .15) { puff(layer, sc.x + rnd(-20, 20), sc.y - sc.r * .3, 'rgba(255,220,210,.8)', 24, 50); K.sizzle(2); }
    });
    relayout = () => {
      const burn = sv.lay(sub(G.work, 0, 0, 1, .9));
      pc = { x: burn[0].x, y: burn[0].y, r: burn[0].r * 1.2 * 72 / 84 };
      box(pot, potBox(burn[0].x, burn[0].y, burn[0].r * 1.2, 84));
      sc = { x: burn[1].x, y: burn[1].y, r: burn[1].r * 1.05 * 54 / 66 };
      box(sp, potBox(burn[1].x, burn[1].y, burn[1].r * 1.05, 66));
      shelf([pasta, isGone(spoon) ? spoon2 : spoon]);
    };
    want(knob0);
    T.after(500, () => chef.think('💧🔥', 2000));
  }
  function spagSink(z) {
    const sink = el(sinkSvg()), plate = el(plateSvg());
    let sb = null, cb = null, plB = null;
    const col = tool({ html: `<div class="ck-ti">${colanderSvg(false)}</div>`, w: 200, h: 130, keep: true, big: 2 });
    const pot = tool({
      html: `<div class="ck-ti" style="--tilt:-60deg">${potSvg(z.pot)}</div>`, w: 240, h: 200, big: 1.5,
      move(p) { pot.classList.toggle('tilt', inB(p, cb, 50)); },
      up(p) {
        pot.classList.remove('tilt');
        if (!inB(p, cb, 50) || pot.classList.contains('ck-keep')) return false;
        pot.classList.add('tilt', 'ck-keep', 'off'); K.splash(); T.after(300, K.splash);
        for (let i = 0; i < 14; i++) T.after(i * 60, () => { fly(layer, 'ck-drop', cb.x + cb.w * rnd(.3, .7), cb.y, cb.x + cb.w * rnd(.2, .8), cb.y + cb.h * 1.2, 400, 'ease-in', 'background:#bfe6ff;border:2px solid #8fc0e6'); puff(layer, cb.x + cb.w * rnd(.2, .8), cb.y, 'rgba(255,255,255,.9)', 36, 90); });
        let dr = 0;
        const div0 = T.every(70, () => {
          dr = Math.min(1, dr + .07);
          pot.querySelector('.ck-ti').innerHTML = potSvg({ ...z.pot, water: 1 - dr, pasta: 1 - dr });
          col.querySelector('.ck-ti').innerHTML = colanderSvg(true, 1, dr);
          if (dr >= 1) { T.stop(div0); z.pot.water = 0; pot.classList.remove('tilt'); pot.classList.add('off'); chef.happy('😮✨'); }
        });
        T.after(1500, () => { vanish(pot); serveTo(col, plate, () => onPlate(plate, `<svg viewBox="0 20 200 100">${spagG(1, 0, 0)}</svg>`), `<svg viewBox="0 20 200 100">${spagG(1, 0, 0)}</svg>`); });
        want(null);
        return true;
      },
    });
    relayout = () => {
      const w = G.work; sb = fitIn(sub(w, 0, 0, 1, .66), 1.5, .98, 0); box(sink, sb);
      const vm = vmap(sb, 300, 200), c = vm(150, 112), cw = sb.w * .5;
      cb = { x: c.x - cw / 2, y: c.y - cw * .65 / 2, w: cw, h: cw * .65 };
      placeTool(col, cb);
      plB = fitIn(sub(w, .12, .68, .76, .32), 200 / 88, .95); box(plate, plB);
      shelf([pot]);
    };
    want(pot, () => mid(cb));
    T.after(500, () => chef.think('💧➡️🚰', 2000));
  }
  function spagSauce(z) {
    const plate = el(plateSvg()), dish = np('');
    dish.style.zIndex = 4;
    let pb = null;
    const draw = () => { dish.innerHTML = `<svg viewBox="0 20 200 100">${spagG(1, z.pl.sauce, z.pl.cheese)}</svg>`; };
    const pour = pourer({
      art: potSvg(z.sp, true), w: 120, h: 100, tilt: -70, kind: 'stream', col: '#d8342a', sw: 15, big: 1.4,
      mouth: () => ({ cx: pb.x + pb.w / 2, y: pb.y + pb.h * .45, rx: pb.w * .25, dy: 0 }),
      onPour() { z.pl.sauce = Math.min(1, z.pl.sauce + .03); later(draw); return z.pl.sauce >= 1; },
      done() { chef.happy('😋'); T.after(500, () => want(shk, () => mid(pb))); },
    });
    const shk = shaker({
      art: ART.shaker(), w: 70, h: 100, tilt: 150, area: () => pb, step: 10,
      bit(x) { z.pl.cheese = Math.min(1, z.pl.cheese + .04); later(draw); return { x: clamp(x, pb.x + pb.w * .3, pb.x + pb.w * .7), y: pb.y + pb.h * rnd(.35, .6), c: '#fff6c8' }; },
      full: () => z.pl.cheese >= 1,
      done() { chef.setExpr('love', 1500); chef.say('🍝😍'); next(1600); },
    });
    draw();
    relayout = () => {
      const pl = fitIn(sub(G.work, .02, .3, .96, .66), 200 / 88, .95); box(plate, pl);
      const dw = pl.w * .76; pb = { x: pl.x + (pl.w - dw) / 2, y: pl.y + pl.h * .5 - dw * .5 * .6, w: dw, h: dw * .5 }; box(dish, pb);
      shelf([pour, shk]);
    };
    want(pour, pour.pourTo);
  }
  const forkG = top => `${R(45, 52, 10, 46, 5, '#c9a7ff', '#9b6bff', 'stroke-width="2.5"')}${P('M38,58 L38,40 M44,58 L44,38 M50,58 L50,38 M56,58 L56,38 M62,58 L62,40', 'none', '#b8bfd0', 'stroke-width="3.5" stroke-linecap="round"')}${R(37, 54, 26, 8, 4, '#dfe5f1', '#b8bfd0')}${top}`;
  const forkSpag = () => forkG(oc(50, 30, 24, '#f9e2a0') + L('M30,26 Q50,10 70,26 M28,34 Q50,18 72,34 M32,42 Q50,28 68,42', '#e8c770', 3) + E(52, 18, 14, 8, '#d8342a') + C(46, 16, 3, '#ff6a50') + R(56, 14, 5, 2.4, 1.2, '#fff6c8') + R(40, 22, 5, 2.4, 1.2, '#fff6c8'));
  RECIPES.spaghetti = {
    emo: '🍝',
    init: () => ({ pot: { water: 1, hot: 0, pasta: 0, cook: 0 }, sp: { sauce: 0, toms: 0 }, pl: { sauce: 0, cheese: 0 } }),
    phases: [
      vegPhase(['tomato']),
      { st: 'board', icon: '🔪', build: z => chopPhase(['tomato'], { aspect: 1.2, html: () => potSvg(z.sp, true), add: () => { z.sp.toms += 10; } }, () => next()) },
      { st: 'stove', icon: '🍳', build: spagStove },
      { st: 'sink', icon: '🚰', build: spagSink },
      { st: 'board', icon: '🍅', build: spagSauce },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: () => ({ col: '#d8342a', pieces: [0, 1, 2].map(() => forkSpag) }),
  };

  /* ======================================================================
     SALAD  🔪 cucumber, tomato, carrot into the bowl -> 🥗 toss -> 🫒 dressing, onto the plate -> 😋
     ====================================================================== */
  function saladB(z) {
    const B = z.B;
    B.extra = () => {
      let s = P('M18,44 Q22,8 60,6 Q100,-8 140,6 Q178,8 182,44 Z', '#8be07a', '#5fbf5a', 'stroke-width="2.5"') + L('M40,30 Q60,14 80,26 M96,18 Q118,4 138,20 M60,40 Q90,28 120,38', '#c8f7b8', 3);
      B.pcs.forEach(q => { s += piece(q.k, q.x, q.y, 1.5, q.r); });
      if (B.dress > 0) { const r = seeded(12); for (let i = 0; i < 14 * B.dress; i++) s += C(40 + r() * 120, 8 + r() * 34, 2.5 + r() * 2, '#ffe27a', '', 'opacity=".85"'); }
      return s;
    };
    return B;
  }
  const shuffleSalad = B => B.pcs.forEach(q => { q.x = rnd(38, 162); q.y = rnd(10, 40); q.r = rnd(0, 360); });
  function bowlBox(area, frac = .7) {
    const bw = Math.min(area.w * .86, area.h * frac * 200 / 160, G.port ? 330 : 440), bh = bw * .8;
    const b = { x: area.x + (area.w - bw) / 2, y: area.y + area.h - bh - area.h * .05, w: bw, h: bh }, s = bw / 200;
    return { b, cx: b.x + bw / 2, sy: b.y + 44 * s, rx: 80 * s, ry: 19 * s };
  }
  function saladToss(z) {
    const B = saladB(z), plate = el(plateSvg()), bid = uid('bw');
    const bowl = tool({ html: `<div class="ck-ti">${bowlSvg(B, bid)}</div>`, w: 200, h: 160, keep: true, big: 2.6 });
    const draw = () => { bowl.querySelector('.ck-ti').innerHTML = bowlSvg(B, bid); };
    let bg = null, acc = 0;
    const tb0 = bar();
    const spoons = stirrer({
      art: ART.saladSpoons(), w: 90, h: 160, grab: [.5, .12], tip: .72, turns: 3, big: 1.35,
      area: () => ({ cx: bg.cx, cy: bg.sy - bg.ry, rx: bg.rx * .85, ry: bg.ry * 2.6 }),
      prog(f, da, tip) {
        acc += Math.abs(da);
        if (acc > .5) { acc = 0; shuffleSalad(B); draw(); K.squish(); if (Math.random() < .5) TT.floaty(layer, pick(['🥬', '🍅', '🥒']), tip.x + rnd(-20, 20), bg.sy - 20, 'pop', 700); }
        bowl.classList.toggle('ck-buzz', true); T.after(150, () => bowl.classList.remove('ck-buzz'));
        tb0.show(true); tb0.set(f);
      },
      done() { tb0.set(1); T.after(400, () => tb0.show(false)); bowl.classList.remove('ck-buzz'); draw(); sparkAt(st, { x: bg.cx, y: bg.sy }, 14); chef.happy('🥗😋', true); const dishH = () => `<svg viewBox="0 -30 200 190">${bowlSvg(B, uid('bw')).replace(/<\/?svg[^>]*>/g, '')}</svg>`; T.after(600, () => serveTo(bowl, plate, () => onPlate(plate, dishH()), dishH())); },
    });
    relayout = () => { bg = bowlBox(sub(G.work, 0, 0, 1, .66), .85); placeTool(bowl, bg.b); box(plate, fitIn(sub(G.work, .12, .68, .76, .32), 200 / 88, .95)); tb0.at(bg.cx, bg.b.y + bg.b.h + 10); shelf([spoons]); };
    want(spoons, spoons.stirTo);
    T.after(500, () => chef.think('🥗🔄', 2000));
  }
  function saladDress(z) {
    const B = saladB(z), bid = uid('bw');
    const bowlT = tool({ html: `<div class="ck-ti">${bowlSvg(B, bid)}</div>`, w: 200, h: 160, keep: true, big: 2.6 });
    let bg = null;
    const bottle = pourer({
      art: ART.bottle('#ffe27a', '#7de3c4', C(40, 76, 5, '#7de3c4')), w: 80, h: 110, tilt: -130, kind: 'drops', col: '#ffe27a', big: 1.1,
      mouth: () => ({ cx: bg.cx, y: bg.sy - bg.ry * 2, rx: bg.rx * .8 }),
      onPour() { B.dress = Math.min(1, (B.dress || 0) + .04); later(() => { bowlT.querySelector('.ck-ti').innerHTML = bowlSvg(B, bid); }); return B.dress >= 1; },
      done() { chef.happy('😋'); next(); },
    });
    relayout = () => {
      bg = bowlBox(G.work); placeTool(bowlT, bg.b);
      shelf([bottle]);
    };
    want(bottle, bottle.pourTo);
  }
  const forkSalad = () => forkG(`<g transform="translate(50 30)">${o('M-24,4 Q-26,-14 -10,-16 Q0,-28 12,-16 Q28,-14 24,4 Q12,14 0,8 Q-12,14 -24,4Z', '#8be07a')}${FOOD.tomato.piece().replace(/^/, '<g transform="translate(-8 -6) scale(.9)">') + '</g>'}<g transform="translate(10 -2) scale(.8)">${FOOD.cucumber.piece()}</g></g>`);
  RECIPES.salad = {
    emo: '🥗',
    init: () => ({ B: { adds: [], bc: '#a6f0d8', pcs: [], dress: 0 } }),
    phases: [
      vegPhase(['cucumber', 'tomato', 'carrot']),
      { st: 'board', icon: '🔪', build: z => { const B = saladB(z); const id = uid('bw'); chopPhase(['cucumber', 'tomato', 'carrot'], { aspect: 1.25, html: () => bowlSvg(B, id), add: k => { for (let i = 0; i < 5; i++) B.pcs.push({ k, x: rnd(38, 162), y: rnd(10, 40), r: rnd(0, 360) }); } }, () => next()); } },
      { st: 'bowl', icon: '🫒', build: saladDress },
      { st: 'bowl', icon: '🥗', build: saladToss },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: () => ({ col: '#8be07a', pieces: [0, 1, 2].map(() => forkSalad) }),
  };

  /* ======================================================================
     SMOOTHIE  🍓 fruit & milk into the blender -> 🌀 hold the button -> 🥤 pour, straw, serve -> 😋
     ====================================================================== */
  const FRUIT = {
    strawberry: { col: '#ff3f6a', art: ART.strawberry },
    banana: { col: '#ffe27a', art: ART.banana },
    berries: { col: '#7a6cff', art: ART.berries },
  };
  const fruitLayer = k => ({ kind: 'fruit', h: .17, col: FRUIT[k].col, art: y => [38, 80, 122].map((x, i) => `<g transform="translate(${x} ${y + (i % 2) * 6}) scale(.5) rotate(${i * 50}) translate(-40 -40)">${inner(FRUIT[k].art())}</g>`).join('') });
  function smoothieFill(z) {
    const bl = el(''), cid = uid('bl'), B = z.B;
    const draw = () => { bl.innerHTML = blenderSvg(B, cid); };
    let bb = null, jug = null;
    const mouth = () => ({ cx: jug.x + jug.w / 2, y: jug.y + jug.h * .12, rx: jug.w * .42, dy: jug.h * .5 });
    const order = ['strawberry', 'banana', 'berries'];
    let k = 0;
    const fruits = order.map(f => tool({
      html: `<div class="ck-ti">${FRUIT[f].art()}</div>`, w: 80, h: 80,
      up(p) {
        if (!inB(p, { x: jug.x, y: jug.y - jug.h * .3, w: jug.w, h: jug.h * 1.3 }, 20)) return false;
        const t = fruits[k]; vanish(t);
        const fl = fly(layer, 'ck-pt', p.x, p.y, mouth().cx, jug.y + jug.h * (.85 - B.layers.length * .15), 380, 'ease-in'); fl.innerHTML = `<svg viewBox="0 0 80 80" width="60" height="60">${inner(FRUIT[f].art())}</svg>`;
        T.after(380, () => { B.layers.push(fruitLayer(f)); draw(); K.pop(); });
        k++; want(null); chef.happy(pick(['😋', '🤩', '💖'])); T.after(700, nextOne);
        return true;
      },
    }));
    let milkL = null;
    const milk = pourer({
      art: ART.milk(), w: 80, h: 100, tilt: -112, kind: 'stream', col: '#ffffff', mouth, big: 1.1,
      onPour() { if (!milkL) { milkL = { kind: 'liquid', h: 0, col: '#fdfcff' }; B.layers.unshift(milkL); } milkL.h = Math.min(.3, milkL.h + .012); later(draw); return milkL.h >= .3; },
      done() { chef.happy('😋'); next(); },
    });
    // the faded fruit sits where it will land in the jug
    function nextOne() { if (k < fruits.length) want(fruits[k], () => ({ x: mouth().cx, y: jug.y + jug.h * (.85 - B.layers.length * .15) })); else want(milk, milk.pourTo); }
    draw();
    relayout = () => {
      bb = fitIn(sub(G.work, .05, 0, .9, 1), 160 / 300, .96, 1); box(bl, bb);
      const vm = vmap(bb, 160, 300), a = vm(30, 40), b = vm(130, 214); jug = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
      shelf([...fruits.filter(t => !isGone(t)), milk]);
    };
    nextOne();
    T.after(500, () => chef.think('🍓🍌🫐', 2200));
  }
  function smoothieBlend(z) {
    const bl = el(''), cid = uid('bl'), B = z.B, lidOn = np(lidSvg()), sw = el(switchSvg(), 'ck-switch');
    const draw = () => { bl.innerHTML = blenderSvg(B, cid); };
    let holding = false, iv = 0, n = 0, bb = null, lidB = null, swB = null, dd = null, pos = 0, hasLid = false;
    B.level = B.level || .78;
    // a faded lid already sits on top: that is where the lid goes
    lidOn.style.opacity = .3; lidOn.style.transition = 'opacity .4s ease'; lidOn.style.zIndex = 4; sw.style.zIndex = 4;
    // 1. the lid goes on first
    const lid = tool({
      html: `<div class="ck-ti">${lidSvg()}</div>`, w: 120, h: 50, big: 1.2,
      up(p) {
        if (!inB(p, { x: lidB.x, y: lidB.y - lidB.h * 2, w: lidB.w, h: lidB.h * 4 }, 30)) return false;
        hasLid = true; vanish(lid); lidOn.style.opacity = 1; bump(lidOn); K.clunk(); want(null);
        chef.happy('👍'); T.after(500, () => want(sw, swTo, [], knobEl())); return true;
      },
    });
    // 2. slide the switch over and hold it there while it whizzes
    const knobEl = () => sw.querySelector('.swk');
    const setPos = f => { pos = clamp(f, 0, 1); knobEl().setAttribute('transform', `translate(${(pos * 56).toFixed(1)} 0)`); };
    const swTo = () => ({ x: swB.x + swB.w * .82, y: swB.y + swB.h / 2 });
    sw.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint();
      if (!hasLid || !isCur(sw) || B.mixed >= 1) { if (cur) hintNow(); return; }
      try { sw.setPointerCapture(e.pointerId); } catch (_) { }
      dd = { x: e.clientX }; R0.hold = true; sw.classList.remove('ckg'); K.click();
    });
    // the knob follows the finger along the track (grab it anywhere)
    sw.addEventListener('pointermove', e => {
      if (!dd) return;
      const r = sw.getBoundingClientRect(); setPos(((e.clientX - r.left) / r.width * 100 - 22) / 56);
      const on = pos > .75;
      if (on && !holding) start(); else if (!on && holding) stop();
    });
    const swUp = () => { if (!dd) return; dd = null; stop(); setPos(0); R0.hold = false; if (B.mixed < 1) { sw.classList.add('ckg'); T.after(500, () => { if (B.mixed < 1) hintNow(); }); } };
    sw.addEventListener('pointerup', swUp); sw.addEventListener('pointercancel', swUp);
    function start() {
      holding = true; B.spin = true; bl.classList.add('ck-buzz'); lidOn.classList.add('ck-buzz'); chef.setExpr('surprised'); K.click();
      if (!iv) iv = T.every(60, () => {
        if (!holding) return;
        B.mixed = Math.min(1, B.mixed + .06 / 2.6); if (n++ % 2 === 0) draw();
        if (n % 4 === 0) K.whirr();
        if (Math.random() < .2) TT.floaty(layer, pick(['💗', '✨', '🍓']), bb.x + bb.w * rnd(.2, .8), bb.y + bb.h * .2, 'pop', 700);
        if (B.mixed >= 1) finish();
      });
    }
    function stop() { if (!holding) return; holding = false; B.spin = false; bl.classList.remove('ck-buzz'); lidOn.classList.remove('ck-buzz'); draw(); chef.setExpr(null); }
    function finish() { holding = false; dd = null; R0.hold = false; T.stop(iv); B.spin = false; B.mixed = 1; setPos(0); bl.classList.remove('ck-buzz'); lidOn.classList.remove('ck-buzz'); draw(); K.ding(); sparkAt(st, mid(bb), 16); want(null); chef.setExpr('love', 1500); chef.say('🍓😍'); next(1500); }
    draw();
    relayout = () => {
      bb = fitIn(sub(G.work, .05, 0, .9, 1), 160 / 300, .96, 1); box(bl, bb);
      const vm = vmap(bb, 160, 300), a = vm(22, 20), b = vm(138, 42); lidB = { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; box(lidOn, lidB);
      const c = vm(80, 263), sww = bb.w * .72; swB = { x: c.x - sww / 2, y: c.y - sww * .2, w: sww, h: sww * .4 }; box(sw, swB);
      shelf([lid]);
    };
    want(lid, () => ({ x: lidB.x + lidB.w / 2, y: lidB.y + lidB.h / 2 }));
    T.after(500, () => chef.think('🌀❓', 2000));
  }
  function smoothiePour(z) {
    const B = z.B, base = el(''), cid = uid('bl'), plate = el(plateSvg());
    let bb = null;
    base.innerHTML = blenderSvg(B, uid('bl'), 'base');
    const glassH = () => glassSvg(z.glass, B.col, z.straw);
    const glass = tool({ html: `<div class="ck-ti">${glassH()}</div>`, w: 80, h: 130, keep: true, big: 1.6 });
    const jug = pourer({
      art: blenderSvg(B, cid, 'jug'), w: 160, h: 300, tilt: 112, kind: 'stream', col: B.col, sw: 13, big: 3,
      mouth: () => { const g = tb(glass); return { cx: g.x + g.w / 2, y: g.y + g.h * .14, rx: g.w * .3, dy: g.h * .6 }; },
      onPour() { z.glass = Math.min(1, z.glass + .03); B.level = .78 * (1 - z.glass * .85); later(() => { glass.querySelector('.ck-ti').innerHTML = glassH(); jug.querySelector('.ck-ti').innerHTML = blenderSvg(B, cid, 'jug'); }); return z.glass >= 1; },
      done() { chef.happy('🤩'); vanish(jug); T.after(500, () => want(straw, () => { const g = tb(glass); return { x: g.x + g.w * .58, y: g.y + g.h * .2 }; })); },
    });
    const straw = tool({
      html: `<div class="ck-ti">${ART.straw()}</div>`, w: 40, h: 160,
      up(p) { if (!inB(p, tb(glass), 40)) return false; z.straw = true; vanish(straw); glass.querySelector('.ck-ti').innerHTML = glassH(); bump(glass); K.pop(); sparkAt(st, p, 8); want(null); const gH = () => `<svg viewBox="-10 -20 100 150">${inner(glassH())}</svg>`; T.after(500, () => serveTo(glass, plate, () => onPlate(plate, gH()), gH())); return true; },
    });
    relayout = () => {
      const w = G.work;
      bb = fitIn(sub(w, 0, .02, .5, .96), 160 / 300, .96, 1); box(base, bb); placeTool(jug, bb);
      const gb = fitIn(sub(w, .55, .08, .4, .5), 80 / 130, .8, 1); placeTool(glass, gb);
      box(plate, fitIn(sub(w, .5, .66, .5, .3), 200 / 88, .95));
      shelf([straw]);
    };
    want(jug, jug.pourTo);
  }
  RECIPES.smoothie = {
    emo: '🍓',
    init: () => ({ B: { layers: [], mixed: 0, level: 0, col: '#ff8fb8', spin: false }, glass: 0, straw: false }),
    phases: [
      { st: 'blender', icon: '🍓', build: smoothieFill },
      { st: 'blender', icon: '🌀', build: smoothieBlend },
      { st: 'blender', icon: '🥤', build: smoothiePour },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: z => ({ drink: true, col: '#ff8fb8', pieces: [lvl => glassSvg(lvl * z.glass, z.B.col, true)] }),
  };

  /* ======================================================================
     TOASTIE  🍞 bread in the toaster, press the lever, pop! -> 🧈 butter -> 🧀 fillings, serve -> 😋
     ====================================================================== */
  const bump = e => { e.classList.remove('ck-in'); void e.offsetWidth; e.classList.add('ck-in'); T.after(470, () => e.classList.remove('ck-in')); };
  function toastToaster(z) {
    const ts = el(toasterSvg(false) + `<div class="ck-hotl">${toasterSvg(true)}</div>`), lever = el(leverSvg(), 'ck-lever'), slots = [np(ART.bread(0)), np(ART.bread(0))];
    const hotl = ts.querySelector('.ck-hotl'), tbar = bar();
    lever.style.zIndex = 4;
    // a faded slice already sits in each slot: that is where the bread goes
    slots.forEach(s => { s.classList.add('ck-bread'); s.style.opacity = .3; s.style.transition = 'transform .35s ease, opacity .4s ease'; });
    let tB = null, filled = 0, state = 'load', lv = null, dd = null;
    const breads = [0, 1].map(() => tool({
      html: `<div class="ck-ti">${ART.bread(0)}</div>`, w: 90, h: 90,
      up(p) {
        if (state !== 'load' || !inB(p, { x: tB.x, y: tB.y - tB.h * .4, w: tB.w, h: tB.h }, 20)) return false;
        vanish(breads[filled]); const s = slots[filled]; s.style.opacity = 1; filled++; K.clunk(); want(null);
        if (filled < 2) { chef.happy('😋'); T.after(450, () => want(breads[filled], slotTo(filled))); }
        else { state = 'ready'; chef.think('⬇️❓', 1800); T.after(450, () => want(lever, () => ({ x: lv.x + lv.w / 2, y: lv.y + lv.h / 2 + lv.range }))); }
        return true;
      },
    }));
    const setLever = dy => { lever.style.transform = `translateY(${dy.toFixed(0)}px)`; };
    lever.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint();
      if (!isCur(lever) || state !== 'ready') { if (cur) hintNow(); return; }
      try { lever.setPointerCapture(e.pointerId); } catch (_) { }
      dd = { y: e.clientY, m: 0 }; R0.hold = true; lever.classList.remove('ckg');
    });
    lever.addEventListener('pointermove', e => {
      if (!dd || state !== 'ready') return;
      const dy = clamp(e.clientY - dd.y, 0, lv.range); dd.m = Math.max(dd.m, dy); setLever(dy);
      if (dy > lv.range * .6) press();
    });
    const lup = () => { if (!dd) return; dd = null; R0.hold = false; if (state === 'ready') { setLever(0); lever.classList.add('ckg'); T.after(500, () => { if (state === 'ready') hintNow(); }); } };
    lever.addEventListener('pointerup', lup); lever.addEventListener('pointercancel', lup);
    function press() {
      state = 'toast'; dd = null; R0.hold = false; setLever(lv.range); want(null); K.clunk(); K.click();
      // the bread stays peeking out of the slots so it can be seen going brown
      slots.forEach(s => { s.style.transform = `translateY(${(s.offsetHeight * .26).toFixed(0)}px)`; });
      hotl.classList.add('on'); ts.classList.add('ck-hot'); tbar.show(true); tbar.set(0);
      chef.think('🍞❓', 2600);
      const t0 = Date.now(); let n0 = 0;
      const iv = T.every(120, () => {
        const f = clamp((Date.now() - t0) / 3800, 0, 1); z.toast = f; tbar.set(f);
        if (n0++ % 3 === 0) slots.forEach(s => { s.innerHTML = ART.bread(f * .95); });
        if (Math.random() < .5) K.tick(Math.random() < .5);
        if (Math.random() < .15) puff(layer, tB.x + tB.w * rnd(.25, .75), tB.y + tB.h * .2, 'rgba(255,255,255,.7)', 22, 50);
        if (f >= 1) { T.stop(iv); pop(); }
      });
    }
    function pop() {
      state = 'done'; z.toast = 1; hotl.classList.remove('on'); ts.classList.remove('ck-hot'); tbar.show(false); setLever(0); K.boing(); K.ding();
      slots.forEach(s => { s.innerHTML = ART.bread(1); s.style.transform = ''; s.classList.remove('ck-jump'); void s.offsetWidth; s.classList.add('ck-jump'); });
      chef.happy('🤩', true); next(1700);
    }
    relayout = () => {
      tB = fitIn(sub(G.work, 0, .2, 1, .8), 240 / 210, .96, .7); box(ts, tB);
      const vm = vmap(tB, 240, 210), k = tB.w / 240, bw = 70 * k;
      [80, 160].forEach((x, i) => { const c = vm(x, 64); box(slots[i], { x: c.x - bw / 2, y: c.y - bw * .5, w: bw, h: bw }); });
      tbar.at(tB.x + tB.w / 2, tB.y + tB.h + 14);
      const lw = Math.max(58, 56 * k), lh = lw * 40 / 60, c = vm(224, 98);
      lv = { x: c.x - lw / 2, y: c.y - lh / 2, w: lw, h: lh, range: 70 * k };
      box(lever, lv); setLever(state === 'toast' ? lv.range : 0);
      shelf(breads.filter(t => !isGone(t)));
    };
    function slotTo(i) { return () => { const b = elB(slots[i]); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }; }
    want(breads[0], slotTo(0));
    T.after(500, () => chef.think('🍞🔥', 2000));
  }
  function toastBoard(z) {
    const board = el(ART.board()); let bb = null;
    const lay = () => { bb = fitIn(sub(G.work, 0, 0, 1, .64), 1.5, .98, .5); box(board, bb); return bb; };
    return lay;
  }
  function toastButter(z) {
    const lay = toastBoard(z), a = np(ART.bread(z.toast, 0)), b = np(ART.bread(z.toast, 0));
    a.style.zIndex = b.style.zIndex = 4;
    let ab = null, nb = 0, lastB = null;
    // butter smears appear along the knife's path (clipped to the bread), then smooth into an even layer
    const cid = uid('bt'), sm = np(`<svg viewBox="0 0 100 100"><defs><clipPath id="${cid}"><path d="M26,44 Q24,26 40,26 Q50,18 60,26 Q76,26 74,44 L72,78 Q50,82 28,78 Z"/></clipPath></defs><g clip-path="url(#${cid})" opacity=".85"></g></svg>`);
    sm.style.zIndex = 5; sm.classList.add('ck-fade');
    const sg = sm.querySelector('g');
    const smear = q => {
      if (nb >= 120 || !ab) return;
      const x = (q.x - ab.x) / ab.w * 100, y = (q.y - ab.y) / ab.h * 100;
      if (lastB && Math.hypot(x - lastB.x, y - lastB.y) < 4) return;
      lastB = { x, y }; nb++;
      const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); e.setAttribute('rx', '11'); e.setAttribute('ry', '6'); e.setAttribute('fill', '#fff2a0');
      sg.appendChild(e);
    };
    const knife = rubber({
      // held flat by the handle; the buttery end of the blade (left of the finger) spreads
      art: ART.butterKnife(), w: 160, h: 50, grab: [.8, .5], big: 1.4, area: () => ab, need: 1300, point: (p, t) => ({ x: p.x - t.offsetWidth * (.8 - .2), y: p.y + t.offsetHeight * .25 }),
      prog(f, q) { z.butter = f; smear(q); if (Math.random() < .15) K.squish(); if (Math.random() < .05) TT.floaty(layer, '✨', q.x, q.y, 'pop', 600); },
      done() { a.innerHTML = ART.bread(z.toast, 1); T.after(60, () => { sm.style.opacity = 0; }); sparkAt(st, mid(ab), 10); chef.happy('😋'); next(); },
    });
    relayout = () => {
      const bb = lay(), s = bb.h * .72; ab = { x: bb.x + bb.w * .4 - s / 2, y: bb.y + (bb.h - s) / 2, w: s, h: s }; box(a, ab); box(sm, ab);
      const s2 = bb.h * .5; box(b, { x: bb.x + bb.w * .8 - s2 / 2, y: bb.y + (bb.h - s2) / 2, w: s2, h: s2 });
      shelf([knife]);
    };
    want(knife, () => ({ x: mid(ab).x + knife.offsetWidth * (.5 - .2), y: mid(ab).y - knife.offsetHeight * .25 }));
    T.after(500, () => chef.think('🧈❓', 2000));
  }
  const sandTop = z => {
    let s = inner(ART.bread(z.toast, z.butter));
    z.layers.forEach(k => {
      if (k === 'cheese') s += `<g transform="rotate(8 50 50) translate(9 9) scale(.82)">${inner(ART.cheese())}</g>`;
      if (k === 'tomato') s += `<g transform="translate(10 12) scale(.8)">${inner(ART.tomSlices())}</g>`;
      if (k === 'lettuce') s += `<g transform="translate(4 6) scale(.92)">${inner(ART.lettuce())}</g>`;
      if (k === 'top') s += `<g transform="translate(-3 -4)">${inner(ART.bread(z.toast))}</g>`;
    });
    return `<svg viewBox="0 0 100 100">${s}</svg>`;
  };
  function toastStack(z) {
    const lay = toastBoard(z), plate = el(plateSvg());
    const dish = tool({ html: `<div class="ck-ti">${sandTop(z)}</div>`, w: 100, h: 100, keep: true, big: 2.2 });
    const order = [['cheese', ART.cheese()], ['tomato', ART.tomSlices()], ['lettuce', ART.lettuce()], ['top', ART.bread(z.toast)]];
    let k = 0;
    const items = order.map(([key, art]) => tool({
      html: `<div class="ck-ti">${art}</div>`, w: 90, h: 90,
      up(p) {
        if (!inB(p, tb(dish), 30)) return false;
        vanish(items[k]); z.layers.push(key); dish.querySelector('.ck-ti').innerHTML = sandTop(z); K.pop(); K.squish(); bump(dish); k++; want(null);
        if (k < items.length) { chef.happy(); T.after(450, () => want(items[k], dish)); }
        else { chef.happy('🥪😍', true); T.after(800, () => serveTo(dish, plate, () => onPlate(plate, sandTop(z)), sandTop(z))); }
        return true;
      },
    }));
    relayout = () => {
      const bb = lay(), s = bb.h * .8; placeTool(dish, { x: bb.x + (bb.w - s) / 2, y: bb.y + (bb.h - s) / 2, w: s, h: s });
      box(plate, fitIn(sub(G.work, .12, .66, .76, .34), 200 / 88, .95));
      shelf(items);
    };
    want(items[0], dish);
  }
  const sandHalf = z => {
    const cr = mix('#e0a868', '#a85a20', z.toast), br = mix('#fff1d0', '#e7a04e', z.toast);
    return o('M10,92 L92,92 L92,10 Z', cr) + P('M20,86 L86,86 L86,24 Z', br) + L('M14,90 L90,14', '#8be07a', 7) + L('M20,92 L92,20', '#ff4d4d', 4) + L('M26,92 L92,26', '#ffd84a', 4) + L('M33,92 L92,33', '#fff2a0', 3);
  };
  RECIPES.toastie = {
    emo: '🥪',
    init: () => ({ toast: 0, butter: 0, layers: [] }),
    phases: [
      { st: 'toaster', icon: '🍞', build: toastToaster },
      { st: 'board', icon: '🧈', build: toastButter },
      { st: 'board', icon: '🧀', build: toastStack },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: z => ({ col: '#e7a04e', pieces: [0, 1].map(() => () => sandHalf(z)) }),
  };

  /* ======================================================================
     COOKIES  🥣 flour, sugar, egg, chocolate, stir -> ⚪ dough balls on the tray -> 🔥 oven -> 🎨 sprinkles, serve -> 😋
     ====================================================================== */
  function cookieBalls(z) {
    const tray = el(traySvg(z.cookies, 0)), bowl = el(bowlSvg(Object.assign({}, z.B, { mix: 1 }), uid('bw')));
    let trB = null;
    const spotXY = i => ({ x: trB.x + SPOTS[i][0] / 300 * trB.w, y: trB.y + SPOTS[i][1] / 200 * trB.h });
    const free = () => z.cookies.map((c, i) => c ? -1 : i).filter(i => i >= 0);
    const ball = tool({
      html: `<div class="ck-ti"><svg viewBox="0 0 100 100"><g class="ck-roll">${cookieG(0, [], 50, 50, 1.6)}</g></svg></div>`, w: 80, h: 80,
      up(p) {
        const fr = free(); if (!fr.length || !inB(p, trB, 20)) return false;
        let best = fr[0], bd = 1e9; fr.forEach(i => { const q = spotXY(i), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = i; } });
        z.cookies[best] = { spr: [] }; tray.innerHTML = traySvg(z.cookies, 0); K.squish(); sparkAt(st, spotXY(best), 5); TT.count(st, z.cookies.filter(Boolean).length, spotXY(best).x, spotXY(best).y - 10);
        if (!free().length) { vanish(ball); want(null); chef.happy('😍', true); next(); }
        else { bump(ball); if (free().length === 3) chef.happy(); want(ball, () => spotXY(free()[0])); }
        return false;
      },
    });
    relayout = () => {
      trB = fitIn(G.work, 1.5, .95); box(tray, trB);
      const bw = Math.min(G.shelf.w * .8, G.shelf.h * .8 * 1.25), bb = { x: G.shelf.x + (G.shelf.w - bw) / 2, y: G.shelf.y + G.shelf.h - bw * .8 - 8, w: bw, h: bw * .8 };
      box(bowl, bb); const s = Math.min(96, bw * .5); placeTool(ball, sq({ x: bb.x + bw / 2, y: bb.y + bb.h * .18 }, s));
    };
    want(ball, () => spotXY(free()[0]));
    T.after(500, () => chef.think('🍪⚪', 2000));
  }
  function cookieOven(z) {
    const ov = el(`${ovenSvg()}<div class="ck-cav"><div class="ck-oglow"></div><div class="ck-otray ck-tghost">${traySvg(z.cookies, 0)}</div></div><div class="ck-dghost">${ovenDoorSvg()}</div><div class="ck-odoor">${ovenDoorSvg()}</div><div class="ck-otimer">${timerSvg(0)}</div><div class="ck-dial"></div>`);
    ov.className = 'ck-oven open';
    const otray = ov.querySelector('.ck-otray'), door = ov.querySelector('.ck-odoor'), timer = ov.querySelector('.ck-otimer'), dial = ov.querySelector('.ck-dial');
    // the door handle: pull it up to shut the door, down to open it
    const hand = div('ck-ohand', '<i></i>', ov);
    let state = 'empty', cavB = null, ob = null;
    const trayT = tool({
      html: `<div class="ck-ti">${traySvg(z.cookies, 0)}</div>`, w: 300, h: 200, big: 1.6, keep: true,
      up(p) {
        if (state !== 'empty' || !inB(p, cavB, 40)) return false;
        state = 'in'; vanish(trayT); otray.classList.remove('ck-tghost'); otray.classList.add('in'); K.clunk(); want(null);
        T.after(400, () => { ov.classList.add('shut'); want(hand, shutTo); }); return true;
      },
    });
    const mitt = tool({
      html: `<div class="ck-ti">${ART.mitt()}</div>`, w: 96, h: 106,
      move(p) {
        if (state !== 'open' || !inB(p, cavB, 10)) return;
        state = 'out'; otray.classList.remove('in'); vanish(mitt); K.clunk();
        trayT.querySelector('.ck-ti').innerHTML = traySvg(z.cookies, 1); trayT.reset(); trayT.classList.remove('gone', 'ck-vanish'); bump(trayT);
        const h = tb(trayT); for (let i = 0; i < 8; i++) T.after(i * 160, () => puff(layer, h.x + h.w * rnd(.1, .9), h.y + h.h * .2, 'rgba(255,255,255,.85)', 30, 80));
        want(null); chef.setExpr('love', 1500); chef.say('🍪😍'); next(1900);
      },
    });
    mitt.classList.add('gone');
    const isOpen = () => ov.classList.contains('open');
    const handB = () => elB(hand), shutTo = () => { const h = handB(); return { x: ob.x + h.x + h.w / 2, y: ob.y + ob.h * .3 }; };
    const openTo = () => { const h = handB(); return { x: ob.x + h.x + h.w / 2, y: ob.y + ob.h * 1.12 }; };
    const shut = () => { ov.classList.remove('open', 'shut'); K.clunk(); state = 'closed'; want(null); T.after(550, () => want(dial)); };
    const openUp = () => {
      ov.classList.add('open'); K.clunk(); state = 'open'; want(null);
      for (let i = 0; i < 5; i++) T.after(i * 120, () => puff(layer, cavB.x + cavB.w / 2 + rnd(-40, 40), cavB.y + cavB.h * .3, 'rgba(255,255,255,.9)', 50, 80));
      T.after(500, () => { unhide(mitt); relayout(); want(mitt, () => mid(cavB)); });
    };
    // the door swings with the finger (0 = shut, 1 = wide open)
    let dd = null;
    const swing = f => { door.style.transition = 'none'; door.style.transform = `rotateX(${(-102 * clamp(f, 0, 1)).toFixed(1)}deg)`; };
    hand.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint();
      if (!isCur(hand)) { if (cur) hintNow(); return; }
      try { hand.setPointerCapture(e.pointerId); } catch (_) { }
      dd = { y: e.clientY, open: isOpen() }; R0.hold = true; hand.classList.remove('ckg');
    });
    hand.addEventListener('pointermove', e => {
      if (!dd) return;
      const f = clamp((dd.open ? 1 : 0) + (e.clientY - dd.y) / (ob.h * .55), 0, 1); dd.f = f; swing(f);
    });
    const hup = () => {
      if (!dd) return; const f = dd.f === undefined ? (dd.open ? 1 : 0) : dd.f, was = dd.open; dd = null; R0.hold = false;
      door.style.transition = ''; door.style.transform = '';
      if (was && state === 'in' && f < .7) shut();
      else if (!was && state === 'baked' && f > .3) openUp();
      else { hand.classList.add('ckg'); T.after(500, hintNow); }
      place();
    };
    hand.addEventListener('pointerup', hup); hand.addEventListener('pointercancel', hup);
    // the handle sits on the door's top bar: up on the oven when shut, low in front when open
    const place = () => { if (isOpen()) Object.assign(hand.style, { left: '8%', width: '84%', top: '94%', height: '52%' }); else Object.assign(hand.style, { left: '16%', width: '68%', top: '26%', height: '11%' }); };
    new MutationObserver(place).observe(ov, { attributes: true, attributeFilter: ['class'] });
    place();
    knob(dial, () => {
      state = 'baking'; ov.classList.add('hot'); K.hum(); want(null); chef.think('🍪❓', 2400);
      const t0 = Date.now(); let n = 0;
      const iv = T.every(100, () => {
        const f = clamp((Date.now() - t0) / 5500, 0, 1); z.bake = f;
        timer.innerHTML = timerSvg(1 - f);
        if (n++ % 3 === 0) otray.innerHTML = traySvg(z.cookies, f);
        if (n % 5 === 0) K.tick(n % 10 === 0);
        if (f >= 1) {
          T.stop(iv); ov.classList.remove('hot'); state = 'baked'; otray.innerHTML = traySvg(z.cookies, 1); K.ding();
          const r = timer.getBoundingClientRect(), sr = st.getBoundingClientRect(); TT.floaty(layer, '🔔', r.left - sr.left + r.width / 2, r.top - sr.top, 'pop', 1200);
          chef.think('🍪✨', 1800); T.after(500, () => want(hand, openTo));
        }
      });
    });
    relayout = () => {
      ob = fitIn(sub(G.work, 0, 0, 1, .64), 300 / 270, .96, 0); box(ov, ob); // room below for the open door
      ov.style.perspective = (ob.h * 2.75).toFixed(0) + 'px'; // the open door looks the same at every size
      cavB = { x: ob.x + ob.w * .087, y: ob.y + ob.h * .285, w: ob.w * .826, h: ob.h * .625 };
      shelf([trayT, mitt]);
    };
    want(trayT, () => mid(cavB));
    T.after(500, () => chef.think('🍪🔥', 2000));
  }
  function cookieDeco(z) {
    z.bake = 1;
    const plate = el(plateSvg());
    const trayT = tool({ html: `<div class="ck-ti">${traySvg(z.cookies, 1)}</div>`, w: 300, h: 200, keep: true, big: 3 });
    const draw = () => { trayT.querySelector('.ck-ti').innerHTML = traySvg(z.cookies, 1); };
    const jar = shaker({
      art: ART.jar(), w: 80, h: 100, tilt: 160, area: () => tb(trayT), step: 9,
      bit(x) {
        const T0 = tb(trayT); let best = 0, bd = 1e9;
        SPOTS.forEach(([sx], i) => { if (z.cookies[i].spr.length >= 14) return; const d = Math.abs(T0.x + sx / 300 * T0.w - x) + z.cookies[i].spr.length * 16; if (d < bd) { bd = d; best = i; } });
        const c = z.cookies[best], a = rnd(0, 6.28), r = rnd(0, 18), lx = Math.cos(a) * r, ly = Math.sin(a) * r, ci = Math.floor(Math.random() * SPRC.length);
        if (c.spr.length < 14) c.spr.push([+lx.toFixed(1), +ly.toFixed(1), Math.round(rnd(0, 180)), ci]);
        later(draw);
        const [sx, sy] = SPOTS[best];
        return { x: T0.x + (sx + lx * 1.15) / 300 * T0.w, y: T0.y + (sy + ly * 1.15) / 200 * T0.h, c: SPRC[ci] };
      },
      full: () => z.cookies.every(c => c.spr.length >= 4),
      done() { draw(); chef.happy('🍪😍', true); const cH = () => `<svg viewBox="0 0 100 100">${cookieG(1, z.cookies[0].spr, 32, 60, .72)}${cookieG(1, z.cookies[1].spr, 68, 60, .72)}${cookieG(1, z.cookies[2].spr, 50, 38, .72)}</svg>`; T.after(700, () => serveTo(trayT, plate, () => onPlate(plate, cH()), cH())); },
    });
    relayout = () => {
      placeTool(trayT, fitIn(sub(G.work, 0, 0, 1, .64), 1.5, .95, .5));
      box(plate, fitIn(sub(G.work, .12, .66, .76, .34), 200 / 88, .95));
      shelf([jar]);
    };
    // the hint points at the cookie that still wants sprinkles
    want(jar, () => { const T0 = tb(trayT); let k = 0; z.cookies.forEach((c, i) => { if (c.spr.length < z.cookies[k].spr.length) k = i; }); return { x: T0.x + SPOTS[k][0] / 300 * T0.w, y: T0.y + SPOTS[k][1] / 200 * T0.h - jar.offsetHeight * .6 }; });
    T.after(500, () => chef.think('🌈✨', 2000));
  }
  RECIPES.cookies = {
    emo: '🍪',
    init: () => ({ B: { adds: [] }, cookies: [null, null, null, null, null, null], bake: 0 }),
    phases: [
      { st: 'bowl', icon: '🥣', build: z => bowlPhase(z.B, [{ type: 'pour', art: ART.flour(), kind: 'grains', col: '#fffaf0' }, { type: 'pour', art: ART.sugar(), kind: 'grains', col: '#ffffff' }, { type: 'egg', n: 1 }, { type: 'pour', art: ART.chips(), kind: 'chunks', col: '#6b3e22', rate: .06 }, { type: 'stir', art: ART.spoon(), w: 50, h: 160, turns: 3, bat: '#f7deb0', chunk: '#6a3a1a' }], () => { chef.happy('🤩', true); next(); }) },
      { st: 'board', icon: '⚪', build: cookieBalls },
      { st: 'oven', icon: '🔥', build: cookieOven },
      { st: 'board', icon: '🎨', build: cookieDeco },
      { st: 'table', icon: '😋', build: buildEat },
    ],
    eat: z => ({ col: '#d99a4e', pieces: [0, 1, 2].map(i => () => cookieG(1, (z.cookies[i] || { spr: [] }).spr, 50, 50, 1.4)) }),
  };

  /* ======================================================================
     the scene itself
     ====================================================================== */
  st.addEventListener('pointerdown', e => {
    if (!R0 || e.target.closest('.tool,.ck-card,.ck-knob,.ck-btn,.ck-lever,.ck-odoor,button')) return;
    const p = stageXY(e);
    if (chef.wrap.style.display !== 'none' && inB(p, elB(chef.wrap)) && chef.isOn(p)) { Sfx.init(); chef.giggle(); }
    else if (D.wrap.style.display !== 'none' && D.isOnHer(p)) { Sfx.init(); D.tickle(); }
  });

  A.SCENES.cook = {
    enter() {
      T.clear(); TT.Act.unhint(); cur = null;
      layer.classList.remove('out', 'in'); layer.innerHTML = ''; shelfBg.innerHTML = '';
      R0 = { rec: null, ph: -1, station: 'pick', tools: [], hold: false, readyAt: 0, lastHint: 0, z: {} };
      chef.reset(); D.reset(); D.show(false); chef.show(true); relayout = () => { };
      const r0 = R0;
      requestAnimationFrame(() => { if (R0 !== r0) return; doLayout(); chef.render(); buildPick(); doLayout(); loops(); });
    },
    leave() { T.clear(); TT.Act.unhint(); cur = null; if (raf) cancelAnimationFrame(raf); raf = 0; layer.innerHTML = ''; chef.reset(); R0 = null; },
    render() { if (!R0) return; chef.render(); if (D.wrap.style.display !== 'none') D.render(); },
  };
  window.addEventListener('resize', () => { if (act.sec.classList.contains('active') && R0) doLayout(); });
  // a peek for automated tests: what should happen next (screen px)
  TT._cook = {
    // jump straight to a step of a recipe (tests only): jump('cookies', 2, { cookies: [...] })
    jump(id, ph, patch) { if (!R0) return; S().handsT = Date.now(); T.clear(); layer.innerHTML = ''; startRecipe(id); if (patch) Object.assign(R0.z, typeof patch === 'function' ? patch(R0.z) : patch); if (ph) go(ph); },
    state() {
      if (!R0) return null;
      const sr = st.getBoundingClientRect(), c = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
      let to = cur && cur.to; if (typeof to === 'function') to = to();
      if (to instanceof Element) to = c(to); else if (to && typeof to.x === 'number') to = { x: to.x + sr.left, y: to.y + sr.top };
      return { rec: R0.rec && R0.rec.emo, n: R0.rec ? R0.rec.phases.length : 0, ph: R0.ph, done: !!R0.done, hold: R0.hold, cur: cur && cur.el.isConnected ? { eat: R0.station === 'table', at: c(cur.el), to: to || null, grab: cur.el.opt && cur.el.opt.grab ? { dx: (cur.el.opt.grab[0] - .5) * cur.el.offsetWidth, dy: (cur.el.opt.grab[1] - .5) * cur.el.offsetHeight } : null, tool: cur.el.classList.contains('tool'), cls: cur.el.className } : null };
    },
  };
})(window.TT);
