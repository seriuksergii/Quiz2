(function () {
  'use strict';

  var QUESTIONS = [
    {
      id: 'status',
      short: 'Статус',
      chip: 'Про вас',
      accent: 'lime',
      title: 'Ви зараз шукаєте роботу?',
      options: [
        'Так, активно шукаю',
        'Працюю, але хочу змінити роботу',
        'Шукаю додатковий заробіток',
        'Розглядаю нові пропозиції'
      ]
    },
    {
      id: 'format',
      short: 'Формат',
      chip: 'Формат роботи',
      accent: 'peach',
      title: 'Який формат роботи вам підходить?',
      options: [
        'Дистанційна робота',
        'Робота в офісі',
        'Гібридний формат',
        'Розгляну будь-які варіанти'
      ]
    },
    {
      id: 'experience',
      short: 'Досвід',
      chip: 'Досвід',
      accent: 'peri',
      title: 'Який у вас досвід роботи?',
      options: [
        'Без досвіду',
        'До 1 року',
        'Від 1 до 3 років',
        'Понад 3 роки'
      ]
    },
    {
      id: 'schedule',
      short: 'Графік',
      chip: 'Графік',
      accent: 'lime',
      title: 'Який графік вам підходить?',
      options: [
        'Повний робочий день',
        'Неповний робочий день',
        'Вільний графік',
        'Робота за змінами'
      ]
    },
    {
      id: 'field',
      short: 'Сфера',
      chip: 'Інтереси',
      accent: 'peach',
      title: 'Яка сфера вам цікава?',
      options: [
        'Робота з клієнтами',
        'Продажі та маркетинг',
        'IT і Digital',
        'Адміністративна робота',
        'Логістика та виробництво',
        'Розгляну будь-які пропозиції'
      ]
    },
    {
      id: 'income',
      short: 'Дохід',
      chip: 'Очікування',
      accent: 'peri',
      title: 'На який дохід ви розраховуєте?',
      options: [
        'До $500 на місяць',
        '$500–1 000',
        '$1 000–2 000',
        'Понад $2 000'
      ]
    },
    {
      id: 'start',
      short: 'Старт',
      chip: 'Терміни',
      accent: 'lime',
      title: 'Коли ви готові розпочати роботу?',
      options: [
        'Вже сьогодні',
        'Протягом тижня',
        'Протягом місяця',
        'Поки вивчаю пропозиції'
      ]
    }
  ];
  var TOTAL = QUESTIONS.length;
  var ICON_CHECK = '<svg class="ico" aria-hidden="true"><use href="#i-check"/></svg>';
  var CONFETTI_COLORS = ['#D8F651', '#FF6B3D', '#CDD9FF', '#151612', '#FFD34D'];
  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(value) { return String(value).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function focusEl(el) { if (el) el.focus({ preventScroll: true }); }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var els = {
    views: {
      intro: $('#view-intro'),
      quiz: $('#view-quiz'),
      form: $('#view-form'),
      success: $('#view-success')
    },
    brand: $('#brand-link'),
    start: $('#start-btn'),
    heroTitle: $('#hero-title'),

    profilePct: $('#profile-pct'),
    profileBar: $('#profile-bar'),
    profileSub: $('#profile-sub'),
    profileList: $('#profile-list'),

    qCard: $('.question-card'),
    qStage: $('#q-stage'),
    qNext: $('#quiz-next'),
    qNextLabel: $('#quiz-next-label'),
    qBack: $('#quiz-back'),
    offer: $('#money-offer'),
    offerClose: $('#offer-close'),
    offerButton: $('#offer-button'),
    offerStatus: $('#offer-status'),

    finalTitle: $('#final-title'),
    summaryList: $('#summary-list'),
    editBtn: $('#edit-answers'),

    form: $('#lead-form'),
    name: $('#f-name'),
    phone: $('#f-phone'),
    telegram: $('#f-telegram'),
    consent: $('#f-consent'),
    formError: $('#form-error'),
    submit: $('#submit-btn'),
    submitLabel: $('#submit-label'),

    successTitle: $('#success-title'),
    successName: $('#success-name'),
    successContact: $('.success-contact'),
    successContactText: $('#success-contact-text'),
    successAnswers: $('#success-answers'),
    restart: $('#restart-btn'),
    confetti: $('#confetti')
  };

  ['name', 'phone', 'telegram', 'consent'].forEach(function (key) {
    els[key + 'Field'] = $('.field[data-field="' + key + '"]');
    els[key + 'Error'] = $('#err-' + key);
  });

  var state = {
    view: 'intro',
    step: 0,
    answers: new Array(TOTAL).fill(null),
    name: '',
    phone: '',
    telegram: '',
    sending: false
  };

  var advanceTimer = 0;
  var navTimer = 0;
  var busy = false;
  var offerShown = false;
  var offerDismissed = false;

  function syncOffer() {
    if (!offerShown && state.step >= 2 && answeredCount() >= 2) offerShown = true;
    els.offer.hidden = !offerShown || offerDismissed;
  }

  function dismissOffer() {
    var restoreFocus = els.offer.contains(document.activeElement);
    offerDismissed = true;
    els.offer.hidden = true;
    if (restoreFocus) focusEl($('.q-title', els.qStage));
  }

  els.offerClose.addEventListener('click', dismissOffer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.view === 'quiz' && !els.offer.hidden) {
      e.preventDefault();
      dismissOffer();
    }
  });
  els.offerButton.addEventListener('click', function () {
    clearAdvance();
    var url = (document.body.dataset.offerUrl || '').trim();
    if (url) {
      try {
        var target = new URL(url, window.location.href);
        if (target.protocol === 'https:' || target.protocol === 'http:') {
          window.open(target.href, '_blank', 'noopener,noreferrer');
          return;
        }
      } catch (e) {}
    }
    els.offerStatus.hidden = false;
    els.offerStatus.textContent = 'Посилання на пропозицію поки не підключено. Продовжуйте підбір роботи.';
  });

  /* ---------- Таймери та переходи ---------- */

  function clearAdvance() {
    if (advanceTimer) {
      window.clearTimeout(advanceTimer);
      advanceTimer = 0;
    }
  }

  function cancelNav() {
    if (navTimer) {
      window.clearTimeout(navTimer);
      navTimer = 0;
    }
    busy = false;
    els.qCard.classList.remove('is-busy');
    els.qStage.classList.remove('leave', 'leave-back', 'enter', 'enter-back');
  }

  function showView(name) {
    cancelNav();
    clearAdvance();
    state.view = name;
    if (name !== 'quiz' && offerShown) {
      offerDismissed = true;
      els.offer.hidden = true;
    }
    document.body.dataset.view = name;
    Object.keys(els.views).forEach(function (key) {
      els.views[key].hidden = key !== name;
    });
    window.scrollTo(0, 0);
  }

  function scrollQuizTop() {
    var top = els.views.quiz.getBoundingClientRect().top + window.pageYOffset - 8;
    if (Math.abs(window.pageYOffset - Math.max(0, top)) > 36) {
      window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
  }

  /* ---------- Профіль ---------- */

  function answeredCount() {
    return state.answers.reduce(function (n, a) { return n + (a !== null ? 1 : 0); }, 0);
  }

  function renderProfile() {
    var done = answeredCount();
    var pct = Math.round((done / TOTAL) * 100);
    els.profilePct.textContent = pct + '%';
    els.profileSub.textContent = done === TOTAL
      ? 'Профіль готовий — залишився останній крок'
      : 'Заповнено ' + done + ' із ' + TOTAL;
    els.profileBar.setAttribute('aria-valuenow', String(done));
    Array.prototype.forEach.call(els.profileBar.children, function (seg, i) {
      seg.classList.toggle('is-on', i < done);
    });
    els.profileList.innerHTML = QUESTIONS.map(function (q, i) {
      var a = state.answers[i];
      var filled = a !== null;
      return '<li class="profile-row' + (filled ? ' is-filled' : '') + '">' +
        '<span class="profile-ic" aria-hidden="true">' + (filled ? ICON_CHECK : '') + '</span>' +
        '<span class="profile-body">' +
          '<span class="profile-key">' + esc(q.short) + '</span>' +
          '<span class="profile-val">' + (filled ? esc(q.options[a]) : '—') + '</span>' +
        '</span>' +
      '</li>';
    }).join('');
  }

  /* ---------- Питання ---------- */

  function questionHTML(q, idx, selected) {
    var options = q.options.map(function (label, i) {
      var checked = selected === i;
      return '<label class="option' + (checked ? ' is-selected' : '') + '" style="--i:' + i + '">' +
        '<input class="option-input" type="radio" name="q-' + q.id + '" value="' + i + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="option-num" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="option-text">' + esc(label) + '</span>' +
        '<span class="option-check" aria-hidden="true">' + ICON_CHECK + '</span>' +
      '</label>';
    }).join('');

    return '<span class="q-watermark" aria-hidden="true">' + pad2(idx + 1) + '</span>' +
      '<div class="q-top">' +
        '<span class="q-chip q-chip--' + q.accent + '">' + esc(q.chip) + '</span>' +
        '<span class="q-progress">Питання ' + (idx + 1) + ' із ' + TOTAL + '</span>' +
      '</div>' +
      '<h2 class="q-title" id="q-title" tabindex="-1">' + esc(q.title) + '</h2>' +
      '<p class="q-hint">Виберіть один варіант' +
        '<span class="q-keys" aria-hidden="true">клавіші 1–' + q.options.length + '</span>' +
      '</p>' +
      '<div class="q-options" role="radiogroup" aria-labelledby="q-title">' + options + '</div>';
  }

  function paintQuestion(idx) {
    var q = QUESTIONS[idx];
    els.qStage.innerHTML = questionHTML(q, idx, state.answers[idx]);
    els.qNext.disabled = state.answers[idx] === null;
    els.qNextLabel.textContent = idx === TOTAL - 1 ? 'Завершити' : 'Далі';
    syncOffer();
    focusEl($('.q-title', els.qStage));
  }

  function goToStep(target, dir) {
    clearAdvance();
    cancelNav();
    var safeTarget = Math.max(0, Math.min(TOTAL - 1, target));

    if (reduceMotion.matches) {
      state.step = safeTarget;
      paintQuestion(safeTarget);
      scrollQuizTop();
      return;
    }

    busy = true;
    els.qCard.classList.add('is-busy');
    els.qStage.classList.add(dir === 'back' ? 'leave-back' : 'leave');
    navTimer = window.setTimeout(function () {
      navTimer = 0;
      els.qStage.classList.remove('leave', 'leave-back');
      state.step = safeTarget;
      paintQuestion(safeTarget);
      els.qStage.classList.add(dir === 'back' ? 'enter-back' : 'enter');
      void els.qStage.offsetWidth;
      els.qStage.classList.remove('enter-back', 'enter');
      els.qCard.classList.remove('is-busy');
      busy = false;
      scrollQuizTop();
    }, 170);
  }

  function openQuiz() {
    clearAdvance();
    var first = state.answers.indexOf(null);
    if (first === -1) {
      showForm();
      return;
    }
    state.step = first;
    showView('quiz');
    paintQuestion(first);
    renderProfile();
  }

  function advance() {
    if (busy || state.answers[state.step] === null) return;
    clearAdvance();
    if (state.step === TOTAL - 1) {
      showForm();
      return;
    }
    goToStep(state.step + 1, 'forward');
  }

  function prev() {
    clearAdvance();
    if (busy) return;
    if (state.step === 0) {
      showView('intro');
      focusEl(els.heroTitle);
      return;
    }
    goToStep(state.step - 1, 'back');
  }

  els.qStage.addEventListener('change', function (e) {
    var input = e.target;
    if (!input.classList || !input.classList.contains('option-input')) return;
    var idx = Number(input.value);
    if (isNaN(idx)) return;
    state.answers[state.step] = idx;
    $$('.option', els.qStage).forEach(function (opt) {
      opt.classList.toggle('is-selected', opt.contains(input));
    });
    els.qNext.disabled = false;
    renderProfile();
    if (!reduceMotion.matches) {
      clearAdvance();
      advanceTimer = window.setTimeout(function () {
        advanceTimer = 0;
        advance();
      }, 500);
    }
  });

  els.start.addEventListener('click', openQuiz);
  els.qNext.addEventListener('click', advance);
  els.qBack.addEventListener('click', prev);

  els.brand.addEventListener('click', function (e) {
    e.preventDefault();
    if (state.view === 'success') {
      restart();
      return;
    }
    if (state.view === 'intro') {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      return;
    }
    clearAdvance();
    showView('intro');
    focusEl(els.heroTitle);
  });

  document.addEventListener('keydown', function (e) {
    if (state.view !== 'quiz' || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    var target = e.target;
    var tag = target && target.tagName;

    if (/^[1-9]$/.test(e.key)) {
      var inputs = $$('.option-input', els.qStage);
      var idx = Number(e.key) - 1;
      if (inputs[idx]) {
        e.preventDefault();
        inputs[idx].click();
      }
      return;
    }

    if (e.key === 'Enter') {
      if (tag === 'BUTTON' || tag === 'A') return;
      if (!els.qNext.disabled) {
        e.preventDefault();
        advance();
      }
    }
  });

  /* ---------- Фінальний екран ---------- */

  function renderSummary() {
    els.summaryList.innerHTML = QUESTIONS.map(function (q, i) {
      var a = state.answers[i];
      return '<li class="summary-row">' +
        '<span class="summary-check" aria-hidden="true">' + ICON_CHECK + '</span>' +
        '<span class="summary-body">' +
          '<span class="summary-key">' + esc(q.short) + '</span>' +
          '<span class="summary-val">' + esc(a !== null ? q.options[a] : '—') + '</span>' +
        '</span>' +
      '</li>';
    }).join('');
  }

  function showForm() {
    clearAdvance();
    cancelNav();
    var first = state.answers.indexOf(null);
    if (first !== -1) {
      state.step = first;
      showView('quiz');
      paintQuestion(first);
      renderProfile();
      return;
    }
    renderSummary();
    els.formError.hidden = true;
    showView('form');
    focusEl(els.finalTitle);
  }

  els.editBtn.addEventListener('click', function () {
    clearAdvance();
    state.step = 0;
    showView('quiz');
    paintQuestion(0);
    renderProfile();
  });

  /* ---------- Форма ---------- */

  function formatPhone(value) {
    var raw = String(value || '');
    var digits = raw.replace(/\D/g, '');
    if (!digits) return '';

    if (digits.indexOf('380') !== 0) {
      if (digits.charAt(0) === '0') digits = '380' + digits.slice(1);
      else if (digits.indexOf('80') === 0) digits = '380' + digits.slice(2);
    }

    if (digits.indexOf('380') === 0) {
      digits = digits.slice(0, 12);
      var out = '+380';
      if (digits.length > 3) out += ' (' + digits.slice(3, 5);
      if (digits.length >= 6) out += ') ' + digits.slice(5, 8);
      if (digits.length >= 9) out += '-' + digits.slice(8, 10);
      if (digits.length >= 11) out += '-' + digits.slice(10, 12);
      return out;
    }

    return '+' + digits.slice(0, 15);
  }

  function normalizeTelegram(value) {
    var v = String(value || '').trim();
    if (!v) return '';
    v = v
      .replace(/^(?:https?:\/\/)?(?:t\.me|telegram\.me)\//i, '')
      .replace(/^@+/, '')
      .replace(/\/+$/, '');
    return v ? '@' + v : '';
  }

  var validators = {
    name: function () {
      var v = els.name.value.trim().replace(/\s+/g, ' ');
      if (!v) return 'Вкажіть ім\u2019я';
      if (v.length < 2) return 'Ім\u2019я має бути не коротшим за 2 символи';
      return '';
    },
    phone: function () {
      var digits = els.phone.value.replace(/\D/g, '');
      if (!digits) return 'Введіть номер телефону';
      if (digits.indexOf('380') !== 0) return 'Введіть український номер: +380 (99) 123-45-67';
      if (digits.length !== 12) return 'Введіть номер повністю: +380 (99) 123-45-67';
      return '';
    },
    telegram: function () {
      var v = normalizeTelegram(els.telegram.value);
      if (!v) return '';
      if (!/^@[A-Za-z0-9_]{4,32}$/.test(v)) return 'Нік — латиниця, цифри та _, від 4 символів';
      return '';
    },
    consent: function () {
      return els.consent.checked ? '' : 'Позначте згоду на обробку даних';
    }
  };

  function setFieldError(key, msg) {
    var field = els[key + 'Field'];
    var err = els[key + 'Error'];
    var control = key === 'consent' ? els.consent : els[key];
    field.classList.toggle('has-error', !!msg);
    err.hidden = !msg;
    $('span', err).textContent = msg || '';
    control.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function clearFieldError(key) {
    if (els[key + 'Field'].classList.contains('has-error')) setFieldError(key, '');
    els.formError.hidden = true;
  }

  function focusField(key) {
    (key === 'consent' ? els.consent : els[key]).focus();
  }

  els.name.addEventListener('input', function () { clearFieldError('name'); });
  els.phone.addEventListener('input', function () {
    var next = formatPhone(els.phone.value);
    if (next !== els.phone.value) els.phone.value = next;
    clearFieldError('phone');
  });
  els.telegram.addEventListener('input', function () { clearFieldError('telegram'); });
  els.telegram.addEventListener('blur', function () {
    var norm = normalizeTelegram(els.telegram.value);
    if (norm && /^@[A-Za-z0-9_]{4,32}$/.test(norm)) els.telegram.value = norm;
  });
  els.consent.addEventListener('change', function () { clearFieldError('consent'); });

  function setSending(on) {
    state.sending = on;
    els.submit.disabled = on;
    els.submit.classList.toggle('is-loading', on);
    els.submit.setAttribute('aria-busy', on ? 'true' : 'false');
    els.submitLabel.textContent = on ? 'Надсилаємо…' : 'Отримати пропозиції';
  }

  els.form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (state.sending) return;
    els.formError.hidden = true;

    var firstBad = '';
    ['name', 'phone', 'telegram', 'consent'].forEach(function (key) {
      var msg = validators[key]();
      setFieldError(key, msg);
      if (msg && !firstBad) firstBad = key;
    });
    if (firstBad) {
      focusField(firstBad);
      return;
    }

    var payload = {
      name: els.name.value.trim().replace(/\s+/g, ' '),
      phone: els.phone.value.trim(),
      telegram: normalizeTelegram(els.telegram.value),
      consent: true,
      answers: QUESTIONS.map(function (q, i) {
        return {
          id: q.id,
          question: q.title,
          answer: state.answers[i] !== null ? q.options[state.answers[i]] : null
        };
      })
    };

    setSending(true);
    var endpoint = (document.body.dataset.endpoint || '').trim();
    var request = endpoint
      ? fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
        })
      : new Promise(function (resolve) { window.setTimeout(resolve, 650); });

    request.then(function () {
      state.name = payload.name;
      state.phone = payload.phone;
      state.telegram = payload.telegram;
      window.dispatchEvent(new CustomEvent('quiz:submit', { detail: payload }));
      showSuccess();
    }).catch(function () {
      els.formError.hidden = false;
      $('span', els.formError).textContent = 'Не вдалося надіслати заявку. Перевірте з\u2019єднання та спробуйте ще раз.';
    }).then(function () {
      setSending(false);
    });
  });

  /* ---------- Успіх ---------- */

  function launchConfetti() {
    var box = els.confetti;
    box.innerHTML = '';
    if (reduceMotion.matches) return;

    var html = '';
    for (var i = 0; i < 24; i++) {
      var left = ((i * 4.3 + (i % 3) * 2.7) % 94) + 3;
      var color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      var delay = ((i % 6) * 0.045).toFixed(2);
      var rot = (i % 2 ? 1 : -1) * (150 + i * 13);
      var x = (i % 2 ? 1 : -1) * (12 + (i % 5) * 14);
      var w = 7 + (i % 3) * 2;
      var h = 10 + (i % 2) * 6;
      var rad = i % 4 === 0 ? '50%' : '3px';
      html += '<i style="left:' + left + '%;background:' + color + ';--d:' + delay + 's;--r:' + rot +
        'deg;--x:' + x + 'px;--w:' + w + 'px;--h:' + h + 'px;--rad:' + rad + '"></i>';
    }
    box.innerHTML = html;
    window.setTimeout(function () { box.innerHTML = ''; }, 2800);
  }

  function showSuccess() {
    els.successName.textContent = state.name;
    els.successContactText.textContent = state.telegram
      ? state.phone + ' · Telegram ' + state.telegram
      : state.phone;
    els.successAnswers.innerHTML = QUESTIONS.map(function (q, i) {
      var a = state.answers[i];
      return '<span class="answer-chip">' + esc(a !== null ? q.options[a] : '—') + '</span>';
    }).join('');
    showView('success');
    launchConfetti();
    focusEl(els.successTitle);
  }

  function restart() {
    state.answers = new Array(TOTAL).fill(null);
    state.step = 0;
    state.name = '';
    state.phone = '';
    state.telegram = '';
    els.form.reset();
    ['name', 'phone', 'telegram', 'consent'].forEach(function (key) { setFieldError(key, ''); });
    els.formError.hidden = true;
    els.confetti.innerHTML = '';
    showView('intro');
    renderProfile();
    focusEl(els.heroTitle);
  }

  els.restart.addEventListener('click', restart);

  /* ---------- Старт ---------- */

  document.body.dataset.view = 'intro';
  renderProfile();
})();
