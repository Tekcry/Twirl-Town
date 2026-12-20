/* Twirl Town - park mini-games, all played by dragging: Bubble Sort, Memory Match, Star Catcher, Copy Me. No losing, just fun. */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx, A = TT.App, S = A.S;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();
  const lowfx = () => document.documentElement.classList.contains('lowfx');
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const sh = (c, k) => TT.shade(c, k);

  /* ---------------- styles (only transform/opacity animate; decorative loops stop under html.lowfx) ---------------- */
  TT.css(`
.games .topbar .title { display: none; }
.games .g-hud { display: none; flex: 1; min-width: 0; align-items: center; gap: 8px; padding: 0; }
.games.in-game .g-hud { display: flex; }
.games.in-game .topbar .spacer { display: none; }
.games .g-ico { flex: none; font-size: 30px; line-height: 1; }
.games .g-pickr.show, .games .g-play.g-in { animation: pk_gFade .35s ease-out; }
@keyframes pk_gFade { from { opacity: 0; } }
.games .g-score.g-pop { animation: pk_gScore .35s ease-out; }
@keyframes pk_gScore { 40% { transform: scale(1.18); } }
.games .g-score { flex: none; background: #fff; border-radius: 20px; padding: 5px 12px; font-weight: 700; font-size: 20px; box-shadow: 0 3px 0 rgba(150, 90, 170, .2); white-space: nowrap; }
.games .g-time { flex: 1; max-width: 220px; min-width: 36px; height: 18px; border-radius: 10px; background: #fff; box-shadow: 0 3px 0 rgba(150, 90, 170, .2); padding: 4px; box-sizing: border-box; }
.games .g-time i { display: block; height: 100%; border-radius: 6px; background: linear-gradient(90deg, #ff8fc8, #b48cff); transform-origin: 0 50%; }
.games .g-time.off { visibility: hidden; }
.games.in-game .g-buddy { display: none; }
.games .g-area { margin-top: 2px; }

/* her, in every game: move .g-me, tilt .g-me-t, idle .g-me-b, react .g-me-r */
.g-me { position: absolute; z-index: 4; pointer-events: none; aspect-ratio: 320 / 600; }
.g-me-t, .g-me-b, .g-me-r { width: 100%; height: 100%; transform-origin: 50% 100%; }
.g-me svg { width: 100%; height: 100%; display: block; overflow: visible; }
.g-me-b { animation: pk_gmeIdle 2.6s ease-in-out infinite; }
@keyframes pk_gmeIdle { 50% { transform: translateY(-2.5%) scale(1.012, .99); } }
.g-me-r.rx-hop { animation: pk_gmeHop .55s ease-out; }
@keyframes pk_gmeHop { 35% { transform: translateY(-12%) scale(.97, 1.04); } 70% { transform: translateY(0) scale(1.05, .95); } }
.g-me-r.rx-cheer { animation: pk_gmeCheer 1s ease-in-out; }
@keyframes pk_gmeCheer { 20%, 60% { transform: translateY(-14%) rotate(-5deg); } 40%, 80% { transform: translateY(0) rotate(5deg) scale(1.04, .96); } }
.g-me-r.rx-wobble { animation: pk_gmeWob .6s ease-in-out; }
@keyframes pk_gmeWob { 25% { transform: rotate(-5deg); } 75% { transform: rotate(5deg); } }
.g-me-r.rx-twirl { animation: pk_gmeTwirl .8s ease-in-out; }
@keyframes pk_gmeTwirl { 50% { transform: scaleX(-1) translateY(-8%); } }
.g-area.ending .g-me.up { z-index: 9; }
.g-area.ending .pb-row { z-index: 8; }

.g-count { font-size: 110px; }
.g-end { place-items: start center; padding-top: 7%; background: rgba(255, 255, 255, .55); }
.g-endbox { width: auto; min-width: 230px; padding: 16px 26px 20px; }
.g-endbox .g-line { font-size: 34px; font-weight: 700; margin: 4px 0 2px; }
.g-btns { gap: 18px; align-items: center; margin-top: 12px; }
.g-again { width: 88px; height: 88px; border-radius: 50%; border: 5px solid #fff; background: linear-gradient(#8ee68a, #33b86b); color: #fff; box-shadow: 0 6px 0 #23934f; padding: 0; display: grid; place-items: center; }
.g-again .ic { width: 58%; height: 58%; stroke-width: 3.2; }
.g-other { width: 66px; height: 66px; border-radius: 20px; border: 4px solid #fff; background: linear-gradient(#c9a7ff, #9b6bff); color: #fff; box-shadow: 0 5px 0 #7550c9; padding: 0; display: grid; place-items: center; }
.g-other .ic { width: 58%; height: 58%; }
.g-again:active, .g-other:active { transform: translateY(4px); box-shadow: none; }
.g-big { animation: pk_gbig 1.4s ease-in-out infinite; }
@keyframes pk_gbig { 50% { transform: scale(1.12) rotate(-6deg); } }

/* drop-in pop used for things landing */
@keyframes pk_gpopIn { from { transform: scale(.2); opacity: 0; } 60% { transform: scale(1.25); } }

/* ===== Bubble Sort ===== */
.pb-sky { position: absolute; inset: 0; background: linear-gradient(#c8ecff, #e8f7ff 62%, #ffeaf6); }
.pb-row { position: absolute; left: 0; right: 0; bottom: 6px; display: flex; justify-content: space-evenly; align-items: flex-end; pointer-events: none; z-index: 3; }
.pb-row .g-me { position: relative; flex: none; }
.pb-jar { position: relative; flex: none; transition: transform .15s; }
.pb-jar.hov { transform: scale(1.1); }
.pb-ji { position: absolute; inset: 0; transform-origin: 50% 100%; animation: pk_bsSway 3.2s ease-in-out infinite; }
.pb-ji svg { width: 100%; height: 100%; display: block; overflow: visible; }
@keyframes pk_bsSway { 25% { transform: rotate(-2deg); } 75% { transform: rotate(2deg); } }
.pb-ji.yes { animation: pk_bsYes .5s ease-out; }
@keyframes pk_bsYes { 30% { transform: scale(1.12, .9); } 65% { transform: scale(.95, 1.06); } }
.pb-ji.no { animation: pk_bsNo .45s ease-in-out; }
@keyframes pk_bsNo { 25% { transform: translateX(-7%); } 75% { transform: translateX(7%); } }
.pb-lab { position: absolute; left: 50%; top: 60%; transform: translate(-50%, -50%); line-height: 1; }
.pb-lab span { display: block; animation: pk_bsLab 2s ease-in-out infinite; }
@keyframes pk_bsLab { 50% { transform: translateY(-8%) scale(1.08); } }
.pb-lvl { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .4s ease-out; }
.pb-b { position: absolute; left: 0; top: 0; z-index: 2; touch-action: none; cursor: grab; will-change: transform; }
.pb-b.held { z-index: 6; cursor: grabbing; }
.pb-bi { position: absolute; inset: 0; border-radius: 50%; display: grid; place-items: center; line-height: 1; animation: pk_bsIn .35s ease-out, pk_bsWob 1.7s ease-in-out .35s infinite alternate; }
@keyframes pk_bsIn { from { transform: scale(.2); opacity: 0; } }
@keyframes pk_bsWob { from { transform: scale(1.05, .95); } to { transform: scale(.95, 1.05); } }
.pb-b.held .pb-bi { animation: pk_bsWob .35s ease-in-out infinite alternate; }
.pb-bi span { display: block; animation: pk_bsSpin 3s ease-in-out infinite; }
@keyframes pk_bsSpin { 50% { transform: rotate(-12deg) translateY(-6%); } }
.pb-b.pop .pb-bi { animation: pk_bsPop .28s ease-out forwards; }
@keyframes pk_bsPop { to { transform: scale(1.6); opacity: 0; } }
.pb-b.away .pb-bi { animation: pk_bsAway .7s ease-in forwards; }
@keyframes pk_bsAway { to { transform: translateY(-40%) scale(1.2); opacity: 0; } }
.pb-in { position: absolute; z-index: 4; pointer-events: none; line-height: 1; transform: translate(-50%, -50%); animation: pk_bsDrop .55s ease-in forwards; }
@keyframes pk_bsDrop { 0% { transform: translate(-50%, -50%) scale(1.1); } 100% { transform: translate(-50%, var(--dy)) scale(.55); opacity: 0; } }
.lowfx .pb-ji, .lowfx .pb-lab span, .lowfx .pb-bi span { animation: none; }
.lowfx .pb-bi { animation: pk_bsIn .35s ease-out; }

/* ===== Memory Match ===== */
.pm-lay { position: absolute; inset: 0; display: flex; flex-direction: column; background: linear-gradient(#f6ecff, #ffeaf6); }
.pm-grid { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(4, 1fr); gap: 10px; padding: 10px; }
.pm-side { flex: none; height: clamp(140px, 22%, 210px); position: relative; }
.pm-side .g-me { left: 4%; bottom: 0; height: 100%; }
.pm-got { position: absolute; left: 34%; right: 3%; top: 8%; bottom: 8%; display: flex; flex-wrap: wrap; align-content: center; justify-content: center; gap: 4px 8px; font-size: clamp(30px, 8vmin, 48px); line-height: 1.1; }
.pm-got span { display: block; animation: pk_gpopIn .45s ease-out; }
@media (orientation: landscape) {
  .pm-lay { flex-direction: row-reverse; }
  .pm-grid { grid-template-columns: repeat(4, 1fr); grid-template-rows: repeat(3, 1fr); }
  .pm-side { height: auto; width: 26%; }
  .pm-side .g-me { left: 50%; transform: translateX(-50%); height: 68%; }
  .pm-got { left: 4%; right: 4%; top: 3%; bottom: auto; height: 27%; }
}
.pm-c { position: relative; }
.pm-c.lift::before { content: ''; position: absolute; inset: 4px; border-radius: 18px; border: 4px dashed rgba(155, 107, 255, .45); }
.pm-c.done::after { content: '💖'; position: absolute; inset: 0; display: grid; place-items: center; font-size: clamp(26px, 6vmin, 44px); opacity: .28; }
.pm-k { position: absolute; inset: 0; touch-action: none; cursor: grab; z-index: 1; }
.pm-k.held { z-index: 20; cursor: grabbing; }
.pm-k.go { transition: transform .25s ease; }
.pm-k.tgt { transform: scale(1.07); transition: transform .12s; z-index: 2; }
.pm-k.fly { z-index: 25; transition: transform .6s cubic-bezier(.5, -0.2, .7, 1), opacity .6s ease-in; opacity: 0; }
.pm-k.done { display: none; }
.pm-in { position: absolute; inset: 0; perspective: 700px; }
.pm-in.no { animation: pk_mmNo .5s ease-in-out; }
@keyframes pk_mmNo { 20% { transform: rotate(-7deg); } 50% { transform: rotate(6deg); } 80% { transform: rotate(-3deg); } }
.pm-in.bump { animation: pk_mmBump .3s ease-out; }
@keyframes pk_mmBump { 40% { transform: scale(.92, 1.06); } }
.pm-in.yay { animation: pk_mmYay .5s ease-out; }
@keyframes pk_mmYay { 40% { transform: scale(1.15) rotate(4deg); } }
.pm-f { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 18px; border: 4px solid #fff; box-sizing: border-box; backface-visibility: hidden; -webkit-backface-visibility: hidden; transition: transform .38s ease; box-shadow: 0 4px 0 rgba(120, 70, 170, .28); overflow: hidden; }
.pm-f.back { background: linear-gradient(145deg, #d3b6ff, #9b6bff); }
.pm-f.back svg { width: 62%; height: 62%; }
.pm-f.back i { position: absolute; right: 12%; top: 9%; font-style: normal; color: #fff; font-size: clamp(14px, 3.4vmin, 24px); animation: pk_mmTw 1.8s ease-in-out infinite; }
@keyframes pk_mmTw { 50% { opacity: .15; transform: scale(.6) rotate(40deg); } }
.pm-f.front { background: #fff; border-color: #ffd6ec; transform: rotateY(-180deg); font-size: clamp(36px, 9vmin, 74px); line-height: 1; }
.pm-k.up .back { transform: rotateY(180deg); }
.pm-k.up .front { transform: rotateY(0deg); }
.pm-k.tgt .back { border-color: #ffe066; }
.lowfx .pm-f.back i { animation: none; }

/* ===== Star Catcher ===== */
.ps-sky { position: absolute; inset: 0; background: linear-gradient(#bfe3ff, #e6f0ff 55%, #ffe6f4); }
.ps-tw { position: absolute; color: #fff; font-size: 22px; pointer-events: none; animation: pk_scTw 2.4s ease-in-out infinite; }
@keyframes pk_scTw { 50% { opacity: .2; transform: scale(.5) rotate(45deg); } }
.ps-ground { position: absolute; left: 0; right: 0; bottom: 0; height: 7%; background: linear-gradient(#bff0c8, #9fe3b0); border-radius: 50% 50% 0 0 / 30% 30% 0 0; }
.ps-me { left: 0; bottom: 1%; height: 40%; pointer-events: auto; touch-action: none; cursor: grab; will-change: transform; }
.ps-me::before { content: ''; position: absolute; left: -45%; right: -45%; top: 0; bottom: -4%; }
.ps-me.held { cursor: grabbing; }
.ps-pile { position: absolute; left: 22%; right: 22%; top: 47%; height: 9%; display: flex; justify-content: center; align-items: flex-end; pointer-events: none; }
.ps-pile span { display: block; font-size: 1em; line-height: 1; margin: 0 -2%; animation: pk_gpopIn .35s ease-out; }
.ps-i { position: absolute; left: 0; top: 0; z-index: 3; pointer-events: none; will-change: transform; line-height: 1; }
.ps-ii { display: block; animation: pk_scSpin 1.6s ease-in-out infinite alternate; }
@keyframes pk_scSpin { from { transform: rotate(-14deg) scale(.94); } to { transform: rotate(14deg) scale(1.08); } }
.lowfx .ps-tw, .lowfx .ps-ii { animation: none; }

/* ===== Copy Me ===== */
.px-bg { position: absolute; inset: 0; background: linear-gradient(#fff0fb, #efe6ff); }
.px-note { position: absolute; font-size: 30px; color: #c9a7ff; pointer-events: none; animation: pk_cmNote 4s ease-in-out infinite; }
@keyframes pk_cmNote { 50% { transform: translateY(-18px) rotate(10deg); opacity: .45; } }
.px-x { position: absolute; left: 4%; right: 4%; top: 29%; height: 46%; display: flex; align-items: center; gap: 3%; padding: 0 5%; box-sizing: border-box; }
.px-x::before, .px-x::after { content: ''; position: absolute; left: 1%; right: 1%; height: 7%; border-radius: 10px; background: #e7b98a; box-shadow: 0 3px 0 #c48c5c; }
.px-x::before { top: 22%; } .px-x::after { bottom: 22%; }
.px-k { position: relative; flex: 1; z-index: 1; }
.px-ki { position: absolute; inset: 0; transform-origin: 50% 50%; }
.px-bar { position: absolute; inset: 0; border-radius: 22px; border: 4px solid rgba(255, 255, 255, .9); box-shadow: 0 6px 0 var(--d); background: linear-gradient(90deg, var(--c), var(--l) 45%, var(--c)); display: grid; place-items: center; font-size: clamp(30px, 8vmin, 60px); line-height: 1; }
.px-bar::before, .px-bar::after { content: ''; position: absolute; left: 50%; width: 14px; height: 14px; margin-left: -7px; border-radius: 50%; background: #fff; opacity: .85; }
.px-bar::before { top: 9%; } .px-bar::after { bottom: 9%; }
.px-bar span { display: block; animation: pk_cmBob 2.2s ease-in-out infinite; }
@keyframes pk_cmBob { 50% { transform: translateY(-10%) scale(1.06); } }
.px-glow { position: absolute; inset: -14%; border-radius: 40px; background: radial-gradient(closest-side, rgba(255, 255, 255, .95), rgba(255, 255, 255, 0)); opacity: 0; pointer-events: none; }
.px-ki.lit { animation: pk_cmLit .5s ease-out; }
.px-ki.lit .px-glow { animation: pk_cmGlow .5s ease-out; }
@keyframes pk_cmLit { 30% { transform: translateY(-7%) scale(1.06, 1.03); } 60% { transform: translateY(1%) scale(.98, 1.01); } }
@keyframes pk_cmGlow { 25% { opacity: 1; } }
.px-ki.no { animation: pk_cmNo .5s ease-in-out; }
@keyframes pk_cmNo { 25% { transform: rotate(-5deg); } 75% { transform: rotate(5deg); } }
.px-k.hov .px-bar { border-color: #ffe066; }
.px-k.want .px-ki { animation: pk_cmWant 1s ease-in-out infinite; }
@keyframes pk_cmWant { 50% { transform: scale(1.05); } }
.px-rest { position: absolute; left: 50%; bottom: 3%; width: 46%; height: 6%; transform: translateX(-50%); border-radius: 50%; background: radial-gradient(closest-side, rgba(155, 107, 255, .3), rgba(155, 107, 255, 0)); }
.px-side .g-me, .px-me { left: 3%; top: 1%; height: 25%; }
.px-m { position: absolute; left: 0; top: 0; z-index: 6; touch-action: none; cursor: grab; will-change: transform; }
.px-m.home { transition: transform .3s ease; }
.px-m.held { cursor: grabbing; z-index: 8; }
.px-m.off { opacity: .4; pointer-events: none; transition: transform .3s ease, opacity .3s; }
.px-m::before { content: ''; position: absolute; inset: -30% -60%; border-radius: 50%; background: radial-gradient(closest-side, rgba(255, 224, 102, .8), rgba(255, 224, 102, 0)); opacity: 0; pointer-events: none; }
.px-m.glow::before { animation: pk_cmHalo 1s ease-in-out infinite; }
.px-m.held::before, .px-m.off::before { display: none; }
@keyframes pk_cmHalo { 50% { opacity: 1; } }
.px-mi { width: 100%; height: 100%; transform-origin: 50% 85%; animation: pk_cmSway 2.4s ease-in-out infinite; }
.px-m.held .px-mi { animation: none; transform: rotate(-12deg); }
.px-mi.hit { animation: pk_cmHit .3s ease-out; }
@keyframes pk_cmHit { 40% { transform: rotate(-22deg); } 70% { transform: rotate(8deg); } }
@keyframes pk_cmSway { 50% { transform: rotate(6deg); } }
.px-mi svg { width: 100%; height: 100%; display: block; overflow: visible; }
.px-star { transform-box: fill-box; transform-origin: center; animation: pk_cmTw 1.4s ease-in-out infinite; }
@keyframes pk_cmTw { 50% { transform: scale(.6) rotate(30deg); opacity: .5; } }
@media (orientation: landscape) {
  .px-x { left: 27%; right: 3%; top: 6%; height: 66%; }
  .px-me { left: 3%; top: auto; bottom: 3%; height: 74%; }
  .px-rest { left: 61%; width: 36%; }
}
.lowfx .px-note, .lowfx .px-bar span, .lowfx .px-mi, .lowfx .px-star, .lowfx .g-me-b, .lowfx .g-big { animation: none; }
`);

  /* ---------------- scene shell ---------------- */
  const sec = A.shell('games', '', '');
  sec.querySelector('.drawer').remove();
  const stage = sec.querySelector('.stage');
  stage.innerHTML = `<div class="g-pickr"></div><div class="g-play"></div>
    <div class="g-buddy"><svg viewBox="40 60 220 300"></svg></div>`;
  const pickr = stage.querySelector('.g-pickr'), play = stage.querySelector('.g-play');
  const buddySvg = stage.querySelector('.g-buddy svg');
  const G = () => S().games;

  // one way out, always the same pink button in the top-left: inside a game it goes back to the game list
  const oldBack = sec.querySelector('.home-btn'), backBtn = oldBack.cloneNode(true);
  backBtn.classList.add('g-back'); oldBack.replaceWith(backBtn);
  backBtn.addEventListener('click', () => { Sfx.tap(); if (play.classList.contains('show')) showPicker(); else A.go(A.BACK.games || 'town'); });
  // score + time live in the top bar, next to the back button
  const hudEl = document.createElement('div'); hudEl.className = 'g-hud';
  hudEl.innerHTML = '<span class="g-ico"></span><span class="g-score"></span><span class="g-time"><i></i></span>';
  backBtn.after(hudEl);
  const scoreEl = hudEl.querySelector('.g-score'), timeEl = hudEl.querySelector('.g-time'), barEl = timeEl.firstElementChild;
  let lastScore = '', lastBar = -1;
  // a new score gives a little bounce instead of just changing
  const setScore = t => { if (t !== lastScore) { const bump = lastScore != null && lastScore !== ''; lastScore = t; scoreEl.textContent = t; if (bump) { scoreEl.classList.remove('g-pop'); void scoreEl.offsetWidth; scoreEl.classList.add('g-pop'); } } };
  const setBar = f => { f = Math.round(clamp(f, 0, 1) * 200) / 200; if (f !== lastBar) { lastBar = f; barEl.style.transform = `scaleX(${f})`; } };

  const GAMES = [
    { id: 'bubbles', icon: '🫧', col: 'b7' },
    { id: 'memory', icon: '🃏', col: 'b2' },
    { id: 'stars', icon: '🌟', col: 'b6' },
    { id: 'copy', icon: '🎹', col: 'b3' },
  ];
  function showPicker() {
    stop(); play.innerHTML = ''; play.classList.remove('show'); pickr.classList.add('show'); sec.classList.remove('in-game');
    pickr.innerHTML = GAMES.map(g => { const v = G()[g.id]; return `<button class="g-card hbtn ${g.col}" data-g="${g.id}"><span>${g.icon}</span><small>${v ? '🏆 ' + v : TT.icon('play')}</small></button>`; }).join('');
    face('happy');
  }
  pickr.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { Sfx.init(); Sfx.pop(); start(b.dataset.g); } });

  /* ---------------- her on the game list ---------------- */
  let pickEm = null;
  function face(expr) { buddySvg.innerHTML = TT.renderCharacter(S(), { expr }); }
  function pickSay(e) {
    const m = buddySvg.getScreenCTM(); if (!m) return;
    const p = buddySvg.createSVGPoint(); p.x = 150; p.y = 72; const q = p.matrixTransform(m), r = stage.getBoundingClientRect();
    if (pickEm) pickEm.remove();
    pickEm = TT.emote(stage, e, q.x - r.left + 10, q.y - r.top, { ms: 2200 });
  }
  const PRAISE = ['🤩', '🌟', '👏', '🥳', '💖', '🙌', '😍'];

  /* ---------------- shared helpers ---------------- */
  let cur = null, raf = 0, timers = [], coachT = 0, lastAct = 0, holdN = 0, ro = null;
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const hint = (el, to) => TT.Act.hint(el, stage, to);
  // something good happened: forget the old hint, wait before showing the next one
  const acted = () => { lastAct = now(); TT.Act.unhint(); };
  // while she is waiting for the child, show what to do (a hand carries the item to where it goes)
  function coach(fn, wait = 3500) {
    clearInterval(coachT); lastAct = now() - wait + 900;
    coachT = setInterval(() => {
      if (!cur || holdN > 0 || TT.Guide.cur) return;
      if (now() - Math.max(lastAct, TT.Guide.lastTouch || 0) < wait) return;
      fn();
    }, 500);
  }
  // sparkles on a budget so an older iPad never chokes
  let fxLive = [];
  function burst(cx, cy, n) {
    const t = now(); fxLive = fxLive.filter(e => e > t);
    const m = Math.max(0, Math.min(n, (lowfx() ? 8 : 24) - fxLive.length));
    for (let i = 0; i < m; i++) fxLive.push(t + 900);
    if (m) TT.sparkle(cx, cy, m);
  }
  function stop() {
    cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; clearInterval(coachT); holdN = 0;
    if (ro) { ro.disconnect(); ro = null; }
    TT.Act.unhint();
    if (cur && cur.end) cur.end(); cur = null;
  }
  // drag anything with a finger or mouse. Points are in area px; p.lift = how far above the finger a held thing floats on touch
  function draggable(el, area, h) {
    let pid = null, ar = null;
    const pt = e => ({ x: e.clientX - ar.left, y: e.clientY - ar.top, lift: TT.lift(e) });
    el.addEventListener('pointerdown', e => {
      if (pid !== null || !cur || (h.can && !h.can())) return;
      e.preventDefault(); e.stopPropagation(); Sfx.init();
      ar = area.getBoundingClientRect(); pid = e.pointerId; holdN++;
      try { el.setPointerCapture(pid); } catch (_) { }
      TT.Act.unhint();
      h.down(pt(e));
    });
    el.addEventListener('pointermove', e => { if (e.pointerId === pid) h.move(pt(e)); });
    const end = e => { if (e.pointerId !== pid) return; pid = null; holdN = Math.max(0, holdN - 1); h.up(pt(e), e.type === 'pointercancel'); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  /* her inside a game: idle bob, little hops and cheers, thought clouds from her head */
  function makeMe(parent, epar, cls, extra = '') {
    const el = document.createElement('div'); el.className = 'g-me ' + cls;
    el.innerHTML = '<div class="g-me-t"><div class="g-me-b"><div class="g-me-r"><svg viewBox="-10 -14 320 600"></svg></div></div></div>';
    parent.appendChild(el);
    const svg = el.querySelector('svg'), rx = el.querySelector('.g-me-r');
    let groups = {}, shown = null, base = 'happy', tFace = 0, rxCls = '', em = null, rxAt = 0;
    const me = {
      el, svg, tilt: el.querySelector('.g-me-t'),
      // each face is drawn once and then just shown or hidden (no re-render while playing)
      face(e) {
        e = e || 'smile'; if (shown === e) return;
        if (!groups[e]) { svg.insertAdjacentHTML('afterbegin', `<g>${TT.renderCharacter(S(), { expr: e === 'smile' ? null : e })}</g>`); groups[e] = svg.firstElementChild; }
        if (shown && groups[shown]) groups[shown].style.display = 'none';
        groups[e].style.display = ''; shown = e;
      },
      redraw() { const s = shown || base; svg.innerHTML = extra; groups = {}; shown = null; me.face(s); },
      setBase(e) { base = e; me.face(e); },
      react(kind = 'hop', e = 'happy', ms = 800) {
        if (now() - rxAt < 250 && kind === 'hop') return; rxAt = now();
        if (rxCls) rx.classList.remove(rxCls);
        void rx.offsetWidth; rxCls = 'rx-' + kind; rx.classList.add(rxCls);
        me.face(e); clearTimeout(tFace);
        tFace = setTimeout(() => { me.face(base); if (rxCls) { rx.classList.remove(rxCls); rxCls = ''; } }, ms);
      },
      head() {
        const m = svg.getScreenCTM(), pr = epar.getBoundingClientRect(); if (!m) return { x: 0, y: 0 };
        const p = svg.createSVGPoint(); p.x = 150; p.y = 70; const q = p.matrixTransform(m);
        return { x: q.x - pr.left, y: q.y - pr.top };
      },
      // a thought cloud (think) or a quick feeling bubble from the top of her head
      say(e, think = false, ms = 1800) {
        if (em && em.isConnected) em.remove();
        const h = me.head(); em = TT.emote(epar, e, h.x, h.y, { think, ms });
      },
      // a client point at her hands / tummy, for things flying to her
      hands() { const r = svg.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .58 }; },
    };
    me.redraw();
    return me;
  }

  /* ---------------- shared game frame ---------------- */
  function frame(g, cls) {
    pickr.classList.remove('show'); play.classList.add('show'); sec.classList.add('in-game');
    hudEl.querySelector('.g-ico').textContent = g.icon;
    lastBar = -1; setBar(1); timeEl.classList.remove('off');
    if (pickEm) { pickEm.remove(); pickEm = null; }
    play.innerHTML = `<div class="g-area ${cls}"></div>`;
    // every game (and every replay) fades in rather than cutting in
    play.classList.remove('g-in'); void play.offsetWidth; play.classList.add('g-in');
    return play.querySelector('.g-area');
  }
  function finish(g, score, line, better) {
    const me = cur && cur.me;
    stop();
    const prev = G()[g.id];
    const isBest = better(score, prev);
    if (isBest) { G()[g.id] = score; A.save(); }
    TT.buddyBump && TT.buddyBump('fun', 20);
    TT.Needs && TT.Needs.bump && TT.Needs.bump('fun', 15);
    const area = play.querySelector('.g-area'); if (!area) return;
    area.classList.add('ending');
    const ov = document.createElement('div'); ov.className = 'g-end';
    // replay (green circle) and other games (purple square): neither looks like the pink way back
    ov.innerHTML = `<div class="g-endbox"><div class="g-big">${isBest ? '🏆' : '🌟'}</div><div class="g-line">${line}</div><div class="g-btns"><button class="g-again" aria-label="Again">${TT.icon('replay')}</button><button class="g-other" aria-label="Games">${TT.icon('grid')}</button></div></div>`;
    area.appendChild(ov);
    // keep her in view, cheering: the box moves below her if she stands at the top, and she stands in front of the veil
    if (me) {
      const box = ov.firstElementChild, mr = me.svg.getBoundingClientRect(), ar = area.getBoundingClientRect();
      let br = box.getBoundingClientRect();
      const hit = () => !(mr.right + 24 < br.left || mr.left - 24 > br.right || mr.bottom < br.top || mr.top > br.bottom);
      if (hit() && mr.bottom < ar.top + ar.height * .45) { ov.style.paddingTop = (mr.bottom - ar.top + 8) + 'px'; br = box.getBoundingClientRect(); }
      if (!hit()) me.el.classList.add('up');
    }
    ov.querySelector('.g-again').addEventListener('click', () => { Sfx.pop(); start(g.id); });
    ov.querySelector('.g-other').addEventListener('click', () => { Sfx.pop(); showPicker(); });
    Sfx.sparkle(); const r = area.getBoundingClientRect();
    for (let i = 0; i < 4; i++) later(() => burst(r.left + Math.random() * r.width, r.top + Math.random() * r.height * .6, 10), i * 220);
    if (me) {
      me.setBase('love'); me.react('cheer', 'love', 1100);
      later(() => me.react('cheer', 'love', 1100), 1300);
      later(() => me.say(isBest ? '🏆🤩' : pick(['🥳', '👏😊', '🌟💖']), false, 2600), 300);
    }
  }
  function countdown(area, then) {
    const c = document.createElement('div'); c.className = 'g-count'; area.appendChild(c);
    ['3', '2', '1', '✨'].forEach((n, i) => later(() => { c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); Sfx.tone(i < 3 ? 660 : 990, .12, 'triangle', .08); }, i * 600));
    later(() => { c.remove(); then(); }, 2350);
  }
  function start(id) {
    stop(); const g = GAMES.find(x => x.id === id); cur = { g };
    setScore('');
    ({ bubbles, memory, stars, copy })[id](g);
  }
  function watchSize(area, fn) { ro = new ResizeObserver(() => fn()); ro.observe(area); fn(); }

  /* =====================================================================
     Bubble Sort: bubbles float up carrying little things; drag each one into its jar
     ===================================================================== */
  const BS_KINDS = [
    { e: '🐟', c: '#5fb8ff', h: '💙' },
    { e: '⭐', c: '#ffc93c', h: '💛' },
    { e: '🍓', c: '#ff6f8f', h: '❤️' },
    { e: '🦋', c: '#a77bff', h: '💜' },
  ];
  function jarSvg(c) {
    const d = sh(c, -.3);
    return `<svg viewBox="0 0 100 125">
      <ellipse cx="50" cy="121" rx="40" ry="5" fill="rgba(90,60,120,.15)"/>
      <path d="M24,24 h52 q16,8 16,32 v46 q0,18 -18,18 h-48 q-18,0 -18,-18 v-46 q0,-24 16,-32z" fill="rgba(255,255,255,.7)" stroke="${d}" stroke-width="3"/>
      <path d="M24,24 h52 q16,8 16,32 v46 q0,18 -18,18 h-48 q-18,0 -18,-18 v-46 q0,-24 16,-32z" fill="${c}" opacity=".18"/>
      <rect class="pb-lvl" x="11" y="64" width="78" height="53" rx="15" fill="${c}" opacity=".55" style="transform:scaleY(0)"/>
      <path d="M17,52 q2,-16 12,-22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>
      <path d="M15,62 v18" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
      <circle cx="50" cy="75" r="21" fill="#fff" stroke="${c}" stroke-width="3.5"/>
      <rect x="18" y="5" width="64" height="20" rx="8" fill="${c}" stroke="${d}" stroke-width="3"/>
      <path d="M26,11 h20" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>
    </svg>`;
  }
  function bubbles(g) {
    const area = frame(g, 'pb-area');
    const kinds = BS_KINDS;
    area.innerHTML = `<div class="pb-sky"></div><div class="pb-row"></div>`;
    const row = area.querySelector('.pb-row');
    const jars = kinds.map((k, i) => {
      const j = document.createElement('div'); j.className = 'pb-jar'; j.dataset.k = i;
      j.innerHTML = `<div class="pb-ji">${jarSvg(k.c)}<div class="pb-lab"><span>${k.e}</span></div></div>`;
      return { el: j, inner: j.firstElementChild, lvl: j.querySelector('.pb-lvl'), lab: j.querySelector('.pb-lab'), k: i, n: 0 };
    });
    jars.slice(0, 2).forEach(j => row.appendChild(j.el));
    const me = cur.me = makeMe(row, area, '');
    jars.slice(2).forEach(j => row.appendChild(j.el));

    const TOTAL = 45;
    let score = 0, left = TOTAL, list = [], last = 0, spawn = 0, running = false, jarCx = [];
    let W = 0, H = 0, bub = 70, jw = 70, jh = 88, rowTop = 0;
    watchSize(area, () => {
      W = area.clientWidth; H = area.clientHeight;
      jw = clamp(Math.min((W - 24) / 5.3, H * .2), 60, 140); jh = jw * 1.25;
      const mh = Math.min(jh * 2.2, H * .42);
      bub = clamp(Math.min(W * .19, H * .14), 62, 104);
      jars.forEach(j => { j.el.style.width = jw + 'px'; j.el.style.height = jh + 'px'; j.lab.style.fontSize = (jw * .3) + 'px'; });
      me.el.style.height = mh + 'px';
      row.style.height = mh + 'px';
      rowTop = H - 6 - jh;
      list.forEach(o => { o.x0 = clamp(o.x0, bub / 2, W - bub / 2); });
    });

    setScore('⭐ 0');
    function add(y) {
      const k = Math.floor(Math.random() * kinds.length), kd = kinds[k];
      const b = document.createElement('div'); b.className = 'pb-b';
      b.style.width = b.style.height = bub + 'px';
      b.innerHTML = `<div class="pb-bi" style="animation-delay:0s,${(-Math.random() * 1.7).toFixed(2)}s;font-size:${(bub * .46) | 0}px;background:radial-gradient(circle at 32% 28%, #fff 0 9%, rgba(255,255,255,.55) 15%, ${rgba(kd.c, .16)} 52%, ${rgba(kd.c, .42)} 100%);box-shadow:inset 0 0 0 3px ${rgba(kd.c, .75)}, inset -6px -8px 14px ${rgba(kd.c, .25)}"><span>${kd.e}</span></div>`;
      const o = { el: b, k, x0: rnd(bub * .6, W - bub * .6), y: y != null ? y : rowTop - bub * .55, ph: Math.random() * 6, v: 1, held: false, gone: false, x: 0 };
      // keep new bubbles apart a little
      for (let t = 0; t < 4 && list.some(q => Math.abs(q.x0 - o.x0) < bub && Math.abs(q.y - o.y) < bub * 1.2); t++) o.x0 = rnd(bub * .6, W - bub * .6);
      o.x = o.x0;
      place(o); area.appendChild(b); list.push(o);
      draggable(b, area, {
        can: () => running && !o.gone,
        down(p) { o.held = true; b.classList.add('held'); o.dx = o.x - p.x; o.dy = o.y - p.y; measureJars(); Sfx.tone(700, .06, 'sine', .08); grab(p); },
        move(p) { grab(p); hover(o); },
        up() { o.held = false; b.classList.remove('held'); if (hovJ) hovJ.el.classList.remove('hov'); hovJ = null; drop(o); },
      });
      function grab(p) {
        // the bubble sits just above the finger on touch, so she can see it
        o.x = clamp(p.x + o.dx, bub / 2, W - bub / 2); o.y = clamp(p.y + o.dy - p.lift, bub / 2, H - bub * .3);
        place(o);
      }
      return o;
    }
    const place = o => { o.el.style.transform = `translate3d(${(o.x - bub / 2).toFixed(1)}px,${(o.y - bub / 2).toFixed(1)}px,0)`; };
    // jar centres, measured once when a bubble is picked up (no layout reads while dragging)
    function measureJars() { const ar = area.getBoundingClientRect(); jarCx = jars.map(j => { const r = j.el.getBoundingClientRect(); return r.left - ar.left + r.width / 2; }); }
    function jarAt(x, y) {
      if (y < rowTop - bub * .9) return null;
      let best = null, bd = 1e9;
      jars.forEach((j, i) => { const d = Math.abs(jarCx[i] - x); if (d < jw * .5 + bub * .35 && d < bd) { bd = d; best = j; } });
      return best;
    }
    let hovJ = null;
    function hover(o) { const j = jarAt(o.x, o.y); if (j !== hovJ) { if (hovJ) hovJ.el.classList.remove('hov'); hovJ = j; if (j) j.el.classList.add('hov'); } }
    function drop(o) {
      if (!running) return;
      const j = jarAt(o.x, o.y);
      if (!j) { o.x0 = o.x - Math.sin(o.ph) * bub * .15; return; }
      if (j.k === o.k) {
        // in it goes: pop, sparkle, the little thing drops into its jar
        o.gone = true; o.el.classList.add('pop'); list = list.filter(q => q !== o);
        later(() => o.el.remove(), 300);
        score++; setScore('⭐ ' + score); acted();
        const jr = j.el.getBoundingClientRect(), ar = area.getBoundingClientRect();
        const f = document.createElement('div'); f.className = 'pb-in'; f.textContent = kinds[o.k].e;
        f.style.left = (jr.left - ar.left + jr.width / 2) + 'px'; f.style.top = (jr.top - ar.top + jr.height * .05) + 'px';
        f.style.fontSize = (jw * .34) + 'px'; f.style.setProperty('--dy', (jr.height * .45) + 'px');
        area.appendChild(f); later(() => f.remove(), 600);
        j.n++; j.lvl.style.transform = `scaleY(${Math.min(1, j.n / 8)})`;
        j.inner.classList.remove('yes', 'no'); void j.inner.offsetWidth; j.inner.classList.add('yes');
        Sfx.tone(520 + j.k * 130, .1, 'sine', .14, 0, 1.8); later(() => Sfx.tone(880 + j.k * 130, .12, 'triangle', .07), 90);
        burst(jr.left + jr.width / 2, jr.top + jr.height * .1, 7);
        if (score % 5 === 0) { me.react('cheer', 'love', 1000); me.say(pick(PRAISE)); Sfx.sparkle(); }
        else me.react('hop', 'happy', 600);
      } else {
        // not this jar: it wobbles "no", the bubble bounces up and floats on; a hint shows the right jar
        j.inner.classList.remove('yes', 'no'); void j.inner.offsetWidth; j.inner.classList.add('no');
        Sfx.tone(300, .12, 'triangle', .06, 0, .8);
        o.y = Math.min(o.y, rowTop - bub * .7); o.x0 = o.x - Math.sin(o.ph) * bub * .15; place(o);
        me.say(kinds[o.k].e + kinds[o.k].h, true, 1600);
        const right = jars[o.k];
        later(() => { if (!o.gone && o.el.isConnected && !o.held) hint(o.el, right.el); }, 500);
      }
    }
    function loop(t) {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      if (running) {
        left -= dt; spawn -= dt;
        const prog = 1 - left / TOTAL;
        const max = W > 700 ? 8 : 6;
        if (spawn <= 0 && list.length < max) { add(); spawn = 1.75 - .8 * prog; }
        const hinted = TT.Guide.cur && TT.Guide.cur.el;
        const sp = H * (.085 + .07 * prog);
        list.forEach(o => {
          if (o.held || o.gone) return;
          o.ph += dt * 1.3;
          const slow = o.el === hinted ? .2 : 1;
          o.y -= sp * slow * dt;
          o.x = o.x0 + Math.sin(o.ph) * bub * .15;
          place(o);
          if (o.y < bub * .45) { o.gone = true; o.el.classList.add('away'); later(() => o.el.remove(), 700); }
        });
        list = list.filter(o => !o.gone);
        setBar(left / TOTAL);
        if (left <= 0) { running = false; list.forEach(o => { if (!o.held) { o.gone = true; o.el.classList.add('away'); } }); return finish(g, score, `⭐ ${score}`, (a, b) => a > (b || 0)); }
      }
      raf = requestAnimationFrame(loop);
    }
    me.setBase('happy');
    countdown(area, () => {
      running = true; last = 0;
      // a first bubble right away, low and easy to reach
      const o1 = add(rowTop - bub * 1.4); spawn = 1.2;
      me.say(kinds[o1.k].e + '👉' + kinds[o1.k].h, true, 1600);
      raf = requestAnimationFrame(loop);
      coach(() => {
        const cands = list.filter(o => !o.held && !o.gone && o.y > H * .25 && o.y < rowTop - bub * .2);
        if (!cands.length) return;
        const o = cands.reduce((a, b) => (a.y > b.y ? a : b));
        hint(o.el, jars[o.k].el);
      }, 3200);
    });
  }

  /* =====================================================================
     Memory Match: drag a face-down card onto another one; both turn over
     ===================================================================== */
  function memory(g) {
    const area = frame(g, 'pm-area');
    timeEl.classList.add('off');
    const set = shuffle(['👗', '👠', '👑', '💄', '💅', '🎀', '👛', '🕶️', '🌸', '🦄']);
    const pairs = 6, icons = set.slice(0, pairs);
    const deck = shuffle(icons.concat(icons));
    const backArt = `<svg viewBox="-12 -12 24 24"><path d="${TT.HEART}" transform="scale(9)" fill="rgba(255,255,255,.55)"/><path d="${TT.STAR}" transform="translate(0 -1) scale(4)" fill="#fff"/></svg>`;
    area.innerHTML = `<div class="pm-lay"><div class="pm-grid">${deck.map((ic, i) => `<div class="pm-c" data-i="${i}"><div class="pm-k up"><div class="pm-in"><span class="pm-f back">${backArt}<i style="animation-delay:${(-Math.random() * 1.8).toFixed(2)}s">✦</i></span><span class="pm-f front">${ic}</span></div></div></div>`).join('')}</div><div class="pm-side"><div class="pm-got"></div></div></div>`;
    const side = area.querySelector('.pm-side'), got = area.querySelector('.pm-got');
    const me = cur.me = makeMe(side, area, '');
    const cards = [...area.querySelectorAll('.pm-c')].map((c, i) => ({ slot: c, k: c.firstElementChild, inn: c.querySelector('.pm-in'), ic: deck[i], i, up: true, done: false }));
    let tries = 0, found = 0, lock = true, hintPlays = 0;
    setScore('🃏 0');
    const down = () => cards.filter(c => !c.up && !c.done);
    const flip = (c, up) => { c.up = up; c.k.classList.toggle('up', up); };

    cards.forEach(c => {
      let rects = null, tgt = null, p0 = null;
      draggable(c.k, area, {
        can: () => !lock && !c.up && !c.done,
        down(p) {
          const ar = area.getBoundingClientRect();
          rects = cards.map(o => { const r = o.slot.getBoundingClientRect(); return { o, x: r.left - ar.left, y: r.top - ar.top, w: r.width, h: r.height }; });
          p0 = p; c.slot.classList.add('lift'); c.k.classList.remove('go'); c.k.classList.add('held');
          Sfx.tone(620, .06, 'triangle', .07); move(p);
        },
        move(p) {
          move(p);
          const q = { x: p.x, y: p.y - p.lift };
          const hit = rects.find(r => r.o !== c && !r.o.up && !r.o.done && q.x > r.x && q.x < r.x + r.w && q.y > r.y && q.y < r.y + r.h);
          const t = hit ? hit.o : null;
          if (t !== tgt) { if (tgt) tgt.k.classList.remove('tgt'); tgt = t; if (tgt) { tgt.k.classList.add('tgt'); Sfx.tone(900, .04, 'sine', .05); } }
        },
        up() {
          c.k.classList.remove('held'); c.k.classList.add('go'); c.k.style.transform = '';
          later(() => c.slot.classList.remove('lift'), 260);
          const t = tgt; if (tgt) { tgt.k.classList.remove('tgt'); tgt = null; }
          if (t) turn(c, t);
        },
      });
      function move(p) {
        const dx = p.x - p0.x, dy = p.y - p0.y - p.lift;
        c.k.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${clamp(dx * .02, -6, 6)}deg) scale(1.08)`;
      }
    });

    function turn(a, b) {
      lock = true; acted(); hintPlays = 0;
      tries++; setScore('🃏 ' + tries);
      b.inn.classList.remove('bump'); void b.inn.offsetWidth; b.inn.classList.add('bump');
      flip(a, true); flip(b, true);
      Sfx.tone(640, .08, 'triangle', .08); later(() => Sfx.tone(820, .08, 'triangle', .08), 120);
      if (a.ic === b.ic) {
        later(() => {
          [a, b].forEach(c => { c.inn.classList.remove('yay'); void c.inn.offsetWidth; c.inn.classList.add('yay'); });
          Sfx.sparkle(); const r = b.slot.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 8);
        }, 450);
        // both fly to her
        later(() => {
          const to = me.hands();
          [a, b].forEach((c, n) => {
            const r = c.slot.getBoundingClientRect();
            c.k.classList.remove('go'); c.k.classList.add('fly');
            c.k.style.transform = `translate3d(${to.x - (r.left + r.width / 2) + (n ? 14 : -14)}px,${to.y - (r.top + r.height / 2)}px,0) scale(.3) rotate(${n ? 20 : -20}deg)`;
          });
          Sfx.whoosh();
        }, 1000);
        later(() => {
          [a, b].forEach(c => { c.done = true; c.k.classList.add('done'); c.slot.classList.add('done'); });
          const s = document.createElement('span'); s.textContent = a.ic; got.appendChild(s);
          found++;
          const h = me.hands(); burst(h.x, h.y, 8);
          Sfx.tone(988, .12, 'sine', .1); later(() => Sfx.tone(1318, .16, 'sine', .09), 110);
          if (found < pairs) {
            me.react(found % 2 ? 'hop' : 'twirl', 'love', 900);
            if (found % 2 === 0) me.say(pick(PRAISE));
            lock = false;
          } else later(() => finish(g, tries, `🃏 ${tries}`, (x, y) => !y || x < y), 700);
        }, 1650);
      } else {
        later(() => {
          [a, b].forEach(c => { c.inn.classList.remove('no'); void c.inn.offsetWidth; c.inn.classList.add('no'); });
          Sfx.tone(330, .12, 'triangle', .06, 0, .85);
          if (tries % 3 === 0) me.say(pick(['🤔', '💪😊', '🙂']), true, 1400); else me.react('wobble', 'smile', 600);
        }, 900);
        later(() => { flip(a, false); flip(b, false); Sfx.tone(420, .06, 'triangle', .05); }, 1500);
        later(() => { lock = false; lastAct = now(); }, 1900);
      }
    }

    // peek: every card face up for 2 seconds, then they turn over one by one
    me.setBase('happy');
    later(() => me.say('👀', true, 1800), 250);
    later(() => {
      cards.forEach((c, n) => later(() => { flip(c, false); if (n % 3 === 0) Sfx.tone(560 + n * 30, .05, 'triangle', .05); }, n * 45));
      later(() => {
        lock = false;
        me.say('🃏👉🃏', true, 2000);
        coach(() => {
          if (lock) return;
          const d = down(); if (d.length < 2) return;
          const a = pick(d), mate = d.find(c => c !== a && c.ic === a.ic), other = pick(d.filter(c => c !== a));
          hintPlays++;
          // the first hints just show the move; if she keeps waiting, the hand shows a real pair
          hint(a.k, () => (hintPlays > 2 ? mate : other).k);
        }, 3500);
      }, cards.length * 45 + 400);
    }, 2000);
  }

  /* =====================================================================
     Star Catcher: drag her (and her basket) left and right to catch what falls
     ===================================================================== */
  function basketSvg() {
    const sk = S().skin || '#ffd9c2', sd = sh(sk, -.3), c = '#ffb0d4', d = sh(c, -.3);
    return `<g class="ps-basket">
      <path d="M62,300 Q150,214 238,300" fill="none" stroke="${d}" stroke-width="13" stroke-linecap="round"/>
      <path d="M62,300 Q150,214 238,300" fill="none" stroke="${c}" stroke-width="8" stroke-linecap="round"/>
      <path d="M50,318 H250 L232,400 Q228,414 214,414 H86 Q72,414 68,400 Z" fill="#f7c38a" stroke="${sh('#f7c38a', -.3)}" stroke-width="3" stroke-linejoin="round"/>
      <path d="M58,346 H242 M63,372 H237 M68,396 H232" stroke="${sh('#f7c38a', -.18)}" stroke-width="3"/>
      <path d="M95,318 L102,414 M125,318 L128,414 M150,318 V414 M175,318 L172,414 M205,318 L198,414" stroke="${sh('#f7c38a', -.12)}" stroke-width="2.5"/>
      <rect x="42" y="306" width="216" height="20" rx="10" fill="${c}" stroke="${d}" stroke-width="3"/>
      <path d="M58,312 H120" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>
      <circle cx="84" cy="320" r="13" fill="${sk}" stroke="${sd}" stroke-width="2.5"/>
      <circle cx="216" cy="320" r="13" fill="${sk}" stroke="${sd}" stroke-width="2.5"/>
    </g>`;
  }
  function stars(g) {
    const area = frame(g, 'ps-area');
    area.innerHTML = '<div class="ps-sky"></div><div class="ps-ground"></div>';
    for (let i = 0; i < 6; i++) {
      const t = document.createElement('i'); t.className = 'ps-tw'; t.textContent = '✦';
      t.style.left = (8 + i * 15 + Math.random() * 6) + '%'; t.style.top = (6 + Math.random() * 40) + '%';
      t.style.animationDelay = (-Math.random() * 2.4).toFixed(2) + 's'; area.appendChild(t);
    }
    const me = cur.me = makeMe(area, area, 'ps-me', basketSvg());
    const pile = document.createElement('div'); pile.className = 'ps-pile'; me.el.querySelector('.g-me-r').appendChild(pile);
    let W = 0, H = 0, mh = 0, mw = 0, isz = 44;
    let x = 0, tx = 0, score = 0, left = 40, items = [], last = 0, spawn = 0, running = false, dragging = false, tilt = 0;
    const TOTAL = 40;
    watchSize(area, () => {
      W = area.clientWidth; H = area.clientHeight;
      mh = H * .4; mw = mh * 320 / 600; isz = clamp(Math.min(W, H) * .085, 40, 60);
      pile.style.fontSize = (mh * .075) + 'px';
      if (!x) x = tx = W / 2;
      x = clamp(x, mw * .4, W - mw * .4); tx = clamp(tx, mw * .4, W - mw * .4); placeMe();
    });
    function placeMe() { me.el.style.transform = `translate3d(${(x - mw / 2).toFixed(1)}px,0,0)`; }
    setScore('⭐ 0');

    // a real drag: press on her (or her basket) and slide
    let off = 0;
    draggable(me.el, area, {
      down(p) { dragging = true; me.el.classList.add('held'); off = p.x - x; lastAct = now(); },
      move(p) { tx = clamp(p.x - off, mw * .4, W - mw * .4); lastAct = now(); },
      up() { dragging = false; me.el.classList.remove('held'); lastAct = now(); },
    });
    // tapping the sky does nothing by itself: she wiggles to show "move me"
    area.addEventListener('pointerdown', e => { if (!cur || e.target.closest('.ps-me, .g-end')) return; TT.Guide.wiggle(me.el); });

    const KINDS = [['⭐', 1, .58], ['💖', 2, .22], ['💎', 3, .14], ['🌈', 5, .06]];
    function add() {
      let r = Math.random(), k = KINDS[0]; for (const q of KINDS) { if (r < q[2]) { k = q; break; } r -= q[2]; }
      const el = document.createElement('div'); el.className = 'ps-i';
      el.innerHTML = `<span class="ps-ii" style="animation-delay:${(-Math.random() * 1.6).toFixed(2)}s;font-size:${isz | 0}px">${k[0]}</span>`;
      area.appendChild(el);
      const prog = 1 - left / TOTAL;
      items.push({ el, k, x: rnd(isz, W - isz), y: -isz, v: H * (.2 + Math.random() * .1 + prog * .2) });
    }
    const PILE = 6;
    function caught(it) {
      score += it.k[1]; setScore('⭐ ' + score);
      const s = document.createElement('span'); s.textContent = it.k[0]; pile.appendChild(s);
      if (pile.children.length > PILE) pile.firstElementChild.remove();
      Sfx.tone(700 + it.k[1] * 150, .1, 'sine', .12, 0, 1.6);
      const ar = area.getBoundingClientRect();
      burst(ar.left + it.x, ar.top + it.y, 4 + it.k[1] * 2);
      if (it.k[1] >= 3) { me.react('cheer', 'love', 900); me.say(it.k[0] + pick(PRAISE)); Sfx.sparkle(); }
      else if (Math.floor(score / 12) !== Math.floor((score - it.k[1]) / 12)) { me.react('cheer', 'happy', 900); me.say(pick(PRAISE)); }
      else me.react('hop', 'happy', 500);
    }
    function loop(t) {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      // she follows the finger smoothly and leans into the move
      const nx = x + (tx - x) * Math.min(1, dt * 16), vx = (nx - x) / Math.max(dt, .001); x = nx;
      tilt += (clamp(vx * .012, -9, 9) - tilt) * Math.min(1, dt * 10);
      placeMe(); me.tilt.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
      if (running) {
        left -= dt; spawn -= dt;
        const prog = 1 - left / TOTAL;
        if (spawn <= 0 && items.length < 9) { add(); spawn = Math.max(.42, .85 - prog * .45); }
        const bTop = H - H * .01 - mh + mh * (318 + 14) / 600, half = mw * 190 / 320 / 2 + isz * .3;
        items = items.filter(it => {
          it.y += it.v * dt;
          it.el.style.transform = `translate3d(${(it.x - isz / 2).toFixed(1)}px,${(it.y - isz / 2).toFixed(1)}px,0)`;
          if (it.y > bTop - isz * .3 && it.y < bTop + isz * .8 && Math.abs(it.x - x) < half) { it.el.remove(); caught(it); return false; }
          if (it.y > H + isz) { it.el.remove(); return false; }
          return true;
        });
        setBar(left / TOTAL);
        if (left <= 0) { running = false; items.forEach(it => it.el.remove()); items = []; return finish(g, score, `⭐ ${score}`, (a, b) => a > (b || 0)); }
      }
      raf = requestAnimationFrame(loop);
    }
    const ar2st = (ax, ay) => { const a = area.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: a.left - s.left + ax, y: a.top - s.top + ay }; };
    // the hint carries her towards the next falling thing (or across, if nothing is falling yet)
    const hintTo = () => {
      const next = items.filter(it => it.y < H * .7).sort((a, b) => b.y - a.y)[0];
      let gx = next ? next.x : (x < W / 2 ? W * .78 : W * .22);
      if (Math.abs(gx - x) < mw * .6) gx = x < W / 2 ? Math.min(W - mw * .5, x + W * .35) : Math.max(mw * .5, x - W * .35);
      return ar2st(gx, H - mh * .45);
    };
    raf = requestAnimationFrame(loop);
    me.setBase('happy');
    later(() => hint(me.el, hintTo), 300);
    countdown(area, () => {
      running = true; spawn = .2; me.say('⭐👐', true, 1600);
      coach(() => { hint(me.el, hintTo); if (Math.random() < .4) me.say('⭐👐', true, 1400); }, 4000);
    });
    cur.end = () => { items.forEach(it => it.el.remove()); items = []; };
  }

  /* =====================================================================
     Copy Me: watch the bars light up, then tap them in the same order with the magic mallet
     ===================================================================== */
  const MALLET = `<svg viewBox="0 0 60 160">
    <rect x="25" y="40" width="10" height="114" rx="5" fill="#ffd9a0" stroke="${sh('#ffd9a0', -.3)}" stroke-width="2.5"/>
    <path d="M27,60 h6 M27,80 h6 M27,100 h6" stroke="#ff8fc8" stroke-width="3" stroke-linecap="round"/>
    <circle cx="30" cy="27" r="23" fill="#ff6fb5" stroke="${sh('#ff6fb5', -.3)}" stroke-width="3"/>
    <ellipse cx="22" cy="18" rx="8" ry="5.5" fill="#fff" opacity=".7" transform="rotate(-30 22 18)"/>
    <path class="px-star" d="${TT.STAR}" transform="translate(35 31) scale(8)" fill="#fff6a8"/>
  </svg>`;
  function copy(g) {
    const area = frame(g, 'px-area');
    const PADS = [['💖', '#ff6fb5', 523], ['⭐', '#ffc93c', 659], ['🦋', '#5fb8ff', 784], ['🍀', '#5fd39a', 1047]];
    const ROUNDS = 6;
    area.innerHTML = `<div class="px-bg"></div>${['♪', '♫', '♪'].map((n, i) => `<i class="px-note" style="left:${[8, 88, 70][i]}%;top:${[80, 14, 86][i]}%;animation-delay:${-i * 1.3}s">${n}</i>`).join('')}
      <div class="px-x">${PADS.map((p, i) => `<div class="px-k" data-p="${i}" style="height:${100 - i * 9}%;--c:${p[1]};--l:${sh(p[1], .35)};--d:${sh(p[1], -.3)}"><div class="px-ki"><div class="px-glow"></div><div class="px-bar"><span style="animation-delay:${-i * .4}s">${p[0]}</span></div></div></div>`).join('')}</div>
      <div class="px-rest"></div>`;
    const keys = [...area.querySelectorAll('.px-k')].map(el => ({ el, inn: el.firstElementChild }));
    const xylo = area.querySelector('.px-x'), rest = area.querySelector('.px-rest');
    const me = cur.me = makeMe(area, area, 'px-me');
    const mal = document.createElement('div'); mal.className = 'px-m off home';
    mal.innerHTML = `<div class="px-mi">${MALLET}</div>`; area.appendChild(mal);
    const malIn = mal.firstElementChild;
    let mw = 56, mh = 150, mx = 0, my = 0, atHome = true;
    const placeM = () => { mal.style.transform = `translate3d(${mx.toFixed(1)}px,${my.toFixed(1)}px,0)`; };
    function goHome() {
      const ar = area.getBoundingClientRect(), r = rest.getBoundingClientRect();
      mx = r.left - ar.left + r.width / 2 - mw / 2; my = r.top - ar.top + r.height / 2 - mh * .92; atHome = true;
      mal.classList.add('home'); placeM(); later(() => mal.classList.remove('home'), 320);
    }
    watchSize(area, () => {
      const H = area.clientHeight, W = area.clientWidth;
      mh = clamp(Math.min(H * .22, W * .4), 120, 180); mw = mh * 60 / 160;
      mal.style.width = mw + 'px'; mal.style.height = mh + 'px';
      if (atHome) goHome();
    });
    const head = () => ({ x: mx + mw / 2, y: my + mh * 27 / 160 });

    let seq = [], pos = 0, input = false, miss = 0, perfect = 0, round = 0;
    setScore('⭐ 0'); setBar(0);
    const ring = (i, quiet) => {
      const k = keys[i].inn; k.classList.remove('lit', 'no'); void k.offsetWidth; k.classList.add('lit');
      Sfx.tone(PADS[i][2], quiet ? .25 : .34, 'triangle', .14);
    };
    function keyAt(p) {
      const ar = area.getBoundingClientRect();
      return keys.findIndex(k => { const r = k.el.getBoundingClientRect(); return p.x > r.left - ar.left - 6 && p.x < r.right - ar.left + 6 && p.y > r.top - ar.top - 10 && p.y < r.bottom - ar.top + 10; });
    }
    function watch(again) {
      input = false; pos = 0;
      mal.classList.add('off'); mal.classList.remove('glow'); goHome();
      keys.forEach(k => k.el.classList.remove('want'));
      me.say(again ? '👀👂' : '👀🎶', true, 1500);
      const gap = Math.max(420, 720 - seq.length * 30) + (again ? 120 : 0);
      seq.forEach((s, i) => later(() => { ring(s); me.react('hop', 'happy', 380); }, 900 + i * gap));
      later(() => {
        input = true; mal.classList.remove('off'); mal.classList.add('glow'); lastAct = now();
        me.say('🪄🎶', true, 1400);
        if (round === 1 && !again) hint(mal, keys[seq[0]].el);
      }, 900 + seq.length * gap);
    }
    function nextRound() {
      round++; miss = 0;
      let n; do { n = Math.floor(Math.random() * 4); } while (seq.length >= 2 && n === seq[seq.length - 1] && n === seq[seq.length - 2]);
      seq.push(n); setBar((round - 1) / ROUNDS);
      watch(false);
    }
    let hov = -1;
    draggable(mal, area, {
      can: () => input,
      down(p) {
        mal.classList.remove('home', 'glow'); mal.classList.add('held'); atHome = false;
        mx = p.x - mw / 2; my = p.y - p.lift - mh * .78; placeM(); Sfx.tone(760, .05, 'triangle', .06);
      },
      move(p) {
        mx = p.x - mw / 2; my = p.y - p.lift - mh * .78; placeM();
        const k = keyAt(head()); if (k !== hov) { if (hov >= 0) keys[hov].el.classList.remove('hov'); hov = k; if (k >= 0) keys[k].el.classList.add('hov'); }
      },
      up() {
        mal.classList.remove('held'); if (hov >= 0) keys[hov].el.classList.remove('hov'); hov = -1;
        const k = keyAt(head());
        if (k < 0 || !input) { goHome(); if (input) mal.classList.add('glow'); return; }
        // tap! the mallet swings and stays resting on that bar
        malIn.classList.remove('hit'); void malIn.offsetWidth; malIn.classList.add('hit');
        strike(k);
      },
    });
    function strike(i) {
      acted(); keys.forEach(k => k.el.classList.remove('want'));
      if (i === seq[pos]) {
        ring(i); me.react('hop', 'happy', 400);
        const r = keys[i].el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * .3, 4);
        pos++;
        if (pos === seq.length) {
          input = false; mal.classList.remove('glow');
          if (!miss) { perfect++; setScore('⭐ ' + perfect); }
          setBar(round / ROUNDS);
          later(() => { Sfx.sparkle(); me.react('cheer', 'love', 1000); me.say(miss ? pick(['😊👏', '🎶😊']) : pick(PRAISE)); const h = me.hands(); burst(h.x, h.y - 40, 8); }, 350);
          if (round >= ROUNDS) later(() => finish(g, perfect, `⭐ ${perfect}`, (a, b) => a > (b || 0)), 1500);
          else later(nextRound, 1700);
        } else mal.classList.add('glow');
      } else {
        // a different bar: a soft boing, then the tune plays again, slowly
        input = false; miss++; mal.classList.remove('glow');
        const k = keys[i].inn; k.classList.remove('lit', 'no'); void k.offsetWidth; k.classList.add('no');
        Sfx.tone(PADS[i][2] * .5, .25, 'triangle', .07, 0, .8);
        me.react('wobble', 'surprised', 700); me.say('🤔', true, 1200);
        later(() => {
          watch(true);
          // after two tries, she shows exactly which bar comes next
          if (miss >= 2) later(() => { if (input) { keys[seq[0]].el.classList.add('want'); hint(mal, keys[seq[0]].el); } }, 900 + seq.length * 820 + 200);
        }, 1100);
      }
    }
    // when she waits: first show the mallet going to the xylophone; after mistakes, to the right bar
    coach(() => {
      if (!input) return;
      const exact = miss >= 2;
      if (exact) keys[seq[pos]].el.classList.add('want');
      hint(mal, exact ? keys[seq[pos]].el : xylo);
      if (Math.random() < .5) me.say('🪄🎶', true, 1400);
    }, 4500);
    me.setBase('happy');
    later(nextRound, 700);
  }

  A.SCENES.games = {
    // when the child is idle on the game picker: a hand taps one of the game cards
    idleHint() {
      const vis = [...document.querySelectorAll('#s-games .g-card')].filter(b => TT.Guide.usable(b));
      return vis.length ? { el: vis[Math.floor(Math.random() * vis.length)] } : null;
    },
    // Copy Me now scores up to 6 stars: cap older saved bests so they can still be beaten
    enter() { if ((G().copy || 0) > 6) { G().copy = 6; A.save(); } showPicker(); later(() => pickSay('🎮😊'), 400); },
    leave() { stop(); if (pickEm) pickEm.remove(); TT.Voice && TT.Voice.stop && TT.Voice.stop(); },
    render() { face(play.classList.contains('show') ? null : 'happy'); if (cur && cur.me) cur.me.redraw(); },
  };
})(window.TT);
