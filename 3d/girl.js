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
    ['wl', 'chest', [.03, .02, -.125]], ['wr', 'chest', [-.03, .02, -.125]], 
  ];
  // every finger has its own two joints: f = at the knuckle, g = in the middle; thm, thn = the thumb
  const FING = [[.023, .040], [.0075, .046], [-.0085, .043], [-.023, .034]]; // pointing finger first: where it sits, how long it is
  ['L', 'R'].forEach(S => { const d = S === 'L' ? 1 : -1; FING.forEach(([z, l], i) => { BONES.push(['f' + S + i, 'hand' + S, [0, -.055, z * .92]], ['g' + S + i, 'f' + S + i, [-d * .003, -.003 - l * .5, z * .13]]); }); BONES.push(['thm' + S, 'hand' + S, [0, -.018, .024]], ['thn' + S, 'thm' + S, [-d * .004, -.018, .020]]); });
  /* soft things hang on little chains of bones that soft.js swings: her hair (7 strands round the back), a skirt (8 round her waist), a cape, a scarf, long ears, a ponytail.
     nodes = where the joints are, measured from the bone the chain hangs on; the last one is only its end */
  const HAIR = Array.from({ length: 7 }, (_, i) => 1.15 + i * (TAU - 2.3) / 6), KILT = [[.70, .135], [.54, .205], [.36, .25], [.14, .28]], CH = [];
  const chain = (kind, name, parent, nodes, o = {}) => { nodes.slice(0, -1).forEach((p, i) => { const q = i ? nodes[i - 1] : [0, 0, 0]; BONES.push([name + i, i ? name + (i - 1) : parent, p.map((v, k) => v - q[k])]); }); CH.push(Object.assign({ kind, parent, nodes, names: nodes.slice(0, -1).map((_, i) => name + i) }, o)); };
  HAIR.forEach((a, i) => chain('hair', 'h' + i, 'head', [0, 1, 2, 3].map(k => [sin(a) * .385, .26 - k * .24, cos(a) * .355]), { az: a }));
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
  // a skirt follows the chains round her waist
  const wKilt = q => { const y = q[1], a = smooth(.75, .63, y), b = smooth(.60, .48, y), c = smooth(.42, .30, y), t = (Math.atan2(q[0], q[2]) / (PI / 4) + 8) % 8, i = Math.floor(t) % 8, f = t - Math.floor(t), j = (i + 1) % 8, r = [[IX.hips, 1 - a]]; [[0, a * (1 - b)], [1, b * (1 - c)], [2, c]].forEach(([k, w]) => { r.push([IX['k' + i + k], w * (1 - f)], [IX['k' + j + k], w * f]); }); return r; };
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
    uniform vec2 uGaze; uniform float uBlink, uHappy, uSmile, uOpen, uWide, uBrow, uTilt, uPout; uniform vec3 uIris, uHairC, uLip, uCheek, uLid; uniform float uGloss, uShade, uRouge, uLidA, uLipA, uCheekA, uLash, uGrin, uDizzy, uSpin, uFoam, uPuff, uLiner, uDirt[8];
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
      o = vec4(cheek.rgb, cheek.a); o = over(o, uCheek, .20 * dot2(p - vec2(0., -.104), vec2(.026, .022)));
      // nose: light on the ridge and the tip, shade beside it and underneath, two nostrils
      float br = smoothstep(.035, -.02, p.y) * smoothstep(-.112, -.080, p.y);
      gSh += br * (.26 * exp(-pow((p.x - .034) / .013, 2.)) + .10 * exp(-pow((p.x + .033) / .012, 2.))); gSh += .55 * dot2(p - vec2(.004, -.1385), vec2(.040, .0085));
      float wing = abs(length((vec2(ax0, p.y) - vec2(.029, -.112)) / vec2(1., .95)) - .0225) - .0016; gSh += .75 * (1. - smoothstep(-.001, .004, wing)) * smoothstep(.030, .042, ax0) * smoothstep(-.095, -.108, p.y);
      gSh += 1.5 * (1. - smoothstep(.55, 1.15, length((vec2(ax0, p.y) - vec2(.0165 + (p.y + .1275) * .5, -.1275)) / vec2(.0105, .0056))));
      gHi += .50 * dot2(p - vec2(-.007, -.092), vec2(.012, .011)) + .20 * br * exp(-pow((p.x + .003) / .007, 2.)); gSh += .16 * exp(-pow(p.x / .008, 2.)) * smoothstep(-.176, -.166, p.y) * smoothstep(-.142, -.150, p.y);
      // eyes
      vec2 e = vec2(abs(p.x) - .148, p.y + .022); e.y -= e.x * (.10 - uTilt * .15) * (1. - uBlink * 1.9);
      float rx = .073, ryT = .076, ryB = .066, c = mix(-.030, .030, uHappy);
      float hT = mix(ryT, c, uBlink), hB = mix(-ryB, c, uBlink), xx = clamp(1. - e.x * e.x / (rx * rx), 0.0005, 1.), sq = pow(xx, .5);
      float yT = hT * sq, yB = hB * sq, sl = 1. / (rx * rx) * -e.x / sq;
      float dT = (e.y - yT) / min(3.5, sqrt(1. + hT * hT * sl * sl)), dB = (yB - e.y) / min(3.5, sqrt(1. + hB * hB * sl * sl));
      float inside = max(max(dT, dB), abs(e.x) - rx);
      // eyelid colour
      float lid = mix(clamp(1. - max(0., e.y - yT) / .036, 0., 1.), 1. - smoothstep(.026, .058, e.y - yT), uShade) * step(yT, e.y) * (1. - smoothstep(rx * mix(.75, .90, uShade), rx * mix(1.12, 1.34, uShade), abs(e.x - .008 * uShade))); o = over(o, uLid, lid * uLidA); gHi += .28 * uShade * dot2(vec2(e.x + .008, e.y - yT - .012), vec2(.030, .007)) * step(yT, e.y);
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
      float ln = max(abs(dT) - mix(.0042, .0088, t) * (1. + uLiner * .95), abs(e.x) - rx * .995); o = over(o, ink, fill(ln)); if (uLiner > .5) o = over(o, ink, fill(seg(e, vec2(rx * .90, hT * .42), vec2(rx * 1.42, hT * .42 + .032 * (1. - uBlink * .7)), .0090, .0014)));
      float up = mix(1., mix(-.55, -.15, uHappy), uBlink);
      vec2 a1 = vec2(rx * .97, hT * .24), a2 = vec2(rx * .86, hT * .51), a3 = vec2(rx * .68, hT * .733);
      float la = min(seg(e, a1, a1 + vec2(.030, .013 * up) * uLash, .0068, .0012), min(seg(e, a2, a2 + vec2(.025, .023 * up) * uLash, .0056, .001), seg(e, a3, a3 + vec2(.016, .026 * up) * uLash, .0046, .001))); o = over(o, ink, fill(la));
      o = over(o, ink, .30 * fill(max(abs(dB) - .0020, abs(e.x - .012) - rx * .72)) * (1. - uBlink));
      // brows
      vec2 b = vec2(abs(p.x) - .150, p.y - .118 - uBrow * .017); b.y += b.x * uTilt * .5 + b.x * b.x * 3.6; float bw = mix(.0100, .0050, clamp((b.x + .055) / .115, 0., 1.)); o = over(o, uHairC, fill(max(abs(b.y) - bw, abs(b.x - .002) - .058 + abs(b.y) * .5)));
      // mouth: a full upper lip with its little dip, a rounder lower one, and the line between them
      vec2 m = p - vec2(0., -.200); float w = mix(.066, .096, uWide) * (1. - .42 * uPout), mx = clamp(1. - m.x * m.x / (w * w), 0., 1.), cv = uSmile * .036, um = abs(m.x) / w;
      float mid = -cv * mx + cv * .55, top = mid + uOpen * .010 * mx, bot = mid - uOpen * .078 * pow(mx, .62), hU = (.0185 + .006 * uPout) * pow(mx, .72) * (1. - .34 * exp(-pow(m.x / .013, 2.))), hL = (.0255 + .006 * uPout) * pow(mx, .66), op = smoothstep(.04, .12, uOpen);
      float dm = max(max((m.y - top) * .85, (bot - m.y) * .6), abs(m.x) - w);
      vec3 ins = mix(vec3(.46, .07, .13), vec3(1., .47, .52), fill(length((m - vec2(0., bot + .004)) / vec2(1.25, 1.)) - .034 * (.4 + uOpen))); ins = mix(ins, vec3(1.), fill(max(abs(m.y - top + .004) - .0125, abs(m.x) - w * .74)) * smoothstep(.25, .5, uOpen));
      gSh += (1. - op * .5) * .42 * dot2(m - vec2(.002, bot - hL - .0085), vec2(w * .62, .0075)); gSh += .45 * dot2(vec2(abs(m.x) - w - .005, m.y - cv * .55), vec2(.008, .010));
      float lipU = max(m.y - top - hU, top - m.y), lipL = max(m.y - bot, bot - hL - m.y), lips = max(min(lipU, lipL) * .8, abs(m.x) - w), lk = fill(lips); gSh *= 1. - lk; gHi *= 1. - lk;
      vec3 lc = uLip * mix(.92, 1., smoothstep(-.002, .004, bot - m.y)); lc = mix(lc, lc * .86, smoothstep(.55, 1., um)); lc = mix(lc, uLip * .62, .38 * smoothstep(.0040, .0, min(abs(m.y - top), abs(m.y - bot))));
      lc = mix(lc, vec3(1.), mix(.30, .62, uGloss) * dot2(m - vec2(-w * .20, bot - hL * .46), vec2(w * .24, hL * .20)) + mix(.12, .30, uGloss) * dot2(vec2(abs(m.x) - w * .27, m.y - top - hU * .60), vec2(w * .10, .0032)));
      o = over(o, ins, fill(dm) * op); o = over(o, lc, uLipA * lk);
      vec3 li = mix(uLip * .50, vec3(.36, .09, .13), .40); float lt = max(abs(m.y - top) * .9 - .0026, abs(m.x) - w * 1.02), lb = max(abs(m.y - bot) * .62 - .0024, abs(m.x) - w * .98);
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
  const hw = q => { // long hair hangs on the strands next to it
    const y = q[1] - HC[1]; if (y > -.05) return [[IX.head, 1]];
    const a = smooth(-.05, -.19, y), b = smooth(-.26, -.42, y), c = smooth(-.50, -.66, y), t = clamp(((Math.atan2(q[0], q[2]) + TAU) % TAU - 1.15) / ((TAU - 2.3) / 6), 0, 5.999), i = Math.floor(t), f = smooth(.15, .85, t - i), r = [[IX.head, 1 - a]];
    [[0, a * (1 - b)], [1, b * (1 - c)], [2, c]].forEach(([k, w]) => { r.push([IX['h' + i + k], w * (1 - f)], [IX['h' + (i + 1) + k], w * f]); }); return r;
  };
  const hh = only('head');
  const circ = d => { while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
  function hairGeo(M, style, hat) {
    const m = mat(...HC), c = '@5', lo = '@5#cbb6c6', tied = { ponytail: 1, spacebuns: 1, bun: 1, pigtails: 1, twintails: 1, braids: 1, sidepony: 1 }[style], pixie = style === 'pixie', afro = style === 'afro';
    const line = az => {
      const a = Math.abs(az), swoop = 1.02 + .20 * smooth(-.35, .95, az) + .17 * smooth(-.38, -.95, az), pts = .050 * Math.abs(sin(az * (pixie ? 6 : 4.2) + .5)) * (pixie ? 1.7 : 1);
      const side = tied ? 1.42 : pixie ? 1.46 : 1.40, back = tied ? 2.46 : pixie ? 2.05 : 2.3;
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
      const bob = LEN > -.5, wv = style === 'wavy' ? .030 : style === 'mermaid' ? .040 : 0, n = 9, W = bob ? hh : hw;
      const wave = (pts, ph) => { if (!wv) return pts; const cv = new THREE.CatmullRomCurve3(pts.map(p => new Vector3(...p))); return Array.from({ length: 15 }, (_, i) => { const t = i / 14, p = cv.getPoint(t), k = smooth(.12, .45, t); return [p.x * (1 + k * wv * 1.6 * sin(t * 15 + ph)), p.y, p.z * (1 + k * wv * 1.6 * sin(t * 15 + ph))]; }); }, O = wv ? { m: 26, end: .75 } : {};
      for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n - layer; i++) {
        const t = (i + layer * .5) / (n - 1), az = lerp(1.88, TAU - 1.88, t), x = sin(az), z = cos(az), mid = 1 - Math.abs(t * 2 - 1), r = layer ? .92 : 1, end = LEN - .05 * mid - (i % 2) * .035 + layer * .09, fl = bob ? -.05 : .02 + .02 * (i % 2) + wv;
        lock(wave([[x * .385 * r, .06, z * .355 * r], [x * .415 * r, -.18, z * .385 * r - .01], [x * .39 * r, lerp(-.18, end, .5), z * .37 * r - .015], [x * (.335 + fl) * r, end, z * (.33 + fl) * r - .01]], i), .112, .055, W, [x, 0, z], O);
      }
      const e1 = bob ? -.45 : LEN * .79, e2 = bob ? -.47 : LEN * .90;
      [1, -1].forEach(s => { lock(wave([[s * .365, .12, -.10], [s * .420, -.10, -.12], [s * .405, bob ? -.26 : lerp(-.1, e1, .5), -.05], [s * (bob ? .345 : .375), e1, bob ? .02 : .08]], 1), .070, .046, W, [s, 0, .3], O); lock(wave([[s * .350, .10, -.16], [s * .425, -.12, -.18], [s * .410, bob ? -.27 : lerp(-.1, e2, .5), -.15], [s * (bob ? .335 : .36), e2, -.08]], 2.5), .085, .048, W, [s, 0, -.1], O); });
    }
    const curl = (x, y, z, len, r, R, turns, w) => M.add(tube(Array.from({ length: turns * 8 + 1 }, (_, i) => { const t = i / (turns * 8), a = t * turns * TAU; return [x + sin(a) * R * (.6 + .5 * t), y - len * t, z + cos(a) * R * (.6 + .5 * t)]; }), t => r * (1 - .35 * t), { n: 7, m: turns * 10, up: [0, 1, 0] }), tone, { m, w, pc: none });
    if (style === 'curlylong') { for (let layer = 0; layer < 2; layer++) for (let i = 0; i < 10 - layer; i++) { const az = lerp(1.88, TAU - 1.88, (i + layer * .5) / 9), k = layer ? .84 : 1.02; curl(sin(az) * .385 * k, .10 - layer * .04, cos(az) * .355 * k, .78 + .06 * (i % 2) - layer * .08, .052, .040, 5, hw); } }
    if (pixie) { [1, -1].forEach(s => [[.13, .19, -.16], [.10, .08, -.20], [.05, -.05, -.17]].forEach(([y, z, e], i) => lock([[s * .36, y, z], [s * .405, y - .12, z + .01], [s * .385, e, z + .035]], .055 - i * .004, .028, hh, [s, 0, .3], { m: 9 }))); for (let i = 0; i < 7; i++) { const a = lerp(2.0, TAU - 2.0, i / 6); lock([[sin(a) * .36, -.05, cos(a) * .34], [sin(a) * .355, -.20, cos(a) * .335], [sin(a) * .28, -.30, cos(a) * .27]], .070, .030, hh, [sin(a), 0, cos(a)], { m: 8 }); } }
    if (afro) { const N = [[0, .20, -.10, .40, .36, .36], [.30, .16, -.02, .26], [-.30, .16, -.02, .26], [.36, -.10, -.08, .22], [-.36, -.10, -.08, .22], [0, -.12, -.30, .28], [.18, .33, .02, .22], [-.18, .33, .02, .22], [0, .40, .04, .22], [.22, -.16, -.26, .22], [-.22, -.16, -.26, .22]]; N.forEach(([x, y, z, a, b, d], j) => M.add(surf(26, 16, (u, v) => { const t = v * PI, q = u * TAU, k = 1 + .035 * sin(q * 7 + j) * sin(t * 6); return [(a) * k * sin(t) * sin(q), (b || a) * k * cos(t), (d || a) * k * sin(t) * cos(q)]; }), c, { m: m.clone().multiply(mat(x, y, z)), w: hh, pc: none, line: 1 })); }
    // hair ties and tails
    const tie = (x, y, z, r = .045, rz = 0) => M.add(ball(r * 1.35, r * .8, r * 1.35, 12), '@2', { m: m.clone().multiply(mat(x, y, z, 0, 0, rz)), w: hh });
    if (tied) [1, -1].forEach(s => lock([[s * .335, .13, .20], [s * .368, .03, .205], [s * .368, -.04, .20], [s * .352, -.10, .21]], .017, .012, hh, [s, 0, .5], { m: 9 }));
    const tail = (pts, th, w, n = 4) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, o = i ? th * .55 : 0; M.add(tube(pts.map(([x, y, z], j) => { const k = j ? 1 : 0; return [x + sin(a) * o * k, y * (j === pts.length - 1 ? 1 + .05 * i : 1), z + cos(a) * o * k]; }), t => th * (.45 + .75 * sin(Math.min(1, t * 1.35) * PI * .5)) * (1 - Math.pow(t, 4) * .98), { n: 11, m: 16, up: [0, 0, 1] }), (q, uv) => uv[1] > .85 ? lo : c, { m, w, pc: (q, uv) => [n > 1 && q[2] > -.2 && uv[1] > .22 && uv[1] < .30 ? .9 : 0, 0] }); } };
    if (style === 'ponytail') { const tw = q => { const y = q[1] - HC[1], a = smooth(.24, .10, y), b = smooth(-.02, -.22, y); return [[IX.head, q[2] > -.36 && y > .22 ? 1 : 0], [IX.t0, 1 - a], [IX.t1, a * (1 - b)], [IX.t2, b]]; }; tail([[0, .27, -.30], [0, .33, -.46], [0, .18, -.58], [0, -.10, -.58], [0, -.42, -.50]], .085, tw); tie(0, .285, -.355); }
    if (style === 'sidepony') { tail([[.30, .10, -.12], [.46, .08, -.08], [.50, -.14, .04], [.44, -.40, .12], [.36, -.62, .14]], .078, hw); tie(.345, .10, -.11); }
    if (style === 'pigtails') [1, -1].forEach(s => { tail([[s * .30, -.10, -.14], [s * .43, -.12, -.08], [s * .46, -.28, .0], [s * .41, -.50, .05]], .070, hw, 3); tie(s * .345, -.105, -.12, .040); });
    if (style === 'twintails') [1, -1].forEach(s => { tail([[s * .27, .24, -.08], [s * .44, .30, -.08], [s * .54, .08, -.06], [s * .52, -.28, -.02], [s * .42, -.66, .02]], .080, hw, 4); tie(s * .325, .265, -.08, .042); });
    if (style === 'braids') [1, -1].forEach(s => { for (let i = 0; i < 9; i++) { const t = i / 8, k = 1 - .35 * t; [1, -1].forEach(d => M.add(ball(.045 * k, .046 * k, .036 * k, 10), i > 7 ? lo : c, { m: m.clone().multiply(mat(s * (.36 + .035 * sin(t * PI) - .02 * t) + d * .020 * k, -.12 - t * .50 + (d > 0 ? .012 : -.012), .02 + .10 * t, 0, 0, d * .6)), w: hw, pc: none })); } tie(s * .345, -.66, .13, .030); M.add(tube([[s * .345, -.68, .13], [s * .34, -.78, .14]], t => .030 * (.6 + sin(t * PI)) * (1 - t * .5), { n: 8, m: 6 }), lo, { m, w: hw, pc: none }); });
    const knot = (x, y, z, r, rz) => { M.add(surf(26, 16, (u, v) => { const a = v * PI, t = u * TAU, q = r + r * .06 * cos(t * 5 + v * 9); return [q * sin(a) * sin(t), q * .95 * cos(a), q * sin(a) * cos(t)]; }), c, { m: m.clone().multiply(mat(x, y, z, 0, 0, rz)), w: hh, pc: (q, uv) => [q[1] > r * .55 && q[1] < r * .82 ? .9 : 0, 0] }); };
    if (!hat && style === 'spacebuns') [1, -1].forEach(s => { knot(s * .262, .385, -.05, .128, -s * .5); M.add(K.ring(.088, .018, { m: 20 }), '@2', { m: m.clone().multiply(mat(s * .215, .300, -.05, 0, 0, -s * .5)), w: hh }); });
    if (!hat && style === 'bun') { knot(0, .50, -.10, .150, 0); M.add(K.ring(.105, .020, { m: 22 }), '@2', { m: m.clone().multiply(mat(0, .395, -.08, -.15)), w: hh }); } if (hat && style === 'bun') knot(0, -.14, -.40, .12, 0);
    if (!hat && style === 'half') { knot(0, .455, -.12, .095, 0); M.add(K.ring(.066, .016, { m: 18 }), '@2', { m: m.clone().multiply(mat(0, .385, -.11, -.2)), w: hh }); }
  }
  K.HAIR_ORDER = ['long', 'wavy', 'bob', 'pixie', 'pigtails', 'ponytail', 'bun', 'spacebuns', 'braids', 'afro', 'mermaid', 'half', 'curlylong', 'sidepony', 'twintails', 'lob'];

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
  const LAG = { foreL: .82, foreR: .82, handL: .5, handR: .5 }; // the shoulder leads, elbow and wrist follow a moment later
  K.Girl = class {
    constructor() {
      this.group = new THREE.Group(); this.group.rotation.order = 'YXZ'; this.root = new THREE.Group(); this.group.add(this.root);
      this.bones = BONES.map(([n, p, l, rz]) => { const b = new Bone(); b.name = n; b.position.set(...l); b.rotation.z = rz || 0; return b; });
      this.B = {}; BONES.forEach(([n, p], i) => { this.B[n] = this.bones[i]; (p ? this.B[p] : this.root).add(this.bones[i]); });
      this.root.updateMatrixWorld(true);
      this.skel = new THREE.Skeleton(this.bones); this.puff(1, 1);
      const c = h => ({ value: new Color(h).convertLinearToSRGB() });
      this.U = { uGaze: { value: new THREE.Vector2() }, uBlink: { value: 0 }, uDizzy: { value: 0 }, uSpin: { value: 0 }, uHappy: { value: 0 }, uSmile: { value: .8 }, uOpen: { value: 0 }, uWide: { value: .4 }, uBrow: { value: 0 }, uTilt: { value: 0 }, uPout: { value: 0 }, uIris: c('#7a4a2a'), uHairC: c('#4a2f22'), uLip: c('#ff7f9f'), uCheek: c('#ff8fa8'), uLid: c('#f58fb0'), uGloss: { value: 0 }, uShade: { value: 0 }, uRouge: { value: 0 }, uLidA: { value: .3 }, uLipA: { value: .7 }, uCheekA: { value: .5 }, uLash: { value: 1 }, uLiner: { value: 0 }, uGrin: { value: 0 }, uFoam: { value: 0 }, uPuff: { value: 0 }, uDirt: { value: new Float32Array(8) } };
      this.fp = { U: K.uni() }; this.fp.toon = faceMat(this.U, this.fp.U); this.fp.ink = K.ink(.0065, this.fp.U);
      this.skin = { value: new Color('#f9d0b4') }; this.parts = {}; this.poser = null; this.tilt = 0; this.tiltTo = 0; this.over = null; this.grin = 0;
      this.look = { skin: '#f9d0b4', eyes: '#7a4a2a', hair: { style: 'long', color: '#7a4b2a' }, outfit: { dress: 'dress_sundress_0', shoes: 'shoes_maryjanes_0', socks: 'socks_ankle_0', hairacc: 'hairacc_bow_0' }, makeup: { shadow: null, blush: null, lips: null, liner: 0, lashes: 'natural', stickers: [] }, nail: '#ff8fc7' };
      this.pos = new Vector3(0, 0, .6); this.yaw = 0; this.turn = null; this.vel = 0; this.t = 0; this.act = null; this.phase = 0; this.blinkAt = 2; this.face = { smile: .8, open: 0, happy: 0, wide: .4, brow: 0, tilt: 0, pout: 0, shut: 0 };
      this.lookAt = null; this.gaze = null; this.lift = 0; this.tgt = {}; this.cur = {}; this.talk = 0; this.hold = null; this.spinA = 0;
      BONES.forEach(([n, , , rz]) => { this.cur[n] = [0, 0, rz || 0]; });
      this.chains = CH; this.FING = FING; this.world = { KILT }; this.apply(0);
    }
    // put on / take off one piece. It changes at once
    part(slot, key, make, paint, pair = null) {
      const old = this.parts[slot]; if (old && old.key === key) return false;
      if (old) { delete this.parts[slot]; old.meshes.forEach(m => this.root.remove(m)); old.geo.users--; }
      if (!key) return true;
      const geo = shape(key.split('|')[0] + '|' + (key.split('|')[1] || ''), () => { const M = new K.Mesher(); make(M); const g = M.geo(); g.soft = M.soft; return g; }), P = pair || K.pair(); geo.users = (geo.users || 0) + 1; P.U.uSkin = this.skin; if (paint) paint(P.U);
      const meshes = [P.toon, P.ink].map((mt, i) => { const m = new THREE.SkinnedMesh(geo, mt); m.bind(this.skel, new Matrix4()); m.frustumCulled = false; m.castShadow = !i; this.root.add(m); return m; });
      this.parts[slot] = { key, P, meshes, geo }; return true;
    }
    tint(u, hex, srgb) { u.value.set(hex); if (srgb) u.value.convertLinearToSRGB(); }
    // make her match this.look (plus this.over, clothes worn just for one activity)
    apply() {
      const L = this.look, O = Object.assign({}, this.over && this.over.outfit ? this.over.outfit : L.outfit), hs = (this.over && this.over.hair) || L.hair.style, C = window.CLOTHES, M = L.makeup;
      this.tint(this.skin, L.skin); this.tint(this.U.uIris, L.eyes, 1); const hc = L.hair.color, g = hc[0] === 'g' && K.GRADS[hc.slice(2)], base = g ? g[1] : hc; this.tint(this.U.uHairC, K.mix(base, '#2a1522', .45), 1);
      this.tint(this.U.uCheek, M.blush || K.mix(L.skin, '#ff4f78', .55), 1); this.U.uCheekA.value = M.blush ? .92 : .42; this.U.uRouge.value = M.blush ? 1 : 0; this.U.uGloss.value = M.lips ? 1 : 0; this.U.uShade.value = M.shadow ? 1 : 0; this.tint(this.U.uLip, M.lips || K.mix(L.skin, '#ff4a78', .74), 1); this.U.uLipA.value = M.lips ? 1 : .88;
      this.tint(this.U.uLid, M.shadow || K.mix(L.skin, '#d9607c', .5), 1); this.U.uLidA.value = M.shadow ? .95 : .30; this.U.uLash.value = { none: .3, natural: 1, long: 1.6, glam: 2.2 }[M.lashes] || 1; this.U.uLiner.value = M.liner ? 1 : 0;
      this.part('body', 'body|1', skinBody, U => { U.uC1.value.set(L.nail); }); this.parts.body.P.U.uC1.value.set(L.nail); this.part('head', 'head|1', M2 => headGeoTo(M2), null, this.fp); this.fp.U.uSkin = this.skin;
      const cat = id => id ? id.split('_') : null, hat = O.hat ? O.hat.split('_')[1] : null, knots = hat && !['unicorn', 'earmuffs', 'party'].includes(hat);
      const low = O.dress || O.bottom, bare = !(O.top || O.dress), snug = low && (/^swim_|mermaid|ballerina/.test(low) || /jeans|leggings|shorts|flares|joggers|overalls/.test(low)), lw = low && ((C[low.split('_')[0]] || {})[low.split('_')[1]] || [])[+low.split('_')[2]], uc = lw && !bare ? (lw[0][0] === 'g' ? '#ffffff' : lw[0]) : '#ffffff';
      this.part('under', snug && !bare ? null : ['under', bare ? 1 : 0, uc].join('|'), m => under(m, bare), U => { U.uC1.value.set(uc); U.uC2.value.set('#ffd0e6'); });
      this.part('hair', ['hair', hs + (knots ? 'H' : ''), hc].join('|'), m => hairGeo(m, hs, knots), U => { K.paint(U, hc, L.tie || '#ff6fb5'); U.uGr.value.set(hs === 'afro' || hs === 'pixie' || hs === 'bob' ? 1.0 : .62, 1.9); });
      ['top', 'bottom', 'dress', 'jacket', 'shoes', 'socks', 'hat', 'neck', 'hand', 'eyewear', 'back', 'hairacc'].forEach(slot => {
        let id = O[slot]; if (O.dress && (slot === 'top' || slot === 'bottom')) id = null; if (slot === 'hairacc' && hat && hat !== 'earmuffs') id = null; if (slot === 'hand' && (this.hold || this.busyHands) && id && !/swimring/.test(id)) id = null; const bag = slot === 'back' ? K.isBag(id) : null; if (slot === 'back') { this.bag = !!bag && !this.bagOff && this.hold !== 'bag'; if (bag && !this.bag) id = null; const q = this.bag && K.bagDesign(L, bag); this.part('bagst', q && q.s.length ? 'bagst|' + bag + JSON.stringify(q.s) : null, m => K.bagStickers(m, q.s), null); }
        if (!id) { this.part(slot, null, null, null); return; } const [ct, sh, n] = cat(id), bd = bag && K.bagDesign(L, bag), w = bd ? [bd.a, bd.b, bd.p] : ((C[ct] || {})[sh] || [])[+n]; if (!w || !K.CUT[ct][sh]) { this.part(slot, null, null, null); return; }
        const js = O.jacket && (slot === 'top' || slot === 'dress'); this.part(slot, [ct, sh + (js ? 'J' : ''), bd ? w.join() : n].join('|'), m => { const T = tailor(m, { jacket: js }); T.isJacket = slot === 'jacket'; K.CUT[ct][sh](T); }, U => { K.paint(U, w[0], w[1], w[2]); const lo = { dress: [.1, 1.0], swim: [.5, 1.0], jacket: [.6, 1.05], top: [.7, 1.05], bottom: [.3, .8], back: [.7, 1.3], hat: [1.6, 2.2] }[ct]; if (lo) U.uGr.value.set(...lo); if (bd) U.uGr.value.set(.75, 1.02); });
      });
      this.part('stickers', M.stickers && M.stickers.length ? ['st', M.stickers.map(q => [q.k, q.x.toFixed(3), q.y.toFixed(3)].join()).join(';')].join('|') : null, m => M.stickers.forEach(q => sticker(m, q)), null);
      this.carry = !!(O.hand && !this.hold && !this.busyHands && !/swimring/.test(O.hand)); this.wings = !!(O.back && /fairy|butterfly|angel/.test(O.back)); const soft = {}, st = L.hair.style, h2 = hs || st; for (const k in this.parts) { const q = this.parts[k].geo.soft; if (q && q.kilt) { const a = soft.kilt; soft.kilt = a ? { r: a.r.map((v, i) => Math.max(v, q.kilt.r[i])), y: Math.min(a.y, q.kilt.y) } : q.kilt; } }
      soft.hair = !/^(pixie|bob|afro|bun|spacebuns|ponytail)$/.test(h2); soft.tail = h2 === 'ponytail'; soft.cape = !!(O.back && /cape/.test(O.back)); soft.scarf = !!(O.neck && /scarf/.test(O.neck)); soft.ears = !!(O.hairacc && /bunnyears/.test(O.hairacc) && !O.hat); this.soft = soft; this.wide = soft.kilt && soft.kilt.y < .3 ? clamp((soft.kilt.r[1] - .20) * 3, 0, .26) : 0; return this;
    }
    do(name, ms, o = {}) { this.act = { name, t: 0, d: ms / 1000, o }; }
    get busy() { return !!this.act; }
    puff(x, y) { this.B.head.scale.set(HS * x, HS * y, HS); this.B.head.position.y = .06 + HEAD_Y - 1.14; } // her head is modelled large and worn at a child's size

    /* ---------- moving ---------- */
    pose(dt) {
      const t = this.t, P = this.tgt, v = this.vel, w = clamp(v / .9), F = { smile: .8, open: 0, happy: 0, wide: .4, brow: 0, tilt: 0, pout: 0, shut: 0 };
      const s = (n, x = 0, y = 0, z = 0) => { P[n] = [x, y, z]; };
      const br = sin(t * 2.1), sway = sin(t * .8);
      let lift = 0, k = 11, headAdd = [0, 0, 0]; if (this.carry) this.carryUp = 1;
      // standing: breathing, weight moving from foot to foot
      s('hips', 0, 0, sway * .025); s('spine', .02 + br * .012, 0, -sway * .03); s('chest', br * .015, 0, -sway * .02); s('neck'); s('head');
      s('armL', .04 + br * .02, 0, .26 + br * .02); s('armR', .04 - br * .02, 0, -.26 - br * .02); s('foreL', -.28); s('foreR', -.28); s('handL', -.08); s('handR', -.08); if (this.wide) { P.armL[2] += this.wide; P.armR[2] -= this.wide; }
      s('legL', 0, 0, .03 - sway * .025); s('legR', 0, 0, -.03 - sway * .025); s('shinL', .03); s('shinR', .03); s('footL'); s('footR');
      const carry = () => { if (this.carry) { s('armR', -.42 + br * .02, 0, -.22); s('foreR', -1.35 - br * .02, 0, .10); s('handR', 0, 0, 0); } };
      carry();
      if (w > .02) { // walking
        const run = clamp((v - 1.8) / .9); this.phase += dt * v * (5.8 - run * .8); const f = this.phase, a = (.58 + .18 * run) * w, S = sin(f);
        const st = a * (1 - (this.wide || 0) * 1.7); s('legL', -S * st, 0, .02); s('legR', S * st, 0, -.02);
        s('shinL', Math.max(0, cos(f)) * 1.0 * w + .06); s('shinR', Math.max(0, -cos(f)) * 1.0 * w + .06);
        s('footL', -.12 * cos(f) * w); s('footR', .12 * cos(f) * w);
        s('armL', S * .6 * w, 0, .24); s('armR', -S * .6 * w, 0, -.24); s('foreL', -.45 - .2 * S * w); s('foreR', -.45 + .2 * S * w); s('handL', -.10 + S * .28 * w, 0, 0); s('handR', -.10 - S * .28 * w, 0, 0); if (this.wide) { P.armL[2] += this.wide; P.armR[2] -= this.wide; }
        s('hips', .03 + .07 * run, S * .10 * w, cos(f) * .03 * w); s('chest', .03, -S * .13 * w, 0); headAdd = [-.03, S * .04, sin(f) * .02];
        lift = Math.abs(cos(f)) * .028 * w - .010 * w; k = 20; F.smile = .95; carry();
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
        if (n === 'hair') { headAdd = [.03, -A.o.side * .10, A.o.side * .16]; F.smile = .95; F.brow = .5; }
        if (n === 'reach') { s('armR', -1.5, 0, -.1); s('foreR', -.25); s('armL', -1.5, 0, .1); s('foreL', -.25); s('spine', .12 + (this.leanTo || 0)); if (this.leanTo != null) { const o = this.sideL; s('armL', -.5, 0, .2); s('foreL', -.6); s('armR', -.5, 0, -.2); s('foreR', -.6); } F.smile = 1; F.brow = .6; }
        if (n === 'cheer') { const u = Math.abs(sin(q * 7)); lift = u * .10; s('armL', -.2, 0, 2.6 - u * .2); s('armR', -.2, 0, -2.6 + u * .2); s('foreL', -.2, 0, -.2); s('foreR', -.2, 0, .2); s('legL', -.2 * (1 - u), 0, .06); s('legR', -.2 * (1 - u), 0, -.06); s('shinL', .4 * (1 - u)); s('shinR', .4 * (1 - u)); F.happy = 1; F.shut = 1; F.smile = 1; F.open = .9; F.wide = 1; F.brow = 1; k = 20; }
        if (n === 'curl') { s('armL', -.5, 0, .5); s('armR', -.5, 0, -.5); s('foreL', -2.3, 0, -.2); s('foreR', -2.3, 0, .2); headAdd = [0, 0, sin(q * 4) * .16]; F.smile = 1; F.shut = q < 1 ? 1 : 0; F.happy = 1; F.wide = .6; }
        if (n === 'munch') { F.open = .25 + .45 * Math.abs(sin(q * 14)); F.smile = .9; F.wide = .3; F.brow = .7; headAdd = [.05 * sin(q * 14), 0, sin(q * 7) * .05]; }
        if (n === 'no') { const m = Math.min(1, q * 5, (A.d - q) * 4); headAdd = [.03, sin(q * 8.5) * .52 * m, 0]; s('armR', -.55, 0, -.30); s('foreR', -1.75, 0, sin(q * 8.5) * .30); F.smile = .35; F.open = 0; F.brow = .7; F.wide = .1; F.pout = .35 * m; } // no, not yet
        if (n === 'point') { const S = A.o.side > 0 ? 'L' : 'R', z = A.o.side > 0 ? 1 : -1, b = sin(q * 6) * .06 * e; s('arm' + S, -.35, 0, z * (1.32 + b)); s('fore' + S, -.12, 0, z * .10); s('hand' + S, 0, 0, z * .06); headAdd = [0, z * .30, z * .06]; F.smile = .95; F.brow = .8; F.open = .2; }
        if (n === 'dizzy') { this.blinkAt = Math.max(this.blinkAt, .8); // round and round, then she shakes it off
          const c = q * 7, m = 1 - smooth(A.d - .5, A.d - .2, q), w2 = q > A.d - .36 ? sin(q * 34) * .22 : 0; s('hips', 0, 0, sin(c) * .07 * m); s('spine', cos(c) * .10 * m, 0, sin(c) * .13 * m); s('chest', cos(c) * .06 * m, 0, sin(c) * .06 * m); s('armL', -.15, 0, .75 * m + .2 + sin(c) * .15); s('armR', -.15, 0, -.75 * m - .2 + sin(c) * .15); s('foreL', -.5); s('foreR', -.5); s('legL', -.06, 0, .12); s('legR', -.06, 0, -.12); s('shinL', .16); s('shinR', .16);
          headAdd = [cos(c - .6) * .12 * m, w2, sin(c - .6) * .20 * m]; F.smile = .1 + .8 * (1 - m); F.open = .35 * m; F.wide = .1; F.brow = .8 * m; F.tilt = -.5 * m; }
        if (n === 'gulp') { F.open = .15; F.pout = .8; F.brow = .9; headAdd = [-.12, 0, 0]; }
        if (n === 'wink') { headAdd = [-.04, 0, .16 * Math.min(1, q * 6)]; F.smile = 1; F.wide = .65; F.brow = .8; F.happy = 1; F.shut = q > .25 && q < .6 ? 1 : 0; }
        if (n === 'kickup') { s('legR', -.75, 0, -.10); s('shinR', .25); s('footR', -.3 + sin(q * 9) * .25, 0, 0); s('armL', -.1, 0, .7); s('armR', -.1, 0, -.7); s('spine', -.05, 0, .05); headAdd = [.20, 0, 0]; F.smile = 1; F.brow = .6; F.wide = .6; }
        if (n === 'nails') { s('armL', -1.15, 0, -.05); s('armR', -1.15, 0, .05); s('foreL', -1.15, 0, -.2); s('foreR', -1.15, 0, .2); s('handL', .5 + sin(q * 8) * .12, 0, 0); s('handR', .5 - sin(q * 8) * .12, 0, 0); headAdd = [.12, 0, 0]; F.smile = 1; F.brow = .5; F.wide = .6; }
        if (n === 'sway') { s('hips', 0, 0, sin(q * 6) * .10); s('spine', 0, 0, -sin(q * 6) * .08); s('armL', .10, 0, .55 + sin(q * 6) * .12); s('armR', .10, 0, -.55 + sin(q * 6) * .12); headAdd = [0, 0, sin(q * 6) * .10]; F.smile = 1; F.wide = .7; F.open = .2; F.brow = .5; }
        if (n === 'proud') { s('armL', .35, 0, .75); s('armR', .35, 0, -.75); s('foreL', -1.5, 0, -1.3); s('foreR', -1.5, 0, 1.3); s('chest', -.10); headAdd = [-.08, 0, .06 * sin(q * 5)]; F.smile = 1; F.wide = .75; F.brow = .7; }
        if (n === 'think') { s('armR', -.5, 0, -.42); s('foreR', -2.3, 0, .2); s('armL', -.35, 0, .10); s('foreL', -1.25, 0, -.95); headAdd = [-.08, .16, .12]; F.smile = .5; F.brow = .8; F.tilt = -.2; F.wide = .15; this.up = 1; }
        if (q >= A.d) { this.act = null; this.spinA = 0; this.cross = 0; this.up = 0; const d = A.o.done; if (d) d(); }
      }
      if (this.hold && !(A && /wave|jump|bounce|cheer|kick|twirl|dance|reach/.test(A.name))) { // cuddling something
        const sq = this.hugT > 0 ? 1 : 0; if (this.hugT > 0) this.hugT -= dt;
        s('armL', -.86 - .1 * sq, 0, .02); s('armR', -.86 - .1 * sq, 0, -.02); s('foreL', -1.12 - .22 * sq, 0, -.62); s('foreR', -1.12 - .22 * sq, 0, .62);
        if (sq) { headAdd = [.18, 0, sin(t * 5) * .10]; F.shut = 1; F.happy = 1; F.smile = 1; F.wide = .7; }
      }
      if (this.poser) { const o = this.poser(s, F, t, dt, { head: headAdd, lift }) || {}; if (o.head) headAdd = o.head; if (o.lift != null) lift = o.lift; if (o.k) k = o.k; } // an activity decides how she sits, reaches or lies
      // her head and eyes follow you
      let yaw = 0, pit = 0;
      if (this.lookAt) { const h = this.headPos(), d = this.lookAt.clone().sub(h); yaw = Math.atan2(d.x, d.z) - this.yaw - this.spinA; while (yaw > PI) yaw -= TAU; while (yaw < -PI) yaw += TAU; pit = Math.atan2(d.y, Math.hypot(d.x, d.z)); if (Math.abs(yaw) > 2.2) yaw = 0; }
      const fol = this.follow == null ? 1 : this.follow; const hy = clamp(yaw, -.85, .85) * (w > .3 ? .5 : 1) * fol, hp = clamp(pit, -.45, .4) * fol;
      P.neck[1] += hy * .35; P.head[1] += hy * .6; P.head[0] += -hp * .65 + headAdd[0]; P.head[1] += headAdd[1]; P.head[2] += headAdd[2] + sway * .02;
      const g = this.U.uGaze.value, gx = this.up ? .012 : clamp((yaw - hy * .95) * .05, -.018, .018), gy = this.up ? .020 : clamp((pit - hp * .65) * .05, -.014, .014);
      g.x = damp(g.x, gx + (this.idleG ? this.idleG[0] : 0), 14, dt); g.y = damp(g.y, gy + (this.idleG ? this.idleG[1] : 0), 14, dt);
      for (const n in P) { const c = this.cur[n], q = P[n]; const kk = k * (LAG[n] || 1); for (let i = 0; i < 3; i++) c[i] = damp(c[i], q[i], kk, dt); this.B[n].rotation.set(c[0], c[1], c[2]); }
      this.lift = A && /bounce|jump|cheer/.test(A.name) ? lift : damp(this.lift, lift, 22, dt);
      // face
      const f = this.face; for (const n in F) f[n] = damp(f[n], F[n], n === 'open' ? 24 : 14, dt);
      this.blinkAt -= dt; if (this.blinkAt < -.16) this.blinkAt = rnd(1.8, 4.6);
      const bl = this.blinkAt < 0 ? 1 - Math.abs(this.blinkAt + .08) / .08 : 0, U = this.U;
      U.uBlink.value = Math.max(clamp(bl), smooth(.1, .9, f.shut)); U.uHappy.value = f.shut > .1 ? f.happy : 0; U.uSmile.value = f.smile; U.uOpen.value = f.open; U.uWide.value = f.wide; U.uBrow.value = f.brow; U.uTilt.value = f.tilt; U.uPout.value = f.pout; U.uDizzy.value = damp(U.uDizzy.value, A && A.name === 'dizzy' && A.t < A.d - .4 ? 1 : 0, 12, dt); U.uSpin.value = t * 1.6; U.uGrin.value = damp(U.uGrin.value, this.grin, 9, dt);
    }
    headPos() { return new Vector3(this.pos.x, this.pos.y + HEAD_Y + .36 * HS, this.pos.z); }
    update(dt) {
      this.t += dt;
      const x0 = this.pos.x, z0 = this.pos.z;
      // walk to where she is going
      let want = 0;
      const G0 = this.goal; let wx = 0, wz = 0, td = 0;
      if (G0) { // along the corners of her path, slowing down only at the end
        const L = G0.path; let rem = 0; for (;;) { const c = L[G0.i]; wx = c[0]; wz = c[1]; td = Math.hypot(wx - this.pos.x, wz - this.pos.z); if (G0.i < L.length - 1 && td < .04 + this.vel * .010) G0.i++; else break; }
        rem = td; for (let k = G0.i; k < L.length - 1; k++) rem += Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]);
        if (rem < .04) { this.goal = null; this.turn = G0.yaw != null ? G0.yaw : 0; if (G0.done) G0.done(); }
        else { const a = Math.atan2(wx - this.pos.x, wz - this.pos.z); this.turn = a; let da = a - this.yaw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const face = cos(da); want = Math.min(G0.v, .35 + rem * 3.4) * (face > .7 ? 1 : face > 0 ? .3 + face : .12); }
      }
      this.vel = damp(this.vel, want, want > this.vel ? 7 : 14, dt);
      if (this.goal && this.goal === G0 && this.vel > .01) { const st = Math.min(td, this.vel * dt); this.pos.x += (wx - this.pos.x) / (td || 1) * st; this.pos.z += (wz - this.pos.z) / (td || 1) * st; }
      let dy = 0;
      if (this.turn != null) { let da = this.turn - this.yaw; while (da > PI) da -= TAU; while (da < -PI) da += TAU; dy = da * (1 - Math.exp(-11 * dt)); this.yaw += dy; }
      const oy = this.group.position.y;
      this.pose(dt);
      this.group.position.set(this.pos.x, this.pos.y + this.lift, this.pos.z); this.group.rotation.y = this.yaw + this.spinA; this.tilt = damp(this.tilt, this.tiltTo, 5, dt); this.group.rotation.x = this.tilt;
      if (this.wings) { const f = .35 + .28 * sin(this.t * (this.vel > .3 || this.lift > .05 ? 11 : 3.2)); this.B.wl.rotation.y = f; this.B.wr.rotation.y = -f; } 
    }
  };
})();
