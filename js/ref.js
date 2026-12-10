/* ref.js
   Seletor de estilo: escolhe um ou mais estilos, a ação só ativa com pelo menos um,
   e leva as escolhas para a mensagem do formulário de consulta (sem apagar o que a pessoa já escreveu). */
(function () {
  'use strict';

  var root = document.querySelector('[data-am-style]');
  if (!root) return;

  var inputs = [].slice.call(root.querySelectorAll('.am-style__input'));
  var count = root.querySelector('[data-am-style-count]');
  var cta = root.querySelector('[data-am-style-cta]');
  if (!inputs.length || !count || !cta) return;

  var T = {
    pt: {
      none: 'Escolha pelo menos um estilo',
      one: '1 estilo escolhido',
      many: function (n) { return n + ' estilos escolhidos'; },
      line: 'Estilos que me inspiram: '
    },
    en: {
      none: 'Choose at least one style',
      one: '1 style chosen',
      many: function (n) { return n + ' styles chosen'; },
      line: 'Styles I love: '
    }
  };

  function lang() { return /^en/i.test(document.documentElement.lang || '') ? 'en' : 'pt'; }
  function chosen() { return inputs.filter(function (i) { return i.checked; }); }
  function nameOf(input) {
    var el = input.closest('label').querySelector('.am-style__name');
    return el ? el.textContent.trim() : input.value;
  }

  function render() {
    var n = chosen().length, t = T[lang()];
    count.textContent = n === 0 ? t.none : n === 1 ? t.one : t.many(n);
    cta.disabled = n === 0;
  }

  inputs.forEach(function (i) { i.addEventListener('change', render); });

  /* o idioma muda o atributo lang do documento: atualiza a contagem sem recarregar */
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }

  cta.addEventListener('click', function () {
    var picks = chosen().map(nameOf);
    if (!picks.length) return;

    var form = document.querySelector('[data-am-form]');
    var target = document.getElementById('contato');
    if (!form || !target) return;

    var select = document.getElementById('am-interest');
    if (select && !select.value) { select.value = 'vestido'; fire(select, 'change'); }

    var msg = document.getElementById('am-msg');
    if (msg) {
      /* tira a linha que este seletor escreveu antes (em qualquer idioma) e mantém o resto do texto */
      var rest = msg.value.split('\n').filter(function (l) {
        return l.indexOf(T.pt.line) !== 0 && l.indexOf(T.en.line) !== 0;
      }).join('\n').trim();
      var line = T[lang()].line + picks.join(', ') + '.';
      msg.value = rest ? line + '\n' + rest : line;
      fire(msg, 'input');
    }

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });

    /* teclado do telemóvel não abre sozinho: só foca o campo com ponteiro fino */
    var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    var name = document.getElementById('am-name');
    if (fine && name) {
      name.focus({ preventScroll: true });
    } else {
      form.setAttribute('tabindex', '-1');
      form.style.outline = 'none';
      form.focus({ preventScroll: true });
    }
  });

  render();
})();
