(function () {
  'use strict';

  /* ================== CONFIGURAÇÃO ==================
     Troque o número aqui (só dígitos, com DDI). Os links do HTML
     usam o mesmo número como reserva caso o JavaScript não carregue. */
  var WHATSAPP = '351961395247';
  var ABERTURA = 'Olá, Moretti! Vi a página sobre melhoria de rating bancário e quero fazer a análise gratuita do meu caso.';

  /* Perguntas do questionário. "rotulo" é como a resposta aparece na
     mensagem do WhatsApp. multi: true permite marcar várias opções. */
  var QUIZ = [
    {
      id: 'objetivo', rotulo: 'Objetivo',
      pergunta: 'O que você quer resolver?',
      opcoes: [
        'Aumentar meu rating / score',
        'Limpar meu nome (Serasa, SPC, Boa Vista)',
        'Resolver prejuízo no Banco Central (SCR)',
        'Conseguir um crédito que foi negado',
        'Não sei, quero entender minha situação'
      ]
    },
    {
      id: 'credito', rotulo: 'Crédito que busco',
      pergunta: 'Qual crédito você quer conseguir?',
      opcoes: [
        'Cartão de crédito',
        'Empréstimo pessoal',
        'Financiamento de veículo',
        'Financiamento de imóvel',
        'Aumentar meus limites',
        'Ainda não sei'
      ]
    },
    {
      id: 'situacao', rotulo: 'Situação hoje', multi: true,
      pergunta: 'Como está sua situação hoje?',
      ajuda: 'Marque tudo que se aplica.',
      opcoes: [
        'Meu nome está negativado',
        'Tenho dívida com banco ou financeira',
        'Tive crédito negado recentemente',
        'Meu nome está limpo, mas não aprovam',
        'Não sei minha situação'
      ]
    },
    {
      id: 'valor', rotulo: 'Dívidas (aprox.)',
      pergunta: 'Quanto você deve, mais ou menos?',
      ajuda: 'Somando tudo. Pode ser um chute.',
      opcoes: [
        'Até R$ 1 mil',
        'De R$ 1 mil a R$ 5 mil',
        'De R$ 5 mil a R$ 20 mil',
        'Mais de R$ 20 mil',
        'Não sei'
      ]
    },
    {
      id: 'prazo', rotulo: 'Prazo',
      pergunta: 'Para quando você precisa do crédito?',
      opcoes: [
        'O quanto antes',
        'Nos próximos 3 meses',
        'Sem pressa, quero me organizar'
      ]
    }
  ];
  /* ================================================== */

  function waLink(texto) {
    return 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
  }

  function track(evento, dados) {
    try {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(Object.assign({ event: evento }, dados || {}));
      if (typeof window.gtag === 'function') window.gtag('event', evento, dados || {});
      if (typeof window.fbq === 'function') {
        if (evento === 'quiz_submit') window.fbq('track', 'Lead', dados || {});
        if (evento === 'whatsapp_click') window.fbq('track', 'Contact', dados || {});
      }
    } catch (e) { /* rastreamento nunca deve travar a página */ }
  }

  // Ano atual no rodapé
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Qualquer link direto para o WhatsApp conta como clique de contato
  document.querySelectorAll('a[href^="https://wa.me/"]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (a.id === 'quizSend') return; // o envio do questionário é rastreado no próprio botão
      if (a.classList.contains('js-open-quiz') && quizOk) return; // abriu o questionário, não o WhatsApp
      track('whatsapp_click', { cta_location: a.getAttribute('data-cta') || 'link' });
    });
  });

  /* ================== QUESTIONÁRIO ================== */
  var dlg = document.getElementById('quiz');
  var quizOk = !!(dlg && typeof dlg.showModal === 'function');
  if (!quizOk) return; // navegador antigo: os botões abrem o WhatsApp direto

  var body = document.getElementById('quizBody');
  var finalBox = document.getElementById('quizFinal');
  var bar = document.getElementById('quizBar');
  var count = document.getElementById('quizCount');
  var back = document.getElementById('quizBack');
  var nameInput = document.getElementById('quizName');
  var err = document.getElementById('quizErr');
  var preview = document.getElementById('quizPreview');
  var send = document.getElementById('quizSend');
  var total = QUIZ.length;
  var step = 0;
  var answers = {};
  var origem = '';

  // Monta as perguntas uma vez
  QUIZ.forEach(function (q, i) {
    var sec = document.createElement('div');
    sec.className = 'quiz__step';
    sec.hidden = true;
    sec.setAttribute('data-step', String(i));

    var h = document.createElement('h3');
    h.className = 'quiz__q';
    h.textContent = q.pergunta;
    sec.appendChild(h);

    if (q.ajuda) {
      var p = document.createElement('p');
      p.className = 'quiz__help';
      p.textContent = q.ajuda;
      sec.appendChild(p);
    }

    var list = document.createElement('div');
    list.className = 'quiz__opts';
    list.setAttribute('role', 'group');
    list.setAttribute('aria-label', q.pergunta);
    q.opcoes.forEach(function (op) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'opt' + (q.multi ? ' opt--multi' : '');
      b.setAttribute('aria-pressed', 'false');
      b.textContent = op;
      b.addEventListener('click', function () { choose(i, op, b); });
      list.appendChild(b);
    });
    sec.appendChild(list);

    if (q.multi) {
      var next = document.createElement('button');
      next.type = 'button';
      next.className = 'btn btn--next';
      next.textContent = 'Continuar';
      next.disabled = true;
      next.addEventListener('click', function () {
        track('quiz_answer', { step: i + 1, question: q.id, answer: (answers[q.id] || []).join('; ') });
        go(i + 1);
      });
      sec.appendChild(next);
    }
    body.appendChild(sec);
  });

  function choose(i, op, btn) {
    var q = QUIZ[i];
    var sec = body.querySelector('[data-step="' + i + '"]');
    if (q.multi) {
      var arr = answers[q.id] || [];
      var idx = arr.indexOf(op);
      if (idx > -1) arr.splice(idx, 1); else arr.push(op);
      answers[q.id] = arr;
      btn.setAttribute('aria-pressed', idx > -1 ? 'false' : 'true');
      sec.querySelector('.btn--next').disabled = arr.length === 0;
    } else {
      answers[q.id] = op;
      sec.querySelectorAll('.opt').forEach(function (o) { o.setAttribute('aria-pressed', o === btn ? 'true' : 'false'); });
      track('quiz_answer', { step: i + 1, question: q.id, answer: op });
      setTimeout(function () { go(i + 1); }, 180);
    }
  }

  function go(n) {
    step = Math.max(0, Math.min(n, total));
    body.querySelectorAll('.quiz__step').forEach(function (s) {
      s.hidden = Number(s.getAttribute('data-step')) !== step;
    });
    var isFinal = step === total;
    finalBox.hidden = !isFinal;
    back.style.visibility = step === 0 ? 'hidden' : 'visible';
    count.textContent = isFinal ? 'Último passo' : 'Pergunta ' + (step + 1) + ' de ' + total;
    bar.style.width = Math.round(((step + 1) / (total + 1)) * 100) + '%';
    if (isFinal) { update(); }
    var focusEl = isFinal ? nameInput : body.querySelector('[data-step="' + step + '"] .opt');
    if (focusEl && window.matchMedia('(hover: hover)').matches) focusEl.focus();
    dlg.scrollTop = 0;
  }

  function lines() {
    var out = [];
    var nome = nameInput.value.trim();
    if (nome) out.push(['Nome', nome]);
    QUIZ.forEach(function (q) {
      var v = answers[q.id];
      if (Array.isArray(v)) v = v.join('; ');
      if (v) out.push([q.rotulo, v]);
    });
    return out;
  }

  function update() {
    var ls = lines();
    var texto = ABERTURA + '\n\n' + ls.map(function (l) { return '*' + l[0] + ':* ' + l[1]; }).join('\n');
    send.href = waLink(texto);

    // Prévia no formato do WhatsApp (sem HTML vindo do usuário)
    preview.textContent = '';
    var p0 = document.createElement('p');
    p0.textContent = ABERTURA;
    preview.appendChild(p0);
    ls.forEach(function (l) {
      var p = document.createElement('p');
      var b = document.createElement('b');
      b.textContent = l[0] + ': ';
      p.appendChild(b);
      p.appendChild(document.createTextNode(l[1]));
      preview.appendChild(p);
    });
  }

  nameInput.addEventListener('input', function () {
    if (nameInput.value.trim().length >= 2) err.hidden = true;
    update();
  });
  nameInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); send.click(); }
  });

  send.addEventListener('click', function (e) {
    if (nameInput.value.trim().length < 2) {
      e.preventDefault();
      err.hidden = false;
      nameInput.focus();
      return;
    }
    update();
    track('whatsapp_click', { cta_location: 'questionario' });
    track('quiz_submit', {
      cta_location: origem,
      objetivo: answers.objetivo || '',
      credito: answers.credito || '',
      valor: answers.valor || '',
      prazo: answers.prazo || ''
    });
  });

  function open(from) {
    origem = from || 'direto';
    go(step); // se fechou no meio, continua de onde parou
    if (!dlg.open) dlg.showModal();
    document.documentElement.classList.add('is-locked');
    track('quiz_open', { cta_location: origem });
  }

  function close() {
    if (dlg.open) dlg.close();
  }

  dlg.addEventListener('close', function () {
    document.documentElement.classList.remove('is-locked');
    if (location.hash === '#analise') history.replaceState(null, '', location.pathname + location.search);
  });
  // Clique fora da caixa fecha
  dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
  document.getElementById('quizClose').addEventListener('click', close);
  back.addEventListener('click', function () { go(step - 1); });

  document.querySelectorAll('.js-open-quiz').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      open(a.getAttribute('data-cta'));
    });
  });

  // Link direto para o questionário: .../rating-bancario/#analise (bom para bio e anúncios)
  function fromHash() { if (location.hash === '#analise') open('link-analise'); }
  window.addEventListener('hashchange', fromHash);
  fromHash();
})();
