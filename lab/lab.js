/* FX Lab — live controls for the film effects in the real site (loaded in an iframe). */
(function () {
  'use strict';
  const KEY = 'ja-fx-saved';
  const iframe = document.getElementById('site');
  const $ = (s) => document.querySelector(s);
  const LABELS = { hero: 'Hero (filmstrip + dust)', 'about-beam': 'About (projector beam)', about: 'About (dust)', films: 'Films (dust)', writing: 'Writing (flicker)', contact: 'Contact (blank leader)' };
  const COMMON = [['intensity', 0, 1, .01], ['brightness', 0, 1, .01], ['opacity', 0, 1, .01], ['speed', 0, 3, .05]];
  const EXTRA = {
    flicker: [['strobe', 0, 1, .01]],
    filmstrip: [['angle', -30, 30, 1], ['rows', 1, 3, 1], ['size', .1, .6, .01], ['pxPerSec', 0, 200, 1], ['parallax', 0, 1, .01]],
    beam: [['spread', .1, .9, .01]],
    dust: []
  };
  const SELECTS = { dust: ['mode', ['dark', 'leader']], flicker: ['tint', ['cool', 'warm', 'crimson']] };
  const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  const fmt = (v, step) => typeof v === 'number' ? String(+v.toFixed(step < 1 ? 3 : 0)) : v;

  let win = null, doc = null;
  const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800); };
  const copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); toast(ok || 'Copied'); } catch (e) { toast('Copy failed — select the text instead'); } };

  function hosts() {
    return Array.from(doc.querySelectorAll('[data-film-fx]')).map(el => ({ el, key: el.dataset.fxSection || el.id, fxs: el._filmfx || {} }));
  }
  function keysFor(name) { return COMMON.map(c => c[0]).concat((EXTRA[name] || []).map(c => c[0])); }

  function collect() {
    const cfg = {};
    hosts().forEach(h => {
      if (!h.key) return;
      cfg[h.key] = cfg[h.key] || {};
      for (const [name, fx] of Object.entries(h.fxs)) {
        const o = {};
        keysFor(name).forEach(k => { if (fx.o[k] !== undefined) o[k] = typeof fx.o[k] === 'number' ? +fx.o[k].toFixed(3) : fx.o[k]; });
        if (SELECTS[name]) o[SELECTS[name][0]] = fx.o[SELECTS[name][0]];
        cfg[h.key][name] = o;
      }
    });
    return cfg;
  }
  function settingsLine(h) {
    const names = Object.keys(h.fxs);
    const parts = names.map(n => keysFor(n).concat(SELECTS[n] ? [SELECTS[n][0]] : []).map(k => `data-fx-${names.length > 1 ? n + '-' : ''}${kebab(k)}="${fmt(h.fxs[n].o[k], 0)}"`).join(' '));
    return `data-film-fx="${names.join(' ')}" ${parts.join(' ')}`;
  }
  function configJS(cfg) {
    return `/* juliaavery.com — film effect settings (exported from /lab/). Replace assets/js/config.js with this file. */\nwindow.SITE_FX = ${JSON.stringify(cfg, null, 2)};\n`;
  }

  function applySaved() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
    if (!saved) return;
    hosts().forEach(h => {
      const s = saved[h.key]; if (!s) return;
      for (const [name, opts] of Object.entries(s)) {
        const fx = h.fxs[name]; if (!fx) continue;
        fx.set(opts);
        for (const [k, v] of Object.entries(opts)) h.el.setAttribute(`data-fx-${name}-${kebab(k)}`, Array.isArray(v) ? JSON.stringify(v) : v);
      }
    });
  }

  function buildPanel() {
    const box = $('#controls'); box.textContent = '';
    hosts().forEach((h, i) => {
      const names = Object.keys(h.fxs); if (!names.length) return;
      const d = document.createElement('details'); d.open = i === 0;
      const s = document.createElement('summary');
      s.innerHTML = `<span>${LABELS[h.key] || h.key}</span><small>${names.join(' + ')}</small>`;
      d.appendChild(s);
      const code = document.createElement('code');
      const show = () => code.textContent = settingsLine(h);
      names.forEach(name => {
        const fx = h.fxs[name];
        const t = document.createElement('h4'); t.textContent = name; d.appendChild(t);
        if (SELECTS[name]) {
          const [k, opts] = SELECTS[name];
          const row = document.createElement('label'); row.className = 'row';
          row.innerHTML = `<span>${k}</span><select>${opts.map(o => `<option>${o}</option>`).join('')}</select><span></span>`;
          const sel = row.querySelector('select'); sel.value = fx.o[k];
          sel.addEventListener('change', () => { fx.set({ [k]: sel.value }); show(); });
          d.appendChild(row);
        }
        COMMON.concat(EXTRA[name] || []).forEach(([k, min, max, step]) => {
          const row = document.createElement('label'); row.className = 'row';
          row.innerHTML = `<span>${k}</span><input type="range" min="${min}" max="${max}" step="${step}"><output></output>`;
          const inp = row.querySelector('input'), out = row.querySelector('output');
          inp.value = fx.o[k]; out.textContent = fmt(+fx.o[k], step);
          inp.addEventListener('input', () => { fx.set({ [k]: +inp.value }); out.textContent = fmt(+inp.value, step); show(); });
          d.appendChild(row);
        });
      });
      d.appendChild(code);
      const b = document.createElement('div'); b.className = 'btns';
      const cb = document.createElement('button'); cb.type = 'button'; cb.textContent = 'Copy settings';
      cb.addEventListener('click', () => copy(code.textContent, 'Settings line copied — paste it onto this section’s <section> tag'));
      b.appendChild(cb); d.appendChild(b);
      box.appendChild(d);
    });
  }

  let started = false;
  const init = () => {
    if (started) return; started = true;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      // wait for the real site document (the iframe briefly holds about:blank)
      for (let i = 0; i < 200; i++) {
        try {
          win = iframe.contentWindow; doc = win.document;
          if (doc && doc.querySelector && doc.querySelector('[data-film-fx]')) break;
        } catch (e) { toast('The preview must be served from the same site as this page.'); return; }
        await wait(50);
      }
      // the site loads its effects on first interaction (or after 4s); nudge it so controls appear at once
      for (let i = 0; i < 8 && !win.FilmFX; i++) {
        try { win.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Shift' })); } catch (e) { }
        await wait(250);
      }
      if (!win.FilmFX) {
        // site.js not ready to listen yet — load the effects library directly into the preview
        await new Promise(res => { const sc = doc.createElement('script'); sc.src = 'assets/js/film-fx.js'; sc.onload = sc.onerror = res; doc.head.appendChild(sc); });
        if (win.FilmFX) win.FilmFX.init(doc);
      }
      for (let i = 0; i < 100 && !win.FilmFX; i++) await wait(50);
      for (let i = 0; i < 40; i++) {
        const hs = Array.from(doc.querySelectorAll('[data-film-fx]')).filter(h => h.getAttribute('data-film-fx'));
        if (hs.length && hs.every(h => h._filmfx)) break;
        await wait(50);
      }
      applySaved();
      buildPanel();
    })().catch(err => { console.error(err); toast('Could not read the preview'); });
  };
  iframe.addEventListener('load', init);
  if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') init();

  $('#toggle').addEventListener('click', e => {
    const p = $('#panel'); p.classList.toggle('hide');
    e.target.textContent = p.classList.contains('hide') ? 'Show panel' : 'Hide panel';
  });
  $('#reload').addEventListener('click', () => iframe.contentWindow.location.reload());
  $('#save').addEventListener('click', () => { localStorage.setItem(KEY, JSON.stringify(collect())); toast('Saved in this browser'); });
  $('#reset').addEventListener('click', () => { localStorage.removeItem(KEY); iframe.contentWindow.location.reload(); toast('Back to config.js defaults'); });
  $('#copyCfg').addEventListener('click', () => copy(configJS(collect()), 'config.js copied'));
  $('#dlCfg').addEventListener('click', () => {
    const blob = new Blob([configJS(collect())], { type: 'text/javascript' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'config.js'; a.click(); URL.revokeObjectURL(a.href);
  });
  $('#shareBtn').addEventListener('click', () => {
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(collect())))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const base = location.origin + location.pathname.replace(/lab\/[^/]*$/, '');
    const url = base + '?fx=' + b64;
    const inp = $('#share'); inp.hidden = false; inp.value = url; inp.select();
    copy(url, 'Share link copied — it opens the live site with these settings');
  });
  $('#previewBtn').addEventListener('click', () => {
    const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(collect())))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    window.open('..' + '/?fx=' + b64, '_blank');
  });
})();
