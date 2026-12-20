/* Twirl Town - the four houses: Family Home, Beach House, Penthouse and Pink Palace.
   Adds themed furniture, scenic walls (sea and city views) and extra wallpapers and floors. */
'use strict';
(function (TT) {
  const { P, C, E, R, L, at, bow, glitter } = TT.H;
  const { HEART, STAR, FLOWER, shade, base, ol, paint } = TT;
  const def = TT.defFurn, O = c => ol(c), WOOD = TT.WOOD, WOODD = TT.WOODD;

  TT.PAT.marble = (s, a, b) => `<rect width="${s}" height="${s}" fill="${a}"/><path d="M0,${s * .3} Q${s * .25},${s * .18} ${s * .5},${s * .42} T${s},${s * .36} M${s * .15},${s} Q${s * .4},${s * .72} ${s * .72},${s * .82} T${s},${s * .7} M${s * .6},0 Q${s * .7},${s * .12} ${s * .9},${s * .1}" stroke="${b}" stroke-width="${s * .014}" fill="none"/>`;

  /* ---------- BEACH ---------- */
  def('surfboard', 'beach', 70, 230, 'floor', [['#7cc8ff', '#ffe066'], ['#ff8fc7', '#ffffff'], ['#ffb35c', '#7de3c4']], (a, b) =>
    P('M35,0 C62,30 66,170 46,226 Q35,232 24,226 C4,170 8,30 35,0Z', a, O(a)) + P('M35,10 C44,40 46,170 38,222 L32,222 C24,170 26,40 35,10Z', b) + at(FLOWER, 35, 70, 12, '#fff') + C(35, 70, 3.5, '#ffd24a'));
  def('deckchair', 'beach', 110, 110, 'floor', [['#ff4d5e', '#ffffff'], ['#7cc8ff', '#ffffff'], ['#ff8fc7', '#ffe066']], (a, b) =>
    L('M14,110 L42,4 M32,110 L92,44 M92,44 L104,110 M22,72 L100,72', WOOD, 5) + P('M42,6 Q30,52 58,84 L92,46 Q72,30 42,6Z', paint(a, b, 'vstripes', 16), O(a)));
  def('umbrella', 'beach', 220, 270, 'floor', [['#ff4d5e', '#ffffff'], ['#7cc8ff', '#ffe066'], ['#ff8fc7', '#ffffff']], (a, b) => {
    let s = L('M110,24 L110,262', '#ffffff', 6) + L('M110,24 L110,262', '#d8cde3', 2) + E(110, 264, 22, 6, '#e8c880');
    const pts = [10, 43, 77, 110, 143, 177, 210];
    for (let i = 0; i < 6; i++) s += P(`M110,16 L${pts[i]},92 Q${(pts[i] + pts[i + 1]) / 2},102 ${pts[i + 1]},92Z`, i % 2 ? b : a, O(a), 'stroke-width="1.6"');
    return s + C(110, 14, 6, b, O(a));
  });
  def('palm', 'beach', 150, 280, 'floor', [['#e8b16a', '#ffffff'], ['#ffffff', '#7cc8ff']], (a, b) =>
    P('M70,230 Q62,160 80,80 L90,82 Q76,160 84,230Z', '#b98a52', '#8a5f30') + L('M66,200 L86,198 M68,170 L86,168 M72,140 L88,138 M76,110 L90,108', '#8a5f30', 2) +
    [[-70, 0], [-30, -20], [10, -26], [50, -10], [-110, 30], [90, 30]].map(([r, d]) => `<path d="M85,80 Q${85 + Math.cos((r - 90) * Math.PI / 180) * 50},${80 + Math.sin((r - 90) * Math.PI / 180) * 50 + d} ${85 + Math.cos((r - 90) * Math.PI / 180) * 80},${100 + Math.sin((r - 90) * Math.PI / 180) * 70 + d}" fill="none" stroke="#3a9a4a" stroke-width="16" stroke-linecap="round"/><path d="M85,80 Q${85 + Math.cos((r - 90) * Math.PI / 180) * 50},${80 + Math.sin((r - 90) * Math.PI / 180) * 50 + d} ${85 + Math.cos((r - 90) * Math.PI / 180) * 80},${100 + Math.sin((r - 90) * Math.PI / 180) * 70 + d}" fill="none" stroke="#5cc46c" stroke-width="10" stroke-linecap="round"/>`).join('') +
    C(80, 88, 9, '#8a5f30') + C(94, 90, 9, '#8a5f30') + P('M40,226 L110,226 L100,280 L50,280Z', a, O(a)) + R(34, 220, 82, 14, 5, a, O(a)));
  def('sandcastle', 'beach', 150, 120, 'floor', [['#f2d28a', '#ff4d5e'], ['#f2d28a', '#7cc8ff']], (a, b) =>
    L('M75,8 L75,40', '#9a7b3a', 2.5) + P('M75,8 L96,15 L75,22Z', b) + R(10, 60, 130, 60, 4, a, O(a)) + R(50, 34, 50, 30, 3, a, O(a)) + R(4, 44, 30, 76, 3, a, O(a)) + R(116, 44, 30, 76, 3, a, O(a)) +
    [4, 14, 24, 116, 126, 136].map(x => R(x, 36, 8, 10, 1, a, O(a))).join('') + [50, 62, 74, 86].map(x => R(x, 26, 8, 10, 1, a, O(a))).join('') + P('M62,120 L62,96 Q75,82 88,96 L88,120Z', shade(a, -.25)) + C(20, 70, 4, '#fff') + C(130, 82, 4, '#ff9ccf'));
  def('hammock', 'beach', 280, 190, 'floor', [['#ff8fc7', '#ffe066'], ['#7de3c4', '#ffffff'], ['#ffb35c', '#ffffff']], (a, b) =>
    R(6, 20, 14, 170, 5, WOOD, WOODD) + R(260, 20, 14, 170, 5, WOOD, WOODD) + L('M14,40 L50,92 M266,40 L230,92', '#c9a873', 2.4) +
    P('M50,92 Q140,170 230,92 Q140,130 50,92Z', paint(a, b, 'stripes', 18), O(a)) + E(84, 104, 22, 11, '#ffffff', '#d8cde3'));
  def('lifebuoy', 'beach', 90, 90, 'wall', [['#ff4d5e', '#ffffff'], ['#ff8fc7', '#ffffff']], (a, b) =>
    `<circle cx="45" cy="45" r="34" fill="none" stroke="${O(a)}" stroke-width="24"/><circle cx="45" cy="45" r="34" fill="none" stroke="${b}" stroke-width="20"/><circle cx="45" cy="45" r="34" fill="none" stroke="${a}" stroke-width="20" stroke-dasharray="26.7 26.7"/>` + L('M12,30 Q45,10 78,30', '#c9a873', 2));
  def('beachball', 'beach', 64, 64, 'floor', [['#ff4d5e', '#ffffff']], () =>
    C(32, 32, 30, '#ffffff', '#c9b8d8') + P('M32,2 Q10,32 32,62 Q18,32 32,2Z', '#ff4d5e') + P('M32,2 Q54,32 32,62 Q46,32 32,2Z', '#4a8dff') + P('M2,32 Q32,22 62,32 Q32,28 2,32Z', '#ffe066') + C(32, 32, 30, 'none', '#c9b8d8') + C(32, 32, 5, '#ffffff', '#c9b8d8'));

  /* ---------- LUXURY (penthouse) ---------- */
  def('modernsofa', 'luxury', 290, 110, 'floor', [['#d9dde8', '#ff8fc7'], ['#3a3550', '#ffcf4a'], ['#ffffff', '#7cc8ff']], (a, b) =>
    R(8, 14, 274, 52, 16, shade(a, -.08), O(a)) + R(0, 56, 290, 40, 12, a, O(a)) + R(16, 46, 126, 22, 10, shade(a, .15), O(a)) + R(148, 46, 126, 22, 10, shade(a, .15), O(a)) + R(26, 26, 40, 30, 10, b, O(b)) + R(224, 26, 40, 30, 10, b, O(b)) + L('M24,96 L18,110 M266,96 L272,110', '#9aa0b4', 4));
  def('glasstable', 'luxury', 170, 80, 'floor', [['#cfeaff', '#ff8fc7'], ['#cfeaff', '#ffcf4a']], (a, b) =>
    R(20, 10, 130, 10, 3, a, '#8fb8d6', 'opacity=".85"') + L('M40,20 L70,80 M130,20 L100,80 M70,80 L100,80', '#b8bfd0', 4) + R(70, -26, 22, 36, 8, '#ffffff', '#d8cde3') + at(FLOWER, 81, -34, 10, b) + C(81, -34, 3, '#ffd24a'));
  def('grandpiano', 'luxury', 250, 190, 'floor', [['#2b2a3a', '#ffffff'], ['#ffffff', '#3a3550'], ['#ff8fc7', '#ffffff']], (a, b) =>
    P('M30,74 L200,2 L206,10 L40,80Z', a, O(a)) + L('M150,24 L160,82', '#b8bfd0', 3) + P('M10,80 L210,80 Q246,84 240,112 Q234,128 200,126 L10,126Z', a, O(a)) +
    R(0, 82, 46, 14, 2, '#ffffff', '#c9c0d6') + [6, 14, 22, 30, 38].map(x => R(x, 82, 4, 8, 1, '#2b2330')).join('') + L('M30,126 L30,186 M200,126 L200,186 M120,126 L120,186', O(a === '#ffffff' ? '#d8cde3' : a), 7) + R(-40, 140, 50, 12, 4, a, O(a)) + L('M-34,152 L-34,186 M4,152 L4,186', O(a === '#ffffff' ? '#d8cde3' : a), 5));
  def('hottub', 'luxury', 250, 120, 'floor', [['#d9a066', '#7cc8ff'], ['#ffffff', '#7de3c4']], (a, b) =>
    [40, 80, 130, 180, 215].map((x, i) => C(x, 34 - i % 2 * 8, 14, '#ffffff', '#d8e8f4')).join('') + E(125, 40, 120, 16, b, O(b)) + R(0, 40, 250, 80, 20, a, O(a)) + L('M10,64 L240,64 M10,90 L240,90', shade(a, -.18), 2) + glitter(20, 20, 210, 30, 10, 4, ['#ffffff', '#c9e8ff']));
  def('telescope', 'luxury', 110, 180, 'floor', [['#ffffff', '#4a8dff'], ['#3a3550', '#ffcf4a']], (a, b) =>
    L('M55,100 L20,180 M55,100 L90,180 M55,100 L55,180', '#9aa0b4', 4) + `<g transform="rotate(-32 55 90)">${R(-10, 76, 110, 26, 10, a, O(a === '#ffffff' ? '#c9c0d6' : a)) + R(90, 72, 16, 34, 5, b, O(b)) + R(-20, 82, 14, 14, 3, '#3a3550')}</g>` + C(55, 98, 7, '#9aa0b4'));
  def('island', 'luxury', 260, 160, 'floor', [['#f4f2f7', '#ff8fc7'], ['#2b2d3a', '#ffcf4a']], (a, b) =>
    R(20, 40, 220, 14, 4, paint('#ffffff', '#d8d2e2', 'marble', 90), '#c9c0d6') + R(30, 54, 200, 86, 6, a, O(a === '#f4f2f7' ? '#c9c0d6' : a)) + L('M96,60 L96,134 M164,60 L164,134', shade(a, -.15), 2) +
    [40, 220].map(x => R(x - 20, 96, 40, 10, 5, b, O(b)) + L(`M${x},106 L${x},160 M${x - 14},160 L${x + 14},160`, '#9aa0b4', 4)).join('') + E(130, 32, 26, 8, '#ffffff', '#d8cde3') + C(118, 24, 7, '#ff4d5e') + C(132, 22, 7, '#ffe066') + C(144, 26, 6, '#6cd47e'));
  def('chaise', 'luxury', 200, 100, 'floor', [['#ffffff', '#7cc8ff'], ['#ff8fc7', '#ffffff'], ['#3a3550', '#ff8fc7']], (a, b) =>
    P('M6,20 Q20,0 40,24 Q70,60 194,56 L194,80 L10,80 Q0,50 6,20Z', a, O(a === '#ffffff' ? '#c9c0d6' : a)) + R(14, 22, 40, 18, 9, b, O(b)) + L('M30,80 L24,100 M176,80 L182,100', '#9aa0b4', 4));
  def('abstractart', 'luxury', 190, 150, 'wall', [['#ffffff', '#ff8fc7'], ['#ffcf4a', '#7cc8ff']], (a, b) =>
    R(0, 0, 190, 150, 4, '#ffffff', '#c9c0d6', 'stroke-width="6"') + C(60, 60, 34, b) + R(90, 40, 70, 70, 4, '#ffe066', '', 'opacity=".85"') + P('M20,130 Q90,70 170,130Z', '#7de3c4', '', 'opacity=".85"') + L('M30,30 Q100,10 160,30', '#3a3550', 4) + C(130, 30, 10, '#ff4d5e'));

  /* ---------- PINK PALACE ---------- */
  def('heartsofa', 'pink', 230, 170, 'floor', [['#ff6fb5', '#ffffff'], ['#ffc4e1', '#ff4fa3'], ['#c9a7ff', '#ffffff']], (a, b) =>
    at(HEART, 115, 66, 150, a, O(a), 3) + at(HEART, 115, 70, 110, shade(a, .25)) + R(20, 104, 190, 40, 16, a, O(a)) + R(0, 86, 40, 66, 18, a, O(a)) + R(190, 86, 40, 66, 18, a, O(a)) + C(115, 92, 16, b, O(b)) + R(24, 150, 12, 20, 4, base('g:gold')) + R(194, 150, 12, 20, 4, base('g:gold')));
  def('pinkcar', 'pink', 300, 140, 'floor', [['#ff6fb5', '#ffffff'], ['#c9a7ff', '#ffe066'], ['#7cc8ff', '#ffffff']], (a, b) =>
    P('M120,52 L150,16 L156,18 L134,54Z', '#d9f1ff', '#9ac8e0') + P('M10,100 Q6,64 40,60 L120,54 Q160,50 196,58 L262,64 Q294,68 292,100 L292,112 L10,112Z', a, O(a)) + R(150, 40, 70, 22, 11, '#ffffff', '#d8cde3') +
    at(HEART, 200, 86, 22, b) + L('M20,82 L120,80', shade(a, -.15), 3) + E(286, 84, 6, 8, '#fff6c4', '#e0c060') + R(4, 92, 10, 10, 3, '#ff4d5e') +
    [70, 232].map(x => C(x, 112, 26, '#2b2a3a') + C(x, 112, 13, '#d9dde8', '#9aa0b4') + at(STAR, x, 112, 6, a)).join(''));
  def('mannequin', 'pink', 90, 230, 'floor', [['#ff8fc7', '#ffffff'], ['#c9a7ff', '#ffe066'], ['#ffe066', '#ff8fc7']], (a, b) =>
    L('M45,150 L45,222 M24,226 L66,226', base('g:gold'), 5) + R(36, 0, 18, 12, 6, '#f4e3c8', '#d8c3a5') + P('M24,14 Q45,6 66,14 L62,56 Q45,62 28,56Z', '#f4e3c8', '#d8c3a5') +
    P('M26,30 Q45,40 64,30 L62,58 L84,150 Q45,164 6,150 L28,58Z', a, O(a)) + TT.H.band(6, 84, 156, 10, 7, 6, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + bow(45, 58, .6, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + glitter(14, 70, 60, 80, 10, 6));
  def('shoeshelf', 'pink', 150, 190, 'floor', [['#ffffff', '#ff8fc7'], ['#ffc4e1', '#ffffff']], (a, b) => {
    let s = R(0, 0, 150, 190, 10, a, O(a === '#ffffff' ? '#e0d8ea' : a)) + R(8, 8, 134, 174, 6, shade(a === '#ffffff' ? '#fff0f8' : a, -.05));
    const cols = ['#ff4fa3', '#c9a7ff', '#ffe066', '#7cc8ff', '#ff4d5e', '#7de3c4'];
    [60, 120, 178].forEach((y, r) => { s += R(4, y, 142, 7, 2, a, O(a === '#ffffff' ? '#e0d8ea' : a)); for (let i = 0; i < 3; i++) { const x = 18 + i * 42, c = cols[(i + r * 2) % 6]; s += P(`M${x},${y} L${x},${y - 14} Q${x + 2},${y - 22} ${x + 12},${y - 18} L${x + 26},${y - 6} L${x + 26},${y}Z`, c, O(c)) + L(`M${x + 2},${y} L${x + 2},${y + 0}`, c, 1); } });
    return s;
  });
  def('heartmirror', 'pink', 140, 130, 'wall', [['#ff6fb5', '#fff'], ['#ffcf4a', '#fff']], (a, b) =>
    at(HEART, 70, 62, 130, a, O(a), 3) + at(HEART, 70, 64, 100, base('g:glass'), '#bcdcf0', 2) + L('M42,40 L60,24 M46,62 L76,34', '#ffffff', 5, 'opacity=".75"') + glitter(10, 10, 120, 110, 10, 3));
  def('heartpool', 'pink', 300, 80, 'rug', [['#7cc8ff', '#ffffff'], ['#7de3c4', '#ff8fc7']], (a, b) =>
    `<g transform="translate(150 34) scale(1 .38)">${at(HEART, 0, 0, 250, '#ffffff', '#e0d8ea', 4)}${at(HEART, 0, 0, 215, a, O(a), 2)}</g>` + L('M90,30 Q110,24 130,30 M170,40 Q190,34 210,40', '#ffffff', 3, 'opacity=".8"') + C(220, 26, 12, 'none', b === '#ffffff' ? '#ff8fc7' : b, 'stroke-width="6"'));
  def('salonchair', 'pink', 110, 160, 'floor', [['#ff6fb5', '#ffffff'], ['#c9a7ff', '#ffffff']], (a, b) =>
    R(16, 0, 78, 90, 30, a, O(a)) + R(24, 10, 62, 70, 24, shade(a, .25)) + R(6, 78, 98, 30, 12, a, O(a)) + R(0, 64, 20, 40, 8, b, O(a)) + R(90, 64, 20, 40, 8, b, O(a)) + L('M55,108 L55,148', '#b8bfd0', 8) + E(55, 154, 36, 7, '#d9dde8', '#9aa0b4'));
  def('giftboxes', 'pink', 120, 110, 'floor', [['#ff6fb5', '#ffe066'], ['#7cc8ff', '#ff8fc7']], (a, b) =>
    R(4, 50, 70, 60, 4, a, O(a)) + L('M39,50 L39,110 M4,78 L74,78', b, 6) + R(60, 66, 56, 44, 4, '#c9a7ff', '#8b5cf6') + L('M88,66 L88,110', '#ffffff', 5) + R(22, 8, 44, 42, 4, b, O(b)) + L('M44,8 L44,50', a, 5) + bow(39, 50, .55, b, O(b)) + bow(44, 8, .5, a, O(a)) + bow(88, 66, .45, '#ffffff', '#c9c0d6'));

  /* ---------- category list (lights removed) ---------- */
  TT.FURN_CATS = ['beds', 'seats', 'tables', 'decor', 'pets', 'kitchen', 'garden', 'beach', 'luxury', 'pink'].map(c => [c, Object.values(TT.FURN).filter(d => d.cat === c).map(d => d.id)]);

  /* ---------- scenic walls ---------- */
  const buildings = (x0, W, top, bottom, seed, cols) => {
    const r = TT.H.rnd(seed); let s = '', x = x0;
    while (x < x0 + W) {
      const w = 50 + r() * 70, h = (bottom - top) * (0.35 + r() * 0.65), c = cols[Math.floor(r() * cols.length)];
      s += `<rect x="${x.toFixed(0)}" y="${(bottom - h).toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" fill="${c}"/>`;
      for (let wy = bottom - h + 12; wy < bottom - 10; wy += 20) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r() > .45) s += `<rect x="${wx.toFixed(0)}" y="${wy.toFixed(0)}" width="7" height="9" fill="#fff2b0" opacity=".85"/>`;
      x += w + 4;
    }
    return s;
  };
  const seaView = (x0, y0, w, h) => `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${base('g:sky')}"/><rect x="${x0}" y="${y0 + h * .58}" width="${w}" height="${h * .42}" fill="#4dabf7"/><rect x="${x0}" y="${y0 + h * .58}" width="${w}" height="${h * .07}" fill="#8fd6ff"/>` +
    L(`M${x0 + w * .1},${y0 + h * .78} q20,-8 40,0 t40,0 M${x0 + w * .5},${y0 + h * .88} q20,-8 40,0 t40,0`, '#ffffff', 3, 'opacity=".8"');
  TT.sceneWall = function (kind, x0, W = 1000, H = 446) {
    switch (kind) {
      case 'sea': return seaView(x0, 0, W, H) + C(x0 + 780, 110, 50, '#ffe066') + E(x0 + 220, 90, 60, 18, '#ffffff') + E(x0 + 260, 76, 40, 18, '#ffffff') + E(x0 + 520, 140, 46, 14, '#ffffff') +
        P(`M${x0 + 340},300 L${x0 + 400},300 L${x0 + 390},312 L${x0 + 350},312Z`, '#ffffff', '#c9c0d6') + P(`M${x0 + 370},240 L${x0 + 370},298 L${x0 + 404},298Z`, '#ff8fc7', '#d0569a') + L(`M${x0 + 370},236 L${x0 + 370},300`, '#9a7b3a', 2);
      case 'seawindow': return `<rect x="${x0}" y="0" width="${W}" height="${H}" fill="${paint('#e4f6ff', '#c4e2f2', 'stripes', 40)}"/>` + [150, 550].map(wx => R(x0 + wx - 12, 58, 324, 284, 14, '#ffffff', '#c9dbe6') + seaView(x0 + wx, 70, 300, 260) + C(x0 + wx + 240, 120, 24, '#ffe066') + L(`M${x0 + wx + 150},70 L${x0 + wx + 150},330`, '#ffffff', 8)).join('');
      case 'city': return `<rect x="${x0}" y="0" width="${W}" height="${H}" fill="${base('g:sky')}"/>` + buildings(x0, W, 120, H, 7 + x0 % 97, ['#9fb4e8', '#b6c6f0', '#8aa0d8']) + buildings(x0 + 20, W - 20, 200, H, 3 + x0 % 89, ['#6f84c4', '#7b6fb8', '#5d6fae']) +
        `<rect x="${x0}" y="0" width="${W}" height="${H}" fill="#ffffff" opacity=".12"/>` + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${x0 + i * 200 - 4}" y="0" width="8" height="${H}" fill="#3a3f55"/>`).join('') + `<rect x="${x0}" y="0" width="${W}" height="20" fill="#3a3f55"/>` + L(`M${x0 + 60},60 L${x0 + 120},20 M${x0 + 260},90 L${x0 + 330},30`, '#ffffff', 6, 'opacity=".35"');
      case 'skyline': return `<rect x="${x0}" y="0" width="${W}" height="${H}" fill="${base('g:sky')}"/>` + C(x0 + 820, 90, 44, '#ffe066') + E(x0 + 300, 80, 60, 18, '#ffffff') + buildings(x0, W, 250, H, 11 + x0 % 83, ['#9fb4e8', '#b6c6f0', '#c4b2ec']) +
        `<rect x="${x0}" y="330" width="${W}" height="${H - 330}" fill="#d9f1ff" opacity=".45"/>` + L(`M${x0},330 L${x0 + W},330`, '#c9d2e0', 6) + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => L(`M${x0 + i * 100 + 50},330 L${x0 + i * 100 + 50},${H}`, '#c9d2e0', 5)).join('');
    }
    return '';
  };

  // new wallpapers and floors are appended so old saves keep their choices
  TT.WALLS.push(['scene', 'sea'], ['scene', 'seawindow'], ['scene', 'city'], ['scene', 'skyline'],
    ['#e4f6ff', '#c4e2f2', 'stripes', 40], ['#ffffff', '#bfe6ff', 'vstripes', 60], ['#f4f2f7', '#d8d2e2', 'marble', 160], ['#2e3247', '#3c4160', 'tiles', 80],
    ['#ff9fd0', '#ffd6ec', 'hearts', 50], ['#ff6fb5', '#ffd6ec', 'glitter', 30], ['#ffc4e1', '#ff9fd0', 'vstripes', 50], ['#fff6dc', '#f0d48a', 'damask', 60]);
  TT.FLOORS.push(['#f3e2c4', '#dcc49c', 'wood', 120], ['#f6e0a8', '#e8c880', 'dots', 20], ['#f7f5fa', '#dcd6e6', 'marble', 180], ['#2b2d3a', '#4a4d60', 'marble', 180],
    ['#bfe6ff', '#ffffff', 'tiles', 40], ['#ffd6ec', '#ffb3d9', 'marble', 160], ['#ff9fd0', '#ffffff', 'glitter', 26], ['#c9905a', '#a06a38', 'wood', 100], ['#d9dbe3', '#c4c7d2', 'tiles', 120]);
  TT.wallMarkup = (i, x0, W = 1000, H = 446) => {
    const w = TT.WALLS[i] || TT.WALLS[0];
    return w[0] === 'scene' ? TT.sceneWall(w[1], x0, W, H) : `<rect x="${x0}" y="0" width="${W}" height="${H}" fill="${TT.wallFill(i)}"/>`;
  };

  /* ---------- the houses ---------- */
  const R0 = (name, icon) => ({ name, icon });
  function build(rooms, list, x) {
    const items = []; let u = 1;
    list.forEach(([id, ix, iy, w = 0, s = 1]) => items.push({ u: u++, id, x: ix, y: iy, w, s, f: 0, on: 1 }));
    return { rooms, items, uid: u, x };
  }
  TT.HOUSES = {
    family: { name: 'Family Home', icon: '🏡', rooms: TT.ROOMS, trim: ['#fff4fa', '#e4d4ee'], make: () => TT.defaultHouse() },
    beach: {
      name: 'Beach House', icon: '🏖️', trim: ['#f3e2c4', '#c9a97a'],
      rooms: [R0('Bedroom', '🐚'), R0('Living Room', '🌊'), R0('Kitchen', '🍉'), R0('Bathroom', '🛁'), R0('Beach Deck', '🏄‍♀️')],
      make: () => build([{ wall: 24, floor: 12 }, { wall: 21, floor: 12 }, { wall: 25, floor: 12 }, { wall: 14, floor: 16 }, { wall: 20, floor: 19 }], [
        ['lifebuoy', 820, 250], ['ruground', 480, 600, 1], ['bed', 300, 560, 1], ['nightstand', 500, 560], ['surfboard', 880, 562], ['beachball', 640, 604], ['cat', 160, 592, 1],
        ['rugstripe', 1500, 604], ['palm', 1160, 560], ['sofa', 1460, 560, 1], ['coffeetable', 1560, 592], ['deckchair', 1820, 592, 1], ['plant', 1920, 560, 1],
        ['fridge', 2150, 560, 1], ['stove', 2290, 560, 2], ['counter', 2440, 560], ['dining', 2760, 580, 1], ['chair', 2660, 590, 1], ['chair', 2860, 590, 1], ['cupcakes', 2760, 474],
        ['bathtub', 3300, 560, 2], ['toilet', 3560, 560, 1], ['basin', 3720, 560], ['mirror', 3720, 290, 2], ['towels', 3880, 300, 1],
        ['palm', 4100, 560, 1], ['umbrella', 4320, 584], ['deckchair', 4420, 604], ['hammock', 4700, 572, 1], ['beachball', 4560, 612], ['sandcastle', 4880, 614, 1],
      ], 520)
    },
    penthouse: {
      name: 'Penthouse', icon: '🌆', trim: ['#3a3f55', '#22263a'],
      rooms: [R0('Lounge', '🛋️'), R0('Bedroom', '🌙'), R0('Kitchen', '🍽️'), R0('Spa Bathroom', '🫧'), R0('Rooftop', '🌇')],
      make: () => build([{ wall: 22, floor: 14 }, { wall: 31, floor: 14 }, { wall: 26, floor: 15 }, { wall: 26, floor: 14 }, { wall: 23, floor: 20 }], [
        ['rugstripe', 470, 606, 2], ['modernsofa', 450, 562], ['glasstable', 470, 600], ['grandpiano', 820, 572], ['plant', 110, 560, 1],
        ['canopy', 1340, 560, 1], ['nightstand', 1560, 560, 2], ['abstractart', 1790, 250], ['vanity', 1820, 560], ['unicorn', 1600, 604],
        ['fridge', 2140, 560, 0], ['stove', 2280, 560, 0], ['island', 2580, 592], ['plant', 2900, 560, 1], ['abstractart', 2600, 230, 1],
        ['plant', 3100, 560], ['hottub', 3400, 582, 1], ['basin', 3720, 560], ['mirror', 3720, 290, 0], ['towels', 3870, 300],
        ['bush', 4080, 600], ['telescope', 4250, 566], ['chaise', 4500, 592], ['pool', 4760, 614, 0], ['flowerbed', 4900, 596],
      ], 470)
    },
    pink: {
      name: 'Pink Palace', icon: '💖', trim: ['#ff9fd0', '#e0559c'],
      rooms: [R0('Bedroom', '👑'), R0('Dressing Room', '👗'), R0('Living Room', '💕'), R0('Kitchen', '🧁'), R0('Garage', '🚗'), R0('Pool', '🏊‍♀️')],
      make: () => build([{ wall: 28, floor: 17 }, { wall: 30, floor: 18 }, { wall: 7, floor: 17 }, { wall: 17, floor: 4 }, { wall: 10, floor: 20 }, { wall: 15, floor: 16 }], [
        ['rugheart', 480, 606], ['canopy', 300, 560], ['heartmirror', 640, 250], ['vanity', 690, 560, 1], ['curtains', 880, 270], ['teddy', 860, 592, 1],
        ['mannequin', 1180, 584], ['mannequin', 1320, 584, 1], ['shoeshelf', 1510, 560], ['wardrobe', 1690, 560], ['salonchair', 1880, 584], ['mirror', 1880, 270, 1],
        ['piano', 2160, 560, 1], ['rugheart', 2460, 612, 1], ['heartsofa', 2460, 572], ['coffeetable', 2470, 598, 1], ['frame', 2800, 240, 1], ['plant', 2910, 560],
        ['fridge', 3150, 560, 2], ['stove', 3290, 560, 1], ['counter', 3440, 560, 2], ['dining', 3760, 580, 1], ['chair', 3660, 590], ['chair', 3860, 590], ['cake', 3760, 474],
        ['pinkcar', 4430, 594], ['giftboxes', 4800, 594], ['bunny', 4120, 604],
        ['umbrella', 5180, 584, 2], ['heartpool', 5450, 614], ['deckchair', 5720, 604, 2], ['palm', 5900, 560, 1],
      ], 300)
    },
  };
  TT.HOUSE_ORDER = ['family', 'beach', 'penthouse', 'pink'];

  // outside view of each house for the picker
  TT.houseCard = function (id) {
    const g = (s) => `<svg viewBox="0 0 200 150"><rect width="200" height="150" rx="18" fill="${base('g:sky')}"/>${s}</svg>`;
    switch (id) {
      case 'family': return g(`<rect x="0" y="118" width="200" height="32" fill="#8fdc7a"/>` + R(44, 64, 112, 64, 4, '#ffd6ea', '#e0a0c4') + P('M34,68 L100,22 L166,68Z', '#ff6fb5', '#d0569a') + R(88, 92, 24, 36, 3, '#b07a52', '#7a4a2a') + R(54, 78, 24, 22, 3, '#bfe6ff', '#9ac8e0') + R(122, 78, 24, 22, 3, '#bfe6ff', '#9ac8e0') + at(HEART, 100, 52, 14, '#fff') + C(164, 112, 12, '#6cd47e') + C(30, 30, 12, '#ffe066'));
      case 'beach': return g(`<rect x="0" y="96" width="200" height="54" fill="#4dabf7"/><rect x="0" y="112" width="200" height="38" fill="#f6e0a8"/>` + L('M60,112 L60,132 M140,112 L140,132', WOODD, 4) + R(46, 56, 108, 58, 4, '#e4f6ff', '#9ac8e0') + P('M38,60 L100,26 L162,60Z', '#7cc8ff', '#3a86d0') + R(88, 82, 22, 32, 3, '#ffffff', '#9ac8e0') + R(56, 70, 22, 18, 3, '#ffe066', '#d4a017') + R(122, 70, 22, 18, 3, '#ffe066', '#d4a017') + L('M176,124 Q170,90 178,64', '#b98a52', 5) + E(170, 62, 20, 6, '#5cc46c', '', 'transform="rotate(-20 170 62)"') + E(186, 62, 18, 6, '#5cc46c', '', 'transform="rotate(25 186 62)"') + C(30, 28, 12, '#ffe066'));
      case 'penthouse': return g(buildings(0, 200, 70, 150, 5, ['#9fb4e8', '#b6c6f0', '#8aa0d8']) + R(66, 30, 68, 120, 3, '#3a3f55', '#22263a') + R(60, 22, 80, 22, 4, '#ffcf4a', '#c99a1e') + [0, 1, 2, 3].map(i => R(72 + i * 15, 26, 10, 14, 2, '#fff6c4')).join('') + [56, 78, 100, 122].map(y => [74, 92, 110].map(x => R(x, y, 12, 14, 2, '#bfe6ff')).join('')).join('') + at(STAR, 100, 12, 6, '#ffe066'));
      case 'pink': return g(`<rect x="0" y="118" width="200" height="32" fill="#ffd6ec"/>` + R(30, 60, 140, 68, 6, '#ffb3d9', '#e0559c') + P('M22,64 Q100,4 178,64Z', '#ff6fb5', '#d0569a') + R(20, 44, 26, 84, 6, '#ff9fd0', '#e0559c') + R(154, 44, 26, 84, 6, '#ff9fd0', '#e0559c') + P('M18,46 L33,24 L48,46Z', '#ff4fa3') + P('M152,46 L167,24 L182,46Z', '#ff4fa3') + at(HEART, 100, 82, 30, '#ffffff', '#e0559c', 1) + R(90, 100, 20, 28, 10, '#ffffff', '#e0559c') + glitter(10, 10, 180, 50, 12, 4, ['#ffffff']));
    }
    return g('');
  };
})(window.TT);
