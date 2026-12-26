/* Draws the wardrobe and furniture pictures (pics/*.webp) from the real models.
   Run it again after changing clothes, furniture or how they are kept:
   serve the project folder on port 8765, then: node 3d/tools/pics.js */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), OUT = path.join(__dirname, '..', 'pics');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 700, height: 800 } }); p.on('pageerror', e => console.log(e.message));
  await p.goto('http://localhost:8765/3d/'); await p.waitForFunction(() => window.T3D && T3D.ready, null, { timeout: 60000 });
  const names = await p.evaluate(() => {
    window.requestAnimationFrame = () => 0; const K = K3, C = CLOTHES, gl = T3D.gl, S = 3, CW = 168, CH = 206, COL = 8, D = .5 / Math.tan(12 * Math.PI / 180), ts = new THREE.Scene(), d = new THREE.DirectionalLight('#fff4e6', 1.75), cam = new THREE.PerspectiveCamera(24, CW / CH, .05, 30); d.position.set(-2.4, 5.2, 5); ts.add(new THREE.HemisphereLight('#ffffff', '#ffc4dc', 1.75), d); cam.position.z = D;
    const shoot = (o, w, h) => { ts.add(o); cam.aspect = w / h; cam.updateProjectionMatrix(); const r = gl.getPixelRatio(), k = gl.domElement; gl.setViewport(0, 0, w * S / r, h * S / r); gl.setScissor(0, 0, w * S / r, h * S / r); gl.setScissorTest(true); gl.setClearColor('#ffe3f0', 0); gl.render(ts, cam); ts.remove(o); const c = document.createElement('canvas'); c.width = w * S; c.height = h * S; c.getContext('2d').drawImage(k, 0, k.height - h * S, w * S, h * S, 0, 0, w * S, h * S); return c; };
    const sheet = (list, col, w, h, make) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = col * w; c.height = Math.ceil(list.length / col) * h; x.imageSmoothingQuality = 'high'; list.forEach((v, i) => x.drawImage(shoot(make(v), w, h), i % col * w, Math.floor(i / col) * h, w, h)); return c.toDataURL('image/webp', .9); };
    window.PICS = {}; for (const c in C) PICS[c] = sheet(Object.keys(C[c]).flatMap(s => C[c][s].map((_, i) => `${c}_${s}_${i}`)).filter(i => !K.isBag(i)), COL, CW, CH, v => K.stow(c, v));
    K.FCATS.forEach(c => { PICS['f-' + c] = sheet(Object.keys(K.FURN).filter(i => K.FURN[i].cat === c), COL, CW, CH, v => K.stow('furn', v, K.furnish(v, 0))); });
    const TAB = { dress: 'dress_princess_0', swim: 'swim_classic_0', top: 'top_tee_0', bottom: 'bottom_jeans_0', jacket: 'jacket_cardigan_0', shoes: 'shoes_sneaker_0', socks: 'socks_knee_0', hat: 'hat_sun_1', hairacc: 'hairacc_bow_0', neck: 'neck_pearls_0', eyewear: 'eyewear_round_0', bag: 0, back: 'back_butterfly_0', hand: 0, seat: 'sofa', table: 'coffeetable', bed: 'daybed', decor: 'plant', wall: 'frame', play: 'piano', garden: 'tree' };
    PICS.tabs = sheet(Object.keys(TAB), 7, 104, 96, k => K.stow('tab', k, k === 'swim' ? (() => { const g = new THREE.Group(), r = K.garment('hand_swimring_2'); g.add(K.garment('swim_classic_2')); r.position.y = -.02; g.add(r); return g; })() : k === 'bag' ? K.bagModel('backpack', { a: '#ff8fc7', b: '#ffffff', p: 'solid', s: [] }) : k === 'hand' ? K.TOY.teddy.make() : /_/.test(TAB[k]) ? K.garment(TAB[k]) : K.furnish(TAB[k], 0)));
    return Object.keys(PICS);
  });
  let n = 0; for (const k of names) { const f = Buffer.from((await p.evaluate(k => PICS[k], k)).split(',')[1], 'base64'); n += f.length; fs.writeFileSync(path.join(OUT, k + '.webp'), f); }
  console.log(names.length, 'sheets', Math.round(n / 1024), 'KB'); await b.close();
})();
