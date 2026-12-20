/* Twirl Town - game state, scenes and saving */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx;
  const $ = (s, r = document) => r.querySelector(s);
  const SAVE_KEY = 'twirltown-save-v1';

  /* ================= state ================= */
  function defaults() {
    return {
      v: 1, sound: true,
      skin: TT.SKINS[1], eyes: TT.EYES[0],
      hair: { style: 'long', color: '#7a4b2a' },
      makeup: { shadow: null, blush: null, lips: null, lashes: 'natural', sticker: null },
      nails: { shape: 'round', list: [0, 1, 2, 3, 4].map(() => ({ c: '#ff8fc7', art: null, gem: null })) },
      outfit: { top: 'top_tee_0', bottom: 'bottom_skater_0', dress: null, jacket: null, shoes: 'shoes_sneaker_0', socks: 'socks_ankle_0', hat: null, neck: null, hand: null, eyewear: null, back: null, hairacc: 'hairacc_bow_0' },
      buddy: { name: 'Bella', t: 0, bg: 0, voice: 'squeaky', met: 0 },
      needs: { food: 55, clean: 50, teeth: 35, energy: 80, fun: 60, t: 0 },
      games: { bubbles: 0, memory: 0, stars: 0, copy: 0 },
      school: { stars: {}, pals: {} },
      beach: {},
      houseId: 'family',
      houses: Object.fromEntries(TT.HOUSE_ORDER.map(id => [id, TT.HOUSES[id].make()])),
      phone: { c1: '#ff8fc7', c2: '#ffffff', pat: 'hearts', strokes: [], stickers: [{ u: 1, k: 'heart', x: 200, y: 260, s: 1.2, r: -10 }, { u: 2, k: 'star', x: 110, y: 380, s: 1, r: 12 }, { u: 3, k: 'rainbow', x: 186, y: 450, s: 1.1, r: 0 }], charm: 'pompom', uid: 4 },
    };
  }
  function merge(d, s) {
    if (!s || typeof s !== 'object' || Array.isArray(d)) return s === undefined ? d : s;
    const o = {}; for (const k in d) o[k] = (k in s) ? merge(d[k], s[k]) : d[k]; return o;
  }
  function load() {
    let S = defaults();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        // saves from before there were several houses: the old house becomes the Family Home
        if (saved.house && !saved.houses) { saved.houses = { family: saved.house }; delete saved.house; }
        if (saved.buddy && saved.buddy.needs && !saved.needs) saved.needs = Object.assign({ teeth: 40 }, saved.buddy.needs);
        S = merge(defaults(), saved);
      }
    } catch (e) { /* storage blocked or broken: play without saving */ }
    for (const k in S.outfit) if (S.outfit[k] && !TT.ITEMS[S.outfit[k]]) S.outfit[k] = null;
    if (!TT.HAIR_STYLES[S.hair.style]) S.hair.style = 'long';
    if (!TT.HOUSES[S.houseId]) S.houseId = 'family';
    for (const id in S.houses) { const h = S.houses[id]; h.items = (h.items || []).filter(i => TT.FURN[i.id]); delete h.night; }
    return S;
  }
  let saveT = 0;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(TT.state)); } catch (e) { } }, 250);
  }
  TT.save = save;
  TT.state = load();
  const S = () => TT.state;
  Sfx.on = TT.state.sound;

  /* ================= scene shell ================= */
  const SCENES = {};
  const BACK = { wardrobe: 'house', makeup: 'house', buddy: 'house', hair: 'town', nails: 'town', phone: 'town', games: 'town', house: 'home', town: 'house' };
  function shell(id, title, extraBtns = '') {
    const sec = document.createElement('section');
    sec.className = 'scene play ' + id; sec.id = 's-' + id;
    sec.innerHTML = `<header class="topbar"><button class="btn-round home-btn" aria-label="Leave">${TT.icon('back')}</button><h2 class="title">${title}</h2><div class="spacer"></div>${extraBtns}<button class="btn-round snd" aria-label="Sound"></button></header>
      <div class="stage"></div>
      <div class="drawer"><div class="tabs"></div><div class="carousel"></div><div class="hint">👆↔️ &nbsp; ✊ ➡️ 👧</div></div>`;
    $('#app').appendChild(sec);
    sec.querySelector('.home-btn').addEventListener('click', () => { Sfx.tap(); go(BACK[id] || 'house'); });
    return sec;
  }
  function updateSoundBtns() { document.querySelectorAll('.snd').forEach(b => { b.innerHTML = TT.icon(TT.state.sound ? 'sound' : 'mute'); b.setAttribute('aria-label', TT.state.sound ? 'Sound on' : 'Sound off'); }); document.querySelectorAll('.ic-slot').forEach(e => { e.outerHTML = TT.icon(e.dataset.ic); }); }
  document.addEventListener('click', e => {
    if (e.target.closest('.snd')) { TT.state.sound = !TT.state.sound; Sfx.on = TT.state.sound; Sfx.init(); Sfx.tap(); updateSoundBtns(); save(); }
  });

  let current = null;
  function go(name) {
    if (!SCENES[name]) name = 'home';
    if (location.hash.slice(1) !== name) history.replaceState(null, '', '#' + name);
    document.querySelectorAll('.scene').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
    TT.Toolbar.hide(); document.getElementById('toast').classList.remove('show');
    if (current && SCENES[current].leave) SCENES[current].leave();
    const from = current;
    current = name;
    const sc = SCENES[name];
    if (sc.enter) sc.enter(from);
    renderAll();
    checkSpeed();
  }
  TT.go = go;

  /* Lighter effects for slower tablets: shortly after a scene opens, time ~1.5s of frames.
     If it is clearly struggling, turn off purely decorative looping animations on this device. */
  const LOWFX = 'twirltown-lowfx';
  try { if (localStorage.getItem(LOWFX) === '1') document.documentElement.classList.add('lowfx'); } catch (_) { }
  let speedT = 0;
  function checkSpeed() {
    if (document.documentElement.classList.contains('lowfx')) return;
    clearTimeout(speedT);
    speedT = setTimeout(() => {
      if (document.hidden) return;
      const f = []; let last = 0;
      const step = t => {
        if (last) f.push(t - last); last = t;
        if (f.length < 90) return requestAnimationFrame(step);
        f.sort((a, b) => a - b);
        const mid = f[45];
        if (mid > 24) { // under ~40 frames a second
          document.documentElement.classList.add('lowfx');
          try { localStorage.setItem(LOWFX, '1'); } catch (_) { }
        }
      };
      requestAnimationFrame(step);
    }, 1500);
  }
  window.addEventListener('hashchange', () => go(location.hash.slice(1)));

  // everything that shows the character re-renders from the same state
  function renderAll() {
    for (const k in SCENES) if (SCENES[k].render && (k === current || SCENES[k].always)) SCENES[k].render();
  }
  function changed(rebuild) {
    save(); renderAll();
    const sc = SCENES[current]; if (sc && sc.drawer) sc.drawer.refresh(rebuild);
    const charEl = document.querySelector('.scene.active .stage .char-svg');
    if (charEl) { charEl.classList.remove('hop'); void charEl.getBoundingClientRect(); charEl.classList.add('hop'); }
  }
  TT.changed = changed;

  const charSvg = (vb, cls = '') => `<svg class="char-svg ${cls}" viewBox="${vb}" preserveAspectRatio="xMidYMid meet"></svg>`;
  const miniMe = () => `<div class="mini-me" title="Me!"><svg viewBox="-10 -14 320 600"></svg></div>`;
  const drawMini = sec => { const m = sec.querySelector('.mini-me svg'); if (m) m.innerHTML = TT.renderCharacter(S()); };
  const none = (onFn, applyFn) => ({ thumb: TT.noneThumb, on: onFn, apply: applyFn, small: true });

  /* ================= HOME ================= */
  (function () {
    const sec = $('#s-home');
    const svg = $('#homeChar');
    sec.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { Sfx.init(); Sfx.pop(); go(b.dataset.go); }));
    svg.addEventListener('click', () => { Sfx.init(); Sfx.sparkle(); svg.classList.remove('spin'); void svg.getBoundingClientRect(); svg.classList.add('spin'); });
    // grown-ups: hold to start over
    const rb = $('#resetBtn'); let rt = 0;
    const cancel = () => { clearTimeout(rt); rb.classList.remove('holding'); };
    rb.addEventListener('pointerdown', () => { rb.classList.add('holding'); rt = setTimeout(() => { cancel(); TT.state = defaults(); TT.state.sound = Sfx.on; try { localStorage.removeItem(SAVE_KEY); } catch (e) { } save(); TT.House && TT.House.reset(); renderAll(); TT.toast('✨'); }, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => rb.addEventListener(ev, cancel));
    SCENES.home = { render() { svg.innerHTML = TT.renderCharacter(S()); } };
  })();

  /* ================= WARDROBE ================= */
  (function () {
    const sec = shell('wardrobe', '👗', '<button class="btn-round dice" aria-label="Surprise me">' + TT.icon('shuffle') + '</button>');
    const stage = sec.querySelector('.stage');
    stage.dataset.drop = 'char';
    stage.innerHTML = `<div class="mirror"></div><div class="podium"></div>` + charSvg('-10 -14 320 600');
    const cats = [['top', '👚', 'Tops'], ['bottom', '👖', 'Bottoms'], ['dress', '👗', 'Dresses'], ['swim', '👙', 'Swimwear'], ['jacket', '🧥', 'Jackets'], ['shoes', '👟', 'Shoes'], ['socks', '🧦', 'Socks'], ['hat', '👒', 'Hats'], ['neck', '📿', 'Necklaces'], ['hand', '👜', 'Holding'], ['eyewear', '🕶️', 'Glasses'], ['back', '🧚', 'Wings']];
    const wear = (slot, id) => {
      const o = S().outfit; o[slot] = id;
      if (id && slot === 'dress') { o.top = null; o.bottom = null; }
      if (id && (slot === 'top' || slot === 'bottom')) o.dress = null;
    };
    const tabs = cats.map(([cat, icon, label]) => ({
      icon, label, zone: ['char'],
      items: () => { const slot = cat === 'swim' ? 'dress' : cat; return [none(() => cat === 'swim' ? !TT.isSwim(S()) : !S().outfit[slot], () => { if (cat !== 'swim' || TT.isSwim(S())) wear(slot, null); })].concat(TT.CATALOG[cat].map(id => ({
        thumb: () => TT.thumb(TT.drawItemFlat(TT.ITEMS[id])),
        on: () => S().outfit[slot] === id,
        apply: () => wear(slot, id),
      }))); },
    }));
    const drawer = new TT.Drawer(sec, tabs, changed);
    sec.querySelector('.dice').addEventListener('click', () => {
      Sfx.init(); const pick = a => a[Math.floor(Math.random() * a.length)]; const C = TT.CATALOG, o = S().outfit;
      if (Math.random() < .45) { o.dress = pick(C.dress); o.top = o.bottom = null; } else { o.dress = null; o.top = pick(C.top); o.bottom = pick(C.bottom); }
      o.shoes = pick(C.shoes); o.socks = Math.random() < .6 ? pick(C.socks) : null; o.jacket = Math.random() < .25 ? pick(C.jacket) : null;
      o.hat = Math.random() < .3 ? pick(C.hat) : null; o.neck = Math.random() < .5 ? pick(C.neck) : null; o.hand = Math.random() < .35 ? pick(C.hand) : null;
      o.eyewear = Math.random() < .15 ? pick(C.eyewear) : null; o.back = Math.random() < .2 ? pick(C.back) : null;
      Sfx.sparkle(); const r = stage.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + r.height / 2, 20); changed();
    });
    SCENES.wardrobe = { drawer, enter() { drawer.show(drawer.cur); }, render() { stage.querySelector('.char-svg').innerHTML = TT.renderCharacter(S()); } };
  })();

  /* ================= HAIR SALON ================= */
  (function () {
    const sec = shell('hair', '💇‍♀️', '<button class="btn-round dice" aria-label="Surprise me">' + TT.icon('shuffle') + '</button>');
    const stage = sec.querySelector('.stage');
    stage.dataset.drop = 'char';
    stage.innerHTML = `<div class="salon-mirror"></div>` + charSvg('20 -10 260 360') + miniMe();
    const tabs = [
      { icon: '💇‍♀️', label: 'Styles', zone: ['char'], items: () => TT.HAIR_ORDER.map(st => ({ thumb: () => TT.thumb(TT.renderHead(S(), st, S().hair.color), '30 24 240 250'), on: () => S().hair.style === st, apply: () => { S().hair.style = st; } })) },
      { icon: '🎨', label: 'Colours', zone: ['char'], items: () => TT.HAIR_COLORS.map(c => ({ thumb: () => TT.thumb(`<g transform="translate(50 50)"><path d="M-14,-34 C10,-30 22,-10 8,6 C-6,22 6,34 20,38 C-6,44 -22,26 -12,8 C-2,-8 -20,-20 -14,-34Z" fill="${c.startsWith('g:') ? TT.grad(c.slice(2)) : c}" stroke="${TT.ol(c)}" stroke-width="2.5"/><path d="M-6,-24 C6,-18 10,-8 2,2" stroke="#fff" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/></g>`, '0 0 100 100'), on: () => S().hair.color === c, apply: () => { S().hair.color = c; }, rebuildTabs: true })) },
      { icon: '🎀', label: 'Clips', zone: ['char'], items: () => [none(() => !S().outfit.hairacc, () => { S().outfit.hairacc = null; })].concat(TT.CATALOG.hairacc.map(id => ({ thumb: () => TT.thumb(TT.drawItemFlat(TT.ITEMS[id])), on: () => S().outfit.hairacc === id, apply: () => { S().outfit.hairacc = id; } }))) },
      { icon: '👒', label: 'Hats', zone: ['char'], items: () => [none(() => !S().outfit.hat, () => { S().outfit.hat = null; })].concat(TT.CATALOG.hat.map(id => ({ thumb: () => TT.thumb(TT.drawItemFlat(TT.ITEMS[id])), on: () => S().outfit.hat === id, apply: () => { S().outfit.hat = id; } }))) },
    ];
    const drawer = new TT.Drawer(sec, tabs, changed);
    sec.querySelector('.dice').addEventListener('click', () => {
      Sfx.init(); const pick = a => a[Math.floor(Math.random() * a.length)];
      S().hair.style = pick(TT.HAIR_ORDER); S().hair.color = pick(TT.HAIR_COLORS); S().outfit.hairacc = Math.random() < .7 ? pick(TT.CATALOG.hairacc) : null;
      Sfx.sparkle(); const r = stage.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + r.height / 3, 20); changed(true);
    });
    SCENES.hair = { drawer, enter() { drawer.show(drawer.cur); }, render() { stage.querySelector('.char-svg').innerHTML = TT.renderCharacter(S()); drawMini(sec); } };
  })();

  /* ================= NAIL SALON ================= */
  (function () {
    const sec = shell('nails', '💅');
    sec.querySelector('.hint').innerHTML = '👆↔️ &nbsp; ✊ ➡️ 💅';
    const stage = sec.querySelector('.stage');
    stage.innerHTML = `<div class="cushion"></div><svg class="hand-svg char-svg" viewBox="-20 50 400 500"></svg>` + miniMe();
    const L = () => S().nails.list;
    const setNails = (drop, fn) => {
      const nailEl = drop && drop.target.closest('[data-nail]');
      if (nailEl) fn(L()[+nailEl.dataset.nail]); else L().forEach(fn);
    };
    const bottle = c => `<g><rect x="40" y="8" width="20" height="30" rx="5" fill="#3a3550"/><rect x="34" y="34" width="32" height="8" rx="3" fill="#5a4f70"/><path d="M28,46 Q28,40 36,40 L64,40 Q72,40 72,46 L74,86 Q74,94 66,94 L34,94 Q26,94 26,86Z" fill="${TT.base(c)}" stroke="${TT.ol(c)}" stroke-width="2.5"/><path d="M34,52 L34,82" stroke="#fff" stroke-width="4" opacity=".55" stroke-linecap="round"/></g>`;
    const sample = n => `<g transform="translate(50 30)">${TT.drawNail(n, S().nails.shape, 46, 56, 'thc' + Math.random().toString(36).slice(2, 7), 3)}</g>`;
    const tabs = [
      { icon: '💅', label: 'Polish', zone: ['nail', 'hand'], items: () => [none(() => false, d => setNails(d, n => { n.c = null; n.art = null; n.gem = null; }))].concat(TT.POLISH.map(c => ({ thumb: () => TT.thumb(bottle(c), '0 0 100 100'), on: () => L().some(n => n.c === c), apply: d => setNails(d, n => { n.c = c; }) }))) },
      { icon: '✨', label: 'Art', zone: ['nail', 'hand'], items: () => [none(() => false, d => setNails(d, n => { n.art = null; }))].concat(TT.NAIL_ARTS.map(a => ({ thumb: () => TT.thumb(sample({ c: '#ff8fc7', art: a }), '0 0 100 100'), on: () => L().some(n => n.art === a), apply: d => setNails(d, n => { n.art = a; }) }))) },
      { icon: '💎', label: 'Gems', zone: ['nail', 'hand'], items: () => [none(() => false, d => setNails(d, n => { n.gem = null; }))].concat(TT.NAIL_GEMS.map(g => ({ thumb: () => TT.thumb(TT.gem(g, 50, 50, 5), '0 0 100 100'), on: () => L().some(n => n.gem === g), apply: d => setNails(d, n => { n.gem = g; }) }))) },
      { icon: '🖐️', label: 'Shape', zone: ['nail', 'hand'], items: () => TT.NAIL_SHAPES.map(sh => ({ thumb: () => TT.thumb(`<g transform="translate(50 36)">${TT.drawNail({ c: '#ff8fc7' }, sh, 40, 50, 'shc' + sh, 1)}</g>`, '0 0 100 100'), on: () => S().nails.shape === sh, apply: () => { S().nails.shape = sh; } })) },
    ];
    const drawer = new TT.Drawer(sec, tabs, changed);
    SCENES.nails = {
      drawer, enter() { drawer.show(drawer.cur); TT.toast('💅 ➡️ 🖐️'); },
      render() { sec.querySelector('.hand-svg').innerHTML = TT.renderHand(S(), 'hn'); drawMini(sec); }
    };
  })();

  /* ================= MAKEUP TABLE ================= */
  (function () {
    const sec = shell('makeup', '💄');
    const stage = sec.querySelector('.stage');
    stage.dataset.drop = 'char';
    stage.innerHTML = `<div class="vanity"><div class="bulbs"></div></div>` + charSvg('52 26 196 204', 'face-svg') + `<div class="table-top"></div>` + miniMe();
    const M = () => S().makeup;
    const compact = c => `<circle cx="50" cy="50" r="40" fill="#f4e6f8" stroke="#c9a7d8" stroke-width="4"/><circle cx="50" cy="50" r="30" fill="${TT.base(c)}"/><ellipse cx="40" cy="40" rx="10" ry="6" fill="#fff" opacity=".4"/>`;
    const lipstick = c => `<rect x="34" y="56" width="32" height="38" rx="4" fill="#ffcf4a" stroke="#c99a1e" stroke-width="2.5"/><rect x="38" y="36" width="24" height="24" fill="#e0e0ea" stroke="#9aa0b4" stroke-width="2"/><path d="M40,36 L40,14 Q40,6 60,8 L60,36Z" fill="${TT.base(c)}" stroke="${TT.ol(c)}" stroke-width="2"/>`;
    const eyeThumb = (fn) => { const s2 = JSON.parse(JSON.stringify(S())); fn(s2); return `<g>${TT.drawEye(127, s2, -1)}${TT.drawLashes(127, -1, s2.makeup.lashes)}</g>`; };
    const mk = (key, list, thumbFn, vb = '0 0 100 100') => [none(() => !M()[key], () => { M()[key] = null; })].concat(list.map(v => ({ thumb: () => TT.thumb(thumbFn(v), vb), on: () => M()[key] === v, apply: () => { M()[key] = v; } })));
    const tabs = [
      { icon: '👁️', label: 'Eyeshadow', zone: ['char'], items: () => mk('shadow', TT.SHADOWS, compact) },
      { icon: '💋', label: 'Lips', zone: ['char'], items: () => mk('lips', TT.LIPS, lipstick) },
      { icon: '😊', label: 'Blush', zone: ['char'], items: () => mk('blush', TT.BLUSHES, c => compact(c) + `<path d="M62,88 L84,40" stroke="#c99a1e" stroke-width="6" stroke-linecap="round"/><ellipse cx="86" cy="34" rx="9" ry="12" fill="#fff0f6" transform="rotate(25 86 34)"/>`) },
      { icon: '✨', label: 'Lashes', zone: ['char'], items: () => TT.LASHES.map(l => ({ thumb: () => TT.thumb(eyeThumb(s => { s.makeup.lashes = l; }), '106 120 42 44'), on: () => M().lashes === l, apply: () => { M().lashes = l; } })) },
      { icon: '⭐', label: 'Stickers', zone: ['char'], items: () => mk('sticker', TT.STICKER_FACE, k => `<g>${TT.sticker(k)}</g>`, null) },
      { icon: '👀', label: 'Eyes', zone: ['char'], items: () => TT.EYES.map(c => ({ thumb: () => TT.thumb(eyeThumb(s => { s.eyes = c; s.makeup.lashes = 'natural'; }), '106 120 42 44'), on: () => S().eyes === c, apply: () => { S().eyes = c; } })) },
      { icon: '🎨', label: 'Skin', zone: ['char'], items: () => TT.SKINS.map(c => ({ thumb: () => TT.thumb(`<circle cx="50" cy="50" r="36" fill="${c}" stroke="${TT.shade(c, -.2)}" stroke-width="3"/><circle cx="40" cy="46" r="3.5" fill="#3a2a3a"/><circle cx="60" cy="46" r="3.5" fill="#3a2a3a"/><path d="M42,60 Q50,67 58,60" stroke="#c0566e" stroke-width="3" fill="none" stroke-linecap="round"/>`, '0 0 100 100'), on: () => S().skin === c, apply: () => { S().skin = c; }, rebuild: true })) },
    ];
    TT.STICKER_FACE = ['heart', 'star', 'freckles', 'rainbow', 'butterfly', 'whiskers', 'glitter', 'flower', 'moon', 'hearts2'];
    const drawer = new TT.Drawer(sec, tabs, changed);
    SCENES.makeup = { drawer, enter() { drawer.show(drawer.cur); }, render() { stage.querySelector('.face-svg').innerHTML = TT.renderCharacter(S()); drawMini(sec); } };
  })();

  /* ================= PHONE CASE STUDIO ================= */
  (function () {
    const sec = shell('phone', '📱');
    const stage = sec.querySelector('.stage');
    const car = sec.querySelector('.carousel');
    const NS = 'http://www.w3.org/2000/svg', VB = '-30 -10 360 590';
    // the case is a stack of layers: colour, paint, stickers + camera, charm. Each can change (and fade) on its own.
    stage.innerHTML = `<div class="desk"></div><div class="pc-case" data-drop="case"><div class="pc-l pc-backs"></div><div class="pc-l pc-paints"></div>` +
      `<svg class="pc-front" viewBox="${VB}"><g class="pc-stk" clip-path="url(#caseclip)"></g><g class="pc-top"></g></svg><svg class="pc-charm" viewBox="${VB}"></svg></div>` + miniMe() +
      `<div class="pc-pill">${[6, 14, 28].map(w => `<button class="pc-size" data-w="${w}" aria-label="Brush"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="${w * .85 + 2}"/></svg></button>`).join('')}` +
      `<button class="pc-undo" aria-label="Undo"><span class="pc-bi">${TT.icon('replay')}</span></button><button class="pc-clear" aria-label="Clear"><span class="pc-bi">🧽</span></button></div>`;
    stage.querySelector('.mini-me').removeAttribute('title');
    const wrap = stage.querySelector('.pc-case'), backs = wrap.querySelector('.pc-backs'), paints = wrap.querySelector('.pc-paints');
    const front = wrap.querySelector('.pc-front'), stkG = front.querySelector('.pc-stk'), charmSvg = wrap.querySelector('.pc-charm');
    const pill = stage.querySelector('.pc-pill');
    TT.caseClip();
    front.querySelector('.pc-top').innerHTML = TT.caseTop();
    const Ph = () => S().phone;
    const PAINT = 3; // the paint tab
    const brush = { c: '#ff4fa3', w: 14 };
    const toSvg = (x, y) => { const p = front.createSVGPoint(); p.x = x; p.y = y; const m = front.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
    const onCase = p => p.x > 44 && p.x < 256 && p.y > 24 && p.y < 536;
    const svgEl = (cls, html) => { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', VB); s.setAttribute('class', cls); if (html) s.innerHTML = html; return s; };
    const fadeIn = el => { el.classList.add('pc-in'); void el.getBoundingClientRect(); el.classList.add('on'); };
    const fadeOut = (el, ms = 450) => { el.classList.add('pc-out'); setTimeout(() => el.remove(), ms); };
    const caseThumb = (c1, c2, pat) => `<g transform="translate(18 4) scale(.16)"><path d="${TT.CASE_PATH}" fill="${TT.paint(c1, c2, pat, 40)}" stroke="#e7d7f2" stroke-width="10"/><rect x="58" y="38" width="96" height="108" rx="28" fill="#2b2a3a"/></g>`;

    /* ---------- the drawer ---------- */
    const tabs = [
      { icon: '🎨', label: 'Colour', zone: ['case'], onShow: () => tabShown(), items: () => TT.CASE_COLORS.map(c => ({ thumb: () => TT.thumb(caseThumb(c, '#fff', 'solid'), '0 0 100 100'), on: () => Ph().pat === 'solid' && Ph().c1 === c, apply: () => { Object.assign(Ph(), { c1: c, c2: '#ffffff', pat: 'solid' }); } })) },
      { icon: '🌈', label: 'Patterns', zone: ['case'], onShow: () => tabShown(), items: () => TT.CASE_PATTERNS.map(([p, a, b]) => ({ thumb: () => TT.thumb(caseThumb(a, b, p), '0 0 100 100'), on: () => Ph().pat === p && Ph().c1 === a && Ph().c2 === b, apply: () => { Object.assign(Ph(), { c1: a, c2: b, pat: p }); } })) },
      {
        icon: '⭐', label: 'Stickers', zone: ['case'], onShow: () => tabShown(), items: () => TT.STICKER_KEYS.map(k => ({
          thumb: () => TT.thumb(`<g>${TT.STICKERS[k]}</g>`),
          apply: d => {
            const ph = Ph(); const p = d ? toSvg(d.x, d.y - 25) : { x: 80 + Math.random() * 140, y: 180 + Math.random() * 320 };
            if (!onCase(p)) return false;
            ph.stickers.push({ u: ph.uid++, k, x: Math.round(p.x), y: Math.round(p.y), s: 1, r: Math.round(Math.random() * 30 - 15) });
            if (ph.stickers.length > 60) ph.stickers.shift();
          }
        }))
      },
      // paint: picking up a colour picks up a brush loaded with it (see the carousel handler below)
      { icon: '🖌️', label: 'Paint', zone: ['case'], onShow: () => tabShown(), items: () => TT.BRUSHES.map(c => ({ thumb: () => TT.thumb(TT.paintTile(c), '0 0 100 100'), on: () => brush.c === c, apply: () => { setBrush(c); } })) },
      { icon: '💖', label: 'Charms', zone: ['case'], onShow: () => tabShown(), items: () => [none(() => !Ph().charm, () => { Ph().charm = null; })].concat(TT.CHARM_KEYS.map(k => ({ thumb: () => TT.thumb(`<g>${TT.CHARMS[k]}</g>`), on: () => Ph().charm === k, apply: () => { Ph().charm = k; } }))) },
    ];
    const drawer = new TT.Drawer(sec, tabs, changed);
    function tabShown() {
      const on = drawer.cur === PAINT;
      stage.classList.toggle('painting', on);
      if (on) placePill();
      hintSoon(0);
    }

    /* ---------- drawing the case: only what changed, each change fading in ---------- */
    const V = { key: null, strokes: [], st: new Map(), charm: undefined };
    let curPaint = null;
    function paintLayer() { if (!curPaint) { curPaint = svgEl('pc-paint', '<g clip-path="url(#caseclip)"></g>'); paints.appendChild(curPaint); } return curPaint.firstChild; }
    function strokeEl(st) {
      const el = document.createElementNS(NS, 'path');
      el.setAttribute('d', TT.caseStrokeD(st.p)); el.setAttribute('fill', 'none'); el.setAttribute('stroke', TT.brushStroke(st.c)); el.setAttribute('stroke-width', st.w);
      el.setAttribute('stroke-linecap', 'round'); el.setAttribute('stroke-linejoin', 'round');
      paintLayer().appendChild(el); return el;
    }
    const stTf = v => `translate(${v.x} ${v.y}) rotate(${v.r}) scale(${v.s})`;
    function stickerEl(k, anim) {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pst' + (anim ? ' new' : '')); g.dataset.st = k.u;
      g.innerHTML = `<g class="pin">${TT.STICKERS[k.k] || ''}</g>`;
      g._v = { x: k.x, y: k.y, r: k.r, s: k.s }; g.setAttribute('transform', stTf(g._v));
      if (anim) setTimeout(() => g.classList.remove('new'), 500);
      return g;
    }
    // ease a sticker to its new size/turn/place instead of jumping
    function tween(g, k) {
      const a = Object.assign({}, g._v), b = { x: k.x, y: k.y, r: k.r, s: k.s };
      let dr = ((b.r - a.r) % 360 + 540) % 360 - 180; if (Math.abs(dr) === 180) dr = 180;
      cancelAnimationFrame(g._tw); const t0 = performance.now();
      const step = now => {
        const t = Math.min(1, (now - t0) / 320), e = 1 - Math.pow(1 - t, 3);
        g._v = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, r: a.r + dr * e, s: a.s + (b.s - a.s) * e };
        g.setAttribute('transform', stTf(g._v));
        if (t < 1) g._tw = requestAnimationFrame(step); else g._v = b;
      };
      g._tw = requestAnimationFrame(step);
    }
    function draw() {
      const ph = Ph(), first = V.key === null;
      // case colour or pattern: the new one fades in over the old
      const key = ph.c1 + '|' + ph.c2 + '|' + ph.pat;
      if (key !== V.key) {
        const olds = [...backs.children], b = svgEl('pc-back', TT.caseFill(ph));
        backs.appendChild(b); V.key = key;
        if (!first) { fadeIn(b); setTimeout(() => olds.forEach(o => o.remove()), 420); } else olds.forEach(o => o.remove());
      }
      // paint: add new strokes, fade out ones that went away
      const want = new Set(ph.strokes);
      V.strokes = V.strokes.filter(r => { if (want.has(r.st)) return true; r.el.classList.add('gone'); setTimeout(() => r.el.remove(), 400); return false; });
      const have = new Set(V.strokes.map(r => r.st));
      ph.strokes.forEach(st => { if (!have.has(st)) { const el = strokeEl(st); if (!first) fadeIn(el); V.strokes.push({ st, el }); } });
      // stickers: pop new ones in, fade removed ones out, ease moved ones
      const live = new Set(ph.stickers);
      for (const [k, g] of V.st) if (!live.has(k)) { V.st.delete(k); cancelAnimationFrame(g._tw); g.classList.add('out'); setTimeout(() => g.remove(), 380); }
      ph.stickers.forEach(k => {
        let g = V.st.get(k);
        if (!g) { g = stickerEl(k, !first); V.st.set(k, g); stkG.appendChild(g); }
        else if (g._v.x !== k.x || g._v.y !== k.y || g._v.r !== k.r || g._v.s !== k.s) tween(g, k);
      });
      const order = ph.stickers.map(k => V.st.get(k)), now = [...stkG.children].filter(g => !g.classList.contains('out'));
      if (order.some((g, i) => now[i] !== g)) order.forEach(g => stkG.appendChild(g));
      // charm: cross-fade
      if (ph.charm !== V.charm) {
        [...charmSvg.children].forEach(o => fadeOut(o, 400));
        if (ph.charm) { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'pc-ch' + (first ? '' : ' new')); g.innerHTML = TT.caseCharm(ph.charm); charmSvg.appendChild(g); if (!first) fadeIn(g); }
        V.charm = ph.charm;
      }
    }

    /* ---------- the brush ---------- */
    let brushEl = null;
    function setBrush(c) { brush.c = c; pill.style.setProperty('--bc', TT.brushStroke(c)); drawer.refresh(); }
    pill.style.setProperty('--bc', TT.brushStroke(brush.c));
    function brushShow(c) {
      brushHide();
      const b = brushEl = document.createElement('div'); b.className = 'pc-brush';
      b.innerHTML = `<div class="pc-bw"><svg viewBox="0 0 110 110">${TT.paintBrush(c)}</svg></div>`;
      sec.appendChild(b); return b;
    }
    function brushAt(x, y) { if (brushEl) brushEl.style.transform = `translate(${x - TT.BRUSH_TIP[0]}px, ${y - TT.BRUSH_TIP[1]}px)`; }
    function brushHide(to) {
      const b = brushEl; brushEl = null; if (!b) return;
      b.classList.remove('wet'); b.classList.add('bye');
      if (to) b.style.transform = `translate(${to.x - 55}px, ${to.y - 55}px) scale(.6)`;
      setTimeout(() => b.remove(), 340);
    }

    /* ---------- painting: the line grows under the brush as you go ---------- */
    let stroke = null, swish = 0;
    function paintAt(cx, cy) {
      const p = toSvg(cx, cy);
      if (!onCase(p)) { endStroke(); return; }
      const x = Math.round(p.x), y = Math.round(p.y);
      if (!stroke) {
        const st = { c: brush.c, w: brush.w, p: `${x},${y}` };
        Ph().strokes.push(st);
        stroke = { st, el: strokeEl(st), d: `M${x},${y}`, last: p, n: 1 };
        stroke.el.setAttribute('d', stroke.d + ' l0.1,0');
        V.strokes.push({ st, el: stroke.el });
        if (brushEl) brushEl.classList.add('wet');
        trim();
        return;
      }
      const dist = Math.hypot(p.x - stroke.last.x, p.y - stroke.last.y);
      if (dist < 2.5) return;
      stroke.last = p; stroke.n++;
      stroke.st.p += ` ${x},${y}`; stroke.d += ` L${x},${y}`;
      stroke.el.setAttribute('d', stroke.d);
      swish += dist; if (swish > 90) { swish = 0; Sfx.tone(520 + Math.random() * 260, .09, 'sine', .035, 0, 1.15); }
      // very long lines carry on as a new piece (keeps the save small and quick)
      if (stroke.n > 240) { endStroke(); paintAt(cx, cy); }
    }
    function endStroke() {
      if (!stroke) return;
      stroke = null; if (brushEl) brushEl.classList.remove('wet');
      clearTimeout(endStroke.t); endStroke.t = setTimeout(() => { save(); drawMini(sec); }, 120);
    }
    // keep the saved picture a sensible size: the oldest paint fades away
    function trim() {
      const ph = Ph(); let n = 0; for (const s of ph.strokes) n += s.p.length;
      let cut = 0; while (n > 90000 && cut < ph.strokes.length - 1) { n -= ph.strokes[cut].p.length; cut++; }
      if (cut) { ph.strokes.splice(0, cut); draw(); }
    }

    // pick up a colour: the brush comes out of the pot loaded with it
    let pd = null;
    car.addEventListener('pointerdown', e => {
      if (drawer.cur !== PAINT || e.button > 0) return;
      const it = e.target.closest('.item'); if (!it) return;
      e.stopPropagation(); e.preventDefault();
      Sfx.init(); TT.Toolbar.hide();
      const c = TT.BRUSHES[+it.dataset.k];
      pd = { id: e.pointerId, it, c, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, sl: car.scrollLeft, mode: null, lift: TT.lift(e) };
      try { car.setPointerCapture(e.pointerId); } catch (_) { }
      it.classList.add('press');
      pd.hold = setTimeout(() => { if (pd && !pd.mode) liftBrush(); }, 200);
    }, true);
    function liftBrush() {
      pd.mode = 'brush'; clearTimeout(pd.hold);
      pd.it.classList.remove('press'); pd.it.classList.add('lifted');
      setBrush(pd.c); Sfx.pop();
      brushShow(pd.c); brushAt(pd.lx, pd.ly - pd.lift);
    }
    car.addEventListener('pointermove', e => {
      if (!pd || e.pointerId !== pd.id) return;
      e.stopPropagation();
      const dx = e.clientX - pd.x0, dy = e.clientY - pd.y0;
      pd.lx = e.clientX; pd.ly = e.clientY;
      if (!pd.mode) {
        if (Math.abs(dx) > 9 && Math.abs(dx) >= Math.abs(dy)) { pd.mode = 'scroll'; clearTimeout(pd.hold); pd.it.classList.remove('press'); }
        else if (Math.abs(dy) > 9) liftBrush();
      }
      if (pd.mode === 'scroll') car.scrollLeft = pd.sl - dx;
      else if (pd.mode === 'brush') { const tx = e.clientX, ty = e.clientY - pd.lift; brushAt(tx, ty); paintAt(tx, ty); }
    }, true);
    const carUp = e => {
      if (!pd || e.pointerId !== pd.id) return;
      e.stopPropagation();
      const d = pd; pd = null; clearTimeout(d.hold); d.it.classList.remove('press', 'lifted');
      if (d.mode === 'brush') {
        endStroke();
        const r = d.it.getBoundingClientRect(); brushHide({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        hintSoon();
      } else if (!d.mode && e.type === 'pointerup') { setBrush(d.c); Sfx.tap(); hintSoon(0); }
    };
    car.addEventListener('pointerup', carUp, true); car.addEventListener('pointercancel', carUp, true);

    /* ---------- the brush pill: size, undo, clear (all single taps) ---------- */
    const sizes = [...pill.querySelectorAll('.pc-size')];
    const markSize = () => sizes.forEach(b => b.classList.toggle('on', +b.dataset.w === brush.w));
    markSize();
    const bounce = el => { el.classList.remove('boing'); void el.offsetWidth; el.classList.add('boing'); };
    sizes.forEach(b => b.addEventListener('click', () => { brush.w = +b.dataset.w; markSize(); Sfx.tap(); bounce(b.firstElementChild); }));
    pill.querySelector('.pc-undo').addEventListener('click', e => {
      const b = e.currentTarget; bounce(b.firstElementChild);
      if (!Ph().strokes.length) { Sfx.nope(); return; }
      Sfx.whoosh(); Ph().strokes.pop(); draw(); save(); drawMini(sec);
    });
    pill.querySelector('.pc-clear').addEventListener('click', e => {
      const b = e.currentTarget; bounce(b.firstElementChild);
      if (!Ph().strokes.length) { Sfx.nope(); return; }
      // the whole paint layer wipes away softly; new paint goes on a fresh layer
      Sfx.poof(); Ph().strokes = []; V.strokes = []; stroke = null;
      if (curPaint) { fadeOut(curPaint, 500); curPaint = null; }
      save(); drawMini(sec);
      const r = wrap.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + r.height / 2, 10);
    });
    // keep the pill beside the case, clear of the back button
    function placePill() {
      const a = TT.Act.svgToStage(front, 40, 20), b = TT.Act.svgToStage(front, 40, 540);
      const h = pill.offsetHeight || 330, sh = stage.clientHeight;
      pill.style.left = Math.max(8, Math.round(a.x - pill.offsetWidth - 18)) + 'px';
      pill.style.top = Math.max(96, Math.min(sh - h - 8, Math.round((a.y + b.y) / 2 - h / 2))) + 'px';
    }
    addEventListener('resize', () => { if (sec.classList.contains('active')) placePill(); });

    /* ---------- on the case: paint (paint tab) or move stickers ---------- */
    let act = null;
    wrap.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      Sfx.init(); TT.Toolbar.hide();
      const p = toSvg(e.clientX, e.clientY), lift = TT.lift(e);
      const stEl = e.target.closest('.pst');
      try { wrap.setPointerCapture(e.pointerId); } catch (_) { }
      if (drawer.cur === PAINT) {
        act = { mode: 'paint', id: e.pointerId, lift };
        brushShow(brush.c); brushAt(e.clientX, e.clientY - lift); paintAt(e.clientX, e.clientY - lift);
      } else if (stEl) {
        const k = Ph().stickers.find(s => s.u === +stEl.dataset.st); if (!k) return;
        cancelAnimationFrame(stEl._tw); stEl._v = { x: k.x, y: k.y, r: k.r, s: k.s };
        act = { mode: 'sticker', id: e.pointerId, k, el: stEl, ox: p.x - k.x, oy: p.y - k.y, x0: e.clientX, y0: e.clientY, moved: false };
        stEl.classList.add('lift'); Sfx.pop();
      } else if (onCase(p)) hintSoon(0);
    });
    wrap.addEventListener('pointermove', e => {
      if (!act || e.pointerId !== act.id) return;
      if (act.mode === 'paint') { const x = e.clientX, y = e.clientY - act.lift; brushAt(x, y); paintAt(x, y); return; }
      if (Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 6) act.moved = true;
      if (!act.moved) return;
      const lp = toSvg(e.clientX, e.clientY - TT.lift(e)), k = act.k;
      k.x = Math.round(lp.x - act.ox); k.y = Math.round(lp.y - act.oy);
      act.el._v = { x: k.x, y: k.y, r: k.r, s: k.s }; act.el.setAttribute('transform', stTf(act.el._v));
      act.el.classList.toggle('off', !onCase(k));
    });
    const up = e => {
      if (!act || e.pointerId !== act.id) return;
      const a = act; act = null;
      hintSoon();
      if (a.mode === 'paint') { endStroke(); brushHide(); return; }
      a.el.classList.remove('lift', 'off');
      const ph = Ph(), k = a.k;
      if (!onCase(k)) { ph.stickers = ph.stickers.filter(s => s !== k); Sfx.poof(); TT.poof(e.clientX, e.clientY); changed(); }
      else if (!a.moved) {
        const r = a.el.getBoundingClientRect();
        TT.Toolbar.show(r.left + r.width / 2, r.top, [
          ['➕', () => { k.s = Math.min(2.6, +(k.s + .25).toFixed(2)); changed(); }, 'Bigger'],
          ['➖', () => { k.s = Math.max(.4, +(k.s - .25).toFixed(2)); changed(); }, 'Smaller'],
          ['🔄', () => { k.r = (k.r + 30) % 360; changed(); }, 'Spin'],
          ['⬆️', () => { ph.stickers = ph.stickers.filter(s => s !== k).concat([k]); changed(); }, 'To front'],
          ['🗑️', () => { ph.stickers = ph.stickers.filter(s => s !== k); TT.Toolbar.hide(); Sfx.poof(); changed(); }, 'Remove'],
        ]);
      } else changed();
    };
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);

    /* ---------- guidance: after a short pause the helping hand carries a tile onto the case ---------- */
    const SPOT = [[150, 330], [150, 330], [150, 300], [150, 340], TT.CHARM_AT];
    let hintT = 0;
    function hintSoon(ms = 5000) { clearTimeout(hintT); hintT = setTimeout(showHint, ms); }
    function showHint() {
      if (!sec.classList.contains('active') || act || pd) return;
      const cr = car.getBoundingClientRect();
      const items = [...car.querySelectorAll('.item:not(.small)')].filter(i => { const r = i.getBoundingClientRect(); return r.left >= cr.left - 2 && r.right <= cr.right + 2; });
      const pick = items.find(i => !i.classList.contains('on')) || items[0]; if (!pick) return;
      const [x, y] = SPOT[drawer.cur] || SPOT[0];
      TT.Act.hint(pick, stage, () => TT.Act.svgToStage(front, x, y));
    }
    // any touch puts the help away; it comes back after a while of nothing happening
    sec.addEventListener('pointerdown', () => { clearTimeout(hintT); TT.Act.unhint(); }, true);
    sec.addEventListener('pointerup', () => { if (!act && !pd) hintSoon(); }, true);

    SCENES.phone = {
      drawer,
      enter() { drawer.show(drawer.cur); requestAnimationFrame(placePill); },
      leave() { clearTimeout(hintT); TT.Act.unhint(); endStroke(); brushHide(); act = null; pd = null; stage.classList.remove('painting'); },
      render() { draw(); drawMini(sec); },
    };

    const st = document.createElement('style');
    st.textContent = `
.phone .pc-case { position: absolute; inset: 4px 0 0; z-index: 1; touch-action: none; }
.phone .pc-l { position: absolute; inset: 0; pointer-events: none; }
.phone .pc-case svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.phone .pc-back, .phone .pc-paint { will-change: opacity; }
.phone .pc-charm { pointer-events: none; }
.phone .stage.painting .pc-case { cursor: crosshair; }
.phone .stage svg.morph { animation: none; }
.phone .pc-in { opacity: 0; transition: opacity .35s ease; }
.phone .pc-in.on { opacity: 1; }
.phone .pc-out { opacity: 0 !important; transition: opacity .45s ease; }
.phone .pc-paint path { transition: opacity .35s ease; }
.phone .pc-paint path.gone { opacity: 0; }
.phone .pst { cursor: grab; }
.phone .pst .pin { transform-box: fill-box; transform-origin: center; transition: transform .22s ease, opacity .3s ease; }
.phone .pst.new .pin { animation: pcpop .45s cubic-bezier(.3, 1.5, .5, 1) both; }
.phone .pst.lift .pin { transform: scale(1.12); }
.phone .pst.off .pin { opacity: .45; }
.phone .pst.out .pin { opacity: 0; transform: scale(.3); }
.phone .pc-ch .sw { transform-box: fill-box; transform-origin: 50% 0; animation: pcsway 3.2s ease-in-out infinite; }
.phone .pc-ch.new .pop { transform-box: fill-box; transform-origin: 50% 0; animation: pcpop .45s cubic-bezier(.3, 1.5, .5, 1) both; }
@keyframes pcpop { from { opacity: 0; transform: scale(.3); } }
@keyframes pcsway { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
.phone .pc-brush { position: fixed; left: 0; top: 0; width: 110px; height: 110px; pointer-events: none; z-index: 70; will-change: transform; transition: opacity .3s ease; }
.phone .pc-brush.bye { opacity: 0; transition: transform .32s ease, opacity .32s ease; }
.phone .pc-bw { width: 100%; height: 100%; transform-origin: 12.7% 12.7%; animation: pcin .25s ease-out both; }
.phone .pc-bw svg { width: 100%; height: 100%; overflow: visible; filter: drop-shadow(0 8px 8px rgba(90, 40, 110, .3)); }
.phone .pc-brush.wet .pc-bw { animation: pcwig .5s ease-in-out infinite alternate; }
@keyframes pcin { from { opacity: 0; transform: scale(.6); } }
@keyframes pcwig { from { transform: rotate(-5deg); } to { transform: rotate(5deg); } }
.phone .pc-pill { position: absolute; left: 8px; top: 110px; z-index: 3; display: flex; flex-direction: column; gap: 6px; padding: 6px; background: rgba(255, 255, 255, .88); border-radius: 28px; box-shadow: 0 6px 16px rgba(80, 120, 160, .22);
  opacity: 0; transform: translateX(-24px); pointer-events: none; transition: opacity .35s ease, transform .35s ease; }
.phone .stage.painting .pc-pill { opacity: 1; transform: none; pointer-events: auto; }
.phone .pc-pill button { width: 60px; height: 56px; border: none; border-radius: 20px; background: #f6eefc; display: grid; place-items: center; padding: 0; color: var(--ink); transition: background .25s ease, box-shadow .25s ease; }
.phone .pc-pill button.on { background: #fff0f8; box-shadow: inset 0 0 0 3px var(--pink); }
.phone .pc-pill .pc-size svg { width: 46px; height: 46px; }
.phone .pc-pill .pc-size circle { fill: var(--bc); stroke: #d8cde3; stroke-width: 2; transition: fill .3s ease; }
.phone .pc-pill .pc-bi { display: inline-block; font-size: 30px; line-height: 1; }
.phone .pc-pill .pc-bi .ic { width: 32px; height: 32px; display: block; }
.phone .pc-pill .boing { animation: pcboing .4s ease; }
@keyframes pcboing { 35% { transform: scale(.8) rotate(-10deg); } 70% { transform: scale(1.1) rotate(6deg); } }
.lowfx .phone .pc-ch .sw, .lowfx .phone .pc-brush.wet .pc-bw { animation: none; }
`;
    document.head.appendChild(st);
  })();

  /* ================= HOUSE: walk around, tap a spot to do things there ================= */
  (function () {
    const sec = shell('house', '', '<button class="btn-round deco-btn" aria-label="Decorate">' + TT.icon('edit') + '</button>');
    sec.classList.add('drawer-closed');
    const homeBtn = sec.querySelector('.home-btn'); homeBtn.innerHTML = TT.icon('home'); homeBtn.setAttribute('aria-label', 'Title');
    const stage = sec.querySelector('.stage');
    stage.innerHTML = `<svg class="house-svg" data-drop="house" preserveAspectRatio="xMidYMax slice"></svg>
      <button class="walk-btn left" aria-label="Walk left">${TT.icon('left')}</button><button class="walk-btn right" aria-label="Walk right">${TT.icon('right')}</button>
      <div class="trash" aria-label="Bin">🗑️</div><div class="room-name"></div>`;
    sec.querySelector('.hint').innerHTML = '👆↔️ &nbsp; ✊ ➡️ 🏠';
    const svg = stage.querySelector('.house-svg');
    const trash = stage.querySelector('.trash');
    const HH = 640, RW = TT.ROOM_W, CHAR_Y = 612, K = 0.6;
    const Hs = () => S().houses[S().houseId];
    const Hdef = () => TT.HOUSES[S().houseId];
    const NR = () => Hs().rooms.length, WORLD = () => RW * NR();
    const cam = { x: 0, vw: 800 };
    const me = { x: Hs().x, target: Hs().x, face: 1, walking: false, phase: 0, amt: 0, expr: null, pending: null };
    let panning = false, vel = 0, holdDir = 0, raf = 0, lastT = 0, lastTouch = 0, idleAt = 0, exprT = 0, thinking = null;

    /* ---------- spots where things happen ---------- */
    const shade = TT.shade;
    TT.defFurn('door', 'fixture', 130, 262, 'floor', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#ffffff']], (a, b, open) =>
      `<rect x="0" y="0" width="130" height="262" rx="10" fill="#fff4fa" stroke="#d8c0d8" stroke-width="3"/>` +
      (open ? `<rect x="12" y="12" width="106" height="250" fill="#bfe6ff"/><rect x="12" y="200" width="106" height="62" fill="#9be08a"/><path d="M12,12 L44,24 L44,262 L12,262Z" fill="${a}" stroke="${shade(a, -0.3)}" stroke-width="2.4"/>`
        : `<rect x="12" y="12" width="106" height="250" rx="6" fill="${a}" stroke="${shade(a, -0.3)}" stroke-width="2.4"/><rect x="26" y="28" width="78" height="80" rx="8" fill="${shade(a, .2)}" stroke="${shade(a, -0.3)}" stroke-width="2"/><rect x="26" y="124" width="78" height="112" rx="8" fill="${shade(a, .2)}" stroke="${shade(a, -0.3)}" stroke-width="2"/><path d="${TT.HEART}" transform="translate(65 68) scale(20)" fill="${b}"/><circle cx="100" cy="150" r="7" fill="#ffd24a" stroke="#c99a1e" stroke-width="2"/>`));
    // the Beach House deck gate: an archway out onto the sand and the sea
    TT.defFurn('beachgate', 'fixture', 160, 262, 'floor', [['#7cc8ff', '#ffffff'], ['#ff8fc7', '#ffffff']], (a, b, open) => {
      const o = shade(a, -0.3);
      let g = `<path d="M0,262 L0,70 Q80,-8 160,70 L160,262Z" fill="#fff8ec" stroke="#d9b76a" stroke-width="3"/>`;
      g += `<path d="M14,262 L14,76 Q80,12 146,76 L146,262Z" fill="#bfe6ff"/>`;
      g += `<circle cx="112" cy="70" r="14" fill="#ffe066"/>`;
      g += `<path d="M14,150 q16,-8 33,0 t33,0 t33,0 t33,0 L146,196 L14,196Z" fill="#4ab0ff"/>`;
      g += `<path d="M14,168 q16,-6 33,0 t33,0 t33,0 t33,0" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/>`;
      g += `<path d="M14,196 Q80,180 146,196 L146,262 L14,262Z" fill="#f6dfa4"/>`;
      g += `<path d="M30,262 L40,236 L120,236 L130,262Z M40,236 L48,214 L112,214 L120,236" fill="#e8c98e" stroke="#c9a14a" stroke-width="2"/>`;
      if (!open) for (let k = 0; k < 6; k++) g += `<path d="M${20 + k * 22},262 L${20 + k * 22},150 l9,-12 l9,12 L${38 + k * 22},262Z" fill="#fff" stroke="${o}" stroke-width="2"/>`;
      if (!open) g += `<rect x="14" y="176" width="132" height="12" rx="4" fill="${a}" stroke="${o}" stroke-width="2"/><rect x="14" y="230" width="132" height="12" rx="4" fill="${a}" stroke="${o}" stroke-width="2"/>`;
      g += `<path d="M0,70 Q80,-8 160,70" fill="none" stroke="${a}" stroke-width="10" stroke-linecap="round"/>`;
      return g;
    });
    // [emoji, scene, furniture that counts, furniture to add, x in room, y]
    const FX = {
      door: ['🚪', 'town', ['door'], 'door', 130, 452],
      chat: ['💬', 'buddy', ['sofa', 'modernsofa', 'heartsofa'], 'sofa', 560, 600],
      sleep: ['😴', 'sleep', ['bed', 'canopy', 'bunk', 'heartbed', 'cloudbed', 'daybed'], 'bed', 260, 600],
      dress: ['👗', 'wardrobe', ['wardrobe'], 'wardrobe', 820, 560],
      makeup: ['💄', 'makeup', ['vanity'], 'vanity', 560, 570],
      eat: ['🍓', 'eat', ['fridge'], 'fridge', 200, 570],
      cook: ['🍳', 'cook', ['stove'], 'stove', 430, 580],
      teeth: ['🪥', 'teeth', ['basin'], 'basin', 230, 580],
      bath: ['🛁', 'bath', ['bathtub'], 'bathtub', 640, 610],
      shore: ['🏝️', 'beach', ['beachgate'], 'beachgate', 560, 452],
    };
    TT.FIXTURES = FX;
    const NEED_FX = { food: 'eat', clean: 'bath', teeth: 'teeth', energy: 'sleep', fun: 'chat' };
    function roomKinds(h) {
      const names = h.rooms.map((r, i) => (Hdef().rooms[i] || {}).name || '');
      const hasDressing = names.some(n => /dress/i.test(n));
      return names.map(n => /dress/i.test(n) ? ['dress', 'makeup'] : /bed/i.test(n) ? (hasDressing ? ['sleep'] : ['sleep', 'makeup', 'dress']) :
        /kitchen/i.test(n) ? ['eat', 'cook'] : /bath/i.test(n) ? ['teeth', 'bath'] : /living|lounge/i.test(n) ? ['door', 'chat'] : /deck/i.test(n) ? ['shore'] : []);
    }
    function ensureFixtures(h) {
      if (h.fxv === 3) return;
      h.items.forEach(i => { if (i.fx === 'bake') i.fx = 'cook'; }); // the stove now opens the cooking kitchen
      roomKinds(h).forEach((list, ri) => list.forEach(fx => {
        if (h.items.some(i => i.fx === fx)) return;
        const [, , ids, add, ox, oy] = FX[fx];
        const found = h.items.find(i => !i.fx && ids.includes(i.id) && Math.floor(i.x / RW) === ri);
        if (found) { found.fx = fx; if (fx === 'door' || fx === 'shore') found.y = oy; }
        else h.items.push({ u: h.uid++, id: add, x: ri * RW + ox, y: oy, w: 0, s: 1, f: 0, fx });
      }));
      h.fxv = 3;
    }

    const toWorld = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
    const toScreen = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const m = svg.getScreenCTM(); const r = stage.getBoundingClientRect(); const q = m ? p.matrixTransform(m) : { x: 0, y: 0 }; return { x: q.x - r.left, y: q.y - r.top }; };
    const clampCam = () => { cam.x = Math.max(-30, Math.min(WORLD() - cam.vw + 30, cam.x)); if (cam.vw > WORLD()) cam.x = (WORLD() - cam.vw) / 2; };
    // phones in portrait see more of the room, with sky and roof above it
    cam.vh = HH;
    // only touch the picture when something actually moved (older iPads redraw the whole house otherwise)
    let lastVB = '';
    const setView = () => { const vb = `${cam.x.toFixed(1)} ${(HH - cam.vh).toFixed(1)} ${cam.vw.toFixed(1)} ${cam.vh.toFixed(1)}`; if (vb !== lastVB) { lastVB = vb; svg.setAttribute('viewBox', vb); } };
    function measure() {
      const r = svg.getBoundingClientRect(); if (!(r.height > 0)) return;
      const ar = r.width / r.height;
      if (HH * ar < 560) { cam.vw = 560; cam.vh = 560 / ar; } else { cam.vw = HH * ar; cam.vh = HH; }
      clampCam(); setView();
    }

    function furnMarkup(it, open) {
      const d = TT.FURN[it.id]; const fx = it.f ? -1 : 1;
      let s = `<g class="furn${it.fx ? ' fixture' : ''}" data-u="${it.u}" transform="translate(${it.x} ${it.y}) scale(${(it.s * fx).toFixed(2)} ${it.s.toFixed(2)}) translate(${-d.w / 2} ${-d.h})">${TT.drawFurn(it.id, it.w, open)}<rect x="-6" y="-6" width="${d.w + 12}" height="${d.h + 12}" fill="transparent"/></g>`;
      if (it.fx) s += `<g class="fx-badge" data-fx="${it.fx}" data-u="${it.u}" transform="translate(${it.x} ${it.y - d.h * it.s - 34})"><g class="fxb"><circle r="27" fill="#fff" stroke="#ffb3d9" stroke-width="4"/><text y="10" text-anchor="middle" font-size="30">${FX[it.fx][0]}</text></g></g>`;
      return s;
    }
    function charMarkup() {
      return `<g id="hchar"><g class="hflip"><g class="walkbob"><g transform="translate(-150 -556)">${TT.renderRig(S(), { expr: me.expr }, 'hr')}</g></g></g></g><g id="hthink"></g>`;
    }
    function drawChar() {
      const g = svg.querySelector('#hchar'); if (!g) return;
      g.querySelector('.walkbob').innerHTML = `<g transform="translate(-150 -556)">${TT.renderRig(S(), { expr: me.expr }, 'hr')}</g>`;
      placeMe();
    }
    function setExpr(e, ms = 1400) { me.expr = e; drawChar(); clearTimeout(exprT); if (e && ms) exprT = setTimeout(() => { me.expr = null; drawChar(); }, ms); }

    function render() {
      const h = Hs(); ensureFixtures(h);
      const [pil, pilD] = Hdef().trim, n = NR();
      let s = '';
      // sky and roof (only seen on tall phone screens)
      s += `<rect x="-400" y="-1600" width="${WORLD() + 800}" height="1600" fill="#bfe6ff"/>`;
      for (let i = 0; i < WORLD() / 260 + 2; i++) s += `<g opacity=".95"><ellipse cx="${i * 260 + 60}" cy="${-260 - (i % 3) * 70}" rx="60" ry="22" fill="#fff"/><ellipse cx="${i * 260 + 96}" cy="${-272 - (i % 3) * 70}" rx="40" ry="26" fill="#fff"/></g>`;
      s += `<path d="M-400,0 L-400,-70 ${Array.from({ length: Math.ceil((WORLD() + 800) / 60) }, (_, k) => `Q${-400 + k * 60 + 30},-104 ${-400 + (k + 1) * 60},-70`).join(' ')} L${WORLD() + 400},0Z" fill="${pilD}"/>`;
      s += `<rect x="-400" y="-24" width="${WORLD() + 800}" height="24" fill="${pil}"/>`;
      h.rooms.forEach((r, i) => {
        const x0 = i * RW;
        s += `<g class="room" data-room="${i}">${TT.wallMarkup(r.wall, x0)}`;
        s += `<rect x="${x0}" y="0" width="${RW}" height="16" fill="${pil}" opacity=".85"/>`;
        s += `<rect x="${x0}" y="446" width="${RW}" height="${HH - 446}" fill="${TT.floorFill(r.floor)}"/>`;
        s += `<rect x="${x0}" y="446" width="${RW}" height="20" fill="#000" opacity=".06"/>`;
        s += `<rect x="${x0}" y="430" width="${RW}" height="18" fill="${pil}" stroke="${pilD}" stroke-width="2"/></g>`;
      });
      for (let i = 0; i <= n; i++) s += `<rect x="${i * RW - 16}" y="0" width="32" height="${HH}" fill="${pil}" stroke="${pilD}" stroke-width="3"/><rect x="${i * RW - 22}" y="0" width="44" height="24" rx="6" fill="${pil}" stroke="${pilD}" stroke-width="3"/>`;
      if (S().houseId === 'pink') for (let i = 0; i <= n; i++) s += `<path d="${TT.HEART}" transform="translate(${i * RW} 300) scale(18)" fill="#ffffff"/>`;
      const items = h.items.slice();
      const rugs = items.filter(i => TT.FURN[i.id].mount === 'rug').sort((a, b) => a.y - b.y);
      const rest = items.filter(i => TT.FURN[i.id].mount !== 'rug').sort((a, b) => a.y - b.y);
      s += rugs.map(i => furnMarkup(i)).join('');
      let placed = false;
      rest.forEach(i => { if (!placed && i.y > CHAR_Y) { s += charMarkup(); placed = true; } s += furnMarkup(i, me.doorOpen === i.u); });
      if (!placed) s += charMarkup();
      svg.innerHTML = s;
      placeMe(); showWant();
    }
    let lastPose = '';
    function placeMe() {
      const g = svg.querySelector('#hchar'); if (!g) return;
      const key = `${me.x.toFixed(1)}|${me.face}|${me.walking}|${me.amt > .01 ? me.phase.toFixed(2) + me.amt.toFixed(2) : 0}`;
      if (key === lastPose && g._placed) return;
      lastPose = key; g._placed = true;
      g.setAttribute('transform', `translate(${me.x.toFixed(1)} ${CHAR_Y})`);
      g.firstElementChild.setAttribute('transform', `scale(${(K * me.face).toFixed(2)} ${K})`);
      g.classList.toggle('walking', me.walking);
      TT.poseRig(g, me.phase, me.amt > .01 ? me.amt : 0);
      const t = svg.querySelector('#hthink'); if (t) t.setAttribute('transform', `translate(${(me.x + 62).toFixed(1)} ${CHAR_Y - 600 * K - 6})`);
    }
    function roomIndex() { return Math.max(0, Math.min(NR() - 1, Math.floor((cam.x + cam.vw / 2) / RW))); }
    function roomName() {
      const i = roomIndex();
      const el = stage.querySelector('.room-name'); const r = Hdef().rooms[i] || { icon: '🏠', name: 'Room' };
      const t = r.icon; if (el.textContent !== t) el.textContent = t;
    }

    /* ---------- what she's thinking ---------- */
    function think(emoji, ms = 3500) {
      const t = svg.querySelector('#hthink'); if (!t) return;
      t.innerHTML = emoji ? `<g class="thought"><circle class="tp2" cx="-40" cy="86" r="6" fill="#fff" stroke="#e3c6ec" stroke-width="3"/><circle class="tp1" cx="-28" cy="62" r="11" fill="#fff" stroke="#e3c6ec" stroke-width="3"/><g class="tcloud"><g fill="#fff" stroke="#e3c6ec" stroke-width="6"><circle cx="-6" cy="6" r="28"/><circle cx="20" cy="-12" r="30"/><circle cx="50" cy="-8" r="26"/><circle cx="64" cy="14" r="22"/><circle cx="40" cy="26" r="24"/><circle cx="8" cy="28" r="22"/><circle cx="-18" cy="20" r="18"/></g><g fill="#fff"><circle cx="-6" cy="6" r="28"/><circle cx="20" cy="-12" r="30"/><circle cx="50" cy="-8" r="26"/><circle cx="64" cy="14" r="22"/><circle cx="40" cy="26" r="24"/><circle cx="8" cy="28" r="22"/><circle cx="-18" cy="20" r="18"/></g><text x="22" y="22" text-anchor="middle" font-size="44">${emoji}</text></g></g>` : '';
      thinking = emoji; clearTimeout(think.t);
      if (emoji && ms) think.t = setTimeout(() => think(null), ms);
    }
    function showWant() {
      const want = TT.Needs.want();
      svg.querySelectorAll('.fx-badge').forEach(b => b.classList.toggle('want', !!want && b.dataset.fx === NEED_FX[want]));
      return want;
    }
    function react(kind, lx, ly) {
      const sp = toScreen(me.x, CHAR_Y - 380);
      lastTouch = performance.now();
      if (kind === 'tickle') {
        setExpr('giggle', 1600); for (let i = 0; i < 7; i++) Sfx.tone(700 + Math.random() * 500, .08, 'triangle', .05, i * .1, 1.3);
        bounce('giggle'); ['😂', '🤭', '😆'].forEach((e, i) => setTimeout(() => TT.floaty(stage, e, sp.x + (i - 1) * 40, sp.y + 60, 'up'), i * 180));
        TT.Needs.bump('fun', 4);
      } else if (kind === 'pat') { setExpr('happy'); Sfx.sparkle(); bounce('wiggle'); ['💕', '💖', '✨'].forEach((e, i) => setTimeout(() => TT.floaty(stage, e, sp.x + (i - 1) * 30, sp.y - 20, 'up'), i * 150)); }
      else if (kind === 'boop') { setExpr('wink', 900); Sfx.pop(); think('😝', 1200); }
      else if (kind === 'hand') { setExpr('happy'); Sfx.tone(900, .06, 'square', .06); Sfx.tone(1200, .08, 'square', .05, .06); bounce('jump'); think('✋', 1200); }
      else if (kind === 'feet') { setExpr('surprised', 900); Sfx.tone(300, .25, 'sine', .12, 0, 2.6); bounce('jump'); }
      else { setExpr(Math.random() < .5 ? 'happy' : 'wink', 1200); Sfx.pop(); think(['😊', '👋', '💖', '🥰'][Math.floor(Math.random() * 4)], 1400); bounce('jump'); }
    }
    function bounce(cls) {
      const g = svg.querySelector('#hchar .walkbob'); if (!g) return;
      g.classList.remove('jump', 'giggle', 'wiggle'); void g.getBoundingClientRect(); g.classList.add(cls);
    }

    /* ---------- going to a spot ---------- */
    function goTo(it) {
      me.pending = it; me.target = Math.max(60, Math.min(WORLD() - 60, it.x + (it.fx === 'door' || it.fx === 'shore' ? 0 : -40)));
      Sfx.tap(); think(FX[it.fx][0], 0);
    }
    function arrive(it) {
      me.pending = null;
      const sc = FX[it.fx][1];
      if (!SCENES[sc]) { think('🚧', 1500); return; }
      me.face = it.x >= me.x ? 1 : -1;
      if (it.fx === 'door' || it.fx === 'shore') {
        me.doorOpen = it.u; render(); Sfx.whoosh();
        setTimeout(() => { me.doorOpen = null; Hs().x = Math.round(me.x); save(); go(sc); }, 650);
      } else {
        bounce('jump'); Sfx.sparkle(); think(FX[it.fx][0], 0);
        setTimeout(() => { Hs().x = Math.round(me.x); save(); go(sc); }, 520);
      }
    }

    /* ---------- life ---------- */
    function idle(t) {
      if (me.walking || me.pending || panning || act || t - lastTouch < 5000 || t < idleAt) return;
      idleAt = t + 4500 + Math.random() * 4000;
      const want = showWant();
      const r = Math.random();
      if (want && r < .45) { think(TT.Needs.ICONS[want], 3500); setExpr('surprised', 900); return; }
      if (r < .7) { // wander around this room
        const ri = Math.floor(me.x / RW); me.target = ri * RW + 120 + Math.random() * (RW - 240);
      } else if (r < .85) { setExpr('happy', 1500); think(['🎵', '💖', '🌈', '😊', '✨'][Math.floor(Math.random() * 5)], 2200); bounce('wiggle'); }
      else { bounce('jump'); setExpr('wink', 800); }
    }
    function tick(t) {
      const dt = Math.min(50, t - (lastT || t)); lastT = t;
      const W = WORLD();
      if (holdDir) me.target = Math.max(60, Math.min(W - 60, me.x + holdDir * 200));
      if (!panning && Math.abs(vel) > 0.02) { cam.x += vel * dt; vel *= Math.pow(0.9, dt / 16); clampCam(); me.target = cam.x + cam.vw / 2; me.pending = null; }
      else if (!panning) { vel = 0; const want = me.x - cam.vw / 2; cam.x += (want - cam.x) * Math.min(1, dt * 0.004); clampCam(); }
      me.target = Math.max(60, Math.min(W - 60, me.target));
      const dx = me.target - me.x;
      if (Math.abs(dx) > 3) { me.x += Math.sign(dx) * Math.min(Math.abs(dx), 0.3 * dt); me.face = Math.sign(dx); me.walking = true; }
      else if (me.walking) { me.walking = false; Hs().x = Math.round(me.x); save(); if (me.pending) arrive(me.pending); }
      else if (me.pending) arrive(me.pending);
      me.amt += ((me.walking ? 1 : 0) - me.amt) * Math.min(1, dt * .012);
      if (me.walking) me.phase += dt * .011; else me.phase *= .9;
      setView(); placeMe(); roomName(); idle(t);
      raf = requestAnimationFrame(tick);
    }

    /* ---------- touch: pan the house, tap her, tap a spot, move furniture ---------- */
    let act = null;
    const decorating = () => !sec.classList.contains('drawer-closed');
    svg.addEventListener('pointerdown', e => {
      Sfx.init(); TT.Toolbar.hide(); lastTouch = performance.now();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { }
      const badge = e.target.closest('.fx-badge');
      const f = badge ? svg.querySelector(`.furn[data-u="${badge.dataset.u}"]`) : e.target.closest('.furn');
      const p = toWorld(e.clientX, e.clientY);
      const it = f && Hs().items.find(i => i.u === +f.dataset.u);
      if (it && !it.fx && decorating()) {
        act = { mode: 'item', it, el: f, ox: p.x - it.x, oy: p.y - it.y, x0: e.clientX, y0: e.clientY, moved: false, cx: e.clientX, cy: e.clientY };
      } else {
        act = { mode: e.target.closest('#hchar') ? 'me' : 'pan', fx: it && it.fx ? it : null, item: it && !it.fx ? it : null, x0: e.clientX, y0: e.clientY, camx0: cam.x, moved: false, lx: e.clientX, lt: performance.now(), p };
        vel = 0;
      }
    });
    svg.addEventListener('pointermove', e => {
      if (!act) return;
      if (!act.moved && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 8) { act.moved = true; if (act.mode === 'item') { trash.classList.add('show'); act.el.classList.add('dragging'); Sfx.pop(); } }
      if (!act.moved) return;
      const k = cam.vw / svg.getBoundingClientRect().width;
      if (act.mode === 'item') { act.cx = e.clientX; act.cy = e.clientY - TT.lift(e); moveItem(); }
      else if (act.mode === 'me' && act.p.y > CHAR_Y - 600 * K * .75 && act.p.y < CHAR_Y - 600 * K * .45) {
        // rubbing her tummy tickles
        if (!act.tickled) { act.tickled = true; react('tickle'); }
      } else {
        panning = true; me.pending = null;
        cam.x = act.camx0 - (e.clientX - act.x0) * k; clampCam();
        const now = performance.now(); const dt = Math.max(1, now - act.lt);
        vel = Math.max(-1.6, Math.min(1.6, 0.7 * (-(e.clientX - act.lx) * k / dt) + 0.3 * vel)); act.lx = e.clientX; act.lt = now;
        me.target = cam.x + cam.vw / 2;
      }
    });
    function moveItem() {
      if (!act || act.mode !== 'item') return;
      const p = toWorld(act.cx, act.cy); const it = act.it;
      it.x = Math.round(Math.max(20, Math.min(WORLD() - 20, p.x - act.ox)));
      it.y = Math.round(Math.max(40, Math.min(HH + 30, p.y - act.oy)));
      const d = TT.FURN[it.id];
      act.el.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${(it.s * (it.f ? -1 : 1)).toFixed(2)} ${it.s.toFixed(2)}) translate(${-d.w / 2} ${-d.h})`);
      const r = trash.getBoundingClientRect();
      trash.classList.toggle('hot', act.cx > r.left - 10 && act.cx < r.right + 10 && act.cy > r.top - 10 && act.cy < r.bottom + 10);
    }
    setInterval(() => {
      if (!act || act.mode !== 'item' || !act.moved) return;
      const r = svg.getBoundingClientRect(); const edge = 56;
      let d = 0; if (act.cx < r.left + edge) d = -1; else if (act.cx > r.right - edge) d = 1;
      if (d) { cam.x += d * 14; clampCam(); me.target = cam.x + cam.vw / 2; setView(); moveItem(); }
    }, 30);
    const up = e => {
      if (!act) return;
      const a = act; act = null; panning = false;
      trash.classList.remove('show');
      if (a.mode === 'item') {
        a.el.classList.remove('dragging');
        if (a.moved) {
          if (trash.classList.contains('hot')) { Hs().items = Hs().items.filter(i => i !== a.it); Sfx.poof(); TT.poof(e.clientX, e.clientY); }
          else Sfx.tap();
          trash.classList.remove('hot'); save(); render();
        } else showItemTools(a.it, a.el);
        return;
      }
      if (a.moved || e.type !== 'pointerup') return;
      if (a.mode === 'me') {
        const lx = (a.p.x - me.x) / (K * me.face) + 150, ly = (a.p.y - CHAR_Y) / K + 556;
        const kind = ly < 95 ? 'pat' : (Math.abs(lx - 150) < 14 && ly > 150 && ly < 178) ? 'boop' : ly < 215 ? 'face' : (ly > 236 && ly < 336 && lx > 106 && lx < 194) ? 'tickle' : (ly >= 320 && ly < 385) ? 'hand' : ly > 420 ? 'feet' : 'face';
        react(kind, lx, ly);
      } else if (a.fx) goTo(a.fx);
      else if (a.item) { me.target = a.item.x; me.pending = null; Sfx.tap(); }
      else { me.target = a.p.x; me.pending = null; Sfx.tap(); }
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);

    function showItemTools(it, el) {
      const r = el.getBoundingClientRect(); const d = TT.FURN[it.id];
      const upd = () => { save(); render(); const ne = svg.querySelector(`.furn[data-u="${it.u}"]`); if (ne) showItemTools(it, ne); };
      TT.Toolbar.show(r.left + r.width / 2, r.top, [
        ['➕', () => { it.s = Math.min(2.2, +(it.s + .15).toFixed(2)); upd(); }, 'Bigger'],
        ['➖', () => { it.s = Math.max(.4, +(it.s - .15).toFixed(2)); upd(); }, 'Smaller'],
        ['↔️', () => { it.f = it.f ? 0 : 1; upd(); }, 'Flip'],
        ['🎨', () => { it.w = (it.w + 1) % d.ways.length; upd(); }, 'Colour'],
        ['🗑️', () => { Hs().items = Hs().items.filter(i => i !== it); TT.Toolbar.hide(); Sfx.poof(); TT.poof(r.left + r.width / 2, r.top + r.height / 2); save(); render(); }, 'Remove'],
      ]);
    }

    stage.querySelectorAll('.walk-btn').forEach(b => {
      const dir = b.classList.contains('left') ? -1 : 1;
      b.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.init(); holdDir = dir; vel = 0; me.pending = null; lastTouch = performance.now(); try { b.setPointerCapture(e.pointerId); } catch (_) { } });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => { if (holdDir === dir) { holdDir = 0; me.target = me.x; } }));
    });
    sec.querySelector('.deco-btn').addEventListener('click', () => { Sfx.tap(); sec.classList.toggle('drawer-closed'); if (decorating()) drawer.show(drawer.cur); setTimeout(measure, 280); });

    // drawer (decorating): furniture, walls, floors
    const roomAtCam = () => roomIndex();
    const furnTab = (cat, icon, label) => ({
      icon, label, zone: ['house'], items: () => {
        const out = [];
        (TT.FURN_CATS.find(c => c[0] === cat) || [0, []])[1].forEach(id => TT.FURN[id].ways.forEach((w, wi) => out.push({
          thumb: () => TT.thumb(TT.drawFurn(id, wi)),
          apply: d => {
            const df = TT.FURN[id]; let x, y;
            if (d) { const p = toWorld(d.x, d.y - 25); x = p.x; y = p.y + df.h / 2; }
            else { x = cam.x + cam.vw / 2 + (Math.random() * 160 - 80); y = { floor: 592, wall: 300, ceiling: df.h, rug: 612 }[df.mount]; }
            const h = Hs(); h.items.push({ u: h.uid++, id, x: Math.round(Math.max(20, Math.min(WORLD() - 20, x))), y: Math.round(Math.max(40, Math.min(HH + 30, y))), w: wi, s: 1, f: 0 });
            if (h.items.length > 260) { const k = h.items.findIndex(i => !i.fx); if (k >= 0) h.items.splice(k, 1); }
          }
        })));
        return out;
      }
    });
    const drawer = new TT.Drawer(sec, [
      furnTab('beds', '🛏️', 'Beds'), furnTab('seats', '🛋️', 'Seats'), furnTab('tables', '🗄️', 'Tables'), furnTab('decor', '🖼️', 'Decor'),
      furnTab('pets', '🐱', 'Pets'), furnTab('kitchen', '🛁', 'Kitchen & Bath'), furnTab('garden', '🌳', 'Garden'),
      furnTab('beach', '🏖️', 'Beach'), furnTab('luxury', '🌆', 'Penthouse'), furnTab('pink', '💖', 'Pink Palace'),
      {
        icon: '🧱', label: 'Walls', zone: ['house'], items: () => TT.WALLS.map((w, i) => ({
          thumb: () => w[0] === 'scene' ? TT.thumb(`<g>${TT.wallMarkup(i, 0)}</g>`, '280 0 446 446') : TT.thumb(`<rect x="6" y="6" width="88" height="88" rx="14" fill="${TT.wallFill(i)}" stroke="#e4d4ee" stroke-width="3"/>`, '0 0 100 100'),
          on: () => Hs().rooms[roomAtCam()].wall === i,
          apply: d => { const r = d ? Math.floor(toWorld(d.x, d.y).x / RW) : roomAtCam(); if (r < 0 || r >= NR()) return false; Hs().rooms[r].wall = i; }
        }))
      },
      {
        icon: '🟫', label: 'Floors', zone: ['house'], items: () => TT.FLOORS.map((w, i) => ({
          thumb: () => TT.thumb(`<rect x="6" y="6" width="88" height="88" rx="14" fill="${TT.floorFill(i)}" stroke="#e4d4ee" stroke-width="3"/>`, '0 0 100 100'),
          on: () => Hs().rooms[roomAtCam()].floor === i,
          apply: d => { const r = d ? Math.floor(toWorld(d.x, d.y).x / RW) : roomAtCam(); if (r < 0 || r >= NR()) return false; Hs().rooms[r].floor = i; }
        }))
      },
    ], () => { save(); render(); drawer.refresh(); });
    const ro = new ResizeObserver(() => measure()); ro.observe(stage);
    TT.House = {
      reset() { me.x = me.target = Hs().x; },
      // walk to a spot by its kind (e.g. 'teeth'), as if it was tapped
      walkTo(fx) { const it = Hs().items.find(i => i.fx === fx); if (it) goTo(it); return !!it; },
      // move to another home (used by the town)
      enterHouse(id) { if (!TT.HOUSES[id]) return; S().houseId = id; const door = (ensureFixtures(Hs()), Hs().items.find(i => i.fx === 'door')); if (door) Hs().x = door.x; save(); },
    };
    SCENES.house = {
      drawer,
      // when the child is idle: point at the spot she wants (or the arrow that walks there), else any spot
      idleHint() {
        if (me.pending || !sec.classList.contains('drawer-closed')) return null;
        const G = TT.Guide, want = TT.Needs.want(), fx = want ? NEED_FX[want] : null;
        const vis = [...svg.querySelectorAll('.fx-badge')].filter(b => G.usable(b));
        let el = fx ? vis.find(b => b.dataset.fx === fx) : null;
        if (!el && fx) { const it = Hs().items.find(i => i.fx === fx); if (it) el = stage.querySelector(it.x > me.x ? '.walk-btn.right' : '.walk-btn.left'); }
        if (!el && vis.length) el = vis[Math.floor(Math.random() * vis.length)];
        return el ? { el } : null;
      },
      enter(from) {
        TT.Needs.decay();
        me.x = me.target = Hs().x; me.pending = null; me.expr = null; measure(); cam.x = me.x - cam.vw / 2; clampCam(); lastT = 0; lastTouch = performance.now(); idleAt = 0;
        cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
        setTimeout(() => { if (from && from !== 'home' && from !== 'town') { setExpr('happy', 1600); think(['💖', '😊', '✨'][Math.floor(Math.random() * 3)], 1800); } }, 300);
      },
      leave() { cancelAnimationFrame(raf); Hs().x = Math.round(me.x); save(); TT.Toolbar.hide(); },
      render() { measure(); render(); },
    };
  })();

  TT.App = { shell, SCENES, renderAll, save, charSvg, miniMe, drawMini, go, S, BACK };

  /* ================= start ================= */
  updateSoundBtns();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(TT.state)); } catch (e) { } } });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());
  TT.boot = () => { updateSoundBtns(); go(location.hash.slice(1) || 'home'); };

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  }
})(window.TT);
