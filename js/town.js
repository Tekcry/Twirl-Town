/* Twirl Town - the street outside: walk to a building and go in. */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx, A = TT.App, S = A.S, { shade, HEART, STAR } = TT;
  const CW = 340, GROUND = 520, H = 640;
  // [id, scene, sign emoji, name, draw]
  const PLACES = [
    ['family', 'house', '🏡', 'Home', 'home'],
    ['hair', 'hair', '💇‍♀️', 'Hair Salon', 'shop'],
    ['nails', 'nails', '💅', 'Nail Spa', 'shop'],
    ['phone', 'phone', '📱', 'Phone Shop', 'shop'],
    ['school', 'school', '🏫', 'School', 'school'],
    ['park', 'games', '🎡', 'Playground', 'park'],
    ['pool', 'pool', '🏊‍♀️', 'Pool', 'pool'],
    ['seaside', 'beach', '🏝️', 'Beach', 'shore'],
    ['beach', 'house', '🏖️', 'Beach House', 'beach'],
    ['penthouse', 'house', '🌆', 'Penthouse', 'tower'],
    ['pink', 'house', '💖', 'Pink Palace', 'palace'],
  ];
  const COLS = { hair: ['#c9a7ff', '#8a63f5'], nails: ['#ffc4a8', '#ff7f73'], phone: ['#a6f0e0', '#26b5a8'] };
  const W = PLACES.length * CW;
  const txt = (x, y, t, size, fill = '#fff', stroke = '#d94b97') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="${size}" fill="${fill}" stroke="${stroke}" stroke-width="${size / 5}" paint-order="stroke">${t}</text>`;
  const door = (cx, c, open) => open
    ? `<rect x="${cx - 32}" y="${GROUND - 110}" width="64" height="110" rx="6" fill="#3a2f4a"/><path d="M${cx - 32},${GROUND - 110} L${cx - 10},${GROUND - 100} L${cx - 10},${GROUND} L${cx - 32},${GROUND}Z" fill="${c}"/>`
    : `<rect x="${cx - 32}" y="${GROUND - 110}" width="64" height="110" rx="6" fill="${c}" stroke="${shade(c, -0.3)}" stroke-width="3"/><circle cx="${cx + 20}" cy="${GROUND - 52}" r="5" fill="#ffd24a"/>`;

  function building(p, i, openId) {
    const [id, , icon, name, kind] = p, x = i * CW, cx = x + CW / 2, open = openId === id;
    let s = `<g class="bld" data-p="${id}">`;
    if (kind === 'shop') {
      const [a, b] = COLS[id];
      s += `<rect x="${x + 24}" y="190" width="${CW - 48}" height="${GROUND - 190}" rx="12" fill="${a}" stroke="${b}" stroke-width="4"/>`;
      s += `<rect x="${x + 14}" y="172" width="${CW - 28}" height="30" rx="8" fill="${b}"/>`;
      s += [0, 1, 2, 3, 4, 5, 6].map(k => `<path d="M${x + 24 + k * 42},262 l42,0 l0,18 q-21,18 -42,0z" fill="${k % 2 ? '#fff' : b}"/>`).join('');
      s += `<rect x="${x + 44}" y="300" width="96" height="110" rx="10" fill="#e8f6ff" stroke="${b}" stroke-width="4"/><rect x="${x + CW - 140}" y="300" width="96" height="110" rx="10" fill="#e8f6ff" stroke="${b}" stroke-width="4"/>`;
      s += `<text x="${x + 92}" y="374" text-anchor="middle" font-size="50">${icon}</text><text x="${x + CW - 92}" y="374" text-anchor="middle" font-size="50">✨</text>`;
      s += `<rect x="${x + 70}" y="208" width="${CW - 140}" height="46" rx="22" fill="#fff" stroke="${b}" stroke-width="4"/>` + txt(cx, 244, icon, 32, b, '#fff');
      s += door(cx, b, open);
    } else if (kind === 'home') {
      s += `<path d="M${x + 30},250 L${cx},120 L${x + CW - 30},250Z" fill="#ff6fb5" stroke="#d94b97" stroke-width="4"/><rect x="${x + 50}" y="248" width="${CW - 100}" height="${GROUND - 248}" fill="#ffe1f0" stroke="#e7b6cf" stroke-width="4"/>`;
      s += `<path d="${HEART}" transform="translate(${cx} 200) scale(26)" fill="#fff"/>`;
      s += `<rect x="${x + 72}" y="290" width="64" height="64" rx="8" fill="#bfe6ff" stroke="#e7b6cf" stroke-width="4"/><rect x="${x + CW - 136}" y="290" width="64" height="64" rx="8" fill="#bfe6ff" stroke="#e7b6cf" stroke-width="4"/>`;
      s += door(cx, '#ff8fc7', open);
    } else if (kind === 'beach') {
      s += `<path d="M${x + 30},280 L${cx},170 L${x + CW - 30},280Z" fill="#7cc8ff" stroke="#4a96f0" stroke-width="4"/><rect x="${x + 50}" y="278" width="${CW - 100}" height="${GROUND - 300}" fill="#eaf6ff" stroke="#9ccbe8" stroke-width="4"/>`;
      s += `<rect x="${x + 50}" y="${GROUND - 22}" width="12" height="22" fill="#c98a4a"/><rect x="${x + CW - 62}" y="${GROUND - 22}" width="12" height="22" fill="#c98a4a"/>`;
      s += `<rect x="${x + 70}" y="314" width="60" height="50" rx="8" fill="#ffe066" stroke="#c9a14a" stroke-width="3"/><rect x="${x + CW - 130}" y="314" width="60" height="50" rx="8" fill="#ffe066" stroke="#c9a14a" stroke-width="3"/>`;
      s += `<text x="${x + CW - 30}" y="${GROUND - 4}" text-anchor="middle" font-size="90">🌴</text>`;
      s += door(cx, '#7cc8ff', open);
    } else if (kind === 'shore') {
      // open beach: sea on the horizon, sand, a striped umbrella, a sandcastle and a little gate arch
      s += `<rect x="${x}" y="300" width="${CW}" height="${GROUND - 300}" fill="#5fb8f5"/>`;
      s += `<path d="M${x},318 ${Array.from({ length: 8 }, (_, k) => `q${CW / 16},-12 ${CW / 8},0`).join(' ')} L${x + CW},300 L${x},300Z" fill="#9fd6ff"/>`;
      s += `<path d="M${x},${GROUND - 70} Q${x + CW * .3},${GROUND - 104} ${x + CW * .6},${GROUND - 80} T${x + CW},${GROUND - 76} L${x + CW},${GROUND} L${x},${GROUND}Z" fill="#f6dfa4" stroke="#d9b76a" stroke-width="3"/>`;
      s += `<path d="M${x},${GROUND - 70} Q${x + CW * .3},${GROUND - 104} ${x + CW * .6},${GROUND - 80}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`;
      s += `<path d="M${x + 70},${GROUND - 6} L${x + 96},${GROUND - 190}" stroke="#8a6a9e" stroke-width="6" stroke-linecap="round"/>`;
      s += `<path d="M${x + 10},${GROUND - 168} Q${x + 100},${GROUND - 260} ${x + 186},${GROUND - 186} Z" fill="#ff6f91" stroke="#d94b74" stroke-width="4"/><path d="M${x + 66},${GROUND - 196} Q${x + 96},${GROUND - 250} ${x + 126},${GROUND - 194} Z" fill="#fff"/>`;
      s += `<g transform="translate(${x + CW - 100} ${GROUND - 20})"><rect x="-44" y="-40" width="88" height="40" fill="#f2d28a" stroke="#c9a14a" stroke-width="3"/><rect x="-30" y="-74" width="60" height="36" fill="#f2d28a" stroke="#c9a14a" stroke-width="3"/><path d="M-30,-74 l0,-10 l10,0 l0,10 m10,0 l0,-10 l10,0 l0,10 m10,0 l0,-10 l10,0 l0,10" fill="#f2d28a" stroke="#c9a14a" stroke-width="3"/><path d="M0,-84 L0,-112 L22,-104 L0,-96" fill="#ff4fa3" stroke="#c9a14a" stroke-width="2"/><rect x="-8" y="-22" width="16" height="22" rx="8" fill="#c9a14a"/></g>`;
      s += `<path d="M${cx - 64},${GROUND} L${cx - 64},${GROUND - 116} Q${cx},${GROUND - 170} ${cx + 64},${GROUND - 116} L${cx + 64},${GROUND}" fill="none" stroke="#7cc8ff" stroke-width="14" stroke-linecap="round"/>`;
      s += `<circle cx="${x + CW - 50}" cy="120" r="40" fill="#ffe066" stroke="#ffc34a" stroke-width="4"/>`;
    } else if (kind === 'tower') {
      s += `<rect x="${x + 70}" y="40" width="${CW - 140}" height="${GROUND - 40}" rx="8" fill="#3a3f55" stroke="#22263a" stroke-width="4"/><rect x="${x + 60}" y="24" width="${CW - 120}" height="30" rx="8" fill="#ffd24a"/>`;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) s += `<rect x="${x + 92 + c * 42}" y="${74 + r * 44}" width="28" height="28" rx="4" fill="${(r + c) % 3 ? '#bfe6ff' : '#ffe9a8'}"/>`;
      s += `<path d="${STAR}" transform="translate(${cx} 14) scale(14)" fill="#ffd24a"/>`;
      s += door(cx, '#ffd24a', open);
    } else if (kind === 'palace') {
      s += `<rect x="${x + 50}" y="220" width="${CW - 100}" height="${GROUND - 220}" fill="#ffb3d9" stroke="#e0559c" stroke-width="4"/>`;
      s += [x + 30, x + CW - 90].map(tx => `<rect x="${tx}" y="170" width="60" height="${GROUND - 170}" fill="#ff8fc7" stroke="#e0559c" stroke-width="4"/><path d="M${tx - 6},172 L${tx + 30},110 L${tx + 66},172Z" fill="#ff4fa3" stroke="#e0559c" stroke-width="4"/>`).join('');
      s += `<path d="M${x + 50},222 Q${cx},150 ${x + CW - 50},222Z" fill="#ff6fb5" stroke="#e0559c" stroke-width="4"/><path d="${HEART}" transform="translate(${cx} 300) scale(30)" fill="#fff"/>`;
      s += door(cx, '#ff4fa3', open);
    } else if (kind === 'school') {
      // red-brick school with a bell tower, clock and big windows
      s += `<rect x="${x + 26}" y="230" width="${CW - 52}" height="${GROUND - 230}" fill="#f3a38f" stroke="#c96a55" stroke-width="4"/>`;
      s += `<path d="M${x + 14},236 L${cx},150 L${x + CW - 14},236Z" fill="#7cc8ff" stroke="#4a96f0" stroke-width="4"/>`;
      s += `<rect x="${cx - 34}" y="80" width="68" height="90" fill="#fff4e0" stroke="#c96a55" stroke-width="4"/><path d="M${cx - 44},84 L${cx},40 L${cx + 44},84Z" fill="#ff8a3d" stroke="#c96a55" stroke-width="4"/>`;
      for (let k = 0; k < 3; k++) s += `<rect x="${x + 48 + k * 92}" y="270" width="60" height="70" rx="6" fill="#bfe6ff" stroke="#c96a55" stroke-width="4"/><path d="M${x + 78 + k * 92},270 L${x + 78 + k * 92},340" stroke="#c96a55" stroke-width="3"/>`;
      s += `<rect x="${x + 26}" y="${GROUND - 14}" width="${CW - 52}" height="14" fill="#c96a55"/>`;
      s += `<path d="M${x + 40},180 L${x + 40},120" stroke="#8a6a9e" stroke-width="4"/><path d="M${x + 42},122 L${x + 78},132 L${x + 42},142Z" fill="#ff4fa3"/>`;
      s += door(cx, '#7cc8ff', open);
    } else if (kind === 'pool') {
      // swimming pool building: big wavy roof, glass front showing water, a slide out the side
      s += `<rect x="${x + 30}" y="236" width="${CW - 60}" height="${GROUND - 236}" fill="#e8f6ff" stroke="#4a96f0" stroke-width="4"/>`;
      s += `<path d="M${x + 18},244 Q${x + 70},196 ${x + 122},236 Q${x + 170},196 ${x + 218},236 Q${x + 266},196 ${x + CW - 18},244Z" fill="#7cc8ff" stroke="#4a96f0" stroke-width="4"/>`;
      s += `<rect x="${x + 50}" y="282" width="${CW - 100}" height="96" rx="10" fill="#bfe6ff" stroke="#4a96f0" stroke-width="4"/>`;
      s += `<path d="M${x + 56},344 q20,-12 40,0 t40,0 t40,0 t40,0 t40,0 L${x + CW - 56},372 L${x + 56},372Z" fill="#4ab0ff" opacity=".8"/>`;
      s += `<path d="M${x + CW - 40},250 Q${x + CW + 10},330 ${x + CW - 20},${GROUND - 40}" fill="none" stroke="#ffd24a" stroke-width="16" stroke-linecap="round"/><path d="M${x + CW - 40},250 Q${x + CW + 10},330 ${x + CW - 20},${GROUND - 40}" fill="none" stroke="#ff8fc7" stroke-width="5" stroke-dasharray="10 12"/>`;
      s += `<circle cx="${x + 80}" cy="${GROUND - 60}" r="20" fill="none" stroke="#ff4d5e" stroke-width="10"/><circle cx="${x + 80}" cy="${GROUND - 60}" r="20" fill="none" stroke="#fff" stroke-width="10" stroke-dasharray="10 21"/>`;
      s += door(cx, '#4a96f0', open);
    } else if (kind === 'park') {
      s += `<path d="M${x + 40},${GROUND} L${x + 70},320 L${x + 130},320 L${x + 160},${GROUND}" fill="none" stroke="#ff8a3d" stroke-width="10"/><path d="M${x + 70},320 L${x + 130},320" stroke="#ff8a3d" stroke-width="10"/><path d="M${x + 88},320 L${x + 88},440 M${x + 112},320 L${x + 112},440" stroke="#8a7a9a" stroke-width="3"/><rect x="${x + 80}" y="438" width="40" height="10" rx="4" fill="#7cc8ff"/>`;
      s += `<path d="M${x + 200},${GROUND} L${x + 220},330 L${x + 250},330 L${x + 250},${GROUND}" fill="none" stroke="#9b6bff" stroke-width="10"/><path d="M${x + 250},340 Q${x + 290},420 ${x + 320},${GROUND - 8}" fill="none" stroke="#ffd24a" stroke-width="18" stroke-linecap="round"/>`;
      s += `<rect x="${x + 90}" y="200" width="${CW - 180}" height="52" rx="24" fill="#fff" stroke="#33b86b" stroke-width="4"/>` + txt(cx, 238, icon, 34, '#33b86b', '#fff');
      s += `<rect x="${cx - 40}" y="${GROUND - 70}" width="80" height="70" fill="none"/>`;
    }
    if (kind !== 'shop' && kind !== 'park' && kind !== 'shore') s += `<rect x="${cx - 90}" y="${GROUND - 160}" width="180" height="40" rx="20" fill="#fff" stroke="#e7b6cf" stroke-width="3"/>` + txt(cx, GROUND - 129, icon, 26, '#d94b97', '#fff');
    s += `<g transform="translate(${cx} ${kind === 'tower' ? 80 : kind === 'shop' ? 130 : kind === 'school' ? 126 : 96})"><g class="bsign"><circle r="34" fill="#fff" stroke="#ffb3d9" stroke-width="4"/><text y="12" text-anchor="middle" font-size="36">${icon}</text></g></g>`;
    s += `<rect x="${x}" y="0" width="${CW}" height="${GROUND}" fill="transparent"/></g>`;
    return s;
  }

  const sec = A.shell('town', '', '');
  sec.querySelector('.drawer').remove();
  const stage = sec.querySelector('.stage');
  stage.innerHTML = `<div class="town-scroll"><svg class="town-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMid meet"></svg></div>`;
  const scroller = stage.querySelector('.town-scroll'), svg = stage.querySelector('.town-svg');
  const me = { x: CW / 2, target: CW / 2, face: 1, phase: 0, amt: 0, walking: false, pending: null };
  let raf = 0, lastT = 0, openId = null, progX = -1;

  function render() {
    let s = `<defs><linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd6ff"/><stop offset="1" stop-color="#ffe6f4"/></linearGradient></defs>`;
    s += `<rect width="${W}" height="${H}" fill="url(#tsky)"/>`;
    for (let i = 0; i < 10; i++) s += `<g class="cloud" style="animation-delay:${-i * 3}s"><ellipse cx="${i * 290 + 60}" cy="${60 + (i % 3) * 30}" rx="50" ry="20" fill="#fff" opacity=".9"/><ellipse cx="${i * 290 + 90}" cy="${50 + (i % 3) * 30}" rx="34" ry="22" fill="#fff" opacity=".9"/></g>`;
    s += `<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="#f6e3d0"/><rect y="${GROUND}" width="${W}" height="10" fill="#e8cdb4"/><rect y="${H - 40}" width="${W}" height="40" fill="#9aa4b8"/>`;
    for (let i = 0; i < W / 80; i++) s += `<rect x="${i * 80 + 20}" y="${H - 22}" width="40" height="6" rx="3" fill="#fff"/>`;
    PLACES.forEach((p, i) => { s += building(p, i, openId); });
    for (let i = 0; i < PLACES.length; i++) s += `<text x="${i * CW}" y="${GROUND + 6}" text-anchor="middle" font-size="44">🌷</text>`;
    s += `<g id="tme"></g>`;
    svg.innerHTML = s;
    drawMe();
  }
  function drawMe() {
    const g = svg.querySelector('#tme'); if (!g) return;
    g.innerHTML = `<g class="tflip"><g transform="translate(-150 -556)">${TT.renderRig(S(), { expr: 'happy' }, 'tr')}</g></g>`;
    placeMe();
  }
  function placeMe() {
    const g = svg.querySelector('#tme'); if (!g) return;
    g.setAttribute('transform', `translate(${me.x.toFixed(1)} ${GROUND + 70})`);
    g.firstElementChild.setAttribute('transform', `scale(${(.36 * me.face).toFixed(2)} .36)`);
    TT.poseRig(g, me.phase, me.amt);
  }
  // keep her in view
  function follow(smooth) {
    const r = svg.getBoundingClientRect(), k = r.width / W;
    const want = me.x * k - scroller.clientWidth / 2;
    if (!smooth) { scroller.scrollLeft = want; progX = scroller.scrollLeft; return; }
    // walking: the street only slides along when she gets close to the edge of the screen (no pulling back to her)
    const sx = me.x * k - scroller.scrollLeft, m = Math.min(160, scroller.clientWidth * .22), tx = me.target * k - scroller.scrollLeft;
    if (tx > m && tx < scroller.clientWidth - m) return; // she's walking to somewhere already in view: the street waits for her
    const need = sx < m ? sx - m : sx > scroller.clientWidth - m ? sx - (scroller.clientWidth - m) : 0;
    if (Math.abs(need) > .5) scroller.scrollLeft += need * .12;
    progX = scroller.scrollLeft;
  }
  function tick(t) {
    const dt = Math.min(50, t - (lastT || t)); lastT = t;
    const dx = me.target - me.x;
    const looking = touching || t - userAt < 700; // the child is swiping: the camera is theirs, she walks after it
    if (Math.abs(dx) > 3) { me.x += Math.sign(dx) * Math.min(Math.abs(dx), .42 * (1 + Math.min(1.2, Math.abs(dx) / 700)) * dt); me.face = Math.sign(dx); me.walking = true; if (!looking) follow(true); }
    else if (me.walking) { me.walking = false; if (me.pending) enter(me.pending); }
    me.amt += ((me.walking ? 1 : 0) - me.amt) * Math.min(1, dt * .012);
    if (me.walking) me.phase += dt * .013; else me.phase *= .9;
    placeMe();
    raf = requestAnimationFrame(tick);
  }
  function enter(p) {
    me.pending = null; openId = p[0]; render(); Sfx.whoosh();
    setTimeout(() => {
      openId = null; S().townX = Math.round(me.x); A.save();
      if (p[1] === 'house') { TT.House.enterHouse(p[0]); A.go('house'); } else A.go(p[1]);
    }, 600);
  }
  let down = null, touching = false, userAt = -1e9;
  const startLook = () => { touching = true; userAt = performance.now(); };
  const endLook = () => { touching = false; userAt = performance.now(); };
  ['pointerdown', 'touchstart', 'mousedown'].forEach(ev => scroller.addEventListener(ev, startLook, { passive: true }));
  ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(ev => scroller.addEventListener(ev, endLook, { passive: true }));
  window.addEventListener('mouseup', () => { if (touching) endLook(); });
  scroller.addEventListener('wheel', () => { userAt = performance.now(); }, { passive: true });
  // swiping the street: she walks to the middle of the screen
  scroller.addEventListener('scroll', () => {
    const now = performance.now(); if (!touching && (now - userAt > 1200 || me.pending || Math.abs(scroller.scrollLeft - progX) < 2)) return; // her own camera follow
    userAt = touching ? userAt : now;
    const r = svg.getBoundingClientRect(), k = r.width / W; if (!k) return;
    me.target = Math.max(60, Math.min(W - 60, (scroller.scrollLeft + scroller.clientWidth / 2) / k)); me.pending = null;
  }, { passive: true });
  scroller.addEventListener('pointerdown', e => { Sfx.init(); down = { x: e.clientX, y: e.clientY, s: scroller.scrollLeft }; });
  scroller.addEventListener('pointerup', e => {
    if (!down) return; const d = down; down = null;
    if (Math.abs(e.clientX - d.x) > 10 || Math.abs(scroller.scrollLeft - d.s) > 10) return;
    const b = e.target.closest('.bld'); if (!b) return;
    const i = PLACES.findIndex(p => p[0] === b.dataset.p); if (i < 0) return;
    Sfx.tap(); me.target = i * CW + CW / 2; me.pending = PLACES[i];
    if (Math.abs(me.target - me.x) < 4) enter(PLACES[i]);
  });
  // dragging the street (finger or mouse): a swipe covers 1.75x the finger's distance, then glides to a stop
  const PAN = 1.75; let drag = null, glide = 0, gv = 0, held = 0;
  // finger held still after a swipe: the street keeps sliding that way (speeds up the longer it's held)
  const holdStep = t => {
    held = 0; if (!drag) return;
    if (drag.dir && t - drag.still > 160) {
      const sp = scroller.clientWidth * 0.0008 * Math.min(1, (t - drag.still - 160) / 400) * Math.min(50, t - (drag.ht || t)), x = scroller.scrollLeft;
      scroller.scrollLeft += drag.dir * sp; drag.s += scroller.scrollLeft - x; userAt = performance.now(); gv = 0;
    }
    drag.ht = t; held = requestAnimationFrame(holdStep);
  };
  const glideStep = () => {
    glide = 0; if (drag || Math.abs(gv) < .02) return;
    const before = scroller.scrollLeft; userAt = performance.now();
    scroller.scrollLeft += gv * 16; gv *= .92;
    if (scroller.scrollLeft === before) return; // hit the end of the street
    glide = requestAnimationFrame(glideStep);
  };
  scroller.addEventListener('pointerdown', e => { cancelAnimationFrame(glide); glide = 0; gv = 0; drag = { id: e.pointerId, x: e.clientX, s: scroller.scrollLeft, lx: e.clientX, lt: performance.now() }; cancelAnimationFrame(held); held = requestAnimationFrame(holdStep); });
  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    scroller.scrollLeft = drag.s - (e.clientX - drag.x) * PAN;
    const now = performance.now(), dt = Math.max(1, now - drag.lt);
    if (Math.abs(e.clientX - drag.lx) > 1.5) { drag.dir = e.clientX < drag.lx ? 1 : -1; drag.still = now; }
    gv = Math.max(-3.5, Math.min(3.5, .7 * (-(e.clientX - drag.lx) * PAN / dt) + .3 * gv)); drag.lx = e.clientX; drag.lt = now;
  });
  const dragEnd = e => {
    if (!drag || e.pointerId !== drag.id) return; const stale = performance.now() - drag.lt > 90; drag = null;
    if (stale) gv = 0; if (Math.abs(gv) > .05) glide = requestAnimationFrame(glideStep);
  };
  window.addEventListener('pointerup', dragEnd); window.addEventListener('pointercancel', dragEnd);

  const SCENE_TO_PLACE = { hair: 'hair', nails: 'nails', phone: 'phone', games: 'park', school: 'school', yard: 'school', pool: 'pool', beach: 'seaside' };
  A.SCENES.town = {
    // when the child is idle: a hand taps one of the building signs on screen
    idleHint() {
      if (me.pending) return null;
      const vis = [...svg.querySelectorAll('.bld .bsign')].filter(b => TT.Guide.usable(b));
      return vis.length ? { el: vis[Math.floor(Math.random() * vis.length)] } : null;
    },
    enter(from) {
      const id = from === 'house' ? S().houseId : SCENE_TO_PLACE[from] || (S().townX ? null : S().houseId);
      const i = PLACES.findIndex(p => p[0] === id);
      me.x = me.target = i >= 0 ? i * CW + CW / 2 : (S().townX || CW / 2); me.pending = null; me.face = 1;
      lastT = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      requestAnimationFrame(() => follow(false));
    },
    leave() { cancelAnimationFrame(raf); },
    render() { render(); requestAnimationFrame(() => follow(false)); },
  };
})(window.TT);
