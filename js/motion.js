/* Atelier Ashley Medina — movimento v2 ("o fio").
   Carrega depois do script principal. Se falhar, o site continua legível:
   os estados escondidos só existem com html.am-motion, que este ficheiro confirma. */
(function () {
  'use strict';
  var docEl = document.documentElement;
  var motionOn = docEl.classList.contains('am-motion');
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  try {

    /* --- palavras: máscara (títulos) e escrita por scroll (frase de inspiração) --- */
    function wrap(node, state, mode) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.nodeValue.split(/([ \t\r\n]+)/).forEach(function (part) {   // não parte nbsp: "feitos à medida" fica numa peça só
            if (!part) return;
            if (/^[ \t\r\n]+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement('span');
            if (mode === 'mask') {
              w.className = 'am-w'; w.setAttribute('aria-hidden', 'true');
              var inner = document.createElement('span');
              inner.style.setProperty('--i', state.n++); inner.textContent = part; w.appendChild(inner);
            } else {
              w.className = 'am-sw'; w.style.setProperty('--i', state.n++); w.textContent = part;
            }
            frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') { wrap(n, state, mode); }
      });
    }

    var TITLES = '.am-style__title, .am-hero__title, .am-approach__title, .am-embroidery__title, .am-services__head h2, .am-founder__name, .am-brides__head h2, .am-testi__head h2, .am-expect__title, .am-faq__head h2, .am-book__title, .am-wordmark__name';
    function splitTitles() {
      if (!motionOn) return;
      $$(TITLES).forEach(function (el) {
        if (el.querySelector('.am-w')) return;
        var label = el.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
        wrap(el, { n: 0 }, 'mask');
        if (!el.classList.contains('am-wordmark__name')) el.setAttribute('aria-label', label);   // o leitor de ecrã lê o título inteiro, não palavra a palavra
        el.classList.add('am-split');
        if (!el.closest('.am-reveal')) watchTitle(el);   // título sem bloco .am-reveal (ex.: FAQ): gatilho próprio
      });
    }
    var titleIO = null;
    function watchTitle(el) {
      if (!('IntersectionObserver' in window)) { el.classList.add('is-in'); return; }
      titleIO = titleIO || new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); titleIO.unobserve(e.target); } });
      }, { threshold: .2, rootMargin: '0px 0px -8% 0px' });
      titleIO.observe(el);
    }
    function splitInspire() {
      var p = $('.am-inspire p');
      if (!p || p.querySelector('.am-sw')) return;
      var state = { n: 0 };
      wrap(p, state, 'scroll');
      p.style.setProperty('--n', state.n);
    }

    /* --- fotos em cortina --- */
    function markCurtains() {
      if (!motionOn) return;
      $$('.am-hero__photo, .am-approach__img--main, .am-approach__img--float, .am-founder__photo, .am-expect__photo, .am-bride__photo, .am-embroidery__card .am-frame')
        .forEach(function (f) { f.setAttribute('data-am-unveil', ''); });
      var hero = $('.am-hero__photo'); if (hero) hero.style.setProperty('--img-rest', '1.1');
      $$('.am-bride__photo').forEach(function (f, i) { f.style.setProperty('--d', Math.min(i, 5) * 90 + 'ms'); });
      $$('.am-embroidery__card .am-frame').forEach(function (f, i) { f.style.setProperty('--d', i * 110 + 'ms'); });
      var fl = $('.am-approach__img--float'); if (fl) fl.style.setProperty('--d', '260ms');
    }

    /* --- troca de foto em cortina (processo e depoimentos) --- */
    function curtainTo(shots, idx, dir, z) {
      var el = shots[idx]; if (!el) return;
      el.style.zIndex = ++z.n;
      el.classList.add('is-reset');
      el.classList.remove('is-on');
      el.classList.toggle('is-from-top', dir === 'up');
      void el.offsetHeight;
      el.classList.remove('is-reset');
      void el.offsetHeight;
      el.classList.add('is-on');
    }

    /* --- O processo --- */
    function initProcess() {
      var sec = $('[data-am-process]'); if (!sec) return;
      var list = $('[data-am-process-list]', sec);
      var steps = $$('.am-process__step', list);
      var shots = $$('.am-shot', sec);
      var nodes = steps.map(function (s) { return $('.am-process__node', s); });
      var media = $('.am-process__media', sec);
      var narrowMQ = window.matchMedia('(max-width: 900px)');
      var z = { n: 1 }, active = 0, ny = [], ticking = false;

      function measure() {
        var l = list.getBoundingClientRect();
        ny = nodes.map(function (n) { var r = n.getBoundingClientRect(); return r.top + r.height / 2 - l.top; });
        list.style.setProperty('--t0', ny[0] + 'px');
        list.style.setProperty('--t1', ny[ny.length - 1] + 'px');
      }
      function setActive(i) {
        steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); s.classList.toggle('is-past', k < i); });
        if (i !== active && shots[i]) curtainTo(shots, i, i > active ? 'down' : 'up', z);
        active = i;
      }
      function update() {
        ticking = false;
        var l = list.getBoundingClientRect();
        var probe = narrowMQ.matches ? media.getBoundingClientRect().bottom + 90 : window.innerHeight * 0.55;
        var y = probe - l.top;
        var p = ny.length > 1 ? clamp((y - ny[0]) / (ny[ny.length - 1] - ny[0]), 0, 1) : 0;
        list.style.setProperty('--p', p.toFixed(4));
        var idx = 0;
        for (var i = 0; i < ny.length; i++) { if (ny[i] <= y + 8) idx = i; }
        if (idx !== active) setActive(idx);
      }
      function req() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
      measure(); update();
      window.addEventListener('scroll', req, { passive: true });
      window.addEventListener('resize', function () { measure(); req(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); req(); });
      window.addEventListener('load', function () { measure(); req(); });
    }

    /* --- Depoimentos --- */
    function initQuotes() {
      var root = $('[data-am-quotes]'); if (!root) return;
      var tabs = $$('[role="tab"]', root), slides = $$('.am-quote', root), shots = $$('.am-shot', root);
      var cur = 0, z = { n: 1 };
      function go(i, focus) {
        if (i === cur) return;
        slides[cur].classList.remove('is-on'); slides[i].classList.add('is-on');
        tabs.forEach(function (t, k) { var on = k === i; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; t.classList.toggle('is-on', on); });
        curtainTo(shots, i, i > cur ? 'down' : 'up', z);
        cur = i;
        if (focus) tabs[i].focus();
      }
      tabs.forEach(function (t, i) {
        t.addEventListener('click', function () { go(i); });
        t.addEventListener('keydown', function (e) {
          var k = e.key, n = tabs.length;
          if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); go((cur + 1) % n, true); }
          else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); go((cur - 1 + n) % n, true); }
          else if (k === 'Home') { e.preventDefault(); go(0, true); }
          else if (k === 'End') { e.preventDefault(); go(n - 1, true); }
        });
      });
    }

    /* --- Galeria: barra de posição --- */
    function initRail() {
      var row = $('[data-carousel="brides"]'), thumb = $('.am-rail span'); if (!row || !thumb) return;
      var ticking = false;
      function upd() {
        ticking = false;
        var max = row.scrollWidth - row.clientWidth;
        thumb.style.setProperty('--vis', clamp(row.clientWidth / row.scrollWidth, .08, 1).toFixed(4));
        thumb.style.setProperty('--r', (max > 0 ? clamp(row.scrollLeft / max, 0, 1) : 0).toFixed(4));
      }
      function req() { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }
      row.addEventListener('scroll', req, { passive: true });
      window.addEventListener('resize', req);
      upd();
    }

    /* o script principal chama isto depois de trocar de idioma (reescreve o texto dos títulos) */
    /* a cortina da foto do hero só abre depois de a imagem estar decodificada (ligações lentas no telemóvel) */
    function holdHero() {
      var fr = $('.am-hero__photo'), img = fr && $('img', fr);
      if (!fr || !img || (img.complete && img.naturalWidth)) return;
      fr.classList.add('am-hold');
      var done = function () { fr.classList.remove('am-hold'); };
      (img.decode ? img.decode().then(done, done) : (img.onload = done));
      setTimeout(done, 2500);
    }

    window.amMotionRefresh = function () { splitTitles(); splitInspire(); };

    splitTitles(); splitInspire(); markCurtains(); holdHero();
    initProcess(); initQuotes(); initRail();
    window.__amMotionReady = true;

  } catch (err) {
    docEl.classList.remove('am-motion');
    if (window.console) console.warn('Movimento v2 indisponivel:', err);
  }
})();
