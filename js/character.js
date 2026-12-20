/* Twirl Town - the character: body, face, hair, make-up and nails */
'use strict';
(function (TT) {
  const { P, C, E, R, L, MIR, SYM, at, bow, glitter } = TT.H;
  const { HEART, STAR, SPARK, FLOWER, shade, base, ol, isG, ugrad, grad } = TT;

  /* ---------------- options ---------------- */
  TT.SKINS = ['#ffe3d1', '#f9d0b4', '#f1bf98', '#e2a982', '#c98e66', '#a86f4c', '#8a5638', '#5e3a26'];
  TT.EYES = ['#7a4a2a', '#3d2617', '#3b82f6', '#2f9e5a', '#9a7b3a', '#7b8794', '#8b5cf6', '#ec4899', '#14b8a6'];
  TT.HAIR_COLORS = [
    ['#2b2330'], ['#4a2f22'], ['#7a4b2a'], ['#a0522d'], ['#d9692f'], ['#e8a07a'], ['#f2cf6b'], ['#f8edc6'],
    ['#d7d9e3'], ['#ff9ccf'], ['#ff4fa3'], ['#c3a6ff'], ['#8b5cf6'], ['#5aa9ff'], ['#7fe3c8'], ['#26b5a8'],
    ['g:ombre'], ['g:rainbow'], ['g:sunset'], ['g:ocean'], ['g:unicorn'], ['g:galaxy'],
  ].map(x => x[0]);
  TT.SHADOWS = ['#ff8fc7', '#c9a7ff', '#7cc8ff', '#ffcf4a', '#7de3c4', '#ffb38a', '#b08a6e', '#9b6bff', '#ff7a7a', 'g:rainbow', 'g:unicorn', 'g:holo'];
  TT.BLUSHES = ['#ff8fb1', '#ff7a7a', '#ffb38a', '#e86a9a', '#c9a7ff', '#ffcf4a', 'g:rainbow'];
  TT.LIPS = ['#ff6fa8', '#e8304a', '#ff7a6a', '#b0306a', '#d98a7a', '#9b4fd0', '#ff9ccf', '#ffa94d', '#c2185b', '#5aa9ff', 'g:berry', 'g:sunset'];
  TT.LASHES = ['none', 'natural', 'glam', 'doll', 'sparkle', 'rainbow'];
  TT.STICKERS = ['heart', 'star', 'freckles', 'rainbow', 'butterfly', 'whiskers', 'glitter', 'flower', 'moon', 'hearts2'];

  /* ---------------- hair ---------------- */
  const CAP = 'M86,128 C80,60 220,60 214,128 L212,170 L88,170Z';
  const afro = (() => { const a = [['c', 150, 122, 84]]; for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; a.push(['c', +(150 + Math.cos(t) * 78).toFixed(1), +(122 + Math.sin(t) * 74).toFixed(1), 30]); } return a; })();
  const braid = x => { const a = []; for (let y = 166; y <= 330; y += 21) a.push(['e', x, y, 13, 12]); a.push('M' + (x - 8) + ',338 L' + (x + 8) + ',338 L' + (x + 12) + ',366 Q' + x + ',372 ' + (x - 12) + ',366Z'); return a; };
  const curlyEdge = () => { const a = ['M84,130 C80,58 220,58 216,130 L222,330 Q150,350 78,330 Z']; for (let y = 140; y <= 320; y += 26) { a.push(['c', 80, y, 15]); a.push(['c', 220, y, 15]); } for (let x = 96; x <= 204; x += 24) a.push(['c', x, 338, 15]); return a; };
  const curlyFront = () => { const a = ['M88,130 C84,64 216,64 212,130 C200,106 180,98 150,98 C120,98 100,106 88,130Z']; [[96, 114], [106, 100], [120, 90], [136, 85], [152, 84], [168, 86], [183, 92], [196, 102], [205, 116]].forEach(([x, y]) => a.push(['c', x, y, 12])); return a; };

  const FRONTS = {
    side: ['M84,150 C78,82 116,62 152,64 C196,64 222,96 216,150 C210,126 200,110 186,100 C166,120 128,124 100,112 C92,124 88,136 84,150Z'],
    blunt: ['M86,146 C82,72 118,60 150,60 C182,60 218,72 214,146 C212,134 210,126 208,120 Q150,130 92,120 C90,126 88,134 86,146Z'],
    middle: ['M84,152 C82,72 118,62 150,64 C182,62 218,72 216,152 C210,116 184,92 150,88 C116,92 90,116 84,152Z'],
    pixie: ['M84,140 C76,64 130,52 164,60 C214,70 224,110 216,140 C204,116 178,106 158,96 C144,114 112,120 90,118 C88,126 86,132 84,140Z'],
    curly: curlyFront(),
  };
  const tie = (x, y) => ['tie', x, y];
  TT.HAIR_STYLES = {
    long: { back: ['M84,130 C80,58 220,58 216,130 L222,332 Q186,348 150,340 Q114,348 78,332 Z'], front: 'side' },
    wavy: { back: ['M84,130 C80,58 220,58 216,130 C226,170 210,200 222,240 C234,280 214,300 226,340 Q188,356 150,346 Q112,356 74,340 C86,300 66,280 78,240 C90,200 74,170 84,130Z'], front: 'middle' },
    bob: { back: ['M82,128 C78,56 222,56 218,128 L222,214 Q186,228 150,222 Q114,228 78,214 Z'], front: 'blunt' },
    pixie: { back: ['M86,128 C80,60 220,60 214,128 L212,168 Q150,180 88,168 Z'], front: 'pixie' },
    pigtails: { back: [CAP, 'M92,120 C52,130 44,200 58,280 C64,300 80,300 84,280 C92,220 104,170 104,135Z', 'M208,120 C248,130 256,200 242,280 C236,300 220,300 216,280 C208,220 196,170 196,135Z'], front: 'blunt', ties: [[96, 132], [204, 132]] },
    ponytail: { back: [CAP, 'M186,80 C252,66 268,150 250,240 C244,272 228,280 222,258 C232,186 222,124 182,102Z'], front: 'side', ties: [[190, 92]] },
    bun: { back: [CAP, ['c', 150, 60, 30]], front: 'middle', ties: [[150, 86]] },
    spacebuns: { back: [CAP, ['c', 100, 76, 25], ['c', 200, 76, 25]], front: 'blunt' },
    braids: { back: [CAP, ...braid(90), ...braid(210)], front: 'middle', ties: [[90, 336], [210, 336]] },
    afro: { back: afro, front: 'curly' },
    mermaid: { back: ['M84,130 C80,58 220,58 216,130 C226,190 214,240 228,300 C240,360 220,410 232,470 Q190,490 150,478 Q110,490 68,470 C80,410 60,360 72,300 C86,240 74,190 84,130Z'], front: 'side', mirror: true },
    half: { back: ['M84,130 C80,58 220,58 216,130 L222,332 Q186,348 150,340 Q114,348 78,332 Z', ['c', 150, 72, 20]], front: 'blunt' },
    curlylong: { back: curlyEdge(), front: 'curly' },
    sidepony: { back: [CAP, 'M100,112 C58,120 50,200 60,280 C64,322 84,332 92,300 C98,240 100,170 116,130Z'], front: 'side', mirror: true, ties: [[100, 126]] },
    twintails: { back: [CAP, 'M96,100 C40,110 30,240 50,360 C56,392 76,396 80,360 C84,260 92,170 112,118Z', 'M204,100 C260,110 270,240 250,360 C244,392 224,396 220,360 C216,260 208,170 188,118Z'], front: 'middle', ties: [[100, 108], [200, 108]] },
    lob: { back: ['M82,128 C78,56 222,56 218,128 C224,170 214,210 224,250 Q186,262 150,256 Q114,262 76,250 C86,210 76,170 82,128 Z'], front: 'side' },
  };
  TT.HAIR_ORDER = Object.keys(TT.HAIR_STYLES);

  function hairFill(c) { return isG(c) ? ugrad(c.slice(2)) : c; }
  function hairLine(c) { return isG(c) ? '#6b4f8a' : shade(c, -0.35); }
  function shapes(list, fill, stroke) {
    const one = (s, st) => typeof s === 'string' ? `<path d="${s}"${st}/>` : s[0] === 'c' ? `<circle cx="${s[1]}" cy="${s[2]}" r="${s[3]}"${st}/>` : `<ellipse cx="${s[1]}" cy="${s[2]}" rx="${s[3]}" ry="${s[4]}"${st}/>`;
    return list.map(s => one(s, ` fill="${fill}" stroke="${stroke}" stroke-width="5" stroke-linejoin="round"`)).join('') + list.map(s => one(s, ` fill="${fill}"`)).join('');
  }
  TT.hairBack = function (style, color) {
    const st = TT.HAIR_STYLES[style] || TT.HAIR_STYLES.long;
    const f = hairFill(color), o = hairLine(color);
    let s = shapes(st.back, f, o);
    (st.ties || []).forEach(([x, y]) => { s += C(x, y, 6, '#ff6fb5', '#c2407e'); });
    return s;
  };
  TT.hairFront = function (style, color) {
    const st = TT.HAIR_STYLES[style] || TT.HAIR_STYLES.long;
    const f = hairFill(color), o = hairLine(color);
    let s = shapes(FRONTS[st.front], f, o) + L('M112,86 Q132,74 156,73', '#ffffff', 5, 'opacity=".3"');
    if (st.mirror) s = MIR(s);
    return s;
  };

  /* ---------------- face & make-up ---------------- */
  function lashes(x, dir, style, color) {
    const ox = x + dir * 12;
    let s = '';
    const lw = style === 'glam' ? 4.2 : 3.2;
    const lc = style === 'sparkle' ? '#ff4fa3' : style === 'rainbow' ? base('g:rainbow') : '#2b2330';
    s += L(`M${x - 12},145 Q${x},131 ${x + 12},145`, lc, lw);
    if (style === 'natural') s += L(`M${ox},145 l${dir * 5},-4 M${ox - dir * 3},140 l${dir * 4},-5`, '#2b2330', 2);
    if (style === 'glam') s += P(`M${ox - dir * 3},141 L${ox + dir * 9},136 L${ox},146Z`, '#2b2330', '#2b2330') + L(`M${ox - dir * 4},139 l${dir * 6},-7 M${ox - dir * 9},136 l${dir * 4},-8 M${x},134 l${dir * 1},-7`, '#2b2330', 2.4);
    if (style === 'doll') { s += L(`M${x - 9},139 l-3,-6 M${x - 3},135 l-1,-7 M${x + 3},135 l1,-7 M${x + 9},139 l3,-6`, '#2b2330', 2); s += L(`M${x - 6},161 l-2,4 M${x},162 l0,4 M${x + 6},161 l2,4`, '#2b2330', 1.6); }
    if (style === 'sparkle') s += at(SPARK, ox + dir * 6, 134, 5, '#ffd24a') + at(SPARK, ox + dir * 2, 125, 3, '#fff6b0');
    if (style === 'rainbow') s += L(`M${ox},145 l${dir * 5},-4 M${ox - dir * 3},140 l${dir * 4},-5`, '#ff5e7e', 2.2);
    return s;
  }
  function eye(x, S, dir) {
    const ec = S.eyes;
    return E(x, 148, 11.5, 13.5, '#ffffff', '#3a2a3a', 'stroke-width="1.2"') +
      C(x, 150, 8.6, ec, shade(ec, -0.35), 'stroke-width="1.4"') +
      C(x, 151, 4.6, '#1d1420') +
      C(x - 3, 146, 2.9, '#ffffff') + C(x + 3.5, 154, 1.3, '#ffffff');
  }
  function sticker(kind) {
    switch (kind) {
      case 'heart': return at(HEART, 190, 166, 14, '#ff4d5e', '#c2283e', 1);
      case 'star': return at(STAR, 110, 164, 8, '#ffcf4a', '#d4a017', 1) + at(STAR, 120, 176, 4, '#ffcf4a');
      case 'freckles': return [[112, 166], [118, 170], [108, 172], [188, 166], [182, 170], [192, 172], [146, 162], [154, 162]].map(([x, y]) => C(x, y, 1.3, '#b0785a')).join('');
      case 'rainbow': return TT.GRADS.rainbow.slice(0, 5).map((c, i) => `<path d="M${178 + i * 2.2},172 A${13 - i * 2.2},${13 - i * 2.2} 0 0 1 ${204 - i * 2.2},172" fill="none" stroke="${c}" stroke-width="2.4"/>`).join('') + C(178, 173, 3, '#fff') + C(204, 173, 3, '#fff');
      case 'butterfly': return `<g opacity=".8">` + P('M188,148 C200,120 224,126 216,146 C224,160 204,166 188,152Z', '#c9a7ff', '#9b6bff') + P('M188,152 C196,170 212,176 206,160Z', '#ff8fc7', '#d0569a') + `</g>`;
      case 'whiskers': return at(HEART, 150, 166, 7, '#ff8fb1') + L('M104,168 L84,164 M104,174 L84,176 M196,168 L216,164 M196,174 L216,176', '#5a3d6e', 1.6);
      case 'glitter': return glitter(104, 126, 22, 18, 7, 2, ['#fff6b0', '#ffffff', '#ffb3d9']) + glitter(174, 126, 22, 18, 7, 5, ['#fff6b0', '#ffffff', '#ffb3d9']);
      case 'flower': return at(FLOWER, 190, 168, 8, '#7cc8ff', '#4a8dff', 1) + C(190, 168, 2.4, '#ffd24a');
      case 'moon': return P('M114,158 A9,9 0 1 0 116,176 A7,7 0 1 1 114,158Z', '#ffd24a', '#d4a017') + at(STAR, 104, 162, 3, '#ffd24a');
      case 'hearts2': return at(HEART, 110, 168, 7, '#ff8fc7') + at(HEART, 190, 168, 7, '#ff8fc7') + at(HEART, 196, 158, 4.5, '#ff4fa3');
    }
    return '';
  }
  TT.sticker = sticker;
  TT.drawLashes = lashes; TT.drawEye = eye;

  TT.face = function (S) {
    const sk = S.skin, d = shade(sk, -0.22), m = S.makeup;
    let s = '';
    s += E(91, 148, 10, 13, sk, d) + E(209, 148, 10, 13, sk, d) + E(91, 149, 4.5, 7, shade(sk, -0.1));
    s += `<ellipse cx="209" cy="149" rx="4.5" ry="7" fill="${shade(sk, -0.1)}"/>`;
    s += E(150, 138, 60, 63, sk, d, 'stroke-width="2.2"');
    // blush
    const bl = m.blush ? base(m.blush) : '#ff8fb1';
    const bo = m.blush ? .6 : .22;
    s += E(112, 170, 11, 6.5, bl, '', `opacity="${bo}"`) + E(188, 170, 11, 6.5, bl, '', `opacity="${bo}"`);
    // eyeshadow
    if (m.shadow) { const sc = base(m.shadow); s += E(127, 142, 15.5, 13.5, sc, '', 'opacity=".85"') + E(173, 142, 15.5, 13.5, sc, '', 'opacity=".85"'); }
    s += eye(127, S, -1) + eye(173, S, 1);
    // blinking lids
    const lid = m.shadow ? base(m.shadow) : sk;
    s += `<g class="lids"><ellipse class="lid" cx="127" cy="148" rx="13" ry="14.5" fill="${lid}"/><ellipse class="lid" cx="173" cy="148" rx="13" ry="14.5" fill="${lid}"/></g>`;
    s += lashes(127, -1, m.lashes || 'none') + lashes(173, 1, m.lashes || 'none');
    // brows
    const bc = isG(S.hair.color) ? '#6b4f8a' : shade(S.hair.color, -0.15);
    s += L('M115,123 Q127,115 139,120', bc, 3.4) + L('M161,120 Q173,115 185,123', bc, 3.4);
    // nose
    s += L('M146,166 Q150,170 154,166', d, 2.2);
    // mouth
    if (m.lips) {
      const lc = base(m.lips), lo = isG(m.lips) ? '#a0306a' : shade(m.lips, -0.3);
      s += P('M136,179 Q143,174 150,177 Q157,174 164,179 Q158,192 150,192 Q142,192 136,179Z', lc, lo, 'stroke-width="1.6"') + L('M138,180 Q150,184 162,180', lo, 1.4) + E(155, 186, 3.4, 1.6, '#ffffff', '', 'opacity=".6"');
    } else {
      s += L('M139,179 Q150,190 161,179', '#c0566e', 2.8);
    }
    if (m.sticker) s += sticker(m.sticker);
    return s;
  };

  /* ---------------- nails on the full body ---------------- */
  function smallHands(S) {
    const sk = S.skin, d = shade(sk, -0.22);
    let s = '';
    [[89, 1], [211, -1]].forEach(([x]) => {
      s += C(x, 350, 12.5, sk, d);
      [-7, -2.4, 2.4, 7].forEach((dx, i) => {
        const n = S.nails.list[i + 1] || {};
        s += E(x + dx, 358.5, 2.2, 3, n.c ? base(n.c) : '#f6d3cf', n.c ? (isG(n.c) ? '#8f74b8' : shade(n.c, -0.3)) : d, 'stroke-width=".6"');
      });
    });
    return s;
  }

  /* ---------------- whole character ---------------- */
  TT.renderCharacter = function (S, opt = {}) {
    const sk = S.skin, d = shade(sk, -0.22), o = S.outfit;
    const get = slot => TT.drawItem(o[slot] && TT.ITEMS[o[slot]]);
    const dress = get('dress');
    let s = '';
    s += get('back')[0];
    s += TT.hairBack(S.hair.style, S.hair.color);
    // legs + feet
    s += SYM(P('M114,332 L148,332 L146,440 L143,541 L125,541 L121,440 Z', sk, d) + E(131, 547, 15, 8, sk, d));
    // neck + torso
    s += P('M138,186 L162,186 L163,222 Q150,228 137,222 Z', sk, d);
    s += P('M112,226 Q150,212 188,226 L183,300 L190,340 L110,340 L117,300 Z', sk, d);
    // base leotard so nobody is ever without clothes
    s += P('M116,240 L120,218 L128,218 Q150,238 172,218 L180,218 L184,240 L183,300 L189,338 Q170,336 150,352 Q130,336 111,338 L117,300 Z', '#fde3f1', '#e7b6cf');
    s += get('socks')[0] + get('shoes')[0];
    s += get('bottom')[0];
    s += dress[0];
    // arms
    s += SYM(`<path d="M115,232 Q99,290 90,340" fill="none" stroke="${d}" stroke-width="22.4" stroke-linecap="round"/><path d="M115,232 Q99,290 90,340" fill="none" stroke="${sk}" stroke-width="18"/>`);
    s += get('top')[0] + dress[1] + get('jacket')[0];
    s += smallHands(S);
    s += get('neck')[0] + get('hand')[0];
    s += TT.face(S);
    s += TT.hairFront(S.hair.style, S.hair.color);
    s += get('hairacc')[0];
    s += get('hat')[0];
    s += get('eyewear')[0];
    return `<g class="char">${s}</g>`;
  };

  // head only (for salon thumbnails etc.)
  TT.renderHead = function (S, style, color) {
    const sk = S.skin, d = shade(sk, -0.22);
    const s2 = Object.assign({}, S, { hair: { style, color } });
    return TT.hairBack(style, color) + P('M138,186 L162,186 L163,222 Q150,228 137,222 Z', sk, d) + P('M104,240 Q110,222 150,218 Q190,222 196,240 L196,262 L104,262Z', '#fde3f1', '#e7b6cf') + TT.face(s2) + TT.hairFront(style, color);
  };

  /* ---------------- the big hand (nail salon) ---------------- */
  TT.NAIL_SHAPES = ['round', 'square', 'almond', 'coffin', 'stiletto', 'short'];
  TT.NAIL_ARTS = ['glitter', 'dots', 'stripes', 'hearts', 'stars', 'french', 'rainbow', 'ombre', 'flowers', 'moon', 'zebra', 'checks'];
  TT.NAIL_GEMS = ['pinkgem', 'diamond', 'pearl', 'goldstar', 'heart', 'bow', 'butterfly', 'bluegem'];
  TT.POLISH = ['#ff4d6d', '#ff8fc7', '#ff4fa3', '#ffc4e1', '#c9a7ff', '#9b6bff', '#7cc8ff', '#4a8dff', '#7de3c4', '#2bbfb0', '#6cd47e', '#ffe066', '#ff9a3c', '#ff7a7a', '#ffffff', '#3a3550', 'g:gold', 'g:silver', 'g:holo', 'g:rainbow', 'g:galaxy', 'g:unicorn', 'g:sunset', 'g:ocean'];

  function nailPath(w, h, shape) {
    const hw = w / 2, b = `Q0,${h + 4} ${-hw},${h}Z`;
    switch (shape) {
      case 'square': return `M${-hw},${h} L${-hw},4 Q${-hw},0 ${-hw + 4},0 L${hw - 4},0 Q${hw},0 ${hw},4 L${hw},${h} ${b}`;
      case 'almond': return `M${-hw},${h} C${-hw},${h * .4} ${-w * .22},${-h * .25} 0,${-h * .32} C${w * .22},${-h * .25} ${hw},${h * .4} ${hw},${h} ${b}`;
      case 'stiletto': return `M${-hw},${h} C${-hw},${h * .3} ${-w * .1},${-h * .4} 0,${-h * .72} C${w * .1},${-h * .4} ${hw},${h * .3} ${hw},${h} ${b}`;
      case 'coffin': return `M${-hw},${h} L${-w * .34},${-h * .45} L${w * .34},${-h * .45} L${hw},${h} ${b}`;
      case 'short': return `M${-hw},${h} L${-hw},${h * .5} A${hw},${hw * .8} 0 0 1 ${hw},${h * .5} L${hw},${h} ${b}`;
      default: return `M${-hw},${h} L${-hw},${hw} A${hw},${hw} 0 0 1 ${hw},${hw} L${hw},${h} ${b}`;
    }
  }
  TT.nailPath = nailPath;
  function nailTop(h, shape) { return shape === 'stiletto' ? -h * .72 : shape === 'coffin' ? -h * .45 : shape === 'almond' ? -h * .32 : shape === 'short' ? h * .5 - 12 : 0; }

  function nailArt(art, w, h, shape, seed) {
    const top = nailTop(h, shape), hh = h - top, hw = w / 2;
    switch (art) {
      case 'glitter': return glitter(-hw, top, w, hh, 26, seed + 3, ['#ffffff', '#fff6b0', '#ffd6f5']);
      case 'dots': { let s = ''; for (let y = top + 6; y < h; y += 9) for (let x = -hw + 5 + ((y / 9) % 2) * 4; x < hw; x += 9) s += C(x.toFixed(1), y.toFixed(1), 2.2, '#ffffff'); return s; }
      case 'stripes': { let s = ''; for (let y = top - 10; y < h + 10; y += 10) s += `<path d="M${-hw - 4},${y + 8} L${hw + 4},${y - 6}" stroke="#ffffff" stroke-width="3.5"/>`; return s; }
      case 'hearts': return at(HEART, 0, top + hh * .35, 9, '#ffffff') + at(HEART, -3, top + hh * .72, 6, '#ff4fa3');
      case 'stars': return at(STAR, 0, top + hh * .38, 6, '#ffd24a') + at(STAR, 4, top + hh * .74, 4, '#ffffff');
      case 'french': return E(0, top, w, hh * .32, '#ffffff');
      case 'rainbow': return TT.GRADS.rainbow.map((c, i) => `<rect x="${-hw - 2}" y="${(top + i * hh / 6).toFixed(1)}" width="${w + 4}" height="${(hh / 6 + .6).toFixed(1)}" fill="${c}"/>`).join('');
      case 'ombre': { const id = 'g_ombreW'; if (!TT.Defs.ids.has(id)) TT.Defs.add(id, `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`); return `<rect x="${-hw - 2}" y="${top}" width="${w + 4}" height="${hh}" fill="url(#${id})"/>`; }
      case 'flowers': return at(FLOWER, -2, top + hh * .4, 7, '#ffffff') + C(-2, (top + hh * .4).toFixed(1), 2.2, '#ffd24a') + at(FLOWER, 5, top + hh * .78, 4, '#ffffff');
      case 'moon': return `<path d="M${-hw},${h} L${-hw},${h - 9} Q0,${h - 22} ${hw},${h - 9} L${hw},${h}Z" fill="${base('g:gold')}"/>`;
      case 'zebra': { let s = ''; for (let y = top; y < h; y += 9) s += `<path d="M${-hw - 2},${y} Q${-hw / 2},${y + 6} 0,${y + 2} Q${hw / 2},${y - 2} ${hw + 2},${y + 4}" stroke="#2b2330" stroke-width="2.6" fill="none"/>`; return s; }
      case 'checks': { let s = ''; for (let y = top, r = 0; y < h; y += 7, r++) for (let x = -hw + (r % 2) * 7; x < hw; x += 14) s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="7" height="7" fill="#ffffff" opacity=".85"/>`; return s; }
    }
    return '';
  }
  TT.nailArt = nailArt;

  function gem(kind, x, y, k = 1) {
    const g = (s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
    switch (kind) {
      case 'pinkgem': return g(P('M0,-6 L6,0 L0,6 L-6,0Z', '#ff8fc7', '#d0569a', 'stroke-width="1"') + P('M0,-6 L2,0 L0,6 L-2,0Z', '#ffd6ea'));
      case 'bluegem': return g(P('M0,-6 L6,0 L0,6 L-6,0Z', '#7cc8ff', '#3a86d0', 'stroke-width="1"') + P('M0,-6 L2,0 L0,6 L-2,0Z', '#e0f4ff'));
      case 'diamond': return g(P('M-6,-2 L-3,-6 L3,-6 L6,-2 L0,6Z', '#e8f7ff', '#9ac8e0', 'stroke-width="1"') + L('M-6,-2 L6,-2 M-2,-6 L0,6 L2,-6', '#9ac8e0', .8));
      case 'pearl': return g(C(0, 0, 5, '#fffaf2', '#d8cbb8', 'stroke-width="1"') + C(-1.6, -1.6, 1.5, '#ffffff'));
      case 'goldstar': return g(at(STAR, 0, 0, 7, base('g:gold'), '#c99a1e', 1));
      case 'heart': return g(at(HEART, 0, 0, 12, '#ff4d5e', '#c2283e', 1));
      case 'bow': return g(bow(0, 0, .3, '#ff8fc7', '#d0569a'));
      case 'butterfly': return g(P('M0,0 C-6,-9 -12,-3 -8,2 C-11,7 -4,9 0,2 C4,9 11,7 8,2 C12,-3 6,-9 0,0Z', '#c9a7ff', '#8b5cf6', 'stroke-width="1"'));
    }
    return '';
  }
  TT.gem = gem;

  // single nail drawing (used by thumbnails and the hand)
  TT.drawNail = function (n, shape, w, h, clipId, seed = 1) {
    const d = nailPath(w, h, shape);
    const col = n.c ? base(n.c) : '#f8dcd6';
    const lo = n.c ? (isG(n.c) ? '#8f74b8' : shade(n.c, -0.3)) : '#e0b0a8';
    let s = `<clipPath id="${clipId}"><path d="${d}"/></clipPath>`;
    s += `<path d="${d}" fill="${col}" stroke="${lo}" stroke-width="1.6"/>`;
    if (n.art) s += `<g clip-path="url(#${clipId})">${nailArt(n.art, w, h, shape, seed)}</g><path d="${d}" fill="none" stroke="${lo}" stroke-width="1.6"/>`;
    const top = nailTop(h, shape);
    s += L(`M${-w * .22},${top + (h - top) * .25} L${-w * .22},${top + (h - top) * .6}`, '#ffffff', 3, 'opacity=".55"');
    if (n.gem) s += gem(n.gem, 0, top + (h - top) * .68, 1.15);
    return s;
  };

  const FINGERS = [ // [baseX, baseY, angle, length, width]
    [126, 318, -52, 118, 50],
    [148, 236, -9, 140, 42],
    [194, 224, 0, 160, 44],
    [240, 230, 8, 146, 42],
    [280, 250, 17, 112, 36],
  ];
  TT.renderHand = function (S, prefix = 'h') {
    const sk = S.skin, d = shade(sk, -0.24);
    const palm = 'M108,236 Q200,200 302,244 L300,362 Q292,430 252,452 L152,452 Q112,430 104,362 Z';
    const fingerShape = ([x, y, a, len, w], st) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="${-w / 2}" y="${-len}" width="${w}" height="${len + 30}" rx="${w / 2}"${st}/></g>`;
    let s = '';
    const outline = ` fill="${sk}" stroke="${d}" stroke-width="6"`, fill = ` fill="${sk}"`;
    s += FINGERS.map(f => fingerShape(f, outline)).join('') + `<path d="${palm}"${outline}/>`;
    s += FINGERS.map(f => fingerShape(f, fill)).join('') + `<path d="${palm}"${fill}/>`;
    // knuckle lines
    s += FINGERS.slice(1).map(([x, y, a, len]) => `<g transform="translate(${x} ${y}) rotate(${a})">${L(`M-8,${-len * .45} Q0,${-len * .45 - 4} 8,${-len * .45}`, d, 2, 'opacity=".5"')}</g>`).join('');
    s += `<rect class="hand-hit" data-drop="hand" x="90" y="40" width="230" height="420" fill="transparent"/>`;
    const shape = S.nails.shape;
    FINGERS.forEach(([x, y, a, len, w], i) => {
      const nw = w * .7, nh = w * .82;
      const n = S.nails.list[i] || {};
      s += `<g class="nail" data-drop="nail" data-nail="${i}" transform="translate(${x} ${y}) rotate(${a}) translate(0 ${-len + 7})">${TT.drawNail(n, shape, nw, nh, `${prefix}nc${i}`, i * 7 + 1)}<rect x="${-nw / 2 - 6}" y="${-nh}" width="${nw + 12}" height="${nh * 2 + 6}" fill="transparent"/></g>`;
    });
    // bracelet
    s += P('M150,430 Q202,444 254,430 L256,450 Q202,464 148,450Z', base('g:gold'), '#c99a1e') + C(202, 448, 6, '#ff8fc7', '#d0569a');
    return s;
  };

})(window.TT);
