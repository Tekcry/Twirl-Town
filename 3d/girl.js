/* Twirl Town 3D - the girl: bones, body, drawn-on face, hair, outfits and how she moves */
'use strict';
(function () {
  const K = window.K3, { TAU, clamp, lerp, smooth, damp, rnd, pick, mat, surf, ball, tube, table } = K;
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
    ['wl', 'chest', [.03, .02, -.125]], ['wr', 'chest', [-.03, .02, -.125]], 
  ];
  // every finger has its own two joints: f = at the knuckle, g = in the middle; thm, thn = the thumb
  const FING = [[.023, .040], [.0075, .046], [-.0085, .043], [-.023, .034]]; // pointing finger first: where it sits, how long it is
  ['L', 'R'].forEach(S => { const d = S === 'L' ? 1 : -1; FING.forEach(([z, l], i) => { BONES.push(['f' + S + i, 'hand' + S, [0, -.055, z * .92]], ['g' + S + i, 'f' + S + i, [-d * .003, -.003 - l * .5, z * .13]]); }); BONES.push(['thm' + S, 'hand' + S, [0, -.018, .024]], ['thn' + S, 'thm' + S, [-d * .004, -.018, .020]]); });
  /* soft things hang on little chains of bones that soft.js swings: her hair (7 strands round the back), a skirt (8 round her waist), a cape, a scarf, long ears, a ponytail.
     nodes = where the joints are, measured from the bone the chain hangs on; the last one is only its end */
  const HAIR = Array.from({ length: 7 }, (_, i) => 1.15 + i * (TAU - 2.3) / 6), KILT = [[.70, .135], [.54, .205], [.36, .25], [.14, .28]], CH = [];
  const chain = (kind, name, parent, nodes, o = {}) => { nodes.slice(0, -1).forEach((p, i) => { const q = i ? nodes[i - 1] : [0, 0, 0]; BONES.push([name + i, i ? name + (i - 1) : parent, p.map((v, k) => v - q[k])]); }); CH.push(Object.assign({ kind, parent, nodes, names: nodes.slice(0, -1).map((_, i) => name + i) }, o)); };
  HAIR.forEach((a, i) => chain('hair', 'h' + i, 'head', [.26, .08, -.10, -.28, -.46, -.66].map(y => [sin(a) * .385, y, cos(a) * .355]), { az: a }));
  for (let i = 0; i < 8; i++) chain('kilt', 'k' + i, 'hips', KILT.map(([y, r]) => [sin(i * PI / 4) * r, y - .62, cos(i * PI / 4) * r * .92]), { az: i * PI / 4, i });
  chain('cape', 'c', 'chest', [[0, .14, -.10], [0, -.10, -.225], [0, -.36, -.27], [0, -.62, -.31]]); chain('scarf', 's', 'chest', [[.035, .155, .112], [.050, .065, .126], [.062, -.03, .130]]);
  [1, -1].forEach(d => chain('ears', d > 0 ? 'eL' : 'eR', 'head', [[d * .155, .79, .02], [d * .165, .92, .015], [d * .175, 1.06, 0]])); chain('tail', 't', 'head', [[0, .62, -.30], [0, .38, -.42], [0, .12, -.42], [0, -.12, -.36]]);
  const IX = {}; BONES.forEach((b, i) => { IX[b[0]] = i; });
  const REST = {}; BONES.forEach(([n, p, l, rz]) => { const m = mat(l[0], l[1], l[2], 0, 0, rz || 0); REST[n] = p ? REST[p].clone().multiply(m) : m; });
  const HC = [0, 1.50, 0]; // middle of the head

  /* ---------- body surfaces ---------- */
  const TORSO = table([[.535, .02, .02, 0], [.555, .085, .075, 0], [.60, .128, .104, 0], [.67, .130, .102, 0], [.76, .113, .090, .002], [.86, .116, .090, .004], [.95, .120, .086, .002], [.995, .118, .078, 0], [1.020, .110, .070, -.002], [1.040, .086, .060, -.005], [1.056, .060, .050, -.007], [1.074, .0445, .0435, -.007], [1.11, .0405, .0405, -.004], [1.22, .043, .043, 0]]);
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
  const armF = (S, prof) => { const p = new Vector3(), M = armM(S), z = S === 'L' ? 1 : -1; return (u, v) => { const [s, e] = prof(v), r = Math.max(.002, (ARMR(s)[0] + e) * Math.sqrt(clamp((s + .052) / .075))), a = u * TAU * z; p.set(r * sin(a), -s, r * cos(a)).applyMatrix4(M); return [p.x, p.y, p.z]; }; };
  const legF = (S, prof) => { const x0 = S === 'L' ? .072 : -.072; return (u, v) => { const [s, e] = prof(v), [a, b] = LEGR(s), t = u * TAU; return [x0 + (a + e) * sin(t), .60 - s, (b + e) * cos(t)]; }; };
  const rows = n => Array.from({ length: n + 1 }, (_, i) => i / n);
  const plain = (s0, s1) => v => [lerp(s0, s1, v), 0];

  /* ---------- body skin ---------- */
  function skinBody(M) {
    const c = '@3', c4 = '@4';
    M.add(surf(28, 40, torsoF(.535, 1.22)), c, { w: wTorso });
    ['L', 'R'].forEach(S => {
      M.add(surf(14, 18, armF(S, plain(-.03, .37))), c, { w: wArm(S) });
      M.add(surf(16, 20, legF(S, plain(-.05, .53))), c, { w: wLeg(S) });
      const d = S === 'L' ? 1 : -1, H = 'hand' + S, at = (p, m, k = c, line = 1, bn = H) => M.add(p, k, { m: REST[H].clone().multiply(m || mat()), w: typeof bn === 'string' ? only(bn) : bn, line }), hi = REST[H].clone().invert(), hv = new Vector3(), two = (a, b, f) => q => { const k = f(hv.set(...q).applyMatrix4(hi)); return [[IX[a], 1 - k], [IX[b], k]]; };
      at(surf(16, 10, (u, v) => { const t = v * PI, a = u * TAU; return [.0195 * sin(t) * sin(a), -.032 + .042 * cos(t), .034 * sin(t) * cos(a) * (1 - .10 * cos(t))]; }));
      FING.forEach(([z, l], i) => { at(tube([[0, -.055, z * .92], [-d * .003, -.058 - l * .5, z * 1.05], [-d * .012, -.056 - l, z * 1.08]], t => .0098 - .0012 * t, { n: 8, m: 9 }), null, c, 1, two('f' + S + i, 'g' + S + i, p => smooth(-.052 - l * .5, -.064 - l * .5, p.y))); at(ball(.0035, .0085, .0068, 8), mat(d * -.0035, -.0555 - l, z * 1.08, 0, 0, d * -.2), c4, 0, 'g' + S + i); }); // little nails
      at(tube([[0, -.018, .024], [-d * .004, -.036, .044], [-d * .010, -.058, .050]], t => .0112 - .0015 * t, { n: 8, m: 8 }), null, c, 1, two('thm' + S, 'thn' + S, p => smooth(.020, .034, Math.hypot(p.x, p.y + .018, p.z - .024)))); at(ball(.006, .009, .004, 8), mat(-d * .010, -.060, .0595), c4, 0, 'thn' + S);
      M.add(surf(18, 12, (u, v) => { const a = v * PI, t = u * TAU, z = sin(a) * cos(t); return [.040 * sin(a) * sin(t), Math.max(-.05, .042 * cos(a) - .018), .030 + z * .072]; }), c, { m: REST['foot' + S], w: only('foot' + S) });
    });
  }
  /* ---------- nails from the salon: each with its own colour, picture and gem. 0-3 fingers and 4 thumb on the left, 5-9 on the right ---------- */
  K.NAIL_SHAPES = ['round', 'square', 'almond', 'long']; K.NAIL_ART = ['tip', 'stripes', 'dots', 'hearts', 'stars', 'flowers', 'fade', 'rainbow', 'bow', 'smile']; K.NAIL_GEMS = ['pearl', 'gem', 'heart', 'star', 'trio'];
  const NP = new Vector3(), pw = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k), lum = h => { const c = new THREE.Color(h); return c.r * .3 + c.g * .59 + c.b * .11; };
  K.nailAt = i => { const S = i < 5 ? 'L' : 'R', d = S === 'L' ? 1 : -1, k = i % 5, H = REST['hand' + S].clone(); if (k === 4) return { b: 'thn' + S, d, m: H.multiply(mat(-d * .010, -.060, .0610)).multiply(mat(0, 0, 0, 0, -d * PI / 2, 0)), t: 1 }; const [z, l] = FING[k]; return { b: 'g' + S + k, d, m: H.multiply(mat(d * -.0030, -.0555 - l, z * 1.08, 0, 0, d * -.2)) }; };
  K.nailGeo = (M, i, q, shape, own) => {
    const W = '#ffffff', { flat } = K, N = K.nailAt(i), d = N.d, w = own ? undefined : only(N.b); if (own) N.m = new Matrix4(); const [col, art, gem] = q, sh = Math.max(0, K.NAIL_SHAPES.indexOf(shape)), w0 = N.t ? .0072 : .0080, lt = lum(col) > .55, ac = lt ? '#ff4f9b' : W, RB = ['#ff5e7e', '#ffb04a', '#ffe066', '#69db7c', '#5aa9ff', '#a77bff'];
    const L = [.0100, .0112, .0100, .0112][sh], T = [.0100, .0116, .0178, .0190][sh], wd = (y, r) => sh === 0 ? r : sh === 1 ? pw(r, .38) : sh === 2 ? r * (y < 0 ? 1 - .10 * y * y : 1) : (y < 0 ? pw(r, .34) * (1 + .22 * y) : r);
    const c = art === 'tip' ? (p, uv) => uv[1] > .66 ? (lt ? '#ff8fc7' : W) : col : art === 'stripes' ? (p, uv) => Math.floor(uv[1] * 9) % 2 ? ac : col : art === 'fade' ? (p, uv) => K.mix(col, ac, smooth(.35, .85, uv[1])) : art === 'rainbow' ? (p, uv) => RB[Math.min(5, Math.floor(uv[1] * 6))] : col;
    M.add(surf(12, 18, (u, v) => { const t = v * PI, a = u * TAU, y = cos(t), r = sin(t); return [d * .0052 * pw(r, .7) * sin(a), y > 0 ? L * (sh === 1 || sh === 3 ? pw(y, .7) : y) : T * (sh === 1 || sh === 3 ? pw(y, .62) : y), w0 * wd(y, r) * cos(a)]; }), c, { m: N.m, w, line: 0 });
    // small pictures and gems lie on top; the hand is held up, so the tip is their top
    const on = (y, z, s, x = .0046) => N.m.clone().multiply(mat(d * x, y, z)).multiply(mat(0, 0, 0, 0, d * PI / 2, 0)).multiply(mat(0, 0, 0, 0, 0, PI)).multiply(mat(0, 0, 0, 0, 0, 0, s)), put = (p, k, y, z, s, x) => M.add(p, k, { m: on(y, z, s, x), w, line: 0 }), my = -(T - L) * .4 - .0008;
    if (art === 'dots') [[.0045, -.0028], [.0045, .0028], [0, 0], [-.0046, -.0028], [-.0046, .0028]].forEach(([y, z]) => put(ball(.00125, .00125, .0008, 7), ac, y + my, z, 1, .0050)); if (art === 'hearts') put(flat('heart', .0100, .0012), lt ? '#ff2f7e' : '#ff8fc7', my, 0, 1); if (art === 'stars') put(flat('star', .0112, .0012), '#ffd24a', my, 0, 1); if (art === 'flowers') { put(flat('flower', .0110, .0012), ac, my, 0, 1); put(ball(.0017, .0017, .0008, 8), '#ffd24a', my, 0, 1, .0056); }
    if (art === 'bow') { [-1, 1].forEach(s => put(ball(.0030, .0024, .0010, 8), ac, my, s * .0030, 1, .0050)); put(ball(.0014, .0014, .0012, 7), '#ffd24a', my, 0, 1, .0056); } if (art === 'smile') { put(ball(.0052, .0052, .0008, 12), '#ffe066', my, 0, 1, .0050); [-1, 1].forEach(s => put(ball(.0008, .0011, .0005, 6), '#3a2430', my - .0014, s * .0018, 1, .0060)); put(tube([[-.0022, .0006, 0], [0, -.0012, 0], [.0022, .0006, 0]], .0005, { n: 5, m: 6 }), '#3a2430', my + .0010, 0, 1, .0060); }
    const gy = .0058; if (gem === 'pearl') put(ball(.0024, .0024, .0020, 10), '#fff6ec', gy, 0, 1, .0052); if (gem === 'gem') { put(ball(.0030, .0030, .0020, 5), '#4fd8ff', gy, 0, 1, .0052); put(ball(.0010, .0010, .0008, 6), W, gy - .0008, -.0008, 1, .0070); } if (gem === 'heart') put(flat('heart', .0072, .0022), '#ff2f6e', gy, 0, 1, .0054); if (gem === 'star') put(flat('star', .0076, .0022), '#ffcf3a', gy, 0, 1, .0054); if (gem === 'trio') [[-.0036, '#ff8fc7'], [0, '#fff6ec'], [.0036, '#8fd8ff']].forEach(([z, k]) => put(ball(.0016, .0016, .0015, 8), k, gy, z, 1, .0050));
  };
  K.nailsOf = L => L.nails ? L.nails.n : Array.from({ length: 10 }, () => [L.nail, null, null]);
  // a skirt follows the chains round her waist
  const wKilt = q => { const y = q[1], a = smooth(.75, .63, y), b = smooth(.60, .48, y), c = smooth(.42, .30, y), t = (Math.atan2(q[0], q[2]) / (PI / 4) + 8) % 8, i = Math.floor(t) % 8, f = t - Math.floor(t), j = (i + 1) % 8, r = [[IX.hips, 1 - a]]; [[0, a * (1 - b)], [1, b * (1 - c)], [2, c]].forEach(([k, w]) => { r.push([IX['k' + i + k], w * (1 - f)], [IX['k' + j + k], w * f]); }); return r; };
  K.TORSO = TORSO;
  const BODY = { KILT, wKilt, IX, REST, TORSO, LEGR, ARMR, torsoF, wTorso, armF, legF, wArm, wLeg, only, HC };
  const tailor = K.tailorKit(BODY); K.setWeights(BODY); K.BODY = BODY;
  // what she always wears underneath: shorts, and a vest when nothing covers her top
  const under = (M, vest) => { const T = tailor(M); T.torso(.537, .75, .008, '@4', { line: 0 }); T.legs(-.06, .095, .008, '@4'); if (vest) { T.torso(.66, 1.03, .010, '@4', { scoop: .04 }); T.band(.665, .012, .006, '@2', .005); } };

  /* ---------- head and drawn-on face ---------- */
  const headP = (d, g = 1) => { // direction -> point on the head
    let [x, y, z] = d; const lo = Math.max(0, -y), n = lo * lo;
    const cheek = Math.exp(-Math.pow((y + .34) / .30, 2)) * Math.max(0, z + .25);
    const jaw = .15 * Math.exp(-Math.pow((y + .74) / .26, 2)); return [x * (.375 * (1 - .20 * n + jaw) + .026 * cheek) * g, y * (y > 0 ? .365 : .345) * g, (z * (.345 * (1 - .08 * n + jaw * .6)) + .012 * cheek) * g];
  };
  const dirOf = (az, th) => [sin(th) * sin(az), cos(th), sin(th) * cos(az)];
  /* how far her features stand out of the round head: nose, brows, cheeks, lips and chin. x, y from the middle of her head */
  const HS = K.HS = .52, HEAD_Y = K.HEAD_Y = 1.108, bell = (x, y, cx, cy, sx, sy) => Math.exp(-Math.pow((x - cx) / sx, 2) - Math.pow((y - cy) / sy, 2));
  const relief = K.relief = (x, y) => { const a = Math.abs(x), d = smooth(.05, -.095, y) * (1 - smooth(-.112, -.138, y));
    return .026 * d * Math.exp(-Math.pow(x / lerp(.022, .032, smooth(0, -.10, y)), 2)) + .034 * bell(x, y, 0, -.102, .029, .025) + .019 * bell(a, y, .031, -.113, .016, .016)
      + .008 * bell(x, y, 0, -.200, .10, .050) + .011 * bell(x, y, 0, -.189, .058, .012) + .015 * bell(x, y, 0, -.217, .050, .014) - .007 * bell(x, y, 0, -.246, .06, .013) + .010 * bell(x, y, 0, -.290, .07, .036); };
  const EAR = [[.001, -.020], [.30, -.020], [.48, -.012], [.60, .004], [.72, .014], [.86, .016], [.97, .008], [1.0, -.006], [.90, -.020], [.55, -.034], [.001, -.040]]; // from the hollow, over the rim, round to the back
  function headGeo(M) { const c = '@3', m = mat(...HC), rows = [...Array.from({ length: 9 }, (_, i) => i / 9 * 1.22), ...Array.from({ length: 52 }, (_, i) => 1.22 + i / 52 * 1.44), ...Array.from({ length: 9 }, (_, i) => 2.66 + i / 8 * (PI - 2.66))];
    // most of the points are where her face is
    M.add(surf(100, rows, (u, th) => { const t = u * 2 - 1, az = PI * (.36 * t + .64 * t * t * t), p = headP(dirOf(az, th)); if (p[2] > 0) p[2] += relief(p[0], p[1]) * smooth(.06, .16, p[2]); return p; }), c, { m, w: only('head') });
    [1, -1].forEach(s => M.add(surf(30, EAR.map((_, i) => i), (u, i) => { const [q, z] = EAR[i], a = u * TAU, y = sin(a), lobe = y < 0 ? 1 + .30 * y : 1 + .10 * y; return [.047 * q * cos(a) * lobe, .070 * q * y, z + .010 * y * q]; }), (q, uv) => uv[1] < 3 ? '@3#eab0a4' : c, { m: mat(...HC).multiply(mat(s * .392, -.050, .020, 0, s * 1.18, -s * .06)), w: only('head'), line: .8 }));
  }
  const FACE = `
    uniform vec2 uGaze; uniform float uBlink, uHappy, uSmile, uOpen, uWide, uBrow, uTilt, uPout; uniform vec3 uIris, uHairC, uLip, uCheek, uLid; uniform float uGloss, uShade, uRouge, uLidA, uLipA, uCheekA, uLash, uGrin, uDizzy, uSpin, uFoam, uPuff, uLiner, uDirt[8]; uniform sampler2D uMask; uniform float uPk, uGh, uLashN; uniform vec2 uLashK; uniform vec3 uNew;
    // makeup being put on: how much of it is here already (uGh is the faint hint of where it belongs)
    float sqr(float x) { return x * x; }
    float mk(vec2 q) { return max(smoothstep(.12, .70, texture2D(uMask, q / .72 + .5).r), uGh); }
    varying vec3 vRest;
    float seg(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 q = p - a, d = b - a; float h = clamp(dot(q, d) / dot(d, d), 0., 1.); return length(q - d * h) - mix(r0, r1, h); }
    float gAA, gSh, gHi; float dot2(vec2 a, vec2 s) { a /= s; return exp(-dot(a, a)); } float fill(float d) { return 1. - smoothstep(-gAA, gAA, d); }
    vec4 over(vec4 a, vec3 c, float k) { return vec4(mix(a.rgb, c, k), max(a.a, k)); }
    vec4 face(vec3 q) {
      vec4 o = vec4(0.); gSh = gHi = 0.; if (q.z < .02) return o;
      vec2 p = q.xy; gAA = (fwidth(p.x) + fwidth(p.y)) * .5 + 1e-5; float sd = p.x < 0. ? -1. : 1.;
      float ax0 = abs(p.x);
      // cheeks
      float ck = length((vec2(ax0, p.y) - vec2(.232, -.128)) / mix(vec2(.068, .046), vec2(.086, .062), uRouge)); vec4 cheek = vec4(uCheek, uCheekA * (1. - smoothstep(.10, 1., ck)));
      if (uPk == 2.) { float c1 = .92 * (1. - smoothstep(.10, 1., length((vec2(ax0, p.y) - vec2(.232, -.128)) / vec2(.086, .062)))), k = mk(p); float a = mix(cheek.a, c1, k); cheek = vec4(mix(cheek.rgb, uNew, k), a); } o = vec4(cheek.rgb, cheek.a); o = over(o, uCheek, .20 * dot2(p - vec2(0., -.104), vec2(.026, .022)));
      // nose: light on the ridge and the tip, shade beside it and underneath, two nostrils
      float br = smoothstep(.035, -.02, p.y) * smoothstep(-.112, -.080, p.y);
      gSh += br * (.26 * exp(-sqr((p.x - .034) / .013)) + .10 * exp(-sqr((p.x + .033) / .012))); gSh += .55 * dot2(p - vec2(.004, -.1385), vec2(.040, .0085));
      float wing = abs(length((vec2(ax0, p.y) - vec2(.029, -.112)) / vec2(1., .95)) - .0225) - .0016; gSh += .75 * (1. - smoothstep(-.001, .004, wing)) * smoothstep(.030, .042, ax0) * smoothstep(-.095, -.108, p.y);
      gSh += 1.5 * (1. - smoothstep(.55, 1.15, length((vec2(ax0, p.y) - vec2(.0165 + (p.y + .1275) * .5, -.1275)) / vec2(.0105, .0056))));
      gHi += .50 * dot2(p - vec2(-.007, -.092), vec2(.012, .011)) + .20 * br * exp(-sqr((p.x + .003) / .007)); gSh += .16 * exp(-sqr(p.x / .008)) * smoothstep(-.176, -.166, p.y) * smoothstep(-.142, -.150, p.y);
      // eyes
      vec2 e = vec2(abs(p.x) - .148, p.y + .022); e.y -= e.x * (.10 - uTilt * .15) * (1. - uBlink * 1.9);
      float rx = .073, ryT = .076, ryB = .066, c = mix(-.030, .030, uHappy);
      float hT = mix(ryT, c, uBlink), hB = mix(-ryB, c, uBlink), xx = clamp(1. - e.x * e.x / (rx * rx), 0.0005, 1.), sq = pow(xx, .5);
      float yT = hT * sq, yB = hB * sq, sl = 1. / (rx * rx) * -e.x / sq;
      float dT = (e.y - yT) / min(3.5, sqrt(1. + hT * hT * sl * sl)), dB = (yB - e.y) / min(3.5, sqrt(1. + hB * hB * sl * sl));
      float inside = max(max(dT, dB), abs(e.x) - rx);
      // eyelid colour
      float lid = mix(clamp(1. - max(0., e.y - yT) / .036, 0., 1.), 1. - smoothstep(.026, .058, e.y - yT), uShade) * step(yT, e.y) * (1. - smoothstep(rx * mix(.75, .90, uShade), rx * mix(1.12, 1.34, uShade), abs(e.x - .008 * uShade))); if (uPk == 3.) { float k = mk(vec2(sd * (e.x + .148), e.y - yT)), l1 = (1. - smoothstep(.026, .058, e.y - yT)) * step(yT, e.y) * (1. - smoothstep(rx * .90, rx * 1.34, abs(e.x - .008))); o = over(o, mix(uLid, uNew, k), mix(lid * uLidA, l1 * .95, k)); gHi += .28 * k * dot2(vec2(e.x + .008, e.y - yT - .012), vec2(.030, .007)) * step(yT, e.y); } else o = over(o, uLid, lid * uLidA); gHi += .28 * uShade * dot2(vec2(e.x + .008, e.y - yT - .012), vec2(.030, .007)) * step(yT, e.y);
      vec3 white = mix(vec3(1.), vec3(.86, .86, .95), smoothstep(-.030, .0, dT));
      vec2 ip = e - vec2(uGaze.x * sd - .006, uGaze.y - .002); float ir = length(ip / vec2(1., 1.06)), IR = .0565;
      vec3 iris = mix(uIris * .55, uIris * 1.25 + .10, smoothstep(.045, -.05, ip.y)); iris = mix(iris, uIris * .30, smoothstep(IR * .78, IR, ir)); iris = mix(iris, vec3(.055, .035, .07), fill(ir - .029));
      vec3 eye = mix(white, iris, fill(ir - IR));
      eye = mix(eye, eye * .72, smoothstep(-.020, -.002, dT) * .6);
      vec2 hl = vec2(ip.x * sd, ip.y); eye = mix(eye, vec3(1.), fill(length(hl - vec2(.018, .024)) - .0155)); eye = mix(eye, vec3(1.), .85 * fill(length(hl - vec2(-.018, -.022)) - .0075));
      if (uDizzy > .01) { float an = atan(ip.y, ip.x * sd) / 6.2832, sw = abs(fract(an + length(ip) * 34. - uSpin) - .5); eye = mix(eye, mix(vec3(.99, .98, 1.), vec3(.50, .30, .62), smoothstep(.20, .30, sw)), uDizzy); } // spinning eyes
      o = over(o, eye, fill(inside)); gSh *= 1. - fill(inside); gHi *= 1. - fill(inside);
      // lashes
      vec3 ink = vec3(.12, .065, .085); float t = clamp((e.x + rx) / (2. * rx), 0., 1.);
      float lnK = uPk == 4. ? max(uLiner, mk(vec2(sd * (e.x + .148), 0.))) : uLiner, ls = uPk == 5. ? mix(uLash, uLashN, max(p.x < 0. ? uLashK.y : uLashK.x, 0.)) : uLash; float ln = max(abs(dT) - mix(.0042, .0088, t) * (1. + lnK * .95), abs(e.x) - rx * .995); o = over(o, ink, fill(ln)); if (lnK > .02) o = over(o, ink, lnK * fill(seg(e, vec2(rx * .90, hT * .42), vec2(rx * 1.42, hT * .42 + .032 * (1. - uBlink * .7)), .0090, .0014)));
      float up = mix(1., mix(-.55, -.15, uHappy), uBlink);
      vec2 a1 = vec2(rx * .97, hT * .24), a2 = vec2(rx * .86, hT * .51), a3 = vec2(rx * .68, hT * .733);
      float la = min(seg(e, a1, a1 + vec2(.030, .013 * up) * ls, .0068, .0012), min(seg(e, a2, a2 + vec2(.025, .023 * up) * ls, .0056, .001), seg(e, a3, a3 + vec2(.016, .026 * up) * ls, .0046, .001))); o = over(o, ink, fill(la));
      o = over(o, ink, .30 * fill(max(abs(dB) - .0020, abs(e.x - .012) - rx * .72)) * (1. - uBlink));
      // brows
      vec2 b = vec2(abs(p.x) - .150, p.y - .118 - uBrow * .017); b.y += b.x * uTilt * .5 + b.x * b.x * 3.6; float bw = mix(.0100, .0050, clamp((b.x + .055) / .115, 0., 1.)); o = over(o, uHairC, fill(max(abs(b.y) - bw, abs(b.x - .002) - .058 + abs(b.y) * .5)));
      // mouth: a full upper lip with its little dip, a rounder lower one, and the line between them
      vec2 m = p - vec2(0., -.200); float w = mix(.066, .096, uWide) * (1. - .42 * uPout), mx = clamp(1. - m.x * m.x / (w * w), 0., 1.), cv = uSmile * .036, um = abs(m.x) / w;
      float mid = -cv * mx + cv * .55, top = mid + uOpen * .010 * mx, bot = mid - uOpen * .078 * pow(mx, .62), hU = (.0185 + .006 * uPout) * pow(mx, .72) * (1. - .34 * exp(-sqr(m.x / .013))), hL = (.0255 + .006 * uPout) * pow(mx, .66), op = smoothstep(.04, .12, uOpen);
      float dm = max(max((m.y - top) * .85, (bot - m.y) * .6), abs(m.x) - w);
      vec3 ins = mix(vec3(.46, .07, .13), vec3(1., .47, .52), fill(length((m - vec2(0., bot + .004)) / vec2(1.25, 1.)) - .034 * (.4 + uOpen))); ins = mix(ins, vec3(1.), fill(max(abs(m.y - top + .004) - .0125, abs(m.x) - w * .74)) * smoothstep(.25, .5, uOpen));
      gSh += (1. - op * .5) * .42 * dot2(m - vec2(.002, bot - hL - .0085), vec2(w * .62, .0075)); gSh += .45 * dot2(vec2(abs(m.x) - w - .005, m.y - cv * .55), vec2(.008, .010));
      float lipU = max(m.y - top - hU, top - m.y), lipL = max(m.y - bot, bot - hL - m.y), lips = max(min(lipU, lipL) * .8, abs(m.x) - w), lk = fill(lips); gSh *= 1. - lk; gHi *= 1. - lk;
      vec3 vLip = uLip; float lipA = uLipA, glo = uGloss; if (uPk == 1.) { float k = mk(p); vLip = mix(uLip, uNew, k); lipA = mix(lipA, 1., k); glo = mix(glo, 1., k); }
      vec3 lc = vLip * mix(.92, 1., smoothstep(-.002, .004, bot - m.y)); lc = mix(lc, lc * .86, smoothstep(.55, 1., um)); lc = mix(lc, vLip * .62, .38 * smoothstep(.0040, .0, min(abs(m.y - top), abs(m.y - bot))));
      lc = mix(lc, vec3(1.), mix(.30, .62, glo) * dot2(m - vec2(-w * .20, bot - hL * .46), vec2(w * .24, hL * .20)) + mix(.12, .30, glo) * dot2(vec2(abs(m.x) - w * .27, m.y - top - hU * .60), vec2(w * .10, .0032)));
      o = over(o, ins, fill(dm) * op); o = over(o, lc, lipA * lk);
      vec3 li = mix(vLip * .50, vec3(.36, .09, .13), .40); float lt = max(abs(m.y - top) * .9 - .0026, abs(m.x) - w * 1.02), lb = max(abs(m.y - bot) * .62 - .0024, abs(m.x) - w * .98);
      o = over(o, li, fill(lt) * mix(1., .75, op)); o = over(o, li, fill(lb) * op * .75);
      o = over(o, li, .8 * fill(length((vec2(abs(m.x) - w, m.y - cv * .55)) / vec2(1.2, 1.)) - .0040));
      if (uGrin > .01) { // big toothy grin for brushing
        { float gz = step(length((p - vec2(0., -.200)) / vec2(.138, .092)), 1.); o = mix(o, vec4(o.rgb, 0.), gz); gSh *= 1. - gz; gHi *= 1. - gz; }
        // an open smile: lips, gums, two curved rows of rounded teeth and a dark gap between them
        vec2 g = p - vec2(0., -.196); float gw = .116, u = g.x / gw, u2 = min(u * u, 1.), ax = abs(g.x);
        float yT = mix(.004, .031, uGrin) + .017 * u2; vec2 er = vec2(.121, .012 + .084 * uGrin), eq = vec2(g.x, g.y - .032) / er; float el = length(eq), eb = (el - 1.) * el / max(length(eq / er), .5), et = (g.y - yT) * (1. - .04 * u2);
        vec2 eR = vec2(et, eb) + .013; float db = length(max(eR, 0.)) + min(max(eR.x, eR.y), 0.) - .013, bite = -.0135 + .026 * u2;
        float cx = clamp((g.x + .108) / .216 * 4. - .5, 0., 3.); int c0 = int(cx), c1 = min(c0 + 1, 3); float f01 = fract(cx); bool upr = g.y > bite - .002; int row = upr ? 0 : 4; float dirt = mix(uDirt[c0 + row], uDirt[c1 + row], f01);
        // which tooth: big front ones, smaller to the sides
        float a0, a1, tl2; if (upr) { a0 = ax < .0355 ? 0. : ax < .0640 ? .0355 : ax < .0890 ? .0640 : .0890; a1 = ax < .0355 ? .0355 : ax < .0640 ? .0640 : ax < .0890 ? .0890 : .110; tl2 = ax < .0355 ? 0. : ax < .0640 ? .0034 : ax < .0890 ? .0010 : .0030; }
        else { a0 = ax < .0245 ? 0. : ax < .0480 ? .0245 : ax < .0710 ? .0480 : .0710; a1 = ax < .0245 ? .0245 : ax < .0480 ? .0480 : ax < .0710 ? .0710 : .093; tl2 = ax < .0245 ? .0014 : ax < .0710 ? 0. : .0020; }
        float hw = (a1 - a0) * .5, lx = ax - (a0 + a1) * .5, gumY = upr ? yT - .0075 : -.0500 + .034 * u2, edgeY = upr ? bite + .0010 + tl2 : bite - .0022 - tl2;
        float ty = (gumY + edgeY) * .5, hh = abs(gumY - edgeY) * .5, rr = min(hw * .62, hh * .7); vec2 tq = abs(vec2(lx, g.y - ty)) - vec2(hw - .0006, hh) + rr; float dt2 = length(max(tq, 0.)) + min(max(tq.x, tq.y), 0.) - rr;
        vec3 tc = mix(vec3(.55, .16, .22), vec3(.36, .07, .13), smoothstep(.02, .0, abs(g.y - bite))); // inside of the mouth
        float gumD = upr ? gumY - .0065 - g.y : g.y - gumY - .0055; vec3 gum = mix(vec3(.93, .50, .56), vec3(.80, .34, .42), smoothstep(-.012, .0, gumD)); tc = mix(tc, gum, fill(gumD));
        // enamel: soft white, warmer at the gum, a cool shade round the edges and towards the cheeks
        float inn = clamp(-dt2 / max(rr, .004), 0., 1.), toGum = clamp(upr ? (g.y - edgeY) / (gumY - edgeY) : (edgeY - g.y) / (edgeY - gumY), 0., 1.);
        vec3 en = mix(vec3(1., 1., .995), vec3(1., .965, .90), toGum * .7); en = mix(en * vec3(.80, .83, .92), en, smoothstep(0., .75, inn)); en *= mix(1., .80, u2 * u2); if (!upr) en *= .95;
        // plaque: yellow by the gums and between the teeth, a few soft crumbs
        float wav = .5 + .5 * sin(g.x * 173. + sin(g.y * 140.) * 1.6), pl = clamp(toGum * 1.25 - .28 + wav * .34 + (1. - inn) * .30, 0., 1.);
        en = mix(en, en * vec3(1., .90, .58), dirt * .62); en = mix(en, vec3(.80, .62, .24), dirt * pl * .62);
        tc = mix(tc, en, fill(dt2));
        tc = mix(tc, vec3(1.), (1. - smoothstep(-.02, .05, max((abs(lx + hw * .34 * sd) - hw * .15) * 9., abs(toGum - .50) - .22))) * (1. - dirt) * .95 * step(dt2, 0.));
        float cr = 1.; for (int k = 0; k < 7; k++) { float n = float(k); vec2 cc = vec2(-.082 + n * .0268, (k % 2 == 0 ? .013 : -.026) + .006 * sin(n * 2.3)); cc.y += .016 * cc.x * cc.x / (gw * gw); vec2 cd = g - cc; float an = n * 1.7; cd = vec2(cos(an) * cd.x + sin(an) * cd.y, cos(an) * cd.y - sin(an) * cd.x); float d1 = length(cd * vec2(1., 1.7)) - (.0052 + .0022 * fract(n * .61)) * smoothstep(.05, .7, dirt); if (d1 < cr) { cr = d1; } }
        float gr = step(.5, fract((g.x + .0954) / .0536)); tc = mix(tc, mix(vec3(.43, .24, .12), vec3(.36, .58, .22), gr), fill(cr) * step(.06, dirt));
        tc *= mix(.62, 1., smoothstep(0., .016, yT - g.y)); // the top lip's shadow
        o = over(o, tc, fill(db)); o = over(o, mix(uLip, vec3(.93, .52, .55), .55), fill(abs(db - .0022) - .0040)); o = over(o, vec3(.60, .24, .28), fill(abs(db - .0064) - .0012));
        float fo = 1.; for (int k = 0; k < 14; k++) { float a = float(k) * 2.4, rr = sqrt(float(k) / 14.); vec2 c2 = vec2(cos(a) * .118, sin(a) * .068) * rr; fo = min(fo, length(g - c2) - (.018 + .012 * fract(float(k) * .61)) * smoothstep(float(k) / 14. - .15, float(k) / 14. + .15, uFoam)); }
        o = over(o, mix(vec3(1.), vec3(.80, .90, 1.), smoothstep(-.012, .0, fo)), fill(fo) * step(.01, uFoam));
      }
      return o;
    }`;
  function faceMat(U, base) {
    return K.toon({ U: base, rim: .16, key: 'face', patch: sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vRest = position - vec3(0., ${HC[1].toFixed(3)}, 0.);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FACE)
        .replace('#include <opaque_fragment>', '{ vec4 fc = face(vRest); vec3 fl = pow(fc.rgb, vec3(2.2)); float lit = clamp(dot(outgoingLight, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .01), .72, 1.06); outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.02, .46); outgoingLight *= mix(vec3(1.), vec3(.66, .43, .38), clamp(gSh, 0., 1.35)); outgoingLight = mix(outgoingLight, min(outgoingLight * 1.55 + .03, vec3(1.)), clamp(gHi, 0., .75)); outgoingLight = mix(outgoingLight, fl * mix(1., lit, .75), fc.a); }\n#include <opaque_fragment>');
    } });
  }

  /* ---------- hair ---------- */
  const hs = j => q => hw(q, j), hf = q => hw(q, q[0] > 0 ? 0 : 6); // a lock that hangs on one strand only: in front of her shoulder, or behind it
  const hw = (q, one) => { // long hair hangs on the strands next to it
    const y = q[1] - HC[1]; if (y > -.05) return [[IX.head, 1]];
    const a = smooth(-.05, -.19, y), b = smooth(-.20, -.36, y), c = smooth(-.38, -.54, y), d = smooth(-.56, -.72, y), e = smooth(-.74, -.90, y), t = clamp(((Math.atan2(q[0], q[2]) + TAU) % TAU - 1.15) / ((TAU - 2.3) / 6), 0, 5.999), fix = one >= 0 && one < 7 && Number.isInteger(one), i = fix ? Math.min(one, 5) : Math.floor(t), f = fix ? (one === 6 ? 1 : 0) : smooth(.15, .85, t - i), r = [[IX.head, 1 - a]];
    [[0, a * (1 - b)], [1, b * (1 - c)], [2, c * (1 - d)], [3, d * (1 - e)], [4, e]].forEach(([k, w]) => { if (w > .001) r.push([IX['h' + i + k], w * (1 - f)], [IX['h' + (i + 1) + k], w * f]); }); return r;
  };
  const hh = only('head');
  const circ = d => { while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
  function hairGeo(M, style, hat, up) { // hat: 1 sits on top, 2 pulled down over her hair. up: something stands on her head there
    const dome = hat === 2;
    const m = mat(...HC), c = '@5', lo = '@5#cbb6c6', tied = { ponytail: 1, spacebuns: 1, bun: 1, pigtails: 1, twintails: 1, braids: 1, sidepony: 1 }[style], short = style === 'short', pixie = style === 'pixie' || short, afro = style === 'afro';
    const line = az => {
      const a = Math.abs(az), swoop = 1.02 + .20 * smooth(-.35, .95, az) + .17 * smooth(-.38, -.95, az), pts = .050 * Math.abs(sin(az * (pixie ? 6 : 4.2) + .5)) * (pixie ? 1.7 : 1);
      const side = tied ? 1.42 : short ? 1.36 : pixie ? 1.46 : 1.40, back = tied ? 2.46 : short ? 1.93 : pixie ? 2.05 : 2.3;
      return lerp(lerp(swoop + pts, side, smooth(.86, 1.10, a)), back, smooth(1.55, 2.0, a));
    };
    const cap = (u, i) => {
      const az = circ(u * TAU), th1 = line(az), N = 28, k = Math.min(i, N) / N, th = Math.max(.0005, k * th1), d = dirOf(az, th);
      let g = 1.135 + .02 * Math.max(0, d[1]) - (hat ? .055 * smooth(1.25, .85, th) : 0); const part = Math.exp(-Math.pow((d[0] + .20) / .035, 2)) * smooth(-.2, .5, d[2]) * smooth(.3, .8, d[1]); g -= .035 * part;
      g += .011 * cos(az * 13 + 2.5 * th) * smooth(.35, 1.0, th) + .018 * smooth(.6, 1.0, k) * (tied ? .4 : 1);
      if (i > N) { const j = i - N; g = [0, 1.105, 1.04, .965, .90][j]; return headP(dirOf(az, th1 + [0, .035, .035, .01, -.05][j]), g); } return headP(d, g);
    };
    const shine = q => { const y = q[1], a = Math.atan2(q[0], q[2]), b = .268 + .012 * sin(a * 6 + .6), k = Math.exp(-Math.pow((y - b) / .021, 2)) * smooth(-.8, -.1, q[2]) * (1 - smooth(1.0, 1.5, Math.abs(a))); return [smooth(.25, .75, k), 0]; };
    const none = () => [0, 0]; M.add(surf(88, Array.from({ length: 33 }, (_, i) => i), cap), c, { m, w: hh, pc: shine });
    const tone = (q, uv) => uv[1] > .8 ? lo : c;
    const lock = (pts, a, b, w, up = [0, 0, 1], o = {}) => M.add(tube(pts, t => { const k = (t < .12 ? lerp(.6, 1, t / .12) : 1 - Math.pow(clamp((t - .35) / .65), 1.8) * (o.end == null ? .93 : o.end)) * (o.wave ? 1 + .13 * sin(t * o.wave) : 1); return [a * k, b * k]; }, { n: o.n || 10, m: o.m || 14, up }), tone, { m, w, pc: none });
    const LEN = { long: -.84, bob: -.47, lob: -.60, wavy: -.80, mermaid: -1.02, half: -.80, curlylong: -.78 }[style];
    if (LEN && style !== 'curlylong') {
      const bob = LEN > -.5, wv = style === 'wavy' ? .030 : style === 'mermaid' ? .040 : 0, n = 9, W = hw;
      const wave = (pts, ph) => { if (!wv) return pts; const cv = new THREE.CatmullRomCurve3(pts.map(p => new Vector3(...p))); return Array.from({ length: 15 }, (_, i) => { const t = i / 14, p = cv.getPoint(t), k = smooth(.12, .45, t); return [p.x * (1 + k * wv * 1.6 * sin(t * 15 + ph)), p.y, p.z * (1 + k * wv * 1.6 * sin(t * 15 + ph))]; }); }, O = wv ? { m: 26, end: .75 } : {};
      for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n - layer; i++) {
        const t = (i + layer * .5) / (n - 1), az = lerp(1.88, TAU - 1.88, t), x = sin(az), z = cos(az), mid = 1 - Math.abs(t * 2 - 1), r = layer ? .92 : 1, end = LEN - .05 * mid - (i % 2) * .035 + layer * .09, fl = bob ? -.05 : .02 + .02 * (i % 2) + wv;
        lock(wave([[x * .385 * r, .06, z * .355 * r], [x * .415 * r, -.18, z * .385 * r - .01], [x * .39 * r, lerp(-.18, end, .5), z * .37 * r - .015], [x * (.335 + fl) * r, end, z * (.33 + fl) * r - .01]], i), .112, .055, W, [x, 0, z], O);
      }
      const e1 = bob ? -.45 : LEN * .79, e2 = bob ? -.47 : LEN * .90;
      [1, -1].forEach(s => { lock(wave([[s * .365, .12, -.10], [s * .420, -.10, -.12], [s * .405, bob ? -.26 : lerp(-.1, e1, .5), -.05], [s * (bob ? .345 : .375), e1, bob ? .02 : .08]], 1), .070, .046, hf, [s, 0, .3], O); lock(wave([[s * .350, .10, -.16], [s * .425, -.12, -.18], [s * .410, bob ? -.27 : lerp(-.1, e2, .5), -.15], [s * (bob ? .335 : .36), e2, -.08]], 2.5), .085, .048, hs(s > 0 ? 1 : 5), [s, 0, -.1], O); });
    }
    const curl = (x, y, z, len, r, R, turns, w) => M.add(tube(Array.from({ length: turns * 8 + 1 }, (_, i) => { const t = i / (turns * 8), a = t * turns * TAU; return [x + sin(a) * R * (.6 + .5 * t), y - len * t, z + cos(a) * R * (.6 + .5 * t)]; }), t => r * (1 - .35 * t), { n: 7, m: turns * 10, up: [0, 1, 0] }), tone, { m, w, pc: none });
    if (style === 'curlylong') { for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 10 - layer; i++) { const az = lerp(1.88, TAU - 1.88, (i + layer * .5) / 9), k = layer ? .84 : 1.02; curl(sin(az) * .385 * k, .10 - layer * .04, cos(az) * .355 * k, .78 + .06 * (i % 2) - layer * .08, .052, .040, 5, hw); } }
    if (short) { // a boy's haircut: short at the back, soft tufts swept over the top
      const T = hat ? [] : [[-.24, .26, .20, .5], [-.10, .31, .24, .35], [.05, .325, .24, .2], [.20, .28, .20, -.1], [-.20, .34, .02, .5], [-.02, .385, .03, .25], [.16, .35, .02, 0], [-.10, .36, -.16, .3], [.10, .36, -.16, .1], [0, .30, -.29, .2]]; T.forEach(([x, y, z, a], i) => lock([[x - .04, y - .055, z - .07], [x, y + .025, z], [x + .07 + a * .05, y + .035, z + .055 + .03 * (z > .1)], [x + .13 + a * .08, y - .015, z + .10]], .072, .034, hh, [0, 1, .1], { m: 10, end: .86 }));
      [1, -1].forEach(s => lock([[s * .352, .12, .06], [s * .372, .02, .085], [s * .362, -.06, .10]], .040, .020, hh, [s, 0, .2], { m: 7, end: .7 }));
    } else if (pixie) { [1, -1].forEach(s => [[.13, .19, -.16], [.10, .08, -.20], [.05, -.05, -.17]].forEach(([y, z, e], i) => lock([[s * .36, y, z], [s * .405, y - .12, z + .01], [s * .385, e, z + .035]], .055 - i * .004, .028, hh, [s, 0, .3], { m: 9 }))); for (let i = 0; i < 7; i++) { const a = lerp(2.0, TAU - 2.0, i / 6); lock([[sin(a) * .36, -.05, cos(a) * .34], [sin(a) * .355, -.20, cos(a) * .335], [sin(a) * .28, -.30, cos(a) * .27]], .070, .030, hh, [sin(a), 0, cos(a)], { m: 8 }); } }
    if (afro) { const N = dome ? [[.34, -.19, -.08, .20], [-.34, -.19, -.08, .20], [0, -.20, -.28, .26], [.21, -.22, -.24, .21], [-.21, -.22, -.24, .21], [.31, -.24, .06, .13], [-.31, -.24, .06, .13]] : [[0, .20, -.10, .40, .36, .36], [.30, .16, -.02, .26], [-.30, .16, -.02, .26], [.36, -.10, -.08, .22], [-.36, -.10, -.08, .22], [0, -.12, -.30, .28], [.18, .33, .02, .22], [-.18, .33, .02, .22], [0, .40, .04, .22], [.22, -.16, -.26, .22], [-.22, -.16, -.26, .22]]; N.forEach(([x, y, z, a, b, d], j) => M.add(surf(26, 16, (u, v) => { const t = v * PI, q = u * TAU, k = 1 + .035 * sin(q * 7 + j) * sin(t * 6); return [(a) * k * sin(t) * sin(q), (b || a) * k * cos(t), (d || a) * k * sin(t) * cos(q)]; }), c, { m: m.clone().multiply(mat(x, y, z)), w: hh, pc: none, line: 1 })); }
    // hair ties and tails
    const tie = (x, y, z, r = .045, rz = 0) => M.add(ball(r * 1.35, r * .8, r * 1.35, 12), '@2', { m: m.clone().multiply(mat(x, y, z, 0, 0, rz)), w: hh });
    if (tied) [1, -1].forEach(s => lock([[s * .335, .13, .20], [s * .368, .03, .205], [s * .368, -.04, .20], [s * .352, -.10, .21]], .017, .012, hh, [s, 0, .5], { m: 9 }));
    const tail = (pts, th, w, n = 4) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, o = i ? th * .55 : 0; M.add(tube(pts.map(([x, y, z], j) => { const k = j ? 1 : 0; return [x + sin(a) * o * k, y * (j === pts.length - 1 ? 1 + .05 * i : 1), z + cos(a) * o * k]; }), t => th * (.45 + .75 * sin(Math.min(1, t * 1.35) * PI * .5)) * (1 - Math.pow(t, 4) * .98), { n: 11, m: 16, up: [0, 0, 1] }), (q, uv) => uv[1] > .85 ? lo : c, { m, w, pc: (q, uv) => [n > 1 && q[2] > -.2 && uv[1] > .22 && uv[1] < .30 ? .9 : 0, 0] }); } };
    if (style === 'ponytail') { const dn = dome ? -.27 : 0, tw = q => { const y = q[1] - HC[1] - dn, a = smooth(.24, .10, y), b = smooth(-.02, -.22, y); return [[IX.head, q[2] > -.36 && y > .22 ? 1 : 0], [IX.t0, 1 - a], [IX.t1, a * (1 - b)], [IX.t2, b]]; }; tail([[0, .27 + dn, -.30], [0, .33 + dn, -.46], [0, .18 + dn, -.58], [0, -.10 + dn * .9, -.58], [0, -.42 + dn * .7, -.50]], .085, tw); tie(0, .285 + dn, -.355); }
    if (style === 'sidepony') { tail([[.30, .10, -.12], [.46, .08, -.08], [.50, -.14, .04], [.44, -.40, .12], [.36, -.62, .14]], .078, hf); tie(.345, .10, -.11); }
    if (style === 'pigtails') [1, -1].forEach(s => { tail([[s * .30, -.10, -.14], [s * .43, -.12, -.08], [s * .46, -.28, .0], [s * .41, -.50, .05]], .070, hf, 3); tie(s * .345, -.105, -.12, .040); });
    if (style === 'twintails') [1, -1].forEach(s => { tail(dome ? [[s * .31, -.06, -.12], [s * .45, -.05, -.08], [s * .50, -.20, -.02], [s * .47, -.45, .02], [s * .40, -.72, .05]] : [[s * .27, .24, -.08], [s * .44, .30, -.08], [s * .54, .08, -.06], [s * .52, -.28, -.02], [s * .42, -.66, .02]], .080, hf, 4); if (dome) tie(s * .350, -.06, -.11, .042); else tie(s * .325, .265, -.08, .042); });
    if (style === 'braids') [1, -1].forEach(s => { for (let i = 0; i < 9; i++) { const t = i / 8, k = 1 - .35 * t; [1, -1].forEach(d => M.add(ball(.045 * k, .046 * k, .036 * k, 10), i > 7 ? lo : c, { m: m.clone().multiply(mat(s * (.36 + .035 * sin(t * PI) - .02 * t) + d * .020 * k, -.12 - t * .50 + (d > 0 ? .012 : -.012), .02 + .10 * t, 0, 0, d * .6)), w: hf, pc: none })); } tie(s * .345, -.66, .13, .030); M.add(tube([[s * .345, -.68, .13], [s * .34, -.78, .14]], t => .030 * (.6 + sin(t * PI)) * (1 - t * .5), { n: 8, m: 6 }), lo, { m, w: hf, pc: none }); });
    const knot = (x, y, z, r, rz) => { M.add(surf(26, 16, (u, v) => { const a = v * PI, t = u * TAU, q = r + r * .06 * cos(t * 5 + v * 9); return [q * sin(a) * sin(t), q * .95 * cos(a), q * sin(a) * cos(t)]; }), c, { m: m.clone().multiply(mat(x, y, z, 0, 0, rz)), w: hh, pc: (q, uv) => [q[1] > r * .55 && q[1] < r * .82 ? .9 : 0, 0] }); };
    if (!hat && style === 'spacebuns') [1, -1].forEach(s => { const y = up ? -.10 : 0, z = up ? -.17 : 0; knot(s * .262, .385 + y, -.05 + z, .128, -s * .5); M.add(K.ring(.088, .018, { m: 20 }), '@2', { m: m.clone().multiply(mat(s * .215, .300 + y * .9, -.05 + z * .9, z * 1.6, 0, -s * .5)), w: hh }); });
    if (!hat && style === 'bun') { knot(0, .50, -.10, .150, 0); M.add(K.ring(.105, .020, { m: 22 }), '@2', { m: m.clone().multiply(mat(0, .395, -.08, -.15)), w: hh }); } if (hat && style === 'bun') knot(0, -.14, -.40, .12, 0);
    if (!hat && style === 'half') { knot(0, .455, -.12, .095, 0); M.add(K.ring(.066, .016, { m: 18 }), '@2', { m: m.clone().multiply(mat(0, .385, -.11, -.2)), w: hh }); }
  }
  const Z1 = new Vector3(0, 0, 1);
  K.HAIR_ORDER = ['long', 'wavy', 'bob', 'pixie', 'pigtails', 'ponytail', 'bun', 'spacebuns', 'braids', 'afro', 'mermaid', 'half', 'curlylong', 'sidepony', 'twintails', 'lob', 'short'];

  const headGeoTo = headGeo;
  // little stickers stuck anywhere on her face: x, y measured from the middle of her head
  const STICK = K.STICKERS = { heart: ['heart', '#ff4d8d'], star: ['star', '#ffd24a'], flower: ['flower', '#b79bff'], gem: ['dot', '#4fd6d0'], heart2: ['heart', '#8b5cf6'], star2: ['star', '#5aa9ff'], flower2: ['flower', '#ff8fc7'], dot: ['dot', '#ff6fb5'] };
  const faceAt = K.faceAt = (x, y) => { let lo = 0, hi = 1; const f = z => { const d = new Vector3(x, y, z), p = headP([d.x / .375, d.y / .355, d.z / .345].map((v, _, a) => v / Math.hypot(...a))); return Math.hypot(...p) - Math.hypot(x, y, z); }; for (let i = 0; i < 18; i++) { const z = (lo + hi) / 2 * .42; if (f(z) > 0) lo = (lo + hi) / 2; else hi = (lo + hi) / 2; } const z = lo * .42 + relief(x, y); return { p: new Vector3(x, y, z), n: new Vector3(x / .14, y / .126, z / .119).normalize() }; };
  function sticker(M, q) { const [sh, c] = STICK[q.k] || STICK.heart, { p, n } = faceAt(q.x, q.y), Q = new THREE.Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), n), m = new Matrix4().compose(p.addScaledVector(n, .006).add(new Vector3(...HC)), Q, new Vector3(1, 1, 1)); M.add(K.flat(sh, (sh === 'dot' ? .042 : .066) * (q.s || 1), .006), c, { m, w: only('head'), line: sh === 'heart' ? 0 : .6 }); if (sh === 'flower') M.add(ball(.011, .011, .009, 8), '#ffe066', { m, w: only('head'), line: 0 }); }

  // finished shapes are kept, so putting something on again is instant
  const shapes = new Map();
  const shape = (key, make) => { let g = shapes.get(key); if (g) shapes.delete(key); else g = make(); shapes.set(key, g); if (shapes.size > 90) { const k = shapes.keys().next().value; const old = shapes.get(k); shapes.delete(k); if (!old.users) old.dispose(); else shapes.set(k, old); } return g; };

  // one piece of clothing on its own, to look at or choose
  K.garment = id => { const [ct, sh, n] = id.split('_'), w = window.CLOTHES[ct][sh][+n], M = new K.Mesher(); K.CUT[ct][sh](tailor(M, {})); return K.model(M, { c1: w[0], c2: w[1], pat: w[2], shadow: false }); };
  /* ---------- the girl ---------- */
  // a spring that starts and stops softly: every joint keeps its momentum, nothing snaps. q = [speed]
  const glide = (c, q, i, to, w, dt) => { const x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), d = c - to, m = (q[i] + w * d) * dt; q[i] = (q[i] - w * m) * e; return to + (d + m) * e; }; K.glide = glide;
  const THIGH = .255, SHIN = .25, ANKLE = .095, qh = new THREE.Quaternion(), ql = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new Vector3(), v4 = new Vector3();
  const LAG = { foreL: .82, foreR: .82, handL: .5, handR: .5 }; // the shoulder leads, elbow and wrist follow a moment later
  const BLANK = new THREE.DataTexture(new Uint8Array(4), 1, 1); BLANK.needsUpdate = true;
  K.Girl = class {
    constructor(lod = 0) {
      this.lod = lod; this.group = new THREE.Group(); this.group.rotation.order = 'YXZ'; this.root = new THREE.Group(); this.group.add(this.root); this.sph = new THREE.Sphere(new Vector3(0, .65, 0), 1.45); // what is off the screen is not drawn: one generous ball around the whole body, kept on the hips
      this.bones = BONES.map(([n, p, l, rz]) => { const b = new Bone(); b.name = n; b.position.set(...l); b.rotation.z = rz || 0; return b; });
      this.B = {}; BONES.forEach(([n, p], i) => { this.B[n] = this.bones[i]; (p ? this.B[p] : this.root).add(this.bones[i]); });
      this.root.updateMatrixWorld(true);
      this.skel = new THREE.Skeleton(this.bones); this.puff(1, 1);
      const c = h => ({ value: new Color(h).convertLinearToSRGB() });
      this.U = { uGaze: { value: new THREE.Vector2() }, uBlink: { value: 0 }, uDizzy: { value: 0 }, uSpin: { value: 0 }, uHappy: { value: 0 }, uSmile: { value: .8 }, uOpen: { value: 0 }, uWide: { value: .4 }, uBrow: { value: 0 }, uTilt: { value: 0 }, uPout: { value: 0 }, uIris: c('#7a4a2a'), uHairC: c('#4a2f22'), uLip: c('#ff7f9f'), uCheek: c('#ff8fa8'), uLid: c('#f58fb0'), uGloss: { value: 0 }, uShade: { value: 0 }, uRouge: { value: 0 }, uLidA: { value: .3 }, uLipA: { value: .7 }, uCheekA: { value: .5 }, uLash: { value: 1 }, uLiner: { value: 0 }, uGrin: { value: 0 }, uFoam: { value: 0 }, uPuff: { value: 0 }, uDirt: { value: new Float32Array(8) }, uMask: { value: BLANK }, uPk: { value: 0 }, uGh: { value: 0 }, uLashN: { value: 1 }, uLashK: { value: new THREE.Vector2() }, uNew: c('#ff7f9f') };
      this.fp = { U: K.uni() }; this.fp.toon = faceMat(this.U, this.fp.U); this.fp.ink = K.ink(.0065, this.fp.U);
      this.skin = { value: new Color('#f9d0b4') }; this.parts = {}; this.poser = null; this.tilt = 0; this.tiltTo = 0; this.over = null; this.grin = 0;
      this.look = { skin: '#f9d0b4', eyes: '#7a4a2a', hair: { style: 'long', color: '#7a4b2a' }, outfit: { dress: 'dress_sundress_0', shoes: 'shoes_maryjanes_0', socks: 'socks_ankle_0', hairacc: 'hairacc_bow_0' }, makeup: { shadow: null, blush: null, lips: null, liner: 0, lashes: 'natural', stickers: [] }, nail: '#ff8fc7' };
      this.pos = new Vector3(0, 0, .6); this.yaw = 0; this.turn = null; this.vel = 0; this.t = 0; this.act = null; this.phase = 0; this.blinkAt = 2; this.face = { smile: .8, open: 0, happy: 0, wide: .4, brow: 0, tilt: 0, pout: 0, shut: 0 };
      this.lookAt = null; this.gaze = null; this.lift = 0; this.tgt = {}; this.cur = {}; this.talk = 0; this.hold = null; this.spinA = 0; this.yawV = [0]; this.liftV = [0]; this.cv = {}; this.root3 = [0, 0, 0]; this.rootV = [0, 0, 0]; this.pw = { L: 1, R: 1 }; this.pl = { L: 1, R: 1 }; this.wt = 0; this.wtV = [0]; this.wtTo = 0; this.wtAt = 4; this.dip = 0; this.dipV = 0; this.low = 0; this.ease = 0; this.stepP = 0; this.wasF = 0; this.over2 = 0; this.trn = 0; this.footAt = null; this.acc = 0;
      BONES.forEach(([n, , , rz]) => { this.cur[n] = [0, 0, rz || 0]; this.cv[n] = [0, 0, 0]; });
      this.chains = CH; this.FING = FING; this.world = { KILT }; this.apply(0);
    }
    // put on / take off one piece. It changes at once
    part(slot, key, make, paint, pair = null) {
      const old = this.parts[slot]; if (old && old.key === key) return false;
      if (old) { delete this.parts[slot]; old.meshes.forEach(m => this.root.remove(m)); for (const k in old.geos) old.geos[k].users--; }
      if (!key) return true;
      const geo = this.geoFor(key, make, this.lod), P = pair || K.pair(); geo.users = (geo.users || 0) + 1; P.U.uSkin = this.skin; if (paint) paint(P.U);
      const meshes = [P.toon, P.ink].map((mt, i) => { const m = new THREE.SkinnedMesh(geo, mt); m.bind(this.skel, new Matrix4()); m.boundingSphere = this.sph; m.castShadow = !i; this.root.add(m); return m; });
      this.parts[slot] = { key, P, meshes, geo, make, geos: { [this.lod || 0]: geo } }; return true;
    }
    shapeKey(key, lod) { return key.split('|')[0] + '|' + (key.split('|')[1] || '') + (lod || ''); }
    geoFor(key, make, lod) { return shape(this.shapeKey(key, lod), () => { K.lod = lod; const M = new K.Mesher(); make(M); const g = M.geo(); g.soft = M.soft; K.lod = 0; return g; }); }
    // the same girl with fewer corners while she is small on the screen (what her friends wear all the time), every corner for a close look.
    // Only the shapes are exchanged: colours, make-up, wet hair and all the rest stay exactly as they are. Each piece keeps both of its shapes
    // once it has them. make: how many missing shapes may be built in this call (building one takes a moment, so the caller picks a quiet one);
    // a piece whose shape is not there yet simply keeps the one it has. Answers true when every piece wears the model asked for.
    detail(lod, make = 99) {
      this.lod = lod; const L = lod || 0; let all = true;
      for (const k in this.parts) { const q = this.parts[k]; let geo = q.geos[L]; if (!geo) { if (!shapes.has(this.shapeKey(q.key, lod)) && make-- <= 0) { all = false; continue; } geo = q.geos[L] = this.geoFor(q.key, q.make, lod); geo.users = (geo.users || 0) + 1; } if (geo !== q.geo) { q.geo = geo; q.meshes.forEach(m => { m.geometry = geo; }); } }
      return all;
    }
    // make one missing shape for later, without putting it on. Answers true when there was nothing left to make
    spare(lod) { const L = lod || 0; for (const k in this.parts) { const q = this.parts[k]; if (!q.geos[L]) { const g = q.geos[L] = this.geoFor(q.key, q.make, lod); g.users = (g.users || 0) + 1; return false; } } return true; }
    // both shapes of everything she wears, made while nothing is on the screen yet
    bothShapes() { const was = this.lod; this.detail(was ? 0 : .62); this.detail(was); }
    tint(u, hex, srgb) { u.value.set(hex); if (srgb) u.value.convertLinearToSRGB(); }
    // make her match this.look (plus this.over, clothes worn just for one activity)
    apply() {
      const L = this.look, O = Object.assign({}, this.over && this.over.outfit ? this.over.outfit : L.outfit), hs = (this.over && this.over.hair) || L.hair.style, C = window.CLOTHES, M = L.makeup;
      this.tint(this.skin, L.skin); this.tint(this.U.uIris, L.eyes, 1); const hc = L.hair.color, g = hc[0] === 'g' && K.GRADS[hc.slice(2)], base = g ? g[1] : hc; this.tint(this.U.uHairC, K.mix(base, '#2a1522', .45), 1);
      this.tint(this.U.uCheek, M.blush || K.mix(L.skin, '#ff4f78', .55), 1); this.U.uCheekA.value = M.blush ? .92 : L.cheekA || .42; this.U.uRouge.value = M.blush ? 1 : 0; this.U.uGloss.value = M.lips ? 1 : 0; this.U.uShade.value = M.shadow ? 1 : 0; this.tint(this.U.uLip, M.lips || K.mix(L.skin, '#ff4a78', .74), 1); this.U.uLipA.value = M.lips ? 1 : L.lipA || .88;
      this.tint(this.U.uLid, M.shadow || K.mix(L.skin, '#d9607c', .5), 1); this.U.uLidA.value = M.shadow ? .95 : .30; this.U.uLash.value = { none: .3, natural: 1, long: 1.6, glam: 2.2 }[M.lashes] || 1; this.U.uLiner.value = M.liner ? 1 : 0;
      this.part('body', 'body|1', skinBody, U => { U.uC1.value.set(L.nail); }); this.parts.body.P.U.uC1.value.set(L.nails ? L.nails.n[0][0] : L.nail); this.part('nails', L.nails && !this.nailsLive ? 'nails|' + JSON.stringify(L.nails) : null, m => L.nails.n.forEach((q, i) => K.nailGeo(m, i, q, L.nails.s)), null); this.part('head', 'head|1', M2 => headGeoTo(M2), null, this.fp); this.fp.U.uSkin = this.skin;
      const cat = id => id ? id.split('_') : null, hat = O.hat ? O.hat.split('_')[1] : null, knots = !hat || ['unicorn', 'earmuffs', 'party'].includes(hat) ? 0 : /^(crown|royalcrown|princecrown|tophat|hollytophat|gifthat|treehat|soldierhat|fairycone|beret)$/.test(hat) ? 1 : 2, stand = O.hairacc && !knots && /antlers|xmasband|catears|bunnyears|bow/.test(O.hairacc) ? 1 : 0, puff = hs === 'afro' && knots !== 2;
      const low = O.dress || O.bottom, bare = !(O.top || O.dress), snug = low && (/^swim_|mermaid|ballerina|suit/.test(low) || /jeans|leggings|shorts|flares|joggers|overalls|pants/.test(low)), lw = low && ((C[low.split('_')[0]] || {})[low.split('_')[1]] || [])[+low.split('_')[2]], uc = lw && !bare ? (lw[0][0] === 'g' ? '#ffffff' : lw[0]) : '#ffffff';
      this.part('under', snug && !bare ? null : ['under', bare ? 1 : 0, uc].join('|'), m => under(m, bare), U => { U.uC1.value.set(uc); U.uC2.value.set('#ffd0e6'); });
      this.part('hair', ['hair', hs + (knots ? 'H' + knots : '') + (stand && hs === 'spacebuns' ? 'U' : ''), hc, L.hair.tip, L.hair.glit].join('|'), m => hairGeo(m, hs, knots, stand), U => { K.paint(U, hc, L.tie || '#ff6fb5'); if (L.hair.tip) { const q = K.hairCols(hc, L.hair.tip); q.g.forEach((c, i) => U['uG' + i].value.set(c)); U.uGn.value = 1; U.uC1.value.set(q.c); } U.uGlit.value = L.hair.glit ? 1 : 0; if (L.hair.glit) U.uGlC.value.set(L.hair.glit); U.uDye.value = 0; U.uGr.value.set(hs === 'afro' || hs === 'short' || hs === 'pixie' || hs === 'bob' ? 1.0 : .62, 1.9); }, this.hp || (this.hp = K.hairPair())); this.hp.U.uSkin = this.skin;
      ['top', 'bottom', 'dress', 'jacket', 'shoes', 'socks', 'hat', 'neck', 'hand', 'eyewear', 'back', 'hairacc'].forEach(slot => {
        let id = O[slot]; if (O.dress && (slot === 'top' || slot === 'bottom')) id = null; if (slot === 'hairacc' && hat && hat !== 'earmuffs') id = null; if (slot === 'hand' && (this.hold || this.busyHands) && id && (this.busyHands === 2 || !/swimring/.test(id))) id = null; const bag = slot === 'back' ? K.isBag(id) : null; if (slot === 'back') { this.bag = !!bag && !this.bagOff && this.hold !== 'bag'; if (bag && !this.bag) id = null; const q = this.bag && K.bagDesign(L, bag); this.part('bagst', q && q.s.length ? 'bagst|' + bag + JSON.stringify(q.s) : null, m => K.bagStickers(m, q.s), null); }
        if (!id) { this.part(slot, null, null, null); return; } const [ct, sh, n] = cat(id), bd = bag && K.bagDesign(L, bag), w = bd ? [bd.a, bd.b, bd.p] : ((C[ct] || {})[sh] || [])[+n]; if (!w || !K.CUT[ct][sh]) { this.part(slot, null, null, null); return; }
        const js = O.jacket && !/gloves/.test(O.jacket) && (slot === 'top' || slot === 'dress'); this.part(slot, [ct, sh + (js ? 'J' : '') + (sh === 'mytiara' ? JSON.stringify(L.tiara || 0) : '') + (puff && (slot === 'hat' || slot === 'hairacc') ? 'P' : ''), bd ? w.join() : n].join('|'), m => { const T = tailor(m, { jacket: js, puff: puff && (slot === 'hat' || slot === 'hairacc') }); T.gems = L.tiara; T.isJacket = slot === 'jacket'; K.CUT[ct][sh](T); }, U => { K.paint(U, w[0], w[1], w[2]); const lo = { dress: [.1, 1.0], swim: [.5, 1.0], jacket: [.6, 1.05], top: [.7, 1.05], bottom: [.3, .8], back: [.7, 1.3], hat: [1.6, 2.2] }[ct]; if (lo) U.uGr.value.set(...lo); if (bd) U.uGr.value.set(.75, 1.02); });
      });
      this.part('stickers', M.stickers && M.stickers.length ? ['st', M.stickers.map(q => [q.k, q.x.toFixed(3), q.y.toFixed(3)].join()).join(';')].join('|') : null, m => M.stickers.forEach(q => sticker(m, q)), null);
      this.carry = !!(O.hand && !this.hold && !this.busyHands && !/swimring/.test(O.hand)); this.wings = !!(O.back && /fairy|butterfly|angel/.test(O.back)); const soft = {}, st = L.hair.style, h2 = hs || st; for (const k in this.parts) { const q = this.parts[k].geo.soft; if (q && q.kilt) { const a = soft.kilt; soft.kilt = a ? { r: a.r.map((v, i) => Math.max(v, q.kilt.r[i])), y: Math.min(a.y, q.kilt.y) } : q.kilt; } }
      soft.hair = !/^(short|pixie|afro|bun|spacebuns|ponytail)$/.test(h2); soft.tail = h2 === 'ponytail'; soft.cape = !!(O.back && /cape/.test(O.back)); soft.scarf = !!(O.neck && /scarf/.test(O.neck)); soft.ears = !!(O.hairacc && /bunnyears/.test(O.hairacc) && !O.hat); this.soft = soft; this.wide = soft.kilt && soft.kilt.y < .3 ? clamp((soft.kilt.r[1] - .20) * 3, 0, .26) : 0; this.rev = (this.rev || 0) + 1; return this;
    }
    do(name, ms, o = {}) { this.act = { name, t: 0, d: ms / 1000, o }; }
    get busy() { return !!this.act; }
    land(v) { this.dipV -= Math.min(v, 5.5) * 1.3; } // her knees and arms take the landing
    // a foot stays where it is on the floor while the rest of her moves: thigh and knee follow from that
    legTo(S, T, w) {
      const d = S === 'L' ? 1 : -1, H = this.B.hips, L = this.B['leg' + S], K2 = this.B['shin' + S], F2 = this.B['foot' + S];
      v3.copy(T).sub(H.position).applyQuaternion(qh.copy(H.quaternion).invert()); v3.x -= d * .072; v3.y += .02;
      const D = clamp(v3.length(), .15, THIGH + SHIN - .0015); v3.setLength(D); const k = PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - D * D) / (2 * THIGH * SHIN), -1, 1)), y0 = -(THIGH + SHIN * cos(k)), z0 = -SHIN * sin(k);
      const rz = Math.asin(clamp(v3.x / Math.max(-y0, .10), -.8, .8)), y1 = y0 * cos(rz); let rx = Math.atan2(v3.z, v3.y) - Math.atan2(z0, y1); while (rx > PI) rx -= TAU; while (rx < -PI) rx += TAU;
      L.rotation.set(lerp(L.rotation.x, rx, w), L.rotation.y * (1 - w), lerp(L.rotation.z, rz, w)); K2.rotation.set(lerp(K2.rotation.x, k, w), K2.rotation.y * (1 - w), K2.rotation.z * (1 - w)); F2.rotation.set(lerp(F2.rotation.x, -(H.rotation.x + rx + k) * .92, w), F2.rotation.y * (1 - w), lerp(F2.rotation.z, -(H.rotation.z + rz) * .9, w));
    }
    // how far the lowest part of her is from the floor (feet, knees or bottom)
    lowest() {
      const H = this.B.hips; let m = H.position.y - .112; ['L', 'R'].forEach(S => { const d = S === 'L' ? 1 : -1; qh.copy(H.quaternion); v3.set(d * .072, -.02, 0).applyQuaternion(qh).add(H.position); qh.multiply(this.B['leg' + S].quaternion); v3.add(v4.set(0, -THIGH, 0).applyQuaternion(qh)); m = Math.min(m, v3.y - .052); qh.multiply(this.B['shin' + S].quaternion); v4.set(0, -SHIN, 0).applyQuaternion(qh); const up = clamp(-v4.y / SHIN); v3.add(v4); m = Math.min(m, v3.y - lerp(.046, ANKLE, up * up)); }); return m;
    }
    puff(x, y) { this.B.head.scale.set(HS * x, HS * y, HS); this.B.head.position.y = .06 + HEAD_Y - 1.14; } // her head is modelled large and worn at a child's size

    /* ---------- moving ---------- */
    pose(dt) {
      const t = this.t, P = this.tgt, v = this.vel, w = clamp(v / .9), F = { smile: .8, open: 0, happy: 0, wide: .4, brow: 0, tilt: 0, pout: 0, shut: 0 };
      const plant = { L: 1, R: 1 }, up = { L: 0, R: 0 }, R3 = [0, 0, 0]; let own = 0; // plant: this foot stands on the floor; up: it is lifted a little; R3: where her hips move to
      const s = (n, x = 0, y = 0, z = 0) => { P[n] = [x, y, z]; if (own && n.length === 4 && n[0] === 'l') plant[n[3]] = 0; }, rt = (x = 0, y = 0, z = 0) => { R3[0] = x; R3[1] = y; R3[2] = z; };
      if (this.spinA && !(this.act && this.act.name === 'twirl')) { this.yaw += this.spinA; if (this.turn == null) this.turn = 0; this.spinA = 0; } // a twirl that was cut short turns back round
      const br = sin(t * 1.9), slow = sin(t * .43) * .6 + sin(t * .71 + 1.3) * .4;
      let lift = 0, k = 11, headAdd = [0, 0, 0], quick = 2, air = 0, floor = 0; if (this.carry) this.carryUp = 1;
      // standing: she breathes, and every few seconds rests on her other leg
      if ((this.wtAt -= dt) < 0) { this.wtAt = rnd(3.5, 9); this.wtTo = this.wtTo > .2 ? -rnd(.5, 1) : this.wtTo < -.2 ? rnd(.5, 1) : pick([-1, 1]) * rnd(.6, 1); } this.wt = glide(this.wt, this.wtV, 0, this.poser ? this.wtTo * .3 : this.wtTo, 3.4, dt); const wt = this.wt;
      rt(wt * .026 + slow * .003, -.004 - Math.abs(wt) * .004 + br * .0015, 0); s('hips', 0, wt * .03, wt * .055); s('spine', .02 + br * .010, 0, -wt * .050); s('chest', br * .014, -wt * .03, -wt * .022); s('neck', 0, 0, wt * .012); s('head');
      s('armL', .04 + br * .012 + slow * .02, 0, .25 + br * .014 - wt * .02); s('armR', .04 + br * .012 - slow * .02, 0, -.25 - br * .014 - wt * .02); s('foreL', -.27 - slow * .03); s('foreR', -.27 + slow * .03); s('handL', -.08); s('handR', -.08); if (this.wide) { P.armL[2] += this.wide; P.armR[2] -= this.wide; }
      s('legL', 0, 0, .03); s('legR', 0, 0, -.03); s('shinL', .03); s('shinR', .03); s('footL'); s('footR'); own = 1;
      const carry = () => { if (this.carry) { s('armR', -.42 + br * .02, 0, -.22); s('foreR', -1.35 - br * .02, 0, .10); s('handR', 0, 0, 0); } };
      carry();
      if (w > .02) { own = 0; // walking: her feet leave the floor little by little
        const run = clamp((v - 1.8) / .9); this.phase += dt * v * (5.8 - run * .8); rt(cos(this.phase) * -.012 * w, 0, 0); const f = this.phase, a = (.58 + .18 * run) * w, S = sin(f);
        const st = a * (1 - (this.wide || 0) * 1.7); s('legL', -S * st, 0, .02); s('legR', S * st, 0, -.02);
        s('shinL', Math.max(0, cos(f)) * 1.0 * w + .06); s('shinR', Math.max(0, -cos(f)) * 1.0 * w + .06);
        s('footL', -.12 * cos(f) * w); s('footR', .12 * cos(f) * w);
        s('armL', S * .6 * w, 0, .24); s('armR', -S * .6 * w, 0, -.24); s('foreL', -.45 - .2 * S * w); s('foreR', -.45 + .2 * S * w); s('handL', -.10 + S * .28 * w, 0, 0); s('handR', -.10 - S * .28 * w, 0, 0); if (this.wide) { P.armL[2] += this.wide; P.armR[2] -= this.wide; }
        s('hips', .03 + .07 * run, S * .10 * w, cos(f) * .03 * w); s('chest', .03, -S * .13 * w, 0); headAdd = [-.03, S * .04, sin(f) * .02]; quick = 2.2;
        lift = Math.abs(cos(f)) * .028 * w - .010 * w; k = 20; F.smile = .95; carry(); own = 1;
      }
      const A = this.act;
      if (A) {
        A.t += dt; const q = A.t, e = Math.min(1, q / .18, (A.d - q) / .22), n = A.name;
        k = 15; quick = 1.45; const ez = smooth(0, .3, q) * (1 - smooth(A.d - .35, A.d, q));
        if (n === 'wave') { const b = sin(q * 9.5) * ez; s('armR', -.15, 0, -2.35 - b * .06); s('foreR', -.30, 0, b * .46); s('handR', 0, 0, sin(q * 9.5 - .7) * .34 * ez); headAdd = [0, 0, .09 * ez]; rt(.022, -.004, 0); s('spine', .01, 0, .05); F.smile = 1; F.open = .55; F.wide = .7; F.brow = .8; }
        if (n === 'laugh') { const j = sin(q * 15) * ez, h = ez; rt(0, -.012 * h + .010 * j, -.02 * h); s('spine', -.07 * h + j * .018, 0, 0); s('chest', -.05 * h + j * .022, 0, 0); s('armL', -.38, 0, .42); s('armR', -.38, 0, -.42); s('foreL', -1.02, 0, -.62); s('foreR', -1.02, 0, .62); s('handL', -.15); s('handR', -.15); headAdd = [-.10 * h + j * .03, 0, .05 * sin(q * 2.4) * h]; F.shut = h > .5 ? 1 : 0; F.happy = 1; F.smile = 1; F.open = .55 + .35 * j; F.wide = 1; F.brow = .7; k = 18; } // hands on his belly: ho ho ho
        if (n === 'giggle') { const j = sin(q * 17) * .5 + sin(q * 23 + 1) * .3, h = ez * (.75 + .25 * sin(q * 2.6)); // one hand at her mouth, one on her tummy, shoulders shaking
          s('armL', -.62, 0, -.02); s('foreL', -1.55, 0, -.72); s('armR', -.98, 0, -.02); s('foreR', -1.98, 0, .42); s('handR', -.1, 0, .1); s('spine', .19 * h + j * .012, 0, .03 * h); s('chest', .13 * h + j * .020, 0, .02 * h); s('hips', .05 * h, 0, wt * .04); rt(wt * .02, -.030 * h + j * .003, -.03 * h); headAdd = [.02 + j * .018, 0, .11 * h * (wt < 0 ? -1 : 1)]; F.happy = 1; F.shut = 1; F.smile = 1; F.open = .7 + .25 * sin(q * 17); F.wide = .9; F.brow = .9; }
        if (n === 'pat') { s('armL', -.25, 0, .16); s('armR', -.25, 0, -.16); s('foreL', -.9, 0, -.7); s('foreR', -.9, 0, .7); headAdd = [.10, 0, sin(q * 3) * .14]; F.shut = 1; F.happy = .9; F.smile = 1; F.wide = .55; }
        if (n === 'boop') { headAdd = [-.16 * Math.exp(-q * 3), 0, 0]; F.pout = q < .7 ? 1 : 0; F.brow = 1; F.open = q < .7 ? .3 : 0; this.cross = q < .8 ? 1 : 0; }
        if (n === 'jump') { // knees bend, arms swing, up and down again
          const T0 = .19, T1 = A.o.air || .44, p = clamp((q - T0) / T1), h = A.o.h || .27, u = p > 0 && p < 1, c = q < T0 ? smooth(0, T0, q) : 0; air = 1; lift = 4 * p * (1 - p) * h; if (p >= 1 && !A.hit) { A.hit = 1; this.land(3.2); }
          rt(0, -.15 * c - (u ? .07 * sin(p * PI) : 0), -.05 * c); s('spine', .30 * c + .04); s('chest', .12 * c); if (p < 1) { s('armL', c ? .75 * c : -.9, 0, c ? .3 : 1.25); s('armR', c ? .75 * c : -.9, 0, c ? -.3 : -1.25); s('foreL', -.35); s('foreR', -.35); } this.toe = u ? .5 * sin(p * PI) : 0; F.open = .8; F.smile = 1; F.wide = .8; F.brow = 1; k = 18; }
        if (n === 'leap') { // through the air to somewhere else: main.js moves her, this is how her body does it
          const T0 = A.o.pre, p = clamp((q - T0) / A.o.air), c = q < T0 ? smooth(0, T0, q) : 0, m = p > 0 && p < 1 ? sin(p * PI) : 0; rt(0, -.16 * c - .09 * m, -.06 * c); s('spine', .32 * c + .10 * m); s('chest', .14 * c); if (p < 1) { s('armL', c ? .8 * c : -1.0 + p * .5, 0, c ? .3 : .75); s('armR', c ? .8 * c : -1.0 + p * .5, 0, c ? -.3 : -.75); s('foreL', -.4); s('foreR', -.4); } this.toe = .45 * m; F.open = .5; F.smile = 1; F.wide = .7; F.brow = .8; k = 18; }
        if (n === 'bounce') { const u = (q / .604 + .11) % 1, on = u < .22, p = on ? 0 : (u - .22) / .78, h = 4 * p * (1 - p); air = 1; lift = (on ? -.07 * sin(u / .22 * PI) : h * .46) * e; const c = on ? sin(u / .22 * PI) : 0; rt(0, (-.10 * c - .10 * h) * e, 0); s('armL', -.25 - .3 * c, 0, .55 + h * 1.3); s('armR', -.25 - .3 * c, 0, -.55 - h * 1.3); s('foreL', -.35); s('foreR', -.35); s('spine', .10 * c); this.toe = .4 * h; F.open = .55 + .4 * h; F.smile = 1; F.wide = .9; F.happy = 1; F.shut = h > .7 ? 1 : 0; F.brow = 1; k = 20; quick = 1.8; }
        if (n === 'dance') {
          const b = q * PI * 2 * 1.0, m = Math.floor(q / 2) % 3, h = sin(b), h2 = sin(b * 2);
          rt(h * .050, -.022 - .016 * cos(b * 2), 0); s('hips', 0, h * .10, h * .075); s('spine', 0, h * .10, -h * .11); s('chest', 0, h * .10, -h * .05); up.L = .055 * Math.max(0, -sin(b + .4)) * ez; up.R = .055 * Math.max(0, sin(b + .4)) * ez;
          if (m === 0) { s('armL', -.3, 0, 1.9 + h * .5); s('armR', -.3, 0, -1.9 + h * .5); s('foreL', -.5, 0, .3); s('foreR', -.5, 0, -.3); }
          if (m === 1) { s('armL', -1.1, 0, .25 + h * .3); s('armR', -1.1, 0, -.25 + h * .3); s('foreL', -1.25 + h2 * .4, 0, 0); s('foreR', -1.25 - h2 * .4, 0, 0); }
          if (m === 2) { s('armL', -.2, 0, h > 0 ? 2.5 : .7); s('armR', -.2, 0, h > 0 ? -.7 : -2.5); s('foreL', -.3, 0, h > 0 ? 0 : -1.4); s('foreR', -.3, 0, h > 0 ? 1.4 : 0); }
          headAdd = [Math.abs(h2) * .06, 0, h * .14]; F.smile = 1; F.open = m === 1 ? .2 : .6; F.wide = .85; F.brow = .7; F.happy = 1; F.shut = m === 1 ? 1 : 0; k = 16;
        }
        if (n === 'twirl') { this.spinA = smooth(0, 1, q / (A.d * .8)) * TAU; s('armL', -.1, 0, 1.25); s('armR', -.1, 0, -1.25); s('foreL', -.2); s('foreR', -.2); rt(.03, -.01, 0); s('legR', -.25); s('shinR', .7); lift = sin(clamp(q / (A.d * .8)) * PI) * .03; F.smile = 1; F.open = .5; F.wide = .8; F.happy = 1; F.shut = q < A.d * .7 ? 1 : 0; k = 16; }
        if (n === 'kick') { const p = clamp((q - .25) / .25); s('legR', q < .28 ? .6 : lerp(.6, -1.15, p) * (q > .75 ? 0 : 1), 0, -.02); s('shinR', q < .28 ? 1.0 : .1); s('armL', -.4, 0, .9); s('armR', .4, 0, -.9); rt(.045, -.03, 0); s('spine', .06, 0, -.05); F.open = .5; F.smile = 1; F.brow = .8; k = 20; }
        if (n === 'hair') { const sd = A.o.side || 1; headAdd = [.03, -sd * .10, sd * .16]; F.smile = .95; F.brow = .5; }
        if (n === 'reach') { s('armR', -1.5, 0, -.1); s('foreR', -.25); s('armL', -1.5, 0, .1); s('foreL', -.25); s('spine', .12 + (this.leanTo || 0)); if (this.leanTo != null) { const o = this.sideL; s('armL', -.5, 0, .2); s('foreL', -.6); s('armR', -.5, 0, -.2); s('foreR', -.6); } F.smile = 1; F.brow = .6; }
        if (n === 'cheer') { // jumping for joy: each hop has a push and a landing
          const N = Math.max(1, Math.round((A.d - .2) / .46)), C = (A.d - .18) / N, i = Math.floor(q / C), u = i < N ? (q - i * C) / C : 1, a0 = .36, p = clamp((u - a0) / (.86 - a0)), c = u < a0 ? sin(u / a0 * PI * .8) : 0, h = 4 * p * (1 - p); air = 1; lift = h * .085; if (p >= 1 && A.hit !== i) { A.hit = i; this.land(1.5); }
          rt(0, -.075 * c - .02 * h, -.02 * c); s('spine', .09 * c - .04 * h); const m = 2.05 + .45 * h - .25 * c; s('armL', -.30, 0, m); s('armR', -.30, 0, -m); s('foreL', -.45 + .3 * h, 0, -.15); s('foreR', -.45 + .3 * h, 0, .15); this.toe = .4 * h; headAdd = [-.06 * h, 0, 0]; F.happy = 1; F.shut = 1; F.smile = 1; F.open = .9; F.wide = 1; F.brow = 1; k = 16; }
        if (n === 'curl') { const m = sin(q * 2.6) * ez; rt(.024 * m, -.006, 0); s('hips', 0, 0, .04 * m); s('spine', .03, 0, -.05 * m); s('armL', -.62, 0, .22); s('armR', -.62, 0, -.22); s('foreL', -2.15, 0, -.34); s('foreR', -2.15, 0, .34); headAdd = [.02, 0, .12 * m]; F.smile = 1; F.shut = q < 1 ? 1 : 0; F.happy = 1; F.wide = .6; }
        if (n === 'munch') { F.open = .25 + .45 * Math.abs(sin(q * 14)); F.smile = .9; F.wide = .3; F.brow = .7; headAdd = [.05 * sin(q * 14), 0, sin(q * 7) * .05]; }
        if (n === 'no') { const m = Math.min(1, q * 5, (A.d - q) * 4); headAdd = [.03, sin(q * 7) * .46 * m, 0]; s('armR', -.55, 0, -.30); s('foreR', -1.75, 0, sin(q * 7 - .4) * .24); F.smile = .35; F.open = 0; F.brow = .7; F.wide = .1; F.pout = .35 * m; } // no, not yet
        if (n === 'point') { const S = A.o.side > 0 ? 'L' : 'R', z = A.o.side > 0 ? 1 : -1, b = sin(q * 6) * .06 * e; s('arm' + S, -.35, 0, z * (1.32 + b)); s('fore' + S, -.12, 0, z * .10); s('hand' + S, 0, 0, z * .06); headAdd = [0, z * .30, z * .06]; F.smile = .95; F.brow = .8; F.open = .2; }
        if (n === 'dizzy') { this.blinkAt = Math.max(this.blinkAt, .8); // round and round, then she shakes it off
          const c = q * 7, m = 1 - smooth(A.d - .5, A.d - .2, q), w2 = q > A.d - .36 ? sin(q * 22) * .20 : 0; rt(sin(c) * .045 * m, -.02 * m, cos(c) * .035 * m); s('hips', 0, 0, sin(c) * .05 * m); s('spine', cos(c) * .10 * m, 0, sin(c) * .13 * m); s('chest', cos(c) * .06 * m, 0, sin(c) * .06 * m); s('armL', -.15, 0, .75 * m + .2 + sin(c) * .15); s('armR', -.15, 0, -.75 * m - .2 + sin(c) * .15); s('foreL', -.5); s('foreR', -.5);
          headAdd = [cos(c - .6) * .12 * m, w2, sin(c - .6) * .20 * m]; F.smile = .1 + .8 * (1 - m); F.open = .35 * m; F.wide = .1; F.brow = .8 * m; F.tilt = -.5 * m; }
        if (n === 'gulp') { F.open = .15; F.pout = .8; F.brow = .9; headAdd = [-.12, 0, 0]; }
        if (n === 'wink') { headAdd = [-.04, 0, .16 * Math.min(1, q * 6)]; F.smile = 1; F.wide = .65; F.brow = .8; F.happy = 1; F.shut = q > .25 && q < .6 ? 1 : 0; }
        if (n === 'kickup') { s('legR', -.75, 0, -.10); s('shinR', .25); s('footR', -.3 + sin(q * 9) * .25, 0, 0); s('armL', -.1, 0, .7); s('armR', -.1, 0, -.7); rt(.05, -.01, 0); s('spine', -.05, 0, -.03); headAdd = [.20, 0, 0]; F.smile = 1; F.brow = .6; F.wide = .6; }
        if (n === 'nails') { s('armL', -1.15, 0, -.05); s('armR', -1.15, 0, .05); s('foreL', -1.15, 0, -.2); s('foreR', -1.15, 0, .2); s('handL', .5 + sin(q * 8) * .12, 0, 0); s('handR', .5 - sin(q * 8) * .12, 0, 0); headAdd = [.12, 0, 0]; F.smile = 1; F.brow = .5; F.wide = .6; }
        if (n === 'sway') { const m = sin(q * 3.1) * ez, m2 = sin(q * 3.1 - .55) * ez; rt(.042 * m, -.010 - .006 * m * m, 0); s('hips', 0, .05 * m, .060 * m); s('spine', .01, 0, -.075 * m); s('chest', 0, -.05 * m, -.03 * m); s('armL', .06 + .10 * m2, 0, .34 + .06 * m2); s('armR', .06 - .10 * m2, 0, -.34 + .06 * m2); s('foreL', -.35); s('foreR', -.35); headAdd = [0, 0, .08 * m2]; F.smile = 1; F.wide = .7; F.open = .2; F.brow = .5; }
        if (n === 'proud') { s('armL', .35, 0, .75); s('armR', .35, 0, -.75); s('foreL', -1.5, 0, -1.3); s('foreR', -1.5, 0, 1.3); s('chest', -.10); headAdd = [-.08, 0, .06 * sin(q * 5)]; F.smile = 1; F.wide = .75; F.brow = .7; }
        if (n === 'think') { s('armR', -.5, 0, -.42); s('foreR', -2.3, 0, .2); s('armL', -.35, 0, .10); s('foreL', -1.25, 0, -.95); headAdd = [-.08, .16, .12]; F.smile = .5; F.brow = .8; F.tilt = -.2; F.wide = .15; this.up = 1; }
        if (q >= A.d) { this.act = null; this.spinA = 0; this.cross = 0; this.up = 0; this.toe = 0; const d = A.o.done; if (d) d(); }
      }
      if (this.hold && !(A && /wave|jump|leap|bounce|cheer|kick|twirl|dance|reach/.test(A.name))) { // cuddling something
        const sq = this.hugT > 0 ? 1 : 0; if (this.hugT > 0) this.hugT -= dt;
        s('armL', -.86 - .1 * sq, 0, .02); s('armR', -.86 - .1 * sq, 0, -.02); s('foreL', -1.12 - .22 * sq, 0, -.62); s('foreR', -1.12 - .22 * sq, 0, .62);
        if (sq) { headAdd = [.18, 0, sin(t * 2.6) * .09]; F.shut = 1; F.happy = 1; F.smile = 1; F.wide = .7; }
      }
      if (this.poser) { const o = this.poser(s, F, t, dt, { head: headAdd, lift }) || {}; if (o.head) headAdd = o.head; if (o.lift != null) lift = o.lift; if (o.k) k = o.k; if (o.root) rt(...o.root); if (o.floor) floor = 1; if (o.up) { up.L = o.up[0]; up.R = o.up[1]; } if (!A) quick = o.quick || 2; } // an activity decides how she sits, reaches or lies
      // her head and eyes follow you
      let yaw = 0, pit = 0;
      if (this.lookAt) { const h = this.headPos(), d = this.lookAt.clone().sub(h); yaw = Math.atan2(d.x, d.z) - this.yaw - this.spinA; while (yaw > PI) yaw -= TAU; while (yaw < -PI) yaw += TAU; pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (Math.abs(yaw) > 2.2) yaw = 0; }
      const fol = this.follow == null ? 1 : this.follow; const hy = clamp(yaw, -.85, .85) * (w > .3 ? .5 : 1) * fol, hp = clamp(pit, -.45, .4) * fol;
      P.neck[1] += hy * .35; P.head[1] += hy * .6; P.head[0] += -hp * .65 + headAdd[0]; P.head[1] += headAdd[1]; P.head[2] += headAdd[2] - wt * .008;
      const g = this.U.uGaze.value, gx = this.up ? .012 : clamp((yaw - hy * .95) * .05, -.018, .018), gy = this.up ? .020 : clamp((pit - hp * .65) * .05, -.014, .014);
      g.x = damp(g.x, gx + (this.idleG ? this.idleG[0] : 0), 14, dt); g.y = damp(g.y, gy + (this.idleG ? this.idleG[1] : 0), 14, dt);
      // changing from one thing to another begins gently
      const an = A ? A.name : ''; if (an !== this.wasA || this.poser !== this.wasP) { this.wasA = an; this.wasP = this.poser; this.ease = 1; } this.ease = Math.max(0, this.ease - dt / .45);
      const soften = /jump|leap|bounce|kick|cheer|munch/.test(an) || floor < 0 ? 1 : 1 - .45 * this.ease; this.acc = damp(this.acc, clamp((v - (this.v0 || 0)) / Math.max(dt, .004), -9, 9), 8, dt); this.v0 = v; P.spine[0] += this.acc * .016; // she leans into a start and back into a stop
      const dip = this.dip; if (dip < -.001) { const q = -dip; P.spine[0] += q * 1.5; P.chest[0] += q * .6; P.armL[0] -= q * 2.2; P.armR[0] -= q * 2.2; P.armL[2] += q * 1.4; P.armR[2] -= q * 1.4; P.foreL[0] -= q * 1.2; P.foreR[0] -= q * 1.2; P.head[0] -= q * .9; }
      { const f = this.reachF || 0, r = this.reachS || 0; if (f || r) { P.spine[0] += f * .50; P.chest[0] += f * .26; P.neck[0] -= f * .22; P.head[0] -= f * .30; P.spine[2] -= r * .40; P.chest[2] -= r * .20; P.head[2] += r * .35; } } // leaning over to reach something
      for (const n in P) { const c = this.cur[n], q = P[n], cv = this.cv[n], kk = k * quick * soften * (LAG[n] || 1); for (let i = 0; i < 3; i++) c[i] = glide(c[i], cv, i, q[i], kk, dt); this.B[n].rotation.set(c[0], c[1], c[2]); }
      if (floor !== this.wasF) { this.wasF = floor; if (floor) { this.lift += this.root3[1] + this.over2; this.over2 = 0; this.liftV[0] += this.rootV[1]; this.root3[1] = this.rootV[1] = 0; } else { this.root3[1] += this.lift; this.rootV[1] += this.liftV[0]; this.lift = this.liftV[0] = 0; } } // from the floor she comes up from exactly where she is
      for (let i = 0; i < 3; i++) this.root3[i] = glide(this.root3[i], this.rootV, i, R3[i], k * quick * soften, dt);
      { const n = Math.ceil(dt / .009), h = dt / n; for (let i = 0; i < n; i++) { this.dipV += (-170 * this.dip - 15 * this.dipV) * h; this.dip = clamp(this.dip + this.dipV * h, -.31, .02); } } // the spring in her knees
      const H = this.B.hips; H.position.set(this.root3[0], .62 + this.root3[1] + this.dip * Math.max(this.pw.L, this.pw.R), this.root3[2]);
      // small steps when she turns on the spot
      this.trn = damp(this.trn, w < .2 ? Math.min(1, Math.abs(this.yawV[0]) / 2.2) : 0, 9, dt); this.stepP += dt * (6 + Math.abs(this.yawV[0]) * 1.6); if (this.trn > .03 && !air) { up.L += Math.max(0, sin(this.stepP)) * .045 * this.trn; up.R += Math.max(0, -sin(this.stepP)) * .045 * this.trn; }
      if (this.footAt && this.vel > .3) this.footAt = null;
      ['L', 'R'].forEach(S => { const d = S === 'L' ? 1 : -1, fa = this.footAt, on = fa || plant[S] ? 1 : 0, to1 = on * (1 - (fa ? 0 : smooth(.02, .35, w))), st = dt * 4.4; this.pl[S] += clamp(to1 - this.pl[S], -st, st); this.pw[S] = smooth(0, 1, this.pl[S]); if (this.pw[S] < .004) { if (this.fo && this.fo[S]) { this.fo[S].on = 0; this.fo[S].d.set(0, 0, 0); } return; }
        if (fa) { const p = fa[S], c = cos(this.yaw), n = sin(this.yaw), dx = p.x - this.pos.x, dz = p.z - this.pos.z; v4.set(dx * c - dz * n, p.y + ANKLE - this.pos.y - this.lift - this.over2, dx * n + dz * c); } else v4.set(d * (.084 + (this.wide || 0) * .05), ANKLE + up[S] - Math.min(0, this.lift) - this.over2, d * .008); { const m = this.fo = this.fo || {}, o = m[S] = m[S] || { d: new Vector3(), at: new Vector3(), fa: 0, on: 0 }, f1 = fa ? 1 : 0; if (o.fa !== f1 && o.on) o.d.copy(o.at).sub(v4); o.fa = f1; o.on = 1; o.d.multiplyScalar(Math.exp(-11 * dt)); v4.add(o.d); o.at.copy(v4); } /* a new place to stand: her foot goes there, it is not suddenly there */ this.legTo(S, v4, this.pw[S]); if (this.pw[S] > .99) ['leg', 'shin', 'foot'].forEach(n => { const e = this.B[n + S].rotation, c = this.cur[n + S], q = this.cv[n + S]; c[0] = e.x; c[1] = e.y; c[2] = e.z; q[0] = q[1] = q[2] = 0; }); /* so that whatever her legs do next begins from here */ if (this.toe && !fa) this.B['foot' + S].rotation.x += this.toe * this.pw[S]; });
      // sitting or crouching, she rests on the floor with whatever is lowest
      if (floor) this.lift = glide(this.lift, this.liftV, 0, -this.lowest(), 26, dt); else if (air) { const d = damp(this.lift, lift, 60, dt) - this.lift, m = 3.4 * dt; this.lift += clamp(d, -m, m); this.liftV[0] = 0; } else this.lift = glide(this.lift, this.liftV, 0, lift, this.lift < -.04 && !lift ? 11 : 26, dt);
      const ov = !air && !floor && !this.tilt && Math.abs(this.pos.y) < .02 ? Math.max(0, -this.lowest() - this.lift - .012) : 0; this.over2 = ov > this.over2 ? ov : damp(this.over2, ov, 14, dt); // never through the floor, whatever she is in the middle of
      this.low = .62 - H.position.y - this.lift - this.over2;
      // face
      const f = this.face; for (const n in F) f[n] = damp(f[n], F[n], n === 'open' ? 24 : 14, dt);
      this.blinkAt -= dt; if (this.blinkAt < -.16) this.blinkAt = rnd(1.8, 4.6);
      const bl = this.blinkAt < 0 ? 1 - Math.abs(this.blinkAt + .08) / .08 : 0, U = this.U;
      U.uBlink.value = Math.max(U.uPk.value === 5 ? 0 : clamp(bl), smooth(.1, .9, f.shut), this.shutK || 0); U.uHappy.value = f.shut > .1 && !(this.shutK > .05) ? f.happy : 0; U.uSmile.value = f.smile; U.uOpen.value = f.open; U.uWide.value = f.wide; U.uBrow.value = f.brow; U.uTilt.value = f.tilt; U.uPout.value = f.pout; U.uDizzy.value = damp(U.uDizzy.value, A && A.name === 'dizzy' && A.t < A.d - .4 ? 1 : 0, 12, dt); U.uSpin.value = t * 1.6; U.uGrin.value = damp(U.uGrin.value, this.grin, 9, dt);
    }
    headPos() { return new Vector3(this.pos.x, this.pos.y + HEAD_Y + .36 * HS, this.pos.z); }
    update(dt) { this.sph.center.copy(this.B.hips.position);
      this.t += dt;
      const x0 = this.pos.x, z0 = this.pos.z;
      // walk to where she is going
      let want = 0, lim = 9;
      const G0 = this.goal; let wx = 0, wz = 0, td = 0;
      if (G0) { // along the corners of her path, slowing down only at the end
        const L = G0.path; let rem = 0; for (;;) { const c = L[G0.i]; wx = c[0]; wz = c[1]; td = Math.hypot(wx - this.pos.x, wz - this.pos.z); if (G0.i < L.length - 1 && td < .04 + this.vel * .010) G0.i++; else break; }
        rem = td; for (let k = G0.i; k < L.length - 1; k++) rem += Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]);
        if (rem < .015) { this.goal = null; this.vel = Math.min(this.vel, .3); this.turn = G0.yaw != null ? G0.yaw : 0; if (G0.done) G0.done(); }
        else { const a = Math.atan2(wx - this.pos.x, wz - this.pos.z); this.turn = a; let da = a - this.yaw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const face = cos(da); lim = Math.sqrt(.04 + 11 * rem); // she slows down in time to stop, and before a corner
          for (let k = G0.i, s = td, px = this.pos.x, pz = this.pos.z; k < L.length - 1 && s < 1.6; k++) { const ax = L[k][0] - px, az = L[k][1] - pz, bx = L[k + 1][0] - L[k][0], bz = L[k + 1][1] - L[k][1], la = Math.hypot(ax, az), lb = Math.hypot(bx, bz); if (la > .02 && lb > .02) { const c = clamp((ax * bx + az * bz) / la / lb, -1, 1), t = Math.sqrt(Math.max(.0001, 2 - 2 * c)); lim = Math.min(lim, Math.sqrt((1.5 / t) ** 2 + 11 * s)); } s += lb; px = L[k][0]; pz = L[k][1]; }
          want = Math.min(G0.v, lim) * (face > .7 ? 1 : face > 0 ? .3 + face : .12) * (this.poser ? 1 : clamp(1.25 - this.low * 6)); }
      }
      if (this.push != null && !G0) want = this.push; // walking behind a trolley, which leads the way
      this.vel = Math.min(lim, damp(this.vel, want, want > this.vel ? 7 : 11, dt));
      const cx = this.pos.x, cz = this.pos.z;
      if (this.goal && this.goal === G0 && this.vel > .01) { const st = Math.min(td, this.vel * dt); this.pos.x += (wx - this.pos.x) / (td || 1) * st; this.pos.z += (wz - this.pos.z) / (td || 1) * st; }
      else if (this.push == null && !this.goal && !this.poser && this.mvx && this.vel > .06 && Math.abs(this.endX - cx) < .001 && Math.abs(this.endZ - cz) < .001) { const h = Math.hypot(this.mvx, this.mvz) || 1, nx = this.pos.x + this.mvx / h * this.vel * dt, nz = this.pos.z + this.mvz / h * this.vel * dt; if (!K.nav || !K.nav.hit(nx, nz, .8)) { this.pos.x = nx; this.pos.z = nz; } } // called away in the middle of a step: she does not stop dead
      if (this.goal || this.vel <= .06) { this.mvx = this.pos.x - cx; this.mvz = this.pos.z - cz; } this.endX = this.pos.x; this.endZ = this.pos.z;
      let dy = 0;
      if (this.turn != null) { let da = this.turn - this.yaw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const y0 = this.yaw; this.yaw = glide(this.yaw, this.yawV, 0, this.yaw + da, 15, dt); dy = this.yaw - y0; } else this.yawV[0] = 0;
      const oy = this.group.position.y;
      this.pose(dt);
      this.group.position.set(this.pos.x, this.pos.y + this.lift + this.over2, this.pos.z); this.group.rotation.y = this.yaw + this.spinA; this.tilt = damp(this.tilt, this.tiltTo, 5, dt); this.group.rotation.x = this.tilt; if (this.leanZ != null) { this.group.rotation.z = 0; this.group.rotateOnWorldAxis(Z1, this.leanZ); } else if (this.wasLean) this.group.rotation.z = 0; this.wasLean = this.leanZ != null; // riding in something that rocks
      if (this.wings) { const f = .35 + .28 * sin(this.t * (this.vel > .3 || this.lift > .05 || this.pos.y > .1 ? 11 : 3.2)); this.B.wl.rotation.y = f; this.B.wr.rotation.y = -f; } 
    }
  };
})();
