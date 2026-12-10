/* ribbon.js
   window.amRibbonCut(target, hash): cerimónia da fita, usada pelo item "Atelier" do menu.
   Devolve true se a cerimónia começou (quem chamou não precisa de rolar); false se deve usar a rolagem normal
   (movimento reduzido, sem Web Animations ou já a decorrer).

   Linha do tempo (ms): portas fecham 0-480 | fita estica 240-640 | tesoura entra 560-1360, abre as lâminas,
   dá um estalido no ar e fica pronta | corte em 1700 (a fita troca para duas metades que caem) |
   a página salta para a secção com as portas ainda fechadas | portas abrem 1860-2740.
   Qualquer clique, toque, roda ou tecla durante a cerimónia salta para o fim. */
(function () {
  'use strict';

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var EASE_OUT = 'cubic-bezier(.16,1,.3,1)';      /* --ease-out-expo */
  var EASE_IO  = 'cubic-bezier(.77,0,.175,1)';    /* algo a mover-se no ecrã */
  var GLIDE    = 'cubic-bezier(.45,0,.15,1)';     /* a tesoura desliza e chega devagar */
  var AWAY = 'calc(100% + 44px)';                  /* fora do ecrã, incluindo a sombra da aresta */
  var CUT = 1700;                                  /* instante do corte */

  var ov = null, parts = null, running = false, anims = [], scrolled = false, born = 0, current = null;

  function blade(upper) {
    /* upper: a lâmina que sobe ao abrir (punho para baixo); a outra é o espelho dela */
    var k = upper ? 1 : -1;
    return '<svg class="am-rb__blade am-rb__blade--' + (upper ? 'a' : 'b') + '" viewBox="-62 -52 186 104" aria-hidden="true" focusable="false">' +
      '<path class="am-rb__steel" d="M-6 0H120Q58 ' + (-10.5 * k) + ' -6 ' + (-9 * k) + 'Z"/>' +
      '<path class="am-rb__shine" d="M4 ' + (-4.2 * k) + 'H104"/>' +
      '<path class="am-rb__gold" stroke-width="3.2" d="M0 0L-30 ' + (15 * k) + '"/>' +
      '<circle class="am-rb__gold" stroke-width="2.4" cx="-46" cy="' + (21 * k) + '" r="11.5"/>' +
      (upper ? '<circle class="am-rb__screw" cx="0" cy="0" r="3.4"/>' : '') +
      '</svg>';
  }

  function strip(cls) { return '<div class="am-rb__strip ' + cls + '"><i></i></div>'; }
  function door(side) {
    return '<div class="am-rb__door am-rb__door--' + side + '">' +
      '<div class="am-rb__lbl"><span class="am-rb__name">Atelier Ashley Medina</span></div>' +
      '<span class="am-rb__edge"></span>' +
      strip('am-rb__half am-rb__half--' + side) + '</div>';
  }

  function build() {
    if (ov) return;
    var host = document.querySelector('.am-root') || document.body;
    ov = document.createElement('div');
    ov.className = 'am-rb';
    ov.setAttribute('aria-hidden', 'true');
    ov.innerHTML = door('l') + door('r') + strip('am-rb__whole') +
      '<div class="am-rb__sc">' + blade(false) + blade(true) + '</div>';
    host.appendChild(ov);
    parts = {
      dl: ov.querySelector('.am-rb__door--l'), dr: ov.querySelector('.am-rb__door--r'),
      whole: ov.querySelector('.am-rb__whole'),
      hl: ov.querySelector('.am-rb__half--l'), hr: ov.querySelector('.am-rb__half--r'),
      sc: ov.querySelector('.am-rb__sc'),
      ba: ov.querySelector('.am-rb__blade--a'), bb: ov.querySelector('.am-rb__blade--b'),
      names: [].slice.call(ov.querySelectorAll('.am-rb__name')),
      edges: [].slice.call(ov.querySelectorAll('.am-rb__edge'))
    };
  }

  function A(el, keyframes, opts) {
    opts.fill = 'both';
    var a = el.animate(keyframes, opts);
    anims.push(a);
    return a;
  }

  function jump() {
    if (scrolled || !current) return;
    scrolled = true;
    current.target.scrollIntoView({ behavior: 'instant', block: 'start' });
    try { history.replaceState(null, '', current.hash); } catch (e) {}
  }

  function end() {
    jump();
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { document.removeEventListener(t, skip, true); });
    anims.forEach(function (a) { try { a.cancel(); } catch (e) {} });
    anims = [];
    ov.classList.remove('is-on');
    running = false;
    current = null;
  }

  function skip(e) {
    if (!running || Date.now() - born < 150) return;
    if (e && e.type === 'keydown' && e.key === 'Tab') return;
    anims.forEach(function (a) { try { a.finish(); } catch (er) {} });
  }

  function run() {
    var s = parseFloat(getComputedStyle(ov).getPropertyValue('--s')) || 1;
    var W = ov.clientWidth;
    var startX = -(186 * s + 24);
    var cutX = W / 2 - (94 + 62) * s;   /* a lâmina corta 94 unidades à frente do parafuso, ao centro do ecrã */

    /* portas fecham */
    A(parts.dl, [{ transform: 'translateX(calc(-1 * ' + AWAY + '))' }, { transform: 'translateX(0)' }], { duration: 480, easing: EASE_OUT });
    A(parts.dr, [{ transform: 'translateX(' + AWAY + ')' }, { transform: 'translateX(0)' }], { duration: 480, easing: EASE_OUT });
    parts.names.forEach(function (n) {
      A(n, [{ opacity: 0 }, { opacity: 1 }], { delay: 380, duration: 420, easing: 'ease' });
    });

    /* fita estica do centro para os lados */
    A(parts.whole, [{ clipPath: 'inset(-24px 50% -24px 50%)' }, { clipPath: 'inset(-24px 0 -24px 0)' }],
      { delay: 240, duration: 400, easing: EASE_OUT });

    /* tesoura entra deslizando */
    A(parts.sc, [{ transform: 'translateX(' + startX + 'px)' }, { transform: 'translateX(' + cutX + 'px)' }],
      { delay: 560, duration: 860, easing: GLIDE });

    /* lâminas: abrem a entrar, um estalido no ar, ficam prontas, corte seco em CUT, relaxam */
    var T0 = 560, D = 1700;                    /* a animação das lâminas dura de 560 a 2260 */
    function off(t) { return (t - T0) / D; }
    function frames(sign) {
      function r(a) { return { transform: 'rotate(' + (sign * a) + 'deg)' }; }
      return [
        Object.assign(r(0),  { offset: 0,            easing: EASE_OUT }),
        Object.assign(r(22), { offset: off(900),     easing: 'ease-in' }),
        Object.assign(r(5),  { offset: off(1010),    easing: EASE_OUT }),
        Object.assign(r(22), { offset: off(1150),    easing: 'linear' }),
        Object.assign(r(22), { offset: off(1500),    easing: 'cubic-bezier(.6,0,.9,.4)' }),
        Object.assign(r(0),  { offset: off(CUT),     easing: EASE_OUT }),
        Object.assign(r(9),  { offset: off(2000),    easing: 'linear' }),
        Object.assign(r(9),  { offset: 1 })
      ];
    }
    A(parts.ba, frames(-1), { delay: T0, duration: D });
    A(parts.bb, frames(1),  { delay: T0, duration: D });

    /* corte: a fita inteira dá lugar às duas metades, que caem */
    var swap = A(parts.whole, [{ opacity: 1 }, { opacity: 0 }], { delay: CUT, duration: 1, easing: 'steps(1, end)' });
    [parts.hl, parts.hr].forEach(function (h) {
      A(h, [{ opacity: 0 }, { opacity: 1 }], { delay: CUT, duration: 1, easing: 'steps(1, end)' });
    });
    A(parts.hl, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(5deg)' }],  { delay: CUT, duration: 460, easing: EASE_OUT });
    A(parts.hr, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-5deg)' }], { delay: CUT, duration: 460, easing: EASE_OUT });
    swap.finished.then(jump, function () {});

    /* a tesoura desaparece */
    A(parts.sc, [{ opacity: 1 }, { opacity: 0 }], { delay: CUT + 120, duration: 340, easing: 'ease' });

    /* portas abrem sobre a secção do atelier; a sombra da aresta aparece quando começam a mexer */
    var OPEN = CUT + 160;
    A(parts.dl, [{ transform: 'translateX(0)' }, { transform: 'translateX(calc(-1 * ' + AWAY + '))' }], { delay: OPEN, duration: 880, easing: EASE_IO });
    A(parts.dr, [{ transform: 'translateX(0)' }, { transform: 'translateX(' + AWAY + ')' }],  { delay: OPEN, duration: 880, easing: EASE_IO });
    parts.edges.forEach(function (e) {
      A(e, [{ opacity: 0 }, { opacity: 1 }], { delay: OPEN, duration: 300, easing: 'ease' });
    });

    Promise.all(anims.map(function (a) { return a.finished; })).then(end, end);
  }

  window.amRibbonCut = function (target, hash) {
    if (running || reduce.matches || !target || !Element.prototype.animate) return false;
    build();
    running = true; scrolled = false; born = Date.now(); anims = [];
    current = { target: target, hash: hash };
    ov.classList.add('is-on');
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(function (t) { document.addEventListener(t, skip, true); });
    run();
    return true;
  };
})();
