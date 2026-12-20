/* Twirl Town - "Play with Me": the talking friend. Tap her, feed her, bath her, play, dance, sleep,
   and talk to her: she repeats what you say in a funny voice. */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx, { P, C, E, R, L, at } = TT.H, { shade, HEART, STAR, SPARK } = TT;
  const o = (d, f, x = '') => P(d, f, shade(f, -0.32), x);
  const oc = (cx, cy, r, f) => C(cx, cy, r, f, shade(f, -0.32));
  const oe = (cx, cy, rx, ry, f) => E(cx, cy, rx, ry, f, shade(f, -0.32));
  const shine = (x, y, rx, ry) => E(x, y, rx, ry, '#ffffff', '', 'opacity=".55"');

  /* ================= food ================= */
  // [id, name, reaction, draw]
  const FOOD = [
    ['apple', 'Apple', 'yum', () => o('M50,32 C30,18 12,38 18,60 C24,84 40,92 50,85 C60,92 76,84 82,60 C88,38 70,18 50,32Z', '#ff4d5e') + L('M50,32 Q51,20 56,13', '#7a4b2a', 4) + o('M55,24 Q68,10 78,19 Q66,31 55,24Z', '#5fcf6f') + shine(33, 48, 5, 10)],
    ['banana', 'Banana', 'yum', () => o('M22,26 Q20,70 62,80 Q82,84 90,72 Q62,72 46,56 Q34,42 34,24Z', '#ffd84a') + L('M30,34 Q34,60 60,72', '#e6b52a', 2.4) + oc(28, 24, 4, '#8a5a2a') + oc(90, 72, 3, '#8a5a2a')],
    ['strawberry', 'Strawberry', 'love', () => o('M50,90 C24,74 16,46 30,34 C40,26 60,26 70,34 C84,46 76,74 50,90Z', '#ff3f6a') + [[38, 46], [54, 44], [64, 54], [44, 60], [58, 66], [36, 64], [50, 76]].map(([x, y]) => E(x, y, 1.8, 2.8, '#ffe27a')).join('') + o('M28,35 L38,24 L45,32 L50,18 L56,32 L63,24 L72,35 Q50,44 28,35Z', '#4fc36a')],
    ['watermelon', 'Watermelon', 'yum', () => o('M10,38 A40,40 0 0 0 90,38 Z', '#4fbf5f') + P('M16,39 A34,34 0 0 0 84,39 Z', '#ff5f7e') + L('M16,39 H84', '#e04a68', 2) + [[34, 50], [50, 58], [66, 50], [42, 64], [58, 64]].map(([x, y]) => E(x, y, 2, 3.4, '#3a2a2a')).join('')],
    ['grapes', 'Grapes', 'yum', () => [[38, 38], [52, 36], [66, 40], [44, 52], [58, 52], [50, 66], [36, 54], [64, 56], [50, 80]].map(([x, y]) => oc(x, y, 9, '#9b6bff') + shine(x - 3, y - 3, 2, 3)).join('') + L('M52,28 Q54,18 60,14', '#7a4b2a', 3.5) + o('M56,22 Q70,12 78,22 Q68,30 56,22Z', '#5fcf6f')],
    ['orange', 'Orange', 'yum', () => oc(50, 56, 30, '#ffa53a') + [[38, 48], [56, 42], [62, 62], [44, 66], [50, 54]].map(([x, y]) => C(x, y, 1.3, '#e0861a')).join('') + o('M50,27 Q60,14 72,20 Q62,32 50,27Z', '#5fcf6f') + shine(38, 44, 5, 8)],
    ['carrot', 'Carrot', 'veg', () => `<g transform="rotate(28 50 50)">` + o('M40,30 L60,30 Q60,40 52,90 Q50,95 48,90 Q40,40 40,30Z', '#ff8a2a') + L('M44,44 l6,0 M47,58 l6,0 M46,72 l5,0', '#d96a10', 2) + L('M50,30 L44,12 M50,30 L52,10 M50,30 L60,14', '#4fc36a', 5) + `</g>`],
    ['broccoli', 'Broccoli', 'veg', () => o('M42,56 L58,56 L60,90 L40,90Z', '#9ee08a') + [[34, 46], [50, 34], [66, 46], [42, 58], [58, 58], [50, 48]].map(([x, y]) => oc(x, y, 14, '#3fae5a')).join('') + C(44, 38, 3, '#7fd88a')],
    ['corn', 'Corn', 'veg', () => o('M50,10 C66,10 70,40 66,74 L34,74 C30,40 34,10 50,10Z', '#ffd84a') + [20, 30, 40, 50, 60].map(y => L(`M38,${y} H62`, '#e0b22a', 1.6)).join('') + L('M44,14 V72 M56,14 V72', '#e0b22a', 1.6) + o('M30,92 C20,70 24,50 34,44 C38,60 44,74 50,92Z', '#5fcf6f') + o('M70,92 C80,70 76,50 66,44 C62,60 56,74 50,92Z', '#4fbf5f')],
    ['pizza', 'Pizza', 'love', () => o('M16,26 L84,26 L50,92Z', '#ffd25a') + R(12, 16, 76, 14, 7, '#e0a050', '#b07830') + [[40, 40], [60, 42], [50, 62]].map(([x, y]) => oc(x, y, 7, '#e8463e')).join('') + C(46, 52, 2, '#4fbf5f') + C(58, 56, 2, '#4fbf5f')],
    ['sandwich', 'Sandwich', 'yum', () => o('M14,70 L50,22 L86,70Z', '#f4d9a0') + o('M14,70 L86,70 L86,78 L14,78Z', '#f0c070') + L('M20,64 Q30,58 40,64 Q50,58 60,64 Q70,58 80,64', '#5fcf6f', 5) + L('M22,58 H78', '#ff6f6f', 4) + o('M14,56 L50,10 L86,56Z', '#fbe7bd')],
    ['pancakes', 'Pancakes', 'love', () => [70, 60, 50, 40].map(y => oe(50, y, 34, 9, '#f0b860')).join('') + o('M26,38 Q50,28 74,38 Q76,48 70,46 Q66,56 62,46 Q50,50 40,46 Q34,54 30,44 Q24,46 26,38Z', '#b8641e') + R(42, 26, 16, 8, 3, '#fff2a8', '#e6c860')],
    ['spaghetti', 'Spaghetti', 'yum', () => o('M12,52 H88 Q86,86 50,88 Q14,86 12,52Z', '#7cc8ff') + L('M20,52 Q30,30 40,48 Q48,26 58,46 Q66,28 76,48 M26,50 Q36,40 46,50 Q56,36 66,50', '#ffd77a', 5) + oc(50, 40, 8, '#b04a2a') + oc(64, 44, 6, '#b04a2a') + L('M14,52 H86', '#4a96f0', 3)],
    ['sushi', 'Sushi', 'yum', () => oc(50, 54, 32, '#2f3a2f') + C(50, 54, 25, '#ffffff') + oc(50, 54, 12, '#ff8a6a') + C(46, 50, 3, '#ffb39a') + [[36, 42], [64, 44], [38, 66], [62, 66]].map(([x, y]) => E(x, y, 2.4, 1.6, '#f0f0f0', '#ddd')).join('')],
    ['taco', 'Taco', 'yum', () => L('M18,70 Q22,34 50,30 Q78,34 82,70', '#5fcf6f', 9) + [[32, 46], [50, 40], [66, 48]].map(([x, y]) => oc(x, y, 6, '#ff5f5f')).join('') + o('M12,74 Q14,26 50,24 Q86,26 88,74 Q70,58 50,58 Q30,58 12,74Z', '#ffcf5a') + L('M30,40 l2,4 M50,32 l0,4 M70,40 l-2,4', '#e0a030', 2)],
    ['cupcake', 'Cupcake', 'love', () => o('M24,56 L76,56 L68,90 L32,90Z', '#7cc8ff') + L('M36,58 L40,88 M50,58 V88 M64,58 L60,88', '#4a96f0', 2) + o('M18,58 Q16,44 30,42 Q28,26 46,26 Q50,14 62,22 Q78,22 74,40 Q86,44 82,58Z', '#ff9fd0') + oc(56, 16, 7, '#ff3f6a') + [[34, 44], [48, 36], [62, 46], [70, 34]].map(([x, y], i) => R(x, y, 6, 2.4, 1, ['#ffd84a', '#7de3c4', '#9b6bff', '#fff'][i])).join('')],
    ['donut', 'Donut', 'love', () => oc(50, 54, 34, '#e0a050') + o('M50,24 C70,22 84,36 82,52 C80,60 74,58 72,66 C66,78 56,72 50,76 C40,80 32,72 28,66 C20,64 18,52 20,46 C24,32 34,24 50,24Z', '#ff8fc7') + oc(50, 54, 11, '#ffe9f5') + [[34, 38, 30], [60, 34, -20], [70, 50, 60], [36, 62, -40], [58, 68, 20], [44, 32, 80]].map(([x, y, r], i) => `<rect x="${x}" y="${y}" width="7" height="2.6" rx="1.3" transform="rotate(${r} ${x} ${y})" fill="${['#fff', '#ffd84a', '#7de3c4', '#9b6bff', '#7cc8ff', '#ff4d5e'][i]}"/>`).join('')],
    ['icecream', 'Ice cream', 'cold', () => o('M30,52 L70,52 L50,96Z', '#f0b860') + L('M36,58 L62,78 M64,58 L40,80 M46,52 L58,70', '#c98a3a', 1.6) + oc(40, 44, 15, '#ff9fd0') + oc(60, 44, 15, '#a6f0d8') + oc(50, 28, 15, '#fff2c0') + oc(52, 13, 5, '#ff3f6a')],
    ['cookie', 'Cookie', 'yum', () => o('M50,18 C70,16 86,32 84,54 C86,72 68,88 50,86 C28,88 14,70 16,52 C14,32 30,16 50,18Z', '#e6b06a') + [[38, 36], [60, 32], [68, 56], [42, 60], [54, 72], [30, 54], [52, 48]].map(([x, y]) => E(x, y, 4, 3.4, '#6a3a1a')).join('')],
    ['cake', 'Party cake', 'party', () => o('M16,50 H84 V88 H16Z', '#ff9fd0') + o('M16,50 H84 V60 Q76,68 68,60 Q60,68 50,60 Q40,68 32,60 Q24,68 16,60Z', '#fff') + R(16, 72, 68, 5, 0, '#ff6fb5') + R(47, 28, 6, 22, 2, '#7cc8ff', '#4a96f0') + o('M50,12 Q57,20 50,27 Q43,20 50,12Z', '#ffcf4a') + C(30, 80, 2.5, '#ffd84a') + C(70, 82, 2.5, '#7de3c4')],
    ['lollipop', 'Lollipop', 'yum', () => R(47, 52, 6, 42, 3, '#ffffff', '#ccc') + oc(50, 36, 26, '#ff8fc7') + L('M50,36 m0,-4 a4,4 0 1 1 -4,4 a8,8 0 1 1 8,8 a12,12 0 1 1 -12,-12 a16,16 0 1 1 16,16 a20,20 0 1 1 -20,-20', '#ffffff', 3.4)],
    ['popcorn', 'Popcorn', 'yum', () => [[30, 30], [44, 22], [58, 24], [70, 32], [38, 40], [52, 36], [64, 42]].map(([x, y]) => oc(x, y, 10, '#fff8dc')).join('') + o('M20,42 H80 L72,94 H28Z', '#ffffff') + P('M30,42 H40 L39,94 H32Z M50,42 H60 L58,94 H48Z M70,42 H78 L72,94 H67Z', '#ff4d5e')],
    ['milk', 'Milk', 'drink', () => o('M28,30 L50,14 L72,30 V90 H28Z', '#ffffff') + o('M28,30 L72,30 L72,40 L28,40Z', '#7cc8ff') + o('M40,50 H60 V72 H40Z', '#a6d8ff') + C(50, 61, 4, '#ffffff')],
    ['juice', 'Orange juice', 'drink', () => L('M58,6 L52,40', '#ff6fb5', 4) + o('M26,24 H74 L68,92 H32Z', '#eaf6ff') + P('M29,40 H71 L68,90 H32Z', '#ffa53a') + oc(70, 24, 11, '#ffb84a') + shine(36, 56, 2.4, 10)],
    ['milkshake', 'Milkshake', 'love', () => L('M58,4 L54,30', '#7cc8ff', 5) + o('M28,36 H72 L64,94 H36Z', '#ff9fd0') + o('M24,36 Q26,22 40,24 Q46,14 58,20 Q74,18 76,36Z', '#ffffff') + oc(48, 14, 6, '#ff3f6a') + L('M33,50 H67', '#ff6fb5', 2)],
    ['lemon', 'Lemon', 'sour', () => o('M14,52 Q16,26 50,24 Q84,26 86,52 Q84,80 50,82 Q16,80 14,52Z', '#fff04a') + oc(10, 52, 4, '#f0d020') + oc(90, 52, 4, '#f0d020') + shine(36, 40, 8, 4)],
    ['chilli', 'Chilli', 'spicy', () => o('M30,26 C22,50 36,84 74,92 C80,90 80,84 74,82 C52,72 44,50 46,30Z', '#ff3b3b') + o('M28,28 Q36,16 48,26 Q46,36 38,34 Q30,36 28,28Z', '#4fbf5f') + L('M40,22 Q42,10 50,8', '#4fbf5f', 4) + shine(38, 50, 2.6, 9)],
  ];
  const FOODS = Object.fromEntries(FOOD.map(f => [f[0], f]));

  /* ================= care ================= */
  const CARE = [
    ['brush', 'Toothbrush', () => `<g transform="rotate(-35 50 50)">` + R(44, 30, 12, 64, 6, '#7cc8ff', '#4a96f0') + R(42, 8, 16, 26, 4, '#ffffff', '#cccccc') + [12, 18, 24, 30].map(y => L(`M44,${y} H56`, '#7de3c4', 2.4)).join('') + `</g>`],
    ['soap', 'Soap', () => o('M16,46 Q16,34 30,34 H70 Q84,34 84,46 V66 Q84,78 70,78 H30 Q16,78 16,66Z', '#ff9fd0') + E(50, 54, 22, 9, '#ffffff', '', 'opacity=".45"') + [[28, 24, 8], [44, 18, 6], [66, 22, 9], [80, 30, 5]].map(([x, y, r]) => C(x, y, r, '#eaf6ff', '#9cd0ff', 'opacity=".9"')).join('')],
    ['shower', 'Shower', () => L('M22,12 Q22,4 32,4 H58', '#b0b8c8', 6) + o('M48,8 H74 L84,32 H38Z', '#c8d0de') + [[44, 44], [56, 50], [68, 44], [80, 52], [50, 64], [62, 72], [74, 64], [44, 80], [68, 88]].map(([x, y]) => P(`M${x},${y - 6} Q${x + 4},${y} ${x},${y + 3} Q${x - 4},${y} ${x},${y - 6}Z`, '#7cc8ff')).join('')],
    ['hairbrush', 'Hairbrush', () => `<g transform="rotate(30 50 50)">` + R(43, 50, 14, 44, 7, '#c9a7ff', '#9b6bff') + o('M30,10 H70 Q76,10 76,18 V48 Q76,56 68,56 H32 Q24,56 24,48 V18 Q24,10 30,10Z', '#c9a7ff') + R(30, 16, 40, 34, 6, '#ffe9f5') + [22, 30, 38, 44].map(y => [36, 44, 52, 60].map(x => C(x, y, 1.6, '#9b6bff')).join('')).join('') + `</g>`],
    ['towel', 'Towel', () => o('M14,24 H86 V82 Q70,88 50,82 Q30,88 14,82Z', '#7de3c4') + R(14, 64, 72, 8, 0, '#ffffff') + L('M14,30 H86', '#5cc8a8', 2)],
    ['perfume', 'Perfume', () => o('M24,44 Q24,34 34,34 H66 Q76,34 76,44 V82 Q76,92 66,92 H34 Q24,92 24,82Z', '#ffb3d9') + o('M40,20 H60 V34 H40Z', '#ffd84a') + oc(50, 14, 7, '#ff6fb5') + at(HEART, 50, 62, 12, '#ffffff') + shine(32, 56, 2.6, 10)],
    ['plaster', 'Plaster', () => `<g transform="rotate(-30 50 50)">` + o('M10,38 Q10,30 18,30 H82 Q90,30 90,38 V62 Q90,70 82,70 H18 Q10,70 10,62Z', '#ffcfa6') + R(36, 34, 28, 32, 4, '#fff1e2', '#e6b890') + [[42, 42], [50, 42], [58, 42], [42, 50], [50, 50], [58, 50], [42, 58], [50, 58], [58, 58]].map(([x, y]) => C(x, y, 1.2, '#e6b890')).join('') + at(HEART, 22, 50, 6, '#ff6fb5') + at(HEART, 78, 50, 6, '#ff6fb5') + `</g>`],
  ];
  const CARES = Object.fromEntries(CARE.map(c => [c[0], c]));

  /* ================= toys ================= */
  const TOY = [
    ['ball', 'Beach ball', () => oc(50, 50, 36, '#ffffff') + P('M50,14 Q30,50 50,86 Q36,86 22,70 Q14,50 22,30 Q36,14 50,14Z', '#ff4d5e') + P('M50,14 Q70,50 50,86 Q64,86 78,70 Q86,50 78,30 Q64,14 50,14Z', '#4a96f0') + P('M50,14 Q42,50 50,86 Q58,50 50,14Z', '#ffd84a') + C(50, 50, 36, 'none', '#c0c0d0') + C(50, 50, 5, '#fff', '#ccc')],
    ['balloon', 'Balloon', () => L('M50,74 Q44,84 52,92 Q58,98 50,100', '#9a8aa8', 2) + o('M50,6 C74,6 82,28 76,46 C70,62 58,72 50,74 C42,72 30,62 24,46 C18,28 26,6 50,6Z', '#ff6fb5') + o('M46,74 H54 L56,80 H44Z', '#ff6fb5') + shine(38, 26, 5, 10)],
    ['bubbles', 'Bubbles', () => L('M28,92 L46,52', '#9b6bff', 5) + C(52, 40, 14, 'none', '#9b6bff', 'stroke-width="5"') + [[74, 22, 10], [82, 46, 6], [66, 8, 5], [30, 22, 7]].map(([x, y, r]) => C(x, y, r, '#eaf6ff', '#9cd0ff', 'opacity=".85"') + C(x - r * .35, y - r * .35, r * .25, '#fff')).join('')],
    ['teddy', 'Teddy', () => oc(28, 22, 11, '#c98a4a') + oc(72, 22, 11, '#c98a4a') + oe(50, 72, 26, 22, '#c98a4a') + oc(50, 38, 24, '#c98a4a') + oe(50, 46, 10, 8, '#f0d0a8') + C(50, 42, 3.4, '#3a2a2a') + C(41, 33, 3, '#3a2a2a') + C(59, 33, 3, '#3a2a2a') + oe(50, 74, 12, 10, '#f0d0a8') + at(HEART, 50, 74, 6, '#ff6fb5') + o('M38,56 L50,62 L62,56 L58,66 L50,62 L42,66Z', '#ff6fb5')],
    ['wand', 'Magic wand', () => R(46, 40, 8, 56, 4, '#ffe6f2', '#e0a0c8', 'transform="rotate(-24 50 68)"') + at(STAR, 62, 28, 22, '#ffd84a', '#e0b020', 2) + at(SPARK, 26, 22, 8, '#ff9fd0') + at(SPARK, 86, 54, 6, '#9b6bff') + at(SPARK, 84, 10, 5, '#7cc8ff')],
    ['drum', 'Drum', () => o('M16,40 V74 Q50,90 84,74 V40Z', '#ff4d5e') + oe(50, 40, 34, 12, '#fff6e0') + L('M18,46 L34,78 L50,48 L66,80 L82,46', '#ffd84a', 3) + L('M70,30 L92,6 M30,30 L10,8', '#c98a4a', 4) + C(92, 6, 4, '#ffd84a') + C(10, 8, 4, '#ffd84a')],
    ['mic', 'Microphone', () => R(42, 46, 16, 44, 7, '#5a5a6e', '#3a3a4a') + oc(50, 32, 20, '#c8d0de') + L('M36,26 H64 M34,34 H66 M38,42 H62', '#9aa4b8', 1.8) + R(40, 50, 20, 6, 3, '#ff6fb5')],
  ];
  const TOYS = Object.fromEntries(TOY.map(t => [t[0], t]));

  TT.BUDDY_ART = { FOOD, CARE, TOY };
  const art = (list, id) => list[id][list === FOODS ? 3 : 2]();

  /* ================= words ================= */
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const SAY = {
    yum: ['Yummy!', 'Mmm, delicious!', 'Nom nom nom!', 'So tasty!', 'Yum yum in my tum!'],
    love: ['I LOVE this!', 'Best snack ever!', 'Mmm! More please!', 'Ooh, my favourite!'],
    veg: ['Crunchy! Veggies make me strong!', 'Healthy and yummy!', 'Munch munch! Good for me!'],
    sour: ['Ooh! Sour! My face is all scrunchy!', 'Eek! So sour!'],
    spicy: ['Hot hot hot! Water please!', 'Whoa! Spicy! My mouth is on fire!'],
    cold: ['Brrr! Brain freeze! Hee hee!', 'So cold and yummy!'],
    party: ['Party cake! Happy happy day to me!', 'Cake! Let\'s have a party!'],
    drink: ['Gulp gulp! Ahh, refreshing!', 'Slurp! That hit the spot!'],
    full: ['Burp! Oops, excuse me! I\'m so full!', 'I\'m too full! Maybe later!'],
    pat: ['Aww, that\'s nice!', 'I love head pats!', 'Hee hee, thank you!'],
    boop: ['Boop! Hee hee!', 'You booped my nose!', 'Beep boop!'],
    face: ['Hi there!', 'Hee hee!', 'That tickles!', 'Hello friend!', 'You\'re funny!'],
    tickle: ['Ha ha ha! Stop! That tickles!', 'Hee hee hee! No tickling!', 'Ha ha! My tummy!'],
    hand: ['High five!', 'Yay! Up high!', 'Woo hoo!'],
    feet: ['Boing!', 'Jumpy jump!', 'Whee!'],
    dizzy: ['Whoa! Everything is spinning!', 'I\'m dizzy! Wheee!'],
    idle: ['La la la...', 'What shall we do next?', 'I like your style!', 'Let\'s have fun!', 'Do you want to play a game?', 'You\'re my best friend!', 'Hmm hmm hmm...'],
    hungry: ['My tummy is rumbling!', 'I\'m a bit hungry. Snack please?'],
    sleepy: ['Yaaawn... I\'m getting sleepy.', 'I could use a nap...'],
    dirty: ['I think I need a bath!', 'Bubble bath time?'],
    bored: ['Let\'s play something!', 'Can we dance?'],
    wake: ['Good morning! I feel great!', 'What a lovely sleep!', 'I\'m awake! Let\'s play!'],
    sleeping: ['Shh... zzz...'],
  };
  const NAMES = ['Bella', 'Lily', 'Mia', 'Zoe', 'Ruby', 'Luna', 'Coco', 'Daisy', 'Rosie', 'Ivy', 'Stella', 'Poppy', 'Willow', 'Ellie', 'Hazel', 'Nova'];
  const BGS = [['#ffe1f0', '#ffc7e3', '#f4b0d4'], ['#e3ecff', '#c9d8ff', '#a8bdf0'], ['#e6fff4', '#bff3dc', '#93dcbc'], ['#fff4d8', '#ffe3a8', '#f5c770'], ['#f0e6ff', '#dccaff', '#b99af0'], ['#ffe8de', '#ffcdb8', '#f4a88c']];

  /* ================= the scene ================= */
  const A = TT.App, S = A.S;
  const sec = A.shell('buddy', 'Play with Me', '');
  const stage = sec.querySelector('.stage');
  stage.dataset.drop = 'char';
  sec.querySelector('.hint').innerHTML = '👆 Swipe to look &middot; drag a treat or toy onto me!';
  stage.innerHTML = `
    <div class="b-room"><div class="b-window"></div><div class="b-floor"></div></div>
    <svg class="char-svg b-char" viewBox="-10 -30 320 620" preserveAspectRatio="xMidYMid meet"></svg>
    <div class="b-fx"></div>
    <div class="b-night"><i></i><i></i><i></i><i></i><i></i><i></i><b>🌙</b></div>
    <div class="b-disco"></div>
    <div class="b-bubble"><span></span></div>
    <button class="b-name">💖 <span></span> ✏️</button>
    <div class="b-needs">
      <button data-need="food" aria-label="Hungry"><i>🍓</i></button>
      <button data-need="clean" aria-label="Clean"><i>🛁</i></button>
      <button data-need="energy" aria-label="Energy"><i>⚡</i></button>
      <button data-need="fun" aria-label="Fun"><i>🎈</i></button>
    </div>
    <div class="b-acts">
      <button data-act="talk" aria-label="Talk to me">🎤<small>Talk</small></button>
      <button data-act="dance" aria-label="Dance">💃<small>Dance</small></button>
      <button data-act="sleep" aria-label="Sleep">😴<small>Sleep</small></button>
      <button data-act="photo" aria-label="Take a photo">📸<small>Photo</small></button>
    </div>
    <div class="b-voices"></div>
    <div class="b-namebox"><div class="nb-box"><h3>What's my name?</h3><div class="nb-grid"></div><div class="nb-own"><input maxlength="14" placeholder="Or type a name" aria-label="Type a name"><button>OK</button></div></div></div>
    <div class="b-flash"></div>`;
  const svg = stage.querySelector('.b-char');
  const bubble = stage.querySelector('.b-bubble'), bubbleTxt = bubble.querySelector('span');
  const fx = stage.querySelector('.b-fx');
  const B = () => S().buddy;

  let expr = null, token = 0, busyUntil = 0, idleT = 0, lastTouch = Date.now(), pokes = [];
  let sleeping = false, dancing = false, talking = false;

  function draw() {
    svg.innerHTML = `<g class="bwrap"><g class="bmove">${TT.renderCharacter(S(), { expr })}</g></g>`;
    lookAt(look.x, look.y);
  }
  function setExpr(e) { if (e === expr) return; expr = e; draw(); }
  function anim(cls, ms = 900) {
    const g = svg.querySelector('.bmove'); if (!g) return;
    g.setAttribute('class', 'bmove'); void g.getBoundingClientRect(); g.classList.add(cls);
    clearTimeout(anim.t); anim.t = setTimeout(() => g.classList.remove(cls), ms);
  }
  // say something: bubble + voice + face
  function say(text, e = null, hold = 0) {
    const my = ++token;
    bubbleTxt.textContent = text.replace('{name}', B().name);
    bubble.classList.remove('show'); void bubble.offsetWidth; bubble.classList.add('show');
    if (e !== undefined) setExpr(e);
    busyUntil = Date.now() + 1500 + hold;
    TT.Voice.speak(bubbleTxt.textContent, () => {
      setTimeout(() => { if (my !== token) return; bubble.classList.remove('show'); if (!sleeping && !talking) setExpr(null); }, 500 + hold);
    });
  }
  TT.buddySay = say;

  /* ---------- eyes follow your finger ---------- */
  const look = { x: 150, y: 400 };
  function toChar(cx, cy) { const p = svg.createSVGPoint(); p.x = cx; p.y = cy; const m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 150, y: 300 }; }
  function fromChar(x, y) { const p = svg.createSVGPoint(); p.x = x; p.y = y; const m = svg.getScreenCTM(); const r = stage.getBoundingClientRect(); const q = m ? p.matrixTransform(m) : { x: r.left + r.width / 2, y: r.top + r.height / 2 }; return { x: q.x - r.left, y: q.y - r.top, cx: q.x, cy: q.y }; }
  function lookAt(x, y) {
    look.x = x; look.y = y;
    const dx = x - 150, dy = y - 148, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120);
    const tx = (dx / d * 3.2 * k).toFixed(2), ty = (dy / d * 2.6 * k).toFixed(2);
    svg.querySelectorAll('.pupil').forEach(p => p.setAttribute('transform', `translate(${tx} ${ty})`));
  }
  stage.addEventListener('pointermove', e => { const p = toChar(e.clientX, e.clientY); lookAt(p.x, p.y); });

  /* ---------- particles ---------- */
  function particle(txt, x, y, cls = 'up', ms = 1600) {
    const s = document.createElement('span'); s.className = 'bp ' + cls; s.textContent = txt;
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
    fx.appendChild(s); setTimeout(() => s.remove(), ms);
  }
  function burst(txt, x, y, n = 6, cls = 'up') { for (let i = 0; i < n; i++) setTimeout(() => particle(Array.isArray(txt) ? pick(txt) : txt, x + Math.random() * 60 - 30, y + Math.random() * 30 - 15, cls), i * 90); }
  function sprite(markup, x, y, size = 90, cls = '') {
    const d = document.createElement('div'); d.className = 'bsprite ' + cls;
    d.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px`;
    d.innerHTML = `<svg viewBox="0 0 100 100">${markup}</svg>`;
    fx.appendChild(d); return d;
  }
  function clearFx() { fx.innerHTML = ''; }

  /* ---------- needs ---------- */
  function decay() {
    const b = B(), now = Date.now(), mins = Math.max(0, (now - (b.t || now)) / 60000);
    const rate = { food: 1 / 4, clean: 1 / 6, energy: 1 / 7, fun: 1 / 4 };
    for (const k in rate) b.needs[k] = Math.max(15, Math.min(100, b.needs[k] - mins * rate[k]));
    b.t = now;
  }
  function bump(k, n) { const b = B(); b.needs[k] = Math.max(15, Math.min(100, b.needs[k] + n)); showNeeds(); A.save(); }
  function showNeeds() {
    stage.querySelectorAll('[data-need]').forEach(el => {
      const v = B().needs[el.dataset.need];
      el.style.setProperty('--v', v.toFixed(0));
      el.classList.toggle('low', v < 35);
    });
  }
  TT.buddyBump = (k, n) => { bump(k, n); };
  stage.querySelector('.b-needs').addEventListener('click', e => {
    const b = e.target.closest('[data-need]'); if (!b) return;
    Sfx.init(); Sfx.tap(); wake();
    const k = b.dataset.need, v = B().needs[k];
    const msg = {
      food: v < 35 ? 'I\'m hungry! Can I have a snack?' : v < 75 ? 'A little snack would be nice!' : 'My tummy is full and happy!',
      clean: v < 35 ? 'I need a bath! Bubbles please!' : v < 75 ? 'I\'m quite clean!' : 'Squeaky clean!',
      energy: v < 35 ? 'I\'m so sleepy... Can I nap?' : v < 75 ? 'I have lots of energy!' : 'I\'m full of beans!',
      fun: v < 35 ? 'I\'m bored! Let\'s play!' : v < 75 ? 'I\'m having fun!' : 'This is the best day ever!',
    }[k];
    say(msg, v < 35 ? 'surprised' : 'happy');
    if (k === 'food') drawer.show(0); if (k === 'clean') drawer.show(1); if (k === 'fun') drawer.show(2);
  });

  /* ---------- touching her ---------- */
  let stroke = null;
  svg.addEventListener('pointerdown', e => {
    Sfx.init(); lastTouch = Date.now();
    if (sleeping) { wake(); return; }
    stroke = { x: e.clientX, y: e.clientY, dist: 0, p: toChar(e.clientX, e.clientY) };
  });
  svg.addEventListener('pointermove', e => {
    if (!stroke) return;
    stroke.dist += Math.hypot(e.clientX - stroke.x, e.clientY - stroke.y); stroke.x = e.clientX; stroke.y = e.clientY;
    if (stroke.p.y < 120 && stroke.dist > 140 && !stroke.petted) { stroke.petted = true; petted(); }
  });
  svg.addEventListener('pointerup', e => {
    if (!stroke) return; const st = stroke; stroke = null;
    if (st.petted || st.dist > 30) return;
    touched(st.p.x, st.p.y, e.clientX, e.clientY);
  });
  function petted() {
    Sfx.sparkle(); say(pick(SAY.pat), 'happy'); anim('wiggle');
    const h = fromChar(150, 40); burst(['💖', '💕', '✨'], h.x, h.y, 6); bump('fun', 4);
  }
  function touched(x, y, cx, cy) {
    if (dancing) { nextMove(); TT.sparkle(cx, cy, 8); return; }
    const now = Date.now(); pokes = pokes.filter(t => now - t < 2500); pokes.push(now);
    const r = stage.getBoundingClientRect(), sx = cx - r.left, sy = cy - r.top;
    if (pokes.length >= 6) { pokes = []; Sfx.whoosh(); say(pick(SAY.dizzy), 'surprised'); anim('dizzy', 1400); burst(['💫', '⭐'], sx, sy - 60, 5); return; }
    if (y < 92) return petted();
    if (Math.abs(x - 150) < 13 && y > 152 && y < 176) { Sfx.pop(); say(pick(SAY.boop), 'wink'); anim('squish', 500); particle('👉', sx, sy, 'pop', 700); return; }
    if (y < 215) { Sfx.pop(); say(pick(SAY.face), pick(['happy', 'wink', 'giggle'])); anim('hop', 600); return; }
    if (y > 236 && y < 336 && x > 106 && x < 194) { tickle(); burst(['😂', '✨'], sx, sy, 4); return; }
    if (y >= 320 && y < 385 && (x < 112 || x > 188)) { Sfx.tone(900, .06, 'square', .06); Sfx.tone(1200, .08, 'square', .05, .06); say(pick(SAY.hand), 'happy'); anim('jump', 700); burst(['✋', '⭐', '✨'], sx, sy, 5); bump('fun', 3); return; }
    if (y > 420) { Sfx.tone(300, .25, 'sine', .12, 0, 2.6); say(pick(SAY.feet), 'surprised'); anim('jump', 700); return; }
    Sfx.pop(); say(pick(SAY.face), 'happy'); anim('hop', 600);
  }
  function tickle() {
    for (let i = 0; i < 6; i++) Sfx.tone(700 + Math.random() * 500, .08, 'triangle', .05, i * .1, 1.3);
    say(pick(SAY.tickle), 'giggle'); anim('giggle', 1200); bump('fun', 5);
  }

  /* ---------- feeding, care and toys ---------- */
  function mouthPt() { return fromChar(150, 186); }
  function eat(id) {
    const f = FOODS[id]; if (!f) return false;
    if (sleeping) { say(SAY.sleeping[0], 'sleep'); return false; }
    stopDance();
    if (B().needs.food >= 99) { Sfx.tone(110, .35, 'sawtooth', .07, 0, .7); say(pick(SAY.full), 'surprised'); anim('wiggle'); return; }
    const my = ++token; setExpr('surprised');
    const m = mouthPt(), sz = 74;
    const sp = sprite(f[3](), m.x - sz / 2, m.y - sz * .12, sz, 'food');
    const bites = [0, 1, 2];
    bites.forEach(i => setTimeout(() => {
      if (my !== token) return;
      Sfx.tone(180 + i * 40, .07, 'square', .06); Sfx.tone(140, .06, 'triangle', .05, .05);
      sp.style.clipPath = `circle(${48 - i * 16}% at 50% ${50 + i * 10}%)`; sp.style.transform = `translateY(${-4 - i * 4}px) scale(${1 - i * .2})`;
      setExpr(i % 2 ? 'surprised' : null); TT.Voice.setMouth(i % 2 ? 1 : .2);
      burst(['·', '•'], m.x, m.y + 20, 2, 'crumb');
    }, 350 + i * 360));
    setTimeout(() => {
      if (my !== token) return;
      sp.remove(); TT.Voice.setMouth(0);
      const kind = f[2];
      const face = { yum: 'happy', love: 'love', veg: 'happy', sour: 'yuck', spicy: 'spicy', cold: 'giggle', party: 'love', drink: 'happy' }[kind];
      say(pick(SAY[kind]), face, kind === 'party' ? 1800 : 0);
      if (kind === 'sour') anim('shake', 900);
      if (kind === 'spicy') { anim('jump', 700); burst(['🔥', '💨'], m.x, m.y - 10, 6); }
      if (kind === 'cold') { anim('shiver', 1000); burst(['❄️'], m.x, m.y - 30, 4); }
      if (kind === 'love') burst(['💖', '💕'], m.x, m.y - 40, 5);
      if (kind === 'party') { tune([0, 2, 4, 5, 4, 2, 4, 7], .16); burst(['🎉', '🎈', '✨'], m.x, m.y - 40, 8); anim('jump', 700); }
      if (kind === 'yum' || kind === 'drink' || kind === 'veg') burst(['😋', '✨'], m.x, m.y - 30, 3);
      bump('food', kind === 'drink' ? 10 : 18);
    }, 1500);
  }
  function care(id) {
    if (sleeping) { say(SAY.sleeping[0], 'sleep'); return false; }
    stopDance(); const my = ++token;
    const m = mouthPt(), head = fromChar(150, 70), body = fromChar(150, 300);
    if (id === 'brush') {
      const sp = sprite(CARES.brush[2](), m.x - 30, m.y - 20, 60, 'scrub'); setExpr('happy');
      for (let i = 0; i < 8; i++) setTimeout(() => { if (my === token) { Sfx.tone(2400 + Math.random() * 600, .04, 'triangle', .02); if (i % 2) particle('○', m.x + Math.random() * 30 - 15, m.y, 'foam', 900); } }, i * 160);
      setTimeout(() => { sp.remove(); if (my !== token) return; say('Sparkly clean teeth!', 'happy'); TT.sparkle(m.cx, m.cy, 10); Sfx.sparkle(); }, 1400);
      bump('clean', 10);
    } else if (id === 'soap') {
      setExpr('giggle'); Sfx.whoosh();
      for (let i = 0; i < 26; i++) setTimeout(() => { if (my !== token) return; const p = fromChar(60 + Math.random() * 180, 60 + Math.random() * 460); popBubble(p.x, p.y, 'soap'); }, i * 60);
      setTimeout(() => { if (my === token) say('Bubble bath time! Pop the bubbles!', 'giggle'); }, 500);
      bump('clean', 30);
    } else if (id === 'shower') {
      const sp = sprite(CARES.shower[2](), head.x - 10, head.y - 120, 90, 'showerhead');
      say('La la la! Shower song!', 'happy');
      tune([7, 9, 7, 4, 5, 4, 2, 0], .2);
      const rain = setInterval(() => { if (my !== token) return clearInterval(rain); for (let i = 0; i < 3; i++) particle('💧', head.x - 60 + Math.random() * 120, head.y - 40, 'rain', 1100); }, 80);
      setTimeout(() => { clearInterval(rain); sp.remove(); fx.querySelectorAll('.bub').forEach(b => b.remove()); }, 2600);
      bump('clean', 40);
    } else if (id === 'hairbrush') {
      const sp = sprite(CARES.hairbrush[2](), head.x - 40, head.y - 30, 70, 'brushhair'); setExpr('happy');
      for (let i = 0; i < 5; i++) setTimeout(() => Sfx.tone(1600, .05, 'triangle', .03), i * 220);
      setTimeout(() => { sp.remove(); if (my !== token) return; say('So smooth and shiny!', 'happy'); TT.sparkle(head.cx, head.cy, 12); Sfx.sparkle(); }, 1300);
      bump('clean', 8);
    } else if (id === 'towel') {
      const sp = sprite(CARES.towel[2](), body.x - 50, body.y - 160, 100, 'scrub'); setExpr('happy');
      setTimeout(() => { sp.remove(); fx.querySelectorAll('.bub').forEach(b => b.remove()); if (my === token) say('All dry and cosy!', 'happy'); }, 1300);
      bump('clean', 8);
    } else if (id === 'perfume') {
      Sfx.whoosh(); burst(['💗', '🌸', '✨'], m.x + 30, m.y, 8); say('Mmm! I smell like flowers!', 'love');
      bump('clean', 6);
    } else if (id === 'plaster') {
      say('All better! Thank you!', 'love'); burst(['💖', '🩹'], m.x, m.y + 40, 4); anim('hop', 600); Sfx.sparkle();
    }
  }
  function popBubble(x, y, cls = '') {
    const b = document.createElement('button'); b.className = 'bub ' + cls; b.setAttribute('aria-label', 'Pop');
    const s = 26 + Math.random() * 30; b.style.cssText = `left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px`;
    b.addEventListener('pointerdown', e => { e.stopPropagation(); Sfx.pop(); b.classList.add('popped'); setTimeout(() => b.remove(), 200); bump('fun', 1); });
    fx.appendChild(b); setTimeout(() => b.remove(), 12000);
  }
  function toy(id) {
    if (sleeping) { say(SAY.sleeping[0], 'sleep'); return false; }
    stopDance(); const my = ++token;
    const head = fromChar(150, 60), r = stage.getBoundingClientRect();
    bump('fun', 10);
    if (id === 'ball') {
      const sp = sprite(TOYS.ball[2](), head.x - 30, head.y - 60, 60, 'ballbounce');
      setTimeout(() => { Sfx.tone(260, .12, 'sine', .14, 0, 1.6); anim('squish', 400); }, 600);
      setTimeout(() => { sp.remove(); if (my === token) say('Boing! Header! Ha ha!', 'giggle'); }, 1500);
    } else if (id === 'balloon') {
      const sp = sprite(TOYS.balloon[2](), head.x + 50, head.y - 40, 80, 'balloonfloat');
      say('Wheee! I\'m floating!', 'happy'); anim('float', 2600); Sfx.tone(500, .6, 'sine', .07, 0, 1.6);
      setTimeout(() => sp.remove(), 2800);
    } else if (id === 'bubbles') {
      say('Bubbles! Pop them all!', 'giggle'); Sfx.whoosh();
      for (let i = 0; i < 18; i++) setTimeout(() => popBubble(Math.random() * r.width, r.height * (.15 + Math.random() * .7)), i * 120);
    } else if (id === 'teddy') {
      const m = fromChar(150, 280); const sp = sprite(TOYS.teddy[2](), m.x - 40, m.y - 40, 80, 'hug');
      say('I love my teddy! Big hug!', 'love'); burst(['💖', '💕'], m.x, m.y - 30, 6); anim('wiggle', 900); Sfx.sparkle();
      setTimeout(() => sp.remove(), 2200);
    } else if (id === 'wand') {
      Sfx.sparkle(); anim('twirl', 900); say('Abracadabra! A brand new room!', 'happy');
      B().bg = (B().bg + 1) % BGS.length; paintRoom(); A.save();
      for (let i = 0; i < 4; i++) setTimeout(() => TT.sparkle(r.left + Math.random() * r.width, r.top + Math.random() * r.height * .7, 8), i * 150);
    } else if (id === 'drum') {
      say('Ba dum tss! Let\'s rock!', 'happy');
      for (let i = 0; i < 8; i++) setTimeout(() => { if (my !== token) return; Sfx.tone(i % 2 ? 180 : 90, .14, 'triangle', .18, 0, .5); anim(i % 2 ? 'hop' : 'squish', 300); particle('🥁', head.x + (i % 2 ? 50 : -50), head.y + 200, 'pop', 600); }, i * 260);
    } else if (id === 'mic') {
      say('La la la! I\'m a pop star!', 'happy'); tune([0, 4, 7, 12, 11, 7, 9, 7, 4, 2, 0], .2);
      for (let i = 0; i < 8; i++) setTimeout(() => particle(pick(['🎵', '🎶']), head.x + Math.random() * 80 - 40, head.y + 100, 'up', 1600), i * 230);
      anim('sway', 2200);
    }
  }
  // tiny tune player: steps above C5 in a major scale
  function tune(steps, len = .18) {
    const scale = [0, 2, 4, 5, 7, 9, 11];
    steps.forEach((st, i) => { const semi = Math.floor(st / 7) * 12 + scale[((st % 7) + 7) % 7]; Sfx.tone(523 * Math.pow(2, semi / 12), len * .95, 'triangle', .07, i * len); });
  }

  /* ---------- sleeping ---------- */
  const night = stage.querySelector('.b-night');
  let zzz = 0, snore = 0;
  function sleep() {
    if (sleeping) return wake();
    stopDance(); stopTalk(); ++token;
    sleeping = true; night.classList.add('show'); sec.classList.add('sleeping');
    say('Goodnight! Sweet dreams!', 'sleep');
    setTimeout(() => { if (sleeping) setExpr('sleep'); }, 1800);
    zzz = setInterval(() => { const h = fromChar(190, 90); particle('💤', h.x, h.y, 'zzz', 2400); bump('energy', 3); }, 1100);
    snore = setInterval(() => Sfx.tone(140, .9, 'sine', .035, 0, .8), 2600);
  }
  function wake() {
    if (!sleeping) return;
    sleeping = false; clearInterval(zzz); clearInterval(snore);
    night.classList.remove('show'); sec.classList.remove('sleeping');
    fx.querySelectorAll('.zzz').forEach(z => z.remove());
    say(pick(SAY.wake), 'happy'); anim('stretch', 1200); Sfx.sparkle();
  }

  /* ---------- dancing ---------- */
  const disco = stage.querySelector('.b-disco');
  const SONGS = [
    { bpm: 118, mel: [0, 2, 4, 2, 4, 5, 4, 2, 0, 2, 4, 7, 6, 4, 2, -1], bass: [0, 0, 3, 3, 4, 4, 3, 3] },
    { bpm: 128, mel: [4, 4, 6, 4, 7, 6, 4, 2, 4, 4, 6, 7, 9, 7, 6, 4], bass: [0, 0, 5, 5, 3, 3, 4, 4] },
    { bpm: 108, mel: [7, 4, 5, 7, 9, 7, 5, 4, 2, 4, 5, 4, 2, 0, 2, 4], bass: [0, 0, 3, 3, 5, 5, 4, 4] },
  ];
  let song = 0, beatT = 0, moveI = 0;
  const MOVES = ['dance1', 'dance2', 'dance3', 'dance4'];
  function nextMove() {
    const g = svg.querySelector('.bwrap'); if (!g) return;
    moveI = (moveI + 1) % MOVES.length; MOVES.forEach(m => g.classList.remove(m)); g.classList.add(MOVES[moveI]);
    setExpr(pick(['happy', 'wink', 'giggle', null])); Sfx.sparkle();
  }
  function dance() {
    if (dancing) { stopDance(); say('That was fun!', 'happy'); return; }
    wake(); stopTalk(); ++token;
    dancing = true; disco.classList.add('show'); sec.classList.add('dancing');
    stage.querySelector('[data-act=dance]').classList.add('on');
    const sg = SONGS[song]; song = (song + 1) % SONGS.length;
    say(pick(['Let\'s dance!', 'Party time!', 'Dance with me!']), 'happy');
    const g = svg.querySelector('.bwrap'); moveI = -1; nextMove();
    const scale = [0, 2, 4, 5, 7, 9, 11], beat = 60 / sg.bpm / 2;
    let step = 0;
    const note = st => { const s = ((st % 7) + 7) % 7, o = Math.floor(st / 7); return 523 * Math.pow(2, (o * 12 + scale[s]) / 12); };
    const tick = () => {
      if (!dancing) return;
      Sfx.tone(note(sg.mel[step % 16]), beat * .9, 'square', .035);
      if (step % 2 === 0) Sfx.tone(note(sg.bass[(step / 2) % 8] - 14), beat * 1.8, 'triangle', .1);
      if (step % 4 === 2) Sfx.tone(1800, .03, 'square', .02);
      if (step % 4 === 0) Sfx.tone(90, .12, 'sine', .2, 0, .4);
      if (step % 16 === 15) nextMove();
      if (step % 4 === 0) { const h = fromChar(150 + (Math.random() * 200 - 100), 120); particle(pick(['🎵', '🎶', '✨', '⭐']), h.x, h.y, 'up', 1500); }
      if (step % 8 === 0) bump('fun', 1);
      step++;
    };
    tick(); beatT = setInterval(tick, beat * 1000);
    void g;
  }
  function stopDance() {
    if (!dancing) return;
    dancing = false; clearInterval(beatT); disco.classList.remove('show'); sec.classList.remove('dancing');
    stage.querySelector('[data-act=dance]').classList.remove('on');
    const g = svg.querySelector('.bwrap'); if (g) MOVES.forEach(m => g.classList.remove(m));
  }

  /* ---------- talking back ---------- */
  const voicesEl = stage.querySelector('.b-voices');
  voicesEl.innerHTML = Object.entries(TT.TALK_VOICES).map(([k, v]) => `<button data-v="${k}">${v.icon}<small>${v.name}</small></button>`).join('');
  const tb = new TT.TalkBack({
    heard() { setExpr('listen'); bubbleTxt.textContent = '👂 I\'m listening...'; bubble.classList.add('show'); },
    level(v) { stage.querySelector('[data-act=talk]').style.setProperty('--lvl', Math.min(1, v / 3).toFixed(2)); },
    talkStart() { ++token; setExpr(null); bubble.classList.remove('show'); anim('hop', 500); },
    talkEnd() { bump('fun', 2); if (talking) { bubbleTxt.textContent = '🎤 Say something else!'; bubble.classList.add('show'); } },
  });
  function showVoices() { voicesEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === B().voice)); }
  voicesEl.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    B().voice = tb.voice = b.dataset.v; showVoices(); A.save(); Sfx.pop();
    bubbleTxt.textContent = `${TT.TALK_VOICES[b.dataset.v].icon} Now talk to me!`; bubble.classList.add('show');
  });
  async function talk() {
    if (talking) { stopTalk(); say('Bye bye, talking time!', 'happy'); return; }
    wake(); stopDance();
    const btn = stage.querySelector('[data-act=talk]');
    tb.voice = B().voice;
    try {
      TT.Voice.stop();
      await tb.start();
      talking = true; btn.classList.add('on'); sec.classList.add('talking'); showVoices(); ++token;
      setExpr('listen'); bubbleTxt.textContent = '🎤 Talk to me! I\'ll copy you!'; bubble.classList.add('show');
    } catch (e) {
      tb.stop();
      say('I can\'t hear you. Ask a grown-up to let me use the microphone!', 'surprised');
    }
  }
  function stopTalk() {
    if (!talking) return;
    talking = false; tb.stop();
    stage.querySelector('[data-act=talk]').classList.remove('on'); sec.classList.remove('talking');
    bubble.classList.remove('show'); setExpr(null);
  }

  /* ---------- photo ---------- */
  async function photo() {
    Sfx.init(); Sfx.tone(1400, .05, 'square', .06); Sfx.tone(700, .08, 'square', .05, .06);
    const fl = stage.querySelector('.b-flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    try {
      const bg = BGS[B().bg];
      const W = 900, H = 1200;
      const inner = `<defs>${document.getElementById('defs').innerHTML}<linearGradient id="phbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></linearGradient></defs>
        <rect width="${W}" height="${H}" fill="url(#phbg)"/><rect y="${H * .78}" width="${W}" height="${H * .22}" fill="${bg[2]}"/>
        <g transform="translate(${W / 2 - 150 * 1.75} 110) scale(1.75)">${TT.renderCharacter(S(), { expr: 'happy' })}</g>`;
      // build it in the page first so the browser tidies the markup, then turn it into strict XML
      const tmp = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      tmp.setAttribute('width', W); tmp.setAttribute('height', H); tmp.setAttribute('viewBox', `0 0 ${W} ${H}`);
      tmp.innerHTML = inner;
      tmp.querySelectorAll('.lid').forEach(l => l.remove());
      const xml = new XMLSerializer().serializeToString(tmp);
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      await img.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H + 160;
      const x = c.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(img, 0, 0);
      x.fillStyle = '#ff6fb5'; x.font = '700 64px Fredoka, sans-serif'; x.textAlign = 'center';
      x.fillText(`${B().name} ✨ Twirl Town`, W / 2, H + 100);
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      const file = new File([blob], `${B().name.toLowerCase()}-twirl-town.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { } }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
      say('Say cheese! Lovely photo!', 'happy');
    } catch (e) { say('Oops, the camera is shy. Try again!', 'surprised'); }
  }

  stage.querySelector('.b-acts').addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    Sfx.init(); Sfx.tap(); lastTouch = Date.now();
    ({ talk, dance, sleep, photo })[b.dataset.act]();
  });
  night.addEventListener('pointerdown', () => wake());

  /* ---------- name ---------- */
  const nameBtn = stage.querySelector('.b-name'), nameBox = stage.querySelector('.b-namebox');
  const showName = () => { nameBtn.querySelector('span').textContent = B().name; };
  nameBox.querySelector('.nb-grid').innerHTML = NAMES.map(n => `<button>${n}</button>`).join('');
  const setName = n => { n = n.trim().slice(0, 14); if (!n) return; B().name = n; A.save(); showName(); nameBox.classList.remove('show'); Sfx.sparkle(); say(`Yay! My name is ${n}!`, 'love'); };
  nameBtn.addEventListener('click', () => { Sfx.init(); Sfx.pop(); nameBox.classList.add('show'); });
  nameBox.addEventListener('click', e => {
    if (e.target === nameBox) return nameBox.classList.remove('show');
    const b = e.target.closest('.nb-grid button'); if (b) setName(b.textContent);
    if (e.target.closest('.nb-own button')) setName(nameBox.querySelector('input').value);
  });
  nameBox.querySelector('input').addEventListener('keydown', e => { if (e.key === 'Enter') setName(e.target.value); });

  /* ---------- room ---------- */
  function paintRoom() {
    const [a, b, c] = BGS[B().bg] || BGS[0];
    stage.style.setProperty('--w1', a); stage.style.setProperty('--w2', b); stage.style.setProperty('--fl', c);
  }

  /* ---------- idle life ---------- */
  function idle() {
    if (sleeping || dancing || talking || Date.now() < busyUntil || Date.now() - lastTouch < 6000) return;
    const n = B().needs;
    const r = Math.random();
    if (n.energy < 30 && r < .5) { say(pick(SAY.sleepy), 'sleep'); anim('stretch', 1200); Sfx.tone(300, .7, 'sine', .05, 0, .6); return; }
    if (n.food < 30 && r < .5) { say(pick(SAY.hungry), 'surprised'); anim('wiggle'); Sfx.tone(90, .4, 'sawtooth', .03, 0, 1.3); return; }
    if (n.clean < 30 && r < .4) { say(pick(SAY.dirty), null); return; }
    if (n.fun < 30 && r < .4) { say(pick(SAY.bored), null); anim('hop', 600); return; }
    const k = Math.floor(Math.random() * 6);
    if (k === 0) { // look around
      [[40, 100], [260, 120], [150, 400]].forEach(([x, y], i) => setTimeout(() => lookAt(x, y), i * 700));
    } else if (k === 1) { say(pick(SAY.idle), 'happy'); anim('hop', 600); }
    else if (k === 2) { anim('twirl', 900); Sfx.whoosh(); }
    else if (k === 3) { const h = fromChar(150, 120); tune([4, 2, 0, 2, 4, 4, 4], .22); for (let i = 0; i < 4; i++) setTimeout(() => particle('🎵', h.x + 40, h.y, 'up', 1500), i * 350); }
    else if (k === 4) { anim('sway', 2200); }
    else { setExpr('wink'); setTimeout(() => { if (!sleeping && !talking && Date.now() > busyUntil) setExpr(null); }, 700); }
    busyUntil = Date.now() + 3000;
  }

  /* ---------- drawer ---------- */
  const thumb100 = m => TT.thumb(m, '0 0 100 100');
  const drawer = new TT.Drawer(sec, [
    { icon: '🍓', label: 'Food', zone: ['char'], items: () => FOOD.map(f => ({ thumb: () => thumb100(f[3]()), quiet: true, apply: () => eat(f[0]) })) },
    { icon: '🧼', label: 'Care', zone: ['char'], items: () => CARE.map(c => ({ thumb: () => thumb100(c[2]()), quiet: true, apply: () => care(c[0]) })) },
    { icon: '🧸', label: 'Toys', zone: ['char'], items: () => TOY.map(t => ({ thumb: () => thumb100(t[2]()), quiet: true, apply: () => toy(t[0]) })) },
  ], () => { A.save(); });

  A.SCENES.buddy = {
    drawer,
    enter() {
      drawer.show(drawer.cur); decay(); showNeeds(); showName(); paintRoom(); draw();
      lastTouch = Date.now();
      clearInterval(idleT); idleT = setInterval(() => { idle(); if (Math.random() < .2) { decay(); showNeeds(); } }, 4000);
      const b = B(); const first = !b.met; b.met = 1; A.save();
      const hr = new Date().getHours();
      const greet = first ? 'Hi! I\'m {name}! Tap me, feed me, or press the microphone and talk to me!' : pick([hr < 12 ? 'Good morning!' : hr < 18 ? 'Good afternoon!' : 'Good evening!', 'Yay, you\'re back!', 'Hi friend! I missed you!', 'Hello! Let\'s play!']);
      setTimeout(() => say(greet, 'happy', first ? 1500 : 0), 400);
    },
    leave() { clearInterval(idleT); stopTalk(); stopDance(); if (sleeping) { sleeping = false; clearInterval(zzz); clearInterval(snore); night.classList.remove('show'); sec.classList.remove('sleeping'); } TT.Voice.stop(); clearFx(); ++token; expr = null; bubble.classList.remove('show'); nameBox.classList.remove('show'); B().t = Date.now(); A.save(); },
    render() { draw(); },
  };
})(window.TT);
