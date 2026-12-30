(() => {
  'use strict';
  const $ = (id) => document.getElementById(id),
    view = $('view'),
    slug = location.pathname.split('/')[1],
    url = '/api/field?slug=' + encodeURIComponent(slug);
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  let lang = navigator.language.startsWith('ar') ? 'ar' : 'fr',
    spec,
    idx = -1,
    busy = false,
    done = false,
    consent = false,
    failed = false,
    token = crypto.randomUUID();
  const demo =
    location.pathname === '/atelier/enquete.html' &&
    new URLSearchParams(location.search).get('demo') === 'solar';
  const a = [],
    t = (fr, ar) => (lang === 'ar' ? ar : fr);
  const text = (x) => esc(x[lang]);
  function warn(m) {
    $('warn').textContent = m;
  }
  function render() {
    const ar = lang === 'ar',
      dir = ar ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    $('brand').textContent =
      innerWidth < 700
        ? 'ISCAE'
        : t(
            'Institut Supérieur de Comptabilité et d’Administration des Entreprises',
            'المعهد العالي للمحاسبة وإدارة المؤسسات',
          );
    $('sub').textContent = t('Projet de fin d’études · Banque & Assurance', 'مشروع تخرج · البنوك والتأمين');
    $('lang').textContent = t('العربية', 'Français');
    if (failed) {
      view.innerHTML =
        '<div class="surface-card mr-done"><h2>' +
        t('Questionnaire indisponible', 'الاستبيان غير متاح') +
        '</h2><p>' +
        t(
          'Vérifiez le lien, la connexion ou la période de collecte.',
          'تحقق من الرابط والاتصال وفترة استقبال الردود.',
        ) +
        '</p><button class="button button-primary" id="retry">' +
        t('Réessayer', 'إعادة المحاولة') +
        '</button></div>';
      $('retry').onclick = () => location.reload();
      return;
    }
    if (!spec) return;
    if (demo)
      $('sub').textContent = t(
        'Démonstration · Aucune réponse enregistrée',
        'معاينة تجريبية · لا تُحفظ الردود',
      );
    document.title = spec.name[lang] + ' · ' + t('Enquête', 'استبيان');
    const n = spec.questions.length,
      next = t('→', '←'),
      prev = t('←', '→');
    if (done) {
      view.innerHTML =
        '<section class="surface-card mr-done"><div class="visual-icon">✓</div><h1>' +
        t('Merci pour votre participation !', 'شكرًا لمشاركتك') +
        '</h1><p>' +
        (demo
          ? t('Aucune réponse enregistrée · ', 'لم تُحفظ أي إجابة · ')
          : t('Vos réponses ont été enregistrées pour ', 'حُفظت إجاباتك لمشروع ')) +
        text(spec.name) +
        '</p></section>';
      return;
    }
    if (idx < 0) {
      view.innerHTML = `<section class="hero-section"><div class="hero-copy"><span class="academic-badge">☀ &nbsp; ${t('Enquête de terrain · ISCAE', 'دراسة ميدانية · ISCAE')}</span><h1>${text(spec.title)}</h1><p class="hero-subtitle">${t('Nous étudions la faisabilité de cette offre en Mauritanie.', 'ندرس جدوى هذا العرض في موريتانيا.')} ${text(spec.intro)}</p><p class="hero-intro">${t('Vos réponses nous aideront à évaluer la demande, les usages et le budget des futurs utilisateurs. Ne saisissez ni nom ni coordonnées.', 'تساعدنا إجاباتك في تقدير الطلب واحتياجات المستخدمين وقدرتهم على الدفع. لا تذكر اسمك أو معلومات الاتصال بك.')}</p><div class="hero-meta"><span>▤ &nbsp; ${n} ${t('questions', 'سؤالًا')}</span><span>◷ &nbsp; ${t('Environ', 'حوالي')} ${Math.ceil(n / 5.5)} ${t('min', 'دقائق')}</span></div><button type="button" class="button button-primary hero-cta" id="start">${t('Commencer le questionnaire', 'ابدأ الاستبيان')} &nbsp; ${next}</button></div><div class="hero-visual"><div class="visual-orbit orbit-one"></div><div class="visual-orbit orbit-two"></div><div class="visual-card"><div class="visual-icon project-logo-wrap"><img src="${spec.logo === 'solar' ? '/atelier/iscae-solar-payg-logo.svg' : esc(spec.icon)}" alt=""></div><span>${text(spec.name)}</span><small>${t('Étude de faisabilité · Mauritanie', 'دراسة جدوى · موريتانيا')}</small></div><div class="visual-pulse">✓</div></div></section>`;
      $('start').onclick = () => move(0);
      return;
    }
    const q = spec.questions[idx],
      last = idx === n - 1,
      pct = Math.round(((idx + 1) * 100) / n),
      multi = q.type === 'multiple';
    const input =
      q.type === 'number'
        ? `<input id="answer" aria-labelledby="question" type="number" step="any" min="0" max="1000000000000" inputmode="decimal" value="${esc(a[idx])}" placeholder="${t('Saisir un nombre', 'أدخل رقمًا')}">`
        : q.type === 'text'
          ? `<textarea id="answer" aria-labelledby="question" rows="5" maxlength="600" placeholder="${t('Votre réponse', 'إجابتك')}">${esc(a[idx])}</textarea>`
          : '<div class="choices-grid">' +
            q.options
              .map(
                (o, i) =>
                  `<button class="choice-card" data-choice="${i}"><span class="choice-indicator"></span><span class="choice-label">${text(o)}</span></button>`,
              )
              .join('') +
            '</div>';
    view.innerHTML = `<section class="survey-flow"><div class="survey-topline"><div><span class="eyebrow">${t('Question', 'السؤال')} <bdi dir='ltr'>${idx + 1} / ${n}</bdi></span><strong>${pct}%</strong></div><span>${t('Progression', 'التقدم')}</span></div><div class="progress-track"><span style="width:${pct}%"></span></div><div class="surface-card question-card"><div class="question-card-head"><span class="question-number">${String(idx + 1).padStart(2, '0')}</span><div><span class="question-kicker">${text(spec.name)}</span><span class="question-badge ${q.required ? 'required' : 'optional'}">${q.required ? t('Obligatoire', 'إلزامي') : t('Facultatif', 'اختياري')}</span></div></div><h2 id="question">${text(q)}</h2>${multi ? '<p>' + t('Plusieurs choix possibles', 'يمكن اختيار أكثر من إجابة') + '</p>' : ''}${input}</div>
 ${last && !demo ? `<label class="mr-policy"><input type="checkbox" id="agree" ${consent ? 'checked' : ''}>${t('J’accepte l’utilisation de mes réponses par l’équipe du projet à des fins de recherche académique.', 'أوافق على استخدام فريق المشروع لإجاباتي لأغراض البحث الأكاديمي.')}</label>` : ''}<p class="mr-warn" role="alert" id="warn"></p>
 <div class="survey-navigation"><button class="button button-secondary" id="back">${prev} ${t('Précédent', 'السابق')}</button><button class="button button-primary" id="next">${last ? (demo ? t('Terminer', 'إنهاء') : t('Envoyer ✓', 'إرسال ✓')) : t('Suivant', 'التالي') + ' ' + next}</button></div><p class="privacy-note">${t('Participation volontaire · Aucune connexion requise', 'المشاركة طوعية ولا تتطلب تسجيل الدخول')}</p></section>`;
    const buttons = view.querySelectorAll('[data-choice]');
    function paint() {
      buttons.forEach((b, i) => {
        const on = multi ? !!a[idx]?.includes(i) : a[idx] === i;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('is-selected', on);
        b.firstChild.classList.toggle('is-selected', on);
        b.firstChild.textContent = on ? '✓' : '';
      });
    }
    paint();
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (busy) return;
          const v = a[idx] || [];
          a[idx] = multi ? (v.includes(i) ? v.filter((j) => j !== i) : v.concat(i)) : i;
          paint();
          warn('');
        }),
    );
    if ($('answer'))
      $('answer').oninput = (e) => {
        a[idx] = e.target.value;
        warn('');
      };
    if (last && !demo) $('agree').onchange = (e) => (consent = e.target.checked);
    $('back').onclick = () => move(idx - 1);
    $('next').onclick = async () => {
      if (busy) return;
      if ($('answer') && !$('answer').reportValidity()) return;
      let v = a[idx];
      if (v == null || (typeof v === 'string' && !v.trim()) || (multi && !v.length)) v = null;
      if (v === null && q.required)
        return warn(t('Veuillez répondre à cette question.', 'يرجى الإجابة عن السؤال.'));
      a[idx] = v !== null && q.type === 'number' ? Number(v) : v;
      if (!last) return move(idx + 1);
      if (demo) {
        done = true;
        render();
        window.scrollTo(0, 0);
        return;
      }
      if (!consent) return warn(t('Votre accord est nécessaire.', 'يرجى تأكيد الموافقة.'));
      if (a.every((x) => x === null))
        return warn(t('Donnez au moins une réponse.', 'أجب عن سؤال واحد على الأقل.'));
      busy = true;
      document.querySelectorAll('button,input,textarea').forEach((b) => (b.disabled = true));
      warn(t('Envoi…', 'جارٍ الإرسال…'));
      try {
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ edition: spec.edition, answers: a, consent, token }),
          signal: AbortSignal.timeout(25000),
        });
        if ([404, 409].includes(r.status))
          return warn(
            t(
              'Le formulaire a changé ou la collecte est suspendue. Rechargez la page avant de recommencer.',
              'تغيّر الاستبيان أو توقف الاستقبال. أعد تحميل الصفحة قبل المحاولة من جديد.',
            ),
          );
        if (!r.ok || !(await r.json()).ok) throw Error();
        done = true;
        render();
        window.scrollTo(0, 0);
      } catch {
        warn(
          t(
            'Envoi non confirmé. Vérifiez la connexion et réessayez.',
            'لم يتأكد الإرسال. تحقق من الاتصال وأعد المحاولة.',
          ),
        );
      } finally {
        busy = false;
        document.querySelectorAll('button,input,textarea').forEach((b) => (b.disabled = false));
      }
    };
  }
  function move(i) {
    if (!busy) {
      idx = i;
      render();
      window.scrollTo(0, 0);
      view.focus({ preventScroll: true });
    }
  }
  $('theme').onclick = () => {
    const h = document.documentElement;
    h.dataset.theme = h.dataset.theme === 'dark' ? 'light' : 'dark';
  };
  $('lang').onclick = () => {
    lang = t('ar', 'fr');
    render();
  };
  render();
  fetch(demo ? '/atelier/demo.json' : url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((s) => {
      if (!s.questions?.length) throw Error();
      spec = s;
      render();
    })
    .catch(() => {
      failed = true;
      render();
    });
})();
