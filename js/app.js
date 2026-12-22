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
      makeup: { shadow: null, blush: null, lips: null, lashes: 'natural', sticker: null, stickers: [] },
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
    // keep everything that was saved (school stars, beach finds, face stickers...), and fill in anything new
    const o = Object.assign({}, s); for (const k in d) o[k] = (k in s) ? merge(d[k], s[k]) : d[k]; return o;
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
    if (TT.Act && TT.Act.washStop) TT.Act.washStop();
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
      { icon: '⭐', label: 'Stickers', zone: ['char'], items: () => [none(() => !M().sticker && !(M().stickers || []).length, () => { M().sticker = null; M().stickers = []; })].concat(TT.STICKER_FACE.map(v => ({ thumb: () => TT.thumb(`<g>${TT.stickerPiece(v)}</g>`), on: () => (M().stickers || []).some(t => t.k === v), apply: () => { M().sticker = v; } }))) },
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
      if (order.some((g, i) => now[i] !== g)) { order.forEach(g => stkG.appendChild(g)); const top = order[order.length - 1]; if (top && !first) { top.classList.remove('pc-lift'); void top.getBoundingClientRect(); top.classList.add('pc-lift'); } }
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
      pd = { id: e.pointerId, it, c, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, sl: car.scrollLeft, mode: null, lift: 0 }; // paint goes on right under the finger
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
      <div class="swipe-spot" aria-hidden="true"></div>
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
    const PAN = 1.75;
    let panning = false, vel = 0, holdDir = 0, raf = 0, lastT = 0, lastTouch = 0, idleAt = 0, exprT = 0, thinking = null;

    /* ---------- spots where things happen ---------- */
    const shade = TT.shade;
    // the way out: tall modern double doors set in their own floor-to-ceiling stone wall
    // (so the door never sits on a window or a glass wall), with slim gold handles
    TT.defFurn('door', 'fixture', 260, 436, 'floor', [['#fbf7f2', '#c9a24a'], ['#2f3a56', '#d8b45a'], ['#f4c6d6', '#c9a24a'], ['#3b3b40', '#d8b45a']], (a, b, open) => {
      const o = shade(a, -0.25), dk = shade(a, -0.12);
      let g = `<rect x="0" y="0" width="260" height="436" fill="#f6f0e8" stroke="#d6c6b0" stroke-width="3"/>`;
      // soft marble veins
      g += `<path d="M18,60 Q60,90 44,150 T70,260 M210,30 Q190,110 226,170 T204,300 M120,20 Q150,50 138,96" fill="none" stroke="#e2d6c6" stroke-width="2.4" stroke-linecap="round"/>`;
      // crown moulding and skirting with gold lines
      g += `<rect x="0" y="0" width="260" height="22" fill="#ece2d4"/><rect x="0" y="22" width="260" height="3" fill="${b}"/><rect x="0" y="424" width="260" height="12" fill="#ece2d4"/>`;
      // fluted pillars either side
      for (const x of [8, 226]) { g += `<rect x="${x}" y="40" width="26" height="384" rx="3" fill="#efe6da" stroke="#d6c6b0" stroke-width="2"/>`; for (let k = 0; k < 3; k++) g += `<rect x="${x + 5 + k * 6}" y="48" width="3" height="368" rx="1.5" fill="#ddd0bf"/>`; g += `<rect x="${x - 3}" y="34" width="32" height="8" rx="2" fill="${b}"/>`; }
      // glowing strip above the doors
      g += `<rect x="46" y="126" width="168" height="8" rx="4" fill="#fff4cf"/><rect x="46" y="126" width="168" height="8" rx="4" fill="none" stroke="${b}" stroke-width="1.6"/>`;
      // gold door frame
      g += `<rect x="42" y="142" width="176" height="290" rx="3" fill="${b}"/>`;
      if (open) {
        g += `<rect x="48" y="148" width="164" height="284" fill="#bfe6ff"/><circle cx="182" cy="182" r="15" fill="#ffe066"/>`;
        g += `<path d="M48,320 Q100,302 130,312 Q170,300 212,318 L212,432 L48,432Z" fill="#9be08a"/><path d="M112,432 L122,316 L138,316 L148,432Z" fill="#efe2c6"/>`;
        g += `<path d="M48,148 L78,160 L78,432 L48,432Z" fill="${a}" stroke="${o}" stroke-width="2"/><path d="M212,148 L182,160 L182,432 L212,432Z" fill="${a}" stroke="${o}" stroke-width="2"/>`;
      } else {
        for (const x of [48, 131]) {
          g += `<rect x="${x}" y="148" width="81" height="284" fill="${a}" stroke="${o}" stroke-width="1.6"/>`;
          g += `<rect x="${x + 10}" y="162" width="61" height="256" fill="none" stroke="${dk}" stroke-width="2"/>`;
          g += `<rect x="${x + 10}" y="262" width="61" height="2.4" fill="${b}"/><rect x="${x + 10}" y="300" width="61" height="2.4" fill="${b}"/>`;
        }
        // tall bar handles
        g += `<rect x="118" y="236" width="6" height="104" rx="3" fill="${b}" stroke="${shade(b, -0.3)}" stroke-width="1.4"/><rect x="136" y="236" width="6" height="104" rx="3" fill="${b}" stroke="${shade(b, -0.3)}" stroke-width="1.4"/>`;
      }
      // marble step
      g += `<rect x="34" y="428" width="192" height="8" rx="2" fill="#e8ddd0" stroke="#d6c6b0" stroke-width="1.5"/>`;
      return g;
    });
    TT.FURN.door.badgeAt = 84; // the door's badge sits on the stone above the doors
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
      door: ['🚪', 'town', ['door'], 'door', 200, 452],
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
      const kinds = names.map(n => /dress/i.test(n) ? ['dress', 'makeup'] : /bed/i.test(n) ? (hasDressing ? ['sleep'] : ['sleep', 'makeup', 'dress']) :
        /kitchen/i.test(n) ? ['eat', 'cook'] : /bath/i.test(n) ? ['teeth', 'bath'] : /living|lounge/i.test(n) ? ['door', 'chat'] : /deck/i.test(n) ? ['shore'] : []);
      if (!kinds.some(k => k.includes('door'))) kinds[0].unshift('door'); // no living room: the front door goes in the first room
      return kinds;
    }
    // nothing may stand in front of the front door (or the beach gate): furniture there is moved to the side
    function clearDoorway(h) {
      h.items.forEach(d => {
        if (d.fx !== 'door' && d.fx !== 'shore') return;
        const ri = Math.floor(d.x / RW), half = TT.FURN[d.id].w * d.s / 2 + 16;
        h.items.forEach(i => {
          const f = TT.FURN[i.id]; if (i.fx || !f || (f.mount !== 'floor' && f.mount !== 'wall') || i.held || Math.floor(i.x / RW) !== ri) return;
          const iw = f.w * i.s / 2; if (Math.abs(i.x - d.x) >= half + iw) return;
          const lo = ri * RW + iw + 24, hi = (ri + 1) * RW - iw - 24, L = d.x - half - iw, R = d.x + half + iw;
          const opts = [L, R].filter(x => x >= lo && x <= hi).sort((a, b) => Math.abs(a - i.x) - Math.abs(b - i.x));
          if (opts.length) i.x = Math.round(opts[0]);
        });
      });
    }
    // where she can stand without hiding something the child might want to tap
    function freeSpot(x) {
      const W = WORLD(), zones = Hs().items.filter(i => !i.held && TT.FURN[i.id] && (i.fx || TT.FURN[i.id].mount === 'floor'))
        .map(i => { const hw = TT.FURN[i.id].w * i.s / 2 * .6 + 22; /* the middle of each thing: its edges stay free to stand by */ return [i.x - hw, i.x + hw]; }).sort((a, b) => a[0] - b[0]);
      const merged = [];
      zones.forEach(z => { const m = merged[merged.length - 1]; if (m && z[0] <= m[1]) m[1] = Math.max(m[1], z[1]); else merged.push(z.slice()); });
      const z = merged.find(m => x > m[0] && x < m[1]); if (!z) return x;
      const opts = [z[0] - 6, z[1] + 6].filter(v => v >= 60 && v <= W - 60).sort((a, b) => Math.abs(a - x) - Math.abs(b - x));
      return opts.length && Math.abs(opts[0] - x) < 420 ? opts[0] : x;
    }
    function ensureFixtures(h) {
      clearDoorway(h);
      // every home always has a way out: if the front door went missing (old saves), put one back in the living room
      if (h.fxv === 4 && !h.items.some(i => i.fx === 'door')) h.fxv = 0;
      if (h.fxv === 4) return;
      // the front door is now a wide double door: keep it clear of the room's side wall
      h.items.forEach(i => { if (i.fx === 'door') { const rx = i.x - Math.floor(i.x / RW) * RW; if (rx < 170) i.x += 170 - rx; if (rx > RW - 170) i.x -= rx - (RW - 170); } });
      h.items.forEach(i => { if (i.fx === 'bake') i.fx = 'cook'; }); // the stove now opens the cooking kitchen
      roomKinds(h).forEach((list, ri) => list.forEach(fx => {
        if (h.items.some(i => i.fx === fx)) return;
        const [, , ids, add, ox, oy] = FX[fx];
        const found = h.items.find(i => !i.fx && ids.includes(i.id) && Math.floor(i.x / RW) === ri);
        if (found) { found.fx = fx; if (fx === 'door' || fx === 'shore') found.y = oy; }
        else h.items.push({ u: h.uid++, id: add, x: ri * RW + ox, y: oy, w: 0, s: 1, f: 0, fx });
      }));
      h.fxv = 4;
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
      let s = `<g class="furn${it.fx ? ' fixture' : ''}" data-u="${it.u}" transform="translate(${it.x} ${it.y}) scale(${(it.s * fx).toFixed(2)} ${it.s.toFixed(2)}) translate(${-d.w / 2} ${-d.h})"><g class="fa">${TT.drawFurn(it.id, it.w, open)}</g><rect x="-6" y="-6" width="${d.w + 12}" height="${d.h + 12}" fill="transparent"/></g>`;
      if (it.fx) s += `<g class="fx-badge" data-fx="${it.fx}" data-u="${it.u}" transform="translate(${it.x} ${d.badgeAt != null ? it.y - (d.h - d.badgeAt) * it.s : it.y - d.h * it.s - 34})"><g class="fxb"><circle r="27" fill="#fff" stroke="#ffb3d9" stroke-width="4"/><text y="10" text-anchor="middle" font-size="30">${FX[it.fx][0]}</text></g></g>`;
      return s;
    }
    function charMarkup() {
      return `<g id="hchar"><g class="hflip"><g class="walkbob"><g transform="translate(-150 -556)">${TT.renderRig(S(), { expr: me.expr }, 'hr')}${heldMarkup()}</g></g></g></g><g id="hthink"></g>`;
    }
    function drawChar() {
      const g = svg.querySelector('#hchar'); if (!g) return;
      g.querySelector('.walkbob').innerHTML = `<g transform="translate(-150 -556)">${TT.renderRig(S(), { expr: me.expr }, 'hr')}${heldMarkup()}</g>`;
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
      const items = h.items.filter(i => !i.held);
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
      if (it.use) { useItem(it.use, it.pick); return; }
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

    /* ---------- everything in the house can be played with ---------- */
    // small things she can carry: hold one and drag it to her, or tap it and she picks it up herself
    const PICK = { teddy: ['hug', '🧸', '💕'], unicorn: ['hug', '🦄', '💖'], beachball: ['bounce', '🏐', '😆'], bookstack: ['read', '📖', '🤓'], cupcakes: ['nom', '🧁', '😋'], cake: ['nom', '🎂', '😋'],
      cat: ['cuddle', '🐱', '💕'], bunny: ['cuddle', '🐰', '💕'], puppy: ['cuddle', '🐶', '💕'], giftboxes: ['shake', '🎁', '🎉'], vase: ['sniff', '💐', '😊'], fishbowl: ['look', '🐟', '🫧'] };
    const tune = (notes, gap = .16, type = 'triangle') => notes.forEach((f, i) => Sfx.tone(f, .22, type, .07, i * gap));
    const SND = {
      meow: () => { Sfx.tone(700, .28, 'sine', .08, 0, 1.4); Sfx.tone(980, .22, 'sine', .06, .2, .7); },
      woof: () => { Sfx.tone(260, .12, 'square', .07, 0, .7); Sfx.tone(240, .14, 'square', .07, .2, .7); },
      squeak: () => { Sfx.tone(1400, .08, 'sine', .07, 0, 1.3); Sfx.tone(1600, .08, 'sine', .06, .12, 1.2); },
      tweet: () => tune([2100, 2500, 2200, 2700], .09, 'sine'),
      notes: () => tune([523, 659, 784, 1046, 784, 659]),
      tv: () => tune([392, 523, 659, 523], .12, 'square'),
      tick: () => { for (let i = 0; i < 4; i++) Sfx.tone(i % 2 ? 900 : 1200, .04, 'square', .05, i * .28); },
      splash: () => { Sfx.tone(500, .25, 'triangle', .07, 0, .35); Sfx.tone(800, .2, 'sine', .05, .08, .4); },
      flush: () => { Sfx.tone(300, .6, 'triangle', .08, 0, .3); Sfx.tone(600, .5, 'sine', .04, .1, .3); },
      honk: () => { Sfx.tone(420, .14, 'square', .07); Sfx.tone(420, .18, 'square', .07, .2); },
      boing: () => Sfx.tone(260, .3, 'sine', .12, 0, 2.6),
      soft: () => Sfx.tone(520, .2, 'sine', .07, 0, .8),
      rustle: () => { for (let i = 0; i < 5; i++) Sfx.tone(3000 + Math.random() * 2000, .03, 'triangle', .02, i * .05); },
      spin: () => Sfx.tone(300, .5, 'sine', .07, 0, 2.2),
      pop: () => Sfx.pop(), sparkle: () => Sfx.sparkle(),
    };
    // [how the thing moves, sound, what she thinks, what floats up, her face]
    const USE = {
      bed: ['hop', 'boing', '😴', '💤', 'sleepy'], canopy: ['hop', 'boing', '😴', '💤', 'sleepy'], bunk: ['hop', 'boing', '😴', '💤', 'sleepy'], heartbed: ['hop', 'boing', '😴', '💖', 'sleepy'], cloudbed: ['hop', 'boing', '😴', '☁️', 'sleepy'], petbed: ['wig', 'soft', '🐾', '💕'], daybed: ['hop', 'boing', '😌', '💤', 'sleepy'],
      sofa: ['hop', 'boing', '🛋️', '😊'], armchair: ['hop', 'boing', '😊', '✨'], beanbag: ['squash', 'boing', '😆', '✨'], stool: ['hop', 'pop', '😊', '✨'], eggchair: ['swing', 'soft', '😌', '✨'], chair: ['hop', 'pop', '😊', '✨'], throne: ['hop', 'sparkle', '👑', '✨', 'wink'], swingseat: ['swing', 'soft', '😆', '✨'],
      dining: ['wig', 'pop', '🍽️', '😋'], desk: ['wig', 'pop', '✏️', '📝'], coffeetable: ['wig', 'pop', '☕', '✨'], nightstand: ['wig', 'pop', '📚', '✨'], dresser: ['wig', 'pop', '👚', '✨'], bookshelf: ['wig', 'pop', '📚', '🤓'], toychest: ['shake', 'sparkle', '🧸', '🪀'], tvstand: ['glow', 'tv', '📺', '😆', 'giggle'],
      plant: ['wig', 'rustle', '🌱', '🌸'], cactus: ['wig', 'rustle', '🌵', '😬', 'surprised'], hangplant: ['swing', 'rustle', '🌿', '🍃'], ruground: ['glow', 'soft', '✨', '✨'], rugheart: ['glow', 'soft', '💖', '✨'], rugstripe: ['glow', 'soft', '✨', '✨'],
      frame: ['wig', 'pop', '🖼️', '😊'], portrait: ['wig', 'pop', '🖼️', '🥰'], mirror: ['glow', 'sparkle', '😍', '✨', 'wink'], clock: ['wig', 'tick', '⏰', '🕐'], window: ['glow', 'soft', '☀️', '🐦'], curtains: ['wig', 'rustle', '🌤️', '✨'],
      dollhouse: ['wig', 'pop', '🏠', '👧'], aquarium: ['glow', 'splash', '🐠', '🫧'], piano: ['hop', 'notes', '🎹', '🎵'], easel: ['wig', 'pop', '🎨', '🖌️'], balloons: ['swing', 'squeak', '🎈', '🎈', 'giggle'],
      petbed2: ['wig', 'soft', '🐾', '💕'], parrot: ['hop', 'tweet', '🦜', '🎵', 'giggle'], hamster: ['spin', 'squeak', '🐹', '💕'],
      counter: ['wig', 'pop', '🍳', '😋'], toilet: ['shake', 'flush', '🚽', '💨', 'giggle'], washer: ['spin', 'spin', '🫧', '👕'], towels: ['wig', 'soft', '🧺', '✨'],
      tree: ['wig', 'rustle', '🌳', '🐦'], flowerbed: ['wig', 'rustle', '🌷', '🦋'], fountain: ['glow', 'splash', '⛲', '💦'], swing: ['swing', 'soft', '😆', '✨', 'giggle'], slide: ['hop', 'whoosh', '😆', '✨', 'giggle'], picnic: ['wig', 'pop', '🧺', '🍉'],
      bush: ['wig', 'rustle', '🌿', '🦋'], trampoline: ['squash', 'boing', '🤸', '✨', 'giggle'], birdhouse: ['wig', 'tweet', '🐦', '🎵'], pool: ['glow', 'splash', '🏊', '💦'],
      surfboard: ['wig', 'whoosh', '🏄', '🌊'], deckchair: ['hop', 'soft', '😎', '☀️'], umbrella: ['spin', 'whoosh', '⛱️', '☀️'], palm: ['wig', 'rustle', '🌴', '🥥'], sandcastle: ['wig', 'pop', '🏰', '✨'], hammock: ['swing', 'soft', '😌', '💤'], lifebuoy: ['spin', 'pop', '🛟', '✨'],
      modernsofa: ['hop', 'boing', '🛋️', '😊'], glasstable: ['glow', 'sparkle', '✨', '✨'], grandpiano: ['hop', 'notes', '🎹', '🎶'], hottub: ['glow', 'splash', '🫧', '😌'], telescope: ['wig', 'sparkle', '🔭', '⭐'], island: ['wig', 'pop', '🍳', '😋'], chaise: ['hop', 'soft', '😌', '✨'], abstractart: ['wig', 'pop', '🎨', '🤔'],
      heartsofa: ['hop', 'boing', '💖', '😊'], pinkcar: ['hop', 'honk', '🚗', '💨', 'giggle'], mannequin: ['spin', 'sparkle', '👗', '✨'], shoeshelf: ['wig', 'pop', '👠', '✨'], heartmirror: ['glow', 'sparkle', '😍', '💖', 'wink'], heartpool: ['glow', 'splash', '💦', '💖'], salonchair: ['spin', 'spin', '💇‍♀️', '✨'],
      cat: ['hop', 'meow', '🐱', '💕', 'love'], puppy: ['hop', 'woof', '🐶', '💕', 'love'], bunny: ['hop', 'squeak', '🐰', '💕', 'love'],
    };
    const furnEl = it => svg.querySelector(`.furn[data-u="${it.u}"]`);
    const heldItem = () => { const h = Hs(); return h.held != null ? h.items.find(i => i.u === h.held && i.held) : null; };
    function heldMarkup() {
      const h = heldItem(); if (!h) return '';
      const d = TT.FURN[h.id], sc = Math.min(120 / d.w, 130 / d.h, 1.5);
      const hp = me.heldAnim && performance.now() < me.heldAnim.until ? me.heldAnim : null; // keep playing through a redraw
      return `<g class="held" transform="translate(206 318)"><g class="hin${hp ? ' ' + hp.cls : ''}"${hp ? ` style="animation-delay:${(hp.t0 - performance.now()).toFixed(0)}ms"` : ''}><g transform="scale(${sc.toFixed(3)}) translate(${(-d.w / 2).toFixed(1)} ${(-d.h * .7).toFixed(1)})">${TT.drawFurn(h.id, h.w)}<rect x="-10" y="-10" width="${d.w + 20}" height="${d.h + 20}" fill="transparent"/></g></g></g>`;
    }
    // stand beside a thing and play with it
    function goUse(it, pick) {
      const side = it.x >= me.x ? -1 : 1, half = TT.FURN[it.id].w * it.s / 2;
      me.pending = { use: it, pick }; me.target = Math.max(60, Math.min(WORLD() - 60, it.x + side * Math.min(half + 30, 110)));
      if (Math.abs(me.target - me.x) < 6) me.target = me.x; // already there
      Sfx.tap();
    }
    function animEl(el, cls, ms = 900) { if (!el) return; el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); }
    function floatAt(it, emojis) {
      const d = TT.FURN[it.id], p = toScreen(it.x, it.y - d.h * it.s - 10);
      emojis.forEach((e, i) => setTimeout(() => TT.floaty(stage, e, p.x + (i - (emojis.length - 1) / 2) * 34, p.y, 'up'), i * 160));
    }
    function useItem(it, pick) {
      if (!Hs().items.includes(it) || it.held) return;
      me.face = it.x >= me.x ? 1 : -1; placeMe(); lastTouch = performance.now();
      if (it.id === 'beachball') { kick(it); return; }
      if (pick && PICK[it.id]) { give(it); return; }
      const u = USE[it.id] || (PICK[it.id] ? ['hop', 'pop', PICK[it.id][1], PICK[it.id][2]] : ['wig', 'pop', '✨', '😊']);
      const el = furnEl(it), fa = el && el.querySelector('.fa');
      animEl(fa, 'p-' + u[0], 1100);
      (SND[u[1]] || Sfx[u[1]] || Sfx.pop).call(Sfx);
      think(u[2], 1800); floatAt(it, [u[3]]);
      setExpr(u[4] || 'happy', 1500); bounce(u[0] === 'squash' ? 'jump' : 'wiggle');
      if (it.id === 'trampoline') [0, 450, 900].forEach(t => setTimeout(() => bounce('jump'), t));
      TT.Needs.bump('fun', 2);
      // after the toilet: wash your hands
      if (it.id === 'toilet') setTimeout(() => { if (current === 'house') go('hands'); }, 1700);
    }
    // the beach ball rolls away when she kicks it
    function kick(it) {
      const el = furnEl(it); if (!el) return;
      const d = TT.FURN[it.id], dir = me.face, x0 = it.x, x1 = Math.max(40, Math.min(WORLD() - 40, x0 + dir * 170)), t0 = performance.now();
      Sfx.tone(240, .12, 'sine', .12, 0, 1.6); setExpr('giggle', 1200); bounce('jump'); think('⚽', 1200);
      const step = t => {
        const k = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - k, 2), hop = Math.abs(Math.sin(k * Math.PI * 2)) * 50 * (1 - k);
        it.x = Math.round(x0 + (x1 - x0) * e);
        el.setAttribute('transform', `translate(${it.x} ${(it.y - hop).toFixed(1)}) rotate(${(e * 360 * dir).toFixed(0)}) scale(${(it.s * (it.f ? -1 : 1)).toFixed(2)} ${it.s.toFixed(2)}) translate(${-d.w / 2} ${-d.h})`);
        if (k < 1) requestAnimationFrame(step); else { save(); el.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${(it.s * (it.f ? -1 : 1)).toFixed(2)} ${it.s.toFixed(2)}) translate(${-d.w / 2} ${-d.h})`); }
      };
      requestAnimationFrame(step);
      TT.Needs.bump('fun', 3);
    }
    // she takes a thing into her hand (and puts down whatever she had)
    function give(it) {
      const h = Hs(), old = heldItem();
      if (old && old !== it) putDown(old, me.x - me.face * 70);
      it.held = 1; h.held = it.u; save(); render();
      Sfx.sparkle(); setExpr('happy', 1200);
      setTimeout(() => playHeld(), 350);
    }
    function putDown(it, x) {
      const d = TT.FURN[it.id];
      it.held = 0; it.x = Math.round(Math.max(30, Math.min(WORLD() - 30, x))); it.y = d.mount === 'wall' ? 300 : 600;
      if (Hs().held === it.u) Hs().held = null;
    }
    // what she does with the thing in her hand
    function playHeld() {
      const it = heldItem(); if (!it) return;
      const [how, e1, e2] = PICK[it.id] || ['hug', '✨', '😊'];
      const t0 = performance.now(); me.heldAnim = { cls: 'h-' + how, t0, until: t0 + 1600 };
      animEl(svg.querySelector('#hchar .hin'), 'h-' + how, 1600); lastTouch = t0;
      think(e1, 2000);
      const sp = toScreen(me.x, CHAR_Y - 330);
      setTimeout(() => TT.floaty(stage, e2, sp.x + me.face * 30, sp.y, 'up'), 500);
      if (how === 'bounce') { [0, .5, 1].forEach(t => Sfx.tone(300, .12, 'sine', .1, t, 1.6)); setExpr('giggle', 1500); }
      else if (how === 'nom') { [0, .35, .7].forEach(t => Sfx.tone(240, .07, 'square', .05, t, 1.2)); setExpr('happy', 1500); TT.Needs.bump('food', 2); }
      else if (how === 'read') { Sfx.tone(1200, .08, 'triangle', .04); Sfx.tone(1000, .08, 'triangle', .04, .5); setExpr('happy', 1600); }
      else if (how === 'cuddle') { (SND[{ cat: 'meow', puppy: 'woof', bunny: 'squeak' }[it.id]] || SND.soft)(); setExpr('love', 1600); }
      else if (how === 'shake') { for (let i = 0; i < 4; i++) Sfx.tone(500 + i * 90, .06, 'square', .04, i * .12); setTimeout(() => { Sfx.sparkle(); TT.floaty(stage, '🎊', sp.x, sp.y - 30, 'up'); }, 700); setExpr('surprised', 700); setTimeout(() => setExpr('happy', 1000), 750); }
      else if (how === 'sniff') { SND.soft(); setExpr('love', 1400); }
      else if (how === 'look') { SND.splash(); setExpr('surprised', 900); }
      else { SND.soft(); setExpr('love', 1600); }
      TT.Needs.bump('fun', 2);
    }
    // is the finger over her?
    function overMe(cx, cy) {
      const g = svg.querySelector('#hchar .walkbob'); if (!g) return false;
      const r = g.getBoundingClientRect(); return cx > r.left - 20 && cx < r.right + 20 && cy > r.top - 10 && cy < r.bottom + 10;
    }
    function startCarry(a) {
      const it = a.pick; const el = furnEl(it); if (!el) return;
      a.mode = 'carry'; a.it = it; a.el = el; a.moved = true;
      svg.appendChild(el); el.classList.add('carrying'); // above everything while it's held
      const d = TT.FURN[it.id]; a.ox = 0; a.oy = -d.h * it.s / 2;
      Sfx.pop(); think('🤲', 1200); me.face = it.x >= me.x ? 1 : -1; placeMe();
      moveCarry();
    }
    function moveCarry() {
      if (!act || act.mode !== 'carry') return;
      const p = toWorld(act.cx, act.cy), it = act.it, d = TT.FURN[it.id];
      it.x = Math.round(Math.max(20, Math.min(WORLD() - 20, p.x))); it.y = Math.round(p.y + d.h * it.s / 2);
      act.el.setAttribute('transform', `translate(${it.x} ${it.y}) scale(${(it.s * (it.f ? -1 : 1) * 1.08).toFixed(2)} ${(it.s * 1.08).toFixed(2)}) translate(${-d.w / 2} ${-d.h})`);
      const near = overMe(act.cx, act.cy), hc = svg.querySelector('#hchar');
      if (hc) hc.classList.toggle('reach', near);
    }
    function endCarry(a, ok) {
      const it = a.it, hc = svg.querySelector('#hchar'); if (hc) hc.classList.remove('reach');
      a.el.classList.remove('carrying');
      if (ok && overMe(a.cx, a.cy)) { give(it); return; }
      const d = TT.FURN[it.id];
      if (d.mount !== 'wall' && d.mount !== 'ceiling') it.y = Math.max(470, Math.min(HH + 20, it.y));
      Sfx.tap(); save(); render();
      const el = furnEl(it); if (el) animEl(el.querySelector('.fa'), 'p-squash', 500);
    }
    // a hand shows what to do: drag a toy to her, or swipe to the room where her wish is
    const swipeSpot = stage.querySelector('.swipe-spot');
    function swipeHint(dir) {
      const r = stage.getBoundingClientRect();
      const a = { x: r.width * (dir > 0 ? .72 : .28), y: r.height * .55 }, b = { x: r.width * (dir > 0 ? .28 : .72), y: r.height * .55 };
      swipeSpot.style.left = a.x + 'px'; swipeSpot.style.top = a.y + 'px';
      return { el: swipeSpot, to: { x: r.left + b.x, y: r.top + b.y } };
    }

    /* ---------- life ---------- */
    function idle(t) {
      if (me.walking || me.pending || panning || act || t - lastTouch < 5000 || t < idleAt) return;
      idleAt = t + 4500 + Math.random() * 4000;
      const want = showWant();
      const r = Math.random();
      if (heldItem() && r < .35) { playHeld(); return; }
      if (want && r < .45) { think(TT.Needs.ICONS[want], 3500); setExpr('surprised', 900); return; }
      if (r < .7) { // wander around this room
        const ri = Math.floor(me.x / RW), m = Math.min(220, cam.vw * .22);
        me.target = freeSpot(Math.max(cam.x + m, Math.min(cam.x + cam.vw - m, ri * RW + 120 + Math.random() * (RW - 240)))); // she wanders where the child can see her, never in front of things
      } else if (r < .85) { setExpr('happy', 1500); think(['🎵', '💖', '🌈', '😊', '✨'][Math.floor(Math.random() * 5)], 2200); bounce('wiggle'); }
      else { bounce('jump'); setExpr('wink', 800); }
    }
    function tick(t) {
      const dt = Math.min(50, t - (lastT || t)); lastT = t;
      const W = WORLD();
      if (holdDir) me.target = Math.max(60, Math.min(W - 60, me.x + holdDir * 200));
      // finger held still after a swipe: keep looking that way (speeds up the longer it's held)
      if (panning && act && act.dir && t - act.still > 160) {
        const sp = cam.vw * 0.0008 * Math.min(1, (t - act.still - 160) / 400) * dt, x = cam.x;
        cam.x += act.dir * sp; clampCam(); act.camx0 += cam.x - x; me.target = cam.x + cam.vw / 2; vel = 0;
      }
      if (!panning && Math.abs(vel) > 0.02) { cam.x += vel * dt; vel *= Math.pow(0.9, dt / 16); clampCam(); me.target = cam.x + cam.vw / 2; me.pending = null; }
      else if (!panning) {
        // the camera stays where the child left it; it only slides along when she walks close to the edge of the view
        // (only when she is heading somewhere outside the view: if she is walking into the view, it waits for her)
        vel = 0; const m = Math.min(220, cam.vw * .22), lo = me.x - m, hi = me.x + m - cam.vw;
        const out = me.target < cam.x + m || me.target > cam.x + cam.vw - m;
        const want = !out ? cam.x : cam.x > lo ? lo : cam.x < hi ? hi : cam.x;
        if (want !== cam.x) { cam.x += (want - cam.x) * Math.min(1, dt * 0.006); clampCam(); }
      }
      me.target = Math.max(60, Math.min(W - 60, me.target));
      const dx = me.target - me.x;
      if (Math.abs(dx) > 3) { me.x += Math.sign(dx) * Math.min(Math.abs(dx), 0.3 * (1 + Math.min(1.2, Math.abs(dx) / 600)) * dt); me.face = Math.sign(dx); me.walking = true; }
      else if (me.walking) { me.walking = false; me.stopT = t; Hs().x = Math.round(me.x); save(); if (me.pending) arrive(me.pending); }
      else if (me.pending) arrive(me.pending);
      // she never stays standing in front of something usable: a moment after stopping she steps to the side
      else if (!panning && !act && t - (me.stopT || 0) > 2400) { const f = freeSpot(me.x); if (Math.abs(f - me.x) > 4) me.target = f; me.stopT = t; }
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
      } else if (!decorating() && e.target.closest('#hchar .held')) {
        // the thing in her hand: tap = she plays with it, drag = take it from her
        act = { mode: 'hand', x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, moved: false };
      } else {
        act = { mode: e.target.closest('#hchar') ? 'me' : 'pan', fx: it && it.fx ? it : null, item: it && !it.fx ? it : null, x0: e.clientX, y0: e.clientY, camx0: cam.x, moved: false, lx: e.clientX, lt: performance.now(), p, cx: e.clientX, cy: e.clientY };
        vel = 0;
        // small things: hold still for a moment and it lifts up to be carried (a quick swipe still looks around)
        if (it && !it.fx && PICK[it.id] && !decorating()) { const a = act; a.pick = it; a.holdT = setTimeout(() => { if (act === a && !a.moved) startCarry(a); }, 240); }
      }
    });
    svg.addEventListener('pointermove', e => {
      if (!act) return;
      if (act.mode === 'carry') { act.cx = e.clientX; act.cy = e.clientY - TT.lift(e); moveCarry(); return; }
      if (act.mode === 'hand') {
        if (Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 8) {
          const it = heldItem(); act.cx = e.clientX; act.cy = e.clientY - TT.lift(e);
          if (it) { putDown(it, me.x + me.face * 40); save(); render(); act.pick = it; startCarry(act); } else act = null;
        }
        return;
      }
      if (act.holdT && !act.moved && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 8) { clearTimeout(act.holdT); act.holdT = 0; }
      if (!act.moved && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 8) { act.moved = true; if (act.mode === 'item') { trash.classList.add('show'); act.el.classList.add('dragging'); Sfx.pop(); } }
      if (!act.moved) return;
      const k = cam.vw / svg.getBoundingClientRect().width;
      if (act.mode === 'item') { act.cx = e.clientX; act.cy = e.clientY - TT.lift(e); moveItem(); }
      else if (act.mode === 'me' && act.p.y > CHAR_Y - 600 * K * .75 && act.p.y < CHAR_Y - 600 * K * .45) {
        // rubbing her tummy tickles
        if (!act.tickled) { act.tickled = true; react('tickle'); }
      } else {
        panning = true; me.pending = null;
        cam.x = act.camx0 - (e.clientX - act.x0) * k * PAN; clampCam(); // a swipe covers 1.75x the finger's distance
        const now = performance.now(); const dt = Math.max(1, now - act.lt);
        if (Math.abs(e.clientX - act.lx) > 1.5) { act.dir = e.clientX < act.lx ? 1 : -1; act.still = now; }
        vel = Math.max(-2.8, Math.min(2.8, 0.7 * (-(e.clientX - act.lx) * k * PAN / dt) + 0.3 * vel)); act.lx = e.clientX; act.lt = now;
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
      clearTimeout(a.holdT);
      if (a.mode === 'carry') { endCarry(a, e.type === 'pointerup'); return; }
      if (a.mode === 'hand') { if (e.type === 'pointerup') playHeld(); return; }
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
      else if (a.item) goUse(a.item, !!PICK[a.item.id]);
      else { me.target = freeSpot(a.p.x); me.pending = null; Sfx.tap(); }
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
      enterHouse(id) { if (!TT.HOUSES[id]) return; S().houseId = id; const door = (ensureFixtures(Hs()), Hs().items.find(i => i.fx === 'door')); if (door) Hs().x = door.x; save(); }, // she comes in at the front door (and steps to its side)
    };
    SCENES.house = {
      drawer,
      // when the child is idle: point at the spot she wants (or the arrow that walks there), else any spot
      idleHint() {
        if (me.pending || !sec.classList.contains('drawer-closed')) return null;
        const G = TT.Guide, want = TT.Needs.want(), fx = want ? NEED_FX[want] : null;
        const vis = [...svg.querySelectorAll('.fx-badge')].filter(b => G.usable(b));
        let el = fx ? vis.find(b => b.dataset.fx === fx) : null;
        if (!el && fx) { const it = Hs().items.find(i => i.fx === fx); if (it) return swipeHint(it.x > me.x ? 1 : -1); }
        if (!el && !heldItem() && Math.random() < .5) {
          const toys = Hs().items.filter(i => PICK[i.id] && !i.held).map(furnEl).filter(e => e && G.usable(e));
          if (toys.length) { const t = toys[Math.floor(Math.random() * toys.length)]; return { el: t, to: () => { const g = svg.querySelector('#hchar .walkbob'); if (!g) return null; const r = g.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .45 }; } }; }
        }
        if (!el && vis.length) el = vis[Math.floor(Math.random() * vis.length)];
        if (!el && Math.random() < .5) return swipeHint(Math.random() < .5 ? 1 : -1);
        return el ? { el } : null;
      },
      enter(from) {
        TT.Needs.decay();
        me.x = me.target = freeSpot(Hs().x); me.pending = null; me.expr = null; measure();
        const door = from === 'town' && Hs().items.find(i => i.fx === 'door');
        cam.x = (door && Math.abs(door.x - me.x) < cam.vw * .6 ? (door.x + me.x) / 2 : me.x) - cam.vw / 2; clampCam(); // coming in from the street: the door and her both in view lastT = 0; lastTouch = performance.now(); idleAt = 0;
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
