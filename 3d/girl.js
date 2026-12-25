/* Twirl Town 3D - the girl: bones, body, drawn-on face, hair, outfits and how she moves */
'use strict';
(function () {
  const K = window.K3, { TAU, clamp, lerp, smooth, damp, rnd, mat, surf, ball, tube, table } = K;
  const { Vector3, Matrix4, Bone, Color } = THREE;
  const sin = Math.sin, cos = Math.cos, PI = Math.PI;

  /* ---------- bones (rest pose: arms held a little out) ---------- */
  const ARM = .7;
  const BONES = [ // name, parent, local position, local rotation z
    ['hips', null, [0, .62, 0]], ['spine', 'hips', [0, .12, 0]], ['chest', 'spine', [0, .14, 0]], ['neck', 'chest', [0, .20, 0]], ['head', 'neck', [0, .06, 0]],
    ['armL', 'chest', [.118, .125, 0], ARM], ['foreL', 'armL', [0, -.185, 0]], ['handL', 'foreL', [0, -.165, 0]],
    ['armR', 'chest', [-.118, .125, 0], -ARM], ['foreR', 'armR', [0, -.185, 0]], ['handR', 'foreR', [0, -.165, 0]],
    ['legL', 'hips', [.072, -.02, 0]], ['shinL', 'legL', [0, -.255, 0]], ['footL', 'shinL', [0, -.25, 0]],
    ['legR', 'hips', [-.072, -.02, 0]], ['shinR', 'legR', [0, -.255, 0]], ['footR', 'shinR', [0, -.25, 0]],
    ['h1', 'head', [0, .20, -.20]], ['h2', 'h1', [0, -.26, -.03]], ['h3', 'h2', [0, -.26, 0]],
    ['t1', 'head', [0, .62, -.30]], ['t2', 't1', [0, -.24, -.10]], ['t3', 't2', [0, -.26, 0]],
  ];
  const IX = {}; BONES.forEach((b, i) => { IX[b[0]] = i; });
  const REST = {}; BONES.forEach(([n, p, l, rz]) => { const m = mat(l[0], l[1], l[2], 0, 0, rz || 0); REST[n] = p ? REST[p].clone().multiply(m) : m; });
  const HC = [0, 1.50, 0]; // middle of the head

  /* ---------- body surfaces ---------- */
  const TORSO = table([[.535, .02, .02, 0], [.555, .085, .075, 0], [.60, .128, .104, 0], [.67, .130, .102, 0], [.76, .113, .090, .002], [.86, .116, .090, .004], [.95, .120, .086, .002], [1.005, .108, .076, 0], [1.045, .075, .060, 0], [1.075, .050, .050, 0], [1.12, .046, .046, 0], [1.22, .05, .05, 0]]);
  const torsoF = (y0, y1, inf = 0, flare = null) => (u, v) => { const y = lerp(y0, y1, v), [a, b, c] = TORSO(y), k = inf + (flare ? flare(y, u) : 0), t = u * TAU; return [(a + k) * sin(t), y, c + (b + k) * cos(t)]; };
  const wTorso = q => {
    const y = q[1], a = [['hips', .66], ['spine', .79], ['chest', .93], ['neck', 1.09], ['head', 1.17]];
    if (y <= a[0][1]) return [[IX.hips, 1]];
    for (let i = 0; i < a.length - 1; i++) if (y < a[i + 1][1]) { const t = smooth(a[i][1], a[i + 1][1], y); return [[IX[a[i][0]], 1 - t], [IX[a[i + 1][0]], t]]; }
    return [[IX.head, 1]];
  };
  const LEGR = table([[-.05, .070, .078], [.02, .078, .086], [.12, .070, .076], [.255, .054, .056], [.36, .054, .058], [.46, .042, .044], [.53, .040, .042]]);
  const ARMR = table([[-.03, .040], [.03, .046], [.10, .042], [.185, .036], [.27, .035], [.345, .027], [.37, .026]]);
  const armM = s => REST['arm' + s];
  // sleeve or arm: along the arm bone from s0 to s1
  const wArm = S => { const inv = armM(S).clone().invert(), v = new Vector3(); return q => { v.set(...q).applyMatrix4(inv); const s = -v.y, c = smooth(.07, -.05, s), e = smooth(.145, .225, s), h = smooth(.32, .365, s); return [[IX.chest, c], [IX['arm' + S], (1 - c) * (1 - e)], [IX['fore' + S], e * (1 - h)], [IX['hand' + S], h]]; }; };
  const wLeg = S => { const hy = .60; return q => { const s = hy - q[1], c = smooth(.06, -.06, s), e = smooth(.20, .31, s), h = smooth(.475, .515, s); return [[IX.hips, c], [IX['leg' + S], (1 - c) * (1 - e)], [IX['shin' + S], e * (1 - h)], [IX['foot' + S], h]]; }; };
  const only = n => { const w = [[IX[n], 1]]; return () => w; };
  // a cuffed sleeve/leg: outside, a rounded edge, then back in to the limb
  const HEM = [0, .12, .24, .36, .48, .6, .72, .84, .93, .965, .985, 1];
  const cuff = (R, s0, s1, inf, bulge) => v => { // -> [s, extra radius]
    const k = clamp(v / .93), s = lerp(s0, s1, k), e = inf + (bulge ? bulge(k) : 0);
    if (v <= .93) return [s, e];
    const e1 = inf + (bulge ? bulge(1) : 0), t = (v - .93) / .07;
    return [s1 + sin(clamp(t * 2) * PI) * .006, lerp(e1, -.004, t)];
  };
  const armF = (S, prof) => { const p = new Vector3(), M = armM(S), z = S === 'L' ? 1 : -1; return (u, v) => { const [s, e] = prof(v), r = Math.max(.002, (ARMR(s)[0] + e) * Math.sqrt(clamp((s + .052) / .075))), a = u * TAU * z; p.set(r * sin(a), -s, r * cos(a)).applyMatrix4(M); return [p.x, p.y, p.z]; }; };
  const legF = (S, prof) => { const x0 = S === 'L' ? .072 : -.072; return (u, v) => { const [s, e] = prof(v), [a, b] = LEGR(s), t = u * TAU; return [x0 + (a + e) * sin(t), .60 - s, (b + e) * cos(t)]; }; };
  const plain = (s0, s1) => v => [lerp(s0, s1, v), 0];

  /* ---------- wardrobe tools ---------- */
  // extra rows exactly where a colour changes, so trims and stripes have crisp edges
  function crisp(vs, f, color) {
    if (typeof color !== 'function') return vs;
    const out = vs.slice(), a = vs[0], b = vs[vs.length - 1]; let last = null;
    for (let i = 0; i <= 400; i++) { const v = a + (b - a) * i / 400, c = color(f(0, v), [0, v]); if (last !== null && c !== last) out.push(v - (b - a) / 400, v); last = c; }
    return [...new Set(out)].sort((x, y) => x - y);
  }
  const rows = n => Array.from({ length: n + 1 }, (_, i) => i / n);
  function tailor(M) {
    const T = {
      torso(y0, y1, inf, color, flare, line = 1) { const f = torsoF(y0, y1, inf, flare); M.add(surf(32, crisp(rows(18), f, color), f), color, { w: wTorso, line }); return f; },
      sleeves(s0, s1, inf, color, bulge) { return ['L', 'R'].map(S => { const f = armF(S, cuff(null, s0, s1, inf, bulge)); M.add(surf(16, crisp(HEM, f, color), f), color, { w: wArm(S) }); return f; }); },
      legs(s0, s1, inf, color, bulge) { return ['L', 'R'].map(S => { const f = legF(S, cuff(null, s0, s1, inf, bulge)); M.add(surf(18, crisp(HEM, f, color), f), color, { w: wLeg(S) }); return f; }); },
      skirt({ y0 = .80, y1 = .42, R = .27, pleats = 10, amp = .06, color, legW = .5, shape = .75, scallop = 0 }) {
        const [wa, wb] = TORSO(y0), f = (u, v) => {
          const t = u * TAU, o = v <= .9, k = o ? v / .9 : 1, g = Math.pow(k, shape), wob = 1 + amp * k * cos(t * pleats), curl = o ? 0 : (v - .9) / .1;
          const drop = scallop * k * (.5 - .5 * cos(t * pleats));
          let a = lerp(wa + .012, R, g) * wob, b = lerp(wb + .012, R * .92, g) * wob, y = lerp(y0, y1, k) - drop;
          if (!o) { a -= .035 * curl; b -= .035 * curl; y += -.008 * sin(curl * PI) + .03 * curl * curl; }
          return [a * sin(t), y, b * cos(t)];
        };
        const vs = [0, .06, .13, .21, .3, .4, .5, .6, .7, .8, .87, .9, .92, .95, 1];
        const w = q => { const d = smooth(.66, .36, q[1]) * legW, s = clamp(.5 + q[0] / .2); return [[IX.hips, 1 - d], [IX.legL, d * s], [IX.legR, d * (1 - s)]]; };
        M.add(surf(pleats > 9 ? 64 : 54, crisp(vs, f, color), f), color, { w }); return { f, w };
      },
      decal(f, w, u, v, shape, su, sv, color, lift) { M.add(K.decal(f, u, v, shape, su, sv, lift), color, { w, line: 0 }); },
      at(bone, part, color, m, line = 1) { M.add(part, color, { m: REST[bone].clone().multiply(m || mat()), w: only(bone), line }); },
      chest(part, color, m, line = 1) { M.add(part, color, { m, w: wTorso, line }); },
      bow(bone, m, s, color, dark) {
        const B = (p, c, q) => T.at(bone, p, c, m.clone().multiply(q));
        [1, -1].forEach(d => {
          B(tube([[0, 0, 0], [d * s * .5, s * .16, 0], [d * s, s * .1, 0]], t => [s * (.13 + .36 * t), s * (.10 + .13 * sin(t * PI))], { n: 14, m: 10 }), color, mat());
          B(tube([[0, 0, 0], [d * s * .26, -s * .4, s * .04], [d * s * .4, -s * .8, 0]], t => [s * (.1 + .12 * t), s * .06], { n: 10, m: 7 }), dark, mat(0, 0, -.01));
        });
        B(ball(s * .2, s * .22, s * .2, 14), dark, mat(0, 0, s * .06));
      },
      socks(s0, color, inf = .006) { ['L', 'R'].forEach(S => { const f = legF(S, v => { const k = clamp((v - .1) / .9); return [lerp(s0, .53, k), v < .1 ? lerp(-.002, inf, v / .1) : inf]; }); M.add(surf(20, [0, .04, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1], f), color, { w: wLeg(S) }); }); },
      shoes(kind, c, c2, sole = '#ffffff') {
        ['L', 'R'].forEach(S => {
          const f = (u, v) => { // a rounded shoe: toe forward, flat underneath
            const a = v * PI, t = u * TAU, x = sin(a) * sin(t), y = cos(a), z = sin(a) * cos(t), toe = smooth(-.2, 1, z);
            const h = kind === 'boot' ? .062 : .052;
            return [(.050 + .010 * toe) * x, Math.max(-.056, y * h * (1 - .22 * toe) - .028), .034 + z * (.088 + .004 * toe)];
          };
          T.at('foot' + S, surf(22, 16, f), q => c, mat());
          T.at('foot' + S, surf(22, [0, 1, 2, 3, 4, 5], (u, i) => { const t = u * TAU, [k, y] = [[.001, -.05], [1, -.05], [1.07, -.055], [1.07, -.074], [1, -.08], [.001, -.08]][i]; const z = cos(t), toe = smooth(-.2, 1, z); return [(.049 + .010 * toe) * sin(t) * k, y, .034 + z * .090 * k]; }), sole, mat());
          if (kind === 'mary') { T.at('foot' + S, tube([[-.047, -.03, .03], [-.03, .006, .036], [0, .018, .038], [.03, .006, .036], [.047, -.03, .03]], [.010, .005], { n: 8, m: 12, up: [0, 1, 0] }), c2, mat()); T.at('foot' + S, ball(.012, .012, .008, 10), '#ffffff', mat(S === 'L' ? .034 : -.034, .002, .044)); }
          if (kind === 'sneak') { T.at('foot' + S, tube([[-.022, .004, .066], [.022, .004, .066]], .0055, { n: 6, m: 3 }), '#ffffff', mat(), 0); T.at('foot' + S, tube([[-.024, .014, .048], [.024, .014, .048]], .0055, { n: 6, m: 3 }), '#ffffff', mat(), 0); T.at('foot' + S, ball(.052, .05, .045, 16), sole, mat(0, -.042, .088)); T.at('foot' + S, surf(18, 6, (u, v) => { const t = u * TAU, r = .046 + .007 * sin(v * PI); return [r * sin(t), lerp(-.01, .045, v), r * cos(t)]; }), c2, mat()); }
          if (kind === 'boot') T.at('foot' + S, surf(20, 10, (u, v) => { const t = u * TAU, r = lerp(.050, .060, v) + .006 * sin(v * PI * 2); return [r * sin(t), lerp(-.03, .10, v), r * cos(t)]; }), c, mat()), T.at('foot' + S, tube([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => [.056 * sin(i / 8 * TAU), .10, .056 * cos(i / 8 * TAU)]), .012, { n: 8, m: 24, up: [0, 1, 0] }), c2, mat());
          if (kind === 'bunny') { T.at('foot' + S, tube([[-.02, .01, .05], [-.028, .06, .035]], t => [.013, .008], { n: 8, m: 5 }), c, mat()); T.at('foot' + S, tube([[.02, .01, .05], [.028, .06, .035]], t => [.013, .008], { n: 8, m: 5 }), c, mat()); [-1, 1].forEach(d => T.at('foot' + S, ball(.006), '#3a2a35', mat(d * .018, -.008, .112), 0)); T.at('foot' + S, ball(.008, .006, .006), c2, mat(0, -.018, .122), 0); }
        });
      },
    };
    return T;
  }

  /* ---------- outfits ---------- */
  const OUTFITS = K.OUTFITS = {
    heart(T) { // the pink heart dress
      const c = '#ff8fc7', d = '#f06aae';
      const f = T.torso(.76, 1.035, .010, c), sk = T.skirt({ y0: .80, y1: .43, R: .285, pleats: 9, amp: .055, color: (q, uv) => uv[1] > .80 ? '#ffffff' : c });
      for (let i = 0; i < 9; i++) T.decal(sk.f, sk.w, (i + .5) / 9 + .0, i % 2 ? .62 : .42, 'heart', .055, .13, '#ffe3f1');
      T.sleeves(-.045, .115, .012, (q, uv) => uv[1] > .88 ? '#ffffff' : c, k => .030 * sin(k * PI * .92));
      T.chest(tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [.128 * sin(a), .80, .102 * cos(a)]; }), [.017, .010], { n: 8, m: 32, up: [0, 1, 0] }), d);
      [1, -1].forEach(s => T.chest(tube([[s * .012, 1.012, .083], [s * .055, 1.02, .068], [s * .078, 1.04, .02], [s * .06, 1.055, -.045]], t => [.026 * (1 - .4 * t), .008], { n: 10, m: 10, up: [0, .5, 1] }), '#ffffff'));
      T.bow('chest', mat(0, .108, .098), .052, d, '#d9508f');
      T.socks(.43, '#ffffff'); T.shoes('mary', '#ff6fb5', '#e04f97');
    },
    stripe(T) { // stripy tee, denim skirt
      const f = T.torso(.70, 1.04, .010, (q, uv) => Math.floor((q[1] - .7) / .034) % 2 ? '#ff7f96' : '#fffdf8');
      T.sleeves(-.045, .12, .012, (q, uv) => Math.floor(uv[1] / .24) % 2 ? '#ff7f96' : '#fffdf8', k => .006 + .010 * k);
      const sk = T.skirt({ y0: .775, y1: .46, R: .245, pleats: 7, amp: .02, color: (q, uv) => uv[1] > .82 && uv[1] < .86 ? '#cfe4ff' : '#6f9fe8', shape: .85 });
      T.chest(tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [.132 * sin(a), .775, .106 * cos(a)]; }), [.016, .009], { n: 8, m: 32, up: [0, 1, 0] }), '#4f7fcb');
      T.chest(ball(.013, .013, .007, 12), '#ffd24a', mat(0, .775, .122));
      [-.09, .09].forEach(u => T.decal(sk.f, sk.w, u, .42, 'heart', .07, .2, '#5b8bd8'));
      T.socks(.40, (q => q[1] > .175 ? '#ff7f96' : '#ffffff')); T.shoes('sneak', '#ffd24a', '#f5b400');
    },
    hoodie(T) { // star hoodie and jeans
      const c = '#b79bff', d = '#9678ee';
      T.legs(-.06, .485, .013, (q, uv) => uv[1] > .84 ? '#a9ccff' : '#5a86d6', k => .004 + .008 * k); T.torso(.537, .74, .014, '#5a86d6', null, 0);
      const f = T.torso(.655, 1.045, .024, (q, uv) => uv[1] < .10 ? d : c, y => .012 * smooth(.95, .72, y) - .016 * smooth(.70, .655, y));
      T.sleeves(-.045, .335, .018, (q, uv) => uv[1] > .82 ? d : c, k => .006 + .014 * sin(clamp((k - .3) / .7) * PI * .8));
      T.decal(f, wTorso, 0, .52, 'star', .16, .30, '#ffe066', .005);
      T.chest(tube([[-.10, 1.035, .045], [-.115, 1.035, -.03], [-.07, 1.03, -.11], [0, 1.02, -.135], [.07, 1.03, -.11], [.115, 1.035, -.03], [.10, 1.035, .045]], t => [.042, .026 + .012 * sin(t * PI)], { n: 12, m: 24, up: [0, 1, 0] }), d);
      [-1, 1].forEach(s => { T.chest(tube([[s * .035, 1.01, .098], [s * .040, .985, .108], [s * .038, .962, .116]], .006, { n: 7, m: 8 }), '#ffffff'); T.chest(ball(.009), '#ffe066', mat(s * .038, .958, .117)); });
      T.shoes('sneak', '#ffffff', '#ff8fc7', '#ffd6ec');
    },
    gown(T) { // princess gown
      const c = '#c3a6ff', d = '#a483f2', g = '#ffd24a';
      const f = T.torso(.76, .985, .011, (q, uv) => c);
      const sk = T.skirt({ y0: .80, y1: .075, R: .40, pleats: 10, amp: .05, color: (q, uv) => uv[1] > .80 ? '#f1e8ff' : c, legW: .34, shape: .62 });
      const ov = T.skirt({ y0: .803, y1: .40, R: .315, pleats: 8, amp: .05, color: (q, uv) => uv[1] > .83 ? g : '#dccbff', legW: .34, shape: .60, scallop: .10 });
      for (let i = 0; i < 10; i++) T.decal(sk.f, sk.w, i / 10, .70, 'star', .035, .07, g, .006);
      T.sleeves(.0, .09, .012, (q, uv) => uv[1] > .86 ? g : '#dccbff', k => .034 * sin(k * PI * .95));
      T.chest(tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [.128 * sin(a), .803, .102 * cos(a)]; }), [.015, .010], { n: 8, m: 32, up: [0, 1, 0] }), g);
      T.chest(tube(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU, y = .985 + .014 * cos(a * 2); return [.123 * sin(a), y, .088 * cos(a)]; }), [.012, .009], { n: 8, m: 32, up: [0, 1, 0] }), '#f1e8ff');
      T.at('chest', K.flat('heart', .055, .014), '#ff6fb5', mat(0, .075, .103));
      const band = (a, k = 1) => [sin(a) * .424 * k, .36 + cos(a) * .402 * k, .135 + (k - 1) * .10]; // tiara, sitting on her hair
      T.at('head', tube(Array.from({ length: 11 }, (_, i) => band(-.80 + i * .16)), .014, { n: 8, m: 24, up: [0, 0, 1] }), g);
      [0, -.27, .27, -.52, .52].forEach((a, i) => { const h = [.26, .18, .18, .11, .11][i], q = band(a, 1 + h); T.at('head', tube([band(a, 1), q], t => .020 * (1 - t * .7), { n: 8, m: 4 }), g); T.at('head', ball([.030, .022, .022, .016, .016][i]), ['#ff6fb5', '#7cc8ff', '#7cc8ff', '#ffffff', '#ffffff'][i], mat(...q)); });
      T.shoes('mary', '#ffd24a', '#f0b429', '#fff3c4');
    },
    dungaree(T) { // yellow tee, denim dungarees, boots
      const b = '#6c9be6', d = '#4f7fcb';
      T.torso(.74, 1.04, .008, '#ffd95e'); T.sleeves(-.045, .13, .012, '#ffd95e', k => .008 + .010 * k);
      T.torso(.537, .815, .022, b, y => .004, 0); T.legs(-.06, .235, .022, (q, uv) => uv[1] > .78 ? '#cfe4ff' : b, k => .006 + .014 * k);
      const bib = torsoF(.80, .955, .021); M_bib(T, bib, b);
      [-1, 1].forEach(s => { T.chest(tube([[s * .062, .935, .100], [s * .072, .99, .083], [s * .074, 1.035, .045], [s * .070, 1.045, 0], [s * .062, 1.02, -.060], [s * .045, .93, -.098], [s * .03, .80, -.115]], [.015, .006], { n: 8, m: 26, up: [0, .4, 1] }), d); T.chest(ball(.015, .015, .008, 12), '#ffd24a', mat(s * .062, .938, .110)); });
      T.decal(bib, wTorso, 0, .48, 'heart', .115, .42, '#ff8fc7', .006);
      T.socks(.41, '#ffffff'); T.shoes('boot', '#ff8fa8', '#ffffff', '#fff3f8');
    },
    pyjama(T) { // moon-and-star pyjamas, bunny slippers
      const c = '#8fd8d0', d = '#5fb9b0';
      const l = T.legs(-.06, .47, .018, (q, uv) => uv[1] > .84 ? '#ffffff' : c, k => .006 + .014 * k); T.torso(.537, .72, .018, c, null, 0);
      const f = T.torso(.62, 1.042, .022, (q, uv) => uv[1] < .06 ? '#ffffff' : c, y => .014 * smooth(.9, .65, y));
      const s = T.sleeves(-.045, .325, .016, (q, uv) => uv[1] > .84 ? '#ffffff' : c, k => .008 + .010 * k);
      [[-.10, .72], [.10, .70], [-.12, .30], [.09, .25], [.40, .6], [.60, .6], [.45, .25], [.56, .3], [.28, .45], [.72, .45]].forEach(([u, v], i) => T.decal(f, wTorso, (u + 1) % 1, v, 'star', .075, .125, '#fff6b8', .005));
      [0, 1].forEach(i => [[.95, .35], [.12, .55], [.4, .45], [.7, .6]].forEach(([u, v]) => T.decal(l[i], wLeg(i ? 'R' : 'L'), u, v, 'star', .13, .10, '#fff6b8', .005)));
      [0, 1].forEach(i => [[.1, .5], [.35, .68], [.6, .45], [.85, .65]].forEach(([u, v]) => T.decal(s[i], wArm(i ? 'R' : 'L'), u, v, 'dot', .13, .09, '#fff6b8', .004)));
      [0, 1, 2].forEach(i => T.chest(ball(.012, .012, .007, 12), '#ffffff', mat(0, .97 - i * .075, .113 + i * .008)));
      [1, -1].forEach(q => T.chest(tube([[q * .012, 1.012, .096], [q * .055, 1.025, .078], [q * .078, 1.045, .02]], t => [.024 * (1 - .3 * t), .008], { n: 10, m: 8, up: [0, .5, 1] }), '#ffffff'));
      T.shoes('bunny', '#ffc9e0', '#ff6fa8', '#ffffff');
    },
  };
  function M_bib(T, f, color) { // the front panel only: a curved sheet with thickness
    const g = (u, v) => { const a = u * TAU, e = .13; // rounded-rectangle loop, puffed
      const cx = Math.sign(cos(a)) * Math.pow(Math.abs(cos(a)), .45), cy = Math.sign(sin(a)) * Math.pow(Math.abs(sin(a)), .45), k = [0.001, .5, .92, 1, .96][v], lift = [.006, .006, .005, 0, -.010][v];
      const uu = cx * e * k, vv = .5 + cy * .5 * k, p = f(uu, vv), t = uu * TAU; return [p[0] + sin(t) * lift, p[1], p[2] + cos(t) * lift]; };
    T.chest(surf(40, [0, 1, 2, 3, 4], g), color);
  }
  K.OUTFIT_ORDER = Object.keys(OUTFITS);

  /* ---------- body skin ---------- */
  // 'under' = the shorts she always wears underneath, whatever the outfit
  const UNDER = { hoodie: '#5a86d6', dungaree: '#6c9be6', pyjama: '#8fd8d0' };
  function skinBody(M, c, under) {
    const low = q => q[1] < .80 ? under : c, T = tailor(M);
    T.torso(.537, .80, .009, under, null, 0); T.legs(-.06, .115, .009, under);
    M.add(surf(26, 24, torsoF(.535, 1.22)), low, { w: wTorso });
    ['L', 'R'].forEach(S => {
      M.add(surf(14, 18, armF(S, plain(-.03, .37))), c, { w: wArm(S) });
      M.add(surf(16, crisp(rows(20), legF(S, plain(-.05, .53)), (q, uv) => uv[1] < .24 ? under : c), legF(S, plain(-.05, .53))), (q, uv) => uv[1] < .24 ? under : c, { w: wLeg(S) });
      const d = S === 'L' ? 1 : -1, H = 'hand' + S, at = (p, m) => M.add(p, c, { m: REST[H].clone().multiply(m || mat()), w: only(H) });
      at(surf(18, 12, (u, v) => { const t = v * PI, a = u * TAU; return [.0195 * sin(t) * sin(a), -.032 + .042 * cos(t), .034 * sin(t) * cos(a) * (1 - .10 * cos(t))]; }));
      [[.023, .040], [.0075, .046], [-.0085, .043], [-.023, .034]].forEach(([z, l], i) => at(tube([[0, -.055, z * .92], [-d * .003, -.058 - l * .5, z * 1.05], [-d * .012, -.056 - l, z * 1.08]], t => .0098 - .0012 * t, { n: 9, m: 6 })));
      at(tube([[0, -.018, .024], [-d * .004, -.036, .044], [-d * .010, -.058, .050]], t => .0112 - .0015 * t, { n: 9, m: 6 }));
      // bare foot (shoes cover it)
      M.add(surf(18, 12, (u, v) => { const a = v * PI, t = u * TAU, z = sin(a) * cos(t); return [.040 * sin(a) * sin(t), Math.max(-.05, .042 * cos(a) - .018), .030 + z * .072]; }), c, { m: REST['foot' + S], w: only('foot' + S) });
    });
  }

  /* ---------- head and drawn-on face ---------- */
  const headP = (d, g = 1) => { // direction -> point on the head
    let [x, y, z] = d; const lo = Math.max(0, -y), n = lo * lo;
    const cheek = Math.exp(-Math.pow((y + .34) / .30, 2)) * Math.max(0, z + .25);
    const jaw = .15 * Math.exp(-Math.pow((y + .74) / .26, 2)); return [x * (.375 * (1 - .20 * n + jaw) + .026 * cheek) * g, y * (y > 0 ? .365 : .345) * g, (z * (.345 * (1 - .08 * n + jaw * .6)) + .012 * cheek) * g];
  };
  const dirOf = (az, th) => [sin(th) * sin(az), cos(th), sin(th) * cos(az)];
  function headGeo(c) {
    const M = new K.Mesher(), m = mat(...HC);
    M.add(surf(44, 32, (u, v) => { const p = headP(dirOf(u * TAU, v * PI)); return p; }), c, { m, w: only('head') });
    [1, -1].forEach(s => { M.add(ball(.034, .060, .044, 14), c, { m: mat(...HC).multiply(mat(s * .372, -.045, -.02, 0, s * .35, -s * .12)), w: only('head') }); M.add(ball(.016, .034, .02, 10), K.mix(c, '#d9705f', .35), { m: mat(...HC).multiply(mat(s * .392, -.048, .004, 0, s * .35, -s * .12)), w: only('head'), line: 0 }); });
    M.add(ball(.024, .019, .020, 14), K.mix(c, '#ff7a72', .26), { m: mat(...HC).multiply(mat(0, -.098, .345)), w: only('head'), line: 0 });
    return M.geo();
  }
  const FACE = `
    uniform vec2 uGaze; uniform float uBlink, uHappy, uSmile, uOpen, uWide, uBrow, uTilt, uPout; uniform vec3 uIris, uHairC, uLip, uCheek, uLid; uniform float uLidA;
    varying vec3 vRest;
    float seg(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * h) - mix(r0, r1, h); }
    float gAA; float fill(float d) { return 1. - smoothstep(-gAA, gAA, d); }
    vec4 over(vec4 a, vec3 c, float k) { return vec4(mix(a.rgb, c, k), max(a.a, k)); }
    vec4 face(vec3 q) {
      vec4 o = vec4(0.); if (q.z < .02) return o;
      vec2 p = q.xy; gAA = (fwidth(p.x) + fwidth(p.y)) * .5 + 1e-5; float sd = p.x < 0. ? -1. : 1.;
      // cheeks
      float ck = length((vec2(abs(p.x), p.y) - vec2(.232, -.128)) / vec2(.068, .046)); vec4 cheek = vec4(uCheek, .50 * (1. - smoothstep(.25, 1., ck)));
      o = vec4(cheek.rgb, cheek.a);
      // eyes
      vec2 e = vec2(abs(p.x) - .148, p.y + .022); e.y -= e.x * .10;
      float rx = .073, ryT = .076, ryB = .066, c = mix(-.030, .030, uHappy);
      float hT = mix(ryT, c, uBlink), hB = mix(-ryB, c, uBlink), xx = clamp(1. - e.x * e.x / (rx * rx), 0.0005, 1.), sq = pow(xx, .5);
      float yT = hT * sq, yB = hB * sq, sl = 1. / (rx * rx) * -e.x / sq;
      float dT = (e.y - yT) / min(3.5, sqrt(1. + hT * hT * sl * sl)), dB = (yB - e.y) / min(3.5, sqrt(1. + hB * hB * sl * sl));
      float inside = max(max(dT, dB), abs(e.x) - rx);
      // eyelid colour
      float lid = clamp(1. - max(0., e.y - yT) / .036, 0., 1.) * step(yT, e.y) * (1. - smoothstep(rx * .75, rx * 1.12, abs(e.x))); o = over(o, uLid, lid * uLidA * max(o.a * 0. + 1., 0.));
      vec3 white = mix(vec3(1.), vec3(.86, .86, .95), smoothstep(-.030, .0, dT));
      vec2 ip = e - vec2(uGaze.x * sd - .006, uGaze.y - .002); float ir = length(ip / vec2(1., 1.06)), IR = .0565;
      vec3 iris = mix(uIris * .55, uIris * 1.25 + .10, smoothstep(.045, -.05, ip.y)); iris = mix(iris, uIris * .30, smoothstep(IR * .78, IR, ir)); iris = mix(iris, vec3(.055, .035, .07), fill(ir - .029));
      vec3 eye = mix(white, iris, fill(ir - IR));
      eye = mix(eye, eye * .72, smoothstep(-.020, -.002, dT) * .6);
      vec2 hl = vec2(ip.x * sd, ip.y); eye = mix(eye, vec3(1.), fill(length(hl - vec2(.018, .024)) - .0155)); eye = mix(eye, vec3(1.), .85 * fill(length(hl - vec2(-.018, -.022)) - .0075));
      o = over(o, eye, fill(inside));
      // lashes
      vec3 ink = vec3(.12, .065, .085); float t = clamp((e.x + rx) / (2. * rx), 0., 1.);
      float ln = max(abs(dT) - mix(.0042, .0088, t), abs(e.x) - rx * .995); o = over(o, ink, fill(ln));
      float up = mix(1., mix(-.55, -.15, uHappy), uBlink);
      vec2 a1 = vec2(rx * .97, hT * .24), a2 = vec2(rx * .86, hT * .51), a3 = vec2(rx * .68, hT * .733);
      float la = min(seg(e, a1, a1 + vec2(.030, .013 * up), .0068, .0012), min(seg(e, a2, a2 + vec2(.025, .023 * up), .0056, .001), seg(e, a3, a3 + vec2(.016, .026 * up), .0046, .001))); o = over(o, ink, fill(la));
      o = over(o, ink, .30 * fill(max(abs(dB) - .0020, abs(e.x - .012) - rx * .72)) * (1. - uBlink));
      // brows
      vec2 b = vec2(abs(p.x) - .150, p.y - .118 - uBrow * .017); b.y += b.x * uTilt * .5 + b.x * b.x * 3.6; float bw = mix(.0100, .0050, clamp((b.x + .055) / .115, 0., 1.)); o = over(o, uHairC, fill(max(abs(b.y) - bw, abs(b.x - .002) - .058 + abs(b.y) * .5)));
      // mouth
      vec2 m = p - vec2(0., -.182); float w = mix(.052, .082, uWide) * (1. - .45 * uPout), mx = clamp(1. - m.x * m.x / (w * w), 0., 1.), cv = uSmile * .030;
      float mid = -cv * mx + cv * .55, top = mid + uOpen * .006 * mx, bot = mid - uOpen * .078 * pow(mx, .62);
      float dm = max(max((m.y - top) * .85, (bot - m.y) * .6), abs(m.x) - w);
      vec3 ins = mix(vec3(.50, .08, .15), vec3(1., .47, .52), fill(length((m - vec2(0., bot + .004)) / vec2(1.25, 1.)) - .034 * (.4 + uOpen))); ins = mix(ins, vec3(1.), fill(max(abs(m.y - top + .004) - .0125, abs(m.x) - w * .74)) * smoothstep(.25, .5, uOpen));
      o = over(o, ins, fill(dm) * smoothstep(.04, .12, uOpen));
      float lt = max(abs(m.y - top) * .9 - .0044, abs(m.x) - w), lb = max(abs(m.y - bot) * .62 - .0040, abs(m.x) - w * .98);
      vec3 li = mix(uLip * .62, vec3(.42, .10, .16), .35);
      o = over(o, uLip, .75 * fill(max(max(m.y - top - .0095 * mx, bot - .0105 * mx - m.y), abs(m.x) - w * .90)) * (1. - smoothstep(.04, .12, uOpen)) );
      o = over(o, li, fill(lt)); o = over(o, li, fill(lb) * smoothstep(.04, .12, uOpen));
      o = over(o, li, fill(min(length(vec2(abs(m.x) - w, m.y - cv * .55)) - .0052, 1.)));
      return o;
    }`;
  function faceMat(U) {
    return K.toon({ rim: .16, key: 'face', patch: sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vRest = position - vec3(0., ${HC[1].toFixed(3)}, 0.);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FACE)
        .replace('#include <opaque_fragment>', '{ vec4 fc = face(vRest); vec3 fl = pow(fc.rgb, vec3(2.2)); float lit = clamp(dot(outgoingLight, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .01), .72, 1.06); outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.02, .42); outgoingLight = mix(outgoingLight, fl * mix(1., lit, .75), fc.a); }\n#include <opaque_fragment>');
    } });
  }

  /* ---------- hair ---------- */
  const hw = q => { // long hair follows three springy bones
    const y = q[1] - HC[1], z = q[2]; if (y > -.10) return [[IX.head, 1]];
    const a = smooth(-.10, -.26, y), b = smooth(-.30, -.48, y), c = smooth(-.55, -.74, y);
    return [[IX.head, 1 - a], [IX.h1, a * (1 - b)], [IX.h2, b * (1 - c)], [IX.h3, c]];
  };
  const hh = only('head');
  const circ = d => { while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
  function hairGeo(style, c, noBow) {
    const M = new K.Mesher(), m = mat(...HC), hi = K.mix(c, '#ffffff', .30), lo = K.mix(c, '#2a1030', .22);
    const tied = style === 'pony' || style === 'buns';
    const line = az => { // how far down the hair comes, going round her head
      const a = Math.abs(az), swoop = 1.02 + .20 * smooth(-.35, .95, az) + .17 * smooth(-.38, -.95, az), pts = .050 * Math.abs(sin(az * 4.2 + .5));
      const side = tied ? 1.42 : 1.62, back = tied ? 2.12 : 2.3;
      return lerp(lerp(swoop + pts, side, smooth(.86, 1.10, a)), back, smooth(1.35, 2.0, a));
    };
    const cap = (u, i) => {
      const az = circ(u * TAU), th1 = line(az), N = 30, k = Math.min(i, N) / N, th = Math.max(.0005, k * th1), d = dirOf(az, th);
      let g = 1.135 + .02 * Math.max(0, d[1]);
      const part = Math.exp(-Math.pow((d[0] + .20) / .035, 2)) * smooth(-.2, .5, d[2]) * smooth(.3, .8, d[1]); g -= .035 * part;
      g += .011 * cos(az * 13 + 2.5 * th) * smooth(.35, 1.0, th) + .018 * smooth(.6, 1.0, k) * (tied ? .4 : 1);
      if (i > N) { const j = i - N; g = [0, 1.105, 1.04, .965, .90][j]; const dd = dirOf(az, th1 + [0, .035, .035, .01, -.05][j]); return headP(dd, g); }
      return headP(d, g);
    };
    const lum = new Color(c).convertLinearToSRGB(), glow = K.mix(c, '#ffe2b8', .16 + .36 * clamp((lum.r + lum.g + lum.b) / 1.2));
    const shine = (q, uv) => { const y = q[1] - HC[1], a = Math.atan2(q[0], q[2]), b = .268 + .012 * sin(a * 6 + .6), k = Math.exp(-Math.pow((y - b) / .021, 2)) * smooth(-.8, -.1, q[2]) * (1 - smooth(1.0, 1.5, Math.abs(a))); return k > .08 ? K.mix(c, glow, smooth(.25, .75, k)) : c; };
    M.add(surf(96, Array.from({ length: 35 }, (_, i) => i), cap), shine, { m, w: hh });
    const lock = (pts, a, b, w, up = [0, 0, 1], o = {}) => M.add(tube(pts, t => { const k = t < .12 ? lerp(.6, 1, t / .12) : 1 - Math.pow(clamp((t - .35) / .65), 1.8) * .93; return [a * k, b * k]; }, Object.assign({ n: 10, m: 14, up }, o)), (q, uv) => uv[1] > .8 ? lo : c, { m, w });
    if (style === 'long' || style === 'bob') {
      const bob = style === 'bob', n = 9, D = bob ? -.47 : -.84;
      for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n - layer; i++) {
        const t = (i + layer * .5) / (n - 1), az = lerp(1.38, TAU - 1.38, t), x = sin(az), z = cos(az), mid = 1 - Math.abs(t * 2 - 1), r = layer ? .92 : 1;
        const end = D - .05 * mid - (i % 2) * .035 + layer * .09, fl = bob ? -.05 : .02 + .02 * (i % 2);
        lock([[x * .385 * r, .06, z * .355 * r], [x * .415 * r, -.18, z * .385 * r - .01], [x * .39 * r, lerp(-.18, end, .5), z * .37 * r - .015], [x * (.335 + fl) * r, end, z * (.33 + fl) * r - .01]], .112, .055, bob ? hh : hw, [x, 0, z]);
      }
      [1, -1].forEach(s => { // the pieces that frame her face
        lock([[s * .365, .12, .16], [s * .418, -.10, .165], [s * .405, bob ? -.26 : -.36, .155], [s * (bob ? .345 : .375), bob ? -.45 : -.66, .165]], .070, .042, bob ? hh : hw, [s, 0, .45]);
        lock([[s * .385, .10, .06], [s * .432, -.12, .06], [s * .415, bob ? -.27 : -.42, .04], [s * (bob ? .35 : .37), bob ? -.47 : -.76, .05]], .085, .045, bob ? hh : hw, [s, 0, .1]);
      });
    }
    const tie = (x, y, z, r, cc = '#ff6fb5') => M.add(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [x + r * sin(a), y, z + r * cos(a)]; }), .020, { n: 10, m: 24, up: [0, 1, 0] }), cc, { m, w: hh });
    if (tied) [1, -1].forEach(s => lock([[s * .335, .13, .20], [s * .372, .0, .205], [s * .372, -.10, .20], [s * .352, -.19, .21]], .022, .014, hh, [s, 0, .5]));
    if (style === 'pony') {
      const tw = q => { const y = q[1] - HC[1], a = smooth(.24, .10, y), b = smooth(-.02, -.22, y); return [[IX.head, q[2] > -.36 && y > .22 ? 1 : 0], [IX.t1, 1 - a], [IX.t2, a * (1 - b)], [IX.t3, b]]; };
      [[0, 0, 1], [.085, .01, .9], [-.085, .01, .9], [0, .05, .86]].forEach(([dx, dz, k]) => M.add(tube([[0, .27, -.30], [dx * .6, .33, -.44], [dx, .20, -.55 - dz], [dx * 1.2, -.08, -.55 - dz], [dx * .9, -.40 * k, -.47 - dz]], t => { const g = .035 + .075 * sin(Math.min(1, t * 1.35) * PI * .5) * (1 - Math.pow(t, 4)); return [g, g * .85]; }, { n: 14, m: 22, up: [0, 0, 1] }), (q, uv) => uv[1] > .85 ? lo : uv[1] > .27 && uv[1] < .34 ? glow : c, { m, w: tw }));
      M.add(K.ball(.062, .062, .05, 16), '#ff6fb5', { m: m.clone().multiply(mat(0, .285, -.355)), w: hh });
    }
    if (style === 'buns') [1, -1].forEach(s => { M.add(surf(28, 18, (u, v) => { const a = v * PI, t = u * TAU, r = .128 + .008 * cos(t * 5 + v * 9); return [r * sin(a) * sin(t), r * .95 * cos(a), r * sin(a) * cos(t)]; }), (q, uv) => q[1] > HC[1] + .47 && q[1] < HC[1] + .50 ? glow : c, { m: m.clone().multiply(mat(s * .262, .385, -.05, 0, 0, -s * .5)), w: hh }); M.add(tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [.088 * sin(a), 0, .088 * cos(a)]; }), .018, { n: 8, m: 24, up: [0, 1, 0] }), '#ff6fb5', { m: m.clone().multiply(mat(s * .215, .300, -.05, 0, 0, -s * .5)), w: hh }); });
    // her bow
    if (!tied && !noBow) tailorBow(M, mat(.235, .325, .175, -.42, .42, -.48), .135);
    return M.geo();
  }
  function tailorBow(M, bm, s) { const T = tailor(M); T.bow('head', mat(0, HC[1] - 1.14, 0).multiply(bm), s, '#ff8fc7', '#e85fa6'); }
  K.HAIR_ORDER = ['long', 'pony', 'buns', 'bob'];

  // finished shapes are kept, so putting something on again is instant
  const shapes = new Map();
  const shape = (key, make) => { let g = shapes.get(key); if (g) shapes.delete(key); else g = make(); shapes.set(key, g); if (shapes.size > 26) { const k = shapes.keys().next().value; shapes.get(k).dispose(); shapes.delete(k); } return g; };

  /* ---------- the girl ---------- */
  K.Girl = class {
    constructor() {
      this.group = new THREE.Group(); this.root = new THREE.Group(); this.group.add(this.root);
      this.bones = BONES.map(([n, p, l, rz]) => { const b = new Bone(); b.name = n; b.position.set(...l); b.rotation.z = rz || 0; return b; });
      this.B = {}; BONES.forEach(([n, p], i) => { this.B[n] = this.bones[i]; (p ? this.B[p] : this.root).add(this.bones[i]); });
      this.root.updateMatrixWorld(true);
      this.skel = new THREE.Skeleton(this.bones);
      const c = h => ({ value: new Color(h).convertLinearToSRGB() });
      this.U = { uGaze: { value: new THREE.Vector2() }, uBlink: { value: 0 }, uHappy: { value: 0 }, uSmile: { value: .8 }, uOpen: { value: 0 }, uWide: { value: .4 }, uBrow: { value: 0 }, uTilt: { value: 0 }, uPout: { value: 0 }, uIris: c('#7a4a2a'), uHairC: c('#4a2f22'), uLip: c('#ff7f9f'), uCheek: c('#ff8fa8'), uLid: c('#f58fb0'), uLidA: { value: .34 } };
      this.fm = faceMat(this.U);
      this.look = { outfit: 'heart', hair: 'long', hairColor: '#7a4b2a', skin: '#f9d0b4', eyes: '#7a4a2a' };
      this.pos = new Vector3(0, 0, .6); this.yaw = 0; this.turn = null; this.vel = 0; this.t = 0; this.act = null; this.phase = 0; this.blinkAt = 2; this.face = { smile: .8, open: 0, happy: 0, wide: .4, brow: 0, tilt: 0, pout: 0, shut: 0 };
      this.lookAt = null; this.gaze = null; this.hs = { x: 0, z: 0, vx: 0, vz: 0 }; this.lift = 0; this.tgt = {}; this.cur = {}; this.talk = 0; this.hold = null; this.spinA = 0;
      BONES.forEach(([n, , , rz]) => { this.cur[n] = [0, 0, rz || 0]; });
      this.build();
    }
    build(what = 'all') {
      const L = this.look, put = (key, geo, mat) => {
        if (this[key]) { this[key].forEach(m => this.root.remove(m)); }
        this[key] = [mat, K.MAT.ink].map((mt, i) => { const m = new THREE.SkinnedMesh(geo, mt); m.bind(this.skel, new Matrix4()); m.frustumCulled = false; m.castShadow = !i; this.root.add(m); return m; });
      };
      if (what === 'all' || what === 'body') put('mBody', shape(['body', L.outfit, L.skin].join(), () => { const M = new K.Mesher(); skinBody(M, L.skin, UNDER[L.outfit] || '#ffffff'); OUTFITS[L.outfit](tailor(M)); return M.geo(); }), K.MAT.toon);
      if (what === 'all' || what === 'head') { put('mHead', shape('head' + L.skin, () => headGeo(L.skin)), this.fm); this.U.uCheek.value.set(K.mix(L.skin, '#ff4f78', .55)).convertLinearToSRGB(); this.U.uLip.value.set(K.mix(L.skin, '#ff3f74', .62)).convertLinearToSRGB(); this.U.uIris.value.set(L.eyes).convertLinearToSRGB(); }
      if (what === 'all' || what === 'hair') { put('mHair', shape(['hair', L.hair, L.hairColor, L.outfit === 'gown'].join(), () => hairGeo(L.hair, L.hairColor, L.outfit === 'gown')), K.MAT.toon); this.U.uHairC.value.set(K.mix(L.hairColor, '#2a1522', .45)).convertLinearToSRGB(); }
    }
    set(k, v) { if (this.look[k] === v) return; const crown = k === 'outfit' && (this.look[k] === 'gown') !== (v === 'gown'); this.look[k] = v; if (crown) this.build('hair'); if (k === 'skin') { this.build('body'); this.build('head'); } else this.build(k === 'outfit' ? 'body' : k === 'eyes' ? 'head' : 'hair'); }
    do(name, ms, o = {}) { this.act = { name, t: 0, d: ms / 1000, o }; }
    get busy() { return !!this.act; }

    /* ---------- moving ---------- */
    pose(dt) {
      const t = this.t, P = this.tgt, v = this.vel, w = clamp(v / .9), F = { smile: .8, open: 0, happy: 0, wide: .4, brow: 0, tilt: 0, pout: 0, shut: 0 };
      const s = (n, x = 0, y = 0, z = 0) => { P[n] = [x, y, z]; };
      const br = sin(t * 2.1), sway = sin(t * .8);
      let lift = 0, k = 11, headAdd = [0, 0, 0];
      // standing: breathing, weight moving from foot to foot
      s('hips', 0, 0, sway * .025); s('spine', .02 + br * .012, 0, -sway * .03); s('chest', br * .015, 0, -sway * .02); s('neck'); s('head');
      s('armL', .04 + br * .02, 0, .26 + br * .02); s('armR', .04 - br * .02, 0, -.26 - br * .02); s('foreL', -.28); s('foreR', -.28); s('handL', -.08); s('handR', -.08);
      s('legL', 0, 0, .03 - sway * .025); s('legR', 0, 0, -.03 - sway * .025); s('shinL', .03); s('shinR', .03); s('footL'); s('footR');
      if (w > .02) { // walking
        this.phase += dt * v * 7.2; const f = this.phase, a = .62 * w, S = sin(f);
        s('legL', -S * a, 0, .02); s('legR', S * a, 0, -.02);
        s('shinL', Math.max(0, cos(f)) * 1.0 * w + .06); s('shinR', Math.max(0, -cos(f)) * 1.0 * w + .06);
        s('footL', -.12 * cos(f) * w); s('footR', .12 * cos(f) * w);
        s('armL', S * .6 * w, 0, .24); s('armR', -S * .6 * w, 0, -.24); s('foreL', -.45 - .2 * S * w); s('foreR', -.45 + .2 * S * w);
        s('hips', .03, S * .10 * w, cos(f) * .03 * w); s('chest', .03, -S * .13 * w, 0); headAdd = [-.03, S * .04, sin(f) * .02];
        lift = Math.abs(cos(f)) * .028 * w - .010 * w; k = 20; F.smile = .95;
      }
      const A = this.act;
      if (A) {
        A.t += dt; const q = A.t, e = Math.min(1, q / .18, (A.d - q) / .22), n = A.name;
        k = 15;
        if (n === 'wave') { s('armR', -.15, 0, -2.45); s('foreR', -.25, 0, sin(q * 13) * .5); s('handR', 0, 0, sin(q * 13 - .6) * .35); headAdd = [0, 0, .10 * sin(q * 5)]; F.smile = 1; F.open = .55; F.wide = .7; F.brow = .8; }
        if (n === 'giggle') { const j = sin(q * 26) * .035; s('armL', -.85, 0, -.10); s('armR', -.85, 0, .10); s('foreL', -1.45, 0, -.55); s('foreR', -1.45, 0, .55); s('spine', .16 + j, 0, sin(q * 7) * .10); s('chest', .08 + j, 0, sin(q * 7 + .5) * .08); s('legL', -.10, 0, -.05); s('legR', -.10, 0, .05); s('shinL', .25); s('shinR', .25); headAdd = [-.14, 0, sin(q * 7) * .12]; lift = Math.abs(sin(q * 13)) * .012 - .008; F.happy = 1; F.shut = 1; F.smile = 1; F.open = .75 + .25 * sin(q * 20); F.wide = .9; F.brow = .9; k = 20; }
        if (n === 'pat') { s('armL', -.25, 0, .16); s('armR', -.25, 0, -.16); s('foreL', -.9, 0, -.7); s('foreR', -.9, 0, .7); headAdd = [.10, 0, sin(q * 3) * .14]; F.shut = 1; F.happy = .9; F.smile = 1; F.wide = .55; }
        if (n === 'boop') { headAdd = [-.16 * Math.exp(-q * 3), 0, 0]; F.pout = q < .7 ? 1 : 0; F.brow = 1; F.open = q < .7 ? .3 : 0; this.cross = q < .8 ? 1 : 0; }
        if (n === 'jump') { const p = clamp((q - .16) / .5), up = p > 0 && p < 1; lift = up ? 4 * p * (1 - p) * (A.o.h || .32) : -.05; const c = up ? .15 : 1; s('legL', -.55 * c, 0, .05 + (up ? .2 : 0)); s('legR', -.55 * c, 0, -.05 - (up ? .2 : 0)); s('shinL', 1.0 * c); s('shinR', 1.0 * c); s('armL', up ? -.3 : .5, 0, up ? 2.3 : .3); s('armR', up ? -.3 : .5, 0, up ? -2.3 : -.3); s('foreL', -.2); s('foreR', -.2); s('spine', up ? -.05 : .2); F.open = .8; F.smile = 1; F.wide = .8; F.brow = 1; k = 24; }
        if (n === 'bounce') { const f = q * 5.2, up = Math.abs(sin(f)); lift = up * .46 * e; s('legL', -.5 * (1 - up), 0, .06 + up * .22); s('legR', -.5 * (1 - up), 0, -.06 - up * .22); s('shinL', .9 * (1 - up) + .2); s('shinR', .9 * (1 - up) + .2); s('armL', -.2, 0, .6 + up * 1.7); s('armR', -.2, 0, -.6 - up * 1.7); F.open = .55 + .4 * up; F.smile = 1; F.wide = .9; F.happy = 1; F.shut = up > .6 ? 1 : 0; F.brow = 1; k = 24; }
        if (n === 'dance') {
          const b = q * PI * 2 * 1.0, m = Math.floor(q / 2) % 3, h = sin(b), h2 = sin(b * 2);
          s('hips', 0, 0, h * .13); s('spine', 0, h * .15, -h * .12); s('chest', 0, h * .12, -h * .08); lift = Math.abs(h2) * .03 - .02;
          s('legL', -.12 - .22 * Math.max(0, h), 0, .06 - h * .10); s('legR', -.12 - .22 * Math.max(0, -h), 0, -.06 - h * .10); s('shinL', .22 + .45 * Math.max(0, h)); s('shinR', .22 + .45 * Math.max(0, -h));
          if (m === 0) { s('armL', -.3, 0, 1.9 + h * .5); s('armR', -.3, 0, -1.9 + h * .5); s('foreL', -.5, 0, .3); s('foreR', -.5, 0, -.3); }
          if (m === 1) { s('armL', -1.1, 0, .25 + h * .3); s('armR', -1.1, 0, -.25 + h * .3); s('foreL', -1.25 + h2 * .4, 0, 0); s('foreR', -1.25 - h2 * .4, 0, 0); }
          if (m === 2) { s('armL', -.2, 0, h > 0 ? 2.5 : .7); s('armR', -.2, 0, h > 0 ? -.7 : -2.5); s('foreL', -.3, 0, h > 0 ? 0 : -1.4); s('foreR', -.3, 0, h > 0 ? 1.4 : 0); }
          headAdd = [Math.abs(h2) * .06, 0, h * .14]; F.smile = 1; F.open = m === 1 ? .2 : .6; F.wide = .85; F.brow = .7; F.happy = 1; F.shut = m === 1 ? 1 : 0; k = 16;
        }
        if (n === 'twirl') { this.spinA = smooth(0, 1, q / (A.d * .8)) * TAU; s('armL', -.1, 0, 1.25); s('armR', -.1, 0, -1.25); s('foreL', -.2); s('foreR', -.2); s('legR', -.25); s('shinR', .7); lift = sin(clamp(q / (A.d * .8)) * PI) * .06; F.smile = 1; F.open = .5; F.wide = .8; F.happy = 1; F.shut = q < A.d * .7 ? 1 : 0; k = 16; }
        if (n === 'kick') { const p = clamp((q - .25) / .25); s('legR', q < .28 ? .6 : lerp(.6, -1.15, p) * (q > .75 ? 0 : 1), 0, -.02); s('shinR', q < .28 ? 1.0 : .1); s('armL', -.4, 0, .9); s('armR', .4, 0, -.9); s('spine', .06); F.open = .5; F.smile = 1; F.brow = .8; k = 22; }
        if (n === 'reach') { s('armR', -1.5, 0, -.1); s('foreR', -.25); s('armL', -1.5, 0, .1); s('foreL', -.25); s('spine', .12); F.smile = 1; F.brow = .6; }
        if (n === 'cheer') { const u = Math.abs(sin(q * 7)); lift = u * .10; s('armL', -.2, 0, 2.6 - u * .2); s('armR', -.2, 0, -2.6 + u * .2); s('foreL', -.2, 0, -.2); s('foreR', -.2, 0, .2); s('legL', -.2 * (1 - u), 0, .06); s('legR', -.2 * (1 - u), 0, -.06); s('shinL', .4 * (1 - u)); s('shinR', .4 * (1 - u)); F.happy = 1; F.shut = 1; F.smile = 1; F.open = .9; F.wide = 1; F.brow = 1; k = 20; }
        if (n === 'curl') { s('armL', -.5, 0, .5); s('armR', -.5, 0, -.5); s('foreL', -2.3, 0, -.2); s('foreR', -2.3, 0, .2); headAdd = [0, 0, sin(q * 4) * .16]; F.smile = 1; F.shut = q < 1 ? 1 : 0; F.happy = 1; F.wide = .6; }
        if (n === 'think') { s('armR', -.5, 0, -.42); s('foreR', -2.3, 0, .2); s('armL', -.35, 0, .10); s('foreL', -1.25, 0, -.95); headAdd = [-.08, .16, .12]; F.smile = .5; F.brow = .8; F.tilt = -.2; F.wide = .15; this.up = 1; }
        if (q >= A.d) { this.act = null; this.spinA = 0; this.cross = 0; this.up = 0; const d = A.o.done; if (d) d(); }
      }
      if (this.hold && !(A && /wave|jump|bounce|cheer|kick|twirl|dance|reach/.test(A.name))) { // cuddling something
        const sq = this.hugT > 0 ? 1 : 0; if (this.hugT > 0) this.hugT -= dt;
        s('armL', -.86 - .1 * sq, 0, .02); s('armR', -.86 - .1 * sq, 0, -.02); s('foreL', -1.12 - .22 * sq, 0, -.62); s('foreR', -1.12 - .22 * sq, 0, .62);
        if (sq) { headAdd = [.18, 0, sin(t * 5) * .10]; F.shut = 1; F.happy = 1; F.smile = 1; F.wide = .7; }
      }
      // her head and eyes follow you
      let yaw = 0, pit = 0;
      if (this.lookAt) { const h = this.headPos(), d = this.lookAt.clone().sub(h); yaw = Math.atan2(d.x, d.z) - this.yaw - this.spinA; while (yaw > PI) yaw -= TAU; while (yaw < -PI) yaw += TAU; pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (Math.abs(yaw) > 2.2) yaw = 0; }
      const hy = clamp(yaw, -.85, .85) * (w > .3 ? .5 : 1), hp = clamp(pit, -.45, .4);
      P.neck[1] += hy * .35; P.head[1] += hy * .6; P.head[0] += -hp * .65 + headAdd[0]; P.head[1] += headAdd[1]; P.head[2] += headAdd[2] + sway * .02;
      const g = this.U.uGaze.value, gx = this.up ? .012 : clamp((yaw - hy * .95) * .05, -.018, .018), gy = this.up ? .020 : clamp((pit - hp * .65) * .05, -.014, .014);
      g.x = damp(g.x, gx + (this.idleG ? this.idleG[0] : 0), 14, dt); g.y = damp(g.y, gy + (this.idleG ? this.idleG[1] : 0), 14, dt);
      for (const n in P) { const c = this.cur[n], q = P[n]; for (let i = 0; i < 3; i++) c[i] = damp(c[i], q[i], k, dt); this.B[n].rotation.set(c[0], c[1], c[2]); }
      this.lift = A && /bounce|jump|cheer/.test(A.name) ? lift : damp(this.lift, lift, 22, dt);
      // face
      const f = this.face; for (const n in F) f[n] = damp(f[n], F[n], n === 'open' ? 24 : 14, dt);
      this.blinkAt -= dt; if (this.blinkAt < -.16) this.blinkAt = rnd(1.8, 4.6);
      const bl = this.blinkAt < 0 ? 1 - Math.abs(this.blinkAt + .08) / .08 : 0, U = this.U;
      U.uBlink.value = Math.max(clamp(bl), smooth(.1, .9, f.shut)); U.uHappy.value = f.shut > .1 ? f.happy : 0; U.uSmile.value = f.smile; U.uOpen.value = f.open; U.uWide.value = f.wide; U.uBrow.value = f.brow; U.uTilt.value = f.tilt; U.uPout.value = f.pout;
    }
    headPos() { return new Vector3(this.pos.x, this.pos.y + 1.45, this.pos.z); }
    update(dt) {
      this.t += dt; const x0 = this.pos.x, z0 = this.pos.z;
      // walk to where she is going
      let want = 0;
      if (this.goal) {
        const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, d = Math.hypot(dx, dz);
        if (d < .04) { const g = this.goal; this.goal = null; this.turn = g.yaw != null ? g.yaw : 0; if (g.done) g.done(); }
        else { const a = Math.atan2(dx, dz); this.turn = a; let da = a - this.yaw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const face = Math.max(0, cos(da)); want = Math.min(this.goal.run ? 2.1 : 1.35, .25 + d * 3) * (face > .3 ? 1 : .05); }
      }
      this.vel = damp(this.vel, want, want > this.vel ? 7 : 14, dt);
      if (this.goal && this.vel > .01) { const dx = this.goal.x - this.pos.x, dz = this.goal.z - this.pos.z, d = Math.hypot(dx, dz) || 1, st = Math.min(d, this.vel * dt); this.pos.x += dx / d * st; this.pos.z += dz / d * st; }
      let dy = 0;
      if (this.turn != null) { let da = this.turn - this.yaw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; dy = da * (1 - Math.exp(-9 * dt)); this.yaw += dy; }
      const oy = this.group.position.y;
      this.pose(dt);
      this.group.position.set(this.pos.x, this.pos.y + this.lift, this.pos.z); this.group.rotation.y = this.yaw + this.spinA;
      // springy hair
      const h = this.hs, vy = dt ? (this.group.position.y - oy) / dt : 0, sp = dt ? Math.hypot(this.pos.x - x0, this.pos.z - z0) / dt : 0, yr = dt ? (dy / dt + (this.act && this.act.name === 'twirl' ? 7 * sin(clamp(this.act.t / (this.act.d * .8)) * PI) : 0)) : 0, c = this.cur;
      const tx = sp * .16 + clamp(-vy * .16, -.12, .5) - (c.head[0] + c.neck[0] + c.chest[0] + c.spine[0]) * .55 + sin(this.t * 1.3) * .012 + Math.abs(yr) * .035, tz = clamp(-yr * .05, -.35, .35) - (c.head[2] + c.spine[2] + c.chest[2]) * .7;
      const n = Math.max(1, Math.ceil(dt / .012)), sdt = dt / n; for (let i = 0; i < n; i++) { h.vx += ((tx - h.x) * 90 - h.vx * 9) * sdt; h.x += h.vx * sdt; h.vz += ((tz - h.z) * 90 - h.vz * 9) * sdt; h.z += h.vz * sdt; }
      const hx = clamp(h.x, -.07, .8), hz = clamp(h.z, -.5, .5);
      ['h1', 'h2', 'h3'].forEach((b, i) => this.B[b].rotation.set(hx * [.45, .5, .55][i], 0, hz * [.4, .5, .6][i]));
      ['t1', 't2', 't3'].forEach((b, i) => this.B[b].rotation.set(clamp(h.x, -.25, .9) * [.5, .6, .7][i], 0, hz * [.7, .8, .9][i]));
    }
  };
})();
