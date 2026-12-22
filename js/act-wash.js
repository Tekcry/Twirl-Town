/* Twirl Town - the everyday habits that come before and after other jobs:
   washing hands (before cooking and eating, after the toilet), washing vegetables, washing up,
   and a little picture recap that shows the steps of a finished job in order.
   Loaded after act-bath.js. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, L } = TT.H;
  const shade = TT.shade;
  const NS = 'http://www.w3.org/2000/svg';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const RECENT = 5 * 60000; // clean hands stay clean for a few minutes, so it is never asked twice in a row
  const svg = (vb, s) => `<svg viewBox="${vb}">${s}</svg>`;

  let cur = null; // the overlay that is open
  // leaving a scene puts everything away (called by the router)
  TT.Act.washStop = () => { if (cur) { cur.end(); cur.ov.remove(); cur = null; } document.querySelectorAll('.ws-recap').forEach(e => e.remove()); };

  /* ---------- the sink: tap, water, a basin, and whatever is being washed ---------- */
  const TAP = { x: 262, y: 84 }; // the tap's handle
  let flowAt = 0; // when a job left the tap running for the next one
  function sink(stage, icons, running) {
    TT.Act.washStop(); TT.Act.unhint();
    const ov = document.createElement('div'); ov.className = 'ws-ov';
    ov.innerHTML = `<div class="ws-steps">${icons.map(i => `<i>${i}</i>`).join('')}</div><svg class="ws-svg" viewBox="0 0 360 440" preserveAspectRatio="xMidYMid meet">
      <ellipse cx="180" cy="340" rx="172" ry="84" fill="#ffffff" stroke="#c9b6e0" stroke-width="4"/><ellipse cx="180" cy="334" rx="150" ry="66" fill="#d8eefb" stroke="#b3d3ea" stroke-width="3"/><ellipse cx="180" cy="362" rx="13" ry="6" fill="#8fa9bd"/>
      ${L('M262,96 L200,96 Q180,96 180,116 L180,132', '#8f9bb5', 26)}${L('M262,96 L200,96 Q180,96 180,116 L180,132', '#e8eef8', 19)}
      <g class="ws-water"><rect x="169" y="138" width="22" height="206" rx="10" fill="#8fd3ff" opacity=".85"/><path class="ws-flow" d="M175,142 V340 M185,142 V340" stroke="#ffffff" stroke-width="3" stroke-dasharray="14 12" fill="none"/><ellipse class="ws-pool" cx="180" cy="346" rx="52" ry="16" fill="#bfe6ff"/></g>
      <g class="ws-tap"><g class="ws-knob">${[0, 45, 90, 135].map(a => `<ellipse cx="${TAP.x}" cy="${TAP.y}" rx="9" ry="31" transform="rotate(${a} ${TAP.x} ${TAP.y})" fill="#ff9fd0" stroke="#d0569a" stroke-width="3"/>`).join('')}${C(TAP.x, TAP.y, 13, '#ffffff', '#d0569a')}${C(TAP.x, TAP.y, 5, '#7cc8ff')}</g>
        <path class="ws-turn" d="M${TAP.x - 41},${TAP.y - 12} A43,43 0 0 1 ${TAP.x + 38},${TAP.y - 20} M${TAP.x + 40},${TAP.y - 37} L${TAP.x + 39},${TAP.y - 18} L${TAP.x + 21},${TAP.y - 23}" fill="none" stroke="#ff4f9f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${TAP.x}" cy="${TAP.y}" r="46" fill="transparent"/></g>
      <g class="ws-item"></g></svg>`;
    stage.appendChild(ov);
    const s = ov.querySelector('.ws-svg'), tapG = ov.querySelector('.ws-tap'), knob = ov.querySelector('.ws-knob'), item = ov.querySelector('.ws-item');
    const ts = new Set(), snd = TT.Noise.loop(1100, .7);
    let alive = true, raf = 0, last = performance.now();
    const o = {
      ov, svg: s, item, on: false, frame: null, layout: null,
      later(fn, ms) { const t = setTimeout(() => { ts.delete(t); if (alive) fn(); }, ms); ts.add(t); },
      end() { alive = false; ts.forEach(clearTimeout); cancelAnimationFrame(raf); snd.stop(); window.removeEventListener('resize', lay); TT.Act.unhint(); },
      step(i) { ov.querySelectorAll('.ws-steps i').forEach((e, k) => { e.classList.toggle('done', k < i); e.classList.toggle('now', k === i); }); },
      pt: (x, y) => TT.Act.svgToStage(s, x, y),
      to: p => TT.Act.stageToSvg(s, p.x, p.y),
      fly(x, y, cls, dx = 0, dy = 60) {
        const p = o.pt(x, y), d = document.createElement('i'); d.className = 'ws-drop ' + cls; d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; ov.appendChild(d);
        d.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: 600, easing: 'ease-in' }).onfinish = () => d.remove();
      },
      spark(x, y, n = 6) { const p = o.pt(x, y), r = stage.getBoundingClientRect(); TT.sparkle(r.left + p.x, r.top + p.y, n); },
      hint(el, to) { TT.Act.hint(el, ov, to); },
      // turn the handle round with a finger: on, and later off again
      turnTap(done) {
        const off = o.on; let a0 = null, got = 0, fin = false;
        tapG.classList.add('go'); tapG.classList.toggle('rev', off);
        const ang = e => { const k = o.pt(TAP.x, TAP.y), r = stage.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - k.y, e.clientX - r.left - k.x); };
        tapG.onpointerdown = e => { if (fin) return; e.preventDefault(); Sfx.init(); TT.Act.unhint(); try { tapG.setPointerCapture(e.pointerId); } catch (_) { } a0 = ang(e); };
        tapG.onpointermove = e => {
          if (a0 === null || fin) return;
          const a = ang(e), d = Math.abs(((a - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 57.3; a0 = a;
          got = Math.min(100, got + Math.min(30, d)); knob.style.transform = `rotate(${(off ? 100 - got : got).toFixed(0)}deg)`;
          const f = off ? 1 - got / 100 : got / 100; ov.style.setProperty('--w', f.toFixed(2)); snd.vol(.06 * f);
          if (Math.random() < .3) Sfx.tone(1200, .02, 'square', .025);
          if (got >= 100) {
            fin = true; o.on = !off; tapG.classList.remove('go'); tapG.onpointerdown = tapG.onpointermove = null; if (off) snd.stop();
            Sfx.pop(); done();
          }
        };
        tapG.onpointerup = tapG.onpointercancel = () => { a0 = null; if (!fin) o.hint(tapG); };
        o.hint(tapG);
      },
      // the thing in the sink can be carried under the water; it stays inside the basin
      carry(at, move) {
        o.at = { x: at.x, y: at.y }; put();
        let d = null;
        item.onpointerdown = e => { if (!o.canCarry) return; e.preventDefault(); Sfx.init(); TT.Act.unhint(); try { item.setPointerCapture(e.pointerId); } catch (_) { } const r = stage.getBoundingClientRect(), q = o.to({ x: e.clientX - r.left, y: e.clientY - r.top }); d = { x: q.x - o.at.x, y: q.y - o.at.y }; };
        item.onpointermove = e => { if (!d || !o.canCarry) return; const r = stage.getBoundingClientRect(), q = o.to({ x: e.clientX - r.left, y: e.clientY - r.top }); o.at = { x: clamp(q.x - d.x, 70, 290), y: clamp(q.y - d.y, 190, 350) }; put(); };
        item.onpointerup = item.onpointercancel = () => { d = null; if (o.canCarry && o.rehint) o.rehint(); };
      },
      glide(x, y) { item.style.transition = 'transform .5s ease'; o.at = { x, y }; put(); o.later(() => { item.style.transition = ''; }, 520); },
      // the water keeps running: the next job at the sink opens over this one
      handOver(done) { o.later(() => { flowAt = Date.now(); o.end(); ov.style.pointerEvents = 'none'; ov.classList.add('ws-old'); if (cur === o) cur = null; setTimeout(() => ov.remove(), 1500); done && done(); }, 700); },
      close(done) { o.later(() => { o.end(); ov.classList.add('out'); if (cur === o) cur = null; setTimeout(() => ov.remove(), 380); done && done(); }, 900); },
    };
    const put = () => { item.style.transform = `translate(${o.at.x.toFixed(1)}px, ${o.at.y.toFixed(1)}px)`; };
    const lay = () => o.layout && o.layout(ov.clientWidth, ov.clientHeight);
    window.addEventListener('resize', lay);
    const tick = () => { if (!alive) return; const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; o.frame && o.frame(dt, t); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    o.lay = lay; cur = o; o.step(0);
    if (running) { o.on = true; ov.style.setProperty('--w', '1'); knob.style.transform = 'rotate(100deg)'; snd.vol(.06); }
    return o;
  }
  // a tool on the shelf under the sink
  const shelfTool = (o, html, cls, side, h = {}) => {
    const opt = Object.assign({ html: `<div class="ws-idle">${html}</div>`, cls: 'ws-tool ' + cls, x: 0, y: 0, w: 96, h: 96, grab: [.5, .5] }, h);
    const t = TT.Act.tool(o.ov, opt);
    t.lay = (W, H) => { const w = clamp(Math.min(W, H) * .24, 84, 130); opt.w = opt.h = w; opt.x = W * side - w / 2; opt.y = H - w - 10; Object.assign(t.style, { width: w + 'px', height: w + 'px' }); if (!t.classList.contains('held')) t.reset(); };
    return t;
  };
  const el = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); parent.appendChild(e); return e; };
  const spongeArt = svg('0 0 100 100', `<rect x="8" y="26" width="84" height="54" rx="16" fill="#ffd84a" stroke="#d4a017" stroke-width="3"/><path d="M8,60 L92,60 L92,64 Q92,80 76,80 L24,80 Q8,80 8,64Z" fill="#7de3a0" stroke="#3fae6a" stroke-width="3"/>${C(30, 40, 4, '#f0b92a')}${C(56, 44, 5, '#f0b92a')}${C(76, 38, 3.5, '#f0b92a')}`);
  const soapArt = svg('0 0 100 100', `<rect x="12" y="30" width="76" height="46" rx="20" fill="#c9a7ff" stroke="#9b6bff" stroke-width="3"/><rect x="24" y="40" width="52" height="22" rx="11" fill="#e3d3ff"/>${C(24, 26, 8, '#fff', '#cfe6ff')}${C(40, 18, 5, '#fff', '#cfe6ff')}${C(76, 24, 7, '#fff', '#cfe6ff')}`);
  const towelArt = svg('0 0 100 100', `<rect x="8" y="24" width="84" height="60" rx="14" fill="#7de3c4" stroke="#2fa583" stroke-width="3"/><rect x="8" y="38" width="84" height="8" fill="#fff"/><rect x="8" y="62" width="84" height="6" fill="#fff" opacity=".7"/>`);

  // two small hands, palms up, in her own skin colour
  function handsArt() {
    const sk = S().skin, d = shade(sk, -0.25);
    const one = `${P('M-34,76 L-34,120 L34,120 L34,76Z', sk, d, 'stroke-width="3"')}${[[-27, -46, -8], [-9, -60, -2], [9, -58, 3], [26, -42, 10]].map(([x, y, r]) => `<rect x="${x - 9}" y="${y}" width="18" height="72" rx="9" transform="rotate(${r} ${x} 20)" fill="${sk}" stroke="${d}" stroke-width="3"/>`).join('')}<path d="M30,44 Q52,30 58,8 Q62,-6 50,-8 Q42,-8 38,6 Q34,16 26,20Z" fill="${sk}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="M-37,14 Q-40,84 -22,90 L22,90 Q40,80 37,14 Q0,-2 -37,14Z" fill="${sk}"/><path d="M-37,14 Q-40,84 -22,90 M22,90 Q40,80 37,44" fill="none" stroke="${d}" stroke-width="3" stroke-linecap="round"/>${L('M-20,34 Q4,24 22,38 M-22,54 Q0,46 14,66', d, 2.4, 'opacity=".5"')}`;
    return `<g transform="translate(-56 0)">${one}</g><g transform="translate(56 0) scale(-1 1)">${one}</g>`;
  }

  /* ---------- washing hands: tap on -> soap and rub -> rinse -> tap off -> dry ---------- */
  TT.Act.handsClean = () => Date.now() - (S().handsT || 0) < RECENT;
  TT.Act.washHands = function (stage, onDone, { force = false, keepOn = false } = {}) {
    if (!force && TT.Act.handsClean()) { onDone && onDone(); return false; }
    const o = sink(stage, keepOn ? ['🚰', '🧼', '💦'] : ['🚰', '🧼', '💦', '🙌']);
    const DIRT = [[-76, -20, 9], [-48, 30, 13], [-74, 62, 10], [48, -28, 8], [72, 34, 13], [44, 64, 10]];
    o.item.innerHTML = `<rect x="-125" y="-75" width="250" height="200" fill="transparent"/>` + handsArt() + `<g class="ws-dirt">${DIRT.map(([x, y, r]) => `<path d="M${x - r},${y} q2,${-r} ${r},${-r * .8} q${r * 1.1},0 ${r},${r * .9} q0,${r} ${-r},${r * .8} q${-r},0 ${-r},${-r * .9}Z" fill="#8b5a2b" stroke="#6b4220" stroke-width="1.5"/>`).join('')}</g><g class="ws-foam"></g><g class="ws-wet"></g>`;
    const dirtEls = [...o.item.querySelectorAll('.ws-dirt path')], dirt = DIRT.map(([x, y], i) => ({ x, y, v: 1, el: dirtEls[i] }));
    const foamG = o.item.querySelector('.ws-foam'), wetG = o.item.querySelector('.ws-wet');
    let phase = 0, foam = [], wet = [], debt = 0, note = 0;
    const onHands = p => { const q = o.to(p); return { x: q.x - o.at.x, y: q.y - o.at.y }; };
    const soap = shelfTool(o, soapArt, 'soap', .3, {
      move(p, d) {
        if (phase !== 1) return;
        const q = onHands(p), len = Math.hypot(d.dx, d.dy); if (!len || Math.abs(q.x) > 120 || q.y < -70 || q.y > 115) return;
        debt += len; note += len;
        while (debt > 20 && foam.length < 90) { debt -= 20; const f = { v: 1, el: el('circle', { cx: clamp(q.x + rnd(-26, 26), -96, 96).toFixed(0), cy: (q.y + rnd(-24, 24)).toFixed(0), r: rnd(7, 13).toFixed(1), class: 'ws-bub' }, foamG) }; foam.push(f); }
        if (note > 110) { note = 0; const s = o.pt(o.at.x + q.x, o.at.y + q.y); TT.floaty(o.ov, '🫧', s.x, s.y - 20, 'up'); Sfx.tone(rnd(700, 1000), .08, 'sine', .05); }
        dirt.forEach(b => { if (b.v > 0 && Math.hypot(b.x - q.x, b.y - q.y) < 42) { b.v = Math.max(0, b.v - len * .007); b.el.style.opacity = b.v.toFixed(2); } });
        if (dirt.every(b => b.v <= 0)) { phase = 2; o.step(2); soap.classList.add('off'); Sfx.sparkle(); o.canCarry = true; TT.Act.unhint(); o.later(o.rehint, 500); }
      },
      up() { if (phase === 1) aimSoap(); return false; },
    });
    const towel = shelfTool(o, towelArt, 'towel', .7, {
      move(p, d) {
        if (phase !== 4) return;
        const q = onHands(p), len = Math.hypot(d.dx, d.dy);
        wet.forEach(w => { if (w.v > 0 && Math.hypot(w.x - q.x, w.y - q.y) < 48) { w.v = Math.max(0, w.v - len * .014); w.el.style.opacity = w.v.toFixed(2); } });
        if (wet.every(w => w.v <= 0)) {
          phase = 5; o.step(4); towel.classList.add('off'); TT.Act.unhint(); Sfx.sparkle(); o.spark(120, 250, 12); o.spark(240, 250, 12);
          const s = o.pt(180, 180); TT.floaty(o.ov, '✨', s.x, s.y, 'up');
          S().handsT = Date.now(); A.save(); TT.Needs.bump('clean', 6); o.close(onDone);
        }
      },
      up() { if (phase === 4) aimTowel(); return false; },
    });
    [soap, towel].forEach(t => t.classList.add('off'));
    const aimSoap = () => o.hint(soap, () => { const b = dirt.find(b => b.v > 0) || dirt[0]; return o.pt(o.at.x + b.x, o.at.y + b.y); });
    const aimTowel = () => o.hint(towel, () => { const b = wet.find(b => b.v > 0) || { x: 0, y: 30 }; return o.pt(o.at.x + b.x, o.at.y + b.y); });
    o.rehint = () => { if (phase === 2) o.hint(o.item, () => o.pt(180, 230)); };
    o.carry({ x: 180, y: 262 });
    o.layout = (W, H) => { soap.lay(W, H); towel.lay(W, H); }; o.lay();
    o.frame = dt => {
      const near = Math.abs(o.at.x - 180) < 80 && o.at.y < 285;
      if (o.on && near && Math.random() < dt * 14) o.fly(o.at.x + rnd(-60, 60), o.at.y + rnd(-10, 40), '', rnd(-20, 20));
      if (phase === 2 && near) {
        foam.forEach((f, i) => { if (f.v > 0) { f.v -= dt * (.7 + (i % 5) * .2); f.el.style.opacity = Math.max(0, f.v).toFixed(2); } });
        if (foam.every(f => f.v <= 0)) {
          phase = 3; foamG.innerHTML = ''; o.canCarry = false; o.glide(180, 280); Sfx.sparkle();
          if (keepOn) { o.step(3); TT.Act.unhint(); S().handsT = Date.now(); A.save(); TT.Needs.bump('clean', 6); o.spark(180, 250, 14); o.handOver(onDone); return; } // the vegetables are next under the same water
          const W = [[-70, -10], [-42, 40], [-66, 74], [44, -14], [70, 40], [46, 76]];
          wetG.innerHTML = W.map(([x, y]) => `<path d="M${x},${y - 11} Q${x + 9},${y + 3} ${x},${y + 7} Q${x - 9},${y + 3} ${x},${y - 11}Z" fill="#7cc8ff" stroke="#3d9fe0" stroke-width="1.6"/>`).join('');
          wet = W.map(([x, y], i) => ({ x, y, v: 1, el: wetG.children[i] }));
          o.later(() => o.turnTap(() => { phase = 4; o.step(3); towel.classList.remove('off'); aimTowel(); }), 500); // water off: nothing is wasted
        }
      }
    };
    o.later(() => { const s = o.pt(84, 178); TT.emote(o.ov, '🤲🧼', s.x, s.y, { think: true, ms: 2000 }); }, 250);
    o.turnTap(() => { phase = 1; o.step(1); o.glide(180, 285); soap.classList.remove('off'); o.later(aimSoap, 500); });
    return true;
  };

  /* ---------- washing vegetables: tap on -> hold them under the water -> tap off ---------- */
  // foods: inner svg art drawn in a 200 x 140 box starting at (0, -20)
  TT.Act.washVeg = function (stage, foods, onDone) {
    const running = Date.now() - flowAt < 3000; flowAt = 0;
    const o = sink(stage, running ? ['💦', '✨'] : ['🚰', '💦', '✨'], running), k0 = running ? 0 : 1, n = foods.length, w = Math.min(120, 210 / n);
    const spots = foods.flatMap((_, i) => { const cx = (i - (n - 1) / 2) * w * .85; return [[cx - w * .2, -28], [cx + w * .16, -40], [cx + w * .05, -16]]; });
    o.item.innerHTML = `<ellipse cx="0" cy="0" rx="116" ry="24" fill="#bfe6ff" stroke="#4f9ad6" stroke-width="4"/>` +
      foods.map((f, i) => `<svg x="${((i - (n - 1) / 2) * w * .85 - w / 2).toFixed(0)}" y="${(-28 - w * .35).toFixed(0)}" width="${w}" height="${w * .7}" viewBox="0 -20 200 140" overflow="visible">${f}</svg>`).join('') +
      `<g>${spots.map(([x, y]) => `<g class="ws-mud"><ellipse cx="${x}" cy="${y}" rx="9" ry="6.5" fill="#7a5230"/><circle cx="${x + 9}" cy="${y + 6}" r="3" fill="#8f6640"/></g>`).join('')}</g>` +
      `<path d="M-116,0 Q-110,76 0,80 Q110,76 116,0 Q60,24 0,24 Q-60,24 -116,0Z" fill="#7cc8ff" stroke="#4f9ad6" stroke-width="4"/>${[[-64, 34], [-32, 46], [0, 52], [32, 46], [64, 34]].map(([x, y]) => C(x, y, 5, '#d6efff')).join('')}`;
    const mud = [...o.item.querySelectorAll('.ws-mud')].map(e => ({ v: 1, el: e }));
    let phase = 0;
    o.carry({ x: 180, y: 335 });
    o.rehint = () => { if (phase === 1) o.hint(o.item, () => o.pt(180, 235)); };
    o.frame = dt => {
      if (phase !== 1 || Math.abs(o.at.x - 180) > 100 || o.at.y > 290) return;
      if (Math.random() < dt * 16) o.fly(o.at.x + rnd(-70, 70), o.at.y + 60, Math.random() < .5 && mud.some(m => m.v > .3) ? 'mud' : '');
      mud.forEach((m, i) => { m.v -= dt * (.45 + (i % 4) * .12); m.el.style.opacity = Math.max(0, m.v).toFixed(2); });
      if (mud.every(m => m.v <= 0)) {
        phase = 2; o.canCarry = false; o.step(k0 + 1); Sfx.sparkle(); o.glide(180, 300); o.spark(180, 270, 14);
        o.later(() => o.turnTap(() => { o.step(k0 + 2); o.close(onDone); }), 500);
      }
    };
    o.later(() => { const s = o.pt(84, 178); TT.emote(o.ov, '🥕🚿', s.x, s.y, { think: true, ms: 2000 }); }, 250);
    const wash = () => { phase = 1; o.step(k0); o.canCarry = true; o.later(o.rehint, 300); };
    if (running) wash(); else o.turnTap(wash);
  };

  /* ---------- washing up: scrub the plate, it rinses and goes on the rack ---------- */
  TT.Act.washUp = function (stage, onDone) {
    const o = sink(stage, ['🧽', '💦', '✨']);
    const M = [[-52, -20, 20], [-8, -34, 15], [40, -14, 21], [-28, 22, 18], [22, 26, 16]];
    o.item.innerHTML = `<g class="ws-plate"><ellipse rx="112" ry="76" fill="#ffffff" stroke="#d9a7c9" stroke-width="4"/><ellipse rx="78" ry="50" fill="#fff3fa" stroke="#f0c5dc" stroke-width="3"/></g><g>${M.map(([x, y, r], i) => `<path d="M${x - r},${y} q${r * .4},${-r} ${r},${-r * .7} q${r},${-r * .1} ${r},${r * .6} q${-r * .2},${r} ${-r},${r * .8} q${-r},0 ${-r},${-r * .7}Z" fill="${['#d9573f', '#c98a3a', '#a8643a'][i % 3]}" opacity=".9"/>`).join('')}</g><g class="ws-foam"></g>`;
    const els = [...o.item.children[1].children], spots = M.map(([x, y], i) => ({ x, y, v: 1, el: els[i] })), foamG = o.item.querySelector('.ws-foam');
    let phase = 0, foam = [], debt = 0;
    const sponge = shelfTool(o, spongeArt, 'sponge', .5, {
      move(p, d) {
        if (phase) return;
        const q0 = o.to(p), q = { x: q0.x - o.at.x, y: q0.y - o.at.y }, len = Math.hypot(d.dx, d.dy); if (!len || Math.hypot(q.x / 125, q.y / 90) > 1) return;
        debt += len; if (debt > 16) { debt = 0; if (foam.length < 50) foam.push(el('circle', { cx: (q.x + rnd(-20, 20)).toFixed(0), cy: (q.y + rnd(-16, 16)).toFixed(0), r: rnd(6, 11).toFixed(1), class: 'ws-bub' }, foamG)); Sfx.tone(rnd(1400, 1900), .05, 'sine', .03); }
        spots.forEach(b => { if (b.v > 0 && Math.hypot(b.x - q.x, b.y - q.y) < 40) { b.v = Math.max(0, b.v - len * .008); b.el.style.opacity = (b.v * .9).toFixed(2); } });
        if (spots.every(b => b.v <= 0)) rinse();
      },
      up() { if (!phase) aim(); return false; },
    });
    const aim = () => o.hint(sponge, () => { const b = spots.find(b => b.v > 0) || spots[0]; return o.pt(o.at.x + b.x, o.at.y + b.y); });
    // the plate rinses under the tap by itself, then stands clean
    function rinse() {
      phase = 1; o.step(1); TT.Act.unhint(); sponge.classList.add('off'); Sfx.sparkle();
      o.ov.classList.add('auto'); o.ov.style.setProperty('--w', '1'); o.glide(180, 250);
      const wsh = TT.Noise.loop(1100, .7); wsh.vol(.05);
      foam.forEach((f, i) => o.later(() => { f.style.opacity = 0; o.fly(180 + rnd(-90, 90), 260, ''); }, 500 + i * 22));
      o.later(() => { wsh.stop(); o.ov.style.setProperty('--w', '0'); o.step(3); o.spark(180, 240, 16); Sfx.sparkle(); o.close(onDone); }, 1900);
    }
    o.carry({ x: 180, y: 310 });
    o.layout = (W, H) => sponge.lay(W, H); o.lay();
    o.later(() => { const s = o.pt(84, 178); TT.emote(o.ov, '🍽️🧽', s.x, s.y, { think: true, ms: 2000 }); }, 250);
    aim();
  };

  /* ---------- recap: "first this, then this, then this" - just to look at, nothing to press ---------- */
  // returns how long it takes, so the caller can wait before leaving
  TT.Act.recap = function (stage, list) {
    stage.querySelectorAll('.ws-recap').forEach(e => e.remove());
    const gap = list.length > 6 ? 380 : 480, r = document.createElement('div'); r.className = 'ws-recap';
    r.innerHTML = list.map((e, i) => `<div style="animation-delay:${i * gap + 200}ms"><b>${i + 1}</b><span>${e}</span></div>`).join('');
    stage.appendChild(r); TT.Act.unhint();
    list.forEach((_, i) => setTimeout(() => { if (r.isConnected) Sfx.tone(523 * Math.pow(2, [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17][i % 11] / 12), .22, 'triangle', .09); }, i * gap + 200));
    const ms = list.length * gap + 1500;
    setTimeout(() => { r.classList.add('out'); setTimeout(() => r.remove(), 400); }, ms + 600);
    return ms;
  };
  // a big number that floats up: placing things one by one is also counting
  TT.count = (parent, n, x, y) => TT.floaty(parent, String(n), x, y, 'up ws-count', 1600);

  /* ---------- the bathroom basin after using the toilet ---------- */
  const act = TT.Act.scene('hands', { back: 'house', steps: [] });
  A.SCENES.hands = {
    enter() { TT.Act.washHands(act.stage, () => { TT.emote(act.stage, '🙌✨', act.stage.clientWidth / 2, act.stage.clientHeight * .45, { ms: 5000, cls: 'ws-big' }); const ms = TT.Act.recap(act.stage, ['🚽', '🚰', '🧼', '💦', '🙌']); act.finish(ms); }, { force: true }); },
    leave() { TT.Act.washStop(); },
    render() { },
  };

  TT.css(`
.ws-ov { position: absolute; inset: 0; z-index: 20; overflow: hidden; touch-action: none; animation: wsIn .35s ease-out; --w: 0; transition: opacity .35s ease;
  background: linear-gradient(to top, #ffeaf4 0 max(104px, 17%), #ffcfe6 max(104px, 17%) calc(max(104px, 17%) + 6px), transparent 0), linear-gradient(rgba(255,255,255,.85) 3px, transparent 3px) 0 0 / 54px 54px, linear-gradient(90deg, rgba(255,255,255,.85) 3px, transparent 3px) 0 0 / 54px 54px, #d9f5ea; }
.ws-ov.out { opacity: 0; pointer-events: none; }
.act.hands .stage { background: #d9f5ea; }
.ws-ov .ws-svg { position: absolute; left: 0; top: 52px; width: 100%; height: calc(100% - 52px - max(100px, 16%)); overflow: visible; touch-action: none; }
.ws-steps { position: absolute; top: 8px; left: 0; right: 0; display: flex; gap: 8px; justify-content: center; z-index: 2; pointer-events: none; }
.ws-steps i { font-style: normal; font-size: 22px; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; background: #fff; opacity: .55; transition: all .3s ease; }
.ws-steps i.now { opacity: 1; box-shadow: 0 0 0 4px #ff8fc7; transform: scale(1.1); } .ws-steps i.done { opacity: 1; box-shadow: 0 0 0 4px #6cd47e; }
.ws-water { opacity: calc(var(--w) * 1); transform-origin: 180px 138px; transform: scaleX(calc(.3 + var(--w) * .7)); pointer-events: none; } .ws-ov.auto .ws-water { transition: opacity .4s ease; }
.ws-flow { animation: wsFlow .35s linear infinite; }
.ws-tap { pointer-events: none; } .ws-tap.go { pointer-events: auto; cursor: pointer; }
.ws-knob { transform-origin: ${TAP.x}px ${TAP.y}px; }
.ws-turn { opacity: 0; transition: opacity .3s ease; } .ws-tap.go .ws-turn { opacity: 1; animation: wsTurn 1.4s ease-in-out infinite; transform-origin: ${TAP.x}px ${TAP.y}px; }
.ws-tap.rev .ws-turn { animation-name: wsTurnR; }
.ws-item { cursor: grab; } .ws-bub { fill: #fff; stroke: #bfe3ff; stroke-width: 2; opacity: .95; transition: opacity .25s ease; pointer-events: none; }
.ws-tool { transition: opacity .3s ease; } .ws-tool.off { opacity: .35; } .ws-tool svg { width: 100%; height: 100%; display: block; } .ws-idle { width: 100%; height: 100%; animation: wsBob 2.4s ease-in-out infinite; } .ws-tool.off .ws-idle, .ws-tool.held .ws-idle { animation: none; }
.ws-drop { position: absolute; width: 9px; height: 12px; margin: -6px; border-radius: 50%; background: #7cc8ff; pointer-events: none; } .ws-drop.mud { background: #8b5a2b; }
.ws-recap { position: absolute; left: 50%; bottom: 3%; transform: translateX(-50%); z-index: 21; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; width: max-content; max-width: 94%; padding: 10px 12px; border-radius: 26px; background: rgba(255,255,255,.92); box-shadow: 0 8px 24px rgba(120, 60, 140, .25); pointer-events: none; animation: wsIn .3s ease-out; transition: opacity .35s ease; }
.ws-recap.out { opacity: 0; }
.ws-recap div { display: grid; justify-items: center; gap: 2px; padding: 5px 7px; border-radius: 16px; background: #fff0f8; animation: wsPop .4s cubic-bezier(.3, 1.6, .6, 1) backwards; }
.ws-recap b { font-size: 17px; line-height: 1.2; color: #d0408f; } .ws-recap span { font-size: 32px; line-height: 1.1; }
.emote.ws-big span { font-size: 90px; }
.bp.ws-count { font-size: 54px; font-weight: 800; color: #ff4f9f; -webkit-text-stroke: 2px #fff; paint-order: stroke fill; z-index: 30; }
@keyframes wsIn { from { opacity: 0; } } @keyframes wsFlow { to { stroke-dashoffset: -26; } } @keyframes wsBob { 50% { transform: translateY(-5px); } }
@keyframes wsTurn { 0% { transform: rotate(-25deg); } 60%, 100% { transform: rotate(35deg); } } @keyframes wsTurnR { 0% { transform: scaleX(-1) rotate(-25deg); } 60%, 100% { transform: scaleX(-1) rotate(35deg); } }
@keyframes wsPop { from { opacity: 0; transform: scale(.2); } }
.lowfx .ws-idle, .lowfx .ws-flow { animation: none; }`);
})(window.TT);
