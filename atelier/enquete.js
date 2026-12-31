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
  let email = '',
    portalReady;
  let lang = navigator.language.startsWith('ar') ? 'ar' : 'fr',
    spec,
    idx = -1,
    busy = false,
    done = false,
    previous = null,
    savedEmail = false,
    originalQuestions,
    originalEdition,
    previousIndex = -1,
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
  const needsEmail = () => spec.email && !savedEmail;
  let startRequest,
    expiryTimer,
    clockOffset = 0,
    receiptActive = false;
  const receipt = crypto.randomUUID();
  const allowed = () =>
    (!done || spec.once || receiptActive) &&
    !!(spec.editable ?? spec.once) &&
    (!spec.until || Date.parse(spec.until) > Date.now() + clockOffset);
  const editText = () =>
    t(
      'Vous pouvez modifier vos réponses sans ajouter de nouvelle participation.',
      'يمكنك تعديل إجاباتك دون إضافة رد جديد.',
    );
  const closedText = () =>
    t('Votre réponse est enregistrée. La modification est fermée.', 'حُفظت إجاباتك وانتهت إمكانية تعديلها.');
  function lockEditing() {
    spec.editable = false;
    if (previous && !done) {
      a.length = 0;
      email = '';
      spec.questions = originalQuestions;
      previous = null;
      savedEmail = false;
      idx = -1;
      spec.previous = true;
      done = false;
    }
    if (done || idx < 0) render();
  }
  function setPolicy(data) {
    if (data.now) clockOffset = data.now - Date.now();
    if (typeof data.editable === 'boolean') spec.editable = data.editable;
    if ('until' in data) spec.until = data.until;
    clearTimeout(expiryTimer);
    if (spec.until && spec.editable) {
      const check = () => {
        const left = Date.parse(spec.until) - Date.now() - clockOffset;
        if (left <= 0) {
          if (busy) expiryTimer = setTimeout(check, 500);
          else lockEditing();
        } else expiryTimer = setTimeout(check, Math.min(left + 10, 2147483646));
      };
      check();
    }
  }
  const data = () => ({ edition: spec.edition, once: !!spec.once, emailRequired: !!spec.email });
  const post = (body) =>
    fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data(), ...body }),
      signal: AbortSignal.timeout(25000),
    });
  async function resume() {
    if (busy) return;
    busy = true;
    $('revise').disabled = true;
    warn(t('Chargement…', 'جارٍ استرجاع إجاباتك…'));
    try {
      const r = await post({ action: 'resume', receipt });
      if (r.status === 423) return lockEditing();
      if (!r.ok) throw Error();
      const entry = await r.json();
      if (!entry.previous || !entry.questions?.length || entry.questions.length !== entry.answers?.length)
        throw Error();
      setPolicy(entry);
      previous = entry.previous;
      originalEdition = entry.original;
      savedEmail = entry.hasEmail;
      a.splice(0, a.length, ...entry.answers);
      email = '';
      token = crypto.randomUUID();
      spec.questions = entry.questions;
      done = false;
      busy = false;
      move(0);
    } catch {
      warn(
        t(
          'Impossible de rouvrir la réponse. Actualisez la page.',
          'تعذر استرجاع الرد. حدّث الصفحة وأعد المحاولة.',
        ),
      );
    } finally {
      busy = false;
      if ($('revise')) $('revise').disabled = false;
    }
  }
  function durationLabel() {
    const minutes = spec.minutes ?? Math.ceil(spec.questions.length / 5.5);
    if (lang !== 'ar') return 'Environ ' + minutes + ' min';
    if (minutes === 1) return 'حوالي دقيقة واحدة';
    if (minutes === 2) return 'حوالي دقيقتين';
    return 'حوالي ' + minutes + (minutes % 100 >= 3 && minutes % 100 <= 10 ? ' دقائق' : ' دقيقة');
  }
  function progressNote(n) {
    if (previous) return t('Mise à jour de votre réponse', 'مراجعة إجاباتك');
    if (idx === n - 1) return t('Dernière question', 'السؤال الأخير');
    if (idx === 0) return t('Bienvenue à bord', 'مرحبًا بيك، رأيك يهمّنا');
    if (n - idx === 2) return t('Encore deux questions', 'بقي سؤالان فقط');
    if (idx / n >= 0.75) return t('Encore un petit effort', 'ما بقى إلّا اشويّ');
    if (idx === Math.floor(n / 2)) return t('À mi-parcours', 'وصلت إلى المنتصف');
    if (idx / n > 0.5) return t('Plus de la moitié du parcours', 'تجاوزت منتصف الاستبيان');
    if (idx / n >= 0.25) return t('Merci de prendre le temps', 'يعطيك الصحّة على وقتك');
    return t('À votre rythme', 'خذ وقتك في الإجابة');
  }
  function landscape(n) {
    const i = Math.min(4, Math.floor((idx * 5) / n));
    const name = [
      t('La côte de Nouakchott', 'شاطئ نواكشوط'),
      t('Les dunes de l’Adrar', 'كثبان آدرار'),
      t('Les palmiers de Terjit', 'نخيل ترجيت'),
      t('La vieille ville de Chinguetti', 'شنقيط القديمة'),
      t('Le fleuve à Rosso', 'ضفة النهر في روصو'),
    ][i];
    const palm =
      '<path d="M100 63Q103 47 97 29M97 29Q84 19 77 34Q89 26 97 29Q102 14 114 19Q103 21 97 29Q110 23 119 36Q106 28 97 29Q90 28 88 42Q93 32 97 29Q112 31 109 43Q105 35 97 29Q85 15 89 13Q96 15 97 29" fill="#213e40" stroke="#213e40" stroke-width="2"/>';
    const boat =
      '<path d="M45 51Q77 56 113 47L103 58H56Z" fill="#c75e3b"/><path d="M50 54Q79 58 109 51" stroke="#ffce75" fill="none" stroke-width="2"/><path d="M84 50V16L63 47Z" fill="#fff0bd"/><path d="M86 49V23L100 45Z" fill="#e7b060"/>';
    const tower =
      '<path fill="#d88d46" d="M56 60V42H77V14H80V17H85V14H89V17H94V14H98V45H120V64Z"/><path d="M97 17L106 22V60H97ZM76 42H98V45H76Z" fill="#97502c"/><path d="M85 27V34M90 27V34M86 61V52Q88 48 90 52V61" stroke="#613e2e" stroke-width="3"/>';
    const water = i === 0 || i === 4;
    return `<div class="mr-journey"><span>${name}</span><svg viewBox="0 0 148 74" aria-hidden="true">
      <circle cx="${112 - 14 * i}" cy="${21 + Math.abs(i - 2) * 5}" r="14" fill="#ffce75"/>
      <path d="M0 64Q34 27 77 43T154 25V76H0" fill="#439a8b"/>
      ${water ? '<path fill="#52b6b1" d="M0 49Q37 46 85 49T150 41V74H0Z"/>' : '<path fill="#edbc72" d="M0 70Q35 57 84 43Q121 27 150 51V76H0Z"/>'}
      ${[boat, '<path fill="#be7447" d="M24 71Q64 52 85 30Q113 52 149 48V74Z"/><path fill="#ffdc93" d="M0 65Q47 50 85 30Q78 38 63 66Z"/>', palm + '<g transform="translate(-10,21) scale(.68)">' + palm + '</g>', tower, '<g transform="translate(70,13) scale(.7)">' + palm + '</g><g transform="translate(-10 19) scale(.74)">' + boat + '</g>'][i]}
      <path fill="${water ? '#218889' : '#b86b3f'}" d="M0 70Q56 51 94 61T155 54V76H0Z"/>
      <path d="M36 24q5 -2 8 2q2 -5 7 -5m-26 9q4 -2 6 1q1 -4 5 -4" fill="none" stroke="#fff2d3" stroke-width="1.5" stroke-linecap="round"/>
      </svg></div>`;
  }
  function finish() {
    const heading = demo
      ? t('Merci d’avoir essayé le questionnaire', 'شكرًا لتجربة الاستبيان')
      : previous
        ? t('Merci pour votre mise à jour', 'شكرًا لتحديث إجاباتك')
        : t('Merci pour votre participation', 'شكرًا لوقتك ومشاركتك');
    const state = demo
      ? t('Aperçu · Aucune réponse enregistrée', 'معاينة تجريبية · لم تُحفظ أي إجابة')
      : previous
        ? t('Modifications enregistrées', 'حُفظت تعديلاتك')
        : t('Réponse enregistrée', 'تم استلام إجاباتك');
    const note = demo
      ? t(
          'Cette démonstration est terminée. Aucune donnée n’a été envoyée à l’équipe.',
          'انتهت المعاينة دون إرسال أي بيانات إلى فريق البحث.',
        )
      : previous
        ? t(
            'Vos corrections ont été prises en compte. Votre participation reste comptée une seule fois.',
            'اعتمدنا التعديلات على ردّك الأصلي. وستُحتسب مشاركتك مرة واحدة فقط.',
          )
        : t(
            'Votre contribution nous aide à mieux comprendre les besoins en Mauritanie et à évaluer la faisabilité de ce projet.',
            'تساعدنا إجاباتك على فهم احتياجات الناس في موريتانيا وتقييم جدوى هذا المشروع.',
          );
    view.innerHTML = `<section class="surface-card mr-done mr-thanks" aria-labelledby="thanks-heading">
      <div class="thanks-sky" aria-hidden="true">
      <svg viewBox="0 0 600 132" preserveAspectRatio="none" width="600" height="132">
        <path fill="#237f81" d="M0 41Q85 37 218 96T600 34V132H0Z"/>
        <path fill="#eaba73" d="M0 110Q114 63 265 105T600 50V132H0Z"/>
        <path fill="#155664" d="M0 69Q93 72 230 109T600 75V132H0Z"/>
        <path fill="var(--panel)" d="M0 92Q300 159 600 92V136H0Z"/>
      </svg>
      <svg class="thanks-seal" viewBox="0 0 150 118" width="150" height="118" fill="none" stroke-linecap="round">
        <g stroke="#ffe0a4" stroke-width="2"><path d="m21 35 6 6m96 0 6-6M46 16l3 7m52 0 3-7M75 9v8M13 69h8m108 0h8"/></g>
        <circle cx="75" cy="68" r="43" fill="#fbefd8" stroke="#f7c77d" stroke-width="3"/>
        <circle cx="75" cy="68" r="34" fill="#08766a"/>
        <path class="thanks-check" d="m58 68 11 11 23-24" stroke="white" stroke-width="6" stroke-linejoin="round" pathLength="1"/>
      </svg></div>
      <div class="thanks-copy"><span class="thanks-state" role="status">${state}</span>
      <h1 tabindex="-1" id="thanks-heading">${heading}</h1><p>${note}</p>
      <div class="thanks-team"><small>${t('Avec la gratitude de l’équipe de recherche', 'مع خالص التقدير من فريق البحث')}</small><strong>${text(spec.name)}</strong></div>
      ${allowed() && !demo ? `<p class="mr-edit-note">${editText()}</p><button class="button button-primary" id="revise">${t('Modifier mes réponses', 'تعديل إجاباتي')}</button><p id="warn" role="status"></p>` : ''}
      </div></section>`;
    if ($('revise')) $('revise').onclick = resume;
  }
  function showReceipt() {
    done = true;
    render();
    window.scrollTo(0, 0);
    $('thanks-heading').focus({ preventScroll: true });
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
    const dark = document.documentElement.dataset.theme === 'dark';
    const hint = dark ? t('Mode clair', 'الوضع الفاتح') : t('Mode sombre', 'الوضع الداكن');
    $('theme').setAttribute('aria-label', hint);
    $('theme').title = hint;
    $('theme').innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (dark
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5L20 20M4 20l1.5-1.5M18.5 5.5L20 4"/>'
        : '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>') +
      '</svg><span>' +
      hint +
      '</span>';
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
    if (done) return finish();
    if (idx < 0) {
      const returning = spec.previous;
      const heroIcon = spec.logo === 'solar' ? '/atelier/iscae-solar-payg-logo.svg' : esc(spec.icon);
      const crest = `<svg class="mr-landscape" viewBox="0 0 480 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="390" cy="93" r="34" fill="#ffd285"/>
        <g fill="none" stroke="#a7ede3" stroke-width="1.1" opacity=".34">
          <path d="M-28 165 Q210 12 540 155"/><path d="M-22 174 Q222 18 545 170"/>
          <path d="M-50 73 Q166 180 535 28"/><path d="M-40 88 Q177 187 560 31"/>
        </g>
        <path fill="#4d9fa3" d="M0 209Q91 165 197 228T480 190V340H0Z"/>
        <path fill="#e9b568" d="M0 255Q150 306 328 228T500 250V340H0Z"/>
        <path fill="#227a80" d="M0 210Q105 217 234 270T480 259V340H0Z"/>
        <path fill="#0d505e" d="M0 300Q130 324 298 274T480 237V340H0Z"/>
        <path d="M0 303Q130 327 298 277T480 240" fill="none" stroke="#ffda8c" stroke-width="2"/>
      </svg>`;
      view.innerHTML = `<section class="hero-section">
        <div class="hero-copy"><span class="academic-badge"><i></i>${t('Enquête de terrain · ISCAE', 'دراسة ميدانية · ISCAE')}</span>
        <h1>${text(spec.title)}</h1>
        ${
          returning
            ? `<div class="mr-return"><b>✓ ${t('Réponse déjà enregistrée', 'سبق أن أرسلت إجاباتك')}</b>
        <p>${allowed() ? editText() : closedText()}</p></div>
        ${allowed() ? `<button id="revise" class="button button-primary hero-cta">${t('Modifier mes réponses', 'تعديل إجاباتي')} ${next}</button><p id="warn" role="status"></p>` : ''}`
            : `<p class="hero-subtitle">${text(spec.intro)}</p>
        <div class="hero-meta"><span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 5h14M8 12h14M8 19h14M2 5h2M2 12h2M2 19h2"/></svg>${n} ${t('questions', 'سؤالًا')}</span>
        <span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg><bdi id="estimatedTime">${durationLabel()}</bdi></span></div>
        ${!demo && (spec.once || allowed()) ? `<p class="mr-policy">${spec.once ? t('Une seule participation. ', 'مشاركة واحدة فقط. ') : ''}${allowed() ? editText() : t('Envoi définitif.', 'الإرسال نهائي.')}</p>` : ''}
        ${spec.email ? `<p class="mr-policy">${t('E-mail requis à la fin, visible uniquement du superviseur principal.', 'البريد الإلكتروني مطلوب في النهاية ويظهر للمشرف الرئيسي فقط.')}</p>` : ''}
        <button type="button" class="button button-primary hero-cta" id="start">${t('Commencer le questionnaire', 'ابدأ الاستبيان')} <span>${next}</span></button>
        <p class="hero-intro">${t('Cette étude évalue la demande en Mauritanie. Vos réponses servent à la recherche universitaire. Évitez les coordonnées dans les textes libres.', 'تساعدنا إجاباتك في دراسة الطلب في موريتانيا لأغراض البحث الأكاديمي. تجنّب كتابة بيانات الاتصال في الإجابات النصية.')} ${demo ? '' : t('La durée de participation est mesurée.', 'نقيس مدة المشاركة في الاستبيان.')}</p>`
        }
        </div>
        <div class="hero-visual">${crest}<div class="visual-card"><button id="projectEntry" type="button" class="visual-icon project-logo-wrap" aria-label="${text(spec.name)}"><img src="${heroIcon}" alt=""></button><div><span>${text(spec.name)}</span><small>${t('Étude de faisabilité · Mauritanie', 'دراسة جدوى · موريتانيا')}</small></div></div></div></section>`;
      let count = 0,
        lastTap = 0;
      $('projectEntry').onclick = () => {
        const now = Date.now();
        count = now - lastTap < 1400 ? count + 1 : 1;
        lastTap = now;
        if (count === 5) {
          count = 0;
          access(true);
        }
      };
      if ($('revise')) $('revise').onclick = resume;
      if ($('start'))
        $('start').onclick = () => {
          if (!demo && spec.now && !startRequest)
            startRequest = post({ action: 'start', token })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null);
          move(0);
        };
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
                  `<button class="choice-card ${multi ? 'is-multi' : ''}" data-choice="${i}" style="--order:${Math.min(5, i)}"><span class="choice-indicator"></span><span class="choice-label">${text(o)}</span></button>`,
              )
              .join('') +
            '</div>';
    const direction = (idx < previousIndex ? -1 : 1) * (ar ? -1 : 1);
    const startPct = Math.round(((previousIndex + 1) * 100) / n);
    view.innerHTML = `<section class="survey-flow" style="--from:${direction * 22}px;--before:${startPct}%">
    ${
      previous
        ? `<label class="mr-revise">${t('Modifier ma réponse', 'تعديل إجاباتي')} <bdi>· V${originalEdition}</bdi>
    <select id="jump" aria-label="${t('Aller à une question', 'انتقل إلى سؤال')}">${spec.questions.map((item, j) => `<option value="${j}" ${j === idx ? 'selected' : ''}>${j + 1} · ${text(item)}</option>`).join('')}</select></label>`
        : ''
    }<div class="survey-progress">
    <svg class="mr-waves" aria-hidden="true" viewBox="0 0 270 90" fill="none" stroke="currentColor">
    <path d="M0 85Q130 80 210 10T310 17"/><path d="M0 90Q130 85 210 15T310 22"/><path d="M0 95Q130 90 210 20T310 27"/>
    <path d="M20 -2Q70 92 218 48T320 30"/><path d="M20 5Q70 99 218 55T320 37"/>
    </svg>
    <div class="survey-topline"><div><span class="step-copy">${t('Question', 'السؤال')} <bdi dir="ltr">${idx + 1} / ${n}</bdi></span>
      <strong>${progressNote(n)}</strong></div><span class="step-rate" dir="ltr">${pct}%</span></div>
    ${landscape(n)}
    <div class="progress-track" role="progressbar" aria-label="${t('Progression', 'التقدم')}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${idx + 1}">
      <span style="width:${pct}%"></span>
    </div></div>
    <div class="surface-card question-card"><div class="question-card-head"><span class="question-number">${String(idx + 1).padStart(2, '0')}</span><div><span class="question-kicker">${text(spec.name)}</span><span class="question-badge ${q.required ? 'required' : 'optional'}">${q.required ? t('Obligatoire', 'إلزامي') : t('Facultatif', 'اختياري')}</span></div></div><h2 id="question" tabindex="-1">${text(q)}</h2>${multi ? '<p>' + t('Plusieurs choix possibles', 'يمكن اختيار أكثر من إجابة') + '</p>' : ''}${input}</div>
 ${last && !demo && needsEmail() ? `<label class="mr-email">${t('Adresse e-mail obligatoire · visible uniquement du superviseur principal', 'البريد الإلكتروني مطلوب ويظهر للمشرف الرئيسي فقط')}<input id="participantEmail" type="email" dir="ltr" autocomplete="off" maxlength="254" required value="${esc(email)}" placeholder="nom@exemple.mr"></label>` : ''}
 <p class="mr-warn" role="alert" id="warn"></p>
 <div class="survey-navigation"><button class="button button-secondary" id="back">${prev} ${t('Précédent', 'السابق')}</button><button class="button button-primary" id="next">${last ? (demo ? t('Terminer', 'إنهاء') : previous ? t('Enregistrer', 'حفظ التعديلات') : t('Envoyer ✓', 'إرسال ✓')) : t('Suivant', 'التالي') + ' ' + next}</button></div>${previous && !last ? `<button id="saveRevision" class="button button-primary">${needsEmail() ? t('Compléter et enregistrer', 'إكمال البيانات والحفظ') : t('Enregistrer les modifications', 'حفظ التعديلات')}</button>` : ''}<p class="privacy-note">${t('Participation volontaire · Aucune connexion requise', 'المشاركة طوعية ولا تتطلب تسجيل الدخول')}</p></section>`;
    // A language or theme change should not replay movement from the previous question.
    previousIndex = idx;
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
          if (!multi && !last && !previous && !matchMedia('(prefers-reduced-motion: reduce)').matches)
            $('next').animate?.(
              [{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }, { transform: 'scale(1)' }],
              { duration: 270, easing: 'ease-out' },
            );
        }),
    );
    if ($('answer'))
      $('answer').oninput = (e) => {
        a[idx] = e.target.value;
        warn('');
      };
    if ($('participantEmail')) $('participantEmail').oninput = (e) => (email = e.target.value);
    if ($('jump')) $('jump').onchange = (e) => move(Number(e.target.value));
    if ($('saveRevision'))
      $('saveRevision').onclick = () => {
        if (needsEmail()) return move(n - 1);
        submit(true);
      };
    $('back').onclick = () => move(idx - 1);
    $('next').onclick = () => submit(false);
    async function submit(save) {
      if (busy) return;
      if ($('answer') && !$('answer').reportValidity()) return;
      let v = a[idx];
      if (v == null || (typeof v === 'string' && !v.trim()) || (multi && !v.length)) v = null;
      if (v === null && q.required)
        return warn(t('Veuillez répondre à cette question.', 'يرجى الإجابة عن السؤال.'));
      a[idx] = v !== null && q.type === 'number' ? Number(v) : v;
      if (!last && !save) return move(idx + 1);
      if (demo) return showReceipt();
      if (needsEmail() && !$('participantEmail').reportValidity()) return;
      // A jump during revision can leave a field without pressing Next.
      for (const [j, item] of spec.questions.entries()) {
        let x = a[j];
        if (x == null || (typeof x === 'string' && !x.trim()) || (Array.isArray(x) && !x.length)) x = null;
        if (x !== null && item.type === 'number') x = Number(x);
        if (
          (item.required && x === null) ||
          (item.type === 'number' && x !== null && (!Number.isFinite(x) || x < 0 || x > 1e12))
        ) {
          move(j);
          return warn(t('Vérifiez votre réponse.', 'تحقق من إجابتك عن هذا السؤال.'));
        }
        a[j] = x;
      }
      if (a.every((x) => x === null))
        return warn(t('Donnez au moins une réponse.', 'أجب عن سؤال واحد على الأقل.'));
      busy = true;
      document.querySelectorAll('button,input,textarea,select').forEach((b) => (b.disabled = true));
      warn(t('Envoi…', 'جارٍ الإرسال…'));
      try {
        const start = previous
          ? null
          : await Promise.race([
              startRequest,
              new Promise((resolve) => setTimeout(() => resolve(null), 1800)),
            ]);
        const r = await post({
          answers: a,
          token,
          previous,
          start,
          receipt,
          ...(needsEmail() ? { email } : {}),
        });
        if (r.status === 423) return lockEditing();
        if (r.status === 429) {
          // A second tab may have submitted first. Only a valid cookie offers revision.
          const current = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
          const active = current.ok ? await current.json() : null;
          if (active?.previous) {
            setPolicy(active);
            spec.previous = true;
            busy = false;
            move(-1);
            return;
          }
          return warn(
            t(
              'Une réponse a déjà été enregistrée pour cette adresse.',
              'سبق تسجيل رد بهذا البريد. شكرًا لمشاركتك.',
            ),
          );
        }
        if (r.status === 428)
          return warn(
            t(
              'Impossible de confirmer votre participation. Rechargez la page.',
              'تعذّر تأكيد المشاركة. أعد تحميل الصفحة وحاول مجددًا.',
            ),
          );
        if (r.status === 422)
          return warn(t('Vérifiez votre adresse e-mail.', 'تحقّق من صحة البريد الإلكتروني.'));
        if ([404, 409].includes(r.status))
          return warn(
            t(
              'Le formulaire a changé ou la collecte est suspendue. Rechargez la page avant de recommencer.',
              'تغيّر الاستبيان أو توقف الاستقبال. أعد تحميل الصفحة قبل المحاولة من جديد.',
            ),
          );
        const saved = r.ok ? await r.json() : null;
        if (!saved?.ok) throw Error();
        if (!previous) receiptActive = !!saved.editable;
        setPolicy(saved);
        spec.previous = spec.once;
        email = '';
        a.length = 0;
        showReceipt();
      } catch {
        warn(
          t(
            'Envoi non confirmé. Vérifiez la connexion et réessayez.',
            'لم يتأكد الإرسال. تحقق من الاتصال وأعد المحاولة.',
          ),
        );
      } finally {
        busy = false;
        document.querySelectorAll('button,input,textarea,select').forEach((b) => (b.disabled = false));
      }
    }
  }
  function move(i) {
    if (!busy) {
      previousIndex = idx;
      idx = i;
      if (idx < 0 && previous) {
        if (!spec.once) spec.previous = true;
        spec.questions = originalQuestions;
        a.length = 0;
        previous = null;
        savedEmail = false;
        email = '';
      }
      render();
      window.scrollTo(0, 0);
      ($('question') || view).focus({ preventScroll: true });
    }
  }
  let members = [];
  const people =
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a4 4 0 0 1 0 8m2 3a5 5 0 0 1 4 5v1"/></svg>';
  function renderTeam() {
    const section = $('publicTeam');
    if (!section || !members.length) return;
    const title = t('Une recherche portée par une équipe engagée', 'بحث علمي يقوده فريق ملتزم');
    const cards = members
      .map((m, i) => {
        const name = t(m.name_fr, m.name_ar) || m.name_fr || m.name_ar;
        const role =
          t(m.role_fr, m.role_ar) ||
          m.role_fr ||
          m.role_ar ||
          t('Membre de l’équipe de recherche', 'عضو في فريق البحث');
        const photo = m.image_url
          ? '<img class="member-avatar" src="' +
            esc(m.image_url) +
            '" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="' +
            esc(name) +
            '">'
          : '';
        return `<article class="team-member-card" style="transition-delay:${Math.min(i, 8) * 70}ms">
      <span class="team-member-number" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div class="member-avatar-wrap"><div class="member-avatar member-avatar-placeholder" aria-hidden="true">${people}</div>${photo}<span class="member-status-dot"></span></div>
      <div class="member-copy"><h3 dir="auto">${esc(name)}</h3><p dir="auto">${esc(role)}</p></div></article>`;
      })
      .join('');
    section.innerHTML = `<div class="team-heading"><div class="team-heading-icon" aria-hidden="true">${people}</div>
      <div><span class="eyebrow">${t('Équipe du projet', 'فريق المشروع')}</span><h2 id="team-title">${title}</h2>
      <p>${t('Découvrez les membres qui contribuent à cette étude académique.', 'تعرّفوا على أعضاء الفريق المساهمين في هذه الدراسة الأكاديمية.')}</p></div></div>
      <div class="team-grid ${members.length >= 4 ? 'has-many' : ''}" data-size="${members.length}">${cards}</div>`;
    section.hidden = false;
    section.querySelectorAll('img').forEach((img) => {
      img.onerror = () => img.remove();
    });
    const grid = section.querySelector('.team-grid');
    requestAnimationFrame(() => grid.classList.add('is-visible'));
  }
  async function loadTeam() {
    if (spec.teamIds?.length === 0) return;
    try {
      const res = await fetch('/api/field?team=active', {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return;
      const { members: list } = await res.json();
      members = list.filter((m) => !spec.teamIds || spec.teamIds.includes(m.id));
      renderTeam();
    } catch {
      /* The questionnaire remains usable if the public directory is offline. */
    }
  }
  $('theme').onclick = () => {
    if (busy) return;
    const h = document.documentElement;
    h.dataset.theme = h.dataset.theme === 'dark' ? 'light' : 'dark';
    render();
  };
  $('lang').onclick = () => {
    if (busy) return;
    lang = t('ar', 'fr');
    render();
    renderTeam();
  };
  async function access(principal) {
    if (demo || busy || !spec || failed || $('portal').open) return;
    const panel = $('portal');
    $('portalName').textContent = principal
      ? t('Superviseur principal', 'المشرف الرئيسي')
      : t('Accès des membres', 'دخول الأعضاء');
    $('portalBody').textContent = t('Chargement…', 'جارٍ التحميل…');
    $('portalClose').textContent = t('Fermer', 'إغلاق');
    $('portalClose').onclick = () => panel.close();
    panel.showModal();
    try {
      portalReady ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = document.querySelector('meta[name="mr-portal"]').content;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      await portalReady;
      if (panel.open)
        window.fieldPortal({
          principal,
          slug,
          lang,
          t,
          esc,
          panel,
          spec,
          onDuration(minutes, settings) {
            spec.minutes = minutes;
            spec.once = settings.once;
            spec.email = settings.email;
            setPolicy({ editable: settings.editAllowed ?? settings.once, until: settings.editUntil || null });
            if (idx < 0 || done) render();
          },
        });
    } catch {
      portalReady = null;
      $('portalBody').textContent = t('Connexion indisponible', 'تعذر فتح تسجيل الدخول');
    }
  }
  async function refreshPolicy() {
    if (document.hidden || busy || !spec || demo || !(done || previous || idx < 0)) return;
    try {
      const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!r.ok || busy) return;
      const next = await r.json();
      if (next.edition !== spec.edition || busy || next.once !== spec.once) return;
      const before = allowed();
      setPolicy(next);
      if (!allowed() && previous && !done) lockEditing();
      else if (before !== allowed() && (done || idx < 0)) render();
    } catch {}
  }
  document.addEventListener('visibilitychange', refreshPolicy);
  // Manual closure reaches a receipt left open. The database always enforces the current rule.
  setInterval(() => {
    if (!demo && spec && (done || previous || (idx < 0 && spec.previous)) && !$('portal').open)
      refreshPolicy();
  }, 45000);
  $('memberEntry').onclick = () => access(false);
  addEventListener('pagehide', () => {
    if ($('portal').open) $('portal').close();
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  render();
  (
    window.mrSurveyRequest ||
    fetch(demo ? '/atelier/demo.json' : url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
  )
    .then((r) => (r?.ok ? r.json() : Promise.reject()))
    .then((s) => {
      if (!s.questions?.length) throw Error();
      spec = s;
      originalQuestions = s.questions;
      setPolicy(s);
      render();
      loadTeam();
    })
    .catch(() => {
      failed = true;
      render();
    });
})();
