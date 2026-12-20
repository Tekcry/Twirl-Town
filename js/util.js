/* Twirl Town - shared helpers: colours, SVG defs, patterns, shapes, sound */
'use strict';
window.TT = window.TT || {};
(function (TT) {

  /* ---------- colour ---------- */
  function hexToRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  }
  function shade(hex, amt) {
    if (!hex || hex[0] !== '#') return '#8f74b8';
    const [r, g, b] = hexToRgb(hex);
    if (amt < 0) { const k = 1 + amt; return rgbToHex(r * k, g * k, b * k); }
    return rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  }
  TT.shade = shade;

  /* Clear drawn symbols for navigation and finishing (not emoji) */
  const IC = {
    back: '<path d="M20 12H5.5M11.5 5.5L5 12l6.5 6.5"/>',
    home: '<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M6 10v10h12V10"/><path d="M10 20v-5.5h4V20"/>',
    play: '<path d="M8 4.8v14.4L19.5 12z" fill="currentColor"/>',
    check: '<path d="M4.5 12.8l4.8 4.8L19.8 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    left: '<path d="M15 4.5L7.5 12l7.5 7.5"/>',
    right: '<path d="M9 4.5l7.5 7.5L9 19.5"/>',
    replay: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5"/><path d="M4 3.5v5h5"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    edit: '<path d="M4.5 19.5l1-4.5L15.8 4.7a2 2 0 0 1 2.8 0l.7.7a2 2 0 0 1 0 2.8L9 18.5z"/><path d="M13.5 7l3.5 3.5"/>',
    shuffle: '<path d="M4 7h3.5c4.5 0 5 10 9.5 10H20M4 17h3.5c1.6 0 2.6-1.3 3.5-3M14 9.8c.9-1.6 1.8-2.8 3-2.8H20"/><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
  };
  TT.icon = name => `<svg class="ic ic-${name}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">${IC[name] || ''}</svg>`;
  // on touch screens a picked-up thing floats this far above the finger, so kids can see it
  TT.lift = e => (e && e.pointerType === 'touch' ? Math.round(Math.min(90, Math.max(64, innerHeight * .085))) : 0);
  // blend two hex colours: t = 0 gives a, t = 1 gives b
  TT.mix = (a, b, t) => { if (!a || a[0] !== '#' || !b || b[0] !== '#') return b || a; const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); };

  /* ---------- global <defs> registry ---------- */
  const Defs = {
    el: null, ids: new Set(),
    add(id, markup) {
      if (this.ids.has(id)) return id;
      this.ids.add(id);
      this.el.insertAdjacentHTML('beforeend', markup);
      return id;
    }
  };
  TT.Defs = Defs;

  const GRADS = {
    rainbow: ['#ff5e7e', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'],
    unicorn: ['#ffb3d9', '#d0b3ff', '#a6e8ff', '#b8f5d6'],
    sunset: ['#ffe066', '#ff9a76', '#ff5fa2'],
    ocean: ['#4dabf7', '#38d9c4', '#b8f5e6'],
    ombre: ['#ff9ccf', '#a77bff'],
    holo: ['#d6f0ff', '#ffd6f5', '#e3d6ff', '#d6fff0'],
    gold: ['#fff0a8', '#ffcf4a', '#e0a526', '#ffe58a'],
    silver: ['#ffffff', '#d9dde8', '#b8bfd0', '#eef0f6'],
    galaxy: ['#2a1b5c', '#6b3fa0', '#d16ba5', '#2a1b5c'],
    berry: ['#ff4fa3', '#9b6bff'],
    mintsky: ['#b8f5d6', '#7cc8ff'],
    peachy: ['#ffd6a5', '#ff9ccf'],
    sky: ['#9fd8ff', '#d9f1ff'],
    night: ['#1b1f4b', '#3b2f74'],
    glass: ['#e8f7ff', '#bfe6ff'],
    mermaid: ['#38d9c4', '#4dabf7', '#9775fa'],
    cottoncandy: ['#ffc4e1', '#e3d6ff', '#c4e4ff'],
    rosegold: ['#ffe4dc', '#f2b8a8', '#d98f7e', '#ffd9cc'],
    lemonade: ['#fff3a0', '#ffc4a8', '#ff9ccf'],
    lime: ['#e9ff8a', '#7de38a'],
    twilight: ['#ff9ccf', '#9775fa', '#3b2f74'],
  };
  TT.GRADS = GRADS;

  // gradient in the shape's own box (vertical)
  function grad(key) {
    const id = 'g_' + key;
    if (!Defs.ids.has(id)) {
      const st = GRADS[key] || GRADS.rainbow;
      const stops = st.map((c, i) => `<stop offset="${i / (st.length - 1)}" stop-color="${c}"/>`).join('');
      Defs.add(id, `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`);
    }
    return `url(#${id})`;
  }
  // gradient in user space (used for hair so every lock lines up)
  function ugrad(key, y1 = 60, y2 = 380) {
    const id = `gu_${key}_${y1}_${y2}`;
    if (!Defs.ids.has(id)) {
      const st = GRADS[key] || GRADS.rainbow;
      const stops = st.map((c, i) => `<stop offset="${i / (st.length - 1)}" stop-color="${c}"/>`).join('');
      Defs.add(id, `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${stops}</linearGradient>`);
    }
    return `url(#${id})`;
  }
  TT.grad = grad; TT.ugrad = ugrad;

  function radial(id, c, o1 = 0.9) {
    const gid = 'r_' + id;
    if (!Defs.ids.has(gid)) Defs.add(gid, `<radialGradient id="${gid}"><stop offset="0" stop-color="${c}" stop-opacity="${o1}"/><stop offset=".45" stop-color="${c}" stop-opacity="${o1 * 0.45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`);
    return `url(#${gid})`;
  }
  TT.radial = radial;

  const isG = c => typeof c === 'string' && c.startsWith('g:');
  const base = c => isG(c) ? grad(c.slice(2)) : c;
  const ol = c => isG(c) ? '#8f74b8' : shade(c, -0.32);
  TT.base = base; TT.ol = ol; TT.isG = isG;

  /* ---------- unit shapes ---------- */
  TT.HEART = 'M0,-0.25 C-0.15,-0.6 -0.65,-0.55 -0.6,-0.12 C-0.55,0.2 -0.2,0.4 0,0.6 C0.2,0.4 0.55,0.2 0.6,-0.12 C0.65,-0.55 0.15,-0.6 0,-0.25Z';
  TT.STAR = (() => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1; const a = -Math.PI / 2 + i * Math.PI / 5; p.push((r * Math.cos(a)).toFixed(3) + ',' + (r * Math.sin(a)).toFixed(3)); } return 'M' + p.join('L') + 'Z'; })();
  TT.SPARK = 'M0,-1 Q0.12,-0.12 1,0 Q0.12,0.12 0,1 Q-0.12,0.12 -1,0 Q-0.12,-0.12 0,-1Z';
  TT.FLOWER = (() => { let d = ''; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 - Math.PI / 2; const x = Math.cos(a) * 0.55, y = Math.sin(a) * 0.55; d += `M${(x + 0.42).toFixed(3)},${y.toFixed(3)} A0.42,0.42 0 1 0 ${(x - 0.42).toFixed(3)},${y.toFixed(3)} A0.42,0.42 0 1 0 ${(x + 0.42).toFixed(3)},${y.toFixed(3)}Z`; } return d; })();

  /* ---------- svg string helpers ---------- */
  const SW = 'stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const H = {
    P: (d, f, s, x = '') => `<path d="${d}" fill="${f}" stroke="${s || 'none'}" ${SW} ${x}/>`,
    C: (cx, cy, r, f, s, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" stroke="${s || 'none'}" ${SW} ${x}/>`,
    E: (cx, cy, rx, ry, f, s, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s || 'none'}" ${SW} ${x}/>`,
    R: (x, y, w, h, r, f, s, x2 = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s || 'none'}" ${SW} ${x2}/>`,
    L: (d, s, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`,
    MIR: s => `<g transform="matrix(-1 0 0 1 300 0)">${s}</g>`,
    SYM: s => s + `<g transform="matrix(-1 0 0 1 300 0)">${s}</g>`,
    at: (d, x, y, k, f, s = 'none', sw = 0, extra = '') => `<path d="${d}" transform="translate(${x} ${y}) scale(${k})" fill="${f}" stroke="${s}" stroke-width="${sw / k}" stroke-linejoin="round" ${extra}/>`,
  };
  // bow: two loops + tails + knot
  H.bow = (x, y, k, f, o) => `<g transform="translate(${x} ${y}) scale(${k})">` +
    H.P('M-2,3 L-11,19 L-4,18 L0,5Z', f, o) + H.P('M2,3 L11,19 L4,18 L0,5Z', f, o) +
    H.P('M0,0 C-8,-13 -23,-12 -23,0 C-23,12 -8,13 0,0Z', f, o) + H.P('M0,0 C8,-13 23,-12 23,0 C23,12 8,13 0,0Z', f, o) +
    H.C(0, 0, 4.8, f, o) + `</g>`;
  // scalloped hem going from (xr,yr) leftward to (xl,yl) with downward bumps
  H.hem = (xl, yl, xr, yr, n, depth) => {
    let d = ''; const step = Math.abs(xr - xl) / n;
    for (let i = 1; i <= n; i++) { const t = i / n; const x = xr + (xl - xr) * t, y = yr + (yl - yr) * t; d += ` A${(step / 2).toFixed(1)},${depth} 0 0 1 ${x.toFixed(1)},${y.toFixed(1)}`; }
    return d;
  };
  H.flare = (x1, x2, yt, xb1, xb2, yb, n, depth, f, o, x = '') => H.P(`M${x1},${yt} L${x2},${yt} L${xb2},${yb}` + H.hem(xb1, yb, xb2, yb, n, depth) + 'Z', f, o, x);
  H.band = (x1, x2, y, h, n, depth, f, o) => H.P(`M${x1},${y - h} L${x2},${y - h} L${x2},${y}` + H.hem(x1, y, x2, y, n, depth) + 'Z', f, o);
  // deterministic pseudo random
  H.rnd = seed => () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  H.glitter = (x, y, w, h, n, seed, cols = ['#fff', '#fff6b0']) => {
    const r = H.rnd(seed); let s = '';
    for (let i = 0; i < n; i++) s += `<circle cx="${(x + r() * w).toFixed(1)}" cy="${(y + r() * h).toFixed(1)}" r="${(0.8 + r() * 1.4).toFixed(1)}" fill="${cols[i % cols.length]}" opacity=".9"/>`;
    return s;
  };
  TT.H = H;

  /* ---------- fabric patterns ---------- */
  const PAT = {
    dots: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><circle cx="${s * .25}" cy="${s * .25}" r="${s * .13}" fill="${b}"/><circle cx="${s * .75}" cy="${s * .75}" r="${s * .13}" fill="${b}"/>`,
    stripes: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect width="${s}" height="${s * .42}" fill="${b}"/>`,
    vstripes: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect width="${s * .42}" height="${s}" fill="${b}"/>`,
    diag: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect width="${s * .4}" height="${s}" fill="${b}"/>`,
    checks: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect width="${s / 2}" height="${s / 2}" fill="${b}" opacity=".6"/><rect x="${s / 2}" y="${s / 2}" width="${s / 2}" height="${s / 2}" fill="${b}" opacity=".6"/>`,
    checker: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect width="${s / 2}" height="${s / 2}" fill="${b}"/><rect x="${s / 2}" y="${s / 2}" width="${s / 2}" height="${s / 2}" fill="${b}"/>`,
    plaid: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect y="${s * .35}" width="${s}" height="${s * .3}" fill="${b}" opacity=".45"/><rect x="${s * .35}" width="${s * .3}" height="${s}" fill="${b}" opacity=".45"/><rect y="${s * .48}" width="${s}" height="${s * .05}" fill="#fff" opacity=".6"/>`,
    hearts: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="${TT.HEART}" transform="translate(${s / 2} ${s / 2}) scale(${s * .45})" fill="${b}"/>`,
    stars: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="${TT.STAR}" transform="translate(${s / 2} ${s / 2}) scale(${s * .3})" fill="${b}"/>`,
    floral: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="${TT.FLOWER}" transform="translate(${s / 2} ${s / 2}) scale(${s * .28})" fill="${b}"/><circle cx="${s / 2}" cy="${s / 2}" r="${s * .09}" fill="#ffd24a"/>`,
    glitter: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><circle cx="${s * .2}" cy="${s * .3}" r="${s * .07}" fill="#fff"/><circle cx="${s * .7}" cy="${s * .15}" r="${s * .05}" fill="${b}"/><circle cx="${s * .55}" cy="${s * .62}" r="${s * .08}" fill="#fff" opacity=".8"/><circle cx="${s * .15}" cy="${s * .8}" r="${s * .05}" fill="${b}"/><circle cx="${s * .85}" cy="${s * .85}" r="${s * .06}" fill="#fff"/>`,
    denim: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="M0,${s} L${s},0 M${-s / 2},${s / 2} L${s / 2},${-s / 2} M${s / 2},${s * 1.5} L${s * 1.5},${s / 2}" stroke="${shade(a[0] === '#' ? a : '#5b7fbf', -0.15)}" stroke-width="${s * .12}"/>`,
    spots: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="M${s * .2},${s * .25} q${s * .12},${-s * .12} ${s * .22},0 q${s * .05},${s * .15} -${s * .1},${s * .18} q-${s * .14},0 -${s * .12},-${s * .18}Z M${s * .6},${s * .62} q${s * .14},-${s * .1} ${s * .22},${s * .04} q0,${s * .16} -${s * .14},${s * .16} q-${s * .12},-${s * .04} -${s * .08},-${s * .2}Z" fill="${b}" stroke="${shade('#5a3a1a', 0)}" stroke-width="${s * .03}"/>`,
    clouds: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><g fill="${b}"><circle cx="${s * .3}" cy="${s * .4}" r="${s * .1}"/><circle cx="${s * .42}" cy="${s * .34}" r="${s * .13}"/><circle cx="${s * .55}" cy="${s * .4}" r="${s * .1}"/><rect x="${s * .3}" y="${s * .4}" width="${s * .25}" height="${s * .1}"/></g>`,
    bricks: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="M0,${s / 2} H${s} M0,${s} H${s} M${s / 2},0 V${s / 2} M0,${s / 2} V${s} M${s},${s / 2} V${s}" stroke="${b}" stroke-width="${s * .04}"/>`,
    wood: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="M0,${s / 4} H${s} M0,${s * .75} H${s} M${s * .3},0 V${s / 4} M${s * .8},${s / 4} V${s * .75} M${s * .45},${s * .75} V${s}" stroke="${b}" stroke-width="${s * .025}"/>`,
    tiles: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><rect x="${s * .04}" y="${s * .04}" width="${s * .92}" height="${s * .92}" rx="${s * .08}" fill="none" stroke="${b}" stroke-width="${s * .04}"/>`,
    damask: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="${TT.HEART}" transform="translate(${s / 2} ${s * .42}) scale(${s * .22})" fill="${b}"/><path d="${TT.HEART}" transform="translate(${s / 2} ${s * .6}) rotate(180) scale(${s * .22})" fill="${b}"/><circle cx="0" cy="0" r="${s * .06}" fill="${b}"/><circle cx="${s}" cy="0" r="${s * .06}" fill="${b}"/><circle cx="0" cy="${s}" r="${s * .06}" fill="${b}"/><circle cx="${s}" cy="${s}" r="${s * .06}" fill="${b}"/>`,
    grass: (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="M${s * .1},${s * .6} l${s * .05},-${s * .15} l${s * .05},${s * .15} M${s * .55},${s * .3} l${s * .05},-${s * .15} l${s * .05},${s * .15} M${s * .7},${s * .85} l${s * .05},-${s * .15} l${s * .05},${s * .15}" stroke="${b}" stroke-width="${s * .03}" fill="none"/>`,
    rainbow: (s, a, b) => GRADS.rainbow.map((c, i) => `<rect y="${i * s / 6}" width="${s}" height="${s / 6 + .5}" fill="${c}"/>`).join(''),
  };
  TT.PAT = PAT;

  function paint(c1, c2, pat, s = 14) {
    if (!pat || pat === 'solid') return base(c1);
    const id = ('p_' + pat + '_' + c1 + '_' + c2 + '_' + s).replace(/[^a-z0-9_]/gi, '');
    if (!Defs.ids.has(id)) {
      Defs.add(id, `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s}" height="${s}"${pat === 'diag' ? ' patternTransform="rotate(45)"' : ''}>${PAT[pat](s, base(c1), base(c2 || '#ffffff'))}</pattern>`);
    }
    return `url(#${id})`;
  }
  TT.paint = paint;

  /* ---------- sound (tiny synth, no files needed) ---------- */
  const Sfx = {
    ctx: null, on: true,
    init() {
      if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(f, d, type = 'sine', vol = .15, when = 0, slide = 0) {
      const c = this.ctx; if (!c || !this.on) return;
      // cap how many notes play at once so busy moments don't choke older tablets
      const now = c.currentTime;
      this.v = (this.v || []).filter(e => e > now);
      if (this.v.length >= 14) return;
      this.v.push(now + when + d + 0.03);
      const t = c.currentTime + when;
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(c.destination);
      o.start(t); o.stop(t + d + 0.03);
      o.onended = () => { o.disconnect(); g.disconnect(); };
    },
    pop() { this.tone(480, .09, 'sine', .16, 0, 1.9); },
    tap() { this.tone(760, .05, 'triangle', .07); },
    sparkle() { [1046, 1318, 1568, 2093].forEach((f, i) => this.tone(f, .2, 'sine', .08, i * .055)); },
    whoosh() { this.tone(320, .2, 'sine', .07, 0, .45); },
    poof() { this.tone(220, .18, 'triangle', .09, 0, .4); },
    click() { this.tone(1200, .03, 'square', .03); },
    nope() { this.tone(300, .14, 'triangle', .07, 0, .7); },
  };
  TT.Sfx = Sfx;

})(window.TT);
