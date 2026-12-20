/* Twirl Town - the swimming pool (scene 'pool').
   A side view cut through the pool: a changing room, steps, a diving board, a water slide,
   rings on the bottom, a rubber ring, a beach ball and friends to play with, then a towel.
   Built for older tablets: the big picture is drawn once, people and toys are small SVG layers
   moved with CSS transforms, ripples and drops are short compositor animations. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, L, at } = TT.H;
  const shade = TT.shade, NS = 'http://www.w3.org/2000/svg';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();
  const EZ = { lin: u => u, io: u => (u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2), out: u => 1 - (1 - u) ** 2, in: u => u * u };

  /* ================= the world (all numbers are world units) ================= */
  const X0 = -300, Y0 = -500, VW = 1900, VH = 1400; // the drawn box
  const DECK = 440, SURF = 470, HD = 362, HW = 520, CS = .36; // floor, water line, hips standing / swimming, character scale
  const PL = 420, PR = 1100; // pool walls
  const floorY = x => (x < 700 ? 690 : x > 790 ? 780 : 690 + (x - 700));
  const CHUTE = [[594, 262], [702, 262], [724, 468], [842, 468]];
  const BOARD_Y = 330, BTIP = 1010, BSTAND = 1252; // hips on the board = BOARD_Y - 78
  const RING_X = [868, 958, 1046], RING_COL = ['#ff4d6d', '#ffd24a', '#5fc87a'];
  const TOWER = { x: 1062, y: 434 };
  const bez = (p, u) => { const v = 1 - u; return [0, 1].map(i => v * v * v * p[0][i] + 3 * v * v * u * p[1][i] + 3 * v * u * u * p[2][i] + u * u * u * p[3][i]); };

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
  const snd = {
    splash: n => { Noise.burst(1100, .25 + n * .08, .05 + n * .012, .6); Sfx.tone(170, .22, 'sine', .07, 0, .5); },
    giggle: () => [0, .12, .24].forEach((w, i) => Sfx.tone(820 + i * 130, .09, 'triangle', .07, w, 1.25)),
    boing: n => Sfx.tone(150 + n * 25, .28, 'sine', .12, 0, 2.2),
    whoosh: () => { Sfx.tone(700, .9, 'sine', .05, 0, .35); Noise.burst(2400, .9, .035, .5); },
    blub: () => Sfx.tone(rnd(500, 800), .07, 'sine', .05, 0, 1.7),
    hit: () => Sfx.tone(300, .1, 'triangle', .11, 0, 1.6),
    gasp: () => Sfx.tone(520, .15, 'sine', .07, 0, 1.5),
    stroke: () => Noise.burst(rnd(700, 1000), .18, .035, .8),
  };

  /* timers, tweens and one frame loop, all dropped when the scene is left */
  function session() {
    let alive = true, raf = 0;
    const ts = new Set(), anims = new Set();
    const s = {
      alive: () => alive,
      later(fn, ms) { const t = setTimeout(() => { ts.delete(t); if (alive) fn(); }, ms); ts.add(t); return t; },
      wait(ms) { return new Promise(r => s.later(r, ms)); },
      // run fn(u) every frame for ms (u eased 0..1), resolve at the end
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
  const act = TT.Act.scene('pool', { back: 'town', steps: ['👙', '💦', '🏊‍♀️', '🧖‍♀️'] });
  const stage = act.stage, sec = act.sec;

  /* ---------- the big picture, drawn once ---------- */
  function bgArt() {
    let s = `<defs>` +
      `<pattern id="plTile" width="36" height="36" patternUnits="userSpaceOnUse"><rect width="36" height="36" fill="#e4f6ff"/><path d="M0,1 H36 M1,0 V36" stroke="#c4e6f8" stroke-width="2.5"/></pattern>` +
      `<pattern id="plPTile" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#c8ecff"/><path d="M0,1 H28 M1,0 V28" stroke="#9fd8f7" stroke-width="2"/></pattern>` +
      `<pattern id="plGround" width="44" height="22" patternUnits="userSpaceOnUse"><rect width="44" height="22" fill="#fff0f6"/><path d="M0,1 H44 M1,0 V11 M23,11 V22 M0,11.5 H44" stroke="#f3cfe0" stroke-width="2"/></pattern>` +
      `<linearGradient id="plSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#e8f7ff"/></linearGradient>` +
      `<linearGradient id="plCeil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d9ff"/><stop offset="1" stop-color="#f7f1ff"/></linearGradient></defs>`;
    // ceiling with skylights (seen on tall phone screens), then the tiled wall
    s += `<rect x="-300" y="-500" width="1900" height="500" fill="url(#plCeil)"/>`;
    for (let x = -240; x < 1600; x += 300) s += `<rect x="${x}" y="-430" width="200" height="300" rx="26" fill="url(#plSky)" stroke="#fff" stroke-width="12"/>` + L(`M${x + 100},-430 V-130 M${x},-280 H${x + 200}`, '#fff', 8) + E(x + 60, -360, 30, 12, '#fff', '', 'opacity=".9"');
    s += `<rect x="-300" y="-26" width="1900" height="30" fill="#d9c7ff"/><rect x="-300" y="0" width="1900" height="452" fill="url(#plTile)"/>`;
    // big windows
    [[230, 1], [770, 0], [1200, 1]].forEach(([cx, sun]) => {
      s += `<rect x="${cx - 110}" y="36" width="220" height="180" rx="30" fill="url(#plSky)" stroke="#fff" stroke-width="12"/>`;
      if (sun) s += C(cx + 50, 84, 22, '#ffe066', '#ffc23a');
      s += E(cx - 40, 150, 40, 15, '#fff', '', 'opacity=".95"') + E(cx - 16, 140, 26, 16, '#fff', '', 'opacity=".95"') + L(`M${cx},36 V216 M${cx - 110},126 H${cx + 110}`, '#fff', 7);
    });
    // bunting
    const cols = ['#ff8fc7', '#ffd24a', '#7cc8ff', '#7de3c4', '#c9a7ff'];
    for (let x = -300, i = 0; x < 1600; x += 260) {
      s += L(`M${x},8 Q${x + 130},44 ${x + 260},8`, '#b48cd8', 3);
      for (let j = 1; j < 8; j++, i++) { const u = j / 8, px = x + 260 * u, py = 8 + 72 * u * (1 - u); s += P(`M${px - 11},${py} L${px + 11},${py} L${px},${py + 24}Z`, cols[i % 5], shade(cols[i % 5], -.25)); }
    }
    // the walkway along the back, and the cut through the floor
    s += `<rect x="-300" y="430" width="1900" height="22" fill="#ffffff"/><rect x="-300" y="450" width="1900" height="4" fill="#f3cfe0"/>`;
    // inside the pool: tiled back wall down to the floor
    const pool = `M${PL},452 L${PR},452 L${PR},780 L790,780 L700,690 L${PL},690 Z`;
    s += `<path d="${pool}" fill="url(#plPTile)"/>`;
    s += `<path d="M${PL},${SURF} L${PR},${SURF} L${PR},780 L790,780 L700,690 L${PL},690 Z" fill="#59b9f2" opacity=".28"/>`;
    s += `<rect x="770" y="768" width="300" height="7" rx="3" fill="#3c8fdc" opacity=".45"/><rect x="1040" y="740" width="7" height="34" rx="3" fill="#3c8fdc" opacity=".45"/>`;
    // ground cut either side and under the pool
    s += `<rect x="-300" y="454" width="${PL + 300}" height="446" fill="url(#plGround)"/><rect x="${PR}" y="454" width="${1600 - PR}" height="446" fill="url(#plGround)"/>`;
    s += `<path d="M${PL},690 L700,690 L790,780 L${PR},780 L${PR},900 L${PL},900 Z" fill="url(#plGround)"/>`;
    s += `<path d="M${PL},452 L${PL},690 L700,690 L790,780 L${PR},780 L${PR},452" fill="none" stroke="#5aaee8" stroke-width="7" stroke-linejoin="round"/>`;
    // coping on both edges
    s += `<rect x="372" y="428" width="56" height="18" rx="9" fill="#fff" stroke="#b9def5" stroke-width="3"/><rect x="${PR - 8}" y="428" width="56" height="18" rx="9" fill="#fff" stroke="#b9def5" stroke-width="3"/>`;
    // steps down into the shallow end, with a rail
    [[PL, 510, 45], [PL + 45, 570, 45], [PL + 90, 630, 45]].forEach(([x, y, w], i) => {
      s += `<rect x="${x}" y="${y}" width="${PL + 135 - x}" height="${690 - y}" fill="#f4fbff" stroke="#8fcdf2" stroke-width="3"/><rect x="${x}" y="${y}" width="${w}" height="7" fill="#7cc8ff"/>`;
    });
    s += L('M392,436 L392,392 Q392,374 410,374 L428,374 Q446,374 456,394 L546,592', '#8f9bb5', 10) + L('M392,436 L392,392 Q392,374 410,374 L428,374 Q446,374 456,394 L546,592', '#eef3fb', 5);
    // ladder at the deep end
    s += L(`M1130,436 L1130,392 Q1130,374 1112,374 L1098,374 Q1082,374 1082,392 L1082,640`, '#8f9bb5', 10) + L(`M1130,436 L1130,392 Q1130,374 1112,374 L1098,374 Q1082,374 1082,392 L1082,640`, '#eef3fb', 5) + L('M1082,520 L1099,520 M1082,570 L1099,570 M1082,620 L1099,620', '#8f9bb5', 6);
    // lane rope floating along the back
    for (let x = PL + 10, i = 0; x < PR - 6; x += 15, i++) s += E(x, SURF - 3, 7, 5, i % 4 < 2 ? '#ff4d6d' : '#ffffff', i % 4 < 2 ? '#c2283e' : '#c9d6e6', 'stroke-width="1.5"');
    // changing room with a swimsuit sign
    s += `<rect x="6" y="236" width="172" height="204" rx="10" fill="#ffd6ea" stroke="#e58fb8" stroke-width="5"/>`;
    s += [[22, 256], [150, 256], [22, 396], [150, 396]].map(([x, y]) => at(TT.HEART, x + 6, y, 14, '#ff9fd0')).join('');
    s += `<path d="M-8,246 Q92,168 192,246Z" fill="#ff9fd0" stroke="#e0559c" stroke-width="5" stroke-linejoin="round"/>`;
    s += `<rect x="54" y="314" width="72" height="128" rx="8" fill="#6f4a86" stroke="#e58fb8" stroke-width="4"/>`;
    s += C(90, 280, 24, '#fff', '#e58fb8', 'stroke-width="4"') + `<text x="90" y="292" text-anchor="middle" font-size="30">👙</text>`;
    // bench with folded towels and a rubber duck
    s += `<rect x="196" y="400" width="96" height="12" rx="6" fill="#ffb38a" stroke="#d9804f" stroke-width="3"/>` + L('M206,412 L206,440 M282,412 L282,440', '#d9804f', 6);
    [['#ff8fc7', 380], ['#7cc8ff', 388], ['#ffd24a', 396]].forEach(([c, y], i) => { s += `<rect x="${206 + i * 3}" y="${y - 6}" width="${58 - i * 6}" height="12" rx="6" fill="${c}" stroke="${shade(c, -.25)}" stroke-width="2.5"/>`; });
    // (the rubber duck on the bench is its own little bobbing layer)
    // water slide on the walkway
    s += L('M708,354 L708,440', '#9aa6bd', 10) + L('M708,354 L708,440', '#e8eef8', 5);
    s += L('M528,440 L528,226 M570,440 L570,226', '#ff8a3d', 8);
    for (let y = 418; y > 250; y -= 28) s += L(`M528,${y} L570,${y}`, '#ff8a3d', 6);
    s += `<rect x="506" y="255" width="98" height="12" rx="5" fill="#ffb366" stroke="#e07a2a" stroke-width="3"/>` + L('M510,255 L510,222 Q510,214 518,214 L560,214', '#ff8a3d', 6);
    const chute = 'M592,262 C700,262 722,468 842,468';
    s += L(chute, '#e0a526', 32) + L(chute, '#ffd24a', 26) + L(chute, '#fff0a8', 10) + L(chute, '#ff8fc7', 4, 'stroke-dasharray="12 14"');
    // lifeguard chair with a sun umbrella
    s += L('M878,440 L896,302 M934,440 L916,302', '#c9d2e3', 11) + L('M878,440 L896,302 M934,440 L916,302', '#fff', 6) + L('M884,398 L929,398 M889,356 L923,356', '#fff', 6);
    s += `<rect x="880" y="290" width="58" height="13" rx="5" fill="#ff4d6d" stroke="#c2283e" stroke-width="3"/><rect x="920" y="238" width="16" height="58" rx="6" fill="#ff4d6d" stroke="#c2283e" stroke-width="3"/>`;
    s += L('M928,240 L928,110', '#9aa6bd', 5) + P('M866,120 Q928,62 990,120 Z', '#ffffff', '#e05a7a', 'stroke-width="3"') + P('M886,120 Q902,84 928,76 Q912,94 908,120Z M928,76 Q954,84 970,120 L948,120 Q944,94 928,76Z', '#ff8fc7', '');
    s += C(888, 384, 15, 'none', '#ff4d6d', 'stroke-width="9"') + C(888, 384, 15, 'none', '#fff', 'stroke-width="9" stroke-dasharray="8 15.5"');
    // ring tower for the rings she brings up
    s += E(TOWER.x, 438, 20, 6, '#c9a7ff', '#8b5cf6', 'stroke-width="3"') + L(`M${TOWER.x},438 L${TOWER.x},386`, '#8b5cf6', 6) + C(TOWER.x, 382, 7, '#ffd24a', '#d4a017');
    // diving board stand and ladder (the board itself bends, so it is its own layer)
    s += `<rect x="1160" y="338" width="46" height="102" rx="8" fill="#7cc8ff" stroke="#4a96f0" stroke-width="4"/>`;
    s += L('M1262,440 L1262,300 Q1262,288 1250,288 M1294,440 L1294,300 Q1294,288 1282,288', '#9aa6bd', 8) + L('M1262,440 L1262,300 Q1262,288 1250,288 M1294,440 L1294,300 Q1294,288 1282,288', '#eef3fb', 4);
    for (let y = 420; y > 340; y -= 24) s += L(`M1262,${y} L1294,${y}`, '#9aa6bd', 5);
    // pool noodles and a plant
    [['#ff8fc7', -8], ['#7de3c4', 0], ['#ffd24a', 8]].forEach(([c, a], i) => { s += `<rect x="${1318 + i * 16}" y="300" width="15" height="140" rx="7.5" fill="${c}" stroke="${shade(c, -.25)}" stroke-width="3" transform="rotate(${a} ${1325 + i * 16} 440)"/>`; });
    s += `<path d="M1396,440 L1392,396 L1440,396 L1436,440Z" fill="#ff9a8a" stroke="#d96a5a" stroke-width="3"/>` + [[-40, -70], [-10, -90], [24, -80], [44, -50]].map(([dx, dy]) => L(`M1416,396 Q${1416 + dx * .4},${396 + dy * .7} ${1416 + dx},${396 + dy}`, '#4caf50', 9)).join('');
    s += `<path d="M-180,440 L-184,396 L-136,396 L-140,440Z" fill="#c9a7ff" stroke="#8b5cf6" stroke-width="3"/>` + [[-40, -70], [-10, -90], [24, -80], [44, -50]].map(([dx, dy]) => L(`M-160,396 Q${-160 + dx * .4},${396 + dy * .7} ${-160 + dx},${396 + dy}`, '#4caf50', 9)).join('');
    return s;
  }

  const wave = (w, n, a) => { let d = `M0,8`; for (let i = 0; i < n; i++) d += ` q${w / 4},${-a} ${w / 2},0 t${w / 2},0`; return d; };
  stage.innerHTML = `<div class="pl-cam">` +
    `<svg class="pl-bg" viewBox="${X0} ${Y0} ${VW} ${VH}" preserveAspectRatio="none">${bgArt()}</svg>` +
    `<div class="pl-dglow"></div>` +
    `<svg class="pl-door" viewBox="0 0 72 128" preserveAspectRatio="none"><rect x="2" y="2" width="68" height="124" rx="7" fill="#c9a7ff" stroke="#8b5cf6" stroke-width="4"/><rect x="12" y="14" width="48" height="40" rx="8" fill="#e3d4ff"/>${at(TT.HEART, 36, 84, 18, '#ff8fc7', '#d0569a', 2)}<circle cx="58" cy="70" r="5" fill="#ffd24a"/></svg>` +
    `<svg class="pl-board" viewBox="990 296 320 74" preserveAspectRatio="none"><path class="pl-bpath" fill="#4ab0ff" stroke="#2a7fd0" stroke-width="3.5" stroke-linejoin="round"/><path class="pl-bline" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/></svg>` +
    `<div class="pl-duck"><svg viewBox="0 0 106 106">${P('M10,56 Q16,64 24,62 Q22,92 56,92 Q90,92 92,66 Q93,52 80,50 Q70,58 54,56 Q34,56 10,56Z', '#ffd84a', '#d4a017', 'stroke-width="6"') + C(68, 34, 19, '#ffd84a', '#d4a017', 'stroke-width="6"') + P('M84,36 Q99,36 98,42 Q94,48 82,44Z', '#ff9a3c', '#d4701a') + C(73, 30, 3.6, '#2b2330')}</svg></div>` +
    `<div class="pl-swbar"><i></i><b>⭐</b></div><div class="pl-meter"><svg viewBox="-20 -20 40 40"><circle r="15" fill="rgba(255,255,255,.9)" stroke="#ffd6ec" stroke-width="6"/><circle class="pl-mfill" r="15" fill="none" stroke="#ff6fb5" stroke-width="6" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90)"/></svg><b></b></div>` +
    `<div class="pl-dots"><i></i><i></i><i></i><i></i><i></i></div>` +
    `<div class="pl-sprites"></div>` +
    `<svg class="pl-water" viewBox="${PL} ${SURF} ${PR - PL} ${790 - SURF}" preserveAspectRatio="none"><path d="M${PL},${SURF} L${PR},${SURF} L${PR},780 L790,780 L700,690 L${PL},690 Z" fill="#1e94e0" opacity=".5"/>` +
    `<path d="M480,540 L520,520 M610,600 L660,575 M820,560 L880,530 M960,650 L1010,625 M700,520 L730,505" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".22"/></svg>` +
    `<div class="pl-surf"><svg class="pl-wv a" viewBox="0 0 1360 16" preserveAspectRatio="none"><path d="${wave(40, 34, 5)}" fill="none" stroke="#fff" stroke-width="3" opacity=".85"/></svg><svg class="pl-wv b" viewBox="0 0 1360 16" preserveAspectRatio="none"><path d="${wave(40, 34, 3)}" fill="none" stroke="#bfe8ff" stroke-width="2.5" transform="translate(0 3)"/></svg></div>` +
    `<div class="pl-cue"></div><div class="pl-fxl"></div><div class="pl-eml"></div></div>` +
    `<div class="pl-tray"></div>`;
  const cam = stage.querySelector('.pl-cam'), bgSvg = cam.querySelector('.pl-bg'), doorEl = cam.querySelector('.pl-door'), dglow = cam.querySelector('.pl-dglow');
  const boardEl = cam.querySelector('.pl-board'), bpath = boardEl.querySelector('.pl-bpath'), bline = boardEl.querySelector('.pl-bline');
  const swbar = cam.querySelector('.pl-swbar'), swfill = swbar.querySelector('i'), meter = cam.querySelector('.pl-meter'), mfill = meter.querySelector('.pl-mfill'), dotsEl = cam.querySelector('.pl-dots');
  // a small ring that fills up while she is dried or tickled, so progress is always visible
  let meterAt = null;
  function showMeter(p, emo, x, y) {
    if (x != null) { meterAt = [x, y]; pw(meter, x - 26, y - 26, 52, 52); }
    if (emo != null && meter.lastChild.textContent !== emo) meter.lastChild.textContent = emo;
    mfill.setAttribute('stroke-dashoffset', (100 - Math.max(0, Math.min(1, p)) * 100).toFixed(1));
    meter.classList.add('on');
  }
  const hideMeter = () => meter.classList.remove('on');
  // swimming a length: a bar along the top of the water fills up towards the star at the far wall
  let swStart = 0;
  function placeSwbar() { const a = Math.min(swStart, swimTarget), b = Math.max(swStart, swimTarget); pw(swbar, a - 10, SURF - 74, b - a + 20, 16); swbar.classList.toggle('rev', swimTarget < swStart); }
  const swimProg = x => Math.max(0, Math.min(1, Math.abs(x - swStart) / Math.max(1, Math.abs(swimTarget - swStart))));
  const sprL = cam.querySelector('.pl-sprites'), waterEl = cam.querySelector('.pl-water'), surfEl = cam.querySelector('.pl-surf');
  const duck = cam.querySelector('.pl-duck');
  const cue = cam.querySelector('.pl-cue'), fxL = cam.querySelector('.pl-fxl'), emL = cam.querySelector('.pl-eml'), tray = stage.querySelector('.pl-tray');

  /* ---------- camera: world units to screen ---------- */
  let k = .7, camTx = 0, camTy = 0, camX = 650, land = false, trayH = 84;
  const toStage = (x, y) => ({ x: camTx + (x - X0) * k, y: camTy + (y - Y0) * k });
  function toWorld(cx, cy) { const r = stage.getBoundingClientRect(); return { x: (cx - r.left - camTx) / k + X0, y: (cy - r.top - camTy) / k + Y0 }; }
  function pw(el, x, y, w, h) { el.style.left = ((x - X0) * k) + 'px'; el.style.top = ((y - Y0) * k) + 'px'; if (w != null) { el.style.width = (w * k) + 'px'; el.style.height = (h * k) + 'px'; } }

  /* ---------- sprites: little SVG layers moved by transform ---------- */
  // the outer div is moved every frame; the svg inside is free for glows, wiggles and rubbing
  function sprite(svg, w, h, px = w / 2, py = h / 2) { const el = document.createElement('div'); el.className = 'pl-spr'; el.appendChild(svg); sprL.appendChild(el); return { el, svg, w, h, px, py, x: 0, y: 0, rot: 0, sx: 1, sy: 1, bob: 0, seed: Math.random() * 6, last: '', hide: false }; }
  function size(sp) { sp.el.style.width = (sp.w * k) + 'px'; sp.el.style.height = (sp.h * k) + 'px'; sp.el.style.transformOrigin = `${sp.px * k}px ${sp.py * k}px`; sp.last = ''; }
  function place(sp, t) {
    const y = sp.y + (sp.bob ? Math.sin(t / 650 + sp.seed) * sp.bob : 0);
    const tr = `translate3d(${((sp.x - X0 - sp.px) * k).toFixed(1)}px,${((y - Y0 - sp.py) * k).toFixed(1)}px,0) rotate(${sp.rot.toFixed(1)}deg) scale(${sp.sx.toFixed(3)},${sp.sy.toFixed(3)})`;
    if (tr !== sp.last) { sp.el.style.transform = tr; sp.last = tr; }
  }
  // a little squash and stretch when something is used (on the inner svg, never the moved layer)
  function react(sp) {
    const el = sp.svg || sp; if (!el.animate || document.documentElement.classList.contains('lowfx')) return;
    try { el.animate([{ scale: '1 1' }, { scale: '1.22 .8', offset: .3 }, { scale: '.9 1.1', offset: .6 }, { scale: '1 1' }], { duration: 420, easing: 'ease-out' }); } catch (_) { }
  }
  const svgEl = (vb, inner, cls) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', cls); s.innerHTML = inner; return s; };

  // toys
  const torus = (rx, ry, w, c, c2) => E(0, 0, rx, ry, 'none', shade(c, -.25), `stroke-width="${w + 3}"`) + E(0, 0, rx, ry, 'none', c, `stroke-width="${w}"`) + (c2 ? E(0, 0, rx, ry, 'none', c2, `stroke-width="${w}" stroke-dasharray="${rx * .55} ${rx * .55}"`) : '') + E(-rx * .4, -ry * .75, rx * .25, ry * .22, '#fff', '', 'opacity=".7"');
  const ringArt = c => torus(19, 7, 6.5, c);
  const rings = RING_COL.map((c, i) => { const sp = sprite(svgEl('-26 -13 52 26', ringArt(c), 'pl-ring'), 52, 26); sp.c = c; sp.i = i; return sp; });
  const ballArt = (() => { const cs = ['#ff4d6d', '#ffffff', '#ffd24a', '#ffffff', '#4ab0ff', '#ffffff']; let s = C(0, 0, 20, '#fff', '#c9a7c8', 'stroke-width="2.5"'); cs.forEach((c, i) => { const a1 = i / 6 * Math.PI * 2, a2 = (i + 1) / 6 * Math.PI * 2; s += `<path d="M0,0 L${(Math.cos(a1) * 19).toFixed(1)},${(Math.sin(a1) * 19).toFixed(1)} A19,19 0 0 1 ${(Math.cos(a2) * 19).toFixed(1)},${(Math.sin(a2) * 19).toFixed(1)}Z" fill="${c}"/>`; }); return s + C(0, 0, 20, 'none', '#b07aa8', 'stroke-width="2.5"') + C(0, 0, 4.5, '#fff', '#c9a7c8') + E(-8, -10, 5, 3, '#fff', '', 'opacity=".8"'); })();
  const ball = sprite(svgEl('-24 -24 48 48', ballArt, 'pl-ball'), 48, 48);
  const POOLRING = { c: '#ff8fc7', a: '#ffffff' };
  const pring = sprite(svgEl('-46 -18 92 36', torus(36, 12, 12, POOLRING.c, POOLRING.a), 'pl-pring'), 92, 36);

  /* ---------- people ---------- */
  const AW = 420 * CS, AH = 640 * CS, APX = 210 * CS, APY = 360 * CS;
  const actors = [];
  function makeActor(uid, getLook) {
    const a = sprite(svgEl('-60 -20 420 640', '', 'pl-act'), AW, AH, APX, APY);
    Object.assign(a, { uid, getLook, face: 1, pose: 'stand', ph: 0, expr: null, base: null, flashT: 0, arms: true, ring: null, hold: null, puff: false, wet: false, towel: false, stroke: null, auto: true, armKey: '', legKey: '', mv: 0, q: 1 });
    actors.push(a); return a;
  }
  const ringBack = r => `<ellipse cx="150" cy="322" rx="96" ry="30" fill="none" stroke="${shade(r.c, -.25)}" stroke-width="34"/><ellipse cx="150" cy="322" rx="96" ry="30" fill="none" stroke="${r.c}" stroke-width="29"/>`;
  const ringFront = r => `<path d="M54,322 A96,30 0 0 0 246,322" fill="none" stroke="${shade(r.c, -.25)}" stroke-width="34"/><path d="M54,322 A96,30 0 0 0 246,322" fill="none" stroke="${r.c}" stroke-width="29"/><path d="M54,322 A96,30 0 0 0 246,322" fill="none" stroke="${r.a}" stroke-width="29" stroke-dasharray="40 46"/>` + E(98, 338, 16, 5, '#fff', '', 'opacity=".6"');
  function armsArt(sk, hold) {
    const d = shade(sk, -0.22);
    const one = h => `<path d="M0,0 L0,88" fill="none" stroke="${d}" stroke-width="22.4" stroke-linecap="round"/><path d="M0,0 L0,88" fill="none" stroke="${sk}" stroke-width="18" stroke-linecap="round"/>` + C(0, 98, 12.5, sk, d) + h;
    return `<g class="armL" transform="translate(117 236) rotate(12)">${one('')}</g><g class="armR" transform="translate(183 236) scale(-1 1) rotate(12)">${one(hold ? `<g transform="translate(0 116)">${torus(40, 15, 13, hold)}</g>` : '')}</g>`;
  }
  const wetArt = () => [[90, 228, 1], [212, 246, .9], [104, 120, .7], [198, 112, .75], [150, 70, .8]].map(([x, y, s]) => `<path d="M${x},${y - 12 * s} Q${x + 7 * s},${y} ${x},${y + 6 * s} Q${x - 7 * s},${y} ${x},${y - 12 * s}Z" fill="#a8dcff" stroke="#4aa8e8" stroke-width="2"/>`).join('') + L('M112,92 Q132,80 156,79 M170,84 Q190,88 200,100', '#ffffff', 4, 'opacity=".55"');
  function puffArt(sk) {
    const d = shade(sk, -0.22);
    return `<g class="pl-puff" display="none">` + E(150, 185, 18, 9, sk, '') + E(110, 176, 18, 16, sk, d) + E(190, 176, 18, 16, sk, d) + E(110, 178, 10, 6, '#ff8fb1', '', 'opacity=".5"') + E(190, 178, 10, 6, '#ff8fb1', '', 'opacity=".5"') + E(150, 188, 5, 4.5, '#c0566e', '#a0405a', 'stroke-width="1.6"') + `</g>`;
  }
  // each drop fades on its own as the towel rubs, so drying shows bit by bit
  function wetFade(a) { const p = a.dryP || 0, n = a.wetEls ? a.wetEls.length : 0; for (let i = 0; i < n; i++) { const o = Math.max(0, Math.min(1, 1 - (p * (n + 1) - i))).toFixed(2); if (a.wetEls[i]._o !== o) { a.wetEls[i]._o = o; a.wetEls[i].setAttribute('opacity', o); } } }
  // the towel fades in when it is wrapped round her (a redraw carries on the same fade)
  const towelArt = (age = 1e4) => {
    const bumps = [[86, 136], [93, 115], [106, 99], [122, 89], [140, 84], [160, 84], [178, 89], [194, 99], [207, 115], [214, 136]].map(([x, y]) => C(x, y, 6, '#ffb8dc', '#d0569a', 'stroke-width="1.8"')).join('');
    return `<g class="pl-towel" style="animation-delay:-${Math.min(400, Math.max(0, age)).toFixed(0)}ms">` + bumps + P('M82,142 C72,40 228,40 218,142 C206,104 186,84 150,82 C114,84 94,104 82,142Z', '#ff9fd0', '#d0569a', 'stroke-width="3"') +
      P('M96,214 Q150,196 204,214 L214,420 Q150,436 86,420 Z', '#ff9fd0', '#d0569a', 'stroke-width="3"') + L('M92,380 Q150,394 208,380', '#ffffff', 7, 'opacity=".85"') + L('M90,398 Q150,412 210,398', '#c9a7ff', 5) + L('M92,96 Q150,58 208,96', '#ffffff', 6, 'opacity=".85"') + `</g>`;
  };
  // redraw her with the old picture fading out on top (hair dries softly instead of snapping)
  function xActor(a) {
    const old = a.svg.querySelector('.pl-rig'), c = old && old.cloneNode(true);
    drawActor(a);
    const now = a.svg.querySelector('.pl-rig');
    if (c && now) { c.classList.add('pl-xout'); now.after(c); setTimeout(() => c.remove(), 520); }
  }
  function drawActor(a) {
    const st = a.getLook();
    a.arms = TT.isSwim(st);
    let s = a.ring ? ringBack(a.ring) : '';
    s += `<g class="pl-rig${a.arms ? ' noarms' : ''}">${TT.renderRig(st, { expr: a.expr }, a.uid)}</g>`;
    if (a.wet && !st.outfit.hat) s += `<g class="pl-wet">${wetArt()}</g>`;
    if (a.ring) s += ringFront(a.ring);
    if (a.over) s += a.over();
    if (a.arms) s += armsArt(st.skin, a.hold);
    s += puffArt(st.skin);
    if (a.towel) s += towelArt(now() - (a.towelT || 0));
    // taking the towel off: the old one fades away instead of vanishing
    const oldT = !a.towel && a.svg.querySelector('.pl-towel:not(.pl-tout)');
    a.svg.innerHTML = s;
    if (oldT) { oldT.classList.add('pl-tout'); oldT.style.animationDelay = '0ms'; a.svg.appendChild(oldT); setTimeout(() => oldT.remove(), 380); }
    a.wetEls = a.svg.querySelectorAll('.pl-wet > *'); if (a.wet) wetFade(a);
    a.rigEl = a.svg.querySelector('.pl-rig'); a.aL = a.svg.querySelector('.armL'); a.aR = a.svg.querySelector('.armR'); a.puffEl = a.svg.querySelector('.pl-puff');
    a.armKey = ''; a.legKey = ''; if (a.over) { a.pupils = a.svg.querySelectorAll('.pupil'); a.eyeKey = ''; }
    if (a.puff) a.puffEl.setAttribute('display', 'inline');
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
      case 'climb': a.ph += dt * 8; lp = a.ph; la = 1; l = 158 + 16 * Math.sin(a.ph); r = 158 - 16 * Math.sin(a.ph); break;
      case 'tread': l = r = 64; break;
      case 'swim': {
        a.ph += dt * 12; lp = a.ph; la = .7; l = r = 46;
        if (a.auto && !a.stroke && (!a.nextStroke || t > a.nextStroke)) { a.stroke = { arm: a.lastArm = 1 - (a.lastArm || 0), t0: t }; a.nextStroke = t + 520; }
        if (a.stroke) { const u = (t - a.stroke.t0) / 480; if (u >= 1) a.stroke = null; else { const v = 46 + 140 * Math.sin(Math.PI * u); if (a.stroke.arm) r = v; else l = v; } }
        break;
      }
      case 'cheer': l = r = 150 + 12 * Math.sin(t / 70); break;
      case 'wave': l = 16; r = 150 + 24 * Math.sin(t / 90); break;
      case 'up': l = r = 170; break;
      case 'tuck': l = r = -28; break;
      case 'float': l = r = 74; break;
      case 'hold': l = 30; r = 148; break;
      case 'hit': l = 40; r = 160; break;
      case 'slide': l = r = 128; break;
      case 'bounce': l = r = 96; break;
      case 'point': l = 18; r = a.pointA || 90; break;
    }
    if (a.arms && a.aL) {
      const kk = Math.round(l) + ',' + Math.round(r);
      if (kk !== a.armKey) { a.armKey = kk; a.aL.setAttribute('transform', `translate(117 236) rotate(${Math.round(l)})`); a.aR.setAttribute('transform', `translate(183 236) scale(-1 1) rotate(${Math.round(r)})`); }
    }
    if (a.rigEl) { const kk = la ? Math.round(lp * 12) + ':' + la : '0'; if (kk !== a.legKey) { a.legKey = kk; TT.poseRig(a.rigEl, lp, la); } }
  }
  // move an actor (a newer move on the same actor takes over)
  function moveTo(a, to, ms, pose, ez = EZ.io) {
    if (pose) a.pose = pose;
    const id = ++a.mv, f = { x: a.x, y: a.y, rot: a.rot };
    const tx = to.x != null ? to.x : a.x, ty = to.y != null ? to.y : a.y, tr = to.rot != null ? to.rot : a.rot;
    if (to.x != null && Math.abs(tx - f.x) > 2 && to.keepFace !== true) a.face = tx > f.x ? 1 : -1;
    return ses.anim(ms, u => { if (a.mv !== id) return; a.x = f.x + (tx - f.x) * u; a.y = f.y + (ty - f.y) * u; a.rot = f.rot + (tr - f.rot) * u; }, ez);
  }
  function arcTo(a, x1, y1, h, ms, rot1, pose) {
    if (pose) a.pose = pose;
    const id = ++a.mv, x0 = a.x, y0 = a.y, r0 = a.rot;
    return ses.anim(ms, u => { if (a.mv !== id) return; a.x = x0 + (x1 - x0) * u; a.y = y0 + (y1 - y0) * u - h * 4 * u * (1 - u); a.rot = r0 + (rot1 - r0) * u; }, EZ.lin);
  }
  const headTop = a => ({ x: a.x, y: a.y - 116 * (a.sy || 1) });

  /* ---------- her ---------- */
  const wetCol = c => (TT.isG(c) ? c : shade(c, -0.3));
  function myLook() {
    const st = S(), o = Object.assign({}, st.outfit), swim = TT.isSwim(st);
    if (swim) { o.shoes = null; o.socks = null; o.jacket = null; o.hand = null; }
    const look = Object.assign({}, st, { outfit: o });
    if (me.wet && !o.hat && (me.dryLvl || 0) < 3) look.hair = { style: st.hair.style, color: wetCol(st.hair.color) };
    return look;
  }
  const me = makeActor('plme', myLook);
  me.el.classList.add('pl-me');
  const ownRing = () => { const h = S().outfit.hand, it = h && TT.ITEMS[h]; return TT.isSwim(S()) && it && it.shape === 'swimring' ? { c: TT.isG(it.c1) ? '#ff8fc7' : it.c1, a: TT.isG(it.c2) ? '#ffffff' : it.c2 } : null; };
  const waterY = () => (me.ring ? 480 : HW);

  /* ---------- the lifeguard on her high chair ---------- */
  const LG_SEAT = { x: 906, y: 292 };
  const rgb = h => (typeof h === 'string' && /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : null);
  const colD = (a, b) => { const x = rgb(a), y = rgb(b); return x && y ? x.reduce((s, v, i) => s + (v - y[i]) ** 2, 0) : 1e9; };
  const nearestItem = (ids, c, shapes) => ids.filter(id => !shapes || shapes.includes(TT.ITEMS[id].shape)).sort((a, b) => colD(TT.ITEMS[a].c1, c) - colD(TT.ITEMS[b].c1, c))[0] || null;
  let lgLook = null;
  function guardLook() {
    if (lgLook) return lgLook;
    const C2 = TT.CATALOG, red = '#e8323f';
    const o = { top: null, bottom: null, jacket: null, shoes: null, socks: null, neck: null, hand: null, eyewear: null, back: null, hairacc: null,
      dress: nearestItem(C2.swim, red, ['sporty', 'classic', 'tankini']) || nearestItem(C2.swim, red) || C2.swim[0], hat: nearestItem(C2.hat, red, ['cap']) };
    lgLook = { skin: TT.SKINS[6], eyes: TT.EYES[0], hair: { style: 'ponytail', color: '#3a2418' }, makeup: { shadow: null, blush: null, lips: '#c9706a', lashes: 'natural', sticker: null }, nails: { shape: 'round', list: [0, 1, 2, 3, 4].map(() => ({ c: '#ff5e6e', art: null, gem: null })) }, outfit: o };
    return lgLook;
  }
  // white cross, whistle on a lanyard, sunglasses up on her cap, red rescue float
  const guardArt = () =>
    `<rect x="64" y="236" width="24" height="122" rx="12" fill="#ff3b3b" stroke="#b81d2a" stroke-width="3"/><path d="M68,262 H84 M68,330 H84" stroke="#fff" stroke-width="5"/><path d="M76,236 Q60,214 92,212" fill="none" stroke="#ffd24a" stroke-width="3"/>` +
    `<path d="M120,256 h6 v-6 h6 v6 h6 v6 h-6 v6 h-6 v-6 h-6 Z" fill="#ffffff" stroke="#c2283e" stroke-width="1.4" stroke-linejoin="round"/>` +
    `<path d="M139,214 Q150,246 161,214" fill="none" stroke="#ffd24a" stroke-width="3"/>` +
    `<g class="pl-wh"><rect x="141" y="244" width="18" height="11" rx="5" fill="#dfe6f0" stroke="#7d8aa0" stroke-width="2"/><rect x="157" y="246" width="8" height="6" rx="2" fill="#dfe6f0" stroke="#7d8aa0" stroke-width="1.6"/><circle cx="147" cy="249.5" r="2.2" fill="#7d8aa0"/></g>` +
    `<g transform="translate(0 -6)">` + E(130, 108, 13, 9, '#2b2330', '#111', 'stroke-width="2"') + E(170, 108, 13, 9, '#2b2330', '#111', 'stroke-width="2"') + L('M143,107 Q150,103 157,107', '#111', 3) + E(126, 105, 4, 2.4, '#fff', '', 'opacity=".6"') + E(166, 105, 4, 2.4, '#fff', '', 'opacity=".6"') + `</g>`;
  const lg = makeActor('pllg', guardLook);
  lg.over = guardArt; lg.el.classList.add('pl-lg');
  const DIGITS = ['0️⃣', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
  const HINT_EMO = { door: '👙', getin: '💦', 'board-pull': '🤸‍♀️', 'board-off': '💦', slide: '🛝', toss: '🏅', float: '💦', ball: '🏐', towel: '🧖‍♀️', out: '🧖‍♀️', swim: '🏊‍♀️', board: '🤸‍♀️', rings: '⭕' };
  function lgReset() {
    lg.mv++; Object.assign(lg, { x: LG_SEAT.x, y: LG_SEAT.y, rot: 0, sx: 1, sy: 1, face: -1, pose: 'stand', expr: null, base: null, flashT: 0, bob: 0, zone: 'chair', busy: false, pointT: 0, turnT: 0, patrolT: now() + 15000, eyeKey: '' });
    drawActor(lg);
  }
  // only speak up when she's on screen (a cloud far from her would point at nobody)
  const lgSeen = () => { const p = toStage(lg.x, lg.y); return p.x > 10 && p.x < stW - 10; };
  const onChair = () => lg.zone === 'chair' && !lg.busy;
  // reactions from the chair
  function lgSay(emo, ms = 1600) { ses.later(() => { if (!lgSeen()) return; bubble(lg, emo, { ms }); if (onChair()) { lg.pose = 'cheer'; ses.later(() => { if (lg.pose === 'cheer') lg.pose = 'stand'; }, 900); } }, 250); }
  function lgPoint(wx, wy, ms = 2600) {
    if (lg.busy) return;
    const dx = wx - lg.x, dy = wy - (lg.y - 60);
    lg.face = dx >= 0 ? 1 : -1; lg.turnT = now() + ms;
    lg.pointA = clamp(Math.atan2(Math.abs(dx), dy) * 180 / Math.PI, 20, 170); lg.pose = 'point';
    clearTimeout(lg.pointT); lg.pointT = ses.later(() => { if (lg.pose === 'point') lg.pose = 'stand'; }, ms);
  }
  // a gentle whistle and a pointing arm towards the changing room
  function lgWhistle() {
    const wh = lg.svg.querySelector('.pl-wh');
    if (wh) { wh.classList.remove('blow'); void wh.getBoundingClientRect(); wh.classList.add('blow'); ses.later(() => wh.classList.remove('blow'), 700); }
    Sfx.tone(1900, .09, 'sine', .04); ses.later(() => Sfx.tone(2100, .12, 'sine', .04), 140);
    if (lgSeen()) think(lg, '👙', 2200); lgPoint(90, 370);
  }
  function lgTap() {
    lg.taps = (lg.taps || 0) + 1;
    if (lg.taps % 2) { const wh = lg.svg.querySelector('.pl-wh'); if (wh) { wh.classList.remove('spin'); void wh.getBoundingClientRect(); wh.classList.add('spin'); } Sfx.tone(1600, .06, 'sine', .04); flash(lg, 'happy', 900); }
    else { bubble(lg, '👍'); flash(lg, 'happy', 1200); if (!lg.busy) { lg.pose = 'wave'; ses.later(() => { if (lg.pose === 'wave') lg.pose = 'stand'; }, 1200); } }
  }
  // she points at the next thing with a little thought cloud
  function lgHelp(key, el, to) {
    if (lg.busy || roomOpen) return;
    let p = null;
    if (el === me.svg && to) p = typeof to === 'function' ? to() : null;
    if (!p) { const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(); p = { x: r.left + r.width / 2 - sr.left, y: r.top + r.height / 2 - sr.top }; }
    const w = { x: (p.x - camTx) / k + X0, y: (p.y - camTy) / k + Y0 };
    lgPoint(w.x, w.y);
    const emo = HINT_EMO[key] || HINT_EMO[key.replace(/^tray-/, '')] || (key.startsWith('swim') ? '🏊‍♀️' : key.startsWith('ring') ? '⭕' : null);
    if (emo && lgSeen()) think(lg, emo, 2000);
  }
  // now and then: a wave, or a walk along the side and back up
  async function lgPatrol() {
    lg.busy = true; lg.pose = 'climb';
    await moveTo(lg, { y: HD, keepFace: true }, 900, 'climb', EZ.lin); lg.zone = 'deck';
    const x1 = me.x < 820 ? rnd(980, 1000) : rnd(700, 760);
    await moveTo(lg, { x: x1 }, Math.abs(x1 - lg.x) / 150 * 1000, 'walk', EZ.lin);
    lg.pose = 'stand'; lg.face = me.x > lg.x ? 1 : -1; await ses.wait(1400);
    await moveTo(lg, { x: LG_SEAT.x }, Math.abs(LG_SEAT.x - lg.x) / 150 * 1000, 'walk', EZ.lin);
    await moveTo(lg, { y: LG_SEAT.y, keepFace: true }, 900, 'climb', EZ.lin);
    lg.zone = 'chair'; lg.pose = 'stand'; lg.busy = false; lg.patrolT = now() + rnd(22000, 32000);
  }
  function lgTick() {
    ses.later(lgTick, rnd(3200, 4800));
    if (lg.busy || roomOpen || lg.pose === 'point') return;
    if (now() > lg.patrolT && !drag) { lgPatrol(); return; }
    if (Math.random() < .3) { lg.face = me.x > lg.x ? 1 : -1; lg.pose = 'wave'; flash(lg, 'happy', 1200); ses.later(() => { if (lg.pose === 'wave') lg.pose = 'stand'; }, 1300); }
  }
  // every frame: she watches the girl (turns, eyes follow, a small scanning lean)
  function lgFrame(t) {
    if (!lg.busy && lg.pose !== 'point' && t > lg.turnT) { const dx = me.x - lg.x; if (Math.abs(dx) > 60 && Math.sign(dx) !== lg.face) { lg.face = Math.sign(dx); lg.turnT = t + 900; } }
    lg.rot = lg.busy ? 0 : Math.sin(t / 1700) * 2.2;
    if (!lg.pupils) return;
    const px = clamp((me.x - lg.x) / 160, -1, 1) * 3.2 * lg.face, py = clamp((me.y - 60 - (lg.y - 120)) / 220, -1, 1) * 2.2;
    const key = Math.round(px * 2) + ',' + Math.round(py * 2);
    if (key !== lg.eyeKey) { lg.eyeKey = key; const tr = `translate(${(Math.round(px * 2) / 2)} ${(Math.round(py * 2) / 2)})`; lg.pupils.forEach(p => p.setAttribute('transform', tr)); }
  }

  /* ---------- friends (a copy of each look, in swimwear) ---------- */
  let friends = [];
  function friendLook(f, i) {
    const lk = JSON.parse(JSON.stringify(f.look)), C2 = TT.CATALOG;
    const pick = (cat, shape, j) => { const l = C2[cat].filter(id => TT.ITEMS[id].shape === shape); return l.length ? l[j % l.length] : null; };
    Object.assign(lk.outfit, { top: null, bottom: null, jacket: null, shoes: null, socks: null, hand: null, neck: null, back: null, dress: C2.swim[(i * 5 + 3 + TT.FRIENDS.indexOf(f)) % C2.swim.length] });
    if (i === 0) lk.outfit.eyewear = pick('eyewear', 'goggles', i + 1);
    if (i === 1) { lk.outfit.hat = pick('hat', 'swimcap', i); lk.outfit.hairacc = null; }
    return lk;
  }
  function makeFriends() {
    friends.forEach(fr => { fr.a.el.remove(); actors.splice(actors.indexOf(fr.a), 1); });
    const pool = TT.FRIENDS.slice().sort(() => Math.random() - .5).slice(0, 3);
    friends = pool.map((f, i) => {
      const lk = friendLook(f, i), a = makeActor('plf' + i, () => lk);
      const fr = { f, a, role: ['swim', 'ball', 'slide'][i], invite: null, until: 0, busy: false };
      if (i === 2) a.ring = { c: '#7cc8ff', a: '#ffffff' };
      return fr;
    });
    sprL.appendChild(me.el); // she is always in front
  }
  function placeFriends() {
    friends.forEach(fr => {
      const a = fr.a; a.mv++; a.rot = 0; a.sx = 1; a.sy = 1; a.expr = a.base = null; a.flashT = 0; a.hold = null; a.puff = false;
      if (fr.role === 'swim') { a.x = 640; a.y = HW; a.pose = 'tread'; a.bob = 3; a.face = -1; }
      if (fr.role === 'ball') { a.x = 1000; a.y = HW; a.pose = 'tread'; a.bob = 3; a.face = -1; }
      if (fr.role === 'slide') { a.x = 468; a.y = HD; a.pose = 'stand'; a.bob = 0; a.face = 1; }
      a.zone = fr.role === 'slide' ? 'deck' : 'water';
      fr.invite = null; fr.busy = false; drawActor(a);
    });
  }
  const pal = fr => { if (!fr) return; const sc = S().school || (S().school = { stars: {}, pals: {} }); sc.pals = sc.pals || {}; sc.pals[fr.f.id] = (+sc.pals[fr.f.id] || 0) + 1; A.save(); };

  /* ---------- bubbles: thought clouds and reactions ---------- */
  function bubble(a, emo, opt = {}) {
    const h = headTop(a), b = TT.emote(emL, emo, (h.x - X0) * k, (h.y - Y0) * k, opt);
    const r = b.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    let dx = 0; if (r.left < sr.left + 6) dx = sr.left + 6 - r.left; else if (r.right > sr.right - 6) dx = sr.right - 6 - r.right;
    if (dx) { const sp = b.querySelector('span'); sp.style.translate = dx + 'px 0'; const p1 = b.querySelector('.p1'); if (p1) p1.style.translate = dx / 3 + 'px 0'; }
    return b;
  }
  const think = (a, emo, ms = 2400) => bubble(a, emo, { think: true, ms });

  /* ---------- particles (capped) ---------- */
  function fx(cls, x, y, frames, ms, ease = 'ease-out') {
    if (fxL.childElementCount >= 36) return null;
    const d = document.createElement('i'); d.className = 'pl-fx ' + cls;
    d.style.left = ((x - X0) * k) + 'px'; d.style.top = ((y - Y0) * k) + 'px';
    fxL.appendChild(d);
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
  function bubbleUp(x, y) { fx('bub', x + rnd(-6, 6), y, [{ transform: T(0, 0, .5), opacity: .95 }, { transform: T(rnd(-12, 12), Math.max(10, SURF - y - 6) * -1, 1), opacity: .7, offset: .9 }, { transform: T(rnd(-12, 12), (SURF - y) * -1, 1.2), opacity: 0 }], 900 + (y - SURF) * 2.5, 'ease-in'); }

  /* ---------- the diving board bends ---------- */
  const board = { dip: 0, v: 0, rest: 0, last: '' };
  function drawBoard() {
    const y = BOARD_Y, dp = board.dip, key = dp.toFixed(1); if (key === board.last) return; board.last = key;
    bpath.setAttribute('d', `M1296,${y} L1296,${y + 14} L1200,${y + 14} Q1100,${(y + 14 + dp * .35).toFixed(1)} ${BTIP},${(y + 14 + dp).toFixed(1)} Q${BTIP - 8},${(y + 7 + dp).toFixed(1)} ${BTIP},${(y + dp).toFixed(1)} Q1100,${(y + dp * .35).toFixed(1)} 1200,${y} Z`);
    bline.setAttribute('d', `M1286,${y + 5} L1200,${y + 5} Q1100,${(y + 5 + dp * .35).toFixed(1)} ${BTIP + 10},${(y + 5 + dp).toFixed(1)}`);
  }
  const boardHips = () => BOARD_Y - 78 + board.dip * .85;

  /* ================= tray of pool activities ================= */
  const pic = (vb, s) => `<svg viewBox="${vb}">${s}</svg>`;
  const TRAY = [
    ['swim', '🏊‍♀️'],
    ['board', pic('0 0 60 60', `<rect x="6" y="40" width="48" height="12" rx="6" fill="#7cc8ff"/><path d="M8,40 q5,-4 10,0 t10,0 t10,0 t10,0 t10,0" fill="none" stroke="#fff" stroke-width="3"/><rect x="40" y="16" width="10" height="24" rx="3" fill="#7cc8ff" stroke="#4a96f0" stroke-width="2.5"/><path d="M52,14 L14,14 Q8,14 8,19 L52,19Z" fill="#4ab0ff" stroke="#2a7fd0" stroke-width="2.5" stroke-linejoin="round"/>` + L('M16,26 Q12,32 18,36', '#ff8fc7', 3) + C(14, 8, 3, '#ffd24a'))],
    ['slide', '🛝'],
    ['rings', pic('-30 -30 60 60', `<rect x="-28" y="-28" width="56" height="56" rx="12" fill="#bfe6ff"/>` + `<g transform="translate(-12 14) scale(.62)">${ringArt('#ff4d6d')}</g><g transform="translate(12 16) scale(.62)">${ringArt('#ffd24a')}</g><g transform="translate(0 3) scale(.62)">${ringArt('#5fc87a')}</g>` + C(-10, -12, 4, '#fff', '#7cc8ff') + C(-3, -20, 2.6, '#fff', '#7cc8ff') + C(10, -14, 3, '#fff', '#7cc8ff'))],
    ['float', '🛟'],
    ['ball', pic('-26 -26 52 52', ballArt)],
  ];
  tray.innerHTML = TRAY.map(([id, art]) => `<button class="pl-tb" data-a="${id}" aria-label="${id}"><span>${art}</span><i class="pl-ok">${TT.icon('check')}</i></button>`).join('');
  const tb = id => tray.querySelector(`[data-a="${id}"]`);

  /* ================= tools: towel and water squirter ================= */
  const towelPic = pic('0 0 100 100', `<rect x="6" y="30" width="88" height="58" rx="16" fill="#ff9fd0" stroke="#d0569a" stroke-width="3"/><rect x="6" y="46" width="88" height="7" fill="#ffffff" opacity=".9"/><rect x="6" y="64" width="88" height="5" fill="#c9a7ff"/><path d="M10,32 Q50,18 90,32 L90,42 Q50,30 10,42Z" fill="#ffb8dc" stroke="#d0569a" stroke-width="3" stroke-linejoin="round"/>` + [16, 30, 44, 58, 72, 86].map(x => C(x, 88, 3.4, '#ff9fd0', '#d0569a', 'stroke-width="1.6"')).join(''));
  const squirtPic = pic('0 0 100 100', `<path d="M30,52 Q30,26 58,26 L80,26 Q94,26 94,40 L94,56 Q94,66 82,66 L66,66 L62,90 Q61,96 54,96 L46,96 Q40,96 42,88 L46,66 Q30,66 30,52Z" fill="#7cc8ff" stroke="#2a7fd0" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="6" y="38" width="28" height="12" rx="5" fill="#ffd24a" stroke="#d4a017" stroke-width="3"/><rect x="58" y="10" width="20" height="18" rx="7" fill="#ff8fc7" stroke="#d0569a" stroke-width="3"/>` + C(70, 44, 9, '#fff', '#2a7fd0') + C(72, 44, 4, '#2b2330') + L('M52,62 Q56,72 52,80', '#2a7fd0', 3) + E(46, 34, 8, 3, '#fff', '', 'opacity=".7"'));
  const oTowel = { html: towelPic, cls: 'pl-towelt', x: 0, y: 0, w: 84, h: 84, grab: [.5, .55] };
  const oSquirt = { html: squirtPic, cls: 'pl-squirt', x: 0, y: 0, w: 84, h: 84, grab: [.6, .5] };
  let squirting = null;
  let towelRoute = false;
  oTowel.down = () => { towel.classList.remove('glow'); if (!busy && me.zone === 'water' && me.wet) { stopMode(); towelRoute = true; run(async () => { await toDeck(330); towelRoute = false; }); } };
  oTowel.move = (p, d) => rubTowel(p, d);
  oTowel.up = () => { stopRub(); return false; };
  oSquirt.down = p => { squirt.classList.remove('glow'); squirting = p; };
  oSquirt.move = p => { squirting = p; };
  oSquirt.up = () => { squirting = null; setSquirtFlip(false); return false; };
  const towel = TT.Act.tool(stage, oTowel), squirt = TT.Act.tool(stage, oSquirt);
  // mirror the squirter about the finger so its nozzle faces her (turns smoothly, never upside down)
  const sqPic = squirt.querySelector('svg');
  sqPic.style.transformOrigin = '60% 50%'; sqPic.style.transition = 'transform .25s ease';
  function setSquirtFlip(on) { squirt._flip = on; sqPic.style.transform = on ? 'scaleX(-1)' : ''; }

  /* ================= changing room ================= */
  const room = document.createElement('div'); room.className = 'pl-room'; room.hidden = true;
  room.innerHTML = `<div class="pl-rcurt l"></div><div class="pl-rcurt r"></div><div class="pl-rmirror"></div>` +
    `<svg class="pl-rchar" viewBox="40 16 220 566" preserveAspectRatio="xMidYMid meet"></svg><svg class="pl-rprev" viewBox="40 16 220 566" preserveAspectRatio="xMidYMid meet"></svg>` +
    `<div class="pl-rrow"></div><button class="btn-round pl-rx" aria-label="Close">${TT.icon('close')}</button><button class="pl-rok" aria-label="Done">${TT.icon('check')}</button>`;
  stage.appendChild(room);
  const rchar = room.querySelector('.pl-rchar'), rprev = room.querySelector('.pl-rprev'), rrow = room.querySelector('.pl-rrow'), rok = room.querySelector('.pl-rok');
  /* A faded copy of her wearing the item sits right on her: before she has a swimsuit it shows the first one,
     while an item is dragged it shows that one, a bit stronger once it is over her. Same body, so only the item shows. */
  let prevId = null;
  function preview(id, cls) {
    if (id !== prevId) {
      prevId = id;
      if (id) {
        const st = JSON.parse(JSON.stringify(S())), it = TT.ITEMS[id], o = st.outfit;
        if (it.cat === 'swim') { o.dress = id; o.top = null; o.bottom = null; } else o[it.slot] = id;
        rprev.innerHTML = TT.renderCharacter(st, { expr: room.happy ? 'happy' : null });
      }
    }
    rprev.classList.remove('on', 'drag', 'near');
    if (id && cls) rprev.classList.add(cls);
  }
  function restPreview() { if (roomOpen && !TT.isSwim(S())) { const f = rrow.querySelector('.pl-ri.suit'); preview(f && f.dataset.id, 'on'); } else preview(prevId, null); }
  // swap her picture smoothly: the old one fades out on top of the new one
  function xfade() { const old = rchar.cloneNode(true); old.classList.remove('twirl'); old.classList.add('pl-xold'); rchar.after(old); setTimeout(() => old.remove(), 380); }
  const roomItems = () => {
    const C2 = TT.CATALOG, sh = (cat, s) => C2[cat].filter(id => TT.ITEMS[id].shape === s);
    return [...C2.swim, ...sh('eyewear', 'goggles'), ...sh('hat', 'swimcap'), ...sh('hand', 'swimring')];
  };
  let roomBuilt = false;
  function buildRoom() {
    rrow.innerHTML = roomItems().map(id => `<div class="pl-ri${TT.ITEMS[id].cat === 'swim' ? ' suit' : ' acc'}" data-id="${id}"><div class="pl-rpic">${TT.thumb(TT.drawItemFlat(TT.ITEMS[id]))}</div></div>`).join('');
    roomBuilt = true;
  }
  function drawRoom() {
    rchar.innerHTML = TT.renderCharacter(S(), { expr: room.happy ? 'happy' : null });
    const o = S().outfit;
    rrow.querySelectorAll('.pl-ri').forEach(el => { const id = el.dataset.id; el.classList.toggle('on', Object.values(o).includes(id)); });
    rok.classList.toggle('ready', TT.isSwim(S()));
  }
  function wear(id) {
    const it = TT.ITEMS[id], o = S().outfit;
    if (it.cat === 'swim') { o.dress = id; o.top = null; o.bottom = null; }
    else o[it.slot] = o[it.slot] === id ? null : id;
    A.save();
    room.happy = true; preview(prevId, null);
    // a swimsuit: she twirls and the new suit is on by the time she turns side-on; anything else cross-fades
    if (it.cat === 'swim') { rchar.classList.remove('twirl'); void rchar.getBoundingClientRect(); rchar.classList.add('twirl'); ses.later(() => { if (roomOpen) drawRoom(); }, 170); Sfx.sparkle(); Noise.burst(1800, .4, .03, .6); }
    else { xfade(); drawRoom(); Sfx.pop(); }
    const r = rchar.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + r.height * .4, 14);
    if (TT.isSwim(S())) { rok.classList.add('glow'); } else ses.later(restPreview, 450);
    lastAct = now() - 2500;
  }
  // drag only a copy of the picture onto her; a tap shows how
  let rdrag = null;
  const ghost = document.createElement('div'); ghost.className = 'pl-ghost'; room.appendChild(ghost);
  rrow.addEventListener('pointerdown', e => {
    const it = e.target.closest('.pl-ri'); if (!it) return;
    Sfx.init(); TT.Act.unhint(); lastAct = now();
    rdrag = { it, id: it.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, touch: e.pointerType === 'touch' };
    if (!rdrag.touch) e.preventDefault();
  });
  function startGhost(e) {
    const d = rdrag; d.on = true;
    const pc = d.it.querySelector('.pl-rpic'), r = pc.getBoundingClientRect();
    ghost.innerHTML = pc.innerHTML; ghost.style.width = r.width * 1.25 + 'px'; ghost.style.height = r.height * 1.25 + 'px'; ghost.hidden = false;
    pc.classList.add('lifted'); Sfx.pop();
    preview(d.id, 'drag');
    try { d.it.setPointerCapture(d.pid); } catch (_) { }
    moveGhost(e);
  }
  function moveGhost(e) {
    const rr = room.getBoundingClientRect(), w = ghost.offsetWidth, h = ghost.offsetHeight;
    ghost.style.transform = `translate3d(${e.clientX - rr.left - w / 2}px,${e.clientY - rr.top - h / 2 - TT.lift(e)}px,0)`;
    rdrag.cx = e.clientX; rdrag.cy = e.clientY - TT.lift(e);
    const r = rchar.getBoundingClientRect(), near = rdrag.cx > r.left + r.width * .15 && rdrag.cx < r.right - r.width * .15 && rdrag.cy > r.top && rdrag.cy < r.bottom;
    if (near !== rdrag.near) { rdrag.near = near; rprev.classList.toggle('near', near); }
  }
  rrow.addEventListener('pointermove', e => {
    const d = rdrag; if (!d || e.pointerId !== d.pid) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) { if (d.touch ? (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) : Math.hypot(dx, dy) > 6) startGhost(e); else return; }
    e.preventDefault(); moveGhost(e);
  });
  function endRDrag(e, cancel) {
    const d = rdrag; if (!d || e.pointerId !== d.pid) return; rdrag = null;
    const pc = d.it.querySelector('.pl-rpic'); pc.classList.remove('lifted'); ghost.hidden = true;
    const r0 = rchar.getBoundingClientRect(), wearIt = !cancel && d.on && d.cx > r0.left + r0.width * .15 && d.cx < r0.right - r0.width * .15 && d.cy > r0.top && d.cy < r0.bottom;
    if (!wearIt) restPreview();
    if (cancel) return;
    if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 12) wear(d.id); return; } // a tap puts it on
    const r = rchar.getBoundingClientRect();
    if (d.cx > r.left + r.width * .15 && d.cx < r.right - r.width * .15 && d.cy > r.top && d.cy < r.bottom) wear(d.id); else Sfx.whoosh();
  }
  rrow.addEventListener('pointerup', e => endRDrag(e, false));
  rrow.addEventListener('pointercancel', e => endRDrag(e, true));
  room.querySelector('.pl-rx').addEventListener('click', () => { Sfx.tap(); closeRoom(); });
  rok.addEventListener('click', () => { Sfx.tap(); closeRoom(); });

  /* ================= state ================= */
  let mode = 'deck', busy = false, gotIn = false, dried = false, finished = false, lastAct = 0, done = new Set(), roomOpen = false;
  let swimDir = 1, swimTarget = 0, lastSwipe = 0, bounces = 0, air = false, hits = 0, hitDebt = 0, volleys = 0, partner = null, ballFly = false, ringsGot = 0;

  function run(fn) {
    busy = true; TT.Act.unhint(); updateUI();
    return fn().then(() => { busy = false; updateUI(); lastAct = now() - 2000; }, err => { busy = false; updateUI(); console.error(err); });
  }
  function progress() {
    const plays = [...done].filter(d => d !== 'towel').length;
    const st = !TT.isSwim(S()) ? 0 : !gotIn ? 1 : plays < 2 ? 2 : !dried ? 3 : 4;
    act.step(st);
    if (st === 4 && !finished) { finished = true; act.finish(); }
  }
  function doneAct(id, fr) {
    done.add(id); TT.Needs.bump('fun', 8); TT.Needs.bump('energy', -3);
    const b = tb(id); if (b) b.classList.add('done');
    if (fr) pal(fr);
    progress(); Sfx.sparkle();
    const p = toStage(me.x, me.y - 80), r = stage.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, 12);
  }
  function updateUI() {
    const swim = TT.isSwim(S());
    tray.classList.toggle('show', swim && !roomOpen);
    const lock = busy || !!drag || ['board', 'slideTop', 'ringToss'].includes(mode);
    tray.querySelectorAll('.pl-tb').forEach(b => b.classList.toggle('off', lock));
    swbar.classList.toggle('on', mode === 'swim');
    if (mode !== 'float' && !me.towel) hideMeter();
    dglow.classList.toggle('on', !swim && !busy && !roomOpen);
    towel.classList.toggle('off', !me.wet || me.towel); if (!me.wet) towel.classList.remove('glow');
    squirt.classList.toggle('pl-hide', mode !== 'float');
    dotsEl.classList.toggle('on', mode === 'board');
  }
  function showCue(kind, x, y) {
    cue.className = 'pl-cue on ' + kind;
    cue.innerHTML = kind === 'lr' ? TT.icon('left') + TT.icon('right') : TT.icon('right');
    pw(cue, x - 45, y - 30, 90, 60);
  }
  const hideCue = () => { cue.className = 'pl-cue'; };

  /* ================= getting around ================= */
  async function walkTo(x) {
    if (me.zone === 'air') me.zone = 'deck';
    const d = Math.abs(x - me.x); if (d < 2 && Math.abs(me.y - HD) < 2) { me.pose = 'stand'; return; }
    await moveTo(me, { x, y: HD }, d / 230 * 1000, 'walk', EZ.lin); me.pose = 'stand';
  }
  async function swimTo(x, a = me) {
    const d = Math.abs(x - a.x); if (d < 3) { a.pose = 'tread'; return; }
    a.bob = 0; a.auto = true;
    await moveTo(a, { x, y: a === me ? waterY() : HW, rot: 0 }, d / 170 * 1000, 'swim', EZ.lin); a.pose = 'tread'; a.bob = 3;
  }
  function getWet() { me.dryLvl = 0; me.dryP = 0; dryAmt = 0; if (!me.wet) { me.wet = true; drawActor(me); updateUI(); } }
  async function toWater() {
    if (me.zone === 'water') return;
    me.bob = 0;
    if (me.x > 760) {
      await walkTo(1126); me.face = -1;
      await moveTo(me, { x: 1094, y: 420, keepFace: true }, 500, 'climb', EZ.lin);
      getWet(); splash(1080, 1);
      await moveTo(me, { x: 1050, y: waterY() }, 600, 'tread');
    } else {
      await walkTo(395); me.face = 1;
      await moveTo(me, { x: 442, y: 432 }, 420, 'walk', EZ.lin);
      await moveTo(me, { x: 487, y: 492 }, 420, 'walk', EZ.lin); getWet(); ripple(500);
      await moveTo(me, { x: 532, y: 552 }, 420, 'walk', EZ.lin);
      await moveTo(me, { x: 580, y: waterY() }, 500, 'tread');
    }
    inWater();
  }
  function inWater() {
    me.zone = 'water'; me.pose = me.ring && mode === 'float' ? 'float' : 'tread'; me.bob = 3; me.rot = 0; me.diving = false;
    if (mode === 'deck') mode = 'water';
    if (!gotIn) { gotIn = true; progress(); flash(me, 'happy', 1200); bubble(me, '😆💦'); friends.forEach(fr => { if (fr.a.zone === 'water' && !fr.busy) friendWave(fr); }); }
  }
  async function toDeck(x) {
    hideCue();
    if (me.zone === 'water') {
      me.bob = 0;
      if (x > 760) {
        await swimTo(1052); me.face = 1;
        await moveTo(me, { x: 1094, y: 420, keepFace: true }, 650, 'climb', EZ.lin);
        await moveTo(me, { x: 1128, y: HD }, 350, 'walk');
      } else {
        await swimTo(585); me.face = -1;
        await moveTo(me, { x: 532, y: 552 }, 380, 'walk');
        await moveTo(me, { x: 487, y: 492 }, 380, 'walk', EZ.lin);
        await moveTo(me, { x: 442, y: 432 }, 380, 'walk', EZ.lin);
        await moveTo(me, { x: 395, y: HD }, 380, 'walk', EZ.lin);
      }
      me.zone = 'deck'; me.bob = 0; me.rot = 0; if (mode === 'water') mode = 'deck';
    }
    await walkTo(x);
  }
  function stopMode() {
    hideCue();
    if (tossRing) { const r = tossRing; tossRing = null; const n = ringsGot++, x0 = r.x, y0 = r.y, y1 = TOWER.y - 6 - n * 11; ses.anim(320, u => { r.x = x0 + (TOWER.x - x0) * u; r.y = y0 + (y1 - y0) * u; }, EZ.out); r.svg.classList.remove('glow'); if (rings.every(x => x.got)) done.add('rings'); }
    hideRingGhost();
    if (holdRing) { holdRing.got = false; holdRing.hide = false; holdRing = null; me.hold = null; drawActor(me); }
    if (me.puff) setPuff(me, false);
    if (mode === 'float') {
      if (me.ring === POOLRING) { me.ring = null; pring.hide = false; pring.x = clamp(me.x + 60, PL + 60, PR - 60); pring.y = SURF + 2; }
      me.ring = me.ring || ownRing(); me.pose = 'tread'; squirting = null; setExpr(me, null); drawActor(me);
      if (me.zone === 'water') me.y = waterY();
    }
    rings.forEach(r => r.svg.classList.remove('glow')); ball.svg.classList.remove('glow');
    mode = me.zone === 'water' ? 'water' : 'deck'; updateUI();
  }

  /* ================= 1. arriving and changing ================= */
  async function arrive() {
    me.face = 1;
    await walkTo(TT.isSwim(S()) ? 330 : 300);
    if (!TT.isSwim(S())) askSuit(); else { bubble(me, '😍'); flash(me, 'happy', 1000); }
  }
  function askSuit() { think(me, '👙❓', 2800); dglow.classList.add('on'); }
  async function goRoom() {
    stopMode();
    await toDeck(92); me.face = 1;
    doorEl.classList.add('open'); Sfx.whoosh();
    me.el.classList.add('fade');
    await ses.wait(450);
    roomOpen = true; mode = 'room'; dglow.classList.remove('on');
    if (!roomBuilt) buildRoom();
    room.happy = false; drawRoom(); clearTimeout(room._t); room.classList.remove('pl-out'); room.hidden = false; rok.classList.toggle('glow', TT.isSwim(S()));
    prevId = null; restPreview();
    requestAnimationFrame(() => TT.fitThumbs(rrow));
    rrow.scrollLeft = 0; updateUI(); lastAct = now() - 2500;
  }
  function closeRoom() {
    if (!roomOpen) return;
    // the room fades away while she steps out
    roomOpen = false; room.classList.add('pl-out'); clearTimeout(room._t); room._t = setTimeout(() => { if (!roomOpen) { room.hidden = true; room.classList.remove('pl-out'); } }, 320);
    ghost.hidden = true; TT.Act.unhint(); mode = 'deck'; preview(null, null);
    me.ring = ownRing(); me.towel = false;
    drawActor(me); updateUI();
    run(async () => {
      me.el.classList.remove('fade'); await ses.wait(350); doorEl.classList.remove('open');
      await walkTo(330);
      if (TT.isSwim(S())) { flash(me, 'happy', 1400); bubble(me, '😍'); me.pose = 'cheer'; await ses.wait(900); me.pose = 'stand'; progress(); }
      else askSuit();
    });
  }

  /* ================= 2. getting in: drag her in (or onto the steps) ================= */
  const squash = a => ses.anim(260, u => { a.sy = 1 - .14 * Math.sin(Math.PI * u); }, EZ.lin).then(() => { a.sy = 1; });
  // put her down on the deck or the walkway
  async function fallTo(x) {
    const d = Math.abs(HD - me.y);
    await moveTo(me, { x: clamp(x, -60, 1380), y: HD, rot: 0, keepFace: true }, 160 + d * 1.6, 'up', EZ.in);
    me.zone = 'deck'; me.pose = 'stand'; me.bob = 0; me.rot = 0; me.diving = false; if (mode !== 'room') mode = 'deck';
    await squash(me);
  }
  // let go over the water: a jump with a splash as big as the drop
  async function fallIn() {
    me.zone = 'water'; me.bob = 0;
    if (me.y > SURF + 20) { await surface(); return; }
    const h = Math.max(0, SURF - me.y);
    await moveTo(me, { y: SURF + 40, rot: 0, keepFace: true }, 180 + h * 1.4, 'up', EZ.in);
    getWet(); splash(me.x, clamp(1 + h / 70, 1, 5)); if (h > 30) lgSay('👍');
    for (let i = 0; i < 4; i++) bubbleUp(me.x + rnd(-20, 20), me.y + rnd(0, 40));
    await moveTo(me, { y: waterY() }, 420, 'tread', EZ.out);
    inWater();
  }
  // put down on the steps: she walks down into the shallow end
  async function stepsDown() {
    me.zone = 'deck'; me.face = 1;
    await moveTo(me, { x: 442, y: 432, rot: 0, keepFace: true }, 300, 'walk', EZ.out);
    await moveTo(me, { x: 487, y: 492 }, 400, 'walk', EZ.lin); getWet(); ripple(500);
    await moveTo(me, { x: 532, y: 552 }, 400, 'walk', EZ.lin);
    await moveTo(me, { x: 580, y: waterY() }, 480, 'tread');
    inWater();
  }
  // let go under the water: she comes back up, with any ring she grabbed
  async function surface() {
    me.zone = 'water'; me.bob = 0;
    const deep = me.y - waterY();
    if (Math.abs(deep) > 6 || Math.abs(me.rot) > 5) await moveTo(me, { y: waterY(), rot: 0, keepFace: true }, 300 + Math.max(0, deep) * 2.2, 'tread', EZ.out);
    me.diving = false;
    if (me.puff) { setPuff(me, false); snd.gasp(); splash(me.x, 1); }
    inWater();
    if (holdRing) showRing();
  }

  /* ================= dragging her about ================= */
  let holdRing = null, tossRing = null;
  const inPoolX = x => x > PL + 28 && x < PR - 28;
  function grabMe(w) {
    if (mode === 'float' || mode === 'ball') stopMode();
    hideCue(); me.mv++; me.bob = 0; me.auto = true; me.stroke = null; me.sy = 1;
    const d = { kind: 'me', ox: w.x - me.x, oy: w.y - me.y, from: me.zone, lx: me.x, wasIn: me.zone === 'water', asked: false };
    me.zone = 'air'; me.pose = 'up'; flash(me, 'happy', 700); Sfx.pop();
    return d;
  }
  function dragMe(w) {
    const d = drag, swim = TT.isSwim(S());
    const x = clamp(w.x - d.ox, -100, 1390);
    let y = Math.max(140, w.y - d.oy);
    // head first near the bottom, so keep her head off the floor
    y = inPoolX(x) && swim ? Math.min(y, floorY(x) - 78 - 48 * Math.min(1, Math.abs(me.rot) / 150)) : Math.min(y, HD);
    if (!swim && inPoolX(x) && !d.asked) { d.asked = true; think(me, '👙❓', 1800); dglow.classList.add('on'); lgWhistle(); }
    if (Math.abs(x - d.lx) > 4 && !me.diving) me.face = x > d.lx ? 1 : -1;
    d.lx = x; me.x = x; me.y = y;
    const wet = swim && inPoolX(x) && y > SURF - 40, under = wet && y > waterY() + 30;
    if (wet && !d.wasIn) { splash(x, 1); getWet(); }
    d.wasIn = wet;
    if (under) {
      if (!me.puff) { setPuff(me, true); snd.gasp(); }
      me.diving = true; me.pose = 'up';
      const want = -165 * me.face * clamp((y - waterY() - 30) / 70, 0, 1);
      me.rot += (want - me.rot) * .35;
      if (!holdRing) {
        // her hands reach past her head: grab a ring there
        const a = me.rot * Math.PI / 180, hx = x + 88 * Math.sin(a), hy = y - 88 * Math.cos(a);
        const r = rings.find(q => !q.got && Math.hypot(q.x - hx, q.y - hy) < 56);
        if (r) { r.got = true; r.hide = true; holdRing = r; me.hold = r.c; drawActor(me); Sfx.pop(); flash(me, 'happy', 900); if (mode !== 'rings') mode = 'rings'; }
      }
    } else {
      if (me.puff) { setPuff(me, false); snd.gasp(); }
      me.diving = false; me.rot += (0 - me.rot) * .35; me.pose = wet ? 'swim' : 'up';
    }
  }
  function dropMe(d) {
    const x = me.x, y = me.y, swim = TT.isSwim(S());
    if (!swim) {
      run(async () => {
        const door = x > 20 && x < 170 && y < 470;
        await fallTo(x);
        if (door) await goRoom(); else { flash(me, 'listen', 900); askSuit(); await ses.wait(500); await walkTo(300); me.face = -1; }
      });
      return;
    }
    if (inPoolX(x) && !pring.hide && mode !== 'float' && Math.abs(x - pring.x) < 70 && Math.abs(y - pring.y) < 130) { run(async () => { await fallIn(); await startFloat(); }); return; }
    if (inPoolX(x)) {
      if (d.from === 'deck' && x < 570 && y < SURF + 40 && y > 330) run(stepsDown);
      else run(fallIn);
      return;
    }
    if (x > 20 && x < 170 && y < 470) { run(async () => { await fallTo(x); await goRoom(); }); return; }
    if (x > BTIP && x < 1300 && y < BOARD_Y - 20) { run(() => landOnBoard(x)); return; }
    if (x > 1236 && x < 1320) { run(async () => { await fallTo(x); await startBoard(); }); return; }
    if (x > 500 && x < 660 && y < 300) { run(landOnSlide); return; }
    if (x > 500 && x < 600) { run(async () => { await fallTo(x); await startSlide(); }); return; }
    run(() => fallTo(x));
  }

  /* ================= swimming lengths: stroke left, right, left... ================= */
  let wallX = PR;
  async function startSwim() {
    await toWater();
    mode = 'swim'; me.auto = false; me.pose = 'swim'; me.bob = 0;
    swimDir = me.x < 790 ? 1 : -1; swimTarget = swimDir > 0 ? 1046 : 520; me.face = swimDir; me.rot = 12 * swimDir;
    wallX = swimTarget + 46 * swimDir; swStart = me.x; swfill.style.transform = 'scaleX(0)'; placeSwbar(); updateUI();
    lastSwipe = 0; showCue('lr', me.x, me.y - 150);
  }
  function stroke(full) {
    if (mode !== 'swim' || busy) return;
    me.stroke = { arm: me.lastArm = 1 - (me.lastArm || 0), t0: now() };
    const nx = swimDir > 0 ? Math.min(swimTarget, me.x + (full ? 72 : 46)) : Math.max(swimTarget, me.x - (full ? 72 : 46));
    moveTo(me, { x: nx, keepFace: true }, 460, 'swim', EZ.out);
    snd.stroke(); ripple(me.x + 30 * swimDir, .8);
    for (let i = 0; i < 3; i++) bubbleUp(me.x - 20 * swimDir, me.y + rnd(20, 50));
    drop(me.x + 24 * swimDir, SURF - 6, 30 * swimDir, 24, 6, 450);
    pw(cue, nx - 45, me.y - 180, 90, 60);
    swfill.style.transform = `scaleX(${swimProg(nx).toFixed(3)})`;
    if (nx === swimTarget) run(async () => {
      hideCue(); await ses.wait(420);
      me.rot = 0; me.pose = 'cheer'; flash(me, 'happy', 1400); bubble(me, '🎉'); splash(me.x, 1);
      friends.forEach(fr => { if (!fr.busy && fr.a.zone === 'water') { fr.a.pose = 'cheer'; ses.later(() => { if (!fr.busy) fr.a.pose = 'tread'; }, 1200); } });
      doneAct('swim');
      await ses.wait(1300); me.pose = 'tread'; me.auto = true; me.bob = 3; mode = 'water';
    });
  }

  /* ================= diving board: pull her down, let go to bounce, drag her off ================= */
  async function startBoard() {
    await toDeck(1278); me.face = -1;
    await moveTo(me, { x: 1278, y: BOARD_Y - 78, keepFace: true }, 1000, 'climb', EZ.lin);
    await moveTo(me, { x: 1044 }, 1000, 'walk', EZ.lin);
    onBoard();
  }
  async function landOnBoard(x) {
    await moveTo(me, { x: clamp(x, 1044, 1250), y: BOARD_Y - 78, rot: 0, keepFace: true }, 260, 'up', EZ.in);
    board.v += 60;
    if (Math.abs(me.x - 1044) > 3) await moveTo(me, { x: 1044 }, Math.abs(me.x - 1044) / 230 * 1000, 'walk', EZ.lin);
    onBoard();
  }
  function onBoard() {
    me.face = -1; me.pose = 'bounce'; me.zone = 'board'; me.rot = 0; mode = 'board'; bounces = 0; air = false; board.rest = 7; board.pull = 0;
    dotsEl.querySelectorAll('i').forEach(i => i.classList.remove('on'));
    flash(me, 'happy', 900);
  }
  // pull down to bend the board; drag her left, past the end, to go off
  function boardMove(w) {
    const d = drag, dx = w.x - d.x0, dy = w.y - d.y0;
    if (dx < -60 && bounces >= 1) {
      d.aim = w.y < BOARD_Y - 110 ? 'cannon' : 'dive'; board.pull = 0;
      me.x = 1044 + Math.max(dx + 60, -70) * .5;
      me.pose = d.aim === 'cannon' ? 'tuck' : 'up'; me.rot = d.aim === 'cannon' ? 0 : -28; me.sy = d.aim === 'cannon' ? .86 : 1;
    } else {
      if (d.aim) { d.aim = null; me.x = 1044; me.rot = 0; }
      board.pull = clamp(dy * .55, 0, 36); me.pose = 'bounce'; me.sy = 1 - board.pull / 36 * .1;
    }
  }
  function boardUp(d) {
    if (d.aim) { offBoard(d.aim); return; }
    me.sy = 1;
    if (board.pull > 6) bounce(board.pull / 36);
    else { board.pull = 0; me.x = 1044; }
  }
  async function bounce(p) {
    air = true; board.pull = 0; bounces = Math.min(5, bounces + 1);
    dotsEl.querySelectorAll('i').forEach((i, n) => i.classList.toggle('on', n < bounces));
    snd.boing(bounces);
    const h = 30 + p * 50 + bounces * 14, ms = 380 + h * 2.2, y0 = BOARD_Y - 78;
    me.pose = 'up';
    await ses.anim(ms, u => { me.y = y0 - h * 4 * u * (1 - u); }, EZ.lin);
    board.v += 120 + bounces * 30; me.pose = 'bounce'; air = false;
    flash(me, 'happy', 600);
  }
  function offBoard(kind) {
    if (mode !== 'board' || air) return;
    run(async () => {
      hideCue(); mode = 'water'; board.rest = 0; board.pull = 0; dotsEl.classList.remove('on');
      const n = Math.max(1, bounces), H = 60 + n * 20, cannon = kind === 'cannon';
      board.v += 80;
      snd.whoosh();
      if (cannon) { me.pose = 'tuck'; me.sy = .86; }
      else me.pose = 'up';
      const x0 = me.x, y0 = me.y, x1 = 930, y1 = 650; let splashed = false;
      const id = ++me.mv, r0 = me.rot;
      await ses.anim(900 + n * 40, u => {
        if (me.mv !== id) return;
        me.x = x0 + (x1 - x0) * u; me.y = y0 + (y1 - y0) * u - H * 4 * u * (1 - u);
        me.rot = cannon ? -360 * u : r0 + (-175 - r0) * Math.min(1, u * 1.3);
        if (!splashed && me.y > SURF - 20 && u > .5) { splashed = true; getWet(); splash(me.x, cannon ? n + 3 : n + 1); }
      }, EZ.lin);
      me.sy = 1; me.rot = cannon ? 0 : me.rot;
      for (let i = 0; i < 5; i++) bubbleUp(me.x + rnd(-20, 20), me.y + rnd(-30, 30));
      await moveTo(me, { x: 900, y: waterY(), rot: 0, keepFace: true }, 800, 'tread', EZ.out);
      me.zone = 'water'; me.bob = 3; inWater();
      flash(me, 'happy', 1500); bubble(me, cannon ? '🤩' : '😎'); me.pose = 'cheer';
      lgSay('⭐' + DIGITS[clamp(5 + n + (cannon ? 1 : 0), 6, 10)], 2200);
      doneAct('board');
      await ses.wait(1000); me.pose = 'tread';
    });
  }

  /* ================= water slide ================= */
  let slideFriend = null;
  async function startSlide(fr) {
    slideFriend = fr || null;
    await toDeck(549); me.face = 1;
    await moveTo(me, { x: 549, y: 255 - 78, keepFace: true }, 1100, 'climb', EZ.lin);
    await atSlideTop();
  }
  async function landOnSlide() {
    slideFriend = null; me.face = 1;
    await moveTo(me, { x: 549, y: 255 - 78, rot: 0, keepFace: true }, 300, 'up', EZ.out);
    await atSlideTop();
  }
  async function atSlideTop() {
    me.pose = 'slide'; slideU = 0; me.face = 1;
    const t0 = { x: me.x, y: me.y, rot: me.rot }; slidePose(me, 0); const t1 = { x: me.x, y: me.y, rot: me.rot }; Object.assign(me, t0);
    await moveTo(me, Object.assign(t1, { keepFace: true }), 400, 'slide');
    me.zone = 'slide'; mode = 'slideTop'; flash(me, 'happy', 900);
    if (slideFriend) friendClimb(slideFriend);
  }
  // follow the chute: half lying back, feet first
  function slidePose(a, u) {
    const [x, y] = bez(CHUTE, u), [x2, y2] = bez(CHUTE, Math.min(1, u + .02));
    const th = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI;
    a.rot = (th - 90) * .55; const rr = a.rot * Math.PI / 180;
    a.x = x + Math.sin(rr) * 40 - 6; a.y = y - Math.cos(rr) * 40 - 14;
  }
  function slidePath(a, ms, u0 = 0) {
    const id = ++a.mv; a.pose = 'slide';
    return ses.anim(ms, u => { if (a.mv === id) slidePose(a, u0 + (1 - u0) * u); }, EZ.in);
  }
  // pull her down the chute with a finger; past the top she whooshes down by herself
  let slideU = 0;
  function slideDrag(w) {
    if (mode !== 'slideTop' || busy) return;
    let best = slideU, bd = 1e9;
    for (let i = 0; i <= 20; i++) { const u = slideU + i * .01, [x, y] = bez(CHUTE, u), d = Math.hypot(x - w.x, y - 40 - w.y); if (d < bd) { bd = d; best = u; } }
    if (best > slideU) { slideU = best; me.mv++; slidePose(me, slideU); hideCue(); }
    if (slideU > .28) goSlide();
  }
  function goSlide() {
    if (mode !== 'slideTop') return;
    run(async () => {
      mode = 'water'; snd.whoosh(); me.face = 1; hideCue();
      await slidePath(me, 1250 * (1 - slideU) + 200, slideU);
      getWet(); splash(860, 4); bubble(me, '🤩');
      await moveTo(me, { x: 880, y: 560, rot: 0, keepFace: true }, 300, 'up', EZ.out);
      await moveTo(me, { y: waterY() }, 400, 'tread', EZ.out);
      me.zone = 'water'; me.bob = 3; inWater(); flash(me, 'happy', 1400);
      doneAct('slide', slideFriend); lgSay('👏');
      if (slideFriend && slideFriend.climbed) friendSlide(slideFriend);
      slideFriend = null;
      await swimTo(760);
    });
  }

  /* ================= diving for rings: drag her down to a ring, then drag the ring to the tower ================= */
  async function startRings() {
    await toWater();
    if (ringsGot >= rings.length || rings.every(r => r.got)) { await resetRings(); }
    mode = 'rings'; await swimTo(clamp(me.x, 800, 1000)); rings.forEach(r => r.svg.classList.toggle('glow', !r.got));
  }
  async function resetRings() {
    ringsGot = 0;
    await Promise.all(rings.map((r, i) => { r.got = false; const x0 = r.x, y0 = r.y, x1 = RING_X[i], y1 = floorY(RING_X[i]) - 8; return ses.anim(900 + i * 150, u => { r.x = x0 + (x1 - x0) * u; r.y = y0 + (y1 - y0) * u - 120 * 4 * u * (1 - u) * (u < .5 ? 1 : .6); }, EZ.lin); }));
    rings.forEach(r => ripple(r.x, .7));
  }
  // back at the top she holds it up high
  function showRing() {
    const r = holdRing; holdRing = null; me.hold = null; drawActor(me);
    tossRing = r; r.hide = false; r.x = me.x + 38 * me.face; r.y = me.y - 86; r.svg.classList.add('glow'); sprL.appendChild(r.el);
    mode = 'ringToss'; me.pose = 'hold'; flash(me, 'happy', 1300); Sfx.pop();
    showRingGhost(r);
    rings.forEach(x => { if (x !== r) x.svg.classList.remove('glow'); });
    updateUI();
  }
  // a faded copy of the ring waits on the tower where it will sit
  let ringGhost = null;
  function placeRingGhost() {
    const g = ringGhost; if (!g) return; const r = g._r, y = TOWER.y - 6 - ringsGot * 11;
    g.style.width = (r.w * k) + 'px'; g.style.height = (r.h * k) + 'px';
    g.style.transform = `translate3d(${((TOWER.x - X0 - r.px) * k).toFixed(1)}px,${((y - Y0 - r.py) * k).toFixed(1)}px,0)`;
  }
  function showRingGhost(r) {
    hideRingGhost();
    const g = ringGhost = r.el.cloneNode(true); g._r = r; g.classList.add('pl-rghost'); g.querySelector('svg').classList.remove('glow');
    sprL.appendChild(g); placeRingGhost(); ses.later(() => { if (ringGhost === g) g.classList.add('in'); }, 500);
  }
  function hideRingGhost() { const g = ringGhost; ringGhost = null; if (!g) return; g.classList.remove('in'); setTimeout(() => g.remove(), 420); }
  function dropRing() {
    const r = tossRing; if (!r) return;
    if (Math.hypot(r.x - TOWER.x, r.y - (TOWER.y - 24)) > 100) { Sfx.whoosh(); me.pose = 'hold'; return; } // it floats back to her hand
    tossRing = null; r.svg.classList.remove('glow'); hideRingGhost();
    const n = ringsGot++;
    run(async () => {
      const x0 = r.x, y0 = r.y, x1 = TOWER.x, y1 = TOWER.y - 6 - n * 11;
      await ses.anim(260, u => { r.x = x0 + (x1 - x0) * u; r.y = y0 + (y1 - y0) * u; }, EZ.out);
      react(r); Sfx.tone(900 + n * 200, .12, 'sine', .08); lgSay('🏅');
      me.pose = 'tread';
      if (rings.every(x => x.got)) { me.pose = 'cheer'; bubble(me, '🌈'); doneAct('rings'); await ses.wait(1100); me.pose = 'tread'; mode = 'water'; }
      else { mode = 'rings'; rings.forEach(x => x.svg.classList.toggle('glow', !x.got)); }
    });
  }

  /* ================= floating in a rubber ring ================= */
  async function startFloat() {
    await toWater();
    if (!me.ring) { await swimTo(clamp(pring.x, 520, 1040)); pring.hide = true; me.ring = POOLRING; drawActor(me); Sfx.pop(); react(me); }
    mode = 'float'; me.pose = 'float'; hits = 0; hitDebt = 0;
    await moveTo(me, { y: 480 }, 500, 'float', EZ.out);
    me.bob = 4; setExpr(me, 'sleep'); bubble(me, '😌', { ms: 2200 });
    updateUI(); squirt.classList.add('glow');
  }
  function hitHer() {
    if (mode !== 'float') return;
    hits++; flash(me, 'giggle', 900); snd.giggle();
    showMeter(hits / 4, '😆', me.x + 70, me.y - 150); if (hits >= 4) ses.later(hideMeter, 900);
    if (hits % 2 === 1) bubble(me, ['😆', '🤭', '😂'][hits % 3]);
    if (hits === 4) { doneAct('float'); ses.later(() => { if (mode === 'float') bubble(me, '😌💖'); }, 1000); }
  }
  // sweep a hand through the water near her to splash her
  function splashAt(w) {
    const hx = me.x, hy = me.y - 80;
    for (let i = 0; i < 6; i++) { const x0 = w.x + rnd(-10, 10); drop(x0, SURF - 4, hx - x0 + rnd(-20, 20), 40 + Math.abs(hx - x0) * .25, hy - SURF + rnd(-10, 20), 500); }
    snd.splash(1); ripple(w.x, .8);
    ses.later(hitHer, 450);
  }
  function splashMove(w) {
    const d = drag; d.acc += Math.hypot(w.x - d.lw.x, w.y - d.lw.y); d.lw = w;
    if (d.acc > 90) { d.acc = 0; splashAt(w); }
  }

  /* ================= beach ball: drag it and let go to throw ================= */
  async function startBall(fr) {
    await toWater();
    partner = fr && fr.a.zone === 'water' ? fr : friends.find(f => f.role === 'ball');
    mode = 'ball'; volleys = 0;
    if (!ballFly) await swimTo(clamp(ball.x + (ball.x > 700 ? -80 : 80), 540, 1040));
    me.face = ball.x > me.x ? 1 : -1;
    ball.svg.classList.add('glow');
  }
  // the ball flies in an arc; a newer throw takes over
  let ballTok = 0, ballTo = '', ballU = 0;
  TT._poolDbg = () => ({ mode, busy, zone: me.zone, x: Math.round(me.x), y: Math.round(me.y), toss: !!tossRing, hits, bounces, rings: rings.map(r => [Math.round(r.x), Math.round(r.y), r.got]), ball: [Math.round(ball.x), Math.round(ball.y), ballFly, ballTo], volleys });
  function flyBall(x1, ms, h, to) {
    const tok = ++ballTok, x0 = ball.x, y0 = ball.y, y1 = SURF - 14; ball.bob = 0; ballFly = true; ballTo = to; ballU = 0;
    return ses.anim(ms, u => { if (tok !== ballTok) return; ballU = u; ball.x = x0 + (x1 - x0) * u; ball.y = y0 + (y1 - y0) * u - h * 4 * u * (1 - u); ball.rot = (ball.rot0 || 0) + 540 * u * Math.sign(x1 - x0); }, EZ.lin)
      .then(() => { if (tok !== ballTok) return false; ball.rot0 = ball.rot; ballFly = false; ballTo = ''; ball.bob = 2.5; ripple(x1, .8); return true; });
  }
  // grab it floating near her, or catch it in the air as it comes back
  function grabBall() {
    const caught = ballFly && ballTo === 'me';
    ballTok++; ballFly = false; ballTo = ''; ball.bob = 0; ball.rot0 = ball.rot;
    friends.forEach(f => { if (f.ball) { f.ball = false; f.busy = false; } });
    if (mode !== 'ball') { stopMode(); mode = 'ball'; volleys = 0; partner = friends.find(f => f.role === 'ball'); }
    ball.svg.classList.remove('glow'); me.pose = 'hit'; react(ball); Sfx.pop();
    if (caught) { const p = toStage(ball.x, ball.y), r = stage.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, 8); bubble(me, '⭐'); }
    return { kind: 'ball', dist: 0 };
  }
  function dragBall(w) {
    const nx = clamp(w.x, PL - 40, PR + 40), ny = clamp(w.y, 140, SURF - 14);
    drag.dist += Math.hypot(nx - ball.x, ny - ball.y); ball.rot += (nx - ball.x) * 1.5; ball.x = nx; ball.y = ny;
  }
  function throwBall(d) {
    me.pose = 'tread';
    if (d.dist < 30) { flyBall(ball.x, 350, 0, '').then(ok => { if (ok && mode === 'ball') ball.svg.classList.add('glow'); }); return; }
    me.face = ball.x >= me.x ? 1 : -1;
    me.pose = 'hit'; flash(me, 'happy', 700); snd.hit(); react(ball); ses.later(() => { if (me.pose === 'hit') me.pose = 'tread'; }, 450);
    const fr = partner && partner.a.zone === 'water' && !partner.busy ? partner : friends.find(f => f.a.zone === 'water' && !f.busy);
    if (!fr) { flyBall(clamp(ball.x + 200 * me.face, 520, 1060), 1000, 140, '').then(ok => { if (ok && mode === 'ball') ball.svg.classList.add('glow'); }); return; }
    fr.busy = true; fr.ball = true; partner = fr; const a = fr.a;
    const fx2 = clamp(a.x + (ball.x < a.x ? -30 : 30), 520, 1060);
    flyBall(fx2, 1000, 170, 'fr').then(async ok => {
      if (!ok || !ses.alive()) return;
      a.face = me.x < a.x ? -1 : 1; a.pose = 'hit'; snd.hit(); flash(a, 'happy', 700); react(ball);
      ses.later(() => { if (a.pose === 'hit') a.pose = 'tread'; }, 500);
      volleys++;
      if (volleys === 3) { doneAct('ball', fr); bubble(a, '🥳'); }
      const back = clamp(me.x + 50 * (a.x > me.x ? 1 : -1), 520, 1060);
      const landed = await flyBall(back, 1300, 200, 'me');
      if (landed) { fr.busy = false; fr.ball = false; if (mode === 'ball') { me.face = ball.x > me.x ? 1 : -1; ball.svg.classList.add('glow'); } }
    });
  }

  /* ================= towel ================= */
  // rub her with the towel (back and forth) until she is dry
  let dryAmt = 0, rubSc = null, rubT = 0;
  function rubTowel(p, d) {
    if (!me.wet || busy || me.zone !== 'deck') return;
    const r = stage.getBoundingClientRect(), w = toWorld(r.left + p.x, r.top + p.y);
    const over = Math.abs(w.x - me.x) < 70 && w.y > me.y - 150 && w.y < me.y + 90;
    if (!over) { stopRub(); return; }
    if (!me.towel) { me.towel = true; me.towelT = now(); me.pose = 'stand'; drawActor(me); me.svg.classList.add('rub'); towel.classList.add('pl-ghosted'); rubSc = TT.Act.scrubber(); flash(me, 'giggle', 900); }
    const len = rubSc.feed(d.dx, d.dy);
    if (rubSc.flips < 1) return;
    dryAmt += len;
    if (now() - rubT > 180) { rubT = now(); Noise.burst(rnd(500, 800), .16, .05, .8); }
    if (Math.random() < .08) drop(me.x + rnd(-40, 40), me.y - rnd(40, 110), rnd(-30, 30), 20, 80, 600, 'drop sm');
    const prog = Math.min(1, dryAmt / 900);
    me.dryP = prog; wetFade(me); showMeter(prog, '💧', me.x + 74, me.y - 160);
    if (Math.floor(prog * 4) !== me.dryLvl) { const hair = Math.floor(prog * 4) >= 3 && (me.dryLvl || 0) < 3; me.dryLvl = Math.floor(prog * 4); if (hair) xActor(me); }
    if (prog >= 1) finishDry();
  }
  function stopRub() { if (me.towel && me.wet) { me.towel = false; hideMeter(); me.svg.classList.remove('rub'); towel.classList.remove('pl-ghosted'); drawActor(me); } }
  function finishDry() {
    me.towel = false; me.wet = false; me.dryLvl = 0; me.dryP = 0; dryAmt = 0; me.svg.classList.remove('rub'); showMeter(1); ses.later(hideMeter, 700); towel.classList.remove('pl-ghosted');
    drawActor(me); flash(me, 'love', 1500); bubble(me, '🥰'); Sfx.sparkle();
    const p = toStage(me.x, me.y - 60), r = stage.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, 12);
    dried = true; doneAct('towel'); updateUI();
  }

  /* ================= friends ================= */
  function friendWave(fr) { const a = fr.a; a.pose = 'wave'; flash(a, 'happy', 1200); ses.later(() => { if (a.pose === 'wave') a.pose = a.zone === 'water' ? 'tread' : 'stand'; }, 1300); }
  function friendTick() {
    ses.later(friendTick, rnd(2600, 4200));
    if (mode === 'room') return;
    const free = friends.filter(fr => !fr.busy);
    if (!free.length) return;
    const fr = free[Math.floor(Math.random() * free.length)], a = fr.a, r = Math.random();
    if (fr.role === 'swim' && a.zone === 'water' && r < .45) {
      fr.busy = true; const x = clamp(rnd(560, 790), 540, 800);
      moveTo(a, { x, rot: 10 * Math.sign(x - a.x) }, Math.abs(x - a.x) / 110 * 1000 + 200, 'tread', EZ.io).then(() => { a.rot = 0; fr.busy = false; });
      return;
    }
    if (a.zone === 'water' && r < .65) { for (let i = 0; i < 6; i++) drop(a.x + 20 * a.face, SURF - 4, rnd(10, 60) * a.face, rnd(30, 60), 6, 520); snd.splash(0); flash(a, 'giggle', 800); return; }
    const kind = fr.role === 'slide' ? 'slide' : 'ball';
    if (gotIn && r < .85 && mode !== kind && !(kind === 'slide' && mode === 'slideTop') && !busy) {
      fr.invite = kind; fr.until = now() + 6000; think(a, kind === 'slide' ? '🛝❓' : '🏐❓', 3600);
      return;
    }
    friendWave(fr);
  }
  async function friendClimb(fr) {
    fr.busy = true; fr.climbed = false; const a = fr.a;
    await moveTo(a, { x: 549 }, Math.abs(549 - a.x) / 200 * 1000 + 100, 'walk', EZ.lin);
    await moveTo(a, { y: 255 - 78 - 6, keepFace: true }, 1100, 'climb', EZ.lin);
    a.pose = 'cheer'; fr.climbed = true;
    if (me.zone !== 'slide') friendSlide(fr);
  }
  async function friendSlide(fr) {
    const a = fr.a; fr.climbed = false;
    a.pose = 'slide'; await ses.wait(500);
    snd.whoosh(); await slidePath(a, 1250);
    splash(860, 3); a.zone = 'water';
    await moveTo(a, { x: 900, y: HW, rot: 0, keepFace: true }, 500, 'tread', EZ.out); a.bob = 3; flash(a, 'happy', 1200); bubble(a, '😆');
    await ses.wait(800); await swimTo(620, a); await ses.wait(400);
    // hop back out onto the walkway
    a.bob = 0; await moveTo(a, { x: 468, y: HD, keepFace: false }, 900, 'climb', EZ.io); a.zone = 'deck'; a.pose = 'stand'; a.face = 1; fr.busy = false;
  }
  function tapFriend(fr) {
    const a = fr.a;
    if (fr.invite && now() < fr.until && !busy) {
      const kind = fr.invite; fr.invite = null; Sfx.pop(); flash(a, 'happy', 1000); bubble(a, '💖');
      stopMode(); if (kind === 'slide') run(() => startSlide(fr)); else run(() => startBall(fr));
      return;
    }
    flash(a, 'giggle', 900); snd.giggle(); if (!fr.busy) friendWave(fr);
  }

  /* ================= starting an activity from the tray ================= */
  const STARTS = { swim: () => startSwim(), board: () => startBoard(), slide: () => startSlide(), rings: () => startRings(), float: () => startFloat(), ball: () => startBall() };
  tray.addEventListener('click', e => {
    const b = e.target.closest('.pl-tb'); if (!b || b.classList.contains('off') || busy) return;
    Sfx.init(); Sfx.tap(); lastAct = now(); b.classList.remove('glow');
    stopMode(); run(STARTS[b.dataset.a]);
  });

  /* ================= touches on the pool ================= */
  // a press picks what to hold; moving the finger then drags it; a quick tap only picks or starts
  let pd = null, drag = null;
  const nearMe = (w, pad = 0) => Math.abs(w.x - me.x) < 50 + pad && w.y > me.y - 145 - pad && w.y < me.y + 88 + pad;
  function pickGrab(w) {
    if (busy || roomOpen) return null;
    if (mode === 'swim') return 'swim';
    if (mode === 'slideTop') return 'slide';
    if (mode === 'ringToss') return tossRing && Math.hypot(w.x - tossRing.x, w.y - tossRing.y) < 70 ? 'ring' : null;
    if (mode === 'board') return !air && nearMe(w, 24) ? 'board' : null;
    if (Math.hypot(w.x - ball.x, w.y - ball.y) < (nearMe(w) ? 30 : 55) && me.zone === 'water' && TT.isSwim(S()) && (!ballFly || (ballTo === 'me' && ballU > .3))) return 'ball';
    if (nearMe(w, 14) && !me.towel && mode !== 'room') return 'me';
    if (mode === 'float' && inPoolX(w.x) && w.y > SURF - 80) return 'splash';
    return null;
  }
  function startDrag() {
    const kind = pd.kind; if (!kind || busy) return;
    if (kind === 'me') drag = grabMe(pd.w);
    else if (kind === 'ball') drag = grabBall();
    else if (kind === 'ring') { drag = { kind }; Sfx.pop(); react(tossRing); me.pose = 'hit'; }
    else if (kind === 'board') drag = { kind, x0: pd.w.x, y0: pd.w.y, aim: null };
    else if (kind === 'splash') drag = { kind, acc: 0, lw: pd.w };
    else drag = { kind };
    drag.sr = stage.getBoundingClientRect();
    TT.Act.unhint(); hk = ''; updateUI();
  }
  // where a held thing goes (finger point, lifted above the finger on touch)
  function dragTo(w) {
    if (drag.kind === 'me') dragMe(w);
    else if (drag.kind === 'ball') dragBall(w);
    else if (drag.kind === 'ring' && tossRing) { tossRing.x = clamp(w.x, PL - 60, PR + 120); tossRing.y = clamp(w.y, 200, 760); }
  }
  function swimMove(e) {
    const dx = e.clientX - pd.sx;
    if (Math.abs(dx) > 34) { const d = Math.sign(dx); stroke(d !== pd.dir || d !== lastSwipe); lastSwipe = d; pd.dir = d; pd.sx = e.clientX; }
  }
  stage.addEventListener('pointerdown', e => {
    lastAct = now();
    if (pd || e.target.closest('.tool, .pl-tray, .pl-room, .topbar')) return;
    Sfx.init();
    const w = toWorld(e.clientX, e.clientY);
    pd = { x: e.clientX, y: e.clientY, t: now(), sx: e.clientX, dir: 0, moved: false, id: e.pointerId, w, kind: pickGrab(w) };
    try { stage.setPointerCapture(e.pointerId); } catch (_) { }
  });
  stage.addEventListener('pointermove', e => {
    lastAct = now();
    if (!pd || e.pointerId !== pd.id) return;
    if (!pd.moved && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 10) { pd.moved = true; startDrag(); }
    if (!drag) return;
    drag.cx = e.clientX; drag.cy = e.clientY - TT.lift(e);
    switch (drag.kind) {
      case 'swim': swimMove(e); break;
      case 'slide': slideDrag(toWorld(e.clientX, e.clientY)); break;
      case 'board': boardMove(toWorld(e.clientX, e.clientY)); break;
      case 'splash': splashMove(toWorld(e.clientX, e.clientY)); break;
      default: dragTo(toWorld(drag.cx, drag.cy));
    }
  });
  function endPd(e, cancel) {
    if (!pd || e.pointerId !== pd.id) return; const d = pd; pd = null;
    if (!d.moved) { if (!cancel && now() - d.t < 700) tap(d.w); return; }
    const g = drag; drag = null; if (!g) return;
    if (g.kind === 'me') dropMe(g);
    else if (g.kind === 'ball') throwBall(g);
    else if (g.kind === 'ring') dropRing();
    else if (g.kind === 'board') boardUp(g);
    lastAct = now(); updateUI();
  }
  stage.addEventListener('pointerup', e => endPd(e, false));
  stage.addEventListener('pointercancel', e => endPd(e, true));

  // a tap is only ever a giggle, a hello, or picking what to play
  const hintNow = () => { hk = ''; lastAct = 0; };
  function tap(w) {
    if (roomOpen) return;
    if (nearMe(w) && !me.towel) { flash(me, me.diving ? 'surprised' : 'giggle', 900); snd.giggle(); const p = toStage(w.x, w.y); TT.floaty(stage, '💗', p.x, p.y, 'up'); if (mode === 'board' || mode === 'deck') hintNow(); return; }
    const fr = friends.find(f => Math.abs(w.x - f.a.x) < 44 && w.y > f.a.y - 140 && w.y < f.a.y + 85);
    if (fr) { tapFriend(fr); return; }
    if (Math.abs(w.x - lg.x) < 40 && w.y > lg.y - 140 && w.y < lg.y + 60) { lgTap(); return; }
    if (busy) return;
    if (['board', 'slideTop', 'ringToss', 'swim'].includes(mode)) { hintNow(); return; }
    const swim = TT.isSwim(S());
    if (w.x > 40 && w.x < 140 && w.y > 300 && w.y < 450) { Sfx.tap(); run(goRoom); return; }
    if (!swim) { flash(me, 'listen', 900); askSuit(); Sfx.nope(); hintNow(); return; }
    if (Math.hypot(w.x - ball.x, w.y - ball.y) < 55) { if (mode !== 'ball' || me.zone !== 'water') { Sfx.tap(); stopMode(); run(() => startBall()); } else hintNow(); return; }
    const rg = rings.find(r => !r.got && Math.hypot(w.x - r.x, w.y - r.y) < 50);
    if (rg) { if (mode !== 'rings') { Sfx.tap(); stopMode(); run(startRings); } else hintNow(); return; }
    if (!pring.hide && Math.hypot(w.x - pring.x, w.y - pring.y) < 60) { Sfx.tap(); stopMode(); run(startFloat); return; }
    if ((w.x > 1230 && w.x < 1310 && w.y > 280 && w.y < 450) || (w.x > 1000 && w.x < 1300 && w.y > 310 && w.y < 352)) { Sfx.tap(); stopMode(); run(startBoard); return; }
    if (w.x > 500 && w.x < 610 && w.y > 200 && w.y < 445) { Sfx.tap(); stopMode(); run(() => startSlide()); return; }
    hintNow();
  }

  /* ================= guiding: one clear hint for whatever is waiting ================= */
  let hk = '';
  function hintWant() {
    const swim = TT.isSwim(S()), meP = () => toStage(me.x, me.y - 50);
    if (roomOpen) {
      if (!swim) { const it = rrow.querySelector('.pl-ri.suit .pl-rpic'); return it && ['room-suit', it, rchar]; }
      return ['room-ok', rok];
    }
    if (busy || drag) return null;
    if (!swim) return ['door', dglow];
    switch (mode) {
      case 'swim': return ['swim' + swimDir, cue, () => toStage(me.x + 150 * swimDir, me.y - 150)];
      case 'board': return air ? null : bounces < 2 ? ['board-pull', me.svg, () => toStage(me.x, me.y + 120)] : ['board-off', me.svg, () => toStage(900, 600)];
      case 'slideTop': return ['slide', me.svg, () => toStage(780, 420)];
      case 'ringToss': return tossRing && ['toss', tossRing.svg, () => toStage(TOWER.x, TOWER.y - 6 - ringsGot * 11)];
      case 'rings': { const r = rings.find(x => !x.got); if (r) return ['ring' + r.i, me.svg, () => toStage(r.x + 20, r.y - 80)]; break; }
      case 'float': if (hits < 4) return ['float', squirt, meP]; break;
      case 'ball': if (!ballFly && partner) return ['ball', ball.svg, () => toStage(partner.a.x, partner.a.y - 70)]; if (!ballFly) break; return null;
    }
    if (me.zone === 'deck' && !gotIn) return ['getin', me.svg, () => toStage(610, 560)];
    if (me.wet && me.zone === 'deck') return ['towel', towel, meP];
    const next = TRAY.map(t => t[0]).find(id => !done.has(id));
    if (next) return ['tray-' + next, tb(next)];
    if (me.wet && me.zone === 'water') return ['out', me.svg, () => toStage(320, HD - 40)];
    return null;
  }
  function hintTick() {
    ses.later(hintTick, 600);
    if (pd || stage.querySelector('.tool.held')) return;
    const w = hintWant(); if (!w) return;
    const [key, el, to] = w;
    if (key === hk && TT.Guide.cur) return;
    if (now() - lastAct < 3500) return;
    hk = key;
    if (key.startsWith('tray-')) el.classList.add('glow');
    if (key === 'towel') towel.classList.add('glow');
    if (key === 'door') { dglow.classList.add('on'); if (Math.random() < .5) think(me, '👙❓'); }
    if (key === 'room-ok') rok.classList.add('glow');
    TT.Act.hint(el, stage, to);
    if (!key.startsWith('room')) lgHelp(key, el, to);
  }

  /* ================= every frame ================= */
  let bubT = 0, dripT = 0, sqT = 0, camCur = null, stW = 390;
  function frame(dt, t) {
    // the board springs back
    if (drag && drag.kind === 'board' && !drag.aim) {
      if (Math.abs(board.dip - board.pull) > .05) { board.dip += (board.pull - board.dip) * Math.min(1, dt * 20); board.v = 0; drawBoard(); }
    } else {
      const target = mode === 'board' && !air ? board.rest : 0;
      if (Math.abs(board.dip - target) > .05 || Math.abs(board.v) > .05) {
        board.v += (-(board.dip - target) * 260 - board.v * 9) * dt; board.dip += board.v * dt; drawBoard();
      }
    }
    // she swims after the ball you hold; the ring she found rides in her hand
    if (drag && drag.kind === 'ball' && me.zone === 'water') {
      const dx = ball.x - me.x; me.face = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) > 120) { me.x += Math.sign(dx) * Math.min(Math.abs(dx) - 110, dt * 170); me.pose = 'swim'; } else me.pose = 'hit';
    }
    if (tossRing && !(drag && drag.kind === 'ring')) { const e = Math.min(1, dt * 12); tossRing.x += (me.x + 38 * me.face - tossRing.x) * e; tossRing.y += (me.y - 86 - tossRing.y) * e; tossRing.bob = me.bob; tossRing.seed = me.seed; }
    if (mode === 'board' && !air && me.zone === 'board') me.y = boardHips();
    lgFrame(t);
    actors.forEach(a => { limbs(a, t, dt); a.sx = a.face * (a.q || 1); place(a, t); });
    rings.forEach(r => { if (r._h !== r.hide) { r._h = r.hide; r.el.style.visibility = r.hide ? 'hidden' : ''; } place(r, t); });
    place(ball, t); if (pring._h !== pring.hide) { pring._h = pring.hide; pring.el.style.visibility = pring.hide ? 'hidden' : ''; } place(pring, t);
    // breath bubbles while she is under, drips while she is wet on dry land
    bubT -= dt; if (me.puff && me.y > SURF + 40 && bubT <= 0) { bubT = .28; bubbleUp(me.x, me.y + 60 * (me.rot ? 1 : -1)); if (Math.random() < .5) snd.blub(); }
    dripT -= dt; if (me.wet && me.zone === 'deck' && !me.towel && dripT <= 0) { dripT = rnd(.6, 1.1); drop(me.x + rnd(-30, 30), me.y - rnd(20, 90), rnd(-4, 4), 0, rnd(70, 110), 700, 'drop sm'); }
    // squirting the water toy at her
    if (squirting && mode === 'float') {
      sqT -= dt;
      if (sqT <= 0) {
        sqT = .09; const r = stage.getBoundingClientRect(), s = squirt.offsetWidth / 84, hx = me.x, hy = me.y - 80;
        // the nozzle always points at her: held to her left, the squirter turns round to face right
        const gw = toWorld(r.left + squirting.x, r.top + squirting.y);
        if (!squirt._flip && gw.x < hx - 40) setSquirtFlip(true); else if (squirt._flip && gw.x > hx + 40) setSquirtFlip(false);
        const nz = toWorld(r.left + squirting.x + (squirt._flip ? 50 : -50) * s, r.top + squirting.y - 6 * s);
        drop(nz.x, nz.y, hx - nz.x + rnd(-12, 12), Math.max(10, (nz.y - hy) * .2 + 30), hy - nz.y + rnd(-10, 10), 420);
        Noise.burst(2200, .08, .02, 1);
        if (Math.hypot(hx - nz.x, hy - nz.y) < 650) { hitDebt += 1; if (hitDebt >= 7) { hitDebt = 0; ses.later(hitHer, 400); } }
      }
    }
    // camera follows her on narrow screens
    // while you carry something the view holds still, and slides along near the edges
    const vw = stW / k, carry = drag && drag.cx != null && /^(me|ball|ring)$/.test(drag.kind);
    let want = 650, pan = 0;
    if (vw < 1360) {
      if (carry && camCur != null) {
        const ex = drag.cx - drag.sr.left, E = 44;
        if (ex < E) pan = -Math.min(1, 1 - ex / E); else if (ex > stW - E) pan = Math.min(1, (ex - stW + E) / E);
        want = clamp(camCur + pan * dt * 380, -40 + vw / 2, 1360 - vw / 2);
      } else { let fxp = me.x; if (mode === 'ball') fxp = (me.x + ball.x) / 2; else if (/^(rings|ringToss)/.test(mode)) fxp = (me.x + 958) / 2; want = clamp(fxp, -40 + vw / 2, 1360 - vw / 2); }
    }
    camCur = camCur == null || carry ? want : camCur + (want - camCur) * Math.min(1, dt * 4);
    const tx = Math.round((stW / 2 - (camCur - X0) * k) * 2) / 2;
    if (tx !== camTx || cam._ty !== camTy) {
      camTx = tx; cam._ty = camTy; cam.style.transform = `translate3d(${camTx}px,${camTy}px,0)`;
      if (carry && pan) dragTo({ x: (drag.cx - drag.sr.left - camTx) / k + X0, y: (drag.cy - drag.sr.top - camTy) / k + Y0 });
    }
  }

  /* ================= layout ================= */
  function layout() {
    const Ws = stage.clientWidth, Hs = stage.clientHeight; if (!Ws || !Hs) return;
    stW = Ws; land = Ws > Hs * 1.05; sec.classList.toggle('land', land);
    trayH = Hs > 560 ? 84 : 72; tray.style.height = trayH + 'px';
    const Ha = Hs - trayH;
    k = land ? Math.min(Ws / 1360, Ha / 800) : Math.min(Ws / 480, Ha / 640);
    camTy = Math.round(Ha - (800 - Y0) * k);
    cam.style.width = VW * k + 'px'; cam.style.height = VH * k + 'px';
    bgSvg.style.width = VW * k + 'px'; bgSvg.style.height = VH * k + 'px';
    pw(doorEl, 54, 314, 72, 128); pw(dglow, 30, 282, 120, 180);
    pw(boardEl, 990, 296, 320, 74); board.last = ''; drawBoard();
    placeSwbar(); if (meterAt) pw(meter, meterAt[0] - 26, meterAt[1] - 26, 52, 52); placeRingGhost(); pw(duck, 300, 418, 34, 34); pw(dotsEl, 1130, 378, 110, 26);
    pw(waterEl, PL, SURF, PR - PL, 790 - SURF); pw(surfEl, PL, SURF - 8, PR - PL, 16);
    actors.forEach(size); rings.forEach(size); size(ball); size(pring);
    if (cue.classList.contains('on')) { /* keep */ }
    // tools sit just above the tray
    const tw = Math.min(84, Math.max(64, Ha * .11)), ty = Ha - tw - 8;
    [[towel, oTowel, 10], [squirt, oSquirt, Ws - tw - 10]].forEach(([t, o, x]) => { Object.assign(o, { x, y: ty, w: tw, h: tw }); t.style.width = tw + 'px'; t.style.height = tw + 'px'; t.reset(); });
    camCur = null; cam._ty = null; frame(0, now());
  }
  window.addEventListener('resize', () => { if (sec.classList.contains('active')) { layout(); requestAnimationFrame(layout); } });

  /* ================= scene hooks ================= */
  A.SCENES.pool = {
    enter() {
      ses.end(); ses = session();
      TT.Act.unhint(); fxL.innerHTML = ''; emL.innerHTML = ''; hideCue();
      roomOpen = false; room.hidden = true; ghost.hidden = true; doorEl.classList.remove('open');
      mode = 'deck'; busy = false; gotIn = false; dried = false; finished = false; done = new Set();
      bounces = 0; air = false; ballFly = false; pd = null; drag = null; hk = ''; holdRing = null; tossRing = null; hits = 0; squirting = null; ringsGot = 0; slideFriend = null; partner = null;
      tray.querySelectorAll('.pl-tb').forEach(b => b.classList.remove('done', 'glow'));
      [towel, squirt].forEach(t => t.classList.remove('glow', 'pl-hide'));
      makeFriends(); placeFriends(); lgReset();
      dryAmt = 0; slideU = 0; ballTok++; board.pull = 0;
      Object.assign(me, { dryLvl: 0, x: -40, y: HD, rot: 0, face: 1, pose: 'stand', zone: 'deck', wet: false, towel: false, hold: null, puff: false, diving: false, bob: 0, expr: null, base: null, flashT: 0, sy: 1, auto: true, stroke: null });
      me.mv++; me.ring = ownRing(); me.el.classList.remove('fade'); me.svg.classList.remove('rub');
      rings.forEach((r, i) => { r.got = false; r.hide = false; r.x = RING_X[i]; r.y = floorY(RING_X[i]) - 8; r.svg.classList.remove('glow'); });
      Object.assign(ball, { x: 940, y: SURF - 14, rot: 0, rot0: 0, bob: 2.5 }); ball.svg.classList.remove('glow');
      Object.assign(pring, { x: 660, y: SURF + 2, bob: 2, hide: false });
      board.dip = 0; board.v = 0; board.rest = 0; board.last = '';
      drawActor(me); act.step(0); progress();
      layout(); requestAnimationFrame(layout); updateUI();
      lastAct = now();
      ses.loop(frame);
      run(arrive);
      ses.later(hintTick, 800); ses.later(friendTick, 3000); ses.later(lgTick, 4000);
    },
    leave() { ses.end(); TT.Act.unhint(); roomOpen = false; room.hidden = true; squirting = null; rdrag = null; pd = null; drag = null; fxL.innerHTML = ''; emL.innerHTML = ''; me.svg.classList.remove('rub'); },
    render() { if (!ses.alive()) return; drawActor(me); if (roomOpen) drawRoom(); },
  };

  TT.css(`
.act.pool .stage { background: #e4f6ff; }
.pool .pl-cam { position: absolute; left: 0; top: 0; transform-origin: 0 0; will-change: transform; pointer-events: none; }
.pool .pl-cam > * { position: absolute; left: 0; top: 0; }
.pool .pl-bg { z-index: 0; }
.pool .pl-door { z-index: 1; transform-origin: 0 50%; transition: transform .35s ease; will-change: transform; }
.pool .pl-door.open { transform: scaleX(.14); }
.pool .pl-dglow { z-index: 1; border-radius: 40%; background: radial-gradient(closest-side, rgba(255, 224, 102, .9), rgba(255, 224, 102, 0)); opacity: 0; transition: opacity .3s; }
.pool .pl-dglow.on { animation: plPulse 1.1s ease-in-out infinite; }
@keyframes plPulse { 0%, 100% { opacity: .35; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.05); } }
.pool .pl-board { z-index: 2; overflow: visible; }
/* swimming a length: the bar fills towards the star */
.pool .pl-swbar { z-index: 8; border-radius: 9px; background: rgba(255, 255, 255, .75); box-shadow: 0 0 0 3px rgba(255, 255, 255, .5), inset 0 0 0 2px #bfe3fb; opacity: 0; transition: opacity .4s ease; }
.pool .pl-swbar.on { opacity: 1; transition-delay: .3s; }
.pool .pl-swbar i { position: absolute; inset: 3px; border-radius: 6px; background: linear-gradient(90deg, #ffb3d9, #ff6fb5); transform-origin: 0 50%; transform: scaleX(0); transition: transform .45s ease-out; }
.pool .pl-swbar.rev i { transform-origin: 100% 50%; }
.pool .pl-swbar b { position: absolute; left: 100%; top: 50%; translate: -50% -50%; font-size: 26px; line-height: 1; font-weight: 400; }
.pool .pl-swbar.rev b { left: 0; }
/* a small ring that fills while drying or tickling */
.pool .pl-meter { z-index: 11; opacity: 0; transform: scale(.7); transition: opacity .3s ease, transform .3s ease; }
.pool .pl-meter.on { opacity: 1; transform: none; }
.pool .pl-meter svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.pool .pl-mfill { transition: stroke-dashoffset .25s linear; }
.pool .pl-meter b { position: absolute; inset: 0; display: grid; place-items: center; font-size: 20px; font-weight: 400; line-height: 1; }
/* a faded ring waiting on the tower */
.pool .pl-spr.pl-rghost { opacity: 0; transition: opacity .4s ease; pointer-events: none; filter: grayscale(.3) brightness(1.15) drop-shadow(0 0 1.5px #ff5fa2) drop-shadow(0 0 1.5px #ff5fa2); }
.pool .pl-spr.pl-rghost.in { opacity: .45; }
.pool .pl-rghost svg { animation: none !important; }
.pool .pl-towel { animation: plFadeIn .35s ease-out backwards; }
.pool .pl-towel.pl-tout { animation: plFadeOut .35s ease-in forwards; }
@keyframes plFadeIn { from { opacity: 0; } }
@keyframes plFadeOut { to { opacity: 0; } }
.pool .pl-dots { z-index: 8; display: flex; gap: 5%; justify-content: center; align-items: center; opacity: 0; transition: opacity .35s ease; }
.pool .pl-dots.on { opacity: 1; }
.pool .pl-dots i { flex: none; width: 16%; aspect-ratio: 1; border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 3px #9fd0f5; transition: transform .2s; }
.pool .pl-dots i.on { background: #ff8fc7; box-shadow: inset 0 0 0 3px #d0569a; transform: scale(1.2); }
.pool .pl-sprites { z-index: 3; }
.pool .pl-spr { position: absolute; left: 0; top: 0; overflow: visible; will-change: transform; }
.pool .pl-spr.fade { opacity: 0; }
.pool .pl-spr { transition: opacity .4s; }
.pool .pl-spr > svg { display: block; width: 100%; height: 100%; overflow: visible; }
.pool .pl-act.rub { animation: plRub .22s ease-in-out infinite alternate; }
@keyframes plRub { from { rotate: -3deg; } to { rotate: 3deg; } }
.pool .pl-rig.noarms path[d="M115,232 Q99,290 90,340"], .pool .pl-rig.noarms .lhand, .pool .pl-rig.noarms .rhand { display: none; }
.pool .pl-spr > svg.pl-ring, .pool .pl-spr > svg.pl-ball, .pool .pl-spr > svg.pl-pring { animation: plSway 3s ease-in-out infinite; }
.pool .pl-spr > svg.pl-ball { animation-duration: 2.2s; }
@keyframes plSway { 0%, 100% { rotate: -6deg; } 50% { rotate: 6deg; } }
.pool .pl-spr > svg.glow { animation: plSway 3s ease-in-out infinite, plGlow 1s ease-in-out infinite; }
@keyframes plGlow { 50% { scale: 1.3; } }
.pool .pl-duck { z-index: 2; }
.pool .pl-wh { transform-box: fill-box; transform-origin: 50% 0%; transition: transform .15s ease-out; }
.pool .pl-wh.blow { transform: translate(-2px, -66px) scale(1.15); }
.pool .pl-wh.spin { animation: plWhSpin .9s ease-in-out; }
@keyframes plWhSpin { 0% { transform: rotate(0deg); } 100% { transform: rotate(720deg); } }
.pool .pl-duck svg { display: block; width: 100%; height: 100%; overflow: visible; transform-origin: 50% 90%; animation: plDuck 2.4s ease-in-out infinite; }
@keyframes plDuck { 0%, 100% { rotate: -7deg; translate: 0 0; } 50% { rotate: 7deg; translate: 0 -3px; } }
.pool .tool > svg { transform-origin: 50% 70%; animation: plTool 2.8s ease-in-out infinite; }
.pool .tool.held > svg { animation: none; }
.pool .tool.pl-squirt.held > svg { animation: plSq .22s ease-in-out infinite alternate; }
@keyframes plTool { 0%, 100% { rotate: -4deg; translate: 0 0; } 50% { rotate: 4deg; translate: 0 -4px; } }
@keyframes plSq { from { scale: 1 1; } to { scale: 1.07 .93; } }
.lowfx .pool .pl-duck svg, .lowfx .pool .pl-spr > svg, .lowfx .pool .tool > svg { animation: none; }
.lowfx .pool .pl-spr > svg.glow { animation: plGlow 1s ease-in-out infinite; }
.pool .pl-water { z-index: 5; }
.pool .pl-surf { z-index: 6; overflow: hidden; }
.pool .pl-wv { position: absolute; left: 0; top: 0; width: 200%; height: 100%; will-change: transform; animation: plWave 9s linear infinite; }
.pool .pl-wv.b { animation-duration: 14s; animation-direction: reverse; }
@keyframes plWave { to { transform: translateX(-50%); } }
.lowfx .pool .pl-wv { animation: none; }
.pool .pl-cue { z-index: 9; display: flex; align-items: center; justify-content: center; color: #fff; background: rgba(217, 75, 151, .85); border-radius: 30px; box-shadow: 0 4px 0 rgba(150, 40, 100, .3); opacity: 0; visibility: hidden; transition: opacity .3s ease, visibility 0s linear .3s, left .4s ease-out, top .4s ease-out; }
.pool .pl-cue.on { opacity: 1; visibility: visible; transition: opacity .35s ease .5s, visibility 0s linear 0s, left .4s ease-out, top .4s ease-out; }
.pool .pl-cue .ic { width: 42%; height: 70%; margin: 0; }
.pool .pl-cue.lr { animation: plLR 1s ease-in-out infinite; }
.pool .pl-cue.down .ic { transform: rotate(90deg); width: 60%; }
.pool .pl-cue.up .ic { transform: rotate(-90deg); width: 60%; }
.pool .pl-cue.up { width: 60px !important; animation: plDown .9s ease-in-out infinite reverse; }
.pool .tool.pl-ghosted { opacity: .4; }
.pool .pl-cue.down { width: 60px !important; animation: plDown .9s ease-in-out infinite; }
@keyframes plLR { 0%, 100% { transform: translateX(-14px); } 50% { transform: translateX(14px); } }
@keyframes plDown { 0%, 100% { transform: translateY(-6px); } 50% { transform: translateY(10px); } }
.pool .pl-fxl { z-index: 10; }
.pool .pl-eml { z-index: 12; }
.pool .pl-fx { position: absolute; left: 0; top: 0; font-style: normal; pointer-events: none; will-change: transform, opacity; }
.pool .pl-fx.drop { width: 9px; height: 13px; background: #8fd6ff; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; box-shadow: inset -2px -2px 0 rgba(255, 255, 255, .6); }
.pool .pl-fx.drop.sm { width: 6px; height: 9px; }
.pool .pl-fx.bub { width: 12px; height: 12px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, .95); background: rgba(255, 255, 255, .25); }
.pool .pl-fx.rip { width: 70px; height: 16px; border-radius: 50%; border: 3px solid rgba(255, 255, 255, .9); }
.pool .pl-tray { position: absolute; left: 0; right: 0; bottom: 0; z-index: 14; display: flex; align-items: center; justify-content: center; gap: clamp(4px, 1.6vw, 16px); padding: 0 6px; background: linear-gradient(#fff4fa, #ffe3f0); border-top: 4px solid #ffffff; box-shadow: 0 -4px 12px rgba(150, 80, 140, .14); transform: translateY(110%); transition: transform .35s ease; }
.pool .pl-tray.show { transform: none; }
.pool .pl-tb { position: relative; flex: none; width: 58px; height: 58px; border-radius: 50%; border: none; padding: 0; background: #fff; box-shadow: 0 4px 0 #f3c3dc; font-size: 32px; line-height: 1; display: grid; place-items: center; cursor: pointer; transition: opacity .2s; }
.pool.land .pl-tb { width: 66px; height: 66px; font-size: 36px; }
.pool .pl-tb > span { display: grid; place-items: center; width: 100%; height: 100%; pointer-events: none; }
.pool .pl-tb svg { width: 74%; height: 74%; overflow: visible; }
.pool .pl-tb.off { opacity: .4; pointer-events: none; }
.pool .pl-tb::after { content: ''; position: absolute; inset: -7px; border-radius: 50%; border: 4px solid #ffd24a; opacity: 0; pointer-events: none; }
.pool .pl-tb.glow::after { animation: plRing 1s ease-in-out infinite; }
@keyframes plRing { 0%, 100% { opacity: .2; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.06); } }
.pool .pl-ok { display: none; position: absolute; right: -4px; top: -4px; width: 24px; height: 24px; border-radius: 50%; background: #33b86b; color: #fff; box-shadow: 0 0 0 3px #fff; }
.pool .pl-ok .ic { width: 70%; height: 70%; stroke-width: 4; }
.pool .pl-tb.done .pl-ok { display: grid; }
.pool .tool { transition: opacity .3s ease; }
.pool .tool.back { transition: transform .28s ease, opacity .3s ease; }
.pool .tool.pl-hide { opacity: 0; visibility: hidden; transition: opacity .3s ease, visibility 0s linear .3s; }
.pool .pl-tb.done .pl-ok { animation: plFadeIn .35s ease-out; }
.pool .pl-room { position: absolute; inset: 0; z-index: 30; background: linear-gradient(#f3e6ff, #ffe6f3); overflow: hidden; touch-action: none; animation: plFadeIn .35s ease-out; transition: opacity .3s ease; }
.pool .pl-room.pl-out { opacity: 0; pointer-events: none; }
/* a faded swimsuit on her: what she will look like (and what is being dragged) */
.pool .pl-rprev { position: absolute; left: 50%; top: 5%; width: min(60%, 380px); height: 63%; transform: translateX(-50%); overflow: visible; pointer-events: none; opacity: 0; transition: opacity .35s ease; }
.pool .pl-rprev.on { opacity: .38; transition-delay: .5s; }
.pool .pl-rprev.drag { opacity: .45; transition-delay: 0s; }
.pool .pl-rprev.near { opacity: .7; transition-delay: 0s; }
.pool .pl-xold { pointer-events: none; animation: plFadeOut .35s ease forwards !important; }
.pool .pl-room[hidden] { display: none; }
.pool .pl-rcurt { position: absolute; top: 0; bottom: 0; width: 16%; background: repeating-linear-gradient(90deg, #ff9fd0 0 18px, #ffb8dc 18px 36px); box-shadow: 0 0 14px rgba(150, 60, 120, .25); }
.pool .pl-rcurt.l { left: 0; border-radius: 0 0 40px 0; } .pool .pl-rcurt.r { right: 0; border-radius: 0 0 0 40px; }
.pool .pl-rmirror { position: absolute; left: 50%; top: 4%; width: min(56%, 360px); height: 64%; transform: translateX(-50%); border-radius: 50% 50% 46% 46% / 40% 40% 30% 30%; background: linear-gradient(160deg, #ffffff, #e3f4ff); border: 10px solid #ffd24a; box-shadow: 0 0 0 5px #e0a526; box-sizing: border-box; }
.pool .pl-rchar { position: absolute; left: 50%; top: 5%; width: min(60%, 380px); height: 63%; transform: translateX(-50%); overflow: visible; }
.pool .pl-rchar.twirl { animation: plTwirl .7s ease-in-out; }
@keyframes plTwirl { 0% { transform: translateX(-50%) scaleX(1); } 25% { transform: translateX(-50%) scaleX(.05); } 50% { transform: translateX(-50%) scaleX(-1); } 75% { transform: translateX(-50%) scaleX(.05); } 100% { transform: translateX(-50%) scaleX(1); } }
.pool .pl-rrow { position: absolute; left: 0; right: 0; bottom: 0; height: 27%; display: flex; gap: 10px; align-items: center; padding: 0 14px; overflow-x: auto; overflow-y: hidden; touch-action: pan-x; background: rgba(255, 255, 255, .55); border-top: 4px solid #fff; scrollbar-width: none; }
.pool .pl-rrow::-webkit-scrollbar { display: none; }
.pool .pl-ri { flex: none; width: min(96px, 22vw); aspect-ratio: 1; border-radius: 22px; background: #fff; box-shadow: 0 4px 0 #f3c3dc; display: grid; place-items: center; position: relative; cursor: grab; }
.pool .pl-ri.acc { width: min(80px, 19vw); background: #f4fbff; box-shadow: 0 4px 0 #bfe0f5; }
.pool .pl-ri.on { box-shadow: 0 0 0 4px #ff8fc7, 0 4px 0 #f3c3dc; }
.pool .pl-rpic { width: 84%; height: 84%; transition: opacity .15s; }
.pool .pl-rpic svg { width: 100%; height: 100%; overflow: visible; }
.pool .pl-rpic.lifted { opacity: .25; }
.pool .pl-ghost { position: absolute; left: 0; top: 0; z-index: 40; pointer-events: none; filter: drop-shadow(0 10px 8px rgba(90, 40, 110, .3)); will-change: transform; }
.pool .pl-ghost[hidden] { display: none; }
.pool .pl-ghost svg { width: 100%; height: 100%; overflow: visible; }
.pool .pl-rx { position: absolute; right: 12px; top: 12px; z-index: 2; }
.pool .pl-rok { position: absolute; right: 18px; bottom: calc(27% + 16px); width: 76px; height: 76px; border-radius: 50%; border: none; background: #c9c3d6; color: #fff; box-shadow: 0 5px 0 rgba(120, 100, 140, .35); display: grid; place-items: center; opacity: .6; transition: background .2s, opacity .2s; }
.pool .pl-rok .ic { width: 60%; height: 60%; stroke-width: 3.6; }
.pool .pl-rok.ready { background: #33b86b; opacity: 1; box-shadow: 0 5px 0 #1f8a4c; }
.pool .pl-rok.glow::after { content: ''; position: absolute; inset: -9px; border-radius: 50%; border: 5px solid #ffd24a; animation: plRing 1s ease-in-out infinite; }
.pool.land .pl-rchar, .pool.land .pl-rprev { left: 40%; } .pool.land .pl-rmirror { left: 40%; }
.pool.land .pl-rok { right: 12%; bottom: calc(27% + 40px); width: 88px; height: 88px; }
@media (max-width: 430px) { .act.pool .steps { gap: 5px; margin-left: 2px; } .act.pool .steps i { width: 40px; height: 40px; font-size: 21px; } }
`);
})(window.TT);
