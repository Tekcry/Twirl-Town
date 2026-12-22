/* Twirl Town - bathroom activities: brushing teeth (scene 'teeth') and bath time (scene 'bath').
   Both are hands-on: pick up the real things and use them on her, one little step at a time. */
'use strict';
(function (TT) {
  const A = TT.App, S = A.S, Sfx = TT.Sfx;
  const { P, C, E, L, at } = TT.H;
  const shade = TT.shade;
  const NS = 'http://www.w3.org/2000/svg';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  /* ================= shared helpers ================= */
  // create an svg element
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const svgIcon = (vb, inner) => `<svg viewBox="${vb}">${inner}</svg>`;
  // every tool lives: an inner wrapper bobs/sways (the tool itself is moved with transforms, so never animate it)
  const live = (html, kind = 'bob') => `<div class="bb-idle ${kind}" style="animation-delay:-${(Math.random() * 2.5).toFixed(2)}s">${html}</div>`;
  // a quick reaction on a tool (squash, wobble); restarts if it is already playing
  function react(t, cls, ms = 400) { t.classList.remove(cls); void t.getBoundingClientRect(); t.classList.add(cls); clearTimeout(t['_r' + cls]); t['_r' + cls] = setTimeout(() => t.classList.remove(cls), ms); }
  // keep a reaction going while something is being used (scrubbing), stop shortly after it stops
  function using(t, ms = 180) { t.classList.add('use'); clearTimeout(t._useT); t._useT = setTimeout(() => t.classList.remove('use'), ms); }

  // soft filtered noise for running water, scrubbing and splashes (synth, no files)
  const Noise = {
    buf: null,
    make(freq, q = 1) {
      const c = Sfx.ctx; if (!c || !Sfx.on) return null;
      if (!this.buf) {
        this.buf = c.createBuffer(1, c.sampleRate, c.sampleRate);
        const d = this.buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0.0001;
      s.connect(f); f.connect(g); g.connect(c.destination); s.start();
      return { s, g, c };
    },
    burst(freq, dur = .12, vol = .05, q = 1) {
      const n = this.make(freq, q); if (!n) return;
      const t = n.c.currentTime;
      n.g.gain.setValueAtTime(0.0001, t); n.g.gain.exponentialRampToValueAtTime(vol, t + .03); n.g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.s.stop(t + dur + .05);
    },
    // a sound that keeps going while something is held (running water, shower)
    loop(freq, q = .8) {
      let n = null;
      return {
        vol(v) { if (!n) n = Noise.make(freq, q); if (n) n.g.gain.setTargetAtTime(Math.max(0.0001, v), n.c.currentTime, .08); },
        stop() { if (!n) return; const t = n.c.currentTime; n.g.gain.setTargetAtTime(0.0001, t, .05); n.s.stop(t + .4); n = null; },
      };
    },
  };
  TT.Noise = Noise; // shared with act-wash.js
  const giggle = () => [0, .12, .24].forEach((w, i) => Sfx.tone(820 + i * 130, .09, 'triangle', .07, w, 1.25));

  // timers and frame loops that die when the scene is left
  function session() {
    let alive = true, raf = 0;
    const ts = new Set();
    return {
      later(fn, ms) { const t = setTimeout(() => { ts.delete(t); if (alive) fn(); }, ms); ts.add(t); return t; },
      loop(fn) { let last = now(); const tick = () => { if (!alive) return; const t = now(); fn(Math.min(.05, (t - last) / 1000), t); last = t; raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); },
      end() { alive = false; ts.forEach(clearTimeout); ts.clear(); cancelAnimationFrame(raf); },
    };
  }
  const deadSession = session(); deadSession.end();

  // Real rubbing: TT.Act.scrubber counts the strokes, and a stroke only "turns" when it goes back
  // against the way it was moving (a bend or a corner does not count). feed() returns the length
  // that should clean, or 0 when the finger is just sliding along.
  function rubber(onTurn) {
    const sc = TT.Act.scrubber();
    let vx = 0, vy = 0, run = 0, turns = 0, lastTurn = -1e9;
    return {
      feed(dx, dy) {
        const len = sc.feed(dx, dy), t = now();
        if (len < .3) return 0;
        const v = Math.hypot(vx, vy);
        if (v > 0 && (dx * vx + dy * vy) / (len * v) < -.5 && run > 8) { turns++; lastTurn = t; run = 0; vx = dx; vy = dy; onTurn && onTurn(); }
        else { vx = vx * .6 + dx; vy = vy * .6 + dy; run += len; }
        return turns >= 2 && sc.flips >= 2 && t - lastTurn < 900 ? len : 0;
      },
    };
  }

  // her face: a resting expression plus short flashes (giggles, squeezed eyes)
  function faceCtl(draw) {
    let base = null, cur, t = 0;
    const api = {
      get cur() { return cur; },
      base(e) { base = e; if (!t) api.show(e); },
      show(e) { if (e !== cur) { cur = e; draw(e); } },
      flash(e, ms = 700) { clearTimeout(t); api.show(e); t = setTimeout(() => { t = 0; api.show(base); }, ms); },
      reset() { clearTimeout(t); t = 0; base = null; cur = undefined; },
    };
    return api;
  }

  // her eyes follow what you hold (q in character coordinates)
  function lookAt(svg, q) {
    svg.querySelectorAll('.pupil').forEach((p, i) => {
      const dx = q.x - (i ? 173 : 127), dy = q.y - 150, d = Math.hypot(dx, dy) || 1, k = Math.min(3.2, d / 18);
      p.setAttribute('transform', `translate(${(dx / d * k).toFixed(2)} ${(dy / d * k).toFixed(2)})`);
    });
  }

  // a little particle that flies from (x, y) by (dx, dy) then vanishes
  function fly(stage, x, y, { dx = 0, dy = 120, ms = 600, cls = 'water', txt = '', ease = 'ease-in', scale = 1 } = {}) {
    const d = document.createElement('i'); d.className = 'bb-p ' + cls; d.textContent = txt;
    d.style.left = x + 'px'; d.style.top = y + 'px'; stage.appendChild(d);
    const a = d.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})`, opacity: .15 }], { duration: ms, easing: ease });
    a.onfinish = () => d.remove();
    return d;
  }
  // a splash: a ripple ring and droplets jumping up
  function splash(stage, x, y, n = 8) {
    const r = document.createElement('i'); r.className = 'bb-p ring'; r.style.left = x + 'px'; r.style.top = y + 'px'; stage.appendChild(r);
    r.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(3)', opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => r.remove();
    for (let i = 0; i < n; i++) fly(stage, x, y, { dx: rnd(-46, 46), dy: rnd(-60, -18), ms: rnd(350, 520), ease: 'ease-out' });
    Noise.burst(1400, .25, .06, .7);
  }
  // keep a tool's home spot/size in step with the screen
  function placeTool(t, o, pos) { Object.assign(o, pos); t.style.width = pos.w + 'px'; t.style.height = pos.h + 'px'; t.reset(); }
  // a small progress bar that sits near the work, so slow changes are always visible (fill is a scaleX transform)
  function bar(stage) {
    const b = document.createElement('div'); b.className = 'bb-bar'; b.innerHTML = '<i></i>'; stage.appendChild(b);
    const fill = b.firstChild;
    return {
      el: b,
      at(x, y) { b.style.left = x + 'px'; b.style.top = y + 'px'; },
      set(f) { fill.style.transform = `scaleX(${clamp(f, 0, 1).toFixed(3)})`; },
      show(on) { b.classList.toggle('on', !!on); },
    };
  }
  const stagePt = (stage, elm, fx = .5, fy = .5) => { const s = stage.getBoundingClientRect(), r = elm.getBoundingClientRect(); return { x: r.left - s.left + r.width * fx, y: r.top - s.top + r.height * fy }; };
  const toClient = (stage, p) => { const s = stage.getBoundingClientRect(); return { x: s.left + p.x, y: s.top + p.y }; };

  TT.css(`
.act .bb-p { position: absolute; pointer-events: none; z-index: 9; font-style: normal; }
.bb-p.water { width: 9px; height: 13px; background: #6cc6ff; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; box-shadow: inset -2px -2px 0 rgba(255, 255, 255, .55); }
.bb-p.pinkdrop { width: 9px; height: 13px; background: #ff8fc7; border-radius: 50% 50% 50% 50% / 62% 62% 38% 38%; }
.bb-p.foamp { width: 11px; height: 11px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 2px #cfe8ff; }
.bb-p.ring { width: 26px; height: 9px; border: 3px solid #8fd0ff; border-radius: 50%; }
.bb-p.emo { font-size: 30px; }
.bb-tw { transform-box: fill-box; transform-origin: center; animation: bbTw 1.1s ease-in-out infinite; }
@keyframes bbTw { 0%, 100% { transform: scale(.35); opacity: .5; } 50% { transform: scale(1.15); opacity: 1; } }
.bb-in { transform-box: fill-box; transform-origin: center; animation: bbIn .25s ease-out; }
@keyframes bbIn { from { transform: scale(0); } }
/* idle life on an inner wrapper (individual transform properties, so it never fights a reaction transform) */
.act .bb-idle { width: 100%; height: 100%; }
.act .tool:not(.held):not(.off) .bb-idle.bob { animation: bbBob 2.6s ease-in-out infinite; }
.act .tool:not(.held):not(.off) .bb-idle.sway { animation: bbSway 3s ease-in-out infinite; }
.act .tool:not(.held):not(.off) .bb-idle.float { animation: bbFloat 3.2s ease-in-out infinite; }
@keyframes bbBob { 0%, 100% { translate: 0 0; } 50% { translate: 0 -6px; } }
@keyframes bbSway { 0%, 100% { rotate: -4deg; } 50% { rotate: 4deg; } }
@keyframes bbFloat { 0%, 100% { translate: 0 0; rotate: -3deg; } 50% { translate: 0 -7px; rotate: 3deg; } }
/* a "turn me" ring that circles round a knob or a dial */
.act .bb-turn { position: absolute; z-index: 7; pointer-events: none; border-radius: 50%; border: 6px solid #ff6fb5; border-left-color: transparent; border-bottom-color: transparent; opacity: 0; transition: opacity .4s ease; }
.act .bb-turn.on { opacity: .9; animation: bbTurn 1.8s ease-in-out infinite; }
.act .bb-turn::after { content: ''; position: absolute; right: -12px; bottom: 2%; border: 10px solid transparent; border-top: 15px solid #ff6fb5; }
@keyframes bbTurn { 0% { rotate: 40deg; } 60%, 100% { rotate: -50deg; } }
.act .tool:not(.held) .bb-idle { filter: drop-shadow(0 5px 5px rgba(90, 40, 110, .22)); } /* shadow on the animated wrapper itself, never on a parent of something that animates */
.lowfx .act .bb-idle, .lowfx .act .bb-turn.on { animation: none !important; }
/* dimming, waking up and fading things are never instant */
.act.teeth .tool, .act.bath .tool { transition: opacity .4s ease, filter .4s ease; }
.act.teeth .tool.back, .act.bath .tool.back { transition: transform .28s ease, opacity .4s ease, filter .4s ease; }
.act .tool.bb-hide { visibility: visible; opacity: 0 !important; pointer-events: none; }
.act .bb-bar { position: absolute; z-index: 9; width: 92px; height: 14px; margin: -7px 0 0 -46px; border-radius: 8px; background: rgba(255,255,255,.85); box-shadow: 0 0 0 3px #ffb3d9; overflow: hidden; pointer-events: none; opacity: 0; transition: opacity .4s ease; }
.act .bb-bar.on { opacity: 1; }
.act .bb-bar i { position: absolute; inset: 0; border-radius: 8px; background: linear-gradient(90deg, #ff8fc7, #ffd24a); transform-origin: 0 50%; transform: scaleX(0); transition: transform .15s linear; }
.bb-fadein { animation: bbFadeIn .5s ease-out backwards; }
@keyframes bbFadeIn { from { opacity: 0; } }
.bb-fadeout { transition: opacity .35s ease; opacity: 0 !important; }
.lowfx .act .tool .bb-idle { filter: none; }
`);

  /* =====================================================================
     BRUSHING TEETH - a close-up at the mirror
     paste on the brush -> scrub every tooth clean -> rinse and spit -> sparkly smile
     ===================================================================== */
  (function () {
    const act = TT.Act.scene('teeth', { back: 'house', steps: ['🧴', '🪥', '🥤', '🚰'] });
    const stage = act.stage, sec = act.sec;
    stage.innerHTML = `<div class="tb-mirror"></div>` +
      `<svg class="tb-svg m-open" viewBox="78 54 144 174" preserveAspectRatio="xMidYMid meet"><g class="tb-head"><g class="tb-char"></g><g class="tb-face"></g><g class="tb-foam"></g><g class="tb-shine"></g></g></svg>` +
      `<div class="tb-counter"></div><div class="tb-sink"><i></i></div>`;
    const svg = stage.querySelector('.tb-svg'), charG = svg.querySelector('.tb-char'), faceG = svg.querySelector('.tb-face'),
      foamG = svg.querySelector('.tb-foam'), shineG = svg.querySelector('.tb-shine'), sink = stage.querySelector('.tb-sink');

    // the big open grin, in character coordinates (normal mouth is at 150,184)
    const MOUTH = 'M118,174 Q150,168 182,174 Q180,197 150,198 Q120,197 118,174Z';
    const UPW = [8.5, 9, 10.5, 10.5, 9, 8.5], LOW = [7.5, 8, 8.5, 8.5, 8, 7.5];
    let teeth = [], foam = [], paste = 0, ses = deadSession, lastAct = 0, held = null;
    let rub, lastNope = 0, scrubbed = 0, done = false, nearHead = false, nearCup = false, overSink = false, rinT = 0, sip = 0, dirt0 = 1, sqT = 0;
    const prog = bar(stage);

    const face = faceCtl(e => { charG.innerHTML = TT.renderCharacter(S(), { expr: e }); });

    // build teeth with stains and food bits; dirtier when she hasn't brushed for a while
    function buildMouth() {
      const st = S(), sk = st.skin, lips = st.makeup.lips;
      const lip = lips ? (TT.isG(lips) ? '#c2407e' : shade(lips, -0.1)) : '#c0566e';
      const lvl = clamp(1 - (TT.Needs.get('teeth') - 10) / 90, 0, 1);
      teeth = [];
      let x = 122; UPW.forEach(w => { teeth.push({ x: x + w / 2, y: 176, x0: x, w, up: 1 }); x += w; });
      x = 126; LOW.forEach(w => { teeth.push({ x: x + w / 2, y: 191, x0: x, w, up: 0 }); x += w; });
      teeth.forEach(t => { t.dirt = clamp(.5 + .5 * lvl + rnd(-.18, .1), .45, 1); });
      const bits = { 1: 'leaf', 9: 'crumb' };
      if (lvl > .45) bits[4] = 'seed';
      if (lvl > .65) bits[7] = 'sprinkle';

      let s = `<clipPath id="tbClip"><path d="${MOUTH}"/></clipPath>` + E(150, 185, 31, 13, sk, '');
      s += `<g class="tb-open"><g clip-path="url(#tbClip)"><path d="${MOUTH}" fill="#7a2140"/>` + E(150, 191, 17, 6.5, '#ff7d9b', '#e0607f', 'stroke-width="1"');
      teeth.forEach((t, i) => {
        const top = t.up ? 160 : 186, rx = t.x0 + .4, w = t.w - .8;
        const shape = `x="${rx}" y="${top}" width="${w}" height="21" rx="3.4"`;
        s += `<rect ${shape} fill="#fffef8" stroke="#dcd2c4" stroke-width=".9"/>`;
        const sy = t.up ? [179, 175] : [188.6, 192.5];
        s += `<g class="tb-dirt" data-i="${i}" opacity="${t.dirt.toFixed(2)}"><rect ${shape} fill="#efcb6a" opacity=".85"/>` +
          E((t.x + rnd(-1.5, 1.5)).toFixed(1), sy[0], (w * .3).toFixed(1), 1.6, '#b07a3c', '', 'opacity=".9"') +
          C((t.x + rnd(-2, 2)).toFixed(1), sy[1], 1.15, '#8d5a2b') + `</g>`;
        if (bits[i]) s += `<g class="tb-bit" data-i="${i}" transform="translate(${t.x} ${t.up ? 177.5 : 190})">${bitArt(bits[i])}</g>`;
      });
      s += `</g><path d="${MOUTH}" fill="none" stroke="${lip}" stroke-width="2.6" stroke-linejoin="round"/>` + L('M136,195.5 Q150,198.5 164,195.5', '#ffffff', 1.4, 'opacity=".45"') + `</g>`;
      // cheeks puffed full of water (rinsing)
      const d = shade(sk, -0.22);
      s += `<g class="tb-puff">` + `<ellipse class="ck" cx="113" cy="176" rx="17" ry="15" fill="${sk}" stroke="${d}" stroke-width="2"/>` + `<ellipse class="ck ck2" cx="187" cy="176" rx="17" ry="15" fill="${sk}" stroke="${d}" stroke-width="2"/>` +
        E(113, 178, 10, 6, '#ff8fb1', '', 'opacity=".45"') + E(187, 178, 10, 6, '#ff8fb1', '', 'opacity=".45"') + E(150, 186, 5, 4, lip, shade(lip, -.25), 'stroke-width="1.4"') + `</g>`;
      // little "o" for spitting
      s += `<g class="tb-spit">` + E(150, 187, 6, 7, '#7a2140', lip, 'stroke-width="2.4"') + `</g>`;
      faceG.innerHTML = s;
      teeth.forEach((t, i) => { t.g = faceG.querySelector(`.tb-dirt[data-i="${i}"]`); t.bit = faceG.querySelector(`.tb-bit[data-i="${i}"]`); t.kind = bits[i]; });
    }
    function bitArt(k) {
      if (k === 'leaf') return `<g transform="rotate(-18)">` + P('M-5,0 Q-1,-5 5,-2 Q3,4 -5,0Z', '#5cc45a', '#2f8a3a', 'stroke-width=".8"') + L('M-4,0 L3,-1.5', '#2f8a3a', .6) + `</g>`;
      if (k === 'crumb') return P('M-3.2,-2 L1.5,-3 L3.6,0 L2,3 L-2.6,2.4Z', '#d39a55', '#9c6a30', 'stroke-width=".8"') + C(-.5, -.3, .6, '#7a4e22') + C(1.5, 1, .5, '#7a4e22');
      if (k === 'seed') return E(0, 0, 1.6, 2.4, '#f2d14b', '#b8961f', 'stroke-width=".6"');
      return `<rect x="-2.6" y="-1" width="5.2" height="2" rx="1" fill="#ff5fa2" transform="rotate(30)"/>`;
    }

    /* ---------- tools ---------- */
    const brushArt = svgIcon('0 0 200 60',
      `<path d="M76,26 Q130,22 186,24 Q197,25 196,32 Q195,39 186,40 Q130,42 76,38 Z" fill="#ff8fc7" stroke="#d0569a" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<rect x="100" y="29" width="52" height="6" rx="3" fill="#c9a7ff"/>` + at(TT.HEART, 172, 32, 9, '#ffffff') +
      `<path d="M52,31 L80,27 L80,38 L52,40 Z" fill="#ff8fc7" stroke="#d0569a" stroke-width="2.4" stroke-linejoin="round"/>` +
      Array.from({ length: 7 }, (_, i) => `<rect x="${6 + i * 6.8}" y="16" width="5.4" height="15" rx="2" fill="${i % 2 ? '#bfe6ff' : '#ffffff'}" stroke="#8fbad6" stroke-width="1"/>`).join('') +
      `<rect x="3" y="29" width="54" height="11" rx="5.5" fill="#ff8fc7" stroke="#d0569a" stroke-width="2.4"/>` +
      `<path class="tb-pghost" d="M6,16 C4,8 13,5 17,10 C20,3 29,3 31,9 C34,3 43,4 45,10 C50,7 56,11 53,17 Z" fill="#ffffff" fill-opacity=".35" stroke="#ff6fb5" stroke-width="1.6" stroke-dasharray="3 3"/>` +
      `<g class="tb-paste" style="transform-origin:29px 18px;transform:scale(0)"><path d="M6,16 C4,8 13,5 17,10 C20,3 29,3 31,9 C34,3 43,4 45,10 C50,7 56,11 53,17 Z" fill="#ffffff" stroke="#8fd0f0" stroke-width="1.6"/>` +
      `<path d="M10,13 C16,8 23,14 29,9 C35,13 41,8 48,13" fill="none" stroke="#5fd3b0" stroke-width="2.6" stroke-linecap="round"/><path d="M14,10 C19,6 25,10 30,6" fill="none" stroke="#ff8fc7" stroke-width="1.8" stroke-linecap="round"/></g>`);
    const tubeArt = svgIcon('0 0 160 64',
      `<g class="tb-squirt"><path d="M4,32 C-2,46 8,64 2,84" fill="none" stroke="#8fd0f0" stroke-width="10" stroke-linecap="round"/><path d="M4,32 C-2,46 8,64 2,84" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round"/></g>` +
      `<g class="tb-tbody"><path d="M28,16 Q34,6 52,6 L146,4 L146,60 L52,58 Q34,58 28,48 Z" fill="#ffffff" stroke="#9fb7d6" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M66,5.6 L104,4.9 L104,59.1 L66,58.4Z" fill="#7de3c4"/>` + at(TT.HEART, 85, 32, 20, '#ff6fb5') + at(TT.STAR, 122, 22, 6, '#ffd24a') + at(TT.STAR, 128, 42, 4, '#9fd8ff') +
      `<rect x="142" y="2" width="13" height="60" rx="3" fill="#e6eef8" stroke="#9fb7d6" stroke-width="2"/>` + L('M146,8 V56 M151,8 V56', '#9fb7d6', 1.4) + `</g>` +
      `<path d="M14,25 L29,20 L29,44 L14,39Z" fill="#e6eef8" stroke="#9fb7d6" stroke-width="2" stroke-linejoin="round"/>` +
      `<rect x="1" y="21" width="15" height="22" rx="4" fill="#ff8fc7" stroke="#d0569a" stroke-width="2.2"/>` + L('M5,25 V39 M9,25 V39', '#ffffff', 1.6, 'opacity=".6"'));
    const cupArt = svgIcon('0 0 80 100',
      `<path d="M10,14 L70,14 L63,92 Q40,99 17,92Z" fill="#e3f4ff" stroke="#8fbad6" stroke-width="3" stroke-linejoin="round"/>` +
      `<path class="tb-cw" d="M13.5,40 Q40,47 66.5,40 L63,91 Q40,97 17,91Z" fill="#7cc8ff" opacity=".8"/>` +
      `<ellipse cx="40" cy="14" rx="30" ry="5.5" fill="#f4fbff" stroke="#8fbad6" stroke-width="3"/>` +
      L('M21,24 L24,84', '#ffffff', 4.5, 'opacity=".85"') + at(TT.HEART, 47, 66, 18, '#ff8fc7', '#d0569a', 1.5));

    const oBrush = { html: live(brushArt, 'sway'), cls: 'tb-brush', x: 0, y: 0, w: 180, h: 54, grab: [.145, .4] };
    const oTube = { html: live(tubeArt, 'bob'), cls: 'tb-tube', x: 0, y: 0, w: 140, h: 56, grab: [.06, .5] };
    const oCup = { html: live(cupArt, 'float'), cls: 'tb-cup', x: 0, y: 0, w: 64, h: 80, grab: [.5, .2] };
    // hold the tube's nozzle on the bristles: the paste grows bit by bit while it squeezes
    oTube.down = p => { held = 'tube'; tube.classList.remove('glow'); look(p); };
    oTube.move = p => { look(p); nearHead = act.cur === 0 && nearBrushHead(p); tube.classList.toggle('near', nearHead); };
    oTube.up = () => { held = null; nearHead = false; tube.classList.remove('near', 'sq'); return false; };
    oBrush.down = p => { held = 'brush'; brush.classList.remove('glow'); rub = rubber(() => Noise.burst(rnd(3200, 4200), .13, .045, 1.4)); look(p); };
    oBrush.move = (p, d) => { look(p); if (act.cur === 3) overSink = TT.Act.over(p, sink, 26); else brushAt(p, d); };
    oBrush.up = () => { held = null; overSink = false; return false; };
    oCup.down = p => { held = 'cup'; cup.classList.remove('glow'); look(p); };
    // hold the cup to her lips: the water level goes down as she sips
    oCup.move = p => { look(p); nearCup = act.cur === 2 && !done && nearMouth(p, 80); cup.classList.toggle('near', act.cur === 2 && !done && nearMouth(p, 110)); cup.classList.toggle('sip', nearCup); };
    oCup.up = () => { held = null; nearCup = false; cup.classList.remove('near', 'sip'); return false; };
    const brush = TT.Act.tool(stage, oBrush), tube = TT.Act.tool(stage, oTube), cup = TT.Act.tool(stage, oCup);
    const pasteG = brush.querySelector('.tb-paste'), pGhost = brush.querySelector('.tb-pghost'), cupW = cup.querySelector('.tb-cw');

    function look(p) { const q = TT.Act.stageToSvg(svg, p.x, p.y); lookAt(svg, q); }
    // the tube is held just above the bristles (so the paste can be seen growing under its nozzle)
    function nearBrushHead(p) { const h = headPt(), r = brush.getBoundingClientRect(); return Math.hypot(p.x - h.x, p.y - (h.y - squeezeLift())) < Math.max(48, r.width * .22); }
    const squeezeLift = () => Math.max(26, brush.offsetHeight * .75);
    function nearMouth(p, px) { const m = TT.Act.svgToStage(svg, 150, 185); return Math.hypot(p.x - m.x, p.y - m.y) < px; }
    function setPaste(v) { paste = v; pasteG.style.transform = `scale(${v.toFixed(3)})`; }
    function setSip(v) { sip = v; cupW.style.transform = `scaleY(${(1 - .92 * v).toFixed(3)})`; }
    // the bristles (where the tube's nozzle goes) and her mouth, for hints: placed so the faded copy sits exactly where the item will be
    const headPt = () => stagePt(stage, brush, .145, .4);
    const mouthPt = () => TT.Act.svgToStage(svg, 150, 185);
    const tubeTo = () => { const h = headPt(); return { x: h.x + tube.offsetWidth * (.5 - .06), y: h.y - squeezeLift() }; };
    const brushTo = () => { const m = mouthPt(); return { x: m.x + brush.offsetWidth * (.5 - .145), y: m.y + brush.offsetHeight * (.5 - .4) }; };
    const cupTo = () => { const m = mouthPt(); return { x: m.x + cup.offsetWidth * .12, y: m.y + cup.offsetHeight * (.5 - .2) }; };
    const sinkTo = () => { const m = stagePt(stage, sink, .5, .5); return { x: m.x + brush.offsetWidth * (.5 - .145), y: m.y }; };
    const cleanF = () => 1 - teeth.reduce((a, t) => a + t.dirt, 0) / dirt0;
    // things that run every frame: squeezing the tube, sipping
    function frame(dt) {
      if (held === 'tube' && nearHead && paste < 1 && act.cur === 0) {
        tube.classList.add('sq');
        setPaste(Math.min(1, paste + dt * .75));
        if (now() - sqT > 260) { sqT = now(); Noise.burst(600, .2, .035, 1.2); Sfx.tone(260 + paste * 200, .12, 'sine', .05, 0, 1.3); }
        if (paste >= 1) squeezed();
      } else if (held === 'tube') tube.classList.remove('sq');
      // last step: the brush is rinsed under the running tap, then goes back in its place
      if (held === 'brush' && overSink && act.cur === 3 && !done) {
        rinT -= dt;
        if (rinT <= 0) { rinT = .05; const h = headPt(); fly(stage, h.x + rnd(-12, 12), h.y - 50, { dy: 80, dx: rnd(-6, 6), ms: 380 }); Noise.burst(1000, .12, .04, 1); }
        setPaste(Math.max(0, paste - dt * .6));
        if (paste <= 0) { done = true; TT.Act.unhint(); brush.classList.remove('glow'); Sfx.sparkle(); act.step(4); ses.later(shine, 500); }
      }
      if (held === 'cup' && nearCup && !done && act.cur === 2) {
        setSip(Math.min(1, sip + dt / 1.3));
        if (now() - sqT > 320) { sqT = now(); Sfx.tone(380 + sip * 160, .1, 'sine', .05, 0, .8); }
        if (sip >= 1) rinse();
      }
    }
    function emote(e, opt = {}) { const p = TT.Act.svgToStage(svg, 196, 92); return TT.emote(stage, e, p.x, p.y, opt); }

    // step 1 done: a full blob of paste sits on the bristles
    function squeezed() {
      tube.classList.remove('sq'); pGhost.style.opacity = '0'; TT.Act.unhint();
      Sfx.tone(300, .3, 'sine', .1, 0, .55);
      act.step(1); face.flash('happy', 900); tube.classList.add('off');
      ses.later(() => { emote('😁'); brush.classList.add('glow'); prog.set(0); placeBar(); prog.show(true); hintNext(); }, 600);
    }
    function placeBar() { const m = TT.Act.svgToStage(svg, 150, 214); prog.at(m.x, Math.min(m.y + 18, stage.clientHeight * .55)); }

    // step 2: real back-and-forth scrubbing cleans the teeth under the brush and makes foam
    function brushAt(p, d) {
      if (done || act.cur > 1 || !svg.classList.contains('m-open')) return;
      const q = TT.Act.stageToSvg(svg, p.x, p.y);
      if (q.x < 110 || q.x > 190 || q.y < 160 || q.y > 206) return;
      const t = now();
      if (paste < .05) {
        if (t - lastNope > 2600) { lastNope = t; shake(); emote('🧴❓'); Sfx.nope(); tube.classList.add('glow'); }
        return;
      }
      const len = rub.feed(d.dx, d.dy);
      if (!len) return;
      using(brush); face.flash('happy', 600);
      let any = false;
      teeth.forEach(th => {
        if (th.dirt <= 0 || Math.abs(q.x - th.x) > 10 || Math.abs(q.y - th.y) > 11) return;
        any = true;
        th.dirt = Math.max(0, th.dirt - len * .006);
        if (th.bit && th.dirt < .45) dropBit(th);
        if (th.dirt < .03) {
          th.dirt = 0; Sfx.tone(1500 + Math.random() * 400, .1, 'sine', .06);
          const c = toClient(stage, TT.Act.svgToStage(svg, th.x, th.y)); TT.sparkle(c.x, c.y, 5);
        }
        th.g.setAttribute('opacity', th.dirt.toFixed(2));
      });
      // foam builds up the more you scrub
      scrubbed += len;
      while (scrubbed > 9) { scrubbed -= 9; addFoam(q); }
      if (Math.random() < len * .012) fly(stage, p.x + rnd(-10, 10), p.y - 6, { dx: rnd(-50, 50), dy: rnd(-70, -30), ms: 650, cls: 'foamp', ease: 'ease-out' });
      setPaste(Math.max(.35, paste - len * .0004));
      if (any) prog.set(cleanF());
      if (any && teeth.every(th => th.dirt <= 0)) allClean();
    }
    function dropBit(th) {
      const p = TT.Act.svgToStage(svg, th.x, th.y);
      fly(stage, p.x, p.y, { txt: th.kind === 'leaf' ? '🌿' : '•', cls: th.kind === 'leaf' ? 'emo' : 'emo crumbd', dx: rnd(-30, 30), dy: 140, ms: 800 });
      th.bit.remove(); th.bit = null; Sfx.tap();
    }
    function addFoam(q) {
      if (foam.length > 120) return;
      let x, y, r;
      if (Math.random() < .5) { // spills over the lips
        const a = Math.atan2((q.y - 185) / 15, (q.x - 150) / 33) + rnd(-.5, .5);
        x = 150 + Math.cos(a) * rnd(30, 37); y = 185 + Math.sin(a) * rnd(13, 17); r = rnd(2, 4.4);
      } else { x = q.x + rnd(-8, 8); y = q.y + rnd(-6, 6); r = rnd(1.4, 3); }
      const c = el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), class: 'tb-bub bb-in' }, foamG);
      foam.push(c);
    }
    function shake() { svg.classList.remove('shake'); void svg.getBoundingClientRect(); svg.classList.add('shake'); Sfx.tone(380, .12, 'triangle', .06, 0, .8); Sfx.tone(380, .12, 'triangle', .06, .18, .8); }
    function allClean() {
      act.step(2); Sfx.sparkle(); face.flash('happy', 1200); TT.Act.unhint(); prog.set(1);
      ses.later(() => prog.show(false), 500);
      ses.later(() => { emote('🥤', { think: true }); brush.classList.add('off'); cup.classList.remove('off'); cup.classList.add('glow'); hintNext(); }, 700);
    }

    // step 3: swish the water, spit into the sink, then a sparkly smile
    function rinse() {
      done = true; TT.Act.unhint(); Sfx.tone(520, .25, 'sine', .08, 0, .6);
      ses.later(() => {
        cup.classList.remove('sip', 'near'); cup.classList.add('off');
        svg.classList.remove('m-open'); svg.classList.add('m-puff'); face.base(null);
        foamG.style.opacity = '0';
        for (let i = 0; i < 9; i++) ses.later(() => Noise.burst(i % 2 ? 650 : 900, .16, .05, 2), i * 190);
      }, 500);
      ses.later(spit, 2400);
    }
    function spit() {
      svg.classList.remove('m-puff'); svg.classList.add('m-spit');
      foamG.innerHTML = ''; foam = []; foamG.style.opacity = '';
      const m = TT.Act.svgToStage(svg, 150, 191), s = stagePt(stage, sink, .5, .55);
      Sfx.tone(420, .14, 'triangle', .08, 0, .5);
      for (let i = 0; i < 16; i++) ses.later(() => fly(stage, m.x + rnd(-3, 3), m.y, { dx: s.x - m.x + rnd(-12, 12), dy: s.y - m.y, ms: 380 }), i * 28);
      ses.later(() => splash(stage, s.x, s.y, 9), 430);
      ses.later(() => {
        svg.classList.remove('m-spit'); face.base('happy'); setPaste(Math.max(.5, paste));
        done = false; act.step(3); brush.classList.remove('off'); brush.classList.add('glow'); emote('🪥🚰', { think: true }); hintNext();
      }, 1000);
    }
    function shine() {
      svg.classList.remove('m-spit'); svg.classList.add('m-open');
      face.base('happy');
      let s = `<path d="M124,177.5 Q150,173 176,177.5" fill="none" stroke="#ffffff" stroke-width="1.6" opacity=".9"/>`;
      [[133, 175, 4.5], [158, 174, 5.5], [145, 191, 4], [170, 189, 3.5]].forEach(([x, y, k], i) => { s += `<g style="animation-delay:${i * .25}s" class="bb-tw">${at(TT.SPARK, x, y, k, '#ffffff', '#bfe6ff', .8)}</g>`; });
      [[106, 132, 7], [196, 128, 6], [150, 212, 5]].forEach(([x, y, k], i) => { s += `<g style="animation-delay:${i * .3 + .1}s" class="bb-tw">${at(TT.SPARK, x, y, k, '#ffe066', '#f0b400', .8)}</g>`; });
      shineG.innerHTML = s; shineG.classList.remove('bb-fadein'); void shineG.getBoundingClientRect(); shineG.classList.add('bb-fadein');
      emote('🦷✨', { ms: 2300 });
      const p = TT.Act.svgToStage(svg, 150, 160);
      for (let i = 0; i < 5; i++) ses.later(() => TT.floaty(stage, i % 2 ? '💖' : '✨', p.x + rnd(-90, 90), p.y + rnd(-20, 40), 'up'), i * 160);
      TT.Needs.set('teeth', 100);
      act.finish(); let ms = 0; ses.later(() => { ms = TT.Act.recap(stage, ['🧴', '🪥', '🥤', '🚰', '😁']); ses.later(() => A.go(act.back), ms); }, 1200); // own timer, so leaving early never kicks a later visit out
    }

    // tap her face for a giggle
    svg.addEventListener('pointerdown', e => {
      if (!svg.classList.contains('m-open')) return;
      const st = stage.getBoundingClientRect(), q = TT.Act.stageToSvg(svg, e.clientX - st.left, e.clientY - st.top);
      if (Math.hypot((q.x - 150) / 62, (q.y - 135) / 70) < 1) { Sfx.init(); face.flash('giggle', 900); giggle(); TT.floaty(stage, '💗', e.clientX - st.left, e.clientY - st.top, 'up'); }
    });
    // any touch counts as "busy", so the pointing hand only shows when she is left alone
    stage.addEventListener('pointerdown', () => { lastAct = now(); }, true);
    stage.addEventListener('pointermove', e => { if (e.buttons) lastAct = now(); }, true);
    function hintNext() { if (!done) TT.Act.hint(act.cur === 0 ? tube : act.cur === 2 ? cup : brush, stage, act.cur === 0 ? tubeTo : act.cur === 1 ? brushTo : act.cur === 2 ? cupTo : sinkTo); }
    function hintTick() {
      if (!done && !held && now() - lastAct > 4000 && !TT.Guide.cur) { hintNext(); lastAct = now() + 4000; }
      ses.later(hintTick, 500);
    }

    function layout() {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      const land = W > H * 1.05; sec.classList.toggle('land', land);
      if (land) {
        const bw = Math.min(250, W * .21);
        placeTool(brush, oBrush, { w: bw, h: bw * .3, x: W * .06, y: H * .71 });
        placeTool(tube, oTube, { w: bw * .74, h: bw * .74 * .4, x: W * .08, y: H * .85 });
        placeTool(cup, oCup, { w: 90, h: 112, x: W * .78, y: H * .7 });
      } else {
        const bw = Math.min(210, W * .48);
        placeTool(brush, oBrush, { w: bw, h: bw * .3, x: W * .04, y: H * .83 });
        placeTool(tube, oTube, { w: bw * .74, h: bw * .74 * .4, x: W * .56, y: H * .84 });
        placeTool(cup, oCup, { w: 62, h: 78, x: W - 68, y: H * .58 });
      }
    }
    window.addEventListener('resize', () => { if (sec.classList.contains('active')) layout(); });

    A.SCENES.teeth = {
      enter(from) {
        act.back = from === 'sleep' ? 'sleep' : 'house'; overSink = false;
        ses.end(); ses = session();
        done = false; held = null; foam = []; scrubbed = 0; lastNope = -1e9; lastAct = now();
        stage.querySelectorAll('.bb-p,.emote').forEach(x => x.remove());
        svg.setAttribute('class', 'tb-svg m-open');
        foamG.innerHTML = ''; foamG.style.opacity = ''; shineG.innerHTML = '';
        setPaste(0); setSip(0); pGhost.style.opacity = ''; nearHead = nearCup = false; prog.show(false); prog.set(0);
        [brush, tube, cup].forEach(t => t.classList.remove('glow', 'off', 'sq', 'sip', 'near'));
        cup.classList.add('off'); tube.classList.add('glow');
        act.step(0); face.reset(); face.base(null);
        buildMouth(); layout(); dirt0 = teeth.reduce((a, t) => a + t.dirt, 0) || 1;
        ses.loop(frame);
        ses.later(() => { emote('🦷😬', { think: true, ms: 2200 }); face.flash('yuck', 900); }, 500);
        ses.later(() => { if (act.cur === 0 && !held) hintNext(); }, 1400);
        ses.later(hintTick, 500);
      },
      leave() { ses.end(); TT.Act.unhint(); face.reset(); },
      render() { const e = face.cur; face.reset(); face.show(e === undefined ? null : e); },
    };

    TT.css(`
.act.teeth .stage { background-color: #d9f5ea; background-image: linear-gradient(rgba(255,255,255,.85) 3px, transparent 3px), linear-gradient(90deg, rgba(255,255,255,.85) 3px, transparent 3px); background-size: 54px 54px; }
.act.teeth .tb-mirror { position: absolute; left: 4%; right: 4%; top: 1.5%; height: 54%; border-radius: 44px; border: 10px solid #ffc2df; box-shadow: inset 0 0 0 4px #fff, 0 6px 0 rgba(208, 86, 154, .18);
  background: linear-gradient(125deg, #e3f4ff 0 38%, #f9fdff 42% 47%, #e3f4ff 51% 60%, #f4fbff 63% 65%, #dff1ff 68%); }
.act.teeth .tb-svg { position: absolute; left: 0; top: 0; width: 100%; height: 62%; z-index: 2; touch-action: none; }
.act.teeth .tb-counter { position: absolute; left: 0; right: 0; bottom: 0; top: 57%; z-index: 3; background: linear-gradient(#ffffff 0 9px, #ffcfe6 9px 15px, #ffeaf4 15px); box-shadow: 0 -4px 12px rgba(150, 80, 140, .14); }
.act.teeth .tb-sink { position: absolute; z-index: 4; left: 15%; right: 21%; top: 59.5%; height: 15%; border-radius: 50%;
  background: radial-gradient(ellipse at 50% 64%, #cbe8f8 0 44%, #e6f5fd 60%, #ffffff 63%); box-shadow: 0 5px 0 #f0c5dc, inset 0 -6px 0 rgba(150, 190, 220, .25); }
.act.teeth .tb-sink i { position: absolute; left: 50%; top: 60%; width: 18px; height: 9px; margin: -4px -9px; border-radius: 50%; background: #9cb6c8; box-shadow: inset 0 2px 0 #7f98ab; }
.act.teeth.land .tb-mirror { left: 25%; right: 25%; height: 62%; }
.act.teeth.land .tb-svg { height: 73%; }
.act.teeth.land .tb-counter { top: 66%; }
.act.teeth.land .tb-sink { left: 35%; right: 35%; top: 70%; height: 21%; }
.act.teeth .tb-bub { fill: #fff; stroke: #cfe6ff; stroke-width: .7; opacity: .93; }
.act.teeth .tb-foam { transition: opacity .9s; }
.act.teeth .tb-open, .act.teeth .tb-puff, .act.teeth .tb-spit { transition: opacity .3s ease; }
.act.teeth .tb-puff, .act.teeth .tb-spit { opacity: 0; }
.act.teeth .m-puff .tb-open, .act.teeth .m-spit .tb-open { opacity: 0; }
.act.teeth .m-puff .tb-puff, .act.teeth .m-spit .tb-spit { opacity: 1; }
.act.teeth .tb-pghost { transition: opacity .4s ease; }
.act.teeth .tb-cw { transform-box: fill-box; transform-origin: 50% 100%; transition: transform .12s linear; }
.act.teeth .tb-puff .ck { transform-box: fill-box; transform-origin: center; animation: tbPuff .3s ease-in-out infinite alternate; }
.act.teeth .tb-puff .ck2 { animation-delay: -.3s; }
@keyframes tbPuff { from { transform: scale(.86); } to { transform: scale(1.1); } }
.act.teeth .m-spit .tb-head { animation: tbLean .5s ease; }
@keyframes tbLean { 50% { transform: translateY(5px); } }
.act.teeth .shake .tb-head { animation: tbShake .6s ease; }
@keyframes tbShake { 20% { transform: translateX(-5px); } 40% { transform: translateX(5px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
.act.teeth .tb-tube .tb-squirt { opacity: 0; transition: opacity .2s; }
.act.teeth .tb-tube.sq .tb-squirt { opacity: 1; }
.act.teeth .tb-tube.sq .tb-tbody { transform-box: fill-box; transform-origin: 100% 50%; animation: tbSq .7s ease; }
@keyframes tbSq { 45% { transform: scale(.9, .62); } }
.act.teeth .tb-cup svg { transition: transform .3s; transform-origin: 50% 20%; }
.act.teeth .tb-cup.near svg { transform: rotate(-16deg); }
.act.teeth .tb-cup.sip svg { transform: rotate(-38deg); }
.act.teeth .tb-tube.sq .tb-tbody { animation-iteration-count: infinite; }
.act.teeth .tb-brush.use svg { animation: tbJig .1s linear infinite alternate; }
@keyframes tbJig { from { transform: translate(-3px, 1px) rotate(-2deg); } to { transform: translate(3px, -1px) rotate(2deg); } }
.act.teeth .tb-tube.near .tb-tbody { transform-box: fill-box; transform-origin: 100% 50%; transform: scale(.96, .85); transition: transform .2s; }
/* over the brush the tube tips its nozzle down onto the bristles (it turns about the nozzle, under the finger); the paste still drops straight down */
.act.teeth .tb-tube svg { transform-origin: 6% 50%; transition: transform .28s ease; }
.act.teeth .tb-tube.near svg { transform: rotate(-38deg); }
.act.teeth .tb-tube .tb-squirt { transform-box: view-box; transform-origin: 9.6px 32px; transition: opacity .2s, transform .28s ease; }
.act.teeth .tb-tube.near .tb-squirt { transform: rotate(38deg); }
.act .bb-p.crumbd { color: #b0753a; font-size: 34px; }
`);
  })();

  /* =====================================================================
     BATH TIME - she sits in the tub
     fill the tub -> bubble bath -> sponge off the mud -> rinse the soap -> towel dry
     ===================================================================== */
  (function () {
    const act = TT.Act.scene('bath', { back: 'house', steps: ['🚰', '🫧', '🧽', '🚿', '🌀', '✨'] });
    const stage = act.stage, sec = act.sec;
    const OPEN = { cx: 150, cy: 282, rx: 172, ry: 22 }; // the tub's top opening
    const EMPTY = 304, FULL = 272;
    const ybot = x => OPEN.cy + OPEN.ry * Math.sqrt(Math.max(0, 1 - ((x - OPEN.cx) / OPEN.rx) ** 2));
    const rimL = OPEN.cx - OPEN.rx, rimR = OPEN.cx + OPEN.rx;

    const tubBack = E(150, 282, 172, 22, '#e6f4fc', '#b6d4e8', 'stroke-width="3"') + E(150, 289, 150, 13, '#d4eaf7', '') +
      L(`M${rimL},282 A172,22 0 0 1 ${rimR},282`, '#e7b6cf', 15) + L(`M${rimL},282 A172,22 0 0 1 ${rimR},282`, '#ffffff', 10);
    const tubFront = `<path d="M${rimL},282 A172,22 0 0 0 ${rimR},282 L316,372 Q310,404 272,406 L28,406 Q-10,404 -16,372 Z" fill="#ffd1e8" stroke="#d98cb5" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M-12,330 Q150,352 312,330" fill="none" stroke="#ffffff" stroke-width="6" opacity=".7"/>` +
      at(TT.HEART, 150, 362, 34, '#ff8fc7', '#d0569a', 2.5) + at(TT.HEART, 150, 362, 16, '#ffffff', 'none', 0, 'opacity=".5"') +
      L('M4,300 Q2,340 12,372', '#ffffff', 5, 'opacity=".55"') +
      [40, 260].map(x => P(`M${x - 18},402 Q${x - 20},420 ${x - 4},420 L${x + 4},420 Q${x + 20},420 ${x + 18},402Z`, '#ffd24a', '#c99a1e')).join('') +
      L(`M${rimL},282 A172,22 0 0 0 ${rimR},282`, '#e7b6cf', 16) + L(`M${rimL},282 A172,22 0 0 0 ${rimR},282`, '#ffffff', 11);
    const tapArt = `<g class="bt-tapg">` + L('M278,236 L250,236 Q244,236 244,242 L244,247', '#9aa6bd', 10) + L('M278,236 L250,236 Q244,236 244,242 L244,247', '#e8eef8', 6) +
      C(279, 236, 8, '#e8eef8', '#9aa6bd') + `<rect x="259" y="223" width="6" height="11" fill="#c9d2e3" stroke="#9aa6bd" stroke-width="1.6"/>` +
      `<g class="bt-knob">` + [0, 1, 2, 3].map(i => `<ellipse cx="262" cy="212" rx="5" ry="10" transform="rotate(${i * 45} 262 220)" fill="#ff9fd0" stroke="#d0569a" stroke-width="2"/>`).join('') + C(262, 220, 6.5, '#ffffff', '#d0569a') + C(262, 220, 2.5, '#7cc8ff') + `</g>` +
      `<circle class="bt-taphit" cx="262" cy="224" r="31" fill="transparent"/></g>`;

    stage.innerHTML = `<div class="bt-shelf"></div>` + [0, 1, 2, 3].map(() => `<div class="bt-plank"></div>`).join('') +
      `<svg class="bt-svg" viewBox="20 40 260 380" preserveAspectRatio="xMidYMax meet">` +
      `<defs><clipPath id="btBody"><rect x="-200" y="-100" width="700" height="404"/></clipPath><clipPath id="btIn"><ellipse cx="150" cy="282" rx="167" ry="19.5"/></clipPath></defs>` +
      `<g class="bt-tubback">${tubBack}</g><g class="bt-char" clip-path="url(#btBody)"></g><g class="bt-mud"></g><g class="bt-soap"></g><g class="bt-drops"></g>` +
      `<g clip-path="url(#btIn)"><rect class="bt-water" x="-30" y="${EMPTY}" width="360" height="60" fill="#8ad4ff" opacity=".62"/><path class="bt-surf" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".75"/>` +
      `<path class="bt-fullg" d="M-30,${FULL} Q150,${FULL + 7} 330,${FULL}" fill="none" stroke="#3d9fe0" stroke-width="3" stroke-dasharray="7 6"/></g>` +
      `<path class="bt-stream" d="M244,247 L244,300" fill="none" stroke="#8fd3ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="6 5"/>` +
      `<g class="bt-bubs"></g><g class="bt-towel"></g><g class="bt-front">${tubFront}</g>${tapArt}<g class="bt-plug"><path class="bt-chain" d="M38,298 V336" stroke="#8f9bb5" stroke-width="4" stroke-dasharray="4 3" fill="none"/><circle cx="38" cy="346" r="11" fill="#ffe066" stroke="#c99a1e" stroke-width="4"/><circle cx="38" cy="340" r="32" fill="transparent"/></g><g class="bt-shine"></g></svg>`;
    const svg = stage.querySelector('.bt-svg'), charG = svg.querySelector('.bt-char'), mudG = svg.querySelector('.bt-mud'), soapG = svg.querySelector('.bt-soap'),
      water = svg.querySelector('.bt-water'), surf = svg.querySelector('.bt-surf'), stream = svg.querySelector('.bt-stream'), bubG = svg.querySelector('.bt-bubs'),
      towelG = svg.querySelector('.bt-towel'), shineG = svg.querySelector('.bt-shine'), tapG = svg.querySelector('.bt-tapg'),
      knob = svg.querySelector('.bt-knob'), dropsG = svg.querySelector('.bt-drops'), plugG = svg.querySelector('.bt-plug');
    let plugY = null, draining = false;
    const turnRing = document.createElement('div'); turnRing.className = 'bb-turn'; stage.appendChild(turnRing);
    const prog = bar(stage), fullG = svg.querySelector('.bt-fullg');
    const showBar = f => { prog.set(f); prog.show(true); };
    const planks = stage.querySelectorAll('.bt-plank');

    let overMud = false, ses = deadSession, level = EMPTY, filling = false, pouring = false, held = null, lastAct = 0, done = false;
    let tapAng = 0, tapDrag = null, wet = [];
    let soapN = 1, muds = [], soap = [], bubbles = 0, foamAmt = 0, bubDebt = 0, rub, soapDebt = 0, lastGig = 0, nozzle = null, washed = false;
    const waterSnd = Noise.loop(900, .7), showerSnd = Noise.loop(2600, .5);

    // in the bath she wears just her pink swimsuit (the base leotard) and her hair bow
    const bathState = () => Object.assign({}, S(), { outfit: { hairacc: S().outfit.hairacc } });
    const face = faceCtl(e => { charG.innerHTML = TT.renderCharacter(bathState(), { expr: e }); });
    const q = p => TT.Act.stageToSvg(svg, p.x, p.y);
    function emote(e, opt = {}) { const p = TT.Act.svgToStage(svg, 222, 100); return TT.emote(stage, e, p.x, p.y, opt); }

    /* ---------- mud ---------- */
    // spots in character coordinates: [x, y, r] - most important first
    const MUD = [[117, 176, 9], [194, 90, 11], [110, 251, 8.5], [181, 121, 7.5], [190, 251, 8.5], [106, 99, 10.5], [157, 163, 5]];
    function blob(cx, cy, r, seed) {
      const rr = TT.H.rnd(seed), n = 9, pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = r * (.78 + rr() * .42); pts.push([cx + Math.cos(a) * k, cy + Math.sin(a) * k * .9]); }
      const mid = (a, b) => [((a[0] + b[0]) / 2).toFixed(1), ((a[1] + b[1]) / 2).toFixed(1)];
      let d = 'M' + mid(pts[n - 1], pts[0]).join(',');
      for (let i = 0; i < n; i++) d += ` Q${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${mid(pts[i], pts[(i + 1) % n]).join(',')}`;
      return d + 'Z';
    }
    function buildMud() {
      const c = TT.Needs.get('clean'), n = c < 35 ? 7 : c < 65 ? 6 : 4;
      muds = MUD.slice(0, n).map(([x, y, r], i) => ({ x, y, r, dirt: 1, seed: 17 + i * 31 }));
      mudG.innerHTML = muds.map((m, i) => {
        const rr = TT.H.rnd(m.seed + 5);
        return `<g class="bt-m" data-i="${i}"><path d="${blob(m.x, m.y, m.r, m.seed)}" fill="#8b5a2b" stroke="#6b4220" stroke-width="1.2"/>` +
          C(m.x - m.r * .3, m.y - m.r * .25, m.r * .22, '#a9773f') + C(m.x + m.r * .35, m.y + m.r * .2, m.r * .16, '#5e3a1a') + C(m.x + m.r * (rr() - .5), m.y + m.r * .9, m.r * .18, '#8b5a2b') + `</g>`;
      }).join('');
      muds.forEach((m, i) => { m.g = mudG.querySelector(`.bt-m[data-i="${i}"]`); });
    }

    /* ---------- water and bubbles ---------- */
    function drawWater() {
      water.setAttribute('y', level.toFixed(1));
      surf.setAttribute('d', level < EMPTY - .5 ? `M-30,${level.toFixed(1)} Q150,${(level + 7).toFixed(1)} 330,${level.toFixed(1)}` : '');
      stream.setAttribute('d', `M244,247 L244,${Math.max(250, level).toFixed(1)}`);
    }
    function addBubble(x) {
      if (bubbles >= 90) return;
      x = clamp(x, rimL + 14, rimR - 14);
      const y = rnd(level - 5, ybot(x) - 3), r = Math.min(rnd(5, 13), Math.max(4, y - (FULL - 12)));
      const g = el('g', { class: 'bt-b bb-in' }, bubG);
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), fill: '#ffffff', stroke: '#bfe3ff', 'stroke-width': 1.4, opacity: .95 }, g);
      el('circle', { cx: (x - r * .35).toFixed(1), cy: (y - r * .35).toFixed(1), r: (r * .22).toFixed(1), fill: '#e3f4ff' }, g);
      bubbles++;
    }
    // tapping a bubble pops it
    bubG.addEventListener('pointerdown', e => {
      const b = e.target.closest('.bt-b'); if (!b) return;
      e.stopPropagation(); Sfx.init(); Sfx.pop(); bubbles--;
      const st = stage.getBoundingClientRect(), x = e.clientX - st.left, y = e.clientY - st.top;
      for (let i = 0; i < 4; i++) fly(stage, x, y, { cls: 'foamp', dx: rnd(-40, 40), dy: rnd(-40, 10), ms: 400, ease: 'ease-out', scale: .4 });
      b.classList.remove('bb-in'); b.classList.add('bt-popb'); setTimeout(() => b.remove(), 260);
    });

    /* ---------- tools ---------- */
    const bottleArt = svgIcon('0 0 100 100',
      `<rect x="40" y="2" width="20" height="14" rx="4" fill="#c9a7ff" stroke="#9b6bff" stroke-width="2.5"/>` +
      `<path d="M42,16 L58,16 L60,28 Q80,34 80,54 L80,88 Q80,97 70,97 L30,97 Q20,97 20,88 L20,54 Q20,34 40,28Z" fill="#ff9fd0" stroke="#d0569a" stroke-width="3" stroke-linejoin="round"/>` +
      `<rect x="28" y="52" width="44" height="32" rx="11" fill="#ffffff"/>` + C(42, 70, 7, '#bfe6ff', '#7cc8ff') + C(56, 62, 5, '#e3f4ff', '#7cc8ff') + C(57, 75, 4, '#e3f4ff', '#7cc8ff') +
      L('M27,42 L26,86', '#ffffff', 4, 'opacity=".55"'));
    const spongeArt = svgIcon('0 0 100 100',
      `<rect x="8" y="24" width="84" height="58" rx="17" fill="#ffd84a" stroke="#d4a017" stroke-width="3"/>` +
      `<path d="M8,62 L92,62 L92,66 Q92,82 76,82 L24,82 Q8,82 8,66Z" fill="#7de3a0" stroke="#3fae6a" stroke-width="3" stroke-linejoin="round"/>` +
      [[26, 38, 4], [44, 46, 3], [62, 36, 4.5], [76, 50, 3], [34, 54, 2.6], [56, 54, 2.4]].map(([x, y, r]) => C(x, y, r, '#f0b92a')).join('') +
      C(30, 22, 7, '#ffffff', '#cfe6ff') + C(42, 18, 5, '#ffffff', '#cfe6ff') + C(70, 21, 6, '#ffffff', '#cfe6ff'));
    const showerArt = svgIcon('0 0 100 100',
      L('M60,36 L90,94', '#8f9bb5', 16) + L('M60,36 L90,94', '#e8eef8', 10) +
      `<path d="M12,42 Q12,12 46,12 Q80,12 80,42 Z" fill="#e8eef8" stroke="#8f9bb5" stroke-width="3" stroke-linejoin="round"/>` +
      E(46, 42, 35, 8, '#cfd8e8', '#8f9bb5', 'stroke-width="3"') +
      [-24, -12, 0, 12, 24].map(dx => C(46 + dx, 43, 1.8, '#6b7894')).join('') + L('M24,30 Q30,20 42,18', '#ffffff', 4, 'opacity=".8"'));
    const towelArt = svgIcon('0 0 100 100',
      `<rect x="6" y="30" width="88" height="58" rx="16" fill="#ff9fd0" stroke="#d0569a" stroke-width="3"/>` +
      `<rect x="6" y="46" width="88" height="7" fill="#ffffff" opacity=".9"/><rect x="6" y="64" width="88" height="5" fill="#c9a7ff"/>` +
      `<path d="M10,32 Q50,18 90,32 L90,42 Q50,30 10,42Z" fill="#ffb8dc" stroke="#d0569a" stroke-width="3" stroke-linejoin="round"/>` +
      [16, 30, 44, 58, 72, 86].map(x => C(x, 88, 3.4, '#ff9fd0', '#d0569a', 'stroke-width="1.6"')).join(''));
    const duckArt = svgIcon('0 0 100 100',
      `<path d="M10,56 Q16,64 24,62 Q22,92 56,92 Q90,92 92,66 Q93,52 80,50 Q70,58 54,56 Q34,56 10,56Z" fill="#ffd84a" stroke="#d4a017" stroke-width="3" stroke-linejoin="round"/>` +
      C(68, 34, 19, '#ffd84a', '#d4a017', 'stroke-width="3"') +
      `<path d="M84,36 Q99,36 98,42 Q94,48 82,44Z" fill="#ff9a3c" stroke="#d4701a" stroke-width="2.5" stroke-linejoin="round"/>` +
      C(73, 30, 3.6, '#2b2330') + C(74.2, 28.8, 1.2, '#ffffff') + E(62, 40, 5, 3, '#ff9fb1', '', 'opacity=".7"') +
      `<path d="M38,66 Q52,58 64,70 Q50,80 38,66Z" fill="#ffe680" stroke="#d4a017" stroke-width="2.4" stroke-linejoin="round"/>`);

    const oBottle = { html: live(bottleArt, 'bob'), cls: 'bt-bottle', x: 0, y: 0, w: 80, h: 80, grab: [.5, .58] };
    const oSponge = { html: live(spongeArt, 'bob'), cls: 'bt-sponge', x: 0, y: 0, w: 80, h: 80, grab: [.5, .55] };
    const oShower = { html: live(showerArt, 'sway'), cls: 'bt-shower', x: 0, y: 0, w: 80, h: 80, grab: [.46, .3] };
    const oTowel = { html: live(towelArt, 'float'), cls: 'bt-towelt', x: 0, y: 0, w: 80, h: 80, grab: [.5, .55] };
    const oDuck = { html: live(duckArt, 'float'), cls: 'bt-duck', x: 0, y: 0, w: 64, h: 64, grab: [.55, .6] };

    // step 2: tip the bottle over the water
    oBottle.down = () => { held = 'bottle'; bottle.classList.remove('glow'); };
    oBottle.move = p => { const c = q(p); lookAt(svg, c); const over = level < EMPTY - 4 && c.x > rimL && c.x < rimR && c.y > 120 && c.y < 300; setPour(over, p); };
    oBottle.up = () => { held = null; setPour(false); return false; };
    // step 3: scrub the mud off with the sponge
    oSponge.down = () => { held = 'sponge'; sponge.classList.remove('glow'); rub = rubber(() => { if (overMud) Noise.burst(rnd(1000, 1400), .16, .06, 1.2); }); };
    oSponge.move = (p, d) => { const c = q(p); lookAt(svg, c); spongeAt(c, d); };
    oSponge.up = () => { held = null; return false; };
    // step 4: the shower rinses the soap away (handled every frame while held)
    oShower.down = p => { held = 'shower'; shower.classList.remove('glow'); shower.classList.add('use'); nozzle = p; };
    oShower.move = p => { nozzle = p; lookAt(svg, q(p)); };
    oShower.up = () => { held = null; nozzle = null; shower.classList.remove('use'); showerSnd.stop(); return false; };
    // step 5: wrap her in the towel
    oTowel.down = () => { held = 'towel'; towel.classList.remove('glow'); };
    oTowel.move = (p, d) => { const c = q(p); lookAt(svg, c); towelAt(c, d); };
    oTowel.up = () => { held = null; return false; };
    // any time: the rubber duck squeaks when tapped and floats on the water
    let duckDown = null;
    oDuck.down = p => { held = 'duck'; duckDown = p; duck.classList.remove('float'); };
    oDuck.move = p => { if (duckDown && Math.hypot(p.x - duckDown.x, p.y - duckDown.y) > 12) duckDown = null; };
    oDuck.up = p => {
      held = null;
      if (duckDown) { duckDown = null; squeak(); return false; }
      const c = q(p);
      if (level < EMPTY - 8 && c.x > rimL + 20 && c.x < rimR - 20 && c.y > level - 40 && c.y < 312) {
        duck.classList.add('float'); Noise.burst(900, .2, .05); squeak(); if (Math.random() < .6) emote('🦆💛'); return true;
      }
      return false;
    };
    const bottle = TT.Act.tool(stage, oBottle), sponge = TT.Act.tool(stage, oSponge), shower = TT.Act.tool(stage, oShower), towel = TT.Act.tool(stage, oTowel), duck = TT.Act.tool(stage, oDuck);
    const STEP_TOOL = [null, bottle, sponge, shower, plugG, towel];

    function squeak() {
      Sfx.tone(1250, .12, 'square', .035, 0, 1.45); Sfx.tone(1650, .1, 'square', .03, .13, .7);
      duck.classList.remove('sq'); void duck.offsetWidth; duck.classList.add('sq');
      face.flash('happy', 700);
    }
    function setPour(on, p) {
      pouring = on; bottle.classList.toggle('tip', on);
      if (on) { const s = bottle.offsetWidth / 100; nozzle = { x: p.x - 47 * s, y: p.y + 22 * s }; }
    }
    function spongeAt(c, d) {
      if (act.cur !== 2) return;
      const m = muds.find(m => m.dirt > 0 && Math.hypot(c.x - m.x, c.y - m.y) < m.r + 13);
      overMud = !!m;
      const len = rub.feed(d.dx, d.dy), t = now();
      if (!m || !len) return;
      using(sponge);
      m.dirt = Math.max(0, m.dirt - len * .0065);
      m.g.style.opacity = (m.dirt * .9 + (m.dirt > 0 ? .1 : 0)).toFixed(2);
      showBar(1 - muds.reduce((a, q) => a + q.dirt, 0) / muds.length);
      soapDebt += len;
      while (soapDebt > 14) { soapDebt -= 14; addSoap(m.x + rnd(-m.r, m.r), m.y + rnd(-m.r, m.r) * .8); }
      if (t - lastGig > 1600 && Math.random() < .03) { lastGig = t; face.flash('giggle', 800); giggle(); if (Math.random() < .5) emote('😆'); }
      if (m.dirt <= 0) {
        const mg = m.g; mg.style.opacity = '0'; setTimeout(() => mg.remove(), 450); for (let i = 0; i < 3; i++) addSoap(m.x + rnd(-4, 4), m.y + rnd(-3, 3));
        const p = toClient(stage, TT.Act.svgToStage(svg, m.x, m.y)); TT.sparkle(p.x, p.y, 7); Sfx.tone(1500, .1, 'sine', .07);
        if (muds.every(m => m.dirt <= 0)) {
          act.step(3); Sfx.sparkle(); face.flash('happy', 1000); TT.Act.unhint(); soapN = soap.length || 1; showBar(0);
          ses.later(() => { emote('🚿', { think: true }); shower.classList.remove('off'); shower.classList.add('glow'); }, 700);
        }
      }
    }
    function addSoap(x, y) {
      if (soap.length > 140) return;
      const r = rnd(2.8, 5.6);
      soap.push({ x, y, life: 1, el: el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: r.toFixed(1), class: 'bt-sp bb-in' }, soapG) });
    }
    // after the shower she is dripping wet: little drops all over that the towel soaks up
    const WET = [[150, 92], [112, 128], [190, 124], [128, 176], [176, 182], [108, 236], [194, 234], [150, 252]];
    function addDrops() {
      dropsG.innerHTML = WET.map(([x, y], i) => `<g class="bb-fadein" style="animation-delay:${(i * .08).toFixed(2)}s"><g class="bt-dropw" style="animation-delay:${(i * .21).toFixed(2)}s"><path d="M${x},${y - 8} Q${x + 6},${y + 1} ${x},${y + 5} Q${x - 6},${y + 1} ${x},${y - 8}Z" fill="#8fd3ff" stroke="#4aa6e0" stroke-width="1.4"/>${C(x - 1.8, y - 1, 1.4, '#ffffff')}</g></g>`).join('');
      wet = WET.map(([x, y], i) => ({ x, y, w: 1, el: dropsG.children[i] }));
    }
    function towelAt(c, d) {
      if (act.cur !== 5 || done || !wet.length) return;
      const len = Math.hypot(d.dx, d.dy); if (len < .5) return;
      let any = false;
      wet.forEach(w => {
        if (w.w <= 0 || Math.hypot(c.x - w.x, c.y - w.y) > 34) return;
        any = true; w.w = Math.max(0, w.w - len * .018); w.el.setAttribute('opacity', Math.max(0, w.w).toFixed(2));
        if (w.w <= 0) { const we = w.el; we.style.transition = 'opacity .3s'; we.style.opacity = '0'; setTimeout(() => we.remove(), 320); const p = toClient(stage, TT.Act.svgToStage(svg, w.x, w.y)); TT.sparkle(p.x, p.y, 5); Sfx.tone(1400 + Math.random() * 300, .08, 'sine', .05); }
      });
      if (!any) return;
      using(towel, 220);
      if (Math.random() < .08) Noise.burst(rnd(500, 800), .16, .04, .8);
      if (now() - lastGig > 1500 && Math.random() < .05) { lastGig = now(); face.flash('giggle', 800); giggle(); }
      wet = wet.filter(w => w.w > 0);
      showBar(1 - wet.reduce((a, w) => a + w.w, 0) / WET.length);
      if (!wet.length) dry();
    }
    function dry() {
      done = true; towel.classList.add('bb-hide'); TT.Act.unhint(); showBar(1); setTimeout(() => prog.show(false), 500);
      towelG.classList.remove('bb-fadein'); void towelG.getBoundingClientRect(); towelG.classList.add('bb-fadein');
      // terry bumps sit behind the towel so only a soft scalloped edge peeks out
      const bumps = [[86, 136], [93, 115], [106, 99], [122, 89], [140, 84], [160, 84], [178, 89], [194, 99], [207, 115], [214, 136], [104, 256], [116, 256], [184, 256], [196, 256]]
        .map(([x, y]) => C(x, y, 6, '#ffb8dc', '#d0569a', 'stroke-width="1.8"')).join('');
      towelG.innerHTML = `<g class="bt-wrap">` + bumps +
        P('M82,142 C72,40 228,40 218,142 C206,104 186,84 150,82 C114,84 94,104 82,142Z', '#ff9fd0', '#d0569a', 'stroke-width="3"') +
        P('M82,128 C70,172 78,224 98,256 L124,256 C108,220 100,176 98,128Z', '#ff9fd0', '#d0569a', 'stroke-width="3"') +
        P('M218,128 C230,172 222,224 202,256 L176,256 C192,220 200,176 202,128Z', '#ff9fd0', '#d0569a', 'stroke-width="3"') +
        L('M92,96 Q150,58 208,96', '#ffffff', 6, 'opacity=".85"') + L('M90,112 Q150,76 210,112', '#c9a7ff', 4) + `</g>`;
      face.base('giggle');
      for (let i = 0; i < 8; i++) ses.later(() => Noise.burst(rnd(500, 800), .2, .05, .8), i * 200);
      ses.later(() => { towelG.firstChild && towelG.firstChild.classList.add('off'); }, 1600);
      ses.later(() => {
        towelG.innerHTML = ''; towel.reset(); towel.classList.remove('bb-hide'); towel.classList.add('off');
        face.base('love');
        let s = '';
        [[92, 92, 8], [212, 110, 7], [96, 210, 6], [206, 214, 7], [150, 52, 6], [124, 128, 4], [182, 168, 4]].forEach(([x, y, k], i) => { s += `<g style="animation-delay:${i * .17}s" class="bb-tw">${at(TT.SPARK, x, y, k, i % 2 ? '#ffffff' : '#ffe066', '#f0b400', .8)}</g>`; });
        shineG.innerHTML = s; shineG.classList.remove('bb-fadein'); void shineG.getBoundingClientRect(); shineG.classList.add('bb-fadein');
        emote('🛁💖', { ms: 2300 });
        const p = TT.Act.svgToStage(svg, 150, 150);
        for (let i = 0; i < 6; i++) ses.later(() => TT.floaty(stage, i % 2 ? '💖' : '✨', p.x + rnd(-110, 110), p.y + rnd(-30, 60), 'up'), i * 150);
        TT.Needs.set('clean', 100);
        act.finish(); ses.later(() => { const ms = TT.Act.recap(stage, ['🚰', '🫧', '🧽', '🚿', '🌀', '✨']); ses.later(() => A.go(act.back), ms); }, 1200); // own timer, so leaving early never kicks a later visit out
      }, 2000);
    }

    // turn the tap's knob round with your finger: the more it turns, the faster the water runs
    const knobC = () => TT.Act.svgToStage(svg, 262, 220);
    function setKnob(a, smooth) { tapAng = a; knob.style.transition = smooth ? 'transform .6s ease' : 'none'; knob.style.transform = `rotate(${(-a).toFixed(1)}deg)`; }
    tapG.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation(); Sfx.init(); lastAct = now(); TT.Act.unhint();
      if (act.cur !== 0 || done) { react(tapG, 'wig', 500); Sfx.tone(700, .05, 'triangle', .04); return; }
      try { tapG.setPointerCapture(e.pointerId); } catch (_) { }
      tapG.classList.remove('glow');
      const st = stage.getBoundingClientRect(), k = knobC();
      tapDrag = { a: Math.atan2(e.clientY - st.top - k.y, e.clientX - st.left - k.x), x: e.clientX, y: e.clientY, tick: 0 };
    });
    tapG.addEventListener('pointermove', e => {
      if (!tapDrag || act.cur !== 0) return;
      lastAct = now();
      const st = stage.getBoundingClientRect(), k = knobC(), px = e.clientX - st.left - k.x, py = e.clientY - st.top - k.y;
      const a = Math.atan2(py, px);
      let da = a - tapDrag.a; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI; tapDrag.a = a;
      // close to the middle the angle jumps about, so a sideways slide counts instead
      let turn = Math.hypot(px, py) > 10 ? Math.abs(da) * 57.3 : Math.hypot(e.clientX - tapDrag.x, e.clientY - tapDrag.y) * .8;
      tapDrag.x = e.clientX; tapDrag.y = e.clientY;
      turn = Math.min(30, turn);
      if (!turn) return;
      setKnob(Math.min(110, tapAng + turn));
      tapDrag.tick += turn; if (tapDrag.tick > 22) { tapDrag.tick = 0; Sfx.tone(rnd(1100, 1300), .025, 'square', .03); }
      if (tapAng > 18 && !filling) { filling = true; tapG.classList.add('on'); turnRing.classList.remove('on'); face.flash('surprised', 600); TT.Act.unhint(); }
    });
    const tapUp = () => { tapDrag = null; };
    tapG.addEventListener('pointerup', tapUp); tapG.addEventListener('pointercancel', tapUp);
    // pull the plug up by its chain to let the water out
    const plugTo = () => TT.Act.svgToStage(svg, 38, 268);
    plugG.addEventListener('pointerdown', e => {
      if (act.cur !== 4 || draining) return;
      e.preventDefault(); e.stopPropagation(); Sfx.init(); TT.Act.unhint(); plugG.classList.remove('glow'); plugG.style.transition = '';
      try { plugG.setPointerCapture(e.pointerId); } catch (_) { } plugY = e.clientY;
    });
    plugG.addEventListener('pointermove', e => {
      if (plugY === null) return;
      const st = stage.getBoundingClientRect(), k = Math.abs(TT.Act.stageToSvg(svg, 0, 100).y - TT.Act.stageToSvg(svg, 0, 0).y) / 100, up = clamp((plugY - e.clientY) * k, 0, 60);
      plugG.style.transform = `translateY(${-up.toFixed(1)}px)`;
      if (up > 42) { plugY = null; draining = true; Sfx.pop(); Sfx.tone(220, .3, 'sine', .1, 0, 1.8); plugG.classList.remove('on'); face.flash('surprised', 700); }
    });
    const plugUp = () => { if (plugY === null) return; plugY = null; plugG.style.transition = 'transform .3s ease'; plugG.style.transform = ''; };
    plugG.addEventListener('pointerup', plugUp); plugG.addEventListener('pointercancel', plugUp);
    function stopFill() { filling = false; tapG.classList.remove('on'); waterSnd.stop(); setKnob(0, true); }
    // tap her face for a giggle
    svg.addEventListener('pointerdown', e => {
      if (done || held) return;
      const st = stage.getBoundingClientRect(), c = TT.Act.stageToSvg(svg, e.clientX - st.left, e.clientY - st.top);
      if (Math.hypot((c.x - 150) / 62, (c.y - 135) / 70) < 1) { Sfx.init(); face.flash('giggle', 900); giggle(); TT.floaty(stage, '💗', e.clientX - st.left, e.clientY - st.top, 'up'); }
    });
    stage.addEventListener('pointerdown', () => { lastAct = now(); }, true);
    stage.addEventListener('pointermove', e => { if (e.buttons) lastAct = now(); }, true);

    // everything that runs over time: filling, pouring, the shower, little bubbles floating up
    let dropT = 0, glugT = 0, floatT = 0;
    function frame(dt, t) {
      if (filling) {
        const rate = Math.min(1, tapAng / 80);
        waterSnd.vol(.025 + .05 * rate); stream.classList.add('on'); stream.style.strokeWidth = (2.5 + 3 * rate).toFixed(1);
        if (level > FULL) {
          level = Math.max(FULL, level - dt * 9 * rate); drawWater(); face.show('happy');
          showBar((EMPTY - level) / (EMPTY - FULL));
          if (level <= FULL && act.cur === 0) {
            stopFill(); act.step(1); Sfx.sparkle(); face.base(null); fullG.classList.remove('on'); showBar(0);
            ses.later(() => { emote('😊'); bottle.classList.remove('off'); bottle.classList.add('glow'); }, 400);
          }
        }
        if (Math.random() < dt * 8) { const p = TT.Act.svgToStage(svg, 244, level); fly(stage, p.x, p.y, { dx: rnd(-26, 26), dy: rnd(-26, -8), ms: 320, ease: 'ease-out' }); }
      } else stream.classList.remove('on');

      if (pouring && held === 'bottle' && nozzle) {
        dropT -= dt; glugT -= dt;
        if (dropT <= 0) { dropT = .06; const lv = TT.Act.svgToStage(svg, 0, level).y; fly(stage, nozzle.x + rnd(-3, 3), nozzle.y, { cls: 'pinkdrop', dy: Math.max(30, lv - nozzle.y), ms: 420 }); }
        if (glugT <= 0) { glugT = .32; Sfx.tone(rnd(260, 330), .12, 'sine', .07, 0, .7); }
        const nx = q(nozzle).x;
        foamAmt += dt * .34; bubDebt += dt * 18; if (act.cur === 1) showBar(foamAmt);
        while (bubDebt > 1) { bubDebt--; addBubble(Math.random() < .65 ? nx + rnd(-60, 60) : rnd(rimL, rimR)); }
        if (foamAmt >= 1 && act.cur === 1) {
          act.step(2); Sfx.sparkle(); face.flash('love', 1200); TT.Act.unhint(); showBar(0);
          ses.later(() => { emote('🫧😍'); sponge.classList.remove('off'); sponge.classList.add('glow'); }, 600);
        }
      }

      if (held === 'shower' && nozzle) {
        const s = shower.offsetWidth / 100, nz = { x: nozzle.x, y: nozzle.y + 14 * s };
        showerSnd.vol(.045);
        dropT -= dt;
        if (dropT <= 0) { dropT = .035; for (let i = 0; i < 2; i++) fly(stage, nz.x + rnd(-30, 30) * s, nz.y, { dy: rnd(170, 240), ms: rnd(450, 600), ease: 'linear' }); }
        if (act.cur === 3) {
          const c = q(nz);
          soap = soap.filter(b => {
            if (Math.abs(b.x - c.x) < 24 && b.y > c.y - 4) { b.life -= dt * 1.5; b.el.setAttribute('opacity', Math.max(0, b.life).toFixed(2)); }
            if (b.life > 0) return true;
            b.el.remove(); return false;
          });
          if (!washed && soap.some(b => b.life < 1)) { washed = true; face.flash('happy', 1500); emote('💦😊'); }
          showBar(1 - soap.reduce((a, b) => a + Math.max(0, b.life), 0) / soapN);
          if (!soap.length) {
            act.step(4); Sfx.sparkle(); face.flash('happy', 1000); TT.Act.unhint(); prog.show(false);
            [bottle, sponge, shower].forEach(t => t.classList.add('off'));
            ses.later(() => { emote('🛁🌀', { think: true }); plugG.classList.add('on', 'glow'); TT.Act.hint(plugG, stage, plugTo); }, 600);
          }
        }
      }

      // plug out: the water swirls away and takes the bubbles with it
      if (draining) {
        level = Math.min(EMPTY, level + dt * 16); drawWater(); waterSnd.vol(.05);
        if (bubG.children.length && Math.random() < .7) { bubG.children[Math.floor(Math.random() * bubG.children.length)].remove(); bubbles--; }
        if (level >= EMPTY) {
          draining = false; waterSnd.stop(); bubG.innerHTML = ''; bubbles = 0; Sfx.tone(300, .4, 'sine', .08, 0, .4);
          act.step(5); addDrops(); showBar(0);
          ses.later(() => { emote('🥶', { think: true }); towel.classList.remove('off'); towel.classList.add('glow'); }, 500);
        }
      }

      // little bubbles drift up from the foam
      floatT -= dt;
      if (floatT <= 0) { floatT = rnd(1.1, 2.2); const b = bubbles > 8 && bubG.children[Math.floor(Math.random() * bubG.children.length)]; if (b) { const r = b.getBoundingClientRect(), st = stage.getBoundingClientRect(); TT.floaty(stage, '🫧', r.left - st.left + r.width / 2, r.top - st.top, 'up'); } }
    }

    // hints: point at the next thing when she is left alone for a bit
    function hintTick() {
      if (!done && !held && !filling && now() - lastAct > 4000) {
        const tgt = act.cur === 0 ? knob : STEP_TOOL[act.cur];
        const dest = [
          // the knob: a curve round to the left shows a twist
          () => TT.Act.svgToStage(svg, 222, 240),
          () => TT.Act.svgToStage(svg, 232, 262),
          () => { const m = muds.find(q => q.dirt > .05); return m ? TT.Act.svgToStage(svg, m.x, m.y) : null; },
          () => { const b = soap.find(q => q.life > 0), p = TT.Act.svgToStage(svg, b ? b.x : 150, b ? b.y - 40 : 150); return { x: p.x + shower.offsetWidth * .04, y: p.y + shower.offsetHeight * .2 }; },
          plugTo,
          () => { const w = wet.find(q => q.w > 0); return TT.Act.svgToStage(svg, w ? w.x : 150, w ? w.y : 150); }][act.cur];
        if (tgt) { if (act.cur === 0) { TT.Act.hint(tgt, stage); tapG.classList.add('glow'); turnRing.classList.add('on'); } else TT.Act.hint(tgt, stage, dest); }
        lastAct = now() + 4000;
      }
      ses.later(hintTick, 500);
    }

    function layout() {
      const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
      const land = W > H * 1.05; sec.classList.toggle('land', land);
      const tools = [[bottle, oBottle], [sponge, oSponge], [shower, oShower], [towel, oTowel]];
      if (land) {
        const w = Math.min(112, H * .15), sx = [W * .045, W * .045, W - W * .045 - w, W - W * .045 - w], sy = [H * .22, H * .5, H * .22, H * .5];
        tools.forEach(([t, o], i) => {
          placeTool(t, o, { w, h: w, x: sx[i], y: sy[i] });
          Object.assign(planks[i].style, { left: (sx[i] - 12) + 'px', width: (w + 24) + 'px', top: (sy[i] + w - 6) + 'px' });
        });
      } else {
        const shelf = Math.max(104, H * .14), slot = W / 4, w = Math.min(84, slot - 14);
        tools.forEach(([t, o], i) => placeTool(t, o, { w, h: w, x: slot * i + (slot - w) / 2, y: H - shelf + (shelf - w) / 2 - 6 }));
      }
      // the "turn me" ring round the tap's knob
      const k = TT.Act.svgToStage(svg, 262, 220), k2 = TT.Act.svgToStage(svg, 262 + 30, 220), rr = Math.max(34, k2.x - k.x);
      Object.assign(turnRing.style, { left: (k.x - rr) + 'px', top: (k.y - rr) + 'px', width: rr * 2 + 'px', height: rr * 2 + 'px' });
      const bp = TT.Act.svgToStage(svg, 150, 392); prog.at(bp.x, bp.y);
      // the duck waits on the rim of the tub
      const dw = land ? 84 : 66, rp = TT.Act.svgToStage(svg, land ? 6 : 48, 290);
      duck.classList.remove('float');
      placeTool(duck, oDuck, { w: dw, h: dw, x: rp.x - dw / 2, y: rp.y - dw * .82 });
    }
    window.addEventListener('resize', () => { if (sec.classList.contains('active')) layout(); });

    A.SCENES.bath = {
      enter() {
        ses.end(); ses = session();
        done = false; held = null; filling = false; pouring = false; washed = false; nozzle = null;
        draining = false; plugY = null; plugG.classList.remove('on', 'glow'); plugG.style.transform = '';
        level = EMPTY; foamAmt = 0; bubDebt = 0; bubbles = 0; soap = []; soapDebt = 0; lastAct = now();
        stage.querySelectorAll('.bb-p,.emote').forEach(x => x.remove());
        bubG.innerHTML = ''; soapG.innerHTML = ''; towelG.innerHTML = ''; shineG.innerHTML = ''; dropsG.innerHTML = ''; wet = [];
        tapDrag = null; setKnob(0); tapG.classList.remove('on', 'glow'); stream.classList.remove('on'); turnRing.classList.remove('on');
        fullG.classList.add('on'); prog.show(false); prog.set(0); soapN = 1;
        [bottle, sponge, shower, towel, duck].forEach(t => t.classList.remove('glow', 'off', 'tip', 'float', 'bb-hide'));
        [bottle, sponge, shower, towel].forEach(t => t.classList.add('off'));
        act.step(0); face.reset(); face.base(null);
        buildMud(); drawWater();
        // layout needs the svg measured (the scene has just become visible)
        layout(); requestAnimationFrame(layout);
        ses.loop(frame);
        ses.later(() => { emote('🛁', { think: true, ms: 2200 }); tapG.classList.add('glow'); turnRing.classList.add('on'); }, 600);
        ses.later(() => { if (act.cur === 0 && !filling && !tapDrag) TT.Act.hint(knob, stage); }, 1600);
        ses.later(hintTick, 500);
      },
      leave() { ses.end(); filling = false; draining = false; tapDrag = null; waterSnd.stop(); showerSnd.stop(); TT.Act.unhint(); face.reset(); },
      render() { const e = face.cur; face.reset(); face.show(e === undefined ? null : e); },
    };

    TT.css(`
.act.bath .stage { background-color: #efe5ff; background-image: linear-gradient(to top, #ffd6ea 0 13%, #f5b9d6 13% calc(13% + 5px), transparent calc(13% + 5px)), linear-gradient(rgba(255,255,255,.85) 3px, transparent 3px), linear-gradient(90deg, rgba(255,255,255,.85) 3px, transparent 3px); background-size: auto, 56px 56px, 56px 56px; }
.act.bath .bt-svg { position: absolute; left: 0; top: 0; width: 100%; height: calc(100% - max(104px, 14%)); z-index: 2; overflow: visible; touch-action: none; }
.act.bath.land .bt-svg { height: 100%; }
.act.bath .bt-shelf { position: absolute; left: 0; right: 0; bottom: 0; height: max(104px, 14%); background: linear-gradient(#ffffff 0 10px, #ffcfe6 10px 16px, #ffeaf4 16px); box-shadow: 0 -4px 12px rgba(150, 80, 140, .14); z-index: 3; }
.act.bath.land .bt-shelf { display: none; }
.act.bath .bt-plank { display: none; position: absolute; height: 16px; border-radius: 8px; background: #ffffff; box-shadow: 0 5px 0 #f0c5dc; z-index: 3; }
.act.bath.land .bt-plank { display: block; }
.act.bath .bt-tapg { cursor: pointer; }
.act.bath .bt-plug { opacity: 0; pointer-events: none; transition: opacity .4s ease; } .act.bath .bt-plug.on { opacity: 1; pointer-events: auto; cursor: grab; }
@media (max-width: 430px) { .act.bath .steps { gap: 6px; margin-left: 2px; } .act.bath .steps i { width: 40px; height: 40px; font-size: 21px; } }
.act.bath .bt-knob { transform-box: fill-box; transform-origin: 50% 70%; }
.act.bath .bt-tapg.glow .bt-knob { animation: btGlow 1s ease-in-out infinite; }
@keyframes btGlow { 50% { scale: 1.25; } }
.act.bath .bt-tapg.wig { animation: btWig .45s ease; transform-box: fill-box; transform-origin: 50% 50%; }
@keyframes btWig { 30% { rotate: -6deg; } 70% { rotate: 5deg; } }
.act.bath .bt-stream { opacity: 0; transition: opacity .2s; }
.act.bath .bt-stream.on { opacity: .9; animation: btFlow .25s linear infinite; }
.act.bath .bt-dropw { transform-box: fill-box; transform-origin: 50% 100%; animation: btDrip 1.6s ease-in-out infinite; }
@keyframes btDrip { 50% { transform: translateY(3px) scale(.9, 1.12); } }
.act.bath .bt-sponge.use svg { animation: btSquash .14s ease-in-out infinite alternate; }
@keyframes btSquash { to { transform: scale(1.1, .84); } }
.act.bath .bt-shower.use svg { animation: btShake .09s linear infinite alternate; }
@keyframes btShake { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
.act.bath .bt-towelt.use svg { animation: btTowel .16s ease-in-out infinite alternate; }
@keyframes btTowel { from { transform: rotate(-8deg) scale(1.05, .95); } to { transform: rotate(8deg) scale(.95, 1.05); } }
.lowfx .act.bath .bt-dropw { animation: none; }
@keyframes btFlow { to { stroke-dashoffset: -11; } }
.act.bath .bt-sp { fill: #fff; stroke: #cfe6ff; stroke-width: .8; }
.act.bath .bt-b { cursor: pointer; }
.act.bath .bt-m { transition: opacity .2s linear; }
.act.bath .bt-fullg { opacity: 0; transition: opacity .5s ease; }
.act.bath .bt-fullg.on { opacity: .6; }
.act.bath .bt-popb { transform-box: fill-box; transform-origin: center; animation: btPop .25s ease-out forwards; }
@keyframes btPop { to { transform: scale(1.5); opacity: 0; } }
.act.bath .bt-wrap { transform-box: fill-box; transform-origin: 50% 30%; animation: btRub .25s ease-in-out infinite alternate; transition: opacity .4s; }
.act.bath .bt-wrap.off { opacity: 0; }
@keyframes btRub { from { transform: translateX(-4px) rotate(-2deg); } to { transform: translateX(4px) rotate(2deg); } }
.act.bath .bt-bottle svg { transition: transform .25s; transform-origin: 50% 58%; }
.act.bath .bt-bottle.tip svg { transform: rotate(-115deg); }
.act.bath .bt-duck.sq svg { animation: btSq .3s ease; }
@keyframes btSq { 40% { transform: scale(1.12, .82); } }
`);
  })();
})(window.TT);
