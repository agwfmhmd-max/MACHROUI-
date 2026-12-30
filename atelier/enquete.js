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
      view.innerHTML = `<section class="hero-section"><div class="hero-copy"><span class="academic-badge">☀ &nbsp; ${t('Enquête de terrain · ISCAE', 'دراسة ميدانية · ISCAE')}</span><h1>${text(spec.title)}</h1><p class="hero-subtitle">${t('Nous étudions la faisabilité de cette offre en Mauritanie.', 'ندرس جدوى هذا العرض في موريتانيا.')} ${text(spec.intro)}</p><p class="hero-intro">${t('Vos réponses nous aideront à évaluer la demande, les usages et le budget des futurs utilisateurs. Ne mettez pas de coordonnées dans les réponses libres.', 'تساعدنا إجاباتك في تقدير الطلب واحتياجات المستخدمين وقدرتهم على الدفع. تجنّب وضع بيانات الاتصال في الإجابات النصية.')}</p>${spec.email ? `<p class="mr-policy">${t('Adresse e-mail requise à la fin. Seul le superviseur principal peut la consulter.', 'البريد الإلكتروني مطلوب في نهاية الاستبيان. يطّلع عليه المشرف الرئيسي فقط.')}</p>` : ''}${spec.once ? `<p class="mr-policy">${spec.email ? t('Une réponse par adresse e-mail.', 'رد واحد لكل بريد إلكتروني.') : t('Une réponse par navigateur. Un cookie sert à reconnaître votre participation.', 'رد واحد لكل متصفح. يُستخدم ملف ارتباط للتعرّف على المشاركة السابقة.')}</p>` : ''}<div class="hero-meta"><span>▤ &nbsp; ${n} ${t('questions', 'سؤالًا')}</span><span>◷ &nbsp; ${t('Environ', 'حوالي')} ${Math.ceil(n / 5.5)} ${t('min', 'دقائق')}</span></div><button type="button" class="button button-primary hero-cta" id="start">${t('Commencer le questionnaire', 'ابدأ الاستبيان')} &nbsp; ${next}</button></div><div class="hero-visual"><div class="visual-orbit orbit-one"></div><div class="visual-orbit orbit-two"></div><div class="visual-card"><button id="projectEntry" type="button" class="visual-icon project-logo-wrap" aria-label="${text(spec.name)}"><img src="${spec.logo === 'solar' ? '/atelier/iscae-solar-payg-logo.svg' : esc(spec.icon)}" alt=""></button><span>${text(spec.name)}</span><small>${t('Étude de faisabilité · Mauritanie', 'دراسة جدوى · موريتانيا')}</small></div><div class="visual-pulse">✓</div></div></section>`;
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
 ${last && !demo && spec.email ? `<label class="mr-email">${t('Adresse e-mail obligatoire · visible uniquement du superviseur principal', 'البريد الإلكتروني مطلوب ويظهر للمشرف الرئيسي فقط')}<input id="participantEmail" type="email" dir="ltr" autocomplete="off" maxlength="254" required value="${esc(email)}" placeholder="nom@exemple.mr"></label>` : ''}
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
    if ($('participantEmail')) $('participantEmail').oninput = (e) => (email = e.target.value);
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
      if (spec.email && !$('participantEmail').reportValidity()) return;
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
          body: JSON.stringify({
            edition: spec.edition,
            answers: a,
            consent,
            token,
            once: !!spec.once,
            emailRequired: !!spec.email,
            ...(spec.email ? { email } : {}),
          }),
          signal: AbortSignal.timeout(25000),
        });
        if (r.status === 429)
          return warn(
            t('Une réponse est déjà enregistrée.', 'سُجلت مشاركة سابقة. هذا الاستبيان يقبل ردًا واحدًا.'),
          );
        if (r.status === 428)
          return warn(
            t(
              'Autorisez les cookies et rechargez le questionnaire.',
              'اسمح بملفات الارتباط ثم حدّث الاستبيان.',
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
        if (!r.ok || !(await r.json()).ok) throw Error();
        done = true;
        email = '';
        a.length = 0;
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
    const h = document.documentElement;
    h.dataset.theme = h.dataset.theme === 'dark' ? 'light' : 'dark';
    render();
  };
  $('lang').onclick = () => {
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
      if (panel.open) window.fieldPortal({ principal, slug, lang, t, esc, panel, spec });
    } catch {
      portalReady = null;
      $('portalBody').textContent = t('Connexion indisponible', 'تعذر فتح تسجيل الدخول');
    }
  }
  $('memberEntry').onclick = () => access(false);
  addEventListener('pagehide', () => {
    if ($('portal').open) $('portal').close();
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  render();
  fetch(demo ? '/atelier/demo.json' : url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((s) => {
      if (!s.questions?.length) throw Error();
      spec = s;
      render();
      loadTeam();
    })
    .catch(() => {
      failed = true;
      render();
    });
})();
