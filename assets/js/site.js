/* juliaavery.com — site script. No dependencies. Content comes from /data/site.json. */
(function () {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (reduce.matches) document.documentElement.classList.add('motion-off');

  /* ---------- tiny DOM builder ---------- */
  function el(tag, attrs, ...kids) {
    const n = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids) if (k != null) n.append(k.nodeType ? k : document.createTextNode(k));
    return n;
  }
  const img2x = new Set(['p01', 'bw01', 'bw02', 'bw03', 'bw04', 'bw06', 'bw07', 'bw08', 'bw09', 'bw10', 'bw11', 'bw12',
    'nye01', 'nye02', 'pb01', 'pb02', 'pb03', 'luna01', 'luna02', 'luna03', 'fck01', 'fck02', 'iikm01', 'iikm02', 'iikm03']);
  function stillUrl(id, w = 640) { return `assets/img/stills/${id}-${w}.webp`; }
  function stillSrcset(id) { return img2x.has(id) ? `${stillUrl(id, 640)} 640w, ${stillUrl(id, 1280)} 1280w` : `${stillUrl(id, 640)} 640w`; }
  function stillImg(id, alt, cls, loading = 'lazy') {
    return el('img', { src: stillUrl(id), srcset: stillSrcset(id), sizes: '(max-width: 720px) 90vw, (max-width: 1100px) 45vw, 32vw', alt: alt || '', class: cls, loading, decoding: 'async' });
  }
  function blueHead(before, blue) { return [before || '', blue ? el('span', { class: 'blue', text: blue }) : '']; }
  function setHead(sel, before, blue) { const h = $(sel); if (!h) return; h.textContent = ''; blueHead(before, blue).forEach(n => h.append(n)); }
  function kebab(s) { return s.replace(/[A-Z]/g, c => '-' + c.toLowerCase()); }
  function fmtNum(v) { return typeof v === 'number' ? String(+v.toFixed(3)) : v; }

  /* ---------- icons ---------- */
  const ICONS = {
    youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.5 12 4.5 12 4.5s-7 0-8.9.6A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.6 8.9.6 8.9.6s7 0 8.9-.6a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.75 15.02V8.98L15.5 12l-5.75 3.02Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.9.3 2.4.5.6.2 1 .5 1.5 1 .4.4.7.9 1 1.5.2.5.4 1.2.5 2.4.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.3 1.9-.5 2.4-.2.6-.5 1-1 1.5-.4.4-.9.7-1.5 1-.5.2-1.2.4-2.4.5-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.9-.3-2.4-.5a4 4 0 0 1-1.5-1 4 4 0 0 1-1-1.5c-.2-.5-.4-1.2-.5-2.4C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.3-1.9.5-2.4.2-.6.5-1 1-1.5.4-.4.9-.7 1.5-1 .5-.2 1.2-.4 2.4-.5C8.4 2.2 8.8 2.2 12 2.2Zm0 1.8c-3.1 0-3.5 0-4.7.1-1.1.1-1.7.2-2.1.4-.5.2-.9.4-1.2.8-.4.4-.6.7-.8 1.2-.2.4-.4 1-.4 2.1-.1 1.2-.1 1.6-.1 4.7s0 3.5.1 4.7c.1 1.1.2 1.7.4 2.1.2.5.4.9.8 1.2.4.4.7.6 1.2.8.4.2 1 .4 2.1.4 1.2.1 1.6.1 4.7.1s3.5 0 4.7-.1c1.1-.1 1.7-.2 2.1-.4.5-.2.9-.4 1.2-.8.4-.4.6-.7.8-1.2.2-.4.4-1 .4-2.1.1-1.2.1-1.6.1-4.7s0-3.5-.1-4.7c-.1-1.1-.2-1.7-.4-2.1a3 3 0 0 0-.8-1.2 3 3 0 0 0-1.2-.8c-.4-.2-1-.4-2.1-.4-1.2-.1-1.6-.1-4.7-.1Zm0 3.1a4.9 4.9 0 1 1 0 9.8 4.9 4.9 0 0 1 0-9.8Zm0 8.1a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm6.2-8.3a1.1 1.1 0 1 1-2.3 0 1.1 1.1 0 0 1 2.3 0Z"/></svg>',
    vimeo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 7.4c-.1 2.1-1.6 5-4.4 8.7-2.9 3.8-5.4 5.8-7.4 5.8-1.3 0-2.3-1.2-3.2-3.5l-1.7-6.4c-.6-2.3-1.3-3.5-2-3.5-.2 0-.7.3-1.6.9L.5 7.9c1.3-1.1 2.5-2.3 3.8-3.4C5.9 3.2 6.9 2.5 7.6 2.4c1.7-.2 2.7 1 3.1 3.5.4 2.7.6 4.4.8 5 .4 2 .9 3 1.4 3 .4 0 1-.6 1.8-1.9.8-1.3 1.2-2.2 1.3-2.9.1-1.1-.3-1.6-1.3-1.6-.5 0-1 .1-1.5.3 1-3.2 2.8-4.8 5.6-4.7 2 .1 3 1.4 2.9 3.8l.3.5Z"/></svg>',
    imdb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20v12H2V6Zm3.6 9.4V8.6h1.8v6.8H5.6Zm3.2 0V8.6h2.9l.7 4.2.7-4.2h2.9v6.8h-1.8V10l-.9 5.4h-1.8L11 10v5.4h-1.9l-.3-.3Zm7.5 0V8.6h3.2c1.6 0 2.4 1 2.4 3.4 0 2.4-.8 3.4-2.4 3.4h-3.2Zm1.9-1.3h1.1c.5 0 .7-.4.7-2.1 0-1.7-.2-2.1-.7-2.1h-1.1v4.2Z"/></svg>'
  };

  /* ---------- data ---------- */
  let D = null;
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), D);

  fetch('data/site.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => { D = data; boot(); })
    .catch(err => { console.error('Could not load data/site.json', err); boot(); });

  function boot() {
    if (D) {
      bindings(); renderNav(); renderHero(); renderAbout(); renderFilms(); renderCrew(); renderGallery();
      renderClips(); renderScripts(); renderAwards(); renderSocials();
    }
    interactions(); applyFX();
  }

  /* ---------- bindings ---------- */
  function bindings() {
    $$('[data-bind]').forEach(n => { const v = get(n.dataset.bind); if (v != null) n.textContent = v; });
    $$('[data-bind-href]').forEach(n => { const v = get(n.dataset.bindHref); if (v) n.href = v; });
    $$('[data-bind-href]').forEach(n => { if (get(n.dataset.bindHref + '.label')) n.setAttribute('aria-label', get(n.dataset.bindHref + '.label') + ' (opens in a new tab)'); });
  }

  /* ---------- nav ---------- */
  function renderNav() {
    const tabs = $('#tabs'), mt = $('#mobileTabs');
    D.nav.forEach(item => {
      if (item.id === 'awards' && !D.awards.enabled) return;
      if (item.id === 'writing' && !D.writing_heading.enabled) return;
      const a = el('a', { href: '#' + item.id, text: item.label, 'data-sec': item.id });
      tabs.append(a);
      mt.append(el('a', { href: '#' + item.id, text: item.label, 'data-sec': item.id }));
    });
    const sections = $$('[data-sec]').map(a => document.getElementById(a.dataset.sec)).filter(Boolean);
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        $$('.tabs a, #mobileTabs a').forEach(a => a.classList.toggle('active', a.dataset.sec === e.target.id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => io.observe(s));
  }

  function interactions() {
    /* mobile menu */
    const btn = $('#menuBtn'), menu = $('#mobileMenu');
    const setMenu = (open) => {
      btn.setAttribute('aria-expanded', open);
      menu.hidden = !open;
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) setTimeout(() => menu.querySelector('a') && menu.querySelector('a').focus(), 60);
    };
    btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });

    /* reveal on scroll */
    if (!reduce.matches && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      $$('.rv').forEach(n => {
        const sibs = Array.from(n.parentElement.children).filter(c => c.classList.contains('rv'));
        n.style.transitionDelay = Math.min(420, sibs.indexOf(n) * 80) + 'ms';
        io.observe(n);
      });
    } else $$('.rv').forEach(n => n.classList.add('in'));

    /* cursor glow */
    const glow = $('#cursorGlow');
    if (finePointer.matches && !reduce.matches) {
      let gx = 0, gy = 0, raf = 0;
      addEventListener('pointermove', e => {
        gx = e.clientX; gy = e.clientY;
        if (!raf) raf = requestAnimationFrame(() => { glow.style.transform = `translate3d(${gx}px, ${gy}px, 0)`; glow.classList.add('on'); raf = 0; });
      }, { passive: true });
      document.addEventListener('mouseleave', () => glow.classList.remove('on'));
    }

    /* parallax */
    const heroBg = $('.hero-bg'), heroInner = $('.hero-inner'), hero = $('.hero');
    const aboutFig = $('.about-img'), aboutWrap = $('.about-img-wrap');
    let ticking = false;
    const onScroll = () => {
      if (ticking || reduce.matches) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY, vh = innerHeight;
        if (y < vh * 1.3) {
          heroBg.style.transform = `translate3d(0, ${y * .28}px, 0)`;
          heroInner.style.transform = `translate3d(0, ${y * .16}px, 0)`;
          heroInner.style.opacity = Math.max(0, 1 - y / (vh * .75));
        }
        if (aboutFig && aboutWrap) {
          const r = aboutWrap.getBoundingClientRect();
          if (r.bottom > 0 && r.top < vh) {
            const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
            aboutFig.style.setProperty('--py', (-p * 34).toFixed(1) + 'px');
          }
        }
        ticking = false;
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* card tilt */
    if (finePointer.matches && !reduce.matches) {
      document.addEventListener('pointermove', e => {
        const card = e.target.closest && e.target.closest('.film-card, .script-card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        const rx = (.5 - (e.clientY - r.top) / r.height) * 5;
        const ry = ((e.clientX - r.left) / r.width - .5) * 7;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-3px)`;
      });
      document.addEventListener('pointerout', e => {
        const card = e.target.closest && e.target.closest('.film-card, .script-card');
        if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
      });
    }

    /* dialogs: close buttons + backdrop click */
    $$('dialog').forEach(d => {
      d.tabIndex = -1;
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
      d.addEventListener('close', () => { const f = $('iframe', d); if (f) f.remove(); });
    });
  }

  /* ---------- hero ---------- */
  function renderHero() {
    const h = D.hero, t = $('#heroTitle');
    const w = h.title_word, bi = h.title_blue_index;
    const di = h.title_drip_index;
    const seg = (text, start) => {
      if (bi >= start && bi < start + text.length) {
        const k = bi - start;
        return [text.slice(0, k), el('span', { class: 'blue', text: text[k] }), text.slice(k + 1)];
      }
      return [text];
    };
    t.className = h.show_title ? 'hero-title' : 'sr-only';
    t.textContent = '';
    if (!h.show_title) t.textContent = D.site.name;
    else {
      t.append(document.createTextNode(h.title_before));
      if (di != null && di >= 0 && di < w.length) {
        t.append(el('span', {}, ...seg(w.slice(0, di), 0), el('span', { class: 'drip-host' }, w[di], el('span', { class: 'drip', 'aria-hidden': 'true' })), ...seg(w.slice(di + 1), di + 1)));
        t.append(document.createTextNode(h.title_after));
      } else {
        t.append(el('span', {}, ...seg(w, 0)));
        t.append(el('span', { class: 'drip-host' }, h.title_after, el('span', { class: 'drip', 'aria-hidden': 'true' })));
      }
    }
    const p = $('.hero-ctas .btn'); p.textContent = h.primary_cta.label; p.href = h.primary_cta.href;
    const s = $('.hero-ctas .link-red'); s.textContent = h.secondary_cta.label; s.href = h.secondary_cta.href;
  }

  /* ---------- about ---------- */
  function renderAbout() {
    const a = D.about;
    setHead('#aboutHeading', a.heading_before, a.heading_blue);
    const bio = $('#aboutBio'); bio.textContent = '';
    a.bio.forEach(p => bio.append(el('p', { text: p })));
    const facts = $('#aboutFacts'); facts.textContent = '';
    a.facts.forEach(f => facts.append(el('li', {}, el('span', { class: 'k', text: f.k }), el('span', { class: 'v', text: f.v }))));
    const img = $('#aboutImg');
    img.src = stillUrl(a.image.id); img.srcset = stillSrcset(a.image.id); img.sizes = '(max-width: 1100px) 92vw, 44vw';
    img.alt = a.image.alt; img.style.setProperty('--obj', a.image.position);
    $('#aboutQuote').append(a.quote, el('span', { class: 'qs', text: a.quote_source }));
    $('#portraitTodo').hidden = !a.portrait_todo;
  }

  /* ---------- films ---------- */
  function filmMeta(f) {
    const parts = [];
    if (f.year) parts.push(f.year);
    if (f.runtime) parts.push(`${f.runtime} min`);
    else parts.push(el('span', { class: 'tbc', text: 'Runtime TBC' }));
    if (f.genre) parts.push(f.genre);
    const meta = el('div', { class: 'f-meta' });
    parts.forEach((p, i) => { if (i) meta.append(el('i')); meta.append(p); });
    return meta;
  }

  function filmCard(f) {
    const card = el('button', { class: 'film-card' + (f.featured ? ' featured' : ''), type: 'button', title: 'Open details' });
    const poster = el('div', { class: 'poster' });
    if (f.poster) poster.append(stillImg(f.poster, f.poster_alt, null, 'lazy'));
    else poster.append(el('div', { class: 'placeholder-poster' }, el('span', { text: f.title[0] }), el('small', { text: 'Still coming' })));
    poster.append(el('span', { class: 'watch-chip', text: f.video ? '▶ Watch' : 'Details' }));
    card.append(poster);
    card.append(filmMeta(f));
    const title = el('h3', { class: 'f-title', text: f.title });
    card.append(title);
    if (f.logline) card.append(el('p', { class: 'f-logline', text: f.logline }));
    if (f.in_progress) card.append(el('div', { class: 'f-status', text: 'In progress' }));
    card.addEventListener('click', () => openFilm(f));
    return card;
  }

  function renderFilms() {
    const fh = D.films_heading;
    setHead('#filmsHeading', fh.heading_before, fh.heading_blue);
    const grid = $('#filmGrid'); grid.textContent = '';
    D.films.forEach(f => grid.append(filmCard(f)));
    const mt = fh.more_tile;
    if (mt) grid.append(el('div', { class: 'more-tile rv in' }, el('b', { text: mt.title }), el('span', { text: mt.text }), el('a', { href: mt.href, text: mt.cta + ' →' })));
  }

  function openFilm(f) {
    const dlg = $('#filmDlg'), body = $('#filmDlgBody'); body.textContent = '';
    const hero = el('div', { class: 'd-hero' });
    if (f.poster) hero.append(stillImg(f.poster, '', null, 'eager'));
    const head = el('div', { class: 'd-head' });
    head.append(filmMeta(f), el('h2', { class: 'd-title' + (f.featured ? ' crimson' : ''), id: 'filmDlgTitle', text: f.title }));
    hero.append(head);
    body.append(hero);

    const grid = el('div', { class: 'd-body' });
    const left = el('div', {});
    if (f.logline) left.append(el('div', { class: 'd-label', text: 'Logline' }), el('p', { class: 'd-text', text: f.logline }));
    if (f.roles) left.append(el('div', { class: 'd-label', style: f.logline ? 'margin-top:28px' : null, text: 'Credits' }), el('p', { class: 'd-roles', text: f.roles }));
    const right = el('div', {});
    if (f.video) {
      const w = el('div', { class: 'd-watch' });
      w.append(el('img', { src: `assets/img/clips/${f.video.id}.webp`, alt: '', loading: 'lazy' }), el('span', { class: 'play' }));
      const b = el('button', { type: 'button', 'aria-label': 'Play ' + f.title });
      b.addEventListener('click', () => { dlg.close(); openVideo(f.video.id, f.title); });
      w.append(b);
      right.append(el('div', { class: 'd-label', text: 'Watch' }), w);
    } else {
      right.append(el('div', { class: 'd-label', text: 'Screening' }), el('div', { class: 'd-offline', text: 'Not online yet. Screenings and the full film are available on request.' }));
    }
    if (left.childNodes.length) grid.append(left);
    grid.append(right);
    if (f.stills && f.stills.length) {
      const ul = el('ul');
      f.stills.forEach(s => ul.append(el('li', {}, stillImg(s.id, s.alt, null, 'lazy'))));
      grid.append(el('div', { class: 'd-stills' }, el('div', { class: 'd-label', text: 'Stills' }), ul));
    }
    if (f.todo && location.search.includes('dev')) grid.append(el('p', { class: 'd-todo', text: 'TODO: ' + f.todo }));
    body.append(grid);
    dlg.showModal(); dlg.scrollTop = 0; dlg.focus({ preventScroll: true });
  }

  function renderCrew() { creditList('#crewList', D.crew); creditList('#proList', D.pro); }
  function creditList(sel, items) {
    const ul = $(sel); ul.textContent = '';
    (items || []).forEach(c => {
      const li = el('li', {}, el('div', { class: 'c-title', text: c.title }), el('div', { class: 'c-kind', text: c.kind }), el('div', { class: 'c-roles', text: c.roles }));
      if (c.note) li.append(el('div', { class: 'c-note', text: c.note }));
      if (c.link) li.append(el('a', { href: c.link.href, target: '_blank', rel: 'noopener', text: c.link.label + ' ↗' }));
      ul.append(li);
    });
  }

  function renderGallery() {
    const g = $('#gallery'); g.textContent = '';
    D.gallery.forEach(s => {
      const b = el('button', { type: 'button', title: 'Enlarge' });
      b.append(el('img', { src: stillUrl(s.id), srcset: stillSrcset(s.id), sizes: '220px', alt: s.alt, loading: 'lazy', decoding: 'async' }));
      b.addEventListener('click', () => openImage(s));
      g.append(b);
    });
  }

  function openImage(s) {
    let d = $('#imgDlg');
    if (!d) {
      d = el('dialog', { class: 'dlg', id: 'imgDlg', 'aria-label': 'Still' });
      d.append(el('img', { alt: '' }), el('button', { class: 'dlg-close', type: 'button', 'aria-label': 'Close', 'data-close': true }, '\u00d7'));
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
      document.body.append(d);
    }
    const im = $('img', d); im.src = stillUrl(s.id, img2x.has(s.id) ? 1280 : 640); im.alt = s.alt;
    d.showModal();
  }

  /* ---------- clips ---------- */
  function renderClips() {
    const ch = D.clips_heading;
    setHead('#clipsHeading', ch.heading_before, ch.heading_blue);
    const btn = $('#channelBtn'); btn.href = D.channel_url; btn.textContent = D.channel_label;
    const track = $('#stripTrack'); track.textContent = '';
    const make = c => {
      const b = el('button', { class: 'clip', type: 'button', title: 'Play video' });
      const th = el('div', { class: 'clip-thumb' });
      th.append(el('img', { src: `assets/img/clips/${c.id}.webp`, alt: '', loading: 'lazy', decoding: 'async', width: 640, height: 360 }), el('span', { class: 'play' }));
      const t = el('div', { class: 'clip-title' }, el('span', { text: c.title }));
      if (c.duration) t.append(el('span', { class: 'dur', text: c.duration }));
      b.append(th, t);
      if (c.note) b.append(el('div', { class: 'clip-note', text: c.note }));
      b.addEventListener('click', () => { if (strip.moved) return; openVideo(c.id, c.title); });
      return b;
    };
    D.clips.forEach(c => track.append(make(c)));
    D.clips.forEach(c => track.append(make(c)));   // duplicate for seamless drift

    const strip = $('#strip');
    strip.moved = 0;
    let paused = false, auto = true;
    strip.addEventListener('pointerenter', () => paused = true);
    strip.addEventListener('pointerleave', () => paused = false);
    strip.addEventListener('focusin', () => paused = true);
    strip.addEventListener('focusout', () => paused = false);
    strip.addEventListener('pointerdown', e => {
      strip.dragging = true; strip.moved = 0; strip.downX = e.clientX; strip.downSL = strip.scrollLeft;
      strip.setPointerCapture(e.pointerId); strip.classList.add('dragging'); paused = true;
    });
    strip.addEventListener('pointermove', e => {
      if (!strip.dragging) return;
      const dx = e.clientX - strip.downX; strip.moved = Math.max(strip.moved, Math.abs(dx));
      strip.scrollLeft = strip.downSL - dx;
    });
    const endDrag = () => { if (!strip.dragging) return; strip.dragging = false; strip.classList.remove('dragging'); paused = false; setTimeout(() => strip.moved = 0, 0); };
    strip.addEventListener('pointerup', endDrag); strip.addEventListener('pointercancel', endDrag);
    strip.addEventListener('keydown', e => {
      const step = (strip.querySelector('.clip') || {}).offsetWidth || 300;
      if (e.key === 'ArrowRight') { strip.scrollBy({ left: step, behavior: 'smooth' }); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { strip.scrollBy({ left: -step, behavior: 'smooth' }); e.preventDefault(); }
    });
    const loop = () => {
      if (auto && !paused && !strip.dragging && !document.hidden && !reduce.matches) {
        strip.scrollLeft += .55;
      }
      const half = track.scrollWidth / 2;
      if (strip.scrollLeft >= half) strip.scrollLeft -= half;
      if (strip.scrollLeft < 0) strip.scrollLeft += half;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  function openVideo(id, title) {
    const d = $('#videoDlg'); $('#videoDlgTitle').textContent = title || 'Video';
    const fr = $('#videoFrame'); fr.textContent = '';
    fr.append(el('iframe', {
      src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`,
      title, allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin'
    }));
    d.showModal();
  }

  /* ---------- writing ---------- */
  function dripTitle(title, wrapLast = 'g') {
    const i = title.lastIndexOf(wrapLast);
    if (i < 0) return el('h3', { class: 's-title', text: title });
    return el('h3', { class: 's-title' }, title.slice(0, i), el('span', { class: 'drip-host' }, title[i], el('span', { class: 'drip', 'aria-hidden': 'true' })), title.slice(i + 1));
  }

  function renderScripts() {
    const wh = D.writing_heading, sec = $('#writing');
    if (!wh.enabled) { sec.remove(); return; }
    sec.hidden = false;
    setHead('#writingHeading', wh.heading_before, wh.heading_blue);
    const grid = $('#scriptGrid'); grid.textContent = '';
    D.scripts.forEach(s => {
      const card = el('article', { class: 'script-card' });
      const kick = el('div', { class: 's-kicker' }, s.format, el('i'), s.genre);
      const btn = el('button', { class: 'btn-teaser', type: 'button', 'aria-label': `Read teaser: ${s.title}` }, 'Read teaser');
      btn.addEventListener('click', () => openScript(s));
      card.append(el('div', { class: 's-body' }, kick, s.drip ? dripTitle(s.title) : el('h3', { class: 's-title', text: s.title }), el('p', { class: 's-teaser', text: s.teaser }), btn));
      grid.append(card);
    });
    const cta = $('#scriptCta'); cta.textContent = '';
    const go = el('a', { class: 'link-red', href: '#contact', text: D.script_cta.label });
    cta.append(el('div', {}, el('b', { text: D.script_cta.title }), el('span', { text: D.script_cta.text })), go);
  }

  function openScript(s) {
    const d = $('#scriptDlg'), b = $('#scriptDlgBody'); b.textContent = '';
    b.append(el('div', { class: 'sd-kicker' }, s.format, el('i'), s.genre));
    if (s.drip) { const t = dripTitle(s.title); t.classList.add('sd-title'); t.id = 'scriptDlgTitle'; b.append(t); }
    else b.append(el('h2', { class: 'sd-title', id: 'scriptDlgTitle', text: s.title }));
    b.append(el('p', { class: 'sd-text', text: s.teaser }));
    const note = el('div', { class: 'sd-note' }, el('span', { text: 'Full script available to read on request.' }));
    const a = el('button', { class: 'btn-teaser', type: 'button', text: 'Get in touch' });
    a.addEventListener('click', () => { d.close(); location.hash = '#contact'; $('#revealBtn').focus({ preventScroll: true }); });
    note.append(a); b.append(note);
    d.showModal(); d.scrollTop = 0; d.focus({ preventScroll: true });
  }

  /* ---------- awards (off by default) ---------- */
  function renderAwards() {
    const sec = $('#awards');
    if (!D.awards.enabled) { sec.remove(); return; }
    sec.hidden = false;
    const laurel = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 10v44M18 14c-4 8-4 20 2 30M46 14c4 8 4 20-2 30M10 26c0 8 3 15 9 19M54 26c0 8-3 15-9 19M22 50c6 2 14 2 20 0"/></svg>';
    const ul = $('#awardGrid'); ul.textContent = '';
    D.awards.items.forEach(a => {
      const li = el('li', { class: 'award' + (a.featured ? ' featured' : '') });
      const icon = el('span'); icon.innerHTML = laurel;
      const t = el('div', {}, el('div', { class: 'a-title', text: a.title }), el('div', { class: 'a-place', text: a.place }), el('div', { class: 'a-detail', text: a.detail }));
      li.append(icon, t); ul.append(li);
    });
  }

  /* ---------- contact ---------- */
  function renderSocials() {
    const ul = $('#socials'); ul.textContent = '';
    D.socials.forEach(s => {
      const li = el('li'); const a = el('a', { href: s.href, target: '_blank', rel: 'noopener' });
      a.innerHTML = ICONS[s.id] || '';
      a.append(s.label + ' ↗'); li.append(a); ul.append(li);
    });

    const btn = $('#revealBtn'), link = $('#emailLink'), box = $('#revealBox');
    const reveal = () => {
      const email = atob(D.site.email_b64);
      link.href = 'mailto:' + email; link.textContent = email; link.hidden = false;
      btn.hidden = true; $('#turnstile').hidden = true;
      const note = el('span', { class: 'email-note' }, ' · ');
      const cp = el('button', { class: 'btn-teaser', type: 'button', text: D.contact.copy_label, style: 'padding-top:0;min-height:32px' });
      cp.addEventListener('click', async () => { try { await navigator.clipboard.writeText(email); cp.textContent = D.contact.copied_label; setTimeout(() => cp.textContent = D.contact.copy_label, 1600); } catch (e) { /* select the link instead */ link.focus(); } });
      box.append(note, cp);
      link.focus();
    };
    btn.textContent = D.contact.reveal_label;
    btn.addEventListener('click', () => {
      const key = D.site.turnstile_site_key;
      if (!key) { btn.textContent = D.contact.verifying_label; setTimeout(reveal, 650); return; }
      loadTurnstile(key, reveal, btn);
    });
  }

  function loadTurnstile(key, done, btn) {
    const go = () => { btn.textContent = D.contact.verifying_label; btn.hidden = true; $('#turnstile').hidden = false;
      window.turnstile.render('#turnstile', { sitekey: key, theme: 'dark', size: 'flexible', callback: done, 'error-callback': () => { btn.hidden = false; btn.textContent = D.contact.reveal_label; } }); };
    if (window.turnstile) return go();
    const s = el('script', { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true, defer: true });
    s.onload = go; document.head.append(s);
  }

  /* ---------- film effects ---------- */
  function getFxConfig() {
    const cfg = {};
    const src = window.SITE_FX || {};
    for (const k in src) cfg[k] = Object.assign({}, src[k]);
    const p = new URLSearchParams(location.search).get('fx');
    if (p) {
      try {
        const json = decodeURIComponent(escape(atob(p.replace(/-/g, '+').replace(/_/g, '/'))));
        const o = JSON.parse(json);
        for (const k in o) cfg[k] = Object.assign({}, cfg[k] || {}, o[k]);
      } catch (e) { console.warn('Bad ?fx value', e); }
    }
    return cfg;
  }
  // film-fx.js (deferred, after this file) starts effects at DOMContentLoaded. Hold the data-film-fx attributes
  // back until the page has loaded, then let the library start them, so the canvas animation doesn't compete
  // with the first paint. Set START_FX_AFTER_LOAD = false to let the effects start immediately instead.
  const START_FX_AFTER_LOAD = true, heldFx = [];
  if (START_FX_AFTER_LOAD) {
    document.querySelectorAll('[data-film-fx]').forEach(el => { heldFx.push([el, el.getAttribute('data-film-fx')]); el.removeAttribute('data-film-fx'); });
    addEventListener('load', () => setTimeout(() => {
      heldFx.forEach(([el, v]) => el.setAttribute('data-film-fx', v));
      if (window.FilmFX) window.FilmFX.init(document);
    }, 2200), { once: true });
  }

  function hostFor(key) { return document.querySelector(`[data-fx-section="${key}"]`) || document.getElementById(key); }
  // film-fx.js is loaded with a deferred script tag (see index.html) and starts effects on its own.
  // Effects for sections added here are started once the content is in place; init() is safe to repeat.
  function startFx() {
    if (window.FilmFX) window.FilmFX.init(document);
    else addEventListener('load', () => window.FilmFX && window.FilmFX.init(document), { once: true });
  }
  function applyFX() {
    const cfg = getFxConfig();
    for (const key in cfg) {
      const host = hostFor(key); if (!host) continue;
      const effs = cfg[key];
      // Phones: animate every 3rd film-strip frame (desktop keeps the config value, 1 in 5 by default).
      if (effs.filmstrip && matchMedia('(max-width: 720px)').matches) effs.filmstrip = Object.assign({}, effs.filmstrip, { every: 3 });
      host.setAttribute('data-film-fx', Object.keys(effs).join(' '));
      for (const [name, opts] of Object.entries(effs)) for (const [o, v] of Object.entries(opts)) {
        host.setAttribute(`data-fx-${name}-${kebab(o)}`, Array.isArray(v) ? JSON.stringify(v) : fmtNum(v));
      }
    }
    startFx();
  }
})();
