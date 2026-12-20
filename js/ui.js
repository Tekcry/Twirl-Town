/* Twirl Town - swipeable drawers, hold-and-drag, sparkles, toolbars */
'use strict';
(function (TT) {
  const Sfx = TT.Sfx;

  /* ---------- sparkle burst ---------- */
  const fxLayer = () => document.getElementById('fx');
  TT.sparkle = function (x, y, n = 14) {
    const cols = ['#ff4fa3', '#ffcf4a', '#7cc8ff', '#9b6bff', '#7de3c4', '#ffffff'];
    const lay = fxLayer();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.className = 'spk';
      s.textContent = i % 3 ? '✦' : '★';
      const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 70;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.color = cols[i % cols.length];
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      s.style.fontSize = (14 + Math.random() * 16) + 'px';
      lay.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  };
  TT.poof = function (x, y) {
    const lay = fxLayer();
    for (let i = 0; i < 8; i++) {
      const s = document.createElement('span');
      s.className = 'spk poof';
      const a = i / 8 * Math.PI * 2;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * 46 + 'px');
      s.style.setProperty('--dy', Math.sin(a) * 46 + 'px');
      lay.appendChild(s);
      setTimeout(() => s.remove(), 700);
    }
  };
  TT.toast = function (msg) {
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200);
  };

  /* ---------- fit a thumbnail's viewBox to its drawing ---------- */
  TT.fitThumbs = function (root) {
    root.querySelectorAll('svg[data-fit]').forEach(svg => {
      try {
        const g = svg.firstElementChild; const b = g.getBBox();
        if (b.width > 0 && b.height > 0) {
          const m = Math.max(b.width, b.height); const s = m * 1.1;
          svg.setAttribute('viewBox', `${(b.x + b.width / 2 - s / 2).toFixed(1)} ${(b.y + b.height / 2 - s / 2).toFixed(1)} ${s.toFixed(1)} ${s.toFixed(1)}`);
          svg.removeAttribute('data-fit');
        }
      } catch (e) { /* not rendered yet */ }
    });
  };
  TT.thumb = (inner, vb) => vb ? `<svg viewBox="${vb}">${inner}</svg>` : `<svg viewBox="0 0 300 600" data-fit><g>${inner}</g></svg>`;
  TT.noneThumb = () => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="#fff" stroke="#ffb3d9" stroke-width="8"/><path d="M28,72 L72,28" stroke="#ffb3d9" stroke-width="8" stroke-linecap="round"/></svg>`;

  /* ---------- floating toolbar ---------- */
  TT.Toolbar = {
    el: null,
    show(x, y, buttons) {
      const el = this.el = this.el || document.getElementById('toolbar');
      el.innerHTML = '';
      buttons.forEach(([icon, fn, label]) => {
        const b = document.createElement('button');
        b.textContent = icon; b.setAttribute('aria-label', label || icon);
        b.addEventListener('pointerdown', e => e.stopPropagation());
        b.addEventListener('click', e => { e.stopPropagation(); Sfx.click(); fn(); });
        el.appendChild(b);
      });
      el.classList.add('show');
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.left = Math.max(8, Math.min(innerWidth - w - 8, x - w / 2)) + 'px';
      el.style.top = Math.max(8, Math.min(innerHeight - h - 8, y - h - 18)) + 'px';
    },
    hide() { if (this.el) this.el.classList.remove('show'); },
  };

  /* ---------- the drawer: tabs + swipeable carousel with hold-and-drag ---------- */
  class Drawer {
    constructor(scene, tabs, onChange) {
      this.scene = scene; this.tabs = tabs; this.onChange = onChange;
      this.el = scene.querySelector('.drawer');
      this.tabsEl = this.el.querySelector('.tabs');
      this.car = this.el.querySelector('.carousel');
      this.cur = 0; this.items = [];
      this.tabsEl.innerHTML = tabs.map((t, i) => `<button class="tab" data-t="${i}" aria-label="${t.label}"><span>${t.icon}</span><small>${t.label}</small></button>`).join('');
      this.tabsEl.addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) { Sfx.tap(); this.show(+b.dataset.t); } });
      this.bind();
    }
    show(i) {
      this.cur = i;
      this.tabsEl.querySelectorAll('.tab').forEach((b, k) => b.classList.toggle('on', k === i));
      const t = this.tabs[i];
      this.items = t.items();
      this.car.innerHTML = this.items.map((it, k) => `<div class="item${it.on && it.on() ? ' on' : ''}${it.small ? ' small' : ''}" data-k="${k}">${it.thumb()}</div>`).join('');
      // new tab contents slide up softly instead of swapping in one frame
      this.car.classList.remove('swapin'); void this.car.offsetWidth; this.car.classList.add('swapin');
      this.car.scrollLeft = 0;
      requestAnimationFrame(() => TT.fitThumbs(this.car));
      const active = this.tabsEl.children[i]; if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (t.onShow) t.onShow();
    }
    refresh(rebuild) {
      if (rebuild) { const sl = this.car.scrollLeft; this.show(this.cur); this.car.scrollLeft = sl; return; }
      this.car.querySelectorAll('.item').forEach(el => { const it = this.items[+el.dataset.k]; el.classList.toggle('on', !!(it && it.on && it.on())); });
    }
    get tab() { return this.tabs[this.cur]; }

    zoneAt(x, y) {
      const el = document.elementFromPoint(x, y);
      if (!el) return null;
      const zones = this.tab.zone || [];
      let z = el.closest('[data-drop]');
      while (z) {
        if (zones.includes(z.dataset.drop)) return { el: z, target: el, x, y };
        z = z.parentElement && z.parentElement.closest('[data-drop]');
      }
      return null;
    }
    bind() {
      const car = this.car; let st = null;
      const end = () => { if (st) { clearTimeout(st.hold); st = null; } };
      car.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        Sfx.init(); TT.Toolbar.hide();
        const itemEl = e.target.closest('.item');
        st = { lift: TT.lift(e), id: e.pointerId, x0: e.clientX, y0: e.clientY, sl: car.scrollLeft, mode: null, itemEl, lx: e.clientX, lt: performance.now(), v: 0 };
        try { car.setPointerCapture(e.pointerId); } catch (_) { }
        cancelAnimationFrame(this.mom);
        if (itemEl) itemEl.classList.add('press');
        st.hold = setTimeout(() => { if (st && !st.mode && st.itemEl) this.startDrag(st, st.lx, st.ly || st.y0); }, 230);
      });
      car.addEventListener('pointermove', e => {
        if (!st || e.pointerId !== st.id) return;
        const dx = e.clientX - st.x0, dy = e.clientY - st.y0;
        const now = performance.now();
        if (!st.mode) {
          if (Math.abs(dx) > 9 && Math.abs(dx) >= Math.abs(dy)) { st.mode = 'scroll'; clearTimeout(st.hold); if (st.itemEl) st.itemEl.classList.remove('press'); }
          else if (Math.abs(dy) > 9 && st.itemEl) this.startDrag(st, e.clientX, e.clientY);
        }
        if (st.mode === 'scroll') {
          car.scrollLeft = st.sl - dx;
          const dt = Math.max(1, now - st.lt); st.v = 0.8 * ((st.lx - e.clientX) / dt) + 0.2 * st.v;
        } else if (st.mode === 'drag') this.moveDrag(st, e.clientX, e.clientY);
        st.lx = e.clientX; st.ly = e.clientY; st.lt = now;
      });
      const up = e => {
        if (!st || e.pointerId !== st.id) return;
        clearTimeout(st.hold);
        if (st.itemEl) st.itemEl.classList.remove('press');
        if (st.mode === 'scroll') {
          let v = st.v * 16; const step = () => { car.scrollLeft += v; v *= 0.93; if (Math.abs(v) > 0.4) this.mom = requestAnimationFrame(step); };
          if (e.type === 'pointerup') this.mom = requestAnimationFrame(step);
        } else if (st.mode === 'drag') {
          this.endDrag(st, e.clientX, e.clientY, e.type === 'pointercancel');
        } else if (st.itemEl && e.type === 'pointerup') {
          this.apply(+st.itemEl.dataset.k, null, st.itemEl);
        }
        end();
      };
      car.addEventListener('pointerup', up);
      car.addEventListener('pointercancel', up);
      car.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { car.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      car.addEventListener('contextmenu', e => e.preventDefault());
    }
    startDrag(st, x, y) {
      st.mode = 'drag';
      const svg = st.itemEl.querySelector('svg');
      const g = document.createElement('div'); g.className = 'ghost';
      g.appendChild(svg.cloneNode(true));
      document.body.appendChild(g);
      st.ghost = g;
      const r = st.itemEl.getBoundingClientRect(); st.home = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      st.itemEl.classList.add('lifted');
      Sfx.pop();
      this.moveDrag(st, x, y);
    }
    moveDrag(st, x, y) {
      const L = st.lift || 0;
      st.ghost.style.transform = `translate(${x - 55}px, ${y - 80 - L}px) scale(1.15)`;
      const z = this.zoneAt(x, y - 25 - L);
      const hov = z ? z.el.closest('.stage') || z.el : null;
      if (hov !== st.hov) { if (st.hov) st.hov.classList.remove('hover'); if (hov) hov.classList.add('hover'); st.hov = hov; }
    }
    endDrag(st, x, y, cancelled) {
      const g = st.ghost; st.itemEl.classList.remove('lifted');
      if (st.hov) st.hov.classList.remove('hover');
      const L = st.lift || 0;
      const z = cancelled ? null : this.zoneAt(x, y - 25 - L);
      if (z && this.apply(+st.itemEl.dataset.k, z, st.itemEl) !== false) {
        g.classList.add('drop'); g.style.transform = `translate(${x - 55}px, ${y - 80 - L}px) scale(.2)`;
      } else {
        Sfx.whoosh();
        g.classList.add('back'); g.style.transform = `translate(${st.home.x - 55}px, ${st.home.y - 55}px) scale(.8)`;
      }
      setTimeout(() => g.remove(), 320);
    }
    apply(k, drop, el) {
      const it = this.items[k]; if (!it) return false;
      const res = it.apply(drop);
      if (res === false) { Sfx.nope(); return false; }
      if (!it.quiet) {
        Sfx.sparkle();
        let px, py;
        if (drop) { px = drop.x; py = drop.y - 25; }
        else { const r = this.scene.querySelector('.stage').getBoundingClientRect(); px = r.left + r.width / 2; py = r.top + r.height * .45; }
        TT.sparkle(px, py);
      } else Sfx.tap();
      this.onChange(it.rebuild);
      // ease the change in instead of snapping: a quick soft fade-and-settle on the picture
      const pic = this.scene.querySelector('.stage > svg, .stage .char-svg, .stage svg');
      if (pic) { pic.classList.remove('morph'); void pic.getBoundingClientRect(); pic.classList.add('morph'); clearTimeout(pic._mt); pic._mt = setTimeout(() => pic.classList.remove('morph'), 450); }
      return true;
    }
  }
  TT.Drawer = Drawer;

})(window.TT);
