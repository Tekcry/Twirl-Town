/* Twirl Town 3D - the food at home: what is in the fridge and on the pantry shelves. Cooking and snacks use it up, shopping (store.js) fills it again */
'use strict';
(function () {
  const G = window.G3, K = window.K3, A = G.ACT, { clamp, rnd, pick, box, mk } = K, V = G.V, Snd = G.Snd, girl = G.girl, save = G.save, HO = K.HOUSE, PI = Math.PI, KX = HO.KITCHEN * HO.w, W = '#ffffff';
  const START = 3, PACK = 3, MAX = 9;
  // where everything lives at home: four fridge shelves (from the top) and two pantry shelves
  const PLACE = [['milk', 'juice', 'yogurt', 'cheese', 'egg'], ['icecream', 'bacon', 'pepperoni', 'shroom', 'chilli'], ['apple', 'banana', 'strawberry', 'grapes', 'melon'], ['tomato', 'cucumber', 'lettuce', 'carrot', 'broccoli'], ['cookie', 'croissant', 'donut', 'jam'], ['bread', 'cerealbox', 'pasta', 'flour']];
  const ICON = { milk: '🥛', juice: '🧃', yogurt: '🍶', cheese: '🧀', egg: '🥚', icecream: '🍦', bacon: '🥓', pepperoni: '🍕', shroom: '🍄', chilli: '🌶️', apple: '🍎', banana: '🍌', strawberry: '🍓', grapes: '🍇', melon: '🍉', tomato: '🍅', cucumber: '🥒', lettuce: '🥬', carrot: '🥕', broccoli: '🥦', cookie: '🍪', croissant: '🥐', donut: '🍩', jam: '🍓', bread: '🍞', cerealbox: '🥣', pasta: '🍝', flour: '🌾' };
  // what each meal uses up. Little things (sugar, oil, sprinkles) are always there
  const NEED = { cereal: ['cerealbox', 'milk'], toast: ['bread', 'jam'], eggs: ['egg', 'bacon'], yogurtbowl: ['yogurt', 'strawberry'], salad: ['lettuce', 'tomato', 'cucumber'], pizza: ['flour', 'cheese', 'pepperoni', 'shroom'], pancakes: ['flour', 'egg', 'milk'], spaghetti: ['pasta', 'tomato'], smoothie: ['strawberry', 'banana', 'milk'], toastie: ['bread', 'cheese', 'tomato'], cookies: ['flour', 'egg'], cupcakes: ['flour', 'egg', 'milk'] };
  const COLD = ['apple', 'banana', 'strawberry', 'grapes', 'melon', 'tomato', 'cucumber', 'carrot', 'broccoli', 'chilli', 'cheese', 'milk', 'juice', 'yogurt', 'icecream'], DRY = ['cookie', 'croissant', 'donut'], IDS = PLACE.flat();
  // the save: anything odd or missing means there is a normal amount of it
  { const f = save.food && typeof save.food === 'object' ? save.food : {}, n = {}; IDS.forEach(i => { const v = f[i]; n[i] = Number.isFinite(v) ? clamp(Math.round(v), 0, MAX) : START; }); save.food = n; const b = save.bags; let any = 0; const q = {}; if (b && typeof b === 'object') IDS.forEach(i => { if (b[i] > 0 && b[i] < 40) { q[i] = Math.round(b[i]) || 1; any = 1; } }); save.bags = any ? q : null; }
  const keep = () => G.keep(), has = i => save.food[i] > 0;

  /* ---------- how food looks when you buy it: one quick mesh each ---------- */
  const PK = { // some things come in a packet
    bread: g => { for (let i = 0; i < 5; i++) { const o = K.PROP.bread(); o.position.z = (i - 2) * .036; g.add(o); } },
    egg: g => { g.add(mk(a => { a(box(.25, .06, .11, .02), '#b9c4e8', 0, -.03, 0); a(box(.26, .014, .12, .006), '#d3dbf5', 0, 0, 0); })); for (let i = 0; i < 3; i++) { const o = K.PROP.egg(); o.position.set((i - 1) * .078, .03, 0); o.scale.setScalar(.82); g.add(o); } },
    bacon: g => { g.add(mk(a => { a(box(.21, .17, .025, .012), W, 0, 0, -.012); a(box(.21, .035, .03, .01), '#ff5f7a', 0, .082, -.008); })); for (let i = 0; i < 3; i++) { const o = K.PROP.bacon(); o.rotation.x = PI / 2; o.scale.setScalar(.9); o.position.set(0, .036 - i * .046, .008); g.add(o); } },
    pepperoni: g => { g.add(mk(a => { a(box(.19, .17, .025, .012), '#fff1d6', 0, 0, -.012); a(box(.19, .035, .03, .01), '#ff9a3d', 0, .082, -.008); })); [[-.045, .025], [.045, .025], [0, -.012], [-.045, -.045], [.045, -.045]].forEach(([x, y], i) => { const o = K.PROP.pepperoni(); o.rotation.x = PI / 2; o.scale.setScalar(1.15); o.position.set(x, y, .008 + (i === 2 ? .008 : 0)); g.add(o); }); },
    cheese: g => { const o = K.PROP.cheese(); o.rotation.y = .5; o.position.z = -.07; g.add(o); }, lettuce: g => { const o = K.PROP.lettuce(); o.position.y = -.055; g.add(o); }
  };
  const proto = {}, pic = {}, make = id => { if (!proto[id]) { const g = new THREE.Group(); if (PK[id]) PK[id](g); else g.add(K.PROP[id]()); const o = K.bake(g), b = G.boxOf(o); proto[id] = { o, b, w: b.max.x - b.min.x, h: b.max.y - b.min.y }; } return proto[id]; };
  const S = G.stock = { ICON, NEED, IDS, PLACE, MAX, make, has,
    thing: id => { const o = make(id).o.clone(); o.pid = id; return o; }, box: id => make(id).b,
    // a little picture for the shopping list
    pic: id => { if (!pic[id]) { const m = make(id), g = new THREE.Group(), o = m.o.clone(), c = m.b.getCenter(V()); o.position.copy(c).negate(); g.add(o); g.rotation.set(.18, -.3, 0); pic[id] = G.picOf(g, 108, 108, Math.max(m.w, m.h) * 1.28); } const c = document.createElement('canvas'); c.width = c.height = 108; c.getContext('2d').drawImage(pic[id], 0, 0); return c; },
    miss: m => (NEED[m] || []).filter(i => !has(i)), use: L => { L.forEach(i => { if (save.food[i] > 0) save.food[i]--; }); dirty = 1; keep(); },
    // what to buy: first everything that has run out, then what is nearly gone
    list: (n = 5) => { const w = {}; for (const k in NEED) NEED[k].forEach(i => { w[i] = (w[i] || 0) + 1; }); const inBag = i => save.bags && save.bags[i] || 0; let L = IDS.filter(i => !inBag(i)).map(i => [i, save.food[i] * 10 - (w[i] || 0) + rnd(0, .9)]).sort((a, b) => a[1] - b[1]).slice(0, n).map(q => q[0]); return L; },
    low: () => { const out = Object.keys(NEED).filter(m => S.miss(m).length).length; return out >= 4 || !COLD.some(has); },
    snacks: dry => (dry ? DRY : COLD).filter(has),
    // where it stands at home, and how big
    slot: id => { const r = PLACE.findIndex(L => L.includes(id)), c = PLACE[r].indexOf(id), m = make(id); if (r < 4) { const F = G.thing('fridge'), s = Math.min(1, .165 / m.w, .30 / m.h); return { p: V(KX + F.position.x - .34 + c * .17, F.shelf[3 - r] - m.b.min.y * s + .003, F.position.z + .10), s, r }; } const s = Math.min(1.05, .23 / m.w, .30 / m.h); return { p: V(KX - 2.36 - .39 + c * .26, (r === 4 ? 2.22 : 1.72) + .028 - m.b.min.y * s, HO.back + .15), s, r }; }
  };
  let dirty = 1;

  /* ---------- the pantry: two shelves on the kitchen wall, and the shopping bag waiting under them ---------- */
  K.FIX.pantry = () => {
    const g = mk(a => { a(box(1.12, .05, .28, .02), W, 0, 1.72, .02); a(box(1.12, .05, .28, .02), W, 0, 2.22, .02); [1.72, 2.22].forEach(y => [-1, 1].forEach(s => a(box(.04, .11, .16, .012), '#ffb3d8', s * .46, y - .07, -.03))); }); let food = null;
    const bag = S.bag = S.bagM(); bag.position.set(.02, 0, .55); bag.visible = !!save.bags; g.add(bag);
    g.tick = (dt, t) => { if (dirty && (!S.hold || !food)) { dirty = 0; if (food) { g.remove(food); food.children[0] && food.children[0].geometry.dispose(); } const q = new THREE.Group(); [4, 5].forEach(r => PLACE[r].forEach(id => { if (!has(id)) return; const o = S.thing(id), s = S.slot(id); o.position.copy(s.p).sub(V(KX - 2.36, 0, HO.back + .13)); o.scale.setScalar(s.s); q.add(o); })); food = q.children.length ? K.bake(q) : new THREE.Group(); g.add(food); } if (food) food.visible = S.hold !== 2; if (!S.hold) bag.visible = !!save.bags; if (bag.visible) { const h = Math.max(0, Math.sin(t * 1.7)) ** 10; bag.rotation.z = Math.sin(t * 19) * .05 * h; bag.position.y = h * .03; } };
    g.food = () => food; return g;
  };
  // a paper bag with handles, open at the top
  S.bagM = () => mk(a => { const c = '#e9bd85', d = '#d9a86c'; a(box(.34, .36, .02, .006), c, 0, .19, .11); a(box(.34, .36, .02, .006), d, 0, .19, -.11); [-1, 1].forEach(s => a(box(.02, .36, .22, .006), d, s * .165, .19, 0)); a(box(.34, .02, .22, .006), d, 0, .012, 0); a(K.flat('heart', .13, .012), '#ff5fa8', 0, .19, .124); [.115, -.115].forEach(z => a(K.tube([[-.08, .34, 0], [-.07, .45, 0], [.07, .45, 0], [.08, .34, 0]], .009, { n: 6, m: 14 }), '#ff8fc7', 0, 0, z)); });

  /* ---------- not enough food: she shakes her head and thinks of the shop ---------- */
  S.lack = L => { Snd.tone(330, .16, 'sine', .08); Snd.tone(262, .24, 'sine', .08, .15); girl.turn = 0; girl.do('no', 1500); G.say([ICON[L[0]] || '🍽️', '🛒'], 4.5); G.later(1.6, () => S.toDoor()); };
  S.toDoor = () => { const D = HO.R[HO.LIVING].fix.door; G.setHint({ id: 'door', p: () => D.getWorldPosition(V()).add(V(0, 1.2, .4)), at: G.nowT() + .2 }); };
  const st0 = G.start; G.start = (id, arg) => {
    if (!G.busyAct || !G.busyAct()) { if ((id === 'snack' || id === 'menu') && save.bags && !G.away) id = 'unpack', arg = null; if (id === 'cook') { const m = S.miss(arg); if (m.length) return S.lack(m); } if (id === 'snack' && !S.snacks(arg === 'pantry').length) return S.lack([arg === 'pantry' ? 'cookie' : 'apple']); }
    return st0(id, arg);
  };
  // her own thoughts: a full bag must be put away, an empty fridge needs a trip to the shop
  S.wants = (L0, fx, R, up) => { if (save.bags) { L0.length = 0; fx(HO.KITCHEN, 'fridge', '🛍️'); L0[0].id = 'unpack'; L0[0].keep = 1; return; } if (up ? up === 'eat' && !['cereal', 'yogurtbowl', 'smoothie', 'pancakes', 'toast', 'eggs'].some(m => !S.miss(m).length) && !S.snacks().length : S.low() && (R === HO.KITCHEN || R === HO.LIVING)) { L0.length = 0; fx(HO.LIVING, 'door', ['🛒', pick(S.list(3).map(i => ICON[i]))]); L0[0].id = 'shop' + Math.floor(G.nowT() / 40); } };

  /* ---------- putting the shopping away: one thing goes to its shelf, and its neighbours hop in after it ---------- */
  A.unpack = {
    run: async P => {
      const B = save.bags; if (!B) { P.noStar = 1; return; } S.hold = 1; const F = P.F = G.thing('fridge'), D = F.door, cx = KX - 2.80, bag = S.bag, bw = () => bag.getWorldPosition(V()).add(V(0, .34, 0));
      await P.go([[KX - 2.35, .15]], PI); girl.do('reach', 700); P.aside = e => e.R.i === HO.KITCHEN && e.q.x < -1.2 && e.q.z > -1.7;
      const rows = PLACE.map(L => L.filter(i => B[i])).filter(L => L.length); P.dots(rows.length, 0); P.hide(true).catch(() => 0); D.held = 1; Snd.creak(); P.tween(.6, k => { D.o = k; }).then(() => { D.want = 1; }).catch(() => 0); const lk = P.look(V(cx, 1.28, -1.75), 2.25, 2.30, { el: .10, pad: 126 });
      const put = {}, show = (id, n) => { const s = S.slot(id), L = put[id] = put[id] || []; for (let i = L.length; i < Math.min(2, n); i++) { const o = S.thing(id); o.position.copy(s.p); if (i) { o.position.z -= .13; o.position.x += .012; } o.scale.setScalar(s.s); G.scene.add(o); P.junk.push(o); L.push(o); } }; PLACE.flat().forEach(id => { if (has(id)) show(id, save.food[id] > 3 && !PLACE[4].includes(id) && !PLACE[5].includes(id) ? 2 : 1); }); S.hold = 2; /* every packet is a thing of its own while the shopping is put away */ await lk;
      let n = 0; for (const L of rows) {
        const id = L[0], s = S.slot(id), t = P.tool(S.thing(id), { s: s.s, grip: null }); Snd.pop(); const ob = await P.place(t, s.p, { r: .24, s: s.s, h: .05 }); arrived(id, ob); await P.wait(.12);
        await Promise.all(L.slice(1).map(async (q, i) => { await P.wait(.01 + i * .16); const o = S.thing(q), z = S.slot(q); o.position.copy(bw()); o.scale.setScalar(.4); G.scene.add(o); P.junk.push(o); Snd.boing(1.2 + i * .12); await P.moveTo(o, z.p, { d: .5, h: .35, s: z.s }); arrived(q, o); }));
        P.dots(rows.length, ++n); G.burst(s.p, 10, .8); Snd.good(); }
      function arrived(id, o) { Snd.thud(.4); (put[id] = put[id] || []).forEach(q => { if (q.position.distanceTo(o.position) < .05) { const a = q.position.z; P.tween(.2, k => { q.position.z = a - .13 * k; }).catch(() => 0); } else if (q.scale.x > .01) P.fadeOut(q, .2); /* only two of a kind are seen, one behind the other */ }); put[id].push(o); save.food[id] = clamp(save.food[id] + B[id] * PACK, 0, MAX); delete B[id]; if (!Object.keys(B).length) save.bags = null; keep(); }
      await P.wait(.45); P.tween(.45, k => { D.o = 1 - k; }).then(() => { D.want = 0; D.held = 0; Snd.thud(1); }).catch(() => 0); { const s0 = bag.scale.x; P.tween(.35, k => { bag.scale.setScalar(Math.max(.001, s0 * (1 - k))); }).then(() => { bag.visible = false; bag.scale.setScalar(1); }).catch(() => 0); }
      await P.wait(.5); G.look(KX - 2.3, 1.0, -.4, 2.1, 2.1, {}); await P.hide(false); girl.turn = 0; await P.yay();
    }, off: P => { S.hold = 0; dirty = 1; if (P.F) { P.F.door.held = 0; P.F.door.want = 0; } if (S.bag) S.bag.scale.setScalar(1); keep(); }
  };
})();
