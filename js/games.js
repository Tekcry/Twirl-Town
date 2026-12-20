/* Twirl Town - mini-games: Bubble Pop, Memory Match, Star Catcher, Copy Me. No losing, just fun. */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx, A = TT.App, S = A.S;
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const sec = A.shell('games', 'Games', '');
  sec.querySelector('.drawer').remove();
  const stage = sec.querySelector('.stage');
  stage.innerHTML = `<div class="g-pickr"></div><div class="g-play"></div>
    <div class="g-buddy"><svg viewBox="40 60 220 300"></svg><div class="g-say"></div></div>`;
  const pickr = stage.querySelector('.g-pickr'), play = stage.querySelector('.g-play');
  const buddySvg = stage.querySelector('.g-buddy svg'), sayEl = stage.querySelector('.g-say');
  const G = () => S().games;
  const name = () => S().buddy.name;

  const GAMES = [
    { id: 'bubbles', icon: '🫧', name: 'Bubble Pop', col: 'b7', tip: 'Pop the bubbles!', best: v => v ? `Best: ${v} ⭐` : 'Tap to play!' },
    { id: 'memory', icon: '🃏', name: 'Memory Match', col: 'b2', tip: 'Find the pairs!', best: v => v ? `Best: ${v} tries` : 'Tap to play!' },
    { id: 'stars', icon: '🌟', name: 'Star Catcher', col: 'b6', tip: 'Catch the stars!', best: v => v ? `Best: ${v} ⭐` : 'Tap to play!' },
    { id: 'copy', icon: '🎹', name: 'Copy Me', col: 'b3', tip: 'Copy the music!', best: v => v ? `Best: ${v} in a row` : 'Tap to play!' },
  ];
  function showPicker() {
    stop(); play.innerHTML = ''; play.classList.remove('show'); pickr.classList.add('show');
    pickr.innerHTML = GAMES.map(g => `<button class="g-card hbtn ${g.col}" data-g="${g.id}"><span>${g.icon}</span>${g.name}<small>${g.best(G()[g.id])}</small></button>`).join('');
    face('happy');
  }
  pickr.addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (b) { Sfx.init(); Sfx.pop(); start(b.dataset.g); } });

  /* ---------- the friend cheers you on ---------- */
  let sayT = 0;
  function face(expr) { buddySvg.innerHTML = TT.renderCharacter(S(), { expr }); }
  function cheer(text, expr = 'happy', voice = true) {
    sayEl.textContent = text; sayEl.classList.add('show'); face(expr);
    if (voice) TT.Voice.speak(text);
    clearTimeout(sayT); sayT = setTimeout(() => { sayEl.classList.remove('show'); face(null); }, 2200);
  }
  const PRAISE = ['Wow!', 'Amazing!', 'You\'re a star!', 'Super!', 'Yay!', 'Brilliant!', 'Go go go!'];

  /* ---------- shared game frame ---------- */
  let cur = null, raf = 0, timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  function stop() { cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers = []; if (cur && cur.end) cur.end(); cur = null; }
  function frame(g, hud) {
    pickr.classList.remove('show'); play.classList.add('show');
    play.innerHTML = `<div class="g-hud"><button class="btn-round g-back" aria-label="Back to games">⬅️</button><div class="g-title">${g.icon} ${g.name}</div><div class="g-score">${hud}</div></div><div class="g-area"></div>`;
    play.querySelector('.g-back').addEventListener('click', () => { Sfx.tap(); TT.Voice.stop(); showPicker(); });
    return play.querySelector('.g-area');
  }
  const hud = h => { const el = play.querySelector('.g-score'); if (el) el.innerHTML = h; };
  function finish(g, score, line, better) {
    stop();
    const prev = G()[g.id];
    const isBest = better(score, prev);
    if (isBest) { G()[g.id] = score; A.save(); }
    TT.buddyBump && TT.buddyBump('fun', 20);
    const area = play.querySelector('.g-area');
    const ov = document.createElement('div'); ov.className = 'g-end';
    ov.innerHTML = `<div class="g-endbox"><div class="g-big">${isBest ? '🏆' : '🌟'}</div><h3>${line}</h3>${isBest ? '<p>New best!</p>' : ''}<div class="g-btns"><button class="hbtn b7 again">🔁 Again</button><button class="hbtn b2 other">🎮 Games</button></div></div>`;
    area.appendChild(ov);
    ov.querySelector('.again').addEventListener('click', () => { Sfx.pop(); start(g.id); });
    ov.querySelector('.other').addEventListener('click', () => { Sfx.pop(); showPicker(); });
    Sfx.sparkle(); const r = area.getBoundingClientRect();
    for (let i = 0; i < 5; i++) later(() => TT.sparkle(r.left + Math.random() * r.width, r.top + Math.random() * r.height * .6, 12), i * 200);
    cheer(isBest ? 'A new best! You\'re amazing!' : pick(['Great job!', 'Well done!', 'That was fun!']), 'love');
  }
  function countdown(area, then) {
    const c = document.createElement('div'); c.className = 'g-count'; area.appendChild(c);
    [3, 2, 1, 'Go!'].forEach((n, i) => later(() => { c.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); Sfx.tone(i < 3 ? 660 : 990, .12, 'triangle', .08); }, i * 650));
    later(() => { c.remove(); then(); }, 2600);
  }
  function start(id) {
    stop(); const g = GAMES.find(x => x.id === id); cur = { g };
    cheer(g.tip, 'happy');
    ({ bubbles, memory, stars, copy })[id](g);
  }

  /* ---------- Bubble Pop ---------- */
  function bubbles(g) {
    const area = frame(g, '⭐ 0 · ⏱️ 40');
    let score = 0, left = 40, list = [], last = 0, spawn = 0, running = false;
    const W = () => area.clientWidth, H = () => area.clientHeight;
    const ICONS = ['💖', '⭐', '🌸', '🦋', '🍓', '🌈', '🎀', '🐱'];
    function add() {
      const gold = Math.random() < .1;
      const s = (gold ? 64 : 56 + Math.random() * 40) * Math.min(1.3, Math.max(.8, W() / 600));
      const b = document.createElement('button'); b.className = 'gb' + (gold ? ' gold' : ''); b.textContent = gold ? '👑' : pick(ICONS);
      b.style.width = b.style.height = s + 'px'; b.style.fontSize = s * .45 + 'px';
      const o = { el: b, x: Math.random() * (W() - s), y: H() + 10, v: 50 + Math.random() * 60 + (40 - left) * 2.2, w: Math.random() * 6, s, gold };
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); if (!running) return;
        score += gold ? 3 : 1; Sfx.tone(500 + Math.random() * 500, .09, 'sine', .14, 0, 1.9);
        TT.sparkle(e.clientX, e.clientY, gold ? 14 : 6); b.classList.add('popped'); list = list.filter(q => q !== o); setTimeout(() => b.remove(), 180);
        hud(`⭐ ${score} · ⏱️ ${Math.ceil(left)}`);
        if (score % 10 === 0) cheer(pick(PRAISE), 'happy', false);
      });
      area.appendChild(b); list.push(o);
    }
    function loop(t) {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      left -= dt; spawn -= dt;
      if (spawn <= 0) { add(); spawn = Math.max(.32, .8 - (40 - left) * .012); }
      list.forEach(o => { o.y -= o.v * dt; o.w += dt * 2; o.el.style.transform = `translate(${o.x + Math.sin(o.w) * 14}px, ${o.y}px)`; });
      list = list.filter(o => { if (o.y < -o.s - 10) { o.el.remove(); return false; } return true; });
      hud(`⭐ ${score} · ⏱️ ${Math.max(0, Math.ceil(left))}`);
      if (left <= 0) { running = false; return finish(g, score, `You popped ${score} stars' worth!`, (a, b) => a > (b || 0)); }
      raf = requestAnimationFrame(loop);
    }
    countdown(area, () => { running = true; raf = requestAnimationFrame(loop); });
  }

  /* ---------- Memory Match ---------- */
  function memory(g) {
    const area = frame(g, 'Tries: 0');
    const set = ['👗', '👠', '👑', '💄', '💅', '🎀', '👛', '🕶️', '🌸', '🦄'];
    const pairs = 6;
    const icons = set.sort(() => Math.random() - .5).slice(0, pairs);
    const deck = icons.concat(icons).sort(() => Math.random() - .5);
    area.innerHTML = `<div class="mm">${deck.map((ic, i) => `<button class="mm-c" data-i="${i}" aria-label="Card"><span class="back">❔</span><span class="front">${ic}</span></button>`).join('')}</div>`;
    let open = [], tries = 0, found = 0, lock = false;
    area.querySelector('.mm').addEventListener('click', e => {
      const c = e.target.closest('.mm-c'); if (!c || lock || c.classList.contains('up') || c.classList.contains('done')) return;
      c.classList.add('up'); Sfx.tone(600 + open.length * 200, .08, 'triangle', .08); open.push(c);
      if (open.length < 2) return;
      tries++; hud(`Tries: ${tries}`);
      const [a, b] = open; open = [];
      if (deck[a.dataset.i] === deck[b.dataset.i]) {
        found++; later(() => { a.classList.add('done'); b.classList.add('done'); Sfx.sparkle(); const r = b.getBoundingClientRect(); TT.sparkle(r.left + r.width / 2, r.top + r.height / 2, 10); }, 250);
        if (found < pairs) cheer(pick(PRAISE), 'happy', found % 2 === 0);
        else later(() => finish(g, tries, `All pairs found in ${tries} tries!`, (x, y) => !y || x < y), 900);
      } else {
        lock = true; later(() => { a.classList.remove('up'); b.classList.remove('up'); lock = false; Sfx.tone(300, .1, 'triangle', .05); }, 900);
      }
    });
  }

  /* ---------- Star Catcher ---------- */
  function stars(g) {
    const area = frame(g, '⭐ 0 · ⏱️ 40');
    area.innerHTML = `<div class="sc-sky"></div><div class="sc-me"><svg viewBox="-10 -14 320 600">${TT.renderCharacter(S(), { expr: 'happy' })}</svg></div><div class="sc-tip">👆 Slide to move!</div>`;
    const me = area.querySelector('.sc-me');
    let x = .5, tx = .5, score = 0, left = 40, items = [], last = 0, spawn = 0, slow = 0, running = false;
    const W = () => area.clientWidth, H = () => area.clientHeight;
    const KINDS = [['⭐', 1, .55], ['💖', 2, .2], ['💎', 3, .1], ['🌧️', 0, .15]];
    const move = e => { const r = area.getBoundingClientRect(); tx = Math.max(.06, Math.min(.94, (e.clientX - r.left) / r.width)); };
    area.addEventListener('pointerdown', e => { move(e); try { area.setPointerCapture(e.pointerId); } catch (_) { } area.querySelector('.sc-tip') && area.querySelector('.sc-tip').remove(); });
    area.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') move(e); });
    function add() {
      let r = Math.random(), k = KINDS[0]; for (const q of KINDS) { if (r < q[2]) { k = q; break; } r -= q[2]; }
      const el = document.createElement('div'); el.className = 'sc-i'; el.textContent = k[0]; area.appendChild(el);
      items.push({ el, k, x: .05 + Math.random() * .9, y: -40, v: 120 + Math.random() * 80 + (40 - left) * 3 });
    }
    function loop(t) {
      const dt = Math.min(.05, (t - (last || t)) / 1000); last = t;
      left -= dt; spawn -= dt; slow = Math.max(0, slow - dt);
      if (spawn <= 0) { add(); spawn = Math.max(.35, .75 - (40 - left) * .01); }
      x += (tx - x) * Math.min(1, dt * (slow ? 3 : 10));
      const mh = me.offsetHeight, mw = me.offsetWidth;
      me.style.transform = `translateX(${x * W() - mw / 2}px)`;
      me.classList.toggle('flip', tx < x - .01);
      const catchY = H() - mh * .85;
      items = items.filter(it => {
        it.y += it.v * dt; it.el.style.transform = `translate(${it.x * W() - 22}px, ${it.y}px)`;
        if (it.y > catchY && it.y < catchY + 60 && Math.abs(it.x * W() - x * W()) < mw * .55) {
          const r = it.el.getBoundingClientRect(); it.el.remove();
          if (it.k[1]) { score += it.k[1]; Sfx.tone(700 + it.k[1] * 200, .1, 'sine', .12, 0, 1.6); TT.sparkle(r.left + 20, r.top + 20, 6 + it.k[1] * 3); if (score % 15 < it.k[1]) cheer(pick(PRAISE), 'happy', false); }
          else { slow = 1.2; Sfx.tone(200, .2, 'triangle', .07, 0, .6); cheer('Oops, rain! Brrr!', 'surprised', false); }
          return false;
        }
        if (it.y > H() + 40) { it.el.remove(); return false; }
        return true;
      });
      hud(`⭐ ${score} · ⏱️ ${Math.max(0, Math.ceil(left))}`);
      if (left <= 0) { running = false; return finish(g, score, `You caught ${score} stars!`, (a, b) => a > (b || 0)); }
      raf = requestAnimationFrame(loop);
    }
    countdown(area, () => { running = true; raf = requestAnimationFrame(loop); });
  }

  /* ---------- Copy Me (watch, listen, copy) ---------- */
  function copy(g) {
    const area = frame(g, 'Round 1');
    const PADS = [['💖', '#ff6fb5', 523], ['⭐', '#ffcf4a', 659], ['🦋', '#7cc8ff', 784], ['🍀', '#7de3a8', 1047]];
    area.innerHTML = `<div class="cm-msg">Watch and listen...</div><div class="cm">${PADS.map((p, i) => `<button class="cm-p" data-p="${i}" style="--c:${p[1]}">${p[0]}</button>`).join('')}</div>`;
    const pads = [...area.querySelectorAll('.cm-p')], msg = area.querySelector('.cm-msg');
    let seq = [], pos = 0, input = false;
    const flash = i => { const p = pads[i]; p.classList.add('lit'); Sfx.tone(PADS[i][2], .32, 'triangle', .14); later(() => p.classList.remove('lit'), 330); };
    function round() {
      seq.push(Math.floor(Math.random() * 4)); pos = 0; input = false;
      hud(`Round ${seq.length}`); msg.textContent = '👀 Watch and listen...';
      const gap = Math.max(380, 700 - seq.length * 25);
      seq.forEach((s, i) => later(() => flash(s), 700 + i * gap));
      later(() => { input = true; msg.textContent = '👆 Your turn!'; }, 700 + seq.length * gap);
    }
    area.querySelector('.cm').addEventListener('pointerdown', e => {
      const p = e.target.closest('.cm-p'); if (!p || !input) return;
      const i = +p.dataset.p; flash(i);
      if (i !== seq[pos]) { input = false; const n = seq.length - 1; later(() => finish(g, n, n ? `You remembered ${n} in a row!` : 'Good try! Have another go!', (a, b) => a > (b || 0)), 500); return; }
      pos++;
      if (pos === seq.length) { input = false; msg.textContent = pick(['🎉 Yes!', '✨ Perfect!', '🌟 Great!']); if (seq.length % 3 === 0) cheer(pick(PRAISE), 'happy', false); later(round, 900); }
    });
    later(round, 600);
  }

  A.SCENES.games = {
    enter() { showPicker(); later(() => cheer(`Pick a game, let's play!`, 'happy'), 300); },
    leave() { stop(); TT.Voice.stop(); },
    render() { face(null); },
  };
})(window.TT);
