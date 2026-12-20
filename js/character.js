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
    s += L(`M${x - 13.5},149 C${x - 9.5},136.5 ${x + 9.5},135 ${x + 13.5},147.5`, lc, lw);
    if (style === 'natural') s += L(`M${ox},145 l${dir * 5},-4 M${ox - dir * 3},140 l${dir * 4},-5`, '#2b2330', 2);
    if (style === 'glam') s += P(`M${ox - dir * 3},141 L${ox + dir * 9},136 L${ox},146Z`, '#2b2330', '#2b2330') + L(`M${ox - dir * 4},139 l${dir * 6},-7 M${ox - dir * 9},136 l${dir * 4},-8 M${x},134 l${dir * 1},-7`, '#2b2330', 2.4);
    if (style === 'doll') { s += L(`M${x - 9},139 l-3,-6 M${x - 3},135 l-1,-7 M${x + 3},135 l1,-7 M${x + 9},139 l3,-6`, '#2b2330', 2); s += L(`M${x - 6},161 l-2,4 M${x},162 l0,4 M${x + 6},161 l2,4`, '#2b2330', 1.6); }
    if (style === 'sparkle') s += at(SPARK, ox + dir * 6, 134, 5, '#ffd24a') + at(SPARK, ox + dir * 2, 125, 3, '#fff6b0');
    if (style === 'rainbow') s += L(`M${ox},145 l${dir * 5},-4 M${ox - dir * 3},140 l${dir * 4},-5`, '#ff5e7e', 2.2);
    return s;
  }
  // a softer almond eye: the upper lid rests over the top of the iris, like a real relaxed eye
  const eyeShape = x => `M${x - 12.5},149 C${x - 9},137.5 ${x + 9},136 ${x + 12.5},148 C${x + 10},157.5 ${x - 9},159.5 ${x - 12.5},149 Z`;
  function eye(x, S, dir) {
    const ec = S.eyes, id = 'eyeclip' + x;
    if (!TT.Defs.ids.has(id)) TT.Defs.add(id, `<clipPath id="${id}"><path d="${eyeShape(x)}"/></clipPath>`);
    return `<g clip-path="url(#${id})">` + P(eyeShape(x), '#ffffff') +
      `<g class="pupil">` + C(x, 149.5, 8.2, ec, shade(ec, -0.35), 'stroke-width="1.4"') +
      C(x, 150.5, 4.4, '#1d1420') +
      C(x - 3, 146.5, 2.6, '#ffffff') + C(x + 3.3, 153.5, 1.2, '#ffffff') + `</g>` +
      // soft shadow under the upper lid
      P(`M${x - 13},148 C${x - 9},136.5 ${x + 9},135 ${x + 13},147 L${x + 13},141 L${x - 13},141 Z`, '#3a2a3a', '', 'opacity=".12"') +
      `</g><path d="${eyeShape(x)}" fill="none" stroke="#3a2a3a" stroke-width="1.1" opacity=".55"/>`;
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
  // a face sticker drawn round its own middle, so it can be stuck anywhere
  const STK_MID = { heart: [190, 166], star: [114, 169], rainbow: [191, 167], butterfly: [203, 150], whiskers: [150, 170], flower: [190, 168], moon: [110, 167] };
  function stickerPiece(kind) {
    switch (kind) {
      case 'freckles': return [[-7, -3], [-1, 1], [-9, 4], [5, -2], [3, 5], [9, 2]].map(([x, y]) => C(x, y, 1.3, '#b0785a')).join('');
      case 'glitter': return glitter(-11, -9, 22, 18, 7, 2, ['#fff6b0', '#ffffff', '#ffb3d9']);
      case 'hearts2': return at(HEART, -5, 3, 7, '#ff8fc7') + at(HEART, 6, -2, 5.5, '#ff8fc7') + at(HEART, 1, -10, 4, '#ff4fa3');
    }
    const m = STK_MID[kind]; if (!m) return '';
    return `<g transform="translate(${-m[0]} ${-m[1]})">${sticker(kind)}</g>`;
  }
  TT.stickerPiece = stickerPiece;
  TT.placedStickers = m => (m.stickers || []).map(t => `<g transform="translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.r || 0})">${stickerPiece(t.k)}</g>`).join('');
  TT.drawLashes = lashes; TT.drawEye = eye;

  TT.face = function (S, expr) {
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
    const lid = m.shadow ? TT.mix(sk, base(m.shadow), .45) : sk;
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
    if (m.stickers && m.stickers.length) s += TT.placedStickers(m);
    s += `<g class="fx-expr">${expr ? expression(S, expr, sk, d) : ''}</g>`;
    // talking mouth: opened by the voice code while she speaks
    s += `<g class="talk" transform="translate(150 184)"><g class="tm" transform="scale(1 0)"><ellipse rx="9" ry="7.5" fill="#7a2140" stroke="${m.lips ? shade(base(m.lips), -0.3) : '#a0405a'}" stroke-width="1.6"/><ellipse cy="4" rx="5.5" ry="3" fill="#ff7d9b"/><rect x="-6" y="-7" width="12" height="3.2" rx="1.5" fill="#fff"/></g></g>`;
    return s;
  };
  // faces for the talking friend: happy, sleepy, surprised, yuck, love, wink, listen
  function expression(S, ex, sk, d) {
    if (!ex) return '';
    const sh = S.makeup.shadow ? base(S.makeup.shadow) : null;
    // closed eye: skin over the eye, then a soft tint of eyeshadow on the upper lid only
    const cover = x => E(x, 148, 13.6, 15.4, sk, '') + (sh ? E(x, 143, 13, 8.5, sh, '', 'opacity=".55"') : '');
    const lc = '#2b2330';
    let s = '';
    if (ex === 'happy' || ex === 'love' || ex === 'giggle') s += cover(127) + cover(173) + L('M115,152 Q127,138 139,152', lc, 3.4) + L('M161,152 Q173,138 185,152', lc, 3.4);
    if (ex === 'sleep') s += cover(127) + cover(173) + L('M115,148 Q127,158 139,148', lc, 3) + L('M161,148 Q173,158 185,148', lc, 3) + L('M118,152 l-3,4 M127,155 l0,4 M136,152 l3,4 M164,152 l-3,4 M173,155 l0,4 M182,152 l3,4', lc, 1.6);
    if (ex === 'wink') s += cover(173) + L('M161,150 Q173,142 185,150', lc, 3.4);
    if (ex === 'yuck') s += cover(127) + cover(173) + L('M116,144 L136,151 L116,156', lc, 3.2) + L('M184,144 L164,151 L184,156', lc, 3.2);
    if (ex === 'love') s += at(HEART, 127, 148, 13, '#ff4f8b', '#c2285e', 1.2) + at(HEART, 173, 148, 13, '#ff4f8b', '#c2285e', 1.2);
    if (ex === 'spicy') s += E(112, 170, 14, 9, '#ff3b3b', '', 'opacity=".55"') + E(188, 170, 14, 9, '#ff3b3b', '', 'opacity=".55"');
    // mouths
    const mouthBg = P('M134,176 Q150,172 166,176 Q166,196 150,197 Q134,196 134,176Z', sk, '');
    if (ex === 'happy' || ex === 'giggle' || ex === 'love') s += mouthBg + P('M136,178 Q150,182 164,178 Q162,197 150,197 Q138,197 136,178Z', '#7a2140', '#a0405a', 'stroke-width="1.6"') + P('M140,179 Q150,182 160,179 L159,183 Q150,185 141,183Z', '#fff') + E(150, 192, 6, 3.4, '#ff7d9b');
    if (ex === 'surprised' || ex === 'listen') s += mouthBg + E(150, 186, ex === 'listen' ? 4 : 6.5, ex === 'listen' ? 4 : 8.5, '#7a2140', '#a0405a', 'stroke-width="1.6"');
    if (ex === 'sleep') s += mouthBg + E(150, 186, 3.4, 4, '#7a2140', '#a0405a', 'stroke-width="1.4"');
    if (ex === 'yuck' || ex === 'spicy') s += mouthBg + P('M136,186 Q143,180 150,186 Q157,192 164,186', 'none', '#a0405a', 'stroke-width="3" stroke-linecap="round"') + (ex === 'yuck' ? P('M146,187 Q150,198 156,190 Z', '#ff7d9b', '#c0566e') : '');
    return s;
  }

  /* ---------------- nails on the full body ---------------- */
  // little cartoon hands hanging at the sides, palms in, thumbs forward
  const SF = [[-6.9, 8.2, 6, 4], [-2.3, 10.6, 2, 3], [2.3, 11.6, -1, 2], [6.6, 10.2, -5, 1]]; // x, length, angle, nail index
  function smallHands(S) {
    const sk = S.skin, d = shade(sk, -0.22);
    const palm = 'M-8.6,-3 C-10.6,4 -11,11 -9.6,17.5 Q0,21 9.2,17.5 C10.8,11 10.4,4 8.6,-3 Z';
    const fing = ([x, len, a]) => `<rect x="-2.35" y="-3" width="4.7" height="${len + 3}" rx="2.35" transform="translate(${x} 15.5) rotate(${a})"/>`;
    const thumb = '<rect x="-2.9" y="-1" width="5.8" height="12.5" rx="2.9" transform="translate(7.2 3.5) rotate(-30)"/>';
    const shapes = SF.map(fing).join('') + thumb + `<path d="${palm}"/>`;
    const nails = SF.map(([x, len, a, ni]) => {
      const n = S.nails.list[ni] || {};
      return `<ellipse cx="0" cy="${len - 2.4}" rx="1.65" ry="2.2" transform="translate(${x} 15.5) rotate(${a})" fill="${n.c ? base(n.c) : '#f6d3cf'}" stroke="${n.c ? (isG(n.c) ? '#8f74b8' : shade(n.c, -0.3)) : d}" stroke-width=".5"/>`;
    }).join('');
    const t = S.nails.list[0] || {};
    const tn = `<ellipse cx="0" cy="9" rx="1.9" ry="2.2" transform="translate(7.2 3.5) rotate(-30)" fill="${t.c ? base(t.c) : '#f6d3cf'}" stroke="${t.c ? (isG(t.c) ? '#8f74b8' : shade(t.c, -0.3)) : d}" stroke-width=".5"/>`;
    const one = `<g fill="${sk}" stroke="${d}" stroke-width="4.4" stroke-linejoin="round">${shapes}</g><g fill="${sk}">${shapes}</g>` +
      `<path d="M-6,10 Q0,12.5 6,10" fill="none" stroke="${d}" stroke-width=".8" opacity=".45"/>` + nails + tn;
    return `<g class="lhand" transform="translate(89.5 337)">${one}</g><g class="rhand" transform="translate(210.5 337) scale(-1 1)">${one}</g>`;
  }

  /* ---------------- whole character ---------------- */
  const PANTS = { jeans: 1, leggings: 1, shorts: 1, flares: 1, joggers: 1, overalls: 1 };
  function parts(S, opt) {
    const sk = S.skin, d = shade(sk, -0.22), o = S.outfit;
    const get = slot => TT.drawItem(o[slot] && TT.ITEMS[o[slot]]);
    const dress = get('dress');
    const bi = o.bottom && TT.ITEMS[o.bottom];
    const p = {};
    p.pre = get('back')[0] + TT.hairBack(S.hair.style, S.hair.color);
    p.legs = SYM(P('M114,332 L148,332 L146,440 L143,541 L125,541 L121,440 Z', sk, d) + E(131, 547, 15, 8, sk, d));
    p.torso = P('M138,186 L162,186 L163,222 Q150,228 137,222 Z', sk, d) + P('M112,226 Q150,212 188,226 L183,300 L190,340 L110,340 L117,300 Z', sk, d) +
      // base leotard so nobody is ever without clothes
      P('M116,240 L120,218 L128,218 Q150,238 172,218 L180,218 L184,240 L183,300 L189,338 Q170,336 150,352 Q130,336 111,338 L117,300 Z', '#fde3f1', '#e7b6cf');
    p.feet = get('socks')[0] + get('shoes')[0];
    p.bottom = get('bottom')[0];
    p.pants = !!(bi && PANTS[bi.shape]);
    p.post = dress[0] +
      SYM(`<path d="M115,232 Q99,290 90,340" fill="none" stroke="${d}" stroke-width="22.4" stroke-linecap="round"/><path d="M115,232 Q99,290 90,340" fill="none" stroke="${sk}" stroke-width="18"/>`) +
      get('top')[0] + dress[1] + get('jacket')[0] + smallHands(S) + get('neck')[0] + get('hand')[0] +
      TT.face(S, opt.expr) + TT.hairFront(S.hair.style, S.hair.color) + get('hairacc')[0] + get('hat')[0] + get('eyewear')[0];
    return p;
  }
  TT.renderCharacter = function (S, opt = {}) {
    const p = parts(S, opt);
    return `<g class="char">${p.pre + p.legs + p.torso + p.feet + p.bottom + p.post}</g>`;
  };
  // the same character with legs that can step: pose it with TT.poseRig
  TT.renderRig = function (S, opt = {}, uid = 'rig') {
    const p = parts(S, opt);
    const clips = `<clipPath id="${uid}U"><rect x="-200" y="-300" width="700" height="647"/></clipPath><clipPath id="${uid}L"><rect x="-200" y="343" width="350.5" height="500"/></clipPath><clipPath id="${uid}R"><rect x="149.5" y="343" width="350" height="500"/></clipPath>`;
    const swing = p.legs + p.feet + (p.pants ? p.bottom : '');
    return `<g class="char rig">${clips}${p.pre}<g clip-path="url(#${uid}U)">${p.legs + p.feet}</g>${p.torso}` +
      `<g class="legL"><g clip-path="url(#${uid}L)">${swing}</g></g><g class="legR"><g clip-path="url(#${uid}R)">${swing}</g></g>` +
      (p.pants ? `<g clip-path="url(#${uid}U)">${p.bottom}</g>` : p.bottom) + p.post + `</g>`;
  };
  // phase: walking cycle in radians; amount 0 = standing still
  TT.poseRig = function (root, phase, amount = 1) {
    if (!root) return;
    // seen from the front: legs take turns lifting, with a small swing
    const a = Math.sin(phase) * amount;
    const l = root.querySelector('.legL'), r = root.querySelector('.legR');
    const liftL = Math.max(0, a) * 16, liftR = Math.max(0, -a) * 16;
    if (l) l.setAttribute('transform', `translate(0 ${(-liftL).toFixed(1)}) rotate(${(a * 4).toFixed(1)} 131 345) translate(131 345) scale(1 ${(1 - liftL / 260).toFixed(3)}) translate(-131 -345)`);
    if (r) r.setAttribute('transform', `translate(0 ${(-liftR).toFixed(1)}) rotate(${(a * 4).toFixed(1)} 169 345) translate(169 345) scale(1 ${(1 - liftR / 260).toFixed(3)}) translate(-169 -345)`);
  };

  // head only (for salon thumbnails etc.)
  TT.renderHead = function (S, style, color) {
    const sk = S.skin, d = shade(sk, -0.22);
    const s2 = Object.assign({}, S, { hair: { style, color } });
    return TT.hairBack(style, color) + P('M138,186 L162,186 L163,222 Q150,228 137,222 Z', sk, d) + P('M104,240 Q110,222 150,218 Q190,222 196,240 L196,262 L104,262Z', '#fde3f1', '#e7b6cf') + TT.face(s2) + TT.hairFront(style, color);
  };

  /* ---------------- the big hand (nail salon) ---------------- */
  TT.NAIL_SHAPES = ['round', 'square', 'almond', 'coffin', 'stiletto', 'short', 'oval', 'lipstick', 'flare'];
  TT.NAIL_ARTS = ['glitter', 'dots', 'stripes', 'hearts', 'stars', 'french', 'rainbow', 'ombre', 'flowers', 'moon', 'zebra', 'checks',
    'leopard', 'swirl', 'tiedye', 'sprinkles', 'clouds', 'cherries', 'lightning', 'smiley', 'chevron', 'marble', 'strawberry', 'snowflake', 'butterflies', 'gingham'];
  TT.NAIL_GEMS = ['pinkgem', 'diamond', 'pearl', 'goldstar', 'heart', 'bow', 'butterfly', 'bluegem', 'purplegem', 'crown', 'flowergem', 'moongem', 'cherry', 'shell', 'rainbowgem', 'pearls3'];
  TT.POLISH = ['#ff4d6d', '#ff8fc7', '#ff4fa3', '#ffc4e1', '#c9a7ff', '#9b6bff', '#7cc8ff', '#4a8dff', '#7de3c4', '#2bbfb0', '#6cd47e', '#ffe066', '#ff9a3c', '#ff7a7a', '#ffffff', '#3a3550', 'g:gold', 'g:silver', 'g:holo', 'g:rainbow', 'g:galaxy', 'g:unicorn', 'g:sunset', 'g:ocean',
    '#b5179e', '#ffb3a7', '#ffd8a8', '#e9d8ff', '#a0e9ff', '#b8f2a0', '#ff6b35', '#e8cfc0', '#7b2cbf', '#c9184a', '#00b4d8', '#ffafcc',
    'g:mermaid', 'g:cottoncandy', 'g:rosegold', 'g:lemonade', 'g:lime', 'g:twilight', 'g:berry', 'g:mintsky', 'g:peachy'];

  function nailPath(w, h, shape) {
    const hw = w / 2, b = `Q0,${h + 4} ${-hw},${h}Z`;
    switch (shape) {
      case 'square': return `M${-hw},${h} L${-hw},4 Q${-hw},0 ${-hw + 4},0 L${hw - 4},0 Q${hw},0 ${hw},4 L${hw},${h} ${b}`;
      case 'almond': return `M${-hw},${h} C${-hw},${h * .4} ${-w * .22},${-h * .25} 0,${-h * .32} C${w * .22},${-h * .25} ${hw},${h * .4} ${hw},${h} ${b}`;
      case 'stiletto': return `M${-hw},${h} C${-hw},${h * .3} ${-w * .1},${-h * .4} 0,${-h * .72} C${w * .1},${-h * .4} ${hw},${h * .3} ${hw},${h} ${b}`;
      case 'coffin': return `M${-hw},${h} L${-w * .34},${-h * .45} L${w * .34},${-h * .45} L${hw},${h} ${b}`;
      case 'short': return `M${-hw},${h} L${-hw},${h * .5} A${hw},${hw * .8} 0 0 1 ${hw},${h * .5} L${hw},${h} ${b}`;
      case 'oval': return `M${-hw},${h} L${-hw},${h * .25} C${-hw},${-h * .2} ${hw},${-h * .2} ${hw},${h * .25} L${hw},${h} ${b}`;
      case 'lipstick': return `M${-hw},${h} L${-hw},${h * .18} Q${-hw},${-h * .02} ${-hw + 4},${-h * .06} L${hw - 2},${-h * .36} Q${hw},${-h * .36} ${hw},${-h * .3} L${hw},${h} ${b}`;
      case 'flare': return `M${-hw},${h} L${-w * .66},${-h * .14} Q0,${-h * .26} ${w * .66},${-h * .14} L${hw},${h} ${b}`;
      default: return `M${-hw},${h} L${-hw},${hw} A${hw},${hw} 0 0 1 ${hw},${hw} L${hw},${h} ${b}`;
    }
  }
  TT.nailPath = nailPath;
  function nailTop(h, shape) { return shape === 'oval' ? -h * .06 : shape === 'lipstick' ? -h * .2 : shape === 'flare' ? -h * .2 : shape === 'stiletto' ? -h * .72 : shape === 'coffin' ? -h * .45 : shape === 'almond' ? -h * .32 : shape === 'short' ? h * .5 - 12 : 0; }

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
      case 'leopard': { let s = ''; for (let k = 0; k < 7; k++) { const x = -hw + 4 + ((k * 7 + seed * 3) % Math.max(1, w - 8)), y = top + 6 + (k * hh / 7); s += `<path d="M${x - 3},${y.toFixed(1)} q3,-4 6,0 q-1,4 -3,3 q-2,1 -3,-3z" fill="#7a4a1a"/>` + C(x.toFixed(1), (y + .5).toFixed(1), 1.4, '#ffcf4a'); } return s; }
      case 'swirl': return `<path d="M${-hw},${top + hh * .3} C${-hw / 2},${top} ${hw / 2},${top + hh * .55} ${hw},${top + hh * .25} M${-hw},${top + hh * .7} C${-hw / 2},${top + hh * .45} ${hw / 2},${top + hh * .95} ${hw},${top + hh * .65}" stroke="#ffffff" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
      case 'tiedye': return ['#ff8fc7', '#ffe066', '#7cc8ff', '#c9a7ff'].map((c, i) => C((-hw / 2 + (i % 2) * hw).toFixed(1), (top + hh * (.3 + Math.floor(i / 2) * .45)).toFixed(1), hw * .9, c, null, 'opacity=".75"')).join('');
      case 'sprinkles': { const cs = ['#ff4d6d', '#ffe066', '#7cc8ff', '#7de3c4', '#ffffff', '#c9a7ff']; let s = ''; for (let k = 0; k < 12; k++) { const x = -hw + 3 + ((k * 5 + seed) % Math.max(1, w - 6)), y = top + 4 + ((k * 11) % Math.max(1, hh - 6)); s += `<rect x="${x}" y="${y.toFixed(1)}" width="5" height="1.8" rx=".9" fill="${cs[k % 6]}" transform="rotate(${(k * 47) % 180} ${x + 2.5} ${y.toFixed(1)})"/>`; } return s; }
      case 'clouds': return E(-hw * .35, top + hh * .35, hw * .55, hh * .1, '#ffffff') + E(hw * .15, top + hh * .3, hw * .45, hh * .12, '#ffffff') + E(hw * .2, top + hh * .72, hw * .6, hh * .1, '#ffffff');
      case 'cherries': { const y = top + hh * .55; return `<path d="M-3,${y} Q0,${y - 12} 4,${y - 16} M3,${y} Q3,${y - 10} 4,${y - 16}" stroke="#3f8f3a" stroke-width="1.4" fill="none"/>` + C(-3, y.toFixed(1), 3.6, '#e0203e') + C(3.5, (y + 1).toFixed(1), 3.6, '#ff3355') + C(-4.2, (y - 1.2).toFixed(1), 1, '#ffffff'); }
      case 'lightning': { const y = top + hh * .2; return `<path d="M2,${y} L-5,${y + hh * .35} L0,${y + hh * .35} L-3,${y + hh * .7} L6,${y + hh * .28} L1,${y + hh * .28} Z" fill="#ffe066" stroke="#e0a526" stroke-width="1"/>`; }
      case 'smiley': { const y = top + hh * .5, rr = Math.min(hw * .85, hh * .28); return C(0, y.toFixed(1), rr, '#ffe066', '#e0a526', 'stroke-width="1"') + C(-rr * .35, (y - rr * .2).toFixed(1), rr * .12, '#3a3550') + C(rr * .35, (y - rr * .2).toFixed(1), rr * .12, '#3a3550') + `<path d="M${-rr * .45},${y + rr * .15} Q0,${y + rr * .6} ${rr * .45},${y + rr * .15}" stroke="#3a3550" stroke-width="1.3" fill="none" stroke-linecap="round"/>`; }
      case 'chevron': { let s = ''; for (let y = top + 4; y < h + 6; y += 9) s += `<path d="M${-hw - 2},${y} L0,${y - 6} L${hw + 2},${y}" stroke="#ffffff" stroke-width="3" fill="none" stroke-linejoin="round"/>`; return s; }
      case 'marble': return `<path d="M${-hw},${top + hh * .2} C${-hw * .2},${top + hh * .35} ${hw * .2},${top + hh * .1} ${hw * .6},${top + hh * .5} S${hw},${top + hh * .8} ${hw * .2},${h}" stroke="#ffffff" stroke-width="2.2" fill="none" opacity=".9"/><path d="M${-hw * .6},${top + hh * .55} C${-hw * .2},${top + hh * .6} 0,${top + hh * .8} ${hw * .4},${top + hh * .75}" stroke="#b8bfd0" stroke-width="1.2" fill="none"/>`;
      case 'strawberry': { const y = top + hh * .5; return `<path d="M0,${y + 9} C-9,${y + 2} -8,${y - 6} 0,${y - 5} C8,${y - 6} 9,${y + 2} 0,${y + 9}Z" fill="#ff3355" stroke="#c2283e" stroke-width="1"/>` + `<path d="M-4,${y - 6} L0,${y - 3} L4,${y - 6} L0,${y - 8}Z" fill="#3f8f3a"/>` + [[-3, y - 1], [2, y], [-1, y + 4], [3, y + 4]].map(([a, b2]) => C(a, b2.toFixed(1), .9, '#ffe066')).join(''); }
      case 'snowflake': { const y = top + hh * .45, rr = Math.min(hw * .8, 8); let s = ''; for (let k = 0; k < 3; k++) s += `<path d="M0,${y} m${-rr * Math.cos(k * 1.047)},${-rr * Math.sin(k * 1.047)} l${2 * rr * Math.cos(k * 1.047)},${2 * rr * Math.sin(k * 1.047)}" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`; return s + C(0, y.toFixed(1), 1.8, '#bfe6ff'); }
      case 'butterflies': return [[-2, top + hh * .35, 1], [3, top + hh * .72, .65]].map(([x, y, k]) => `<g transform="translate(${x} ${y.toFixed(1)}) scale(${k})"><path d="M0,0 C-5,-7 -10,-2 -6,2 C-8,6 -3,7 0,1 C3,7 8,6 6,2 C10,-2 5,-7 0,0Z" fill="#ffffff" stroke="#c9a7ff" stroke-width="1"/></g>`).join('');
      case 'gingham': { let s = ''; for (let x = -hw; x < hw; x += 8) s += `<rect x="${x}" y="${top}" width="4" height="${hh + 4}" fill="#ffffff" opacity=".45"/>`; for (let y = top; y < h; y += 8) s += `<rect x="${-hw}" y="${y}" width="${w}" height="4" fill="#ffffff" opacity=".45"/>`; return s; }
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
      case 'purplegem': return g(P('M0,-6 L6,0 L0,6 L-6,0Z', '#b388ff', '#7b2cbf', 'stroke-width="1"') + P('M0,-6 L2,0 L0,6 L-2,0Z', '#efe3ff'));
      case 'crown': return g(P('M-7,4 L-7,-3 L-3.5,0 L0,-6 L3.5,0 L7,-3 L7,4Z', base('g:gold'), '#c99a1e', 'stroke-width="1"') + C(0, 1, 1.3, '#ff4fa3'));
      case 'flowergem': return g(at(FLOWER, 0, 0, 7, '#ffffff', '#ff8fc7', 1) + C(0, 0, 2.2, '#ffd24a'));
      case 'moongem': return g(P('M2,-6 A6,6 0 1 0 2,6 A4.5,4.5 0 1 1 2,-6Z', base('g:silver'), '#9aa3b8', 'stroke-width="1"'));
      case 'cherry': return g(L('M-2,1 Q0,-6 3,-7 M2,1 Q2,-4 3,-7', '#3f8f3a', 1.2) + C(-2.5, 2, 3, '#e0203e') + C(2.5, 2.5, 3, '#ff3355'));
      case 'shell': return g(P('M0,5 L-6,-1 Q-5,-6 0,-6 Q5,-6 6,-1Z', '#ffd6e0', '#d98f7e', 'stroke-width="1"') + L('M0,5 L-3,-5 M0,5 L0,-6 M0,5 L3,-5', '#d98f7e', .8));
      case 'rainbowgem': return g(P('M0,-6 L6,0 L0,6 L-6,0Z', base('g:rainbow'), '#9775fa', 'stroke-width="1"') + P('M0,-6 L2,0 L0,6 L-2,0Z', '#ffffff', null, 'opacity=".6"'));
      case 'pearls3': return g(C(-5, 1, 2.6, '#fffaf2', '#d8cbb8', 'stroke-width=".8"') + C(0, -1, 3, '#fffaf2', '#d8cbb8', 'stroke-width=".8"') + C(5, 1, 2.6, '#fffaf2', '#d8cbb8', 'stroke-width=".8"'));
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

  // back of a right hand, thumb on the left, proportions taken from a real hand
  // a child's hand: short chubby fingers, a soft round palm
  const FINGERS = [ // [baseX, baseY, angle, length, width]  (thumb first, then index..pinky)
    [160, 380, -56, 102, 44],
    [154, 266, -12, 112, 38],
    [193, 256, -2, 130, 39],
    [231, 261, 8, 120, 37],
    [266, 280, 18, 92, 33],
  ];
  const fingerPath = (len, w) => { const t = w * .49; return `M${-w / 2},34 L${-t},${-len + t} A${t},${t} 0 0 1 ${t},${-len + t} L${w / 2},34 Z`; };
  TT.renderHand = function (S, prefix = 'h') {
    const sk = S.skin, d = shade(sk, -0.26), crease = shade(sk, -0.18);
    const palm = 'M136,262 Q190,238 252,250 Q282,258 288,286 C296,330 290,384 270,428 L162,432 C150,410 136,386 131,352 C126,320 127,288 136,262 Z';
    const arm = 'M161,416 L273,412 C278,450 282,488 286,530 L150,530 C154,490 158,450 161,416 Z';
    const fg = ([x, y, a, len, w]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="${fingerPath(len, w)}"/>`;
    const fingers = FINGERS.map(fg).join('');
    const fillet = 'M100,368 C136,386 156,410 160,446 L210,446 L200,360 Z';
    let s = `<clipPath id="${prefix}above"><path clip-rule="evenodd" d="M0,0 H400 V560 H0 Z ${palm}"/></clipPath>`;
    s += `<g fill="${sk}" stroke="${d}" stroke-width="6" stroke-linejoin="round"><path d="${arm}"/><path d="${palm}"/><path d="${fillet}"/>${fingers}</g>`;
    s += `<g fill="${sk}"><path d="${arm}"/><path d="${palm}"/><path d="${fillet}"/>${fingers}</g>`;
    // outline each finger again, but only above the hand, so the gaps between fingers stay crisp
    s += `<g clip-path="url(#${prefix}above)">${FINGERS.slice(1).map(f => `<g fill="${sk}" stroke="${d}" stroke-width="6">${fg(f)}</g><g fill="${sk}">${fg(f)}</g>`).join('')}</g>`;
    // web of the thumb and a soft line where the thumb meets the hand
    s += L('M150,330 Q160,352 168,378', crease, 2.2, 'opacity=".5"');
    // knuckle bumps
    s += [[155, 282, -12], [193, 272, -2], [231, 277, 8], [264, 296, 18]].map(([x, y, a]) => `<ellipse cx="0" cy="0" rx="4.5" ry="2.6" transform="translate(${x} ${y}) rotate(${a})" fill="${d}" opacity=".22"/>`).join('');
    // one soft crease per finger, rosy fingertips
    s += FINGERS.map(([x, y, a, len, w], i) => {
      const j = -len * (i ? .5 : .46), c = w * .18;
      return `<g transform="translate(${x} ${y}) rotate(${a})"><g opacity=".38">${L(`M${-c},${j + 2} Q0,${j - 2} ${c},${j + 2}`, crease, 1.8)}</g></g>`;
    }).join('');
    s += `<rect class="hand-hit" data-drop="hand" x="40" y="60" width="270" height="420" fill="transparent"/>`;
    const shape = S.nails.shape;
    FINGERS.forEach(([x, y, a, len, w], i) => {
      const nw = w * (i ? .6 : .58), nh = w * (i ? .66 : .62);
      const n = S.nails.list[i] || {};
      s += `<g class="nail" data-drop="nail" data-nail="${i}" transform="translate(${x} ${y}) rotate(${a}) translate(0 ${-len + 6})">${TT.drawNail(n, shape, nw, nh, `${prefix}nc${i}`, i * 7 + 1)}<rect x="${-nw / 2 - 8}" y="${-nh}" width="${nw + 16}" height="${nh * 2 + 10}" fill="transparent"/></g>`;
    });
    // bracelet on the wrist, then a cosy sleeve cuff
    s += P('M158,436 Q216,450 276,432 L278,452 Q216,470 156,456Z', base('g:gold'), '#c99a1e') + C(217, 456, 6.5, '#ff8fc7', '#d0569a');
    s += P('M146,494 Q218,508 290,490 L294,534 L142,534 Z', '#ff9fd0', '#e0559c') + L('M166,500 L164,532 M190,503 L189,534 M214,505 L214,534 M238,503 L239,534 M262,499 L264,532', '#e0559c', 2, 'opacity=".5"');
    return s;
  };

})(window.TT);
