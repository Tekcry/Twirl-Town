/* Twirl Town - clothing catalogue. Every item is drawn in the character's 300x600 space. */
'use strict';
(function (TT) {
  const { P, C, E, R, L, MIR, SYM, at, bow, hem, flare, band, glitter } = TT.H;
  const { HEART, STAR, SPARK, FLOWER, paint, ol, base, shade } = TT;

  /* colourways: [main, accent, pattern] */
  const W = [
    ['#ff8fc7', '#ffffff', 'solid'],    // 0 pink
    ['#c9a7ff', '#ffffff', 'dots'],     // 1 lilac dots
    ['#7cc8ff', '#ffffff', 'stripes'],  // 2 sky stripes
    ['#ffe066', '#ff8fc7', 'hearts'],   // 3 lemon hearts
    ['#7de3c4', '#ffffff', 'stars'],    // 4 mint stars
    ['#ff4fa3', '#ffe066', 'solid'],    // 5 hot pink
    ['#9b6bff', '#ffcf4a', 'stars'],    // 6 purple gold stars
    ['#ff7a7a', '#ffffff', 'checks'],   // 7 red gingham
    ['#4a8dff', '#ffe066', 'solid'],    // 8 blue
    ['#fff4dc', '#ff8fc7', 'floral'],   // 9 cream floral
    ['#3a3550', '#ff8fc7', 'hearts'],   // 10 night hearts
    ['#ffb38a', '#ffffff', 'dots'],     // 11 peach dots
    ['#6cd47e', '#ffffff', 'dots'],     // 12 green dots
    ['g:rainbow', '#ffffff', 'solid'],  // 13 rainbow
    ['#ff8fc7', '#ffffff', 'glitter'],  // 14 pink glitter
    ['#5b7fbf', '#ffffff', 'denim'],    // 15 denim
    ['#ffffff', '#7cc8ff', 'stripes'],  // 16 sailor stripes
    ['#ffcf4a', '#ffffff', 'glitter'],  // 17 gold glitter
    ['#ffb35c', '#7a4a1a', 'spots'],    // 18 leopard
    ['#e8d5ff', '#9b6bff', 'plaid'],    // 19 lilac plaid
    ['g:unicorn', '#ffffff', 'solid'],  // 20 unicorn
    ['#2bbfb0', '#ffe066', 'floral'],   // 21 teal floral
    ['#ff4d5e', '#ffffff', 'dots'],     // 22 red polka
    ['#d9dde8', '#9b6bff', 'glitter'],  // 23 silver glitter
    ['#ffffff', '#ff8fc7', 'solid'],    // 24 white
    ['#3a3550', '#ffffff', 'solid'],    // 25 black
    ['#ff9ccf', '#c9a7ff', 'plaid'],    // 26 pink plaid
    ['g:galaxy', '#ffe066', 'solid'],   // 27 galaxy
    ['#a6e3ff', '#ffffff', 'clouds'],   // 28 cloud print
    ['#b07a52', '#ffe0b0', 'solid'],    // 29 caramel
    ['#ff9a3c', '#ffe066', 'solid'],    // 30 orange
    ['g:sunset', '#ffffff', 'solid'],   // 31 sunset
  ];
  TT.WAYS = W;

  /* ---------------- TOPS ---------------- */
  const SH_L = 'M115,236 Q107,252 103,267', LG_L = 'M115,236 Q100,288 92,334';
  const sleeveP = (d, w, f, o) => `<path d="${d}" fill="none" stroke="${o}" stroke-width="${w + 4.4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${f}" stroke-width="${w}" stroke-linecap="round"/>`;
  const sleeves = (d, w, f, o) => SYM(sleeveP(d, w, f, o));
  const body = (H, f, o) => P(`M108,231 Q115,219 134,215 Q150,230 166,215 Q185,219 192,231 L187,${H} Q150,${H + 6} 113,${H} Z`, f, o);
  const neckTrim = a => L('M134,216 Q150,231 166,216', a, 3);

  const TOP = {
    tee: (f, a, o) => sleeves(SH_L, 24, f, o) + body(306, f, o) + neckTrim(a),
    tank: (f, a, o) => P('M117,240 L120,216 L131,216 Q150,242 169,216 L180,216 L183,240 L187,306 Q150,312 113,306 Z', f, o) + L('M131,217 Q150,241 169,217', a, 2.5),
    crop: (f, a, o) => sleeves(SH_L, 24, f, o) + body(268, f, o) + band(113, 187, 272, 8, 7, 5, a, o),
    puff: (f, a, o) => body(306, f, o) + SYM(E(110, 240, 17, 15, f, o, 'transform="rotate(-25 110 240)"') + L('M100,250 Q106,256 116,252', o, 1.6)) + E(140, 222, 11, 7, a, o) + E(160, 222, 11, 7, a, o),
    long: (f, a, o) => sleeves(LG_L, 23, f, o) + body(308, f, o) + SYM(L('M86,327 L99,331', a, 5)) + neckTrim(a),
    hoodie: (f, a, o) => P('M120,228 Q150,194 180,228 Q150,216 120,228Z', a, o) + sleeves(LG_L, 25, f, o) + body(314, f, o) + P('M126,282 L174,282 L180,309 L120,309 Z', f, o) + L('M142,222 L141,250 M158,222 L159,250', a, 2.5) + C(141, 252, 2.6, a) + C(159, 252, 2.6, a),
    ruffle: (f, a, o) => SYM(P('M112,232 Q96,246 94,268 Q108,264 119,258 Z', f, o)) + body(298, f, o) + band(110, 190, 304, 10, 8, 6, a, o) + band(128, 172, 226, 8, 5, 4, a, o),
    sweater: (f, a, o) => sleeves(LG_L, 26, f, o) + body(312, f, o) + P('M113,300 L187,300 L187,312 Q150,318 113,312Z', a, o) + at(HEART, 150, 262, 30, a) + L('M131,216 Q150,233 169,216', a, 4),
    offshoulder: (f, a, o) => P('M110,246 L190,246 L187,306 Q150,312 113,306 Z', f, o) + SYM(E(107, 262, 13, 11, f, o)) + band(106, 194, 250, 12, 9, 6, a, o),
    bowblouse: (f, a, o) => sleeves(LG_L, 23, f, o) + body(308, f, o) + bow(150, 228, 1, a, ol(a)),
    startee: (f, a, o) => sleeves(SH_L, 24, f, o) + body(306, f, o) + neckTrim(a) + at(STAR, 150, 264, 22, a, o, 1.5),
    sailor: (f, a, o) => sleeves(SH_L, 24, f, o) + body(306, f, o) + P('M128,215 L150,250 L172,215 L186,223 L176,240 L150,262 L124,240 L114,223Z', a, ol(a)) + bow(150, 254, .7, '#ff4d5e', '#b8283a'),
  };
  const TOP_W = { tee: [0, 2, 13, 16], tank: [4, 22, 17], crop: [5, 1, 31], puff: [9, 3, 24], long: [19, 6, 28], hoodie: [0, 25, 27], ruffle: [11, 21, 24], sweater: [7, 8, 26], offshoulder: [14, 12, 10], bowblouse: [24, 2, 23], startee: [6, 8, 25], sailor: [16, 24, 2] };

  /* ---------------- BOTTOMS ---------------- */
  const waist = (a, o) => P('M113,296 L187,296 L188,306 L112,306Z', a, o);
  const pants = (H, fl, f, o) => P(`M112,298 L188,298 L191,340 L${181 + fl},${H} L153,${H} L150,354 L147,${H} L${119 - fl},${H} L109,340 Z`, f, o);
  const BOT = {
    skater: (f, a, o) => P('M114,298 L186,298 L206,388 Q150,400 94,388 Z', f, o) + L('M132,304 L124,392 M150,304 L150,396 M168,304 L176,392', o, 1.2, 'opacity=".5"') + waist(a, o),
    tutu: (f, a, o) => flare(116, 184, 300, 82, 218, 372, 9, 10, a, o, 'opacity=".95"') + flare(116, 184, 298, 92, 208, 356, 8, 9, f, o) + glitter(100, 316, 100, 34, 14, 7) + waist(a, o),
    pleated: (f, a, o) => P('M114,298 L186,298 L200,372 L100,372 Z', f, o) + L('M126,302 L118,372 M138,302 L134,372 M150,302 L150,372 M162,302 L166,372 M174,302 L182,372', o, 1.4) + waist(a, o),
    maxi: (f, a, o) => P('M114,298 L186,298 L216,530 Q150,542 84,530 Z', f, o) + P('M87,508 Q150,520 213,508 L216,530 Q150,542 84,530Z', a, o) + waist(a, o),
    jeans: (f, a, o) => pants(536, 0, f, o) + waist(a, o) + L('M118,316 Q126,322 132,310 M182,316 Q174,322 168,310 M150,306 L150,332', o, 1.4) + C(150, 301, 2.4, '#ffd24a'),
    leggings: (f, a, o) => P('M112,298 L188,298 L190,338 L180,440 L176,533 L154,533 L151,354 L149,354 L146,533 L124,533 L120,440 L110,338 Z', f, o),
    shorts: (f, a, o) => pants(370, 4, f, o) + waist(a, o) + L('M116,364 L146,364 M154,364 L184,364', a, 3),
    flares: (f, a, o) => pants(538, 16, f, o) + waist(a, o) + L('M105,520 L146,520 M154,520 L195,520', a, 3),
    bubble: (f, a, o) => P('M114,298 L186,298 Q218,350 198,374 Q150,388 102,374 Q82,350 114,298Z', f, o) + waist(a, o) + bow(168, 302, .55, a, ol(a)),
    joggers: (f, a, o) => pants(528, 0, f, o) + P('M118,520 L148,520 L148,536 L120,536Z', a, o) + P('M152,520 L182,520 L180,536 L152,536Z', a, o) + P('M113,296 L187,296 L188,308 L112,308Z', a, o) + SYM(L('M112,330 L120,520', a, 3)),
    overalls: (f, a, o) => pants(380, 4, f, o) + P('M124,248 L176,248 L178,304 L122,304Z', f, o) + L('M126,250 L122,218 M174,250 L178,218', f, 5) + C(127, 254, 3, a) + C(173, 254, 3, a) + at(HEART, 150, 272, 14, a),
  };
  const BOT_W = { skater: [0, 7, 22, 6], tutu: [14, 20, 23], pleated: [19, 26, 25], maxi: [9, 21, 31], jeans: [15, 15, 0], leggings: [25, 1, 13], shorts: [15, 11, 3], flares: [15, 18, 2], bubble: [5, 4, 9], joggers: [0, 8, 25], overalls: [15, 3, 1] };
  // jeans colourways: classic, light, pink denim
  const BOT_FIX = { jeans: [['#5b7fbf', '#ffffff', 'denim'], ['#9cc0ec', '#ffffff', 'denim'], ['#ff9ccf', '#ffffff', 'denim']] };

  /* ---------------- DRESSES  [under arms, over arms] ---------------- */
  const bodiceV = (f, o) => P('M112,232 Q120,220 134,216 Q150,232 166,216 Q180,220 188,232 L184,302 L116,302 Z', f, o);
  const bodiceSweet = (f, o) => P('M114,240 Q124,228 138,234 L150,242 L162,234 Q176,228 186,240 L184,302 L116,302 Z', f, o);
  const straps = a => L('M122,236 L124,216 M178,236 L176,216', a, 4);
  const DRESS = {
    ballgown: (f, a, o) => [P('M116,298 L184,298 Q232,410 252,530 Q150,556 48,530 Q68,410 116,298Z', f, o) + band(56, 244, 536, 14, 12, 8, a, o) + glitter(80, 360, 140, 150, 26, 3) + L('M130,306 Q110,420 92,528 M170,306 Q190,420 208,528', o, 1.2, 'opacity=".4"'),
      bodiceSweet(f, o) + SYM(E(110, 238, 16, 14, a, ol(a))) + bow(150, 302, .9, a, ol(a))],
    sundress: (f, a, o) => [P('M116,298 L184,298 L216,420 Q150,434 84,420Z', f, o) + L('M88,414 Q150,428 212,414', a, 3), bodiceSweet(f, o) + straps(a)],
    tutudress: (f, a, o) => ['', flare(116, 184, 300, 76, 224, 370, 10, 10, a, o) + flare(116, 184, 298, 86, 214, 354, 9, 9, f, o) + glitter(96, 310, 108, 40, 16, 11) + bodiceSweet(f, o) + straps(a) + glitter(120, 250, 60, 46, 8, 5)],
    mermaid: (f, a, o) => [P('M116,298 L184,298 L188,420 Q194,480 226,540 Q150,558 74,540 Q106,480 112,420Z', f, o) + P('M100,500 Q150,512 200,500 L226,540' + hem(74, 540, 226, 540, 8, 9) + 'Z', a, o),
      bodiceSweet(f, o) + E(136, 246, 12, 9, a, o) + E(164, 246, 12, 9, a, o) + glitter(116, 260, 68, 40, 8, 9)],
    pinafore: (f, a, o) => [P('M114,298 L186,298 L204,402 Q150,412 96,402Z', f, o), P('M126,244 L174,244 L176,302 L124,302Z', f, o) + L('M128,246 L120,216 M172,246 L180,216', f, 5) + C(128, 250, 3, a) + C(172, 250, 3, a) + at(HEART, 150, 268, 16, a) + P('M134,330 L166,330 L164,352 Q150,358 136,352Z', a, o)],
    gown: (f, a, o) => [P('M116,298 L184,298 L224,540 Q150,554 76,540Z', f, o) + L('M130,310 L106,536 M150,310 L150,546 M170,310 L194,536', o, 1.2, 'opacity=".35"'),
      P('M110,246 L190,246 L184,302 L116,302 Z', f, o) + band(106, 194, 250, 12, 9, 6, a, o) + P('M116,296 L184,296 L184,306 L116,306Z', a, o)],
    tiered: (f, a, o) => [flare(122, 178, 380, 90, 210, 444, 8, 7, f, o) + flare(118, 182, 338, 98, 202, 398, 7, 7, a, o) + flare(116, 184, 298, 106, 194, 352, 6, 7, f, o),
      sleeves(SH_L, 24, f, o) + bodiceV(f, o) + L('M134,217 Q150,232 166,217', a, 3)],
    ballerina: (f, a, o) => ['', P('M114,236 L120,216 L130,216 Q150,238 170,216 L180,216 L186,236 L184,300 L190,338 Q170,336 150,350 Q130,336 110,338 L116,300Z', f, o) + E(150, 328, 74, 15, a, ol(a), 'opacity=".9"') + E(150, 323, 64, 11, f, o, 'opacity=".9"') + glitter(96, 316, 108, 16, 10, 2) + at(FLOWER, 150, 238, 7, a)],
    shirtdress: (f, a, o) => [P('M114,298 L186,298 L202,410 Q150,420 98,410Z', f, o),
      sleeves(SH_L, 24, f, o) + bodiceV(f, o) + P('M134,215 L142,232 L150,222 L158,232 L166,215 L150,219Z', a, ol(a)) + [246, 266, 286, 330, 356, 382].map(y => C(150, y, 2.4, a)).join('') + P('M115,293 L185,293 L185,305 L115,305Z', a, o) + R(144, 291, 12, 16, 2, '#ffd24a', '#c99a1e')],
    party: (f, a, o) => [P('M116,298 L184,298 L208,400 Q150,410 92,400Z', f, o) + [[110, 330], [150, 360], [190, 340], [128, 385], [176, 382], [150, 318]].map(([x, y]) => at(STAR, x, y, 6, a)).join(''),
      P('M116,244 L170,216 L180,222 L186,240 L184,302 L116,302Z', f, o) + bow(174, 224, .7, a, ol(a))],
    fairy: (f, a, o) => [P('M114,298 L186,298 L214,396 L200,428 L186,400 L170,436 L150,404 L130,436 L114,400 L100,428 L86,396Z', a, ol(a)) + P('M116,298 L184,298 L204,384 L190,410 L176,390 L162,416 L150,394 L138,416 L124,390 L110,410 L96,384Z', f, o),
      bodiceSweet(f, o) + straps(a) + at(FLOWER, 150, 240, 8, a)],
    princess: (f, a, o) => [P('M116,298 L184,298 Q220,420 236,534 Q150,552 64,534 Q80,420 116,298Z', a, ol(a)) + P('M116,298 L184,298 Q206,400 222,530 L186,524 Q166,420 150,320 Q134,420 114,524 L78,530 Q94,400 116,298Z', f, o) + glitter(120, 380, 60, 140, 16, 4),
      sleeves(LG_L, 22, f, o) + SYM(E(110, 236, 15, 13, a, ol(a))) + bodiceV(f, o) + P('M116,294 L184,294 L184,304 L116,304Z', a, o) + at(HEART, 150, 262, 14, a)],
  };
  const DRESS_W = { ballgown: [0, 20, 23, 6], sundress: [3, 9, 2], tutudress: [14, 1, 4], mermaid: [21, 6, 13], pinafore: [7, 15, 19], gown: [27, 5, 8], tiered: [11, 26, 12], ballerina: [0, 1, 24], shirtdress: [2, 22, 28], party: [10, 17, 25], fairy: [4, 12, 20], princess: [8, 0, 6] };

  /* ---------------- JACKETS ---------------- */
  const jPanels = (H, f, o) => SYM(P(`M108,231 Q116,219 133,215 L141,248 L141,${H} L113,${H} Z`, f, o));
  const JACK = {
    denim: (f, a, o) => sleeves(LG_L, 25, f, o) + jPanels(306, f, o) + SYM(P('M133,215 L120,222 L134,248 L142,238Z', f, o) + R(118, 250, 16, 14, 3, f, o) + C(137, 272, 2.2, a) + C(137, 292, 2.2, a)),
    cardigan: (f, a, o) => sleeves(LG_L, 25, f, o) + jPanels(322, f, o) + SYM(C(137, 258, 2.8, a, o) + C(137, 282, 2.8, a, o) + C(137, 306, 2.8, a, o) + L('M86,326 L99,330', a, 6)),
    puffer: (f, a, o) => P('M118,226 Q150,198 182,226 Q150,212 118,226Z', a, ol(a)) + sleeves(LG_L, 30, f, o) + SYM(P('M106,231 Q115,217 134,213 L142,248 L142,314 L110,314 Z', f, o) + L('M109,258 L142,258 M109,286 L142,286', o, 1.4) + L('M101,266 L119,272 M96,300 L113,304', o, 1.4)),
    raincoat: (f, a, o) => P('M118,230 Q150,190 182,230 Q150,216 118,230Z', f, o) + sleeves(LG_L, 26, f, o) + SYM(P('M108,231 Q116,219 133,215 L142,248 L146,398 L100,398 Z', f, o) + L('M130,268 L140,268 M130,300 L140,300 M130,332 L140,332', a, 3.5)),
    blazer: (f, a, o) => sleeves(LG_L, 24, f, o) + jPanels(322, f, o) + SYM(P('M133,215 L120,226 L134,258 L141,250Z', a, o) + L('M118,298 L134,298', o, 1.6)) + C(141, 286, 3.2, '#ffd24a', '#c99a1e'),
    bolero: (f, a, o) => sleeves('M115,236 Q104,262 99,290', 24, f, o) + SYM(P('M108,231 Q116,219 133,215 L139,240 Q132,262 112,262 Z', f, o) + band(98, 112, 292, 4, 2, 4, a, o)),
    varsity: (f, a, o) => sleeves(LG_L, 25, a, ol(a)) + jPanels(306, f, o) + SYM(P('M113,296 L141,296 L141,308 L113,308Z', a, ol(a)) + C(137, 262, 2.4, a) + C(137, 282, 2.4, a)) + at(STAR, 122, 256, 9, a),
    fluffy: (f, a, o) => sleeves(LG_L, 28, f, o) + jPanels(318, f, o) + SYM(L('M108,231 Q116,219 133,215 L141,248 L141,318', a, 7) + glitter(112, 240, 26, 70, 6, 4, ['#fff'])),
  };
  const JACK_W = { denim: [15, 15, 24], cardigan: [0, 4, 3], puffer: [8, 5, 23], raincoat: [17, 22, 2], blazer: [19, 6, 25], bolero: [14, 24, 1], varsity: [5, 8, 25], fluffy: [20, 11, 24] };
  const JACK_FIX = { denim: [['#5b7fbf', '#ffd24a', 'denim'], ['#9cc0ec', '#ffffff', 'denim'], ['#ff9ccf', '#ffffff', 'denim']], raincoat: [['#ffe066', '#ff8fc7', 'solid'], ['#ff4d5e', '#ffffff', 'solid'], ['#7cc8ff', '#ffffff', 'dots']] };

  /* ---------------- SHOES (left foot, mirrored) ---------------- */
  const sole = (y1, y2) => P(`M112,${y1} L152,${y1} Q152,${y2} 146,${y2} L117,${y2} Q112,${y2 - 1} 112,${y1}Z`, '#ffffff', '#b9a8c9');
  const SHOE = {
    sneaker: (f, a, o) => SYM(P('M113,547 Q113,531 126,529 L137,529 Q149,533 151,546 L151,553 L113,553 Z', f, o) + sole(551, 559) + L('M123,533 L132,537 M121,538 L131,541', a, 2) + L('M137,541 Q143,546 149,546', a, 2.4)),
    flats: (f, a, o) => SYM(P('M115,544 Q130,535 147,544 Q151,556 141,556 L121,556 Q113,555 115,544Z', f, o) + bow(131, 540, .35, a, ol(a))),
    rainboots: (f, a, o) => SYM(P('M120,476 L144,476 L145,538 Q153,544 152,552 L152,558 L114,558 L114,546 Q116,540 120,538Z', f, o) + R(117, 472, 30, 12, 4, a, ol(a)) + C(131, 510, 3.4, a) + C(127, 528, 2.6, a)),
    sandals: (f, a, o) => SYM(R(112, 552, 40, 6, 3, f, o) + L('M118,546 L146,541 M124,551 L136,535', f, 4) + at(FLOWER, 130, 541, 4, a)),
    hightops: (f, a, o) => SYM(P('M118,500 L145,500 L146,537 Q153,543 152,552 L113,552 Q112,544 117,538 Z', f, o) + sole(550, 558) + L('M127,506 L139,510 M127,514 L139,518 M127,522 L139,526', a, 2) + at(STAR, 124, 532, 5, a)),
    ankleboots: (f, a, o) => SYM(P('M119,508 L145,508 L146,540 Q153,545 152,553 L141,553 L140,560 L134,560 L133,553 L113,553 Q112,545 117,540 Z', f, o) + band(117, 147, 516, 8, 5, 3, a, ol(a))),
    maryjanes: (f, a, o) => SYM(P('M113,548 Q114,534 132,533 Q150,534 151,548 Q151,557 143,557 L120,557 Q113,556 113,548Z', f, o) + L('M117,538 L147,538', a, 3) + C(140, 538, 2.6, '#ffd24a')),
    sparkleheels: (f, a, o) => SYM(P('M114,546 Q118,534 134,535 Q150,537 151,548 L148,554 L132,552 L126,561 L121,561 L122,553 Q114,552 114,546Z', f, o) + glitter(116, 538, 32, 12, 6, 8) + bow(140, 538, .3, a, ol(a))),
    bunnyslippers: (f, a, o) => SYM(E(123, 528, 5, 12, f, o, 'transform="rotate(-12 123 528)"') + E(140, 528, 5, 12, f, o, 'transform="rotate(12 140 528)"') + E(131, 546, 20, 12, f, o) + C(126, 544, 1.8, '#3a2a3a') + C(137, 544, 1.8, '#3a2a3a') + at(HEART, 131.5, 549, 5, a)),
    rollerskates: (f, a, o) => SYM(P('M118,502 L145,502 L146,537 Q153,543 152,552 L113,552 Q112,544 117,538 Z', f, o) + R(112, 550, 42, 6, 3, '#d9dde8', '#9aa0b4') + C(121, 561, 5.5, a, ol(a)) + C(143, 561, 5.5, a, ol(a)) + L('M127,508 L139,512 M127,518 L139,522', '#fff', 2)),
    ballet: (f, a, o) => SYM(L('M123,537 L142,512 L124,490 M140,537 L122,512 L140,490', a, 2) + P('M115,548 Q116,537 132,537 Q148,537 149,548 Q149,556 141,556 L122,556 Q115,555 115,548Z', f, o)),
    cowgirl: (f, a, o) => SYM(P('M118,482 L148,478 L146,538 Q153,544 152,553 L141,553 L140,560 L133,560 L132,553 L113,553 Q112,545 117,538 Z', f, o) + L('M124,496 Q132,508 140,496 M124,512 Q132,524 140,512', a, 2.4) + at(STAR, 132, 530, 4, a)),
  };
  const SHOE_W = { sneaker: [24, 0, 2, 25], flats: [0, 25, 17], rainboots: [3, 22, 1], sandals: [29, 0, 4], hightops: [5, 8, 24], ankleboots: [29, 10, 6], maryjanes: [22, 25, 0], sparkleheels: [14, 17, 23], bunnyslippers: [24, 0, 1], rollerskates: [0, 4, 6], ballet: [0, 24, 1], cowgirl: [29, 0, 24] };
  const SHOE_FIX = { sneaker: [['#ffffff', '#ff8fc7', 'solid'], ['#ff8fc7', '#ffffff', 'solid'], ['#7cc8ff', '#ffffff', 'solid'], ['g:rainbow', '#ffffff', 'solid']], bunnyslippers: [['#ffffff', '#ff8fc7', 'solid'], ['#ffc4e1', '#ff4fa3', 'solid'], ['#d8c6ff', '#9b6bff', 'solid']], ballet: [['#ffc4e1', '#ff8fc7', 'solid'], ['#ffffff', '#c9a7ff', 'solid'], ['#d8c6ff', '#9b6bff', 'solid']] };

  /* ---------------- SOCKS & TIGHTS (left leg, mirrored) ---------------- */
  const SOCK = {
    ankle: (f, a, o) => SYM(P('M124,520 L145,520 L144,546 L123,546Z', f, o) + L('M124,524 L145,524', a, 2.5)),
    knee: (f, a, o) => SYM(P('M120,418 L148,418 L144,546 L123,546Z', f, o) + P('M119.5,416 L148.5,416 L148,428 L120,428Z', a, ol(a))),
    tights: (f, a, o) => SYM(P('M111,334 L150,334 L150,352 L146,440 L144,546 L124,546 L120,440 Z', f, o)),
    warmers: (f, a, o) => SYM(P('M118,468 Q132,462 150,468 L149,526 Q134,532 120,526Z', f, o) + L('M125,476 L125,522 M133,474 L133,526 M141,474 L141,524', o, 1.2)),
    frilly: (f, a, o) => SYM(P('M124,522 L145,522 L144,546 L123,546Z', f, o) + band(121, 148, 524, 6, 4, 4, a, ol(a))),
  };
  const SOCK_W = { ankle: [24, 0, 2, 13], knee: [16, 1, 10, 7], tights: [0, 25, 14, 2, 19], warmers: [0, 4, 6], frilly: [24, 0, 1] };

  /* ---------------- HATS ---------------- */
  const HAT = {
    swimcap: (f, a, o) => P('M88,112 Q86,40 150,38 Q214,40 212,112 Q150,100 88,112Z', f, o) + at(FLOWER, 120, 66, 12, a, ol(a), 1.2) + C(120, 66, 3.5, '#ffd24a') + at(FLOWER, 178, 58, 9, a, ol(a), 1.2) + C(178, 58, 2.6, '#ffd24a'),
    sun: (f, a, o) => E(150, 86, 100, 22, f, o) + P('M104,86 Q102,36 150,34 Q198,36 196,86Z', f, o) + P('M104,70 Q150,78 196,70 L197,84 Q150,92 103,84Z', a, ol(a)) + at(FLOWER, 186, 76, 9, '#ff8fc7', '#d0569a', 1.2) + C(186, 76, 3, '#ffd24a'),
    beanie: (f, a, o) => P('M86,114 Q84,44 150,42 Q216,44 214,114Z', f, o) + P('M84,100 Q150,88 216,100 L216,120 Q150,108 84,120Z', a, ol(a)) + C(150, 40, 15, a, ol(a)),
    cap: (f, a, o) => P('M196,98 L248,92 Q254,104 240,110 L196,110Z', a, ol(a)) + P('M90,108 Q88,44 150,42 Q212,44 210,108 Q150,96 90,108Z', f, o) + C(150, 43, 5, a, ol(a)),
    witch: (f, a, o) => P('M112,84 L168,-6 Q172,30 190,84Z', f, o) + E(150, 86, 84, 15, f, o) + P('M112,70 L188,70 L190,84 L110,84Z', a, ol(a)) + at(STAR, 150, 77, 7, '#ffd24a'),
    crown: (f, a, o) => P('M104,92 L102,44 L124,64 L138,32 L150,56 L162,32 L176,64 L198,44 L196,92 Q150,84 104,92Z', base('g:gold'), '#c99a1e') + C(150, 74, 6, f, o) + C(124, 78, 4, a, ol(a)) + C(176, 78, 4, a, ol(a)) + C(138, 33, 4, f, o) + C(162, 33, 4, f, o),
    beret: (f, a, o) => E(144, 72, 72, 24, f, o, 'transform="rotate(-10 144 72)"') + P('M140,50 L144,40 L148,50Z', f, o) + at(HEART, 182, 74, 12, a),
    bucket: (f, a, o) => P('M100,104 L112,52 Q150,40 188,52 L200,104 Q150,94 100,104Z', f, o) + P('M80,104 Q150,86 220,104 L230,118 Q150,102 70,118Z', f, o) + L('M104,92 Q150,82 196,92', a, 5),
    party: (f, a, o) => `<g transform="rotate(14 150 60)">${P('M124,78 L150,-4 L176,78Z', f, o) + L('M132,52 L168,52 M140,26 L160,26', a, 4) + C(150, -6, 9, a, ol(a))}</g>`,
    unicorn: (f, a, o) => L('M92,118 Q150,50 208,118', f, 8) + SYM(P('M110,96 L104,70 L124,84Z', '#ffffff', '#c9b8d8') + at(FLOWER, 122, 90, 8, a, ol(a), 1) + C(122, 90, 2.5, '#ffd24a')) + P('M140,82 L150,18 L160,82Z', base('g:gold'), '#c99a1e') + L('M143,70 L157,64 M145,52 L155,47 M147,36 L153,33', '#c99a1e', 1.6),
    tophat: (f, a, o) => `<g transform="rotate(-14 170 74)">${E(170, 80, 40, 9, f, o) + P('M148,80 L150,28 L190,28 L192,80Z', f, o) + P('M149,64 L191,64 L191,74 L149,74Z', a, ol(a))}</g>`,
    earmuffs: (f, a, o) => L('M86,150 Q84,58 150,56 Q216,58 214,150', a, 7) + C(88, 150, 17, f, o) + C(212, 150, 17, f, o) + glitter(74, 138, 28, 26, 5, 3) + glitter(198, 138, 28, 26, 5, 6),
    flowerhat: (f, a, o) => P('M98,96 Q96,46 150,44 Q204,46 202,96Z', f, o) + E(150, 98, 64, 11, f, o) + [[112, 74], [130, 60], [150, 56], [170, 60], [188, 74]].map(([x, y], i) => at(FLOWER, x, y, 9, i % 2 ? a : '#ffffff', '#d0569a', 1) + C(x, y, 2.6, '#ffd24a')).join(''),
  };
  const HAT_W = { swimcap: [0, 2, 12], sun: [24, 29, 3], beanie: [0, 4, 7], cap: [8, 5, 25], witch: [6, 10], crown: [22, 4, 8], beret: [22, 25, 1], bucket: [3, 12, 2], party: [2, 6, 13], unicorn: [0, 1], tophat: [25, 6], earmuffs: [24, 0, 1], flowerhat: [9, 4] };
  const HAT_FIX = { crown: [['#ff4d5e', '#7cc8ff', 'solid'], ['#7cc8ff', '#ff8fc7', 'solid'], ['#c9a7ff', '#7de3c4', 'solid']], unicorn: [['#ff8fc7', '#c9a7ff', 'solid'], ['#c9a7ff', '#7de3c4', 'solid']], earmuffs: [['#ffffff', '#ff8fc7', 'solid'], ['#ff8fc7', '#ffffff', 'solid'], ['#c9a7ff', '#ffffff', 'solid']] };

  /* ---------------- EXTRAS ---------------- */
  const quadPts = (x0, y0, cx, cy, x1, y1, n) => { const p = []; for (let i = 0; i < n; i++) { const t = i / (n - 1); p.push([(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]); } return p; };
  const NECK = {
    pearls: (f, a, o) => quadPts(128, 216, 150, 262, 172, 216, 13).map(([x, y]) => C(x.toFixed(1), y.toFixed(1), 3.4, f, o)).join(''),
    locket: (f, a, o) => L('M130,216 Q150,256 170,216', '#e0a526', 1.6) + at(HEART, 150, 248, 18, f, o, 1.5) + C(146, 244, 1.6, '#fff'),
    beads: (f, a, o) => quadPts(128, 216, 150, 262, 172, 216, 11).map(([x, y], i) => C(x.toFixed(1), y.toFixed(1), 4, TT.GRADS.rainbow[i % 6], '#7a5a9a')).join(''),
    choker: (f, a, o) => P('M138,201 Q150,207 162,201 L162,209 Q150,215 138,209Z', f, o) + at(HEART, 150, 216, 8, a),
    scarf: (f, a, o) => P('M160,228 L172,300 L156,302 L150,232Z', f, o) + P('M124,212 Q150,236 176,212 L180,228 Q150,250 120,228Z', f, o) + L('M158,302 L157,310 M164,301 L164,309 M170,300 L171,308', a, 2),
    bowtie: (f, a, o) => bow(150, 222, .8, f, o),
    star: (f, a, o) => L('M130,216 Q150,256 170,216', '#e0a526', 1.6) + at(STAR, 150, 250, 12, f, o, 1.5),
  };
  const NECK_W = { pearls: [24, 0, 1], locket: [22, 0, 17], beads: [13], choker: [25, 0, 6], scarf: [7, 19, 2], bowtie: [22, 6, 0], star: [17, 4] };
  const NECK_FIX = { pearls: [['#ffffff', '#ffffff', 'solid'], ['#ffc4e1', '#ffffff', 'solid'], ['#d8c6ff', '#ffffff', 'solid']], locket: [['#ff4d5e', '#fff', 'solid'], ['#ff8fc7', '#fff', 'solid'], ['g:gold', '#fff', 'solid']], star: [['g:gold', '#fff', 'solid'], ['#7cc8ff', '#fff', 'solid']] };

  const HANDHELD = {
    swimring: (f, a, o) => { const ring = 'M188,384 a38,28 0 1 0 76,0 a38,28 0 1 0 -76,0 Z M208,384 a18,12 0 1 1 36,0 a18,12 0 1 1 -36,0 Z';
      return P(ring, f, o, 'fill-rule="evenodd"') + E(226, 384, 28, 20, 'none', a, 'stroke-width="9" stroke-dasharray="14 16"') + E(212, 366, 9, 3.5, '#fff', '', 'opacity=".6"'); },
    purse: (f, a, o) => L('M206,374 Q206,338 222,346 Q234,354 234,374', a, 3) + P('M198,372 L242,372 L246,404 Q220,412 194,404Z', f, o) + P('M198,372 L242,372 L236,388 Q220,394 204,388Z', a, ol(a)) + at(HEART, 220, 390, 8, '#ffd24a'),
    wand: (f, a, o) => L('M208,358 L244,262', a, 4) + at(STAR, 246, 254, 18, f, o, 1.5) + at(SPARK, 270, 236, 6, '#fff6b0') + at(SPARK, 226, 232, 4, '#fff6b0'),
    balloon: (f, a, o) => L('M211,358 Q226,300 238,196', '#9c8fae', 1.4) + at(HEART, 240, 168, 50, f, o, 1.5) + E(228, 158, 5, 9, '#fff', '', 'opacity=".55" transform="rotate(-25 228 158)"'),
    teddy: (f, a, o) => C(212, 336, 7, f, o) + C(232, 336, 7, f, o) + E(222, 384, 17, 20, f, o) + C(222, 350, 15, f, o) + E(222, 356, 6, 4.5, shade(f[0] === '#' ? f : '#b07a52', .4)) + C(217, 347, 1.8, '#3a2a3a') + C(227, 347, 1.8, '#3a2a3a') + bow(222, 366, .45, a, ol(a)),
    bouquet: (f, a, o) => L('M211,350 L200,300 M211,350 L214,296 M211,350 L226,302', '#4caf50', 3) + [[198, 296, f], [214, 288, a], [228, 298, f], [206, 280, a], [222, 280, f]].map(([x, y, c]) => at(FLOWER, x, y, 10, c, ol(c), 1) + C(x, y, 3, '#ffd24a')).join('') + P('M196,326 L226,326 L214,366 L208,366Z', '#fff4dc', '#d8c3a5'),
    icecream: (f, a, o) => C(211, 296, 11, a, ol(a)) + C(211, 312, 13, f, o) + P('M198,318 L224,318 L211,358Z', '#e8b16a', '#b98238') + L('M203,326 L218,340 M219,326 L206,342', '#b98238', 1.2) + C(211, 282, 4, '#ff4d5e'),
    kitten: (f, a, o) => P('M208,350 L210,332 L218,344Z', f, o) + P('M236,350 L234,332 L226,344Z', f, o) + E(222, 386, 16, 18, f, o) + C(222, 354, 15, f, o) + C(216, 352, 1.9, '#3a2a3a') + C(228, 352, 1.9, '#3a2a3a') + at(HEART, 222, 358, 4, '#ff8fc7') + L('M206,358 L196,356 M206,362 L196,364 M238,358 L248,356 M238,362 L248,364', '#7a6a7a', 1) + L('M236,396 Q256,392 252,372', f, 4),
  };
  const HAND_W = { swimring: [0, 3, 22], purse: [0, 7, 25], wand: [17, 0], balloon: [22, 0, 6], teddy: [29, 24], bouquet: [0, 6], icecream: [0, 2], kitten: [24, 30, 25] };
  const HAND_FIX = { wand: [['g:gold', '#ff8fc7', 'solid'], ['#ff8fc7', '#c9a7ff', 'solid']], teddy: [['#b07a52', '#ff8fc7', 'solid'], ['#ffd1e8', '#7cc8ff', 'solid'], ['#f4e3c8', '#ff4d5e', 'solid']], bouquet: [['#ff8fc7', '#ffffff', 'solid'], ['#c9a7ff', '#ffe066', 'solid']], icecream: [['#ff8fc7', '#fff4dc', 'solid'], ['#7de3c4', '#8b5a3c', 'solid']], kitten: [['#ffffff', '#ff8fc7', 'solid'], ['#ff9a3c', '#fff', 'solid'], ['#5b5770', '#fff', 'solid']] };

  const EYEWEAR = {
    goggles: (f, a, o) => L('M110,146 L86,138 M190,146 L214,138', f, 5) + E(127, 148, 17, 13, 'rgba(160,220,255,.5)', f, 'stroke-width="5"') + E(173, 148, 17, 13, 'rgba(160,220,255,.5)', f, 'stroke-width="5"') + L('M144,148 L156,148', f, 4) + E(121, 143, 5, 3, '#fff', '', 'opacity=".8"') + E(167, 143, 5, 3, '#fff', '', 'opacity=".8"'),
    heart: (f, a, o) => at(HEART, 127, 148, 32, f, o, 1.5) + at(HEART, 173, 148, 32, f, o, 1.5) + L('M143,144 Q150,140 157,144', o, 2.5) + E(120, 142, 4, 2.5, '#fff', '', 'opacity=".7"') + E(166, 142, 4, 2.5, '#fff', '', 'opacity=".7"'),
    star: (f, a, o) => at(STAR, 127, 149, 20, f, o, 1.5) + at(STAR, 173, 149, 20, f, o, 1.5) + L('M143,146 Q150,142 157,146', o, 2.5),
    round: (f, a, o) => C(127, 148, 16, 'rgba(255,255,255,.25)', f, 'stroke-width="3.5"') + C(173, 148, 16, 'rgba(255,255,255,.25)', f, 'stroke-width="3.5"') + L('M143,146 Q150,141 157,146', f, 3),
    cateye: (f, a, o) => P('M108,140 Q127,134 144,142 Q142,160 126,160 Q110,158 108,140Z M192,140 Q173,134 156,142 Q158,160 174,160 Q190,158 192,140Z', base('#3a3550'), f, 'stroke-width="3.5" opacity=".9"') + P('M106,142 L100,132 L112,138Z M194,142 L200,132 L188,138Z', f, o) + L('M144,144 L156,144', f, 3),
    mask: (f, a, o) => P('M100,140 Q110,124 128,132 Q150,140 172,132 Q190,124 200,140 Q198,164 176,162 Q160,160 150,152 Q140,160 124,162 Q102,164 100,140Z M116,148 A11,9 0 1 0 138,148 A11,9 0 1 0 116,148Z M162,148 A11,9 0 1 0 184,148 A11,9 0 1 0 162,148Z', f, o, 'fill-rule="evenodd"') + glitter(102, 130, 96, 30, 10, 8),
  };
  const EYE_W = { goggles: [8, 0, 30], heart: [22, 0, 5], star: [17, 6, 2], round: [25, 0, 8], cateye: [0, 22, 6], mask: [6, 14, 17] };
  const EYE_FIX = { heart: [['#ff4d5e', '#fff', 'solid'], ['#ff8fc7', '#fff', 'solid'], ['g:rainbow', '#fff', 'solid']], star: [['g:gold', '#fff', 'solid'], ['#9b6bff', '#fff', 'solid'], ['#7cc8ff', '#fff', 'solid']], round: [['#3a3550', '#fff', 'solid'], ['#ff8fc7', '#fff', 'solid'], ['#ffcf4a', '#fff', 'solid']], cateye: [['#ff8fc7', '#fff', 'solid'], ['#ff4d5e', '#fff', 'solid'], ['#9b6bff', '#fff', 'solid']] };

  const BACK = {
    fairy: (f, a, o) => SYM(E(100, 236, 30, 56, f, a, 'transform="rotate(-38 100 236)" opacity=".8" stroke-width="3"') + E(112, 306, 20, 36, f, a, 'transform="rotate(28 112 306)" opacity=".8" stroke-width="3"') + glitter(70, 200, 50, 70, 8, 2)),
    butterfly: (f, a, o) => SYM(P('M140,250 C110,180 50,170 56,230 C60,270 110,276 140,262Z', f, o) + P('M140,268 C110,280 72,300 82,334 C92,356 128,320 142,282Z', f, o) + C(92, 228, 8, a) + C(98, 312, 6, a)),
    angel: (f, a, o) => SYM(P('M140,240 C110,190 70,180 50,200 C60,206 62,214 56,222 C66,226 66,236 60,244 C72,248 72,258 66,266 C80,268 82,280 78,288 C100,286 124,270 140,260Z', f, o) + L('M70,214 Q96,220 120,236 M70,240 Q98,244 124,250 M80,264 Q104,264 128,260', o, 1.2)),
    cape: (f, a, o) => P('M112,224 L188,224 L226,474 Q150,492 74,474Z', f, o) + band(78, 222, 478, 6, 9, 6, a, ol(a)),
    backpack: (f, a, o) => R(102, 236, 96, 104, 26, f, o) + SYM(L('M118,224 L120,300', a, 6)),
  };
  const BACK_W = { fairy: [20, 4, 14], butterfly: [6, 30, 1], angel: [24, 17], cape: [22, 6, 27], backpack: [0, 1, 3] };
  const BACK_FIX = { fairy: [['#ffd6f2', '#ff8fc7', 'solid'], ['#c8f5ff', '#7cc8ff', 'solid'], ['#e8dcff', '#9b6bff', 'solid']], angel: [['#ffffff', '#ffffff', 'solid'], ['#fff4dc', '#ffffff', 'solid']] };

  /* ---------------- HAIR ACCESSORIES (salon) ---------------- */
  const arcPts = (n) => quadPts(92, 112, 150, 50, 208, 112, n);
  const HAIRACC = {
    bow: (f, a, o) => `<g transform="rotate(18 192 84)">${bow(192, 84, 1.4, f, o)}</g>`,
    bigbow: (f, a, o) => bow(150, 62, 2.1, f, o),
    tiara: (f, a, o) => P('M104,98 Q150,64 196,98 L192,103 Q150,74 108,103Z', base('g:silver'), '#9aa0b4') + P('M122,86 L130,62 L140,78 L150,48 L160,78 L170,62 L178,86 Q150,74 122,86Z', base('g:silver'), '#9aa0b4') + C(150, 66, 5, f, o) + C(130, 74, 3.4, a, ol(a)) + C(170, 74, 3.4, a, ol(a)),
    flowercrown: (f, a, o) => arcPts(9).map(([x, y], i) => E(x, y + 4, 7, 4, '#6cc070', '', `transform="rotate(${i * 20 - 80} ${x} ${y})"`)).join('') + arcPts(7).map(([x, y], i) => at(FLOWER, x.toFixed(1), y.toFixed(1), 10, i % 2 ? a : f, '#c46a9a', 1) + C(x.toFixed(1), y.toFixed(1), 3, '#ffd24a')).join(''),
    headband: (f, a, o) => L('M90,118 Q150,44 210,118', o, 12) + L('M90,118 Q150,44 210,118', f, 8) + bow(188, 86, .7, a, ol(a)),
    starclips: (f, a, o) => at(STAR, 190, 92, 10, f, o, 1.2) + at(STAR, 202, 110, 8, a, ol(a), 1.2) + at(STAR, 176, 82, 7, f, o, 1.2),
    heartclips: (f, a, o) => at(HEART, 110, 92, 18, f, o, 1.2) + at(HEART, 98, 110, 14, a, ol(a), 1.2),
    catears: (f, a, o) => L('M92,116 Q150,52 208,116', '#3a3550', 4) + SYM(P('M100,96 L102,50 L132,78Z', f, o) + P('M107,84 L108,62 L124,76Z', a)),
    bunnyears: (f, a, o) => L('M92,116 Q150,52 208,116', f, 5) + SYM(E(124, 42, 12, 36, f, o, 'transform="rotate(-14 124 42)"') + E(124, 44, 6, 26, a, '', 'transform="rotate(-14 124 44)"')),
    butterflies: (f, a, o) => [[188, 86, 1], [202, 104, .8], [112, 90, .7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M0,0 C-10,-16 -22,-6 -14,4 C-20,12 -8,16 0,4 C8,16 20,12 14,4 C22,-6 10,-16 0,0Z', f, o) + L('M0,-6 L0,8', '#5a3d6e', 2)}</g>`).join(''),
    pearlband: (f, a, o) => arcPts(15).map(([x, y]) => C(x.toFixed(1), y.toFixed(1), 4, f, o)).join(''),
    hibiscus: (f, a, o) => at(FLOWER, 196, 102, 22, f, o, 1.5) + C(196, 102, 6, a, ol(a)) + L('M196,102 L204,90', '#ffd24a', 2),
    scrunchie: (f, a, o) => SYM(E(104, 116, 12, 9, f, o) + L('M96,114 L112,118', o, 1)),
  };
  const HAIRACC_W = { bow: [0, 22, 6, 2], bigbow: [5, 1, 25], tiara: [0, 4, 8], flowercrown: [0, 2], headband: [0, 8, 13], starclips: [17, 6], heartclips: [22, 0], catears: [25, 0, 24], bunnyears: [24, 0], butterflies: [6, 2, 0], pearlband: [24, 0], hibiscus: [22, 30], scrunchie: [0, 6, 7] };
  const HAIRACC_FIX = { flowercrown: [['#ff8fc7', '#ffffff', 'solid'], ['#c9a7ff', '#ffe066', 'solid'], ['#ff9a3c', '#ffe066', 'solid']], tiara: [['#ff8fc7', '#7cc8ff', 'solid'], ['#7cc8ff', '#ff8fc7', 'solid'], ['#c9a7ff', '#7de3c4', 'solid']], catears: [['#3a3550', '#ff8fc7', 'solid'], ['#ffffff', '#ff8fc7', 'solid'], ['#ff9a3c', '#ffe0c0', 'solid']], bunnyears: [['#ffffff', '#ffc4e1', 'solid'], ['#ffc4e1', '#ffffff', 'solid']], pearlband: [['#ffffff', '#fff', 'solid'], ['#ffc4e1', '#fff', 'solid']], butterflies: [['#9b6bff', '#fff', 'solid'], ['#7cc8ff', '#fff', 'solid'], ['g:rainbow', '#fff', 'solid']] };


  /* swimwear: worn in the dress slot (it replaces top + bottom) */
  const SUIT = 'M116,240 L120,218 L128,218 Q150,238 172,218 L180,218 L184,240 L183,300 L189,338 Q170,336 150,352 Q130,336 111,338 L117,300 Z';
  const SWIM = {
    classic: (f, a, o) => ['', P(SUIT, f, o) + L('M122,220 L124,206 M178,220 L176,206', a, 4) + bow(150, 236, .55, a, ol(a)) + L('M114,336 Q130,334 150,350 Q170,334 186,336', a, 2.5)],
    halter: (f, a, o) => ['', P(SUIT, f, o) + L('M126,220 L150,198 L174,220', a, 4) + C(150, 198, 4, a, ol(a)) + SYM(at(HEART, 132, 262, 7, a))],
    ruffle: (f, a, o) => ['', P(SUIT, f, o) + L('M122,220 L124,206 M178,220 L176,206', a, 4) + flare(118, 182, 318, 104, 196, 350, 8, 6, a, o) + flare(116, 184, 226, 112, 188, 246, 7, 4, a, o)],
    tankini: (f, a, o) => ['', P('M114,240 L120,218 L128,218 Q150,238 172,218 L180,218 L186,240 L188,302 Q150,310 112,302 Z', f, o) + L('M122,220 L124,206 M178,220 L176,206', a, 4) + flare(112, 188, 296, 108, 192, 314, 8, 4, a, o) +
      P('M112,320 L188,320 L189,338 Q170,336 150,352 Q130,336 111,338 Z', f, o) + at(STAR, 150, 262, 9, a)],
    sporty: (f, a, o) => ['', P('M112,226 Q150,212 188,226 L204,264 L188,272 L184,302 L116,302 L112,272 L96,264 Z', f, o) + L('M150,216 L150,240', a, 3) + L('M104,250 L192,250', a, 3, 'opacity=".0"') + L('M100,258 L112,252 M200,258 L188,252', a, 3) +
      P('M112,300 L188,300 L194,364 L158,366 L150,344 L142,366 L106,364 Z', a, ol(a)) + L('M112,306 L106,360 M188,306 L194,360', f, 4)],
    swimdress: (f, a, o) => ['', P(SUIT, f, o) + P('M118,298 L182,298 L202,372 Q150,384 98,372 Z', f, o) + L('M104,362 Q150,374 196,362', a, 3) + L('M122,220 L124,206 M178,220 L176,206', a, 4) + at(FLOWER, 168, 246, 8, a, ol(a), 1) + C(168, 246, 2.6, '#ffd24a')],
  };
  const SWIM_W = { classic: [0, 22, 2, 3], halter: [13, 5, 31], ruffle: [1, 14, 4], tankini: [12, 11, 28], sporty: [8, 30, 16], swimdress: [9, 21, 0] };

  /* ---------------- build registry ---------------- */
  const ITEMS = TT.ITEMS = {};
  const CATALOG = TT.CATALOG = {};
  const SHAPES = TT.SHAPES = {};
  function addCat(cat, slot, shapes, ways, fix = {}) {
    SHAPES[cat] = shapes; CATALOG[cat] = [];
    for (const shape in shapes) {
      const list = fix[shape] || (ways[shape] || [0, 1, 2]).map(i => W[i]);
      list.forEach((w, i) => {
        const id = `${cat}_${shape}_${i}`;
        ITEMS[id] = { id, cat, slot, shape, c1: w[0], c2: w[1], pat: w[2] };
        CATALOG[cat].push(id);
      });
    }
  }
  addCat('top', 'top', TOP, TOP_W);
  addCat('bottom', 'bottom', BOT, BOT_W, BOT_FIX);
  addCat('dress', 'dress', DRESS, DRESS_W);
  addCat('swim', 'dress', SWIM, SWIM_W);
  addCat('jacket', 'jacket', JACK, JACK_W, JACK_FIX);
  addCat('shoes', 'shoes', SHOE, SHOE_W, SHOE_FIX);
  addCat('socks', 'socks', SOCK, SOCK_W);
  addCat('hat', 'hat', HAT, HAT_W, HAT_FIX);
  addCat('neck', 'neck', NECK, NECK_W, NECK_FIX);
  addCat('hand', 'hand', HANDHELD, HAND_W, HAND_FIX);
  addCat('eyewear', 'eyewear', EYEWEAR, EYE_W, EYE_FIX);
  addCat('back', 'back', BACK, BACK_W, BACK_FIX);
  addCat('hairacc', 'hairacc', HAIRACC, HAIRACC_W, HAIRACC_FIX);

  // mix the catalogue so neighbouring items look different (shape interleave)
  for (const cat in CATALOG) {
    const byShape = {};
    CATALOG[cat].forEach(id => { const s = ITEMS[id].shape; (byShape[s] = byShape[s] || []).push(id); });
    const groups = Object.values(byShape); const out = [];
    for (let i = 0; out.length < CATALOG[cat].length; i++) groups.forEach(g => { if (g[i]) out.push(g[i]); });
    CATALOG[cat] = out;
  }

  // returns [under, over] markup for an item
  TT.drawItem = function (it) {
    if (!it) return ['', ''];
    const f = paint(it.c1, it.c2, it.pat), a = base(it.c2), o = ol(it.c1);
    const r = SHAPES[it.cat][it.shape](f, a, o, it);
    return Array.isArray(r) ? r : [r, ''];
  };
  TT.drawItemFlat = it => TT.drawItem(it).join('');

})(window.TT);
