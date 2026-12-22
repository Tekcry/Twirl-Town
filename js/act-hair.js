/* Twirl Town - act-hair: a full Hair Salon visit on top of the salon scene in app.js
   🚿 wash -> 🧴 shampoo & scrub -> 🚿 rinse -> 🧺 towel -> 💨 blow-dry -> ✂️ style (drawer) + 🪞 hand mirror */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx, { shade, isG } = TT;
  const orig = A.SCENES.hair;
  const sec = document.getElementById('s-hair');
  if (!orig || !sec) return;
  const stage = sec.querySelector('.stage');
  const topbar = sec.querySelector('.topbar');
  const NS = 'http://www.w3.org/2000/svg';

  /* ================= styles ================= */
  TT.css(`
  .hair .title { display: none; }
  .hair .hv-steps { display: flex; gap: 6px; margin-left: 2px; }
  .hair .hv-steps i { width: 42px; height: 42px; font-size: 22px; cursor: pointer; position: relative; }
  .hair .hv-steps i.skip:not(.now):not(.done) { opacity: .95; background: #fff; box-shadow: 0 0 0 3px #ffe066; animation: hvskip 1.6s ease-in-out infinite; }
  @keyframes hvskip { 50% { transform: scale(1.1) rotate(-8deg); } }
  @media (max-width: 480px) {
    .hair .topbar { gap: 6px; }
    .hair .hv-steps { gap: 4px; margin-left: 0; }
    .hair .hv-steps i { width: 35px; height: 35px; font-size: 18px; }
    .hair .hv-steps i.done::after { margin: 20px 0 0 20px; font-size: 12px; }
  }
  .hair.hv-on .dice, .hair.hv-on .drawer, .hair.hv-on .mini-me, .hair.hv-on .stage > .char-svg { display: none; }
  .hair:not(.hv-on) .dice { position: absolute; left: calc(env(safe-area-inset-left) + 10px); top: calc(env(safe-area-inset-top) + 96px); z-index: 6; }
  .hair .hv { position: absolute; inset: 0; z-index: 4; display: none; touch-action: none; overflow: hidden; --tray: 150px; }
  .hair.hv-on .hv { display: block; }
  .hair .hv::before { content: ''; position: absolute; inset: 0; opacity: 0; transition: opacity .5s ease; pointer-events: none; background: linear-gradient(rgba(255,255,255,.0), rgba(255,255,255,.35)), repeating-linear-gradient(90deg, transparent 0 58px, rgba(255,255,255,.55) 58px 61px), repeating-linear-gradient(0deg, transparent 0 58px, rgba(255,255,255,.55) 58px 61px), linear-gradient(#bdeee3, #d9f7ef); }
  .hair .hv.wash::before { opacity: 1; }
  /* the overlay fades out (not off) when the styling chair takes over; old views cross-fade into new ones */
  .hair .hv.hv-leave { display: block; opacity: 0; transition: opacity .45s ease; pointer-events: none; }
  .hair .hv-svg.hv-xf { pointer-events: none; transition: opacity .5s ease; animation: none; }
  .hair .hv-fanG, .hair .hv-fringe, .hair .hv-hf { transition: opacity .35s ease; }
  .hair .hv-dol.out { transition: opacity .35s ease; opacity: 0; }
  .hair:not(.hv-on) .drawer { animation: hvslide .45s ease-out; }
  @keyframes hvslide { from { transform: translateY(100%); } }
  .hair:not(.hv-on) .stage > .char-svg:not(.hv-xf), .hair:not(.hv-on) .mini-me, .hair:not(.hv-on) .dice { animation: hvappear .5s ease-out; }
  @keyframes hvappear { from { opacity: 0; } }
  .hair .stage > .char-svg.hv-xf { pointer-events: none; z-index: 2; }
  .hair .hv-svg { position: absolute; left: 0; top: 0; width: 100%; height: calc(100% - var(--tray)); overflow: hidden; }
  .hair .hv.fade .hv-svg { animation: hvfade .5s ease; }
  @keyframes hvfade { from { opacity: 0; transform: scale(.94); } }
  .hair .hv-tray { position: absolute; left: 10px; right: 10px; bottom: 10px; height: calc(var(--tray) - 18px); border-radius: 30px; background: rgba(255,255,255,.86); box-shadow: 0 6px 18px rgba(90,40,110,.15), inset 0 -6px 0 rgba(255,159,208,.25); }
  .hair .hv .tool { transition: opacity .3s; animation: hvappear .4s ease-out backwards; }
  .hair .hv .tool.back { transition: transform .28s ease, opacity .3s; }
  .hair .hv .tool.gone { opacity: 0; pointer-events: none; }
  .hair .hv-spray, .hair .hv-airl { opacity: 0; transition: opacity .15s; }
  .hair .tool.held .hv-spray, .hair .tool.held .hv-airl { opacity: 1; }
  .hair .hv-spray path { stroke-dasharray: 7 9; animation: hvflow .35s linear infinite; }
  .hair .hv-airl path { stroke-dasharray: 10 8; animation: hvflow .3s linear infinite; }
  @keyframes hvflow { to { stroke-dashoffset: -16; } }
  .hair .hv-sq { transform-origin: 50% 40%; transform-box: fill-box; }
  .hair .tool.squeeze .hv-sq { animation: hvsq .32s ease; }
  @keyframes hvsq { 45% { transform: scale(1.14, .86); } }
  .hair .tool.held .hv-dry { animation: hvbuzz .08s linear infinite alternate; transform-box: fill-box; }
  @keyframes hvbuzz { to { transform: translate(1px, -1px); } }
  .hair .hv-f { transform-box: fill-box; transform-origin: 50% 50%; animation: hvpopin .3s ease-out; }
  .hair .hv-f.gone { transition: transform .25s, opacity .25s; transform: scale(.1); opacity: 0; }
  @keyframes hvpopin { from { transform: scale(.1); } }
  .hair .hv-dol { transform-box: fill-box; transform-origin: 50% 100%; animation: hvdrop .35s ease-out; }
  @keyframes hvdrop { from { transform: translateY(-40px) scale(.5); opacity: .2; } }
  .hair .hv-splash { transform-box: fill-box; animation: hvsplash .5s ease-out forwards; }
  @keyframes hvsplash { to { transform: translate(var(--dx), var(--dy)) scale(.3); opacity: 0; } }
  .hair .hv-drip { animation: hvdrip 1s ease-in forwards; }
  @keyframes hvdrip { to { transform: translateY(70px); opacity: 0; } }
  .hair .hv-warm { transform-box: fill-box; animation: hvwarm .6s ease-out forwards; }
  @keyframes hvwarm { to { transform: translate(var(--dx), 26px) scale(1.4); opacity: 0; } }
  .hair .hv-hair { transition: transform .25s; }
  .hair .hv-wetg { transition: opacity .6s; }
  .hair .hv-fluff { animation: hvfluff .7s ease; transform-box: view-box; transform-origin: 150px 150px; }
  @keyframes hvfluff { 30% { transform: scale(1.1, 1.06); } 60% { transform: scale(.98); } }
  .hair .hv-towel { transform-box: fill-box; transform-origin: 50% 80%; animation: hvwrap .5s cubic-bezier(.3,1.6,.5,1); }
  .hair .hv-towel.off { transition: transform .35s, opacity .35s; transform: translateY(-60px) scale(1.2); opacity: 0; }
  @keyframes hvwrap { from { transform: scale(.4) rotate(-20deg); opacity: 0; } }
  .hair .hv-head { transform-box: view-box; transform-origin: 150px 200px; }
  .hair .hv-svg { will-change: transform; animation: hvbreath 3.2s ease-in-out infinite; }
  @keyframes hvbreath { 50% { transform: translateY(-1.5px); } }
  .hair .hv-head.giggle { animation: hvgig .9s ease; }
  @keyframes hvgig { 15%, 45%, 75% { transform: rotate(-3deg) translateY(-3px); } 30%, 60%, 90% { transform: rotate(3deg); } }
  .hair .hv-face { cursor: pointer; }
  .hair .hv-bub { position: absolute; z-index: 9; width: var(--s); height: var(--s); margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2); border-radius: 50%; touch-action: none; cursor: pointer;
    background: radial-gradient(circle at 32% 30%, #fff 0 12%, rgba(255,255,255,.35) 22%, rgba(190,230,255,.25) 60%, rgba(255,180,230,.35) 100%); border: 2px solid rgba(255,255,255,.95); box-shadow: inset -4px -6px 10px rgba(160,200,255,.35);
    animation: hvbub var(--t) ease-in forwards; }
  @keyframes hvbub { 0% { transform: translate(0, 0) scale(.3); } 12% { transform: translate(calc(var(--dx) * .2), -30px) scale(1); } 50% { transform: translate(var(--dx), -45vh); } 100% { transform: translate(calc(var(--dx) * -.4), -95vh); opacity: .6; } }
  .hair .hv-snip { position: absolute; z-index: 9; font-size: 46px; pointer-events: none; transform: translate(-50%, -50%); animation: hvsnip 1s ease-in-out forwards; }
  @keyframes hvsnip { 0% { transform: translate(-140%, -50%) rotate(0) scale(.6); opacity: 0; } 15% { opacity: 1; } 25%, 55% { transform: translate(-90%, -50%) rotate(-25deg) scale(1.1); } 40%, 70% { transform: translate(-20%, -50%) rotate(15deg) scale(1.1); } 100% { transform: translate(60%, -50%) rotate(0) scale(.8); opacity: 0; } }
  .hair .hv-snip.paint { animation: hvpaint 1s ease-out forwards; }
  @keyframes hvpaint { 0% { transform: translate(-50%, -50%) scale(.3) rotate(-30deg); } 30% { transform: translate(-50%, -50%) scale(1.3) rotate(10deg); } 70% { transform: translate(-50%, -50%) scale(1.1) rotate(-6deg); opacity: 1; } 100% { transform: translate(-50%, -90%) scale(.8); opacity: 0; } }
  .hair .hv-mtool { z-index: 7; }
  .hair.hv-on .hv-mtool { display: none; }
  /* every tool is alive: a gentle bob while it waits, a squash when it is picked up */
  .hair .tool > svg { transform-origin: 50% 70%; animation: hvidle 2.6s ease-in-out infinite; filter: drop-shadow(0 6px 6px rgba(90, 40, 110, .22)); }
  .hair .tool.held > svg { animation: hvgrab .35s ease-out; filter: none; }
  .lowfx .hair .tool > svg { filter: none; }
  .hair .tool.off > svg, .lowfx .hair .tool:not(.held) > svg { animation: none; }
  @keyframes hvidle { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-5px) rotate(2deg); } }
  @keyframes hvgrab { 40% { transform: scale(1.12, .9); } 75% { transform: scale(.96, 1.05); } }
  .hair .hv-towel-g { cursor: grab; }
  .hair .hv-hm { position: absolute; left: 70%; top: 72%; z-index: 7; width: min(42vw, 34vh, 240px); aspect-ratio: 200 / 300; transform: translate(-50%, -50%) rotate(-12deg); animation: hvhm .6s cubic-bezier(.3,1.5,.5,1); cursor: pointer; filter: drop-shadow(0 14px 20px rgba(90,40,110,.35)); }
  .hair .hv-hm.out { transition: transform .35s, opacity .35s; transform: translate(-50%, 30%) scale(.5) rotate(20deg); opacity: 0; }
  .hair .hv-hm svg { width: 100%; height: 100%; overflow: visible; }
  @keyframes hvhm { from { transform: translate(-50%, 40%) scale(.3) rotate(-40deg); opacity: 0; } }
  .hair .stage > .char-svg.hv-gig { animation: hgig 1s ease; }
  `);

  /* ================= frame: step dots, overlay, mirror button ================= */
  const STEPS = ['🚿', '🧴', '🚿', '🧺', '💨', '✂️'];
  const dots = document.createElement('div');
  dots.className = 'steps hv-steps';
  dots.innerHTML = STEPS.map((e, i) => `<i data-i="${i}"${i === 5 ? ' class="skip"' : ''}>${e}</i>`).join('');
  topbar.insertBefore(dots, topbar.querySelector('.spacer'));
  dots.addEventListener('click', e => {
    const d = e.target.closest('i'); if (!d) return;
    const i = +d.dataset.i; Sfx.init();
    if (i === 5 && V.step < 5) { Sfx.tap(); goStyle(true); }
    else if (i === 0 && V.step >= 5) { Sfx.tap(); startVisit(); }
  });

  const ov = document.createElement('div'); ov.className = 'hv';
  stage.appendChild(ov);
  // the hand mirror: take it to her face to see the new look
  const MIRROR = `<svg viewBox="0 0 100 150"><rect x="42" y="88" width="16" height="58" rx="8" fill="#ff8fc7" stroke="${shade('#ff8fc7', -0.3)}" stroke-width="3"/>
    <ellipse cx="50" cy="50" rx="44" ry="48" fill="#ffe066" stroke="#c99a1e" stroke-width="3"/><ellipse cx="50" cy="50" rx="35" ry="39" fill="#e6f6ff" stroke="#c99a1e" stroke-width="2.5"/>
    <path d="M30,34 L48,18 M28,50 L60,20" stroke="#fff" stroke-width="6" opacity=".7" stroke-linecap="round"/><path d="${TT.HEART}" transform="translate(50 120) scale(10)" fill="#fff" opacity=".8"/></svg>`;
  const mbtn = TT.Act.tool(stage, {
    html: MIRROR, w: 74, h: 111, grab: [.5, .3], cls: 'hv-mtool off',
    x: 'calc(env(safe-area-inset-left) + 12px)', y: 'calc(50% - 56px)',
    move(p) { const c = charEl(); if (!c) return; const q = TT.Act.stageToSvg(c, p.x, p.y); if (Math.hypot(q.x - 150, q.y - 140) < 110) charExpr('surprised'); },
    up(p) {
      const c = charEl(); if (!c || V.step < 5) return false;
      const q = TT.Act.stageToSvg(c, p.x, p.y);
      if (Math.hypot((q.x - 150) / 1.2, q.y - 150) < 130) { mbtn.classList.remove('glow'); handMirror(); }
      else charExpr(null);
      return false;
    },
  });
  TT.Act.target(mbtn, () => headPt());

  /* ================= helpers ================= */
  const V = { step: -1, timers: [], held: null, last: 0 };
  const later = (fn, ms) => { const t = setTimeout(() => { V.timers = V.timers.filter(x => x !== t); fn(); }, ms); V.timers.push(t); return t; };
  const clearTimers = () => { V.timers.forEach(clearTimeout); V.timers = []; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hairCol = () => S().hair.color;
  const hairFill = (c, y1, y2) => isG(c) ? TT.ugrad(c.slice(2), y1, y2) : c;
  const hairLine = c => isG(c) ? '#6b4f8a' : shade(c, -0.35);
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const ovPt = (x, y) => TT.Act.svgToStage(V.svg, x, y);
  const toSvg = p => TT.Act.stageToSvg(V.svg, p.x, p.y);
  const svgScale = () => { const m = V.svg.getScreenCTM(); return m ? m.a : 1; }; // px per svg unit
  const touch = () => { V.last = performance.now(); };

  function setStep(i) {
    V.step = i;
    dots.querySelectorAll('i').forEach((d, k) => { d.classList.toggle('done', k < i); d.classList.toggle('now', k === i); });
  }
  function emote(e, x, y, ms = 1700, think = false) { if (!V.svg) return; const p = ovPt(x, y); TT.emote(ov, e, p.x, p.y, { ms, think }); }
  function setExpr(e, ms = 0) {
    V.expr = e; drawFace();
    clearTimeout(V.exprT);
    if (e && ms) V.exprT = setTimeout(() => { V.expr = V.baseExpr || null; drawFace(); }, ms);
  }
  function drawFace() { if (V.faceG) V.faceG.innerHTML = TT.face(S(), V.expr); }
  function look(p) { // her eyes follow the tool
    if (!V.svg || !p) return;
    const q = toSvg(p), dx = q.x - 150, dy = q.y - 148, d = Math.hypot(dx, dy) || 1, k = Math.min(3.6, d / 20);
    V.svg.querySelectorAll('.hv-face .pupil').forEach(g => g.setAttribute('transform', `translate(${(dx / d * k).toFixed(1)} ${(dy / d * k).toFixed(1)})`));
  }
  function giggle() {
    setExpr('giggle', 1300); touch();
    for (let i = 0; i < 6; i++) Sfx.tone(700 + Math.random() * 500, .08, 'triangle', .05, i * .1, 1.3);
    const h = V.svg && V.svg.querySelector('.hv-head');
    if (h) { h.classList.remove('giggle'); void h.getBoundingClientRect(); h.classList.add('giggle'); }
    emote(['😆', '🤭', '😂'][Math.floor(Math.random() * 3)], 222, 118, 1200);
  }
  const inFace = q => ((q.x - 150) / 62) ** 2 + ((q.y - 140) / 64) ** 2 < 1 && q.y > 122;

  /* ================= tool art ================= */
  const SHOWER = `<svg viewBox="0 0 120 170"><g class="hv-spray">${[22, 33, 44, 55, 66].map(x => `<path d="M${x},84 L${(44 + (x - 44) * 1.5).toFixed(0)},166" stroke="#5ab4ff" stroke-width="3.4" stroke-linecap="round" fill="none"/>`).join('')}${[28, 39, 50, 61].map(x => `<path d="M${x},86 L${(44 + (x - 44) * 1.3).toFixed(0)},160" stroke="#bfe6ff" stroke-width="2.4" stroke-linecap="round" fill="none"/>`).join('')}</g>
    <path d="M64,62 C82,44 96,26 112,4" stroke="#8d98b0" stroke-width="20" stroke-linecap="round" fill="none"/><path d="M64,62 C82,44 96,26 112,4" stroke="#eef2f9" stroke-width="14" stroke-linecap="round" fill="none"/><path d="M78,40 C86,32 92,24 98,16" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>
    <ellipse cx="44" cy="72" rx="36" ry="18" fill="#eef2f9" stroke="#8d98b0" stroke-width="3"/><ellipse cx="44" cy="78" rx="28" ry="10" fill="#cfe8ff" stroke="#8d98b0" stroke-width="2"/>
    ${[[30, 77], [38, 80], [46, 81], [54, 80], [60, 77], [36, 75], [44, 76], [52, 75]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#5a7aa8"/>`).join('')}<path d="M20,66 Q36,58 56,60" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`;
  const BOTTLE = `<svg viewBox="0 0 90 140"><g class="hv-sq"><rect x="12" y="6" width="66" height="98" rx="24" fill="#c9a7ff" stroke="${shade('#c9a7ff', -0.3)}" stroke-width="3"/>
    <rect x="21" y="28" width="48" height="50" rx="14" fill="#fff" opacity=".92"/><path d="${TT.HEART}" transform="translate(45 50) scale(22)" fill="#ff6fb5"/>
    <circle cx="33" cy="68" r="4" fill="#bfe6ff" stroke="#8cc8f0"/><circle cx="58" cy="66" r="3" fill="#bfe6ff" stroke="#8cc8f0"/><circle cx="62" cy="36" r="2.4" fill="#bfe6ff" stroke="#8cc8f0"/>
    <path d="M22,20 Q30,12 44,12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
    <rect x="30" y="100" width="30" height="20" rx="6" fill="#ff8fc7" stroke="${shade('#ff8fc7', -0.3)}" stroke-width="3"/><path d="M39,119 L51,119 L48,131 L42,131Z" fill="#ff6fb5" stroke="${shade('#ff6fb5', -0.3)}" stroke-width="2.4" stroke-linejoin="round"/></g></svg>`;
  const TOWEL = `<svg viewBox="0 0 130 100"><rect x="6" y="44" width="118" height="50" rx="16" fill="#ff9fd0" stroke="${shade('#ff9fd0', -0.3)}" stroke-width="3"/>
    <rect x="12" y="14" width="106" height="44" rx="16" fill="#ffc2e2" stroke="${shade('#ff9fd0', -0.3)}" stroke-width="3"/>
    <path d="M30,16 L30,56 M100,16 L100,56 M24,46 L24,92 M106,46 L106,92" stroke="#fff" stroke-width="5" opacity=".9"/>
    <path d="${TT.HEART}" transform="translate(65 36) scale(18)" fill="#fff"/><path d="M22,24 Q40,18 60,20" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
  const DRYER = `<svg viewBox="0 0 140 170"><g class="hv-airl">${[[40, -1], [54, 0], [68, 1]].map(([x, s]) => `<path d="M${x},134 q${-6 + s * 3},8 ${s * 4},16 q${6 + s * 3},8 ${s * 4},16" stroke="#ffb38a" stroke-width="3.4" fill="none" stroke-linecap="round"/>`).join('')}</g>
    <g class="hv-dry"><rect x="68" y="36" width="64" height="26" rx="13" transform="rotate(-30 70 50)" fill="#ff6fb5" stroke="${shade('#ff6fb5', -0.3)}" stroke-width="3"/><circle cx="104" cy="36" r="5" fill="#ffe066" stroke="#c99a1e" stroke-width="2"/>
    <rect x="30" y="20" width="48" height="96" rx="22" fill="#ff8fc7" stroke="${shade('#ff8fc7', -0.3)}" stroke-width="3"/>
    <circle cx="54" cy="32" r="24" fill="#ffd6ec" stroke="${shade('#ff8fc7', -0.3)}" stroke-width="3"/><path d="M42,28 L66,28 M40,35 L68,35 M44,42 L64,42" stroke="#d06a9e" stroke-width="3" stroke-linecap="round"/>
    <path d="M34,112 L74,112 L68,132 L40,132Z" fill="#8a6a9e" stroke="#5f466e" stroke-width="3" stroke-linejoin="round"/><path d="M38,62 Q36,82 40,100" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/></g></svg>`;

  // a tool in the tray; tgt = where the water / shampoo / air lands, as a fraction of the tool box
  function mkTool(o) {
    const t = TT.Act.tool(ov, {
      html: o.html, w: o.w, h: o.h, grab: o.grab,
      x: `calc(50% + ${o.dx || 0}px - ${o.w / 2}px)`, y: `calc(100% - ${(o.h + 150) / 2 + 4}px)`,
      down(p) { touch(); aim(p); V.held = { t, p: tgt(p), o }; look(V.held.p); o.down && o.down(V.held.p); },
      move(p) { touch(); if (V.held) { aim(p); V.held.p = tgt(p); look(V.held.p); o.move && o.move(V.held.p); } },
      up(p) { touch(); const h = V.held; V.held = null; look({ x: ovPt(150, 148).x, y: ovPt(150, 148).y }); const r = o.up ? o.up(h ? h.p : tgt(p)) : false; aim(null); return r; },
    });
    // tools with o.aim turn (about the finger) so their working end points at her head; the spot they work on turns with them
    const pic = t.querySelector('svg');
    if (o.aim && pic) { pic.style.transformOrigin = `${o.grab[0] * 100}% ${o.grab[1] * 100}%`; pic.style.transition = 'rotate .3s ease'; }
    let ang = 0;
    const aim = p => { if (!o.aim || !pic) return; ang = p ? o.aim({ x: p.x + (o.tgt[0] - o.grab[0]) * o.w, y: p.y + (o.tgt[1] - o.grab[1]) * o.h }) : 0; pic.style.rotate = ang.toFixed(1) + 'deg'; };
    const tgt = p => {
      const ox = (o.tgt[0] - o.grab[0]) * o.w, oy = (o.tgt[1] - o.grab[1]) * o.h, a = ang * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
      return { x: p.x + ox * c - oy * sn, y: p.y + ox * sn + oy * c };
    };
    V.tools.push(t); t.classList.add('glow');
    TT.Act.target(t, () => ovPt(150, 95)); // hints show it going onto her hair
    return t;
  }
  function dropTools() { (V.tools || []).forEach(t => { t.classList.add('gone'); setTimeout(() => t.remove(), 320); }); V.tools = []; V.held = null; TT.Act.unhint(); }
  function hintSoon(target, ms = 900) { later(() => { if (target && target.isConnected) TT.Act.hint(target, ov); }, ms); }

  /* ================= hair maps (sample points over the hair, to know what's wet/foamy/dry) ================= */
  const GS = 12;
  function samplePts(shapes, box, keep) {
    const pts = [], keys = new Set();
    const root = V.svg, rm = root.getCTM();
    const loc = shapes.map(s => { let m = null; try { m = rm && s.getCTM() ? rm.inverse().multiply(s.getCTM()).inverse() : null; } catch (e) { } return [s, m]; });
    for (let y = box[1]; y <= box[3]; y += GS) for (let x = box[0]; x <= box[2]; x += GS) {
      if (keep && !keep(x, y)) continue;
      const hit = loc.some(([s, m]) => { let q = new DOMPoint(x, y); if (m) q = q.matrixTransform(m); try { return s.isPointInFill(q); } catch (e) { return false; } });
      if (hit) { pts.push({ x, y, w: 0, f: 0 }); keys.add(Math.round(x / GS) + ',' + Math.round(y / GS)); }
    }
    V.pts = pts; V.keys = keys;
  }
  const inHair = (x, y) => V.keys && V.keys.has(Math.round(x / GS) + ',' + Math.round(y / GS));
  const near = (q, r, fn) => { let n = 0; for (const p of V.pts) if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < r * r) { fn(p); n++; } return n; };
  const frac = test => V.pts.length ? V.pts.filter(test).length / V.pts.length : 1;
  const avg = k => V.pts.length ? V.pts.reduce((a, p) => a + p[k], 0) / V.pts.length : 0;

  /* ================= the wash basin close-up ================= */
  const LEN = { pixie: 46, bob: 66, lob: 78, afro: 74, curlylong: 104, mermaid: 132, twintails: 120, braids: 112, long: 112, wavy: 112, half: 112, pigtails: 104, ponytail: 104, sidepony: 104, bun: 100, spacebuns: 100 };
  function fanPath(wet) {
    const st = S().hair.style, L = LEN[st] || 104, curly = st === 'afro' || st === 'curlylong', wavy = curly || st === 'wavy';
    const fluff = 1 - wet, pts = [];
    for (let a = -16; a <= 196; a += 4) {
      const th = a * Math.PI / 180, s = Math.max(0, Math.sin(th));
      let r = (58 + L * (0.32 + 0.68 * s)) * (1 - 0.08 * wet);
      r += (curly ? 9 : wavy ? 7 : 5.5) * (0.3 + fluff) * s * Math.sin(a * (curly ? .26 : .19));
      pts.push([150 + r * Math.cos(th), 132 - r * Math.sin(th)]);
    }
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; d += ` Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`; }
    return { d: d + ` L${pts[pts.length - 1][0].toFixed(1)},${pts[pts.length - 1][1].toFixed(1)} L150,170Z`, L };
  }
  function fanMarkup(wet) {
    const c = hairCol(), f = fanPath(wet), line = hairLine(c);
    let s = `<path class="hv-fan" d="${f.d}" fill="${hairFill(c, 132 - f.L - 60, 140)}" stroke="${line}" stroke-width="4" stroke-linejoin="round"/>`;
    for (let a = 12; a <= 168; a += 13) { // strands spreading into the basin
      const th = a * Math.PI / 180, r1 = 64, r2 = (58 + f.L * (0.32 + 0.68 * Math.sin(th))) * (1 - 0.08 * wet) - 10, bend = (a - 90) * .12;
      const x1 = 150 + r1 * Math.cos(th), y1 = 132 - r1 * Math.sin(th), x2 = 150 + r2 * Math.cos(th), y2 = 132 - r2 * Math.sin(th);
      s += `<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${((x1 + x2) / 2 + bend).toFixed(1)},${((y1 + y2) / 2).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" stroke="${line}" stroke-width="2.4" fill="none" opacity=".45" stroke-linecap="round"/>`;
    }
    return s;
  }
  function fanWetMarkup(wet) {
    const f = fanPath(wet);
    let s = `<path d="${f.d}" fill="#1c0f2e" opacity=".42"/>`;
    for (let a = 25; a <= 155; a += 26) { const th = a * Math.PI / 180, r = 70 + f.L * .45; s += `<path d="M${(150 + 70 * Math.cos(th)).toFixed(1)},${(132 - 70 * Math.sin(th)).toFixed(1)} L${(150 + r * Math.cos(th)).toFixed(1)},${(132 - r * Math.sin(th)).toFixed(1)}" stroke="#fff" stroke-width="4" opacity=".45" stroke-linecap="round"/>`; }
    return s;
  }
  const defsMarkup = (fullWet) => `<defs>
      <radialGradient id="hvSoftW"><stop offset=".5" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <radialGradient id="hvSoftK"><stop offset=".45" stop-color="#000" stop-opacity="1"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <mask id="hvWetM" maskUnits="userSpaceOnUse" x="-60" y="-60" width="420" height="400"><image class="hv-spots" data-full="${fullWet ? 1 : 0}" x="-60" y="-60" width="420" height="400" preserveAspectRatio="none"/></mask>
    </defs>`;
  const CAPE = `<path d="M22,440 L28,292 C34,246 86,222 150,222 C214,222 266,246 272,292 L278,440 Z" fill="#ff9fd0" stroke="${shade('#ff9fd0', -0.3)}" stroke-width="3"/>` +
    [[80, 262], [120, 246], [180, 246], [220, 262], [104, 286], [150, 270], [196, 286]].map(([x, y]) => `<path d="${TT.STAR}" transform="translate(${x} ${y}) scale(7)" fill="#fff" opacity=".85"/>`).join('') +
    `<path d="M118,224 Q150,236 182,224 L180,214 Q150,224 120,214 Z" fill="#fff" stroke="#e7b6cf" stroke-width="2.5"/>`;
  const NECK = () => { const sk = S().skin; return `<path d="M136,180 L164,180 L165,222 Q150,230 135,222 Z" fill="${sk}" stroke="${shade(sk, -0.22)}" stroke-width="2"/>`; };

  function buildWash() {
    ov.className = 'hv wash fade';
    const st = S().hair.style, c = hairCol();
    ov.innerHTML = `<div class="hv-tray"></div><svg class="hv-svg" viewBox="-30 -112 360 400" preserveAspectRatio="xMidYMid meet">${defsMarkup(false)}
      <ellipse cx="150" cy="40" rx="176" ry="150" fill="#ffffff" stroke="#cdb7da" stroke-width="4"/>
      <ellipse cx="150" cy="44" rx="152" ry="124" fill="#e6eef8" stroke="#c4d2e4" stroke-width="3"/>
      <ellipse cx="150" cy="56" rx="132" ry="100" fill="#d9e6f4"/>
      <ellipse class="hv-water" cx="150" cy="40" rx="140" ry="108" fill="#8fd0ff" opacity="0"/>
      <path d="M28,-30 Q60,-86 150,-92" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
      <g class="hv-head">
        <g class="hv-fanG">${fanMarkup(0)}</g>
        <g class="hv-wetg" mask="url(#hvWetM)"><g class="hv-fanW">${fanWetMarkup(0)}</g><g class="hv-frW" opacity=".42">${TT.hairFront(st, '#1c0f2e')}</g></g>
        ${NECK()}${CAPE}
        <g class="hv-face"></g>
        <g class="hv-fringe">${TT.hairFront(st, c)}</g>
        <g class="hv-wetg hv-wetF" mask="url(#hvWetM)"><g opacity=".42">${TT.hairFront(st, '#1c0f2e')}</g></g>
        <g class="hv-dols"></g><g class="hv-foam"></g><g class="hv-towelG"></g>
      </g>
      <g class="hv-fx"></g></svg>`;
    // only one copy of the dark fringe is needed (the one above the face)
    ov.querySelector('.hv-frW').remove();
    bindSvg();
    samplePts([V.svg.querySelector('.hv-fan'), ...V.svg.querySelectorAll('.hv-fringe path, .hv-fringe circle, .hv-fringe ellipse')], [-30, -112, 330, 176],
      (x, y) => !inFace({ x, y }) || y < 122);
    V.pts = V.pts.filter(p => !(Math.abs(p.x - 150) < 16 && p.y > 176));
    V.wetDrawn = 0;
  }
  function redrawFan(wet) {
    V.svg.querySelector('.hv-fanG').innerHTML = fanMarkup(wet);
    V.svg.querySelector('.hv-fanW').innerHTML = fanWetMarkup(wet);
  }

  /* ================= sitting up in the salon chair ================= */
  // a copy of the old view fades away over the new one
  function keepOld() {
    const o = ov.querySelector('.hv-svg'); if (!o) return null;
    const cl = o.cloneNode(true); cl.classList.add('hv-xf'); return cl;
  }
  function fadeOld(cl) {
    if (!cl) return;
    ov.appendChild(cl); void cl.getBoundingClientRect(); cl.style.opacity = '0';
    setTimeout(() => cl.remove(), 560);
  }
  function buildChair() {
    const old = keepOld();
    ov.className = 'hv chair';
    const st = S().hair.style, c = hairCol();
    ov.innerHTML = `<div class="hv-tray"></div><svg class="hv-svg" viewBox="0 -24 300 324" preserveAspectRatio="xMidYMid meet">${defsMarkup(true)}
      <g class="hv-head">
        <g class="hv-hair hv-hb">${TT.hairBack(st, c)}</g>
        <g class="hv-hair hv-hb hv-wetg" mask="url(#hvWetM)"><g opacity=".42">${TT.hairBack(st, '#1c0f2e')}</g>${shine(st)}</g>
        ${NECK()}${CAPE}
        <g class="hv-face"></g>
        <g class="hv-hair hv-hf hv-fringe">${TT.hairFront(st, c)}</g>
        <g class="hv-hair hv-hf hv-wetg" mask="url(#hvWetM)"><g opacity=".42">${TT.hairFront(st, '#1c0f2e')}</g></g>
        <g class="hv-drips"></g><g class="hv-towelG"></g>
      </g>
      <g class="hv-fx"></g></svg>`;
    bindSvg();
    const shapes = [...V.svg.querySelectorAll('.hv-hb:not(.hv-wetg) path, .hv-hb:not(.hv-wetg) circle, .hv-hb:not(.hv-wetg) ellipse, .hv-fringe path, .hv-fringe circle, .hv-fringe ellipse')];
    samplePts(shapes, [20, -20, 280, 300], (x, y) => (!inFace({ x, y }) || y < 122) && !(y > 214 && Math.abs(x - 150) < 100 + (y - 214)) && !(Math.abs(x - 150) < 16 && y > 178));
    V.pts.forEach(p => { p.w = 1; });
    fadeOld(old);
  }
  function shine(st) { // wet hair shines in streaks
    const tall = { pixie: 0, bob: 1, lob: 1, bun: 0, spacebuns: 0 }[st];
    let s = `<path d="M104,92 Q128,74 158,76" stroke="#fff" stroke-width="5" fill="none" opacity=".55" stroke-linecap="round"/>`;
    if (tall !== 0) s += `<path d="M86,160 Q82,${tall ? 190 : 230} 86,${tall ? 205 : 260}" stroke="#fff" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/><path d="M214,160 Q218,${tall ? 190 : 230} 214,${tall ? 205 : 260}" stroke="#fff" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>`;
    return s;
  }
  function flatten(dry) { // wet hair hugs the head; dry hair puffs up
    const sx = .92 + .11 * dry, sy = .965 + .05 * dry;
    V.svg.querySelectorAll('.hv-hair').forEach(g => g.setAttribute('transform', `translate(150 132) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-150 -132)`));
  }

  function bindSvg() {
    V.svg = ov.querySelector('.hv-svg');
    V.faceG = V.svg.querySelector('.hv-face');
    V.fx = V.svg.querySelector('.hv-fx');
    V.spots = V.svg.querySelector('.hv-spots');
    V.towelG = V.svg.querySelector('.hv-towelG');
    V.tools = []; V.spotList = [];
    maskInit();
    drawFace();
    V.svg.addEventListener('pointerdown', svgDown);
    V.svg.addEventListener('pointermove', svgMove);
    V.svg.addEventListener('pointerup', svgUp); V.svg.addEventListener('pointercancel', svgUp);
    later(() => ov.classList.remove('fade'), 600);
  }
  /* Wet/dry spots are painted into one small canvas that becomes the mask image.
     (Hundreds of soft SVG circles in a live mask made older iPads crawl.) */
  const MK = .5; // canvas px per svg unit
  function maskInit() {
    const c = V.mc || (V.mc = document.createElement('canvas'));
    c.width = Math.round(420 * MK); c.height = Math.round(400 * MK);
    V.mx = c.getContext('2d'); V.mx.clearRect(0, 0, c.width, c.height);
    if (V.spots && V.spots.dataset.full === '1') maskFill();
    maskFlush(true);
  }
  function maskFillSoft(n = 6) { // fill the rest in a few soft steps (about 0.4s)
    for (let k = 1; k <= n; k++) later(() => { if (!V.mx) return; V.mx.fillStyle = `rgba(255,255,255,${(k / n * .6).toFixed(2)})`; V.mx.fillRect(0, 0, V.mc.width, V.mc.height); maskFlush(true); }, k * 70);
  }
  function maskFill() { V.mx.fillStyle = '#fff'; V.mx.fillRect(0, 0, V.mc.width, V.mc.height); maskFlush(true); }
  function maskFlush(now) {
    if (now) { clearTimeout(V.mflushT); V.mflushT = 0; if (V.spots && V.mc) V.spots.setAttribute('href', V.mc.toDataURL()); return; }
    if (!V.mflushT) V.mflushT = setTimeout(() => maskFlush(true), 120);
  }
  function addSpot(q, r, fill, op = 1) {
    if (!V.mx) return;
    const last = V.spotList[V.spotList.length - 1];
    if (last && Math.hypot(last.x - q.x, last.y - q.y) < 7 && op >= 1) return;
    V.spotList.push(q); if (V.spotList.length > 40) V.spotList.shift();
    const x = (q.x + 60) * MK, y = (q.y + 60) * MK, rr = r * MK, white = /SoftW/.test(fill);
    const g = V.mx.createRadialGradient(x, y, 0, x, y, rr);
    const col = white ? '255,255,255' : '0,0,0', inner = white ? .5 : .45;
    g.addColorStop(0, `rgba(${col},${op})`); g.addColorStop(inner, `rgba(${col},${op})`); g.addColorStop(1, `rgba(${col},0)`);
    V.mx.fillStyle = g; V.mx.beginPath(); V.mx.arc(x, y, rr, 0, Math.PI * 2); V.mx.fill();
    maskFlush();
  }
  function splash(q, col = '#7cc8ff', n = 3) {
    for (let i = 0; i < n; i++) {
      const c = el('circle', { cx: (q.x + rnd(-10, 10)).toFixed(1), cy: (q.y + rnd(-6, 6)).toFixed(1), r: rnd(2.5, 5).toFixed(1), fill: col, stroke: '#fff', 'stroke-width': 1, class: 'hv-splash' }, V.fx);
      c.style.setProperty('--dx', rnd(-26, 26) + 'px'); c.style.setProperty('--dy', rnd(-24, 10) + 'px');
      setTimeout(() => c.remove(), 520);
    }
  }
  const waterSound = () => { Sfx.tone(rnd(2600, 5200), .05, 'triangle', .012); if (Math.random() < .25) Sfx.tone(rnd(300, 500), .08, 'sine', .02, 0, 1.4); };

  /* ================= 1. wash ================= */
  function stepWash() {
    setStep(0); buildWash(); V.baseExpr = null; setExpr(null);
    later(() => emote('🚿😊', 226, 112), 500);
    const t = mkTool({
      html: SHOWER, w: 112, h: 158, grab: [.86, .08], tgt: [.37, .96],
      down() { Sfx.tone(900, .1, 'sine', .05, 0, 1.6); },
    });
    hintSoon(t);
    V.tick = () => {
      const h = V.held; if (!h || V.step !== 0) return;
      const q = toSvg(h.p); waterSound();
      if (!inHair(q.x, q.y) && !inFace(q)) { if (Math.random() < .3) splash(q, '#9fd8ff', 1); return; }
      if (inFace(q)) { if (!V.splashFace) { V.splashFace = 1; setExpr('yuck', 700); emote('💦😝', 222, 118, 900); later(() => { V.splashFace = 0; }, 1600); } splash(q); return; }
      near(q, 40, p => { p.w = Math.min(1, p.w + .2); });
      addSpot(q, 48, 'url(#hvSoftW)');
      splash(q); if (V.expr !== 'happy') setExpr('happy');
      const wet = avg('w');
      ov.querySelector('.hv-water').setAttribute('opacity', (wet * .35).toFixed(2));
      if (wet - V.wetDrawn > .04) { V.wetDrawn = wet; redrawFan(wet); }
      if (frac(p => p.w >= 1) > .86) {
        V.tick = null; dropTools(); redrawFan(1); V.wetDrawn = 1;
        maskFillSoft();
        Sfx.sparkle(); setExpr('happy', 1200); emote('💧😌', 226, 112);
        later(stepShampoo, 1300);
      }
    };
  }

  /* ================= 2. shampoo: squeeze, then scrub with your finger ================= */
  function stepShampoo() {
    setStep(1); V.pts.forEach(p => { p.f = 0; }); V.dols = 0; V.scrub = null; V.foamN = 0;
    const dolG = V.svg.querySelector('.hv-dols');
    let sq = 0;
    const bottle = mkTool({
      html: BOTTLE, w: 84, h: 130, grab: [.5, .3], tgt: [.5, 1.04],
      up() { sq = 0; return false; },
    });
    hintSoon(bottle);
    later(() => emote('🧴❓', 226, 112, 2000, true), 300);
    V.tick = () => {
      const h = V.held; if (!h || V.step !== 1 || V.dols >= 1) return;
      const q = toSvg(h.p);
      if (!inHair(q.x, q.y)) { sq = 0; return; }
      sq++;
      if (sq % 8 === 4) { // squeeeeze: a blob of shampoo plops on her hair
        bottle.classList.remove('squeeze'); void bottle.offsetWidth; bottle.classList.add('squeeze');
        Sfx.tone(260, .18, 'sine', .12, 0, .55); Sfx.tone(520, .06, 'sine', .05, .14, 1.5);
        el('g', { class: 'hv-dol' }, dolG).innerHTML = `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(1.5)"><path d="M-14,4 C-16,-6 -6,-8 -4,-14 C-2,-20 6,-18 6,-12 C14,-12 18,-2 12,6 C6,12 -10,12 -14,4Z" fill="#ffb8f0" stroke="#e07ac8" stroke-width="2"/><ellipse cx="-4" cy="-4" rx="4" ry="2.6" fill="#fff" opacity=".8"/><circle cx="6" cy="2" r="2" fill="#fff" opacity=".7"/></g>`;
        V.dols++;
        if (V.dols >= 1) { // one squirt is enough
          later(() => { bottle.classList.add('gone'); V.held = null; }, 250);
          later(() => { dropTools(); scrubTime(); }, 700);
        }
      }
    };
  }
  function scrubTime() {
    V.scrub = TT.Act.scrubber(); V.foamAcc = 0; V.bubAcc = 0;
    emote('🫧👆', 196, 96, 2000, true);
    const d = V.svg.querySelector('.hv-dol');
    const rubTo = () => ovPt(212, 40);
    if (d) later(() => TT.Act.hint(d, ov, rubTo), 400);
    V.idleHint = () => { const d2 = V.svg.querySelector('.hv-dol') || V.svg.querySelector('.hv-fringe'); if (d2) TT.Act.hint(d2, ov, rubTo); };
  }
  function addFoam(x, y, big) {
    if (V.foamN > 240) return;
    const fg = V.svg.querySelector('.hv-foam'), r = big ? rnd(9, 15) : rnd(4, 8);
    const g = el('g', { class: 'hv-f', 'data-x': x.toFixed(0), 'data-y': y.toFixed(0) }, fg);
    g.innerHTML = `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#fff" stroke="#cfe6ff" stroke-width="1.6"/><circle cx="${(x - r * .35).toFixed(1)}" cy="${(y - r * .35).toFixed(1)}" r="${(r * .25).toFixed(1)}" fill="#e3f3ff"/>`;
    V.foamN++;
  }
  function floatBubble(p) {
    const b = document.createElement('div'); b.className = 'hv-bub';
    b.style.left = p.x + 'px'; b.style.top = p.y + 'px';
    b.style.setProperty('--s', Math.round(rnd(48, 70)) + 'px'); b.style.setProperty('--dx', rnd(-70, 70) + 'px'); b.style.setProperty('--t', rnd(4.5, 7).toFixed(1) + 's');
    b.addEventListener('pointerdown', e => {
      e.stopPropagation(); e.preventDefault(); Sfx.pop(); touch();
      const r = b.getBoundingClientRect(), o = ov.getBoundingClientRect();
      TT.floaty(ov, '✨', r.left - o.left + r.width / 2, r.top - o.top + r.height / 2, 'pop', 700);
      b.remove();
    });
    b.addEventListener('animationend', () => b.remove());
    ov.appendChild(b);
  }
  function svgDown(e) {
    Sfx.init(); touch();
    const q = TT.Act.stageToSvg(V.svg, ...stXY(e));
    if (V.turbanOff && V.towelG.firstChild && (q.y < 140 && Math.abs(q.x - 150) < 100)) {
      try { V.svg.setPointerCapture(e.pointerId); } catch (_) { }
      V.tdrag = { x: e.clientX, y: e.clientY }; TT.Act.unhint(); setExpr('giggle');
      V.svg.querySelectorAll('.hv-hf').forEach(g => { g.style.opacity = ''; });
      Sfx.tone(420, .12, 'sine', .05, 0, 1.4);
      return;
    }
    if (V.scrub && V.step === 1 && (inHair(q.x, q.y) || !inFace(q))) { // rubbing can start anywhere, it only lathers on the hair
      try { V.svg.setPointerCapture(e.pointerId); } catch (_) { }
      V.rub = { x: e.clientX, y: e.clientY }; TT.Act.unhint(); setExpr('happy');
      return;
    }
    if (inFace(q)) giggle();
  }
  const stXY = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function svgMove(e) {
    if (V.tdrag && V.turbanOff) { // the towel follows the finger
      touch();
      const dx = e.clientX - V.tdrag.x, dy = e.clientY - V.tdrag.y, k = svgScale();
      V.towelG.setAttribute('transform', `translate(${(dx / k).toFixed(1)} ${(dy / k).toFixed(1)})`);
      if (Math.hypot(dx, dy) > Math.max(90, ov.clientHeight * .16)) V.turbanOff();
      return;
    }
    if (!V.rub || !V.scrub) return;
    touch();
    const dx = e.clientX - V.rub.x, dy = e.clientY - V.rub.y; V.rub = { x: e.clientX, y: e.clientY };
    const len = V.scrub.feed(dx, dy) / svgScale();
    const [sx, sy] = stXY(e), q = TT.Act.stageToSvg(V.svg, sx, sy);
    if (!inHair(q.x, q.y)) return;
    const k = V.scrub.flips >= 1 ? .03 : .012;
    near(q, 34, p => {
      const was = p.f; p.f = Math.min(1, p.f + len * k);
      if (was < .5 && p.f >= .5) addFoam(p.x + rnd(-5, 5), p.y + rnd(-5, 5), true);
    });
    V.foamAcc += len;
    while (V.foamAcc > 14) { V.foamAcc -= 14; const a = rnd(0, 6.28), r = rnd(0, 20), fx = q.x + Math.cos(a) * r, fy = q.y + Math.sin(a) * r; if (inHair(fx, fy)) addFoam(fx, fy, Math.random() < .5); }
    V.bubAcc += len;
    if (V.bubAcc > 150) { V.bubAcc = 0; floatBubble({ x: sx, y: sy }); }
    if (Math.random() < .3) Sfx.tone(rnd(420, 700), .06, 'sine', .035, 0, 1.4);
    // the shampoo blobs get rubbed in
    const fr = frac(p => p.f >= 1);
    V.svg.querySelectorAll('.hv-dol').forEach(d => d.setAttribute('opacity', Math.max(0, 1 - fr * 1.6).toFixed(2)));
    if (fr > .8 && V.scrub.flips >= 8) foamDone();
  }
  function svgUp() {
    if (V.tdrag) { // not far enough: the towel slides back on
      V.tdrag = null; V.towelG.removeAttribute('transform'); V.svg.querySelectorAll('.hv-hf').forEach(g => { g.style.opacity = '0'; }); setExpr(null);
      later(() => V.idleHint && V.idleHint(), 600); return;
    }
    if (!V.rub) return; V.rub = null;
    if (V.step === 1 && V.scrub) later(() => { if (!V.rub && V.step === 1) setExpr(null); }, 700);
  }
  function foamDone() {
    V.scrub = null; V.rub = null; V.idleHint = null;
    V.svg.querySelectorAll('.hv-dol').forEach(d => { d.classList.add('out'); setTimeout(() => d.remove(), 380); });
    // fill any thin patches so she looks fully lathered
    const thin = V.pts.filter(p => p.f < 1 && Math.random() < .6); V.pts.forEach(p => { p.f = 1; });
    thin.forEach((p, k) => later(() => { if (V.svg) addFoam(p.x + rnd(-4, 4), p.y + rnd(-4, 4), true); }, Math.min(500, k * 18)));
    Sfx.sparkle(); setExpr('love', 1500); emote('🫧😍', 226, 112);
    const r = ov.getBoundingClientRect();
    for (let i = 0; i < 5; i++) later(() => floatBubble({ x: rnd(r.width * .25, r.width * .75), y: r.height * .45 }), i * 160);
    later(stepRinse, 1600);
  }

  /* ================= 3. rinse ================= */
  function stepRinse() {
    setStep(2); setExpr(null);
    const all = () => [...V.svg.querySelectorAll('.hv-f:not(.gone)')];
    V.foam0 = Math.max(1, all().length);
    later(() => emote('🚿❓', 226, 112, 2000, true), 200);
    const t = mkTool({ html: SHOWER, w: 112, h: 158, grab: [.86, .08], tgt: [.37, .96] });
    hintSoon(t);
    V.tick = () => {
      const h = V.held; if (!h || V.step !== 2) return;
      const q = toSvg(h.p); waterSound();
      if (inFace(q)) { splash(q); if (!V.splashFace) { V.splashFace = 1; setExpr('yuck', 700); emote('💦😝', 222, 118, 900); later(() => { V.splashFace = 0; }, 1600); } return; }
      splash(q, Math.random() < .5 ? '#ffffff' : '#9fd8ff');
      let n = 0;
      all().forEach(g => { if (Math.hypot(+g.dataset.x - q.x, +g.dataset.y - q.y) < 36) { g.classList.add('gone'); setTimeout(() => g.remove(), 260); n++; } });
      if (n) { setExpr('happy'); if (Math.random() < .3) Sfx.pop(); }
      near(q, 36, p => { p.f = 0; });
      const left = all().length / V.foam0;
      if (left < .06) {
        V.tick = null; dropTools();
        all().forEach(g => { g.classList.add('gone'); setTimeout(() => g.remove(), 260); });
        TT.Needs.bump('clean', 15);
        Sfx.sparkle(); setExpr('happy', 1200); emote('✨😊', 226, 112);
        later(stepTowel, 1300);
      }
    };
  }

  /* ================= 4. towel ================= */
  const turban = (upright) => `<g class="hv-towel"><path d="M${upright ? '78,136 C62,52 108,12 150,12 C192,12 238,52 222,136 C204,112 180,100 150,100 C120,100 96,112 78,136Z' : '80,140 C64,56 108,14 150,14 C192,14 236,56 220,140 C202,116 180,104 150,104 C120,104 98,116 80,140Z'}" fill="#ff9fd0" stroke="${shade('#ff9fd0', -0.3)}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M90,118 C104,70 150,48 206,70 M96,92 C120,58 168,44 214,96" stroke="${shade('#ff9fd0', -0.18)}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M112,40 C126,-6 182,-6 188,34 C176,18 136,16 112,40Z" fill="#ffc2e2" stroke="${shade('#ff9fd0', -0.3)}" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M86,128 C92,112 108,104 124,102" stroke="#fff" stroke-width="5" fill="none" opacity=".85" stroke-linecap="round"/><path d="${TT.HEART}" transform="translate(178 58) scale(16)" fill="#fff"/></g>`;
  function stepTowel() {
    setStep(3);
    later(() => emote('🧺❓', 226, 112, 2000, true), 200);
    const t = mkTool({
      html: TOWEL, w: 124, h: 96, grab: [.5, .5], tgt: [.5, .5],
      up(p) {
        const q = toSvg(p);
        if (((q.x - 150) / 140) ** 2 + ((q.y - 100) / 120) ** 2 > 1) return false;
        t.classList.add('gone'); V.tick = null;
        wrapTowel();
        return true;
      },
    });
    hintSoon(t);
  }
  function wrapTowel() {
    Sfx.whoosh(); Sfx.tone(500, .2, 'sine', .06, .1, 1.5);
    V.towelG.innerHTML = turban(false);
    V.svg.querySelector('.hv-fanG').style.opacity = '.0';
    V.svg.querySelectorAll('.hv-wetg, .hv-fringe').forEach(g => { g.style.opacity = '0'; });
    later(() => { setExpr('giggle', 1000); emote('🤭💕', 226, 112); for (let i = 0; i < 4; i++) Sfx.tone(800 + i * 120, .08, 'triangle', .05, i * .1); }, 300);
    later(() => { // sit up and face the mirror
      dropTools(); Sfx.whoosh(); buildChair(); flatten(0);
      V.towelG.innerHTML = turban(true);
      V.svg.querySelectorAll('.hv-hf').forEach(g => { g.style.opacity = '0'; });
      setExpr('happy', 900);
      // pull the towel off her head and drop it in the basket below
      V.towelG.classList.add('hv-towel-g');
      let done = false;
      V.turbanOff = () => {
        if (done) return; done = true; V.turbanOff = null; V.tdrag = null; TT.Act.unhint(); V.idleHint = null;
        const tw = V.svg.querySelector('.hv-towel'); if (tw) tw.classList.add('off');
        Sfx.poof(); const p = ovPt(150, 60), r = ov.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, 10);
        V.svg.querySelectorAll('.hv-hf').forEach(g => { g.style.opacity = ''; });
        setExpr('happy', 900);
        later(() => { V.towelG.innerHTML = ''; V.towelG.removeAttribute('transform'); V.towelG.classList.remove('hv-towel-g'); stepDry(); }, 400);
      };
      const basket = () => ({ x: ov.clientWidth / 2, y: ov.clientHeight - 74 });
      V.idleHint = () => { const tw = V.svg && V.svg.querySelector('.hv-towel'); if (tw && !done) TT.Act.hint(tw, ov, basket); };
      later(() => V.idleHint && V.idleHint(), 700);
    }, 1500);
  }

  /* ================= 5. blow-dry ================= */
  function stepDry() {
    setStep(4); setExpr(null); V.flatDrawn = 0;
    later(() => emote('💨❓', 222, 74, 2000, true), 200);
    const t = mkTool({
      html: DRYER, w: 122, h: 148, grab: [.86, .2], tgt: [.39, 1],
      // beside her head the nozzle turns in towards the hair (left of her: points right, right of her: points left)
      aim: q => { const v = toSvg(q); return Math.max(-1, Math.min(1, (v.x - 150) / 80)) * 40 * (v.y > 60 ? 1 : .5); },
      down() { Sfx.whoosh(); },
    });
    hintSoon(t);
    let n = 0;
    V.drip = () => { // drip drip from the wet ends
      if (V.step !== 4 || !V.svg) return;
      const wet = V.pts.filter(p => p.w > .5 && p.y > 150); if (!wet.length) return;
      const p = wet[Math.floor(Math.random() * wet.length)];
      const d = el('path', { d: `M${p.x},${p.y} q-4,8 0,11 q4,-3 0,-11Z`, fill: '#7cc8ff', stroke: '#fff', 'stroke-width': 1, class: 'hv-drip' }, V.svg.querySelector('.hv-drips'));
      setTimeout(() => d.remove(), 1000);
    };
    V.tick = () => {
      if (++n % 12 === 0) V.drip();
      const h = V.held; if (!h || V.step !== 4) return;
      const q = toSvg(h.p);
      if (n % 3 === 0) Sfx.tone(rnd(140, 170), .16, 'sawtooth', .012); if (n % 9 === 0) Sfx.whoosh();
      if (n % 3 === 0) { // warm air puffs
        const w = el('path', { d: `M${(q.x - 10).toFixed(1)},${(q.y - 8).toFixed(1)} q5,-5 10,0 q5,5 10,0`, stroke: Math.random() < .5 ? '#ffb38a' : '#ff9fd0', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', class: 'hv-warm' }, V.fx);
        w.style.setProperty('--dx', rnd(-20, 20) + 'px'); setTimeout(() => w.remove(), 620);
      }
      if (inFace(q)) { if (!V.windy) { V.windy = 1; setExpr('surprised', 700); emote('🌬️😮', 222, 74, 900); later(() => { V.windy = 0; }, 1800); } return; }
      let hit = 0; near(q, 44, p => { if (p.w > 0) { p.w = Math.max(0, p.w - .065); hit++; } });
      if (!hit) return;
      addSpot(q, 50, 'url(#hvSoftK)', .11);
      if (V.expr !== 'happy' && V.expr !== 'surprised') setExpr('happy');
      const dry = 1 - avg('w'); if (Math.abs(dry - (V.flatDrawn || 0)) > .03) { V.flatDrawn = dry; flatten(dry); }
      if (frac(p => p.w < .2) > .9) {
        V.tick = null; dropTools(); V.drip = null;
        V.svg.querySelectorAll('.hv-wetg').forEach(g => { g.style.opacity = '0'; });
        const hd = V.svg.querySelector('.hv-head');
        V.svg.querySelectorAll('.hv-hair').forEach(g => g.setAttribute('transform', 'translate(150 132) scale(1.04 1.02) translate(-150 -132)'));
        hd.classList.remove('hv-fluff'); void hd.getBoundingClientRect(); hd.classList.add('hv-fluff');
        Sfx.sparkle(); setExpr('love', 1600); emote('😍✨', 222, 74);
        const r = ov.getBoundingClientRect(), p = ovPt(150, 80);
        for (let i = 0; i < 4; i++) later(() => TT.sparkle(r.left + p.x + rnd(-90, 90), r.top + p.y + rnd(-30, 80), 10), i * 150);
        later(() => goStyle(false), 1900);
      }
    };
  }

  /* ================= 6. style: the drawer opens ================= */
  function goStyle(skipped) {
    clearTimers(); dropTools(); V.tick = null; V.scrub = null; V.rub = null; V.turbanOff = null; V.tdrag = null; V.idleHint = null;
    ov.querySelectorAll('.hv-bub').forEach(b => b.remove());
    setStep(5);
    if (sec.classList.contains('hv-on') && ov.firstChild) {
      ov.classList.add('hv-leave');
      later(() => { if (V.step >= 5 && !sec.classList.contains('hv-on')) { ov.innerHTML = ''; ov.classList.remove('hv-leave'); } }, 480);
    } else ov.innerHTML = '';
    sec.classList.remove('hv-on');
    V.svg = null; V.faceG = null;
    V.prev = snap(); V.styled = 0;
    mbtn.classList.remove('glow'); mbtn.classList.add('off');
    if (orig.drawer) orig.drawer.show(orig.drawer.cur);
    orig.render();
    charExpr(skipped ? null : 'happy', 1200);
    later(() => { const p = headPt(); TT.emote(stage, '✂️💇‍♀️❓', p.x + 70, p.y - 10, { ms: 2200, think: true }); }, skipped ? 300 : 600);
    later(hintStyle, skipped ? 900 : 1400);
    later(mirrorReady, 15000); // nothing is locked: the mirror wakes up on its own too
  }
  // show a style card being carried onto her
  function hintStyle() {
    if (V.step !== 5 || !orig.drawer) return;
    const items = [...orig.drawer.car.querySelectorAll('.item:not(.on)')];
    const it = items.find(i => { const r = i.getBoundingClientRect(), cr = orig.drawer.car.getBoundingClientRect(); return r.left >= cr.left - 2 && r.right <= cr.right + 2; }) || items[0];
    if (it) TT.Act.hint(it, stage, null); // a style is a tap
  }
  function mirrorReady() {
    if (V.step < 5 || sec.classList.contains('hv-on')) return;
    const first = mbtn.classList.contains('off');
    mbtn.classList.remove('off'); mbtn.classList.add('glow');
    if (first || !TT.Guide.cur) TT.Act.hint(mbtn, stage, () => headPt());
  }
  // styles are dragged onto her (a tap just shows how)
  if (orig.drawer) {
    const dr = orig.drawer, apply0 = dr.apply;
    dr.apply = function (k, drop, el) {
      if (V.step < 5 || !sec.classList.contains('active')) return apply0.call(this, k, drop, el);
      const it = this.items[k], none = it && it.thumb === TT.noneThumb;
      // a tap or a drag: either way the new style eases in
      let ok = false;
      xfadeChar(() => { ok = apply0.call(this, k, drop, el); });
      return ok;
    };
  }
  // the old look stays on top for a moment and fades away while the new one shows
  function xfadeChar(fn) {
    const c = charEl(); if (!c || !c.getClientRects().length) { fn(); return; }
    const cl = c.cloneNode(true); cl.classList.remove('hop', 'morph', 'hv-gig'); cl.classList.add('hv-xf'); cl.removeAttribute('data-drop');
    c.after(cl); fn();
    cl.style.transition = 'opacity .45s ease'; void cl.getBoundingClientRect(); cl.style.opacity = '0';
    setTimeout(() => cl.remove(), 520);
  }
  const snap = () => ({ style: S().hair.style, color: S().hair.color, acc: S().outfit.hairacc, hat: S().outfit.hat });
  const charEl = () => stage.querySelector('.char-svg:not(.hv-xf)');
  // where the faded copy of a drawer card should sit: styles and colours on her hair, clips on top, hats above
  function dropPt() {
    const c = charEl(); if (!c) return headPt();
    const t = orig.drawer && orig.drawer.cur, y = t === 3 ? 66 : t === 2 ? 84 : t === 1 ? 100 : 128;
    return TT.Act.svgToStage(c, 150, y);
  }
  function headPt() { const c = charEl(); return c ? TT.Act.svgToStage(c, 150, 90) : { x: stage.clientWidth / 2, y: 120 }; }
  function charExpr(e, ms) {
    V.cexpr = e; const c = charEl(); if (c) c.innerHTML = TT.renderCharacter(S(), { expr: e });
    clearTimeout(V.cexprT);
    if (e && ms) V.cexprT = setTimeout(() => { V.cexpr = null; const c2 = charEl(); if (c2 && V.step >= 5) c2.innerHTML = TT.renderCharacter(S()); }, ms);
  }
  function snip(kind) {
    const p = headPt(), s = document.createElement('div');
    s.className = 'hv-snip' + (kind === 'paint' ? ' paint' : ''); s.textContent = kind === 'paint' ? '🎨' : '✂️';
    s.style.left = p.x + 'px'; s.style.top = (p.y + 10) + 'px';
    stage.appendChild(s); setTimeout(() => s.remove(), 1050);
    if (kind === 'paint') { [0, .12, .24].forEach((w, i) => Sfx.tone(500 + i * 180, .12, 'sine', .06, w, 1.4)); ['💜', '💗', '💙'].forEach((e, i) => setTimeout(() => TT.floaty(stage, e, p.x + (i - 1) * 46, p.y + 30, 'up'), i * 120)); }
    else { [0, .16, .32, .48].forEach(w => { Sfx.tone(2600, .03, 'square', .035, w); Sfx.tone(1900, .04, 'square', .03, w + .06); }); [0, 1, 2].forEach(i => setTimeout(() => TT.floaty(stage, '✨', p.x + rnd(-70, 70), p.y + rnd(0, 60), 'pop', 700), 200 + i * 180)); }
  }
  function handMirror() {
    if (V.step < 5) return;
    stage.querySelectorAll('.hv-hm').forEach(h => h.remove());
    mbtn.classList.remove('glow');
    const st = S(), o = st.outfit, item = id => (id && TT.ITEMS[id]) ? TT.drawItem(TT.ITEMS[id])[0] : '';
    const head = TT.hairBack(st.hair.style, st.hair.color) + NECK() + TT.face(st, 'love') + TT.hairFront(st.hair.style, st.hair.color) + item(o.hairacc) + item(o.hat);
    const hm = document.createElement('div'); hm.className = 'hv-hm';
    hm.innerHTML = `<svg viewBox="0 0 200 300"><defs><clipPath id="hvHmC"><ellipse cx="100" cy="100" rx="78" ry="92"/></clipPath></defs>
      <rect x="84" y="180" width="32" height="110" rx="16" fill="#ff8fc7" stroke="${shade('#ff8fc7', -0.3)}" stroke-width="4"/><circle cx="100" cy="250" r="9" fill="#ffe066" stroke="#c99a1e" stroke-width="3"/>
      <ellipse cx="100" cy="100" rx="92" ry="106" fill="#ffe066" stroke="#c99a1e" stroke-width="4"/>
      <ellipse cx="100" cy="100" rx="78" ry="92" fill="#e6f6ff" stroke="#c99a1e" stroke-width="3"/>
      <g clip-path="url(#hvHmC)"><g transform="translate(100 108) scale(-.78 .78) translate(-150 -150)">${head}</g>
      <path d="M40,40 L80,8 M36,70 L104,12" stroke="#fff" stroke-width="10" opacity=".45" stroke-linecap="round"/></g>
      ${[[18, 40], [182, 64], [24, 168], [176, 160]].map(([x, y]) => `<path d="${TT.HEART}" transform="translate(${x} ${y}) scale(18)" fill="#ff6fb5" stroke="#fff" stroke-width=".08"/>`).join('')}</svg>`;
    stage.appendChild(hm);
    Sfx.sparkle(); charExpr('love', 2600);
    const p = headPt();
    later(() => TT.emote(stage, '😍', p.x + 80, p.y - 6, { ms: 2200 }), 350);
    const r = stage.getBoundingClientRect();
    for (let i = 0; i < 7; i++) later(() => TT.sparkle(r.left + rnd(.1, .9) * r.width, r.top + rnd(.1, .75) * r.height, 12), i * 140);
    [523, 659, 784, 1046].forEach((f, i) => Sfx.tone(f, .22, 'triangle', .08, .3 + i * .12));
    setStep(6);
    TT.Needs.bump('fun', 10);
    const close = () => { if (!hm.isConnected) return; hm.classList.add('out'); setTimeout(() => hm.remove(), 360); };
    hm.addEventListener('click', close);
    later(close, 3200);
  }
  // tickle her in the styling chair
  stage.addEventListener('pointerdown', e => {
    if (V.step < 5 || sec.classList.contains('hv-on') || !e.target.closest('.char-svg')) return;
    Sfx.init(); charExpr('giggle', 1200);
    const c = charEl(); if (c) { c.classList.remove('hv-gig'); void c.getBoundingClientRect(); c.classList.add('hv-gig'); }
    for (let i = 0; i < 6; i++) Sfx.tone(700 + Math.random() * 500, .08, 'triangle', .05, i * .1, 1.3);
    const p = headPt(); TT.emote(stage, ['😆', '🤭', '😂'][Math.floor(Math.random() * 3)], p.x + 70, p.y, { ms: 1100 });
  });

  /* ================= the visit ================= */
  function cleanup() {
    clearTimers(); clearInterval(V.loop); dropTools(); ov.classList.remove('hv-leave');
    V.tick = null; V.drip = null; V.scrub = null; V.rub = null; V.turbanOff = null; V.tdrag = null; V.idleHint = null;
    clearTimeout(V.exprT); clearTimeout(V.cexprT); V.expr = null; V.cexpr = null;
    ov.innerHTML = ''; V.svg = null; V.faceG = null;
    stage.querySelectorAll('.hv-hm, .hv-snip').forEach(x => x.remove());
  }
  function startVisit() {
    cleanup();
    sec.classList.add('hv-on');
    touch();
    V.loop = setInterval(() => {
      if (V.tick) V.tick();
      // a little reminder of what to do when she's been waiting
      if (V.step < 5 && performance.now() - V.last > 6500 && !V.held) {
        touch();
        if (V.idleHint) V.idleHint();
        else { const t = (V.tools || []).find(x => !x.classList.contains('gone')); if (t) TT.Act.hint(t, ov); }
        if (V.svg && Math.random() < .5) emote(['💇‍♀️', '😊', '🥰'][Math.floor(Math.random() * 3)], 196, 96, 1600, true);
      }
    }, 50);
    stepWash();
  }

  // test hook: jump straight to the blow-dry (used by the performance check)
  TT.hairDebug = { state: () => ({ step: V.step, wet: V.pts && avg('w'), foam: V.pts && frac(p => p.f >= 1), flips: V.scrub && V.scrub.flips, rub: !!V.rub }), dry() { clearTimers(); dropTools(); V.tick = null; V.idleHint = null; buildChair(); flatten(0); stepDry(); } };

  A.SCENES.hair = Object.assign({}, orig, {
    enter(from) {
      if (orig.enter) orig.enter(from);
      startVisit();
    },
    leave() {
      cleanup(); sec.classList.remove('hv-on');
      if (orig.leave) orig.leave();
    },
    render() {
      orig.render();
      if (V.step < 5 || sec.classList.contains('hv-on')) return;
      const now = snap(), was = V.prev || now;
      if (now.style !== was.style) { snip('cut'); V.styled++; }
      else if (now.color !== was.color) { snip('paint'); V.styled++; }
      if (now.style !== was.style || now.color !== was.color || now.acc !== was.acc || now.hat !== was.hat) {
        const p = headPt();
        setTimeout(() => TT.emote(stage, ['😍', '🥰', '🤩', '💖'][Math.floor(Math.random() * 4)], p.x + 80, p.y - 4, { ms: 1300 }), 500);
        charExpr('happy', 1100);
        if (V.styled >= 1) later(mirrorReady, 1800);
      } else if (V.cexpr) { const c = charEl(); if (c) c.innerHTML = TT.renderCharacter(S(), { expr: V.cexpr }); }
      V.prev = now;
    },
  });
})(window.TT);
