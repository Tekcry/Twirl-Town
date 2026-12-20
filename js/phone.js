/* Twirl Town - phone case studio art: case, stickers, charms */
'use strict';
(function (TT) {
  const { P, C, E, R, L, at, bow, glitter } = TT.H;
  const { HEART, STAR, SPARK, FLOWER, paint, base, shade } = TT;
  const WS = '#ffffff';
  // every sticker drawn around (0,0), roughly 60 units across, with a white "die-cut" edge
  const edge = (d, f, extra = '') => `<path d="${d}" fill="${WS}" stroke="${WS}" stroke-width="9" stroke-linejoin="round" ${extra}/><path d="${d}" fill="${f}" ${extra}/>`;
  const u = (d, k) => d.replace(/-?\d*\.?\d+/g, n => (+n * k).toFixed(2));
  TT.STICKERS = {
    heart: edge(u(HEART, 56), '#ff4d6d') + E(-12, -10, 6, 4, '#fff', '', 'opacity=".6"'),
    star: edge(u(STAR, 32), '#ffcf4a') + C(-6, -2, 2.4, '#5a3d6e') + C(6, -2, 2.4, '#5a3d6e') + L('M-4,5 Q0,8 4,5', '#5a3d6e', 1.6),
    rainbow: `<path d="M-30,12 A30,30 0 0 1 30,12" fill="none" stroke="#fff" stroke-width="40"/>` + TT.GRADS.rainbow.slice(0, 5).map((c, i) => `<path d="M${-28 + i * 5},12 A${28 - i * 5},${28 - i * 5} 0 0 1 ${28 - i * 5},12" fill="none" stroke="${c}" stroke-width="5.4"/>`).join('') + C(-24, 14, 9, '#fff') + C(-14, 16, 8, '#fff') + C(24, 14, 9, '#fff') + C(14, 16, 8, '#fff'),
    cloud: edge('M-26,12 A12,12 0 0 1 -18,-8 A16,16 0 0 1 12,-14 A13,13 0 0 1 26,12Z', '#bfe6ff') + C(-6, 0, 2, '#5a3d6e') + C(6, 0, 2, '#5a3d6e') + E(-12, 5, 3, 2, '#ff9ccf') + E(12, 5, 3, 2, '#ff9ccf'),
    unicorn: edge('M-22,26 Q-26,-6 -4,-18 L6,-34 L8,-16 Q24,-8 22,10 Q20,24 8,26Z', '#ffffff') + P('M2,-16 L6,-34 L10,-16Z', base('g:gold'), '#c99a1e', 'stroke-width="1"') + TT.GRADS.rainbow.slice(0, 4).map((c, i) => E(-14 + i * 2, -10 + i * 8, 6, 8, c)).join('') + C(8, 0, 2.4, '#2b2330') + E(16, 12, 3, 2, '#ffb3d0'),
    cat: edge('M-24,-24 L-12,-12 Q0,-16 12,-12 L24,-24 L24,6 Q24,26 0,26 Q-24,26 -24,6Z', '#ffb35c') + C(-9, 2, 2.6, '#2b2330') + C(9, 2, 2.6, '#2b2330') + at(HEART, 0, 9, 5, '#ff6f8f') + L('M-12,12 L-26,10 M12,12 L26,10', '#7a5a4a', 1.2),
    butterfly: edge('M0,0 C-10,-28 -34,-22 -26,-2 C-34,14 -12,24 0,6 C12,24 34,14 26,-2 C34,-22 10,-28 0,0Z', '#c9a7ff') + C(-16, -10, 4, '#ff8fc7') + C(16, -10, 4, '#ff8fc7') + L('M0,-12 L0,16', '#5a3d6e', 3),
    flower: `<g transform="scale(30)"><path d="${FLOWER}" fill="#fff" stroke="#fff" stroke-width=".3" stroke-linejoin="round"/><path d="${FLOWER}" fill="#ff8fc7"/></g>` + C(0, 0, 9, '#ffe066') + C(-3, -2, 1.6, '#5a3d6e') + C(3, -2, 1.6, '#5a3d6e'),
    cupcake: edge('M-18,4 L18,4 L12,28 L-12,28Z M-22,6 Q-26,-12 -8,-14 Q0,-28 8,-14 Q26,-12 22,6Z', '#ff9ccf') + P('M-18,4 L18,4 L12,28 L-12,28Z', '#ffd6a5') + L('M-8,8 L-6,26 M0,8 L0,26 M8,8 L6,26', '#e0a070', 1.4) + C(0, -20, 5, '#ff4d5e') + glitter(-18, -12, 36, 14, 6, 3, ['#fff', '#7cc8ff', '#ffe066']),
    icecream: edge('M-14,0 L14,0 L0,30Z M-16,0 A16,16 0 0 1 16,0Z', '#7de3c4') + P('M-14,0 L14,0 L0,30Z', '#e8b16a') + L('M-7,6 L5,18 M7,6 L-4,20', '#b98238', 1.2) + C(0, -18, 4, '#ff4d5e'),
    crown: edge('M-26,16 L-28,-16 L-12,-2 L0,-22 L12,-2 L28,-16 L26,16Z', base('g:gold')) + C(0, 6, 4, '#ff4d6d') + C(-14, 8, 3, '#7cc8ff') + C(14, 8, 3, '#7cc8ff'),
    smiley: edge('M-26,0 A26,26 0 1 0 26,0 A26,26 0 1 0 -26,0Z', '#ffe066') + E(-8, -6, 3, 5, '#5a3d6e') + E(8, -6, 3, 5, '#5a3d6e') + L('M-12,6 Q0,18 12,6', '#5a3d6e', 3),
    cherry: L('M-10,8 Q-6,-14 6,-24 M10,10 Q8,-10 6,-24', '#fff', 9) + L('M-10,8 Q-6,-14 6,-24 M10,10 Q8,-10 6,-24', '#3a9a4a', 2.6) + edge('M-22,12 A12,12 0 1 0 2,12 A12,12 0 1 0 -22,12Z M-2,14 A12,12 0 1 0 22,14 A12,12 0 1 0 -2,14Z', '#ff4d5e') + E(6, -24, 10, 5, '#6cd47e', '', 'transform="rotate(-20 6 -24)"'),
    moon: edge('M6,-28 A28,28 0 1 0 26,16 A22,22 0 1 1 6,-28Z', '#fff2a8') + C(-8, 0, 2.4, '#5a3d6e') + L('M-12,8 Q-8,11 -4,8', '#5a3d6e', 1.6),
    music: edge('M-6,-24 L20,-30 L20,10 A8,7 0 1 1 14,4 L14,-18 L0,-14 L0,16 A8,7 0 1 1 -6,10Z', '#9b6bff'),
    strawberry: edge('M-22,-6 Q0,-18 22,-6 Q20,22 0,30 Q-20,22 -22,-6Z', '#ff4d5e') + P('M-14,-12 L-6,-6 L0,-16 L6,-6 L14,-12 L10,-2 L-10,-2Z', '#6cd47e') + [[-10, 4], [0, 10], [10, 4], [-6, 18], [6, 18]].map(([x, y]) => E(x, y, 1.5, 2.2, '#ffe066')).join(''),
    sparkle: edge(u(SPARK, 30), '#ffe066') + at(SPARK, 18, -18, 9, '#ff9ccf') + at(SPARK, -20, 16, 7, '#7cc8ff'),
    bow: `<g>${bow(0, 0, 1.3, '#ffffff', '#ffffff')}</g>` + bow(0, 0, 1.15, '#ff8fc7', '#d0569a'),
    donut: edge('M-26,0 A26,26 0 1 0 26,0 A26,26 0 1 0 -26,0Z', '#e8b16a') + P('M-20,-2 Q-22,-20 0,-21 Q22,-20 20,-2 Q14,8 0,6 Q-14,8 -20,-2Z', '#ff9ccf') + C(0, 0, 7, '#fff', '#fff') + [[-12, -10, '#7cc8ff'], [8, -14, '#ffe066'], [14, -4, '#6cd47e'], [-14, 0, '#fff']].map(([x, y, c]) => R(x, y, 6, 2, 1, c)).join(''),
    diamond: edge('M-24,-8 L-12,-24 L12,-24 L24,-8 L0,26Z', '#a6e3ff') + L('M-24,-8 L24,-8 M-12,-24 L-6,-8 L0,26 M12,-24 L6,-8 L0,26', '#ffffff', 1.6),
    paw: edge('M-14,16 Q-16,0 0,-2 Q16,0 14,16 Q0,24 -14,16Z', '#ff8fc7') + edge('M-20,-6 A6,7 0 1 0 -8,-6 A6,7 0 1 0 -20,-6Z M-8,-16 A6,7 0 1 0 4,-16 A6,7 0 1 0 -8,-16Z M4,-14 A6,7 0 1 0 16,-14 A6,7 0 1 0 4,-14Z M14,-2 A6,7 0 1 0 24,-2 A6,7 0 1 0 14,-2Z', '#ff8fc7'),
    planet: edge('M-20,0 A20,20 0 1 0 20,0 A20,20 0 1 0 -20,0Z', '#c9a7ff') + E(0, 2, 32, 8, 'none', '#ffe066', 'stroke-width="4" transform="rotate(-15)"') + C(-6, -6, 4, '#ffffff', '', 'opacity=".5"'),
    lips: edge('M-26,0 Q-14,-16 0,-8 Q14,-16 26,0 Q14,20 0,20 Q-14,20 -26,0Z', '#ff4d6d') + L('M-22,1 Q0,8 22,1', '#c2183b', 2),
    peace: edge('M-24,0 A24,24 0 1 0 24,0 A24,24 0 1 0 -24,0Z', '#7de3c4') + C(0, 0, 18, 'none', '#ffffff', 'stroke-width="4"') + L('M0,-18 L0,18 M0,2 L-13,13 M0,2 L13,13', '#ffffff', 4),
    bunny: edge('M-14,-6 L-14,-34 Q-8,-40 -4,-30 L-2,-10 L2,-10 L4,-30 Q8,-40 14,-34 L14,-6 Q24,0 22,14 Q18,28 0,28 Q-18,28 -22,14 Q-24,0 -14,-6Z', '#ffffff') + C(-7, 8, 2.4, '#2b2330') + C(7, 8, 2.4, '#2b2330') + at(HEART, 0, 14, 5, '#ff8fb1') + E(-9, -22, 2.5, 8, '#ffc4e1') + E(9, -22, 2.5, 8, '#ffc4e1'),
    dino: edge('M-28,20 Q-28,-2 -8,-6 L-6,-22 Q4,-32 16,-24 Q24,-18 18,-10 L8,-10 L8,0 Q22,4 26,20Z', '#6cd47e') + C(8, -20, 2.2, '#2b2330') + P('M-20,-4 L-16,-12 L-12,-6 L-8,-14 L-4,-8Z', '#ffcf4a'),
  };
  TT.STICKER_KEYS = Object.keys(TT.STICKERS);

  TT.CHARMS = {
    heart: at(HEART, 0, 18, 26, '#ff4d6d', '#c2183b', 1.5),
    star: at(STAR, 0, 18, 15, base('g:gold'), '#c99a1e', 1.5),
    pompom: C(0, 18, 14, '#ff9ccf', '#e07ab0') + glitter(-12, 6, 24, 24, 8, 4),
    cherry: L('M-6,10 Q0,-2 0,-6 M6,12 Q2,0 0,-6', '#3a9a4a', 2) + C(-6, 18, 7, '#ff4d5e', '#b8283a') + C(6, 20, 7, '#ff4d5e', '#b8283a'),
    bear: C(-8, 4, 5, '#b07a52', '#7a4a2a') + C(8, 4, 5, '#b07a52', '#7a4a2a') + C(0, 16, 13, '#b07a52', '#7a4a2a') + C(-4, 14, 1.6, '#2b2330') + C(4, 14, 1.6, '#2b2330') + E(0, 20, 4, 3, '#e8c3a0'),
    bow: bow(0, 14, .8, '#ff8fc7', '#d0569a'),
    shell: P('M-14,26 Q-16,4 0,0 Q16,4 14,26Z', '#ffc4e1', '#e07ab0') + L('M0,2 L0,26 M-7,4 L-8,25 M7,4 L8,25', '#e07ab0', 1.4),
    crystal: P('M0,0 L10,14 L0,36 L-10,14Z', '#c9a7ff', '#8b5cf6') + L('M0,0 L0,36 M-10,14 L10,14', '#ffffff', 1.2, 'opacity=".7"'),
  };
  TT.CHARM_KEYS = Object.keys(TT.CHARMS);

  TT.CASE_COLORS = ['#ff8fc7', '#ff4fa3', '#ffc4e1', '#c9a7ff', '#9b6bff', '#7cc8ff', '#4a8dff', '#7de3c4', '#2bbfb0', '#6cd47e', '#ffe066', '#ff9a3c', '#ff7a7a', '#ff4d5e', '#ffffff', '#3a3550', 'g:rainbow', 'g:unicorn', 'g:sunset', 'g:ocean', 'g:galaxy', 'g:holo', 'g:gold', 'g:silver'];
  TT.CASE_PATTERNS = [['dots', '#ff8fc7', '#ffffff'], ['hearts', '#ffe0f0', '#ff4d6d'], ['stars', '#2d2a5c', '#ffe066'], ['stripes', '#ffffff', '#7cc8ff'], ['checker', '#ffffff', '#ff9ccf'], ['floral', '#fff4dc', '#ff8fc7'],
    ['spots', '#ffb35c', '#7a4a1a'], ['glitter', '#c9a7ff', '#ffffff'], ['plaid', '#e8d5ff', '#9b6bff'], ['clouds', '#a6e3ff', '#ffffff'], ['diag', '#7de3c4', '#ffffff'], ['damask', '#ffd6ea', '#ff8fc7'],
    ['checks', '#ffe066', '#ff8fc7'], ['dots', '#3a3550', '#ff8fc7'], ['hearts', '#c9a7ff', '#ffffff'], ['stars', '#ff8fc7', '#ffffff'], ['rainbow', '#fff', '#fff'], ['glitter', '#ffcf4a', '#ffffff']];
  TT.BRUSHES = ['#ff4d6d', '#ff8fc7', '#ff9a3c', '#ffe066', '#6cd47e', '#7de3c4', '#7cc8ff', '#4a8dff', '#9b6bff', '#c9a7ff', '#ffffff', '#3a3550', 'g:rainbow', 'glitter'];

  const CASE = 'M84,20 L216,20 Q260,20 260,64 L260,496 Q260,540 216,540 L84,540 Q40,540 40,496 L40,64 Q40,20 84,20Z';
  TT.CASE_PATH = CASE;
  TT.brushStroke = c => c === 'glitter' ? paint('#ffcf4a', '#ffffff', 'glitter', 10) : base(c);

  // the case is drawn in parts so the studio can layer them (and fade each part on its own)
  TT.caseClip = () => { if (!TT.Defs.ids.has('caseclip')) TT.Defs.add('caseclip', `<clipPath id="caseclip"><path d="${CASE}"/></clipPath>`); };
  TT.caseFill = ph => `<path d="${CASE}" fill="${paint(ph.c1, ph.c2, ph.pat, 40)}" stroke="#ffffff" stroke-width="10"/>`;
  TT.caseStrokeD = p => { const pts = p.split(' '); return pts.length === 1 ? `M${pts[0]} l0.1,0` : 'M' + pts.join(' L'); };
  TT.caseStroke = st => `<path d="${TT.caseStrokeD(st.p)}" fill="none" stroke="${TT.brushStroke(st.c)}" stroke-width="${st.w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  TT.caseSticker = k => `<g class="pst" data-st="${k.u}" transform="translate(${k.x} ${k.y}) rotate(${k.r}) scale(${k.s})">${TT.STICKERS[k.k] || ''}</g>`;
  // the rim and the camera bump sit on top of everything
  TT.caseTop = () => `<path d="${CASE}" fill="none" stroke="#e7d7f2" stroke-width="3"/>` +
    R(58, 38, 96, 108, 28, '#2b2a3a', '#ffffff', 'stroke-width="4"') + C(84, 66, 16, '#1b1a28', '#4a4860', 'stroke-width="4"') + C(84, 118, 16, '#1b1a28', '#4a4860', 'stroke-width="4"') + C(130, 66, 8, '#fff6c4') + C(130, 116, 5, '#4a4860') + C(80, 62, 4, '#ffffff', '', 'opacity=".5"') + C(80, 114, 4, '#ffffff', '', 'opacity=".5"');
  // a charm on a little strap from the corner (inner groups let the studio sway and pop it)
  TT.CHARM_AT = [262, 104];
  TT.caseCharm = k => k && TT.CHARMS[k] ? L('M244,40 Q268,70 262,106', '#ff9ccf', 3) + `<g transform="translate(262 104)"><g class="sw"><g class="pop">${TT.CHARMS[k]}</g></g></g>` : '';

  TT.renderCase = function (ph) {
    TT.caseClip();
    return TT.caseFill(ph) + `<g clip-path="url(#caseclip)">` + ph.strokes.map(TT.caseStroke).join('') + ph.stickers.map(TT.caseSticker).join('') + `</g>` + TT.caseTop() + TT.caseCharm(ph.charm);
  };

  // a paintbrush loaded with colour c, drawn in a 110x110 box with its tip at (14,14)
  TT.BRUSH_TIP = [14, 14];
  TT.paintBrush = c => {
    const f = TT.brushStroke(c), o = c[0] === '#' ? shade(c, -0.3) : '#a77bc9';
    return `<g transform="translate(14 14) rotate(-45)">` +
      `<path d="M-6,44 L6,44 L5,112 Q0,120 -5,112Z" fill="#ff9ccf" stroke="#d0569a" stroke-width="2.4" stroke-linejoin="round"/>` + L('M-2,52 L-2,106', '#ffffff', 2.4, 'opacity=".5"') +
      R(-10, 28, 20, 18, 4, '#e3e6f0', '#9aa0b4', 'stroke-width="2.2"') + L('M-10,36 L10,36', '#9aa0b4', 1.6) +
      `<path d="M0,0 C-8,8 -12,20 -10,30 L10,30 C12,20 8,8 0,0Z" fill="${f}" stroke="${o}" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M-4,12 Q-6,20 -5,26" stroke="#ffffff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/></g>`;
  };
  // a drawer tile: a splash of paint with its brush resting in it
  TT.paintTile = c => {
    const f = TT.brushStroke(c), o = c[0] === '#' ? shade(c, -0.25) : '#b58ad0';
    return `<path d="M30,52 Q22,32 44,30 Q52,18 66,28 Q86,26 82,48 Q94,62 78,72 Q76,90 56,84 Q40,96 32,80 Q14,74 30,52Z" fill="${f}" stroke="${o}" stroke-width="2.4" stroke-linejoin="round"/>` +
      C(86, 84, 5, f, o, 'stroke-width="2"') + C(18, 34, 4, f, o, 'stroke-width="2"') + E(46, 42, 9, 5, '#ffffff', '', 'opacity=".45" transform="rotate(-25 46 42)"') +
      `<g transform="translate(18 10) scale(.78)">${TT.paintBrush(c)}</g>`;
  };

  // character's hand item showing the custom phone
  TT.SHAPES.hand.myphone = () => `<g transform="translate(196 306) scale(.16)">${TT.renderCase(TT.state.phone)}</g>`;
  TT.ITEMS.hand_myphone_0 = { id: 'hand_myphone_0', cat: 'hand', slot: 'hand', shape: 'myphone', c1: '#ff8fc7', c2: '#fff', pat: 'solid' };
  TT.CATALOG.hand.unshift('hand_myphone_0');
})(window.TT);
