/* Twirl Town - bedtime: pyjamas, into bed, tuck in, teddy, a picture story, lights out, sleep till morning. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { shade, HEART, STAR } = TT;
  const O = c => shade(c, -0.3);

  /* ---------- tiny svg helpers (own stroke widths) ---------- */
  const sv = (x) => x ? ' ' + x : '';
  const p = (d, f, s = 'none', w = 3, x = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${sv(x)}/>`;
  const po = (d, f, w = 3, x = '') => p(d, f, O(f), w, x);
  const c = (cx, cy, r, f, s = 'none', w = 3, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"${sv(x)}/>`;
  const co = (cx, cy, r, f, w = 3, x = '') => c(cx, cy, r, f, O(f), w, x);
  const e = (cx, cy, rx, ry, f, s = 'none', w = 3, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s}" stroke-width="${w}"${sv(x)}/>`;
  const eo = (cx, cy, rx, ry, f, w = 3, x = '') => e(cx, cy, rx, ry, f, O(f), w, x);
  const r = (x, y, w, h, rx, f, s = 'none', sw = 3, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}"${sv(x2)}/>`;
  const ro = (x, y, w, h, rx, f, sw = 3, x2 = '') => r(x, y, w, h, rx, f, O(f), sw, x2);
  const ln = (d, s, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${sv(x)}/>`;
  const sh = (d, x, y, k, f, s = 'none', w = 0, x2 = '') => `<path d="${d}" transform="translate(${x} ${y}) scale(${k})" fill="${f}" stroke="${s}" stroke-width="${w / k}" stroke-linejoin="round"${sv(x2)}/>`;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(lerp(v, rgb(b)[i], clamp(t, 0, 1))).toString(16).padStart(2, '0')).join('');
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- the room's layout (core box 720 x 1010, the view grows around it) ---------- */
  const CW = 720, CH = 1010, FL = 640;
  const WX = 315, WY = 140, WW = 220, WH = 250;           // window
  const HEADX = 425, HEADY = 640, LK = .9, SQ = .5;       // her head on the pillow
  const NECKY = HEADY + (215 - 138) * LK;
  const FOLD = 800, TUCK = 708;                            // blanket top edge: folded down / tucked to her chin
  const GX = 598, GY = 992, GK = .95;                      // where she stands
  const TED = { x: 96, y: 905, k: .95 };                   // teddy on the floor
  const PJ = { x: 318, y: 762 };                           // pyjamas folded on the bed
  const SKY = { sunset: ['#8f7ad8', '#ffb38a'], night: ['#121845', '#35307e'], dawn: ['#9bb4f0', '#ffd0a8'], day: ['#7cc8ff', '#e3f4ff'] };
  const WANT = { pj: '👚', bed: '🛏️', tuck: '🥶', teddy: '🧸', story: '📖', lamp: '💡', alarm: '⏰' };
  const STEP = { pj: 0, change: 0, bed: 1, hop: 1, tuck: 1, teddy: 2, story: 3, reading: 3, lamp: 4 };

  const act = TT.Act.scene('sleep', { back: 'house', steps: ['👚', '🛏️', '🧸', '📖', '💡'] });
  const stage = act.stage;

  TT.css(`
.sleep .stage { background: #3a2f63; }
.sleep .bd-svg { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; z-index: 1; }
.sleep [data-hit] { cursor: pointer; }
.sleep .bd-spin, .sleep .bd-breath, .sleep .bd-act, .sleep .bl-act, .sleep .wg, .sleep .bd-tw, .sleep .bd-arrow { transform-box: fill-box; transform-origin: 50% 100%; }
.sleep .bd-breath { animation: bdBreath 3.4s ease-in-out infinite; }
@keyframes bdBreath { 50% { transform: scale(1.012, 1.02); } }
.sleep .bd-spin.twirl { animation: bdTwirl .9s ease-in-out; transform-origin: 50% 50%; }
@keyframes bdTwirl { 25% { transform: scaleX(0) translateY(-14px); } 50% { transform: scaleX(-1) translateY(-22px); } 75% { transform: scaleX(0) translateY(-14px); } }
.sleep .bd-act.giggle, .sleep .bl-act.giggle { animation: bdGig .26s ease-in-out 4; }
@keyframes bdGig { 25% { transform: rotate(-3deg); } 75% { transform: rotate(3deg); } }
.sleep .bd-act.jump { animation: bdJump .5s ease; }
@keyframes bdJump { 40% { transform: translateY(-34px) scale(.98, 1.04); } 70% { transform: translateY(0) scale(1.04, .96); } }
.sleep .bd-act.stretch { animation: bdStretch 1.1s ease-in-out; }
@keyframes bdStretch { 40%, 60% { transform: scale(.97, 1.06); } }
.sleep .bl-act { transform-origin: 50% 0; }
.sleep .bl-act.boing { animation: bdBoing .7s ease; }
@keyframes bdBoing { 20% { transform: translateY(-30px); } 45% { transform: translateY(6px) scale(1.03, .96); } 70% { transform: translateY(-6px); } }
.sleep .bl-act.stir { animation: bdStir .9s ease-in-out; transform-origin: 50% 30%; }
@keyframes bdStir { 25% { transform: rotate(-4deg); } 60% { transform: rotate(3deg) translateY(-4px); } }
.sleep .bl-act.stretch { animation: bdLStretch 1.3s ease-in-out; }
@keyframes bdLStretch { 35%, 65% { transform: translateY(-16px) scale(1.04); } }
.sleep .bd-bedbounce { animation: bdBed .6s ease; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes bdBed { 30% { transform: scale(1.02, .96); } 60% { transform: scale(.99, 1.02); } }
.sleep .wg { transform-origin: 50% 90%; }
.sleep .wg.wig { animation: bdWig .5s ease; }
@keyframes bdWig { 25% { transform: rotate(-8deg) scale(1.08); } 60% { transform: rotate(6deg) scale(1.04); } }
.sleep .wg.glow { animation: bdGlowA 1.1s ease-in-out infinite; }
@keyframes bdGlowA { 50% { transform: scale(1.1) translateY(-6px); } }
.sleep .wg.ring { animation: bdRing .11s linear infinite alternate; transform-origin: 50% 100%; }
@keyframes bdRing { from { transform: rotate(-9deg) translateY(-3px); } to { transform: rotate(9deg); } }
.sleep .bd-tw { transform-origin: 50% 50%; animation: bdTw 2.4s ease-in-out infinite; }
@keyframes bdTw { 50% { opacity: .2; transform: scale(.55); } }
.sleep .bd-arrow { animation: bdArrow 1s ease-in-out infinite; pointer-events: none; }
@keyframes bdArrow { 50% { transform: translateY(-26px); } }
.sleep .bd-bulb { animation: bdTw 3s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 50%; }
.sleep .wg:not(.glow):not(.wig):not(.ring) { animation: bdIdle 3s ease-in-out infinite; }
#bdTeddy .wg:not(.glow):not(.wig):not(.ring) { animation-name: bdSway; animation-duration: 2.6s; }
#bdClock .wg:not(.glow):not(.wig):not(.ring) { animation-name: bdTick; animation-duration: 2s; transform-origin: 50% 100%; }
#bdLamp .wg:not(.glow):not(.wig):not(.ring) { animation-duration: 4.2s; }
@keyframes bdIdle { 50% { transform: translateY(-5px); } }
@keyframes bdSway { 0%, 100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
@keyframes bdTick { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
.sleep .bd-later { opacity: .5; }
/* nothing pops: things fade between states */
.sleep #bdTeddy, .sleep #bdBook, .sleep #bdChain, .sleep #bdClock, .sleep #bdPj, .sleep #bdLie, .sleep #bdBedTeddy { transition: opacity .4s ease; }
.sleep #bdLieGhost, .sleep #bdBlanketGhost { transition: opacity .5s ease; pointer-events: none; }
.sleep .bd-lon { transition: opacity .45s ease; }
.sleep #bdLampGlow { transition: opacity .6s ease; }
.sleep .bd-sway { transform-box: view-box; transform-origin: 104px 552px; animation: bdChain 2.4s ease-in-out infinite; }
.sleep .bd-chain.pull .bd-sway { animation: none; }
@keyframes bdChain { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
.sleep .bd-chain.glow .bd-bead { transform-box: fill-box; transform-origin: 50% 50%; animation: bdBead .9s ease-in-out infinite; }
@keyframes bdBead { 50% { transform: scale(1.45); } }
.sleep .bd-corner { position: absolute; right: 0; bottom: 0; width: 24%; max-width: 130px; min-width: 70px; aspect-ratio: 1; pointer-events: none; z-index: 2; }
.sleep .bd-corner i { position: absolute; inset: 0; border-radius: 0 0 12px 0; background: linear-gradient(135deg, transparent 0 50%, #d9c6e8 50%, #fffaf0 78%); box-shadow: -4px -4px 10px rgba(60, 30, 90, .18); transform-origin: 100% 100%; animation: bdCurl 1.3s ease-in-out infinite; }
.sleep .bd-corner b { position: absolute; left: 34%; top: 40%; width: 26%; height: 26%; border-radius: 50%; background: #ffe066; box-shadow: 0 0 0 5px rgba(255, 224, 102, .45); animation: bdBead 1s ease-in-out infinite; }
@keyframes bdCurl { 50% { transform: scale(1.22); } }
.lowfx .sleep .wg:not(.glow):not(.wig):not(.ring), .lowfx .sleep .bd-sway { animation: none; }
.sleep .bd-book { position: absolute; z-index: 15; border-radius: 22px; background: linear-gradient(#b48cff, #8b5cf6); box-shadow: 0 16px 34px rgba(30, 10, 70, .5), inset 0 0 0 4px rgba(255, 255, 255, .25); padding: 14px 14px 34px; transform-origin: 0 0; transition: transform .5s cubic-bezier(.3, 1.2, .5, 1), opacity .35s; touch-action: none; cursor: pointer; }
.sleep .bd-spread { position: relative; width: 100%; height: 100%; border-radius: 12px; background: #fffaf0; perspective: 1600px; box-shadow: inset 0 0 0 3px #f1e3d0; }
.sleep .bd-pic { position: absolute; inset: 4.5%; border-radius: 14px; overflow: hidden; transition: opacity .2s; }
.sleep .bd-pic span { position: absolute; transform: translate(-50%, -50%); line-height: 1; pointer-events: none; }
.sleep .bd-spine { position: absolute; left: 50%; top: 0; bottom: 0; width: 9%; transform: translateX(-50%); background: linear-gradient(90deg, rgba(60, 30, 90, 0), rgba(60, 30, 90, .28), rgba(60, 30, 90, 0)); pointer-events: none; }
.sleep .bd-leaf { position: absolute; top: 0; bottom: 0; left: 50%; right: 0; background: linear-gradient(90deg, #e9dcc6, #fffaf0 35%); border-radius: 0 12px 12px 0; transform-origin: 0 50%; display: none; box-shadow: -4px 0 12px rgba(60, 30, 90, .2); }
.sleep .bd-leaf.fw { display: block; }
.sleep .bd-leaf.bw { display: block; left: 0; right: 50%; border-radius: 12px 0 0 12px; transform-origin: 100% 50%; background: linear-gradient(270deg, #e9dcc6, #fffaf0 35%); }
.sleep .bd-leaf.ease { transition: transform .3s ease-in-out; }
.sleep .bd-dots { position: absolute; left: 0; right: 0; bottom: 10px; display: flex; justify-content: center; gap: 9px; pointer-events: none; }
.sleep .bd-dots i { width: 13px; height: 13px; border-radius: 50%; background: rgba(255, 255, 255, .4); }
.sleep .bd-dots i.on { background: #fff; transform: scale(1.25); }
.sleep .bd-pic .tw { animation: bdTwH 1.8s ease-in-out infinite; }
@keyframes bdTwH { 50% { opacity: .35; transform: translate(-50%, -50%) scale(.7); } }
.sleep .bd-pic .bob { animation: bdBobH 1.4s ease-in-out infinite; }
.sleep .bd-pic .bob2 { animation: bdBobH 1.6s ease-in-out .3s infinite; }
@keyframes bdBobH { 50% { transform: translate(-50%, -62%); } }
.sleep .bd-pic .wave { animation: bdWaveH .6s ease-in-out infinite alternate; }
@keyframes bdWaveH { to { transform: translate(-50%, -50%) rotate(25deg); } }
.sleep .bd-pic .pulse { animation: bdPulseH .9s ease-in-out infinite; }
@keyframes bdPulseH { 50% { transform: translate(-50%, -50%) scale(1.25); } }
.sleep .bd-pic .shoot { animation: bdShootH 2.2s ease-in infinite; }
@keyframes bdShootH { 0% { transform: translate(40%, -120%); opacity: 0; } 20% { opacity: 1; } 70%, 100% { transform: translate(-160%, 60%); opacity: 0; } }
.sleep .bd-pic .zz { animation: bdZzH 2s ease-out infinite; }
@keyframes bdZzH { from { transform: translate(-50%, -20%) scale(.6); opacity: 0; } 30% { opacity: 1; } to { transform: translate(0, -110%) scale(1.2); opacity: 0; } }
.sleep .bd-pic .spin { animation: bdSpinH 3s linear infinite; }
@keyframes bdSpinH { to { transform: translate(-50%, -50%) rotate(360deg); } }
.sleep .emote.bd-dream span { font-size: clamp(34px, 8vmin, 54px); min-width: 1.6em; text-align: center; }
@media (max-width: 480px) { .sleep .steps { gap: 5px; margin-left: 2px; } .sleep .steps i { width: 40px; height: 40px; font-size: 21px; } .sleep .steps i.done::after { margin: 22px 0 0 22px; } }
`);

  stage.innerHTML = `<svg class="bd-svg" viewBox="0 0 ${CW} ${CH}" preserveAspectRatio="xMidYMid meet"></svg>`;
  const svg = stage.querySelector('.bd-svg');

  /* ================= art ================= */
  function teddyArt(k = 1, hug = false) {
    const f = '#d9a066', m = '#f6d9b4', d = O(f);
    let s = `<g transform="scale(${k})">`;
    s += co(-27, -62, 14, f, 3) + co(27, -62, 14, f, 3) + c(-27, -62, 7, '#f2b9a0') + c(27, -62, 7, '#f2b9a0');
    s += eo(-22, 44, 16, 13, f, 3) + eo(22, 44, 16, 13, f, 3) + e(-22, 46, 8, 6, m) + e(22, 46, 8, 6, m);
    s += eo(0, 10, 34, 38, f, 3) + e(0, 16, 20, 22, m);
    s += hug ? '' : eo(-34, 2, 11, 20, f, 3, 'transform="rotate(20 -34 2)"') + eo(34, 2, 11, 20, f, 3, 'transform="rotate(-20 34 2)"');
    s += co(0, -38, 31, f, 3) + eo(0, -27, 14, 10, m, 2) + e(0, -31, 5.5, 3.8, '#5a3a2a');
    s += c(-12, -44, 4.2, '#2b2330') + c(12, -44, 4.2, '#2b2330') + c(-13, -45.5, 1.4, '#fff') + c(11, -45.5, 1.4, '#fff');
    s += ln('M-5,-24 Q0,-20 5,-24', '#5a3a2a', 2.2) + e(-21, -32, 5, 3, '#ff9fb8', 'none', 0, 'opacity=".55"') + e(21, -32, 5, 3, '#ff9fb8', 'none', 0, 'opacity=".55"');
    s += TT.H.bow(0, -6, .62, '#ff6fb5', '#c2407e');
    return s + `</g>`;
  }
  function pjFolded() {
    const f = TT.paint('#c9b3ff', '#fff6b0', 'stars', 18), o = '#8f74c8', pk = '#ff9fd0';
    return r(-62, 4, 124, 30, 10, f, o, 3) + r(-62, 22, 124, 10, 5, pk, O(pk), 2.4) +
      p('M-66,-30 Q-66,-38 -56,-38 L56,-38 Q66,-38 66,-30 L66,8 Q66,14 58,14 L-58,14 Q-66,14 -66,8Z', f, o, 3) +
      p('M0,-38 L-18,-38 L-8,-20Z M0,-38 L18,-38 L8,-20Z', pk, O(pk), 2.4) + c(0, -16, 3.6, pk) + c(0, -2, 3.6, pk) +
      ln('M-66,-18 Q-50,-12 -40,-20 M66,-18 Q50,-12 40,-20', o, 2.4);
  }
  // pyjamas drawn over her body in the character's own 300x600 space
  function pjOverlay() {
    const f = TT.paint('#c9b3ff', '#fff6b0', 'stars', 22), o = '#8f74c8', pk = '#ff9fd0', pd = O(pk);
    const leg = 'M110,336 L151,340 L149,440 L148,530 L120,530 L117,440 Z';
    let s = TT.H.SYM(p(leg, f, o, 3) + r(118, 518, 32, 14, 6, pk, pd, 2.4));
    s += p('M106,228 Q150,212 194,228 L189,300 L196,354 Q150,364 104,354 L111,300 Z', f, o, 3);
    s += p('M104,346 Q150,356 196,346 L196,356 Q150,366 104,356Z', pk, pd, 2.2);
    s += TT.H.SYM(p('M150,224 L132,214 Q124,232 140,242 Z', pk, pd, 2.4));
    s += c(150, 258, 4.2, pk, pd, 1.6) + c(150, 284, 4.2, pk, pd, 1.6) + c(150, 310, 4.2, pk, pd, 1.6);
    s += sh(HEART, 174, 266, 11, pk, pd, 1.6);
    const arm = 'M116,232 Q100,288 93,322';
    s += TT.H.SYM(ln(arm, o, 30) + ln(arm, f, 25) + e(93, 324, 13.5, 6.5, pk, pd, 2.2, 'transform="rotate(10 93 324)"'));
    return s;
  }
  function lampArt() { return `<g class="wg"><g>${lampLayer(false)}</g><g class="bd-lon">${lampLayer(true)}</g><rect x="0" y="440" width="150" height="220" fill="transparent"/></g>`; }
  function lampLayer(on) {
    const sc = on ? '#ffe7a3' : '#c7b4dc', so = on ? '#e0a94a' : '#9a86b6';
    let s = '';
    s += eo(70, 646, 38, 9, '#c9a7ff', 3) + r(64, 548, 12, 98, 6, '#fff4fa', '#d8c0d8', 2.4);
    if (on) s += c(70, 548, 26, '#fff6c8', 'none', 0, 'opacity=".9"');
    s += p('M34,468 Q70,458 106,468 L130,552 Q70,566 10,552 Z', sc, so, 3);
    s += ln('M22,540 Q70,550 118,540', on ? '#ffcf6a' : '#b39fcc', 3) + ln('M40,476 Q70,469 100,476', '#ffffff', 3, 'opacity=".55"');
    s += sh(STAR, 70, 512, 11, on ? '#ffffff' : '#e5dcf0', 'none', 0, 'opacity=".8"');
    return s;
  }
  function clockArt() {
    let s = `<g class="wg">`;
    s += ln('M76,400 L64,416 M134,400 L146,416', '#c2407e', 6);
    s += co(76, 318, 15, '#ffcf4a', 3) + co(134, 318, 15, '#ffcf4a', 3) + ln('M105,318 L105,326', '#c99a1e', 4) + c(105, 316, 5, '#ffcf4a', '#c99a1e', 2);
    s += co(105, 366, 42, '#ff8fc7', 3) + c(105, 366, 32, '#ffffff', '#e8cde0', 2.4);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; s += c((105 + Math.sin(a) * 26).toFixed(1), (366 - Math.cos(a) * 26).toFixed(1), i % 3 ? 1.6 : 3, '#c2a0c8'); }
    s += ln('M105,366 L105,346', '#5a3d6e', 4) + ln('M105,366 L119,374', '#5a3d6e', 3.4) + c(105, 366, 4, '#ff6fb5');
    return s + `<rect x="40" y="295" width="130" height="130" fill="transparent"/></g>`;
  }
  function bookArt() {
    const f = '#9b6bff';
    let s = `<g class="wg">`;
    s += ro(130, 574, 62, 76, 8, f, 3) + r(130, 574, 12, 76, 6, shade(f, -0.15)) + r(184, 578, 6, 68, 3, '#fffaf0');
    s += p('M171,592 A13,13 0 1 0 171,616 A10,10 0 1 1 171,592Z', '#ffe066', '#d4a017', 2) + sh(STAR, 156, 626, 6, '#fff6b0') + sh(STAR, 174, 632, 4, '#ffffff');
    return s + `<rect x="104" y="540" width="106" height="122" fill="transparent"/></g>`;
  }
  // the lamp's pull chain, its bead at y
  const BEAD = 598, PULL = 668;
  function chainArt(y) {
    return `<g class="bd-sway">${ln(`M104,552 L104,${(y - 8).toFixed(1)}`, '#b391b3', 2.6)}<g class="bd-bead">${c(104, y.toFixed(1), 9, '#ffcf4a', '#c99a1e', 2.4)}${c(101, (y - 3).toFixed(1), 2.6, '#fff6c8')}</g>` +
      `<rect x="44" y="${(y - 50).toFixed(1)}" width="120" height="130" fill="transparent"/></g>`;
  }
  function nightlightArt() {
    return r(676, 586, 28, 38, 8, '#ffffff', '#d8c0d8', 2.4) + p('M697,592 A13,13 0 1 0 697,618 A10,10 0 1 1 697,592Z', '#ffe9a0', '#e0b84a', 2);
  }

  function bedArt() {
    const hb = '#ff9fd0', post = '#fff4fa';
    let s = `<g class="bd-bedg">`;
    // headboard & posts
    s += po('M207,664 L207,500 Q207,442 265,442 L585,442 Q643,442 643,500 L643,664 Z', hb, 3);
    s += p('M232,664 L232,510 Q232,470 272,470 L578,470 Q618,470 618,510 L618,664 Z', shade(hb, .3), 'none');
    s += sh(HEART, 425, 508, 30, '#ffffff', shade(hb, -0.2), 2) + sh(STAR, 300, 500, 9, '#ffe066') + sh(STAR, 550, 500, 9, '#ffe066');
    s += r(190, 474, 28, 196, 12, post, '#d8c0d8', 3) + r(632, 474, 28, 196, 12, post, '#d8c0d8', 3) + co(204, 468, 17, '#ffcf4a') + co(646, 468, 17, '#ffcf4a');
    // mattress top + front, rail, legs
    s += p('M242,602 L608,602 Q622,602 624,616 L652,842 Q654,856 640,856 L210,856 Q196,856 198,842 L226,616 Q228,602 242,602Z', '#fffafd', '#e2c8dc', 3);
    s += p('M198,848 L652,848 L654,896 Q425,906 196,896 Z', '#f1e2f5', '#dcc4e2', 3);
    s += r(214, 930, 24, 36, 7, TT.WOODD) + r(612, 930, 24, 36, 7, TT.WOODD);
    s += ro(184, 890, 482, 44, 16, '#ff8fc7', 3) + [240, 330, 425, 520, 610].map(x => sh(HEART, x, 912, 10, '#ffffff', 'none', 0, 'opacity=".8"')).join('');
    // pillow
    s += p('M316,596 Q425,580 534,596 Q552,624 534,652 Q425,666 316,652 Q298,624 316,596Z', '#ffffff', '#d8c8e8', 3);
    s += ln('M326,606 Q425,594 524,606', '#f1e3fb', 4) + [350, 500].map(x => sh(HEART, x, 628, 7, '#ffd6ec')).join('');
    return s + `</g>`;
  }
  // the blanket with its top edge at y = T
  const bxl = y => 228 - 30 * (y - 606) / 250, bxr = y => 622 + 30 * (y - 606) / 250;
  function blanketArt(T) {
    const f = TT.paint('#ffb3d9', '#ffe3f1', 'hearts', 40), o = '#e07fb4';
    const l = bxl(T) - 14, rr = bxr(T) + 14, l2 = bxl(850) - 18, r2 = bxr(850) + 18;
    let hem = '';
    const n = 9, y = 934;
    for (let i = 1; i <= n; i++) { const x = lerp(r2 + 6, l2 - 6, i / n); hem += ` Q${(x + (r2 - l2 + 12) / n / 2).toFixed(1)},${y + 12} ${x.toFixed(1)},${y}`; }
    let s = p(`M${l.toFixed(1)},${T} Q${HEADX},${T - 16} ${rr.toFixed(1)},${T} L${r2.toFixed(1)},852 L${(r2 + 6).toFixed(1)},${y}${hem} L${l2.toFixed(1)},852 Z`, f, o, 3);
    // quilting along the mattress edge
    s += ln(`M${(l2 + 8).toFixed(1)},852 L${(r2 - 8).toFixed(1)},852`, o, 2.4, 'opacity=".5" stroke-dasharray="9 8"');
    // turned-down sheet at the top
    const b = 26;
    s += p(`M${l.toFixed(1)},${T} Q${HEADX},${T - 16} ${rr.toFixed(1)},${T} L${(rr + 2).toFixed(1)},${T + b} Q${HEADX},${T + b - 12} ${(l - 2).toFixed(1)},${T + b} Z`, '#fffafd', '#d8c0e0', 3);
    s += ln(`M${(l + 6).toFixed(1)},${T + b - 7} Q${HEADX},${T + b - 19} ${(rr - 6).toFixed(1)},${T + b - 7}`, '#c9a7ff', 3.4);
    // big invisible grab strip along the edge
    s += `<rect x="${(l - 20).toFixed(0)}" y="${T - 60}" width="${(rr - l + 40).toFixed(0)}" height="${Math.max(120, 940 - T + 60)}" fill="transparent"/>`;
    s += `<rect class="bd-handle" x="${HEADX - 40}" y="${T - 10}" width="80" height="40" fill="transparent"/>`;
    return s;
  }

  function windowArt() {
    let s = '';
    // curtain rod and curtains behind the frame
    s += ln(`M${WX - 70},${WY - 26} L${WX + WW + 70},${WY - 26}`, '#c99a1e', 7) + co(WX - 74, WY - 26, 9, '#ffcf4a') + co(WX + WW + 74, WY - 26, 9, '#ffcf4a');
    s += r(WX - 20, WY - 18, WW + 40, WH + 38, 18, '#fff8fc', '#d8c0d8', 3);
    s += `<g clip-path="url(#bdWin)"><rect x="${WX}" y="${WY}" width="${WW}" height="${WH}" fill="url(#bdSky)"/>`;
    s += `<g id="bdStars" opacity="0">` + [[0.12, .14, 7], [.3, .3, 5], [.5, .1, 8], [.72, .24, 6], [.88, .1, 5], [.2, .5, 4], [.62, .45, 5], [.9, .52, 6], [.42, .62, 4]].map(([x, y, k], i) =>
      `<g class="bd-tw" style="animation-delay:${(i * .37).toFixed(2)}s">${sh(STAR, (WX + x * WW).toFixed(1), (WY + y * WH).toFixed(1), k, '#fff6b0')}</g>`).join('') + `</g>`;
    s += `<g id="bdMoon"><circle r="34" fill="#fff6c8" opacity=".25"/>${p('M7,-24 A25,25 0 1 0 7,24 A19,19 0 1 1 7,-24Z', '#fff3b0', '#e0c060', 2.4)}${c(-8, -2, 3, '#f0dc90')}${c(-4, 10, 2, '#f0dc90')}</g>`;
    s += `<g id="bdSun">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="-3" y="-46" width="6" height="14" rx="3" fill="#ffd84a" transform="rotate(${i * 45})"/>`).join('')}<circle id="bdSunC" r="26" fill="#ffd84a" stroke="#f0a830" stroke-width="2.4"/></g>`;
    s += `<g id="bdClouds">${[[WX + 50, WY + 60, 1], [WX + 160, WY + 104, .8]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})" opacity=".85">${c(-16, 4, 13, '#ffd3e6')}${c(0, -4, 17, '#ffd3e6')}${c(18, 4, 12, '#ffd3e6')}${r(-28, 2, 56, 15, 7, '#ffd3e6')}</g>`).join('')}</g>`;
    s += p(`M${WX},${WY + WH - 44} Q${WX + 60},${WY + WH - 86} ${WX + 120},${WY + WH - 50} Q${WX + 180},${WY + WH - 80} ${WX + WW},${WY + WH - 56} V${WY + WH} H${WX} Z`, '#9a82cc');
    s += p(`M${WX},${WY + WH - 18} Q${WX + 90},${WY + WH - 52} ${WX + WW},${WY + WH - 22} V${WY + WH} H${WX} Z`, '#7d67b4');
    s += `</g>`;
    s += r(WX - 2, WY - 2, WW + 4, WH + 4, 15, 'none', '#d8c0d8', 4);
    s += r(WX + WW / 2 - 5, WY, 10, WH, 3, '#fff8fc', '#d8c0d8', 2) + r(WX, WY + WH * .48, WW, 10, 3, '#fff8fc', '#d8c0d8', 2);
    s += r(WX - 32, WY + WH + 8, WW + 64, 18, 8, '#fff8fc', '#d8c0d8', 3);
    // curtains tied back
    const cu = '#c9a7ff';
    s += po(`M${WX - 66},${WY - 30} L${WX + 14},${WY - 30} Q${WX - 6},${WY + 110} ${WX - 28},${WY + 150} Q${WX - 10},${WY + 230} ${WX - 4},${WY + WH + 40} L${WX - 70},${WY + WH + 40} Q${WX - 80},${WY + 150} ${WX - 66},${WY - 30}Z`, cu, 3);
    s += po(`M${WX + WW + 66},${WY - 30} L${WX + WW - 14},${WY - 30} Q${WX + WW + 6},${WY + 110} ${WX + WW + 28},${WY + 150} Q${WX + WW + 10},${WY + 230} ${WX + WW + 4},${WY + WH + 40} L${WX + WW + 70},${WY + WH + 40} Q${WX + WW + 80},${WY + 150} ${WX + WW + 66},${WY - 30}Z`, cu, 3);
    s += ln(`M${WX - 44},${WY - 20} L${WX - 46},${WY + 130} M${WX + WW + 44},${WY - 20} L${WX + WW + 46},${WY + 130}`, '#ffffff', 3, 'opacity=".4"');
    s += r(WX - 66, WY + 142, 44, 16, 8, '#ff8fc7', '#c2407e', 2.4) + r(WX + WW + 22, WY + 142, 44, 16, 8, '#ff8fc7', '#c2407e', 2.4);
    return s;
  }

  function roomArt() {
    let s = '';
    s += `<rect x="-1600" y="-1600" width="3920" height="${1600 + FL}" fill="${TT.paint('#f6def0', '#eed0ea', 'stars', 64)}"/>`;
    s += `<rect x="-1600" y="${FL}" width="3920" height="2200" fill="${TT.paint('#e6c09a', '#cfa279', 'wood', 96)}"/>`;
    s += `<rect x="-1600" y="${FL}" width="3920" height="34" fill="#5a3060" opacity=".07"/>`;
    s += r(-1600, FL - 22, 3920, 24, 0, '#fff4fa', '#e6c6dc', 3);
    // fairy lights across the wall
    let wire = `M-1400,46`, bulbs = '';
    const cols = ['#ff8fc7', '#ffe066', '#7cc8ff', '#7de3c4', '#c9a7ff'];
    for (let x = -1400, i = 0; x < 2100; x += 180, i++) {
      wire += ` Q${x + 90},96 ${x + 180},46`;
      [.3, .7].forEach((t, j) => { const bx = x + 180 * t, by = 46 + 2 * t * (1 - t) * 50; bulbs += `<g class="bd-bulb" style="animation-delay:${((i * 2 + j) * .31 % 3).toFixed(2)}s">${r(bx - 4, by - 2, 8, 8, 2, '#9a86b6')}${e(bx, by + 14, 8, 11, cols[(i * 2 + j) % 5], O(cols[(i * 2 + j) % 5]), 2)}</g>`; });
    }
    s += ln(wire, '#8c7aa8', 2.4) + bulbs;
    // rug
    s += eo(430, 1010, 330, 66, '#c9a7ff', 3) + e(430, 1010, 290, 52, 'none', '#ffffff', 4, 'stroke-dasharray="12 12" opacity=".8"') + e(430, 1010, 200, 34, '#d9c2ff');
    // picture above the shelf
    s += r(40, 160, 130, 108, 10, '#ffe066', '#d4a017', 3) + r(52, 172, 106, 84, 6, '#d9f1ff');
    s += TT.GRADS.rainbow.map((col, i) => `<path d="M${68 + i * 6},242 A${37 - i * 6},${37 - i * 6} 0 0 1 ${142 - i * 6},242" fill="none" stroke="${col}" stroke-width="6"/>`).join('') + c(68, 244, 9, '#fff') + c(142, 244, 9, '#fff');
    // shelf for the clock
    s += ln('M40,434 L52,452 M170,434 L158,452', TT.WOODD, 6) + ro(14, 418, 182, 18, 7, TT.WOOD, 3);
    // nightstand
    const ns = '#ffc4e1';
    s += r(30, 788, 16, 22, 5, TT.WOODD) + r(164, 788, 16, 22, 5, TT.WOODD);
    s += ro(24, 656, 162, 136, 12, ns, 3) + ro(40, 672, 130, 50, 9, shade(ns, .3), 2.4) + ro(40, 730, 130, 50, 9, shade(ns, .3), 2.4);
    s += co(105, 697, 7, '#ffcf4a', 2.4) + co(105, 755, 7, '#ffcf4a', 2.4) + ro(12, 638, 186, 24, 10, '#fff4fa', 3);
    // nightlight in the wall
    s += nightlightArt();
    // extra decor for wide screens
    s += r(-330, 690, 210, 120, 16, '#7cc8ff', O('#7cc8ff'), 3) + r(-342, 672, 234, 30, 12, '#a6dcff', O('#7cc8ff'), 3) + sh(HEART, -225, 752, 22, '#ffffff') +
      co(-290, 646, 26, '#ff6f91', 3) + ln('M-306,630 Q-290,646 -274,630', '#ffffff', 4) + sh(STAR, -180, 640, 26, '#ffe066', '#d4a017', 3);
    s += r(-310, 170, 150, 150, 75, '#ffffff', '#e6cfe8', 3) + p('M-218,206 A48,48 0 1 0 -218,284 A38,38 0 1 1 -218,206Z', '#ffe066', '#d4a017', 3) + sh(STAR, -270, 230, 10, '#c9a7ff') + sh(STAR, -196, 292, 7, '#ff8fc7');
    s += ro(790, 620, 200, 190, 14, '#fff4fa', 3) + [650, 712].map(y => ro(806, y + 4, 168, 52, 10, '#ffd6ec', 2.4) + co(890, y + 30, 7, '#ffcf4a', 2.4)).join('') + r(804, 806, 16, 18, 5, TT.WOODD) + r(960, 806, 16, 18, 5, TT.WOODD);
    s += ro(838, 560, 56, 62, 12, '#ff9fd0', 3) + [[-20, -10], [0, -26], [22, -12], [-8, -30], [12, -38]].map(([dx, dy]) => eo(866 + dx, 560 + dy, 12, 22, '#6cd47e', 2.4, `transform="rotate(${dx * 2} ${866 + dx} ${560 + dy})"`)).join('');
    s += r(920, 540, 48, 80, 10, '#c9a7ff', O('#c9a7ff'), 3) + c(944, 566, 12, '#ffffff');
    // bunting on the right wall
    let bunt = ln('M760,170 Q900,220 1060,170', '#c99a1e', 3);
    [0, 1, 2, 3, 4, 5].forEach(i => { const t = (i + .5) / 6, x = lerp(760, 1060, t), y = 170 + 2 * t * (1 - t) * 50; bunt += p(`M${x - 18},${y} L${x + 18},${y} L${x},${y + 34}Z`, cols[i % 5], O(cols[i % 5]), 2.4); });
    s += bunt;
    s += `<rect x="-1600" y="-1600" width="3920" height="4000" fill="#ff9a5a" opacity=".06" pointer-events="none"/>`;
    return s;
  }

  function sceneMarkup() {
    return `<defs>
      <clipPath id="bdWin"><rect x="${WX}" y="${WY}" width="${WW}" height="${WH}" rx="14"/></clipPath>
      <clipPath id="bdClipH"><rect x="-200" y="-300" width="700" height="518"/></clipPath>
      <clipPath id="bdClipB"><rect x="-200" y="212" width="700" height="600"/></clipPath>
      <clipPath id="bdLidL"><ellipse cx="127" cy="148" rx="12.6" ry="14.6"/></clipPath>
      <clipPath id="bdLidR"><ellipse cx="173" cy="148" rx="12.6" ry="14.6"/></clipPath>
      <linearGradient id="bdSky" x1="0" y1="0" x2="0" y2="1"><stop id="bdS1" offset="0" stop-color="${SKY.sunset[0]}"/><stop id="bdS2" offset="1" stop-color="${SKY.sunset[1]}"/></linearGradient>
      <radialGradient id="bdGlowY"><stop offset="0" stop-color="#fff2b8" stop-opacity=".95"/><stop offset=".4" stop-color="#ffe08a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
    </defs>
    <g id="bdRoom">${roomArt()}${windowArt()}</g>
    <g id="bdClock" data-hit="clock">${clockArt()}</g>
    <g id="bdLamp" data-hit="lamp"></g>
    <g id="bdBook" data-hit="book">${bookArt()}</g>
    <g id="bdChain" class="bd-chain" data-hit="chain">${chainArt(BEAD)}</g>
    <g id="bdBedWrap"><g id="bdBed" data-hit="bed">${bedArt()}</g>
      <g id="bdLieGhost" opacity="0"></g>
      <g id="bdLie" data-hit="lie" style="display:none"><g class="bl-act"><g class="bl-body"></g></g></g>
      <g id="bdBedTeddy" data-hit="lie"></g>
      <g id="bdBlanketGhost" opacity="0"></g>
      <g id="bdBlanket" data-hit="blanket"></g></g>
    <g id="bdGirl" data-hit="girl"><g class="bd-spin"><g class="bd-breath"><g class="bd-act"><g class="bd-body"></g></g></g></g></g>
    <g id="bdPj" data-hit="pj"><g class="wg">${pjFolded()}<rect x="-80" y="-56" width="160" height="104" fill="transparent"/></g></g>
    <g id="bdTeddy" data-hit="teddy"><g class="wg">${teddyArt(TED.k)}<rect x="-62" y="-92" width="124" height="160" fill="transparent"/></g></g>
    <path id="bdDark" pointer-events="none" fill-rule="evenodd" fill="#10154a" opacity="0" d="M-1600,-1600 H2400 V2600 H-1600 Z M${WX},${WY} h${WW} v${WH} h-${WW} Z"/>
    <g pointer-events="none"><circle id="bdLampGlow" cx="70" cy="540" r="190" fill="url(#bdGlowY)" opacity=".75"/><circle id="bdNLGlow" cx="690" cy="604" r="150" fill="url(#bdGlowY)" opacity="0"/>
      <g id="bdNLTop" opacity="0">${nightlightArt()}</g>
      <g id="bdDarkBars" opacity="0" fill="#10154a"><rect x="${WX + WW / 2 - 6}" y="${WY}" width="12" height="${WH}"/><rect x="${WX}" y="${WY + WH * .48 - 1}" width="${WW}" height="12"/></g></g>
    <g id="bdArrowG" pointer-events="none"></g>`;
  }
  svg.innerHTML = sceneMarkup();
  const $ = id => svg.querySelector('#' + id);
  const girlG = $('bdGirl'), lieG = $('bdLie'), bedTedG = $('bdBedTeddy'), blanketG = $('bdBlanket'), pjG = $('bdPj'), tedG = $('bdTeddy');
  const lampG = $('bdLamp'), clockG = $('bdClock'), bookG = $('bdBook'), darkEl = $('bdDark'), chainG = $('bdChain');
  const drawChain = y => { chainG.innerHTML = chainArt(y); };

  /* ================= state ================= */
  let phase = 'pj', pjOn = false, inBed = false, blanketT = FOLD, teddyIn = false, lampOn = true, drowsy = 0, page = 0;
  let gx = GX, gy = GY, gsc = 1, face = 1, walkAmt = 0, walkPh = 0;
  let tmpExpr, exprT = 0, gen = 0, timers = [], lastAct = 0, lastNudge = 0, tickT = 0, lull = 0, dream = null, dreamT = 0, alarmT = 0;
  let look = { x: 150, y: 400 };
  const later = (fn, ms) => { const g = gen, id = setTimeout(() => { timers = timers.filter(x => x !== id); if (g === gen) fn(); }, ms); timers.push(id); return id; };
  function tween(ms, step, done) {
    const g = gen, t0 = performance.now();
    const f = now => { if (g !== gen) return; const t = Math.min(1, (now - t0) / ms); step(t); if (t < 1) requestAnimationFrame(f); else if (done) done(); };
    requestAnimationFrame(f);
  }

  const rs = () => pjOn ? Object.assign({}, S(), { outfit: { hairacc: S().outfit.hairacc } }) : S();
  const baseExpr = () => (phase === 'sleep' || phase === 'alarm') ? 'sleep' : null;
  const expr = () => tmpExpr !== undefined ? tmpExpr : baseExpr();
  function setExpr(x, ms = 1400) {
    tmpExpr = x; clearTimeout(exprT); drawChars();
    if (ms) exprT = setTimeout(() => { tmpExpr = undefined; drawChars(); }, ms);
  }

  /* ================= drawing her ================= */
  function lids() {
    const ex = expr();
    if (drowsy <= 0 || (ex && ex !== 'surprised' && ex !== 'listen')) return '';
    const st = rs(), lid = st.makeup.shadow ? TT.base(st.makeup.shadow) : st.skin, y = (133.5 + 26 * drowsy).toFixed(1);
    return [[127, 'L'], [173, 'R']].map(([x, k]) => `<rect x="${x - 14}" y="128" width="28" height="${(y - 128 + .5).toFixed(1)}" fill="${lid}" clip-path="url(#bdLid${k})"/>` +
      ln(`M${x - 12.5},${y} Q${x},${(+y + 3).toFixed(1)} ${x + 12.5},${y}`, '#2b2330', 2.8)).join('');
  }
  function drawChars() {
    const ex = expr(), st = rs();
    if (!inBed) {
      girlG.querySelector('.bd-body').innerHTML = `<g transform="scale(${(GK * face).toFixed(3)} ${GK}) translate(-150 -556)">${TT.renderRig(st, { expr: ex }, 'bdrig')}${pjOn ? pjOverlay() : ''}<rect x="70" y="40" width="160" height="520" fill="transparent"/></g>`;
      TT.poseRig(girlG, walkPh, walkAmt);
    } else lieG.querySelector('.bl-body').innerHTML = lieMarkup(st, ex, true);
    lookAt(look.x, look.y);
  }
  function lieMarkup(st, ex, withLids) {
    const ch = TT.renderCharacter(st, { expr: ex }) + (pjOn ? pjOverlay() : '');
    return `<g transform="translate(${HEADX} ${NECKY}) scale(${LK} ${LK * SQ}) translate(-150 -215)"><g clip-path="url(#bdClipB)">${ch}</g></g>` +
      `<g transform="translate(${HEADX} ${HEADY}) scale(${LK}) translate(-150 -138)"><g clip-path="url(#bdClipH)">${ch}${withLids ? lids() : ''}</g></g>`;
  }
  function placeGirl() { girlG.setAttribute('transform', `translate(${gx.toFixed(1)} ${gy.toFixed(1)}) scale(${gsc.toFixed(3)})`); TT.poseRig(girlG, walkPh, walkAmt); }
  function drawBlanket() { blanketG.innerHTML = blanketArt(Math.round(blanketT)); }
  // dragging redraws at most once a frame
  let blRaf = 0;
  function drawBlanketSoon() { if (!blRaf) blRaf = requestAnimationFrame(() => { blRaf = 0; drawBlanket(); }); }
  function drawLamp() {
    if (!lampG.querySelector('.bd-lon')) lampG.innerHTML = lampArt();
    lampG.querySelector('.bd-lon').style.opacity = lampOn ? 1 : 0;
    $('bdLampGlow').style.opacity = lampOn ? .75 : 0;
  }
  function drawBedTeddy() {
    bedTedG.innerHTML = teddyIn ? `<g transform="translate(556 714) rotate(-8)">${teddyArt(.86, true)}</g>` : '';
  }
  // world point -> her own character space, so her eyes can follow
  function toLocal(wx, wy) {
    if (inBed) return { x: (wx - HEADX) / LK + 150, y: (wy - HEADY) / LK + 138 };
    return { x: (wx - gx) / (GK * gsc * face) + 150, y: (wy - gy) / (GK * gsc) + 556 };
  }
  function lookAt(x, y) {
    look = { x, y };
    const dx = x - 150, dy = y - 148, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120);
    const tr = `translate(${(dx / d * 3.2 * k).toFixed(2)} ${(dy / d * 2.6 * k).toFixed(2)})`;
    svg.querySelectorAll(inBed ? '#bdLie .pupil' : '#bdGirl .pupil').forEach(el => el.setAttribute('transform', tr));
  }
  function mouth(v) { svg.querySelectorAll('.tm').forEach(m => m.setAttribute('transform', `scale(1 ${v})`)); }
  function anim(el, cls, ms = 900) { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); later(() => el.classList.remove(cls), ms); }

  /* ================= view ================= */
  function layout() {
    const b = stage.getBoundingClientRect(); if (!b.width || !b.height) return;
    const a = b.width / b.height, W = Math.max(CW, CH * a), H = W / a;
    svg.setAttribute('viewBox', `${(-(W - CW) / 2).toFixed(1)} ${(-(H - CH) / 2).toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}`);
    if (bookEl) placeBook(false);
  }
  const toStage = (x, y) => TT.Act.svgToStage(svg, x, y);
  function W(ev) { const q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; const m = svg.getScreenCTM(); return m ? q.matrixTransform(m.inverse()) : { x: 0, y: 0 }; }
  function headTop() { return inBed ? toStage(HEADX + 20, HEADY - 78) : toStage(gx + 30, gy - 545 * GK * gsc); }
  function emote(em, ms = 1800, think = false) { const h = headTop(); return TT.emote(stage, em, h.x, h.y, { ms, think }); }
  function floatAt(em, wx, wy, cls = 'up', ms = 1600) { const q = toStage(wx, wy); TT.floaty(stage, em, q.x, q.y, cls, ms); }
  function sparkleAt(wx, wy, n = 14) { const q = toStage(wx, wy), b = stage.getBoundingClientRect(); TT.sparkle(b.left + q.x, b.top + q.y, n); }
  function poofAt(wx, wy) { const q = toStage(wx, wy), b = stage.getBoundingClientRect(); TT.poof(b.left + q.x, b.top + q.y); }

  /* ================= sounds ================= */
  const snd = {
    yawn() { Sfx.tone(560, .9, 'sine', .07, 0, .55); Sfx.tone(380, .5, 'sine', .04, .55, .8); },
    hop() { Sfx.tone(360, .14, 'sine', .09, 0, 1.8); },
    boing() { Sfx.tone(170, .35, 'sine', .14, 0, 2.6); Sfx.tone(240, .2, 'triangle', .05, .05, 1.6); },
    squeak() { Sfx.tone(980, .12, 'sine', .08, 0, 1.4); Sfx.tone(1250, .1, 'sine', .06, .12, .8); },
    giggle() { for (let i = 0; i < 7; i++) Sfx.tone(700 + Math.random() * 500, .08, 'triangle', .05, i * .1, 1.3); },
    page() { Sfx.tone(1800, .06, 'triangle', .02); Sfx.tone(420, .22, 'sine', .04, .05, .5); },
    mumble() { Sfx.tone(240, .3, 'sine', .06, 0, 1.3); Sfx.tone(300, .35, 'sine', .05, .32, .7); },
    snore() { Sfx.tone(130, .7, 'sine', .035, 0, 1.25); },
    ding() { Sfx.tone(1568, .16, 'triangle', .09); Sfx.tone(2093, .16, 'triangle', .07, .14); Sfx.tone(1568, .16, 'triangle', .09, .28); },
    click() { Sfx.click(); Sfx.tone(600, .05, 'square', .04, .03); },
  };
  // a soft, made-up lullaby (one note at a time so it can stop at once)
  const LULL = [659, 784, 659, 587, 523, 0, 587, 659, 523, 440, 392, 0, 440, 523, 587, 659, 587, 523, 440, 0, 392, 440, 523, 587, 523, 0, 0, 0];
  function lullStart() {
    lullStop(); let i = 0;
    lull = setInterval(() => {
      const f = LULL[i++ % LULL.length]; if (!f) return;
      Sfx.tone(f, 1.1, 'sine', .05); Sfx.tone(f / 2, 1.2, 'triangle', .018);
      if (i % 5 === 0) floatAt(pick(['🎵', '🎶']), HEADX + 120, HEADY - 40, 'up', 1600);
    }, 560);
  }
  function lullStop() { clearInterval(lull); lull = 0; }

  /* ================= sky ================= */
  function setSky(a, t) { const [x, y] = mixSky(a, t); $('bdS1').setAttribute('stop-color', x); $('bdS2').setAttribute('stop-color', y); }
  const mixSky = (pair, t) => [mix(pair[0][0], pair[1][0], t), mix(pair[0][1], pair[1][1], t)];
  function setMoon(u, show) { $('bdMoon').setAttribute('transform', `translate(${lerp(WX + 24, WX + WW - 24, u).toFixed(1)} ${(WY + 118 - Math.sin(u * Math.PI) * 70).toFixed(1)})`); $('bdMoon').setAttribute('opacity', show); }
  function setSun(x, y, col) { $('bdSun').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`); if (col) $('bdSunC').setAttribute('fill', col); }
  function setDark(v) { darkEl.setAttribute('opacity', v.toFixed(3)); $('bdDarkBars').setAttribute('opacity', v.toFixed(3)); const g = clamp(v / .55, 0, 1); $('bdNLGlow').setAttribute('opacity', (g * .85).toFixed(3)); $('bdNLTop').setAttribute('opacity', g.toFixed(3)); }
  function evening() {
    setSky([SKY.sunset, SKY.sunset], 0); setMoon(0, 0); setSun(WX + 60, WY + WH - 40, '#ff9a4a');
    $('bdStars').setAttribute('opacity', 0); $('bdClouds').setAttribute('opacity', 1); setDark(0);
  }

  /* ================= hints and wants ================= */
  function target() {
    if (phase === 'reading') return bookEl && bookEl.querySelector('.bd-corner');
    return { pj: pjG, bed: girlG, tuck: blanketG.querySelector('.bd-handle'), teddy: tedG, story: bookG, lamp: chainG.querySelector('.bd-bead'), alarm: clockG }[phase];
  }
  // where each thing has to go
  function dest() {
    return {
      pj: girlG, bed: () => toStage(HEADX, 760), tuck: () => toStage(HEADX, TUCK + 10), teddy: () => toStage(556, 690),
      story: () => toStage(HEADX - 20, HEADY + 90), lamp: () => toStage(104, PULL + 30), alarm: null, // the ringing clock is tapped to switch it off (no carrying)
      reading: () => { if (!bookEl) return null; const b = bookEl.getBoundingClientRect(), sr = stage.getBoundingClientRect(); return { x: b.left - sr.left + b.width * .22, y: b.bottom - sr.top - b.height * .2 }; },
    }[phase];
  }
  function nudge(force) {
    const now = performance.now();
    if (!force && (now - lastAct < 4500 || now - lastNudge < 7000)) return;
    const t = target(); if (!t || !(WANT[phase] || phase === 'reading')) return;
    lastNudge = now;
    const ph = phase;
    if (WANT[phase]) emote(WANT[phase], 2200, true);
    later(() => { if (phase === ph) TT.Act.hint(target(), stage, dest()); }, 500);
  }
  function setPhase(ph) {
    phase = ph;
    if (STEP[ph] !== undefined) act.step(STEP[ph]);
    pjG.querySelector('.wg').classList.toggle('glow', ph === 'pj');
    tedG.querySelector('.wg').classList.toggle('glow', ph === 'teddy');
    bookG.querySelector('.wg').classList.toggle('glow', ph === 'story');
    chainG.classList.toggle('glow', ph === 'lamp');
    clockG.querySelector('.wg').classList.toggle('glow', ph === 'alarm');
    // things for later wait dimmed; the book and the chain only answer when it's their turn
    const at = STEP[ph] === undefined ? 9 : STEP[ph];
    tedG.classList.toggle('bd-later', at < 2 && !teddyIn);
    bookG.classList.toggle('bd-later', at < 3);
    chainG.classList.toggle('bd-later', at < 4 && !['sleep', 'alarm'].includes(ph));
    clockG.classList.toggle('bd-later', !['alarm', 'waking', 'done'].includes(ph));
    chainG.style.pointerEvents = ['lamp', 'sleep'].includes(ph) ? '' : 'none';
    bookG.style.pointerEvents = ['lamp', 'sleep', 'alarm', 'waking', 'done'].includes(ph) ? 'none' : '';
    const lg = $('bdLieGhost'), bg = $('bdBlanketGhost');
    if (ph === 'bed' && !lg.firstChild) lg.innerHTML = lieMarkup(rs(), 'happy', false);
    if (ph === 'tuck' && !bg.firstChild) bg.innerHTML = blanketArt(TUCK);
    lg.style.opacity = ph === 'bed' ? .32 : 0;
    bg.style.opacity = ph === 'tuck' ? .38 : 0;
    lastNudge = 0;
  }
  function idleLife() {
    const now = performance.now();
    if (['pj', 'bed', 'tuck', 'teddy', 'story', 'reading', 'lamp', 'alarm'].includes(phase)) nudge();
    // little life while waiting: look around, smile, yawn
    if (now - lastAct > 3000 && Math.random() < .12 && tmpExpr === undefined && !['sleep', 'alarm', 'hop', 'change'].includes(phase)) {
      const r0 = Math.random();
      if (r0 < .35) lookAt(150 + (Math.random() - .5) * 300, 100 + Math.random() * 300);
      else if (r0 < .6) setExpr(pick(['happy', 'wink']), 900);
      else if (r0 < .75 && phase !== 'pj') yawn();
      else if (!inBed) anim(girlG.querySelector('.bd-act'), 'jump', 520);
    }
  }

  /* ================= reactions ================= */
  function yawn() {
    setExpr('sleep', 1300); mouth(.95); snd.yawn(); emote('🥱', 1500);
    if (!inBed) anim(girlG.querySelector('.bd-act'), 'stretch', 1100);
  }
  function tickle(local) {
    if (local.y < 205) { setExpr('happy', 1300); Sfx.sparkle(); ['💕', '💖', '✨'].forEach((x, i) => later(() => floatAt(x, inBed ? HEADX : gx, inBed ? HEADY - 60 : gy - 520, 'up'), i * 140)); }
    else if (local.y < 360 || inBed) { setExpr('giggle', 1600); snd.giggle(); anim(inBed ? lieG.querySelector('.bl-act') : girlG.querySelector('.bd-act'), 'giggle', 1100); ['😂', '🤭', '😆'].forEach((x, i) => later(() => floatAt(x, (inBed ? HEADX : gx) + (i - 1) * 50, inBed ? HEADY : gy - 300, 'up'), i * 170)); }
    else { setExpr('surprised', 900); Sfx.tone(300, .25, 'sine', .12, 0, 2.6); anim(girlG.querySelector('.bd-act'), 'jump', 520); }
  }
  function stir() {
    anim(lieG.querySelector('.bl-act'), 'stir', 950); snd.mumble(); emote('😪', 1500);
  }

  /* ================= step 1: pyjamas ================= */
  function wearPj() {
    setPhase('change'); TT.Act.unhint();
    pjG.style.opacity = 0; later(() => { pjG.style.display = 'none'; }, 400);
    anim(girlG.querySelector('.bd-spin'), 'twirl', 950); Sfx.whoosh();
    later(() => { pjOn = true; drawChars(); poofAt(gx, gy - 280); Sfx.poof(); }, 230);
    later(() => { sparkleAt(gx, gy - 300, 18); Sfx.sparkle(); setExpr('happy', 900); }, 950);
    later(yawn, 1900);
    later(() => { setPhase('bed'); nudge(true); }, 3400);
  }

  /* ================= step 2: into bed, tuck in ================= */
  function hopIn(fromDrag) {
    if (phase !== 'bed') return;
    setPhase('hop'); TT.Act.unhint();
    face = gx > HEADX ? -1 : 1; drawChars();
    const hops = fromDrag ? [] : [[lerp(gx, 500, .5), lerp(gy, 975, .5), 34, 330], [500, 975, 34, 330]];
    hops.push([HEADX, 780, 150, 640]);
    const run = i => {
      if (i >= hops.length) return landed();
      const [tx, ty, hgt, ms] = hops[i], x0 = gx, y0 = gy, s0 = gsc, last = i === hops.length - 1;
      snd.hop();
      tween(ms, t => {
        const k = ease(t);
        gx = lerp(x0, tx, k); gy = lerp(y0, ty, k) - Math.sin(Math.PI * t) * hgt;
        if (last) { gsc = lerp(s0, .82, k); girlG.style.opacity = t > .7 ? (1 - (t - .7) / .3).toFixed(2) : 1; }
        placeGirl();
      }, () => run(i + 1));
    };
    run(0);
  }
  function landed() {
    inBed = true; girlG.style.display = 'none'; girlG.style.opacity = 1;
    lieG.style.opacity = 0; lieG.style.display = ''; face = 1; drawChars(); drawBlanket();
    requestAnimationFrame(() => requestAnimationFrame(() => { lieG.style.opacity = 1; }));
    anim(lieG.querySelector('.bl-act'), 'boing', 720); anim($('bdBed').querySelector('.bd-bedg'), 'bd-bedbounce', 640);
    snd.boing(); poofAt(HEADX, 760);
    later(() => { setExpr('happy', 1100); sparkleAt(HEADX, HEADY - 40, 10); }, 500);
    setPhase('tuck');
    later(() => { if (phase !== 'tuck') return; emote('🥶', 2000, true); later(() => phase === 'tuck' && TT.Act.hint(blanketG.querySelector('.bd-handle'), stage, () => toStage(HEADX, TUCK + 10)), 600); }, 1500);
  }
  let swishAt = 0;
  function moveBlanket(T) {
    blanketT = clamp(T, TUCK, FOLD); drawBlanketSoon();
    const now = performance.now(); if (now - swishAt > 260) { swishAt = now; Sfx.tone(260 + (FOLD - blanketT), .18, 'sine', .04, 0, 1.3); }
    if (blanketT <= TUCK + 14) tucked();
  }
  function tucked() {
    if (phase !== 'tuck') return;
    const b0 = blanketT; tween(220, t => { blanketT = lerp(b0, TUCK, ease(t)); drawBlanket(); }); setPhase('tucked'); TT.Act.unhint();
    Sfx.sparkle(); sparkleAt(HEADX, TUCK, 16);
    setExpr('happy', 1600); emote('😊', 1600);
    ['💕', '💖'].forEach((x, i) => later(() => floatAt(x, HEADX + (i ? 60 : -60), TUCK - 40, 'up'), i * 200));
    later(() => { setPhase('teddy'); nudge(true); }, 2000);
  }

  /* ================= step 3: teddy ================= */
  function giveTeddy() {
    teddyIn = true; tedG.style.opacity = 0; later(() => { tedG.style.display = 'none'; }, 400);
    bedTedG.style.opacity = 0; drawBedTeddy(); requestAnimationFrame(() => requestAnimationFrame(() => { bedTedG.style.opacity = 1; }));
    setPhase('cuddle'); TT.Act.unhint();
    snd.squeak(); poofAt(556, 680); anim(lieG.querySelector('.bl-act'), 'giggle', 1100);
    setExpr('love', 2000); later(() => emote('🥰', 1800), 200);
    ['💗', '💕', '💖'].forEach((x, i) => later(() => floatAt(x, 500 + i * 30, 660, 'up'), 250 + i * 180));
    later(() => { setPhase('story'); nudge(true); }, 2400);
  }

  /* ================= step 4: the story ================= */
  const STORY = [
    { bg: ['#2d2f7a', '#7a5bb8'], it: [['🌙', 80, 20, .2, 'tw'], ['⭐', 58, 12, .08, 'tw'], ['⭐', 16, 14, .07, 'tw'], ['✨', 90, 46, .08, 'tw'], ['🏡', 26, 64, .32, ''], ['🐰', 70, 72, .26, 'bob'], ['🌷', 47, 86, .1, '']] },
    { bg: ['#1f4a5a', '#4f8f74'], it: [['🌲', 12, 56, .32, ''], ['🌳', 88, 52, .34, ''], ['🌲', 50, 40, .18, ''], ['🐰', 34, 74, .24, 'bob'], ['🦊', 66, 74, .26, 'bob2'], ['👋', 80, 50, .12, 'wave'], ['🍄', 50, 88, .09, '']] },
    { bg: ['#6a4fb0', '#ffa0c8'], it: [['🌈', 50, 36, .42, ''], ['🐰', 36, 76, .22, 'bob'], ['🦊', 62, 76, .24, 'bob2'], ['✨', 18, 26, .1, 'tw'], ['✨', 84, 22, .1, 'tw'], ['💖', 49, 60, .11, 'pulse']] },
    { bg: ['#1b1f4b', '#3b2f74'], it: [['🌠', 72, 22, .2, 'shoot'], ['⭐', 24, 16, .08, 'tw'], ['⭐', 46, 10, .06, 'tw'], ['⭐', 90, 40, .06, 'tw'], ['🐰', 36, 74, .22, ''], ['🦊', 60, 74, .24, ''], ['💫', 48, 46, .13, 'spin']] },
    { bg: ['#141a4a', '#2b2f7a'], it: [['🌙', 82, 18, .2, ''], ['⭐', 18, 14, .07, 'tw'], ['🛏️', 50, 72, .38, ''], ['🐰', 40, 54, .17, ''], ['🦊', 60, 56, .17, ''], ['💤', 72, 34, .13, 'zz'], ['💤', 30, 30, .1, 'zz']] },
  ];
  let bookEl = null, turning = false;
  function bookRect() {
    const b = stage.getBoundingClientRect(), fr = toStage(HEADX + 62, HEADY).x, chin = toStage(HEADX, HEADY + 70).y, AR = 1.5;
    const fit = (x, y, w, h) => { const bw = Math.min(w, h * AR, 760), bh = bw / AR; return { x: x + (w - bw) / 2, y: y + (h - bh) / 2, w: bw, h: bh }; };
    const right = fit(fr + 14, 14, b.width - fr - 34, b.height - 28), below = fit(10, chin + 8, b.width - 20, b.height - chin - 18);
    return right.w >= below.w ? right : below;
  }
  function placeBook(fromProp) {
    const R0 = bookRect();
    Object.assign(bookEl.style, { left: R0.x + 'px', top: R0.y + 'px', width: R0.w + 'px', height: R0.h + 'px' });
    bookEl._h = R0.h;
    if (fromProp) {
      const br = bookG.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      bookEl.style.transition = 'none';
      bookEl.style.transform = `translate(${br.left - sr.left - R0.x}px, ${br.top - sr.top - R0.y}px) scale(${(br.width / R0.w).toFixed(3)})`;
      bookEl.style.opacity = '.4';
      void bookEl.offsetWidth; bookEl.style.transition = '';
      bookEl.style.transform = ''; bookEl.style.opacity = '1';
    }
    showPage(page, true);
  }
  function showPage(i, quick) {
    const pg = STORY[i], pic = bookEl.querySelector('.bd-pic'), H = (bookEl._h || 240) * .82;
    pic.style.background = `linear-gradient(${pg.bg[0]}, ${pg.bg[1]})`;
    pic.innerHTML = pg.it.map(([em, x, y, k, a]) => `<span class="${a}" style="left:${x}%;top:${y}%;font-size:${Math.round(k * H)}px">${em}</span>`).join('');
    bookEl.querySelectorAll('.bd-dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    if (!quick) { pic.style.opacity = 0; requestAnimationFrame(() => { pic.style.opacity = 1; }); }
  }
  function openBook() {
    setPhase('reading'); TT.Act.unhint(); page = 0; Sfx.whoosh();
    bookEl = document.createElement('div'); bookEl.className = 'bd-book';
    bookEl.innerHTML = `<div class="bd-spread"><div class="bd-pic"></div><div class="bd-spine"></div><div class="bd-leaf"></div><div class="bd-corner"><i></i><b></b></div></div><div class="bd-dots">${STORY.map(() => '<i></i>').join('')}</div>`;
    stage.appendChild(bookEl);
    bookG.style.opacity = 0;
    placeBook(true);
    bookG.removeAttribute('transform'); // the closed book goes back to the nightstand for later
    lookAtBook();
    // hold a page and pull it across to turn it: right side forwards, left side back
    let pd = null;
    bookEl.addEventListener('pointerdown', ev => {
      ev.preventDefault(); ev.stopPropagation(); Sfx.init(); lastAct = performance.now(); TT.Act.unhint();
      if (turning) return;
      const b = bookEl.getBoundingClientRect(), dir = ev.clientX > b.left + b.width / 2 ? 1 : -1;
      if (dir < 0 && page === 0) return;
      try { bookEl.setPointerCapture(ev.pointerId); } catch (_) { }
      const leaf = bookEl.querySelector('.bd-leaf');
      leaf.className = 'bd-leaf ' + (dir > 0 ? 'fw' : 'bw'); leaf.style.transform = '';
      pd = { dir, sx: ev.clientX, w: b.width, f: 0, leaf }; snd.page();
    });
    bookEl.addEventListener('pointermove', ev => {
      if (!pd) return; lastAct = performance.now();
      pd.f = clamp((ev.clientX - pd.sx) * -pd.dir / (pd.w * .5), 0, 1);
      pd.leaf.style.transform = `rotateY(${(-180 * pd.f * pd.dir).toFixed(1)}deg)`;
    });
    const up = () => { if (!pd) return; const d = pd; pd = null; flip(d); };
    bookEl.addEventListener('pointerup', up); bookEl.addEventListener('pointercancel', up);
    later(() => { if (phase === 'reading' && page === 0 && bookEl) nudge(true); }, 2200);
  }
  // finish (or undo) a page that was pulled across
  function flip(d) {
    const leaf = d.leaf;
    leaf.classList.add('ease');
    if (d.f < .28) { // not far enough: it falls back
      leaf.style.transform = 'rotateY(0deg)';
      later(() => { leaf.className = 'bd-leaf'; leaf.style.transform = ''; }, 320);
      return;
    }
    if (d.dir > 0 && page >= STORY.length - 1) { leaf.className = 'bd-leaf'; return closeBook(); }
    turning = true; snd.page();
    leaf.style.transform = `rotateY(${-180 * d.dir}deg)`;
    page += d.dir; showPage(page);
    later(() => {
      leaf.className = 'bd-leaf'; leaf.style.transform = ''; turning = false;
      if (d.dir > 0) {
        drowsy = Math.max(drowsy, [0, .22, .4, .56, .7][page]); drawChars();
        if (page === 2 || page === 4) later(yawn, 300);
        else if (Math.random() < .5) later(() => emote(pick(['😊', '🐰', '🦊', '💖']), 1200), 200);
      }
      lastNudge = performance.now() - 3000;
    }, 330);
  }
  function lookAtBook() {
    if (!bookEl) return;
    const b = bookEl.getBoundingClientRect(), q = W({ clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }), l = toLocal(q.x, q.y); lookAt(l.x, l.y);
  }
  function closeBook() {
    if (!bookEl) return;
    const el = bookEl, br = bookG.getBoundingClientRect(), R0 = el.getBoundingClientRect();
    el.style.transform = `translate(${br.left - R0.left}px, ${br.top - R0.top}px) scale(${(br.width / R0.width).toFixed(3)})`; el.style.opacity = '0';
    Sfx.whoosh(); bookEl = null;
    setTimeout(() => el.remove(), 520);
    later(() => { bookG.style.opacity = 1; drowsy = .8; setPhase('lamp'); yawn(); }, 450);
    later(() => nudge(true), 2200);
  }

  /* ================= step 5: lights out, sleep, morning ================= */
  let sleepT0 = 0, energyGiven = 0;
  function lightsOut() {
    lampOn = false; drawLamp(); snd.click(); TT.Act.unhint(); chainG.classList.remove('glow');
    drowsy = 0; setPhase('sleep'); act.step(5); tmpExpr = undefined; drawChars();
    lullStart(); sleepT0 = performance.now(); energyGiven = 0;
    const g = gen;
    const frame = now => {
      if (g !== gen || phase !== 'sleep') return;
      const t = now - sleepT0; sleepFrame(t);
      if (t < 9000) requestAnimationFrame(frame); else alarm();
    };
    requestAnimationFrame(frame);
    later(() => { if (phase === 'sleep') emote('😴', 1400); }, 900);
  }
  let zzzAt = 0, dreamAt = 0, dreamI = 0;
  const DREAMS = ['🦄', '🌈', '🍰', '🎠', '🐰', '⭐'];
  function sleepFrame(t) {
    // sky: sunset -> night, then dawn -> morning
    if (t < 1500) setSky([SKY.sunset, SKY.night], t / 1500);
    else if (t < 5600) setSky([SKY.night, SKY.night], 0);
    else if (t < 7400) setSky([SKY.night, SKY.dawn], (t - 5600) / 1800);
    else setSky([SKY.dawn, SKY.day], (t - 7400) / 1600);
    $('bdClouds').setAttribute('opacity', t < 1200 ? 1 - t / 1200 : t > 7400 ? Math.min(1, (t - 7400) / 1600) : 0);
    $('bdStars').setAttribute('opacity', t < 1500 ? t / 1500 : t < 6000 ? 1 : Math.max(0, 1 - (t - 6000) / 1500));
    setMoon(clamp((t - 600) / 7000, 0, 1), t < 7000 ? Math.min(1, t / 900) : Math.max(0, 1 - (t - 7000) / 900));
    if (t < 1500) setSun(WX + 60, WY + WH - 40 + t / 1500 * 90, '#ff9a4a');
    else if (t > 6400) { const u = ease(clamp((t - 6400) / 2600, 0, 1)); setSun(WX + WW - 64, WY + WH + 50 - u * 150, '#ffd84a'); }
    else setSun(-999, -999);
    setDark(t < 1500 ? .55 * t / 1500 : t < 6200 ? .55 : Math.max(0, .55 * (1 - (t - 6200) / 2600)));
    // energy fills while she sleeps
    const want = Math.floor(t / 900);
    while (energyGiven < want && energyGiven < 10) { energyGiven++; TT.Needs.bump('energy', 10); }
    if (t - zzzAt > 1600 && t > 1200 && t < 8200) { zzzAt = t; const q = toStage(HEADX + 50, HEADY - 50); TT.floaty(stage, '💤', q.x, q.y, 'zzz', 2400); snd.snore(); }
    if (t > 1900 && t < 7600) {
      if (!dream) { const q = toStage(HEADX - 110, HEADY - 90); dream = TT.emote(stage, DREAMS[0], q.x, q.y, { ms: 0, think: true, cls: 'bd-dream' }); dreamAt = t; dreamI = 0; }
      else if (t - dreamAt > 1300) { dreamAt = t; dreamI = (dreamI + 1) % DREAMS.length; dream.querySelector('span').textContent = DREAMS[dreamI]; }
    } else if (dream && t >= 7600) endDream();
    if (t > 7600 && lull) lullStop();
  }
  function endDream() { if (!dream) return; const d = dream; dream = null; d.classList.add('out'); setTimeout(() => d.remove(), 320); }
  function alarm() {
    setPhase('alarm'); setDark(0); setSky([SKY.day, SKY.day], 0); endDream(); lullStop();
    clockG.querySelector('.wg').classList.add('ring');
    let n = 0;
    const ring = () => { if (phase !== 'alarm') return; snd.ding(); n++; if (n % 3 === 0) stir(); alarmT = later(ring, 700); };
    ring();
    later(() => { if (phase === 'alarm') nudge(true); }, 900);
  }
  function stopAlarm() {
    if (phase !== 'alarm') return;
    const w = clockG.querySelector('.wg'); w.classList.remove('ring', 'glow'); clearTimeout(alarmT);
    anim(w, 'wig', 520); // it stops ringing with a little bounce
    snd.click(); TT.Act.unhint(); wake(true);
  }
  function wake(morning) {
    setPhase('waking');
    tmpExpr = undefined; drowsy = .45; drawChars();
    later(() => { anim(lieG.querySelector('.bl-act'), 'stretch', 1300); setExpr('sleep', 1200); mouth(.95); snd.yawn(); emote('🥱', 1300); }, 300);
    later(() => {
      drowsy = 0; setExpr('happy', 0); emote(morning ? '☀️😊' : '😊', 2200); Sfx.sparkle(); sparkleAt(HEADX, HEADY - 40, 18);
      if (morning) TT.Needs.set('energy', 100);
      setPhase('done');
      if (morning) later(() => act.finish(TT.Act.recap(stage, ['🪥', '👚', '🛏️', '📖', '💡', '😴', '☀️'])), 1500); else act.finish(3000);
    }, 1900);
  }
  function wakeEarly() {
    lullStop(); endDream(); lampOn = true; drawLamp(); snd.click();
    const d0 = +darkEl.getAttribute('opacity');
    tween(900, t => setDark(d0 * (1 - t)));
    setPhase('waking'); stir();
    later(() => wake(false), 900);
  }

  /* ================= touch ================= */
  let drag = null, brushFirst = false;
  svg.addEventListener('pointerdown', ev => {
    Sfx.init(); lastAct = performance.now(); TT.Act.unhint();
    const hit = ev.target.closest('[data-hit]'); if (!hit) return;
    ev.preventDefault();
    const q = W(ev);
    drag = { kind: hit.dataset.hit, sx: ev.clientX, sy: ev.clientY, x0: q.x, y0: q.y, moved: false, ok: false };
    try { svg.setPointerCapture(ev.pointerId); } catch (_) { }
    startDrag(drag, q);
  });
  svg.addEventListener('pointermove', ev => {
    const q = W(ev);
    if (!drag) { if (!['sleep', 'alarm', 'reading', 'hop', 'change'].includes(phase)) { const l = toLocal(q.x, q.y); lookAt(l.x, l.y); } return; }
    lastAct = performance.now();
    if (!drag.moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) > 10) drag.moved = true;
    if (drag.moved && drag.ok) moveDrag(drag, W({ clientX: ev.clientX, clientY: ev.clientY - TT.lift(ev) }));
  });
  const endPtr = ev => {
    if (!drag) return; const d = drag; drag = null; const q = d.moved ? W({ clientX: ev.clientX, clientY: ev.clientY - TT.lift(ev) }) : W(ev);
    if (!d.moved) { if (d.ok) dropHome(d); if (d.kind === 'chain') chainG.classList.remove('pull'); tap(d.kind, q); } else if (d.ok) endDrag(d, q);
  };
  svg.addEventListener('pointerup', endPtr); svg.addEventListener('pointercancel', endPtr);

  function startDrag(d, q) {
    if (d.kind === 'pj' && phase === 'pj') { d.ok = true; d.el = pjG; d.hx = PJ.x; d.hy = PJ.y; Sfx.pop(); }
    else if (d.kind === 'teddy' && !teddyIn && ['pj', 'bed', 'tuck', 'teddy', 'story', 'lamp'].includes(phase)) { d.ok = true; d.el = tedG; d.hx = TED.x; d.hy = TED.y; snd.squeak(); }
    else if (d.kind === 'girl' && phase === 'bed') { d.ok = true; d.el = girlG; d.hx = gx; d.hy = gy; }
    else if ((d.kind === 'blanket' || d.kind === 'lie') && phase === 'tuck') { d.ok = true; d.T0 = blanketT; }
    else if (d.kind === 'book' && phase === 'story') { d.ok = true; d.el = bookG; d.hx = 0; d.hy = 0; d.flat = true; Sfx.pop(); }
    else if (d.kind === 'clock' && phase === 'alarm') { stopAlarm(); return; } // a tap on the ringing clock switches it off
    else if (d.kind === 'chain' && (phase === 'lamp' || phase === 'sleep')) { d.ok = true; d.clicked = false; chainG.classList.add('pull'); }
    if (d.el) { if (!d.flat) d.el.parentNode.appendChild(d.el); d.el.querySelector('.wg') && d.el.querySelector('.wg').classList.remove('glow'); }
  }
  function moveDrag(d, q) {
    if (d.kind === 'blanket' || d.kind === 'lie') return moveBlanket(d.T0 + (q.y - d.y0));
    if (d.kind === 'chain') {
      const y = clamp(BEAD + (q.y - d.y0), BEAD, PULL + 22); drawChain(y);
      if (y >= PULL && !d.clicked) { d.clicked = true; if (phase === 'lamp') lightsOut(); else if (phase === 'sleep') wakeEarly(); }
      return;
    }
    if (d.flat) { d.el.setAttribute('transform', `translate(${(q.x - d.x0).toFixed(1)} ${(q.y - d.y0).toFixed(1)})`); const l = toLocal(q.x, q.y); lookAt(l.x, l.y); return; }
    const x = d.hx + q.x - d.x0, y = d.hy + q.y - d.y0;
    if (d.kind === 'girl') { gx = x; gy = y; placeGirl(); return; }
    d.el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1.08)`);
    if (d.kind === 'pj') { const l = toLocal(q.x, q.y); lookAt(l.x, l.y); }
  }
  function dropHome(d) {
    if (d.kind === 'girl') { gx = GX; gy = GY; placeGirl(); return; }
    if (d.el) d.el.setAttribute('transform', `translate(${d.hx} ${d.hy})`);
  }
  const overBed = q => q.x > 200 && q.x < 655 && q.y > 560 && q.y < 900;
  function endDrag(d, q) {
    if (d.kind === 'pj') {
      const l = toLocal(q.x, q.y);
      if (l.x > 40 && l.x < 260 && l.y > 60 && l.y < 580) return wearPj();
      return slideHome(d, () => emote('👚', 1400, true));
    }
    if (d.kind === 'teddy') {
      if (phase === 'teddy' && overBed(q)) return giveTeddy();
      return slideHome(d, () => { if (phase !== 'teddy') emote(WANT[phase] || '😊', 1400, true); });
    }
    if (d.kind === 'girl') {
      if (overBed(q) || (q.y < gy - 100 && q.x < 660)) { setPhase('bed'); return hopIn(true); }
      return slideHome(d);
    }
    if (d.kind === 'blanket' || d.kind === 'lie') { if (blanketT < TUCK + 30) moveBlanket(TUCK); }
    if (d.kind === 'chain') return chainBack(d);
    if (d.kind === 'book') {
      if (phase === 'story' && (overBed(q) || Math.hypot(q.x - HEADX, q.y - HEADY) < 260)) return openBook();
      return slideHome(d, () => bookG.querySelector('.wg').classList.add('glow'));
    }
    if (d.kind === 'clock') return slideHome(d);
  }
  // the chain springs back up
  function chainBack(d) {
    const y0 = clamp(BEAD + ((d && d.lastY) || 0), BEAD, PULL + 22), m = chainG.querySelector('.bd-bead circle'), from = m ? +m.getAttribute('cy') : y0;
    tween(260, t => drawChain(lerp(from, BEAD, ease(t))), () => { chainG.classList.remove('pull'); if (phase === 'lamp') { chainG.classList.add('glow'); lastNudge = performance.now() - 4000; } });
  }
  function slideHome(d, done) {
    if (d.kind === 'girl') {
      const x0 = gx, y0 = gy;
      tween(380, t => { const k = ease(t); gx = lerp(x0, GX, k); gy = lerp(y0, GY, k); placeGirl(); }, done);
      return;
    }
    const m = (d.el.getAttribute('transform') || '').match(/translate\(([-\d.]+) ([-\d.]+)\)/), x0 = m ? +m[1] : d.hx, y0 = m ? +m[2] : d.hy;
    tween(320, t => { const k = ease(t); d.el.setAttribute('transform', `translate(${lerp(x0, d.hx, k).toFixed(1)} ${lerp(y0, d.hy, k).toFixed(1)})`); }, () => {
      if (phase === 'pj' && d.kind === 'pj') d.el.querySelector('.wg').classList.add('glow');
      if (phase === 'teddy' && d.kind === 'teddy') d.el.querySelector('.wg').classList.add('glow');
      done && done();
    });
  }
  function wig(el) { const w = el.querySelector('.wg'); if (!w) return; const g = w.classList.contains('glow'); w.classList.remove('glow'); anim(w, 'wig', 520); if (g) later(() => w.classList.add('glow'), 540); }
  const show = () => later(() => TT.Act.hint(target(), stage, dest()), 250);
  function tap(kind, q) {
    if (kind === 'pj' && phase === 'pj') return wearPj(); // changing clothes is a tap, no carrying needed
    if (kind === 'girl') { if (phase === 'pj' || phase === 'bed') tickle(toLocal(q.x, q.y)); if (phase === 'bed') show(); return; }
    if (kind === 'bed' || kind === 'blanket' || kind === 'lie' || kind === 'pj' && phase === 'bed') {
      if (phase === 'bed') { anim(girlG.querySelector('.bd-act'), 'jump', 520); emote('🛏️', 1300, true); return show(); }
      if (phase === 'sleep' || phase === 'alarm') return stir();
      if (phase === 'tuck' && kind === 'blanket') { anim(blanketG, 'bd-bedbounce', 640); return show(); }
      if (inBed && ['tuck', 'teddy', 'story', 'reading', 'lamp', 'done', 'tucked', 'cuddle'].includes(phase)) { const l = toLocal(q.x, q.y); return tickle(kind === 'lie' && l.y < 205 ? l : { y: 300 }); }
      if (kind === 'bed' && phase === 'pj') { wig(pjG); emote('👚', 1400, true); }
      return;
    }
    if (kind === 'pj') { wig(pjG); Sfx.pop(); if (phase === 'pj') later(() => TT.Act.hint(pjG, stage, girlG), 300); return; }
    if (kind === 'teddy') { wig(tedG); snd.squeak(); if (phase === 'teddy') emote('🧸', 1400, true); return; }
    if (kind === 'book') { wig(bookG); Sfx.tap(); if (phase === 'story') return show(); if (WANT[phase]) emote(WANT[phase], 1300, true); return; }
    if (kind === 'lamp' || kind === 'chain') {
      wig(lampG); Sfx.tap();
      if (phase === 'lamp') return show();
      if (WANT[phase] && phase !== 'alarm') emote(WANT[phase], 1300, true); return;
    }
    if (kind === 'clock') {
      if (phase === 'alarm') return stopAlarm();
      if (phase === 'waking') return; // it was just switched off
      wig(clockG); Sfx.tone(1400, .04, 'square', .03); Sfx.tone(1100, .04, 'square', .03, .25); return;
    }
  }

  /* ================= enter / leave ================= */
  function reset() {
    gen++; timers.forEach(clearTimeout); timers = []; clearTimeout(exprT); lullStop(); endDream(); TT.Act.unhint();
    if (bookEl) { bookEl.remove(); bookEl = null; }
    stage.querySelectorAll('.emote, .bp').forEach(x => x.remove());
    pjOn = false; inBed = false; blanketT = FOLD; teddyIn = false; lampOn = true; drowsy = 0; page = 0; turning = false; tmpExpr = undefined;
    gx = 900; gy = GY; gsc = 1; face = -1; walkAmt = 0; walkPh = 0;
    girlG.style.display = ''; girlG.style.opacity = 1; lieG.style.display = 'none'; lieG.style.opacity = 1;
    $('bdLieGhost').innerHTML = ''; $('bdBlanketGhost').innerHTML = ''; $('bdLieGhost').style.opacity = 0; $('bdBlanketGhost').style.opacity = 0;
    pjG.style.display = ''; pjG.style.opacity = 1; tedG.style.opacity = 1; bedTedG.style.opacity = 1; pjG.setAttribute('transform', `translate(${PJ.x} ${PJ.y})`);
    tedG.style.display = ''; tedG.setAttribute('transform', `translate(${TED.x} ${TED.y})`);
    bookG.style.opacity = 1; bookG.removeAttribute('transform'); clockG.removeAttribute('transform'); clockG.querySelector('.wg').classList.remove('ring', 'glow');
    drawChain(BEAD); chainG.classList.remove('pull', 'glow');
    drawLamp(); drawBlanket(); drawBedTeddy(); evening();
  }
  function walkIn() {
    setPhase('walk'); act.step(0);
    walkAmt = 1; drawChars(); placeGirl();
    let last = performance.now();
    tween(1700, t => {
      const now = performance.now(); walkPh += (now - last) * .013; last = now;
      gx = lerp(900, GX, t); gy = GY - Math.abs(Math.sin(walkPh)) * 7; placeGirl();
    }, () => {
      walkAmt = 0; face = 1; gy = GY; drawChars(); placeGirl();
      setExpr('happy', 900); anim(girlG.querySelector('.bd-act'), 'jump', 520); Sfx.pop();
      // teeth first, then pyjamas and bed (coming back from the bathroom carries straight on)
      if (brushFirst) { later(() => emote('🪥❓', 1900, true), 500); later(() => A.go('teeth'), 2300); return; }
      later(() => { yawn(); }, 700);
      later(() => { setPhase('pj'); nudge(true); }, 1900);
    });
  }

  const onResize = () => { if (act.sec.classList.contains('active')) layout(); };
  window.addEventListener('resize', onResize);

  A.SCENES.sleep = {
    enter(from) {
      brushFirst = from !== 'teeth' && TT.Needs.get('teeth') < 96;
      reset(); layout(); drawChars(); placeGirl();
      requestAnimationFrame(layout);
      walkIn();
      lastAct = performance.now();
      clearInterval(tickT); tickT = setInterval(idleLife, 1000);
    },
    leave() {
      gen++; timers.forEach(clearTimeout); timers = []; clearTimeout(exprT); clearInterval(tickT); lullStop(); endDream(); TT.Act.unhint();
      if (bookEl) { bookEl.remove(); bookEl = null; }
      drag = null;
    },
    render() { drawChars(); },
  };
  // handy for automated tests
  TT.bedDebug = () => ({ phase, pjOn, inBed, blanketT, teddyIn, page, lampOn, drowsy });
})(window.TT);
