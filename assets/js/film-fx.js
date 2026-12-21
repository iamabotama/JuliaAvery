/*!
 * film-fx.js — old-film background effects for dark sections.
 * No dependencies. Each effect draws on its own <canvas> behind a section's content.
 *
 * Usage (declarative):
 *   <section data-film-fx="dust" data-fx-intensity="0.6" data-fx-brightness="0.8">…</section>
 *   <script src="film-fx.js"></script>   // auto-initialises every [data-film-fx]
 *   Several effects on one section: data-film-fx="filmstrip dust"
 *   Any option can be set as data-fx-<option>, e.g. data-fx-mode="leader", data-fx-angle="-8".
 *
 * Usage (script):
 *   const fx = FilmFX.apply(el, 'flicker', { intensity: 0.5, strobe: 0.6 });
 *   fx.set({ brightness: 0.9 });   fx.destroy();
 *
 * Effects:
 *   dust      Dust specks, hairs, scratches, grain and gate flicker. mode: 'dark' (default) or 'leader'
 *             (dirty beige blank film with sprocket tracks on the sides).
 *   flicker   Projector light flicker with optional horror strobe bursts and a one-flash apparition.
 *   filmstrip Film strips sliding across; each frame plays its own small loop as it passes: a gaunt
 *             vampire raising clawed hands, a girl who jumps closer, a screaming woman who faints, a door creaking
 *             open, a sputtering lamp. One frame in every `every` (default 5) is animated.
 *   beam      Projector light cone with drifting motes; can follow the mouse.
 *   fog       Low-lying gray-blue ground fog drifting left to right in parallax layers.
 *
 * Shared options (all 0..1 unless noted):
 *   intensity  how much happens (counts, frequency)
 *   brightness how bright the drawn elements are
 *   opacity    overall layer opacity
 *   speed      motion multiplier (1 = normal)
 *   blend      CSS mix-blend-mode for the layer ('normal', 'screen', 'overlay', …)
 *   z          z-index of the canvas inside the section (default 0; content is lifted to 1)
 *
 * Accessibility: under prefers-reduced-motion every effect draws one still frame and stops.
 * Strobe flashes are capped at 3 per second (WCAG 2.3.1) unless safeFlash is set to false.
 */
(function (global) {
  'use strict';

  const reduceMotion = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const TAU = Math.PI * 2;

  // ---------- helpers ----------
  function hash(n) {               // deterministic 0..1 from an integer
    n = (n | 0) + 0x6d2b79f5;
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  }
  const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  function parseVal(v) {
    if (v === 'true') return true;
    if (v === 'false') return false;
    if (v !== '' && !isNaN(v)) return parseFloat(v);
    if (/^\[.*\]$/.test(v)) { try { return JSON.parse(v); } catch (e) { /* fall through */ } }
    return v;
  }

  // grain tiles, shared
  let grainTiles = null;
  function getGrain() {
    if (grainTiles) return grainTiles;
    grainTiles = [];
    for (let k = 0; k < 4; k++) {
      const c = document.createElement('canvas');
      c.width = c.height = 192;
      const g = c.getContext('2d');
      const img = g.createImageData(192, 192);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.random() * 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      grainTiles.push(c);
    }
    return grainTiles;
  }

  // ---------- silhouettes (shared by filmstrip and flicker) ----------
  const Draw = {
    girl(ctx, cx, baseY, H, color) {          // still girl, long hair over face
      const headY = baseY - H * 0.86, r = H * 0.068;
      ctx.fillStyle = color;
      ctx.beginPath();
      // hair hanging over face and shoulders
      ctx.moveTo(cx - r * 1.25, headY + H * 0.27);
      ctx.lineTo(cx - r * 1.2, headY);
      ctx.arc(cx, headY, r * 1.2, Math.PI, 0);
      ctx.lineTo(cx + r * 1.25, headY + H * 0.27);
      ctx.quadraticCurveTo(cx, headY + H * 0.3, cx - r * 1.25, headY + H * 0.27);
      ctx.fill();
      // dress
      ctx.beginPath();
      ctx.moveTo(cx - H * 0.085, baseY - H * 0.74);
      ctx.lineTo(cx + H * 0.085, baseY - H * 0.74);
      ctx.lineTo(cx + H * 0.16, baseY - H * 0.22);
      ctx.lineTo(cx - H * 0.16, baseY - H * 0.22);
      ctx.closePath();
      ctx.fill();
      // arms
      ctx.fillRect(cx - H * 0.115, baseY - H * 0.72, H * 0.03, H * 0.3);
      ctx.fillRect(cx + H * 0.085, baseY - H * 0.72, H * 0.03, H * 0.3);
      // legs
      ctx.fillRect(cx - H * 0.06, baseY - H * 0.23, H * 0.035, H * 0.23);
      ctx.fillRect(cx + H * 0.025, baseY - H * 0.23, H * 0.035, H * 0.23);
    },
    vampire(ctx, cx, base, H, color, p) {    // gaunt bald figure in profile facing right; p 0..1 raises the clawed hands
      ctx.fillStyle = color; ctx.strokeStyle = color;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      // narrow long coat, hunched back
      ctx.beginPath();
      ctx.moveTo(cx - H * 0.12, base);
      ctx.lineTo(cx - H * 0.085, base - H * 0.5);
      ctx.quadraticCurveTo(cx - H * 0.1, base - H * 0.74, cx - H * 0.025, base - H * 0.79);
      ctx.lineTo(cx + H * 0.025, base - H * 0.77);
      ctx.quadraticCurveTo(cx + H * 0.06, base - H * 0.72, cx + H * 0.055, base - H * 0.5);
      ctx.lineTo(cx + H * 0.085, base);
      ctx.closePath(); ctx.fill();
      // thin neck, tall bald head pushed forward
      const hx = cx + H * 0.04, hy = base - H * 0.885;
      ctx.lineWidth = H * 0.028;
      ctx.beginPath(); ctx.moveTo(cx, base - H * 0.77); ctx.lineTo(hx - H * 0.012, hy + H * 0.05); ctx.stroke();
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(0.28);
      ctx.beginPath(); ctx.ellipse(0, 0, H * 0.042, H * 0.078, 0, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.beginPath();                              // hooked nose
      ctx.moveTo(hx + H * 0.03, hy - H * 0.005);
      ctx.quadraticCurveTo(hx + H * 0.07, hy + H * 0.02, hx + H * 0.055, hy + H * 0.04);
      ctx.lineTo(hx + H * 0.035, hy + H * 0.035);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();                              // pointed ear, swept back
      ctx.moveTo(hx - H * 0.025, hy + H * 0.005);
      ctx.lineTo(hx - H * 0.06, hy - H * 0.05);
      ctx.lineTo(hx - H * 0.012, hy - H * 0.025);
      ctx.closePath(); ctx.fill();
      // two arms, the far one a beat behind
      [[0, p], [H * -0.02, Math.max(0, p - 0.12)]].forEach(([dx, q]) => {
        const sx = cx + H * 0.025 + dx, sy = base - H * 0.71;
        const a1 = lerp(1.5, -0.8, q);              // upper arm: hanging -> raised up and forward
        const a2 = a1 + lerp(-0.1, 1.05, q);        // forearm, wrist drooping as it rises
        const ex = sx + Math.cos(a1) * H * 0.21, ey = sy + Math.sin(a1) * H * 0.21;
        const wx = ex + Math.cos(a2) * H * 0.19, wy = ey + Math.sin(a2) * H * 0.19;
        ctx.lineWidth = H * 0.024;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(wx, wy); ctx.stroke();
        const spread = lerp(0.2, 0.6, q), fl = H * lerp(0.09, 0.13, q);
        ctx.lineWidth = H * 0.008;
        for (let f = 0; f < 4; f++) {               // long curling claws
          const fa = a2 + 0.35 + (f - 1.5) * spread * 0.5;
          const mx = wx + Math.cos(fa - 0.3) * fl * 0.55, my = wy + Math.sin(fa - 0.3) * fl * 0.55;
          const tx = wx + Math.cos(fa + 0.35) * fl, ty = wy + Math.sin(fa + 0.35) * fl;
          ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
        }
      });
    },
    scream(ctx, cx, base, H, color, c, hole) {     // 1950s scream queen, profile facing right. c 0..1 through the loop:
      // 0-.2 stands, .2-.5 hands fly to her face and she screams, .5-.72 swoons backward, .72-1 lies fainted
      const sc = c < 0.2 ? 0 : c < 0.3 ? (c - 0.2) / 0.1 : c < 0.55 ? 1 : Math.max(0, 1 - (c - 0.55) / 0.15);
      const fall = c < 0.5 ? 0 : c < 0.72 ? ((c - 0.5) / 0.22) ** 1.6 : 1;
      const shake = c > 0.3 && c < 0.5 ? (hash(Math.floor(c * 400)) - 0.5) * H * 0.02 : 0;
      ctx.save();
      ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.translate(cx + shake, base);
      ctx.rotate(-fall * 1.42);                     // topples backward around her heels
      const U = H;
      // legs and heels
      ctx.fillRect(-U * 0.035, -U * 0.24, U * 0.025, U * 0.24);
      ctx.fillRect(U * 0.01, -U * 0.24, U * 0.025, U * 0.24);
      // full 50s skirt, cinched waist, fitted bodice
      ctx.beginPath();
      ctx.moveTo(-U * 0.035, -U * 0.52);
      ctx.quadraticCurveTo(-U * 0.13, -U * 0.36, -U * 0.12, -U * 0.22);
      ctx.lineTo(U * 0.12, -U * 0.22);
      ctx.quadraticCurveTo(U * 0.13, -U * 0.36, U * 0.035, -U * 0.52);
      ctx.lineTo(U * 0.06, -U * 0.72);
      ctx.quadraticCurveTo(U * 0.0, -U * 0.76, -U * 0.055, -U * 0.72);
      ctx.closePath(); ctx.fill();
      // neck
      ctx.lineWidth = U * 0.026;
      ctx.beginPath(); ctx.moveTo(0, -U * 0.73); ctx.lineTo(U * 0.005, -U * 0.79); ctx.stroke();
      // head tips back as she screams
      ctx.save();
      ctx.translate(U * 0.005, -U * 0.79);
      ctx.rotate(-sc * 0.38 - fall * 0.2);
      ctx.beginPath(); ctx.ellipse(U * 0.012, -U * 0.05, U * 0.042, U * 0.052, 0.15, 0, TAU); ctx.fill();   // face
      ctx.beginPath(); ctx.arc(-U * 0.012, -U * 0.058, U * 0.05, Math.PI * 0.45, Math.PI * 1.75); ctx.fill(); // curled bob
      ctx.beginPath(); ctx.arc(-U * 0.04, -U * 0.012, U * 0.026, 0, TAU); ctx.fill();                       // curl at the nape
      ctx.beginPath(); ctx.arc(U * 0.03, -U * 0.1, U * 0.022, 0, TAU); ctx.fill();                          // front wave
      if (sc > 0.05 && hole) {                      // open mouth: a notch of background in the profile
        ctx.fillStyle = hole;
        ctx.beginPath(); ctx.ellipse(U * 0.052, -U * 0.03, U * 0.016 * sc, U * 0.022 * sc, 0.2, 0, TAU); ctx.fill();
        ctx.fillStyle = color;
      }
      ctx.restore();
      // arms: down at her sides -> hands pressed to her cheeks, elbows out -> flung loose as she falls
      const lim = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
      [[0, 1], [-U * 0.02, 0.9]].forEach(([dx, k]) => {
        const sh = [U * 0.02 + dx, -U * 0.71];
        let el = lim([U * 0.03 + dx, -U * 0.58], [U * 0.11 + dx, -U * 0.66], sc * k);
        let hd = lim([U * 0.04 + dx, -U * 0.46], [U * 0.07 + dx, -U * 0.8], sc * k);
        if (fall > 0) { el = lim(el, [U * 0.06 + dx, -U * 0.84], fall); hd = lim(hd, [U * 0.03 + dx, -U * 0.97], fall); }
        ctx.lineWidth = U * 0.022;
        ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(el[0], el[1]); ctx.lineTo(hd[0], hd[1]); ctx.stroke();
        ctx.beginPath(); ctx.arc(hd[0], hd[1], U * 0.016, 0, TAU); ctx.fill();
      });
      ctx.restore();
    },
    lamp(ctx, cx, baseY, H, color, glow) {
      ctx.fillStyle = color;
      ctx.fillRect(cx - H * 0.015, baseY - H, H * 0.03, H);
      ctx.fillRect(cx - H * 0.05, baseY - H * 1.02, H * 0.1, H * 0.06);
      if (glow) {
        const g = ctx.createRadialGradient(cx, baseY - H * 0.97, 0, cx, baseY - H * 0.97, H * 0.35);
        g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - H * 0.4, baseY - H * 1.35, H * 0.8, H * 0.8);
      }
    },
    door(ctx, cx, baseY, H, color, gap, open = 0.15) {   // dark doorway; open 0..1 widens the light
      ctx.fillStyle = color;
      ctx.fillRect(cx - H * 0.22, baseY - H, H * 0.44, H);
      const gw = H * lerp(0.02, 0.34, open);
      ctx.fillStyle = gap;
      ctx.fillRect(cx + H * 0.2 - gw, baseY - H * 0.97, gw, H * 0.97);
      ctx.beginPath();                          // light spilling across the floor
      ctx.moveTo(cx + H * 0.2 - gw, baseY); ctx.lineTo(cx + H * 0.2, baseY);
      ctx.lineTo(cx + H * 0.2 + gw * 1.6, baseY + H * 0.2); ctx.lineTo(cx + H * 0.2 - gw * 1.4, baseY + H * 0.2);
      ctx.closePath(); ctx.globalAlpha *= 0.5; ctx.fill(); ctx.globalAlpha /= 0.5;
    }
  };

  // ---------- base layer ----------
  class Layer {
    constructor(host, opts, defaults) {
      this.host = host;
      this.o = Object.assign({ intensity: 0.5, brightness: 0.7, opacity: 1, speed: 1, blend: 'normal', z: 0 }, defaults, opts);
      this.c = document.createElement('canvas');
      this.c.className = 'ffx-canvas';
      this.c.setAttribute('aria-hidden', 'true');
      this.ctx = this.c.getContext('2d');
      this.mx = 0.5; this.my = 0.5; this.mouseIn = false;
      this.t = 0; this.visible = true; this.raf = 0; this.last = 0;
      prepareHost(host);
      host.insertBefore(this.c, host.firstChild);
      this.style();
      this.resize = this.resize.bind(this);
      this.ro = new ResizeObserver(this.resize);
      this.ro.observe(host);
      this.io = new IntersectionObserver(es => {
        this.visible = es[0].isIntersecting;
        if (this.visible) this.start();
      }, { rootMargin: '100px' });
      this.io.observe(host);
      this.onMove = e => {
        const r = host.getBoundingClientRect();
        this.mx = (e.clientX - r.left) / r.width;
        this.my = (e.clientY - r.top) / r.height;
        this.mouseIn = this.mx >= 0 && this.mx <= 1 && this.my >= 0 && this.my <= 1;
      };
      this.onLeave = () => { this.mouseIn = false; };
      global.addEventListener('pointermove', this.onMove, { passive: true });
      host.addEventListener('pointerleave', this.onLeave);
      this.tick = this.tick.bind(this);
      this.init && this.init();
      this.resize();
      this.start();
    }
    style() {
      const s = this.c.style;
      s.position = 'absolute'; s.inset = '0'; s.width = '100%'; s.height = '100%';
      s.pointerEvents = 'none'; s.zIndex = this.o.z; s.opacity = this.o.opacity;
      s.mixBlendMode = this.o.blend; s.display = 'block';
    }
    set(opts) {
      Object.assign(this.o, opts);
      this.style();
      this.onSet && this.onSet(opts);
      if (reduceMotion.matches) this.frame(0);
      return this;
    }
    resize() {
      const r = this.host.getBoundingClientRect();
      const dpr = Math.min(global.devicePixelRatio || 1, 1.5);
      this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
      this.c.width = Math.round(this.w * dpr); this.c.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.onResize && this.onResize();
      if (reduceMotion.matches || !this.raf) this.frame(0);
    }
    start() {
      if (this.raf || reduceMotion.matches) { if (reduceMotion.matches) this.frame(0); return; }
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
    tick(now) {
      this.raf = 0;
      if (!this.visible || document.hidden) return;
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.t += dt * this.o.speed;
      this.frame(dt * this.o.speed);
      this.raf = requestAnimationFrame(this.tick);
    }
    frame(dt) {
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.draw(this.ctx, this.w, this.h, this.t, dt);
    }
    destroy() {
      cancelAnimationFrame(this.raf); this.raf = 0;
      this.ro.disconnect(); this.io.disconnect();
      global.removeEventListener('pointermove', this.onMove);
      this.host.removeEventListener('pointerleave', this.onLeave);
      this.c.remove();
    }
  }

  function prepareHost(host) {
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.classList.add('ffx-host');
    if (!document.getElementById('ffx-style')) {
      const st = document.createElement('style');
      st.id = 'ffx-style';
      st.textContent = '.ffx-host{isolation:isolate;overflow:hidden}.ffx-host>:not(.ffx-canvas){position:relative;z-index:1}';
      document.head.appendChild(st);
    }
  }

  // ---------- DUST ----------
  class Dust extends Layer {
    constructor(host, opts) {
      super(host, opts, { mode: 'dark', fps: 18, hairs: true, scratches: true, grain: true, sprockets: null, weave: true });
    }
    init() { this.step = -1; this.acc = 0; this.hairs = []; this.scratches = []; this.specks = []; this.seq = 0; }
    get leader() { return this.o.mode === 'leader'; }
    update() {                                   // new film frame
      const o = this.o, w = this.w, h = this.h, I = o.intensity;
      this.seq++;
      this.flick = rand(-1, 1);
      this.weave = o.weave ? [rand(-1, 1) * 1.2, rand(-1, 1) * 1.2] : [0, 0];
      const n = Math.round((this.leader ? 60 : 35) * I * (w * h) / 900000 + I * 6);
      this.specks = [];
      for (let i = 0; i < n; i++) {
        const big = Math.random() < 0.12;
        this.specks.push({ x: rand(w), y: rand(h), r: big ? rand(1.8, 4.5) : rand(0.5, 1.6), a: rand(0.35, 1), blob: big ? Math.floor(rand(2, 5)) : 1 });
      }
      if (o.hairs && Math.random() < I * 0.35) {
        const len = rand(25, 110);
        const pts = [[0, 0]];
        let ang = rand(TAU);
        for (let k = 1; k < 5; k++) { ang += rand(-1.1, 1.1); pts.push([pts[k - 1][0] + Math.cos(ang) * len / 4, pts[k - 1][1] + Math.sin(ang) * len / 4]); }
        this.hairs.push({ x: rand(w), y: rand(h), pts, life: Math.floor(rand(2, 9)), lw: rand(0.7, 1.7) });
      }
      this.hairs.forEach(hh => { hh.life--; hh.x += rand(-2, 2); hh.y += rand(-2, 2); });
      this.hairs = this.hairs.filter(hh => hh.life > 0);
      if (o.scratches && this.scratches.length < Math.ceil(I * 3) && Math.random() < I * 0.15) {
        this.scratches.push({ x: rand(w), life: Math.floor(rand(8, 50)), a: rand(0.2, 0.6), lw: rand(0.6, 1.5) });
      }
      this.scratches.forEach(s => { s.life--; s.x += rand(-1.5, 1.5); s.on = Math.random() > 0.2; });
      this.scratches = this.scratches.filter(s => s.life > 0);
      this.grainIdx = Math.floor(rand(4)); this.grainOff = [rand(192), rand(192)];
    }
    draw(ctx, w, h, t, dt) {
      const o = this.o, fps = o.fps || 18;
      this.acc += dt;
      if (this.step < 0 || this.acc >= 1 / fps) { this.acc = 0; this.step = 1; this.update(); }
      const B = o.brightness, I = o.intensity, L = this.leader;
      ctx.save();
      ctx.translate(this.weave[0], this.weave[1]);
      if (L) {                                        // dirty beige blank film
        const base = lerp(0.55, 0.95, B) * (1 + this.flick * 0.035);
        const r = 205 * base, g = 190 * base, b = 160 * base;
        ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`;
        ctx.fillRect(-4, -4, w + 8, h + 8);
        const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.75);
        vg.addColorStop(0, 'rgba(60,40,20,0)'); vg.addColorStop(1, 'rgba(40,25,10,0.55)');
        ctx.fillStyle = vg; ctx.fillRect(-4, -4, w + 8, h + 8);
        if (o.sprockets !== false) this.drawTracks(ctx, w, h);
      } else {                                        // light veil flicker on dark
        const a = Math.max(0, 0.025 * B * (1 + this.flick) * I);
        ctx.fillStyle = `rgba(190,205,235,${a})`;
        ctx.fillRect(-4, -4, w + 8, h + 8);
      }
      // grain
      if (o.grain) {
        ctx.globalAlpha = (L ? 0.12 : 0.06) * (0.4 + I);
        ctx.globalCompositeOperation = L ? 'multiply' : 'screen';
        const tile = getGrain()[this.grainIdx || 0];
        ctx.fillStyle = ctx.createPattern(tile, 'repeat');
        ctx.translate(-this.grainOff[0], -this.grainOff[1]);
        ctx.fillRect(0, 0, w + 192, h + 192);
        ctx.translate(this.grainOff[0], this.grainOff[1]);
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
      const col = a => L ? `rgba(35,25,15,${a})` : `rgba(${lerp(150, 235, B) | 0},${lerp(150, 230, B) | 0},${lerp(155, 225, B) | 0},${a})`;
      const aMul = L ? 0.85 : lerp(0.25, 0.9, B);
      // scratches
      this.scratches.forEach(s => {
        if (!s.on) return;
        ctx.strokeStyle = col(s.a * aMul * 0.7); ctx.lineWidth = s.lw;
        ctx.beginPath(); ctx.moveTo(s.x, -5); ctx.lineTo(s.x + rand(-2, 2), h + 5); ctx.stroke();
      });
      // specks
      this.specks.forEach(p => {
        ctx.fillStyle = col(p.a * aMul);
        for (let k = 0; k < p.blob; k++) {
          ctx.beginPath();
          ctx.arc(p.x + (k ? rand(-p.r, p.r) : 0), p.y + (k ? rand(-p.r, p.r) : 0), p.r * (k ? rand(0.4, 0.8) : 1), 0, TAU);
          ctx.fill();
        }
      });
      // hairs
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      this.hairs.forEach(hh => {
        ctx.strokeStyle = col(0.85 * aMul); ctx.lineWidth = hh.lw;
        ctx.beginPath();
        ctx.moveTo(hh.x + hh.pts[0][0], hh.y + hh.pts[0][1]);
        for (let k = 1; k < hh.pts.length - 1; k++) {
          const p = hh.pts[k], q = hh.pts[k + 1];
          ctx.quadraticCurveTo(hh.x + p[0], hh.y + p[1], hh.x + (p[0] + q[0]) / 2, hh.y + (p[1] + q[1]) / 2);
        }
        ctx.stroke();
      });
      ctx.restore();
    }
    drawTracks(ctx, w, h) {
      const tw = Math.min(46, w * 0.06), holeH = tw * 0.5, pitch = tw * 0.95;
      const off = (this.seq * pitch * 0.37) % pitch;
      ctx.fillStyle = 'rgba(25,18,10,0.85)';
      ctx.fillRect(0, -4, tw, h + 8);
      ctx.fillRect(w - tw, -4, tw, h + 8);
      ctx.fillStyle = 'rgba(225,212,185,0.9)';
      for (let y = -pitch + off; y < h + pitch; y += pitch) {
        roundRect(ctx, tw * 0.22, y, tw * 0.56, holeH, 3); ctx.fill();
        roundRect(ctx, w - tw * 0.78, y, tw * 0.56, holeH, 3); ctx.fill();
      }
      // optical soundtrack line on the left
      ctx.strokeStyle = 'rgba(30,22,12,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let y = 0; y <= h; y += 6) ctx.lineTo(tw + 10 + Math.sin(y * 0.15 + this.seq) * 3 * Math.random(), y);
      ctx.stroke();
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // ---------- FLICKER / STROBE ----------
  class Flicker extends Layer {
    constructor(host, opts) {
      super(host, opts, { strobe: 0.5, tint: 'cool', apparition: true, spotlight: true, safeFlash: true, vignette: true });
    }
    init() { this.n = 0; this.acc = 0; this.burst = null; this.next = rand(2, 5); this.app = null; }
    draw(ctx, w, h, t, dt) {
      const o = this.o, B = o.brightness, I = o.intensity;
      this.acc += dt;
      if (this.acc > 1 / 20) { this.acc = 0; this.n = rand(); }
      const tint = o.tint === 'crimson' ? [196, 30, 58] : o.tint === 'warm' ? [255, 225, 180] : [180, 200, 255];
      // base projector flicker
      const base = (0.03 + 0.09 * I) * B * (0.55 + 0.45 * this.n);
      ctx.fillStyle = `rgba(${tint},${base})`;
      ctx.fillRect(0, 0, w, h);
      // mouse spotlight that flickers too
      if (o.spotlight && this.mouseIn) {
        const R = Math.max(w, h) * 0.35;
        const g = ctx.createRadialGradient(this.mx * w, this.my * h, 0, this.mx * w, this.my * h, R);
        g.addColorStop(0, `rgba(${tint},${0.16 * B * (0.7 + 0.3 * this.n)})`);
        g.addColorStop(1, `rgba(${tint},0)`);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      }
      // strobe bursts
      if (o.strobe > 0) {
        if (!this.burst) {
          this.next -= dt;
          if (this.next <= 0) {
            const maxRate = o.safeFlash ? 3 : 8;
            this.burst = { t: 0, dur: rand(0.7, 1.6), rate: rand(Math.min(2, maxRate), maxRate), crimson: Math.random() < 0.18 };
            this.app = o.apparition && Math.random() < 0.5 ? { x: rand(0.2, 0.8), flash: Math.floor(rand(1, 3)) } : null;
          }
        } else {
          const b = this.burst; b.t += dt;
          const period = 1 / b.rate, ph = (b.t % period) / period, idx = Math.floor(b.t / period);
          const on = ph < 0.22;
          if (on) {
            const col = b.crimson ? [196, 30, 58] : tint;
            ctx.fillStyle = `rgba(${col},${0.55 * o.strobe * B})`;
            ctx.fillRect(0, 0, w, h);
            if (this.app && idx === this.app.flash) {     // the figure is there for one flash only
              const g = this.ghost || (this.ghost = document.createElement('canvas'));
              g.width = Math.ceil(w / 2); g.height = Math.ceil(h / 2);
              const gc = g.getContext('2d');
              gc.filter = 'blur(1.5px)';
              Draw.girl(gc, this.app.x * g.width, g.height * 0.98, g.height * 0.8, 'rgb(5,6,10)');
              ctx.globalAlpha = 0.6 * o.strobe;
              ctx.drawImage(g, 0, 0, w, h);
              ctx.globalAlpha = 1;
            }
          } else {
            ctx.fillStyle = `rgba(0,0,0,${0.35 * o.strobe})`;
            ctx.fillRect(0, 0, w, h);
          }
          if (b.t > b.dur) { this.burst = null; this.next = rand(3, 9) / Math.max(0.15, o.strobe * (0.4 + I)); }
        }
      }
      if (o.vignette) {
        const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, `rgba(0,0,0,${0.45 + 0.1 * this.n})`);
        ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
      }
    }
  }

  // ---------- FILM STRIP ----------
  class FilmStrip extends Layer {
    constructor(host, opts) {
      super(host, opts, { rows: 3, angle: -8, size: 0.32, pxPerSec: 55, parallax: 0.25, events: ['vampire', 'girl', 'scream', 'door', 'lamp'], every: 5 });
      this.onScroll = () => { this.scrollY = global.scrollY; if (reduceMotion.matches) this.frame(0); };
      global.addEventListener('scroll', this.onScroll, { passive: true });
      this.scrollY = global.scrollY;
    }
    destroy() { global.removeEventListener('scroll', this.onScroll); super.destroy(); }
    init() { this.fl = 1; this.acc = 0; }
    draw(ctx, w, h, t, dt) {
      const o = this.o, rows = Math.max(1, Math.round(o.rows));
      this.acc += dt;
      if (this.acc > 1 / 16) { this.acc = 0; this.fl = rand(0.88, 1.06); }
      for (let r = 0; r < rows; r++) {
        const yFrac = rows === 1 ? 0.5 : 0.32 + (0.36 * r) / (rows - 1);   // close together so the strips cross and overlap
        const dir = r % 2 ? -1 : 1;
        const H = Math.min(h * o.size, 260) * (r % 2 ? 0.82 : 1);
        const v = o.pxPerSec * (r % 2 ? 0.75 : 1);
        const shift = t * v * dir + (this.scrollY || 0) * o.parallax * dir;
        this.strip(ctx, w, h, h * yFrac, H, o.angle * (r % 2 ? -0.6 : 1), shift, 101 + r * 977);
      }
    }
    strip(ctx, w, h, cy, H, angleDeg, shift, seed) {
      const o = this.o, B = o.brightness;
      const len = Math.hypot(w, h) + H * 4;
      const frameH = H * 0.66, frameW = frameH * 1.36, gap = H * 0.07, pitch = frameW + gap;
      ctx.save();
      ctx.translate(w / 2, cy);
      ctx.rotate(angleDeg * Math.PI / 180);
      // base stock
      ctx.fillStyle = 'rgba(6,7,10,0.92)';
      ctx.fillRect(-len / 2, -H / 2, len, H);
      ctx.strokeStyle = `rgba(74,144,226,${0.18 * B})`;       // faint blue edge light
      ctx.lineWidth = 1;
      ctx.strokeRect(-len / 2, -H / 2, len, H);
      // sprocket holes
      const hp = H * 0.13, hw = hp * 0.9, hh = hp * 0.62, holeOff = ((shift % hp) + hp) % hp;
      ctx.fillStyle = `rgba(150,165,190,${0.2 + 0.25 * B})`;
      for (let x = -len / 2 - hp + holeOff; x < len / 2; x += hp) {
        roundRect(ctx, x, -H / 2 + H * 0.055, hw, hh, 2); ctx.fill();
        roundRect(ctx, x, H / 2 - H * 0.055 - hh, hw, hh, 2); ctx.fill();
      }
      // frames
      const first = Math.floor((-len / 2 - shift) / pitch) - 1;
      const last = Math.ceil((len / 2 - shift) / pitch) + 1;
      for (let n = first; n <= last; n++) {
        const x = n * pitch + shift;
        this.frameContent(ctx, x, -frameH / 2, frameW, frameH, n, seed);
      }
      ctx.restore();
    }
    frameContent(ctx, x, y, fw, fh, n, seed) {
      const o = this.o, B = o.brightness, I = o.intensity;
      // each frame plays its own little loop as it slides by (stepped like film, 8 fps)
      const evList = o.events || [];
      const every = Math.max(1, Math.round(o.every)), grp = Math.floor(n / every);
      const hasAnim = evList.length && ((n % every) + every) % every === Math.floor(hash(grp * 31 + seed) * every);
      const ev = hasAnim ? evList[Math.floor(hash(n * 7 + seed + 3) * evList.length)] : null;
      const tt = Math.floor(this.t * 8) / 8 + hash(n * 19 + seed) * 10;
      const exp = lerp(0.22, 0.78, B) * this.fl * (0.85 + 0.3 * hash(n * 13 + seed));
      ctx.save();
      roundRect(ctx, x, y, fw, fh, fh * 0.04);
      ctx.clip();
      const g = ctx.createLinearGradient(x, y, x, y + fh);
      const c1 = Math.round(170 * exp), c2 = Math.round(120 * exp);
      g.addColorStop(0, `rgb(${c1 - 8},${c1},${c1 + 18})`);
      g.addColorStop(1, `rgb(${c2 - 6},${c2},${c2 + 14})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, fw, fh);
      const ink = 'rgba(4,5,8,0.92)';
      const cx = x + fw / 2, base = y + fh * 0.96;
      if (ev === 'vampire') {                               // hands rise, claws open, hold, sink: 4 s loop
        const c = (tt / 4) % 1;
        const p = c < 0.4 ? c / 0.4 : c < 0.6 ? 1 : c < 0.9 ? 1 - (c - 0.6) / 0.3 : 0;
        Draw.vampire(ctx, x + fw * 0.4, y + fh * 1.02, fh * 0.95, ink, p);
      } else if (ev === 'girl') {                           // stands still... then jumps closer: 5 s loop
        const c = (tt / 5) % 1;
        const s = c < 0.55 ? 0.34 : c < 0.8 ? 0.62 : 0.98;
        Draw.girl(ctx, cx, y + fh * (0.78 + s * 0.24), fh * s, ink);
      } else if (ev === 'scream') {                         // screams, then faints: 6 s loop
        Draw.scream(ctx, x + fw * 0.5, y + fh * 0.97, fh * 0.92, ink, (tt / 6) % 1, `rgb(${c1 - 14},${c1 - 6},${c1 + 10})`);
      } else if (ev === 'door') {                           // creaks open, then slams: 6 s loop
        const c = (tt / 6) % 1;
        Draw.door(ctx, cx, y + fh * 0.88, fh * 0.7, ink, `rgba(225,230,245,${0.55 * B})`, c < 0.85 ? c / 0.85 : 0);
      } else if (ev === 'lamp') {                           // street lamp that sputters
        const on = hash(Math.floor(tt * 8) + n * 101) > 0.25;
        Draw.lamp(ctx, x + fw * 0.7, base, fh * 0.75, ink, on ? `rgba(230,235,255,${0.45 * B})` : null);
      } else if (hash(n * 17 + seed + 5) < 0.3) {           // still horizon
        ctx.fillStyle = ink; ctx.fillRect(x, y + fh * 0.72, fw, fh * 0.3);
      }
      // frame grit
      ctx.fillStyle = `rgba(10,10,12,${0.5})`;
      const specks = 2 + Math.floor(hash(n * 3 + seed) * 4);
      for (let i = 0; i < specks; i++) {
        ctx.beginPath();
        ctx.arc(x + hash(n * 5 + i + seed) * fw, y + hash(n * 9 + i * 3 + seed) * fh, 0.6 + hash(n + i * 11) * 1.4, 0, TAU);
        ctx.fill();
      }
      const vg = ctx.createRadialGradient(cx, y + fh / 2, fh * 0.2, cx, y + fh / 2, fw * 0.7);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vg; ctx.fillRect(x, y, fw, fh);
      ctx.restore();
    }
  }

  // ---------- PROJECTOR BEAM ----------
  class Beam extends Layer {
    constructor(host, opts) {
      super(host, opts, { origin: [1.02, -0.05], target: [0.35, 0.85], spread: 0.32, follow: true, motes: true, color: [190, 210, 255] });
    }
    init() { this.tx = this.o.target[0]; this.ty = this.o.target[1]; this.parts = []; this.n = 1; this.acc = 0; }
    onResize() {
      const count = Math.round(70 * (this.w * this.h) / 900000) + 30;
      this.parts = Array.from({ length: count }, () => ({ x: rand(this.w || 1), y: rand(this.h || 1), r: rand(0.4, 1.8), vx: rand(-6, 6), vy: rand(-6, 6), a: rand(0.3, 1) }));
    }
    draw(ctx, w, h, t, dt) {
      const o = this.o, B = o.brightness, I = o.intensity, col = o.color;
      this.acc += dt;
      if (this.acc > 1 / 20) { this.acc = 0; this.n = rand(0.8, 1.05); }
      const goalX = o.follow && this.mouseIn ? this.mx : o.target[0];
      const goalY = o.follow && this.mouseIn ? this.my : o.target[1];
      const ease = 1 - Math.exp(-dt * 2.5);
      this.tx += (goalX - this.tx) * ease; this.ty += (goalY - this.ty) * ease;
      const ox = o.origin[0] * w, oy = o.origin[1] * h, tx = this.tx * w, ty = this.ty * h;
      const ang = Math.atan2(ty - oy, tx - ox), spread = o.spread, reach = Math.hypot(w, h) * 1.2;
      // cone drawn small and blurred, then scaled up: soft edges for little cost
      const q = 4, sw = Math.ceil(w / q), sh = Math.ceil(h / q);
      const off = this.off || (this.off = document.createElement('canvas'));
      if (off.width !== sw || off.height !== sh) { off.width = sw; off.height = sh; }
      const oc = off.getContext('2d');
      oc.clearRect(0, 0, sw, sh);
      oc.filter = 'blur(6px)';
      const g = oc.createRadialGradient(ox / q, oy / q, 0, ox / q, oy / q, reach / q);
      const a0 = (0.1 + 0.18 * I) * B * this.n;
      g.addColorStop(0, `rgba(${col},${a0 * 2.2})`);
      g.addColorStop(0.35, `rgba(${col},${a0 * 0.9})`);
      g.addColorStop(1, `rgba(${col},0)`);
      oc.fillStyle = g;
      oc.beginPath(); oc.moveTo(ox / q, oy / q);
      oc.arc(ox / q, oy / q, reach / q, ang - spread / 2, ang + spread / 2);
      oc.closePath(); oc.fill();
      oc.filter = 'none';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, sw * q, sh * q);
      ctx.globalAlpha = 1;
      // hot lens
      const lens = ctx.createRadialGradient(ox, oy, 0, ox, oy, 60);
      lens.addColorStop(0, `rgba(${col},${0.5 * B * this.n})`); lens.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = lens; ctx.fillRect(ox - 60, oy - 60, 120, 120);
      // motes, lit only inside the beam
      if (o.motes) {
        this.parts.forEach(p => {
          p.vx += rand(-8, 8) * dt; p.vy += rand(-8, 8) * dt;
          p.vx *= 0.98; p.vy *= 0.98;
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x < 0) p.x += w; if (p.x > w) p.x -= w; if (p.y < 0) p.y += h; if (p.y > h) p.y -= h;
          let d = Math.atan2(p.y - oy, p.x - ox) - ang;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          const inside = 1 - clamp(Math.abs(d) / (spread * 0.55), 0, 1);
          if (inside <= 0) return;
          const dist = Math.hypot(p.x - ox, p.y - oy) / reach;
          const a = inside * p.a * B * (1 - dist) * (0.5 + I);
          ctx.fillStyle = `rgba(${col},${clamp(a, 0, 1)})`;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
        });
      }
      ctx.restore();
    }
  }


  // ---------- GROUND FOG ----------
  // Separate cloud puffs drift left to right at depth-based speeds. Each puff is a sprite
  // pre-rendered once; overlapping puffs add up, so the fog thickens where clouds cross.
  class Fog extends Layer {
    constructor(host, opts) {
      super(host, opts, { height: 0.4, density: 0.5, color: [150, 172, 205], direction: 1, pxPerSec: 18, puffs: 14, haze: 0.25 });
    }
    init() { this.sprites = null; this.puffs = []; }
    onSet(opts) {
      if (opts.color) this.sprites = null;
      if (opts.puffs !== undefined || opts.density !== undefined || opts.height !== undefined) this.seed(true);
    }
    onResize() { this.seed(false); }
    makeSprites() {
      const col = this.o.color;
      this.sprites = [];
      for (let k = 0; k < 6; k++) {
        const W = 420, H = 150, c = document.createElement('canvas');
        c.width = W; c.height = H;
        const g = c.getContext('2d');
        g.filter = 'blur(7px)';
        const lobes = Math.floor(rand(5, 10));
        for (let i = 0; i < lobes; i++) {         // a lumpy cloud: overlapping soft lobes, flatter at the bottom
          const cx = W * rand(0.2, 0.8), cy = H * rand(0.45, 0.75);
          const rx = W * rand(0.12, 0.28), ry = rx * rand(0.35, 0.6);
          g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
          gr.addColorStop(0, `rgba(${col},${rand(0.35, 0.6)})`);
          gr.addColorStop(0.6, `rgba(${col},${rand(0.12, 0.22)})`);
          gr.addColorStop(1, `rgba(${col},0)`);
          g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill();
          g.restore();
        }
        this.sprites.push(c);
      }
    }
    spawn(p, anywhere) {
      const o = this.o, w = this.w, h = this.h;
      const depth = Math.random();                     // 0 = far, 1 = near
      p.depth = depth;
      p.sprite = Math.floor(rand(6));
      p.wpx = lerp(0.35, 0.95, depth) * Math.max(380, w * 0.42) * rand(0.8, 1.2);
      p.hpx = p.wpx * (150 / 420) * rand(0.7, 1.1);
      const top = h * (1 - o.height);
      p.y = lerp(top, h + p.hpx * 0.1, lerp(0.15, 1, depth) * rand(0.75, 1.05)) - p.hpx * 0.6;
      p.v = lerp(0.45, 1.5, depth) * rand(0.8, 1.2);
      p.a = lerp(0.45, 0.9, depth) * rand(0.6, 1);
      p.ph = rand(TAU); p.flip = Math.random() < 0.5;
      const dir = o.direction >= 0 ? 1 : -1;
      p.x = anywhere ? rand(-p.wpx, w) : (dir > 0 ? -p.wpx - rand(w * 0.3) : w + rand(w * 0.3));
      return p;
    }
    seed(force) {
      if (!this.w) return;
      const n = Math.round(this.o.puffs * (0.4 + this.o.density) * clamp(this.w / 1200, 0.5, 1.6));
      if (force || this.puffs.length !== n) this.puffs = Array.from({ length: n }, () => this.spawn({}, true));
      this.puffs.sort((p, q) => p.depth - q.depth);
    }
    draw(ctx, w, h, t, dt) {
      const o = this.o, B = o.brightness, I = o.intensity, col = o.color;
      if (!this.sprites) this.makeSprites();
      if (!this.puffs.length) this.seed(true);
      if (o.haze > 0) {                                // very faint floor haze
        const fh = h * o.height * 0.6;
        const g = ctx.createLinearGradient(0, h - fh, 0, h);
        g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${0.12 * o.haze * B})`);
        ctx.fillStyle = g; ctx.fillRect(0, h - fh, w, fh);
      }
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const dir = o.direction >= 0 ? 1 : -1;
      this.puffs.forEach(p => {
        p.x += dir * o.pxPerSec * p.v * dt;
        if ((dir > 0 && p.x > w) || (dir < 0 && p.x < -p.wpx)) this.spawn(p, false);
        const breathe = 0.8 + 0.2 * Math.sin(t * 0.25 + p.ph);
        const bob = Math.sin(t * 0.12 + p.ph) * p.hpx * 0.04;
        ctx.globalAlpha = clamp(p.a * breathe * lerp(0.25, 1, I) * lerp(0.4, 1.3, B), 0, 1);
        if (p.flip) {
          ctx.save(); ctx.translate(p.x + p.wpx, 0); ctx.scale(-1, 1);
          ctx.drawImage(this.sprites[p.sprite], 0, p.y + bob, p.wpx, p.hpx);
          ctx.restore();
        } else ctx.drawImage(this.sprites[p.sprite], p.x, p.y + bob, p.wpx, p.hpx);
      });
      ctx.restore();
    }
  }

  // ---------- registry ----------
  const effects = { dust: Dust, flicker: Flicker, filmstrip: FilmStrip, beam: Beam, fog: Fog };

  function apply(el, name, opts) {
    const Cls = effects[name];
    if (!Cls) throw new Error('FilmFX: unknown effect "' + name + '"');
    const fx = new Cls(el, opts || {});
    (el._filmfx = el._filmfx || {})[name] = fx;
    return fx;
  }

  function optsFromData(el) {
    const o = {};
    for (const [k, v] of Object.entries(el.dataset)) {
      if (k.startsWith('fx') && k.length > 2) o[k[2].toLowerCase() + k.slice(3)] = parseVal(v);
    }
    return o;
  }

  function init(root) {
    (root || document).querySelectorAll('[data-film-fx]').forEach(el => {
      if (el._filmfx) return;
      const shared = optsFromData(el);
      el.getAttribute('data-film-fx').split(/\s+/).filter(Boolean).forEach(name => {
        const own = {};                                // per-effect overrides: data-fx-dust-intensity
        for (const [k, v] of Object.entries(shared)) {
          if (k.toLowerCase().startsWith(name)) own[k[name.length].toLowerCase() + k.slice(name.length + 1)] = v;
        }
        apply(el, name, Object.assign({}, shared, own));
      });
    });
  }

  global.FilmFX = { apply, init, effects, Draw };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init());
  else init();
})(window);
