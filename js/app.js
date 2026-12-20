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
      buddy: { name: 'Bella', needs: { food: 70, clean: 80, energy: 85, fun: 60 }, t: 0, bg: 0, voice: 'squeaky', met: 0 },
      games: { bubbles: 0, memory: 0, stars: 0, copy: 0 },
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
  function shell(id, title, extraBtns = '') {
    const sec = document.createElement('section');
    sec.className = 'scene play ' + id; sec.id = 's-' + id;
    sec.innerHTML = `<header class="topbar"><button class="btn-round home-btn" aria-label="Home">🏠</button><h2 class="title">${title}</h2><div class="spacer"></div>${extraBtns}<button class="btn-round snd" aria-label="Sound"></button></header>
      <div class="stage"></div>
      <div class="drawer"><div class="tabs"></div><div class="carousel"></div><div class="hint">👆 Swipe to look &middot; hold &amp; drag onto me!</div></div>`;
    $('#app').appendChild(sec);
    sec.querySelector('.home-btn').addEventListener('click', () => { Sfx.tap(); go('home'); });
    return sec;
  }
  function updateSoundBtns() { document.querySelectorAll('.snd').forEach(b => b.textContent = TT.state.sound ? '🔊' : '🔇'); }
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
    current = name;
    const sc = SCENES[name];
    if (sc.enter) sc.enter();
    renderAll();
  }
  TT.go = go;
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
    rb.addEventListener('pointerdown', () => { rb.classList.add('holding'); rt = setTimeout(() => { cancel(); TT.state = defaults(); TT.state.sound = Sfx.on; try { localStorage.removeItem(SAVE_KEY); } catch (e) { } save(); TT.House && TT.House.reset(); renderAll(); TT.toast('✨ Fresh start! ✨'); }, 3000); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => rb.addEventListener(ev, cancel));
    SCENES.home = { render() { svg.innerHTML = TT.renderCharacter(S()); } };
  })();

  /* ================= WARDROBE ================= */
  (function () {
    const sec = shell('wardrobe', 'Wardrobe', '<button class="btn-round dice" aria-label="Surprise me">🎲</button>');
    const stage = sec.querySelector('.stage');
    stage.dataset.drop = 'char';
    stage.innerHTML = `<div class="mirror"></div><div class="podium"></div>` + charSvg('-10 -14 320 600');
    const cats = [['top', '👚', 'Tops'], ['bottom', '👖', 'Bottoms'], ['dress', '👗', 'Dresses'], ['jacket', '🧥', 'Jackets'], ['shoes', '👟', 'Shoes'], ['socks', '🧦', 'Socks'], ['hat', '👒', 'Hats'], ['neck', '📿', 'Necklaces'], ['hand', '👜', 'Holding'], ['eyewear', '🕶️', 'Glasses'], ['back', '🧚', 'Wings']];
    const wear = (slot, id) => {
      const o = S().outfit; o[slot] = id;
      if (id && slot === 'dress') { o.top = null; o.bottom = null; }
      if (id && (slot === 'top' || slot === 'bottom')) o.dress = null;
    };
    const tabs = cats.map(([cat, icon, label]) => ({
      icon, label, zone: ['char'],
      items: () => [none(() => !S().outfit[cat], () => wear(cat, null))].concat(TT.CATALOG[cat].map(id => ({
        thumb: () => TT.thumb(TT.drawItemFlat(TT.ITEMS[id])),
        on: () => S().outfit[cat] === id,
        apply: () => wear(cat, id),
      }))),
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
    const sec = shell('hair', 'Hair Salon', '<button class="btn-round dice" aria-label="Surprise me">🎲</button>');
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
    const sec = shell('nails', 'Nail Salon');
    sec.querySelector('.hint').innerHTML = '👆 Swipe to look &middot; hold &amp; drag onto a nail!';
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
      drawer, enter() { drawer.show(drawer.cur); TT.toast('Drop on one nail, or on the hand for all!'); },
      render() { sec.querySelector('.hand-svg').innerHTML = TT.renderHand(S(), 'hn'); drawMini(sec); }
    };
  })();

  /* ================= MAKEUP TABLE ================= */
  (function () {
    const sec = shell('makeup', 'Makeup Table');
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
    const sec = shell('phone', 'Phone Case Studio');
    sec.querySelector('.hint').innerHTML = '👆 Swipe to look &middot; hold &amp; drag onto your case!';
    const stage = sec.querySelector('.stage');
    stage.innerHTML = `<div class="desk"></div><svg class="case-svg char-svg" viewBox="-30 -10 360 590" data-drop="case"></svg>` + miniMe() + `<div class="paint-tip">🖌️ Draw on your case!</div>`;
    const svg = stage.querySelector('.case-svg');
    const Ph = () => S().phone;
    let paintMode = false, brush = { c: '#ff4fa3', w: 12 };
    const toSvg = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
    const onCase = p => p.x > 44 && p.x < 256 && p.y > 24 && p.y < 536;
    const caseThumb = (c1, c2, pat) => `<g transform="translate(18 4) scale(.16)"><path d="${TT.CASE_PATH}" fill="${TT.paint(c1, c2, pat, 40)}" stroke="#e7d7f2" stroke-width="10"/><rect x="58" y="38" width="96" height="108" rx="28" fill="#2b2a3a"/></g>`;
    const sizeDot = w => `<circle cx="50" cy="50" r="${w * 1.4}" fill="${TT.brushStroke(brush.c)}" stroke="#d8cde3" stroke-width="2"/>`;
    const btnThumb = e => `<text x="50" y="66" font-size="48" text-anchor="middle">${e}</text>`;
    const tabs = [
      { icon: '🎨', label: 'Colour', zone: ['case'], onShow: () => setPaint(false), items: () => TT.CASE_COLORS.map(c => ({ thumb: () => TT.thumb(caseThumb(c, '#fff', 'solid'), '0 0 100 100'), on: () => Ph().pat === 'solid' && Ph().c1 === c, apply: () => { Object.assign(Ph(), { c1: c, c2: '#ffffff', pat: 'solid' }); } })) },
      { icon: '🌈', label: 'Patterns', zone: ['case'], onShow: () => setPaint(false), items: () => TT.CASE_PATTERNS.map(([p, a, b]) => ({ thumb: () => TT.thumb(caseThumb(a, b, p), '0 0 100 100'), on: () => Ph().pat === p && Ph().c1 === a && Ph().c2 === b, apply: () => { Object.assign(Ph(), { c1: a, c2: b, pat: p }); } })) },
      {
        icon: '⭐', label: 'Stickers', zone: ['case'], onShow: () => setPaint(false), items: () => TT.STICKER_KEYS.map(k => ({
          thumb: () => TT.thumb(`<g>${TT.STICKERS[k]}</g>`),
          apply: d => {
            const ph = Ph(); let p = d ? toSvg(d.x, d.y - 25) : { x: 80 + Math.random() * 140, y: 180 + Math.random() * 320 };
            if (!onCase(p)) return false;
            ph.stickers.push({ u: ph.uid++, k, x: Math.round(p.x), y: Math.round(p.y), s: 1, r: Math.round(Math.random() * 30 - 15) });
            if (ph.stickers.length > 60) ph.stickers.shift();
          }
        }))
      },
      {
        icon: '🖌️', label: 'Paint', zone: ['case'], onShow: () => setPaint(true), items: () => [
          ...[5, 12, 24].map(w => ({ thumb: () => TT.thumb(sizeDot(w), '0 0 100 100'), on: () => brush.w === w, apply: () => { brush.w = w; }, quiet: true, rebuild: false })),
          ...TT.BRUSHES.map(c => ({
            thumb: () => TT.thumb(`<path d="M20,80 Q30,40 50,50 Q70,60 80,20" fill="none" stroke="${TT.brushStroke(c)}" stroke-width="16" stroke-linecap="round"/>`, '0 0 100 100'), on: () => brush.c === c,
            apply: d => { brush.c = c; if (d) { const p = toSvg(d.x, d.y - 25); if (onCase(p)) { Ph().strokes.push({ c, w: 34, p: `${Math.round(p.x)},${Math.round(p.y)}` }); return; } } return; },
            quiet: false, rebuild: true
          })),
          { thumb: () => TT.thumb(btnThumb('↩️'), '0 0 100 100'), apply: () => { if (!Ph().strokes.length) return false; Ph().strokes.pop(); }, quiet: true },
          { thumb: () => TT.thumb(btnThumb('🧽'), '0 0 100 100'), apply: () => { Ph().strokes = []; } },
        ]
      },
      { icon: '💖', label: 'Charms', zone: ['case'], onShow: () => setPaint(false), items: () => [none(() => !Ph().charm, () => { Ph().charm = null; })].concat(TT.CHARM_KEYS.map(k => ({ thumb: () => TT.thumb(`<g>${TT.CHARMS[k]}</g>`), on: () => Ph().charm === k, apply: () => { Ph().charm = k; } }))) },
    ];
    const drawer = new TT.Drawer(sec, tabs, changed);
    function setPaint(on) { paintMode = on; stage.classList.toggle('painting', on); }

    // painting + moving stickers on the case
    let act = null;
    svg.addEventListener('pointerdown', e => {
      Sfx.init(); TT.Toolbar.hide();
      const p = toSvg(e.clientX, e.clientY);
      const stEl = e.target.closest('.pst');
      try { svg.setPointerCapture(e.pointerId); } catch (_) { }
      if (stEl) {
        const k = Ph().stickers.find(s => s.u === +stEl.dataset.st);
        act = { mode: 'sticker', k, el: stEl, ox: p.x - k.x, oy: p.y - k.y, x0: e.clientX, y0: e.clientY, moved: false };
        Sfx.pop();
      } else if (paintMode && onCase(p)) {
        act = { mode: 'paint', st: { c: brush.c, w: brush.w, p: `${Math.round(p.x)},${Math.round(p.y)}` }, last: p };
        Ph().strokes.push(act.st);
        if (Ph().strokes.length > 400) Ph().strokes.shift();
        act.path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        act.path.setAttribute('fill', 'none'); act.path.setAttribute('stroke', TT.brushStroke(brush.c)); act.path.setAttribute('stroke-width', brush.w);
        act.path.setAttribute('stroke-linecap', 'round'); act.path.setAttribute('stroke-linejoin', 'round'); act.path.setAttribute('clip-path', 'url(#caseclip)');
        act.path.setAttribute('d', `M${Math.round(p.x)},${Math.round(p.y)} l.1,0`);
        svg.appendChild(act.path);
      } else if (!paintMode && onCase(p)) {
        TT.toast('Pick 🖌️ Paint to draw, or drag stickers on!');
      }
    });
    svg.addEventListener('pointermove', e => {
      if (!act) return;
      const p = toSvg(e.clientX, e.clientY);
      if (act.mode === 'paint') {
        if (Math.hypot(p.x - act.last.x, p.y - act.last.y) < 3) return;
        act.last = p; const pts = act.st.p.split(' ');
        if (pts.length > 500) return;
        act.st.p += ` ${Math.round(p.x)},${Math.round(p.y)}`;
        act.path.setAttribute('d', 'M' + act.st.p.split(' ').join(' L'));
      } else if (act.mode === 'sticker') {
        if (Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 6) act.moved = true;
        act.k.x = Math.round(p.x - act.ox); act.k.y = Math.round(p.y - act.oy);
        act.el.setAttribute('transform', `translate(${act.k.x} ${act.k.y}) rotate(${act.k.r}) scale(${act.k.s})`);
        stage.classList.toggle('off-case', !onCase(act.k));
      }
    });
    const up = e => {
      if (!act) return;
      const a = act; act = null;
      stage.classList.remove('off-case');
      if (a.mode === 'paint') { changed(); }
      else if (a.mode === 'sticker') {
        const ph = Ph();
        if (!onCase(a.k)) { ph.stickers = ph.stickers.filter(s => s !== a.k); Sfx.poof(); TT.poof(e.clientX, e.clientY); changed(); }
        else if (!a.moved) {
          const k = a.k, r = a.el.getBoundingClientRect();
          TT.Toolbar.show(r.left + r.width / 2, r.top, [
            ['➕', () => { k.s = Math.min(2.6, +(k.s + .25).toFixed(2)); changed(); }, 'Bigger'],
            ['➖', () => { k.s = Math.max(.4, +(k.s - .25).toFixed(2)); changed(); }, 'Smaller'],
            ['🔄', () => { k.r = (k.r + 30) % 360; changed(); }, 'Spin'],
            ['⬆️', () => { ph.stickers = ph.stickers.filter(s => s !== k).concat([k]); changed(); }, 'To front'],
            ['🗑️', () => { ph.stickers = ph.stickers.filter(s => s !== k); TT.Toolbar.hide(); Sfx.poof(); changed(); }, 'Remove'],
          ]);
        } else changed();
      }
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    SCENES.phone = { drawer, enter() { drawer.show(drawer.cur); }, leave() { setPaint(false); }, render() { svg.innerHTML = TT.renderCase(Ph()); drawMini(sec); } };
  })();

  /* ================= HOUSE (four houses) ================= */
  (function () {
    const sec = shell('house', 'My House', '<button class="btn-round houses-btn" aria-label="Choose a house">🏘️</button><button class="btn-round deco-btn" aria-label="Show or hide the furniture drawer">🪄</button>');
    const stage = sec.querySelector('.stage');
    stage.innerHTML = `<svg class="house-svg" data-drop="house" preserveAspectRatio="xMidYMid slice"></svg>
      <button class="walk-btn left" aria-label="Walk left">◀</button><button class="walk-btn right" aria-label="Walk right">▶</button>
      <div class="trash" aria-label="Bin">🗑️</div><div class="room-name"></div>
      <div class="house-picker"><div class="hp-box"><h3>Which house?</h3><div class="hp-grid"></div></div></div>`;
    sec.querySelector('.hint').innerHTML = '👆 Swipe to look &middot; hold &amp; drag into a room!';
    const svg = stage.querySelector('.house-svg');
    const trash = stage.querySelector('.trash');
    const picker = stage.querySelector('.house-picker');
    const HH = 640, RW = TT.ROOM_W;
    const Hs = () => S().houses[S().houseId];
    const Hdef = () => TT.HOUSES[S().houseId];
    const NR = () => Hs().rooms.length, WORLD = () => RW * NR();
    const cam = { x: 0, vw: 800 };
    const me = { x: Hs().x, target: Hs().x, face: 1, walking: false };
    let panning = false, vel = 0, holdDir = 0, raf = 0, lastT = 0;

    const toWorld = (x, y) => { const p = svg.createSVGPoint(); p.x = x; p.y = y; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; };
    const clampCam = () => { cam.x = Math.max(-30, Math.min(WORLD() - cam.vw + 30, cam.x)); if (cam.vw > WORLD()) cam.x = (WORLD() - cam.vw) / 2; };
    const setView = () => svg.setAttribute('viewBox', `${cam.x.toFixed(1)} 0 ${cam.vw.toFixed(1)} ${HH}`);
    function measure() { const r = svg.getBoundingClientRect(); if (r.height > 0) cam.vw = HH * r.width / r.height; clampCam(); setView(); }

    function furnMarkup(it) {
      const d = TT.FURN[it.id]; const fx = it.f ? -1 : 1;
      return `<g class="furn" data-u="${it.u}" transform="translate(${it.x} ${it.y}) scale(${(it.s * fx).toFixed(2)} ${it.s.toFixed(2)}) translate(${-d.w / 2} ${-d.h})">${TT.drawFurn(it.id, it.w)}<rect x="-6" y="-6" width="${d.w + 12}" height="${d.h + 12}" fill="transparent"/></g>`;
    }
    function charMarkup() { return `<g id="hchar"><g class="hflip"><g class="walkbob"><g transform="translate(-150 -556)">${TT.renderCharacter(S())}</g></g></g></g>`; }
    const CHAR_Y = 612;

    function render() {
      const h = Hs(), [pil, pilD] = Hdef().trim, n = NR();
      let s = '';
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
      s += rugs.map(furnMarkup).join('');
      let placed = false;
      rest.forEach(i => { if (!placed && i.y > CHAR_Y) { s += charMarkup(); placed = true; } s += furnMarkup(i); });
      if (!placed) s += charMarkup();
      svg.innerHTML = s;
      placeMe();
      sec.querySelector('.title').textContent = Hdef().name;
    }
    function placeMe() {
      const g = svg.querySelector('#hchar'); if (!g) return;
      g.setAttribute('transform', `translate(${me.x.toFixed(1)} ${CHAR_Y})`);
      g.firstElementChild.setAttribute('transform', `scale(${(0.6 * me.face).toFixed(2)} .6)`);
      g.classList.toggle('walking', me.walking);
    }
    function roomName() {
      const i = Math.max(0, Math.min(NR() - 1, Math.floor((cam.x + cam.vw / 2) / RW)));
      const el = stage.querySelector('.room-name'); const r = Hdef().rooms[i] || { icon: '🏠', name: 'Room' };
      const t = `${r.icon} ${r.name}`; if (el.textContent !== t) el.textContent = t;
    }

    function tick(t) {
      const dt = Math.min(50, t - (lastT || t)); lastT = t;
      const W = WORLD();
      if (holdDir) me.target = Math.max(60, Math.min(W - 60, me.x + holdDir * 200));
      if (!panning && Math.abs(vel) > 0.02) { cam.x += vel * dt; vel *= Math.pow(0.9, dt / 16); clampCam(); me.target = cam.x + cam.vw / 2; }
      else if (!panning) { vel = 0; const want = me.x - cam.vw / 2; cam.x += (want - cam.x) * Math.min(1, dt * 0.004); clampCam(); }
      me.target = Math.max(60, Math.min(W - 60, me.target));
      const dx = me.target - me.x;
      const wasWalking = me.walking;
      if (Math.abs(dx) > 3) { me.x += Math.sign(dx) * Math.min(Math.abs(dx), 0.32 * dt); me.face = Math.sign(dx); me.walking = true; }
      else me.walking = false;
      setView(); placeMe(); roomName();
      if (wasWalking && !me.walking) { Hs().x = Math.round(me.x); save(); }
      raf = requestAnimationFrame(tick);
    }

    // touch: pan the house, walk, move furniture
    let act = null;
    svg.addEventListener('pointerdown', e => {
      Sfx.init(); TT.Toolbar.hide();
      try { svg.setPointerCapture(e.pointerId); } catch (_) { }
      const f = e.target.closest('.furn');
      const p = toWorld(e.clientX, e.clientY);
      if (f) {
        const it = Hs().items.find(i => i.u === +f.dataset.u);
        act = { mode: 'item', it, el: f, ox: p.x - it.x, oy: p.y - it.y, x0: e.clientX, y0: e.clientY, moved: false, cx: e.clientX, cy: e.clientY };
      } else {
        act = { mode: e.target.closest('#hchar') ? 'me' : 'pan', x0: e.clientX, y0: e.clientY, camx0: cam.x, moved: false, lx: e.clientX, lt: performance.now() };
        vel = 0;
      }
    });
    svg.addEventListener('pointermove', e => {
      if (!act) return;
      if (!act.moved && Math.hypot(e.clientX - act.x0, e.clientY - act.y0) > 7) { act.moved = true; if (act.mode === 'item') { trash.classList.add('show'); act.el.classList.add('dragging'); Sfx.pop(); } }
      if (!act.moved) return;
      const k = cam.vw / svg.getBoundingClientRect().width;
      if (act.mode === 'item') { act.cx = e.clientX; act.cy = e.clientY; moveItem(); }
      else {
        panning = true;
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
    // gently scroll while dragging furniture near the sides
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
      } else if (a.mode === 'me' && !a.moved) {
        Sfx.sparkle(); const g = svg.querySelector('#hchar .walkbob'); g.classList.remove('jump'); void g.getBoundingClientRect(); g.classList.add('jump');
        const r = g.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + 20, 10);
      } else if (!a.moved && e.type === 'pointerup') {
        me.target = toWorld(e.clientX, e.clientY).x; Sfx.tap();
      }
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

    // walk buttons
    stage.querySelectorAll('.walk-btn').forEach(b => {
      const dir = b.classList.contains('left') ? -1 : 1;
      b.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.init(); holdDir = dir; vel = 0; try { b.setPointerCapture(e.pointerId); } catch (_) { } });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => b.addEventListener(ev, () => { if (holdDir === dir) { holdDir = 0; me.target = me.x; } }));
    });
    sec.querySelector('.deco-btn').addEventListener('click', () => { Sfx.tap(); sec.classList.toggle('drawer-closed'); setTimeout(measure, 280); });

    // choosing a house
    function openPicker() {
      picker.querySelector('.hp-grid').innerHTML = TT.HOUSE_ORDER.map(id => `<button class="hp-card${id === S().houseId ? ' on' : ''}" data-h="${id}">${TT.houseCard(id)}<span>${TT.HOUSES[id].icon} ${TT.HOUSES[id].name}</span></button>`).join('');
      picker.classList.add('show');
    }
    sec.querySelector('.houses-btn').addEventListener('click', () => { Sfx.init(); Sfx.pop(); picker.classList.contains('show') ? picker.classList.remove('show') : openPicker(); });
    picker.addEventListener('click', e => {
      const c = e.target.closest('.hp-card');
      if (!c) { if (e.target === picker) picker.classList.remove('show'); return; }
      Hs().x = Math.round(me.x);
      S().houseId = c.dataset.h; picker.classList.remove('show');
      me.x = me.target = Hs().x; vel = 0; measure(); cam.x = me.x - cam.vw / 2; clampCam();
      Sfx.sparkle(); save(); render(); drawer.refresh(true);
      TT.toast(`${Hdef().icon} Welcome to the ${Hdef().name}!`);
    });

    // drawer: furniture, walls, floors
    const roomAtCam = () => Math.max(0, Math.min(NR() - 1, Math.floor((cam.x + cam.vw / 2) / RW)));
    const furnTab = (cat, icon, label) => ({
      icon, label, zone: ['house'], items: () => {
        const out = [];
        (TT.FURN_CATS.find(c => c[0] === cat) || [0, []])[1].forEach(id => TT.FURN[id].ways.forEach((w, wi) => out.push({
          thumb: () => TT.thumb(TT.drawFurn(id, wi)),
          apply: d => {
            const df = TT.FURN[id]; let x, y;
            if (d) { const p = toWorld(d.x, d.y - 25); x = p.x; y = p.y + df.h / 2; }
            else { x = cam.x + cam.vw / 2 + (Math.random() * 160 - 80); y = { floor: 592, wall: 300, ceiling: df.h, rug: 612 }[df.mount]; }
            const h = Hs(); h.items.push({ u: h.uid++, id, x: Math.round(Math.max(20, Math.min(WORLD() - 20, x))), y: Math.round(Math.max(40, Math.min(HH + 30, y))), w: wi, s: 1, f: 0, on: 1 });
            if (h.items.length > 260) h.items.shift();
          }
        })));
        return out;
      }
    });
    const tabs = [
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
    ];
    const drawer = new TT.Drawer(sec, tabs, () => { save(); render(); drawer.refresh(); });
    const ro = new ResizeObserver(() => measure()); ro.observe(stage);
    TT.House = { reset() { me.x = me.target = Hs().x; } };
    SCENES.house = {
      drawer,
      enter() { drawer.show(drawer.cur); me.x = me.target = Hs().x; measure(); cam.x = me.x - cam.vw / 2; clampCam(); lastT = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); },
      leave() { cancelAnimationFrame(raf); picker.classList.remove('show'); Hs().x = Math.round(me.x); save(); },
      render() { measure(); render(); },
    };
  })();

  TT.App = { shell, SCENES, renderAll, save, charSvg, miniMe, drawMini, go, S };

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
