/* Twirl Town - the school playground. A wide sunny yard to walk around (tap where to go, swipe to look around)
   with swings, a slide, monkey bars, a climbing wall with a bell, a see-saw, a roundabout, a sandpit, hopscotch
   and a ball field. School friends play by themselves, wave, invite her with thought clouds and join in.

   Speed on older iPads: every kid is drawn once per face/pose into 4 small SVG layers (back hair, two legs, body)
   that are only ever moved with CSS transforms, so walking, swinging and spinning never redraw a picture.
   One shared requestAnimationFrame loop, transform writes only when they change, no filters or masks. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { shade, HEART, STAR } = TT;
  const NS = 'http://www.w3.org/2000/svg';
  const O = c => shade(c, -0.3);

  /* ---------- tiny svg helpers ---------- */
  const sv = x => x ? ' ' + x : '';
  const pa = (d, f, s = 'none', w = 3, x = '') => `<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${sv(x)}/>`;
  const pao = (d, f, w = 3, x = '') => pa(d, f, O(f), w, x);
  const ci = (cx, cy, r, f, s = 'none', w = 3, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"${sv(x)}/>`;
  const cio = (cx, cy, r, f, w = 3, x = '') => ci(cx, cy, r, f, O(f), w, x);
  const el = (cx, cy, rx, ry, f, s = 'none', w = 3, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s}" stroke-width="${w}"${sv(x)}/>`;
  const elo = (cx, cy, rx, ry, f, w = 3, x = '') => el(cx, cy, rx, ry, f, O(f), w, x);
  const re = (x, y, w, h, rx, f, s = 'none', sw = 3, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" stroke="${s}" stroke-width="${sw}"${sv(x2)}/>`;
  const reo = (x, y, w, h, rx, f, sw = 3, x2 = '') => re(x, y, w, h, rx, f, O(f), sw, x2);
  const li = (d, s, w = 3, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${sv(x)}/>`;
  // a round painted pipe along a path (outline, colour, shine)
  const pipe = (d, col, w = 12) => li(d, O(col), w + 4) + li(d, col, w) + li(d, '#fff', Math.max(2, w * .22), 'opacity=".45" transform="translate(-1.5 -1.5)"');
  const at = (d, x, y, k, f, s = 'none', w = 0) => `<path d="${d}" transform="translate(${x} ${y}) scale(${k})" fill="${f}" stroke="${s}" stroke-width="${w / k}" stroke-linejoin="round"/>`;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const f1 = v => +(+v).toFixed(1);
  const now = () => performance.now();

  /* ---------- the yard (world units; the picture is W x H, kids walk around y 612-664) ---------- */
  const W = 3900, H = 700, SKY = 520, K = .34, HANDS = 80;          // SKY: extra sky above the yard, seen on tall phones          // K: kid size; HANDS: char-space y of the hands in the arms-up pose
  const UPK = (556 - HANDS) * K;                           // feet sit this far below the hands when hanging
  const DOOR = { x: 300, y: 614 };
  const SW = { seats: [{ px: 1060, py: 250, L: 266 }, { px: 1072, py: 240, L: 262 }] };   // front and back swing
  const SL = { x: 1330, rungs: [560, 520, 480, 440, 398], top: 398, P: [[1402, 396], [1476, 398], [1506, 578], [1628, 588]] };
  const MB = { x0: 1790, n: 7, gap: 50, y: 298, left: 1745 };
  const CL = { x: 2300, holds: [[2276, 412, 0], [2324, 370, 1], [2275, 328, 0], [2325, 288, 1]], deck: 298, bell: [2372, 192] };
  const SS = { x: 2640, y: 556, seat: 148, max: 13, a: 10 };
  const RD = { x: 2990, y: 590, r: 120, ride: 78, sq: .32, th: 0, w: 0, riders: [] };
  const SD = { x: 3290, y: 630, rx: 150, ry: 44, hx: 3318, hy: 642 };
  const HOPS = [{ x: 520, n: [1] }, { x: 570, n: [2] }, { x: 620, n: [3] }, { x: 670, n: [4, 5] }, { x: 720, n: [6] }, { x: 770, n: [7, 8] }];
  const HOP_Y = 642;
  const FD = { a: 3560, b: 3780, y: 642 };
  const bx = i => MB.x0 + i * MB.gap;

  /* ---------- little pictures for badges and thought clouds ---------- */
  const ic = s => `<svg class="yd-ic" viewBox="0 0 40 40">${s}</svg>`;
  const ICON = {
    hop: ic(re(3, 22, 10, 13, 2, '#fff3c4', '#b9a9d6', 2) + re(15, 22, 10, 13, 2, '#ffe3f1', '#b9a9d6', 2) + re(27, 15, 10, 9, 2, '#dff5ff', '#b9a9d6', 2) + re(27, 26, 10, 9, 2, '#e6ffe8', '#b9a9d6', 2) + li('M8,14 Q14,2 20,12', '#ff4fa3', 2.5) + ci(20, 13, 2.5, '#ff4fa3')),
    swing: ic(li('M9,6 L3,37 M9,6 L15,37', '#9b6bff', 3.4) + li('M31,6 L25,37 M31,6 L37,37', '#9b6bff', 3.4) + li('M8,6 H32', '#ff8fc7', 4.5) + li('M16,7 L13,27 M24,7 L27,27', '#9a8bb8', 2.2) + re(9, 26, 22, 5, 2.5, '#ffd24a', '#c99a1e', 1.6)),
    slide: '🛝',
    bars: ic(li('M5,37 V11 M35,37 V11', '#5aa9ff', 3.5) + li('M4,11 H36', '#7cc8ff', 4) + li('M11,11 l3,-5 M19,11 l3,-5 M27,11 l3,-5', '#ff8fc7', 2.6) + li('M15,12 L18,20 M25,12 L22,20', '#f1bf98', 2.4) + ci(20, 23, 5, '#f9d0b4', '#c98e66', 1.4) + li('M17,28 L20,36 L23,28', '#ff8fc7', 4)),
    climb: ic(re(8, 5, 24, 31, 4, '#c9a7ff', '#8a63f5', 2) + ci(14, 30, 3, '#ff8fc7') + ci(25, 24, 3, '#ffd24a') + ci(14, 17, 3, '#7de3c4') + ci(26, 10, 3, '#7cc8ff') + pa('M30,3 Q30,-1 34,-1 Q38,-1 38,3 L38,8 L30,8Z', '#ffd24a', '#c99a1e', 1.4, 'transform="translate(-2 3)"')),
    seesaw: ic(li('M3,24 L37,14', '#7cc8ff', 5) + pa('M14,37 L20,20 L26,37 Z', '#ff8fc7', '#d0569a', 1.6) + li('M8,22 V15 M32,16 V9', '#ff8fc7', 2.6)),
    round: ic(el(20, 28, 17, 7, '#ffd24a', '#c99a1e', 2) + pa('M5,28 L20,28 L32,23', 'none', '#ff8fc7', 3) + li('M20,28 V9', '#9b6bff', 3) + el(20, 9, 8, 3, 'none', '#ff4fa3', 2.5) + li('M6,37 Q20,42 34,37', '#ff4fa3', 2)),
    sand: '🏰',
    ball: '⚽',
  };
  // camera focus and where each badge floats (world units)
  const EQ = {
    hop: { x: 670, badge: [645, 556] },
    swing: { x: 1060, badge: [1060, 186] },
    slide: { x: 1470, badge: [1500, 370] },
    bars: { x: 1950, badge: [1950, 232] },
    climb: { x: 2300, badge: [2232, 236] },
    seesaw: { x: 2640, badge: [2640, 470] },
    round: { x: 2990, badge: [2990, 424] },
    sand: { x: 3290, badge: [3290, 546] },
    ball: { x: 3670, badge: [3670, 520] },
  };

  /* ================= the scene frame ================= */
  const act = TT.Act.scene('yard', { back: 'school' });
  const stage = act.stage, sec = act.sec;
  let world, bgSvg, doneBtn, built = false;
  let k = 1, oy = 0, viewW = 600, cam = 0, camFree = false, worldTf = '';
  let zoomEq = null;
  // [camera centre, world width that must fit] while playing on each piece
  const FIT = { hop: [() => me.x + 125, 330], swing: [1066, 430], slide: [1474, 400], bars: [1925, 385], climb: [2340, 300], seesaw: [2660, 420], round: [2975, 300], sand: [3290, 330], ball: [3670, 300] };   // hop: the camera runs along with her
  let raf = 0, lastT = 0, DT = 16, NOW = 0, visit = 0;
  let me = null, friends = [], game = null, invite = null, lastIn = 0, idleThink = 0, inviteAt = 0;
  const parts = [], rings = new Set(), glows = {};
  let laters = [];
  const later = (ms, fn) => laters.push([NOW + ms, fn]);
  let BALL = null, BELL = null, HEAP = null, PLANK = null, PLAT = null;

  TT.css(`
.yard { background: #8fd0ff; }
.yard .topbar { position: absolute; left: 0; right: 0; top: 0; z-index: 5; pointer-events: none; }
.yard .topbar > * { pointer-events: auto; }
.yard .stage { background: #6dbdf2; }
.yd-world { position: absolute; left: 0; top: 0; will-change: transform; }
.yd-bg { position: absolute; left: 0; top: 0; width: 100%; display: block; }
.yd-kid, .yd-body { position: absolute; left: 0; top: 0; width: 0; height: 0; will-change: transform; }
.yd-body svg { position: absolute; overflow: visible; pointer-events: none; }
.yd-body .yd-l, .yd-body .yd-r { will-change: transform; }
.yard .lid { animation: none; }
.yd-hit { position: absolute; cursor: pointer; }
.yd-tag { position: absolute; left: 0; transform: translate(-50%, -100%); white-space: nowrap; font-size: 15px; line-height: 1; padding: 3px 7px; border-radius: 14px; background: rgba(255, 255, 255, .85); pointer-events: none; }
.yd-tag i { font-style: normal; font-size: 11px; letter-spacing: -2px; margin-left: 3px; }
.yd-part { position: absolute; pointer-events: none; }
.yd-part.mov { will-change: transform; }
.yd-part svg { width: 100%; height: 100%; display: block; overflow: visible; }
.yd-ball { pointer-events: auto; cursor: pointer; }
/* her hand: a plain hand picture (no circles); the hint leaves a faded copy of it where it has to go */
.yd-ring { position: absolute; left: 0; top: 0; pointer-events: none; z-index: 600; display: grid; place-items: center; font-size: 40px; line-height: 1; text-shadow: 0 0 2px #fff, 0 0 2px #fff, 0 0 5px #ff5fa2; transition: opacity .3s ease; }
/* a faded outline of her, her hand, the ball or the castle, sitting where it has to go */
.yd-ghost { pointer-events: none !important; opacity: 0; transition: opacity .45s ease, transform .35s ease; filter: grayscale(.3) brightness(1.15) drop-shadow(0 0 1.5px #ff5fa2) drop-shadow(0 0 1.5px #ff5fa2); }
.yd-ghost, .yd-ghost * { animation: none !important; }
.yd-ghost.in { opacity: .4; }
.yd-ring.gone { opacity: 0; }
.yd-ring.yd-hopmk { z-index: 590; animation: ydhopmk .9s ease-in-out infinite alternate; }
@keyframes ydhopmk { to { scale: 1.2; } }
.lowfx .yd-ring.yd-hopmk { animation: none; }
.yd-hs { opacity: 0; transform: translateY(6px) scale(.7); transform-box: fill-box; transform-origin: 50% 100%; transition: opacity .4s ease, transform .4s cubic-bezier(.3, 1.5, .6, 1); }
.yd-hs.on { opacity: 1; transform: none; }
.tool.yd-gone { opacity: 0; transition: opacity .3s ease; pointer-events: none; }
.yd-badge { transition: opacity .35s ease; }
.yd-badge { position: absolute; width: 60px; height: 60px; margin: -30px 0 0 -30px; border-radius: 50%; background: #fff; border: 4px solid #ffb3d9; display: grid; place-items: center; font-size: 32px; line-height: 1; z-index: 550; cursor: pointer; box-shadow: 0 4px 10px rgba(120, 60, 140, .22); }
.yd-badge .yd-ic { width: 42px; height: 42px; }
.yd-badge.want { border-color: #ff4f8b; animation: ydwant .75s ease-in-out infinite; }
.yd-badge.gone { opacity: 0; pointer-events: none; }
.yd-badge.door { background: #7cc8ff; border-color: #fff; color: #fff; }
.yd-badge.door .ic { width: 62%; height: 62%; }
@keyframes ydwant { 50% { transform: translateY(-10px) scale(1.16); } }
.yd-ic { width: 1.1em; height: 1.1em; display: inline-block; vertical-align: -.2em; }
.yd-em { z-index: 700 !important; }
.yd-em.sm span { font-size: 26px; padding: 4px 10px; }
.yd-done { position: absolute; right: calc(env(safe-area-inset-right) + 16px); bottom: calc(env(safe-area-inset-bottom) + 18px); width: 78px; height: 78px; border-radius: 50%; border: 5px solid #fff; background: #5fd38a; color: #fff; box-shadow: 0 6px 0 #33a862, 0 8px 18px rgba(40, 120, 70, .3); z-index: 20; display: grid; place-items: center; padding: 0; cursor: pointer; opacity: 0; visibility: hidden; transform: scale(.6); transition: opacity .3s ease, transform .3s ease, visibility 0s linear .3s; }
.yd-done.on { opacity: 1; visibility: visible; transform: none; transition: opacity .3s ease, transform .3s cubic-bezier(.3, 1.5, .6, 1); }
.yd-done .ic { width: 64%; height: 64%; stroke-width: 3.6; }
.yd-done.glowing { animation: ydwant .8s ease-in-out infinite; }
.yd-done:active { transform: translateY(4px); box-shadow: 0 2px 0 #33a862; }
.yd-bell.ring svg { animation: ydbell .9s ease; transform-origin: 50% 0; }
@keyframes ydbell { 15% { transform: rotate(26deg); } 35% { transform: rotate(-22deg); } 55% { transform: rotate(14deg); } 75% { transform: rotate(-8deg); } }
.yd-heap.pat svg { animation: ydpat .3s ease; transform-origin: 50% 100%; }
@keyframes ydpat { 40% { transform: scale(1.08, .9); } }
.yd-spade.tool { z-index: 30; }
.yd-ring.grab { z-index: 620; }
.yard .steps { gap: 5px; }
.yard .steps i { width: 36px; height: 36px; font-size: 19px; }
.yard .steps i.done::after { margin: 20px 0 0 20px; }
@media (max-aspect-ratio: 3/4) { .yd-done { top: calc(env(safe-area-inset-top) + 86px); bottom: auto; } }
@media (max-width: 480px) { .yard .steps { gap: 3px; margin-left: 2px; } .yard .steps i { width: 31px; height: 31px; font-size: 16px; } .yard .steps i.done::after { margin: 17px 0 0 17px; font-size: 12px; } }
.yd-bi { display: grid; place-items: center; width: 100%; height: 100%; animation: ydbob 2.6s ease-in-out infinite; }
@keyframes ydbob { 50% { transform: translateY(-4px) rotate(-4deg); } }
.yd-bell svg { animation: ydsway 3.2s ease-in-out infinite; transform-origin: 50% 0; }
@keyframes ydsway { 50% { transform: rotate(5deg); } }
.yd-fly { position: absolute; margin: -17px 0 0 -17px; pointer-events: none; z-index: 520; animation: ydfly 11s ease-in-out infinite; }
.yd-fly i { display: block; width: 100%; height: 100%; animation: ydflap .26s ease-in-out infinite alternate; }
.yd-fly svg { width: 100%; height: 100%; display: block; }
@keyframes ydfly { 0%, 100% { transform: translate(0, 0); } 20% { transform: translate(60px, -40px); } 45% { transform: translate(120px, -10px); } 70% { transform: translate(50px, -70px); } 85% { transform: translate(-20px, -30px); } }
@keyframes ydflap { to { transform: scaleX(.35); } }
.yd-cup, .yd-whistle { position: absolute; pointer-events: none; }
.yd-cup svg, .yd-whistle svg { position: absolute; inset: 0; width: 100%; height: 100%; display: block; overflow: visible; }
.yd-cup.off { opacity: 0; }
.yd-steam { position: absolute; inset: 0; display: block; animation: ydsteam 2.4s ease-in-out infinite; }
@keyframes ydsteam { 0% { opacity: .2; transform: translateY(2px); } 50% { opacity: 1; } 100% { opacity: 0; transform: translateY(-7px); } }
.yd-whistle { opacity: 0; }
.yd-whistle.on { opacity: 1; animation: ydblow .16s ease-in-out infinite alternate; }
@keyframes ydblow { to { transform: translateX(2px) scale(1.06); } }
.lowfx .yd-bi, .lowfx .yd-bell svg, .lowfx .yd-fly i, .lowfx .yd-steam, .lowfx .yd-whistle.on { animation: none; }
.lowfx .yd-fly { animation-duration: 22s; }
.lowfx .yd-badge.want { animation: none; transform: scale(1.12); }
`);

  /* ================= the picture ================= */
  function tree(x, y, s, c1 = '#7fd18b', c2 = '#69c27a') {
    return `<g transform="translate(${x} ${y}) scale(${s})">` + pao('M-12,0 L-9,-120 L9,-120 L12,0 Z', '#b98560') +
      cio(-40, -140, 46, c2, 3) + cio(40, -140, 46, c2, 3) + cio(0, -185, 56, c1, 3) + cio(-28, -112, 36, c1, 3) + cio(30, -110, 38, c1, 3) +
      el(-12, -205, 20, 12, '#fff', 'none', 0, 'opacity=".25"') + ci(-36, -150, 6, '#ff8fc7') + ci(28, -170, 6, '#ff8fc7') + ci(8, -122, 5, '#ffd24a') + `</g>`;
  }
  const cloud = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".95"><ellipse cx="0" cy="0" rx="60" ry="22"/><ellipse cx="-22" cy="-14" rx="30" ry="22"/><ellipse cx="18" cy="-20" rx="34" ry="26"/></g>`;
  const flower = (x, y, col) => li(`M${x},${y} L${x},${y + 14}`, '#5fb36c', 2.5) + at(TT.FLOWER, x, y, 7, col, O(col), 1.2) + ci(x, y, 2.6, '#ffd24a');
  const tuft = (x, y) => li(`M${x - 6},${y} L${x - 3},${y - 9} M${x},${y} L${x},${y - 12} M${x + 6},${y} L${x + 3},${y - 9}`, '#7ccb6b', 2.4);

  function school() {
    let s = '';
    s += reo(-20, 204, 452, 400, 0, '#f6b3a0', 4);
    for (let y = 232, r = 0; y < 600; y += 28, r++) {
      s += li(`M-20,${y} L430,${y}`, '#ec9d88', 2, 'opacity=".55"');
      for (let x = (r % 2) * 30 - 20; x < 430; x += 60) s += li(`M${x},${y} L${x},${y + 28}`, '#ec9d88', 2, 'opacity=".4"');
    }
    s += pao('M-34,212 L215,112 L466,212 Z', '#8fd0ff', 4);
    s += reo(180, 44, 70, 88, 4, '#fff4e0', 4) + pao('M168,50 L215,6 L262,50 Z', '#ff9a3c', 4);
    s += ci(215, 86, 22, '#fff', '#c96a55', 4) + li('M215,86 L215,72 M215,86 L226,90', '#5a4a6a', 3);
    s += li('M215,6 L215,-18', '#8a6a9e', 3) + pa('M217,-18 L240,-11 L217,-4 Z', '#ff4fa3');
    const win = (x, y, doodle) => reo(x, y, 92, 82, 10, '#cfeeff', 4) + li(`M${x + 46},${y} L${x + 46},${y + 82} M${x},${y + 41} L${x + 92},${y + 41}`, '#e9a08c', 4) + doodle(x + 23, y + 21) + reo(x - 6, y + 80, 104, 10, 4, '#fff4e0', 2);
    s += win(26, 248, (x, y) => at(HEART, x, y, 16, '#ff6fa8')) + win(168, 248, (x, y) => at(STAR, x, y, 12, '#ffd24a', '#e0a526', 1.5)) + win(310, 248, (x, y) => at(TT.FLOWER, x, y, 12, '#c9a7ff'));
    s += win(26, 398, (x, y) => ci(x, y, 9, '#ffcf4a')) + win(138, 398, (x, y) => at(HEART, x, y, 14, '#7cc8ff'));
    // the door back in
    s += `<g data-door="1">` + reo(246, 446, 108, 158, 12, '#ffd24a', 4) + reo(256, 458, 42, 146, 6, '#7cc8ff', 3) + reo(302, 458, 42, 146, 6, '#7cc8ff', 3) +
      ci(277, 494, 11, '#e8f7ff', '#4a96f0', 2.5) + ci(323, 494, 11, '#e8f7ff', '#4a96f0', 2.5) + ci(292, 540, 4, '#ffd24a') + ci(308, 540, 4, '#ffd24a') +
      re(236, 380, 128, 240, 0, 'transparent', 'none', 0) + `</g>`;
    s += reo(232, 598, 136, 12, 4, '#e3d6f2', 2);
    return s;
  }

  function bgMarkup() {
    let s = `<defs><linearGradient id="ydSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fc6f5"/><stop offset="1" stop-color="#e6f6ff"/></linearGradient></defs>`;
    s += `<rect x="-10" y="${-SKY - 10}" width="${W + 20}" height="${SKY + 20}" fill="#7fc6f5"/><rect x="-10" y="-10" width="${W + 20}" height="580" fill="url(#ydSky)"/>`;
    // high sky (tall phone screens): clouds, a rainbow, balloons and birds
    for (let i = 0; i < 12; i++) s += cloud(120 + i * 330 + (i % 2) * 90, -380 + (i % 3) * 110, .9 + (i % 2) * .3);
    [[900, -170], [2450, -200], [3500, -160]].forEach(([x, y]) => { ['#ff8fa3', '#ffc078', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'].forEach((c, j) => { s += `<path d="M${x - 260 + j * 14},${y + 120} A${246 - j * 14},${200 - j * 14} 0 0 1 ${x + 260 - j * 14},${y + 120}" fill="none" stroke="${c}" stroke-width="14" opacity=".55"/>`; }); s += cloud(x - 236, y + 118, .9) + cloud(x + 236, y + 118, .9); });
    [[420, -250, '#ff8fc7'], [1500, -300, '#c9a7ff'], [1960, -200, '#7de3c4'], [3020, -280, '#ffd24a'], [3720, -330, '#ff8fc7']].forEach(([x, y, c]) => { s += li(`M${x},${y + 36} q-8,30 4,60`, '#fff', 2) + elo(x, y, 24, 30, c, 2.5) + pa(`M${x - 5},${y + 30} L${x + 5},${y + 30} L${x},${y + 37}Z`, O(c)) + el(x - 8, y - 10, 6, 10, '#fff', 'none', 0, 'opacity=".5"'); });
    for (let i = 0; i < 9; i++) { const x = 300 + i * 420 + (i % 3) * 40, y = -60 - (i % 4) * 70; s += li(`M${x - 12},${y} q6,-8 12,0 q6,-8 12,0`, '#5a6a8a', 2.5); }
    // sun and clouds
    s += `<g transform="translate(640 92)">` + Array.from({ length: 10 }, (_, i) => `<path d="M0,-58 L0,-72" transform="rotate(${i * 36})" stroke="#ffcf4a" stroke-width="6" stroke-linecap="round"/>`).join('') + cio(0, 0, 44, '#ffe066', 4) + ci(-14, -4, 4, '#c99a1e') + ci(14, -4, 4, '#c99a1e') + li('M-12,12 Q0,22 12,12', '#c99a1e', 3.5) + `</g>`;
    for (let i = 0; i < 13; i++) s += cloud(220 + i * 300 + (i % 2) * 70, 70 + (i % 3) * 38, .8 + (i % 3) * .2);
    // far hills
    let hill = 'M-10,500'; for (let x = -10; x <= W + 200; x += 200) hill += ` Q${x + 100},${452 + (x / 200 % 2) * 22} ${x + 200},500`;
    s += pa(hill + ` L${W + 10},580 L-10,580 Z`, '#cdeebb') + pa(hill.replace(/,500/g, ',520').replace(/Q(\d+),(\d+)/g, (m, a, b) => `Q${+a + 80},${+b + 30}`) + ` L${W + 10},580 L-10,580 Z`, '#bde7a8');
    // trees behind the fence
    [[470, .92], [1690, 1.08], [2450, 1], [2810, .9], [3140, 1.02], [3470, 1.1], [3880, .95]].forEach(([x, k2], i) => { s += tree(x, 560, k2, i % 2 ? '#86d694' : '#7fd18b'); });
    // fence
    s += li(`M440,508 L${W},508 M440,546 L${W},546`, '#e3c6ec', 9) + li(`M440,508 L${W},508 M440,546 L${W},546`, '#fff7fc', 5);
    for (let x = 452; x < W; x += 46) s += pao(`M${x - 8},566 L${x - 8},492 L${x},480 L${x + 8},492 L${x + 8},566 Z`, '#fff4fb', 2.5);
    // grass
    s += `<rect x="-10" y="556" width="${W + 20}" height="160" fill="#a8e392"/><rect x="-10" y="556" width="${W + 20}" height="8" fill="#93d67e"/>`;
    const rnd = TT.H.rnd(7);
    for (let i = 0; i < 110; i++) s += tuft(Math.round(rnd() * W), Math.round(574 + rnd() * 120));
    for (let i = 0; i < 46; i++) { const x = Math.round(440 + rnd() * (W - 460)); s += flower(x, 562 + Math.round(rnd() * 8), pick(['#ff8fc7', '#fff', '#c9a7ff', '#ffd24a'])); }
    // soft mats under the play things
    [[1060, 612, 210], [1470, 606, 200], [1950, 612, 220], [2300, 612, 120], [2640, 608, 200], [2990, 616, 150], [3670, 650, 190]].forEach(([x, y, rx]) => { s += el(x, y, rx, 16, '#ffe0cc', 'none', 0, 'opacity=".75"'); });
    s += school();

    /* hopscotch, chalked on a little patch */
    s += `<g data-eq="hop">` + reo(466, 598, 362, 92, 30, '#d9d2e8', 2);
    const chalk = ['#ffe3f1', '#fff3c4', '#dff5ff', '#e6ffe8'];
    const sq = (x, y, w, h, n) => re(x, y, w, h, 3, chalk[n % 4], '#fff', 3.5) + `<text x="${x + w / 2}" y="${y + h / 2 + 8}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="${h > 50 ? 26 : 20}" fill="#fff" stroke="#b9a9d6" stroke-width="1.4" paint-order="stroke">${n}</text>`;
    HOPS.forEach(h => { if (h.n.length > 1) s += sq(h.x - 24, 606, 48, 36, h.n[0]) + sq(h.x - 24, 642, 48, 36, h.n[1]); else s += sq(h.x - 24, 606, 48, 72, h.n[0]); });
    s += li('M800,622 Q816,642 800,662', '#fff', 3.5) + `</g>`;

    /* swings (side view: an A-frame with a front and a back swing) */
    s += `<g data-eq="swing">` + pipe('M984,598 L1072,236', '#c3a6ff', 10) + pipe('M1180,598 L1072,236', '#c3a6ff', 10);
    s += pipe('M960,604 L1060,244', '#9b6bff', 12) + pipe('M1160,604 L1060,244', '#9b6bff', 12) + pipe('M1000,460 L1120,460', '#9b6bff', 9);
    s += cio(1072, 238, 11, '#ffb3d9', 3) + cio(1060, 246, 14, '#ff8fc7', 3) + el(960, 606, 14, 6, '#7a5bd0') + el(1160, 606, 14, 6, '#7a5bd0');
    s += re(900, 220, 320, 400, 0, 'transparent', 'none', 0) + `</g>`;

    /* slide with a ladder */
    s += `<g data-eq="slide">` + pipe('M1400,412 L1400,604', '#9b6bff', 10) + pipe('M1530,520 L1530,604', '#9b6bff', 9);
    s += pipe('M1305,604 L1305,364', '#ff9a3c', 10) + pipe('M1355,604 L1355,364', '#ff9a3c', 10);
    [560, 520, 480, 440].forEach(y => { s += pipe(`M1307,${y} L1353,${y}`, '#ffe066', 8); });
    s += pipe('M1355,398 L1355,362 L1404,362 L1404,398', '#ff9a3c', 7);
    s += reo(1296, 398, 114, 14, 7, '#9b6bff', 3);
    const chute = `M${SL.P[0].join(',')} C${SL.P[1].join(',')} ${SL.P[2].join(',')} ${SL.P[3].join(',')} L1652,590`;
    s += li(chute, '#e0a526', 36) + li(chute, '#ffd24a', 29) + li(chute, '#fff6c8', 6, 'transform="translate(0 -8)" opacity=".9"') + li(chute, '#ffb800', 5, 'transform="translate(0 12)" opacity=".7"');
    s += re(1290, 350, 380, 260, 0, 'transparent', 'none', 0) + `</g>`;

    /* monkey bars, a little ladder on the left */
    s += `<g data-eq="bars">` + pipe('M1776,592 L1776,284', '#9fd0ff', 9) + pipe('M2156,592 L2156,284', '#9fd0ff', 9) + pipe(`M1776,284 L2156,284`, '#bfe0ff', 8);
    s += pipe('M1722,604 L1722,300', '#5aa9ff', 10) + pipe('M1762,604 L1762,300', '#5aa9ff', 10) + pipe('M2140,604 L2140,300', '#5aa9ff', 10);
    [560, 515, 470, 425, 380, 340].forEach(y => { s += pipe(`M1724,${y} L1760,${y}`, '#ffe066', 7); });
    const BC = ['#ff8fc7', '#ffd24a', '#7de3c4', '#c9a7ff', '#ffb38a', '#7cc8ff', '#ff8fc7'];
    for (let i = 0; i < MB.n; i++) s += pipe(`M${bx(i)},300 L${bx(i) + 16},284`, BC[i], 8);
    s += pipe(`M1722,300 L2140,300`, '#7cc8ff', 10);
    s += re(1710, 260, 460, 350, 0, 'transparent', 'none', 0) + `</g>`;

    /* climbing wall with a deck and a bell */
    s += `<g data-eq="climb">` + pipe('M2214,604 L2214,292', '#7a5bd0', 12) + pipe('M2386,604 L2386,292', '#7a5bd0', 12);
    s += reo(2222, 300, 156, 304, 10, '#c9a7ff', 3);
    for (let x = 2261; x < 2370; x += 39) s += li(`M${x},304 L${x},600`, '#b391f5', 2.5);
    const HC = ['#ff8fc7', '#ffd24a', '#7de3c4', '#7cc8ff', '#ffb38a'];
    const decor = [[2240, 560], [2352, 540], [2300, 500], [2246, 470], [2356, 450], [2300, 430], [2352, 340], [2244, 300], [2300, 560]];
    decor.forEach(([x, y], i) => { s += elo(x, y, 9, 7, HC[i % 5], 2); });
    CL.holds.forEach(([x, y], i) => { s += pao(`M${x - 11},${y + 4} Q${x - 10},${y - 9} ${x},${y - 10} Q${x + 11},${y - 9} ${x + 11},${y + 4} Q${x},${y + 10} ${x - 11},${y + 4} Z`, HC[i % 5], 2.5); });
    s += pipe('M2206,290 L2206,252 L2404,252 L2404,290', '#ff8fc7', 6) + reo(2198, 290, 214, 14, 7, '#9b6bff', 3);
    s += pipe('M2398,290 L2398,176 L2366,176', '#ff8fc7', 8);
    s += re(2196, 160, 224, 450, 0, 'transparent', 'none', 0) + `</g>`;

    /* see-saw stand */
    s += `<g data-eq="seesaw">` + el(2490, 606, 46, 9, '#ffd0b8') + el(2790, 606, 46, 9, '#ffd0b8') + pao('M2614,606 L2640,550 L2666,606 Z', '#ff8fc7', 3) + re(2460, 500, 360, 116, 0, 'transparent', 'none', 0) + `</g>`;
    /* roundabout base */
    s += `<g data-eq="round">` + el(RD.x, RD.y + 22, 134, 22, '#000', 'none', 0, 'opacity=".08"') + pao(`M${RD.x - 120},${RD.y} L${RD.x - 120},${RD.y + 12} A120,38 0 0 0 ${RD.x + 120},${RD.y + 12} L${RD.x + 120},${RD.y} Z`, '#7a5bd0', 3) + re(RD.x - 135, RD.y - 130, 270, 190, 0, 'transparent', 'none', 0) + `</g>`;
    /* sandpit */
    s += `<g data-eq="sand">` + elo(SD.x, SD.y, SD.rx + 12, SD.ry + 10, '#d9a066', 3) + el(SD.x, SD.y + 1, SD.rx, SD.ry, '#f9dd9e');
    for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()); s += ci(f1(SD.x + Math.cos(a) * r * (SD.rx - 14)), f1(SD.y + Math.sin(a) * r * (SD.ry - 8)), 2, '#e6c27a'); }
    s += `<g transform="translate(3426 640)">` + pao('M-16,-26 L16,-26 L12,6 L-12,6 Z', '#ff8fc7', 2.5) + li('M-14,-26 Q0,-48 14,-26', '#d0569a', 2.5) + `</g>`;
    s += at(STAR, 3176, 616, 7, '#ffb38a', '#e0855a', 1.2) + ci(3240, 652, 5, '#fff', '#e6c27a', 1.5);
    s += re(SD.x - SD.rx - 12, SD.y - 60, SD.rx * 2 + 24, 112, 0, 'transparent', 'none', 0) + `</g>`;
    /* ball field: a little goal */
    s += pipe('M3830,630 L3830,560 L3880,560 L3880,630', '#fff', 7) + li('M3836,566 L3874,624 M3874,566 L3836,624', '#e6f6ff', 2);
    return s;
  }

  /* moving parts: drawn once, then only rotated or moved */
  const seatSvg = L => li(`M-5,2 L-24,${L}`, '#9a8bb8', 3.2, 'stroke-dasharray="7 3.5"') + li(`M5,2 L24,${L}`, '#9a8bb8', 3.2, 'stroke-dasharray="7 3.5"') + cio(0, 2, 6, '#ffb3d9', 2.5) + reo(-32, L - 5, 64, 13, 6, '#ffd24a', 3);
  const plankSvg = () => pipe('M-128,-8 L-128,-36 M-136,-36 L-120,-36', '#ff8fc7', 5) + pipe('M128,-8 L128,-36 M120,-36 L136,-36', '#ff8fc7', 5) +
    reo(-172, -8, 344, 15, 7, '#7cc8ff', 3) + reo(-168, -14, 40, 9, 4, '#ff8fc7', 2) + reo(128, -14, 40, 9, 4, '#ff8fc7', 2) + cio(0, 0, 8, '#ffd24a', 2.5);
  const platSvg = () => {
    const C = ['#ff8fc7', '#ffd24a', '#7cc8ff', '#c9a7ff', '#7de3c4', '#ffb38a'], R = RD.r;
    let s = ci(0, 0, R + 3, '#7a5bd0');
    for (let i = 0; i < 6; i++) { const a0 = i * Math.PI / 3, a1 = a0 + Math.PI / 3; s += pa(`M0,0 L${f1(Math.cos(a0) * R)},${f1(Math.sin(a0) * R)} A${R},${R} 0 0 1 ${f1(Math.cos(a1) * R)},${f1(Math.sin(a1) * R)} Z`, C[i], '#fff', 4); }
    return s + ci(0, 0, R, 'none', '#7a5bd0', 6) + cio(0, 0, 24, '#fff', 4) + at(HEART, 0, 0, 22, '#ff6fa8');
  };
  const poleSvg = () => pipe('M0,0 L0,-96', '#9b6bff', 10) + el(0, -98, 34, 10, 'none', O('#ff4fa3'), 9) + el(0, -98, 34, 10, 'none', '#ff4fa3', 5) + li('M-34,-98 L-20,-4 M34,-98 L20,-4', '#ff8fc7', 4, 'opacity=".8"');
  const bellSvg = () => li('M0,0 L0,10', '#c99a1e', 3) + pao('M-15,38 Q-16,10 0,10 Q16,10 15,38 L20,42 L-20,42 Z', '#ffd24a', 3) + li('M-7,18 Q-9,28 -8,34', '#fff6c8', 3) + cio(0, 45, 5, '#ffb800', 2);
  const ballSvg = () => cio(0, 0, 16, '#ff8fc7', 2.5) + pa('M-16,0 Q0,-9 16,0 M0,-16 Q-8,0 0,16', 'none', '#fff', 3) + ci(-6, -7, 3, '#fff', 'none', 0, 'opacity=".7"');
  function heapSvg(st) {
    const sand = '#f2c97a', dk = O(sand);
    let s = pa('M-66,0 Q-58,-44 0,-50 Q58,-44 66,0 Z', sand, dk, 3);
    if (st >= 1) s += pa('M-20,-44 L-20,-86 L-12,-86 L-12,-78 L-4,-78 L-4,-86 L4,-86 L4,-78 L12,-78 L12,-86 L20,-86 L20,-44 Z', sand, dk, 3) + pa('M-6,-44 L-6,-58 Q0,-66 6,-58 L6,-44 Z', '#c98a4a');
    if (st >= 2) s += [-46, 46].map(x => pa(`M${x - 14},-14 L${x - 14},-56 L${x - 8},-56 L${x - 8},-50 L${x - 2},-50 L${x - 2},-56 L${x + 2},-56 L${x + 2},-50 L${x + 8},-50 L${x + 8},-56 L${x + 14},-56 L${x + 14},-14 Z`, sand, dk, 3)).join('');
    if (st >= 3) s += li('M0,-86 L0,-118', '#8a6a9e', 3) + pa('M1,-118 L24,-110 L1,-102 Z', '#ff4fa3', '#c2185b', 2) + at(STAR, -46, -30, 6, '#ffb38a', '#e0855a', 1) + ci(46, -30, 5, '#fff', '#e6c27a', 1.5) + at(HEART, 0, -26, 9, '#ff8fc7');
    return s;
  }
  const SPADE = `<svg viewBox="0 0 100 100"><path d="M66,8 L50,56" stroke="#c98a4a" stroke-width="9" stroke-linecap="round"/><rect x="58" y="0" width="22" height="11" rx="5.5" transform="rotate(18 69 5)" fill="#ff8fc7" stroke="#d0569a" stroke-width="2.5"/><path d="M34,54 Q50,44 64,56 L60,82 Q46,98 30,80 Z" fill="#7cc8ff" stroke="#4a96f0" stroke-width="3" stroke-linejoin="round"/><path d="M40,60 L38,76" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>`;

  /* ================= layers ================= */
  function part(cls, x, y, w, h, ox, oy, inner, z) {
    const d = document.createElement('div'); d.className = 'yd-part ' + cls;
    d.innerHTML = `<svg viewBox="${-ox} ${-oy} ${w} ${h}">${inner}</svg>`;
    d.style.zIndex = z; world.appendChild(d);
    const o = { el: d, x, y, w, h, ox, oy, tf: '', set(tf) { if (tf !== o.tf) { o.tf = tf; d.style.transform = tf; } } };
    parts.push(o); placePart(o); return o;
  }
  function placePart(o) {
    const s = o.el.style; s.left = (o.x - o.ox) * k + 'px'; s.top = (o.y - o.oy) * k + 'px';
    s.width = o.w * k + 'px'; s.height = o.h * k + 'px'; s.transformOrigin = `${o.ox * k}px ${o.oy * k}px`;
  }
  // a hand marker (✋) that shows the next thing to touch; it fades away rather than vanishing
  function ring(wx, wy, size = 70, cls = '') {
    const d = document.createElement('div'); d.className = 'yd-ring ' + cls; world.appendChild(d);
    const o = {
      el: d, x: wx, y: wy, size,
      at(x, y) { o.x = x; o.y = y; const sz = f1(Math.max(58, o.size * Math.min(1.1, k))), tf = `translate3d(${f1(x * k - sz / 2)}px,${f1(y * k - sz / 2)}px,0)`; if (sz !== o.sz) { o.sz = sz; d.style.width = d.style.height = sz + 'px'; } if (tf !== o.tf) { o.tf = tf; d.style.transform = tf; } return o; },
      show(on) { d.classList.toggle('gone', !on); },
      kill() { rings.delete(o); clearTimeout(o.t); d.classList.add('gone'); setTimeout(() => d.remove(), 350); },
    };
    rings.add(o); return o.at(wx, wy);
  }
  // a faded hand that waits where her hand has to go (fades in after half a second)
  function handGhost(wx, wy) { const o = ring(wx, wy, 56, 'grab yd-ghost'); o.el.textContent = '✋'; o.t = setTimeout(() => o.el.classList.add('in'), 500); o.follow = T => o.at(T.x, T.y); return o; }
  /* A faded copy of something (her, the ball) where it has to go. src() gives the element to copy,
     place() gives { tf, z } in px. It is copied again after a resize so it keeps her size. */
  const ghosts = new Set();
  function ghost(src, place) {
    const o = {
      el: null, tf: '',
      make() {
        const d = src().cloneNode(true); d.classList.add('yd-ghost'); d.classList.remove('want', 'gone', 'mov');
        d.querySelectorAll('.yd-hit, .yd-tag').forEach(n => n.remove()); delete d.dataset.eq; delete d.dataset.kid;
        if (o.el) { if (o.el.classList.contains('in')) d.classList.add('in'); o.el.replaceWith(d); } else world.appendChild(d);
        o.el = d; o.tf = ''; return o.at();
      },
      at() { const p = place(); if (p.tf !== o.tf) { o.tf = p.tf; o.el.style.transform = p.tf; } if (p.z) o.el.style.zIndex = p.z; return o; },
      follow() { o.at(); },
      show(on) { clearTimeout(o.t); o.el.classList.toggle('in', !!on); },
      kill() { clearTimeout(o.t); ghosts.delete(o); const d = o.el; d.classList.remove('in'); setTimeout(() => d.remove(), 450); },
    };
    o.make(); ghosts.add(o); o.t = setTimeout(() => o.el.classList.add('in'), 500);
    return o;
  }
  // her transform as if she stood (or sat, ay 345) at x, y
  const kidTfAt = (kd, x, y, rot = 0, ay = 556) => `translate3d(${f1(x * k)}px,${f1(y * k)}px,0)` + (rot ? ` rotate(${f1(rot)}deg)` : '') + (ay !== 556 ? ` translateY(${f1((556 - ay) * K * k * (kd.sc || 1))}px)` : '');
  const ghostKid = (kd, at) => ghost(() => kd.el, () => { const p = at(); return { tf: kidTfAt(kd, p.x, p.y, p.rot || 0, p.ay || 556), z: String(100 + Math.round(p.y / 2)) }; });
  const ghostBall = at => ghost(() => BALL.part.el, () => { const p = at(); return { tf: `translate3d(${f1(p.x * k)}px,${f1(p.y * k)}px,0)`, z: '640' }; });
  const FLIES = [[640, 560, '#ff9fd0'], [1900, 520, '#a98bff'], [3150, 540, '#ffc94a'], [3650, 560, '#7cc8ff']];
  const flySvg = c => `<svg viewBox="-20 -20 40 40"><path d="M0,0 C-6,-18 -20,-16 -16,-4 C-14,4 -6,4 0,0 C-8,6 -14,16 -6,16 C-2,16 0,8 0,0 Z" fill="${c}" stroke="${O(c)}" stroke-width="1.6"/><path d="M0,0 C6,-18 20,-16 16,-4 C14,4 6,4 0,0 C8,6 14,16 6,16 C2,16 0,8 0,0 Z" fill="${c}" stroke="${O(c)}" stroke-width="1.6"/><path d="M0,-6 L0,10" stroke="#6b4a7a" stroke-width="3" stroke-linecap="round"/></svg>`;
  function placeBadge(b) { b.style.left = b._x * k + 'px'; b.style.top = b._y * k + 'px'; }

  function build() {
    built = true;
    stage.innerHTML = `<div class="yd-world"><svg class="yd-bg" viewBox="0 ${-SKY} ${W} ${H + SKY}" preserveAspectRatio="none"></svg></div><button class="yd-done" aria-label="Done">${TT.icon('check')}</button>`;
    world = stage.querySelector('.yd-world'); bgSvg = stage.querySelector('.yd-bg'); doneBtn = stage.querySelector('.yd-done');
    bgSvg.innerHTML = bgMarkup();
    TT.Defs.add('ydrigclips', `<clipPath id="ydrigU"><rect x="-200" y="-300" width="700" height="647"/></clipPath><clipPath id="ydrigL"><rect x="-200" y="343" width="350.5" height="500"/></clipPath><clipPath id="ydrigR"><rect x="149.5" y="343" width="350" height="500"/></clipPath>`);
    SW.seats.forEach((st, i) => { st.part = part('mov yd-seat', st.px, st.py, 80, st.L + 30, 40, 2, seatSvg(st.L), 300 - i); st.A = 0; st.ph = i * 2.6; st.r = 0; });
    PLANK = part('mov yd-plank', SS.x, SS.y, 360, 70, 180, 46, plankSvg(), 300);
    PLAT = part('mov yd-plat', RD.x, RD.y, 252, 252, 126, 126, platSvg(), 300);
    part('yd-pole', RD.x, RD.y, 90, 120, 45, 112, poleSvg(), 100 + Math.round(RD.y / 2));
    BELL = part('yd-bell', CL.bell[0], CL.bell[1], 50, 56, 25, 2, bellSvg(), 300);
    BELL.el.addEventListener('animationend', e => { if (e.animationName === 'ydbell') BELL.el.classList.remove('ring'); });
    HEAP = part('mov yd-heap', SD.hx, SD.hy, 150, 130, 75, 122, heapSvg(0), 100 + Math.round(SD.hy / 2) + 3);
    BALL = { part: part('mov yd-ball', 0, 0, 40, 40, 20, 20, ballSvg(), 420), x: FD.a + 60, y: FD.y + 4, held: null, spin: 0, z: '' };
    BALL.part.el.dataset.eq = 'ball';
    for (const id in EQ) {
      const b = document.createElement('div'); b.className = 'yd-badge'; b.dataset.eq = id; b.innerHTML = `<span class="yd-bi" style="animation-delay:${(-Object.keys(EQ).indexOf(id) * .37).toFixed(2)}s">${ICON[id]}</span>`;
      b._x = EQ[id].badge[0]; b._y = EQ[id].badge[1]; world.appendChild(b); EQ[id].el = b;
    }
    FLIES.forEach((f, i) => { const d = document.createElement('div'); d.className = 'yd-fly'; d.style.animationDelay = (-i * 2.3) + 's'; d.innerHTML = `<i style="animation-delay:${-i * .13}s">${flySvg(f[2])}</i>`; world.appendChild(d); f.el = d; });
    const d = document.createElement('div'); d.className = 'yd-badge door'; d.dataset.door = '1'; d.innerHTML = TT.icon('back');
    d._x = DOOR.x; d._y = 404; world.appendChild(d); EQ.door = { el: d };
    doneBtn.addEventListener('click', e => { e.stopPropagation(); Sfx.tap(); if (!game) return; if (!game.live) quitGame(); else { game.quit = true; game.quitAt = NOW; } TT.Act.unhint(); });
    if (window.ResizeObserver) new ResizeObserver(() => { if (sec.classList.contains('active')) layout(); }).observe(stage);
    bindInput();
  }

  function layout() {
    const sw = stage.clientWidth, sh = stage.clientHeight; if (!sw || !sh) return;
    // phones in portrait: zoom in so the ground and the kids fill the screen (about 300 world units across);
    // during a game, zoom out just enough for that piece of equipment to fit
    const f = game && game.live && FIT[game.eq], kb = Math.min(sh / H, sw / 300);
    k = f ? Math.min(kb, sw / f[1]) : kb; zoomEq = f ? game.eq : null;
    oy = Math.max(0, sh - H * k); viewW = sw / k;
    world.style.width = W * k + 'px'; world.style.height = H * k + 'px';
    bgSvg.style.top = -SKY * k + 'px'; bgSvg.style.height = (H + SKY) * k + 'px';
    parts.forEach(placePart); rings.forEach(o => o.at(o.x, o.y));
    ghosts.forEach(o => o.make());
    for (const id in EQ) placeBadge(EQ[id].el);
    FLIES.forEach(f => { f.el.style.left = f[0] * k + 'px'; f.el.style.top = f[1] * k + 'px'; f.el.style.width = f.el.style.height = Math.max(24, 34 * k) + 'px'; });
    allKids().forEach(kidLayout);
    cam = clampCam(cam); worldTf = ''; applyWorld();
    if (game && game.toolOpt && game.tool) { const h = toStage(game.toolAt[0], game.toolAt[1]); game.toolOpt.x = h.x - 40; game.toolOpt.y = h.y - 40; game.tool.reset(); }
  }
  const clampCam = x => clamp(x, 0, Math.max(0, W - viewW));
  function applyWorld() { const t = `translate3d(${f1(-cam * k)}px,${f1(oy)}px,0)`; if (t !== worldTf) { worldTf = t; world.style.transform = t; } }
  const toStage = (wx, wy) => ({ x: (wx - cam) * k, y: wy * k + oy });
  const toWorld = (px, py) => ({ x: px / k + cam, y: (py - oy) / k });
  function toClient(wx, wy) { const r = stage.getBoundingClientRect(), p = toStage(wx, wy); return { x: r.left + p.x, y: r.top + p.y }; }

  /* ================= kids: four flat layers each ================= */
  const parseBox = document.createElementNS(NS, 'svg');
  const CLIP_RE = /<clipPath id="ydrig[ULR]">[\s\S]*?<\/clipPath>/g;
  // arm poses: [ctrlX, ctrlY, endX, endY] for the left arm in character space (the right one is mirrored)
  const POSES = {
    up: { L: [95, 162, 78, HANDS], R: [95, 162, 78, HANDS], top: 1 },
    reach: { L: [52, 196, 2, 118], R: [52, 196, 2, 118], top: 1 },
    cheer: { L: [80, 196, 50, 122], R: [80, 196, 50, 122], top: 1 },
    wave: { R: [86, 196, 64, 124], top: 1 },
    catch: { L: [96, 286, 70, 262], R: [96, 286, 70, 262] },
  };
  const ARM0 = 'M115,232 Q99,290 90,340';
  const SLEEVES = [['M115,236 Q107,252 103,267', .32], ['M115,236 Q100,288 92,334', .94], ['M115,236 Q104,262 99,290', .55]];
  const CUFFS = ['M86,327 L99,331', 'M86,326 L99,330'];
  const bez = (a, t) => { const u = 1 - t; return [u * u * 115 + 2 * u * t * a[0] + t * t * a[2], u * u * 232 + 2 * u * t * a[1] + t * t * a[3]]; };
  const subArm = (a, t) => { const q2 = bez(a, t); return `M115,236 Q${f1(115 + (a[0] - 115) * t)},${f1(232 + (a[1] - 232) * t)} ${f1(q2[0])},${f1(q2[1])}`; };
  // replace each copy of `find`; copies come in groups of `per` (first half: her left side, second half: mirrored)
  function swapEach(str, find, per, fn) {
    const ps = str.split(find); let out = ps[0];
    for (let i = 1; i < ps.length; i++) { const r = fn(Math.floor(((i - 1) % per) / (per / 2))); out += (r == null ? find : r) + ps[i]; }
    return out;
  }
  function posed(mk, P) {
    const arm = s => s ? P.R : P.L;
    mk = swapEach(mk, ARM0, 4, s => arm(s) && `M115,232 Q${arm(s)[0]},${arm(s)[1]} ${arm(s)[2]},${arm(s)[3]}`);
    for (const [d, t] of SLEEVES) mk = swapEach(mk, d, 4, s => arm(s) && subArm(arm(s), t));
    for (const d of CUFFS) mk = swapEach(mk, d, 2, s => {
      const a = arm(s); if (!a) return null;
      const [x, y] = bez(a, .93), [x2, y2] = bez(a, .97), dx = x2 - x, dy = y2 - y, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      return `M${f1(x - nx * 7)},${f1(y - ny * 7)} L${f1(x + nx * 7)},${f1(y + ny * 7)}`;
    });
    const hand = a => { const dx = a[2] - a[0], dy = a[3] - a[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d; return [f1(a[2] - ux * 3), f1(a[3] - uy * 3), f1(Math.atan2(-ux, uy) * 180 / Math.PI)]; };
    if (P.L) { const [x, y, r] = hand(P.L); mk = mk.replace('<g class="lhand" transform="translate(89.5 337)">', `<g class="lhand" transform="translate(${x} ${y}) rotate(${r})">`); }
    if (P.R) { const [x, y, r] = hand(P.R); mk = mk.replace('<g class="rhand" transform="translate(210.5 337) scale(-1 1)">', `<g class="rhand" transform="translate(${f1(300 - x)} ${y}) scale(-1 1) rotate(${r})">`); }
    return mk;
  }
  function mkSvg(cls, vb) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('class', cls); s.setAttribute('viewBox', vb); return s; }
  function makeKid(id, look, def) {
    const e = document.createElement('div'); e.className = 'yd-kid';
    const body = document.createElement('div'); body.className = 'yd-body';
    const b = mkSvg('yd-b', '-60 -40 420 640'), l = mkSvg('yd-l', '60 300 180 300'), r = mkSvg('yd-r', '60 300 180 300'), m = mkSvg('yd-m', '-60 -40 420 640');
    body.append(b, l, r, m);
    const hit = document.createElement('div'); hit.className = 'yd-hit'; hit.dataset.kid = id;
    e.append(body, hit);
    let tag = null;
    if (def) { tag = document.createElement('div'); tag.className = 'yd-tag'; e.append(tag); }
    world.appendChild(e);
    const kd = { id, look, def, el: e, body, b, l, r, m, hit, tag, x: 0, y: 620, face: 1, rot: 0, ay: 556, jy: 0, legK: 1, legAmt: null, phase: 0, amt: 0, walking: false, expr: null, pose: null, key: '', cache: new Map(), task: null, tf: '', bt: '', lt: '', rt: '', z: '' };
    kidLayout(kd); kidDraw(kd, true);
    return kd;
  }
  function kidDraw(kd, full) {
    const key = (kd.expr || '-') + '|' + (kd.pose || '-');
    if (!full && key === kd.key) return;
    kd.key = key;
    if (full) kd.cache.clear();
    let nodes = kd.cache.get(key);
    if (!nodes) {
      let mk = TT.renderRig(kd.look(), { expr: kd.expr }, 'ydrig').replace(CLIP_RE, '');
      const P = kd.pose && POSES[kd.pose];
      if (P) mk = posed(mk, P);
      parseBox.innerHTML = mk;
      const root = parseBox.firstElementChild, list = [...root.childNodes];
      const is = (n, f) => n.nodeType === 1 && f(n);
      const iU = list.findIndex(n => is(n, n => n.getAttribute('clip-path') === 'url(#ydrigU)'));
      const iL = list.findIndex(n => is(n, n => n.classList.contains('legL')));
      const iR = list.findIndex(n => is(n, n => n.classList.contains('legR')));
      if (full || !kd.legsDone) { kd.b.replaceChildren(...list.slice(0, iU)); kd.l.replaceChildren(list[iL]); kd.r.replaceChildren(list[iR]); kd.legsDone = true; }
      nodes = list.slice(iU, iL).concat(list.slice(iR + 1));
      if (P && P.top) for (const c of ['lhand', 'rhand']) { if (!P[c[0] === 'l' ? 'L' : 'R']) continue; const i = nodes.findIndex(n => is(n, n => n.classList.contains(c))); if (i >= 0) nodes.push(nodes.splice(i, 1)[0]); }
      kd.cache.set(key, nodes);
      parseBox.textContent = '';
    }
    kd.m.replaceChildren(...nodes);
  }
  const setBox = (n, x, y, w, h) => { n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = w + 'px'; n.style.height = h + 'px'; };
  function kidLayout(kd) {
    const s = K * k * (kd.sc || 1);
    setBox(kd.b, -210 * s, -596 * s, 420 * s, 640 * s); setBox(kd.m, -210 * s, -596 * s, 420 * s, 640 * s);
    setBox(kd.l, -90 * s, -256 * s, 180 * s, 300 * s); setBox(kd.r, -90 * s, -256 * s, 180 * s, 300 * s);
    kd.l.style.transformOrigin = `${71 * s}px ${45 * s}px`; kd.r.style.transformOrigin = `${109 * s}px ${45 * s}px`;
    const hw = Math.max(64, 140 * s);
    setBox(kd.hit, -hw / 2, -510 * s, hw, 520 * s);
    if (kd.tag) kd.tag.style.top = (-536 * s) + 'px';
    if (kd.extra) for (const [el, cx, cy, w] of kd.extra) setBox(el, (cx - 150 - w / 2) * s, (cy - 556 - w / 2) * s, w * s, w * s);
    kd.tf = kd.bt = kd.lt = kd.rt = '';
  }
  const legTf = (lift, a, lk, s) => (lift > .001 || Math.abs(a) > .001 || lk !== 1) ? `translateY(${f1(-lift * 16 * s)}px) rotate(${f1(a * 4)}deg) scaleY(${((1 - lift * 16 / 260) * lk).toFixed(3)})` : 'none';
  function kidTick(kd) {
    kd.amt += ((kd.walking ? 1 : 0) - kd.amt) * Math.min(1, DT * .012); if (kd.amt < .01) kd.amt = 0;
    if (kd.walking) kd.phase += DT * .014 * (kd.run || 1);
    else if (kd.legAmt != null) kd.phase += DT * .005;
    else kd.phase *= .9;
    if (kd.exprT && NOW > kd.exprT) { kd.exprT = 0; kd.expr = null; kidDraw(kd); }
    if (kd.poseT && NOW > kd.poseT) { kd.poseT = 0; if (kd.pose === kd.tmpPose) { kd.pose = null; kidDraw(kd); } }
  }
  function kidApply(kd) {
    const s = K * k * (kd.sc || 1);
    if (kd.attach) { const a = kd.attach(); kd.x = a.x; kd.y = a.y; kd.rot = a.rot || 0; kd.ay = a.ay || 556; }
    const bob = kd.walking ? Math.abs(Math.sin(kd.phase)) * 4 * kd.amt : 0;
    const tf = `translate3d(${f1(kd.x * k)}px,${f1((kd.y - kd.jy - bob) * k)}px,0)` + (Math.abs(kd.rot) > .05 ? ` rotate(${f1(kd.rot)}deg)` : '') + (kd.ay !== 556 ? ` translateY(${f1((556 - kd.ay) * s)}px)` : '');
    if (tf !== kd.tf) { kd.tf = tf; kd.el.style.transform = tf; }
    const bt = kd.face < 0 ? 'scaleX(-1)' : 'none';
    if (bt !== kd.bt) { kd.bt = bt; kd.body.style.transform = bt; }
    const amt = kd.legAmt != null ? kd.legAmt : kd.amt, a = Math.sin(kd.phase) * amt;
    const lt = legTf(Math.max(0, a), a, kd.legK, s), rt = legTf(Math.max(0, -a), a, kd.legK, s);
    if (lt !== kd.lt) { kd.lt = lt; kd.l.style.transform = lt; }
    if (rt !== kd.rt) { kd.rt = rt; kd.r.style.transform = rt; }
    const z = String(100 + Math.round(kd.y / 2) + (kd.zb || 0));
    if (z !== kd.z) { kd.z = z; kd.el.style.zIndex = z; }
  }
  const allKids = () => (me ? [me] : []).concat(friends.map(F => F.kid), teacher ? [teacher] : []);
  function setExpr(kd, ex, ms = 0) { kd.expr = ex; kd.exprT = ex && ms ? NOW + ms : 0; kidDraw(kd); }
  function setPose(kd, p) { kd.pose = p; kd.poseT = 0; kidDraw(kd); }
  function tempPose(kd, p, ms) { if (kd.pose && kd.pose !== kd.tmpPose) return; kd.pose = p; kd.tmpPose = p; kd.poseT = NOW + ms; kidDraw(kd); }
  function resetKid(kd, x, y) {
    if (!kd) return;
    kd.attach = null; kd.rot = 0; kd.legK = 1; kd.legAmt = null; kd.jy = 0; kd.zb = 0; kd.walking = false;
    if (kd.ay !== 556) { kd.y += (556 - kd.ay) * K; kd.ay = 556; }
    kd.x = x != null ? x : kd.x; kd.y = clamp(y != null ? y : kd.y, 612, 664);
    if (kd.pose) setPose(kd, null);
  }
  // where to pop a bubble: just above her head
  function headAt(kd) { return { x: kd.x, y: kd.y - kd.jy - (kd.ay - 56) * K * (kd.sc || 1) }; }
  function bubble(kd, emo, think = false, ms = 1800, small = false) {
    if (!kd || !world) return;
    if (kd.em && kd.em.isConnected) kd.em.remove();
    const h = headAt(kd);
    kd.em = TT.emote(world, emo, h.x * k, h.y * k - 4, { think, cls: 'yd-em' + (small ? ' sm' : ''), ms });
  }
  const lowfx = () => document.documentElement.classList.contains('lowfx');
  let fxLive = [];
  // never more than a handful of particles alive at once (older iPads)
  function fxRoom(n) { const t = now(); fxLive = fxLive.filter(e => e > t); const cap = lowfx() ? 8 : 24, ok = Math.max(0, Math.min(n, cap - fxLive.length)); for (let i = 0; i < ok; i++) fxLive.push(t + 1300); return ok; }
  function burst(wx, wy, n = 10) { const m = fxRoom(lowfx() ? Math.min(3, n) : Math.min(10, n)); if (!m) return; const c = toClient(wx, wy); TT.sparkle(c.x, c.y, m); }
  const floaty = (txt, wx, wy, cls = 'up') => { if (fxRoom(1)) TT.floaty(world, txt, wx * k, wy * k, cls); };
  const handsAt = kd => ({ x: kd.x + kd.face * 3, y: kd.y - kd.jy - (556 - 266) * K });

  /* ---------- sounds ---------- */
  const giggle = () => { for (let i = 0; i < 6; i++) Sfx.tone(700 + Math.random() * 500, .07, 'triangle', .045, i * .09, 1.3); };
  const ding = () => { Sfx.tone(1568, 1, 'sine', .13); Sfx.tone(2093, .8, 'sine', .07, .02); Sfx.tone(1568, .9, 'sine', .09, .4); Sfx.tone(2093, .7, 'sine', .05, .42); };
  const boing = up => Sfx.tone(up ? 280 : 480, .24, 'sine', .11, 0, up ? 2.1 : .5);
  const hopS = i => Sfx.tone(520 + i * 70, .12, 'triangle', .08, 0, 1.5);
  const clap = () => { Sfx.tone(1500, .04, 'square', .05); Sfx.tone(1300, .04, 'square', .05, .1); };
  const digS = () => Sfx.tone(170 + Math.random() * 70, .07, 'triangle', .05, 0, .6);
  const chime = () => { Sfx.tone(1046, .14, 'sine', .07); Sfx.tone(1318, .18, 'sine', .07, .1); };

  /* ================= little scripts (generators: one step per frame) ================= */
  function* wait(ms) { for (let t = 0; t < ms; t += DT) yield; }
  function* tween(ms, fn) { for (let t = 0; t < ms; t += DT) { fn(Math.min(1, t / ms)); yield; } fn(1); }
  function* walk(kd, x, y = kd.y, speed = 200) {
    if (kd.ay !== 556 || kd.attach) resetKid(kd);
    kd.walking = true;
    try {
      for (;;) {
        const dx = x - kd.x, dy = y - kd.y, d = Math.hypot(dx, dy);
        const st = (speed + Math.min(260, d * .35)) * DT / 1000;
        if (d <= st || d < 1) break;
        kd.x += dx / d * st; kd.y += dy / d * st;
        if (Math.abs(dx) > 2) kd.face = dx > 0 ? 1 : -1;
        yield;
      }
      kd.x = x; kd.y = y;
    } finally { kd.walking = false; }
  }
  function* jump(kd, x, y, ms = 420, h = 40) { const x0 = kd.x, y0 = kd.y; if (Math.abs(x - x0) > 2) kd.face = x > x0 ? 1 : -1; yield* tween(ms, e => { kd.x = lerp(x0, x, e); kd.y = lerp(y0, y, e); kd.jy = Math.sin(e * Math.PI) * h; }); kd.jy = 0; }
  // run a step-script only while ok() stays true
  function* guard(gen, ok) { for (;;) { if (!ok()) { gen.return(); return false; } const r = gen.next(); if (r.done) return true; yield; } }
  function* both(a, b) { let da = false, db = false; while (!da || !db) { if (!da) da = a.next().done; if (!db) db = b.next().done; if (!da || !db) yield; } }
  function* puppet() { for (;;) yield; }
  function stepKid(kd) {
    if (!kd.task) return;
    let r; try { r = kd.task.next(); } catch (err) { console.error(err); r = { done: true }; }
    if (r.done) kd.task = null;
  }
  function setTask(F, gen, kind) {
    const old = F.kid.task; F.kid.task = gen; F.kind = kind || 'task';
    if (old && old !== gen) try { old.return(); } catch (_) { }
  }

  /* ---------- swing, slide and roundabout geometry ---------- */
  function seatPos(st, deg = st.r) { const a = deg * Math.PI / 180; return { x: st.px - st.L * Math.sin(a), y: st.py + st.L * Math.cos(a) }; }
  const seatAt = (st, kd) => () => { const q = seatPos(st); kd.phase = st.ph + 1.2; return { x: q.x, y: q.y - 4, rot: st.r, ay: 345 }; };
  function slidePt(t) {
    const [a, b, c, d] = SL.P, u = 1 - t;
    const x = u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0];
    const y = u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1];
    const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]);
    const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]);
    return { x, y, ang: Math.atan2(dy, dx) * 180 / Math.PI };
  }
  const slideAt = get => () => { const p = slidePt(get()); return { x: p.x, y: p.y - 14, rot: p.ang * .35, ay: 345 }; };
  function slideProject(w) { let best = 0, bd = 1e9; for (let i = 0; i <= 40; i++) { const p = slidePt(i / 40), d = Math.hypot(p.x - w.x, p.y - w.y); if (d < bd) { bd = d; best = i / 40; } } return best; }
  function ssSeat(side, a = SS.a) { const r = a * Math.PI / 180, vx = side * SS.seat, vy = -12; return { x: SS.x + vx * Math.cos(r) - vy * Math.sin(r), y: SS.y + vx * Math.sin(r) + vy * Math.cos(r) }; }
  const ssAt = side => () => { const q = ssSeat(side); return { x: q.x, y: q.y, rot: SS.a * .3, ay: 345 }; };
  const ridePos = (rd, th = RD.th) => { const a = rd.ang + th; return { x: RD.x + RD.ride * Math.cos(a), y: RD.y + RD.ride * RD.sq * Math.sin(a) }; };
  const rideAt = rd => () => ridePos(rd);
  function board(kd) { return { kid: kd, ang: Math.PI * (.75 + Math.random() * .3) - RD.th }; }
  function* hopOn(kd, rd) { const x0 = kd.x, y0 = kd.y; yield* tween(380, e => { const p = ridePos(rd); kd.x = lerp(x0, p.x, e); kd.y = lerp(y0, p.y, e); kd.jy = Math.sin(e * Math.PI) * 28; }); kd.jy = 0; }

  /* ================= friends playing by themselves ================= */
  function* tWander(F) { const kd = F.kid; yield* walk(kd, clamp(kd.x + rand(-450, 450), 470, W - 90), rand(614, 662), 170); yield* wait(rand(700, 2200)); if (Math.random() < .3) { tempPose(kd, 'wave', 900); setExpr(kd, 'happy', 900); } }
  function* tAside(F) { const kd = F.kid; resetKid(kd); bubble(kd, '👍', false, 1200, true); yield* walk(kd, clamp(kd.x + (Math.random() < .5 ? -1 : 1) * rand(110, 200), 470, W - 90), rand(626, 662), 170); yield* wait(600); }
  function* tSwing(F, st, g) {
    const kd = F.kid; st.user = kd;
    try {
      yield* walk(kd, st.px + (st === SW.seats[1] ? 8 : 0), st === SW.seats[1] ? 606 : 618, 190);
      kd.attach = seatAt(st, kd); kd.legK = .72; kd.legAmt = .3; kd.face = 1;
      const dur = g ? 1e9 : rand(7000, 12000);
      for (let t = 0; t < dur; t += DT) {
        if (g && game !== g) break;
        st.A = Math.min(g ? 24 : 30, st.A + DT * .006);
        if (Math.random() < DT / 3500) { setExpr(kd, 'giggle', 900); if (Math.random() < .4) bubble(kd, pick(['😆', '😄']), false, 1000, true); }
        yield;
      }
      while (st.A > 6) { st.A *= Math.pow(.9992, DT); yield; }
      const q = seatPos(st); kd.attach = null; resetKid(kd, q.x, st.py + st.L); kd.y = 600;
      yield* jump(kd, q.x + 30, 620, 320, 26);
    } finally { if (st.user === kd) st.user = null; resetKid(kd); }
  }
  function* tSlide(F) {
    const kd = F.kid; SL.user = kd;
    try {
      yield* walk(kd, SL.x, 618, 190); kd.face = 1;
      setPose(kd, 'up');
      for (const ry of SL.rungs) { const y0 = kd.y; yield* tween(240, e => { kd.y = lerp(y0, ry, e); }); yield* wait(110); }
      setPose(kd, null);
      yield* walk(kd, SL.P[0][0] - 10, SL.top, 110);
      let st = 0; kd.attach = slideAt(() => st); kd.legK = .72;
      yield* wait(350);
      yield* tween(1000, e => { st = e * e * .5 + e * .5; });
      kd.attach = null; kd.ay = 556; kd.rot = 0; kd.legK = 1; const p = slidePt(1); kd.x = p.x; kd.y = p.y + 4;
      yield* jump(kd, p.x + 46, 620, 300, 18);
      setExpr(kd, 'giggle', 1000); if (Math.random() < .5) bubble(kd, '😆', false, 1100, true);
      yield* wait(500);
    } finally { if (SL.user === kd) SL.user = null; resetKid(kd); }
  }
  function* tBars(F) {
    const kd = F.kid; MB.user = kd;
    try {
      yield* walk(kd, MB.left, 618, 190); kd.face = 1;
      setPose(kd, 'up'); kd.y -= UPK; kd.ay = HANDS;
      const x0 = kd.x, y0 = kd.y; yield* tween(800, e => { kd.y = lerp(y0, MB.y, e); kd.x = lerp(x0, (bx(0) + bx(1)) / 2 + 4, e); });
      kd.legAmt = .35;
      for (let i = 0; i + 2 < MB.n; i++) {
        setPose(kd, 'reach'); kd.ay = 118; const a = kd.x; yield* tween(240, e => { kd.x = lerp(a, bx(i + 1) + 4, e); kd.rot = Math.sin(e * Math.PI) * 5; });
        yield* wait(150);
        setPose(kd, 'up'); kd.ay = HANDS; const b = kd.x; yield* tween(240, e => { kd.x = lerp(b, (bx(i + 1) + bx(i + 2)) / 2 + 4, e); });
        kd.rot = 0; yield* wait(200);
      }
      setPose(kd, null); kd.legAmt = null; kd.y += UPK; kd.ay = 556;
      const y1 = kd.y; yield* tween(360, e => { kd.y = lerp(y1, 620, e * e); });
      tempPose(kd, 'cheer', 900); setExpr(kd, 'happy', 900); yield* wait(700);
    } finally { if (MB.user === kd) MB.user = null; resetKid(kd); }
  }
  function* tClimb(F) {
    const kd = F.kid; CL.user = kd;
    try {
      yield* walk(kd, CL.x, 618, 190); kd.face = 1;
      setPose(kd, 'up'); kd.y -= UPK; kd.ay = HANDS;
      for (const [hx, hy, side] of CL.holds) { const x0 = kd.x, y0 = kd.y, tx = side ? hx - 24.5 : hx + 24.5; yield* tween(380, e => { kd.x = lerp(x0, tx, e); kd.y = lerp(y0, hy, e); kd.rot = Math.sin(e * Math.PI) * (side ? 4 : -4); }); kd.rot = 0; yield* wait(260); }
      setPose(kd, null); kd.y += UPK; kd.ay = 556;
      const y0 = kd.y, x0 = kd.x; yield* tween(480, e => { kd.y = lerp(y0, CL.deck, ease(e)); kd.x = lerp(x0, 2330, e); });
      yield* wait(300); ringBell(); tempPose(kd, 'wave', 900); setExpr(kd, 'happy', 1200); yield* wait(900);
      yield* walk(kd, 2392, CL.deck, 110);
      yield* jump(kd, 2440, 620, 520, 40);
    } finally { if (CL.user === kd) CL.user = null; resetKid(kd); }
  }
  function* tHop(F) {
    const kd = F.kid; HOPS.user = kd;
    try {
      yield* walk(kd, 462, HOP_Y, 190); kd.face = 1;
      for (const h of HOPS) { yield* jump(kd, h.x, HOP_Y, 380, 30); yield* wait(140); }
      kd.face = -1; yield* jump(kd, 778, HOP_Y, 300, 24); tempPose(kd, 'cheer', 900); setExpr(kd, 'happy', 900); yield* wait(700);
    } finally { if (HOPS.user === kd) HOPS.user = null; resetKid(kd); }
  }
  function* tRide(F, g) {
    const kd = F.kid;
    yield* walk(kd, RD.x - 150 + rand(-20, 20), 624, 190);
    const rd = board(kd);
    try {
      yield* hopOn(kd, rd);
      RD.riders.push(rd); kd.attach = rideAt(rd); kd.face = 1;
      const dur = g ? 1e9 : rand(8000, 12000);
      for (let t = 0; t < dur; t += DT) {
        if (g && game !== g) break;
        if (!g && !(game && game.eq === 'round')) RD.w = Math.max(RD.w, .0013);
        if (Math.abs(RD.w) > .003 && Math.random() < DT / 1800) { setExpr(kd, 'giggle', 900); if (Math.random() < .4) bubble(kd, '😆', false, 1000, true); }
        yield;
      }
      RD.riders = RD.riders.filter(r => r !== rd); kd.attach = null;
      yield* jump(kd, kd.x - 50, 626, 340, 26);
    } finally { RD.riders = RD.riders.filter(r => r !== rd); resetKid(kd); }
  }
  function* tSand(F, g) {
    const kd = F.kid; SD.users = (SD.users || 0) + 1;
    try {
      yield* walk(kd, SD.x + rand(60, 110), rand(626, 650), 180); kd.face = -1;
      const dur = g ? 1e9 : rand(7000, 11000);
      for (let t = 0, c = 0; t < dur; t += DT, c += DT) {
        if (g && game !== g) break;
        if (c > 700) { c = 0; floaty('●', kd.x - 18, kd.y - 6, 'crumb'); if (!kd.pose) tempPose(kd, 'catch', 350); }
        yield;
      }
    } finally { SD.users--; resetKid(kd); }
  }
  // two friends: see-saw, catch and chase. The second friend is moved by the first one's script.
  function* tSeesaw(F, F2, p2) {
    const a = F.kid, b = F2.kid, ok = () => b.task === p2;
    SS.users = 2;
    try {
      if (!(yield* guard(both(walk(a, SS.x - SS.seat, 618, 190), walk(b, SS.x + SS.seat, 618, 190)), ok))) return;
      a.face = 1; b.face = -1;
      a.attach = ssAt(-1); b.attach = ssAt(1); a.legK = b.legK = .72;
      let dir = SS.a > 0 ? -1 : 1;
      for (let n = 0; n < 8 && ok(); n++) {
        const a0 = SS.a, a1 = dir * SS.max, up = dir > 0 ? a : b;
        if (!(yield* guard(tween(640, e => { SS.a = lerp(a0, a1, ease(e)); up.jy = Math.sin(e * Math.PI) * 8; }), ok))) return;
        up.jy = 0; if (Math.random() < .4) { setExpr(up, 'giggle', 800); }
        dir = -dir; if (!(yield* guard(wait(220), ok))) return;
      }
    } finally {
      SS.users = 0; resetKid(a); a.y = 618;
      if (b.task === p2) { b.task = null; p2.return(); }
      resetKid(b); b.y = 618;
    }
  }
  function* tCatch(F, F2, p2) {
    const a = F.kid, b = F2.kid, ok = () => b.task === p2;
    BALL.users = 2;
    try {
      if (!(yield* guard(both(walk(a, FD.a + rand(-20, 20), FD.y, 190), walk(b, FD.b + rand(-20, 20), FD.y, 190)), ok))) return;
      a.face = 1; b.face = -1;
      if (BALL.held !== a) { yield* guard(throwBall(BALL.held || null, a, 500, 30), ok); }
      let from = a, to = b;
      for (let n = 0; n < 7 && ok(); n++) {
        tempPose(from, 'catch', 400);
        if (!(yield* guard(wait(380), ok))) return;
        if (!(yield* guard(throwBall(from, to, 1000, 90), ok))) return;
        tempPose(to, 'catch', 600); Sfx.tone(600, .05, 'triangle', .04);
        if (Math.random() < .3) bubble(to, pick(['😄', '🙌']), false, 1000, true);
        [from, to] = [to, from];
        if (!(yield* guard(wait(380), ok))) return;
      }
    } finally {
      BALL.users = 0; if (!BALL.held || BALL.held === a || BALL.held === b) dropBall();
      if (b.task === p2) { b.task = null; p2.return(); }
      resetKid(a); resetKid(b);
    }
  }
  function* tChase(F, F2, p2) {
    const a = F.kid, b = F2.kid, ok = () => b.task === p2;
    try {
      let lead = a, tail = b;
      for (let n = 0; n < 5 && ok(); n++) {
        const tx = clamp(lead.x + (Math.random() < .5 ? -1 : 1) * rand(200, 380), 480, W - 90), ty = rand(616, 662);
        lead.walking = tail.walking = true; lead.run = tail.run = 1.4;
        if (n === 0 || Math.random() < .5) bubble(lead, '😆', false, 900, true);
        for (let t = 0; t < 4000 && ok(); t += DT) {
          const mv = (kd, x, y, sp) => { const dx = x - kd.x, dy = y - kd.y, d = Math.hypot(dx, dy), st = sp * DT / 1000; if (d > st) { kd.x += dx / d * st; kd.y += dy / d * st; } if (Math.abs(dx) > 3) kd.face = dx > 0 ? 1 : -1; return d; };
          const d = mv(lead, tx, ty, 290);
          mv(tail, lead.x - Math.sign(tx - lead.x || 1) * 60, lead.y + 4, 280);
          if (d < 4) break;
          yield;
        }
        lead.walking = tail.walking = false; lead.run = tail.run = 1;
        if (!ok()) return;
        tempPose(tail, 'wave', 500); setExpr(lead, 'giggle', 800); giggle();
        [lead, tail] = [tail, lead];
        if (!(yield* guard(wait(500), ok))) return;
      }
    } finally {
      a.walking = b.walking = false; a.run = b.run = 1;
      if (b.task === p2) { b.task = null; p2.return(); }
    }
  }
  // her buddy for a little while: follows her around
  function* tFollow(F) {
    const kd = F.kid;
    while (NOW < F.buddyUntil) {
      const side = kd.x < me.x ? -1 : 1, tx = clamp(me.x + side * 78, 60, W - 60), ty = clamp(me.y + 6, 612, 664);
      const dx = tx - kd.x, dy = ty - kd.y, d = Math.hypot(dx, dy);
      if (d > 40 && !me.attach) { kd.walking = true; const st = Math.min(d, (180 + Math.min(240, d * .5)) * DT / 1000); kd.x += dx / d * st; kd.y += dy / d * st; kd.face = dx > 0 ? 1 : -1; }
      else { kd.walking = false; if (Math.abs(me.x - kd.x) > 4) kd.face = me.x > kd.x ? 1 : -1; }
      yield;
    }
    kd.walking = false;
  }
  // standing by while she plays (a friend she invited): cheers along
  function* tMate(F, g, x, y, face, sit) {
    const kd = F.kid;
    try {
      yield* walk(kd, x, y, 230); kd.face = face;
      if (sit) yield* sit(kd);
      g.mateReady = true;
      while (game === g) yield;
    } finally { resetKid(kd); }
  }
  function* throwBall(from, to, ms, h) {
    const p0 = from ? handsAt(from) : { x: BALL.x, y: BALL.y };
    BALL.held = null; BALL.fly = true;
    try {
      yield* tween(ms, e => { const p1 = handsAt(to); BALL.x = lerp(p0.x, p1.x, e); BALL.y = lerp(p0.y, p1.y, e) - Math.sin(e * Math.PI) * h; BALL.spin += DT * .6; });
      BALL.held = to;
    } finally { BALL.fly = false; }
  }
  function dropBall() { BALL.held = null; BALL.fly = false; BALL.y = 646; }
  function ringBell() { BELL.el.classList.remove('ring'); void BELL.el.offsetWidth; BELL.el.classList.add('ring'); ding(); burst(CL.bell[0], CL.bell[1] + 26, 10); }

  // pick something fun for a friend to do (things near where the child is looking are more likely)
  function pickTask(F) {
    const kd = F.kid, cx = cam + viewW / 2, opts = [];
    const busy = eq => game && game.eq === eq;
    const idleMate = () => friends.filter(o => o !== F && (o.kind === 'wander' || o.kind === 'aside' || !o.kid.task) && !o.kid.attach).sort((p, q) => Math.abs(p.kid.x - kd.x) - Math.abs(q.kid.x - kd.x))[0];
    const add = (w, eq, fn) => { const x = EQ[eq] ? EQ[eq].x : kd.x; opts.push([w / (1 + Math.abs(x - cx) / 700), fn]); };
    const freeSeat = SW.seats.find(s => !s.user);
    if (freeSeat && !busy('swing')) add(3, 'swing', () => setTask(F, tSwing(F, freeSeat), 'swing'));
    if (!SL.user && !busy('slide')) add(3, 'slide', () => setTask(F, tSlide(F), 'slide'));
    if (!MB.user && !busy('bars')) add(2, 'bars', () => setTask(F, tBars(F), 'bars'));
    if (!CL.user && !busy('climb')) add(2, 'climb', () => setTask(F, tClimb(F), 'climb'));
    if (!HOPS.user && !busy('hop')) add(2, 'hop', () => setTask(F, tHop(F), 'hop'));
    if (RD.riders.length < 3) add(2, 'round', () => setTask(F, tRide(F), 'round'));
    if ((SD.users || 0) < 2) add(1.5, 'sand', () => setTask(F, tSand(F), 'sand'));
    const m = idleMate();
    if (m) {
      if (!SS.users && !busy('seesaw')) add(2, 'seesaw', () => { const p = puppet(); setTask(m, p, 'pair'); m.lead = F; setTask(F, tSeesaw(F, m, p), 'seesaw'); });
      if (!BALL.users && !busy('ball') && BALL.held !== me) add(2.5, 'ball', () => { const p = puppet(); setTask(m, p, 'pair'); m.lead = F; setTask(F, tCatch(F, m, p), 'ball'); });
      add(1.2, null, () => { const p = puppet(); setTask(m, p, 'pair'); m.lead = F; setTask(F, tChase(F, m, p), 'chase'); });
    }
    add(1.5, null, () => setTask(F, tWander(F), 'wander'));
    let sum = opts.reduce((s, o) => s + o[0], 0), r = Math.random() * sum;
    for (const o of opts) { r -= o[0]; if (r <= 0) { o[1](); return; } }
    opts[opts.length - 1][1]();
  }
  function kick(F) { if (!F) return; setTask(F, tAside(F), 'aside'); }
  function updateTag(F) {
    const n = ((S().school || {}).pals || {})[F.def.id] || 0;
    F.kid.tag.innerHTML = F.def.badge + (n ? `<i>${'💗'.repeat(Math.min(5, n))}</i>` : '');
  }
  function addPal(F) {
    const sch = S().school || (S().school = { stars: {}, pals: {} });
    sch.pals = sch.pals || {};
    sch.pals[F.def.id] = (sch.pals[F.def.id] || 0) + 1; A.save(); updateTag(F);
    const h = headAt(F.kid); floaty('💗', h.x, h.y - 10); floaty('💖', h.x + 14, h.y);
  }

  function friendLife(F) {
    const kd = F.kid;
    if (!kd.task) { F.kind = null; F.rest = (F.rest || 0) - DT; if (F.rest <= 0) { F.rest = rand(400, 1600); pickTask(F); } }
    // wave hello when she comes close
    if (NOW > (F.waveAt || 0) && !kd.attach && !kd.pose && me && !me.attach && Math.abs(me.x - kd.x) < 170 && Math.abs(me.y - kd.y) < 60 && !(game && game.partner === F)) {
      F.waveAt = NOW + rand(22000, 32000);
      if (!kd.walking) kd.face = me.x > kd.x ? 1 : -1;
      tempPose(kd, 'wave', 1300); setExpr(kd, 'happy', 1300); bubble(kd, '👋', false, 1300, true);
      Sfx.tone(880, .08, 'sine', .05); Sfx.tone(1175, .1, 'sine', .05, .08);
      if (!me.pose && !game) { tempPose(me, 'wave', 1000); setExpr(me, 'happy', 1000); }
    }
  }

  /* ---------- invitations ---------- */
  function glow(eq, ms) { const b = EQ[eq] && EQ[eq].el; if (!b) return; b.classList.add('want'); glows[eq] = NOW + ms; }
  function glowTick() { for (const eq in glows) if (NOW > glows[eq]) { delete glows[eq]; if (!(invite && invite.eq === eq)) EQ[eq].el.classList.remove('want'); } }
  function makeInvite() {
    const cx = cam + viewW / 2;
    const free = friends.filter(F => F.kind !== 'follow' && F.kind !== 'pair' && F.kind !== 'mate');
    const seen = free.filter(F => Math.abs(F.kid.x - cx) < viewW / 2 - 40);
    const F = pick(seen.length ? seen : free); if (!F) return;
    const opts = ['swing', 'slide', 'bars', 'climb', 'seesaw', 'round', 'sand', 'hop', 'ball'];
    let eq = ['swing', 'round', 'sand', 'slide', 'bars', 'climb', 'hop'].includes(F.kind) ? F.kind : pick(opts);
    if (eq === 'swing' && !SW.seats.some(s => !s.user)) eq = 'round';
    invite = { F, eq, until: NOW + 12000 };
    bubble(F.kid, ICON[eq] + '❓', true, 4000); chime();
    glow(eq, 12000);
    if (!F.kid.attach && !F.kid.pose) tempPose(F.kid, 'wave', 900);
  }
  function inviteTick() {
    if (invite && NOW > invite.until) { const eq = invite.eq; invite = null; delete glows[eq]; EQ[eq].el.classList.remove('want'); }
    if (!game && !invite && NOW > inviteAt) { inviteAt = NOW + rand(12000, 17000); if (NOW - lastIn > 1500) makeInvite(); }
  }

  /* ================= her: walking, hugs and high fives ================= */
  function meTask(gen) { const old = me.task; me.task = gen; if (old && old !== gen) try { old.return(); } catch (_) { } }
  function walkMe(x, y) {
    camFree = false; Sfx.tap();
    meTask(walk(me, clamp(x, 60, W - 60), clamp(y, 612, 664), 300));
  }
  function tapFriend(F) {
    const kd = F.kid;
    if (invite && invite.F === F) { startGame(invite.eq, F); return; }
    if (kd.attach || F.kind === 'mate') {
      // busy on something: say hi from where she is and maybe get invited
      bubble(me, '👋', false, 1200); tempPose(me, 'wave', 1000);
      tempPose(kd, 'wave', 1000); setExpr(kd, 'happy', 1000);
      if (['swing', 'round', 'sand', 'seesaw'].includes(F.kind) || (F.kind === 'pair' && F.lead && F.lead.kind === 'seesaw')) {
        const eq = F.kind === 'pair' ? 'seesaw' : F.kind;
        if (eq !== 'seesaw' && !(eq === 'swing' && !SW.seats.some(s => !s.user))) { invite = { F, eq, until: NOW + 12000 }; later(600, () => { if (invite && invite.F === F) bubble(kd, ICON[eq] + '❓', true, 3500); }); glow(eq, 12000); }
      }
      return;
    }
    const pp = puppet(); setTask(F, pp, 'greet');
    meTask((function* () {
      try {
      const side = me.x < kd.x ? -1 : 1;
      yield* walk(me, clamp(kd.x + side * 72, 60, W - 60), kd.y, 300);
      if (kd.task !== pp) return;
      me.face = -side; kd.face = side;
      F.greets = (F.greets || 0) + 1;
      if (F.greets % 2 === 0) {
        const x0 = me.x; yield* tween(260, e => { me.x = lerp(x0, kd.x + side * 44, e); });
        setExpr(me, 'love', 1300); setExpr(kd, 'love', 1300); Sfx.sparkle();
        bubble(me, '🤗', false, 1400);
        const h = headAt(kd); ['💕', '💖', '💗'].forEach((t, i) => later(i * 140, () => floaty(t, (h.x + me.x) / 2 + (i - 1) * 20, h.y)));
        yield* wait(1100);
      } else {
        setPose(me, 'wave'); setPose(kd, 'wave'); setExpr(me, 'happy'); setExpr(kd, 'happy');
        yield* both(jump(me, me.x, me.y, 340, 22), jump(kd, kd.x, kd.y, 340, 22));
        clap(); bubble(kd, '✋', false, 1300); burst((me.x + kd.x) / 2, me.y - 150, 8);
        yield* wait(800);
      }
      setPose(me, null); setExpr(me, null); setPose(kd, null); setExpr(kd, null);
      if (F.greets === 1) addPal(F);
      if (kd.task === pp) { F.buddyUntil = NOW + 30000; setTask(F, tFollow(F), 'follow'); }
      } finally { if (kd.task === pp) { setTask(F, null); F.kind = null; } if (me.pose === 'wave') setPose(me, null); }
    })());
    camFree = false;
  }

  /* ================= her games ================= */
  function startGame(eq, partner) {
    if (game) quitGame();
    if (!partner && invite && invite.eq === eq) partner = invite.F;
    if (!partner) partner = friends.find(F => F.kind === 'follow');
    if (invite) { delete glows[invite.eq]; EQ[invite.eq].el.classList.remove('want'); invite = null; }
    TT.Act.unhint(); Sfx.tap();
    meTask(null); camFree = false;
    const g = game = { eq, partner: partner || null, inp: { taps: [], isDown: false, cur: null }, rings: [], live: false, quit: false, visit };
    g.ring = (x, y, s, c) => { const o = ring(x, y, s, c); g.rings.push(o); return o; };
    EQ[eq].el.classList.add('gone');
    doneBtn.classList.add('on');
    g.it = GAMES[eq](g);
    if (g.partner) later(1200, () => { if (game === g) tReact('🤗'); });
  }
  function endGame() {
    const g = game; if (!g) return;
    game = null;
    g.rings.forEach(o => o.kill());
    ghosts.forEach(o => o.kill());
    if (g.tool) { g.tool.remove(); g.tool = null; }
    EQ[g.eq].el.classList.remove('gone');
    doneBtn.classList.remove('on', 'glowing');
    act.steps([]);
    TT.Act.unhint();
    lastIn = NOW; idleThink = NOW + 9000;
  }
  function quitGame() { const g = game; if (!g) return; try { g.it.return(); } catch (_) { } endGame(); }
  function stepGame() {
    const g = game;
    let r; try { r = g.it.next(); } catch (err) { console.error(err); r = { done: true }; }
    if (game !== g) return;
    if (r.done) endGame();
    else if (g.quit && NOW - g.quitAt > 2500) quitGame();
  }
  const near = (t, wx, wy, px = 110) => Math.hypot((t.wx - wx) * k, (t.wy - wy) * k) < px;
  // wait for a touch that ok() likes; shows a helping hand and repeats it while the child waits
  function* waitTap(g, ok, hintEl, to, think) {
    g.inp.taps.length = 0;
    if (hintEl) TT.Act.hint(hintEl, stage, to);
    let idle = 0;
    for (;;) {
      if (g.quit) { TT.Act.unhint(); return null; }
      while (g.inp.taps.length) { const t = g.inp.taps.shift(); if (ok(t)) { TT.Act.unhint(); return t; } if (hintEl) TT.Guide.wiggle(hintEl); idle = 0; }
      idle += DT;
      if (hintEl && idle > 6500) { idle = 0; TT.Act.hint(hintEl, stage, to); if (think) tHelp(me.x + 200, think); }
      yield;
    }
  }
  // the step dots in the top bar show how far along she is
  function progress(list) { act.steps(list); }
  /* Drag a hand (or her) from `from` towards `target` (both give world points). A dashed hand marker starts at her hand
     and follows the finger (floating above it on touch); she leans along as it goes. Done once it is ~80% of the way.
     A quick swipe the right way counts too, so nobody gets stuck. */
  function* dragTo(g, from, target, onProg, ghostFn) {
    const T0 = target(), gr = g.ring(0, 0, 56, 'grab');
    // a faded copy of the result waits at the goal: her hand by default (or her, or the ball)
    const tr = ghostFn ? ghostFn() : handGhost(T0.x, T0.y);
    gr.el.textContent = '✋';
    const F0 = from(); gr.at(F0.x, F0.y);
    const to = () => { const t = target(); return toStage(t.x, t.y); };
    g.inp.taps.length = 0;
    let idle = 0, st = null, ok = false, F = F0;
    yield;
    TT.Act.hint(gr.el, stage, to);
    try {
      for (;;) {
        if (g.quit) return false;
        const T = g.dragT = target();
        tr.follow(T);
        if (g.inp.isDown && g.inp.cur) {
          const c = g.inp.cur;
          if (!st) { F = from(); st = { x: c.wx, y: c.wy, grab: Math.hypot((c.wx - F.x) * k, (c.wy - F.y) * k) < 70 }; TT.Act.unhint(); }
          const M = st.grab ? { x: c.wx, y: c.wy } : { x: F.x + c.wx - st.x, y: F.y + c.wy - st.y };
          gr.at(M.x, M.y);
          const vx = (T.x - F.x) * k, vy = (T.y - F.y) * k, L = Math.max(30, Math.hypot(vx, vy));
          const prog = clamp(((M.x - F.x) * k * vx + (M.y - F.y) * k * vy) / (L * L), 0, 1);
          onProg && onProg(prog);
          idle = 0;
          if (prog >= .8 || (prog > .5 && Math.hypot((M.x - T.x) * k, (M.y - T.y) * k) < 22)) { ok = true; break; }
        } else if (st) { st = null; onProg && onProg(0); F = from(); gr.at(F.x, F.y); idle = 3500; }
        while (g.inp.taps.length) {
          const t = g.inp.taps.shift(), Fp = from(), vx = (T.x - Fp.x) * k, vy = (T.y - Fp.y) * k, L = Math.hypot(vx, vy) || 1;
          if (t.swipe && (t.dx * vx + t.dy * vy) / L > Math.min(60, L * .6)) { ok = true; break; }
          if (!t.swipe) { TT.Act.hint(gr.el, stage, to); idle = 0; }
        }
        if (ok) break;
        idle += DT; if (idle > 6000) { idle = 0; TT.Act.hint(gr.el, stage, to); const F1 = from(); tHelp(T.x, '✋' + arrowFor(T.x - F1.x, T.y - F1.y)); }
        yield;
      }
      return ok;
    } finally { TT.Act.unhint(); gr.kill(); tr.kill(); g.dragT = null; }
  }
  // let the camera arrive before pointing at things
  function* settle() { for (let i = 0; i < 80 && Math.abs(camWant() - cam) > 3; i++) yield; }
  function* cheer(g, emo) {
    g.won = true; TT.Needs.bump('fun', 6);
    setPose(me, 'cheer'); setExpr(me, 'happy');
    Sfx.sparkle(); const h = headAt(me); burst(h.x, h.y + 20, 14);
    bubble(me, emo, false, 1500);
    const P = g.partner;
    later(300, () => tReact('👏', 'cheer'));
    if (P) { addPal(P); tempPose(P.kid, 'cheer', 1200); setExpr(P.kid, 'happy', 1300); later(350, () => bubble(P.kid, '💖', false, 1300, true)); }
    yield* wait(1250);
    setPose(me, null); setExpr(me, null);
  }
  function partnerMate(g, x, y, face, sit) { const P = g.partner; if (!P) return; setTask(P, tMate(P, g, x, y, face, sit), 'mate'); }
  function claim(kinds) { friends.forEach(F => { if (kinds.includes(F.kind) && F !== (game && game.partner)) kick(F); }); }

  const GAMES = {
    /* --- swing: hold her, pull her back and let go. Each pull can go a bit higher --- */
    *swing(g) {
      let st = SW.seats.find(s => !s.user) || SW.seats[0];
      if (g.partner && SW.seats.find(s => s.user === g.partner.kid)) st = SW.seats.find(s => s.user !== g.partner.kid);
      if (st.user) kick(friends.find(F => F.kid === st.user));
      const other = SW.seats.find(s => s !== st);
      if (g.partner && other.user !== g.partner.kid) { if (other.user) kick(friends.find(F => F.kid === other.user)); setTask(g.partner, tSwing(g.partner, other, g), 'mate'); }
      try {
        yield* walk(me, st.px + (st === SW.seats[1] ? 8 : 0), st === SW.seats[1] ? 606 : 618, 300);
        g.live = true; me.face = 1;
        st.user = me; st.A = 0; st.hold = null;
        me.attach = seatAt(st, me); me.legK = .72; me.legAmt = .3;
        Sfx.pop(); setExpr(me, 'happy', 900);
        progress(['⭐', '⭐', '⭐', '⭐', '🤩']);
        yield* settle();
        // a dashed hand rides on her seat: hold it, pull her back (up behind), let go
        const gr = g.ring(0, 0, 60, 'grab'); gr.el.textContent = '✋';
        const cap = () => Math.min(46, st.A + 10);
        // a faded copy of her, swung back as high as this pull can go: the next height to reach
        const tr = ghostKid(me, () => { const p = seatPos(st, cap()); return { x: p.x, y: p.y - 4, rot: cap(), ay: 345 }; });
        const backPt = () => { const p = seatPos(st, cap()); return { x: p.x, y: p.y - 24 }; };
        const seatPt = () => { const p = seatPos(st); return { x: p.x, y: p.y - 24 }; };
        const hintIt = () => { if (done) return; const b = backPt(); tr.at(); TT.Act.hint(gr.el, stage, () => toStage(b.x, b.y)); };
        let idle = 0, laugh = 0, done = false, lvl = 0, held = false, lim = 0, tcap = 10;
        hintIt();
        for (;;) {
          if (g.quit) break;
          const inp = g.inp;
          if (inp.isDown && inp.cur) {
            const c = inp.cur, s = seatPt();
            if (!held && Math.hypot((c.rx - s.x) * k, (c.ry - s.y) * k) < 140) { held = true; lim = cap(); st.hold = st.r; TT.Act.unhint(); Sfx.pop(); setExpr(me, 'happy'); }
            if (held) {
              const want = clamp(Math.atan2(st.px - c.rx, Math.max(40, c.ry - st.py)) * 180 / Math.PI, -lim, lim);
              st.hold += (want - st.hold) * Math.min(1, DT * .02);
              idle = 0;
            }
          } else if (held) {
            // let go: she swings from where she was let go
            held = false; const a = st.hold; st.hold = null;
            if (Math.abs(a) > 5) {
              st.A = Math.max(st.A * .6, Math.abs(a)); st.ph = Math.sign(a) * Math.PI / 2;
              Sfx.whoosh(); Sfx.tone(380 + st.A * 15, .18, 'sine', .1, 0, 1.4);
              const h = headAt(me); burst(h.x, h.y + 40, 4);
              const nl = st.A >= 40 ? 5 : st.A >= 33 ? 4 : st.A >= 26 ? 3 : st.A >= 19 ? 2 : st.A >= 12 ? 1 : 0;
              if (nl > lvl) { lvl = nl; act.step(lvl); if (lvl === 2) bubble(me, '😄', false, 1100); }
              idle = 3000;
            } else idle = 3500;
          }
          inp.taps.length = 0;
          g.dragT = done ? null : backPt();
          if (!held) { const s = seatPt(); gr.at(s.x, s.y); } else { const p = seatPos(st, st.hold); gr.at(p.x, p.y - 24); }
          if (!held) st.A *= Math.pow(.99994, DT);
          if (st.A > 24) { laugh += DT; if (laugh > 2300) { laugh = 0; setExpr(me, 'giggle', 1100); giggle(); bubble(me, pick(['😆', '🤩', '😄']), false, 1100); } }
          if (lvl >= 5 && !done) { tReact('⭐', 'cheer'); later(1800, () => tReact('👏')); done = true; gr.show(false); tr.show(false); TT.Act.unhint(); TT.Needs.bump('fun', 6); g.won = true; if (g.partner) addPal(g.partner); Sfx.sparkle(); bubble(me, '🤩', false, 1500); doneBtn.classList.add('glowing'); TT.Act.hint(doneBtn, stage); }
          if (!held) idle += DT;
          if (!done && !held && idle > 6000) { idle = 0; hintIt(); tHelp(st.px, '✋↖️'); }
          if (!done && !held && Math.abs(cap() - tcap) > 1) { tcap = cap(); tr.at(); }
          if (!held && idle > (done ? 6000 : 15000) && st.A < 9) break;   // slowed right down: time to hop off
          yield;
        }
        gr.kill(); tr.kill(); st.hold = null; TT.Act.unhint();
        while (st.A > 8) { st.A *= Math.pow(.997, DT); yield; }
        const q = seatPos(st); me.attach = null; resetKid(me, q.x, st.py + st.L); me.y = 600;
        yield* jump(me, q.x + 34, 622, 340, 28);
        if (done) { setPose(me, 'cheer'); setExpr(me, 'happy'); yield* wait(900); }
      } finally { st.hold = null; if (st.user === me) st.user = null; resetKid(me); }
    },

    /* --- slide: drag her up the ladder rung by rung, then drag her down the slide --- */
    *slide(g) {
      if (SL.user && SL.user !== me) kick(friends.find(F => F.kid === SL.user));
      partnerMate(g, 1700, 630, -1);
      try {
        yield* walk(me, SL.x, 618, 300); me.face = 1; g.live = true;
        progress(['⭐', '⭐', '⭐', '⭐', '⭐', '🛝']);
        yield* settle();
        setPose(me, 'up');
        for (let i = 0; i < SL.rungs.length; i++) {
          const ry = SL.rungs[i], y0 = me.y, side = i % 2 ? 1 : -1;
          const ok = yield* dragTo(g, () => ({ x: me.x + side * 24.5, y: me.y - UPK }), () => ({ x: SL.x + side * 24.5, y: ry - UPK - 4 }), p => { me.y = y0 + (ry - y0) * p * .3; });
          if (!ok) return;
          Sfx.tone(480 + i * 90, .12, 'triangle', .08, 0, 1.3);
          const y1 = me.y; yield* tween(220, e => { me.y = lerp(y1, ry, ease(e)); });
          act.step(i + 1);
          if (i === 2 && g.partner) bubble(g.partner.kid, '👏', false, 1000, true);
        }
        setPose(me, null);
        yield* walk(me, SL.P[0][0] - 10, SL.top, 130);
        let st = 0, sliding = false, spk = 0;
        me.attach = slideAt(() => st); me.legK = .72;
        setExpr(me, 'happy'); bubble(me, '😃', false, 1100);
        const endP = slidePt(1), endTo = () => toStage(endP.x - 20, endP.y - 30);
        g.inp.taps.length = 0;
        TT.Act.hint(me.hit, stage, endTo);
        let idle = 0;
        for (;;) {
          if (g.quit) return;
          if (!sliding && g.inp.isDown && g.inp.cur) {
            const tt = slideProject({ x: g.inp.cur.wx, y: g.inp.cur.wy });
            if (tt > st) { st = Math.min(tt, st + DT * .0022); idle = 0; TT.Act.unhint(); }
            if (st > .08 && !g.whoosh) { g.whoosh = 1; Sfx.whoosh(); setExpr(me, 'giggle'); }
          }
          while (g.inp.taps.length) { const t = g.inp.taps.shift(); if (t.swipe && (t.dx > 25 || t.dy > 25)) sliding = true; }
          if (!g.inp.isDown && st > .25) sliding = true;
          if (sliding) { if (!g.whoosh) { g.whoosh = 1; Sfx.whoosh(); setExpr(me, 'giggle'); } st = Math.min(1, st + DT * .0012); }
          if (st > .05 && (spk += DT) > 160) { spk = 0; const p = slidePt(st); burst(p.x, p.y - 10, 2); }
          if (st >= 1) break;
          idle += DT; if (idle > 6500) { idle = 0; TT.Act.hint(me.hit, stage, endTo); tHelp(endP.x, '↘️'); }
          yield;
        }
        me.attach = null; me.ay = 556; me.rot = 0; me.legK = 1; me.x = endP.x; me.y = endP.y + 4;
        act.step(6);
        yield* jump(me, endP.x + 50, 622, 320, 20);
        setExpr(me, 'giggle', 1300); giggle(); bubble(me, '😆', false, 1100);
        yield* wait(700);
        yield* cheer(g, '🛝');
      } finally { if (SL.user === me) SL.user = null; resetKid(me); }
    },

    /* --- monkey bars: drag her hand to the next glowing bar, hand over hand --- */
    *bars(g) {
      if (MB.user && MB.user !== me) kick(friends.find(F => F.kid === MB.user));
      partnerMate(g, 2190, 630, -1);
      try {
        yield* walk(me, MB.left, 618, 300); me.face = 1; g.live = true;
        progress(['⭐', '⭐', '⭐', '⭐', '⭐', '🙌']);
        setPose(me, 'up'); me.y -= UPK; me.ay = HANDS;
        const x0 = me.x, y0 = me.y; yield* tween(800, e => { me.y = lerp(y0, MB.y, e); me.x = lerp(x0, (bx(0) + bx(1)) / 2 + 4, e); });
        me.legAmt = .35; yield* settle();
        for (let i = 0; i + 2 < MB.n; i++) {
          const a = me.x;
          const ok = yield* dragTo(g, () => ({ x: me.x + 24.5, y: MB.y }), () => ({ x: bx(i + 2) + 6, y: MB.y - 4 }), p => { me.x = a + p * 8; me.rot = p * 7; });
          if (!ok) return;
          Sfx.tone(520 + i * 80, .1, 'triangle', .08, 0, 1.4);
          setPose(me, 'reach'); me.ay = 118; const a2 = me.x, r0 = me.rot;
          yield* tween(200, e => { me.x = lerp(a2, bx(i + 1) + 4, e); me.rot = lerp(r0, 0, e) + Math.sin(e * Math.PI) * 4; });
          yield* wait(110);
          setPose(me, 'up'); me.ay = HANDS; const b = me.x;
          yield* tween(230, e => { me.x = lerp(b, (bx(i + 1) + bx(i + 2)) / 2 + 4, e); });
          me.rot = 0; act.step(i + 1);
          if (i === 1) bubble(me, '💪', false, 1000);
          if (i === 3 && g.partner) bubble(g.partner.kid, '👏', false, 1000, true);
        }
        setPose(me, null); me.legAmt = null; me.y += UPK; me.ay = 556;
        const y1 = me.y; yield* tween(380, e => { me.y = lerp(y1, 622, e * e); });
        Sfx.pop(); act.step(6);
        yield* cheer(g, '🙌');
      } finally { if (MB.user === me) MB.user = null; resetKid(me); }
    },

    /* --- climbing wall: drag a hand to each glowing hold, then ring the bell --- */
    *climb(g) {
      if (CL.user && CL.user !== me) kick(friends.find(F => F.kid === CL.user));
      partnerMate(g, 2180, 632, 1);
      try {
        yield* walk(me, CL.x, 618, 300); me.face = 1; g.live = true;
        progress(['⭐', '⭐', '⭐', '⭐', '🔔']);
        yield* settle();
        setPose(me, 'up'); me.y -= UPK; me.ay = HANDS;
        for (let i = 0; i < CL.holds.length; i++) {
          const [hx, hy, side] = CL.holds[i], x0 = me.x, y0 = me.y, tx = side ? hx - 24.5 : hx + 24.5;
          const ok = yield* dragTo(g, () => ({ x: me.x + (side ? 24.5 : -24.5), y: me.y }), () => ({ x: hx, y: hy }), p => { me.x = lerp(x0, tx, p * .3); me.y = lerp(y0, hy, p * .3); me.rot = p * (side ? 5 : -5); });
          if (!ok) return;
          Sfx.tone(500 + i * 110, .12, 'triangle', .08, 0, 1.3);
          const x1 = me.x, y1 = me.y, r1 = me.rot;
          yield* tween(300, e => { me.x = lerp(x1, tx, e); me.y = lerp(y1, hy, ease(e)); me.rot = lerp(r1, 0, e); });
          me.rot = 0; act.step(i + 1);
          if (i === 1) bubble(me, '💪', false, 1000);
        }
        setPose(me, null); me.y += UPK; me.ay = 556;
        const y0 = me.y, x0 = me.x; yield* tween(520, e => { me.y = lerp(y0, CL.deck, ease(e)); me.x = lerp(x0, 2312, e); });
        bubble(me, '😃', false, 1000); tReact('⭐');
        // reach up and give the bell a swing: drag her hand to it
        me.face = 1; setPose(me, 'catch');
        const xb = me.x;
        const okb = yield* dragTo(g, () => { const h = handsAt(me); return { x: h.x + 8, y: h.y }; }, () => ({ x: CL.bell[0], y: CL.bell[1] + 34 }), p => { me.x = xb + p * 8; me.rot = p * 6; });
        me.rot = 0; if (!okb) return;
        setPose(me, 'wave'); ringBell(); setExpr(me, 'happy'); act.step(5);
        yield* wait(500);
        yield* cheer(g, '🔔');
        yield* walk(me, 2394, CL.deck, 120);
        yield* jump(me, 2446, 622, 520, 40);
      } finally { if (CL.user === me) CL.user = null; resetKid(me); }
    },

    *seesaw(g) {
      claim(['seesaw']);
      friends.forEach(F => { if (F.kind === 'pair' && F.lead && F.lead.kind === 'seesaw') kick(F); });
      try {
        yield* walk(me, SS.x - SS.seat, 618, 300); me.face = 1; g.live = true;
        progress(['⭐', '⭐', '⭐', '⭐', '⭐']);
        yield* settle();
        const a0 = SS.a; yield* tween(400, e => { SS.a = lerp(a0, -SS.max, ease(e)); });
        me.attach = ssAt(-1); me.legK = .72;
        if (!g.partner) {
          // she needs a friend on the other end
          bubble(me, '👭❓', true, 3500);
          // the nearest friend comes over and waves: tap her to invite her
          const near1 = L => L.sort((p, q) => Math.abs(p.kid.x - me.x) - Math.abs(q.kid.x - me.x))[0];
          const c = near1(friends.filter(F => !['mate', 'pair', 'chase', 'ball', 'seesaw', 'follow'].includes(F.kind))) || near1(friends.filter(F => F.kind !== 'mate'));
          if (c && Math.abs(c.kid.x - (SS.x + 200)) > 120) {
            setTask(c, (function* () {
              yield* walk(c.kid, SS.x + 200, 634, 260); c.kid.face = -1;
              // she waits there, waving now and then, until the child picks a friend
              for (let n = 0; game === g && !g.partner && n < 12; n++) { tempPose(c.kid, 'wave', 1400); setExpr(c.kid, 'happy', 1400); bubble(c.kid, n ? '😊' : '👋', false, 1300, true); yield* wait(4000); }
            })(), 'aside');
            for (let t = 0; t < 6000 && c.kid.task && Math.abs(c.kid.x - (SS.x + 200)) > 4 && !g.inp.taps.some(t => t.kid && t.kid !== 'me' && t.kid !== 'teacher'); t += DT) { if (g.quit) return; yield; }
          }
          const pre = g.inp.taps.find(t => t.kid && t.kid !== 'me' && t.kid !== 'teacher');
          const t = pre || (yield* waitTap(g, t => !!t.kid && t.kid !== 'me' && t.kid !== 'teacher', c && c.kid.hit, undefined, '👭'));
          if (!t) return;
          g.partner = friends.find(F => F.def.id === t.kid);
          if (!g.partner) return;
          tReact('🤗');
          setExpr(me, 'happy', 900);
        }
        const P = g.partner;
        setTask(P, tMate(P, g, SS.x + SS.seat, 618, -1, function* (kd) { const q = ssSeat(1); yield* jump(kd, q.x, kd.y, 280, 30); kd.attach = ssAt(1); kd.legK = .72; }), 'mate');
        while (!g.mateReady) { if (g.quit) return; yield; }
        bubble(P.kid, '😊', false, 1000, true);
        for (let n = 0; n < 5; n++) {
          // push off: drag her up, her end rises and the friend goes down
          const lo = ssSeat(-1, -SS.max), hi = ssSeat(-1, SS.max);
          const ok = yield* dragTo(g, () => ({ x: lo.x, y: lo.y - 40 }), () => ({ x: hi.x, y: hi.y - 40 }), p => { SS.a = lerp(-SS.max, SS.max, p * .45); }, () => ghostKid(me, () => { const q = ssSeat(-1, SS.max); return { x: q.x, y: q.y, rot: SS.max * .3, ay: 345 }; }));
          if (!ok) return;
          boing(true); setExpr(me, 'happy', 1200);
          const a1 = SS.a; yield* tween(520, e => { SS.a = lerp(a1, SS.max, ease(e)); me.jy = Math.sin(e * Math.PI) * 12; });
          me.jy = 0; bubble(me, pick(['😆', '🤩', '😄']), false, 900); act.step(n + 1);
          yield* wait(240);
          boing(false); setExpr(P.kid, 'giggle', 900);
          yield* tween(620, e => { SS.a = lerp(SS.max, -SS.max, ease(e)); P.kid.jy = Math.sin(e * Math.PI) * 12; });
          P.kid.jy = 0;
          if (g.quit) return;
        }
        yield* cheer(g, '🎉');
      } finally { resetKid(me, me.x, 618); }
    },

    /* --- roundabout: spin it round with a circle drag --- */
    *round(g) {
      if (g.partner) setTask(g.partner, tRide(g.partner, g), 'mate');
      let rd = null;
      try {
        yield* walk(me, RD.x - 150, 624, 300); me.face = 1; g.live = true;
        rd = board(me); yield* hopOn(me, rd);
        progress(['🌀', '🌀', '🌀']);
        RD.riders.push(rd); me.attach = rideAt(rd);
        yield* settle();
        const rg = g.ring(RD.x + RD.r - 10, RD.y + 6, 60, 'grab'); rg.el.textContent = '✋';
        const hintTo = () => toStage(RD.x - RD.r + 20, RD.y + 20);
        TT.Act.hint(rg.el, stage, hintTo);
        let spun = 0, last = null, idle = 0, laugh = 0, wasSpin = false;
        for (;;) {
          if (g.quit) break;
          const inp = g.inp;
          if (inp.isDown && inp.cur) {
            const a = Math.atan2((inp.cur.ry - RD.y) / RD.sq, inp.cur.rx - RD.x);
            if (last != null) { let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; if (Math.abs(d) < 1.2) { RD.th += d; RD.w = RD.w * .75 + clamp(d / Math.max(DT, 8), -.012, .012) * .25; spun += Math.abs(d); } }
            last = a; idle = 0; TT.Act.unhint();
          } else { last = null; spun += Math.abs(RD.w) * DT; }
          while (inp.taps.length) { const t = inp.taps.shift(); if (!t.swipe) { idle = 0; TT.Act.hint(rg.el, stage, hintTo); } }
          const spin = Math.abs(RD.w) > .002;
          if (spin !== wasSpin) { wasSpin = spin; rg.show(!spin); if (spin) Sfx.whoosh(); }
          if (Math.abs(RD.w) > .004) { laugh += DT; if (laugh > 1600) { laugh = 0; const r = pick(RD.riders); if (r) { setExpr(r.kid, 'giggle', 1000); bubble(r.kid, pick(['😆', '🤩', '😄']), false, 1000, r.kid !== me); giggle(); } } }
          const turns = Math.min(3, Math.floor(spun / (Math.PI * 2))); if (turns !== act.cur) act.step(turns);
          if (spun > Math.PI * 6) break;
          idle += DT; if (idle > 6000) { idle = 0; if (!spin) { TT.Act.hint(rg.el, stage, hintTo); tHelp(RD.x, '🔄'); } }
          yield;
        }
        rg.kill();
        while (Math.abs(RD.w) > .0012) { RD.w *= Math.pow(.997, DT); yield; }
        if (!g.quit) { setExpr(me, 'giggle', 1200); bubble(me, '😵‍💫', false, 1200); yield* wait(900); yield* cheer(g, '🎉'); }
        RD.riders = RD.riders.filter(r => r !== rd); me.attach = null;
        yield* jump(me, me.x - 60, 626, 360, 28);
      } finally { RD.riders = RD.riders.filter(r => r !== rd); resetKid(me); }
    },

    /* --- sandpit: dig with the spade, then pat the heap into a castle --- */
    *sand(g) {
      if (g.partner) setTask(g.partner, tSand(g.partner, g), 'mate');
      try {
        yield* walk(me, SD.x - 96, 630, 300); me.face = 1; g.live = true;
        progress(['⭐', '⭐', '⭐', '⭐', '⭐', '🏰']);
        yield* settle();
        let dig = 0, crumb = 0, patting = false, inHeap = false, pats = 0;
        // the castle is drawn once: each pat brings in its next piece. A faded full-size heap shows how big it will grow.
        const hs = [0, 1, 2, 3].map(i => i ? heapSvg(i).slice(heapSvg(i - 1).length) : heapSvg(0));
        HEAP.el.innerHTML = `<svg viewBox="-75 -122 150 130">${hs[0]}${hs.slice(1).map(m => `<g class="yd-hs">${m}</g>`).join('')}</svg>`; HEAP.set('scale(.12)');
        const heapPart = () => { const d = document.createElement('div'); d.className = 'yd-part'; d.style.cssText = HEAP.el.style.cssText; d.innerHTML = `<svg viewBox="-75 -122 150 130">${heapSvg(0)}</svg>`; return d; };
        let hg = ghost(heapPart, () => ({ tf: 'none', z: String(+HEAP.el.style.zIndex - 1) }));
        g.toolAt = [SD.x - 120, 548];
        const h0 = toStage(g.toolAt[0], g.toolAt[1]), scrub = TT.Act.scrubber();
        const opt = g.toolOpt = {
          html: SPADE, x: h0.x - 40, y: h0.y - 40, w: 80, h: 80, grab: [.42, .62], cls: 'glow yd-spade',
          down() { setPose(me, 'catch'); },
          move(p, d) {
            const w = toWorld(p.x, p.y);
            if (patting) {
              // bring the spade down on the heap to pat it into shape
              const dd = Math.hypot((w.x - SD.hx) * k, (w.y - (SD.hy - 40)) * k);
              if (!inHeap && dd < 60 * Math.max(.8, k) && d.dy > 1 && d.dy > Math.abs(d.dx)) { inHeap = true; pats++; }
              else if (inHeap && dd > 85 * Math.max(.8, k)) inHeap = false;
              return;
            }
            if (((w.x - SD.x) / (SD.rx + 30)) ** 2 + ((w.y - SD.y) / (SD.ry + 50)) ** 2 < 1) {
              dig += scrub.feed(d.dx, d.dy) / Math.max(.6, k);
              if ((crumb += Math.hypot(d.dx, d.dy)) > 26) { crumb = 0; floaty('●', w.x, w.y, 'crumb'); digS(); }
            }
          },
          up() { setPose(me, null); return false; },
        };
        const tool = g.tool = TT.Act.tool(stage, opt);
        const heapTo = () => toStage(SD.hx, SD.hy - 10);
        TT.Act.hint(tool, stage, heapTo);
        let idle = 0, lastDig = 0;
        const NEED = 1300;
        while (dig < NEED) {
          if (g.quit) return;
          if (dig !== lastDig) { lastDig = dig; idle = 0; HEAP.set(`scale(${(.12 + .88 * Math.min(1, dig / NEED)).toFixed(3)})`); const sd = Math.floor(dig / NEED * 3); if (sd !== act.cur) act.step(sd); }
          idle += DT; if (idle > 6000) { idle = 0; TT.Act.hint(tool, stage, heapTo); tHelp(SD.x, '🏰'); }
          yield;
        }
        HEAP.set('scale(1)'); setPose(me, null); hg.kill();
        Sfx.pop(); bubble(me, '😃', false, 1000);
        // now pat it with the spade: bring it down on the heap, lift, and again
        while (tool.classList.contains('held')) { if (g.quit) return; yield; }   // let go of the spade first
        patting = true; tool.reset();
        // now a faded finished castle waits on the heap
        const castlePart = () => { const d = heapPart(); d.querySelector('svg').innerHTML = heapSvg(3); return d; };
        hg = ghost(castlePart, () => ({ tf: 'none', z: String(+HEAP.el.style.zIndex + 1) }));
        const patTo = () => toStage(SD.hx, SD.hy - 40);
        TT.Act.hint(tool, stage, patTo);
        let done = 0; idle = 0;
        while (done < 3) {
          if (g.quit) return;
          if (pats > done) {
            done++; idle = 0;
            tempPose(me, 'catch', 300); Sfx.tone(240, .08, 'triangle', .09); Sfx.tone(320 + done * 80, .12, 'sine', .07, .08);
            const pc = HEAP.el.querySelectorAll('.yd-hs')[done - 1]; if (pc) pc.classList.add('on'); act.step(3 + done);
            HEAP.el.classList.remove('pat'); void HEAP.el.offsetWidth; HEAP.el.classList.add('pat');
            for (let j = 0; j < 3; j++) floaty('●', SD.hx + rand(-50, 50), SD.hy - rand(10, 40), 'crumb');
            if (done === 3) burst(SD.hx, SD.hy - 60, 12);
          }
          if (tool.classList.contains('held')) idle = 0;
          idle += DT; if (idle > 6000) { idle = 0; TT.Act.hint(tool, stage, patTo); tHelp(SD.hx, '🏰'); }
          yield;
        }
        hg.kill(); tool.classList.add('yd-gone'); setTimeout(() => tool.remove(), 320); g.tool = null; TT.Act.unhint();
        yield* cheer(g, '🏰');
      } finally { setPose(me, null); resetKid(me); }
    },

    /* --- hopscotch: tap the next square and she hops there, hop, hop, hop --- */
    *hop(g) {
      if (HOPS.user && HOPS.user !== me) kick(friends.find(F => F.kid === HOPS.user));
      partnerMate(g, 856, 640, -1);
      try {
        yield* walk(me, 462, HOP_Y, 300); me.face = 1; g.live = true;
        progress(['⭐', '⭐', '⭐', '⭐', '⭐', '⭐']);
        yield* settle();
        for (let i = 0; i < HOPS.length; i++) {
          const h = HOPS[i];
          // tap the next glowing square (a star sits on it, a faded her waits there) and she hops onto it
          const mk = g.ring(h.x, HOP_Y - 6, 60, 'yd-hopmk'); mk.el.textContent = '⭐';
          const gh = ghostKid(me, () => ({ x: h.x, y: HOP_Y }));
          let tp = null;
          try { tp = yield* waitTap(g, t => !t.swipe && ((Math.hypot((t.rx - h.x) * k, (t.ry - (HOP_Y - 6)) * k) < 80) || (t.rx > me.x + 12 && t.rx < 840 && t.ry > 560 && t.ry < 700)), mk.el, null, '⭐'); }
          finally { mk.kill(); gh.kill(); }
          if (!tp) return;
          hopS(i);
          yield* jump(me, h.x, HOP_Y, 380, 34);
          if (h.n.length > 1) burst(h.x, HOP_Y - 20, 4);
          act.step(i + 1);
        }
        me.face = -1; yield* jump(me, 790, HOP_Y, 320, 28);
        yield* cheer(g, '🎉');
      } finally { resetKid(me); }
    },

    /* --- catch with a friend: drag the ball up into her hands, then drag it back to the friend --- */
    *ball(g) {
      let P = g.partner;
      const pair = friends.find(F => F.kind === 'ball');
      if (!P && pair) P = pair;
      if (!P) P = friends.filter(F => F.kind !== 'mate').sort((p, q) => Math.abs(p.kid.x - FD.b) - Math.abs(q.kid.x - FD.b))[0];
      if (pair && pair !== P) kick(pair);
      g.partner = P;
      setTask(P, tMate(P, g, FD.b, FD.y, -1), 'mate');
      try {
        yield* walk(me, FD.a, FD.y, 300); me.face = 1; g.live = true;
        progress(['⚽', '⚽', '⚽']);
        while (!g.mateReady) { if (g.quit) return; yield; }
        yield* settle();
        if (BALL.held !== P.kid) yield* throwBall(BALL.held, P.kid, 600, 40);
        const ballEl = BALL.part.el;
        for (let n = 0; n < 3; n++) {
          tempPose(P.kid, 'catch', 600); setExpr(P.kid, 'happy', 900);
          yield* wait(500);
          Sfx.whoosh();
          // the friend tosses it; it bounces over to her feet
          const p0 = handsAt(P.kid), land = { x: me.x + 34, y: 648 };
          BALL.held = null; BALL.fly = true;
          yield* tween(1000, e => { BALL.x = lerp(p0.x, land.x, e); BALL.y = lerp(p0.y, land.y, e) - Math.sin(e * Math.PI) * 120; BALL.spin += DT * .5; });
          yield* tween(360, e => { BALL.y = land.y - Math.sin(e * Math.PI) * 26; BALL.spin += DT * .3; });
          BALL.fly = false; Sfx.pop(); setPose(me, 'catch');
          if (g.quit) return;
          // pick it up: drag the ball up into her hands
          const b0 = { x: BALL.x, y: BALL.y };
          const okc = yield* dragTo(g, () => b0, () => handsAt(me), q => { const h = handsAt(me); BALL.x = lerp(b0.x, h.x, q); BALL.y = lerp(b0.y, h.y, q); }, () => ghostBall(() => handsAt(me)));
          if (!okc) return;
          BALL.held = me; bubble(me, '🙌', false, 1000); setExpr(me, 'happy', 900); giggle(); Sfx.pop();
          yield* wait(300);
          // throw it back: drag the ball towards the friend and let go
          const okt = yield* dragTo(g, () => handsAt(me), () => { const a = handsAt(me), b = handsAt(P.kid); return { x: lerp(a.x, b.x, .4), y: lerp(a.y, b.y, .4) - 30 }; }, q => {
            if (!q) { BALL.held = me; return; }
            const a = handsAt(me), b = handsAt(P.kid); BALL.held = null; BALL.x = lerp(a.x, b.x, q * .3); BALL.y = lerp(a.y, b.y, q * .3) - q * 10;
          }, () => ghostBall(() => handsAt(P.kid)));
          if (!okt) return;
          setPose(me, 'cheer'); Sfx.whoosh();
          yield* throwBall(null, P.kid, 800, 90);
          setPose(me, null); tempPose(P.kid, 'catch', 600); Sfx.pop();
          bubble(P.kid, n === 2 ? '👏' : pick(['😄', '🙌']), false, 1000, true); act.step(n + 1);
          yield* wait(450);
        }
        yield* cheer(g, '⚽');
      } finally { if (BALL.held === me || BALL.fly) dropBall(); setPose(me, null); resetKid(me); }
    },
  };

  /* ================= the teacher on playground duty ================= */
  // the same teacher as the classroom (look copied from act-school.js)
  const TEACHER = (() => {
    const o = { top: null, bottom: null, dress: 'dress_shirtdress_0', jacket: 'jacket_cardigan_0', shoes: 'shoes_flats_0', socks: null, hat: null, neck: null, hand: null, eyewear: 'eyewear_round_0', back: null, hairacc: null };
    for (const n in o) if (o[n] && TT.ITEMS && !TT.ITEMS[o[n]]) o[n] = null;
    return { skin: TT.SKINS[4], eyes: TT.EYES[1], hair: { style: 'bun', color: '#4a2f22' }, makeup: { shadow: null, blush: null, lips: '#d98a7a', lashes: 'natural', sticker: null }, nails: { shape: 'round', list: [0, 1, 2, 3, 4].map(() => ({ c: '#ff8fb1', art: null, gem: null })) }, outfit: o };
  })();
  // where she stands while the child plays on each piece (beside it, not on it)
  const TSPOT = { hop: 830, swing: 1215, slide: 1722, bars: 2105, climb: 2212, seesaw: 2560, round: 3115, sand: 3445, ball: 3680 };
  const T_Y = 598;
  const CUP = `<i class="yd-steam"><svg viewBox="-24 -34 48 58"><path d="M-6,-12 Q-10,-20 -6,-27 M4,-12 Q0,-20 4,-28" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/></svg></i><svg viewBox="-24 -34 48 58"><path d="M-15,-8 L15,-8 L12,14 Q0,20 -12,14 Z" fill="#ff9fd0" stroke="${O('#ff9fd0')}" stroke-width="2.4" stroke-linejoin="round"/><path d="M14,-3 Q24,-2 22,7 Q20,12 12,10" fill="none" stroke="${O('#ff9fd0')}" stroke-width="3"/><circle cx="-3" cy="3" r="3.5" fill="#fff" opacity=".7"/><ellipse cx="0" cy="-8" rx="15" ry="3.5" fill="#c98a5a" stroke="${O('#ff9fd0')}" stroke-width="2"/></svg>`;
  const WHISTLE = `<svg viewBox="-30 -30 60 60"><g class="yd-wl"><path d="M18,-14 l8,-6 M20,-4 l10,-2 M18,6 l8,5" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g><rect x="-22" y="-7" width="22" height="12" rx="4" fill="#9fb4c8" stroke="#5f7184" stroke-width="2"/><circle cx="6" cy="2" r="11" fill="#c7d6e4" stroke="#5f7184" stroke-width="2.2"/><circle cx="6" cy="2" r="4" fill="#5f7184"/></svg>`;
  let teacher = null, tHelpAt = 0, whistleAt = 0, tLookAt = 0, tCupOn = null;
  function makeTeacher() {
    const kd = makeKid('teacher', () => TEACHER, null);
    kd.sc = 1.22;
    const cup = document.createElement('div'); cup.className = 'yd-cup'; cup.innerHTML = CUP;
    const wh = document.createElement('div'); wh.className = 'yd-whistle'; wh.innerHTML = WHISTLE;
    kd.body.append(cup, wh); kd.cupEl = cup; kd.whEl = wh;
    kd.extra = [[cup, 214, 326, 44], [wh, 150, 186, 46]];
    kidLayout(kd);
    return kd;
  }
  function* tWalk(kd, x, y, speed) {
    if (kd.ay !== 556 || kd.attach) resetKid(kd);
    kd.walking = true;
    try {
      for (;;) {
        const dx = x - kd.x, dy = y - kd.y, d = Math.hypot(dx, dy), st = speed * DT / 1000;
        if (d <= st || d < 1) break;
        kd.x += dx / d * st; kd.y += dy / d * st;
        if (Math.abs(dx) > 2) kd.face = dx > 0 ? 1 : -1;
        yield;
      }
      kd.x = x; kd.y = y;
    } finally { kd.walking = false; }
  }
  // she strolls slowly so she is always near where the child is playing
  function dutySpot() {
    if (game && TSPOT[game.eq]) return TSPOT[game.eq];
    const gap = Math.abs((teacher.want || 0) - me.x);
    if (!teacher.want || gap > Math.max(200, viewW * .5) || (gap < 80 && !me.walking)) {
      const off = clamp(viewW * rand(.28, .36), 95, 320), side = me.x - off < 470 ? 1 : me.x + off > W - 120 ? -1 : Math.random() < .5 ? -1 : 1;
      teacher.want = clamp(me.x + side * off, 470, W - 120);
    }
    return teacher.want;
  }
  function* tDuty() {
    const kd = teacher;
    for (;;) {
      const x = dutySpot();
      if (Math.abs(x - kd.x) > 30) yield* guard(tWalk(kd, x, T_Y, game ? 150 : 95), () => dutySpot() === x);
      else {
        // stand and watch her
        if (!kd.walking && Math.abs(me.x - kd.x) > 20) { const f = me.x > kd.x ? 1 : -1; if (f !== kd.face) kd.face = f; }
        yield* wait(500);
        if (!game && Math.random() < .03) teacher.want = 0;
      }
    }
  }
  // her eyes follow the child
  function teacherLook() {
    if (NOW < tLookAt) return; tLookAt = NOW + 160;
    const kd = teacher, s = kd.sc, hx = kd.x, hy = kd.y - (556 - 150) * K * s, m = headAt(me);
    let dx = (m.x - hx) * kd.face, dy = m.y - hy; const d = Math.hypot(dx, dy) || 1, r = Math.min(3.2, d / 30);
    dx = Math.round(dx / d * r * 2) / 2; dy = Math.round(dy / d * r * 2) / 2;
    const on = !kd.pose;
    if (on !== tCupOn) { tCupOn = on; kd.cupEl.classList.toggle('off', !on); }
    const key = kd.key + '|' + dx + ',' + dy;
    if (key === kd.pk) return; kd.pk = key;
    kd.m.querySelectorAll('.pupil').forEach(p => p.setAttribute('transform', `translate(${dx} ${dy})`));
  }
  function tReact(emo, pose) {
    if (!teacher) return;
    setExpr(teacher, 'happy', 1400);
    if (pose) tempPose(teacher, pose, 1100);
    bubble(teacher, emo, false, 1500, true);
  }
  // when the child is stuck she points the way and thinks of the next step
  function tHelp(wx, emo) {
    if (!teacher || NOW < tHelpAt) return; tHelpAt = NOW + 6500;
    if (!teacher.walking) teacher.face = wx > teacher.x ? 1 : -1;
    tempPose(teacher, 'wave', 1800); setExpr(teacher, 'happy', 1800);
    bubble(teacher, emo, true, 2600, true);
  }
  const ARROWS = ['➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️', '⬆️', '↗️'];
  const arrowFor = (dx, dy) => ARROWS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
  function teacherTap() {
    if (!teacher) return;
    Sfx.tone(660, .12, 'sine', .08); Sfx.tone(880, .14, 'sine', .07, .1);
    if (!teacher.walking) teacher.face = me.x > teacher.x ? 1 : -1;
    if (Math.random() < .5) { tempPose(teacher, 'wave', 1200); setExpr(teacher, 'happy', 1200); }
    else setExpr(teacher, 'wink', 1100);
    bubble(teacher, pick(['😊', '⭐', '👋', '💖', '🌟']), false, 1300, true);
  }
  // now and then: a whistle, and the kids wave and run somewhere new (never during her game)
  function blowWhistle() {
    const kd = teacher; if (!kd) return;
    kd.whEl.classList.add('on'); setExpr(kd, 'surprised', 1000);
    [0, .16, .32].forEach(t => Sfx.tone(2100, .12, 'square', .025, t, 1.05));
    later(1100, () => kd.whEl.classList.remove('on'));
    later(650, () => {
      if (game) return;
      const busy = ['follow', 'pair', 'mate', 'chase', 'ball', 'seesaw'];
      friends.forEach(F => {
        if (busy.includes(F.kind) || (invite && invite.F === F)) return;
        setTask(F, (function* () {
          const c = F.kid; resetKid(c); tempPose(c, 'wave', 900); setExpr(c, 'happy', 900); bubble(c, '👋', false, 1000, true);
          yield* wait(rand(200, 700));
          yield* walk(c, clamp(cam + viewW / 2 + rand(-500, 500), 470, W - 90), rand(616, 662), 300);
        })(), 'run');
      });
    });
  }
  function teacherTick() {
    if (!teacher) return;
    teacherLook();
    if (!game && NOW > whistleAt && !teacher.walking) { whistleAt = NOW + rand(38000, 52000); blowWhistle(); }
  }

  /* ================= touch ================= */
  function bindInput() {
    let ptr = null;
    const sp = e => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const info = (p, target, lift = 0) => {
      const w = toWorld(p.x, p.y), wl = toWorld(p.x, p.y - lift);
      const eqEl = target && target.closest && target.closest('[data-eq]'), kidEl = target && target.closest && target.closest('.yd-hit');
      return { x: p.x, y: p.y, wx: wl.x, wy: wl.y, rx: w.x, ry: w.y, target, eq: eqEl ? eqEl.dataset.eq : null, kid: kidEl ? kidEl.dataset.kid : null, badge: !!(eqEl && eqEl.classList.contains('yd-badge')), door: !!(target && target.closest && target.closest('[data-door]')) };
    };
    stage.addEventListener('pointerdown', e => {
      if (e.target.closest('.tool, .yd-done') || ptr) return;
      Sfx.init(); lastIn = NOW || now();
      const p = sp(e);
      ptr = { id: e.pointerId, x0: p.x, y0: p.y, t0: now(), moved: false, cam0: cam, target: e.target, lift: TT.lift(e) };
      try { stage.setPointerCapture(e.pointerId); } catch (_) { }
      if (game && game.live) { game.inp.isDown = true; game.inp.cur = info(p, e.target, ptr.lift); }
    });
    stage.addEventListener('pointermove', e => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const p = sp(e);
      if (Math.hypot(p.x - ptr.x0, p.y - ptr.y0) > 12) ptr.moved = true;
      if (game && game.live) { game.inp.cur = info(p, null, ptr.lift); }
      else if (ptr.moved) { cam = clampCam(ptr.cam0 - (p.x - ptr.x0) / k); camFree = true; }
    });
    const end = e => {
      if (!ptr || e.pointerId !== ptr.id) return;
      const t = ptr; ptr = null; lastIn = NOW || now();
      const p = sp(e), tap = info(p, t.target, t.lift);
      if (game && game.live) {
        game.inp.isDown = false; game.inp.cur = null;
        if (e.type === 'pointercancel') return;
        if (!t.moved) {
          if (tap.kid === 'teacher') { teacherTap(); return; }
          if ((tap.badge && tap.eq !== game.eq) || tap.door) { quitGame(); onTap(tap); return; }
          game.inp.taps.push(tap);
        } else game.inp.taps.push(Object.assign(tap, { swipe: true, dx: p.x - t.x0, dy: p.y - t.y0 }));
        return;
      }
      if (e.type === 'pointercancel' || t.moved) return;
      if (game && !game.live) quitGame();
      onTap(tap);
    };
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  }
  function onTap(t) {
    if (!me) return;
    TT.Act.unhint();
    if (t.kid) {
      if (t.kid === 'teacher') { teacherTap(); return; }
      if (t.kid === 'me') { if (!me.attach) { setExpr(me, 'giggle', 1000); giggle(); bubble(me, pick(['😆', '🤭', '😊']), false, 1100); tempPose(me, 'cheer', 700); } return; }
      const F = friends.find(F => F.def.id === t.kid); if (F) { tapFriend(F); return; }
    }
    if (t.door) { camFree = false; meTask((function* () { yield* walk(me, DOOR.x, 612, 320); Sfx.whoosh(); bubble(me, '🏫', true, 900); yield* wait(450); if (sec.classList.contains('active')) later(0, () => A.go('school')); })()); return; }
    if (t.eq) { startGame(t.eq); return; }
    walkMe(t.wx, t.wy);
  }

  /* ================= the loop ================= */
  const camWant = () => clampCam(game && game.live ? (FIT[game.eq] ? (typeof FIT[game.eq][0] === 'function' ? FIT[game.eq][0]() : FIT[game.eq][0]) : EQ[game.eq].x) - viewW / 2 : me.x - viewW / 2);
  function frame(t) {
    raf = requestAnimationFrame(frame);
    DT = Math.min(50, t - (lastT || t)) || 16; lastT = t; NOW = t;
    try {
      stepKid(me);
      if (game) stepGame();
      for (const F of friends) { stepKid(F.kid); friendLife(F); }
      if (teacher) { stepKid(teacher); teacherTick(); }
      // swings
      for (const st of SW.seats) {
        if (st.hold == null) st.ph += DT * .0029;
        if (!st.user) { st.A *= Math.pow(.9975, DT); if (st.A < 2.5) st.A = 2.5; }   // empty seats sway in the breeze
        st.r = st.hold != null ? st.hold : st.A * Math.sin(st.ph);
        st.part.set(`rotate(${f1(st.r)}deg)`);
      }
      PLANK.set(`rotate(${f1(SS.a + Math.sin(NOW * .0016) * .7)}deg)`);   // a little wobble keeps it alive
      // roundabout
      const holding = game && game.eq === 'round' && game.inp.isDown;
      if (!holding) { RD.th += RD.w * DT; RD.w *= Math.pow(.99935, DT); }
      if (!(game && game.eq === 'round') && Math.abs(RD.w) < .00025) RD.w = RD.w < 0 ? -.00025 : .00025;   // drifts round slowly
      if (Math.abs(RD.w) < 1e-5) RD.w = 0;
      PLAT.set(`scaleY(${RD.sq}) rotate(${f1((RD.th * 180 / Math.PI) % 360)}deg)`);
      // ball
      if (BALL.held) { const h = handsAt(BALL.held); BALL.x = h.x; BALL.y = h.y; }
      const bz = String(BALL.held ? +BALL.held.z + 1 : 100 + Math.round(Math.max(BALL.y, 560) / 2) + 2);
      if (bz !== BALL.z) { BALL.z = bz; BALL.part.el.style.zIndex = bz; }
      const rest = !BALL.held && !BALL.fly && !(game && game.eq === 'ball'), rk = rest ? Math.sin(NOW * .0035) : 0;   // resting ball rocks to and fro
      BALL.part.set(`translate3d(${f1((BALL.x + rk * 1.6) * k)}px,${f1(BALL.y * k)}px,0) rotate(${Math.round(BALL.spin + rk * 14) % 360}deg)`);
      // kids
      for (const kd of allKids()) { kidTick(kd); kidApply(kd); }
      // zoom to fit the piece she is playing on (phones in portrait); a one-off relayout, never per frame
      if ((game && game.live && FIT[game.eq] ? game.eq : null) !== zoomEq) { const kOld = k; layout(); if (k !== kOld) { cam = camWant(); worldTf = ''; } }
      // camera
      if (!camFree || (game && game.live)) { const want = camWant(); cam += (want - cam) * Math.min(1, DT * .005); if (Math.abs(want - cam) < .3) cam = want; }
      applyWorld();
      glowTick(); inviteTick();
      if (laters.length) { const due = laters.filter(l => NOW >= l[0]); laters = laters.filter(l => NOW < l[0]); due.forEach(l => l[1]()); }
      // she thinks of something to play when nothing is happening
      if (!game && !me.task && !me.walking && NOW - lastIn > 7500 && NOW > idleThink) {
        idleThink = NOW + 9000;
        const eq = invite ? invite.eq : Object.keys(EQ).filter(id => id !== 'door').sort((a, b) => Math.abs(EQ[a].x - me.x) - Math.abs(EQ[b].x - me.x))[Math.floor(Math.random() * 2)];
        bubble(me, ICON[eq], true, 2800); glow(eq, 4000);
        if (TT.Guide.usable(EQ[eq].el)) TT.Act.hint(EQ[eq].el, stage);
        later(900, () => { if (!game) tHelp(EQ[eq].x, ICON[eq]); });
      }
    } catch (err) { console.error(err); }
  }

  /* ================= enter / leave ================= */
  function stopAll() {
    cancelAnimationFrame(raf); raf = 0;
    if (game) quitGame();
    for (const kd of allKids()) { const it = kd.task; kd.task = null; if (it) try { it.return(); } catch (_) { } }
    TT.Act.unhint();
    if (world) world.querySelectorAll('.emote, .bp').forEach(n => n.remove());
    rings.forEach(o => o.kill());
    laters = [];
  }
  A.SCENES.yard = {
    enter() {
      stopAll();
      if (!built) build();
      visit++;
      layout();
      // clean playground
      allKids().forEach(kd => kd.el.remove()); friends = []; me = null; teacher = null; tCupOn = null;
      SW.seats.forEach(st => { st.user = null; st.A = 0; st.r = 0; });
      SS.a = 10; SS.users = 0; RD.th = 0; RD.w = 0; RD.riders = []; SD.users = 0; SL.user = MB.user = CL.user = HOPS.user = null;
      HEAP.el.innerHTML = ''; HEAP.set('scale(1)');
      BALL.held = null; BALL.fly = false; BALL.users = 0; BALL.x = FD.a + 70; BALL.y = 646;
      for (const id in EQ) EQ[id].el.classList.remove('want', 'gone');
      for (const g in glows) delete glows[g];
      invite = null; game = null; doneBtn.classList.remove('on');
      // her, coming out of the school door
      me = makeKid('me', () => S(), null);
      me.x = DOOR.x; me.y = 612;
      me.task = walk(me, 440, 626, 220);
      // five friends, already busy playing
      const pickF = TT.FRIENDS.slice().sort(() => Math.random() - .5).slice(0, 5);
      friends = pickF.map(def => { const F = { def, kid: makeKid(def.id, () => def.look, def), rest: 0, waveAt: 0 }; updateTag(F); return F; });
      const [a, b, c, d, e] = friends;
      a.kid.x = SW.seats[1].px + 8; a.kid.y = 606; setTask(a, tSwing(a, SW.seats[1]), 'swing'); SW.seats[1].A = 18;
      b.kid.x = SL.x; b.kid.y = 618; setTask(b, tSlide(b), 'slide');
      c.kid.x = 462; c.kid.y = HOP_Y; setTask(c, tHop(c), 'hop');
      d.kid.x = 860; d.kid.y = 650; e.kid.x = 760; e.kid.y = 660; { const p = puppet(); setTask(e, p, 'pair'); e.lead = d; setTask(d, tChase(d, e, p), 'chase'); }
      // the teacher on playground duty, cup of tea in hand
      teacher = makeTeacher(); teacher.x = 620; teacher.y = T_Y; teacher.face = -1; teacher.task = tDuty();
      cam = clampCam(me.x - viewW * .3); camFree = false; worldTf = '';
      allKids().forEach(kidApply); applyWorld();
      NOW = now(); lastIn = NOW; idleThink = NOW + 6000; inviteAt = NOW + 7000; whistleAt = NOW + 26000; tHelpAt = 0; tLookAt = 0;
      lastT = 0; raf = requestAnimationFrame(frame);
    },
    leave() { stopAll(); },
    render() { if (me) kidDraw(me, true); },
  };

  // for tests and grown-ups poking at the console
  TT.Yard = { target: () => game && game.dragT ? toClient(game.dragT.x, game.dragT.y) : null, toClient, game: () => game, me: () => me, teacher: () => teacher, whistle: () => blowWhistle(), friends: () => friends, start: startGame, EQ, SW, SS, RD, SD, BALL: () => BALL, k: () => k, cam: () => cam };
})(window.TT);
