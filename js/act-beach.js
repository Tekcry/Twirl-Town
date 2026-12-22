/* Twirl Town - the beach (scene 'beach').
   A wide side view she walks along: a beach hut to change in, her towel and umbrella (sunscreen),
   an ice cream cart, a sandcastle spot, friends with a beach ball, wet sand for a shell hunt and the sea
   (wade, swim to the buoy, jump the waves, float on a rubber ring, snorkel for treasure).
   Each spot opens a close-up, hands-on mini game. Swimming needs a swimming costume.
   Built for older tablets: the big picture is drawn once, people and toys are small SVG layers moved
   with CSS transforms, waves and gulls are compositor animations that stop under html.lowfx. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, L, at } = TT.H;
  const shade = TT.shade, NS = 'http://www.w3.org/2000/svg';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const EZ = { lin: u => u, io: u => (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2), out: u => 1 - (1 - u) ** 2, in: u => u * u, back: u => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2 };
  const ol = c => shade(c, -.3);
  const pic = (vb, s) => `<svg viewBox="${vb}">${s}</svg>`;

  /* ================= sounds (tiny synth, no files) ================= */
  const Noise = {
    buf: null,
    burst(freq, dur = .2, vol = .05, q = 1) {
      const c = Sfx.ctx; if (!c || !Sfx.on) return;
      if (!this.buf) { this.buf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
      s.buffer = this.buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .03); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(c.destination); s.start(); s.stop(t + dur + .05);
      s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); };
    },
  };
  let rubT = 0;
  const snd = {
    splash: n => { Noise.burst(1100, .25 + n * .08, .05 + n * .012, .6); Sfx.tone(170, .22, 'sine', .07, 0, .5); },
    giggle: () => [0, .12, .24].forEach((w, i) => Sfx.tone(820 + i * 130, .09, 'triangle', .07, w, 1.25)),
    hit: () => Sfx.tone(300, .1, 'triangle', .11, 0, 1.6),
    gasp: () => Sfx.tone(520, .15, 'sine', .07, 0, 1.5),
    stroke: () => Noise.burst(rnd(700, 1000), .18, .035, .8),
    blub: () => Sfx.tone(rnd(500, 800), .07, 'sine', .05, 0, 1.7),
    whoosh: () => { Sfx.tone(700, .7, 'sine', .05, 0, .35); Noise.burst(2400, .6, .03, .5); },
    dig: () => Noise.burst(rnd(260, 420), .16, .07, 1.4),
    pour: () => Noise.burst(700, .35, .045, .7),
    pat: () => { Sfx.tone(130, .09, 'sine', .16, 0, .6); Noise.burst(300, .08, .05, 1); },
    squirt: () => { Noise.burst(1500, .2, .045, 2); Sfx.tone(260, .14, 'sine', .07, 0, 2); },
    rub: () => { const t = now(); if (t - rubT < 110) return; rubT = t; Noise.burst(rnd(1800, 2600), .07, .02, 1.5); },
    lick: () => Sfx.tone(rnd(560, 680), .09, 'sine', .08, 0, 1.4),
    crunch: () => Noise.burst(2600, .14, .06, 1),
    ding: () => [1318, 1760, 2093].forEach((f, i) => Sfx.tone(f, .45, 'sine', .07, i * .1)),
    gull: () => [0, .2].forEach(w => Sfx.tone(1500, .15, 'triangle', .025, w, .7)),
    wave: () => Noise.burst(450, 1.1, .045, .4),
    plop: () => Sfx.tone(rnd(480, 620), .1, 'sine', .11, 0, 1.7),
    tick: () => Sfx.tone(rnd(1800, 2400), .03, 'square', .015),
    boing: n => Sfx.tone(150 + n * 25, .28, 'sine', .12, 0, 2.2),
    cheer: () => [523, 659, 784, 1046].forEach((f, i) => Sfx.tone(f, .22, 'triangle', .07, i * .09)),
  };

  /* timers, tweens and one frame loop, all dropped when the scene is left */
  function session() {
    let alive = true, raf = 0;
    const ts = new Set(), anims = new Set();
    const s = {
      alive: () => alive,
      later(fn, ms) { const t = setTimeout(() => { ts.delete(t); if (alive) fn(); }, ms); ts.add(t); return t; },
      wait(ms) { return new Promise(r => s.later(r, ms)); },
      anim(ms, fn, ez = EZ.io) { return new Promise(res => { if (alive) anims.add({ t0: now(), ms: Math.max(1, ms), fn, ez, res }); }); },
      loop(fn) {
        let last = now();
        const tick = () => {
          if (!alive) return;
          const t = now(), dt = Math.min(.05, (t - last) / 1000); last = t;
          anims.forEach(a => { const u = Math.min(1, (t - a.t0) / a.ms); a.fn(a.ez(u)); if (u >= 1) { anims.delete(a); a.res(); } });
          fn(dt, t);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      end() { alive = false; ts.forEach(clearTimeout); ts.clear(); anims.clear(); cancelAnimationFrame(raf); },
    };
    return s;
  }
  let ses = session(); ses.end();

  /* ================= scene frame ================= */
  const STEP_IDS = ['hut', 'sun', 'ice', 'castle', 'ball', 'shells', 'sea'];
  const STEP_EMO = { hut: '👙', sun: '🧴', ice: '🍦', castle: '🏰', ball: '🏐', shells: '🐚', sea: '🏊‍♀️' };
  const act = TT.Act.scene('beach', { back: 'town', steps: STEP_IDS.map(i => STEP_EMO[i]) });
  const stage = act.stage, sec = act.sec;
  const stepsEl = sec.querySelector('.steps');

  /* ================= the world (all numbers are world units) ================= */
  const X0 = -300, Y0 = 230, VW = 3900, VH = 680;             // drawn box: x -300..3600, y 230..910 (the sky is the stage behind)
  const GY = 600, SURF = 612, FLOOR = 840, SH0 = 2000, SH1 = 2560, EDGE_X = 2028, VBOT = 880, HORIZON = 318;
  const CS = .36, HIPS = 75, LANDY = GY - HIPS, SWIMY = SURF + 48, FLOATY = SURF + 16, WADE_END = 2290, SEA_MIN = 2320, SEA_MAX = 3400;
  const groundY = x => (x <= SH0 ? GY : x >= SH1 ? FLOOR : GY + (x - SH0) * (FLOOR - GY) / (SH1 - SH0));
  const SPOT = { hut: 230, sun: 520, ice: 880, castle: 1205, ball: 1585, shells: 1905, sea: 2300 };
  const SIGN = { hut: [230, 262], sun: [612, 300], ice: [900, 288], castle: [1262, 518], ball: [1645, 330], shells: [1950, 488], sea: [2480, 500] };
  const BUOY_X = 3330, RING_X0 = 2660, DIVE_X = 2990, FR_X = [1450, 1735, 1855];

  /* ---------- the big picture, drawn once ---------- */
  const palm = (x, y, s, flip) => {
    let t = `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">`;
    t += P('M-8,0 C-14,-80 4,-170 30,-236 L42,-232 C18,-168 4,-82 10,0Z', '#c98d52', '#94602f', 'stroke-width="3"');
    for (let i = 1; i < 8; i++) t += L(`M${-6 + i * 4.6},${-i * 30} l12,2`, '#94602f', 2.5);
    [[-110, 20], [-70, -10], [-20, -20], [40, -16], [90, 10], [120, 40]].forEach(([dx, dy]) => {
      t += P(`M36,-234 Q${36 + dx * .5},${-280 + dy * .2} ${36 + dx},${-226 + dy} Q${36 + dx * .45},${-248 + dy * .3} 36,-226Z`, '#5cc46c', '#2f8f45', 'stroke-width="3"');
    });
    t += C(30, -228, 9, '#8a5a2b', '#5e3a17') + C(44, -224, 9, '#8a5a2b', '#5e3a17');
    return t + `</g>`;
  };
  const tuft = (x, y) => L(`M${x - 10},${y} Q${x - 14},${y - 26} ${x - 22},${y - 34} M${x},${y} Q${x},${y - 30} ${x + 2},${y - 44} M${x + 8},${y} Q${x + 14},${y - 24} ${x + 24},${y - 30}`, '#7cbf5a', 4);
  const shellDeco = (x, y, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.5)">${P('M0,10 L-20,-6 Q-18,-22 0,-24 Q18,-22 20,-6 Z', c, ol(c), 'stroke-width="4"')}${L('M0,8 L-10,-18 M0,8 L0,-22 M0,8 L10,-18', ol(c), 3)}</g>`;
  function bgArt() {
    let s = `<defs>` +
      `<linearGradient id="bhFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4fb4ee"/><stop offset="1" stop-color="#8fdcf6"/></linearGradient>` +
      `<linearGradient id="bhSea" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="880"><stop offset="0" stop-color="#7fd6f6"/><stop offset=".45" stop-color="#3fa7e6"/><stop offset="1" stop-color="#1f6fc0"/></linearGradient>` +
      `<linearGradient id="bhSand" gradientUnits="userSpaceOnUse" x1="0" y1="420" x2="0" y2="900"><stop offset="0" stop-color="#fff0c8"/><stop offset=".5" stop-color="#fbe0a6"/><stop offset="1" stop-color="#f2cc88"/></linearGradient>` +
      `<linearGradient id="bhWet" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8c486" stop-opacity="0"/><stop offset="1" stop-color="#d9ad6c"/></linearGradient>` +
      `<pattern id="bhDots" width="46" height="34" patternUnits="userSpaceOnUse"><circle cx="8" cy="9" r="2.2" fill="#e8bf7a"/><circle cx="30" cy="22" r="1.8" fill="#fff8e6"/><circle cx="40" cy="6" r="1.6" fill="#e8bf7a"/><circle cx="18" cy="28" r="1.4" fill="#f0c98a"/></pattern>` +
      `<pattern id="bhCut" width="60" height="30" patternUnits="userSpaceOnUse"><rect width="60" height="30" fill="#e9bd78"/><path d="M0,10 Q15,4 30,10 T60,10" fill="none" stroke="#d9a862" stroke-width="3"/><circle cx="44" cy="22" r="2.5" fill="#f7d79c"/></pattern>` +
      `</defs>`;
    // far hills and the sea out to the horizon
    s += P(`M-300,${HORIZON + 4} Q-80,250 160,${HORIZON} Q340,262 560,${HORIZON + 2} L560,${HORIZON + 6} L-300,${HORIZON + 6}Z`, '#b9d9a8', '#8fbf86', 'stroke-width="3"');
    s += P(`M3000,${HORIZON + 4} Q3180,268 3360,${HORIZON} Q3500,280 3600,${HORIZON}L3600,${HORIZON + 6}Z`, '#c4b4ea', '#9c88d0', 'stroke-width="3"');
    s += `<rect x="-300" y="${HORIZON}" width="3900" height="130" fill="url(#bhFar)"/>`;
    for (let x = -260, i = 0; x < 3600; x += 170, i++) s += L(`M${x},${HORIZON + 20 + (i % 4) * 22} l${40 + (i % 3) * 16},0`, '#fff', 4, 'opacity=".55"');
    // sailboats far away
    [[1320, 352, 1], [2920, 346, .8]].forEach(([x, y, k2]) => { s += `<g transform="translate(${x} ${y}) scale(${k2})">` + P('M-34,0 L34,0 L24,14 L-24,14Z', '#ff8fc7', '#d0569a', 'stroke-width="3"') + P('M2,-4 L2,-60 L32,-6Z', '#fff', '#c9a7ff', 'stroke-width="3"') + P('M-2,-6 L-2,-48 L-24,-6Z', '#ffe066', '#d4a017', 'stroke-width="3"') + `</g>`; });
    // the sea on the right: far water down to the cut through the sea floor
    const shore = `C1760,446 1920,500 ${EDGE_X},${SURF}`;
    s += `<path d="M1420,446 ${shore} L${SH1},${FLOOR} L3600,${FLOOR} L3600,446 Z" fill="url(#bhSea)"/>`;
    // sand: the beach, the wet edge and the slope under the water
    s += `<path d="M-300,446 L1420,446 ${shore} L${SH1},${FLOOR} L3600,${FLOOR} L3600,910 L-300,910 Z" fill="url(#bhSand)"/>`;
    s += `<path d="M-300,446 L1420,446 ${shore} L${SH1},${FLOOR} L3600,${FLOOR} L3600,910 L-300,910 Z" fill="url(#bhDots)" opacity=".8"/>`;
    s += `<path d="M1380,446 L1420,446 ${shore} L1880,${SURF} C1800,520 1640,462 1380,452Z" fill="url(#bhWet)" opacity=".75"/>`;
    s += `<path d="M1440,448 C1700,452 1880,498 ${EDGE_X - 8},${SURF - 2}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85" stroke-dasharray="30 14"/>`;
    // the cut under the water
    s += `<path d="M${EDGE_X},${SURF} L${SH1},${FLOOR} L3600,${FLOOR} L3600,910 L${EDGE_X - 40},910 Z" fill="url(#bhCut)"/>`;
    s += L(`M${EDGE_X},${SURF} L${SH1},${FLOOR} L3600,${FLOOR}`, '#c99a5a', 6);
    // under the sea: weed, rocks, shells
    [[2620, 1], [2760, .8], [3060, 1.1], [3250, .9], [3480, 1]].forEach(([x, k2], i) => {
      s += L(`M${x},${FLOOR} Q${x - 14},${FLOOR - 40 * k2} ${x + 4},${FLOOR - 70 * k2} T${x - 4},${FLOOR - 130 * k2}`, i % 2 ? '#3fbf8a' : '#5cc46c', 10 * k2) + L(`M${x + 18},${FLOOR} Q${x + 30},${FLOOR - 36 * k2} ${x + 16},${FLOOR - 80 * k2}`, '#2fa877', 8 * k2);
    });
    [[2700, 60, '#b8a8d8'], [3150, 80, '#a8b8d0'], [3400, 50, '#c0a8c8']].forEach(([x, r, c]) => { s += E(x, FLOOR + 4, r, r * .55, c, ol(c), 'stroke-width="4"'); });
    s += shellDeco(2880, FLOOR - 4, '#ff9fd0', -10) + shellDeco(3300, FLOOR - 4, '#ffd6a5', 14) + `<path d="${TT.STAR}" transform="translate(3050 ${FLOOR - 8}) scale(16)" fill="#ff9a5a" stroke="#d96a2a" stroke-width=".15"/>`;
    // the way in: a boardwalk from the left
    s += P(`M-300,${GY - 6} L60,${GY - 6} L90,${GY + 18} L-300,${GY + 18}Z`, '#d9a26a', '#a8743f', 'stroke-width="3"');
    for (let x = -280; x < 70; x += 34) s += L(`M${x},${GY - 5} L${x + 6},${GY + 17}`, '#a8743f', 3);
    s += L(`M-260,${GY - 6} L-260,${GY - 70} M-120,${GY - 6} L-120,${GY - 70} M20,${GY - 6} L20,${GY - 70}`, '#a8743f', 7) + L(`M-266,${GY - 58} L26,${GY - 58}`, '#c98d52', 8);
    // palms and grass
    s += palm(-170, 470, .9) + palm(410, 462, .8, true) + palm(1080, 456, .85) + palm(1530, 450, .7, true);
    [[-40, 470], [330, 466], [700, 462], [1000, 460], [1380, 452], [80, 640], [760, 650]].forEach(([x, y]) => { s += tuft(x, y); });
    // the beach hut (its door is its own layer)
    const hx = SPOT.hut;
    s += `<rect x="${hx - 100}" y="378" width="200" height="226" rx="8" fill="#fff" stroke="#e0559c" stroke-width="5"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${hx - 100 + i * 40 + 2}" y="380" width="20" height="222" fill="#ff9fd0"/>`;
    s += P(`M${hx - 122},386 L${hx},304 L${hx + 122},386 Z`, '#7cc8ff', '#3a86d0', 'stroke-width="5"');
    s += L(`M${hx - 100},386 L${hx},318 L${hx + 100},386`, '#ffffff', 5, 'opacity=".7"');
    s += `<rect x="${hx - 38}" y="462" width="76" height="140" rx="8" fill="#6f4a86" stroke="#e0559c" stroke-width="4"/>`;
    s += C(hx, 420, 24, '#fff', '#e0559c', 'stroke-width="4"');
    s += P(`M${hx - 14},412 L${hx - 10},404 L${hx - 4},404 Q${hx},412 ${hx + 4},404 L${hx + 10},404 L${hx + 14},412 L${hx + 13},428 L${hx + 15},436 Q${hx + 6},434 ${hx},440 Q${hx - 6},434 ${hx - 15},436 L${hx - 13},428Z`, '#ff4fa3', '#c2285e', 'stroke-width="2"');
    s += `<rect x="${hx - 128}" y="596" width="256" height="14" rx="6" fill="#d9a26a" stroke="#a8743f" stroke-width="3"/>`;
    // towel, umbrella and a bottle of sunscreen
    const ux = 612;
    s += P(`M444,610 L650,610 L676,642 L420,642Z`, '#ff8fc7', '#d0569a', 'stroke-width="3"');
    for (let i = 0; i < 4; i++) s += P(`M${452 + i * 54},611 L${474 + i * 54},611 L${474 + i * 54 - 6},641 L${452 + i * 54 - 6},641Z`, '#fff', '', 'opacity=".9"');
    s += L(`M${ux},376 L${ux - 6},620`, '#9aa6bd', 7) + L(`M${ux},376 L${ux - 6},620`, '#e8eef8', 3);
    s += P(`M${ux - 128},400 Q${ux - 110},330 ${ux},322 Q${ux + 110},330 ${ux + 128},400 Q${ux + 96},384 ${ux + 64},400 Q${ux + 32},384 ${ux},400 Q${ux - 32},384 ${ux - 64},400 Q${ux - 96},384 ${ux - 128},400Z`, '#ff4d6d', '#c2283e', 'stroke-width="4"');
    s += P(`M${ux - 64},400 Q${ux - 54},340 ${ux},322 Q${ux - 30},350 ${ux - 32},390Z M${ux + 64},400 Q${ux + 54},340 ${ux},322 Q${ux + 30},350 ${ux + 32},390Z`, '#ffffff', '');
    s += C(ux, 320, 7, '#ffe066', '#d4a017');
    s += `<g transform="translate(560 622) rotate(78)">` + `<rect x="-11" y="-26" width="22" height="44" rx="8" fill="#ffb84a" stroke="#d98a1a" stroke-width="3"/><rect x="-6" y="16" width="12" height="9" rx="3" fill="#ff8fc7" stroke="#d0569a" stroke-width="2"/>` + C(0, -6, 7, '#ffe066', '#d4a017', 'stroke-width="2"') + `</g>`;
    s += `<g transform="translate(470 612)">` + E(0, 0, 34, 10, '#ffe7a6', '#d4a017', 'stroke-width="3"') + E(0, -6, 18, 12, '#ffe7a6', '#d4a017', 'stroke-width="3"') + L('M-17,-2 Q0,4 17,-2', '#ff8fc7', 5) + `</g>`;
    // ice cream cart
    const cx = 900;
    s += L(`M${cx - 80},470 L${cx - 80},384 M${cx + 80},470 L${cx + 80},384`, '#b48cd8', 6);
    s += P(`M${cx - 108},392 Q${cx},340 ${cx + 108},392 L${cx + 108},398 Q${cx + 90},418 ${cx + 72},398 Q${cx + 54},418 ${cx + 36},398 Q${cx + 18},418 ${cx},398 Q${cx - 18},418 ${cx - 36},398 Q${cx - 54},418 ${cx - 72},398 Q${cx - 90},418 ${cx - 108},398Z`, '#ff9fd0', '#d0569a', 'stroke-width="4"');
    s += P(`M${cx - 36},398 Q${cx - 30},356 ${cx},346 Q${cx - 14},366 ${cx - 6},398Z M${cx + 36},398 Q${cx + 30},356 ${cx},346 Q${cx + 14},366 ${cx + 6},398Z`, '#ffffff', '');
    s += `<rect x="${cx - 92}" y="470" width="184" height="112" rx="16" fill="#fff6fb" stroke="#d0569a" stroke-width="5"/>`;
    s += `<rect x="${cx - 92}" y="470" width="184" height="22" rx="10" fill="#7de3c4" stroke="#3fb894" stroke-width="4"/>`;
    [['#ff9fc4', -54], ['#fff3d1', -18], ['#9a5b3a', 18], ['#9ff0cf', 54]].forEach(([c, dx]) => { s += C(cx + dx, 466, 15, c, ol(c), 'stroke-width="3"'); });
    s += `<g transform="translate(${cx} 528)">` + P('M-18,-14 L18,-14 L0,30Z', '#e8b26a', '#b07a32', 'stroke-width="3"') + C(0, -20, 16, '#ff9fc4', '#d0569a', 'stroke-width="3"') + C(0, -36, 6, '#ff4d6d', '#c2283e', 'stroke-width="2"') + `</g>`;
    s += L(`M${cx + 92},500 L${cx + 128},476`, '#9aa6bd', 7);
    [cx - 52, cx + 52].forEach(x => { s += C(x, 588, 22, '#7cc8ff', '#3a86d0', 'stroke-width="5"') + C(x, 588, 7, '#fff', '#3a86d0', 'stroke-width="3"'); });
    // the sandcastle spot: smooth damp sand, a spade and a bucket
    s += E(1262, 676, 150, 52, '#f6d796', '#e2b56c', 'stroke-width="3" stroke-dasharray="10 10"');
    // shells on the wet sand
    [[1830, 640, '#ff9fd0', -20], [1900, 690, '#ffd6a5', 10], [1960, 650, '#c9a7ff', 30], [1780, 700, '#fff3d1', -8]].forEach(([x, y, c, r]) => { s += shellDeco(x, y, c, r); });
    s += `<path d="${TT.STAR}" transform="translate(1990 712) scale(14) rotate(12)" fill="#ff9a5a" stroke="#d96a2a" stroke-width=".18"/>`;
    // footprints
    for (let x = 120, i = 0; x < 1900; x += 64, i++) s += E(x, GY + 26 + (i % 2) * 14, 8, 4, '#e8c486', '', 'opacity=".7"');
    // the lifeguard tower on stilts at the water's edge, a ramp down to the sand
    {
      const wd = '#d9a26a', wdd = '#a8743f', dy = 470;
      [2058, 2104, 2158, 2204].forEach(x => { s += `<rect x="${x - 6}" y="${dy}" width="12" height="${groundY(x) + 8 - dy}" fill="${wd}" stroke="${wdd}" stroke-width="3"/>`; });
      s += L(`M2058,${dy + 20} L2104,${dy + 110} M2104,${dy + 20} L2058,${dy + 110} M2158,${dy + 20} L2204,${dy + 120} M2204,${dy + 20} L2158,${dy + 120}`, wdd, 5);
      s += P(`M2048,${dy} L1952,${GY + 6} L1972,${GY + 10} L2062,${dy + 10}Z`, wd, wdd, 'stroke-width="3"');
      for (let i = 1; i < 6; i++) { const u = i / 6, x = 2048 + (1952 - 2048) * u, y = dy + (GY + 6 - dy) * u; s += L(`M${x.toFixed(0)},${y.toFixed(0)} l18,4`, wdd, 3); }
      s += `<rect x="2128" y="372" width="86" height="100" rx="6" fill="#ff5a5a" stroke="#c2283e" stroke-width="4"/>`;
      s += `<rect x="2128" y="420" width="86" height="12" fill="#ffd24a"/>` + `<rect x="2146" y="386" width="50" height="26" rx="5" fill="#bfe8ff" stroke="#c2283e" stroke-width="3"/>`;
      s += P('M2116,378 L2171,344 L2226,378Z', '#ffd24a', '#d4a017', 'stroke-width="4"');
      s += L('M2171,344 L2171,286', '#9aa6bd', 5);
      s += `<rect x="2036" y="${dy - 2}" width="186" height="14" rx="5" fill="${wd}" stroke="${wdd}" stroke-width="3"/>`;
      s += L(`M2216,${dy} L2216,${dy - 34} M2216,${dy - 30} L2190,${dy - 30}`, wdd, 5);
      s += `<g transform="translate(2190 ${dy - 22})">` + C(0, 0, 16, 'none', '#ff4d4d', 'stroke-width="8"') + C(0, 0, 16, 'none', '#fff', 'stroke-width="8" stroke-dasharray="12.5 12.5"') + `</g>`;
    }
    // a rock on the right with a lighthouse far out
    s += P('M3440,460 Q3480,400 3560,410 Q3610,430 3600,470 Z', '#b8a8d8', '#8c7cb0', 'stroke-width="4"') + `<rect x="3520" y="356" width="26" height="62" fill="#fff" stroke="#d0569a" stroke-width="3"/><rect x="3520" y="372" width="26" height="12" fill="#ff4d6d"/><rect x="3520" y="396" width="26" height="12" fill="#ff4d6d"/>` + P('M3516,358 L3533,338 L3550,358Z', '#ff4d6d', '#c2283e', 'stroke-width="3"');
    return s;
  }
  // the castle she builds, drawn from its layout (board units: x 0..1000, base line y 540)
  const SLOT_X = [180, 340, 500, 660, 820], BASE_Y = 540;
  const MOAT = [[130, 640], [500, 800], [870, 640]];
  const moatAt = u => { const v = 1 - u; return [v * v * MOAT[0][0] + 2 * v * u * MOAT[1][0] + u * u * MOAT[2][0], v * v * MOAT[0][1] + 2 * v * u * MOAT[1][1] + u * u * MOAT[2][1]]; };
  const SAND = '#f2d28a', SANDD = '#c99a52';
  function towerArt(x, h = 1) {
    const b = BASE_Y, t = b - 150 * h;
    let s = P(`M${x - 64},${b} L${x - 52},${t + 18} L${x - 52},${t} L${x - 32},${t} L${x - 32},${t + 16} L${x - 10},${t + 16} L${x - 10},${t} L${x + 10},${t} L${x + 10},${t + 16} L${x + 32},${t + 16} L${x + 32},${t} L${x + 52},${t} L${x + 52},${t + 18} L${x + 64},${b} Z`, SAND, SANDD, 'stroke-width="5"');
    s += L(`M${x - 58},${b - 40} L${x + 58},${b - 40} M${x - 55},${b - 90} L${x + 55},${b - 90}`, '#e3bb72', 4);
    s += P(`M${x - 12},${b - 52} L${x - 12},${b - 72} Q${x},${b - 86} ${x + 12},${b - 72} L${x + 12},${b - 52}Z`, '#9a6a3a', '#7a4f2a', 'stroke-width="3"');
    return s;
  }
  function wallArt(a, b) {
    const x1 = SLOT_X[a] + 54, x2 = SLOT_X[b] - 54, y = BASE_Y, t = y - 78;
    let s = `<rect x="${x1}" y="${t}" width="${x2 - x1}" height="${78}" fill="${SAND}" stroke="${SANDD}" stroke-width="5"/>`;
    for (let x = x1 + 6; x < x2 - 14; x += 34) s += `<rect x="${x}" y="${t - 16}" width="20" height="20" rx="3" fill="${SAND}" stroke="${SANDD}" stroke-width="4"/>`;
    s += `<rect x="${x1 + 2}" y="${t - 1}" width="${x2 - x1 - 4}" height="8" fill="${SAND}"/>` + L(`M${x1 + 4},${y - 36} L${x2 - 4},${y - 36}`, '#e3bb72', 4);
    return s;
  }
  function moatSeg(i, n = 8) {
    let d = ''; for (let j = 0; j <= 6; j++) { const [x, y] = moatAt((i + j / 6) / n); d += (j ? ' L' : 'M') + x.toFixed(1) + ',' + y.toFixed(1); }
    return d;
  }
  const DECOR = {
    shell: c => P('M0,14 L-26,-8 Q-24,-30 0,-32 Q24,-30 26,-8 Z', c, ol(c), 'stroke-width="4"') + L('M0,12 L-14,-24 M0,12 L0,-30 M0,12 L14,-24', ol(c), 3) + E(0, 14, 9, 5, c, ol(c), 'stroke-width="3"'),
    conch: c => P('M-24,14 Q-30,-10 -6,-24 Q20,-34 28,-14 Q30,2 18,10 Q0,20 -24,14Z', c, ol(c), 'stroke-width="4"') + L('M-14,8 Q-4,-16 18,-16 M-4,12 Q4,-4 22,-4', ol(c), 3) + P('M24,-14 L38,-22 L34,-8Z', c, ol(c), 'stroke-width="3"'),
    star: c => `<path d="${TT.STAR}" transform="scale(32) rotate(8)" fill="${c}" stroke="${ol(c)}" stroke-width=".12" stroke-linejoin="round"/>` + C(-8, -4, 3, '#fff8', '') + C(8, 2, 3, '#fff8', '') + C(0, 10, 3, '#fff8', ''),
    flag: c => L('M0,40 L0,-56', '#8a5a2b', 6) + P('M2,-56 L46,-42 L2,-26Z', c, ol(c), 'stroke-width="4"') + at(TT.HEART, 18, -42, 10, '#fff') + C(0, -58, 5, '#ffe066', '#d4a017'),
    pebble: c => E(0, 0, 18, 13, c, ol(c), 'stroke-width="4"') + E(-6, -5, 6, 3, '#fff', '', 'opacity=".6"'),
  };
  function castleArt(c) {
    if (!c) return '';
    const tw = c.towers.slice().sort((a, b) => a - b);
    // every piece has a key so a new one can grow in while the rest stay put; water is set by opacity alone
    let s = '';
    c.moat.forEach((m, i) => { if (m) s += `<g data-k="m${i}">${L(moatSeg(i), '#c99a5a', 64) + L(moatSeg(i), '#b88a4a', 50)}</g>`; });
    c.moat.forEach((m, i) => { if (m) s += L(moatSeg(i), '#5ab8f0', 44, `class="bh-w" data-i="${i}" opacity="${Math.min(1, c.water[i]).toFixed(2)}"`) + L(moatSeg(i), '#bfeaff', 6, `class="bh-wr" data-i="${i}" stroke-dasharray="14 22" opacity="${c.water[i] >= 1 ? .8 : 0}"`); });
    for (let i = 0; i < tw.length - 1; i++) if (c.walls.has(tw[i] + '-' + tw[i + 1])) s += `<g data-k="w${tw[i]}-${tw[i + 1]}">${wallArt(tw[i], tw[i + 1])}</g>`;
    tw.forEach(i => { s += `<g data-k="t${i}">${towerArt(SLOT_X[i])}</g>`; });
    c.decor.forEach(d => { s += `<g data-k="d${d.k}${d.x.toFixed(0)},${d.y.toFixed(0)}"><g transform="translate(${d.x.toFixed(0)} ${d.y.toFixed(0)}) scale(${d.s || 1})">${DECOR[d.k](d.c)}</g></g>`; });
    return s;
  }

  const wave = (w, n, a) => { let d = `M0,8`; for (let i = 0; i < n; i++) d += ` q${w / 4},${-a} ${w / 2},0 t${w / 2},0`; return d; };
  const gullArt = `<svg viewBox="-30 -14 60 28"><path d="M-28,2 Q-16,-12 -2,0 Q0,2 2,0 Q16,-12 28,2 Q16,-4 2,6 Q0,8 -2,6 Q-16,-4 -28,2Z" fill="#fff" stroke="#8a8aa8" stroke-width="2.5" stroke-linejoin="round"/><path d="M0,4 L4,9 L-1,7Z" fill="#ffb84a"/></svg>`;
  const flagArt = `<svg viewBox="0 0 60 130"><rect x="3" y="4" width="6" height="124" rx="3" fill="#e8eef8" stroke="#9aa6bd" stroke-width="2"/><g class="bh-fw"><path d="M9,8 L56,8 L56,44 L9,44Z" fill="#ffd24a" stroke="#d4a017" stroke-width="2.5"/><path d="M9,8 L56,8 L9,44Z" fill="#ff4d4d"/></g></svg>`;
  stage.innerHTML = `<div class="bh-sky"><div class="bh-sun"><i></i></div><div class="bh-cloud a"></div><div class="bh-cloud b"></div><div class="bh-gull g1">${gullArt}</div><div class="bh-gull g2">${gullArt}</div></div>` +
    `<div class="bh-cam">` +
    `<svg class="bh-bg" viewBox="${X0} ${Y0} ${VW} ${VH}" preserveAspectRatio="none">${bgArt()}</svg>` +
    `<div class="bh-foam"><svg viewBox="0 0 300 60" preserveAspectRatio="none"><path d="M0,30 Q40,6 80,26 T160,24 T240,28 T300,24 L300,60 L0,60Z" fill="#bfeaff" opacity=".8"/><path d="M0,30 Q40,6 80,26 T160,24 T240,28 T300,24" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/></svg></div>` +
    `<div class="bh-hglow"></div>` +
    `<svg class="bh-door" viewBox="0 0 76 140" preserveAspectRatio="none"><rect x="2" y="2" width="72" height="136" rx="8" fill="#c9a7ff" stroke="#8b5cf6" stroke-width="4"/><rect x="12" y="14" width="52" height="40" rx="8" fill="#e3d4ff"/>${at(TT.HEART, 38, 88, 18, '#ff8fc7', '#d0569a', 2)}<circle cx="62" cy="76" r="5" fill="#ffd24a"/></svg>` +
    `<svg class="bh-site" viewBox="0 0 240 120"><g transform="translate(150 70) rotate(18)"><rect x="-6" y="-64" width="12" height="66" rx="5" fill="#ffd24a" stroke="#d4a017" stroke-width="3"/><path d="M-20,0 L20,0 L16,30 Q0,42 -16,30Z" fill="#7cc8ff" stroke="#3a86d0" stroke-width="3"/></g><g transform="translate(76 70)"><path d="M-30,-26 L30,-26 L24,30 L-24,30Z" fill="#ff8fc7" stroke="#d0569a" stroke-width="4"/><path d="M-30,-26 Q0,-62 30,-26" fill="none" stroke="#d0569a" stroke-width="4"/><path d="M-28,-14 L28,-14" stroke="#fff" stroke-width="5" opacity=".7"/></g></svg>` +
    `<svg class="bh-castle" viewBox="100 300 800 470"></svg>` +
    `<div class="bh-sprites"></div>` +
    `<svg class="bh-water" viewBox="${EDGE_X} ${SURF} ${3600 - EDGE_X} ${910 - SURF}" preserveAspectRatio="none"><path d="M${EDGE_X},${SURF} L3600,${SURF} L3600,${FLOOR} L${SH1},${FLOOR} Z" fill="#1e8fe0" opacity=".42"/>` +
    `<path d="M2300,700 L2360,670 M2620,760 L2700,720 M2980,700 L3060,660 M3300,780 L3380,740 M2800,650 L2840,632" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".22"/></svg>` +
    `<div class="bh-surf"><svg class="bh-wv a" viewBox="0 0 3200 16" preserveAspectRatio="none"><path d="${wave(50, 64, 5)}" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/></svg><svg class="bh-wv b" viewBox="0 0 3200 16" preserveAspectRatio="none"><path d="${wave(70, 46, 3)}" fill="none" stroke="#bfe8ff" stroke-width="2.5" transform="translate(0 3)"/></svg></div>` +
    `<div class="bh-front"></div>` +
    `<div class="bh-flag f0"><div class="bh-fin">${flagArt}</div></div><div class="bh-flag f1"><div class="bh-fin">${flagArt}</div></div><div class="bh-flag f2"><div class="bh-fin">${flagArt}</div></div>` + `<div class="bh-signs"></div><div class="bh-swbar"><i></i><b>🛟</b></div><div class="bh-meter"><svg viewBox="-20 -20 40 40"><circle r="15" fill="rgba(255,255,255,.9)" stroke="#ffd6ec" stroke-width="6"/><circle class="bh-mfill" r="15" fill="none" stroke="#ff6fb5" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90)"/></svg><b></b></div><div class="bh-cue"></div><div class="bh-fxl"></div><div class="bh-eml"></div></div>` +
    `<button class="bh-edge" aria-label="Go"><span class="bh-eic"></span><b></b></button>` +
    `<div class="bh-panel" hidden><div class="bh-pbody"></div></div>`;
  const $ = s => stage.querySelector(s);
  const cam = $('.bh-cam'), bgSvg = $('.bh-bg'), skyEl = $('.bh-sky'), foamEl = $('.bh-foam'), hglow = $('.bh-hglow'), doorEl = $('.bh-door');
  const siteEl = $('.bh-site'), castleEl = $('.bh-castle'), sprL = $('.bh-sprites'), waterEl = $('.bh-water'), surfEl = $('.bh-surf'), frontL = $('.bh-front');
  const swbar = $('.bh-swbar'), swfill = swbar.querySelector('i'), meter = $('.bh-meter'), mfill = meter.querySelector('.bh-mfill');
  const signsL = $('.bh-signs'), cue = $('.bh-cue'), fxL = $('.bh-fxl'), emL = $('.bh-eml'), edgeBtn = $('.bh-edge'), panel = $('.bh-panel'), pbody = $('.bh-pbody');

  /* ---------- camera: world units to screen ---------- */
  let k = .8, camTx = 0, camTy = 0, camCur = null, stW = 390, stH = 700, land = false, follow = true;
  const toStage = (x, y) => ({ x: camTx + (x - X0) * k, y: camTy + (y - Y0) * k });
  function toWorld(cx, cy) { const r = stage.getBoundingClientRect(); return { x: (cx - r.left - camTx) / k + X0, y: (cy - r.top - camTy) / k + Y0 }; }
  function pw(el, x, y, w, h) { el.style.left = ((x - X0) * k) + 'px'; el.style.top = ((y - Y0) * k) + 'px'; if (w != null) { el.style.width = (w * k) + 'px'; el.style.height = (h * k) + 'px'; } }
  // a small ring that fills as she jumps waves or paddles, so progress always shows
  let meterAt = null, meterT = 0;
  function showMeter(p, emo, x, y, ms) {
    if (x != null) { meterAt = [x, y]; pw(meter, x - 26, y - 26, 52, 52); }
    if (emo != null && meter.lastChild.textContent !== emo) meter.lastChild.textContent = emo;
    mfill.setAttribute('stroke-dashoffset', (100 - Math.max(0, Math.min(1, p)) * 100).toFixed(1));
    meter.classList.add('on'); clearTimeout(meterT); if (ms) meterT = setTimeout(hideMeter, ms);
  }
  function hideMeter() { clearTimeout(meterT); meter.classList.remove('on'); }
  // swimming out to the buoy: a bar over the water fills towards the ring at the buoy
  let swP = '';
  function swimBar() {
    const on = zone === 'sea' && mode === 'swim' && swimDir > 0 && !seaDone.has('swim');
    swbar.classList.toggle('on', on); if (!on) return;
    const p = Math.max(0, Math.min(1, (me.x - SEA_MIN) / (BUOY_X - 70 - SEA_MIN))).toFixed(3);
    if (p !== swP) { swP = p; swfill.style.transform = `scaleX(${p})`; }
  }
  const onScreen = (x, pad = 30) => { const p = toStage(x, 0).x; return p > pad && p < stW - pad; };

  /* ---------- sprites: little SVG layers moved by transform ---------- */
  function sprite(el, w, h, px = w / 2, py = h / 2, layer = sprL) { el.classList.add('bh-spr'); layer.appendChild(el); return { el, w, h, px, py, x: 0, y: 0, rot: 0, sx: 1, sy: 1, bob: 0, lift: 0, seed: Math.random() * 6, last: '', hide: false }; }
  function size(sp) { sp.el.style.width = (sp.w * k) + 'px'; sp.el.style.height = (sp.h * k) + 'px'; sp.el.style.transformOrigin = `${sp.px * k}px ${sp.py * k}px`; sp.last = ''; }
  function place(sp, t) {
    if (sp._h !== sp.hide) { sp._h = sp.hide; sp.el.style.visibility = sp.hide ? 'hidden' : ''; }
    if (sp.hide) return;
    const y = sp.y - sp.lift + (sp.bob ? Math.sin(t / 650 + sp.seed) * sp.bob : 0);
    const tr = `translate3d(${((sp.x - X0 - sp.px) * k).toFixed(1)}px,${((y - Y0 - sp.py) * k).toFixed(1)}px,0) rotate(${sp.rot.toFixed(1)}deg) scale(${sp.sx.toFixed(3)},${sp.sy.toFixed(3)})`;
    if (tr !== sp.last) { sp.el.style.transform = tr; sp.last = tr; }
  }
  const svgEl = (vb, inner, cls) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', cls); s.innerHTML = inner ? `<g class="bh-sg">${inner}</g>` : ''; return s; };

  // toys
  const torus = (rx, ry, w, c, c2) => E(0, 0, rx, ry, 'none', shade(c, -.25), `stroke-width="${w + 3}"`) + E(0, 0, rx, ry, 'none', c, `stroke-width="${w}"`) + (c2 ? E(0, 0, rx, ry, 'none', c2, `stroke-width="${w}" stroke-dasharray="${rx * .55} ${rx * .55}"`) : '') + E(-rx * .4, -ry * .75, rx * .25, ry * .22, '#fff', '', 'opacity=".7"');
  const ballArt = (() => { const cs = ['#ff4d6d', '#ffffff', '#ffd24a', '#ffffff', '#4ab0ff', '#ffffff']; let s = C(0, 0, 20, '#fff', '#c9a7c8', 'stroke-width="2.5"'); cs.forEach((c, i) => { const a1 = i / 6 * Math.PI * 2, a2 = (i + 1) / 6 * Math.PI * 2; s += `<path d="M0,0 L${(Math.cos(a1) * 19).toFixed(1)},${(Math.sin(a1) * 19).toFixed(1)} A19,19 0 0 1 ${(Math.cos(a2) * 19).toFixed(1)},${(Math.sin(a2) * 19).toFixed(1)}Z" fill="${c}"/>`; }); return s + C(0, 0, 20, 'none', '#b07aa8', 'stroke-width="2.5"') + C(0, 0, 4.5, '#fff', '#c9a7c8') + E(-8, -10, 5, 3, '#fff', '', 'opacity=".8"'); })();
  const ball = sprite(svgEl('-24 -24 48 48', ballArt, 'bh-ball'), 52, 52);
  const SEARING = { c: '#ff8fc7', a: '#ffffff' };
  const ring = sprite(svgEl('-46 -18 92 36', torus(36, 12, 12, SEARING.c, SEARING.a), 'bh-ring'), 96, 38);
  const buoy = sprite(svgEl('-30 -80 60 100', P('M-22,0 Q-24,-30 0,-34 Q24,-30 22,0 Q0,12 -22,0Z', '#ff4d6d', '#c2283e', 'stroke-width="3"') + P('M-22,-12 Q0,-4 22,-12 L22,-4 Q0,4 -22,-4Z', '#fff', '') + L('M0,-34 L0,-64', '#9aa6bd', 4) + P('M-10,-58 Q0,-78 10,-58 L8,-50 L-8,-50Z', '#ffd24a', '#d4a017', 'stroke-width="2.5"') + C(0, -48, 3, '#d4a017'), 'bh-buoy'), 60, 100, 30, 80);
  const diveArt = P('M-26,0 Q-28,-26 0,-30 Q28,-26 26,0 Q0,12 -26,0Z', '#ffb84a', '#d98a1a', 'stroke-width="3"') + L('M0,-28 L0,-92', '#9aa6bd', 4) + `<rect x="0" y="-92" width="40" height="28" fill="#ff4d6d" stroke="#c2283e" stroke-width="3"/>` + L('M2,-90 L38,-66', '#fff', 6) +
    '';
  const diveB = sprite(svgEl('-32 -98 80 116', diveArt, 'bh-dive'), 80, 116, 32, 98);
  const maskSp = sprite(svgEl('-30 -40 60 52', `<rect x="-24" y="-12" width="48" height="24" rx="12" fill="#ff8fc7" stroke="#d0569a" stroke-width="3"/>${E(-9, 0, 9, 8, '#bfe8ff', '#2a7fd0', 'stroke-width="2.5"')}${E(9, 0, 9, 8, '#bfe8ff', '#2a7fd0', 'stroke-width="2.5"')}${E(-11, -3, 3, 2, '#fff', '')}${L('M22,-6 L26,-6 L26,-36', '#ffd24a', 5)}${C(26, -37, 4, '#ff8fc7', '#d0569a', 'stroke-width="2"')}`, 'bh-mask'), 60, 52, 30, 40);
  const waveArt = P('M-150,20 Q-90,18 -50,-20 Q-20,-52 20,-50 Q56,-48 58,-22 Q44,-36 28,-26 Q50,-4 150,20 Z', '#4fb4ee', '#2a8fd8', 'stroke-width="3"') + P('M-50,-20 Q-20,-52 20,-50 Q56,-48 58,-22 Q44,-36 28,-26 Q12,-34 -8,-20 Q-30,-6 -50,-20Z', '#fff', '#bfe8ff', 'stroke-width="2"') + L('M-120,12 Q-80,6 -60,-6 M70,4 Q100,12 130,14', '#fff', 4, 'opacity=".7"');
  const waveSp = sprite(svgEl('-152 -60 304 84', waveArt, 'bh-wave'), 304, 84, 152, 60);

  /* ---------- people ---------- */
  const AW = 420 * CS, AH = 640 * CS, APX = 210 * CS, APY = 360 * CS;
  const actors = [];
  function makeActor(uid, getLook) {
    const a = sprite(svgEl('-60 -20 420 640', '', 'bh-act'), AW, AH, APX, APY);
    Object.assign(a, { uid, getLook, face: 1, pose: 'stand', ph: 0, expr: null, base: null, flashT: 0, arms: true, ring: null, hold: false, puff: false, wet: false, stroke: null, auto: true, armKey: '', legKey: '', mv: 0, q: 1 });
    actors.push(a); return a;
  }
  const ringBack = r => `<ellipse cx="150" cy="322" rx="96" ry="30" fill="none" stroke="${shade(r.c, -.25)}" stroke-width="34"/><ellipse cx="150" cy="322" rx="96" ry="30" fill="none" stroke="${r.c}" stroke-width="29"/>`;
  const ringFront = r => `<path d="M54,322 A96,30 0 0 0 246,322" fill="none" stroke="${shade(r.c, -.25)}" stroke-width="34"/><path d="M54,322 A96,30 0 0 0 246,322" fill="none" stroke="${r.c}" stroke-width="29"/><path d="M54,322 A96,30 0 0 0 246,322" fill="none" stroke="${r.a}" stroke-width="29" stroke-dasharray="40 46"/>` + E(98, 338, 16, 5, '#fff', '', 'opacity=".6"');
  function armsArt(sk) {
    const d = shade(sk, -0.22);
    const one = `<path d="M0,0 L0,88" fill="none" stroke="${d}" stroke-width="22.4" stroke-linecap="round"/><path d="M0,0 L0,88" fill="none" stroke="${sk}" stroke-width="18" stroke-linecap="round"/>` + C(0, 98, 12.5, sk, d);
    return `<g class="armL" transform="translate(117 236) rotate(12)">${one}</g><g class="armR" transform="translate(183 236) scale(-1 1) rotate(12)">${one}</g>`;
  }
  const wetArt = () => [[90, 228, 1], [212, 246, .9], [104, 120, .7], [198, 112, .75], [150, 70, .8]].map(([x, y, s]) => `<path d="M${x},${y - 12 * s} Q${x + 7 * s},${y} ${x},${y + 6 * s} Q${x - 7 * s},${y} ${x},${y - 12 * s}Z" fill="#a8dcff" stroke="#4aa8e8" stroke-width="2"/>`).join('');
  function puffArt(sk) {
    const d = shade(sk, -0.22);
    return `<g class="bh-puff" display="none">` + E(150, 185, 18, 9, sk, '') + E(110, 176, 18, 16, sk, d) + E(190, 176, 18, 16, sk, d) + E(150, 188, 5, 4.5, '#c0566e', '#a0405a', 'stroke-width="1.6"') + `</g>`;
  }
  function drawActor(a) {
    const st = a.getLook();
    a.arms = TT.isSwim(st);
    let s = a.ring ? ringBack(a.ring) : '';
    if (a.under) s += a.under();
    s += `<g class="bh-rig${a.arms ? ' noarms' : ''}">${TT.renderRig(st, { expr: a.expr }, a.uid)}</g>`;
    if (a.wet && !st.outfit.hat) s += wetArt();
    if (a.ring) s += ringFront(a.ring);
    if (a.over) s += a.over();
    if (a.arms) s += armsArt(st.skin);
    s += puffArt(st.skin);
    a.el.innerHTML = s;
    a.rigEl = a.el.querySelector('.bh-rig'); a.aL = a.el.querySelector('.armL'); a.aR = a.el.querySelector('.armR'); a.puffEl = a.el.querySelector('.bh-puff');
    a.armKey = ''; a.legKey = '';
    if (a.puff) a.puffEl.setAttribute('display', 'inline');
    if (a.onDraw) a.onDraw(a);
    limbs(a, now(), 0);
  }
  function setPuff(a, on) { a.puff = on; if (a.puffEl) a.puffEl.setAttribute('display', on ? 'inline' : 'none'); }
  function setExpr(a, e) { a.base = e; if (!a.flashT && a.expr !== e) { a.expr = e; drawActor(a); } }
  function flash(a, e, ms = 800) {
    clearTimeout(a.flashT); if (a.expr !== e) { a.expr = e; drawActor(a); }
    a.flashT = ses.later(() => { a.flashT = 0; if (a.expr !== a.base) { a.expr = a.base; drawActor(a); } }, ms);
  }
  // arms and legs for each pose; only touches the DOM when something changed
  function limbs(a, t, dt) {
    let l = 12, r = 12, lp = 0, la = 0;
    switch (a.pose) {
      case 'walk': a.ph += dt * 9; lp = a.ph; la = 1; l = 12 + 9 * Math.sin(a.ph); r = 12 - 9 * Math.sin(a.ph); break;
      case 'wade': a.ph += dt * 6; lp = a.ph; la = 1; l = 58 + 10 * Math.sin(a.ph); r = 58 - 10 * Math.sin(a.ph); break;
      case 'tread': l = r = 64 + 8 * Math.sin(t / 300); break;
      case 'swim': {
        a.ph += dt * 12; lp = a.ph; la = .7; l = r = 46;
        if (a.auto && !a.stroke && (!a.nextStroke || t > a.nextStroke)) { a.stroke = { arm: a.lastArm = 1 - (a.lastArm || 0), t0: t }; a.nextStroke = t + 520; }
        if (a.stroke) { const u = (t - a.stroke.t0) / 480; if (u >= 1) a.stroke = null; else { const v = 46 + 140 * Math.sin(Math.PI * u); if (a.stroke.arm) r = v; else l = v; } }
        break;
      }
      case 'cheer': l = r = 150 + 12 * Math.sin(t / 70); break;
      case 'wave': l = 16; r = 150 + 24 * Math.sin(t / 90); break;
      case 'up': l = r = 170; break;
      case 'float': l = r = 74; break;
      case 'paddle': a.ph += dt * 10; lp = a.ph; la = .8; l = 74 + 20 * Math.sin(a.ph); r = 74 - 20 * Math.sin(a.ph); break;
      case 'hold': l = r = 34; break;
      case 'hit': l = 40; r = 160; break;
      case 'kneel': l = r = 40; break;
      case 'scan': l = r = -152; break;
      case 'point': l = 12; r = 96 + 6 * Math.sin(t / 160); break;
      case 'twirl': l = 12; r = 150; break;
      case 'whistle': l = 12; r = 12; break;
    }
    if (a.onDraw) guardPoseEls(a);
    if (a.arms && a.aL) {
      const kk = Math.round(l) + ',' + Math.round(r);
      if (kk !== a.armKey) { a.armKey = kk; a.aL.setAttribute('transform', `translate(117 236) rotate(${Math.round(l)})`); a.aR.setAttribute('transform', `translate(183 236) scale(-1 1) rotate(${Math.round(r)})`); }
    }
    if (a.rigEl) { const kk = la ? Math.round(lp * 12) + ':' + la : '0'; if (kk !== a.legKey) { a.legKey = kk; TT.poseRig(a.rigEl, lp, la); } }
  }
  function moveTo(a, to, ms, pose, ez = EZ.io) {
    if (pose) a.pose = pose;
    const id = ++a.mv, f = { x: a.x, y: a.y, rot: a.rot };
    const tx = to.x != null ? to.x : a.x, ty = to.y != null ? to.y : a.y, tr = to.rot != null ? to.rot : a.rot;
    if (to.x != null && Math.abs(tx - f.x) > 2 && to.keepFace !== true) a.face = tx > f.x ? 1 : -1;
    return ses.anim(ms, u => { if (a.mv !== id) return; a.x = f.x + (tx - f.x) * u; a.y = f.y + (ty - f.y) * u; a.rot = f.rot + (tr - f.rot) * u; }, ez);
  }
  const headTop = a => ({ x: a.x, y: a.y - a.lift - 116 * (a.sy || 1) });

  /* ---------- her ---------- */
  const wetCol = c => (TT.isG(c) ? c : shade(c, -0.3));
  let gogglesId = null;
  function myLook() {
    const st = S(), o = Object.assign({}, st.outfit), swim = TT.isSwim(st);
    if (swim) { o.shoes = null; o.socks = null; o.jacket = null; o.hand = null; }
    if (me.mask && gogglesId) o.eyewear = gogglesId;
    const look = Object.assign({}, st, { outfit: o });
    if (me.wet && !o.hat) look.hair = { style: st.hair.style, color: wetCol(st.hair.color) };
    return look;
  }
  const me = makeActor('bhme', myLook);
  me.el.classList.add('bh-me');

  /* ---------- friends (a copy of each look, ready for the beach) ---------- */
  let friends = [];
  function friendLook(f, i) {
    const lk = JSON.parse(JSON.stringify(f.look)), C2 = TT.CATALOG;
    const shp = (cat, s) => C2[cat].filter(id => TT.ITEMS[id].shape === s);
    Object.assign(lk.outfit, { top: null, bottom: null, jacket: null, shoes: null, socks: null, hand: null, neck: null, back: null, dress: C2.swim[(i * 5 + 2 + TT.FRIENDS.indexOf(f) * 3) % C2.swim.length] });
    if (i === 0) { const h = shp('hat', 'sun'); if (h.length) { lk.outfit.hat = h[1 % h.length]; lk.outfit.hairacc = null; } }
    if (i === 2) { const g = shp('eyewear', 'heart'); if (g.length) lk.outfit.eyewear = g[0]; }
    return lk;
  }
  function makeFriends() {
    friends.forEach(fr => { fr.a.el.remove(); actors.splice(actors.indexOf(fr.a), 1); });
    const list = TT.FRIENDS.slice().sort(() => Math.random() - .5).slice(0, 3);
    friends = list.map((f, i) => { const lk = friendLook(f, i), a = makeActor('bhf' + i, () => lk); return { f, a, i, busy: false, invite: 0 }; });
    sprL.appendChild(me.el); // she is always in front
  }
  function placeFriends() {
    friends.forEach((fr, i) => {
      const a = fr.a; a.mv++; Object.assign(a, { x: FR_X[i], y: LANDY, rot: 0, sx: 1, sy: 1, expr: null, base: null, flashT: 0, pose: 'stand', bob: 0, face: i === 0 ? 1 : -1 });
      fr.busy = false; fr.invite = 0; drawActor(a);
    });
  }
  const pal = fr => { if (!fr) return; const sc = S().school || (S().school = { stars: {}, pals: {} }); sc.pals = sc.pals || {}; sc.pals[fr.f.id] = (+sc.pals[fr.f.id] || 0) + 1; A.save(); };

  /* ---------- the lifeguard: watches from her tower, cheers, helps ---------- */
  const LG = { x: 2122, deck: 395, rampTop: 2052, rampBot: 1962, edge: 2004, flagL: 2246, flagR: 3418 };
  const lgItem = (id, cat, slot, shape, c1, c2) => { if (!TT.ITEMS[id] && TT.SHAPES && TT.SHAPES[cat] && TT.SHAPES[cat][shape]) TT.ITEMS[id] = { id, cat, slot, shape, c1, c2, pat: 'solid' }; return TT.ITEMS[id] ? id : null; };
  let lgLook = null;
  function guardLook() {
    if (lgLook) return lgLook;
    const suit = lgItem('bh_lg_suit', 'swim', 'dress', 'sporty', '#ff4d4d', '#ffd24a') || TT.CATALOG.swim[0];
    const cap = lgItem('bh_lg_cap', 'hat', 'hat', 'cap', '#ffd24a', '#ff4d4d');
    lgLook = {
      skin: TT.SKINS[4] || TT.SKINS[0], eyes: TT.EYES[4] || TT.EYES[0], hair: { style: 'bun', color: '#8a4a2a' },
      makeup: { shadow: null, blush: null, lips: null, lashes: 'natural', sticker: null },
      nails: { shape: 'round', list: [0, 1, 2, 3, 4].map(() => ({ c: '#ffd6ea', art: null, gem: null })) },
      outfit: { top: null, bottom: null, dress: suit, jacket: null, shoes: null, socks: null, hat: cap, neck: null, hand: null, eyewear: null, back: null, hairacc: null },
    };
    return lgLook;
  }
  const guard = makeActor('bhlg', guardLook);
  guard.el.classList.add('bh-guard');
  // her kit: a rescue tube slung over her back, a whistle on a cord, binoculars (shown while scanning)
  guard.under = () => `<g transform="rotate(-38 150 330)"><rect x="40" y="312" width="220" height="34" rx="17" fill="#ff4d4d" stroke="${shade('#ff4d4d', -.3)}" stroke-width="4"/>${L('M70,318 L70,340 M230,318 L230,340', '#fff', 4, 'opacity=".7"')}</g>`;
  guard.over = () => `${L('M130,214 Q150,262 170,214', '#ffd24a', 3)}<g class="lg-whis">${P('M140,256 L160,256 L162,268 L140,268Z', '#ffd24a', '#d4a017', 'stroke-width="2.5"')}${C(146, 262, 2.5, '#d4a017')}</g>` +
    `<g class="lg-blow" display="none"><g transform="translate(150 194)">${P('M-8,-5 L10,-5 L12,6 L-8,6Z', '#ffd24a', '#d4a017', 'stroke-width="2.5"')}${L('M18,-10 l12,-6 M20,0 l14,0 M18,10 l12,6', '#7cc8ff', 3.5)}</g></g>` +
    `<g class="lg-bino" display="none"><g transform="translate(150 166)">${C(-17, 0, 15, '#3a3550', '#1e1a2e', 'stroke-width="3"')}${C(17, 0, 15, '#3a3550', '#1e1a2e', 'stroke-width="3"')}<rect x="-8" y="-6" width="16" height="10" fill="#3a3550"/>${C(-17, 0, 8, '#7cc8ff', '#1e1a2e', 'stroke-width="2"')}${C(17, 0, 8, '#7cc8ff', '#1e1a2e', 'stroke-width="2"')}</g></g>`;
  guard.onDraw = a => {
    a.blowEl = a.el.querySelector('.lg-blow'); a.binoEl = a.el.querySelector('.lg-bino'); a.lgPose = '';
    // a whistle that twirls on its cord from her raised hand
    if (a.aR) a.aR.insertAdjacentHTML('beforeend', `<g class="lg-tw" display="none" transform="translate(0 100)"><g class="lg-spin">${L('M0,0 L0,30', '#ffd24a', 3)}${P('M-9,28 L9,28 L10,40 L-9,40Z', '#ffd24a', '#d4a017', 'stroke-width="2.5"')}</g></g>`);
    a.twEl = a.el.querySelector('.lg-tw');
  };
  function guardPoseEls(a) {
    if (a.lgPose === a.pose) return; a.lgPose = a.pose;
    if (a.binoEl) a.binoEl.setAttribute('display', a.pose === 'scan' ? 'inline' : 'none');
    if (a.blowEl) a.blowEl.setAttribute('display', a.pose === 'whistle' ? 'inline' : 'none');
    if (a.twEl) a.twEl.setAttribute('display', a.pose === 'twirl' ? 'inline' : 'none');
  }
  let lgWalk = false, lgSayT = 0, lgPoseT = 0, lgStars = 0;
  function lgPose(p, ms) { guard.pose = p; clearTimeout(lgPoseT); if (ms) lgPoseT = ses.later(() => { if (guard.pose === p) guard.pose = 'stand'; }, ms); }
  function lgLookAt(x) { if (!lgWalk) guard.face = x >= guard.x ? 1 : -1; }
  // reactions: a bubble and a little gesture; never blocks anything
  function guardSay(emo, gest = 'cheer', ms = 1300) {
    if (!onScreen(guard.x, 20)) return;
    lgSayT = now(); lgLookAt(me.x); flash(guard, 'happy', ms); bubble(guard, emo, { ms: ms + 300 });
    if (!lgWalk) lgPose(gest, ms);
  }
  function guardThink(emo, toX, ms = 2200) {
    lgSayT = now(); think(guard, emo, ms);
    if (!lgWalk) { guard.face = toX >= guard.x ? 1 : -1; lgPose('point', ms); }
  }
  function whistle() { Sfx.tone(2350, .09, 'sine', .05); Sfx.tone(2350, .16, 'sine', .05, .14); }
  function guardNoSuit() {
    if (lgWalk) return;
    guard.face = me.x >= guard.x ? 1 : -1; lgPose('whistle', 900); whistle();
    ses.later(() => { if (!lgWalk) guardThink('👙', SPOT.hut, 2600); }, 950);
  }
  function guardTap() {
    Sfx.pop(); lastAct = now(); lgLookAt(me.x);
    if (lgWalk) { bubble(guard, '👋', { ms: 1000 }); return; }
    if (Math.random() < .5) { lgPose('twirl', 1500); flash(guard, 'giggle', 1200); Sfx.tone(1568, .08, 'sine', .05); Sfx.tone(2093, .08, 'sine', .05, .1); }
    else { guardSay('👍', 'wave', 1200); }
  }
  // down the ramp to the water's edge for a look, then back up
  async function guardStroll() {
    lgWalk = true; guard.q = 1;
    const step = (x, y) => moveTo(guard, { x, y }, Math.abs(x - guard.x) / 150 * 1000 + 200, 'walk', EZ.lin);
    await step(LG.rampTop, LG.deck); const ex = Math.abs(me.x - LG.edge) < 90 ? LG.rampBot - 40 : LG.edge;
    await step(LG.rampBot, LANDY + 6); await step(ex, LANDY + 6);
    if (!ses.alive()) return;
    guard.face = 1; guard.pose = 'scan'; await ses.wait(1800);
    guard.pose = 'wave'; await ses.wait(900);
    await step(LG.rampBot, LANDY + 6); await step(LG.rampTop, LG.deck); await step(LG.x, LG.deck);
    guard.pose = 'stand'; lgWalk = false;
  }
  function guardTick() {
    ses.later(guardTick, rnd(1400, 2200));
    if (lgWalk || now() - lgSayT < 2500 || guard.pose === 'point' || guard.pose === 'whistle' || guard.pose === 'twirl') return;
    const r = Math.random();
    if (zone === 'land' && !cur && r < .12 && Math.abs(me.x - LG.edge) > 240) { guardStroll(); return; }
    if (r < .45) { guard.face = 1; guard.pose = 'scan'; return; }
    guard.pose = 'stand'; lgLookAt(me.x);
    if (r > .9) { lgPose('wave', 1000); flash(guard, 'happy', 900); }
  }
  function guardReset() {
    guard.mv++; lgWalk = false; clearTimeout(lgPoseT);
    Object.assign(guard, { x: LG.x, y: LG.deck, rot: 0, sx: 1, sy: 1, face: 1, pose: 'scan', expr: null, base: null, flashT: 0, bob: 0, lift: 0 });
    drawActor(guard);
  }

  /* ---------- bubbles: thought clouds and reactions ---------- */
  function bubble(a, emo, opt = {}) {
    const h = headTop(a), b = TT.emote(emL, emo, (h.x - X0) * k, (h.y - Y0) * k, opt);
    // keep it on screen (measure layout sizes, not the pop-in animated rect)
    const er = emL.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const ax = er.left - sr.left + (h.x - X0) * k, half = b.offsetWidth / 2 + (opt.think ? 14 : 4);
    let dx = 0; if (ax - half < 6) dx = 6 - (ax - half); else if (ax + half > sr.width - 6) dx = sr.width - 6 - (ax + half);
    const sp = b.querySelector('span'), p1 = b.querySelector('.p1');
    sp.style.translate = dx + 'px 0'; if (p1) p1.style.translate = dx / 3 + 'px 0'; if (!opt.think) b.style.setProperty('--tail', -dx + 'px');
    const top = er.top - sr.top + (h.y - Y0) * k - b.offsetHeight - (opt.think ? 52 : 12);
    if (top < 4) b.style.top = (parseFloat(b.style.top) + 4 - top) + 'px';
    return b;
  }
  let thinkEl = null;
  const think = (a, emo, ms = 2600) => { if (a === me && thinkEl && thinkEl.isConnected) thinkEl.remove(); const b = bubble(a, emo, { think: true, ms }); if (a === me) thinkEl = b; return b; };

  /* ---------- particles (capped) ---------- */
  function fx(cls, x, y, frames, ms, ease = 'ease-out', layer = fxL) {
    if (layer.childElementCount >= 36) return null;
    const d = document.createElement('i'); d.className = 'bh-fx ' + cls;
    d.style.left = ((x - X0) * k) + 'px'; d.style.top = ((y - Y0) * k) + 'px';
    layer.appendChild(d);
    const an = d.animate(frames, { duration: ms, easing: ease, fill: 'forwards' }); an.onfinish = () => d.remove();
    return d;
  }
  const T = (dx, dy, s = 1) => `translate(-50%,-50%) translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px) scale(${s})`;
  function drop(x, y, dx, h, dy, ms = 600, cls = 'drop') { return fx(cls, x, y, [{ transform: T(0, 0), opacity: 1 }, { transform: T(dx / 2, -h, 1), opacity: 1, offset: .45 }, { transform: T(dx, dy, .7), opacity: .2 }], ms, 'linear'); }
  function ripple(x, s = 1) { fx('rip', x, SURF, [{ transform: T(0, 0, .3 * s), opacity: .9 }, { transform: T(0, 0, 2.2 * s), opacity: 0 }], 900); }
  function splash(x, n = 1) {
    ripple(x, 1 + n * .25); if (n > 2) ses.later(() => ripple(x + 20, 1 + n * .2), 160);
    const cnt = Math.min(22, 5 + n * 3);
    for (let i = 0; i < cnt; i++) drop(x + rnd(-10, 10), SURF - 4, rnd(-1, 1) * (40 + n * 22), 30 + n * 22 * rnd(.6, 1.2), rnd(0, 14), 520 + n * 60);
    snd.splash(n);
  }
  function sandPuff(x, y, n = 6) { for (let i = 0; i < n; i++) drop(x + rnd(-8, 8), y, rnd(-50, 50), rnd(20, 50), rnd(4, 14), 520, 'sand'); }

  /* ================= spot signs, the edge pointer, the cue ================= */
  const signs = {};
  STEP_IDS.forEach(id => {
    const b = document.createElement('div'); b.className = 'bh-sign'; b.dataset.s = id;
    b.innerHTML = `<span>${STEP_EMO[id]}</span><i class="bh-ok">${TT.icon('check')}</i>`;
    signsL.appendChild(b); signs[id] = b;
  });
  let edgeFor = null;
  function showEdge(id) {
    edgeFor = id;
    const x = SPOT[id], left = toStage(x, 0).x < stW / 2;
    edgeBtn.classList.add('on'); edgeBtn.classList.toggle('l', left);
    edgeBtn.querySelector('.bh-eic').innerHTML = TT.icon(left ? 'left' : 'right');
    edgeBtn.querySelector('b').textContent = STEP_EMO[id];
  }
  function hideEdge() { edgeFor = null; edgeBtn.classList.remove('on'); }
  function showCue(kind, x, y) {
    cue.className = 'bh-cue on ' + kind;
    cue.innerHTML = kind === 'lr' ? TT.icon('left') + TT.icon('right') : TT.icon('right');
    cue._x = x; cue._y = y; pw(cue, x - 45, y - 30, 90, 60);
  }
  const hideCue = () => { cue.className = 'bh-cue'; };

  /* ================= state ================= */
  let zone = 'land', mode = 'idle', busy = false, done = new Set(), seaDone = new Set(), finished = false, lastAct = 0, wantSwim = false;
  let castle = null, shellsGot = 0, divesFound = 0, waveJumps = 0, ballHits = 0, ballState = 'rest', ballBy = null, theWave = null, nextWave = 0, jumping = false;
  let swimDir = 1, lastSwipe = 0, floatScrub = null, floatFlips = 0, dragMe = null, cur = null; // cur = open close-up

  function run(fn) {
    busy = true; TT.Act.unhint(); hideEdge(); updateUI();
    return fn().then(() => { busy = false; updateUI(); lastAct = now() - 2000; }, err => { busy = false; updateUI(); console.error(err); });
  }
  function updateSteps() {
    const nx = nextSpot();
    stepsEl.querySelectorAll('i').forEach((el, i) => { const id = STEP_IDS[i]; el.classList.toggle('done', done.has(id)); el.classList.toggle('now', id === nx); });
    STEP_IDS.forEach(id => signs[id].classList.toggle('done', done.has(id)));
  }
  function celebrate(x, y) {
    Sfx.sparkle(); const p = toStage(x, y), r = stage.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, 14);
  }
  function markDone(id) {
    const first = !done.has(id);
    done.add(id); TT.Needs.bump('fun', 6); updateSteps();
    if (first) celebrate(me.x, me.y - 80);
    if (!finished && STEP_IDS.every(i => done.has(i))) {
      finished = true;
      ses.later(() => {
        act.finish(0); updateSteps(); snd.cheer();
        if (!cur) { flash(me, 'love', 2000); bubble(me, '🥳'); if (zone === 'land') { me.pose = 'cheer'; ses.later(() => { if (me.pose === 'cheer') me.pose = 'stand'; }, 1600); } }
        friends.forEach(fr => { if (!fr.busy) { flash(fr.a, 'happy', 1500); fr.a.pose = 'cheer'; ses.later(() => { if (fr.a.pose === 'cheer') fr.a.pose = 'stand'; }, 1600); } });
      }, 900);
    }
  }
  function seaPlayed(id) {
    seaDone.add(id); TT.Needs.bump('fun', 5); TT.Needs.bump('energy', -2);
    celebrate(me.x, me.y - 60);
    if (['swim', 'waves', 'float', 'dive'].every(i => seaDone.has(i))) markDone('sea');
    updateSteps();
  }
  // the nearest thing she has not done yet (the hut first if she wants to swim)
  function nextSpot() {
    if (wantSwim && !TT.isSwim(S())) return 'hut';
    if (wantSwim && !done.has('sun')) return 'sun';
    if (wantSwim && zone === 'land' && !seaDone.size) return 'sea'; // ready: now the swim she asked for
    let best = null, bd = 1e9;
    STEP_IDS.forEach(id => {
      if (done.has(id)) return;
      if (id === 'hut' && TT.isSwim(S())) return;
      if (id === 'sea' && (!TT.isSwim(S()) || !done.has('sun'))) return; // costume, then sunscreen, then the sea
      const d = Math.abs(SPOT[id] - me.x); if (d < bd) { bd = d; best = id; }
    });
    if (!best && !done.has('sea')) best = TT.isSwim(S()) ? 'sea' : 'hut';
    return best;
  }
  function updateUI() {
    const swim = TT.isSwim(S());
    hglow.classList.toggle('on', !swim && wantSwim && !cur);
    if (!wantSwim || swim) hglow.classList.remove('on');
    signs.sea.classList.toggle('dim', !swim);
    cam.classList.toggle('insea', zone === 'sea'); swimBar();
    if (!busy && ballState === 'mine') ball.el.classList.add('glow'); else ball.el.classList.remove('glow');
  }

  /* ================= getting around ================= */
  async function walkTo(x) {
    x = clamp(x, -120, EDGE_X - 20);
    const d = Math.abs(x - me.x); follow = true;
    if (d < 3) { me.pose = 'stand'; return; }
    await moveTo(me, { x, y: LANDY }, Math.min(4200, d / 340 * 1000 + 150), 'walk', EZ.lin); me.pose = 'stand';
  }
  async function swimTo(x, a = me) {
    x = clamp(x, SEA_MIN, SEA_MAX);
    const d = Math.abs(x - a.x); if (d < 3) { a.pose = a.ring ? 'float' : 'tread'; return; }
    a.bob = 0; a.auto = true;
    await moveTo(a, { x, y: a.ring ? FLOATY : SWIMY, rot: 0 }, d / 190 * 1000 + 100, a.ring ? 'paddle' : 'swim', EZ.lin); a.pose = a.ring ? 'float' : 'tread'; a.bob = 3;
  }
  function getWet() { if (!me.wet) { me.wet = true; drawActor(me); } }
  function askSuit() {
    wantSwim = true; think(me, '👙❓', 3000); flash(me, 'listen', 1000); Sfx.nope(); ses.later(guardNoSuit, 500);
    updateUI(); updateSteps();
    ses.later(() => { if (!busy && !cur && !TT.isSwim(S())) { hglow.classList.add('on'); hintWorld(true); } }, 900);
  }
  // sunscreen goes on before swimming
  function askSun() {
    wantSwim = true; think(me, '☀️🧴❓', 3000); flash(me, 'listen', 1000); Sfx.nope(); updateUI(); updateSteps();
    ses.later(() => { if (!lgWalk) { whistle(); guardThink('🧴', SPOT.sun, 2600); } }, 500);
    ses.later(() => { if (!busy && !cur && !done.has('sun')) hintWorld(true); }, 900);
  }
  async function toSea() {
    if (zone === 'sea') return;
    if (!TT.isSwim(S())) { await walkTo(EDGE_X - 30); me.face = 1; askSuit(); return false; }
    if (!done.has('sun')) { await walkTo(EDGE_X - 30); me.face = 1; askSun(); return false; }
    await walkTo(EDGE_X - 30); me.face = 1; follow = true;
    // wade in: the water climbs up her legs
    let sp = 0;
    await ses.anim(1500, u => { me.x = EDGE_X - 30 + (WADE_END - EDGE_X + 30) * u; me.y = Math.min(groundY(me.x) - HIPS, SWIMY); me.pose = 'wade'; if (u > sp) { sp = u + .18; if (me.x > EDGE_X) { ripple(me.x, .7); drop(me.x + 20, SURF - 4, 26, 26, 8, 450); snd.stroke(); } } }, EZ.lin);
    getWet(); splash(me.x + 20, 2);
    await moveTo(me, { x: SEA_MIN, y: SWIMY }, 420, 'tread');
    zone = 'sea'; mode = 'swim'; me.bob = 3; me.rot = 0;
    flash(me, 'happy', 1200); bubble(me, '😆💦'); ses.later(() => guardSay('👍', 'wave'), 700);
    nextWave = now() + 3500; updateUI();
    if (!seaDone.has('swim')) startSwim();
    return true;
  }
  async function toLand(x) {
    if (zone !== 'sea') return;
    stopSea(); hideCue();
    await swimTo(SEA_MIN); me.bob = 0; me.face = -1;
    if (me.mask) { me.mask = false; drawActor(me); }
    await ses.anim(1300, u => { me.x = WADE_END + (EDGE_X - 40 - WADE_END) * u; me.y = Math.min(groundY(me.x) - HIPS, SWIMY); me.pose = 'wade'; }, EZ.lin);
    zone = 'land'; mode = 'idle'; me.y = LANDY; me.pose = 'stand'; me.rot = 0; updateUI();
    if (x != null) await walkTo(x);
  }
  function stopSea() {
    hideCue(); dragMe = null;
    if (mode === 'float') leaveRing();
    if (zone === 'sea') mode = 'swim';
  }

  /* ================= the sea ================= */
  function startSwim() {
    mode = 'swim'; me.auto = false;
    swimDir = me.x < BUOY_X - 120 ? 1 : -1; me.face = swimDir;
    showCue('lr', me.x, me.y - 160);
  }
  function stroke(full) {
    if (zone !== 'sea' || mode !== 'swim' || busy || jumping) return;
    me.auto = false; me.bob = 0;
    me.stroke = { arm: me.lastArm = 1 - (me.lastArm || 0), t0: now() };
    const goal = swimDir > 0 ? BUOY_X - 70 : SEA_MIN;
    const nx = swimDir > 0 ? Math.min(goal, me.x + (full ? 80 : 50)) : Math.max(goal, me.x - (full ? 80 : 50));
    me.face = swimDir; moveTo(me, { x: nx, y: SWIMY, keepFace: true }, 460, 'swim', EZ.out).then(() => { if (me.pose === 'swim' && !dragMe) { me.pose = 'tread'; me.bob = 3; } });
    snd.stroke(); ripple(me.x + 30 * swimDir, .8);
    drop(me.x + 24 * swimDir, SURF - 6, 30 * swimDir, 24, 6, 450);
    if (swimDir > 0 && !seaDone.has('swim')) { swP = Math.max(0, Math.min(1, (nx - SEA_MIN) / (BUOY_X - 70 - SEA_MIN))).toFixed(3); swfill.style.transform = `scaleX(${swP})`; }
    if (nx === goal) reachedEnd();
  }
  function reachedEnd() {
    if (swimDir > 0) {
      swimDir = -1;
      run(async () => {
        hideCue(); await ses.wait(450); me.rot = 0;
        buoy.rot = 14; ses.later(() => { buoy.rot = -10; }, 200); ses.later(() => { buoy.rot = 0; }, 420); snd.ding();
        me.pose = 'cheer'; flash(me, 'happy', 1400); bubble(me, '🎉');
        if (!seaDone.has('swim')) seaPlayed('swim');
        await ses.wait(1200); me.pose = 'tread'; me.bob = 3;
      });
    } else { swimDir = 1; me.pose = 'tread'; me.bob = 3; }
  }
  // big waves roll in: tap to jump over them
  function waveH(x) { if (!theWave) return 0; const d = (x - theWave.x) / 120; return 52 * Math.exp(-d * d); }
  function jump() {
    if (jumping || zone !== 'sea' || mode === 'float' || busy) return false;
    const near = theWave && Math.abs(theWave.x - me.x) < 330;
    const good = theWave && Math.abs(theWave.x - me.x) < 120;
    jumping = true; hideCue(); TT.Act.unhint();
    const h = good ? 175 : 85, ms = good ? 900 : 620, y0 = SWIMY;
    me.bob = 0; me.pose = 'up'; snd.boing(good ? 4 : 1);
    if (good) flash(me, 'happy', 1300);
    ses.anim(ms, u => { me.y = y0 - h * 4 * u * (1 - u); }, EZ.lin).then(() => {
      jumping = false; me.y = SWIMY; me.pose = 'tread'; me.bob = 3; splash(me.x, good ? 4 : 1);
      if (good) bubble(me, '🤩'); else if (near) flash(me, 'giggle', 700);
      if (near) { guardSay('👏', 'cheer', 1000); waveJumps++; if (!seaDone.has('waves')) showMeter(Math.min(1, waveJumps / 3), '🌊', me.x + 80, SWIMY - 190, 1800); if (waveJumps >= 3 && !seaDone.has('waves')) seaPlayed('waves'); }
      if (mode === 'swim' && !seaDone.has('swim')) showCue('lr', me.x, me.y - 160);
    });
    return true;
  }
  function spawnWave() {
    theWave = { x: SEA_MAX + 260, hitMe: false, seen: false };
    waveSp.hide = false; waveSp.el.classList.add('glow'); snd.wave();
  }
  // floating on the rubber ring: wiggle back and forth to paddle and spin
  function getRing() {
    run(async () => {
      stopSea(); me.auto = true;
      await swimTo(ring.x - 6); ring.hide = true; me.ring = SEARING; drawActor(me); Sfx.pop();
      mode = 'float'; floatScrub = TT.Act.scrubber(); floatFlips = 0;
      await moveTo(me, { y: FLOATY }, 500, 'float', EZ.out);
      me.bob = 4; setExpr(me, 'sleep'); bubble(me, '😌', { ms: 2000 });
      showCue('lr', me.x, me.y - 150);
    });
  }
  function paddle(dx) {
    if (mode !== 'float') return;
    const f0 = floatScrub.flips; floatScrub.feed(dx, 0);
    if (floatScrub.flips > f0) {
      floatFlips++;
      me.face = -me.face; me.sx = me.face; me.pose = 'paddle';
      me.x = clamp(me.x + 26 * Math.sign(dx), SEA_MIN + 20, SEA_MAX - 20);
      drop(me.x - 30 * me.face, SURF - 4, -30 * me.face, 26, 6, 460); snd.stroke();
      if (floatFlips % 2 === 0) { flash(me, 'giggle', 700); snd.giggle(); }
      if (floatFlips <= 8) showMeter(floatFlips / 8, '🛟', me.x, FLOATY - 200, floatFlips >= 8 ? 1200 : 0);
      if (floatFlips === 8) { hideCue(); setExpr(me, null); seaPlayed('float'); bubble(me, '😌💖'); ses.later(() => { if (mode === 'float') me.pose = 'float'; }, 600); ses.later(() => { if (mode === 'float' && !busy && !cur) { leaveRing(); splash(me.x, 1); lastAct = now() - 3000; } }, 2200); }
    }
  }
  function leaveRing() {
    hideMeter();
    if (me.ring === SEARING) { me.ring = null; ring.hide = false; ring.x = clamp(me.x + 70, SEA_MIN + 40, SEA_MAX); ring.y = SURF - 6; }
    setExpr(me, null); me.pose = 'tread'; drawActor(me); if (zone === 'sea') me.y = SWIMY;
    mode = 'swim';
  }
  // snorkelling: swim to the flag, mask on, dive
  function goDive() {
    run(async () => {
      stopSea(); me.auto = true;
      await swimTo(diveB.x - 60); me.face = 1;
      me.mask = true; drawActor(me); Sfx.pop(); bubble(me, '🤿', { ms: 1200 }); flash(me, 'happy', 900);
      await ses.wait(900);
      setPuff(me, true); snd.gasp(); me.bob = 0;
      await moveTo(me, { y: me.y + 30, rot: 90, keepFace: true }, 300, 'up', EZ.in);
      await moveTo(me, { y: FLOOR - 90, rot: 160, keepFace: true }, 700, 'up', EZ.io);
      openGame('dive');
    });
  }
  async function surface() {
    me.rot = 160; me.y = FLOOR - 90;
    await moveTo(me, { y: SWIMY + 20, rot: 0, keepFace: true }, 800, 'up', EZ.out);
    setPuff(me, false); snd.gasp(); splash(me.x, 2); me.y = SWIMY; me.pose = 'cheer'; me.bob = 3; mode = 'swim';
    if (lgStars) { const n = lgStars; lgStars = 0; ses.later(() => guardSay('⭐'.repeat(Math.min(3, n)) + '👏', 'cheer', 1600), 500); }
    flash(me, 'happy', 1500); bubble(me, '🤩');
    await ses.wait(1000); me.pose = 'tread';
  }

  /* ================= beach ball with friends ================= */
  const BALL_REST = { x: SPOT.ball + 60, y: GY - 24 };
  function ballHome() { ball.x = BALL_REST.x; ball.y = BALL_REST.y; ball.rot = 0; ball.hide = false; ballState = 'rest'; ballBy = null; me.hold = false; }
  function flyBall(x1, y1, ms, h) {
    const x0 = ball.x, y0 = ball.y, r0 = ball.rot;
    return ses.anim(ms, u => { ball.x = x0 + (x1 - x0) * u; ball.y = y0 + (y1 - y0) * u - h * 4 * u * (1 - u); ball.rot = r0 + 540 * u * Math.sign(x1 - x0 || 1); }, EZ.lin);
  }
  const handsOf = a => ({ x: a.x + 12 * a.face, y: a.y - 8 });
  async function startBall() {
    await toLand(); await walkTo(SPOT.ball); me.face = 1;
    ballHits = ballState === 'mine' ? ballHits : 0;
    if (ballState !== 'mine') {
      // pick it up
      me.pose = 'hold'; await flyBall(me.x + 10, me.y - 8, 400, 40);
      me.hold = true; ballState = 'mine'; Sfx.pop();
      friends.forEach(fr => { if (!fr.busy) { fr.a.face = fr.a.x > me.x ? -1 : 1; flash(fr.a, 'happy', 900); } });
    }
  }
  function hitBall(dir) {
    if (ballState !== 'mine' || busy) return;
    TT.Act.unhint(); lastAct = now();
    // throw it towards the friend on that side (or the next one)
    const side = dir || (ballHits % 2 ? -1 : 1);
    let cands = friends.filter(fr => !fr.busy && Math.sign(fr.a.x - me.x) === side);
    if (!cands.length) cands = friends.filter(fr => !fr.busy);
    if (!cands.length) return;
    const fr = cands.reduce((b, f) => (!b || Math.abs(f.a.x - me.x) < Math.abs(b.a.x - me.x) ? f : b), null);
    me.hold = false; me.pose = 'hit'; snd.hit(); flash(me, 'happy', 700);
    ball.hide = false; ballState = 'fly'; ballHits++;
    ses.later(() => { if (me.pose === 'hit') me.pose = 'stand'; }, 450);
    rally(fr, 0);
  }
  async function rally(fr, n) {
    fr.busy = true; const a = fr.a, h = handsOf(a);
    a.face = me.x < a.x ? -1 : 1;
    await flyBall(h.x, h.y, 900, 170);
    if (!ses.alive()) return;
    a.pose = 'hit'; snd.hit(); flash(a, 'happy', 700); bubble(a, pick(['😆', '🙌', '😄', '🤩', '💖']), { ms: 1000 });
    ses.later(() => { a.pose = 'stand'; fr.busy = false; }, 500);
    // sometimes to another friend first, then back to her
    const other = friends.filter(f => f !== fr && !f.busy);
    if (n < 1 && other.length && Math.random() < .5) { rally(pick(other), n + 1); return; }
    const m = handsOf(me);
    await flyBall(me.x + 6, m.y, 900, 160);
    if (!ses.alive()) return;
    me.hold = true; me.pose = 'hold'; ballState = 'mine'; Sfx.pop(); flash(me, 'happy', 700);
    if (ballHits >= 5 && !done.has('ball')) {
      me.pose = 'cheer'; bubble(me, '🥳'); snd.cheer();
      friends.forEach(f => { f.a.pose = 'cheer'; flash(f.a, 'happy', 1500); ses.later(() => { if (f.a.pose === 'cheer') f.a.pose = 'stand'; }, 1500); bubble(f.a, pick(['🥳', '🎉', '💖']), { ms: 1300 }); pal(f); });
      markDone('ball');
      ses.later(() => { if (me.pose === 'cheer') me.pose = 'hold'; }, 1500);
    }
    lastAct = now() - 2500; updateUI();
  }
  function dropBall() {
    if (ballState !== 'mine') return;
    me.hold = false; ball.hide = false; ballState = 'fly';
    flyBall(BALL_REST.x, BALL_REST.y, 600, 20).then(() => { ballState = 'rest'; updateUI(); });
  }
  function tapFriend(fr) {
    const a = fr.a; Sfx.pop();
    if (fr.invite && now() < fr.invite && !busy) { fr.invite = 0; flash(a, 'happy', 1000); bubble(a, '💖'); run(startBall); return; }
    flash(a, 'giggle', 900); snd.giggle(); bubble(a, pick(['😊', '👋', '💖', '😄']), { ms: 1100 });
    if (!fr.busy) { a.pose = 'wave'; ses.later(() => { if (a.pose === 'wave') a.pose = 'stand'; }, 1200); }
  }
  function friendTick() {
    ses.later(friendTick, rnd(3000, 4800));
    if (cur || zone === 'sea') return;
    const free = friends.filter(f => !f.busy); if (!free.length) return;
    const fr = pick(free), a = fr.a;
    if (ballState === 'rest' && !done.has('ball') && onScreen(a.x, 60) && Math.random() < .6) { fr.invite = now() + 6000; think(a, '🏐❓', 3400); return; }
    if (Math.random() < .5) { a.pose = 'wave'; flash(a, 'happy', 1000); ses.later(() => { if (a.pose === 'wave') a.pose = 'stand'; }, 1200); }
    else { a.face = -a.face; }
  }

  /* ================= close-ups: one at a time over the beach ================= */
  let G = { W: 0, H: 0, land: false, B: 0, bx: 0, by: 0, tx: 0, ty: 0, tw: 0, th: 0 };
  function geo() {
    const W = pbody.clientWidth, H = pbody.clientHeight, ld = W > H * 1.05;
    let B, bx, by, tx, ty, tw, th;
    if (ld) { const TW = clamp(W * .2, 170, 260); B = Math.min(H - 20, W - TW - 40); bx = Math.max(10, (W - B - 14 - TW) / 2); by = (H - B) / 2; tx = bx + B + 14; ty = by; tw = TW; th = B; }
    else { B = Math.min(W - 16, H * .56); bx = (W - B) / 2; by = 8; tx = 8; ty = by + B + 8; tw = W - 16; th = H - ty - 8; }
    G = { W, H, land: ld, B, bx, by, tx, ty, tw, th };
    return G;
  }
  const bp = (x, y) => ({ x: G.bx + x * G.B / 1000, y: G.by + y * G.B / 1000 });
  const pb = p => ({ x: (p.x - G.bx) * 1000 / G.B, y: (p.y - G.by) * 1000 / G.B });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // where the little "me" stands in the tool area, and the room left for tools
  function meBox() {
    if (G.land) { const h = Math.min(G.th * .5, 300), w = h * .56; return { x: G.tx + G.tw - w - 6, y: G.ty + G.th - h, w, h }; }
    const h = Math.min(G.th - 6, 230), w = h * .56; return { x: G.tx + G.tw - w, y: G.ty + G.th - h, w, h };
  }
  function toolRegion(withMe) {
    if (!withMe) return { x: G.tx, y: G.ty, w: G.tw, h: G.th };
    const m = meBox();
    return G.land ? { x: G.tx, y: G.ty, w: G.tw, h: G.th - m.h - 6 } : { x: G.tx, y: G.ty, w: G.tw - m.w - 8, h: G.th };
  }
  function grid(reg, n, maxS = 104) {
    let best = null;
    for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(reg.w / c, reg.h / r) * .86; if (!best || s > best.s) best = { c, r, s }; }
    const s = clamp(best.s, 56, maxS), cw = reg.w / best.c, rh = reg.h / best.r, out = [];
    for (let i = 0; i < n; i++) { const cx = i % best.c, ry = Math.floor(i / best.c); out.push({ x: reg.x + cw * (cx + .5) - s / 2, y: reg.y + rh * (ry + .5) - s / 2, s }); }
    return out;
  }
  function setTool(t, o, g) { o.x = g.x; o.y = g.y; o.w = g.s; o.h = g.s * (o.ar || 1); t.style.width = o.w + 'px'; t.style.height = o.h + 'px'; t.reset(); }
  const mkTool = o => { const t = TT.Act.tool(pbody, o); t._o = o; return t; };
  // a picked-up thing that is not a TT.Act.tool: it follows the finger (lifted on touch), only the picture moves
  function beginDrag(el, e, opt = {}) {
    e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint(); lastAct = now();
    const r = pbody.getBoundingClientRect(), id = e.pointerId;
    const cx = parseFloat(el.style.left) + el.offsetWidth / 2, cy = parseFloat(el.style.top) + el.offsetHeight / 2;
    el.classList.add('bh-held'); el.classList.remove('bh-back'); Sfx.pop();
    const pos = ev => ({ x: ev.clientX - r.left, y: ev.clientY - r.top - TT.lift(ev) });
    // opt.repeat: held still, it keeps acting (ice cream held at her mouth keeps being licked)
    const rep = opt.repeat ? setInterval(() => { if (!el.isConnected) { off(); return; } if (el._p) opt.move(el._p); }, 150) : 0;
    const off = () => { clearInterval(rep); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    const mv = ev => { if (ev.pointerId !== id) return; if (!el.isConnected) { off(); return; } const p = pos(ev); el.style.transform = `translate3d(${(p.x - cx).toFixed(1)}px,${(p.y - cy).toFixed(1)}px,0)`; el._p = p; if (opt.move) opt.move(p); lastAct = now(); };
    const up = ev => {
      if (ev.pointerId !== id) return;
      off(); if (!el.isConnected) return;
      el.classList.remove('bh-held');
      const keep = opt.up ? opt.up(el._p || pos(ev), ev.type === 'pointercancel') : false;
      if (!keep) { el.classList.add('bh-back'); el.style.transform = ''; setTimeout(() => el.classList.remove('bh-back'), 300); }
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    mv(e);
  }
  const GAMES = {};
  let closeT = 0;
  function openGame(id) {
    const g = GAMES[id]; cur = g; g.over = false; TT.Act.unhint(); hideEdge(); hideCue();
    clearTimeout(closeT); panel.classList.remove('bh-out'); panel.hidden = false; panel.className = 'bh-panel bh-g-' + id; pbody.innerHTML = '';
    g.open(); geo(); g.layout(); requestAnimationFrame(() => { if (cur === g) { geo(); g.layout(); } });
    lastAct = now() - 2600; updateUI();
  }
  function closeGame() {
    if (!cur) return; const g = cur; cur = null; TT.Act.unhint();
    if (g.close) g.close();
    // the close-up fades away over the beach instead of vanishing
    panel.classList.add('bh-out'); clearTimeout(closeT);
    closeT = setTimeout(() => { if (cur) return; pbody.innerHTML = ''; panel.hidden = true; panel.classList.remove('bh-out'); }, 320);
    updateUI();
    if (g.after) g.after(); lastAct = now() - 2500;
  }
  function gameWon(g, ms = 2000) {
    g.over = true; TT.Act.unhint(); snd.cheer();
    const r = pbody.getBoundingClientRect();
    for (let i = 0; i < 5; i++) ses.later(() => TT.sparkle(r.left + rnd(.15, .85) * r.width, r.top + rnd(.15, .7) * r.height, 12), i * 150);
    ses.later(() => { if (cur === g) closeGame(); }, ms);
  }
  // one way out: while a close-up is open, the top-left back button closes it and returns to the beach
  act.sec.addEventListener('click', e => {
    if (!cur || !e.target.closest('.exit-btn')) return;
    e.stopPropagation(); e.preventDefault(); Sfx.tap(); closeGame();
  }, true);
  // the little "me" in a close-up
  function mini(cls = '') { const d = document.createElement('div'); d.className = 'bh-mini ' + cls; d.innerHTML = `<div class="bh-in"><svg viewBox="-10 -14 320 600"></svg></div>`; pbody.appendChild(d); d._e = null; drawMini(d); return d; }
  function drawMini(d, e) { if (e !== undefined) d._e = e; d.querySelector('svg').innerHTML = TT.renderCharacter(myLook(), { expr: d._e }); }
  function miniFace(d, e, ms = 900) { drawMini(d, e); clearTimeout(d._t); d._t = ses.later(() => drawMini(d, null), ms); }
  function placeMini(d) { const m = meBox(); Object.assign(d.style, { left: m.x + 'px', top: m.y + 'px', width: m.w + 'px', height: m.h + 'px' }); }
  function miniSay(d, emo, think = false, ms = 1800) { const l = parseFloat(d.style.left), t = parseFloat(d.style.top), w = d.offsetWidth, h = d.offsetHeight; return TT.emote(pbody, emo, l + w / 2, t + h * .1, { think, ms }); }
  function miniHop(d) { const i = d.firstChild; i.classList.remove('hop'); void i.offsetWidth; i.classList.add('hop'); }
  function pop(px, py, n = 10) { const r = pbody.getBoundingClientRect(); TT.sparkle(r.left + px, r.top + py, n); }

  /* ================= 1. the beach hut: put on a swimming costume ================= */
  GAMES.hut = (() => {
    const g = { id: 'hut' };
    let rchar, rrow, ghost, happy = false, rdrag = null, leaveT = 0, leaving = false;
    const items = () => {
      const C2 = TT.CATALOG, sh = (cat, s) => C2[cat].filter(id => TT.ITEMS[id].shape === s), out = [];
      ['classic', 'halter', 'ruffle', 'tankini', 'sporty', 'swimdress'].forEach(s => { const l = sh('swim', s); if (l[0]) out.push(l[0]); });
      ['ruffle', 'classic', 'halter'].forEach(s => { const l = sh('swim', s); if (l[1] && out.length < 8) out.push(l[1]); });
      return out.concat(sh('hat', 'sun').slice(0, 1), sh('eyewear', 'round').slice(0, 1));
    };
    // once she is in her swimsuit she heads out by herself after a moment
    function armLeave() { clearTimeout(leaveT); leaveT = ses.later(() => { if (cur === g && !rdrag && TT.isSwim(S())) walkOut(1); }, 3200); }
    function walkOut(dir) {
      if (leaving) return; leaving = true; clearTimeout(leaveT); TT.Act.unhint(); Sfx.whoosh();
      rchar.style.transition = 'translate .5s ease-in'; rchar.style.translate = (dir * pbody.clientWidth * .7) + 'px 0';
      ses.later(() => { if (cur === g) closeGame(); }, 520);
    }
    function draw() {
      rchar.innerHTML = TT.renderCharacter(myLook(), { expr: happy ? 'happy' : null });
      const o = S().outfit;
      rrow.querySelectorAll('.bh-ri').forEach(el => el.classList.toggle('on', Object.values(o).includes(el.dataset.id)));
    }
    /* A faded copy of her wearing the item sits right on her: before she has a swimsuit it shows the first one,
       while an item is dragged it shows that one, stronger once it is over her. Same body, so only the item shows. */
    let rprev = null, prevId = null;
    function preview(id, cls) {
      if (!rprev) return;
      if (id !== prevId) {
        prevId = id;
        if (id) { const st = JSON.parse(JSON.stringify(myLook())), it = TT.ITEMS[id], o = st.outfit; if (it.cat === 'swim') { o.dress = id; o.top = null; o.bottom = null; } else o[it.slot] = id; rprev.innerHTML = TT.renderCharacter(st, { expr: happy ? 'happy' : null }); }
      }
      rprev.classList.remove('on', 'drag', 'near'); if (id && cls) rprev.classList.add(cls);
    }
    function restPreview() { if (cur === g && !TT.isSwim(S())) { const f = rrow.querySelector('.bh-ri.suit'); preview(f && f.dataset.id, 'on'); } else preview(prevId, null); }
    function xfade() { const old = rchar.cloneNode(true); old.classList.remove('twirl'); old.classList.add('bh-xold'); old.style.translate = ''; rchar.after(old); setTimeout(() => old.remove(), 380); }
    function wear(id) {
      const it = TT.ITEMS[id], o = S().outfit;
      if (it.cat === 'swim') { o.dress = id; o.top = null; o.bottom = null; }
      else o[it.slot] = o[it.slot] === id ? null : id;
      A.save(); happy = true; drawActor(me); preview(prevId, null);
      // a swimsuit: she twirls and it is on by the time she turns side-on; anything else cross-fades
      if (it.cat === 'swim') { rchar.classList.remove('twirl'); void rchar.getBoundingClientRect(); rchar.classList.add('twirl'); ses.later(() => { if (cur === g) draw(); }, 170); Sfx.sparkle(); Noise.burst(1800, .4, .03, .6); }
      else { xfade(); draw(); Sfx.pop(); ses.later(restPreview, 450); }
      const r = rchar.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + r.height * .4, 14);
      if (it.cat === 'swim') armLeave();
      lastAct = now() - 2500;
    }
    g.open = () => {
      pbody.innerHTML = `<div class="bh-rcurt l"></div><div class="bh-rcurt r"></div><div class="bh-rmirror"></div><svg class="bh-rchar" viewBox="40 16 220 566" preserveAspectRatio="xMidYMid meet"></svg><svg class="bh-rprev" viewBox="40 16 220 566" preserveAspectRatio="xMidYMid meet"></svg>` +
        `<div class="bh-rrow"></div><div class="bh-ghost" hidden></div>`;
      rprev = pbody.querySelector('.bh-rprev'); prevId = null;
      rchar = pbody.querySelector('.bh-rchar'); rrow = pbody.querySelector('.bh-rrow'); ghost = pbody.querySelector('.bh-ghost');
      rrow.innerHTML = items().map(id => `<div class="bh-ri${TT.ITEMS[id].cat === 'swim' ? ' suit' : ' acc'}" data-id="${id}"><div class="bh-rpic">${TT.thumb(TT.drawItemFlat(TT.ITEMS[id]))}</div></div>`).join('');
      happy = false; draw(); requestAnimationFrame(() => TT.fitThumbs(rrow)); restPreview();
      leaving = false; clearTimeout(leaveT);
      // dressed: drag her out through the curtain (or she goes on her own in a moment)
      rchar.addEventListener('pointerdown', e => {
        if (!TT.isSwim(S()) || leaving) return;
        e.preventDefault(); TT.Act.unhint(); clearTimeout(leaveT); lastAct = now();
        const x0 = e.clientX, id = e.pointerId, pw2 = pbody.clientWidth; let dx = 0;
        rchar.style.transition = '';
        const mv = ev => { if (ev.pointerId !== id) return; dx = ev.clientX - x0; rchar.style.translate = dx + 'px 0'; lastAct = now(); };
        const up = ev => {
          if (ev.pointerId !== id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
          if (cur !== g) return;
          if (Math.abs(dx) > pw2 * .18) walkOut(Math.sign(dx)); else { rchar.style.transition = 'translate .25s'; rchar.style.translate = '0 0'; armLeave(); }
        };
        window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
      });
      rrow.addEventListener('pointerdown', e => {
        const it = e.target.closest('.bh-ri'); if (!it) return;
        Sfx.init(); TT.Act.unhint(); lastAct = now();
        if (TT.isSwim(S())) armLeave();
        rdrag = { it, id: it.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, touch: e.pointerType === 'touch' };
        if (!rdrag.touch) e.preventDefault();
      });
      const moveGhost = e => { const rr = pbody.getBoundingClientRect(), w = ghost.offsetWidth, h = ghost.offsetHeight; ghost.style.transform = `translate3d(${e.clientX - rr.left - w / 2}px,${e.clientY - rr.top - h / 2 - TT.lift(e)}px,0)`; rdrag.cx = e.clientX; rdrag.cy = e.clientY - TT.lift(e);
        const r = rchar.getBoundingClientRect(), near = rdrag.cx > r.left + r.width * .12 && rdrag.cx < r.right - r.width * .12 && rdrag.cy > r.top && rdrag.cy < r.bottom;
        if (near !== rdrag.near) { rdrag.near = near; rprev.classList.toggle('near', near); } };
      rrow.addEventListener('pointermove', e => {
        const d = rdrag; if (!d || e.pointerId !== d.pid) return;
        const dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (!d.on) {
          if (d.touch ? (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) : Math.hypot(dx, dy) > 6) {
            d.on = true; const pc = d.it.querySelector('.bh-rpic'), r = pc.getBoundingClientRect();
            ghost.innerHTML = pc.innerHTML; ghost.style.width = r.width * 1.25 + 'px'; ghost.style.height = r.height * 1.25 + 'px'; ghost.hidden = false;
            pc.classList.add('lifted'); Sfx.pop(); preview(d.id, 'drag'); try { d.it.setPointerCapture(d.pid); } catch (_) { }
          } else return;
        }
        e.preventDefault(); moveGhost(e);
      });
      const end = (e, cancel) => {
        const d = rdrag; if (!d || e.pointerId !== d.pid) return; rdrag = null;
        d.it.querySelector('.bh-rpic').classList.remove('lifted'); ghost.hidden = true;
        if (cancel) { restPreview(); return; }
        if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) wear(d.id); return; }
        const r = rchar.getBoundingClientRect();
        if (d.cx > r.left + r.width * .12 && d.cx < r.right - r.width * .12 && d.cy > r.top && d.cy < r.bottom) wear(d.id); else { Sfx.whoosh(); restPreview(); }
      };
      rrow.addEventListener('pointerup', e => end(e, false));
      rrow.addEventListener('pointercancel', e => end(e, true));
      ses.later(() => { if (cur === g && !TT.isSwim(S())) { const r = rchar.getBoundingClientRect(), pr = pbody.getBoundingClientRect(); TT.emote(pbody, '👙❓', r.left - pr.left + r.width / 2, r.top - pr.top + r.height * .1, { think: true, ms: 2400 }); } }, 500);
    };
    g.layout = () => { };
    g.render = () => draw();
    g.hint = () => {
      if (!TT.isSwim(S())) { const it = rrow.querySelector('.bh-ri.suit .bh-rpic'); if (it) TT.Act.hint(it, stage, rchar); }
      else { const r = pbody.getBoundingClientRect(), sr = stage.getBoundingClientRect(); TT.Act.hint(rchar, stage, () => ({ x: r.right - sr.left - r.width * .08, y: r.top - sr.top + r.height * .4 })); }
    };
    g.close = () => { rdrag = null; clearTimeout(leaveT); leaving = false; };
    g.after = () => {
      run(async () => {
        drawActor(me); me.el.classList.remove('bh-fade'); await ses.wait(380); doorEl.classList.remove('open');
        await walkTo(SPOT.hut + 70); me.face = 1;
        if (TT.isSwim(S())) {
          markDone('hut'); flash(me, 'happy', 1400); bubble(me, '😍'); me.pose = 'cheer'; await ses.wait(1000); me.pose = 'stand';
          if (wantSwim) { wantSwim = false; think(me, '🌊', 2400); }
        } else if (wantSwim) askSuit();
        updateSteps();
      });
    };
    return g;
  })();

  /* ================= 2. sunscreen on her towel ================= */
  const bottleArt = pic('0 0 80 130', `<rect x="14" y="8" width="52" height="92" rx="20" fill="#ffb84a" stroke="#d98a1a" stroke-width="4"/><rect x="26" y="98" width="28" height="18" rx="6" fill="#ff8fc7" stroke="#d0569a" stroke-width="4"/><path d="M34,116 L40,128 L46,116Z" fill="#ff8fc7" stroke="#d0569a" stroke-width="3" stroke-linejoin="round"/>` +
    C(40, 48, 13, '#ffe066', '#d4a017', 'stroke-width="3"') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return L(`M${(40 + Math.cos(a) * 18).toFixed(1)},${(48 + Math.sin(a) * 18).toFixed(1)} L${(40 + Math.cos(a) * 25).toFixed(1)},${(48 + Math.sin(a) * 25).toFixed(1)}`, '#fff', 4); }).join('') + L('M22,20 Q20,50 24,86', '#fff', 5, 'opacity=".5"'));
  GAMES.sun = (() => {
    const g = { id: 'sun' };
    const SP = [{ x: 96, y: 318 }, { x: 150, y: 168 }, { x: 204, y: 318 }];
    let board, csvg, meG, ssG, bottle, oB, phase, scrub, expr = null, exprT = 0, lastC = null, rubId = null, gigT = 0;
    const blob = () => `<g class="dol">${P('M-18,7 Q-23,-9 -7,-11 Q-5,-25 7,-18 Q20,-16 16,-2 Q25,7 11,11 Q0,16 -18,7Z', '#ffffff', '#cfcfe4', 'stroke-width="2.4"')}${E(-5, -7, 5, 3, '#fff', '')}</g>` +
      `<g class="stk" opacity="0">${L('M-30,-14 Q-18,-20 -6,-14 T18,-14', '#fff', 6)}${L('M-26,2 Q-12,-4 2,2 T28,2', '#fff', 6)}${L('M-22,16 Q-10,10 2,16 T22,16', '#fff', 5)}</g>`;
    const drawMe = () => { meG.innerHTML = TT.renderCharacter(myLook(), { expr }); };
    function face(e, ms) { expr = e; drawMe(); clearTimeout(exprT); if (ms) exprT = ses.later(() => { expr = null; drawMe(); }, ms); }
    const spotPx = s => TT.Act.svgToStage(csvg, s.x, s.y);
    function show(s) {
      const a = s.amt, dol = s.g.querySelector('.dol'), stk = s.g.querySelector('.stk');
      dol.setAttribute('transform', `scale(${(.3 + .7 * a).toFixed(2)})`); dol.setAttribute('opacity', (a > .55 ? 1 : a / .55).toFixed(2));
      stk.setAttribute('opacity', (a < 1 ? Math.min(1, (1 - a) * 3.5) * Math.min(1, a * 2.4) : 0).toFixed(2));
    }
    function apply(s) {
      s.on = true; s.amt = 1;
      const o = document.createElementNS(NS, 'g'); o.setAttribute('transform', `translate(${s.x} ${s.y})`);
      o.innerHTML = `<g class="bh-popin">${blob()}</g>`; ssG.appendChild(o); s.g = o.firstChild; show(s);
      snd.squirt(); const bi = bottle.querySelector('svg'); bi.classList.remove('squeeze'); void bi.getBoundingClientRect(); bi.classList.add('squeeze');
      face(s.y < 200 ? 'surprised' : 'giggle', 700);
      if (SP.every(q => q.on)) { phase = 'rub'; scrub = TT.Act.scrubber(); ses.later(() => { if (cur === g) { bottle.classList.add('bh-gone'); lastAct = now() - 3500; } }, 350); }
      lastAct = now() - 2600;
    }
    g.open = () => {
      phase = 'squeeze'; expr = null; SP.forEach(s => { s.on = false; s.amt = 0; s.g = null; });
      pbody.innerHTML = `<div class="bh-board"><svg class="bh-bsvg" viewBox="0 0 1000 1000" preserveAspectRatio="none">` +
        `<rect width="1000" height="1000" fill="#bfe6ff"/><rect y="220" width="1000" height="120" fill="#5ab8f0"/><rect y="330" width="1000" height="670" fill="#fbe0a6"/>` +
        `<path d="M-40,560 L1040,470 L1040,1040 L-40,1040Z" fill="#ff8fc7" stroke="#d0569a" stroke-width="8"/>` + [0, 1, 2, 3, 4].map(i => `<path d="M${-40 + i * 240},${560 - i * 18} L${60 + i * 240},${552 - i * 18} L${80 + i * 240},1040 L${-20 + i * 240},1040Z" fill="#fff" opacity=".85"/>`).join('') +
        `<path d="M-60,40 Q500,-140 1060,40 L1060,120 Q500,-40 -60,120Z" fill="#ff4d6d" opacity=".9"/><path d="M-60,120 Q500,-40 1060,120" fill="none" stroke="#c2283e" stroke-width="8"/>` +
        `<g class="bh-sway"><path d="M60,300 l18,0 l-9,-26z M880,250 l22,0 l-11,-30z" fill="#fff" opacity=".8"/></g>` +
        `</svg><svg class="bh-sunchar" viewBox="28 40 244 332" preserveAspectRatio="xMidYMid meet"><g class="me"></g><g class="ss"></g></svg></div>`;
      board = pbody.querySelector('.bh-board'); csvg = board.querySelector('.bh-sunchar'); meG = csvg.querySelector('.me'); ssG = csvg.querySelector('.ss');
      drawMe();
      oB = { html: bottleArt, cls: 'bh-bottle glow', x: 0, y: 0, w: 80, h: 130, ar: 1.62, grab: [.5, .95] };
      oB.move = p => { if (phase !== 'squeeze') return; const c = TT.Act.stageToSvg(csvg, p.x, p.y); const s = SP.find(q => !q.on && Math.hypot(c.x - q.x, c.y - q.y) < 46); if (s) apply(s); };
      oB.up = () => false;
      bottle = mkTool(oB);
      // rub it in with a finger, back and forth
      board.addEventListener('pointerdown', e => {
        if (phase !== 'rub' || g.over) return; e.preventDefault(); TT.Act.unhint(); lastAct = now();
        rubId = e.pointerId; try { board.setPointerCapture(rubId); } catch (_) { }
        const r = pbody.getBoundingClientRect(); lastC = TT.Act.stageToSvg(csvg, e.clientX - r.left, e.clientY - r.top); g.lx = e.clientX; g.ly = e.clientY;
      });
      board.addEventListener('pointermove', e => {
        if (e.pointerId !== rubId || phase !== 'rub') return; lastAct = now();
        const r = pbody.getBoundingClientRect(), c = TT.Act.stageToSvg(csvg, e.clientX - r.left, e.clientY - r.top);
        scrub.feed(e.clientX - g.lx, e.clientY - g.ly); g.lx = e.clientX; g.ly = e.clientY;
        const dc = Math.hypot(c.x - lastC.x, c.y - lastC.y); lastC = c;
        const s = SP.find(q => q.amt > 0 && Math.hypot(c.x - q.x, c.y - q.y) < 58);
        if (!s) return;
        snd.rub();
        if (scrub.flips >= 1) { s.amt = Math.max(0, s.amt - dc / 240); show(s); }
        if (now() - gigT > 900) { gigT = now(); face('giggle', 600); }
        if (Math.random() < .08) TT.floaty(pbody, '✨', e.clientX - r.left, e.clientY - r.top, 'pop', 700);
        if (s.amt <= 0) {
          const p = spotPx(s); pop(p.x, p.y, 10); Sfx.tone(1318, .2, 'sine', .07); s.g.parentNode.remove(); s.g = null;
          if (SP.every(q => q.amt <= 0)) {
            phase = 'done'; face('love');
            const h = TT.Act.svgToStage(csvg, 150, 66); TT.emote(pbody, '🥰', h.x, h.y, { ms: 1800 });
            markDone('sun'); gameWon(g, 2100);
          }
        }
      });
      const endRub = e => { if (e.pointerId === rubId) rubId = null; };
      board.addEventListener('pointerup', endRub); board.addEventListener('pointercancel', endRub);
      ses.later(() => { if (cur === g) { const h = TT.Act.svgToStage(csvg, 150, 64); TT.emote(pbody, '☀️🧴', h.x, h.y, { think: true, ms: 2400 }); } }, 400);
    };
    g.layout = () => {
      Object.assign(board.style, { left: G.bx + 'px', top: G.by + 'px', width: G.B + 'px', height: G.B + 'px' });
      const reg = toolRegion(false), s = Math.min(150, Math.max(90, Math.min(reg.w, reg.h) * .55));
      setTool(bottle, oB, { x: reg.x + reg.w / 2 - s * .31, y: reg.y + reg.h / 2 - s * .5, s: s * .62 });
    };
    g.render = () => drawMe();
    g.hint = () => {
      if (phase === 'squeeze') { const s = SP.find(q => !q.on); if (s) TT.Act.hint(bottle, stage, () => spotPx(s)); }
      else if (phase === 'rub') { const s = SP.find(q => q.amt > 0); if (s && s.g) TT.Act.hint(s.g, stage, () => { const p = spotPx(s); return { x: p.x + G.B * .09, y: p.y }; }); }
    };
    g.after = () => { if (done.has('sun')) { flash(me, 'love', 1400); bubble(me, '😎'); } };
    return g;
  })();

  /* ================= 6. the ice cream cart ================= */
  const FLAV = ['#ff9fc4', '#fff3d1', '#9a5b3a', '#9ff0cf', '#b8a8ff'];
  const scoopArt = (c, s = 1) => `<g transform="scale(${s})">` + P('M-38,2 Q-42,-38 0,-40 Q42,-38 38,2 Q31,12 23,5 Q15,13 7,5 Q-1,13 -9,5 Q-17,13 -25,5 Q-33,11 -38,2Z', c, ol(c), 'stroke-width="3"') + E(-14, -22, 10, 6, '#fff', '', 'opacity=".55"') + `</g>`;
  const coneArt = (t, s = 1, dy = 0) => {
    let o = `<g transform="translate(0 ${dy}) scale(${s})">`;
    const c = t === 1 ? '#f6d29a' : '#e8b26a';
    o += P('M-38,0 L38,0 L0,104Z', c, ol(c), 'stroke-width="3"');
    if (t === 1) o += L('M-30,22 L30,22 M-22,44 L22,44 M-14,66 L14,66 M-7,86 L7,86', ol(c), 3);
    else o += L('M-30,4 L8,84 M-12,4 L16,64 M8,4 L24,40 M30,4 L-8,84 M12,4 L-16,64 M-8,4 L-24,40', ol(c), 2.5);
    if (t === 2) o += P('M-40,-2 L40,-2 L34,14 Q28,24 22,14 Q14,30 6,16 Q-2,28 -10,14 Q-18,26 -24,14 Q-30,22 -35,12Z', '#7a4a2a', '#5a321a', 'stroke-width="3"') + L('M-22,6 l6,0 M4,8 l8,0', '#ffd6ea', 3);
    o += `<rect x="-42" y="-6" width="84" height="12" rx="6" fill="${t === 2 ? '#7a4a2a' : c}" stroke="${ol(t === 2 ? '#7a4a2a' : c)}" stroke-width="3"/>`;
    return o + `</g>`;
  };
  const SPR = ['#ff4d6d', '#ffd24a', '#7cc8ff', '#5fc87a', '#c9a7ff', '#ffffff'];
  const shakerArt = pic('0 0 80 120', `<rect x="12" y="34" width="56" height="78" rx="14" fill="#e8f7ff" stroke="#7cb4d8" stroke-width="4"/>` + [[24, 60, '#ff4d6d', 20], [40, 72, '#ffd24a', -30], [54, 58, '#5fc87a', 50], [30, 90, '#7cc8ff', -10], [50, 94, '#c9a7ff', 30], [40, 52, '#ff8fc7', 80]].map(([x, y, c, r]) => `<rect x="${x - 6}" y="${y - 2.5}" width="12" height="5" rx="2.5" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('') + `<rect x="8" y="10" width="64" height="28" rx="10" fill="#ff8fc7" stroke="#d0569a" stroke-width="4"/>` + C(26, 24, 3.4, '#d0569a') + C(40, 20, 3.4, '#d0569a') + C(54, 24, 3.4, '#d0569a'));
  const cherryArt = pic('-40 -60 80 90', P('M2,-16 Q6,-42 26,-52', 'none', '#3f8f3a', 'stroke-width="5" stroke-linecap="round"') + P('M18,-48 Q34,-58 38,-42 Q26,-40 18,-48Z', '#5fc87a', '#3f8f3a', 'stroke-width="3"') + C(0, 0, 22, '#ff4d6d', '#c2283e', 'stroke-width="4"') + E(-8, -8, 7, 4, '#fff', '', 'opacity=".7"'));
  GAMES.ice = (() => {
    const g = { id: 'ice' };
    let board, bsvg, ichar, build, cones = [], oCones = [], shaker, oSh, cherry, oCh, st, expr = null, exprT = 0, scrub = null, lickT = 0;
    const HOLD = { x: 290, y: 770 }, BW = .2;
    const TUB_X = [110, 290, 470, 650, 830];
    const drawMe = () => { ichar.innerHTML = TT.renderCharacter(myLook(), { expr }); };
    function face(e, ms) { expr = e; drawMe(); clearTimeout(exprT); if (ms) exprT = ses.later(() => { expr = null; drawMe(); }, ms); }
    const topY = () => { const n = st.scoops.length; return n ? -26 - (n - 1) * 42 - 40 : -8; };
    function drawBuild() {
      let s = '';
      if (st.cone != null && st.coneS > 0) s += coneArt(st.cone, st.coneS, (1 - st.coneS) * 104);
      st.scoops.forEach((sc, i) => { s += `<g transform="translate(0 ${-26 - i * 42})">${scoopArt(sc.c, sc.s)}</g>`; });
      if (st.scoops.length) { const ty = -26 - (st.scoops.length - 1) * 42, ts = st.scoops[st.scoops.length - 1].s; st.spr.forEach(p => { s += `<rect x="${(p.x * ts - 5).toFixed(1)}" y="${(ty + p.y * ts - 2).toFixed(1)}" width="10" height="4.4" rx="2.2" fill="${p.c}" transform="rotate(${p.r.toFixed(0)} ${(p.x * ts).toFixed(1)} ${(ty + p.y * ts).toFixed(1)})"/>`; }); }
      if (st.cherry) s += `<g transform="translate(0 ${topY() - 14})">${P('M2,-16 Q6,-42 26,-52', 'none', '#3f8f3a', 'stroke-width="5" stroke-linecap="round"')}${C(0, 0, 20, '#ff4d6d', '#c2283e', 'stroke-width="4"')}${E(-7, -7, 6, 3.4, '#fff', '', 'opacity=".7"')}</g>`;
      build.querySelector('svg').innerHTML = s;
    }
    function placeBuild() {
      const w = G.B * BW, h = w * 360 / 140; build.style.width = w + 'px'; build.style.height = h + 'px';
      const p = bp(HOLD.x, HOLD.y); build.style.left = (p.x - w / 2) + 'px'; build.style.top = (p.y - h * (355 / 360)) + 'px';
    }
    const buildTop = () => { const r = build.getBoundingClientRect(), pr = pbody.getBoundingClientRect(); return { x: r.left - pr.left + r.width / 2, y: r.top - pr.top + (topY() + 250) / 360 * r.height }; };
    const mouth = () => TT.Act.svgToStage(ichar, 150, 190);
    function setStep(s) {
      st.step = s;
      bsvg.querySelectorAll('.bh-tub').forEach(t => t.classList.toggle('on', s === 'scoop' || (s === 'top' && st.scoops.length < 3 && !st.cherry)));
      build.classList.toggle('glow', s === 'give'); build.classList.toggle('grab', s === 'give');
      shaker.classList.toggle('bh-gone', !(s === 'top' && st.scoops.length > 0 && st.spr.length < 12));
      cherry.classList.toggle('bh-gone', !(s === 'top' && st.scoops.length > 0));
      cherry.classList.toggle('off', s === 'top' && st.spr.length < 12);
      cherry.classList.toggle('glow', s === 'top' && st.spr.length >= 12);
      lastAct = now() - 2600;
    }
    function addScoop(f) {
      st.scoops.push({ c: FLAV[f], s: 1 }); drawBuild(); snd.plop();
      const bi = build.querySelector('.bh-in'); bi.classList.remove('wob'); void bi.offsetWidth; bi.classList.add('wob');
      const p = buildTop(); pop(p.x, p.y, 8); face('happy', 700);
      if (st.scoops.length === 1) { const h = TT.Act.svgToStage(ichar, 150, 62); TT.emote(pbody, '😋', h.x, h.y, { ms: 1200 }); }
      setStep('top');
    }
    // held at her mouth, she takes a lick every moment
    function lick() {
      if (g.over) return;
      st.bites++;
      if (st.cherry) st.cherry = false;
      else if (st.scoops.length) { const t = st.scoops[st.scoops.length - 1]; if (t.s > .6) t.s = .55; else { st.scoops.pop(); st.spr = []; } }
      else st.coneS = Math.max(0, st.coneS - .5);
      if (st.scoops.length || st.cherry) snd.lick(); else snd.crunch();
      face(st.bites % 2 ? 'happy' : 'giggle', 420);
      if (st.bites % 2) { const h = TT.Act.svgToStage(ichar, 200, 150); TT.floaty(pbody, '😋', h.x, h.y, 'up', 1100); }
      drawBuild();
      if (!st.scoops.length && !st.cherry && st.coneS <= 0) {
        st.step = 'gone'; build.classList.add('bh-gone'); face('love');
        const h = TT.Act.svgToStage(ichar, 150, 62); TT.emote(pbody, '🥰', h.x, h.y, { ms: 1800 });
        TT.Needs.bump('food', 25); markDone('ice'); gameWon(g, 2000);
      }
    }
    g.open = () => {
      st = { step: 'cone', cone: null, coneS: 1, scoops: [], spr: [], cherry: false, bites: 0 }; expr = null;
      const tub = (x, i) => `<g class="bh-tub" data-f="${i}"><rect x="${x - 80}" y="60" width="160" height="240" fill="transparent"/><path d="M${x - 72},150 L${x + 72},150 L${x + 60},290 L${x - 60},290Z" fill="#dfe9f5" stroke="#9aa6bd" stroke-width="6"/>` +
        `<g class="bh-mound">${P(`M${x - 66},156 Q${x - 60},96 ${x},92 Q${x + 60},96 ${x + 66},156Z`, FLAV[i], ol(FLAV[i]), 'stroke-width="5"')}${L(`M${x - 30},128 Q${x},104 ${x + 26},124`, '#fff', 6, 'opacity=".6"')}</g><rect x="${x - 76}" y="144" width="152" height="16" rx="8" fill="#eef3fb" stroke="#9aa6bd" stroke-width="5"/></g>`;
      pbody.innerHTML = `<div class="bh-board"><svg class="bh-bsvg" viewBox="0 0 1000 1000" preserveAspectRatio="none">` +
        `<rect width="1000" height="1000" fill="#fff6e8"/><rect y="0" width="1000" height="70" fill="#ff9fd0"/>` + [0, 1, 2, 3, 4].map(i => `<rect x="${i * 200 + 100}" y="0" width="100" height="70" fill="#fff"/>`).join('') +
        `<path d="M0,70 ${[...Array(10)].map((_, i) => `Q${i * 100 + 50},120 ${i * 100 + 100},70`).join(' ')}Z" fill="#ff9fd0" stroke="#d0569a" stroke-width="6"/>` +
        `<rect x="0" y="282" width="1000" height="40" fill="#7de3c4" stroke="#3fb894" stroke-width="6"/>` + TUB_X.map(tub).join('') +
        `<rect x="0" y="830" width="1000" height="170" fill="#ffd6ea" stroke="#d0569a" stroke-width="6"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => C(70 + i * 140, 915, 16, '#fff', '', 'opacity=".8"')).join('') +
        `<rect x="${HOLD.x - 18}" y="700" width="36" height="132" fill="#c9a7ff" stroke="#8b5cf6" stroke-width="5"/>` + E(HOLD.x, 836, 90, 18, '#c9a7ff', '#8b5cf6', 'stroke-width="5"') + E(HOLD.x, 700, 64, 16, 'none', '#8b5cf6', 'stroke-width="10"') +
        `</svg><svg class="bh-icechar" viewBox="40 30 220 330" preserveAspectRatio="xMidYMax meet"></svg></div><div class="bh-icb"><div class="bh-in"><svg viewBox="-70 -250 140 360"></svg></div></div>`;
      board = pbody.querySelector('.bh-board'); bsvg = board.querySelector('.bh-bsvg'); ichar = board.querySelector('.bh-icechar'); build = pbody.querySelector('.bh-icb');
      drawMe(); drawBuild();
      cones = []; oCones = [];
      [0, 1, 2].forEach(t => {
        const o = { html: pic('-50 -14 100 124', coneArt(t)), cls: 'bh-cone glow', x: 0, y: 0, w: 80, h: 80, ar: 1.24, grab: [.5, .3] };
        o.up = p => {
          if (st.step !== 'cone') return false;
          const h = bp(HOLD.x, HOLD.y - 100);
          if (Math.hypot(p.x - h.x, p.y - h.y) < G.B * .3) { st.cone = t; drawBuild(); snd.plop(); pop(h.x, h.y, 8); cones.forEach(c => c.classList.add('bh-gone')); setStep('scoop'); }
          return false;
        };
        const c = mkTool(o); cones.push(c); oCones.push(o);
      });
      oSh = { html: shakerArt, cls: 'bh-shaker bh-gone glow', x: 0, y: 0, w: 70, h: 105, ar: 1.5, grab: [.5, .2] };
      oSh.down = () => { scrub = TT.Act.scrubber(); shaker.classList.add('tip'); };
      oSh.move = (p, d) => {
        if (st.step !== 'top' || !st.scoops.length) return;
        const r = build.getBoundingClientRect(), tp = buildTop();
        if (Math.abs(p.x - tp.x) > r.width * .9 || p.y > tp.y + r.height * .1 || p.y < tp.y - r.height * .9) return;
        const f0 = scrub.flips; scrub.feed(d.dx, d.dy);
        if (scrub.flips > f0) {
          for (let i = 0; i < 3 && st.spr.length < 24; i++) { const a = rnd(-2.6, -.5), rr = rnd(8, 32); st.spr.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr - 4, c: pick(SPR), r: rnd(0, 180) }); }
          snd.tick(); drawBuild(); TT.floaty(pbody, '✨', p.x + rnd(-10, 10), p.y + 30, 'pop', 500);
          if (st.spr.length >= 12 && !st.sprDone) { st.sprDone = true; ses.later(() => { if (cur === g) { pop(tp.x, tp.y, 8); setStep('top'); } }, 250); }
        }
      };
      oSh.up = () => { shaker.classList.remove('tip'); return false; };
      shaker = mkTool(oSh);
      oCh = { html: cherryArt, cls: 'bh-cherry bh-gone', x: 0, y: 0, w: 60, h: 68, ar: 1.12, grab: [.5, .67] };
      oCh.up = p => {
        if (st.step !== 'top' || !st.scoops.length) return false;
        if (TT.Act.over(p, build, 40)) { st.cherry = true; drawBuild(); snd.plop(); const t = buildTop(); pop(t.x, t.y, 10); face('happy', 800); setStep('give'); const h = TT.Act.svgToStage(ichar, 150, 62); TT.emote(pbody, '🍦❓', h.x, h.y, { think: true, ms: 2200 }); }
        return false;
      };
      cherry = mkTool(oCh);
      // scoop from a tub: drag a ball of ice cream onto the cone
      bsvg.addEventListener('pointerdown', e => {
        const tb = e.target.closest('.bh-tub'); if (!tb || g.over) return;
        if (!(st.step === 'scoop' || (st.step === 'top' && st.scoops.length < 3 && !st.cherry))) return;
        const f = +tb.dataset.f, r = pbody.getBoundingClientRect(), s = G.B * .13;
        const el = document.createElement('div'); el.className = 'bh-scoopg'; el.innerHTML = pic('-46 -46 92 70', scoopArt(FLAV[f]));
        Object.assign(el.style, { width: s + 'px', height: s * 70 / 92 + 'px', left: (e.clientX - r.left - s / 2) + 'px', top: (e.clientY - r.top - s * .38) + 'px' });
        pbody.appendChild(el); snd.dig();
        const m = tb.querySelector('.bh-mound'); m.classList.remove('dip'); void m.getBoundingClientRect(); m.classList.add('dip');
        beginDrag(el, e, { up: p => { el.remove(); if (TT.Act.over(p, build, 46) && st.scoops.length < 3) addScoop(f); else Sfx.whoosh(); return true; } });
      });
      // give it to her: hold it at her mouth and she licks it
      build.addEventListener('pointerdown', e => {
        if (g.over || st.step !== 'give') return;
        lickT = now() + 250;
        beginDrag(build, e, {
          move: p => {
            const m = mouth(), tp = buildTop(), br = build.getBoundingClientRect(), pr = pbody.getBoundingClientRect(), bt = br.top - pr.top;
            const at = Math.abs(tp.x - m.x) < Math.max(br.width * .7, G.B * .1) && m.y > Math.min(bt, tp.y) - G.B * .16 && m.y < tp.y + G.B * .28;
            build.classList.toggle('atmouth', at);
            if (at && now() > lickT) { lickT = now() + 480; lick(); if (st.step === 'gone') build.classList.remove('bh-held'); }
          },
          up: () => { build.classList.remove('atmouth'); return false; }, repeat: true,
        });
      });
      setStep('cone');
      ses.later(() => { if (cur === g) { const h = TT.Act.svgToStage(ichar, 150, 62); TT.emote(pbody, '🍦', h.x, h.y, { think: true, ms: 2400 }); } }, 400);
    };
    g.layout = () => {
      Object.assign(board.style, { left: G.bx + 'px', top: G.by + 'px', width: G.B + 'px', height: G.B + 'px' });
      const gr = grid(toolRegion(false), 5, 104);
      cones.forEach((c, i) => setTool(c, oCones[i], { x: gr[i].x + gr[i].s * .1, y: gr[i].y, s: gr[i].s * .8 }));
      setTool(shaker, oSh, { x: gr[3].x + gr[3].s * .17, y: gr[3].y, s: gr[3].s * .66 });
      setTool(cherry, oCh, { x: gr[4].x + gr[4].s * .1, y: gr[4].y + gr[4].s * .05, s: gr[4].s * .8 });
      placeBuild();
    };
    g.render = () => drawMe();
    g.hint = () => {
      const H = TT.Act.hint;
      if (st.step === 'cone') H(cones.find(c => !c.classList.contains('bh-gone')), stage, () => bp(HOLD.x, HOLD.y - 100));
      else if (st.step === 'scoop' || (st.step === 'top' && !st.scoops.length)) H(bsvg.querySelector(`.bh-tub[data-f="${Math.floor(Math.random() * 5)}"] .bh-mound`), stage, buildTop);
      else if (st.step === 'top' && st.spr.length < 12) H(shaker, stage, () => { const t = buildTop(); return { x: t.x, y: t.y - G.B * .1 }; });
      else if (st.step === 'top') H(cherry, stage, buildTop);
      else if (st.step === 'give') H(build, stage, () => { const m = mouth(); return { x: m.x, y: m.y + G.B * .06 }; });
    };
    g.after = () => { if (done.has('ice')) { flash(me, 'love', 1200); bubble(me, '😋'); } };
    return g;
  })();

  /* ================= 3. the sandcastle ================= */
  const spadeArt = full => pic('0 0 100 100', `<g transform="rotate(-18 50 50)"><rect x="44" y="4" width="12" height="56" rx="5" fill="#ffd24a" stroke="#d4a017" stroke-width="3"/><rect x="34" y="2" width="32" height="12" rx="6" fill="#ff8fc7" stroke="#d0569a" stroke-width="3"/>` +
    P('M30,58 L70,58 L66,88 Q50,100 34,88Z', '#7cc8ff', '#3a86d0', 'stroke-width="3"') + (full ? P('M28,60 Q34,40 50,42 Q66,40 72,60Z', SAND, SANDD, 'stroke-width="3"') + C(42, 50, 2.5, '#e3bb72') + C(58, 48, 2.5, '#e3bb72') : '') + `</g>`);
  function bucketArt(c) {
    let s = `<path d="M14,34 Q50,-14 86,34" fill="none" stroke="#d0569a" stroke-width="5"/>`;
    const h = c.bucket === 'flat' ? 6 : c.bucket === 'full' ? 26 - c.pats * 6 : [0, 8, 16, 26][c.fill];
    if (h > 0) s += c.bucket === 'flat' ? `<rect x="16" y="28" width="68" height="10" rx="4" fill="${SAND}" stroke="${SANDD}" stroke-width="3"/>`
      : P(`M16,36 Q22,${34 - h} 34,${36 - h * .8} Q42,${34 - h * 1.1} 50,${36 - h} Q60,${32 - h} 66,${36 - h * .7} Q78,${34 - h * .9} 84,36Z`, SAND, SANDD, 'stroke-width="3"');
    s += P('M12,34 L88,34 L78,106 L22,106Z', '#ff8fc7', '#d0569a', 'stroke-width="4"') + `<rect x="9" y="30" width="82" height="12" rx="6" fill="#ffb3d9" stroke="#d0569a" stroke-width="4"/>` + L('M20,62 L80,62 M24,86 L76,86', '#ffffff', 5, 'opacity=".55"');
    return pic('0 -10 100 120', s);
  }
  const waterBucketArt = pic('0 -10 100 120', `<path d="M14,34 Q50,-14 86,34" fill="none" stroke="#3a86d0" stroke-width="5"/>` + E(50, 36, 38, 9, '#5ab8f0', '#2a7fd0', 'stroke-width="3"') + P('M12,34 L88,34 L78,106 L22,106Z', '#7cc8ff', '#3a86d0', 'stroke-width="4"') + `<rect x="9" y="30" width="82" height="12" rx="6" fill="#a8dcff" stroke="#3a86d0" stroke-width="4"/>` + C(36, 70, 6, '#fff', '', 'opacity=".6"') + C(58, 84, 4, '#fff', '', 'opacity=".6"'));
  const DECO_T = [['shell', '#ff9fd0'], ['conch', '#ffd6a5'], ['star', '#ff9a5a'], ['flag', '#ff4fa3']];
  function newCastle() { return { towers: [], walls: new Set(), moat: Array(8).fill(0), water: Array(8).fill(0), decor: [], fill: 0, pats: 0, bucket: 'empty', loaded: false, downAt: -1, phase: 'towers', won: false, flips: 0 }; }
  function drawWorldCastle() { castleEl.innerHTML = castleArt(castle); castleEl.style.display = castle && castle.towers.length ? '' : 'none'; }
  GAMES.castle = (() => {
    const g = { id: 'castle' };
    let board, bsvg, layer, downG, trail, spade, oSp, bucket, oBu, wbucket, oWb, decos = [], oDe = [], me2, c, wall = null, patScrub = null;
    const PILE = { x: 170, y: 880 }, BHOME = { x: 840, y: 860 };
    const mouthB = () => ({ x: BHOME.x, y: BHOME.y - 80 });
    const sorted = () => c.towers.slice().sort((a, b) => a - b);
    const neededWalls = () => { const t = sorted(), o = []; for (let i = 0; i < t.length - 1; i++) o.push(t[i] + '-' + t[i + 1]); return o; };
    const canFill = () => (c.phase === 'towers' || c.phase === 'walls') && c.walls.size === 0 && c.towers.length < 5;
    const freeSlots = () => SLOT_X.map((x, i) => i).filter(i => !c.towers.includes(i) && i !== c.downAt);
    // only on real changes (a tower, a wall, a dug bit, a decoration): new pieces grow in, old ones stay as they were
    function redraw(quiet) {
      const had = new Set([...layer.querySelectorAll('[data-k]')].map(e => e.dataset.k));
      layer.innerHTML = castleArt(c) + sorted().map(i => `<g class="bh-twr" data-t="${i}"><rect x="${SLOT_X[i] - 60}" y="${BASE_Y - 150}" width="120" height="150" fill="transparent"/></g>`).join('');
      if (had.size) layer.querySelectorAll('[data-k]').forEach(e => { if (!had.has(e.dataset.k) && !(quiet && quiet.has(e.dataset.k))) e.classList.add('bh-grow'); });
      wEls = [...layer.querySelectorAll('.bh-w')]; wrEls = [...layer.querySelectorAll('.bh-wr')];
      plan();
      bsvg.querySelector('.bh-pile').classList.toggle('bh-pgone', !canFill());
    }
    let wEls = [], wrEls = [];
    // pouring: only the water's opacity changes, bit by bit
    function waterShow() {
      wEls.forEach(el => { const o = Math.min(1, c.water[+el.dataset.i]).toFixed(2); if (el._o !== o) { el._o = o; el.setAttribute('opacity', o); } });
      wrEls.forEach(el => { const o = c.water[+el.dataset.i] >= 1 ? '.8' : '0'; if (el._o !== o) { el._o = o; el.setAttribute('opacity', o); } });
    }
    /* Faded outlines of what comes next, drawn on the sand under the castle: towers on the free spots,
       the walls between towers, the moat still to dig. They fade in after half a second and fade out once built. */
    function plan() {
      const slots = bsvg.querySelector('.bh-slots'), want = [];
      if (c.phase === 'towers' || (c.phase === 'walls' && canFill())) freeSlots().forEach(i => want.push(['t' + i, towerArt(SLOT_X[i])]));
      if (c.phase === 'walls' && c.towers.length >= 3) neededWalls().filter(w => !c.walls.has(w)).forEach(w => { const [a, b] = w.split('-').map(Number); want.push(['w' + w, wallArt(a, b)]); });
      if (c.phase === 'moat') c.moat.forEach((m, i) => { if (!m) want.push(['m' + i, L(moatSeg(i), '#c99a5a', 64)]); });
      if (c.phase === 'water') c.moat.forEach((m, i) => want.push(['v' + i, L(moatSeg(i), '#5ab8f0', 44)]));
      const have = new Map([...slots.children].map(e => [e.dataset.k, e]));
      want.forEach(([key, m]) => {
        const e = have.get(key);
        if (e) { have.delete(key); if (e.classList.contains('bye')) { clearTimeout(e._t); e.classList.remove('bye'); } return; }
        const g2 = document.createElementNS(NS, 'g'); g2.setAttribute('class', 'bh-plan'); g2.dataset.k = key; g2.innerHTML = m; slots.appendChild(g2);
      });
      have.forEach(e => { if (e.classList.contains('bye')) return; e.classList.add('bye'); e._t = setTimeout(() => e.remove(), 400); });
      slots.classList.toggle('ready', c.bucket === 'flat');
    }
    function setBucket() {
      bucket.innerHTML = bucketArt(c);
      bucket.classList.toggle('bh-fixed', c.bucket !== 'flat');
      bucket.classList.toggle('glow', c.bucket === 'flat');
      bucket.classList.toggle('bh-gone', c.bucket === 'down' || !canFill());
    }
    function setSpade() { spade.innerHTML = spadeArt(c.loaded); spade.classList.toggle('bh-gone', !(canFill() || c.bucket === 'full' || c.phase === 'moat')); spade.classList.toggle('off', c.phase !== 'moat' && (c.bucket === 'flat' || c.bucket === 'down')); }
    function setPhase(p) {
      c.phase = p; redraw(); setBucket(); setSpade();
      wbucket.classList.toggle('bh-gone', p !== 'water');
      decos.forEach(d => d.classList.toggle('bh-gone', p !== 'decor'));
      lastAct = now() - 3000;
    }
    function bump(el) { const i = el.querySelector('svg'); if (!i) return; i.classList.remove('wob'); void i.getBoundingClientRect(); i.classList.add('wob'); }
    function sand(p, n = 5) { for (let i = 0; i < n; i++) TT.floaty(pbody, '•', p.x + rnd(-14, 14), p.y + rnd(-10, 6), 'crumb', 600); }
    function flipAt(s) {
      c.bucket = 'down'; c.downAt = s; snd.whoosh(); setBucket(); redraw();
      const x = SLOT_X[s];
      downG.innerHTML = `<g class="bh-under" opacity="0">${towerArt(x)}</g><g class="bh-flip" style="transform-origin:${x}px ${BASE_Y - 75}px"><g class="bh-lift"><path d="M${x - 66},${BASE_Y} L${x + 66},${BASE_Y} L${x + 54},${BASE_Y - 150} L${x - 54},${BASE_Y - 150}Z" fill="#ff8fc7" stroke="#d0569a" stroke-width="6"/><rect x="${x - 72}" y="${BASE_Y - 14}" width="144" height="16" rx="8" fill="#ffb3d9" stroke="#d0569a" stroke-width="5"/>${L(`M${x - 50},${BASE_Y - 100} L${x + 50},${BASE_Y - 100} M${x - 46},${BASE_Y - 60} L${x + 46},${BASE_Y - 60}`, '#fff', 7, 'opacity=".55"')}<rect x="${x - 80}" y="${BASE_Y - 170}" width="160" height="190" fill="transparent"/></g></g>`;
      ses.later(() => { snd.pat(); const p = bp(x, BASE_Y); sand(p, 8); miniFace(me2, 'surprised', 600); }, 420);
    }
    // drag the upside-down bucket up off the sand: a tower!
    function liftDrag(e) {
      e.preventDefault(); TT.Act.unhint(); lastAct = now();
      const r = pbody.getBoundingClientRect(), y0 = e.clientY, id = e.pointerId, lg = downG.querySelector('.bh-lift'), under = downG.querySelector('.bh-under');
      let up = 0;
      // the tower shows under the bucket as it comes up
      const mv = ev => { if (ev.pointerId !== id) return; up = Math.max(0, y0 - ev.clientY); lg.style.transform = `translateY(${(-up * 1000 / G.B).toFixed(0)}px)`; if (under) under.setAttribute('opacity', Math.min(1, up / (G.B * .1)).toFixed(2)); lastAct = now(); void r; };
      const end = ev => {
        if (ev.pointerId !== id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end);
        if (up > G.B * .1) {
          const s = c.downAt; c.towers.push(s); c.downAt = -1; c.bucket = 'empty'; c.fill = 0; c.pats = 0;
          // the bucket floats up and fades away, leaving the tower
          if (under) under.remove();
          lg.style.transition = 'transform .35s ease-out, opacity .35s ease-out'; lg.style.opacity = '0'; lg.style.transform = `translateY(${(-up * 1000 / G.B - 120).toFixed(0)}px)`;
          const dg = downG.firstElementChild; setTimeout(() => { if (dg && dg.parentNode === downG && c.downAt < 0) dg.remove(); }, 380);
          snd.whoosh(); Sfx.sparkle(); const p = bp(SLOT_X[s], BASE_Y - 80); pop(p.x, p.y, 14);
          miniFace(me2, 'happy', 1200); miniHop(me2); miniSay(me2, c.towers.length >= 3 ? '🤩' : '😍');
          bucket.reset(); if (c.towers.length >= 3 && c.phase === 'towers') c.phase = 'walls';
          redraw(new Set(['t' + s])); setBucket(); setSpade();
          lastAct = now() - 2500;
        } else { lg.style.transition = 'transform .25s'; lg.style.transform = ''; if (under) under.setAttribute('opacity', '0'); setTimeout(() => { lg.style.transition = ''; }, 260); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
    }
    // walls: drag from one tower to the next
    function wallDrag(e, from) {
      e.preventDefault(); TT.Act.unhint(); lastAct = now();
      const id = e.pointerId; wall = { at: from };
      const r = pbody.getBoundingClientRect();
      const mv = ev => {
        if (ev.pointerId !== id) return; lastAct = now();
        const b = pb({ x: ev.clientX - r.left, y: ev.clientY - r.top });
        trail.setAttribute('d', `M${SLOT_X[wall.at]},${BASE_Y - 50} L${b.x.toFixed(0)},${b.y.toFixed(0)}`); trail.style.opacity = '';
        const t = sorted(), k2 = t.indexOf(wall.at);
        [t[k2 - 1], t[k2 + 1]].forEach(n => {
          if (n == null || Math.abs(b.x - SLOT_X[n]) > 70 || Math.abs(b.y - (BASE_Y - 60)) > 140) return;
          const key = Math.min(n, wall.at) + '-' + Math.max(n, wall.at);
          if (!c.walls.has(key)) { c.walls.add(key); snd.pat(); const p = bp((SLOT_X[n] + SLOT_X[wall.at]) / 2, BASE_Y - 40); sand(p, 8); pop(p.x, p.y, 6); miniFace(me2, 'happy', 700); redraw(); setBucket(); setSpade(); }
          wall.at = n;
        });
        if (neededWalls().every(w => c.walls.has(w))) { endW(ev); }
      };
      const endW = ev => {
        if (ev.pointerId !== id) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', endW); window.removeEventListener('pointercancel', endW);
        trail.style.opacity = '0'; wall = null;
        if (c.phase === 'walls' && c.walls.size && neededWalls().every(w => c.walls.has(w))) { miniSay(me2, '🏰'); Sfx.sparkle(); setPhase('moat'); spade.classList.add('glow'); }
      };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', endW); window.addEventListener('pointercancel', endW);
    }
    function maybeWin() {
      const has = k => c.decor.some(d => d.k === k);
      if (c.won || !has('flag') || !(has('shell') || has('conch')) || !has('star')) return;
      c.won = true; c.phase = 'won';
      ses.later(() => {
        miniFace(me2, 'love', 2000); miniHop(me2); miniSay(me2, '🥳'); drawWorldCastle();
        markDone('castle'); gameWon(g, 2300);
      }, 500);
    }
    g.open = () => {
      if (!castle) castle = newCastle();
      c = castle;
      pbody.innerHTML = `<div class="bh-board"><svg class="bh-bsvg" viewBox="0 0 1000 1000" preserveAspectRatio="none">` +
        `<rect width="1000" height="200" fill="#bfe6ff"/><rect y="120" width="1000" height="90" fill="#5ab8f0"/><path d="M0,200 Q120,180 250,205 T500,200 T750,205 T1000,198 L1000,1000 L0,1000Z" fill="#fbe0a6"/>` +
        `<rect y="200" width="1000" height="800" fill="url(#bhDots)" opacity=".9"/><path class="bh-sfoam" d="M0,205 Q60,186 125,205 T250,205 T375,205 T500,205 T625,205 T750,205 T875,205 T1000,205" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>` +
        `<g class="bh-slots"></g><g class="bh-pile">${P(`M${PILE.x - 150},${PILE.y + 70} Q${PILE.x - 110},${PILE.y - 70} ${PILE.x},${PILE.y - 80} Q${PILE.x + 110},${PILE.y - 70} ${PILE.x + 150},${PILE.y + 70}Z`, '#f2cc88', SANDD, 'stroke-width="5"')}${C(PILE.x - 40, PILE.y - 20, 5, '#e3bb72')}${C(PILE.x + 30, PILE.y, 5, '#e3bb72')}${C(PILE.x, PILE.y - 50, 4, '#fff6d8')}</g>` +
        `<g class="bh-layer"></g><g class="bh-down"></g><path class="bh-trail" d="" fill="none" stroke="${SAND}" stroke-width="40" stroke-linecap="round" opacity=".8" style="opacity:0"/>` +
        `</svg></div>`;
      board = pbody.querySelector('.bh-board'); bsvg = board.querySelector('svg'); layer = bsvg.querySelector('.bh-layer'); downG = bsvg.querySelector('.bh-down'); trail = bsvg.querySelector('.bh-trail');
      me2 = mini();
      // the spade digs, fills, pats and makes the moat
      oSp = { html: spadeArt(false), cls: 'bh-spade', x: 0, y: 0, w: 90, h: 90, grab: [.42, .8] };
      oSp.down = () => { patScrub = TT.Act.scrubber(); };
      oSp.move = (p, d) => {
        const b = pb(p);
        if (canFill() && (c.bucket === 'empty' || c.bucket === 'filling')) {
          if (!c.loaded && dist(b, PILE) < 160) { c.loaded = true; setSpade(); snd.dig(); sand(p, 7); const pl = bsvg.querySelector('.bh-pile'); pl.classList.remove('wob'); void pl.getBoundingClientRect(); pl.classList.add('wob'); }
          else if (c.loaded && dist(b, mouthB()) < 130) {
            c.loaded = false; c.fill++; c.bucket = c.fill >= 3 ? 'full' : 'filling'; setSpade(); setBucket(); snd.pour(); sand(bp(BHOME.x, BHOME.y - 90), 6); bump(bucket);
            if (c.bucket === 'full') { miniSay(me2, '👏'); patScrub = TT.Act.scrubber(); }
            lastAct = now() - 2500;
          }
        } else if (c.bucket === 'full' && dist(b, mouthB()) < 140) {
          // pat it flat: the back of the spade, back and forth
          const f0 = patScrub.flips; patScrub.feed(d.dx, d.dy);
          if (patScrub.flips > f0) {
            c.pats++; snd.pat(); bump(bucket); sand(bp(BHOME.x, BHOME.y - 90), 3); setBucket();
            if (c.pats >= 3) { c.bucket = 'flat'; setBucket(); setSpade(); redraw(); Sfx.sparkle(); const q = bp(BHOME.x, BHOME.y - 80); pop(q.x, q.y, 8); lastAct = now() - 3000; }
          }
        } else if (c.phase === 'moat') {
          for (let i = 0; i < 8; i++) {
            const [x, y] = moatAt((i + .5) / 8);
            if (!c.moat[i] && Math.hypot(b.x - x, b.y - y) < 80) {
              c.moat[i] = 1; redraw(); snd.dig(); sand(p, 6);
              if (c.moat.every(m => m)) { miniSay(me2, '💧❓', true); spade.classList.remove('glow'); setPhase('water'); }
            }
          }
        }
      };
      oSp.up = () => false;
      spade = mkTool(oSp);
      oBu = { html: bucketArt(c), cls: 'bh-bucket bh-fixed', x: 0, y: 0, w: 90, h: 108, ar: 1.2, grab: [.5, .5] };
      oBu.up = p => {
        if (c.bucket !== 'flat') return false;
        const b = pb(p), s = freeSlots().reduce((best, i) => (Math.hypot(b.x - SLOT_X[i], b.y - (BASE_Y - 70)) < (best == null ? 200 : Math.hypot(b.x - SLOT_X[best], b.y - (BASE_Y - 70))) ? i : best), null);
        if (s != null) flipAt(s);
        return false;
      };
      bucket = mkTool(oBu);
      oWb = { html: waterBucketArt, cls: 'bh-wbucket bh-gone glow', x: 0, y: 0, w: 90, h: 108, ar: 1.2, grab: [.5, .4] };
      let pourT = 0;
      oWb.move = p => {
        if (c.phase !== 'water') return;
        const b = pb(p); let hit = false;
        for (let i = 0; i < 8; i++) {
          const [x, y] = moatAt((i + .5) / 8);
          if (Math.hypot(b.x - x, b.y - (y - 90)) < 110) { hit = true; c.water[i] = Math.min(1.2, c.water[i] + .14); if (i > 0) c.water[i - 1] = Math.min(1.2, c.water[i - 1] + .05); if (i < 7) c.water[i + 1] = Math.min(1.2, c.water[i + 1] + .05); }
        }
        wbucket.classList.toggle('tilt', hit);
        if (hit) {
          waterShow(); if (now() - pourT > 300) { pourT = now(); snd.pour(); }
          if (Math.random() < .35) TT.floaty(pbody, '💧', p.x + rnd(-14, 14), p.y + 30, 'rain', 700);
          if (c.water.every(w => w >= 1)) { wbucket.classList.remove('tilt'); Sfx.sparkle(); miniFace(me2, 'happy', 1000); miniSay(me2, '🐚⭐', true, 2000); setPhase('decor'); }
        }
      };
      oWb.up = () => { wbucket.classList.remove('tilt'); return false; };
      wbucket = mkTool(oWb);
      decos = []; oDe = [];
      DECO_T.forEach(([kd, col]) => {
        const o = { html: pic('-50 -64 100 112', DECOR[kd](col)), cls: 'bh-deco bh-gone' + (kd === 'flag' ? '' : ' glow'), x: 0, y: 0, w: 70, h: 70, ar: 1.1, grab: [.5, kd === 'flag' ? .9 : .55] };
        o.up = p => {
          if (c.phase !== 'decor' && c.phase !== 'won') return false;
          const b = pb(p);
          if (b.x < 70 || b.x > 930 || b.y < 260 || b.y > 860 || c.decor.length >= 26) return false;
          let d;
          if (kd === 'flag') { const t = sorted().reduce((bb, i) => (bb == null || Math.abs(SLOT_X[i] - b.x) < Math.abs(SLOT_X[bb] - b.x) ? i : bb), null); d = { k: kd, c: col, x: SLOT_X[t] - 2, y: BASE_Y - 150 - 38, s: 1.2 }; c.decor = c.decor.filter(q => !(q.k === 'flag' && q.x === d.x)); }
          else d = { k: kd, c: col, x: b.x, y: b.y, s: .9 };
          c.decor.push(d); redraw(); snd.plop(); pop(p.x, p.y, 6); miniFace(me2, 'happy', 700);
          if (kd !== 'flag') { decos.forEach(x => x.classList.remove('glow')); decos[3].classList.add('glow'); }
          maybeWin(); lastAct = now() - 2500;
          return false;
        };
        decos.push(mkTool(o)); oDe.push(o);
      });
      // board touches: lift the bucket, draw walls
      bsvg.addEventListener('pointerdown', e => {
        if (g.over) return;
        const r = pbody.getBoundingClientRect(), b = pb({ x: e.clientX - r.left, y: e.clientY - r.top });
        if (c.bucket === 'down' && c.downAt >= 0 && Math.abs(b.x - SLOT_X[c.downAt]) < 100 && b.y > BASE_Y - 200 && b.y < BASE_Y + 40) { liftDrag(e); return; }
        if (c.phase === 'walls' && c.towers.length >= 2) {
          const t = sorted().find(i => Math.abs(b.x - SLOT_X[i]) < 75 && b.y > BASE_Y - 190 && b.y < BASE_Y + 40);
          if (t != null) wallDrag(e, t);
        }
      });
      setPhase(c.phase === 'won' ? 'decor' : c.phase); if (c.won) c.phase = 'won';
      if (c.bucket === 'down' && c.downAt >= 0) { const s = c.downAt; c.bucket = 'flat'; flipAt(s); }
      ses.later(() => { if (cur === g) miniSay(me2, '🏰', true, 2400); }, 400);
    };
    g.layout = () => {
      Object.assign(board.style, { left: G.bx + 'px', top: G.by + 'px', width: G.B + 'px', height: G.B + 'px' });
      placeMini(me2);
      const reg = toolRegion(true), gr = grid(reg, 6, 100);
      setTool(spade, oSp, gr[0]); setTool(wbucket, oWb, { x: gr[1].x + gr[1].s * .1, y: gr[1].y, s: gr[1].s * .8 });
      decos.forEach((d, i) => setTool(d, oDe[i], { x: gr[i + 2].x + gr[i + 2].s * .1, y: gr[i + 2].y, s: gr[i + 2].s * .8 }));
      const bw = G.B * .17, h = bp(BHOME.x, BHOME.y);
      setTool(bucket, oBu, { x: h.x - bw / 2, y: h.y - bw * .6, s: bw });
    };
    g.render = () => drawMini(me2);
    g.hint = () => {
      const H = TT.Act.hint;
      if (c.bucket === 'down') { const lg = downG.querySelector('.bh-lift'); H(lg, stage, () => { const p = bp(SLOT_X[c.downAt], BASE_Y - 75); return { x: p.x, y: p.y - G.B * .22 }; }); return; }
      if (c.bucket === 'flat') { const s = freeSlots()[Math.floor(freeSlots().length / 2)]; H(bucket, stage, () => bp(SLOT_X[s], BASE_Y - 60)); return; }
      if (c.bucket === 'full') { spade.classList.add('glow'); H(spade, stage, () => { const m = bp(mouthB().x - 60, mouthB().y - 20); return m; }); return; }
      if (c.phase === 'towers' || (c.phase === 'walls' && canFill() && c.towers.length < 3)) { H(spade, stage, () => (c.loaded ? bp(mouthB().x, mouthB().y) : bp(PILE.x, PILE.y - 40))); return; }
      if (c.phase === 'walls') { const t = sorted(), need = neededWalls().find(w => !c.walls.has(w)); if (need) { const [a, b2] = need.split('-').map(Number); const el = layer.querySelector(`.bh-twr[data-t="${a}"]`); H(el || layer, stage, () => bp(SLOT_X[b2], BASE_Y - 60)); } void t; return; }
      if (c.phase === 'moat') { const i = c.moat.findIndex(m => !m); if (i >= 0) { const [x, y] = moatAt((i + .5) / 8); H(spade, stage, () => bp(x, y)); } return; }
      if (c.phase === 'water') { const i = c.water.findIndex(w => w < 1); if (i >= 0) { const [x, y] = moatAt((i + .5) / 8); H(wbucket, stage, () => bp(x, y - 90)); } return; }
      if (c.phase === 'decor') {
        const has = k => c.decor.some(d => d.k === k);
        const want = !has('shell') && !has('conch') ? 0 : !has('star') ? 2 : 3;
        const t = sorted()[Math.floor(c.towers.length / 2)];
        H(decos[want], stage, () => bp(want === 3 ? SLOT_X[t] : SLOT_X[t] + 40, want === 3 ? BASE_Y - 170 : BASE_Y - 30));
      }
    };
    g.after = () => { drawWorldCastle(); if (done.has('castle')) { flash(me, 'happy', 1400); bubble(me, '🏰💖'); if (c.won && !c.lgSaid) { c.lgSaid = true; ses.later(() => guardSay('🏰👏', 'cheer', 1600), 900); } } };
    return g;
  })();

  /* ================= 5. shell hunt on the wet sand ================= */
  const SHELLS = [['shell', '#ff9fd0'], ['conch', '#ffd6a5'], ['star', '#ff9a5a'], ['shell', '#c9a7ff'], ['star', '#ff8fc7'], ['conch', '#fff3d1'], ['shell', '#ffe066'], ['pebble', '#b8c8e8']];
  GAMES.shells = (() => {
    const g = { id: 'shells' };
    let board, wv, sbucket, me2, items = [], wt = 0, reach = 700, front = 0, outPh = false, need = 8;
    const shellEl = (b) => {
      const [kd, col] = pick(SHELLS.slice(0, 7)), d = document.createElement('div');
      d.className = 'bh-shell'; d.innerHTML = `<div class="bh-in">${pic('-50 -64 100 112', DECOR[kd](col))}</div>`;
      d._b = b; d._k = kd; d._c = col; d.classList.add('hidden'); pbody.appendChild(d); placeShell(d);
      d.addEventListener('pointerdown', e => {
        if (g.over || d.classList.contains('hidden') || d._got) return;
        // a tap picks it up: it hops into the bucket by itself (no carrying needed)
        e.preventDefault(); Sfx.init(); TT.Act.unhint();
        {
          {
            d._got = true; const br = sbucket.getBoundingClientRect(), pr = pbody.getBoundingClientRect();
            d.style.transition = 'transform .35s ease-in, opacity .35s'; const cx = parseFloat(d.style.left) + d.offsetWidth / 2, cy = parseFloat(d.style.top) + d.offsetHeight / 2;
            d.style.transform = `translate3d(${br.left - pr.left + br.width / 2 - cx}px,${br.top - pr.top + br.height * .3 - cy}px,0) scale(.5)`; d.style.opacity = '0';
            setTimeout(() => d.remove(), 380); items = items.filter(x => x !== d);
            collect(d._k, d._c);
          }
        }
      });
      return d;
    };
    function placeShell(d) { const s = G.B * .11, p = bp(d._b.x, d._b.y); Object.assign(d.style, { width: s + 'px', height: s * 1.12 + 'px', left: (p.x - s / 2) + 'px', top: (p.y - s * .56) + 'px' }); }
    function collect(kd, col) {
      shellsGot++; snd.plop(); Sfx.tone(900 + shellsGot * 80, .14, 'sine', .07, .1);
      const inner = sbucket.querySelector('.bh-sin'); inner.insertAdjacentHTML('beforeend', `<i style="left:${(10 + Math.random() * 60).toFixed(0)}%;bottom:${(40 + Math.min(40, shellsGot * 5)).toFixed(0)}%">${pic('-50 -64 100 112', DECOR[kd](col))}</i>`);
      const bi = sbucket.querySelector('.bh-bin'); bi.classList.remove('wob'); void bi.offsetWidth; bi.classList.add('wob');
      sbucket.querySelectorAll('.bh-dots b').forEach((b, i) => b.classList.toggle('on', i < shellsGot));
      miniFace(me2, 'happy', 700);
      if (shellsGot === 3) miniSay(me2, '😍');
      if (shellsGot >= need && !g.over) { miniFace(me2, 'love', 2000); miniHop(me2); miniSay(me2, '🐚💖'); markDone('shells'); gameWon(g, 2100); }
      lastAct = now() - 2500;
    }
    function spawn(n) {
      for (let i = 0; i < n && items.length < 6; i++) {
        let b, tries = 0;
        do { b = { x: rnd(90, 910), y: rnd(430, Math.max(470, reach - 40)) }; tries++; } while (tries < 12 && items.some(o => Math.hypot(o._b.x - b.x, o._b.y - b.y) < 140));
        items.push(shellEl(b));
      }
    }
    g.open = () => {
      need = shellsGot + 8; items = []; wt = 0; front = 0; outPh = false;
      pbody.innerHTML = `<div class="bh-board bh-shore"><svg class="bh-bsvg" viewBox="0 0 1000 1000" preserveAspectRatio="none"><defs><linearGradient id="bhShG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9ad6c"/><stop offset="1" stop-color="#f6d796"/></linearGradient></defs>` +
        `<rect width="1000" height="1000" fill="url(#bhShG)"/><rect width="1000" height="330" fill="#3fa7e6"/><rect width="1000" height="120" fill="#7fd6f6"/>` + [0, 1, 2, 3].map(i => L(`M${i * 260 + 40},${170 + i % 2 * 70} l90,0`, '#fff', 8, 'opacity=".6"')).join('') +
        `<rect y="330" width="1000" height="670" fill="url(#bhDots)" opacity=".6"/></svg>` +
        `<div class="bh-swave"><svg viewBox="0 0 1000 400" preserveAspectRatio="none"><path d="M0,0 L1000,0 L1000,330 Q950,380 875,350 T750,350 T625,350 T500,350 T375,350 T250,350 T125,350 T0,350Z" fill="#5ab8f0" opacity=".7"/><path d="M0,350 Q60,390 125,350 T250,350 T375,350 T500,350 T625,350 T750,350 T875,350 T1000,330" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round"/></svg></div></div>` +
        `<div class="bh-sbucket"><div class="bh-bin"><div class="bh-sin"></div>${bucketArt({ bucket: 'empty', fill: 0, pats: 0 })}</div><div class="bh-dots">${'<b></b>'.repeat(8)}</div></div>`;
      board = pbody.querySelector('.bh-board'); wv = board.querySelector('.bh-swave'); sbucket = pbody.querySelector('.bh-sbucket');
      sbucket.querySelectorAll('.bh-dots b').forEach((b, i) => b.classList.toggle('on', i < shellsGot - (need - 8)));
      me2 = mini();
      reach = 760; spawn(3); items.forEach(d => d.classList.remove('hidden'));
      ses.later(() => { if (cur === g) miniSay(me2, '🐚❓', true, 2400); }, 400);
    };
    g.tick = (dt) => {
      wt += dt; const T = 6.2, u = (wt % T) / T;
      let f;
      if (u < .3) f = EZ.out(u / .3); else if (u < .4) f = 1; else if (u < .8) { f = 1 - EZ.io((u - .4) / .4); if (!outPh) { outPh = true; spawn(2 + (Math.random() < .5 ? 1 : 0)); } } else { f = 0; if (outPh) { outPh = false; reach = rnd(620, 820); } }
      if (u < .02 && wt > T) snd.wave();
      front = 330 + (reach - 330) * f;
      wv.style.transform = `translate3d(0,${((front - 350) * G.B / 1000).toFixed(1)}px,0)`;
      items.forEach(d => { const cov = d._b.y < front - 10; if (d.classList.contains('hidden') && !cov && u > .4) { d.classList.remove('hidden'); sandPop(d); } d.classList.toggle('wet', cov && !d.classList.contains('hidden') && !d.classList.contains('bh-held')); });
    };
    function sandPop(d) { const p = bp(d._b.x, d._b.y); TT.floaty(pbody, '•', p.x - 8, p.y + 4, 'crumb', 500); TT.floaty(pbody, '•', p.x + 8, p.y + 4, 'crumb', 500); }
    g.layout = () => {
      Object.assign(board.style, { left: G.bx + 'px', top: G.by + 'px', width: G.B + 'px', height: G.B + 'px' });
      wv.style.height = (G.B * .4) + 'px';
      placeMini(me2);
      const reg = toolRegion(true), s = Math.min(reg.w, reg.h, 170) * .9;
      Object.assign(sbucket.style, { left: (reg.x + reg.w / 2 - s / 2) + 'px', top: (reg.y + reg.h / 2 - s / 2) + 'px', width: s + 'px', height: s + 'px' });
      items.forEach(placeShell);
    };
    g.render = () => drawMini(me2);
    g.hint = () => { const d = items.find(x => !x.classList.contains('hidden') && !x._got); if (d) TT.Act.hint(d, stage, null); };
    g.after = () => { if (done.has('shells')) { flash(me, 'happy', 1200); bubble(me, '🐚'); } };
    return g;
  })();

  /* ================= 4b. snorkelling for treasure ================= */
  const TREAS = {
    fish: `<g>${P('M-30,0 Q-10,-24 20,-10 L36,-22 L34,0 L36,22 L20,10 Q-10,24 -30,0Z', '#ff9a3c', '#d96a1a', 'stroke-width="3"')}${L('M-6,-14 Q0,0 -6,14 M6,-12 Q12,0 6,12', '#fff', 4)}${C(-18, -4, 4, '#2b2330')}</g>`,
    star: `<g transform="rotate(-10)">${DECOR.star('#ff8fc7')}</g>`,
    shell: `<g transform="scale(1.1)">${DECOR.shell('#ffd6a5')}</g>`,
    pearl: `<g>${C(0, 0, 18, '#ffffff', '#c9c3e6', 'stroke-width="3"')}${E(-6, -6, 6, 4, '#fff', '')}${C(5, 6, 4, '#e8e4ff')}</g>`,
    conch: `<g transform="scale(1.1)">${DECOR.conch('#c9a7ff')}</g>`,
  };
  GAMES.dive = (() => {
    const g = { id: 'dive' };
    const SPOTS = [
      { k: 'fish', hide: 'weed', fx: .17, fy: .8 }, { k: 'star', hide: 'rock', fx: .42, fy: .86 }, { k: 'shell', hide: 'mound', fx: .64, fy: .9 },
      { k: 'pearl', hide: 'clam', fx: .86, fy: .84 }, { k: 'conch', hide: 'coral', fx: .3, fy: .62 },
    ];
    let scene, diver, dsvg, bar, pos, tgt, face = 1, held = null, ph = 0, bubT = 0, expr = null, exprT = 0, W = 0, H = 0, R = 50, dw = 160;
    const hideArt = {
      weed: () => `<g class="h-a">${L('M-20,40 Q-34,0 -16,-30 T-22,-90', '#3fbf8a', 16)}${L('M4,40 Q16,0 2,-34 T10,-100', '#5cc46c', 16)}${L('M24,40 Q36,6 22,-20 T30,-70', '#2fa877', 14)}</g>`,
      rock: () => `<g class="h-a">${P('M-60,30 Q-64,-20 -20,-34 Q30,-44 56,-10 Q70,20 60,30Z', '#a8a0c8', '#7c74a0', 'stroke-width="5"')}${E(-20, -16, 14, 6, '#fff', '', 'opacity=".35"')}</g>`,
      mound: () => `<g class="h-a">${P('M-64,30 Q-40,-24 0,-28 Q40,-24 64,30Z', '#f2cc88', '#c99a52', 'stroke-width="5"')}${C(-16, 0, 4, '#e3bb72')}${C(20, 10, 4, '#fff6d8')}</g>`,
      clam: () => `<g>${P('M-48,20 Q0,44 48,20 L44,10 L-44,10Z', '#c9a7ff', '#8b5cf6', 'stroke-width="5"')}<g class="h-a">${P('M-48,12 Q-40,-36 0,-40 Q40,-36 48,12Z', '#d9c2ff', '#8b5cf6', 'stroke-width="5"')}${L('M0,8 L0,-36 M-24,8 L-18,-30 M24,8 L18,-30', '#8b5cf6', 3)}</g></g>`,
      coral: () => `<g class="h-a">${L('M0,40 L0,-20 M0,0 Q-30,-10 -34,-50 M0,-10 Q26,-20 30,-60 M-20,-20 Q-40,-30 -50,-20 M18,-30 Q34,-40 48,-34', '#ff7f9f', 16)}${C(-34, -52, 9, '#ff9fb8')}${C(30, -62, 9, '#ff9fb8')}</g>`,
    };
    const drawDiver = () => {
      if (!diver) return;
      const st = myLook();
      dsvg.innerHTML = `<g class="bh-rig noarms">${TT.renderRig(st, { expr }, 'bhdv')}</g>` + armsArt(st.skin).replace(/rotate\(12\)/g, 'rotate(172)');
      diver._rig = dsvg.querySelector('.bh-rig');
    };
    function dface(e, ms) { expr = e; drawDiver(); clearTimeout(exprT); if (ms) exprT = ses.later(() => { expr = null; drawDiver(); }, ms); }
    const spotPx = s => ({ x: s.fx * W, y: s.fy * H });
    function build() {
      W = pbody.clientWidth; H = pbody.clientHeight; const m = Math.min(W, H);
      R = clamp(m * .09, 36, 80); dw = clamp(m * .3, 120, 230);
      let s = `<svg class="bh-dbg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="bhDv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ec4f2"/><stop offset=".6" stop-color="#2a8fd8"/><stop offset="1" stop-color="#1c62b4"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#bhDv)"/>`;
      for (let i = 0; i < 5; i++) s += `<path d="M${W * (.08 + i * .22)},0 L${W * (.16 + i * .22)},0 L${W * (.04 + i * .22)},${H * .8} L${W * (-.04 + i * .22)},${H * .8}Z" fill="#fff" opacity=".06"/>`;
      s += `<path d="M0,${H * .86} Q${W * .2},${H * .8} ${W * .4},${H * .86} T${W * .8},${H * .86} T${W},${H * .84} L${W},${H} L0,${H}Z" fill="#f2cc88" stroke="#c99a52" stroke-width="4"/>`;
      s += `<g opacity=".7">${L(`M${W * .05},${H} Q${W * .02},${H * .8} ${W * .06},${H * .7}`, '#2fa877', 14)}${L(`M${W * .95},${H} Q${W * .98},${H * .75} ${W * .93},${H * .66}`, '#3fbf8a', 14)}${L(`M${W * .55},${H} Q${W * .52},${H * .86} ${W * .56},${H * .8}`, '#5cc46c', 10)}</g>`;
      s += `</svg>`;
      s += SPOTS.map((sp, i) => { const p = spotPx(sp), k2 = R / 50; return `<div class="bh-hide ${sp.hide}${sp.got ? ' open' : ''}" data-i="${i}" style="left:${p.x}px;top:${p.y}px"><svg viewBox="-80 -120 160 180" style="width:${160 * k2}px;height:${180 * k2}px;margin:${-120 * k2}px 0 0 ${-80 * k2}px"><g class="h-t" opacity="${sp.got ? 0 : 1}">${TREAS[sp.k]}</g>${hideArt[sp.hide]()}</svg></div>`; }).join('');
      s += `<div class="bh-fish f1"><svg viewBox="-40 -26 80 52">${TREAS.fish}</svg></div><div class="bh-fish f2"><svg viewBox="-40 -26 80 52">${TREAS.fish.replace(/#ff9a3c/g, '#ffd24a').replace(/#d96a1a/g, '#d4a017')}</svg></div>`;
      s += `<div class="bh-dbar">${SPOTS.map(sp => `<i class="${sp.got ? 'got' : ''}"><svg viewBox="-50 -50 100 100">${TREAS[sp.k]}</svg></i>`).join('')}</div>`;
      s += `<div class="bh-diver"><div class="bh-in"><svg viewBox="-60 -20 420 640"></svg></div></div>`;
      scene.innerHTML = s;
      diver = scene.querySelector('.bh-diver'); dsvg = diver.querySelector('svg'); bar = scene.querySelector('.bh-dbar');
      diver.style.width = dw * 420 / 640 + 'px'; diver.style.height = dw + 'px';
      drawDiver();
      if (!pos) { pos = { x: W * .5, y: H * .3 }; tgt = null; }
      pos.x = clamp(pos.x, 30, W - 30); pos.y = clamp(pos.y, H * .15, H * .9);
    }
    function reveal(sp, i) {
      sp.got = true; divesFound++; lgStars++;
      const el = scene.querySelector(`.bh-hide[data-i="${i}"]`); el.classList.add('open');
      const t = el.querySelector('.h-t'), slot = bar.children[i];
      Sfx.tone(1046, .18, 'sine', .08); Sfx.tone(1568, .25, 'sine', .07, .12);
      dface('happy', 1000); const p = spotPx(sp); pop(p.x, p.y - R, 10);
      ses.later(() => {
        if (cur !== g) return;
        const sr = slot.getBoundingClientRect(), er = el.getBoundingClientRect();
        const fly = document.createElement('div'); fly.className = 'bh-tfly'; fly.innerHTML = `<svg viewBox="-50 -50 100 100">${TREAS[sp.k]}</svg>`;
        const pr = pbody.getBoundingClientRect(), s0 = R * 1.4;
        Object.assign(fly.style, { left: (er.left - pr.left + er.width / 2 - s0 / 2) + 'px', top: (er.top - pr.top - s0 * .6) + 'px', width: s0 + 'px', height: s0 + 'px' });
        scene.appendChild(fly); t.setAttribute('opacity', '0');
        const dx = sr.left + sr.width / 2 - (er.left + er.width / 2), dy = sr.top + sr.height / 2 - (er.top - s0 * .1);
        fly.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx}px,${dy}px) scale(.6)` }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { fly.remove(); slot.classList.add('got'); Sfx.pop(); };
      }, 650);
      if (SPOTS.every(s => s.got)) ses.later(() => { if (cur !== g) return; dface('love', 2000); TT.emote(scene, '🤩', pos.x, pos.y - dw * .5, { ms: 1800 }); seaPlayed('dive'); gameWon(g, 1900); }, 1500);
      lastAct = now() - 2500;
    }
    g.open = () => {
      if (SPOTS.every(s => s.got)) SPOTS.forEach(s => { s.got = false; });
      pos = null; expr = null;
      pbody.innerHTML = `<div class="bh-dscene"></div>`; scene = pbody.querySelector('.bh-dscene');
      build();
      scene.addEventListener('pointerdown', e => { if (g.over) return; e.preventDefault(); TT.Act.unhint(); lastAct = now(); held = e.pointerId; const r = scene.getBoundingClientRect(); tgt = { x: e.clientX - r.left, y: e.clientY - r.top - TT.lift(e) }; try { scene.setPointerCapture(held); } catch (_) { } });
      scene.addEventListener('pointermove', e => { if (e.pointerId !== held) return; lastAct = now(); const r = scene.getBoundingClientRect(); tgt = { x: e.clientX - r.left, y: e.clientY - r.top - TT.lift(e) }; });
      const end = e => { if (e.pointerId === held) { held = null; tgt = null; } };
      scene.addEventListener('pointerup', end); scene.addEventListener('pointercancel', end);
      ses.later(() => { if (cur === g) TT.emote(scene, '🐠❓', pos.x, pos.y - dw * .45, { think: true, ms: 2400 }); }, 500);
    };
    g.tick = (dt, t) => {
      if (!diver) return;
      let moving = false;
      if (tgt && !g.over) {
        const dx = tgt.x - pos.x, dy = tgt.y - pos.y, d = Math.hypot(dx, dy);
        if (d > 4) { const sp = Math.min(d, 520 * dt, d * dt * 5); pos.x += dx / d * sp; pos.y += dy / d * sp; moving = true; if (Math.abs(dx) > 6) face = dx > 0 ? 1 : -1; }
      }
      pos.x = clamp(pos.x, 20, W - 20); pos.y = clamp(pos.y, H * .12, H * .92);
      const tilt = tgt && moving ? clamp((tgt.y - pos.y) / 8, -25, 25) : 0;
      const by = moving ? 0 : Math.sin(t / 500) * 6;
      diver.style.transform = `translate3d(${(pos.x - diver.offsetWidth / 2).toFixed(1)}px,${(pos.y - diver.offsetHeight / 2 + by).toFixed(1)}px,0) scaleX(${face}) rotate(${(-80 + tilt * face * -1).toFixed(1)}deg)`;
      ph += dt * (moving ? 10 : 3); TT.poseRig(diver._rig, ph, moving ? .9 : .4);
      bubT -= dt; if (bubT <= 0) { bubT = moving ? .35 : .8; if (scene.childElementCount < 40) { const b = document.createElement('i'); b.className = 'bh-dbub'; b.style.left = (pos.x + face * dw * .32) + 'px'; b.style.top = (pos.y - 6) + 'px'; scene.appendChild(b); b.animate([{ transform: 'translate(0,0) scale(.6)', opacity: .9 }, { transform: `translate(${rnd(-14, 14)}px,${-pos.y - 20}px) scale(1.2)`, opacity: .3 }], { duration: 2200, easing: 'ease-in' }).onfinish = () => b.remove(); if (Math.random() < .3) snd.blub(); } }
      // near a hiding spot: it opens
      const head = { x: pos.x + face * dw * .25, y: pos.y };
      SPOTS.forEach((sp, i) => { if (!sp.got && !g.over) { const p = spotPx(sp); if (Math.hypot(head.x - p.x, head.y - (p.y - R * .5)) < R + dw * .22 || Math.hypot(pos.x - p.x, pos.y - (p.y - R * .5)) < R + dw * .2) reveal(sp, i); } });
    };
    g.layout = () => { const w = pbody.clientWidth, h = pbody.clientHeight; if (w !== W || h !== H) { if (pos) { pos.x *= w / (W || w); pos.y *= h / (H || h); } build(); } };
    g.render = () => drawDiver();
    g.hint = () => { const sp = SPOTS.find(s => !s.got); if (sp && pos) TT.Act.hint(diver, stage, () => { const p = spotPx(sp); return { x: p.x, y: p.y - R * .6 }; }); };
    g.close = () => { held = null; tgt = null; diver = null; };
    g.reset = () => SPOTS.forEach(s => { s.got = false; });
    g.after = () => { run(surface); };
    return g;
  })();

  /* ================= going to a spot ================= */
  function goSpot(id) {
    if (busy || cur) return;
    Sfx.init(); Sfx.tap(); lastAct = now(); TT.Act.unhint(); hideEdge();
    if (id === 'sea') { run(async () => { await toSea(); }); return; }
    if (id === 'ball') { run(startBall); return; }
    run(async () => {
      await toLand(); await walkTo(SPOT[id]); me.face = 1;
      if (id === 'hut') {
        doorEl.classList.add('open'); Sfx.whoosh(); me.el.classList.add('bh-fade'); await ses.wait(450);
      } else { flash(me, 'happy', 700); me.pose = id === 'castle' || id === 'shells' ? 'kneel' : 'stand'; await ses.wait(250); }
      openGame(id);
      me.pose = 'stand';
    });
  }
  // sea toys come over to her when it is their turn
  function drift(sp, x, extra) {
    const x0 = sp.x;
    return ses.anim(1400, u => { sp.x = x0 + (x - x0) * u; if (extra) extra(); }, EZ.io);
  }
  const near = (a, w, r = 70) => Math.hypot(w.x - a.x, w.y - a.y) < r;
  const nearMe = (w, r = 60) => Math.abs(w.x - me.x) < r && w.y > me.y - me.lift - 150 && w.y < me.y + 85;

  /* ================= touches on the beach ================= */
  let pd = null;
  stage.addEventListener('pointerdown', e => {
    lastAct = now();
    if (e.target.closest('.bh-panel, .bh-edge, .topbar') || cur) return;
    Sfx.init(); TT.Act.unhint();
    const w = toWorld(e.clientX, e.clientY);
    pd = { x: e.clientX, y: e.clientY, lx: e.clientX, sx: e.clientX, t: now(), id: e.pointerId, moved: false, cam0: camCur, kind: null, sign: e.target.closest('.bh-sign'), dir: 0 };
    if (!busy) {
      if (ballState === 'mine' && Math.hypot(w.x - ball.x, w.y - ball.y) < 70) pd.kind = 'ball';
      else if (zone === 'sea' && !ring.hide && mode !== 'float' && near(ring, w, 75)) pd.kind = 'ring';
      else if (zone === 'sea' && !maskSp.hide && !me.mask && (near(maskSp, w, 60) || near({ x: diveB.x, y: diveB.y - 40 }, w, 60))) pd.kind = 'mask';
      else if (zone === 'sea' && nearMe(w, 80)) pd.kind = 'me';
    }
    if (pd.kind) { pd.sp = pd.kind === 'ring' ? ring : pd.kind === 'mask' ? maskSp : null; if (pd.kind === 'ball') ballDrag = true; if (pd.sp) { pd.sp.drag = true; pd.sp.el.classList.add('held'); } }
    try { stage.setPointerCapture(e.pointerId); } catch (_) { }
  });
  stage.addEventListener('pointermove', e => {
    if (!pd || e.pointerId !== pd.id) return;
    lastAct = now();
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y, ddx = e.clientX - pd.lx; pd.lx = e.clientX;
    if (!pd.moved && Math.hypot(dx, dy) > 10) pd.moved = true;
    if (!pd.moved) return;
    const w = toWorld(e.clientX, e.clientY - TT.lift(e));
    switch (pd.kind) {
      case 'ball': ball.x = w.x; ball.y = w.y; ball.rot += ddx; break;
      case 'ring': case 'mask': pd.sp.x = w.x; pd.sp.y = w.y; break;
      case 'me':
        if (!pd.jumped && dy < -36 && -dy > Math.abs(dx) * 1.1) { pd.jumped = true; dragMe = null; jump(); }
        else if (mode === 'float') paddle(ddx);
        else if (mode === 'swim' && !pd.jumped && Math.abs(dx) > 16) dragMe = { x: toWorld(e.clientX, e.clientY).x };
        break;
      default:
        if (zone === 'land') { follow = false; camCur = clamp(pd.cam0 - dx / k, camMin(), camMax()); }
        else if (zone === 'sea' && !busy) {
          if (!pd.jumped && dy < -50 && -dy > Math.abs(dx) * 1.2 && theWave && Math.abs(theWave.x - me.x) < 400) { pd.jumped = true; jump(); break; }
          if (mode === 'float') { paddle(ddx); break; }
          if (mode === 'swim') { const sdx = e.clientX - pd.sx; if (Math.abs(sdx) > 34) { const d = Math.sign(sdx); stroke(d !== pd.dir || d !== lastSwipe); lastSwipe = d; pd.dir = d; pd.sx = e.clientX; } }
        }
    }
  });
  const endPd = (e, cancel) => {
    if (!pd || e.pointerId !== pd.id) return; const d = pd; pd = null;
    if (d.sp) { d.sp.drag = false; d.sp.el.classList.remove('held'); }
    if (d.kind === 'ball') {
      ballDrag = false;
      const dxw = (e.clientX - d.x) / k;
      if (!cancel && Math.abs(dxw) > 25) hitBall(Math.sign(dxw)); else { flyBall(me.x + 10 * me.face, me.y - 8, 250, 10); }
      return;
    }
    if (d.kind === 'ring') {
      if (!cancel && nearMe({ x: ring.x, y: ring.y }, 110)) { getRing(); return; }
      ring.y = SURF - 6; ring.x = clamp(ring.x, SEA_MIN, SEA_MAX); return;
    }
    if (d.kind === 'mask') {
      if (!cancel && nearMe({ x: maskSp.x, y: maskSp.y }, 110)) { maskSp.hide = true; goDive(); return; }
      return;
    }
    if (d.kind === 'me') { dragMe = null; if (me.pose === 'swim' && !busy) { me.pose = 'tread'; me.bob = 3; } }
    if (cancel) return;
    if (!d.moved && now() - d.t < 700) { if (d.sign) goSpot(d.sign.dataset.s); else tap(toWorld(e.clientX, e.clientY)); }
  };
  stage.addEventListener('pointerup', e => endPd(e, false));
  stage.addEventListener('pointercancel', e => endPd(e, true));
  edgeBtn.addEventListener('click', () => { if (edgeFor) { const id = edgeFor; hideEdge(); if (id === '_land') run(() => toLand(SPOT.shells)); else goSpot(id); } });

  function tap(w) {
    if (cur) return;
    if (Math.abs(w.x - guard.x) < 50 && w.y > guard.y - 150 && w.y < guard.y + 85) { guardTap(); return; }
    // a friend: a wave and a giggle (or the ball game, if they asked)
    const fr = friends.find(f => Math.abs(w.x - f.a.x) < 44 && w.y > f.a.y - 140 && w.y < f.a.y + 85);
    if (fr && zone === 'land') { tapFriend(fr); return; }
    if (nearMe(w) && !busy) { flash(me, 'giggle', 900); snd.giggle(); const p = toStage(w.x, w.y); TT.floaty(stage, '💗', p.x, p.y, 'up'); return; }
    if (busy) return;
    if (zone === 'sea') {
      if (!ring.hide && mode !== 'float' && near(ring, w, 80)) { run(() => swimTo(ring.x - 120)); return; }
      if (!me.mask && near({ x: diveB.x, y: diveB.y - 40 }, w, 80)) { run(() => swimTo(diveB.x - 120)); return; }
      if (w.x < EDGE_X - 10 && w.y > 420) { run(() => toLand(clamp(w.x, -100, EDGE_X - 40))); return; }
      if (w.x > EDGE_X && w.y > SURF - 80) {
        if (mode === 'float') { leaveRing(); }
        run(async () => { await swimTo(w.x); if (me.x >= BUOY_X - 90 && swimDir > 0) reachedEnd(); }); ripple(clamp(w.x, SEA_MIN, SEA_MAX), .6);
      }
      return;
    }
    if (ballState === 'rest' && Math.hypot(w.x - ball.x, w.y - ball.y) < 60) { goSpot('ball'); return; }
    const inR = (x1, x2, y1, y2) => w.x > x1 && w.x < x2 && w.y > y1 && w.y < y2;
    if (inR(110, 350, 290, 620)) { goSpot('hut'); return; }
    if (inR(420, 730, 310, 660)) { goSpot('sun'); return; }
    if (inR(780, 1020, 320, 620)) { goSpot('ice'); return; }
    if (inR(1110, 1440, 612, 780)) { goSpot('castle'); return; }
    if (inR(1740, 2010, 606, 790) || inR(1650, 1990, 470, 600)) { goSpot('shells'); return; }
    if (w.x > EDGE_X - 10 && w.y > 430) { goSpot('sea'); return; }
    if (w.y > 420) { Sfx.tap(); run(() => walkTo(clamp(w.x, -100, EDGE_X - 40))); }
  }

  /* ================= guiding ================= */
  let hintAt = 0;
  function hintWorld() {
    if (cur || busy) return;
    const H = TT.Act.hint;
    STEP_IDS.forEach(id => signs[id].classList.remove('glow'));
    if (zone === 'sea') {
      if (theWave && mode !== 'float' && theWave.x > me.x - 40 && theWave.x - me.x < 800) { showCue('up', me.x, me.y - 190); H(me.el, stage, () => toStage(me.x, me.y - 300)); return; }
      if (mode === 'float') { if (!seaDone.has('float')) { showCue('lr', me.x, me.y - 150); H(me.el, stage, () => toStage(me.x + 150, me.y - 60)); } else H(me.el, stage, () => toStage(me.x + 200, me.y)); return; }
      if (!seaDone.has('swim')) { if (swimDir < 0) swimDir = 1; showCue('lr', me.x, me.y - 160); H(cue, stage, () => toStage(Math.min(BUOY_X, me.x + 300), me.y - 160)); return; }
      if (!seaDone.has('float')) {
        if (Math.abs(ring.x - me.x) > 200 || !onScreen(ring.x)) run(() => drift(ring, clamp(me.x + (me.x < SEA_MAX - 200 ? 150 : -150), SEA_MIN, SEA_MAX)));
        else H(ring.el, stage, () => toStage(me.x, me.y - 70));
        return;
      }
      if (!seaDone.has('dive')) {
        if (Math.abs(diveB.x - me.x) > 220 || !onScreen(diveB.x)) run(() => drift(diveB, clamp(me.x + (me.x < SEA_MAX - 200 ? 160 : -160), SEA_MIN, SEA_MAX)));
        else H(maskSp.el, stage, () => toStage(me.x, me.y - 110));
        return;
      }
      if (!seaDone.has('waves')) { think(me, '🌊❓', 2000); nextWave = Math.min(nextWave, now() + 600); return; }
      const nx = nextSpot();
      if (nx && nx !== 'sea') { edgeFor = '_land'; edgeBtn.classList.add('on', 'l'); edgeBtn.querySelector('.bh-eic').innerHTML = TT.icon('left'); edgeBtn.querySelector('b').textContent = STEP_EMO[nx]; H(edgeBtn, stage); think(me, STEP_EMO[nx], 2200); }
      return;
    }
    if (ballState === 'mine') { const f = friends.find(x => !x.busy) || friends[0]; H(ball.el, stage, () => toStage(f.a.x, f.a.y - 160)); return; }
    const nx = nextSpot();
    if (!nx) { if (Math.random() < .4) bubble(me, pick(['😍', '☀️', '💖'])); return; }
    signs[nx].classList.add('glow');
    if (nx === 'hut' && wantSwim) hglow.classList.add('on');
    if (onScreen(SIGN[nx][0], 40)) { hideEdge(); H(signs[nx], stage); }
    else { showEdge(nx); H(edgeBtn, stage); }
    const r2 = Math.random();
    if (r2 < .4) think(me, nx === 'hut' && wantSwim ? '👙❓' : STEP_EMO[nx], 2200);
    else if (r2 < .8 && !lgWalk && onScreen(guard.x, 40)) guardThink(nx === 'hut' && wantSwim ? '👙' : STEP_EMO[nx], SPOT[nx]);
  }
  function hintTick() {
    ses.later(hintTick, 600);
    const t = now();
    if (t - lastAct < 4500 || (pd && pd.moved)) return;
    if (TT.Guide.cur && t - hintAt < 9000) return;
    hintAt = t; lastAct = t - 1500;
    if (cur) { if (!cur.over && cur.hint) cur.hint(); return; }
    hintWorld();
  }

  /* ================= every frame ================= */
  let ballDrag = false, gullT = 0, ballSignOn = true;
  const camMin = () => -150 + stW / k / 2, camMax = () => 3560 - stW / k / 2;
  function frame(dt, t) {
    if (cur && cur.tick) cur.tick(dt, t);
    // big waves roll in from the sea
    if (zone === 'sea' && !theWave && !cur && t > nextWave) spawnWave();
    if (theWave) {
      theWave.x -= 300 * dt; waveSp.x = theWave.x; waveSp.y = SURF + 8;
      if (!theWave.cued && zone === 'sea' && !cur && mode !== 'float' && theWave.x - me.x < 760 && theWave.x > me.x) {
        theWave.cued = true; showCue('up', me.x, me.y - 190); TT.Act.hint(me.el, stage, () => toStage(me.x, me.y - 300)); hintAt = t;
      }
      if (theWave.cued && !theWave.gone && theWave.x < me.x - 120) { theWave.gone = true; if (cue.classList.contains('up')) hideCue(); if (TT.Guide.cur && TT.Guide.cur.el === me.el) TT.Act.unhint(); if (mode === 'swim' && !seaDone.has('swim') && zone === 'sea') showCue('lr', me.x, me.y - 160); }
      if (theWave.x < EDGE_X + 140) { splash(EDGE_X + 160, 1); theWave = null; waveSp.hide = true; nextWave = t + rnd(6500, 9500); }
    }
    me.lift = jumping || zone !== 'sea' ? 0 : waveH(me.x);
    ring.lift = ring.hide || ring.drag ? 0 : waveH(ring.x); diveB.lift = waveH(diveB.x); buoy.lift = waveH(buoy.x);
    swimBar();
    if (cue.classList.contains('on') && zone === 'sea') { const y = me.y - me.lift - (cue.classList.contains('up') ? 190 : 160); if (Math.abs(cue._x - me.x) > 2 || Math.abs(cue._y - y) > 2) { cue._x = me.x; cue._y = y; pw(cue, me.x - 45, y - 30, 90, 60); } }
    // swimming where her finger leads
    if (dragMe && zone === 'sea' && mode === 'swim' && !busy && !jumping) {
      const d = dragMe.x - me.x;
      if (Math.abs(d) > 8) { const st = Math.sign(d) * Math.min(Math.abs(d), 250 * dt); me.mv++; me.x = clamp(me.x + st, SEA_MIN, SEA_MAX); me.y = SWIMY; me.face = Math.sign(d); me.pose = 'swim'; me.bob = 0; me.auto = true; if (Math.random() < dt * 3) ripple(me.x - 30 * me.face, .6); if (me.x >= BUOY_X - 80 && swimDir > 0) { dragMe = null; reachedEnd(); } }
      else if (me.pose === 'swim') { me.pose = 'tread'; me.bob = 3; }
    }
    // the dive mask rides on its float
    if (me.mask) maskSp.hide = true; else if (!maskSp.drag) { maskSp.x = diveB.x - 6; maskSp.y = diveB.y - 40; maskSp.lift = diveB.lift; maskSp.hide = false; }
    if ((ballState === 'rest') !== ballSignOn) { ballSignOn = ballState === 'rest'; signs.ball.style.visibility = ballSignOn ? '' : 'hidden'; }
    if (ballState === 'mine' && !ballDrag) { ball.x = me.x + 10 * me.face; ball.y = me.y - 8; ball.lift = 0; }
    actors.forEach(a => { limbs(a, t, dt); a.sx = a.face * (a.q || 1); place(a, t); });
    [ball, ring, buoy, diveB, maskSp, waveSp].forEach(s => place(s, t));
    // the camera follows her (on land you can also drag the beach sideways)
    const vw = stW / k;
    let want = camCur == null ? me.x : camCur;
    if (follow || zone === 'sea' || busy) { want = me.x; if (ballState === 'fly' && zone === 'land') want = (me.x + ball.x) / 2; follow = true; }
    want = clamp(want, camMin(), camMax());
    camCur = camCur == null ? want : camCur + (want - camCur) * Math.min(1, follow ? dt * 4 : 1);
    const tx = Math.round((stW / 2 - (camCur - X0) * k) * 2) / 2;
    if (tx !== camTx || cam._ty !== camTy) { camTx = tx; cam._ty = camTy; cam.style.transform = `translate3d(${camTx}px,${camTy}px,0)`; }
    if (edgeFor && edgeFor !== '_land' && onScreen(SIGN[edgeFor][0], 60)) { hideEdge(); if (!busy && !cur) { TT.Act.unhint(); lastAct = t - 4000; } }
    gullT -= dt; if (gullT < 0) { gullT = rnd(9, 16); if (!cur && !document.documentElement.classList.contains('lowfx')) snd.gull(); }
    void vw;
  }

  /* ================= layout ================= */
  function layout() {
    const Ws = stage.clientWidth, Hs = stage.clientHeight; if (!Ws || !Hs) return;
    stW = Ws; stH = Hs; land = Ws > Hs * 1.05; sec.classList.toggle('land', land);
    k = land ? Math.min(Ws / 1300, Hs / 820) : Math.min(Ws / 480, Hs / 640);
    camTy = Math.round(Hs - (VBOT - Y0) * k);
    cam.style.width = VW * k + 'px'; cam.style.height = VH * k + 'px';
    bgSvg.style.width = VW * k + 'px'; bgSvg.style.height = VH * k + 'px';
    skyEl.style.height = Math.max(40, camTy + (HORIZON + 12 - Y0) * k) + 'px';
    pw(doorEl, SPOT.hut - 38, 462, 76, 140); pw(hglow, SPOT.hut - 150, 270, 300, 370);
    pw(siteEl, 1390, 646, 120, 60); pw(castleEl, 1137, 598, 250, 147); pw(foamEl, 1690, 470, 380, 80);
    const fl = stage.querySelectorAll('.bh-flag'); pw(fl[0], LG.flagL - 5, SURF + 34 - 117, 54, 117); pw(fl[1], LG.flagR - 5, SURF + 40 - 130, 60, 130); pw(fl[2], 2171 - 3, 344 - 66, 30, 66);
    pw(waterEl, EDGE_X, SURF, 3600 - EDGE_X, 910 - SURF); pw(surfEl, EDGE_X, SURF - 8, 3600 - EDGE_X, 16);
    STEP_IDS.forEach(id => { const [x, y] = SIGN[id]; signs[id].style.left = ((x - X0) * k) + 'px'; signs[id].style.top = ((y - Y0) * k) + 'px'; });
    actors.forEach(size); [ball, ring, buoy, diveB, maskSp, waveSp].forEach(size);
    if (cue.classList.contains('on')) pw(cue, cue._x - 45, cue._y - 30, 90, 60);
    pw(swbar, SEA_MIN, SURF - 250, BUOY_X - 70 - SEA_MIN, 18); if (meterAt) pw(meter, meterAt[0] - 26, meterAt[1] - 26, 52, 52);
    camCur = null; cam._ty = null; frame(0, now());
    if (cur) layoutGame();
  }
  function layoutGame() { if (!cur) return; geo(); cur.layout(); }
  window.addEventListener('resize', () => { if (sec.classList.contains('active')) { layout(); requestAnimationFrame(layout); } });

  /* ================= scene hooks ================= */
  async function arrive() {
    me.face = 1; await walkTo(110);
    flash(me, 'happy', 1200); bubble(me, '😍');
    await ses.wait(1000);
    const nx = nextSpot(); if (nx) think(me, STEP_EMO[nx], 2400);
  }
  A.SCENES.beach = {
    enter(from) {
      act.back = from === 'house' ? 'house' : 'town';
      ses.end(); ses = session();
      TT.Act.unhint(); fxL.innerHTML = ''; emL.innerHTML = ''; hideCue(); hideEdge();
      if (cur) { cur = null; pbody.innerHTML = ''; } panel.hidden = true;
      if (!gogglesId) { const gl = TT.CATALOG.eyewear.filter(id => TT.ITEMS[id].shape === 'goggles'); gogglesId = gl[0] || null; }
      zone = 'land'; mode = 'idle'; busy = false; done = new Set(); seaDone = new Set(); finished = false; wantSwim = false;
      castle = null; shellsGot = 0; divesFound = 0; waveJumps = 0; ballHits = 0; theWave = null; jumping = false; dragMe = null; pd = null; ballDrag = false;
      if (GAMES.dive.reset) GAMES.dive.reset();
      if (TT.isSwim(S())) done.add('hut');
      makeFriends(); placeFriends(); ballHome();
      Object.assign(me, { x: -80, y: LANDY, rot: 0, face: 1, pose: 'stand', wet: false, mask: false, ring: null, hold: false, puff: false, bob: 0, lift: 0, expr: null, base: null, flashT: 0, sy: 1, auto: true, stroke: null });
      me.mv++; me.el.classList.remove('bh-fade'); doorEl.classList.remove('open');
      Object.assign(ring, { x: RING_X0, y: SURF - 6, bob: 2, hide: false, rot: 0, drag: false });
      Object.assign(buoy, { x: BUOY_X, y: SURF + 4, bob: 2.5, rot: 0 });
      Object.assign(diveB, { x: DIVE_X, y: SURF + 4, bob: 2, rot: 0 });
      Object.assign(maskSp, { x: DIVE_X - 6, y: SURF - 36, hide: false, drag: false });
      Object.assign(waveSp, { hide: true, x: SEA_MAX + 300, y: SURF });
      drawActor(me); drawWorldCastle(); updateSteps();
      layout(); requestAnimationFrame(layout); updateUI();
      lastAct = now(); follow = true;
      ses.loop(frame);
      run(arrive);
      ses.later(hintTick, 800); ses.later(friendTick, 3200); guardReset(); lgStars = 0; ses.later(guardTick, 1500);
    },
    leave() {
      ses.end(); TT.Act.unhint();
      if (cur) { const g = cur; cur = null; if (g.close) g.close(); pbody.innerHTML = ''; panel.hidden = true; }
      fxL.innerHTML = ''; emL.innerHTML = ''; dragMe = null; pd = null; ballDrag = false;
    },
    render() { if (!ses.alive()) return; drawActor(me); if (cur && cur.render) cur.render(); },
  };


  // for tests
  TT.beachDebug = { busy: () => busy, go: id => goSpot(id), game: () => cur && cur.id, castle: () => castle, done: () => [...done], zone: () => zone, mode: () => mode, me: () => ({ x: me.x, y: me.y }), sea: () => [...seaDone], waveSoon: () => { nextWave = now(); }, wave: () => theWave, ring: () => ({ x: ring.x, y: ring.y }), mask: () => ({ x: maskSp.x, y: maskSp.y }), ball: () => ({ x: ball.x, y: ball.y }) };
  TT.css(`
.act.beach .stage { background: #bfe6ff; }
.beach .bh-sky { position: absolute; left: 0; right: 0; top: 0; z-index: 0; overflow: hidden; pointer-events: none; background: linear-gradient(#78c4ff, #bfe6ff 70%, #e8f7ff); }
.beach .bh-sun { position: absolute; right: 22px; top: 16px; width: 70px; height: 70px; border-radius: 50%; background: radial-gradient(circle at 40% 38%, #fff8c0, #ffd84a 58%, #ffb84a); box-shadow: 0 0 0 9px rgba(255, 224, 102, .35), 0 0 0 20px rgba(255, 224, 102, .16); }
.beach .bh-sun i { position: absolute; inset: -30px; z-index: -1; border-radius: 50%; background: repeating-conic-gradient(rgba(255, 214, 80, .6) 0 9deg, transparent 9deg 30deg); animation: bhSpin 40s linear infinite; }
.beach .bh-cloud { position: absolute; left: 0; width: 130px; height: 38px; border-radius: 30px; background: #fff; opacity: .92; animation: bhDrift 70s linear infinite; }
.beach .bh-cloud::before { content: ''; position: absolute; left: 22px; top: -24px; width: 56px; height: 56px; border-radius: 50%; background: #fff; }
.beach .bh-cloud::after { content: ''; position: absolute; left: 62px; top: -14px; width: 44px; height: 44px; border-radius: 50%; background: #fff; }
.beach .bh-cloud.a { top: 34%; animation-delay: -20s; }
.beach .bh-cloud.b { top: 62%; scale: .7; animation-duration: 95s; animation-delay: -64s; }
@keyframes bhDrift { from { transform: translateX(-160px); } to { transform: translateX(110vw); } }
.beach .bh-gull { position: absolute; left: 0; top: 24%; width: 46px; height: 22px; animation: bhGull 24s linear infinite; }
.beach .bh-gull svg { width: 100%; height: 100%; animation: bhFlap .45s ease-in-out infinite alternate; }
.beach .bh-gull.g2 { top: 12%; width: 34px; height: 16px; animation-duration: 33s; animation-delay: -15s; }
@keyframes bhGull { 0% { transform: translate(-60px, 0); } 50% { transform: translate(50vw, 26px); } 100% { transform: translate(105vw, -6px); } }
@keyframes bhFlap { from { transform: scaleY(1); } to { transform: scaleY(.4); } }
@keyframes bhSpin { to { transform: rotate(360deg); } }
.beach .bh-cam { position: absolute; left: 0; top: 0; z-index: 1; transform-origin: 0 0; will-change: transform; pointer-events: none; }
.beach .bh-cam > * { position: absolute; left: 0; top: 0; }
.beach .bh-bg { z-index: 0; }
.beach .bh-foam { z-index: 1; overflow: hidden; transform: rotate(23deg); transform-origin: 0 0; }
.beach .bh-foam svg { width: 100%; height: 100%; animation: bhFoam 5.5s ease-in-out infinite; }
@keyframes bhFoam { 0%, 100% { transform: translateX(14%); opacity: .2; } 45% { transform: translateX(-6%); opacity: .95; } }
.beach .bh-hglow { z-index: 1; border-radius: 40%; background: radial-gradient(closest-side, rgba(255, 224, 102, .95), rgba(255, 224, 102, 0)); opacity: 0; }
.beach .bh-hglow.on { animation: bhPulse 1.1s ease-in-out infinite; }
@keyframes bhPulse { 0%, 100% { opacity: .35; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.05); } }
.beach .bh-door { z-index: 2; transform-origin: 0 50%; transition: transform .35s ease; }
.beach .bh-door.open { transform: scaleX(.14); }
.beach .bh-site { z-index: 2; overflow: visible; }
.beach .bh-castle { z-index: 4; overflow: visible; }
.beach .bh-sprites { z-index: 3; }
.beach .bh-spr { position: absolute; left: 0; top: 0; overflow: visible; will-change: transform; }
.beach .bh-act { transition: opacity .4s; }
.beach .bh-act.bh-fade { opacity: 0; }
.beach .bh-rig.noarms path[d="M115,232 Q99,290 90,340"], .beach .bh-rig.noarms .lhand, .beach .bh-rig.noarms .rhand { display: none; }
.beach .bh-flag { position: absolute; z-index: 2; pointer-events: none; }
.beach .bh-fin, .beach .bh-fin svg { width: 100%; height: 100%; display: block; overflow: visible; }
.beach .bh-fw { transform-box: fill-box; transform-origin: 0 50%; animation: bhFlag 1.6s ease-in-out infinite; }
.beach .bh-flag.f1 .bh-fw { animation-delay: -.7s; } .beach .bh-flag.f2 .bh-fw { animation-delay: -1.1s; }
@keyframes bhFlag { 0%, 100% { transform: scaleX(1) skewY(0deg); } 50% { transform: scaleX(.86) skewY(6deg); } }
.beach .lg-spin { transform-box: fill-box; transform-origin: 50% 0; animation: bhSpin .5s linear infinite; }
.lowfx .beach .bh-fw { animation: none; }
.beach .bh-ball { z-index: 3; }
.beach .bh-sg { transform-box: fill-box; transform-origin: center; }
.beach .bh-spr.glow .bh-sg, .beach .bh-spr.held .bh-sg { transform: scale(1.12); }
.beach .bh-spr.glow .bh-sg { animation: bhGlow 1s ease-in-out infinite; }
@keyframes bhGlow { 50% { transform: scale(1.28); } }
.beach .bh-water { z-index: 5; }
.beach .bh-surf { z-index: 6; overflow: hidden; }
.beach .bh-wv { position: absolute; left: 0; top: 0; width: 200%; height: 100%; will-change: transform; animation: bhWave 10s linear infinite; }
.beach .bh-wv.b { animation-duration: 15s; animation-direction: reverse; }
@keyframes bhWave { to { transform: translateX(-50%); } }
.beach .bh-signs { z-index: 8; }
.beach .bh-sign { position: absolute; width: 60px; height: 60px; margin: -30px 0 0 -30px; pointer-events: auto; cursor: pointer; border-radius: 50%; background: #fff; box-shadow: 0 4px 0 #f3c3dc, 0 6px 14px rgba(120, 60, 140, .2); display: grid; place-items: center; font-size: 32px; line-height: 1; }
.beach .bh-sign span { display: block; animation: bhBob 2.4s ease-in-out infinite; }
.beach .bh-sign:nth-child(2n) span { animation-delay: -1.1s; }
.beach .bh-sign.dim { opacity: .6; }
.beach .bh-sign::after { content: ''; position: absolute; inset: -8px; border-radius: 50%; border: 5px solid #ffd24a; opacity: 0; pointer-events: none; }
.beach .bh-sign.glow::after { animation: bhRing 1s ease-in-out infinite; }
.beach .bh-ok { display: none; position: absolute; right: -6px; top: -6px; width: 26px; height: 26px; border-radius: 50%; background: #33b86b; color: #fff; box-shadow: 0 0 0 3px #fff; place-items: center; }
.beach .bh-ok .ic { width: 70%; height: 70%; stroke-width: 4; }
.beach .bh-sign.done .bh-ok { display: grid; animation: bhIn .35s ease-out; }
@keyframes bhRing { 0%, 100% { opacity: .25; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.08); } }
@keyframes bhBob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
.beach .bh-cue { z-index: 9; display: flex; opacity: 0; visibility: hidden; transition: opacity .3s ease, visibility 0s linear .3s; align-items: center; justify-content: center; color: #fff; background: rgba(217, 75, 151, .88); border-radius: 30px; box-shadow: 0 4px 0 rgba(150, 40, 100, .3); }
.beach .bh-cue.on { opacity: 1; visibility: visible; transition: opacity .35s ease .5s, visibility 0s linear 0s; }
.beach .bh-cue .ic { width: 42%; height: 70%; margin: 0; }
.beach .bh-cue.lr .ic { animation: bhLR 1s ease-in-out infinite; }
.beach .bh-cue.up { width: 60px !important; margin-left: 15px; }
.beach .bh-cue.up .ic { width: 60%; transform: rotate(-90deg); }
.beach .bh-cue.up { animation: bhUp .8s ease-in-out infinite; }
@keyframes bhLR { 0%, 100% { transform: translateX(-10px); } 50% { transform: translateX(10px); } }
@keyframes bhUp { 0%, 100% { translate: 0 6px; } 50% { translate: 0 -10px; } }
.beach .bh-fxl { z-index: 10; }
.beach .bh-eml { z-index: 12; }
.beach .bh-fx { position: absolute; left: 0; top: 0; font-style: normal; pointer-events: none; will-change: transform, opacity; }
.beach .bh-fx.drop { width: 9px; height: 13px; background: #8fd6ff; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; box-shadow: inset -2px -2px 0 rgba(255, 255, 255, .6); }
.beach .bh-fx.sand { width: 8px; height: 8px; border-radius: 50%; background: #e8bf7a; }
.beach .bh-fx.rip { width: 70px; height: 16px; border-radius: 50%; border: 3px solid rgba(255, 255, 255, .9); }
.beach .bh-edge { position: absolute; top: 48%; right: 8px; z-index: 14; display: flex; opacity: 0; visibility: hidden; transform: scale(.8); transition: opacity .3s ease, transform .3s ease, visibility 0s linear .3s; align-items: center; gap: 2px; height: 66px; padding: 0 12px 0 8px; border: none; border-radius: 33px; background: #ff6fb5; color: #fff; box-shadow: 0 5px 0 #d0569a, 0 8px 16px rgba(150, 40, 100, .25); font-size: 32px; }
.beach .bh-edge.on { opacity: 1; visibility: visible; transform: none; transition: opacity .3s ease, transform .3s ease; }
.beach .bh-edge.l { right: auto; left: 8px; }
.beach .bh-edge .bh-eic { display: grid; animation: bhLR 1s ease-in-out infinite; }
.beach .bh-edge .ic { width: 30px; height: 30px; stroke-width: 3.6; }
.beach .bh-edge b { font-weight: 400; display: grid; place-items: center; width: 46px; height: 46px; border-radius: 50%; background: #fff; }
/* close-ups */
.beach .bh-panel { position: absolute; inset: 0; z-index: 30; background: linear-gradient(#fff4fa, #ffe6f3); overflow: hidden; touch-action: none; animation: bhIn .3s ease; }
.beach .bh-panel[hidden] { display: none; }
.beach .bh-panel.bh-out { opacity: 0; transition: opacity .3s ease; pointer-events: none; }
.beach .bh-swbar { z-index: 8; border-radius: 9px; background: rgba(255, 255, 255, .75); box-shadow: 0 0 0 3px rgba(255, 255, 255, .5), inset 0 0 0 2px #bfe3fb; opacity: 0; transition: opacity .4s ease; pointer-events: none; }
.beach .bh-swbar.on { opacity: 1; transition-delay: .3s; }
.beach .bh-swbar i { position: absolute; inset: 3px; border-radius: 6px; background: linear-gradient(90deg, #ffb3d9, #ff6fb5); transform-origin: 0 50%; transform: scaleX(0); transition: transform .45s ease-out; }
.beach .bh-swbar b { position: absolute; left: 100%; top: 50%; translate: -50% -50%; font-size: 28px; line-height: 1; font-weight: 400; }
.beach .bh-meter { z-index: 11; opacity: 0; transform: scale(.7); transition: opacity .3s ease, transform .3s ease; pointer-events: none; }
.beach .bh-meter.on { opacity: 1; transform: none; }
.beach .bh-meter svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.beach .bh-mfill { transition: stroke-dashoffset .3s ease-out; }
.beach .bh-meter b { position: absolute; inset: 0; display: grid; place-items: center; font-size: 20px; font-weight: 400; line-height: 1; }
@keyframes bhIn { from { opacity: 0; transform: scale(.97); } }
.beach .bh-pbody { position: absolute; inset: 0; }
.beach .bh-board { position: absolute; border-radius: 26px; overflow: hidden; border: 4px solid #fff; box-shadow: 0 6px 18px rgba(120, 60, 140, .2); }
.beach .bh-board > svg.bh-bsvg { position: absolute; inset: 0; width: 100%; height: 100%; }
.beach .bh-in { width: 100%; height: 100%; }
.beach .bh-in > svg, .beach .bh-mini svg, .beach .bh-scoopg svg, .beach .bh-tfly svg { width: 100%; height: 100%; overflow: visible; display: block; }
.beach .bh-panel .tool > svg { animation: bhIdle 2.8s ease-in-out infinite; transform-origin: 50% 70%; }
.beach .bh-panel .tool:nth-of-type(2n) > svg { animation-delay: -1.3s; }
.beach .bh-panel .tool.held > svg, .beach .bh-panel .tool.off > svg { animation: none; }
.beach .bh-panel .tool > svg.wob, .beach .bh-panel .tool > svg.squeeze { animation: bhWob .35s ease; }
.beach .tool { transition: opacity .3s ease; }
.beach .tool.back { transition: transform .28s ease, opacity .3s ease; }
.beach .tool.bh-gone { opacity: 0 !important; visibility: hidden; pointer-events: none !important; transition: opacity .3s ease, visibility 0s linear .3s; }
.beach .tool.bh-fixed { pointer-events: none; }
.beach .bh-shaker > svg { transition: transform .25s ease; } /* it tips over smoothly, holes down, when picked up */
.beach .bh-shaker.tip > svg { animation: none; transform: rotate(150deg); }
.beach .bh-wbucket > svg { transition: transform .2s; }
.beach .bh-wbucket.tilt > svg { animation: none; transform: rotate(-55deg); }
@keyframes bhIdle { 0%, 100% { transform: rotate(-3deg) translateY(0); } 50% { transform: rotate(3deg) translateY(-3px); } }
@keyframes bhWob { 30% { transform: scale(1.12, .86); } 65% { transform: scale(.94, 1.08); } }
.beach .bh-mini { position: absolute; z-index: 6; pointer-events: none; }
.beach .bh-mini .bh-in { animation: bhBreath 3.2s ease-in-out infinite; transform-origin: 50% 100%; }
.beach .bh-mini .bh-in.hop { animation: bhHop .6s ease; }
@keyframes bhBreath { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.015, .985); } }
@keyframes bhHop { 35% { transform: translateY(-16%) scale(1.03); } 70% { transform: translateY(0) scale(.98, 1.02); } }
.beach .bh-popin { transform-box: fill-box; transform-origin: center; animation: bhPop .4s ease-out backwards; }
@keyframes bhPop { from { transform: scale(0); } 70% { transform: scale(1.15); } }
.beach .bh-held { z-index: 26 !important; }
.beach .bh-back { transition: transform .28s ease; }
/* sunscreen */
.beach .bh-sunchar { position: absolute; left: 6%; top: 3%; width: 88%; height: 97%; overflow: visible; touch-action: none; }
.beach .bh-sway { animation: bhBob 3s ease-in-out infinite; }
/* ice cream */
.beach .bh-icechar { position: absolute; left: 50%; top: 31%; width: 50%; height: 69%; overflow: visible; }
.beach .bh-icb { position: absolute; z-index: 9; touch-action: none; will-change: transform; }
.beach .bh-icb { transition: opacity .3s ease; }
.beach .bh-icb.bh-gone { opacity: 0; visibility: hidden; pointer-events: none; transition: opacity .3s ease, visibility 0s linear .3s; }
.beach .bh-icb .bh-in.wob { animation: bhWob .35s ease; }
.beach .bh-icb.grab { cursor: grab; }
.beach .bh-icb.glow:not(.bh-held) .bh-in { animation: bhBob 1s ease-in-out infinite; }
.beach .bh-icb.atmouth .bh-in { animation: bhWob .48s ease-in-out infinite; }
.beach .bh-scoopg { position: absolute; z-index: 25; pointer-events: none; }
.beach .bh-tub { cursor: grab; }
.beach .bh-tub .bh-mound { transform-box: fill-box; transform-origin: 50% 100%; }
.beach .bh-tub.on .bh-mound { animation: bhWig 1.6s ease-in-out infinite; }
.beach .bh-tub:nth-child(2n) .bh-mound { animation-delay: -.8s; }
.beach .bh-tub .bh-mound.dip { animation: bhWob .35s ease; }
@keyframes bhWig { 0%, 100% { transform: scale(1, 1); } 50% { transform: scale(1.05, 1.09); } }
/* sandcastle */
.beach .bh-grow { transform-box: fill-box; transform-origin: 50% 100%; animation: bhGrow .4s ease-out; }
.beach .bh-grow[data-k^="m"] { animation-name: bhFadeIn; }
@keyframes bhGrow { from { opacity: 0; transform: scale(.85); } }
@keyframes bhFadeIn { from { opacity: 0; } }
.beach .bh-plan { opacity: .3; transition: opacity .4s ease; animation: bhPlanIn .45s ease-out .5s backwards; pointer-events: none; }
.beach .bh-slots.ready .bh-plan { opacity: .45; }
.beach .bh-plan.bye { opacity: 0 !important; }
@keyframes bhPlanIn { from { opacity: 0; } }
.beach .bh-pile { transition: opacity .4s ease; }
.beach .bh-pile.bh-pgone { opacity: 0; pointer-events: none; }
.beach .bh-trail { transition: opacity .25s ease; }
.beach .bh-pile, .beach .bh-twr { transform-box: fill-box; transform-origin: 50% 100%; }
.beach .bh-pile.wob { animation: bhWob .35s ease; }
.beach .bh-slot { opacity: .6; }
.beach .bh-slot.on { animation: bhBlink 1s ease-in-out infinite; }
@keyframes bhBlink { 50% { opacity: 1; } }
.beach .bh-flip { animation: bhFlip .45s ease-in; }
@keyframes bhFlip { from { transform: translateY(-160px) rotate(180deg); } }
.beach .bh-lift { cursor: grab; }
.beach .bh-sfoam { animation: bhBob 3s ease-in-out infinite; }
/* shells */
.beach .bh-shell { position: absolute; z-index: 8; touch-action: none; cursor: grab; will-change: transform; transition: opacity .3s; }
.beach .bh-shell .bh-in { animation: bhBob 2.2s ease-in-out infinite; }
.beach .bh-shell:nth-of-type(2n) .bh-in { animation-delay: -1s; }
.beach .bh-shell.hidden { opacity: 0; pointer-events: none; }
.beach .bh-shell.wet .bh-in { opacity: .55; }
.beach .bh-swave { position: absolute; left: 0; top: 0; width: 100%; z-index: 2; pointer-events: none; will-change: transform; }
.beach .bh-swave svg { width: 100%; height: 100%; display: block; }
.beach .bh-sbucket { position: absolute; z-index: 5; }
.beach .bh-bin { position: relative; width: 100%; height: 84%; }
.beach .bh-bin > svg { position: relative; width: 100%; height: 100%; z-index: 1; overflow: visible; }
.beach .bh-bin.wob { animation: bhWob .35s ease; }
.beach .bh-sin { position: absolute; left: 12%; right: 12%; top: -6%; height: 44%; z-index: 0; }
.beach .bh-sin i { position: absolute; width: 36%; height: 46%; }
.beach .bh-sin svg { width: 100%; height: 100%; overflow: visible; }
.beach .bh-dots { display: flex; justify-content: center; gap: 5px; margin-top: 4px; }
.beach .bh-dots b { width: 13px; height: 13px; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 2px #f3c3dc; transition: background .2s, transform .2s; }
.beach .bh-dots b.on { background: #ff8fc7; transform: scale(1.15); }
/* snorkelling */
.beach .bh-dscene { position: absolute; inset: 0; overflow: hidden; touch-action: none; }
.beach .bh-dbg { position: absolute; inset: 0; width: 100%; height: 100%; }
.beach .bh-hide { position: absolute; width: 0; height: 0; z-index: 2; }
.beach .bh-hide svg { position: absolute; left: 0; top: 0; overflow: visible; }
.beach .bh-hide .h-a { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .7s ease, opacity .7s; }
.beach .bh-hide.weed .h-a { animation: bhSway 3s ease-in-out infinite; }
.beach .bh-hide.coral .h-a { animation: bhSway 4s ease-in-out infinite; }
.beach .bh-hide.weed.open .h-a { animation: none; transform: rotate(-38deg) scaleY(.8); }
.beach .bh-hide.rock.open .h-a { transform: translate(70px, 10px) rotate(28deg); }
.beach .bh-hide.mound.open .h-a { transform: scaleY(.2); opacity: .7; }
.beach .bh-hide.clam .h-a { transform-origin: 0 100%; }
.beach .bh-hide.clam.open .h-a { transform: rotate(-48deg); }
.beach .bh-hide.coral.open .h-a { animation: none; transform: translateX(-60px) rotate(-12deg); }
.beach .bh-hide .h-t { transition: opacity .3s; }
@keyframes bhSway { 0%, 100% { transform: rotate(-5deg); } 50% { transform: rotate(5deg); } }
.beach .bh-fish { position: absolute; left: 0; width: 58px; height: 38px; top: 28%; z-index: 1; animation: bhFishL 16s linear infinite; }
.beach .bh-fish svg { width: 100%; height: 100%; }
.beach .bh-fish.f2 { top: 46%; width: 44px; height: 30px; animation-duration: 22s; animation-delay: -9s; }
@keyframes bhFishL { from { transform: translateX(110vw); } to { transform: translateX(-90px); } }
.beach .bh-dbar { position: absolute; left: 50%; top: 10px; z-index: 5; transform: translateX(-50%); display: flex; gap: 6px; padding: 5px 8px; border-radius: 26px; background: rgba(255, 255, 255, .55); }
.beach .bh-dbar i { width: 40px; height: 40px; border-radius: 50%; background: rgba(255, 255, 255, .5); display: grid; place-items: center; opacity: .5; transition: opacity .3s, transform .3s; }
.beach .bh-dbar i svg { width: 78%; height: 78%; overflow: visible; filter: grayscale(1) brightness(1.4); }
.beach .bh-dbar i.got { opacity: 1; background: #fff; transform: scale(1.1); }
.beach .bh-dbar i.got svg { filter: none; }
.beach .bh-diver { position: absolute; left: 0; top: 0; z-index: 4; pointer-events: none; will-change: transform; }
.beach .bh-dbub { position: absolute; left: 0; top: 0; z-index: 3; width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, .9); background: rgba(255, 255, 255, .2); pointer-events: none; }
.beach .bh-tfly { position: absolute; z-index: 6; pointer-events: none; }
/* the beach hut */
.beach .bh-g-hut { background: linear-gradient(#f3e6ff, #ffe6f3); }
.beach .bh-rcurt { position: absolute; top: 0; bottom: 0; width: 15%; background: repeating-linear-gradient(90deg, #ff9fd0 0 18px, #ffb8dc 18px 36px); box-shadow: 0 0 14px rgba(150, 60, 120, .25); }
.beach .bh-rcurt.l { left: 0; border-radius: 0 0 40px 0; } .beach .bh-rcurt.r { right: 0; border-radius: 0 0 0 40px; }
.beach .bh-rmirror { position: absolute; left: 50%; top: 4%; width: min(56%, 360px); height: 64%; transform: translateX(-50%); border-radius: 50% 50% 46% 46% / 40% 40% 30% 30%; background: linear-gradient(160deg, #ffffff, #e3f4ff); border: 10px solid #ffd24a; box-shadow: 0 0 0 5px #e0a526; }
.beach .bh-rchar { position: absolute; left: 50%; top: 5%; width: min(60%, 380px); height: 63%; transform: translateX(-50%); overflow: visible; }
.beach .bh-rchar.twirl { animation: bhTwirl .7s ease-in-out; }
.beach .bh-rprev { position: absolute; left: 50%; top: 5%; width: min(60%, 380px); height: 63%; transform: translateX(-50%); overflow: visible; pointer-events: none; opacity: 0; transition: opacity .35s ease; }
.beach .bh-rprev.on { opacity: .38; transition-delay: .5s; }
.beach .bh-rprev.drag { opacity: .45; transition-delay: 0s; }
.beach .bh-rprev.near { opacity: .7; transition-delay: 0s; }
.beach .bh-xold { pointer-events: none; animation: bhXOut .35s ease forwards !important; }
@keyframes bhXOut { to { opacity: 0; } }
.beach .bh-rchar { touch-action: none; cursor: grab; }
@keyframes bhTwirl { 0% { transform: translateX(-50%) scaleX(1); } 25% { transform: translateX(-50%) scaleX(.05); } 50% { transform: translateX(-50%) scaleX(-1); } 75% { transform: translateX(-50%) scaleX(.05); } 100% { transform: translateX(-50%) scaleX(1); } }
.beach .bh-rrow { position: absolute; left: 0; right: 0; bottom: 0; height: 27%; display: flex; gap: 10px; align-items: center; padding: 0 14px; overflow-x: auto; overflow-y: hidden; touch-action: pan-x; background: rgba(255, 255, 255, .55); border-top: 4px solid #fff; scrollbar-width: none; }
.beach .bh-rrow::-webkit-scrollbar { display: none; }
.beach .bh-ri { flex: none; width: min(96px, 22vw); aspect-ratio: 1; border-radius: 22px; background: #fff; box-shadow: 0 4px 0 #f3c3dc; display: grid; place-items: center; position: relative; cursor: grab; }
.beach .bh-ri.acc { width: min(80px, 19vw); background: #f4fbff; box-shadow: 0 4px 0 #bfe0f5; }
.beach .bh-ri.on { box-shadow: 0 0 0 4px #ff8fc7, 0 4px 0 #f3c3dc; }
.beach .bh-rpic { width: 84%; height: 84%; transition: opacity .15s; animation: bhIdle 3s ease-in-out infinite; }
.beach .bh-ri:nth-child(2n) .bh-rpic { animation-delay: -1.4s; }
.beach .bh-rpic svg { width: 100%; height: 100%; overflow: visible; }
.beach .bh-rpic.lifted { opacity: .25; animation: none; }
.beach .bh-ghost { position: absolute; left: 0; top: 0; z-index: 40; pointer-events: none; filter: drop-shadow(0 10px 8px rgba(90, 40, 110, .3)); will-change: transform; }
.beach .bh-ghost[hidden] { display: none; }
.beach .bh-ghost svg { width: 100%; height: 100%; overflow: visible; }
.beach.land .bh-rchar, .beach.land .bh-rmirror, .beach.land .bh-rprev { left: 40%; }
@media (max-width: 430px) { .act.beach .steps { gap: 3px; margin-left: 0; } .act.beach .steps i { width: 32px; height: 32px; font-size: 17px; } .act.beach .steps i.done::after { margin: 20px 0 0 20px; font-size: 11px; } }
.lowfx .beach .bh-sun i, .lowfx .beach .bh-cloud, .lowfx .beach .bh-wv, .lowfx .beach .bh-foam svg, .lowfx .beach .bh-sign span, .lowfx .beach .bh-panel .tool > svg,
.lowfx .beach .bh-mini .bh-in:not(.hop), .lowfx .beach .bh-shell .bh-in, .lowfx .beach .bh-tub.on .bh-mound, .lowfx .beach .bh-hide .h-a, .lowfx .beach .bh-sway, .lowfx .beach .bh-sfoam, .lowfx .beach .bh-rpic, .lowfx .beach .bh-gull svg { animation: none !important; }
.lowfx .beach .bh-gull, .lowfx .beach .bh-fish { display: none; }
`);
})(window.TT);
