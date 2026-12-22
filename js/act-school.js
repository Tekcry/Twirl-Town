/* Twirl Town - school classroom (scene 'school').
   Walk in, sit at your desk with your friends, pick a lesson card on the whiteboard and play a short,
   fully guided mini game: counting, letters, shapes and colours, adding, patterns and music.
   Every lesson ends with a gold star on the board and the whole class cheering. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, R: RR, L, at } = TT.H;
  const shade = TT.shade;
  const G = TT.Guide;
  const now = () => performance.now();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

  // timers and frame loops that die when the scene is left
  function session() {
    let alive = true, raf = 0;
    const ts = new Set();
    return {
      get alive() { return alive; },
      later(fn, ms) { const t = setTimeout(() => { ts.delete(t); if (alive) fn(); }, ms); ts.add(t); return t; },
      loop(fn) { cancelAnimationFrame(raf); let last = now(); const tick = () => { if (!alive) return; const t = now(); if (fn(Math.min(.05, (t - last) / 1000), t) === false) return; last = t; raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); },
      end() { alive = false; ts.forEach(clearTimeout); ts.clear(); cancelAnimationFrame(raf); },
    };
  }
  let ses = session(); ses.end();

  /* ---------- little sounds ---------- */
  const giggle = () => [0, .12, .24].forEach((w, i) => Sfx.tone(820 + i * 130, .09, 'triangle', .07, w, 1.25));
  const clap = () => [0, .14, .28].forEach(w => { Sfx.tone(1900, .035, 'square', .025, w); Sfx.tone(700, .05, 'triangle', .05, w); });
  const ding = () => { Sfx.tone(1046, .14, 'sine', .1); Sfx.tone(1568, .2, 'sine', .08, .08); };
  const hmm = () => { Sfx.tone(330, .14, 'triangle', .06, 0, .85); Sfx.tone(300, .16, 'triangle', .05, .16, .9); };
  const cheer = () => { [523, 659, 784, 1046, 1318].forEach((f, i) => Sfx.tone(f, .22, 'triangle', .08, i * .08)); clap(); };
  const SCALE = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
  const note = k => 392 * Math.pow(2, SCALE[Math.min(k, SCALE.length - 1)] / 12);

  /* =====================================================================
     PEOPLE: drawn friends, teacher and her, each with blinking lids
     ===================================================================== */
  const lids = lk => { const sk = lk.skin, c = x => E(x, 148, 14.2, 16, sk, '') + L(`M${x - 12},150 Q${x},157 ${x + 12},150`, '#2b2330', 3); return `<g class="sc-lid">${c(127)}${c(173)}</g>`; };
  const badgePin = f => `<g class="sc-pin">${C(171, 262, 15, '#fff', f.col, 'stroke-width="3"')}<text x="171" y="269.5" text-anchor="middle" font-size="19">${f.badge}</text></g>`;
  // a forearm that pops up from behind the desk: raising a hand / waving
  const armArt = lk => { const sk = lk.skin, d = shade(sk, -0.22); return `<g class="sc-arm">` + L('M207,302 L232,206', d, 21) + L('M207,302 L232,206', sk, 16.5) +
    E(234, 192, 13, 15, sk, d, 'stroke-width="2.6"') + `<rect x="219" y="185" width="7" height="15" rx="3.5" transform="rotate(-25 222 192)" fill="${sk}" stroke="${d}" stroke-width="2.2"/>` + `</g>`; };
  const deskArt = (col, mine) => {
    const top = shade(col, .55), fr = shade(col, .3), o = shade(col, -0.3);
    return P('M12,292 L288,292 L298,314 L2,314 Z', top, o, 'stroke-width="3"') + RR(8, 312, 284, 40, 8, fr, o, 'stroke-width="3"') +
      L('M30,300 L120,300', '#ffffff', 3, 'opacity=".7"') + (mine ? at(TT.HEART, 150, 333, 22, '#fff', o, 2) : C(150, 332, 7, '#fff', o, 'stroke-width="2"'));
  };
  const chairArt = col => RR(92, 196, 116, 112, 20, shade(col, .2), shade(col, -0.3), 'stroke-width="3"');

  // an actor redraws its face for short flashes (giggle, happy) and blinks / looks around between
  function actor(lookFn, g, extra) {
    const a = { g, cur: undefined, base: null, t: 0 };
    a.draw = e => { a.cur = e; g.innerHTML = TT.renderCharacter(lookFn(), { expr: e }) + lids(lookFn()) + (extra ? extra() : ''); };
    a.flash = (e, ms = 900) => { clearTimeout(a.t); a.draw(e); a.t = setTimeout(() => { a.t = 0; a.draw(a.base); }, ms); };
    a.setBase = e => { a.base = e; if (!a.t) a.draw(e); };
    a.blink = () => { if (a.cur) return; const l = g.querySelector('.sc-lid'); if (!l) return; l.style.display = 'inline'; setTimeout(() => { l.style.display = ''; }, 150); };
    a.peek = (dx, dy) => g.querySelectorAll('.pupil').forEach(p => p.setAttribute('transform', `translate(${dx.toFixed(1)} ${dy.toFixed(1)})`));
    a.stop = () => { clearTimeout(a.t); a.t = 0; };
    return a;
  }

  const TEACHER = (() => {
    const o = { top: null, bottom: null, dress: 'dress_shirtdress_0', jacket: 'jacket_cardigan_0', shoes: 'shoes_flats_0', socks: null, hat: null, neck: null, hand: null, eyewear: 'eyewear_round_0', back: null, hairacc: null };
    for (const k in o) if (o[k] && TT.ITEMS && !TT.ITEMS[o[k]]) o[k] = null;
    return { skin: TT.SKINS[4], eyes: TT.EYES[1], hair: { style: 'bun', color: '#4a2f22' }, makeup: { shadow: null, blush: null, lips: '#d98a7a', lashes: 'natural', sticker: null }, nails: { shape: 'round', list: [0, 1, 2, 3, 4].map(() => ({ c: '#ff8fb1', art: null, gem: null })) }, outfit: o };
  })();

  /* =====================================================================
     THE SCENE
     ===================================================================== */
  const act = TT.Act.scene('school', { back: 'town' });
  const stage = act.stage, sec = act.sec;
  const FR = TT.FRIENDS;
  const ME_COL = '#ff8fc7';

  const LESSONS = [
    { id: 'count', icon: '🔢', bg: '#ffe0ec' },
    { id: 'letters', icon: '🔤', bg: '#e3f0ff' },
    { id: 'shapes', icon: '🟦', bg: '#e6f8ea' },
    { id: 'add', icon: '➕', bg: '#fff3cf' },
    { id: 'pattern', icon: '🎨', bg: '#f1e6ff' },
    { id: 'music', icon: '🎵', bg: '#ffe9dc' },
    { id: 'order', icon: '👣', bg: '#dff6f4' },
  ];

  /* ---------- classroom DOM ---------- */
  stage.innerHTML = `<div class="sc-room"><div class="sc-wall"></div><div class="sc-floor"></div><div class="sc-rug"></div><div class="sc-win"><i></i></div><div class="sc-shelf"></div>
    <div class="sc-board"><div class="sc-cards"></div><i class="sc-tray-b"></i></div>
    <div class="sc-door" role="button" aria-label="Playground"></div>
    <div class="sc-teach"><svg viewBox="40 34 220 530" preserveAspectRatio="xMidYMax meet"><g class="sc-cg"></g></svg></div>
    <div class="sc-walker"><svg viewBox="40 40 220 530" preserveAspectRatio="xMidYMax meet"><g class="sc-wg"></g></svg></div></div>
    <div class="sc-les"><div class="sc-lboard"><div class="sc-play"></div></div>
    <div class="sc-bust sc-me"><svg viewBox="40 46 220 268" preserveAspectRatio="xMidYMax meet"><g class="sc-cg"></g><g>${deskArt(ME_COL, true)}</g></svg></div>
    <div class="sc-bust sc-pal"><svg viewBox="40 46 220 268" preserveAspectRatio="xMidYMax meet"><g class="sc-cg"></g><g class="sc-pdesk"></g></svg></div>
    <div class="sc-bust sc-tch"><div class="sc-tw"><svg viewBox="40 46 220 268" preserveAspectRatio="xMidYMax meet"><g class="sc-cg"></g><g class="sc-tarm"></g></svg></div></div></div>`;
  const $ = s => stage.querySelector(s);
  const room = $('.sc-room'), board = $('.sc-board'), cardsEl = $('.sc-cards'), door = $('.sc-door'), teachEl = $('.sc-teach'), walker = $('.sc-walker');
  const les = $('.sc-les'), lboard = $('.sc-lboard'), play = $('.sc-play'), meB = $('.sc-me'), palB = $('.sc-pal'), tchB = $('.sc-tch'), tchW = $('.sc-tw');

  // the glass door to the playground: a slide and a swing in the glass, and an arrow
  door.innerHTML = `<svg viewBox="0 0 120 220" preserveAspectRatio="xMidYMax meet">` +
    RR(3, 3, 114, 216, 12, '#ffd0e6', '#d94b97', 'stroke-width="4"') +
    `<rect x="15" y="15" width="90" height="150" rx="8" fill="#bfe8ff" stroke="#d94b97" stroke-width="3"/>` +
    `<rect x="17" y="118" width="86" height="45" rx="6" fill="#9be39b"/>` + C(88, 36, 10, '#ffe066') +
    // slide
    L('M30,130 L30,74 M42,130 L42,74', '#ff7a7a', 3) + L('M30,84 L42,84 M30,96 L42,96 M30,108 L42,108 M30,120 L42,120', '#ff7a7a', 2.4) +
    P('M42,74 L48,74 Q62,104 78,128 L70,132 Q56,108 42,80Z', '#ffd24a', '#e0a526') +
    // swing
    L('M76,120 L86,62 L100,120', '#7a5cff', 3) + L('M82,64 L84,104 M90,64 L92,104', '#8f74b8', 1.6) + RR(80, 102, 15, 5, 2, '#ff8fc7', '#d0569a') +
    L('M24,24 L40,24 M24,32 L34,32', '#ffffff', 3, 'opacity=".8"') +
    `<rect x="12" y="170" width="96" height="10" rx="5" fill="#fff" stroke="#d94b97" stroke-width="3"/>` + RR(14, 188, 92, 24, 6, '#ffb3d9', '#d94b97', 'stroke-width="2"') + `</svg>` +
    `<b class="sc-arrow">${TT.icon('right')}</b>`;

  // whiteboard lesson cards (pictures only)
  LESSONS.forEach((l, i) => {
    const b = mk('button', 'sc-card', cardsEl, `<span class="sc-ci">${l.icon}</span><span class="sc-cs"></span>`);
    b.style.background = l.bg; b.dataset.i = i;
    b.addEventListener('click', () => openLesson(i, b));
  });
  const cardEls = [...cardsEl.children];
  const starSvg = on => `<svg viewBox="-12 -12 24 24"><path d="${TT.STAR}" transform="scale(10.5)" fill="${on ? '#ffd24a' : '#ffffff'}" stroke="${on ? '#e0a526' : '#d9c6ea'}" stroke-width=".22" stroke-linejoin="round"/></svg>`;
  function refreshCards() {
    const st = S().school.stars;
    LESSONS.forEach((l, i) => {
      const n = st[l.id] | 0, cs = cardEls[i].querySelector('.sc-cs'), was = cs._n;
      if (was === n) return; cs._n = n;
      cs.innerHTML = [0, 1, 2].map(k => starSvg(k < n)).join(''); cardEls[i].classList.toggle('won', n > 0);
      // a newly won star pops in rather than just appearing
      if (was != null) [...cs.children].forEach((x, k) => { if (k >= was && k < n) x.classList.add('sc-newstar'); });
    });
  }
  // the lesson to suggest next: the one played least, in order
  function nextLessonIdx() { const st = S().school.stars; let best = 0; LESSONS.forEach((l, i) => { if ((st[l.id] | 0) < (st[LESSONS[best].id] | 0)) best = i; }); return best; }

  /* ---------- desks: 6 friends + her ---------- */
  // seat order: back row 4 friends, front row friend, HER, friend
  const SEATS = [0, 1, 2, 3, 4, 'me', 5];
  const seats = SEATS.map((who, i) => {
    const f = who === 'me' ? null : FR[who];
    const col = f ? f.col : ME_COL;
    const el = mk('div', 'sc-seat' + (f ? '' : ' mine') + (i < 4 ? ' back' : ' front'), room, `<svg viewBox="-10 50 320 300" preserveAspectRatio="xMidYMax meet"><g>${chairArt(col)}</g><g class="sc-cg"></g><g class="sc-ag"></g><g>${deskArt(col, !f)}</g></svg><div class="sc-hearts"></div>`);
    const svg = el.querySelector('svg'), cg = el.querySelector('.sc-cg');
    const look = f ? () => f.look : () => S();
    const a = actor(look, cg, f ? () => badgePin(f) : null);
    el.querySelector('.sc-ag').innerHTML = armArt(look());
    const seat = { i, f, el, svg, a };
    el.addEventListener('click', () => (f ? friendTap(seat) : meTap()));
    return seat;
  });
  const mySeat = seats.find(s => !s.f);
  const friendSeats = seats.filter(s => s.f);
  const teach = actor(() => TEACHER, teachEl.querySelector('.sc-cg'));
  teachEl.addEventListener('click', () => { Sfx.init(); teach.flash('wink', 1000); Sfx.tone(660, .12, 'sine', .08); Sfx.tone(880, .14, 'sine', .07, .1); bubbleFrom(teachEl.querySelector('svg'), pick(['⭐', '🍎', '📚', '👏', '🌟']), 196, 92); });
  const me = actor(() => S(), meB.querySelector('.sc-cg'));
  /* ---------- the teacher in lessons: points, nods, tilts her head, presents the star ---------- */
  const tsvg = tchB.querySelector('svg');
  const tb = actor(() => TEACHER, tsvg.querySelector('.sc-cg'));
  tchB.querySelector('.sc-tarm').innerHTML = (() => {
    const sk = TEACHER.skin, d = shade(sk, -0.22), cuff = '#ff9fd0';
    const fore = L('M212,320 L236,214', d, 21) + L('M212,320 L236,214', sk, 16.5) + L('M214,312 L218,296', cuff, 22) + E(238, 200, 13, 14, sk, d, 'stroke-width="2.6"');
    return `<g class="pt">${fore}<rect x="233" y="166" width="9" height="30" rx="4.5" fill="${sk}" stroke="${d}" stroke-width="2.4"/></g>` +
      `<g class="st">${fore}<path d="${TT.STAR}" transform="translate(240 168) scale(30)" fill="#ffd24a" stroke="#e0a526" stroke-width=".07" stroke-linejoin="round"/></g>`;
  })();
  let tGestT = 0;
  function tGesture(cls, ms) {
    clearTimeout(tGestT);
    tchB.classList.remove('point', 'present', 'nod', 'tilt'); void tchB.offsetWidth;
    tchB.classList.add(cls);
    tGestT = setTimeout(() => tchB.classList.remove(cls), ms);
  }
  const tThink = (x, ms = 2200) => thinkFrom(tsvg, x, { ms });
  // she follows the thing being dragged with her eyes
  let tLookT = 0;
  function tLook(pt) {
    const t = now(); if (t - tLookT < 60) return; tLookT = t;
    const h = headPt(tsvg, 150, 148), dx = pt.x - h.x, dy = pt.y - h.y, d = Math.hypot(dx, dy) || 1, k = Math.min(3.4, d / 30);
    tb.peek(dx / d * k, dy / d * k);
  }
  const palG = palB.querySelector('.sc-cg');
  let palF = FR[0];
  const pal = actor(() => palF.look, palG, () => badgePin(palF));

  // where a head is, in stage px (for bubbles and thought clouds)
  const headPt = (svg, x = 150, y = 72) => TT.Act.svgToStage(svg, x, y);
  const thinkFrom = (svg, emoji, opt = {}) => { const p = headPt(svg); return TT.emote(stage, emoji, p.x, p.y, Object.assign({ think: true }, opt)); };
  const bubbleFrom = (svg, emoji, x = 196, y = 92, opt = {}) => { const p = headPt(svg, x, y); return TT.emote(stage, emoji, p.x, p.y, opt); };
  const rel = el => { const s = stage.getBoundingClientRect(), r = el.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 }; };
  const client = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const sparkleAt = (el, n = 8) => { const c = client(el); TT.sparkle(c.x, c.y, n); };

  function heartsFor(f) { const n = S().school.pals[f.id] | 0; return n >= 8 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0; }
  function refreshHearts() { friendSeats.forEach(s => { const k = heartsFor(s.f); s.el.querySelector('.sc-hearts').innerHTML = k ? '<i>💗</i>'.repeat(k) : ''; }); }
  function befriend(f) { const p = S().school.pals; p[f.id] = (p[f.id] | 0) + 1; A.save(); refreshHearts(); }

  function wave(seat) {
    if (seat.waving) return; seat.waving = true;
    seat.el.classList.add('wave');
    setTimeout(() => { seat.el.classList.remove('wave'); seat.waving = false; }, 1900);
  }
  let lastTap = 0;
  function friendTap(seat) {
    const t = now(); if (t - lastTap < 250) return; lastTap = t;
    Sfx.init(); giggle(); seat.a.flash('giggle', 1100); wave(seat);
    const hp = headPt(seat.svg, 150, 110);
    TT.floaty(stage, '💗', hp.x + rnd(-20, 20), hp.y, 'up');
    bubbleFrom(seat.svg, pick(['😄', '💖', '👋', '🤗', '🌈', seat.f.badge]), 205, 90, { ms: 1400 });
    befriend(seat.f);
  }
  function meTap() {
    if (!seated) return;
    const t = now(); if (t - lastTap < 250) return; lastTap = t;
    Sfx.init(); giggle(); mySeat.a.flash('giggle', 900);
    const hp = headPt(mySeat.svg, 150, 110); TT.floaty(stage, '💗', hp.x, hp.y, 'up');
  }
  door.addEventListener('click', () => {
    Sfx.init();
    if (A.SCENES.yard) { Sfx.whoosh(); door.classList.add('open'); TT.Act.unhint(); ses.later(() => A.go('yard'), 380); }
    else { Sfx.nope(); G.wiggle(door); thinkFrom(seated ? mySeat.svg : door.querySelector('svg'), '🚧', { ms: 1600 }); }
  });

  /* ---------- layout ---------- */
  let land = false, W = 0, H = 0;
  const place = (el, x, y, w, h) => { el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.width = w + 'px'; el.style.height = h + 'px'; };
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return;
    land = W > H * 1.05; sec.classList.toggle('land', land);
    const SA = 300 / 320; // seat height / width
    const wall = $('.sc-wall'), floor = $('.sc-floor'), rug = $('.sc-rug'), win = $('.sc-win'), shelf = $('.sc-shelf');
    let fl, bd, back, front, tch, dr;
    if (land) {
      fl = H * .53;
      bd = [W * .27, H * .025, W * .46, H * .4];
      tch = [W * .135, H * .09, W * .12];
      dr = [W * .855, 0, W * .125]; dr[3] = dr[2] * 220 / 120; dr[1] = fl + H * .02 - dr[3];
      const bw = Math.min(W * .15, H * .26), fw = Math.min(W * .19, H * .31);
      back = { w: bw, y: H * .39, xs: [.2, .39, .58, .77].map(c => W * c) };
      front = { w: fw, y: H * .965 - fw * SA, xs: [.29, .49, .69].map(c => W * c) };
      place(win, W * .015, H * .07, W * .1, H * .3); win.style.display = '';
      place(rug, W * .3, H * .78, W * .4, H * .2); shelf.style.display = 'none';
    } else {
      fl = H * .44;
      bd = [W * .03, H * .015, W * .69, H * .32];
      dr = [W * .745, 0, W * .23]; dr[3] = Math.min(H * .33, dr[2] * 220 / 120); dr[1] = H * .35 - dr[3];
      const bw = W * .265, fw = W * .38;
      back = { w: bw, y: H * .345, xs: [.13, .375, .625, .87].map(c => W * c) };
      front = { w: fw, y: H * .47, xs: [.18, .5, .82].map(c => W * c) };
      tch = [W * .03, 0, W * .27]; tch[1] = H * .99 - tch[2] * 530 / 220;
      win.style.display = 'none';
      place(rug, W * .28, H * .74, W * .58, H * .2);
      shelf.style.display = ''; place(shelf, W * .64, H * .76, W * .32, H * .21);
    }
    place(wall, 0, 0, W, fl); place(floor, 0, fl, W, H - fl);
    place(board, ...bd);
    const cw = (bd[2] - 34) / 4, ch = (bd[3] - 34) / 2; // four cards, then three
    cardsEl.style.setProperty('--ci', Math.min(cw * .5, ch * .52) + 'px');
    cardsEl.style.setProperty('--cs', Math.min(cw * .2, ch * .22, 26) + 'px');
    place(teachEl, tch[0], tch[1], tch[2], tch[2] * 530 / 220);
    teachEl.style.zIndex = land ? 2 : 6;
    place(door, ...dr);
    seats.forEach((s, i) => {
      const r = i < 4 ? back : front, x = r.xs[i < 4 ? i : i - 4];
      place(s.el, x - r.w / 2, r.y, r.w, r.w * SA);
    });
    // lesson panel
    if (land) {
      place(lboard, W * .185, 8, W * .63, H - 16);
      const bw = W * .18, bh = bw * 268 / 220; place(meB, W * .005, H - bh - 4, bw, bh); place(palB, W * .815, H - bh - 4, bw, bh);
      const tw = Math.min(bw * 1.05, (H - bh - 24) * 220 / 268 * .78), th = tw * 268 / 220;
      place(tchB, W * .815 + (bw - tw) / 2, Math.max(H * .2, H - bh - th - 4), tw, th); tchB.classList.add('flip');
    } else {
      const bh = H * .27, bw = Math.min(W * .33, bh * 220 / 268);
      place(lboard, 8, 8, W - 16, H - bh - 14);
      place(meB, W * .01, H - bw * 268 / 220, bw, bw * 268 / 220); place(palB, W * .99 - bw, H - bw * 268 / 220, bw, bw * 268 / 220);
      const tw = Math.min(W * .36, bh * 220 / 268), th = tw * 268 / 220;
      place(tchB, (W - tw) / 2, H - th, tw, th); tchB.classList.remove('flip');
    }
    sec.style.setProperty('--u', Math.min(W, H) / 100 + 'px');
  }
  let resizeT = 0;
  window.addEventListener('resize', () => {
    if (!sec.classList.contains('active')) return;
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { if (!sec.classList.contains('active')) return; layout(); if (R) rebuildRound(); else if (walking) finishWalk(); }, 220);
  });

  /* =====================================================================
     WALKING IN
     ===================================================================== */
  let seated = false, walking = false;
  function walkIn() {
    seated = false; walking = true;
    mySeat.el.classList.add('empty'); mySeat.a.stop(); mySeat.el.querySelector('.sc-cg').innerHTML = '';
    const r = rel(mySeat.el), h = r.h * (land ? 1.45 : 1.5), w = h * 220 / 530;
    const y1 = r.y + r.h - h + (land ? 0 : r.h * .55), x0 = -w - 10, x1 = r.cx - w / 2;
    place(walker, 0, y1, w, h); walker.style.display = '';
    const wg = walker.querySelector('.sc-wg');
    wg.innerHTML = TT.renderRig(S(), { expr: 'happy' }, 'scrig');
    const t0 = now(), DUR = 1700;
    let ph = 0;
    walker.style.transform = `translate(${x0}px, 0)`;
    ses.loop((dt, t) => {
      const f = clamp((t - t0) / DUR, 0, 1), e = f < .5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
      ph += dt * 11;
      walker.style.transform = `translate(${(x0 + (x1 - x0) * e).toFixed(1)}px, 0)`;
      TT.poseRig(wg, ph, f < .97 ? 1 : 0);
      if (f >= 1) { finishWalk(); return false; }
    });
  }
  function finishWalk() {
    if (!walking) return; walking = false;
    walker.classList.add('sc-gone'); ses.later(() => { if (!walking) { walker.style.display = 'none'; walker.classList.remove('sc-gone'); } }, 360);
    mySeat.el.classList.remove('empty'); seated = true;
    mySeat.a.setBase(null); mySeat.a.flash('happy', 1200);
    mySeat.el.classList.remove('hop'); void mySeat.el.offsetWidth; mySeat.el.classList.add('hop');
    Sfx.pop();
    ses.later(() => thinkFrom(mySeat.svg, '📚💖', { ms: 2000 }), 500);
    ses.later(() => { const s = friendSeats[4]; wave(s); s.a.flash('happy', 1200); bubbleFrom(s.svg, '👋', 205, 90, { ms: 1300 }); }, 900);
    ses.later(() => { teach.flash('happy', 1400); bubbleFrom(teachEl.querySelector('svg'), '👋', 196, 92, { ms: 1300 }); }, 1500);
    classHintAt = now() + 3400;
  }

  /* =====================================================================
     GUIDING: what to do next, a friend who helps when you are stuck
     ===================================================================== */
  let lastAct = 0, classHintAt = 0, classHints = 0;
  stage.addEventListener('pointerdown', () => { lastAct = now(); }, true);
  stage.addEventListener('pointermove', e => { if (e.buttons) lastAct = now(); }, true);

  // g: { el, to, wait (hint only once stuck), quiet (no hint right now), think (what the friend thinks when stuck), custom() }
  function want(g) {
    if (!R) return;
    g.t0 = now(); g.thought = false; g.plays = 0; g.lastHint = 0;
    R.g = g;
    if (g.el && !g.wait && g.el.classList) g.el.classList.add('sc-glow');
    if (!g.wait && !g.quiet) playHint(g);
  }
  function playHint(g) {
    g.plays++; g.lastHint = now();
    if (g.custom) g.custom();
    else if (g.el && g.el.isConnected) TT.Act.hint(g.el, stage, g.to);
  }
  function guideTick() {
    const t = now();
    if (R && R.g && !R.busy && !R.drag) {
      const g = R.g, idle = t - Math.max(lastAct, g.t0);
      if (!g.thought && g.think && idle > 4500) {
        // first help: the teacher thinks the answer and points while the hand shows it
        g.thought = true; g.helpAt = t; teacherHelp(g.think);
        if (g.wait) { g.wait = false; if (g.el && g.el.classList) g.el.classList.add('sc-glow'); }
        ses.later(() => { if (R && R.g === g) playHint(g); }, 500);
      } else if (g.thought && !g.pal && g.think && t - g.helpAt > 5500 && t - lastAct > 5000) {
        // still stuck: the classmate chimes in
        g.pal = true; palThink(g.think);
      } else if (!g.wait && idle > 4500 && !G.cur && !G.layer && t - g.lastHint > 6000) playHint(g);
    } else if (!R && seated && !walking) {
      const c = cardEls[nextLessonIdx()];
      cardEls.forEach(x => x.classList.toggle('sc-glow', x === c));
      if (t > classHintAt && t - lastAct > 4000 && !G.cur && !G.layer) {
        classHints++; classHintAt = t + 11000;
        TT.Act.hint(c, stage);
      }
    }
    // friends live: blink, look around, wave, think
    idleLife(t);
    ses.later(guideTick, 400);
  }
  let lifeT = 0, waveT = 0, thinkT = 0;
  function idleLife(t) {
    if (t < lifeT) return; lifeT = t + rnd(350, 750);
    if (!R) {
      const s = pick(friendSeats), r = Math.random();
      if (r < .45) s.a.blink();
      else if (r < .75) { s.a.peek(rnd(-3, 3), rnd(-2, 2)); setTimeout(() => s.a.peek(0, 0), 1400); }
      else if (r < .85 && t > waveT) { waveT = t + 5000; wave(s); }
      else if (r < .92 && t > thinkT && seated) { thinkT = t + 9000; const fs = pick(friendSeats.filter(x => x.i >= 4)); thinkFrom(fs.svg, pick(['🍎', '📚', '🎨', '⚽', '🦄', '🍪', '🌈', '🐶', '✏️']), { ms: 1700 }); }
      else teach.blink();
      if (seated && Math.random() < .25) mySeat.a.blink();
    } else {
      const r = Math.random();
      if (r < .25) pal.blink(); else if (r < .4) me.blink(); else if (r < .55 && !(R && R.drag)) tb.blink();
      else if (r < .65) { pal.peek(-3, 1); setTimeout(() => pal.peek(0, 0), 1200); }
    }
  }
  function teacherHelp(x) { tb.flash('happy', 900); tGesture('point', 2200); tThink(x, 2600); }
  function palThink(x, ms = 2600) { palB.classList.remove('lean'); void palB.offsetWidth; palB.classList.add('lean'); return thinkFrom(palB.querySelector('svg'), x, { ms }); }
  function palCheer(e) { pal.flash('happy', 1000); bubbleFrom(palB.querySelector('svg'), e || pick(['👏', '👍', '🙌']), 200, 96, { ms: 1100 }); }
  palB.addEventListener('click', () => {
    if (!R) return; const t = now(); if (t - lastTap < 250) return; lastTap = t;
    Sfx.init(); giggle(); pal.flash('giggle', 1000);
    const hp = headPt(palB.querySelector('svg'), 150, 110); TT.floaty(stage, '💗', hp.x, hp.y, 'up');
    bubbleFrom(palB.querySelector('svg'), pick(['😄', '💖', '🤗', palF.badge]), 200, 96, { ms: 1200 });
    befriend(palF);
  });
  meB.addEventListener('click', () => { if (!R) return; Sfx.init(); giggle(); me.flash('giggle', 900); const hp = headPt(meB.querySelector('svg'), 150, 110); TT.floaty(stage, '💗', hp.x, hp.y, 'up'); });

  /* =====================================================================
     LESSON FRAME
     ===================================================================== */
  let R = null; // the lesson being played: { li, def, i, plan, tools, clouds, g, busy }
  function openLesson(li, card) {
    if (R || !seated) return;
    Sfx.init(); Sfx.pop(); TT.Act.unhint(); classHints = 0;
    cardEls.forEach(x => x.classList.remove('sc-glow'));
    G.wiggle(card); mySeat.a.flash('happy', 700);
    const total = Object.values(S().school.stars).reduce((a, b) => a + (b | 0), 0);
    palF = FR[total % FR.length];
    stage.querySelectorAll('.emote').forEach(x => x.remove());
    palB.querySelector('.sc-pdesk').innerHTML = deskArt(palF.col, false);
    const def = LESSONS[li];
    R = { li, def, i: 0, plan: PLANS[def.id](), tools: [], clouds: [], g: null, busy: true };
    ses.later(() => {
      if (!R) return;
      const c = rel(card);
      les.style.transformOrigin = `${c.cx}px ${c.cy}px`;
      les.classList.remove('sc-off'); les.classList.add('on'); room.classList.add('dim');
      me.stop(); pal.stop(); tb.stop(); me.base = null; pal.base = null; tb.base = null; me.draw(null); pal.draw(null); tb.draw(null);
      act.steps(Array(5).fill(def.icon));
      ses.later(() => { if (!R) return; thinkFrom(meB.querySelector('svg'), def.icon, { ms: 1500 }); startRound(); }, 380);
    }, 260);
  }
  function clearRound() {
    TT.Act.unhint(); G.stop(); clearTimeout(demoT);
    stage.querySelectorAll('.sc-pencil').forEach(x => x.remove());
    if (!R) return;
    R.tools.forEach(t => t.remove()); R.tools = [];
    R.clouds.forEach(c => c.remove()); R.clouds = [];
    R.g = null; R.drag = false;
    play.innerHTML = ''; play.className = 'sc-play';
  }
  let demoT = 0;
  // fade the old round's board and pieces away, then build the next one (it fades in)
  function fadeRound(then) {
    if (!R || !play.firstChild) { then(); return; }
    TT.Act.unhint(); G.stop(); R.busy = true;
    const els = [play, ...R.tools, ...stage.querySelectorAll('.sc-pencil')];
    els.forEach(x => x.classList.add('sc-fading'));
    ses.later(() => { els.forEach(x => x.classList.remove('sc-fading')); then(); }, 260);
  }
  function startRound(now0) {
    if (!now0) { fadeRound(() => startRound(true)); return; }
    clearRound(); if (!R) return;
    play.classList.remove('sc-fadein'); void play.offsetWidth; play.classList.add('sc-fadein');
    R.busy = false; act.step(R.i);
    ROUNDS[R.def.id](R.i, R.plan[R.i]);
    const goal = GOALS[R.def.id](R.plan[R.i]);
    ses.later(() => { if (!R || R.busy) return; tGesture('point', 1800); tThink(goal, 1900); }, 250);
  }
  function rebuildRound() { if (R && !R.busy) startRound(true); }
  function closeLesson(won) {
    if (!R) return;
    TT.Act.unhint(); G.stop();
    stage.querySelectorAll('.emote').forEach(x => x.remove());
    const li = R.li, gone = [...R.tools, ...R.clouds, ...stage.querySelectorAll('.sc-pencil')];
    // the lesson board fades away over the classroom, then is emptied
    gone.forEach(x => x.classList.add('sc-fading'));
    les.classList.add('sc-off'); room.classList.remove('dim');
    R = null; clearTimeout(demoT); G.stop();
    ses.later(() => { gone.forEach(x => x.remove()); if (R) return; play.innerHTML = ''; play.className = 'sc-play'; les.classList.remove('on', 'sc-off'); }, 320);
    act.steps([]); me.stop(); pal.stop(); tb.stop(); clearTimeout(tGestT); tchB.classList.remove('point', 'present', 'nod', 'tilt');
    classHintAt = now() + (won ? 5000 : 2500);
    if (won) celebrate(li);
  }
  // one way out: during a lesson the top-left back button closes the lesson and returns to the classroom
  sec.addEventListener('click', e => {
    if (!R || !e.target.closest('.exit-btn')) return;
    e.stopPropagation(); e.preventDefault();
    Sfx.tap(); closeLesson(false);
  }, true);

  // round helpers
  function good(el, n = 7) {
    if (el) sparkleAt(el, n); ding(); me.flash('happy', 700);
    tb.flash('happy', 900); tGesture('nod', 700); bubbleFrom(tsvg, pick(['👏', '⭐']), 200, 96, { ms: 900 });
    if (Math.random() < .25) palCheer('👍');
  }
  function oops(el) {
    hmm(); me.flash('surprised', 700); tGesture('tilt', 1100); tb.peek(-2, -1);
    if (el) {
      el.classList.remove('sc-wig'); void el.getBoundingClientRect(); el.classList.add('sc-wig');
      const r = rel(el); TT.emote(stage, '🤔', r.cx, r.y + 6, { ms: 1100 });
    }
    // two misses: the friend helps straight away
    if (R && R.g) { R.g.miss = (R.g.miss || 0) + 1; if (R.g.miss >= 2 && !R.g.thought) { R.g.t0 = -1e9; lastAct = -1e9; } }
  }
  function win() {
    if (!R) return;
    R.busy = true; TT.Act.unhint(); R.g = null;
    ses.later(() => { clap(); palCheer('👏'); me.flash('giggle', 1000); tb.flash('happy', 1100); tGesture('nod', 700); }, 250);
    act.step(R.i + 1);
    ses.later(() => { if (!R) return; R.i++; if (R.i >= 5) lessonDone(); else startRound(); }, 1300);
  }
  function lessonDone(now0) {
    if (!now0) { fadeRound(() => { if (R) lessonDone(true); }); return; }
    const id = R.def.id;
    clearRound(); R.busy = true;
    play.classList.remove('sc-fadein'); void play.offsetWidth; play.classList.add('sc-fadein');
    mk('div', 'sc-bigstar', play, starSvg(true));
    act.finish(); cheer();
    me.setBase('happy'); pal.setBase('happy'); tb.setBase('happy');
    tGesture('present', 1900); // she holds up the gold star
    bubbleFrom(palB.querySelector('svg'), '🎉', 200, 96, { ms: 1500 });
    const st = S().school; st.stars[id] = (st.stars[id] | 0) + 1;
    befriend(palF);
    TT.Needs.bump('fun', 10); A.save();
    ses.later(() => closeLesson(true), 1900);
  }
  // back in the classroom: the gold star flies to the board and everyone cheers
  function celebrate(li) {
    const card = cardEls[li], c = rel(card);
    const s = mk('div', 'sc-fly', stage, starSvg(true));
    const sz = Math.min(W, H) * .3;
    place(s, W / 2 - sz / 2, H / 2 - sz / 2, sz, sz);
    void s.offsetWidth;
    s.style.transform = `translate(${c.cx - W / 2}px, ${c.cy - H / 2}px) scale(.25)`;
    ses.later(() => { s.remove(); refreshCards(); sparkleAt(card, 12); Sfx.sparkle(); G.wiggle(card); }, 900);
    friendSeats.forEach((fs, k) => ses.later(() => { fs.a.flash('happy', 1500); if (k % 2 === 0) bubbleFrom(fs.svg, pick(['👏', '🎉', '🙌', '⭐']), 205, 90, { ms: 1200 }); }, 300 + k * 110));
    ses.later(() => { teach.flash('happy', 1600); bubbleFrom(teachEl.querySelector('svg'), '🌟', 196, 92, { ms: 1400 }); mySeat.a.flash('love', 1600); clap(); }, 500);
  }

  /* A draggable piece for lessons. Only the picture itself moves (floating above the finger on touch,
     TT.Act.tool uses TT.lift); the slot it sat on stays put and shows a dim copy while it is lifted. */
  function piece(html, slot, size, up, opt = {}) {
    const r = rel(slot), w = opt.w || size, h = opt.h || size;
    const o = { html: `<div class="sc-in">${html}</div>`, cls: 'sc-tool' + (opt.cls ? ' ' + opt.cls : ''), x: r.cx - w / 2, y: r.cy - h / 2 + (opt.dy || 0), w, h, grab: opt.grab, direct: opt.direct };
    o.down = p => { if (R) R.drag = true; slot.classList.add('lifted'); tLook(p); };
    o.move = p => tLook(p);
    o.up = p => { if (R) R.drag = false; tb.peek(0, 0); const keep = up(p, t); if (!keep) slot.classList.remove('lifted'); return keep; };
    const t = TT.Act.tool(stage, o);
    t.style.fontSize = (size * .7) + 'px';
    t.firstElementChild.style.animationDelay = -(R.tools.length * .37) + 's';
    R.tools.push(t);
    return t;
  }
  const dropTool = t => { t.remove(); if (R) R.tools = R.tools.filter(x => x !== t); };
  /* A piece that is TAPPED, not carried: choosing an answer or counting never needs a drag. */
  function tapPiece(html, slot, size, onTap, opt = {}) {
    const r = rel(slot), w = opt.w || size, h = opt.h || size;
    const t = mk('div', 'tool sc-tool sc-tapc' + (opt.cls ? ' ' + opt.cls : ''), stage, `<div class="sc-in">${html}</div>`);
    Object.assign(t.style, { left: r.cx - w / 2 + 'px', top: r.cy - h / 2 + (opt.dy || 0) + 'px', width: w + 'px', height: h + 'px', fontSize: size * .7 + 'px' });
    t.firstElementChild.style.animationDelay = -(R.tools.length * .37) + 's';
    let d = null;
    t.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.init(); TT.Act.unhint(); G.stop(); d = [e.clientX, e.clientY]; t.classList.add('press'); lastAct = now(); });
    const up = e => { t.classList.remove('press'); const d0 = d; d = null; if (!d0 || e.type !== 'pointerup' || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 24 || !R || R.busy || t._done) return; onTap(t); };
    t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
    slot.classList.add('sc-tapslot');
    R.tools.push(t);
    return t;
  }
  // the tapped piece hops over into its place by itself
  function flyInto(t, target, then) {
    t._done = true; t.classList.remove('sc-glow');
    const a = rel(t), b = rel(target);
    t.style.transition = 'transform .45s cubic-bezier(.3,1.3,.6,1), opacity .45s ease';
    t.style.transform = `translate(${(b.cx - a.cx).toFixed(1)}px, ${(b.cy - a.cy).toFixed(1)}px) scale(.55)`;
    t.style.opacity = '0.2';
    ses.later(() => { dropTool(t); then && then(); }, 450);
  }
  const numCard = n => `<b>${n}</b><span class="sc-dots">${'<i></i>'.repeat(n)}</span>`;
  const numThought = n => `<span class="sc-tnum">${n}</span>`;
  function numChoices(parent, q, n, onRight) {
    const opts = new Set([n]);
    while (opts.size < 3) opts.add(clamp(n + pick([-2, -1, 1, 2]), 1, 10));
    const tw = 84, th = 96;
    // the tiles stay; only the number (with its dots) is picked up
    const tiles = shuffle([...opts]).map(v => { const s = mk('div', 'sc-slot tile num', parent, `<span class="sc-ghost">${numCard(v)}</span>`); s.style.width = tw + 'px'; s.style.height = th + 'px'; return [v, s]; });
    let right = null;
    tiles.forEach(([v, s], j) => {
      const t = tapPiece(`<div class="sc-numi">${numCard(v)}</div>`, s, tw, () => {
        if (v !== n) { oops(t); return; }
        s.classList.add('used');
        flyInto(t, q, () => { good(q, 10); onRight(q); });
      }, { w: tw, h: th });
      t.style.animation = `scPopS .35s ease-out ${j * 90}ms backwards`;
      if (v === n) right = t;
    });
    q.classList.add('sc-want');
    want({ el: right, wait: true, think: numThought(n) });
    return right;
  }

  /* =====================================================================
     LESSON CONTENT (5 rounds each)
     ===================================================================== */
  const LETTERS = {
    A: { pic: '🍎', col: '#ff5a6e', d: ['M22,90 L50,10', 'M50,10 L78,90', 'M34,62 L66,62'] },
    B: { pic: '🐝', col: '#f0a000', d: ['M30,10 L30,90', 'M30,10 L52,10 C74,10 74,48 52,48 L30,48', 'M30,48 L56,48 C80,48 80,90 56,90 L30,90'] },
    C: { pic: '🐱', col: '#ff8f3a', d: ['M76,24 C64,6 22,8 22,50 C22,92 64,94 76,76'] },
    D: { pic: '🐶', col: '#b0663a', d: ['M30,10 L30,90', 'M30,10 L46,10 C86,10 86,90 46,90 L30,90'] },
    S: { pic: '☀️', col: '#e8a000', d: ['M72,22 C64,6 26,8 28,30 C30,50 72,46 72,70 C72,94 30,94 24,76'] },
    M: { pic: '🌙', col: '#7a5cff', d: ['M18,90 L18,12 L50,62 L82,12 L82,90'] },
  };
  const SHAPES = {
    circle: { col: '#ff5a6e', d: 'M50,12 A38,38 0 1 1 49.9,12Z' },
    square: { col: '#4dabf7', d: 'M24,15 H76 Q85,15 85,24 V76 Q85,85 76,85 H24 Q15,85 15,76 V24 Q15,15 24,15Z' },
    triangle: { col: '#ffc21a', d: 'M50,12 Q53,12 55,16 L89,80 Q91,86 85,86 H15 Q9,86 11,80 L45,16 Q47,12 50,12Z' },
    star: { col: '#a77bff' },
    heart: { col: '#ff7ab8' },
  };
  const shapePath = k => k === 'star' ? `<path d="${TT.STAR}" transform="translate(50 54) scale(44)"` : k === 'heart' ? `<path d="${TT.HEART}" transform="translate(50 47) scale(68)"` : `<path d="${SHAPES[k].d}"`;
  const shapeSvg = (k, fill, stroke, sw = 3) => `<svg viewBox="0 0 100 100">${shapePath(k)} fill="${fill}" stroke="${stroke}" stroke-width="${k === 'star' ? sw / 44 : k === 'heart' ? sw / 68 : sw}" stroke-linejoin="round"/></svg>`;
  const shapeArt = k => shapeSvg(k, SHAPES[k].col, shade(SHAPES[k].col, -0.3), 4);
  const PAINTS = [['#ff5a6e', '🔴'], ['#ffd24a', '🟡'], ['#4dabf7', '🔵'], ['#5fc87a', '🟢'], ['#a77bff', '🟣']];
  const PICS = {
    flower: { fixed: L('M50,58 L50,96', '#4caf50', 5) + P('M50,82 Q34,70 28,80 Q38,90 50,86Z', '#5fc87a', '#3d8f4f') + P('M50,76 Q66,64 72,74 Q62,84 50,80Z', '#5fc87a', '#3d8f4f'),
      a: [0, 1, 2, 3, 4].map(i => { const t = i * Math.PI * 2 / 5 - Math.PI / 2; return `<circle cx="${(50 + Math.cos(t) * 17).toFixed(1)}" cy="${(38 + Math.sin(t) * 17).toFixed(1)}" r="13"/>`; }).join(''), b: '<circle cx="50" cy="38" r="10"/>' },
    house: { fixed: '', a: '<rect x="22" y="46" width="56" height="44" rx="3"/>', b: '<path d="M14,50 L50,16 L86,50 Z"/>', top: RR(44, 64, 13, 26, 3, '#a0522d', '#6b3a1f') + RR(28, 56, 12, 12, 2, '#d6f1ff', '#5a7fa0') + RR(60, 56, 12, 12, 2, '#d6f1ff', '#5a7fa0') },
    fish: { fixed: '', a: '<ellipse cx="44" cy="50" rx="30" ry="20"/>', b: '<path d="M70,50 L92,32 L92,68 Z"/>', top: C(30, 45, 4.5, '#fff', '#2b2330', 'stroke-width="1.5"') + C(29, 45, 2, '#2b2330') + L('M18,56 Q24,60 30,56', '#2b2330', 1.8) },
    butterfly: { fixed: L('M44,24 Q40,14 34,12 M56,24 Q60,14 66,12', '#2b2330', 2), a: '<ellipse cx="32" cy="38" rx="20" ry="16"/><ellipse cx="68" cy="38" rx="20" ry="16"/><ellipse cx="36" cy="66" rx="15" ry="13"/><ellipse cx="64" cy="66" rx="15" ry="13"/>', b: '<ellipse cx="50" cy="52" rx="6" ry="28"/>' },
  };
  const PATTERNS = [
    () => ['❤️', '⭐'],
    () => pick([['🌸', '🍀'], ['🦋', '🐞'], ['🌙', '☀️'], ['🍓', '🍌']]),
    () => { const [a, b] = pick([['🍎', '🍌'], ['🐱', '🐟'], ['🔵', '🟡']]); return [a, a, b]; },
    () => pick([['🔴', '🟡', '🔵'], ['🐶', '🐱', '🐰'], ['🍓', '🍊', '🍇']]),
    () => { const [a, b] = pick([['🌟', '🌈'], ['🐸', '🌼'], ['🎈', '🧁']]); return [a, b, b]; },
  ];
  const BARS = [['#ff5a6e', '🟥', 523], ['#ff9f3a', '🟧', 587], ['#ffd24a', '🟨', 659], ['#5fc87a', '🟩', 784], ['#4dabf7', '🟦', 880]];

  // what the teacher points out at the start of each round
  const GOALS = {
    count: p => `${p.em}📦❓`,
    letters: ch => `✏️<b class="sc-tlet" style="color:${LETTERS[ch].col}">${ch}</b>`,
    shapes: p => p.sort ? `<i class="sc-tshape">${shapeArt(p.sort[0])}</i>➡️<i class="sc-tshape">${shapeSvg(p.sort[0], 'rgba(90,61,110,.5)', 'rgba(90,61,110,.75)', 3)}</i>` : '🖌️🎨',
    add: p => `${p.em}➕${p.em}❓`,
    pattern: p => `${p.seq.join('')}❓`,
    music: () => '👀🎵',
    order: p => `${p.seq[0]}❓`,
  };
  // everyday jobs, in the order they are really done
  const ORDERS = {
    easy: [['🥚', '🐣', '🐥'], ['🌱', '🌿', '🌻'], ['🌅', '☀️', '🌙']],
    day: [['🧴', '🪥', '😁'], ['🚰', '🧼', '🙌'], ['🧦', '👟', '🚪'], ['🧼', '🍽️', '🧽'], ['🥣', '🔥', '🧁'], ['👙', '🧴', '🏊‍♀️']],
    long: [['🥕', '🔪', '🍳', '😋'], ['🛁', '🪥', '📖', '😴'], ['⏰', '👗', '🎒', '🏫']],
  };
  const PLANS = {
    order: () => [pick(ORDERS.easy), ...shuffle(ORDERS.day).slice(0, 2), ...shuffle(ORDERS.long).slice(0, 2)].map(seq => ({ seq })),
    count: () => { const em = shuffle(['🍎', '⭐', '🍓', '🌸', '🐞', '🧁', '🎈']); return [[2, 3], [3, 4], [4, 6], [5, 8], [6, 10]].map(([a, b], k) => ({ n: rint(a, b), em: em[k] })); },
    letters: () => shuffle(Object.keys(LETTERS)).slice(0, 5),
    shapes: () => { const pics = shuffle(Object.keys(PICS)); return [['circle', 'square'], ['triangle', 'star', 'circle'], ['heart', 'square', 'star']].map(s => ({ sort: shuffle(s) })).concat([{ pic: pics[0] }, { pic: pics[1] }]); },
    add: () => { const fr = shuffle(['🍓', '🍎', '🍊', '🍌', '🍇', '🍒']); return [[[1, 1]], [[2, 1], [1, 2]], [[2, 2], [3, 1], [1, 3]], [[3, 2], [2, 3]], [[3, 3], [4, 2], [2, 4]]].map((o, k) => { const [a, b] = pick(o); return { a, b, em: fr[k] }; }); },
    pattern: () => PATTERNS.map(f => ({ seq: f() })),
    music: () => [2, 3, 3, 4, 4].map(n => { const s = []; while (s.length < n) { const v = rint(0, 4); if (v !== s[s.length - 1]) s.push(v); } return { seq: s }; }),
  };

  /* =====================================================================
     ROUNDS
     ===================================================================== */
  const ROUNDS = {};

  // ---------- 🔢 counting: tap each one (it hops into the box and is counted), then tap the number ----------
  ROUNDS.count = (k, p) => {
    play.className = 'sc-play pc-count';
    play.innerHTML = `<div class="sc-field"></div><div class="sc-crow"><div class="sc-cbox"><div class="sc-cpile"></div><div class="sc-cdots"></div></div><b class="sc-op">=</b><div class="sc-q"><span>❓</span></div></div><div class="sc-choices"></div>`;
    const field = play.querySelector('.sc-field'), cbox = play.querySelector('.sc-cbox'), pile = play.querySelector('.sc-cpile'), dots = play.querySelector('.sc-cdots'), q = play.querySelector('.sc-q'), chs = play.querySelector('.sc-choices');
    const fw = field.clientWidth, fh = field.clientHeight;
    let cols = Math.max(1, Math.round(Math.sqrt(p.n * fw / fh))), rows = Math.ceil(p.n / cols);
    while (cols * rows < p.n + 1 && cols * rows < p.n * 1.6) { if (fw / (cols + 1) > fh / (rows + 1)) cols++; else rows++; }
    const cw = fw / cols, chh = fh / rows, sz = Math.max(56, Math.min(88, cw * .8, chh * .8));
    const cells = shuffle([...Array(cols * rows).keys()]).slice(0, p.n).sort((a, b) => a - b);
    // a spot for each one (shows a dim copy once it is picked up)
    const spots = cells.map(c => {
      const cx = (c % cols) * cw + cw / 2 + rnd(-1, 1) * Math.max(0, cw - sz) * .4, cy = Math.floor(c / cols) * chh + chh / 2 + rnd(-1, 1) * Math.max(0, chh - sz) * .4;
      const s = mk('div', 'sc-cspot', field, `<span class="sc-ghost">${p.em}</span>`);
      Object.assign(s.style, { left: cx - sz / 2 + 'px', top: cy - sz / 2 + 'px', width: sz + 'px', height: sz + 'px', fontSize: sz * .7 + 'px' });
      return s;
    });
    let got = 0;
    const items = spots.map((s, j) => {
      const t = tapPiece(`<div class="sc-pc">${p.em}</div>`, s, sz, () => { s.classList.add('used'); flyInto(t, cbox, counted); });
      const counted = () => {
        if (!R) return;
        got++;
        mk('span', '', pile, p.em);
        mk('i', 'sc-dot', dots);
        const c = rel(cbox); TT.floaty(stage, String(got), c.cx, c.y, 'pop', 700);
        Sfx.tone(note(got - 1), .2, 'triangle', .11); Sfx.tone(note(got - 1) * 2, .12, 'sine', .04);
        cbox.classList.remove('bump'); void cbox.offsetWidth; cbox.classList.add('bump');
        if (got === p.n) {
          R.g = null; TT.Act.unhint(); cbox.classList.add('full');
          ses.later(() => { if (!R) return; me.flash('happy', 600); numChoices(chs, q, p.n, () => { q.innerHTML = numCard(p.n); q.classList.remove('sc-want'); q.classList.add('ok'); win(); }); }, 650);
        } else next(true);
      };
      t.style.animation = `scPopS .4s ease-out ${j * 80}ms backwards`;
      return t;
    });
    const next = quiet => { const t = items.find(x => x.isConnected && !x._done); if (t) want({ el: t, quiet, think: p.em + '👆' }); };
    ses.later(() => next(false), p.n * 80 + 300);
  };

  // ---------- 🔤 letters: trace along the dots, then find the picture ----------
  ROUNDS.letters = (k, ch) => {
    const Lt = LETTERS[ch];
    play.className = 'sc-play pc-letters';
    play.innerHTML = `<div class="sc-lt"><svg class="sc-trace" viewBox="0 0 100 100"></svg><div class="sc-pair"></div></div><div class="sc-pics"></div>`;
    const box = play.querySelector('.sc-lt'), svg = play.querySelector('.sc-trace'), pics = play.querySelector('.sc-pics');
    const sz = land ? Math.min(play.clientHeight * .94, play.clientWidth * .62) : Math.min(play.clientWidth * .92, play.clientHeight * .64);
    box.style.width = box.style.height = sz + 'px';
    // strokes: dotted guide + ink that grows as she traces
    svg.innerHTML = Lt.d.map(d => `<path class="tr-g" d="${d}"/><path class="tr-ink" d="${d}" stroke="${Lt.col}"/>`).join('') + `<g class="tr-marks"></g>`;
    const guides = [...svg.querySelectorAll('.tr-g')], inks = [...svg.querySelectorAll('.tr-ink')], marks = svg.querySelector('.tr-marks');
    const strokes = guides.map((pEl, i) => {
      const len = pEl.getTotalLength(), n = Math.max(14, Math.round(len / 3));
      const pts = []; for (let j = 0; j <= n; j++) { const q = pEl.getPointAtLength(len * j / n); pts.push({ x: q.x, y: q.y }); }
      inks[i].style.strokeDasharray = `0 ${len + 2}`;
      return { len, pts, k: 0, ink: inks[i] };
    });
    let si = 0, startDot = null, lastTone = 0, done = false;
    const setInk = s => { s.ink.style.strokeDasharray = `${(s.len * s.k / (s.pts.length - 1)).toFixed(2)} ${s.len + 2}`; };
    function drawMarks() {
      const s = strokes[si];
      guides.forEach((g, i) => g.classList.toggle('now', i === si));
      if (!s) { marks.innerHTML = ''; return; }
      const a = s.pts[0], z = s.pts[s.pts.length - 1];
      let m = '';
      // little arrows along the way show which way to go
      [.3, .64].forEach(f => {
        const j = Math.round(f * (s.pts.length - 1)), p0 = s.pts[Math.max(0, j - 1)], p1 = s.pts[Math.min(s.pts.length - 1, j + 1)];
        const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180 / Math.PI, q = s.pts[j];
        m += `<path d="M-3.5,-4.5 L3.5,0 L-3.5,4.5" transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) rotate(${ang.toFixed(0)})" fill="none" stroke="#ff5fa2" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      });
      m += at(TT.STAR, z.x, z.y, 5.5, '#ffd24a', '#e0a526', 1);
      m += `<g class="tr-start" transform="translate(${a.x.toFixed(1)} ${a.y.toFixed(1)})"><circle r="7.5" fill="#5fc87a" stroke="#fff" stroke-width="2.4"/><path d="M-1.6,-3.2 L2.8,0 L-1.6,3.2Z" fill="#fff"/></g>`;
      marks.innerHTML = m;
      startDot = marks.querySelector('.tr-start');
    }
    drawMarks();
    // the pencil floats above the finger on touch; its tip draws
    const pencil = mk('div', 'sc-pencil', stage, `<svg viewBox="0 0 60 60"><g transform="rotate(35 4 56)"><rect x="-2" y="2" width="12" height="40" rx="3" transform="translate(0 0)" fill="${Lt.col}" stroke="${shade(Lt.col, -0.3)}" stroke-width="2"/><rect x="-2" y="2" width="12" height="7" rx="3" fill="#ff9fd0" stroke="#d0569a" stroke-width="2"/><path d="M-2,42 L10,42 L4,56 Z" fill="#ffe3b8" stroke="#c99a5a" stroke-width="2" stroke-linejoin="round"/><path d="M2,51 L6,51 L4,56Z" fill="${Lt.col}"/></g></svg>`);
    pencil.style.opacity = '0';
    let tracing = false;
    // tracing draws right under the finger (a child traces the letter directly), the pencil leans away so it never hides the line
    const tipOf = e => { const st = stage.getBoundingClientRect(); return { x: e.clientX - st.left, y: e.clientY - st.top }; };
    function follow(e) {
      const tp = tipOf(e);
      pencil.style.transform = `translate(${(tp.x - 4).toFixed(1)}px, ${(tp.y - 56).toFixed(1)}px)`;
      const s = strokes[si]; if (!s || done) return;
      const q = TT.Act.stageToSvg(svg, tp.x, tp.y);
      const tol = 14; let best = -1;
      for (let j = s.k + 1; j <= Math.min(s.pts.length - 1, s.k + 9); j++) if (Math.hypot(q.x - s.pts[j].x, q.y - s.pts[j].y) < tol) best = j;
      if (best > s.k) {
        s.k = best; setInk(s); lastAct = now();
        if (now() - lastTone > 90) { lastTone = now(); Sfx.tone(note(Math.floor(s.k / (s.pts.length - 1) * 7)), .08, 'sine', .06); }
        if (s.k >= s.pts.length - 1) strokeDone();
      }
    }
    function strokeDone() {
      const s = strokes[si], z = s.pts[s.pts.length - 1], zp = TT.Act.svgToStage(svg, z.x, z.y), st = stage.getBoundingClientRect();
      TT.sparkle(st.left + zp.x, st.top + zp.y, 6); ding();
      si++;
      if (si < strokes.length) { drawMarks(); want({ custom: demo, think: '✏️', quiet: tracing }); return; }
      done = true; drawMarks(); R.g = null; TT.Act.unhint();
      svg.classList.add('full'); me.flash('happy', 800); palCheer('👍');
      sparkleAt(box, 10);
      ses.later(showPics, 700);
    }
    svg.addEventListener('pointerdown', e => {
      if (!R || R.busy || done) return;
      e.preventDefault(); Sfx.init(); TT.Act.unhint(); G.stop();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { }
      tracing = true; R.drag = true; pencil.style.opacity = '1'; follow(e); tLook(tipOf(e));
    });
    svg.addEventListener('pointermove', e => { if (tracing) { follow(e); tLook(tipOf(e)); } });
    const end = () => { if (!tracing) return; tracing = false; if (R) R.drag = false; pencil.style.opacity = '0'; };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    // a hand shows the stroke, moving along it
    function demo() {
      const s0 = strokes[si]; if (!s0 || done || !R) return;
      TT.Act.unhint(); G.stop(); clearTimeout(demoT);
      demoT = setTimeout(() => { if (strokes[si] === s0 && !tracing) demoNow(); }, 500);
    }
    function demoNow() {
      const s = strokes[si]; if (!s || done || !R) return;
      if (startDot) G.wiggle(startDot);
      const m = svg.getScreenCTM(); if (!m) return;
      const lay = mk('div', 'guide', document.body), hand = mk('div', 'guide-hand', lay, '👆');
      G.layer = lay;
      const cp = s.pts.map(q => ({ x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f }));
      const t0 = now(), TRIP = Math.max(900, s.len * 22), GAP = 450, LOOPS = 2;
      const step = t => {
        if (G.layer !== lay) return;
        const e = Math.max(0, t - t0), lp = Math.floor(e / (TRIP + GAP));
        if (lp >= LOOPS) { G.stop(); return; }
        const f = Math.min(1, (e % (TRIP + GAP)) / TRIP), x = f * (cp.length - 1), j = Math.floor(x), u = x - j, a = cp[j], b = cp[Math.min(cp.length - 1, j + 1)];
        hand.style.left = (a.x + (b.x - a.x) * u) + 'px'; hand.style.top = (a.y + (b.y - a.y) * u) + 'px';
        hand.style.opacity = f >= 1 ? '0' : '1';
        G.raf = requestAnimationFrame(step);
      };
      G.raf = requestAnimationFrame(step);
    }
    // then drag the picture that starts with this letter onto it
    function showPics() {
      if (!R) return;
      const others = shuffle(Object.keys(LETTERS).filter(c => c !== ch)).slice(0, 2);
      const ps = Math.min(land ? 96 : 84, (play.clientWidth - 40) / 3.6);
      const tiles = shuffle([ch, ...others]).map(c => { const s = mk('div', 'sc-slot tile', pics, `<span class="sc-ghost">${LETTERS[c].pic}</span>`); s.style.width = s.style.height = ps + 'px'; s.style.fontSize = ps * .62 + 'px'; return [c, s]; });
      let right = null;
      tiles.forEach(([c, s], j) => {
        const t = tapPiece(`<div class="sc-pc">${LETTERS[c].pic}</div>`, s, ps, () => {
          if (c !== ch) { oops(t); return; }
          s.classList.add('used');
          const pr = play.querySelector('.sc-pair');
          flyInto(t, pr, () => { pr.textContent = Lt.pic; pr.classList.add('on'); good(pr, 10); win(); });
        });
        t.style.fontSize = ps * .62 + 'px'; t.style.animation = `scPopS .35s ease-out ${j * 90}ms backwards`;
        if (c === ch) right = t;
      });
      const L1 = `<b class="sc-tlet" style="color:${Lt.col}">${ch}</b>`;
      thinkFrom(meB.querySelector('svg'), L1 + '❓', { ms: 1800 });
      G.wiggle(box);
      want({ el: right, wait: true, think: L1 + Lt.pic });
    }
    R.tools.push(pencil);
    ses.later(() => want({ custom: demo, think: '✏️' }), 350);
  };

  // ---------- 🟦 shapes and colours: shape sorter, then paint by colour ----------
  ROUNDS.shapes = (k, p) => (p.sort ? sortRound(p.sort) : paintRound(p.pic));
  function sortRound(list) {
    play.className = 'sc-play pc-sort';
    play.innerHTML = `<div class="sc-sorter"></div><div class="sc-slots"></div>`;
    const box = play.querySelector('.sc-sorter'), slots = play.querySelector('.sc-slots');
    const pw = play.clientWidth, ph = play.clientHeight;
    const sz = Math.min(land ? 130 : 96, (pw - 60) / 3.4, ph * (land ? .3 : .26));
    const holes = shuffle(list).map(kind => { const h = mk('div', 'sc-hole', box, shapeSvg(kind, 'rgba(90,61,110,.5)', 'rgba(90,61,110,.75)', 3)); h.style.width = h.style.height = sz * 1.08 + 'px'; h.dataset.k = kind; return h; });
    // each slot keeps a dim copy of its shape, shown only while the shape is lifted
    const slotEls = list.map(kind => { const s = mk('div', 'sc-slot', slots, `<span class="sc-ghost">${shapeArt(kind)}</span>`); s.style.width = s.style.height = sz + 'px'; return s; });
    let left = list.length;
    // the shapes wait in a row; the next one glows, and a tap on the hole it fits sends it in
    const tools = list.map((kind, j) => { const t = tapPiece(shapeArt(kind), slotEls[j], sz, () => { if (cur() === t) { G.wiggle(t); want({ el: holes.find(x => x.dataset.k === kind) }); } }); t.dataset.k = kind; return t; });
    const cur = () => tools.find(x => x.isConnected && !x._done);
    holes.forEach(h => h.addEventListener('pointerdown', e => {
      e.preventDefault(); Sfx.init(); TT.Act.unhint(); G.stop(); lastAct = now();
      const t = cur(); if (!t || !R || R.busy || h.classList.contains('filled')) return;
      if (h.dataset.k !== t.dataset.k) { oops(h); return; }
      const j = tools.indexOf(t); slotEls[j].classList.add('used');
      flyInto(t, h, () => {
        h.classList.add('filled'); h.innerHTML = shapeArt(t.dataset.k); good(h, 9); Sfx.tone(520, .1, 'sine', .08, 0, 1.6);
        left--;
        if (!left) { box.classList.add('full'); win(); } else nextShape();
      });
    }));
    const nextShape = () => { const t = cur(); if (!t) return; tools.forEach(x => x.classList.remove('sc-glow')); t.classList.add('sc-glow'); const h = holes.find(x => x.dataset.k === t.dataset.k); want({ el: h, think: `<i class="sc-tshape">${shapeArt(t.dataset.k)}</i>` }); };
    ses.later(nextShape, 350);
  }
  let clipN = 0;
  /* Paint by colour: pick up the brush from a pot (or grab the pot: its brush comes with it) and rub it
     over the dashed part. The paint goes on where the brush goes; once most of the part is covered the
     rest fills in smoothly. The wrong colour leaves no paint and gets a puzzled look. */
  function paintRound(picId) {
    const pic = PICS[picId], cid = 'scClip' + (++clipN);
    play.className = 'sc-play pc-paint';
    play.innerHTML = `<div class="sc-pots"></div><div class="sc-picbox"><svg class="sc-picsvg" viewBox="0 0 100 100"><defs><clipPath id="${cid}a">${pic.a}</clipPath><clipPath id="${cid}b">${pic.b}</clipPath></defs>${pic.fixed}<g class="sc-part" data-p="a">${pic.a}</g><g class="sc-part" data-p="b">${pic.b}</g><g class="sc-wet" clip-path="url(#${cid}a)"></g><g class="sc-wet" clip-path="url(#${cid}b)"></g><g class="sc-line">${pic.a}${pic.b}</g>${pic.top || ''}<g class="sc-hl"></g></svg></div>`;
    const pots = play.querySelector('.sc-pots'), svg = play.querySelector('.sc-picsvg'), hl = svg.querySelector('.sc-hl');
    const box = play.querySelector('.sc-picbox');
    const bs = land ? Math.min(play.clientHeight * .8, play.clientWidth * .62) : Math.min(play.clientWidth * .82, play.clientHeight * .6);
    box.style.width = box.style.height = bs + 'px';
    const parts = ['a', 'b'].map(id => svg.querySelector(`.sc-part[data-p="${id}"]`)), wets = [...svg.querySelectorAll('.sc-wet')];
    // sample points inside each part, to know how much is painted
    const samples = parts.map(pt => {
      const shapes = [...pt.children], out = [];
      for (let y = 1.5; y < 100; y += 3) for (let x = 1.5; x < 100; x += 3) { const q = new DOMPoint(x, y); if (shapes.some(e => e.isPointInFill && e.isPointInFill(q))) out.push([x, y, 0]); }
      return out;
    });
    const want2 = shuffle(PAINTS).slice(0, 2);
    let pi = 0, cloud = null, path = null, last = null, pts = 0, got = 0, frown = false;
    const potEls = PAINTS.map(([col]) => { const b = mk('div', 'sc-pot', pots, `<svg viewBox="0 0 60 70"><path d="M8,20 L12,60 Q30,68 48,60 L52,20 Q30,30 8,20Z" fill="#fff" stroke="#c9a7d8" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="30" cy="20" rx="22" ry="7" fill="${col}" stroke="${shade(col, -0.3)}" stroke-width="2.5"/><path d="M10,24 Q30,34 50,24 L49,34 Q30,42 11,34Z" fill="${col}"/><path d="M18,40 L19,56" stroke="#f1e3fb" stroke-width="4" stroke-linecap="round"/></svg>`); b.dataset.c = col; return b; });
    // a brush stands in every pot: dip... and paint
    const brushArt = col => `<svg viewBox="0 0 40 100"><rect x="15" y="2" width="10" height="56" rx="5" fill="#ffb3d9" stroke="#d0569a" stroke-width="2.4"/><rect x="12" y="56" width="16" height="13" rx="3" fill="#dfe6f2" stroke="#8f9bb3" stroke-width="2.2"/><path d="M12,68 L28,68 Q31,84 20,97 Q9,84 12,68Z" fill="${col}" stroke="${shade(col, -0.3)}" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
    const bw = 34, bh = 85, tipDy = 0;
    // paint where the brush tip goes: one growing line per stroke, clipped to the part
    function paintAt(p, col) {
      if (pi >= parts.length || !TT.Act.over(p, box, 0)) { path = null; return; }
      if (col !== want2[pi][0]) { path = null; if (!frown) { frown = true; oops(box); } return; }
      const q = TT.Act.stageToSvg(svg, p.x, p.y + tipDy), x = +q.x.toFixed(1), y = +q.y.toFixed(1);
      if (last && Math.hypot(x - last[0], y - last[1]) < 1.6) return;
      if (!path || pts > 120) {
        path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('fill', 'none'); path.setAttribute('stroke', col); path.setAttribute('stroke-width', '13'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('stroke-linejoin', 'round');
        path._d = `M${x},${y} L${x + .1},${y}`; wets[pi].appendChild(path); pts = 0; last = null;
      } else path._d += ` L${x},${y}`;
      path.setAttribute('d', path._d); pts++;
      // mark what this bit of the stroke covered
      const a = last || [x, y], n = Math.max(1, Math.ceil(Math.hypot(x - a[0], y - a[1]) / 3)), S2 = samples[pi];
      for (let k2 = 0; k2 <= n; k2++) {
        const cx = a[0] + (x - a[0]) * k2 / n, cy = a[1] + (y - a[1]) * k2 / n;
        for (const sp of S2) if (!sp[2] && (sp[0] - cx) ** 2 + (sp[1] - cy) ** 2 < 42) { sp[2] = 1; got++; }
      }
      last = [x, y];
      if (now() - (paintAt.t || 0) > 110) { paintAt.t = now(); Sfx.tone(note(Math.min(7, Math.floor(got / S2.length * 8))), .07, 'sine', .04); }
      if (got >= S2.length * .7) partDone(col);
    }
    function partDone(col) {
      const part = parts[pi];
      part.style.setProperty('--f', col); part.classList.add('painted');
      wets[pi].classList.add('sc-dry');
      good(part, 10); Sfx.tone(700, .16, 'sine', .07, 0, 1.4);
      brushes.forEach(x => x.classList.remove('sc-glow'));
      if (cloud) { cloud.remove(); cloud = null; }
      pi++; got = 0; path = null; last = null; R.g = null; TT.Act.unhint();
      if (pi >= parts.length) { hl.classList.add('sc-hlgone'); win(); } else ses.later(nextPart, 500);
    }
    const brushes = potEls.map(pot => {
      const col = pot.dataset.c;
      const t = piece(brushArt(col), pot, bw, () => { path = null; last = null; frown = false; return false; }, { w: bw, h: bh, dy: -bh * .3, grab: [.5, .94], direct: true }); // paints right under the finger; the brush goes back in its pot
      // the painting happens while the brush moves
      t.addEventListener('pointermove', () => { if (t.classList.contains('held') && t._at) paintAt(t._at, col); });
      t.dataset.c = col;
      // grabbing the pot brings its brush, loaded with that colour
      pot.addEventListener('pointerdown', e => {
        if (e.target.closest('.tool') || !R || R.busy) return;
        e.preventDefault();
        t.dispatchEvent(new PointerEvent('pointerdown', { pointerId: e.pointerId, pointerType: e.pointerType, clientX: e.clientX, clientY: e.clientY, isPrimary: true, bubbles: true, cancelable: true, button: 0, buttons: 1 }));
      });
      return t;
    });
    function nextPart() {
      if (!R) return;
      hl.innerHTML = parts[pi].innerHTML;
      hl.classList.remove('sc-hlin'); void hl.getBoundingClientRect(); hl.classList.add('sc-hlin');
      const [col, em] = want2[pi];
      cloud = thinkFrom(meB.querySelector('svg'), em, { ms: 0 }); R.clouds.push(cloud);
      brushes.forEach(x => x.classList.remove('sc-glow'));
      want({ el: brushes.find(x => x.dataset.c === col), to: box, wait: true, think: em });
      brushes.forEach((x, j) => ses.later(() => G.wiggle(x), j * 90));
    }
    ses.later(nextPart, 350);
  }

  // ---------- ➕ adding: tap each fruit (it hops into the basket), count, tap the answer ----------
  ROUNDS.add = (k, p) => {
    play.className = 'sc-play pc-add';
    play.innerHTML = `<div class="sc-eq"><div class="sc-grp"></div><b class="sc-op">+</b><div class="sc-grp"></div></div>
      <div class="sc-basket"><svg viewBox="0 0 200 130"><path d="M10,40 L190,40 L172,122 Q100,132 28,122 Z" fill="#e8b277" stroke="#a8743a" stroke-width="4" stroke-linejoin="round"/>
      <path d="M22,60 L178,60 M26,80 L174,80 M30,100 L170,100" stroke="#c98c4e" stroke-width="3"/><path d="M50,40 L58,124 M100,40 L100,128 M150,40 L142,124" stroke="#c98c4e" stroke-width="3"/>
      <path d="M40,40 Q100,-26 160,40" fill="none" stroke="#a8743a" stroke-width="7" stroke-linecap="round"/><rect x="6" y="32" width="188" height="14" rx="7" fill="#f0c48e" stroke="#a8743a" stroke-width="3"/></svg>
      <div class="sc-bpile"></div><div class="sc-blabel"><span class="sc-bdots"></span><b class="sc-bq">?</b></div></div><div class="sc-choices"></div>`;
    const grps = [...play.querySelectorAll('.sc-grp')], basket = play.querySelector('.sc-basket'), pile = play.querySelector('.sc-bpile'), bdots = play.querySelector('.sc-bdots'), chs = play.querySelector('.sc-choices');
    const pw = play.clientWidth, maxCols = land ? 4 : 2;
    const sz = clamp(Math.min((pw - 80) / (land ? (p.a + p.b) : 4.3), land ? 84 : 70), 56, 84);
    const slots = [];
    [p.a, p.b].forEach((n, gi) => {
      grps[gi].style.width = Math.min(n, maxCols) * (sz + 6) + 14 + 'px';
      for (let j = 0; j < n; j++) { const s = mk('div', 'sc-fs', grps[gi], `<span class="sc-ghost">${p.em}</span>`); s.style.width = s.style.height = sz + 'px'; s.style.fontSize = sz * .7 + 'px'; slots.push(s); }
    });
    const bw = land ? Math.min(play.clientHeight * .5, 280) : Math.min(pw * .62, 240);
    basket.style.width = bw + 'px'; basket.style.height = bw * .65 + 'px';
    const total = p.a + p.b;
    let inB = 0;
    const tools = slots.map(s => {
      const t = tapPiece(`<div class="sc-pc">${p.em}</div>`, s, sz, () => { s.classList.add('used'); flyInto(t, basket, inBasket); });
      const inBasket = () => {
        if (!R) return;
        inB++;
        const f = mk('span', '', pile, p.em); f.style.fontSize = bw * .2 + 'px';
        mk('i', '', bdots);
        Sfx.tone(note(inB - 1), .18, 'triangle', .1); sparkleAt(basket, 4);
        if (inB === total) {
          R.g = null; TT.Act.unhint(); basket.classList.add('full');
          ses.later(() => { if (!R) return; const lab = play.querySelector('.sc-blabel'); numChoices(chs, lab, total, () => { const q = play.querySelector('.sc-bq'); q.textContent = total; q.classList.add('ok'); lab.classList.remove('sc-want'); win(); }); }, 600);
        } else nextFruit(true);
      };
      return t;
    });
    const nextFruit = quiet => { const t = tools.find(x => x.isConnected && !x._done); if (t) want({ el: t, quiet, think: p.em + '🧺' }); };
    ses.later(() => nextFruit(false), 350);
  };

  // ---------- 🎨 pattern: what comes next? ----------
  ROUNDS.pattern = (k, p) => {
    play.className = 'sc-play pc-pattern';
    play.innerHTML = `<div class="sc-row"></div><div class="sc-slots"></div>`;
    const row = play.querySelector('.sc-row'), slots = play.querySelector('.sc-slots');
    const seq = p.seq, cells = Array.from({ length: 6 }, (_, i) => seq[i % seq.length]), ans = cells[5];
    const pw = play.clientWidth, cs = Math.min(land ? 96 : 64, (pw - 50) / 6.3);
    const cellEls = cells.map((e, i) => { const dl = -(i * .4) + 's'; const c = mk('div', 'sc-cell' + (i === 5 ? ' q' : ''), row, `<span class="sc-bob">${i === 5 ? '❓' : e}</span>`); c.style.width = c.style.height = cs + 'px'; c.style.fontSize = cs * .62 + 'px'; c.style.animationDelay = i * 80 + 'ms'; c.firstElementChild.style.animationDelay = dl; return c; });
    const q = cellEls[5];
    const pool = ['⭐', '❤️', '🌸', '🍀', '🍎', '🍌', '🐱', '🐶', '🔴', '🔵', '🟡', '🌈', '🐸', '🎈'];
    const uniq = [...new Set(seq)];
    const opts = uniq.slice(0, 3); while (opts.length < 3) { const x = pick(pool); if (!opts.includes(x)) opts.push(x); }
    const ts = Math.min(land ? 104 : 84, (pw - 40) / 3.6);
    let right = null;
    // the tiles stay on the table; only the picture is picked up
    const tiles = shuffle(opts).map(e => { const s = mk('div', 'sc-slot tile', slots, `<span class="sc-ghost">${e}</span>`); s.style.width = s.style.height = ts + 'px'; s.style.fontSize = ts * .62 + 'px'; return [e, s]; });
    tiles.forEach(([e, s]) => {
      const t = tapPiece(`<div class="sc-pc">${e}</div>`, s, ts, () => {
        if (e !== ans) { oops(t); return; }
        flyInto(t, q, () => sing());
      });
      const sing = () => {
        if (!R) return;
        q.innerHTML = `<span class="sc-bob">${e}</span>`; q.classList.remove('q'); q.classList.add('ok'); good(q, 10);
        // the whole row sings
        cellEls.forEach((c, i) => ses.later(() => { c.classList.remove('sing'); void c.offsetWidth; c.classList.add('sing'); Sfx.tone(note(uniq.indexOf(cells[i]) * 2 + 2), .16, 'triangle', .08); }, 250 + i * 150));
        win();
      };
      t.style.fontSize = ts * .62 + 'px';
      if (e === ans) right = t;
    });
    // show the rhythm first: each cell hops with a note
    cellEls.slice(0, 5).forEach((c, i) => ses.later(() => { c.classList.add('sing'); Sfx.tone(note(uniq.indexOf(cells[i]) * 2 + 2), .16, 'triangle', .07); }, 300 + i * 260));
    ses.later(() => { G.wiggle(q); want({ el: right, wait: true, think: ans }); }, 300 + 5 * 260);
  };

  // ---------- 👣 order: what comes first, next, last? Tap the pictures in the order they happen ----------
  ROUNDS.order = (k, p) => {
    play.className = 'sc-play pc-order';
    play.innerHTML = `<div class="sc-row"></div><div class="sc-slots"></div>`;
    const row = play.querySelector('.sc-row'), slots = play.querySelector('.sc-slots');
    const seq = p.seq, n = seq.length, pw = play.clientWidth, cs = Math.min(land ? 120 : 84, (pw - 40) / n - 8), ts = Math.min(land ? 110 : 80, (pw - 40) / n - 8);
    const cells = seq.map((_, i) => { const c = mk('div', 'sc-cell' + (i ? '' : ' q'), row, `<b class="sc-onum">${i + 1}</b><span class="sc-bob"></span>`); c.style.width = c.style.height = cs + 'px'; c.style.fontSize = cs * .58 + 'px'; c.style.animationDelay = i * 80 + 'ms'; return c; });
    let order = shuffle(seq); if (order.every((e, i) => e === seq[i])) order = [...seq.slice(1), seq[0]];
    let pos = 0; const pcs = {};
    order.forEach(e => {
      const s = mk('div', 'sc-slot tile', slots, `<span class="sc-ghost">${e}</span>`); s.style.width = s.style.height = ts + 'px'; s.style.fontSize = ts * .62 + 'px'; pcs[e] = s;
    });
    order.forEach(e => {
      const s = pcs[e], t = pcs[e] = tapPiece(`<div class="sc-pc">${e}</div>`, s, ts, () => {
        if (e !== seq[pos]) { oops(t); return; }
        const c = cells[pos], i = pos++; s.classList.add('used'); R.g = null;
        flyInto(t, c, () => {
          if (!R) return;
          c.querySelector('.sc-bob').textContent = e; c.classList.remove('q'); c.classList.add('ok'); Sfx.tone(note(i * 2 + 2), .2, 'triangle', .1);
          if (pos < n) { if (pos === i + 1) { cells[pos].classList.add('q'); ask(); } return; }
          if (i < n - 1) return;
          good(c, 10); R.busy = true;
          // the whole story once more, in order
          cells.forEach((x, j) => ses.later(() => { x.classList.remove('sing'); void x.offsetWidth; x.classList.add('sing'); Sfx.tone(note(j * 2 + 2), .2, 'triangle', .09); }, 300 + j * 320));
          ses.later(win, 300 + n * 320);
        });
      });
      t.style.fontSize = ts * .62 + 'px';
    });
    const ask = () => want({ el: pcs[seq[pos]], wait: true, think: seq[pos] });
    ask();
  };

  // ---------- 🎵 music: watch the bars light up, then tap them in the same order ----------
  ROUNDS.music = (k, p) => {
    play.className = 'sc-play pc-music';
    play.innerHTML = `<button class="sc-replay" aria-label="Again">${TT.icon('replay')}</button><div class="sc-xylo"></div><div class="sc-mrest"></div>`;
    const xy = play.querySelector('.sc-xylo'), rep = play.querySelector('.sc-replay'), rest = play.querySelector('.sc-mrest');
    const pw = play.clientWidth, ph = play.clientHeight;
    const bw = Math.min(land ? 92 : 60, (pw - 70) / 5.6), bh = Math.min(ph * .5, land ? 340 : 260);
    const bars = BARS.map(([col], i) => {
      const b = mk('div', 'sc-bar', xy, '<i></i><i></i>');
      Object.assign(b.style, { width: bw + 'px', height: bh * (1 - i * .09) + 'px', background: col, borderColor: shade(col, -0.25) });
      b.style.setProperty('--d', -(i * .3) + 's');
      return b;
    });
    let pos = 0, showing = true;
    const ring = (i, vol = .12) => { const f = BARS[i][2]; Sfx.tone(f, .5, 'triangle', vol); Sfx.tone(f * 2, .3, 'sine', vol * .3); const b = bars[i]; b.classList.remove('lit'); void b.offsetWidth; b.classList.add('lit'); };
    // (no mallet to carry: the bars are tapped)
    const mw = land ? 50 : 42;
    // the mallet just rests by the xylophone; tapping a bar plays it
    const mallet = mk('div', 'sc-mallet sc-mdeco', rest, `<svg viewBox="0 0 40 110" preserveAspectRatio="none"><rect x="16" y="26" width="8" height="80" rx="4" fill="#e8b277" stroke="#a8743a" stroke-width="2.4"/><circle cx="20" cy="20" r="17" fill="#ff6fb5" stroke="#c2407e" stroke-width="3"/><circle cx="14" cy="14" r="5" fill="#fff" opacity=".7"/></svg>`);
    mallet.style.width = mw + 'px'; mallet.style.height = mw * 2.75 + 'px';
    bars.forEach((bEl, i) => bEl.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.init(); TT.Act.unhint(); G.stop(); lastAct = now(); if (showing || !R || R.busy) return; hit(i); }));
    function show() {
      showing = true; pos = 0; xy.classList.add('wait'); R.g = null; TT.Act.unhint();
      mallet.classList.add('off'); mallet.classList.remove('sc-glow');
      p.seq.forEach((v, j) => ses.later(() => ring(v), 500 + j * 700));
      ses.later(() => {
        if (!R) return; showing = false; xy.classList.remove('wait'); mallet.classList.remove('off');
        thinkFrom(meB.querySelector('svg'), '🎵', { ms: 1300 });
        expect(k === 0);
      }, 500 + p.seq.length * 700 + 200);
    }
    const expect = first => { want({ el: bars[p.seq[pos]], wait: !first, think: BARS[p.seq[pos]][1] }); };
    function hit(i) {
      if (!R || R.busy) return;
      if (i !== p.seq[pos]) { ring(i, .05); oops(bars[i]); showing = true; mallet.classList.add('off'); ses.later(show, 900); return; }
      ring(i); pos++;
      if (pos >= p.seq.length) { good(xy, 10); mallet.classList.remove('sc-glow'); win(); } else expect(false);
    }
    rep.addEventListener('click', () => { if (!R || R.busy || showing) return; Sfx.tap(); show(); });
    show();
  };

  /* =====================================================================
     ENTER / LEAVE
     ===================================================================== */
  A.SCENES.school = {
    enter() {
      ses.end(); ses = session();
      R = null; les.classList.remove('on'); room.classList.remove('dim'); play.innerHTML = '';
      stage.querySelectorAll('.emote, .bp, .sc-fly, .sc-pencil, .tool').forEach(x => x.remove());
      act.steps([]); door.classList.remove('open');
      cardEls.forEach(x => x.classList.remove('sc-glow'));
      lastAct = now(); classHints = 0; classHintAt = now() + 5000;
      layout(); refreshCards(); refreshHearts();
      friendSeats.forEach(s => { s.a.stop(); s.a.base = null; s.a.draw(null); s.el.classList.remove('wave'); s.waving = false; });
      teach.stop(); teach.base = null; teach.draw(null);
      walkIn();
      ses.later(guideTick, 400);
    },
    leave() {
      ses.end(); TT.Act.unhint(); G.stop();
      if (R) { R.tools.forEach(t => t.remove()); R = null; }
      stage.querySelectorAll('.sc-pencil').forEach(x => x.remove());
      seats.forEach(s => s.a.stop()); teach.stop(); me.stop(); pal.stop(); tb.stop(); clearTimeout(tGestT);
      walking = false; seated = false;
    },
    render() {
      if (seated) mySeat.a.draw(mySeat.a.cur === undefined ? null : mySeat.a.cur);
      mySeat.el.querySelector('.sc-ag').innerHTML = armArt(S());
      if (R) { me.draw(me.cur === undefined ? null : me.cur); pal.draw(pal.cur === undefined ? null : pal.cur); }
    },
  };

  /* =====================================================================
     STYLE (only opacity / transform / translate animate, for older iPads)
     ===================================================================== */
  TT.css(`
.act.school .stage { background: #fff1f7; }
.act.school .sc-room { position: absolute; inset: 0; transition: opacity .3s; }
.act.school .sc-room.dim { opacity: .25; }
.act.school .sc-room > * { position: absolute; }
.act.school .sc-wall { background: linear-gradient(#fff6e6, #ffeedd); box-shadow: inset 0 -14px 0 #ffd0e6, inset 0 -18px 0 #f4b6d4; }
.act.school .sc-wall::before { content: ''; position: absolute; left: 0; right: 0; top: 0; height: 8px; background: repeating-linear-gradient(90deg, #ff9fd0 0 26px, #ffd24a 26px 52px, #7cc8ff 52px 78px, #7de3c4 78px 104px); opacity: .8; }
.act.school .sc-floor { background: repeating-linear-gradient(180deg, #f2cfa6 0 26px, #e9c094 26px 29px); }
.act.school .sc-rug { border-radius: 50%; background: radial-gradient(closest-side, #ffc9e4 0 55%, #ffb3d9 56% 64%, #ffd9ec 65% 82%, #ffb3d9 83% 100%, transparent 100%); opacity: .9; }
.act.school .sc-win { border: 7px solid #fff; border-radius: 16px; background: linear-gradient(#9fd8ff, #d9f1ff 70%, #b8f5c8 70%); box-shadow: 0 0 0 4px #f4b6d4; overflow: hidden; }
.act.school .sc-win i { position: absolute; left: 18%; top: 14%; width: 26%; aspect-ratio: 1; border-radius: 50%; background: #ffe066; box-shadow: 0 0 0 6px rgba(255, 224, 102, .35); }
.act.school .sc-win::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent calc(50% - 3px), #fff calc(50% - 3px) calc(50% + 3px), transparent 0), linear-gradient(transparent calc(50% - 3px), #fff 0 calc(50% + 3px), transparent 0); }
.act.school .sc-shelf { border-radius: 12px; background: #ffd9b0; border: 4px solid #c98c4e; box-shadow: inset 0 -6px 0 #f0c08a; }
.act.school .sc-shelf::before { content: '📚🧸🖍️'; position: absolute; left: 0; right: 0; top: 6%; text-align: center; font-size: calc(var(--u) * 6.5); letter-spacing: 2px; }
.act.school .sc-shelf::after { content: '🌍📕🎲'; position: absolute; left: 0; right: 0; bottom: 6%; text-align: center; font-size: calc(var(--u) * 6.5); border-top: 4px solid #c98c4e; padding-top: 2%; }
.act.school .sc-board { z-index: 2; background: #fff; border: 8px solid #c9a7ff; border-radius: 20px; box-shadow: 0 6px 0 rgba(140, 100, 200, .25), inset 0 0 0 3px #f1e8ff; }
.act.school .sc-tray-b { position: absolute; left: 12%; right: 12%; bottom: -16px; height: 10px; border-radius: 6px; background: #b08ee8; }
.act.school .sc-tray-b::before { content: ''; position: absolute; left: 14%; top: -6px; width: 30px; height: 7px; border-radius: 3px; background: #ff5fa2; box-shadow: 40px 0 0 #4dabf7, 80px 0 0 #5fc87a; }
.act.school .sc-cards { position: absolute; inset: 8px; display: grid; grid-template-columns: repeat(12, 1fr); grid-template-rows: repeat(2, 1fr); gap: 6px; }
.act.school .sc-card { grid-column: span 3; } .act.school .sc-card:nth-child(n+5) { grid-column: span 4; }
.act.school .sc-onum { position: absolute; top: -13px; left: 50%; margin-left: -13px; width: 26px; height: 26px; border-radius: 50%; background: #ff6fb5; color: #fff; font-size: 17px; line-height: 26px; text-align: center; z-index: 2; } .act.school .pc-order .sc-cell { position: relative; } .act.school .pc-order .sc-row { gap: 10px; padding-top: 14px; }
.act.school .sc-card { position: relative; border: 3px solid rgba(160, 110, 200, .35); border-radius: 18px; padding: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 4px 0 rgba(150, 90, 170, .25); min-width: 0; min-height: 0; }
.act.school .sc-card:active { transform: translateY(3px); box-shadow: 0 1px 0 rgba(150, 90, 170, .25); }
.act.school .sc-ci { font-size: var(--ci, 40px); line-height: 1.05; pointer-events: none; }
.act.school .sc-cs { display: flex; gap: 2px; pointer-events: none; }
.act.school .sc-cs svg { width: var(--cs, 18px); height: var(--cs, 18px); }
.act.school .sc-glow::before { content: ''; position: absolute; inset: -10px; border-radius: 26px; background: radial-gradient(closest-side, rgba(255, 224, 102, .9), rgba(255, 224, 102, 0)); z-index: -1; animation: toolglow 1s ease-in-out infinite; pointer-events: none; }
.act.school .sc-card.sc-glow { z-index: 1; border-color: #ffc21a; }
.act.school .sc-door { z-index: 2; cursor: pointer; }
.act.school .sc-door svg { width: 100%; height: 100%; }
.act.school .sc-door.open { transform: scale(1.06); opacity: .6; transition: transform .35s, opacity .35s; }
.act.school .sc-arrow { position: absolute; left: 50%; top: 56%; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 50%; background: #ff6fb5; color: #fff; box-shadow: 0 4px 0 #c2407e, 0 0 0 4px #fff; display: grid; place-items: center; animation: scArrow 1.4s ease-in-out infinite; pointer-events: none; }
.act.school .sc-arrow .ic { width: 62%; height: 62%; stroke-width: 3.6; }
@keyframes scArrow { 50% { translate: 7px 0; } }
.act.school .sc-teach { cursor: pointer; }
.act.school .sc-teach svg, .act.school .sc-walker svg, .act.school .sc-seat svg, .act.school .sc-bust svg { width: 100%; height: 100%; overflow: visible; }
.act.school .sc-seat svg, .act.school .sc-bust svg { overflow: hidden; }
.act.school .sc-walker { z-index: 7; pointer-events: none; will-change: transform; }
.act.school .sc-seat { z-index: 3; cursor: pointer; }
.act.school .sc-seat.front { z-index: 4; }
.act.school .sc-seat.empty .sc-cg, .act.school .sc-seat.empty .sc-ag { display: none; }
.act.school .sc-lid, .act.school .sc-arm { display: none; }
.act.school .sc-seat.wave .sc-arm { display: inline; transform-box: view-box; transform-origin: 207px 302px; animation: scWave .42s ease-in-out 4 alternate; }
@keyframes scWave { from { transform: rotate(-14deg); } to { transform: rotate(16deg); } }
.act.school .sc-seat.hop { animation: scHop .4s ease-out; }
@keyframes scHop { 40% { translate: 0 -10px; } }
.act.school .sc-hearts { position: absolute; left: 0; right: 0; top: -4%; text-align: center; font-size: calc(var(--u) * 3.6); line-height: 1; pointer-events: none; }
.act.school .sc-hearts i { font-style: normal; display: inline-block; animation: scHeart 1.8s ease-in-out infinite; }
.act.school .sc-hearts i:nth-child(2) { animation-delay: -.6s; } .act.school .sc-hearts i:nth-child(3) { animation-delay: -1.2s; }
@keyframes scHeart { 50% { translate: 0 -4px; } }
.act.school .bp { z-index: 30; }
/* lesson */
.act.school .sc-les { position: absolute; inset: 0; z-index: 7; display: none; }
.act.school .sc-les.on { display: block; animation: scZoom .34s ease-out; }
@keyframes scZoom { from { opacity: 0; transform: scale(.35); } }
.act.school .sc-les > * { position: absolute; }
.act.school .sc-lboard { background: #fff; border: 9px solid #c9a7ff; border-radius: 26px; box-shadow: 0 6px 0 rgba(140, 100, 200, .25); }
.act.school .sc-play { position: absolute; inset: 12px; display: flex; flex-direction: column; align-items: center; justify-content: space-evenly; }
.act.school .sc-bust { cursor: pointer; }
.act.school .sc-tch { cursor: default; }
.act.school .sc-tw { width: 100%; height: 100%; transform-origin: 50% 100%; }
.act.school .sc-tarm .pt, .act.school .sc-tarm .st { display: none; }
.act.school .sc-tch.flip .sc-tarm { transform: matrix(-1, 0, 0, 1, 300, 0); }
.act.school .sc-tch.point .pt { display: inline; transform-box: view-box; transform-origin: 212px 320px; animation: scPoint .45s ease-in-out 4 alternate; }
@keyframes scPoint { from { transform: rotate(-10deg); } to { transform: rotate(6deg); } }
.act.school .sc-tch.present .st { display: inline; transform-box: view-box; transform-origin: 212px 320px; animation: scPresent .6s ease-out; }
@keyframes scPresent { from { transform: translateY(60px) rotate(-20deg); } }
.act.school .sc-tch.nod .sc-tw { animation: scNod .35s ease-in-out 2; }
@keyframes scNod { 50% { transform: translateY(7px) rotate(1deg); } }
.act.school .sc-tch.tilt .sc-tw { animation: scTilt 1.1s ease-in-out; }
@keyframes scTilt { 25%, 70% { transform: rotate(-7deg); } }
.act.school .sc-bust.lean { animation: scLean .6s ease-in-out; }
@keyframes scLean { 50% { translate: 0 -8px; } }
/* dragged pieces: just the picture with a soft shadow, no box */
.act.school .sc-tool .sc-pc { width: 100%; height: 100%; display: grid; place-items: center; line-height: 1; }
.act.school .sc-tool svg { width: 100%; height: 100%; }
.act.school .tool.sc-glow::before { inset: -18%; border-radius: 50%; }
.act.school .sc-ghost { display: grid; place-items: center; width: 100%; height: 100%; line-height: 1; opacity: 0; transition: opacity .15s; pointer-events: none; }
.act.school .sc-ghost svg { width: 100%; height: 100%; }
.act.school .lifted .sc-ghost, .act.school .used .sc-ghost { opacity: .22; }
.act.school .sc-slot.tile { border-radius: 22%; background: #fff; box-shadow: 0 0 0 3px #e3c6ec, 0 4px 0 rgba(150, 90, 170, .2); }
.act.school .sc-wig { animation: scWig .5s ease-in-out; }
@keyframes scWig { 20% { translate: -8px 0; rotate: -4deg; } 40% { translate: 7px 0; rotate: 4deg; } 60% { translate: -5px 0; } 80% { translate: 3px 0; } }
.act.school .sc-ch { position: relative; border: none; border-radius: 22px; background: #fff; box-shadow: 0 5px 0 rgba(150, 90, 170, .28), 0 0 0 3px #e3c6ec; min-width: 84px; min-height: 96px; padding: 8px 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #7a4fb8; animation: scPop .35s ease-out backwards; }
.act.school .sc-ch b { font-size: 46px; line-height: 1; font-weight: 700; }
.act.school .sc-ch.right { background: #e3ffe9; box-shadow: 0 5px 0 rgba(60, 170, 100, .35), 0 0 0 4px #5fc87a; }
.act.school .sc-dots { display: flex; flex-wrap: wrap; justify-content: center; gap: 3px; max-width: 60px; }
.act.school .sc-dots i { width: 9px; height: 9px; border-radius: 50%; background: #ff6fb5; }
@keyframes scPop { from { transform: scale(.3); opacity: 0; } }
@keyframes scPopS { from { scale: .3; opacity: 0; } }
.act.school .sc-choices { display: flex; gap: 14px; justify-content: center; min-height: 104px; }
.act.school .sc-tnum { font-size: 1.2em; font-weight: 700; color: #7a4fb8; }
.act.school .sc-tlet { font-size: 1.15em; font-weight: 700; margin-right: 4px; }
.act.school .sc-tshape { display: inline-block; width: 1.3em; height: 1.3em; vertical-align: middle; }
.act.school .sc-tshape svg { width: 100%; height: 100%; }
/* counting */
.act.school .pc-count .sc-field { position: relative; width: 100%; flex: 1; }
.act.school .sc-cspot { position: absolute; }
.act.school .sc-crow { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 6px 0; }
.act.school .sc-cbox { position: relative; min-width: 170px; max-width: 300px; min-height: 96px; padding: 8px 12px; border-radius: 24px; background: linear-gradient(#fff7fc, #ffe3f1); box-shadow: inset 0 0 0 4px #ffb3d9, 0 5px 0 rgba(217, 75, 151, .2); display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; }
.act.school .sc-cbox.bump { animation: scBump .3s ease-out; }
@keyframes scBump { 40% { transform: scale(1.06, .94); } }
.act.school .sc-cpile { display: flex; flex-wrap: wrap; justify-content: center; font-size: 30px; line-height: 1; min-height: 30px; }
.act.school .sc-cpile span { animation: scPop .3s ease-out; margin: -2px; }
.act.school .sc-cdots { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; min-height: 20px; }
.act.school .sc-dot { width: 20px; height: 20px; border-radius: 50%; background: #ff6fb5; box-shadow: inset 0 -3px 0 rgba(0, 0, 0, .12); animation: scPop .25s ease-out; }
.act.school .sc-q { width: 84px; height: 96px; border-radius: 22px; border: 4px dashed #ff6fb5; background: #fff3fa; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; font-size: 40px; color: #7a4fb8; line-height: 1; }
.act.school .sc-q > span { animation: scPulse 1.4s ease-in-out infinite; }
.act.school .sc-q b { font-size: 46px; }
.act.school .sc-q.ok { border: 4px solid #5fc87a; background: #e3ffe9; animation: scPop .3s ease-out; }
.act.school .sc-want { box-shadow: 0 0 0 5px rgba(255, 210, 74, .8); }
.act.school .sc-numi { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #7a4fb8; }
.act.school .sc-numi b, .act.school .sc-slot.num b { font-size: 46px; line-height: 1; font-weight: 700; }
.act.school .sc-slot.num .sc-ghost { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; color: #7a4fb8; }
/* letters */
.act.school.land .pc-letters { flex-direction: row; }
.act.school .sc-lt { position: relative; flex: none; background: #fbf7ff; border-radius: 24px; box-shadow: inset 0 0 0 3px #efe4fb; }
.act.school .sc-trace { width: 100%; height: 100%; touch-action: none; overflow: visible; cursor: crosshair; }
.act.school .tr-g { fill: none; stroke: #ede3f8; stroke-width: 11; stroke-linecap: round; stroke-linejoin: round; }
.act.school .tr-g.now { stroke: #b99be6; stroke-dasharray: .1 6.5; stroke-width: 6.5; }
.act.school .tr-ink { fill: none; stroke-width: 10; stroke-linecap: round; stroke-linejoin: round; }
.act.school .sc-trace.full .tr-ink { stroke-width: 13; }
.act.school .sc-pair { position: absolute; right: 4%; bottom: 4%; font-size: 0; line-height: 1; }
.act.school .sc-pair.on { font-size: calc(var(--u) * 13); animation: scPop .4s ease-out; }
.act.school .sc-pics { display: flex; gap: 12px; justify-content: center; min-height: 100px; }
.act.school.land .sc-pics { flex-direction: column; }
.act.school .sc-pic span { font-size: 50px; line-height: 1; }
.act.school .sc-pencil { position: absolute; left: 0; top: 0; width: 60px; height: 60px; z-index: 25; pointer-events: none; filter: drop-shadow(0 4px 4px rgba(90, 40, 110, .3)); }
.act.school .sc-pencil svg { width: 100%; height: 100%; overflow: visible; }
/* shapes */
.act.school .sc-sorter { display: flex; gap: 4%; justify-content: center; align-items: center; padding: 16px 18px 22px; width: 96%; border-radius: 24px; background: linear-gradient(#ffd9b0, #ffc796); box-shadow: inset 0 -8px 0 #f0b37a, 0 6px 0 rgba(170, 110, 60, .3); }
.act.school .sc-sorter.full { background: linear-gradient(#ffe7c9, #ffd8ac); }
.act.school .sc-hole { position: relative; }
.act.school .sc-hole svg { width: 100%; height: 100%; }
.act.school .sc-hole.filled svg { animation: scPop .3s ease-out; }
.act.school .sc-slots { display: flex; gap: 6%; justify-content: center; width: 100%; }
.act.school .sc-slot { flex: none; position: relative; }
.act.school .pc-paint { flex-direction: column; }
.act.school.land .pc-paint { flex-direction: row-reverse; }
.act.school .sc-pots { display: flex; gap: 6px; justify-content: center; }
.act.school.land .sc-pots { flex-direction: column; }
.act.school .sc-pot { position: relative; width: 56px; height: 66px; margin-top: 40px; flex: none; }
.act.school .sc-pot svg { width: 100%; height: 100%; pointer-events: none; }
.act.school .sc-picbox svg { width: 100%; height: 100%; overflow: visible; }
.act.school .sc-part { fill: var(--f, #ffffff); stroke: none; transition: fill .5s ease; }
.act.school .sc-line { fill: none; stroke: #8f74b8; stroke-width: 1.6; stroke-linejoin: round; pointer-events: none; }
.act.school .sc-wet { pointer-events: none; }
.act.school .sc-hl.sc-hlin { animation: scFadeIn .5s ease-out .2s backwards, scBlink .9s ease-in-out infinite .7s; }
.act.school .sc-hl.sc-hlgone { opacity: 0; transition: opacity .4s ease; }
@keyframes scFadeIn { from { opacity: 0; } }
.act.school .sc-fading { opacity: 0 !important; transition: opacity .25s ease !important; pointer-events: none !important; }
.act.school .sc-play.sc-fadein { animation: scFadeIn .3s ease-out; }
.act.school .sc-les.sc-off { opacity: 0; transition: opacity .3s ease; pointer-events: none; }
.act.school .sc-walker { transition: opacity .35s ease; }
.act.school .sc-walker.sc-gone { opacity: 0; }
.act.school .sc-seat .sc-cg, .act.school .sc-seat .sc-ag { animation: scFadeIn .4s ease-out; }
.act.school .sc-pencil { transition: opacity .2s ease; }
.act.school .sc-cs svg.sc-newstar { animation: scPop .45s cubic-bezier(.3, 1.6, .6, 1); }
.act.school .sc-hl { fill: none; stroke: #ff5fa2; stroke-width: 2.6; stroke-dasharray: 3 2.4; animation: scBlink .9s ease-in-out infinite; pointer-events: none; }
@keyframes scBlink { 50% { opacity: .2; } }
/* adding */
.act.school .sc-eq { display: flex; align-items: center; justify-content: center; gap: 8px; }
.act.school .sc-grp { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; padding: 7px; border-radius: 20px; background: #fff3fa; box-shadow: inset 0 0 0 3px #ffd0e6; }
.act.school .sc-fs { position: relative; }
.act.school .sc-op { font-size: 46px; color: #ff6fb5; font-weight: 700; }
.act.school .sc-basket { position: relative; }
.act.school .sc-basket svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.act.school .sc-basket.full svg { animation: scHop .4s ease-out; }
.act.school .sc-bpile { position: absolute; left: 10%; right: 10%; top: 4%; height: 32%; display: flex; justify-content: center; align-items: flex-end; flex-wrap: wrap-reverse; line-height: .8; }
.act.school .sc-bpile span { margin: 0 -2px; animation: scPop .3s ease-out; }
.act.school .sc-blabel { position: absolute; left: 22%; right: 22%; top: 50%; height: 34%; border-radius: 14px; background: #fff; box-shadow: 0 0 0 3px #a8743a; display: flex; align-items: center; justify-content: center; gap: 6px; }
.act.school .sc-bdots { display: flex; flex-wrap: wrap; gap: 3px; max-width: 64px; justify-content: center; }
.act.school .sc-bdots i { width: 11px; height: 11px; border-radius: 50%; background: #ff6fb5; animation: scPop .25s ease-out; }
.act.school .sc-bq { font-size: 28px; color: #c9a7ff; }
.act.school .sc-bq.ok { color: #33b86b; animation: scPop .3s ease-out; }
/* pattern */
.act.school .sc-row { display: flex; gap: 6px; justify-content: center; }
.act.school .sc-cell { display: grid; place-items: center; line-height: 1; border-radius: 18px; background: #fff; box-shadow: 0 0 0 3px #efe4fb; animation: scPop .35s ease-out backwards; }
.act.school .sc-cell.q { box-shadow: 0 0 0 4px #ff9fd0; background: #fff3fa; border: 3px dashed #ff6fb5; }
.act.school .sc-cell.ok { box-shadow: 0 0 0 4px #5fc87a; background: #e3ffe9; }
.act.school .sc-cell.sing { animation: scSing .4s ease-out; }
@keyframes scSing { 40% { translate: 0 -14px; scale: 1.1; } }
/* music */
.act.school .sc-xylo { display: flex; align-items: center; gap: 8px; padding: 18px 22px; border-radius: 26px; background: #f6e6d4; box-shadow: inset 0 -8px 0 #e8cfb4; }
.act.school .sc-bar { position: relative; border: 4px solid; border-radius: 16px; padding: 0; box-shadow: 0 5px 0 rgba(0, 0, 0, .15); flex: none; }
.act.school .sc-bar i { position: absolute; left: 50%; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: #fff; opacity: .85; }
.act.school .sc-bar i:first-child { top: 10%; } .act.school .sc-bar i:last-child { bottom: 10%; }
.act.school .sc-bar.lit { animation: scLit .45s ease-out; }
.act.school .sc-bar.lit::after { content: ''; position: absolute; inset: -12px; border-radius: 22px; border: 6px solid #fff; box-shadow: 0 0 0 5px #ffe066; animation: scRing .45s ease-out forwards; pointer-events: none; }
@keyframes scLit { 30% { transform: scale(1.1) translateY(-8px); } }
@keyframes scRing { from { opacity: 1; } to { opacity: 0; } }
.act.school .sc-replay { position: absolute; left: 4px; top: 4px; width: 58px; height: 58px; border-radius: 50%; border: none; background: #fff; color: #d94b97; box-shadow: 0 4px 0 rgba(150, 90, 170, .3), 0 0 0 3px #efe4fb; display: grid; place-items: center; padding: 0; }
.act.school .sc-replay .ic { width: 56%; height: 56%; stroke-width: 3.2; }
.act.school .sc-bar.sc-glow::before { inset: -10px; border-radius: 20px; }
/* rewards */
.act.school .sc-bigstar { width: 46%; max-width: 320px; aspect-ratio: 1; animation: scBig 1.6s ease-out; }
.act.school .sc-bigstar svg { width: 100%; height: 100%; }
@keyframes scBig { 0% { transform: scale(0) rotate(-90deg); } 40% { transform: scale(1.15) rotate(8deg); } 60% { transform: scale(1); } }
.act.school .sc-fly { position: absolute; z-index: 30; pointer-events: none; transition: transform .85s cubic-bezier(.5, -.3, .6, 1); }
.act.school .sc-fly svg { width: 100%; height: 100%; }
@media (max-width: 520px) { .act.school .steps { gap: 4px; margin-left: 2px; } .act.school .steps i { width: 36px; height: 36px; font-size: 19px; } }
.act.school:not(.land) .sc-play { bottom: 84px; }
.lowfx .act.school .sc-pencil { filter: none; }
/* idle life: only inner wrappers animate, never the element that is dragged */
/* the shadow sits on the animated inner picture (rasterised once, moved by the compositor), not on the
   dragged element: a filter on a parent of something animating would be redrawn every frame */
.act.school .tool.sc-tool { filter: none; }
.act.school .sc-tool .sc-in { width: 100%; height: 100%; animation: scBob 2.6s ease-in-out infinite; filter: drop-shadow(0 5px 5px rgba(90, 40, 110, .28)); }
.act.school .tool.held .sc-in { filter: drop-shadow(0 14px 12px rgba(90, 40, 110, .32)); }
.lowfx .act.school .sc-tool .sc-in { filter: none; }
.act.school .tool.held .sc-in { animation: scSquash .3s ease-out; }
@keyframes scBob { 0%, 100% { translate: 0 0; rotate: -2deg; } 50% { translate: 0 -5px; rotate: 2deg; } }
@keyframes scSquash { 0% { scale: 1; } 35% { scale: 1.15 .86; } 70% { scale: .94 1.08; } 100% { scale: 1; } }
.act.school .sc-ci { animation: scBob 3s ease-in-out infinite; }
.act.school .sc-card:nth-child(2n) .sc-ci { animation-delay: -1s; } .act.school .sc-card:nth-child(3n) .sc-ci { animation-delay: -2s; }
.act.school .sc-bob { display: inline-block; animation: scBob 2.4s ease-in-out infinite; }
@keyframes scPulse { 50% { scale: 1.14; } }
.act.school .tr-start circle { transform-box: fill-box; transform-origin: center; animation: scPulse 1.2s ease-in-out infinite; }
.act.school .sc-basket svg { animation: scSway 3s ease-in-out infinite; transform-origin: 50% 100%; }
@keyframes scSway { 0%, 100% { rotate: -1.5deg; } 50% { rotate: 1.5deg; } }
.act.school .sc-bar i { animation: scTw 1.6s ease-in-out infinite; animation-delay: var(--d, 0s); }
@keyframes scTw { 50% { opacity: .35; } }
.act.school .sc-mrest { width: 70px; height: 120px; flex: none; }
.act.school:not(.land) .pc-music .sc-xylo { margin-top: 56px; }
.act.school .sc-cspot.used .sc-ghost { opacity: 0; }
.act.school .sc-mallet .sc-in { transform-origin: 50% 20%; }
.lowfx .act.school .sc-in, .lowfx .act.school .sc-ci, .lowfx .act.school .sc-bob, .lowfx .act.school .sc-q > span, .lowfx .act.school .tr-start circle, .lowfx .act.school .sc-basket svg, .lowfx .act.school .sc-bar i { animation: none; }
.lowfx .act.school .sc-arrow, .lowfx .act.school .sc-hearts i, .lowfx .act.school .sc-hl { animation: none; }
`);
})(window.TT);
