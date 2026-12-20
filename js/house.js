/* Twirl Town - house: furniture, wallpapers, floors. Furniture drawn in its own box (0,0)-(w,h), anchored bottom-centre. */
'use strict';
(function (TT) {
  const { P, C, E, R, L, at, bow, glitter, hem } = TT.H;
  const { HEART, STAR, SPARK, FLOWER, shade, base, ol, paint } = TT;
  const O = c => ol(c);
  const WOOD = '#d9a066', WOODD = '#a8703c';

  const F = {};
  const def = (id, cat, w, h, mount, ways, draw, light) => { F[id] = { id, cat, w, h, mount, ways, draw, light }; };

  /* ---------- BEDS ---------- */
  const mattress = (x, y, w, c1, c2) => R(x, y, w, 34, 14, '#ffffff', '#d8cde3') + R(x + w * .28, y - 6, w * .74, 46, 18, c1, O(c1)) + L(`M${x + w * .32},${y + 8} L${x + w},${y + 8}`, c2, 4) + E(x + 32, y - 2, 30, 15, '#fff', '#d8cde3');
  def('bed', 'beds', 280, 170, 'floor', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#ffe066'], ['#c9a7ff', '#ffffff']], (a, b) =>
    R(0, 10, 40, 160, 18, b === '#ffffff' ? '#fff4fa' : b, '#d8cde3') + R(244, 72, 36, 98, 14, '#fff4fa', '#d8cde3') + R(16, 118, 252, 30, 8, WOOD, WOODD) + mattress(22, 86, 246, a, b) + R(24, 146, 14, 24, 4, WOODD) + R(246, 146, 14, 24, 4, WOODD) + at(HEART, 20, 50, 18, a));
  def('canopy', 'beds', 280, 330, 'floor', [['#ff8fc7', '#ffe0f0'], ['#c9a7ff', '#efe6ff'], ['#7de3c4', '#e6fff7']], (a, b) =>
    R(8, 20, 12, 310, 6, '#fff4fa', '#d8cde3') + R(260, 20, 12, 310, 6, '#fff4fa', '#d8cde3') + R(16, 278, 248, 30, 8, '#fff4fa', '#d8cde3') + mattress(22, 246, 246, a, '#fff') +
    P('M0,24 Q140,-10 280,24 L280,40 Q140,10 0,40Z', a, O(a)) + `<path d="M4,40 Q40,140 26,250 L4,250Z M276,40 Q240,140 254,250 L276,250Z" fill="${b}" stroke="${O(a)}" stroke-width="2" opacity=".85"/>` + glitter(20, 40, 240, 60, 14, 4, ['#fff', '#ffe066']) + at(STAR, 140, 6, 10, '#ffcf4a'));
  def('bunk', 'beds', 240, 320, 'floor', [['#7cc8ff', '#ffe066'], ['#ff8fc7', '#c9a7ff']], (a, b) =>
    R(0, 0, 16, 320, 6, WOOD, WOODD) + R(224, 0, 16, 320, 6, WOOD, WOODD) + R(8, 140, 224, 20, 6, WOOD, WOODD) + R(8, 290, 224, 20, 6, WOOD, WOODD) +
    mattress(14, 108, 212, a, b) + mattress(14, 258, 212, b, a) + L('M200,140 L200,0 M220,140 L220,0', WOODD, 4) + L('M200,30 L220,30 M200,60 L220,60 M200,90 L220,90 M200,120 L220,120', WOODD, 3));
  def('heartbed', 'beds', 280, 200, 'floor', [['#ff4d5e', '#ffc4e1'], ['#ff8fc7', '#ffffff'], ['#9b6bff', '#e8d5ff']], (a, b) =>
    at(HEART, 50, 90, 120, a, O(a), 3) + R(244, 100, 36, 100, 14, a, O(a)) + R(16, 148, 252, 30, 8, b, O(b)) + mattress(22, 116, 246, b, a) + R(24, 176, 14, 24, 4, O(a)) + R(246, 176, 14, 24, 4, O(a)));
  def('cloudbed', 'beds', 280, 200, 'floor', [['#a6e3ff', '#ffffff'], ['#ffc4e1', '#ffffff'], ['#e8d5ff', '#ffffff']], (a, b) =>
    [[30, 70, 34], [70, 40, 40], [118, 60, 32], [20, 120, 28]].map(([x, y, r]) => C(x, y, r, '#ffffff', '#cfd8e6')).join('') + [[30, 70, 34], [70, 40, 40], [118, 60, 32], [20, 120, 28]].map(([x, y, r]) => C(x, y, r - 2, '#ffffff')).join('') +
    R(16, 148, 252, 30, 12, '#ffffff', '#cfd8e6') + mattress(22, 116, 246, a, '#ffe066') + at(STAR, 70, 44, 12, '#ffcf4a') + C(30, 178, 10, '#fff', '#cfd8e6') + C(254, 178, 10, '#fff', '#cfd8e6'));
  def('petbed', 'beds', 130, 80, 'floor', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#ffe066']], (a, b) =>
    E(65, 58, 64, 22, a, O(a)) + E(65, 52, 50, 14, b, O(b)) + E(70, 40, 30, 16, '#ff9a3c', '#c06a1c') + C(42, 34, 14, '#ff9a3c', '#c06a1c') + P('M32,24 L34,12 L42,22Z M44,22 L52,12 L54,24Z', '#ff9a3c', '#c06a1c') + L('M36,34 Q38,37 40,34 M44,34 Q46,37 48,34', '#5a3d2e', 1.6) + L('M96,44 Q112,40 108,28', '#ff9a3c', 6));
  def('daybed', 'beds', 260, 130, 'floor', [['#ffe066', '#7cc8ff'], ['#7de3c4', '#ff8fc7']], (a, b) =>
    R(0, 0, 260, 70, 30, a, O(a)) + R(0, 60, 260, 44, 16, b, O(b)) + [40, 100, 160, 220].map(x => C(x, 40, 18, '#fff', '#e0d8ea')).join('') + R(14, 100, 12, 30, 4, WOODD) + R(234, 100, 12, 30, 4, WOODD));

  /* ---------- SEATS ---------- */
  def('sofa', 'seats', 250, 130, 'floor', [['#ff8fc7', '#ffe066'], ['#7cc8ff', '#ffffff'], ['#9b6bff', '#ff8fc7'], ['#7de3c4', '#ffb38a']], (a, b) =>
    R(14, 8, 222, 80, 30, a, O(a)) + R(0, 64, 250, 46, 20, a, O(a)) + R(0, 40, 44, 74, 20, shade(a, -.06), O(a)) + R(206, 40, 44, 74, 20, shade(a, -.06), O(a)) + R(44, 60, 80, 24, 12, shade(a, .25), O(a)) + R(126, 60, 80, 24, 12, shade(a, .25), O(a)) + C(80, 40, 18, b, O(b)) + C(170, 40, 18, b, O(b)) + at(HEART, 80, 40, 14, '#fff') + R(20, 108, 12, 22, 4, WOODD) + R(218, 108, 12, 22, 4, WOODD));
  def('armchair', 'seats', 130, 140, 'floor', [['#ffb38a', '#ffffff'], ['#c9a7ff', '#ffe066'], ['#ff4d5e', '#ffffff']], (a, b) =>
    R(14, 0, 102, 100, 34, a, O(a)) + R(0, 60, 130, 56, 22, a, O(a)) + R(0, 46, 30, 70, 14, shade(a, -.06), O(a)) + R(100, 46, 30, 70, 14, shade(a, -.06), O(a)) + R(30, 66, 70, 24, 10, shade(a, .25), O(a)) + C(65, 40, 14, b, O(b)) + R(12, 114, 10, 26, 4, WOODD) + R(108, 114, 10, 26, 4, WOODD));
  def('beanbag', 'seats', 120, 90, 'floor', [['#ff4fa3', '#fff'], ['#7cc8ff', '#fff'], ['#ffe066', '#fff'], ['#6cd47e', '#fff']], (a, b) =>
    P('M8,86 Q-4,40 30,20 Q60,2 92,22 Q124,44 112,86 Q60,96 8,86Z', a, O(a)) + P('M30,50 Q60,40 90,52', 'none', shade(a, -.2)) + E(44, 34, 10, 6, '#fff', '', 'opacity=".4"'));
  def('stool', 'seats', 64, 80, 'floor', [['#ff8fc7', '#fff'], ['#ffe066', '#fff']], (a, b) =>
    L('M14,78 L20,14 M50,78 L44,14 M18,52 L46,52', WOODD, 5) + E(32, 12, 30, 10, a, O(a)));
  def('eggchair', 'seats', 150, 300, 'floor', [['#ffffff', '#ff8fc7'], ['#ffe0b0', '#7cc8ff']], (a, b) =>
    L('M75,300 L75,10 Q75,0 85,4 Q140,30 120,40', '#9aa0b4', 6) + E(75, 296, 46, 8, '#9aa0b4') + L('M120,40 L104,90', '#9aa0b4', 3) +
    P('M104,90 C150,96 158,220 104,256 C70,276 30,250 36,200 C40,140 60,88 104,90Z', a, O(a)) + P('M98,120 C130,130 132,220 100,236 C76,246 56,226 60,196 C64,150 76,118 98,120Z', shade(a, -.15)) + R(56, 196, 66, 30, 14, b, O(b)) + C(84, 180, 14, b, O(b)));
  def('chair', 'seats', 70, 130, 'floor', [['#ff8fc7', '#fff'], ['#7cc8ff', '#fff'], ['#ffe066', '#fff']], (a, b) =>
    R(8, 0, 12, 130, 5, WOOD, WOODD) + R(8, 70, 58, 12, 4, WOOD, WOODD) + R(54, 76, 10, 54, 4, WOOD, WOODD) + R(10, 62, 52, 12, 6, a, O(a)) + R(10, 6, 16, 56, 8, a, O(a)));
  def('throne', 'seats', 140, 220, 'floor', [['#ff4d5e', '#ffcf4a'], ['#9b6bff', '#ffcf4a'], ['#ff8fc7', '#ffffff']], (a, b) =>
    P('M20,220 L20,40 Q20,0 70,6 Q120,0 120,40 L120,220Z', base('g:gold'), '#c99a1e') + P('M34,140 L34,46 Q34,20 70,22 Q106,20 106,46 L106,140Z', a, O(a)) + at(HEART, 70, 70, 34, b, O(b)) + R(6, 130, 128, 36, 14, a, O(a)) + R(0, 118, 22, 70, 8, base('g:gold'), '#c99a1e') + R(118, 118, 22, 70, 8, base('g:gold'), '#c99a1e') + C(70, 4, 8, a, O(a)));
  def('swingseat', 'seats', 120, 260, 'ceiling', [['#ff8fc7', '#fff'], ['#7de3c4', '#fff']], (a, b) =>
    L('M20,0 L20,226 M100,0 L100,226', '#c9b8d8', 3) + [40, 90, 140, 190].map(y => at(FLOWER, 20, y, 8, a) + at(FLOWER, 100, y + 20, 8, a)).join('') + R(4, 220, 112, 20, 8, WOOD, WOODD) + R(8, 206, 104, 18, 8, a, O(a)));

  /* ---------- TABLES & STORAGE ---------- */
  def('dining', 'tables', 220, 110, 'floor', [['#d9a066', '#ffffff'], ['#ffffff', '#ff8fc7'], ['#c9a7ff', '#fff4dc']], (a, b) =>
    R(18, 14, 12, 96, 4, shade(a, -.2), O(a)) + R(190, 14, 12, 96, 4, shade(a, -.2), O(a)) + R(0, 0, 220, 18, 6, a, O(a)) + P('M10,10 L210,10 L216,46 Q110,56 4,46Z', b, O(b === '#ffffff' ? '#e8dcf0' : b)) + E(110, 4, 26, 8, '#fff', '#d8cde3') + C(110, -6, 8, '#ff4d5e'));
  def('desk', 'tables', 190, 120, 'floor', [['#ffffff', '#ff8fc7'], ['#d9a066', '#7cc8ff'], ['#ffc4e1', '#ffe066']], (a, b) =>
    R(0, 0, 190, 16, 5, a, O(a)) + R(110, 16, 72, 104, 6, a, O(a)) + R(118, 26, 56, 26, 4, b, O(b)) + R(118, 60, 56, 26, 4, b, O(b)) + R(8, 16, 12, 104, 4, a, O(a)) + C(146, 39, 3, '#fff') + C(146, 73, 3, '#fff') + R(30, -30, 34, 30, 3, '#7cc8ff', '#3a86d0') + R(40, -42, 6, 14, 2, '#ff4d5e'));
  def('coffeetable', 'tables', 160, 60, 'floor', [['#d9a066', '#fff'], ['#ffffff', '#ff8fc7']], (a, b) =>
    R(14, 14, 10, 46, 4, shade(a, -.2), O(a)) + R(136, 14, 10, 46, 4, shade(a, -.2), O(a)) + R(0, 4, 160, 16, 6, a, O(a)) + C(110, -6, 10, '#ffffff', '#d8cde3') + E(50, -2, 20, 5, b, O(b)));
  def('nightstand', 'tables', 80, 90, 'floor', [['#ffffff', '#ff8fc7'], ['#d9a066', '#ffe066'], ['#c9a7ff', '#ffffff']], (a, b) =>
    R(0, 0, 80, 80, 8, a, O(a)) + R(8, 10, 64, 28, 5, b, O(b)) + R(8, 44, 64, 28, 5, b, O(b)) + C(40, 24, 3.5, '#fff', O(b)) + C(40, 58, 3.5, '#fff', O(b)) + R(6, 78, 8, 12, 3, O(a)) + R(66, 78, 8, 12, 3, O(a)));
  def('dresser', 'tables', 150, 130, 'floor', [['#ffffff', '#c9a7ff'], ['#ffc4e1', '#ffffff'], ['#d9a066', '#ffe066']], (a, b) =>
    R(0, 0, 150, 120, 10, a, O(a)) + [10, 46, 82].map(y => R(10, y, 130, 30, 6, b, O(b)) + at(HEART, 75, y + 15, 10, '#fff')).join('') + R(8, 118, 12, 12, 3, O(a)) + R(130, 118, 12, 12, 3, O(a)) + C(30, -12, 12, '#ff8fc7', '#d0569a') + R(90, -22, 26, 22, 4, '#7de3c4', '#3aa38a'));
  def('bookshelf', 'tables', 120, 230, 'floor', [['#d9a066', '#fff'], ['#ffffff', '#fff'], ['#ff8fc7', '#fff']], (a, b) => {
    let s = R(0, 0, 120, 230, 8, a, O(a)) + R(8, 8, 104, 214, 4, shade(a, -.12));
    const cols = ['#ff4d5e', '#7cc8ff', '#ffe066', '#9b6bff', '#6cd47e', '#ff8fc7', '#ff9a3c'];
    [62, 128, 196].forEach((y, r) => { s += R(4, y, 112, 8, 2, a, O(a)); let x = 12; for (let i = 0; i < 6; i++) { const w = 11 + (i * 7 + r * 3) % 8, h = 38 + (i * 13 + r * 5) % 16; s += R(x, y - h, w, h, 2, cols[(i + r * 2) % 7], '#7a5a8a'); x += w + 3; } });
    return s;
  });
  def('wardrobe', 'tables', 150, 260, 'floor', [['#ffffff', '#ff8fc7'], ['#c9a7ff', '#ffffff'], ['#7de3c4', '#ffffff']], (a, b) =>
    R(0, 10, 150, 240, 12, a, O(a)) + P('M0,22 Q75,-10 150,22 L150,30 L0,30Z', b, O(b)) + R(10, 36, 62, 200, 8, shade(a, .3) === a ? a : shade(a, .2), O(a)) + R(78, 36, 62, 200, 8, shade(a, .2), O(a)) + at(HEART, 41, 90, 26, b, O(b)) + at(HEART, 109, 90, 26, b, O(b)) + C(66, 140, 4, '#ffd24a') + C(84, 140, 4, '#ffd24a') + R(10, 248, 14, 12, 3, O(a)) + R(126, 248, 14, 12, 3, O(a)));
  def('vanity', 'tables', 150, 230, 'floor', [['#ffffff', '#ff8fc7'], ['#ffc4e1', '#ffffff']], (a, b) =>
    E(75, 70, 52, 64, b, O(b)) + E(75, 70, 42, 54, base('g:glass'), '#bcdcf0') + L('M54,50 L70,34 M60,70 L86,44', '#fff', 4, 'opacity=".7"') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const t = Math.PI * (0.1 + i * 0.8 / 7) + Math.PI; return C((75 + Math.cos(t) * 58).toFixed(1), (70 + Math.sin(t) * 70).toFixed(1), 5, '#fff6b0', '#e0c060'); }).join('') +
    R(0, 140, 150, 18, 6, a, O(a)) + R(6, 156, 50, 74, 6, a, O(a)) + R(94, 156, 50, 74, 6, a, O(a)) + R(14, 166, 34, 20, 4, b, O(b)) + R(102, 166, 34, 20, 4, b, O(b)) + R(36, 126, 10, 16, 3, '#ff4fa3') + C(110, 132, 8, '#c9a7ff', '#8b5cf6'), { x: 75, y: 70, r: 120, c: '#fff3c4' });
  def('toychest', 'tables', 120, 86, 'floor', [['#ff8fc7', '#ffe066'], ['#7cc8ff', '#ffffff'], ['#9b6bff', '#ffcf4a']], (a, b) =>
    C(30, 14, 14, '#ff4d5e', '#b8283a') + C(80, 10, 12, '#ffe066', '#d4a017') + R(0, 22, 120, 20, 8, a, O(a)) + R(4, 40, 112, 46, 8, a, O(a)) + at(STAR, 60, 62, 14, b, O(b), 1.5));
  def('tvstand', 'tables', 170, 150, 'floor', [['#ffffff', '#7cc8ff'], ['#3a3550', '#ff8fc7']], (a, b) =>
    R(10, 0, 150, 92, 10, '#3a3550', '#1d1a2a') + R(18, 8, 134, 76, 6, base('g:galaxy')) + at(HEART, 85, 44, 30, '#ff8fc7') + glitter(20, 10, 130, 70, 10, 3) + R(0, 102, 170, 48, 8, a, O(a)) + R(10, 112, 70, 28, 5, b, O(b)) + R(90, 112, 70, 28, 5, b, O(b)) + R(76, 92, 18, 12, 2, '#3a3550'));

  /* ---------- LIGHTS ---------- */
  const warm = '#fff1b8';
  def('floorlamp', 'lights', 80, 240, 'floor', [['#ff8fc7', '#fff'], ['#ffe066', '#fff'], ['#7de3c4', '#fff']], (a, b) =>
    E(40, 236, 30, 6, '#9aa0b4', '#6b7088') + L('M40,236 L40,60', '#9aa0b4', 5) + P('M14,60 L24,8 L56,8 L66,60Z', a, O(a)) + band(14, 66, 64, 4, 6, 4, a, O(a)), { x: 40, y: 40, r: 150, c: warm });
  def('tablelamp', 'lights', 70, 100, 'floor', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#fff4dc'], ['#c9a7ff', '#ffffff']], (a, b) =>
    P('M22,100 Q8,80 22,58 L48,58 Q62,80 48,100Z', a, O(a)) + at(HEART, 35, 80, 12, '#fff') + P('M8,58 L18,14 L52,14 L62,58Z', b, O(a)), { x: 35, y: 34, r: 100, c: warm });
  def('chandelier', 'lights', 180, 160, 'ceiling', [['#ffcf4a', '#ffffff'], ['#d9dde8', '#c9e8ff']], (a, b) =>
    L('M90,0 L90,50', '#c99a1e', 3) + E(90, 92, 70, 16, 'none', base('g:gold'), 'stroke-width="5"') + L('M90,50 L30,90 M90,50 L150,90 M90,50 L90,100', '#c99a1e', 3) +
    [20, 55, 90, 125, 160].map(x => R(x - 5, 66, 10, 22, 3, '#fff', '#d8cde3') + E(x, 58, 5, 8, '#ffcf4a')).join('') + [30, 60, 90, 120, 150].map((x, i) => L(`M${x},104 L${x},${118 + i % 2 * 12}`, '#d8cde3', 1.4) + P(`M${x},${118 + i % 2 * 12} l5,8 l-5,8 l-5,-8Z`, b, '#9ac8e0', 'stroke-width="1"')).join(''), { x: 90, y: 90, r: 200, c: warm });
  def('pendant', 'lights', 100, 230, 'ceiling', [['#ff8fc7', '#fff'], ['#ffe066', '#fff'], ['#3a3550', '#fff']], (a, b) =>
    L('M50,0 L50,160', '#7a6a8a', 2.4) + P('M10,206 Q12,160 50,158 Q88,160 90,206Z', a, O(a)) + C(50, 210, 10, '#fff6b0', '#e0c060'), { x: 50, y: 214, r: 160, c: warm });
  def('fairylights', 'lights', 340, 70, 'wall', [['#ff8fc7', '#ffe066'], ['#7cc8ff', '#7de3c4']], (a, b) => {
    let s = L('M0,10 Q85,60 170,14 Q255,60 340,10', '#6b7a5a', 2);
    const cols = ['#ff8fc7', '#ffe066', '#7cc8ff', '#7de3c4', '#c9a7ff', '#ff9a3c'];
    for (let i = 0; i < 13; i++) { const t = i / 12; const x = t * 340; const y = (t < .5 ? 10 + Math.sin(t * 2 * Math.PI) * 36 : 14 + Math.sin((t - .5) * 2 * Math.PI) * 32) + 8; s += E(x.toFixed(1), y.toFixed(1), 6, 9, cols[i % 6], O(cols[i % 6])); }
    return s;
  }, { x: 170, y: 40, r: 210, c: '#ffe3f4' });
  def('lavalamp', 'lights', 50, 110, 'floor', [['#ff4fa3', '#ffe066'], ['#7cc8ff', '#9b6bff'], ['#7de3c4', '#ff8fc7']], (a, b) =>
    P('M14,110 L36,110 L44,90 L6,90Z', '#9aa0b4', '#6b7088') + P('M8,90 L18,14 L32,14 L42,90Z', a, O(a), 'opacity=".9"') + C(24, 70, 8, b) + C(22, 44, 5, b) + C(28, 28, 4, b) + P('M16,14 L34,14 L30,0 L20,0Z', '#9aa0b4', '#6b7088'), { x: 25, y: 50, r: 100, c: '#ffc4e8' });
  def('starlamp', 'lights', 80, 90, 'floor', [['#ffe066', '#fff'], ['#ff8fc7', '#fff'], ['#7cc8ff', '#fff']], (a, b) =>
    R(24, 76, 32, 14, 6, '#ffffff', '#d8cde3') + at(STAR, 40, 42, 38, a, O(a), 2) + C(32, 40, 2.4, '#5a3d6e') + C(48, 40, 2.4, '#5a3d6e') + L('M34,48 Q40,53 46,48', '#5a3d6e', 2), { x: 40, y: 42, r: 100, c: '#fff6c4' });
  def('moonlight', 'lights', 90, 90, 'wall', [['#ffe066', '#fff'], ['#ffc4e1', '#fff']], (a, b) =>
    P('M56,6 A40,40 0 1 0 84,72 A32,32 0 1 1 56,6Z', a, O(a)) + C(36, 44, 2.6, '#5a3d6e') + L('M30,56 Q36,60 42,56', '#5a3d6e', 2) + at(STAR, 78, 20, 7, a) + at(STAR, 70, 44, 4, a), { x: 45, y: 45, r: 110, c: '#fff6c4' });
  def('sconce', 'lights', 60, 90, 'wall', [['#ffcf4a', '#fff'], ['#ff8fc7', '#fff']], (a, b) =>
    R(22, 50, 16, 40, 6, base('g:gold'), '#c99a1e') + L('M30,70 Q30,50 30,40', '#c99a1e', 4) + P('M8,40 Q30,52 52,40 Q48,6 30,4 Q12,6 8,40Z', b, O(a)) + C(30, 28, 6, '#fff6b0'), { x: 30, y: 26, r: 90, c: warm });
  def('discoball', 'lights', 100, 190, 'ceiling', [['#d9dde8', '#fff'], ['#ff8fc7', '#fff']], (a, b) => {
    let s = L('M50,0 L50,100', '#7a6a8a', 2) + C(50, 140, 42, base('g:silver'), '#9aa0b4');
    for (let i = -3; i <= 3; i++) s += L(`M${50 + i * 12},${100 + Math.abs(i) * 2} Q${50 + i * 16},140 ${50 + i * 12},${180 - Math.abs(i) * 2}`, '#9aa0b4', 1);
    for (let j = 1; j < 6; j++) s += L(`M10,${100 + j * 14} L90,${100 + j * 14}`, '#9aa0b4', 1);
    s += C(50, 140, 42, 'none', '#9aa0b4') + at(SPARK, 34, 118, 8, '#fff') + at(SPARK, 66, 156, 6, '#fff') + `<circle cx="50" cy="140" r="42" fill="${a === '#ff8fc7' ? '#ff8fc7' : 'none'}" opacity=".3"/>`;
    return s;
  }, { x: 50, y: 140, r: 230, c: '#e8d6ff' });
  def('neonheart', 'lights', 130, 120, 'wall', [['#ff4fa3', '#fff'], ['#7cc8ff', '#fff'], ['#b8ff6a', '#fff']], (a, b) =>
    R(0, 0, 130, 120, 14, '#2b2340', '#1a1428', 'opacity=".9"') + at(HEART, 65, 60, 110, 'none', a, 7) + at(HEART, 65, 60, 110, 'none', '#ffffff', 2), { x: 65, y: 60, r: 130, c: '#ff8fd0' });
  def('mushroom', 'lights', 70, 80, 'floor', [['#ff4d5e', '#fff'], ['#c9a7ff', '#fff']], (a, b) =>
    R(26, 40, 18, 40, 7, '#fff4dc', '#d8c3a5') + P('M2,44 Q4,2 35,2 Q66,2 68,44Z', a, O(a)) + C(20, 24, 5, '#fff') + C(42, 16, 6, '#fff') + C(52, 32, 4, '#fff'), { x: 35, y: 34, r: 90, c: '#ffe0e8' });
  def('candles', 'lights', 80, 70, 'floor', [['#ffffff', '#ffe066'], ['#ffc4e1', '#ffe066']], (a, b) =>
    [[16, 30], [40, 16], [64, 36]].map(([x, y]) => R(x - 8, y, 16, 70 - y, 4, a, O(a)) + P(`M${x},${y - 18} Q${x + 7},${y - 6} ${x},${y - 2} Q${x - 7},${y - 6} ${x},${y - 18}Z`, '#ffb020', '#ff8a00')).join(''), { x: 40, y: 20, r: 80, c: '#ffd98a' });
  def('rainbowlamp', 'lights', 120, 90, 'floor', [['#ffffff', '#fff']], (a, b) =>
    TT.GRADS.rainbow.slice(0, 5).map((c, i) => `<path d="M${14 + i * 7},76 A${46 - i * 7},${46 - i * 7} 0 0 1 ${106 - i * 7},76" fill="none" stroke="${c}" stroke-width="7"/>`).join('') + [[14, 76], [106, 76]].map(([x, y]) => C(x - 6, y, 12, '#fff', '#d8cde3') + C(x + 6, y + 2, 12, '#fff', '#d8cde3') + C(x, y - 6, 12, '#fff')).join(''), { x: 60, y: 50, r: 120, c: '#fff0f8' });

  /* ---------- DECOR ---------- */
  const leaves = (x, y) => [[-30, -40, -40], [0, -54, 0], [30, -40, 40], [-20, -20, -60], [22, -18, 60]].map(([dx, dy, r]) => E(x + dx, y + dy, 12, 30, '#5cc46c', '#3a9a4a', `transform="rotate(${r} ${x + dx} ${y + dy})"`)).join('');
  def('plant', 'decor', 100, 160, 'floor', [['#ff8fc7', '#fff'], ['#ffffff', '#7cc8ff'], ['#ffb38a', '#fff']], (a, b) =>
    leaves(50, 100) + L('M50,100 L50,40', '#3a9a4a', 4) + P('M20,96 L80,96 L72,160 L28,160Z', a, O(a)) + R(16, 90, 68, 14, 5, a, O(a)) + at(HEART, 50, 128, 14, '#fff'));
  def('cactus', 'decor', 60, 100, 'floor', [['#ffe066', '#ff8fc7'], ['#7cc8ff', '#ff4fa3']], (a, b) =>
    R(18, 10, 24, 70, 12, '#6cd47e', '#3a9a4a') + R(2, 30, 14, 26, 7, '#6cd47e', '#3a9a4a') + R(44, 22, 14, 26, 7, '#6cd47e', '#3a9a4a') + at(FLOWER, 30, 10, 9, b) + C(30, 10, 3, '#ffd24a') + C(26, 40, 1.8, '#2b2330') + C(34, 40, 1.8, '#2b2330') + L('M26,48 Q30,52 34,48', '#2b2330', 1.6) + P('M10,74 L50,74 L46,100 L14,100Z', a, O(a)));
  def('hangplant', 'decor', 90, 210, 'ceiling', [['#ffffff', '#fff'], ['#ff8fc7', '#fff']], (a, b) =>
    L('M45,0 L20,130 M45,0 L70,130', '#c9a873', 2) + L('M20,140 Q10,180 18,208 M70,140 Q82,170 74,200 M40,150 Q36,190 44,210', '#3a9a4a', 3) + [[16, 170], [20, 196], [78, 166], [74, 192], [40, 180], [44, 204]].map(([x, y]) => E(x, y, 6, 9, '#5cc46c', '#3a9a4a')).join('') + P('M14,128 L76,128 L66,156 L24,156Z', a, O(a)) + leaves(45, 140));
  def('ruground', 'decor', 260, 60, 'rug', [['#ff8fc7', '#ffe0f0'], ['#7cc8ff', '#e0f4ff'], ['#c9a7ff', '#ffe066'], ['#7de3c4', '#ffffff']], (a, b) =>
    E(130, 30, 128, 28, a, O(a)) + E(130, 30, 96, 20, b) + E(130, 30, 60, 12, a) + at(HEART, 130, 30, 16, b));
  def('rugheart', 'decor', 220, 70, 'rug', [['#ff4d5e', '#ffc4e1'], ['#ff8fc7', '#ffffff']], (a, b) =>
    `<g transform="translate(110 30) scale(1 .38)">${at(HEART, 0, 0, 180, a, O(a), 3)}${at(HEART, 0, 0, 130, b)}</g>`);
  def('rugstripe', 'decor', 280, 54, 'rug', [['#ffe066', '#7cc8ff'], ['#ff8fc7', '#ffffff'], ['#9b6bff', '#7de3c4']], (a, b) =>
    P('M24,0 L256,0 L280,54 L0,54Z', a, O(a)) + P('M18,14 L262,14 L268,28 L12,28Z', b) + P('M8,38 L272,38 L274,44 L6,44Z', b));
  def('frame', 'decor', 100, 90, 'wall', [['#ffcf4a', '#a6e3ff'], ['#ff8fc7', '#ffe0f0'], ['#ffffff', '#c9a7ff']], (a, b) =>
    R(0, 0, 100, 90, 6, a, O(a)) + R(10, 10, 80, 70, 3, b) + C(70, 30, 9, '#ffe066') + P('M10,80 L38,44 L56,66 L68,54 L90,80Z', '#6cd47e', '#3a9a4a'));
  def('portrait', 'decor', 90, 110, 'wall', [['#ffcf4a', '#ffe0f0'], ['#ffffff', '#e0f4ff']], (a, b) =>
    R(0, 0, 90, 110, 8, a, O(a)) + R(10, 10, 70, 90, 4, b) + C(45, 52, 18, '#f9d0b4', '#d8a88a') + P('M24,52 Q22,24 45,24 Q68,24 66,52 Q58,38 45,36 Q32,38 24,52Z', '#7a4b2a') + C(39, 52, 2, '#3a2a3a') + C(51, 52, 2, '#3a2a3a') + L('M40,60 Q45,64 50,60', '#c0566e', 1.6) + P('M26,100 Q28,74 45,72 Q62,74 64,100Z', '#ff8fc7'));
  def('mirror', 'decor', 100, 140, 'wall', [['#ffcf4a', '#fff'], ['#ff8fc7', '#fff'], ['#ffffff', '#fff']], (a, b) =>
    E(50, 70, 48, 68, a, O(a)) + E(50, 70, 38, 58, base('g:glass'), '#bcdcf0') + L('M30,50 L50,30 M34,72 L62,44', '#fff', 5, 'opacity=".7"') + at(HEART, 50, 4, 16, a, O(a), 1.5));
  def('clock', 'decor', 80, 80, 'wall', [['#ff8fc7', '#fff'], ['#7cc8ff', '#fff'], ['#ffe066', '#fff']], (a, b) =>
    C(40, 40, 38, a, O(a)) + C(40, 40, 30, '#fff') + [0, 1, 2, 3].map(i => C(40 + Math.cos(i * Math.PI / 2) * 24, 40 + Math.sin(i * Math.PI / 2) * 24, 2.5, O(a))).join('') + L('M40,40 L40,22 M40,40 L52,46', '#3a3550', 3) + C(40, 40, 3, '#3a3550'));
  def('window', 'decor', 170, 170, 'wall', [['#ffffff', '#fff'], ['#ff8fc7', '#fff'], ['#d9a066', '#fff']], (a, b, night) =>
    R(0, 0, 170, 170, 10, a, O(a)) + R(12, 12, 146, 146, 4, night ? base('g:night') : base('g:sky')) + (night ? C(120, 50, 16, '#fff6c4') + C(126, 46, 14, '#29235c') + glitter(20, 20, 130, 120, 12, 5) : C(124, 46, 16, '#ffe066') + E(54, 100, 26, 10, '#fff') + E(70, 92, 18, 10, '#fff')) + L('M85,12 L85,158 M12,85 L158,85', a, 8) + R(-8, 160, 186, 12, 4, a, O(a)));
  def('curtains', 'decor', 230, 240, 'wall', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#ffffff'], ['#c9a7ff', '#ffe066'], ['#7de3c4', '#ffffff']], (a, b, night) =>
    R(30, 30, 170, 170, 8, '#ffffff', '#d8cde3') + R(40, 40, 150, 150, 4, night ? base('g:night') : base('g:sky')) + (night ? C(150, 80, 14, '#fff6c4') + glitter(46, 50, 140, 120, 10, 8) : C(150, 80, 14, '#ffe066')) + L('M115,40 L115,190 M40,115 L190,115', '#ffffff', 7) +
    L('M0,14 L230,14', '#c99a1e', 6) + P('M4,14 L66,14 Q70,100 50,120 Q60,180 70,236 L4,236Z', paint(a, b, 'dots', 22), O(a)) + P('M226,14 L164,14 Q160,100 180,120 Q170,180 160,236 L226,236Z', paint(a, b, 'dots', 22), O(a)) + C(52, 120, 6, b, O(a)) + C(178, 120, 6, b, O(a)));
  def('teddy', 'decor', 80, 90, 'floor', [['#b07a52', '#ff8fc7'], ['#ffd1e8', '#7cc8ff'], ['#f4e3c8', '#ff4d5e']], (a, b) =>
    C(20, 16, 11, a, O(a)) + C(60, 16, 11, a, O(a)) + E(40, 66, 30, 26, a, O(a)) + C(40, 32, 24, a, O(a)) + E(40, 40, 10, 7, shade(a, .4)) + C(32, 28, 2.6, '#2b2330') + C(48, 28, 2.6, '#2b2330') + C(40, 37, 3, '#2b2330') + E(18, 84, 12, 8, a, O(a)) + E(62, 84, 12, 8, a, O(a)) + bow(40, 54, .5, b, O(b)));
  def('unicorn', 'decor', 110, 110, 'floor', [['#ffffff', '#ff8fc7'], ['#ffd6f2', '#9b6bff']], (a, b) =>
    E(52, 80, 36, 24, a, '#d8cde3') + R(26, 88, 12, 22, 5, a, '#d8cde3') + R(64, 88, 12, 22, 5, a, '#d8cde3') + E(82, 42, 22, 20, a, '#d8cde3') + P('M86,22 L96,-4 L94,26Z', base('g:gold'), '#c99a1e') + TT.GRADS.rainbow.slice(0, 4).map((c, i) => E(66 - i * 6, 30 + i * 8, 8, 12, c)).join('') + C(88, 40, 2.6, '#2b2330') + E(98, 48, 4, 3, '#ffb3d0') + L('M16,72 Q2,80 8,98', b, 6));
  def('dollhouse', 'decor', 140, 150, 'floor', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#ffe066']], (a, b) =>
    P('M0,56 L70,0 L140,56Z', a, O(a)) + R(10, 56, 120, 94, 4, b, O(b === '#ffffff' ? '#e8dcf0' : b)) + R(56, 100, 28, 50, 4, a, O(a)) + R(20, 70, 26, 22, 3, '#a6e3ff', '#7aa8d0') + R(94, 70, 26, 22, 3, '#a6e3ff', '#7aa8d0') + at(HEART, 70, 34, 16, '#fff'));
  def('aquarium', 'decor', 160, 150, 'floor', [['#7cc8ff', '#fff'], ['#7de3c4', '#fff']], (a, b) =>
    R(0, 100, 160, 50, 8, '#ffffff', '#d8cde3') + R(4, 0, 152, 100, 8, a, O(a), 'opacity=".75"') + R(4, 0, 152, 14, 6, '#ffffff', '#d8cde3') + P('M30,100 Q26,70 34,50 M40,100 Q44,76 38,56', 'none', '#3a9a4a') + E(96, 50, 16, 10, '#ff9a3c', '#c06a1c') + P('M80,50 L68,40 L68,60Z', '#ff9a3c', '#c06a1c') + C(104, 47, 2, '#2b2330') + E(60, 74, 10, 6, '#ff8fc7', '#d0569a') + C(120, 30, 4, '#fff', '', 'opacity=".7"') + C(126, 20, 3, '#fff', '', 'opacity=".7"'));
  def('piano', 'decor', 190, 150, 'floor', [['#ffffff', '#3a3550'], ['#ff8fc7', '#ffffff'], ['#3a3550', '#ffffff']], (a, b) =>
    R(0, 0, 190, 90, 8, a, O(a)) + R(8, 88, 174, 20, 3, '#ffffff', '#c9c0d6') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => L(`M${8 + i * 16},88 L${8 + i * 16},108`, '#c9c0d6', 1)).join('') + [1, 2, 4, 5, 6, 8, 9].map(i => R(2 + i * 16, 88, 9, 12, 2, '#2b2330')).join('') + R(10, 108, 14, 42, 4, a, O(a)) + R(166, 108, 14, 42, 4, a, O(a)) + R(70, 14, 50, 34, 3, '#fff', '#d8cde3') + L('M80,24 L110,24 M80,32 L104,32', '#9aa0b4', 2));
  def('easel', 'decor', 110, 180, 'floor', [['#ffffff', '#ff8fc7']], (a, b) =>
    L('M20,180 L55,10 L90,180 M55,10 L55,180', WOODD, 5) + R(10, 20, 90, 80, 4, '#ffffff', '#d8cde3') + TT.GRADS.rainbow.slice(0, 5).map((c, i) => `<path d="M${24 + i * 5},84 A${31 - i * 5},${31 - i * 5} 0 0 1 ${86 - i * 5},84" fill="none" stroke="${c}" stroke-width="5"/>`).join('') + C(32, 36, 7, '#ffe066') + R(8, 100, 94, 8, 2, WOOD, WOODD));
  def('balloons', 'decor', 100, 230, 'floor', [['#ff8fc7', '#7cc8ff'], ['#ff4d5e', '#ffe066']], (a, b) =>
    L('M50,230 Q40,140 26,70 M50,230 Q52,140 54,50 M50,230 Q64,140 80,80', '#9c8fae', 1.5) + E(26, 46, 22, 26, a, O(a)) + E(54, 28, 22, 26, b, O(b)) + E(80, 58, 20, 24, '#c9a7ff', '#8b5cf6') + R(40, 214, 20, 16, 4, '#fff', '#d8cde3'));
  def('vase', 'decor', 70, 110, 'floor', [['#7cc8ff', '#ff8fc7'], ['#ffffff', '#ffe066'], ['#ff8fc7', '#ffffff']], (a, b) =>
    L('M35,60 L20,20 M35,60 L36,10 M35,60 L52,22', '#3a9a4a', 3) + [[20, 20], [36, 10], [52, 22]].map(([x, y], i) => at(FLOWER, x, y, 10, i === 1 ? '#ff4d5e' : b, '#c46a9a', 1) + C(x, y, 3, '#ffd24a')).join('') + P('M22,56 L48,56 Q62,80 50,110 L20,110 Q8,80 22,56Z', a, O(a)));
  def('bookstack', 'decor', 70, 60, 'floor', [['#ff4d5e', '#7cc8ff']], (a, b) =>
    R(4, 40, 62, 20, 3, a, O(a)) + R(10, 22, 54, 18, 3, b, O(b)) + R(2, 6, 60, 16, 3, '#ffe066', '#d4a017') + L('M8,48 L60,48 M14,30 L58,30', '#fff', 2));

  /* ---------- PETS ---------- */
  def('cat', 'pets', 80, 80, 'floor', [['#ff9a3c', '#ff8fc7'], ['#ffffff', '#7cc8ff'], ['#5b5770', '#ffe066'], ['#c4a484', '#ff8fc7']], (a, b) =>
    L('M60,74 Q84,70 76,44', a, 8) + E(42, 58, 24, 22, a, O(a)) + P('M18,22 L20,2 L34,14Z M50,14 L64,2 L66,22Z', a, O(a)) + C(42, 30, 22, a, O(a)) + C(34, 28, 2.8, '#2b2330') + C(50, 28, 2.8, '#2b2330') + at(HEART, 42, 36, 5, '#ff8fb1') + L('M24,34 L12,32 M24,38 L12,40 M60,34 L72,32 M60,38 L72,40', '#7a6a7a', 1.2) + R(30, 48, 24, 6, 3, b, O(b)));
  def('puppy', 'pets', 90, 90, 'floor', [['#d9a066', '#ff4d5e'], ['#ffffff', '#7cc8ff'], ['#3a3550', '#ff8fc7']], (a, b) =>
    L('M74,60 Q88,48 84,36', a, 7) + E(46, 66, 28, 22, a, O(a)) + C(44, 34, 24, a, O(a)) + E(20, 38, 9, 18, shade(a, -.2), O(a), 'transform="rotate(20 20 38)"') + E(68, 38, 9, 18, shade(a, -.2), O(a), 'transform="rotate(-20 68 38)"') + C(36, 32, 3, '#2b2330') + C(52, 32, 3, '#2b2330') + E(44, 42, 6, 4, '#2b2330') + P('M40,48 Q44,58 48,48Z', '#ff6f8f') + R(30, 54, 30, 6, 3, b, O(b)) + E(30, 86, 9, 5, a, O(a)) + E(60, 86, 9, 5, a, O(a)));
  def('bunny', 'pets', 70, 90, 'floor', [['#ffffff', '#ff8fc7'], ['#c4a484', '#ffc4e1'], ['#d9dde8', '#ffc4e1']], (a, b) =>
    E(26, 22, 7, 22, a, O(a)) + E(44, 22, 7, 22, a, O(a)) + E(26, 24, 3.5, 15, b) + E(44, 24, 3.5, 15, b) + E(35, 70, 26, 20, a, O(a)) + C(35, 48, 18, a, O(a)) + C(29, 46, 2.4, '#2b2330') + C(41, 46, 2.4, '#2b2330') + at(HEART, 35, 52, 4, '#ff8fb1') + C(60, 76, 7, '#fff', '#d8cde3'));
  def('fishbowl', 'pets', 80, 80, 'floor', [['#7cc8ff', '#ff9a3c'], ['#7de3c4', '#ff8fc7']], (a, b) =>
    C(40, 44, 36, a, O(a), 'opacity=".6"') + E(40, 12, 22, 5, '#ffffff', '#d8cde3') + E(42, 46, 12, 8, b, O(b)) + P('M30,46 L22,38 L22,54Z', b, O(b)) + C(48, 44, 1.8, '#2b2330') + R(10, 72, 60, 8, 3, '#ffe066', '#d4a017'));
  def('parrot', 'pets', 70, 140, 'floor', [['#6cd47e', '#ff4d5e'], ['#7cc8ff', '#ffe066']], (a, b) =>
    L('M35,140 L35,70 M10,70 L60,70', WOODD, 5) + E(36, 46, 14, 22, a, O(a)) + C(36, 24, 13, b, O(b)) + P('M46,22 L56,28 L46,32Z', '#ffcf4a', '#d4a017') + C(40, 20, 2.4, '#2b2330') + P('M30,60 L26,84 L38,66Z', a, O(a)));
  def('hamster', 'pets', 110, 100, 'floor', [['#ff8fc7', '#ffb35c'], ['#7cc8ff', '#f4e3c8']], (a, b) =>
    R(0, 20, 110, 80, 8, 'none', '#9aa0b4', 'stroke-width="3"') + [12, 26, 40, 54, 68, 82, 96].map(x => L(`M${x},22 L${x},98`, '#9aa0b4', 1.6)).join('') + R(0, 90, 110, 10, 3, a, O(a)) + P('M0,22 Q55,-4 110,22Z', a, O(a)) + C(76, 64, 20, 'none', '#ff8fc7', 'stroke-width="4"') + E(34, 76, 16, 12, b, O(b)) + C(28, 70, 1.8, '#2b2330') + C(22, 66, 4, b, O(b)));

  /* ---------- KITCHEN & BATH ---------- */
  def('fridge', 'kitchen', 110, 230, 'floor', [['#ffffff', '#ff8fc7'], ['#a6e3ff', '#ffffff'], ['#ffc4e1', '#ffffff']], (a, b) =>
    R(0, 0, 110, 230, 16, a, O(a === '#ffffff' ? '#e0d8ea' : a)) + L('M4,80 L106,80', O(a === '#ffffff' ? '#e0d8ea' : a), 2) + R(90, 30, 8, 36, 4, '#d9dde8', '#9aa0b4') + R(90, 100, 8, 50, 4, '#d9dde8', '#9aa0b4') + at(HEART, 30, 40, 16, b) + at(STAR, 50, 120, 9, '#ffcf4a') + R(24, 140, 30, 22, 3, '#fff', '#d8cde3') + L('M28,148 L50,148 M28,154 L44,154', '#ff8fc7', 1.6));
  def('stove', 'kitchen', 120, 140, 'floor', [['#ffffff', '#ff8fc7'], ['#ff8fc7', '#ffffff'], ['#7de3c4', '#ffffff']], (a, b) =>
    R(0, 20, 120, 120, 10, a, O(a === '#ffffff' ? '#e0d8ea' : a)) + R(0, 20, 120, 24, 8, shade(a, -.06), O(a === '#ffffff' ? '#e0d8ea' : a)) + [20, 46, 74, 100].map(x => C(x, 32, 4, '#3a3550')).join('') + R(14, 54, 92, 70, 8, '#3a3550', '#1d1a2a') + R(22, 62, 76, 40, 5, '#ffb35c', '', 'opacity=".5"') + R(30, 50, 60, 6, 3, '#d9dde8') + P('M24,20 L24,0 Q24,-4 30,-4 L64,-4 Q70,-4 70,0 L70,20Z', '#ff4d5e', '#b8283a') + L('M70,6 L88,6', '#3a3550', 4));
  def('counter', 'kitchen', 170, 140, 'floor', [['#ffffff', '#7cc8ff'], ['#d9a066', '#ffffff'], ['#ffc4e1', '#ffffff']], (a, b) =>
    R(0, 40, 170, 100, 6, a, O(a === '#ffffff' ? '#e0d8ea' : a)) + R(-4, 30, 178, 14, 4, '#d9dde8', '#9aa0b4') + R(10, 54, 70, 76, 5, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + R(90, 54, 70, 76, 5, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + C(72, 92, 3, '#fff', '#9aa0b4') + C(98, 92, 3, '#fff', '#9aa0b4') + L('M120,30 L120,6 Q120,0 128,0 L140,0', '#9aa0b4', 5) + R(100, 24, 60, 8, 3, '#9aa0b4'));
  def('cake', 'kitchen', 90, 90, 'floor', [['#ff8fc7', '#ffffff'], ['#c9a7ff', '#ffe066']], (a, b) =>
    R(30, 70, 30, 20, 4, '#ffffff', '#d8cde3') + E(45, 70, 44, 6, '#ffffff', '#d8cde3') + R(10, 40, 70, 28, 8, a, O(a)) + band(10, 80, 48, 8, 7, 5, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + R(18, 18, 54, 24, 8, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + C(45, 10, 7, '#ff4d5e', '#b8283a'));
  def('cupcakes', 'kitchen', 90, 60, 'floor', [['#ff8fc7', '#7cc8ff']], (a, b) =>
    [[20, a], [45, b], [70, '#ffe066']].map(([x, c]) => P(`M${x - 11},40 L${x + 11},40 L${x + 8},60 L${x - 8},60Z`, '#fff', '#d8cde3') + C(x, 32, 13, c, O(c)) + C(x, 20, 3, '#ff4d5e')).join(''));
  def('bathtub', 'kitchen', 250, 130, 'floor', [['#ffffff', '#ff8fc7'], ['#ffc4e1', '#ffffff'], ['#a6e3ff', '#ffffff']], (a, b) =>
    [30, 60, 90, 130, 170, 200].map((x, i) => C(x, 30 - i % 2 * 8, 18, '#ffffff', '#d8e8f4')).join('') + glitter(20, 0, 210, 30, 10, 2, ['#a6e3ff', '#ffc4e1']) + P('M0,36 L250,36 L238,104 Q125,118 12,104Z', a, O(a === '#ffffff' ? '#d8cde3' : a)) + R(-4, 30, 258, 12, 6, a, O(a === '#ffffff' ? '#d8cde3' : a)) + E(30, 120, 10, 10, base('g:gold'), '#c99a1e') + E(220, 120, 10, 10, base('g:gold'), '#c99a1e') + L('M230,30 L230,0 L216,0', '#d9dde8', 6) + C(178, 14, 8, '#ffe066', '#d4a017') + P('M184,12 L192,10 L186,16Z', '#ff9a3c'));
  def('toilet', 'kitchen', 80, 120, 'floor', [['#ffffff', '#ff8fc7'], ['#ffffff', '#7cc8ff']], (a, b) =>
    R(44, 0, 34, 70, 8, a, '#d8cde3') + P('M4,64 L78,64 Q76,96 52,100 L56,120 L26,120 L30,100 Q6,96 4,64Z', a, '#d8cde3') + R(0, 58, 70, 10, 5, b, O(b)) + R(56, 14, 14, 6, 3, '#d9dde8'));
  def('basin', 'kitchen', 90, 150, 'floor', [['#ffffff', '#ff8fc7'], ['#ffc4e1', '#ffffff']], (a, b) =>
    P('M34,150 L56,150 L52,70 L38,70Z', a, '#d8cde3') + P('M0,56 L90,56 Q86,82 45,84 Q4,82 0,56Z', a, '#d8cde3') + L('M45,56 L45,40 L56,40', '#d9dde8', 5) + E(20, 52, 10, 6, b, O(b === '#ffffff' ? '#e0d8ea' : b)));
  def('washer', 'kitchen', 110, 120, 'floor', [['#ffffff', '#7cc8ff'], ['#ffc4e1', '#ff8fc7']], (a, b) =>
    R(0, 0, 110, 120, 12, a, O(a === '#ffffff' ? '#e0d8ea' : a)) + C(55, 70, 36, '#d9dde8', '#9aa0b4') + C(55, 70, 28, b, O(b), 'opacity=".75"') + [[40, 64], [60, 80], [66, 58]].map(([x, y]) => C(x, y, 6, '#ffffff', '', 'opacity=".8"')).join('') + C(20, 16, 6, '#ff8fc7') + C(38, 16, 6, '#ffe066') + R(66, 10, 34, 12, 4, '#3a3550'));
  def('towels', 'kitchen', 90, 110, 'wall', [['#ff8fc7', '#7cc8ff'], ['#ffe066', '#7de3c4']], (a, b) =>
    L('M0,10 L90,10', '#d9dde8', 6) + R(8, 10, 34, 80, 6, a, O(a)) + R(48, 10, 34, 96, 6, b, O(b)) + L('M8,78 L42,78 M48,94 L82,94', '#fff', 3));

  /* ---------- GARDEN ---------- */
  def('tree', 'garden', 230, 330, 'floor', [['#6cd47e', '#ff4d5e'], ['#ffb3d9', '#ffffff'], ['#ff9a3c', '#ffe066']], (a, b) =>
    P('M98,330 L106,180 L124,180 L132,330Z', '#a8703c', '#7a4a20') + L('M114,220 L80,170 M118,200 L150,160', '#a8703c', 8) + [[115, 100, 80], [60, 130, 56], [170, 130, 56], [80, 70, 50], [150, 70, 52], [115, 40, 44]].map(([x, y, r]) => C(x, y, r, a, shade(a === '#ffb3d9' ? '#ff8fc7' : a, -.2))).join('') + [[115, 100, 80], [60, 130, 56], [170, 130, 56], [80, 70, 50], [150, 70, 52], [115, 40, 44]].map(([x, y, r]) => C(x, y, r - 3, a)).join('') + [[70, 120], [140, 60], [160, 140], [100, 40], [120, 130], [40, 140]].map(([x, y]) => C(x, y, 7, b, O(b))).join(''));
  def('flowerbed', 'garden', 180, 80, 'floor', [['#ff8fc7', '#ffe066'], ['#c9a7ff', '#ffffff'], ['#ff4d5e', '#ff9a3c']], (a, b) =>
    [20, 50, 80, 110, 140, 165].map((x, i) => L(`M${x},70 L${x + (i % 2 ? 4 : -4)},${24 + i % 3 * 8}`, '#3a9a4a', 3) + at(FLOWER, x + (i % 2 ? 4 : -4), 22 + i % 3 * 8, 12, i % 2 ? a : b, '#c46a9a', 1) + C(x + (i % 2 ? 4 : -4), 22 + i % 3 * 8, 3.4, '#ffd24a')).join('') + R(0, 62, 180, 18, 8, '#a8703c', '#7a4a20'));
  def('fountain', 'garden', 170, 160, 'floor', [['#d9dde8', '#7cc8ff'], ['#ffc4e1', '#a6e3ff']], (a, b) =>
    E(85, 140, 84, 20, a, O(a)) + E(85, 134, 70, 12, b) + R(76, 60, 18, 76, 4, a, O(a)) + E(85, 60, 40, 10, a, O(a)) + E(85, 57, 32, 6, b) + L('M85,50 Q85,10 60,30 M85,50 Q85,10 110,30 M85,50 L85,14', b, 3) + glitter(40, 10, 90, 120, 12, 6, ['#ffffff', '#c9e8ff']));
  def('swing', 'garden', 190, 240, 'floor', [['#ff8fc7', '#ffe066'], ['#7cc8ff', '#ffffff']], (a, b) =>
    L('M10,240 L36,6 L154,6 L180,240 M36,6 L60,240 M154,6 L130,240', a, 8) + L('M80,8 L78,190 M112,8 L114,190', '#9c8fae', 2.4) + R(66, 188, 60, 12, 5, b, O(b === '#ffffff' ? '#e0d8ea' : b)));
  def('slide', 'garden', 230, 210, 'floor', [['#ff8fc7', '#ffe066'], ['#7cc8ff', '#ff4d5e']], (a, b) =>
    L('M20,210 L40,30 M60,210 L72,30', b, 6) + L('M24,180 L58,180 M28,140 L62,140 M32,100 L66,100 M36,60 L70,60', b, 4) + R(32, 20, 50, 14, 5, b, O(b)) + P('M76,24 Q150,40 180,170 L230,196 L230,210 L172,186 Q140,60 76,40Z', a, O(a)));
  def('picnic', 'garden', 210, 100, 'floor', [['#ff7a7a', '#ffffff'], ['#7cc8ff', '#ffffff']], (a, b) =>
    L('M30,100 L70,20 M180,100 L140,20 M24,64 L186,64', WOODD, 6) + R(10, 14, 190, 12, 4, WOOD, WOODD) + P('M14,14 L196,14 L204,44 L6,44Z', paint(a, b, 'checks', 18), O(a)) + C(80, 4, 10, '#ff4d5e') + R(120, -8, 30, 22, 4, '#ffe066', '#d4a017'));
  def('bush', 'garden', 130, 90, 'floor', [['#6cd47e', '#ff8fc7'], ['#5cb85c', '#ffffff']], (a, b) =>
    [[30, 60, 30], [65, 44, 36], [100, 60, 30]].map(([x, y, r]) => C(x, y, r, a, shade(a, -.25))).join('') + [[30, 60, 30], [65, 44, 36], [100, 60, 30]].map(([x, y, r]) => C(x, y, r - 3, a)).join('') + R(0, 74, 130, 16, 4, a) + [[40, 40], [70, 26], [96, 50], [56, 64], [24, 66]].map(([x, y]) => at(FLOWER, x, y, 6, b) + C(x, y, 1.8, '#ffd24a')).join(''));
  def('trampoline', 'garden', 210, 80, 'floor', [['#7cc8ff', '#ff8fc7'], ['#ff8fc7', '#ffe066']], (a, b) =>
    L('M30,40 L20,80 M180,40 L190,80 M105,44 L105,80', '#9aa0b4', 5) + E(105, 36, 100, 16, b, O(b)) + E(105, 34, 86, 11, '#3a3550'));
  def('birdhouse', 'garden', 70, 180, 'floor', [['#ff8fc7', '#ffffff'], ['#7cc8ff', '#ffe066']], (a, b) =>
    R(30, 70, 10, 110, 3, WOOD, WOODD) + P('M2,34 L35,4 L68,34Z', a, O(a)) + R(10, 32, 50, 44, 4, b, O(b === '#ffffff' ? '#e0d8ea' : b)) + C(35, 52, 8, '#5a3d2e') + C(56, 24, 8, '#7cc8ff', '#3a86d0') + P('M62,24 L68,26 L62,28Z', '#ffcf4a'));
  def('pool', 'garden', 260, 70, 'rug', [['#7cc8ff', '#ffffff'], ['#7de3c4', '#ffffff']], (a, b) =>
    E(130, 35, 128, 32, '#ffffff', '#d8cde3', 'stroke-width="4"') + E(130, 35, 116, 24, a, O(a)) + L('M60,30 Q80,24 100,30 M150,40 Q170,34 190,40', '#ffffff', 3, 'opacity=".8"') + C(190, 26, 14, 'none', '#ff8fc7', 'stroke-width="6"'));
  function band(x1, x2, y, h, n, depth, f, o) { return TT.H.band(x1, x2, y, h, n, depth, f, o); }

  TT.FURN = F;
  TT.FURN_CATS = ['beds', 'seats', 'tables', 'lights', 'decor', 'pets', 'kitchen', 'garden'].map(c => [c, Object.values(F).filter(d => d.cat === c).map(d => d.id)]);
  TT.drawFurn = function (id, way, night) {
    const d = F[id]; if (!d) return '';
    const w = d.ways[way] || d.ways[0];
    return d.draw(w[0], w[1], night);
  };

  /* ---------- wallpapers & floors ---------- */
  TT.WALLS = [
    ['#ffd6ea', '#ffc0de', 'vstripes', 40], ['#efe2ff', '#ffffff', 'dots', 40], ['#d8f7ec', '#ffffff', 'hearts', 46], ['#dcefff', '#ffffff', 'stars', 46],
    ['#fff4dc', '#ffc0de', 'floral', 50], ['#fff3b8', '#ffffff', 'checks', 50], ['#ffe6d6', '#ffffff', 'tiles', 46], ['#ffe0ec', '#ffffff', 'damask', 60],
    ['#bfe6ff', '#ffffff', 'clouds', 90], ['#2d2a5c', '#ffe066', 'stars', 50], ['#f6f1ea', '#e6d6c8', 'bricks', 60], ['#e6fff5', '#b8f0dc', 'diag', 36],
    ['#ffe6f3', '#ffffff', 'plaid', 60], ['#fff0fb', '#ffb3d9', 'glitter', 30], ['#c8f0ff', '#ffffff', 'tiles', 40], ['g:sky', '#ffffff', 'clouds', 120],
    ['#ffffff', '#ffffff', 'solid', 40], ['#ffcfe3', '#ffffff', 'solid', 40], ['#d4c4ff', '#ffffff', 'solid', 40], ['g:rainbow', '#fff', 'solid', 40],
  ];
  TT.FLOORS = [
    ['#e4b27c', '#c48a52', 'wood', 120], ['#9a6a44', '#7a4e2e', 'wood', 120], ['#ffc4e1', '#ffb0d6', 'dots', 30], ['#d8c6ff', '#c8b2ff', 'dots', 30],
    ['#ffffff', '#ff9fcd', 'checker', 70], ['#ffffff', '#3a3550', 'checker', 70], ['#d6fff0', '#9fe8cf', 'tiles', 60], ['#f4f4f8', '#dcdce8', 'tiles', 90],
    ['#8fdc7a', '#6cbc5a', 'grass', 50], ['#ffe6a8', '#f2cf80', 'dots', 24], ['#bfe6ff', '#ffffff', 'checker', 60], ['#ffe0ec', '#ffffff', 'hearts', 44],
  ];
  TT.wallFill = i => { const w = TT.WALLS[i] || TT.WALLS[0]; return paint(w[0], w[1], w[2], w[3]); };
  TT.floorFill = i => { const w = TT.FLOORS[i] || TT.FLOORS[0]; return paint(w[0], w[1], w[2], w[3]); };

  TT.ROOMS = [
    { name: 'Bedroom', icon: '🛏️' }, { name: 'Living Room', icon: '🛋️' }, { name: 'Kitchen', icon: '🧁' },
    { name: 'Bathroom', icon: '🛁' }, { name: 'Playroom', icon: '🧸' }, { name: 'Garden', icon: '🌷' },
  ];
  TT.ROOM_W = 1000;

  // starting house
  TT.defaultHouse = function () {
    const it = []; let u = 1;
    const add = (id, x, y, way = 0, s = 1) => it.push({ u: u++, id, x, y, w: way, s, f: 0, on: 1 });
    // bedroom
    add('window', 300, 260); add('curtains', 700, 270, 0); add('ruground', 480, 600); add('bed', 300, 560); add('nightstand', 500, 560); add('tablelamp', 500, 476);
    add('wardrobe', 820, 560); add('teddy', 160, 590); add('fairylights', 500, 130); add('cat', 640, 590, 0);
    // living room
    add('frame', 1300, 240); add('portrait', 1440, 250, 0); add('rugstripe', 1500, 600); add('sofa', 1400, 560, 0); add('coffeetable', 1520, 590); add('floorlamp', 1220, 560, 0);
    add('tvstand', 1780, 560); add('plant', 1900, 560); add('chandelier', 1550, 160);
    // kitchen
    add('fridge', 2150, 560); add('stove', 2290, 560); add('counter', 2440, 560); add('window', 2440, 280, 1); add('dining', 2760, 580); add('chair', 2660, 590, 0); add('chair', 2860, 590, 1); add('pendant', 2760, 230); add('cupcakes', 2760, 520);
    // bathroom
    add('bathtub', 3300, 560); add('toilet', 3560, 560); add('basin', 3720, 560); add('mirror', 3720, 290); add('towels', 3880, 300); add('rugheart', 3460, 600);
    // playroom
    add('dollhouse', 4200, 560); add('toychest', 4380, 590); add('easel', 4560, 560); add('beanbag', 4720, 590, 0); add('rainbowlamp', 4880, 580); add('fairylights', 4500, 120, 1); add('unicorn', 4330, 600); add('balloons', 4880, 470);
    // garden
    add('tree', 5250, 560); add('swing', 5500, 560); add('flowerbed', 5700, 590); add('fountain', 5850, 570); add('bunny', 5620, 600); add('bush', 5110, 600);
    return { rooms: [{ wall: 0, floor: 0 }, { wall: 4, floor: 1 }, { wall: 5, floor: 4 }, { wall: 14, floor: 6 }, { wall: 1, floor: 2 }, { wall: 15, floor: 8 }], items: it, uid: u, night: false, x: 560 };
  };

})(window.TT);
