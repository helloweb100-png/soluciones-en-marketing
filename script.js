/* ==========================================================================
   Soluciones en Marketing · «Registro de color»
   Un solo bucle rAF global; cada módulo va en try/catch para que un fallo
   nunca deje la página vacía. Todo el contenido es visible por defecto.
   ========================================================================== */
(function () {
  'use strict';

  /* ---------- ÚNICA fuente del número de WhatsApp (formato 52 + 10 dígitos) ---------- */
  const WHATSAPP_NUMBER = "524771640971";

  const root = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const RM = mqReduce.matches;
  const mqDesk = window.matchMedia('(min-width: 1024px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const safe = (fn) => { try { fn(); } catch (e) { /* un módulo roto no rompe el resto */ } };
  let vw = window.innerWidth, vh = window.innerHeight;

  if (!window.anime) root.classList.add('no-anime');

  /* ---------- Bucle global ---------- */
  const ticks = [];
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(64, now - lastT); lastT = now;
    for (let i = 0; i < ticks.length; i++) { try { ticks[i](now, dt); } catch (e) { /* aislado */ } }
    requestAnimationFrame(loop);
  }

  const rectOf = (el) => el.getBoundingClientRect();
  /* progreso de una sección sticky: 0 al entrar pegada, 1 al soltarse */
  function sectionProgress(el) {
    const r = rectOf(el);
    return clamp(-r.top / Math.max(1, r.height - vh));
  }
  /* progreso al cruzar la ventana: 0 entra por abajo, 1 sale por arriba */
  function viewProgress(el) {
    const r = rectOf(el);
    return clamp((vh - r.top) / (vh + r.height));
  }
  const inView = (el, m = 0) => { const r = rectOf(el); return r.bottom > -m && r.top < vh + m; };

  /* ==========================================================================
     WhatsApp (enlaces, botón flotante, mensaje del formulario)
     ========================================================================== */
  const waUrl = (text) => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);
  const hasWA = /^\d{10,15}$/.test(WHATSAPP_NUMBER);

  safe(function initWA() {
    if (!hasWA) {
      root.classList.add('wa-off');
      const f = $('#wa-float'); if (f) f.hidden = true;
      const s = $('#f-send'); if (s) s.hidden = true;
      const n = $('#f-nowa'); if (n) n.hidden = false;
      return;
    }
    $$('[data-wa]').forEach((a) => {
      a.href = waUrl(a.getAttribute('data-wa'));
      a.target = '_blank'; a.rel = 'noopener';
    });
    const fl = $('#wa-float');
    if (fl) { fl.href = waUrl('Hola, quiero cotizar un proyecto.'); }
    const bub = $('#wa-bubble');
    if (bub) {
      setTimeout(() => { bub.classList.add('show'); setTimeout(() => bub.classList.remove('show'), 5200); }, 6000);
    }
  });

  /* ==========================================================================
     Cargador
     ========================================================================== */
  safe(function initLoader() {
    const loader = $('#loader');
    const num = $('#l-num');
    const start = performance.now();
    const total = RM ? 350 : 1150;
    let done = false;
    function ready() {
      if (done) return; done = true;
      if (loader) {
        loader.classList.add('out');
        setTimeout(() => { loader.classList.add('gone'); }, RM ? 450 : 1000);
      }
      root.classList.remove('is-loading');
      setTimeout(() => root.classList.add('is-ready'), RM ? 0 : 280);
      safe(heroEntrance);
    }
    function count(now) {
      const p = clamp((now - start) / total);
      if (num) num.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
    setTimeout(ready, total + 60);
    setTimeout(ready, 2000); // salida forzada
  });

  function heroEntrance() {
    const chips = $$('.chip');
    if (window.anime && chips.length) {
      window.anime({ targets: chips, opacity: [0, 1], translateY: [24, 0], scale: [.85, 1], delay: window.anime.stagger(140, { start: 700 }), duration: 900, easing: 'easeOutExpo' });
    }
    setTimeout(() => chips.forEach((c) => { c.style.opacity = 1; }), 4200);
  }

  /* ==========================================================================
     Revelado con IntersectionObserver + respaldo por geometría
     ========================================================================== */
  safe(function initSplit() {
    $$('[data-split]').forEach((el) => {
      const text = el.textContent.trim();
      el.setAttribute('aria-label', text);
      el.textContent = '';
      let i = 0;
      text.split(/\s+/).forEach((word, wi, arr) => {
        const w = document.createElement('span'); w.className = 'wd'; w.setAttribute('aria-hidden', 'true');
        Array.from(word).forEach((ch) => {
          const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = ch; w.appendChild(s);
        });
        el.appendChild(w);
        if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
      });
    });
  });

  const reveals = $$('.reveal');
  function reveal(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in');
    if (el.classList.contains('tilt-card')) setTimeout(() => el.classList.add('tilted'), 1300);
    if (el.id === 'big8' || el.querySelector('#big8')) safe(countBig);
    if (el.querySelector('#route')) safe(drawRoute);
  }
  safe(function initReveal() {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
      reveals.forEach((el) => io.observe(el));
    }
  });
  function geometryReveal() {
    for (let i = 0; i < reveals.length; i++) {
      const el = reveals[i];
      if (el.classList.contains('is-in')) continue;
      const r = rectOf(el);
      if (r.top < vh * 0.95 && r.bottom > 0) reveal(el);
    }
  }
  let geoQueued = false;
  function queueGeo() {
    if (geoQueued) return; geoQueued = true;
    requestAnimationFrame(() => { geoQueued = false; geometryReveal(); });
  }
  window.addEventListener('scroll', queueGeo, { passive: true });
  window.addEventListener('resize', queueGeo);
  setTimeout(geometryReveal, 2000);
  setTimeout(geometryReveal, 4000);
  window.addEventListener('load', () => setTimeout(geometryReveal, 400));

  /* contador del bento (8 líneas de producto) */
  let bigDone = false;
  function countBig() {
    if (bigDone) return; bigDone = true;
    const el = $('#big8'); if (!el) return;
    const to = +el.dataset.to || 8;
    if (RM) { el.textContent = to; return; }
    const t0 = performance.now();
    (function step(now) {
      const p = clamp((now - t0) / 1400);
      el.textContent = Math.max(1, Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(step); else el.textContent = to;
    })(t0);
  }
  /* ruta decorativa de Ubicación (anime.js) */
  let routeDone = false;
  function drawRoute() {
    if (routeDone) return; routeDone = true;
    if (window.anime && !RM) {
      window.anime({ targets: '#route-p', strokeDashoffset: [window.anime.setDashoffset, 0], duration: 2200, easing: 'easeInOutSine' });
    }
  }

  /* ==========================================================================
     Header, progreso de lectura, menú
     ========================================================================== */
  const header = $('#header');
  const progressBar = $('#progress');
  let lastY = window.scrollY, headerHide = false;
  ticks.push(function headerTick() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - vh;
    if (progressBar) progressBar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max) : 0) + ')';
    const menuOpen = $('#menu') && $('#menu').classList.contains('open');
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (header && !menuOpen) {
      if (goingDown && y > 120 && !headerHide) { header.classList.add('hide'); headerHide = true; }
      else if ((goingUp || y < 120) && headerHide) { header.classList.remove('hide'); headerHide = false; }
    }
    if (goingDown || goingUp) lastY = y;
  });

  safe(function initMenu() {
    const burger = $('#burger'), menu = $('#menu');
    if (!burger || !menu) return;
    const set = (open) => {
      menu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      root.classList.toggle('is-loading', open);
      if (open && header) { header.classList.remove('hide'); headerHide = false; }
    };
    burger.addEventListener('click', () => set(!menu.classList.contains('open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); burger.focus(); } });
    mqDesk.addEventListener && mqDesk.addEventListener('change', (e) => { if (e.matches) set(false); });
  });

  /* ==========================================================================
     Cintas moiré (canvas) — hero y CTA final
     ========================================================================== */
  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mix(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }

  function Ribbons(canvas, opts) {
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return null;
    const V = hexToRgb('#8E5CC4'), C = hexToRgb('#53C7E6'), Y = hexToRgb('#F7D84B');
    const pairs = [[V, C], [C, Y], [Y, V]];
    const cys = [0.3, 0.56, 0.8];
    const speeds = [0.35, 0.28, 0.42];
    const alphaMin = opts.alphaMin, alphaMax = opts.alphaMax;
    let W = 0, H = 0, dpr = 1, lines = 0, step = 14, visible = true, phase = 0, phaseT = 0, slow = 0, half = false, t = 0;
    const ptr = { x: 0.5, y: 0.5 };
    let colors = [];

    function build() {
      lines = (mqDesk.matches ? 56 : 40) / (half ? 2 : 1);
      lines = Math.max(14, Math.round(lines));
      colors = pairs.map((p) => { const arr = []; for (let i = 0; i < lines; i++) { const u = i / (lines - 1); const c = mix(p[0], p[1], u); const a = lerp(alphaMin, alphaMax, Math.sin(u * Math.PI)); arr.push('rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a.toFixed(3) + ')'); } return arr; });
    }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      step = mqDesk.matches ? 14 : 20;
      build(); draw(t);
    }
    function draw(tt) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = opts.mode === 'lighter' ? 'lighter' : 'source-over';
      ctx.lineWidth = 1;
      const A = H * 0.14;
      for (let k = 0; k < 3; k++) {
        const v = speeds[k], cy = cys[k] * H;
        for (let i = 0; i < lines; i++) {
          const u = i / (lines - 1);
          const env = 0.35 + 0.65 * Math.sin(u * Math.PI);
          ctx.strokeStyle = colors[k][i];
          ctx.beginPath();
          for (let x = 0; x <= W + step; x += step) {
            const y = cy + Math.sin(x * 0.004 + (tt + phase) * v + u * 1.7 + k) * A * env + Math.sin(x * 0.011 - (tt + phase) * v * 1.6 + u * 3.1) * A * 0.22;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
    }
    function onMove(e) { ptr.x = e.clientX / vw; ptr.y = e.clientY / vh; }
    if (finePointer) window.addEventListener('pointermove', onMove, { passive: true });
    new ResizeObserver(() => safe(resize)).observe(canvas);
    if ('IntersectionObserver' in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }, { threshold: 0 }).observe(canvas);
    resize();
    if (RM) return { draw };
    let lastFrame = 0, slowCount = 0;
    return function tick(now, dt) {
      if (!visible || document.hidden) return;
      t = now / 1000;
      /* el puntero (o el scroll en móvil) desplaza la fase */
      const target = finePointer ? (ptr.x - 0.5) * 2.2 + (ptr.y - 0.5) * 0.8 : window.scrollY * 0.0022;
      phaseT = target; phase = lerp(phase, phaseT, 0.05);
      /* rendimiento adaptativo */
      if (dt > 24) { slowCount++; } else if (slowCount > 0) { slowCount--; }
      if (slowCount > 30 && !half) { half = true; build(); }
      draw(t);
    };
  }
  safe(function initRibbons() {
    const c1 = $('#ribbons');
    if (c1) { const t1 = Ribbons(c1, { mode: 'normal', alphaMin: 0.18, alphaMax: 0.34 }); if (typeof t1 === 'function') ticks.push(t1); }
    const c2 = $('#ribbons2');
    if (c2) { const t2 = Ribbons(c2, { mode: 'lighter', alphaMin: 0.22, alphaMax: 0.5 }); if (typeof t2 === 'function') ticks.push(t2); }
  });

  /* ==========================================================================
     Hero: escena 3D que sigue al puntero
     ========================================================================== */
  safe(function initStage() {
    const tilt = $('#tilt'); if (!tilt || RM) return;
    let tx = 0, ty = 0, cx = 0, cy = 0;
    if (finePointer) window.addEventListener('pointermove', (e) => { ty = (e.clientX / vw - 0.5) * 16; tx = -(e.clientY / vh - 0.5) * 12; }, { passive: true });
    ticks.push(function () {
      const hero = $('#inicio'); if (!hero || rectOf(hero).bottom < 0) return;
      const sy = window.scrollY;
      const mob = !finePointer ? clamp((sy / vh), 0, 1) * 10 : 0;
      cx = lerp(cx, tx + mob, 0.08); cy = lerp(cy, ty, 0.08);
      tilt.style.transform = 'rotateX(' + cx.toFixed(2) + 'deg) rotateY(' + cy.toFixed(2) + 'deg)';
    });
  });

  /* ==========================================================================
     Bandas: skew por velocidad de scroll
     ========================================================================== */
  safe(function initBands() {
    const ins = $$('.band-in'); if (!ins.length || RM) return;
    let skew = 0, prev = window.scrollY;
    ticks.push(function () {
      const y = window.scrollY, vel = y - prev; prev = y;
      skew = lerp(skew, clamp(vel * 0.35, -8, 8), 0.12);
      if (Math.abs(skew) < 0.01) skew = 0;
      const sec = $('#servicios-banda');
      if (sec && !inView(sec, 200)) return;
      ins.forEach((el) => { el.style.transform = 'skewX(' + skew.toFixed(2) + 'deg)'; });
    });
  });

  /* ==========================================================================
     Manifiesto: palabras que se encienden y píldoras que se abren
     ========================================================================== */
  safe(function initManifest() {
    const sec = $('#manifiesto'), txt = $('#manifest-text'); if (!sec || !txt) return;
    /* envolver cada palabra en span */
    const items = [];
    Array.from(txt.childNodes).forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((tk) => {
          if (!tk) return;
          if (/^\s+$/.test(tk)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = tk; frag.appendChild(s); items.push(s);
        });
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.hasAttribute('data-pill')) {
        items.push(node);
        const im = $('img', node); if (im) im.loading = 'eager';
      }
    });
    const cta = $('#manifest-cta');
    if (RM) { items.forEach((s) => s.classList.add('on')); if (cta) cta.classList.add('show'); return; }
    const n = items.length;
    let lastActive = -1;
    ticks.push(function () {
      if (!inView(sec, 100)) return;
      const p = sectionProgress(sec);
      const q = clamp(p / 0.82);
      const active = Math.floor(q * n + 0.0001);
      if (active !== lastActive) {
        items.forEach((el, i) => el.classList.toggle('on', i < active || (q >= 1)));
        lastActive = active;
      }
      if (cta) cta.classList.toggle('show', p > 0.9 || rectOf(sec).bottom < vh * 0.9);
    });
  });

  /* ==========================================================================
     Catálogo: scroll horizontal anclado (desktop) / snap nativo (móvil)
     ========================================================================== */
  safe(function initCatalog() {
    const sec = $('#catalogo'), track = $('#cat-track'); if (!sec || !track) return;
    const cards = $$('.card', track);
    const nEl = $('#cat-n'), fill = $('#cat-fill');
    let pinned = false, maxX = 0;

    function layout() {
      const should = mqDesk.matches && !RM;
      if (should) {
        sec.classList.add('pinned'); pinned = true;
        track.style.transform = '';
        track.scrollLeft = 0;
        maxX = Math.max(0, track.scrollWidth - vw);
        sec.style.height = (maxX + vh) + 'px';
      } else {
        sec.classList.remove('pinned'); pinned = false;
        sec.style.height = ''; track.style.transform = '';
      }
    }
    layout();
    window.addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; layout(); });
    window.addEventListener('load', layout);
    setTimeout(layout, 1500); // imágenes lazy cambian anchos

    let activeIdx = -1;
    ticks.push(function () {
      if (!inView(sec, 300)) return;
      let center = vw / 2, prog = 0;
      if (pinned) {
        prog = sectionProgress(sec);
        track.style.transform = 'translate3d(' + (-prog * maxX).toFixed(1) + 'px,0,0)';
      } else {
        const tr = rectOf(track); center = tr.left + tr.width / 2;
        const mx = track.scrollWidth - track.clientWidth;
        prog = mx > 0 ? clamp(track.scrollLeft / mx) : 0;
      }
      let best = 0, bd = 1e9;
      cards.forEach((c, i) => {
        const r = rectOf(c); const cc = r.left + r.width / 2; const d = Math.abs(cc - center);
        if (d < bd) { bd = d; best = i; }
        const off = clamp((cc - vw / 2) / vw, -1, 1);
        c.style.setProperty('--ix', (-off * 34).toFixed(1) + 'px');
      });
      if (pinned) { /* con el pin, el índice sigue el progreso para que la última tarjeta se active */
        best = Math.min(cards.length - 1, Math.round(prog * (cards.length - 1) * 1.0 + (bd > 0 ? 0 : 0)));
        if (prog < 0.04) best = 0;
      }
      if (best !== activeIdx) {
        cards.forEach((c, i) => c.classList.toggle('is-active', i === best));
        if (nEl) nEl.textContent = String(best + 1).padStart(2, '0');
        activeIdx = best;
      }
      if (fill) fill.style.transform = 'scaleX(' + clamp((best + 1) / cards.length * 0.6 + prog * 0.4, .125, 1).toFixed(3) + ')';
    });
  });

  /* ==========================================================================
     Proceso: pliego que se imprime por capas
     ========================================================================== */
  safe(function initProcess() {
    const body = $('#proc-body'), plate = $('#plate'), steps = $$('#steps .step'), stepsEl = $('#steps');
    if (!body || !plate) return;
    if (RM) { steps.forEach((s) => s.classList.add('on')); return; }
    const layers = [$('.pl-c', plate), $('.pl-v', plate), $('.pl-y', plate)];
    const logo = $('.pl-logo', plate);
    let lastStep = -1;
    ticks.push(function () {
      if (!inView(body, 200)) return;
      const r = rectOf(body);
      /* progreso: de que el cuerpo llega a la mitad de la pantalla hasta que su final llega a ella */
      const p = clamp((vh * 0.55 - r.top) / Math.max(1, r.height - vh * 0.1));
      layers.forEach((l, k) => {
        const m = clamp((p - k * 0.25) / 0.25) * 152 - 14;
        l.style.setProperty('--m', m.toFixed(1));
      });
      const lp = clamp((p - 0.75) / 0.2);
      if (logo) { logo.style.setProperty('--lo', lp.toFixed(3)); logo.style.setProperty('--ls', (0.92 + 0.08 * lp).toFixed(3)); logo.style.setProperty('--glow', (24 * Math.sin(lp * Math.PI)).toFixed(1) + 'px'); }
      if (stepsEl) stepsEl.style.setProperty('--fill', (p * 100).toFixed(1) + '%');
      const idx = Math.min(3, Math.floor(p * 4));
      if (idx !== lastStep) { steps.forEach((s, i) => s.classList.toggle('on', i <= idx && (i === idx))); lastStep = idx; }
    });
  });

  /* ==========================================================================
     Reconocimientos: ventana que se abre, 3D con puntero, hotspots, polvo dorado
     ========================================================================== */
  safe(function initReco() {
    const sec = $('#reconocimientos'), sticky = $('#reco-sticky'), clip = $('#reco-clip'), photo = $('#reco-photo');
    if (!sec || !clip) return;
    if (RM) { sec.classList.add('show-text', 'hs-on'); clip.style.clipPath = 'none'; return; }
    let mx = 0, my = 0, tmx = 0, tmy = 0;
    if (finePointer) sec.addEventListener('pointermove', (e) => {
      const r = rectOf(sec);
      tmx = (e.clientX - r.left) / r.width - 0.5; tmy = (e.clientY - r.top) / r.height - 0.5;
      sticky.style.setProperty('--mx', ((tmx + 0.5) * 100).toFixed(1) + '%');
      sticky.style.setProperty('--my', ((tmy + 0.5) * 100).toFixed(1) + '%');
    }, { passive: true });
    /* polvo dorado */
    const cv = $('#dust'); let dctx = cv && cv.getContext('2d'); let parts = []; let dW = 0, dH = 0;
    function dustResize() {
      if (!cv) return; const r = cv.getBoundingClientRect(); const d = Math.min(devicePixelRatio || 1, 2);
      dW = r.width; dH = r.height; cv.width = dW * d; cv.height = dH * d; dctx.setTransform(d, 0, 0, d, 0, 0);
      parts = []; for (let i = 0; i < 40; i++) parts.push({ x: Math.random() * dW, y: Math.random() * dH, r: 0.6 + Math.random() * 1.8, v: 6 + Math.random() * 16, ph: Math.random() * 6.28, fr: 0.8 + Math.random() * 1.6 });
    }
    if (cv && dctx) { dustResize(); new ResizeObserver(() => safe(dustResize)).observe(cv); }
    let wasOpen = false;
    ticks.push(function (now, dt) {
      const r = rectOf(sec);
      if (r.bottom < -50 || r.top > vh + 50) return;
      let p;
      if (mqDesk.matches) p = sectionProgress(sec);
      else p = clamp((vh * 1.0 - r.top) / (vh * 1.15));
      const k = clamp(p / 0.35);
      const e = 1 - Math.pow(1 - k, 3);
      const insY = 24 * (1 - e), insX = 28 * (1 - e), rad = 36 * (1 - e);
      clip.style.clipPath = e >= 1 ? 'none' : 'inset(' + insY.toFixed(2) + '% ' + insX.toFixed(2) + '% round ' + rad.toFixed(1) + 'px)';
      sec.classList.toggle('show-text', p > 0.35);
      sec.classList.toggle('hs-on', p > 0.65);
      mx = lerp(mx, tmx, 0.08); my = lerp(my, tmy, 0.08);
      if (photo) {
        const s = 0.78 + 0.26 * e;
        const ry = -14 * (1 - e) + mx * 16, rx = -my * 12;
        photo.style.transform = 'perspective(1200px) scale(' + s.toFixed(3) + ') rotateY(' + ry.toFixed(2) + 'deg) rotateX(' + rx.toFixed(2) + 'deg)';
      }
      if (dctx) {
        dctx.clearRect(0, 0, dW, dH); dctx.globalCompositeOperation = 'lighter';
        const t = now / 1000;
        for (const q of parts) {
          q.y -= q.v * dt / 1000; if (q.y < -4) { q.y = dH + 4; q.x = Math.random() * dW; }
          const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * q.fr + q.ph));
          dctx.fillStyle = 'rgba(231,182,74,' + a.toFixed(2) + ')';
          dctx.beginPath(); dctx.arc(q.x, q.y, q.r, 0, 6.283); dctx.fill();
        }
      }
    });
  });

  /* ==========================================================================
     Clientes: duplicar pistas para el marquee infinito
     ========================================================================== */
  safe(function initLogoRows() {
    $$('.logo-track').forEach((tr) => {
      const kids = Array.from(tr.children);
      kids.forEach((k) => { const c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); const im = $('img', c); if (im) im.alt = ''; tr.appendChild(c); });
    });
  });

  /* ==========================================================================
     Bento: tilt y brillo con el puntero
     ========================================================================== */
  safe(function initBento() {
    if (!finePointer || RM) return;
    $$('.tilt-card').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = rectOf(c); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', ((x - 0.5) * 8).toFixed(2) + 'deg');
        c.style.setProperty('--rx', (-(y - 0.5) * 8).toFixed(2) + 'deg');
        c.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
    });
  });

  /* ==========================================================================
     Cotizador (ticket + envío a WhatsApp)
     ========================================================================== */
  safe(function initForm() {
    const form = $('#quote-form'); if (!form) return;
    const nameIn = $('#f-nombre'), bizIn = $('#f-negocio'), detIn = $('#f-det');
    const linesEl = $('#t-lines'), tName = $('#t-name'), tDate = $('#t-date'), err = $('#f-err');
    if (tDate) tDate.textContent = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
    const chks = $$('input[name="svc"]', form);
    const typing = new Map();
    const check = '<span class="ck"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

    function addLine(val) {
      const empty = $('.empty', linesEl); if (empty) empty.remove();
      const li = document.createElement('li'); li.dataset.v = val;
      li.innerHTML = check + '<span class="tx"></span>';
      linesEl.appendChild(li);
      const tx = $('.tx', li); let i = 0;
      if (RM) { tx.textContent = val; return; }
      const id = setInterval(() => { i++; tx.textContent = val.slice(0, i); if (i >= val.length) { clearInterval(id); } }, 28);
      typing.set(val, id);
    }
    function removeLine(val) {
      if (typing.has(val)) { clearInterval(typing.get(val)); typing.delete(val); }
      $$('li', linesEl).forEach((li) => { if (li.dataset.v === val) li.remove(); });
      if (!$('li', linesEl)) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = 'Elige un producto para verlo aquí.'; linesEl.appendChild(li); }
    }
    chks.forEach((c) => c.addEventListener('change', () => (c.checked ? addLine(c.value) : removeLine(c.value))));
    nameIn.addEventListener('input', () => { tName.textContent = nameIn.value.trim() || '—'; nameIn.parentElement.classList.remove('bad'); err.textContent = ''; });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!hasWA) { err.textContent = 'Por ahora escríbenos al correo indicado.'; return; }
      const nombre = nameIn.value.trim();
      if (!nombre) {
        nameIn.parentElement.classList.add('bad');
        err.textContent = 'Escribe tu nombre para poder atenderte.'; nameIn.focus(); return;
      }
      const negocio = bizIn.value.trim();
      const lista = chks.filter((c) => c.checked).map((c) => c.value);
      const det = detIn.value.trim();
      let msg = 'Hola, soy ' + nombre + (negocio ? ' de ' + negocio : '') + '.';
      msg += lista.length ? ' Quiero cotizar: ' + lista.join(', ') + '.' : ' Quiero cotizar un proyecto.';
      if (det) msg += ' ' + det + (/[.!?]$/.test(det) ? '' : '.');
      msg += ' Lo vi en su página web.';
      err.textContent = '';
      window.open(waUrl(msg), '_blank', 'noopener');
    });
  });

  /* ==========================================================================
     FAQ: acordeón animado
     ========================================================================== */
  safe(function initFaq() {
    $$('.acc details').forEach((d, i) => {
      d.setAttribute('open', '');
      if (i !== 0) d.classList.add('closed');
      const sum = $('summary', d);
      sum.setAttribute('aria-expanded', i === 0 ? 'true' : 'false');
      sum.addEventListener('click', (e) => {
        e.preventDefault();
        const closing = !d.classList.contains('closed');
        d.classList.toggle('closed', closing);
        sum.setAttribute('aria-expanded', closing ? 'false' : 'true');
      });
    });
  });

  /* ==========================================================================
     Botones magnéticos y cursor «Ver»
     ========================================================================== */
  safe(function initMag() {
    if (!finePointer || RM) return;
    $$('.mag').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = rectOf(b); const x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate(' + (x * 24).toFixed(1) + 'px,' + (y * 24).toFixed(1) + 'px)';
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  });
  safe(function initCursor() {
    const cur = $('#cursor'); if (!cur || !finePointer) return;
    let x = 0, y = 0, cx = 0, cy = 0;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; cur.classList.add('vis');
      cur.classList.toggle('big', !!e.target.closest && !!e.target.closest('.card') && !e.target.closest('a'));
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('vis'));
    ticks.push(function () { cx = lerp(cx, x, 0.22); cy = lerp(cy, y, 0.22); cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; });
  });

  /* ==========================================================================
     Pie: rótulo gigante con degradado ligado al scroll
     ========================================================================== */
  safe(function initMega() {
    const mega = $('#mega'), foot = $('.footer'); if (!mega || !foot || RM) return;
    ticks.push(function () {
      if (!inView(foot, 100)) return;
      mega.style.backgroundPosition = (viewProgress(foot) * 100).toFixed(1) + '% 50%';
    });
  });

  /* ---------- Resize global y arranque ---------- */
  window.addEventListener('resize', () => { vw = innerWidth; vh = innerHeight; });
  requestAnimationFrame((t) => { lastT = t; requestAnimationFrame(loop); });
})();
