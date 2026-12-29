(function () {
  'use strict';
  const M = ResearchModel,
    O = ResearchOutput,
    $ = (id) => document.getElementById(id),
    host = $('atelier');
  const ar = () => document.documentElement.lang === 'ar',
    t = (f, a) => (ar() ? a : f);
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const icon = (i) => '<i aria-hidden="true" class="fa-solid fa-' + i + '"></i>';
  const btn = (action, text, i, cls = '') =>
    `<button type="button" class="${cls}" data-do="${action}">${i ? icon(i) : ''}${esc(text)}</button>`;
  const field = (name, label, v = '', max = 240, required = true) =>
    `<label>${esc(label)}<textarea dir="auto" name="${name}" maxlength="${max}" rows="${max > 600 ? 3 : 2}" ${required ? 'required' : ''}>${esc(v)}</textarea></label>`;
  const num = (name, label, v, [min, max], step = 'any') =>
    `<label>${esc(label)}<input type="number" required name="${name}" value="${v}" step="${step}" min="${min}" max="${max}"></label>`;
  const save = () => `<button class="primary" type="submit">${icon('check')}${t('Enregistrer', 'حفظ')}</button>`;
  const locale = () => (ar() ? 'ar' : 'fr');
  let db,
    key,
    raw,
    tab = 'home',
    dirty = false,
    job = 0,
    exporting = false;
  const study = () => db.items[db.active];
  function displayName(p, i) {
    // Two devices may independently create studies with the same suggested name.
    return db.items.some((other, j) => j !== i && other.name === p.name)
      ? p.name + ' · ' + db.sync[i].id.slice(-6)
      : p.name;
  }
  function info(msg, bad = false) {
    const node = $('labStatus');
    if (!node) return;
    node.textContent = msg;
    node.classList.toggle('warn', bad);
    node.hidden = !msg;
  }
  let cloud,
    state = 'pending';
  const C = window.MachrouiCloud;
  function status(value) {
    if (value === 'revoked') {
      if (!dirty && window.PaygAuth?.expired) {
        window.PaygAuth.expired();
        return;
      }
      value = 'auth';
    }
    state = value;
    const panel = $('cloudState');
    if (!panel) return;
    const texts = {
      auth: t(
        'Session expirée ou accès refusé. Reconnectez-vous pour synchroniser.',
        'انتهت الجلسة أو رُفض الوصول. سجّل الدخول مجددًا للمزامنة.',
      ),
      pending: t('Synchronisation en cours…', 'جارٍ مزامنة الدراسات…'),
      ok: t('Études synchronisées avec Supabase', 'تمت مزامنة الدراسات مع Supabase'),
      error: t('Copie locale sauvegardée. Synchronisation en attente.', 'تم حفظ نسخة محلية. المزامنة معلّقة.'),
      conflict: t(
        'Conflit entre appareils. Les deux versions ont été conservées.',
        'تعارض بين جهازين. تم الاحتفاظ بالنسختين.',
      ),
      large: t(
        'Limite de stockage atteinte. Copie locale uniquement.',
        'بلغت حد التخزين. التعديلات محفوظة محليًا فقط.',
      ),
      tab: t(
        'Un autre onglet a modifié vos études. Rechargez la page après vérification.',
        'تغيّرت الدراسات في تبويب آخر. راجع تعديلاتك قبل إعادة التحميل.',
      ),
    };
    panel.className = 'cloud-state ' + (state === 'ok' ? '' : state === 'pending' ? 'pending' : 'error');
    panel.innerHTML =
      icon(state === 'ok' ? 'cloud' : 'arrows-rotate') +
      '<span>' +
      texts[state] +
      '</span>' +
      (state === 'auth' ? btn('reconnect', t('Se reconnecter', 'تسجيل الدخول مجددًا')) : '') +
      (state === 'pending' ? '' : btn('sync', t('Synchroniser', 'مزامنة')));
  }
  function accept(next) {
    const changed = JSON.stringify(db.items) !== JSON.stringify(next.items);
    if (dirty && JSON.stringify(study()) !== JSON.stringify(next.items[next.active])) return false;
    if (!persist(next, true)) return false;
    if (changed && !dirty) render();
    return true;
  }
  function persist(next, background = false) {
    try {
      if (localStorage.getItem(key) !== raw) throw Error('conflict');
      const s = JSON.stringify(next);
      localStorage.setItem(key, s);
      raw = s;
      db = next;
      if (!background) dirty = false;
      return true;
    } catch (e) {
      info(
        e.message === 'conflict'
          ? t(
              'Modifié dans un autre onglet. Rechargez avant de continuer.',
              'تغيّرت البيانات في نافذة أخرى. أعد التحميل.',
            )
          : t(
              'Stockage indisponible. Sauvegardez une copie avant de quitter.',
              'تعذر الحفظ. نزّل نسخة قبل المغادرة.',
            ),
        true,
      );
      return false;
    }
  }
  function commit(p, copy = false, dest = tab) {
    if (!M.valid(p)) {
      info(t('Vérifiez les champs, le format et les limites.', 'تحقق من الحقول والصيغة والحدود.'), true);
      return;
    }
    const next = { ...db, items: db.items.slice() };
    if (copy) next.active = next.items.length;
    next.items[next.active] = p;
    next.sync = C.change(db, next.active, copy);
    if (persist(next)) {
      tab = dest;
      render();
      cloud?.refresh();
    }
  }
  function login(user) {
    cloud?.close();
    cloud = null;
    state = 'pending';
    job++;
    db = null;
    host.innerHTML = '';
    $('printArea')?.replaceChildren();
    document.title = 'مَشروعي • MACHROUI';
    document.documentElement.classList.remove('other-study', 'studio-detail');
    dirty = false;
    tab = 'home';
    if (!user) return;
    key = 'iscae.atelier.v1.' + (user.email || user.name);
    try {
      raw = localStorage.getItem(key);
      db =
        raw === null
          ? { active: 0, items: Object.keys(M.presets).map((k) => M.create(k, locale())) }
          : JSON.parse(raw);
      if (!Array.isArray(db.items) || !db.items.every(M.valid) || !Number.isInteger(db.active) || !study())
        throw Error('storage');
      C.prepare(db);
      render();
      if (!persist(db)) return;
      if (user.email && window.PaygAuth) {
        cloud = C.connect(user.email, () => db, accept, status);
        cloud.refresh();
      } else status('error');
    } catch {
      db = null;
      host.textContent = t(
        'Impossible de lire les études locales. Les données existantes sont conservées.',
        'تعذرت قراءة الدراسات المحلية، تم الاحتفاظ بالبيانات الأصلية.',
      );
    }
  }
  const solarData = () => ['prudent', 'central', 'dynamique'].map((k) => window.StudyUI?.getResults()?.[k]);
  function report(p) {
    const team =
      typeof dbState !== 'undefined'
        ? dbState.team?.data
            ?.filter((x) => x.active !== false)
            .map((x) => x.name_fr || x.name_ar)
            .filter(Boolean)
        : [];
    return O.sections(p, p.kind === 'solar' ? solarData() : null, team);
  }
  window.ResearchStudio = {
    solarAppendix() {
      if (db && study().kind === 'solar') return report(study());
    },
  };
  function brief(p) {
    return (
      field('title', t('Sujet de recherche', 'موضوع البحث'), p.title, 240) +
      field('audience', t('Population et territoire', 'الفئة والمنطقة'), p.audience, 120) +
      field('offer', t('Produit ou service étudié', 'المنتج أو الخدمة'), p.offer, 120) +
      field('problem', t('Problématique', 'الإشكالية'), p.problem, 240)
    );
  }
  function pilotMetrics(test) {
    return (
      '<div class="projects">' +
      test.metrics
        .map(([k, v]) => '<div class="kpi">' + esc(k) + '<b dir="ltr">' + esc(v) + '</b></div>')
        .join('') +
      '</div>'
    );
  }
  function dashboard(p) {
    const test = M.pilot(p, locale()),
      cases = M.scenarios(p),
      central = cases[1];
    const lab = t('Simulation', 'محاكاة');
    const chart = (items) => {
      const max = Math.max(1, ...items.map((i) => Math.abs(i[1])));
      return (
        '<div class="forecast">' +
        items
          .map(
            ([k, v]) =>
              `<div><span>${esc(k)}</span><div class="track"><div class="${v < 0 ? 'loss' : 'gain'}" style="width:${(Math.abs(v) * 100) / max}%"></div></div><b dir="ltr">${O.fmt(v)} MRU</b></div>`,
          )
          .join('') +
        '</div>'
      );
    };
    return `<section class="box analysis"><div class="eyebrow">${lab} · MRU</div>
   <h3>${esc(test.heading)}</h3><p>${esc(test.market)}</p>
   <form id="pilot"><div class="fields">${test.inputs.map(([k, label, , max]) => num(k, label, test.values[k], [0, max], ['payments', 'reach', 'capacity'].includes(k) ? 1 : 'any')).join('')}</div>
   <div id="pilotMetrics" aria-live="polite">${pilotMetrics(test)}</div>
   <p class="help">${esc(test.method)}</p>
   <p class="help">${t('Exemple modifiable, à valider sur le terrain. Enregistrez pour inclure ce test dans le rapport et les diapositives.', 'مثال قابل للتعديل والتحقق ميدانيًا. احفظ لإدراج المحاكاة في التقرير والعرض.')}</p>
   <div class="actions">${save()}${btn('tab:finance', t('Coûts et hypothèses', 'التكاليف والفرضيات'), 'calculator')}</div></form></section>
   <div class="lab-grid analysis"><div class="box"><h3>${t('Flux annuels • scénario central', 'التدفقات السنوية • السيناريو الأساسي')}</h3>${chart(central.years.map((v, i) => [t('Année ', 'السنة ') + (i + 1), v]))}<h4>${t('VAN par scénario', 'صافي القيمة حسب السيناريو')}</h4>${chart(cases.map((v, i) => [[t('Prudent', 'متحفظ'), t('Central', 'أساسي'), t('Favorable', 'متفائل')][i], v.npv]))}<p class="help">${t('Seuil d’exploitation annuel', 'عتبة التشغيل السنوية')} · ${central.breakEven ?? t('Inaccessible', 'غير ممكن')}</p></div>
   <div class="box"><h3>${t('Plan du pilote', 'خطة التجربة الميدانية')}</h3><ol class="milestones">${test.steps.map((x) => '<li>' + esc(x) + '</li>').join('')}</ol><h4>${t('Risques à contrôler', 'المخاطر التي تستدعي المراجعة')}</h4><p dir="auto">${esc(p.risk)}</p><div class="actions">${btn('tab:questions', t('Questionnaire', 'الاستبيان'), 'list-check')}${btn('tab:output', t('Rapport', 'التقرير'), 'file-lines')}</div></div></div>`;
  }
  function home(p) {
    const solar = p.kind === 'solar';
    return `<div class="lab-grid"><div class="box"><h3>${t('Cadre de recherche', 'إطار البحث')}</h3><h4>${t('Question de départ', 'الإشكالية')}</h4><p dir="auto">${esc(p.problem)}</p><h4>${t('Objectif', 'الهدف')}</h4><p dir="auto">${esc(p.objective)}</p>
 <div class="actions">${btn('tab:edit', t('Modifier l’étude', 'تعديل الدراسة'), 'pen')}${solar ? btn('modules', t('Simulateur solaire', 'محاكي الطاقة الشمسية'), 'solar-panel', 'primary') : btn('tab:finance', t('Simuler les coûts', 'محاكاة التكاليف'), 'calculator', 'primary')}</div></div>
 <div class="box"><h3>${t('Enquête du projet', 'استبيان المشروع')}</h3><strong class="big">${p.answers.length} <small>/ ${p.sample}</small></strong><progress max="${p.sample}" value="${p.answers.length}"></progress><p>${p.answers.length ? t('Réponses de cette version du questionnaire.', 'إجابات هذه النسخة من الاستبيان.') : t('Aucune réponse. Prétestez le questionnaire avant la collecte.', 'لا توجد إجابات. اختبر الاستبيان قبل جمع البيانات.')}</p><div class="actions">${btn('tab:collect', t('Saisir une réponse', 'إدخال إجابة'), 'plus')}${btn('tab:results', t('Résultats', 'النتائج'), 'chart-simple')}</div></div></div>
 ${solar ? '' : dashboard(p)}<h3 class="library-title">${t('Bibliothèque de projets', 'مكتبة المشاريع')}</h3><div class="projects">${db.items.map((v, i) => `<button type="button" data-do="pick:${i}" aria-pressed="${i === db.active}">${icon({ solar: 'solar-panel', takaful: 'shield-halved', mobile: 'mobile-screen', custom: 'book-open' }[v.kind])}<span dir="auto">${esc(displayName(v, i))}</span>${i === db.active ? icon('circle-check') : ''}</button>`).join('')}</div>`;
  }
  function assistant() {
    return `<form id="make" class="box"><h3>${t('Préparer une nouvelle étude', 'إعداد دراسة جديدة')}</h3><p>${t('Décrivez votre idée. Les propositions sont enregistrées séparément et restent modifiables.', 'صف فكرتك. تُحفظ المقترحات في دراسة مستقلة قابلة للتعديل.')}</p>
 <div class="fields">${brief({})}</div>
 <div class="actions">${btn('prefill', t('Reprendre le sujet actif', 'استخدام الموضوع الحالي'), 'copy')}<button type="submit" class="primary">${icon('wand-magic-sparkles')}${t('Générer avec l’IA', 'توليد بالذكاء الاصطناعي')}</button><button type="submit" value="template">${t('Créer sans IA', 'إنشاء دون ذكاء اصطناعي')}</button></div>
 <p class="help">${t('L’assistant en ligne utilise uniquement les quatre champs ci-dessus, sans les réponses. N’y saisissez pas de données personnelles. Vérifiez le brouillon et les seuils avant la collecte.', 'يرسل المساعد إلى خدمة الذكاء الاصطناعي الحقول الأربعة أعلاه فقط دون إجابات الاستبيان. لا تكتب بيانات شخصية. راجع المسودة والعتبات قبل الجمع.')}</p>
 <details class="help"><summary>${t('Modèle local facultatif', 'نموذج محلي اختياري')}</summary><p>${t('WebGPU requis. Premier téléchargement d’environ 1 Go.', 'يتطلب WebGPU وتنزيل نحو 1 غيغابايت أول مرة.')}</p><button type="submit" value="local">${t('Générer sur cet appareil', 'التوليد على الجهاز')}</button></details></form>`;
  }
  function edit(p) {
    const names = {
      objective: t('Objectifs', 'الأهداف'),
      method: t('Méthode et échantillonnage', 'المنهجية والعينة'),
      technical: t('Faisabilité technique et opérations', 'الجدوى التقنية والتشغيلية'),
      risk: t('Risques et mesures', 'المخاطر والتدابير'),
      sources: t('Références vérifiées', 'المراجع المتحقق منها'),
      notes: t('Interprétation et recommandations', 'التفسير والتوصيات'),
    };
    return `<form id="edit" class="box"><h3>${t('Dossier de recherche', 'ملف البحث')}</h3><p>${t('Pour changer de sujet, créez une autre étude afin de préserver les réponses.', 'لتغيير الموضوع أنشئ دراسة أخرى للحفاظ على الإجابات.')}</p><div class="fields">${brief(p)}${Object.entries(
      names,
    )
      .map(([k, l]) => field(k, l, p[k], 3000, !['sources', 'notes'].includes(k)))
      .join(
        '',
      )}${num('sample', t('Objectif de réponses', 'العدد المستهدف'), p.sample, M.limits.sample, 1)}${field('name', t('Nom court', 'الاسم المختصر'), p.name, 240)}</div>${save()}</form>`;
  }
  const types = () => ({
    binary: t('Oui / Non', 'نعم / لا'),
    number: t('Nombre positif ou nul', 'عدد غير سالب'),
    text: t('Texte', 'نص'),
  });
  function questions(p) {
    const locked = p.answers.length > 0;
    return `<form id="questions" class="box"><h3>${t('Questionnaire et hypothèses', 'الاستبيان والفرضيات')}</h3><p>${locked ? t('Version figée après la première réponse. Dupliquez pour modifier sans déplacer les réponses.', 'ثُبتت النسخة بعد أول إجابة. أنشئ نسخة للتعديل دون نقل الإجابات.') : t('Chaque hypothèse mesure la part minimale de réponses « Oui ». Fixez les seuils avant la collecte.', 'تقيس كل فرضية أدنى نسبة للإجابات بنعم. حدد العتبات قبل الجمع.')}</p>
 ${p.questions
   .map(
     (
       x,
       i,
     ) => `<fieldset class="question" ${locked ? 'disabled' : ''}><legend>Q${i + 1}</legend>${field('q' + i, t('Question', 'السؤال'), x.q, 600)}<div class="qopts"><label>${t('Format', 'الصيغة')}<select name="type${i}">${Object.entries(
       types(),
     )
       .map(([k, l]) => `<option value="${k}" ${k === x.type ? 'selected' : ''}>${l}</option>`)
       .join('')}</select></label>
 <label ${x.type === 'binary' ? '' : 'hidden'}>${t('Indicateur', 'المؤشر')} H${i + 1}<input maxlength="200" name="label${i}" value="${esc(x.label)}" ${x.type === 'binary' ? 'required' : ''}></label>
 <div ${x.type === 'binary' ? '' : 'hidden'}>${num('threshold' + i, t('Seuil (%)', 'العتبة (%)'), x.threshold, [0, 100])}</div>${!locked && p.questions.length > 1 ? btn('remove:' + i, t('Retirer', 'إزالة'), 'minus') : ''}</div></fieldset>`,
   )
   .join('')}
 <div class="actions">${locked ? '' : (p.questions.length < 60 ? btn('add', t('Ajouter une question', 'إضافة سؤال'), 'plus') : '') + save()}${btn('copy', t('Nouvelle version vierge', 'نسخة جديدة دون إجابات'), 'copy')}${btn('tab:collect', t('Saisir une réponse', 'إدخال إجابة'), 'clipboard-list')}</div></form>`;
  }
  function readQuestions() {
    const form = $('questions');
    return [...form.querySelectorAll('fieldset')].map((el, i) => {
      const val = (k) => form.elements[k + i].value.trim();
      return { q: val('q'), label: val('label'), threshold: Number(val('threshold')), type: val('type') };
    });
  }
  function collect(p) {
    return `<form class="box" id="collect"><h3>${t('Nouvelle réponse anonyme', 'إجابة مجهولة جديدة')}</h3><p>${t('Participation volontaire. Ne saisissez aucun identifiant. Laissez vide en cas de non-réponse.', 'المشاركة طوعية. لا تدخل معلومات تعريفية. اترك الحقل فارغًا عند عدم الإجابة.')}</p>
 ${p.questions.map(({ type, q }, i) => `<label class="answer">Q${i + 1} · ${esc(q)}${type === 'binary' ? `<select name="a${i}"><option value="">—</option><option value="1">${t('Oui', 'نعم')}</option><option value="0">${t('Non', 'لا')}</option></select>` : type === 'number' ? `<input type="number" min="0" max="1000000000000" step="any" name="a${i}">` : `<textarea dir="auto" maxlength="400" name="a${i}"></textarea>`}</label>`).join('')}
 <label class="consent"><input type="checkbox" required> ${t('La personne a donné son consentement.', 'وافق المشارك على جمع الإجابة.')}</label><div class="actions">${save()}${btn('tab:results', t('Résultats', 'النتائج'), 'chart-simple')}</div></form>`;
  }
  function results(p) {
    return `<div class="box"><h3>${t('Résultats de l’enquête', 'نتائج الاستبيان')} · ${p.answers.length}</h3>${M.stats(
      p,
    )
      .map(
        (s, i) =>
          `<div class="answer"><b>Q${i + 1} · ${esc(p.questions[i].q)}</b><p>${esc(O.result(p, s, p.questions[i]))}</p>${s.rate != null ? `<progress max="100" value="${s.rate}"></progress>` : ''}${p.questions[i].type === 'text' ? p.answers.map((r) => (r[i] ? '<p>' + esc(r[i]) + '</p>' : '')).join('') : ''}</div>`,
      )
      .join('')}${btn('tab:collect', t('Nouvelle réponse', 'إجابة جديدة'), 'plus')}</div>`;
  }
  function tableHTML(rows) {
    if (!rows) return '';
    const [head, ...body] = rows;
    return (
      '<div class="table-box" tabindex="0"><table class="lab-sheet"><thead><tr>' +
      head.map((v) => '<th scope="col">' + esc(v) + '</th>').join('') +
      '</tr></thead><tbody>' +
      body
        .map(
          (row) =>
            '<tr>' +
            row
              .map((v, i) => (i ? '<td dir="ltr">' + esc(v) + '</td>' : '<th scope="row">' + esc(v) + '</th>'))
              .join('') +
            '</tr>',
        )
        .join('') +
      '</tbody></table></div>'
    );
  }
  function sectionsHTML(items) {
    return items
      .map(
        (s) =>
          '<section class="box"><h3>' +
          esc(s.heading) +
          '</h3>' +
          s.lines.map((x) => '<p dir="auto">' + esc(x) + '</p>').join('') +
          tableHTML(s.table) +
          '</section>',
      )
      .join('');
  }
  function strategyView(p) {
    const groups = O.strategy(p);
    return (
      '<form id="strategy"><div class="box"><h3>' +
      t('Diagnostic stratégique', 'التشخيص الاستراتيجي') +
      '</h3><p>' +
      t(
        'Pistes de travail à vérifier. Attribuez à chaque facteur PESTEL une note de −3 (menace) à +3 (opportunité). Le zéro est neutre.',
        'محاور مقترحة للتحقق. قيّم عوامل PESTEL من −3 للتهديد إلى +3 للفرصة. الصفر محايد.',
      ) +
      '</p>' +
      save() +
      '</div>' +
      groups
        .map(
          (g) =>
            '<section class="box"><h3>' +
            esc(g.heading) +
            '</h3><div class="fields">' +
            g.items
              .map(
                (x, i) =>
                  '<div>' +
                  field(x.key, x.label, x.value, 800) +
                  (g.code === 'pest' ? num('score' + i, t('Impact', 'الأثر'), x.score, [-3, 3], 1) : '') +
                  '</div>',
              )
              .join('') +
            '</div></section>',
        )
        .join('') +
      '<div class="actions">' +
      save() +
      '</div></form>'
    );
  }
  function metricsHTML(p) {
    const base = M.scenarios(p)[1];
    const stats = [
      ['VAN', O.fmt(base.npv) + ' MRU'],
      ['TRI', base.irr == null ? '—' : O.fmt(base.irr * 100) + ' %'],
      [t('Récupération', 'الاسترداد'), (base.payback ?? '> 60') + t(' mois', ' شهر')],
      [t('Besoin maximal', 'الحاجة القصوى'), O.fmt(base.need) + ' MRU'],
    ];
    return (
      '<div class="projects">' +
      stats.map(([key, v]) => '<div class="kpi">' + key + '<b dir="ltr">' + esc(v) + '</b></div>').join('') +
      '</div>'
    );
  }
  function planView(p) {
    const b = M.plan(p),
      labels = O.planNames(locale());
    return (
      '<form class="box" id="plan"><h3>' +
      t('Hypothèses du projet', 'فرضيات المشروع') +
      '</h3><p>' +
      t(
        'Les charges saisies ici s’ajoutent aux coûts de base de l’onglet Finances. Les valeurs initiales sont des illustrations. Montants en MRU.',
        'تضاف المصاريف هنا إلى التكاليف الأساسية في قسم المالية. القيم الأولية توضيحية والأرقام بالأوقية.',
      ) +
      '</p><div id="planPreview">' +
      metricsHTML(p) +
      '</div>' +
      [
        [t('Marché et demande', 'السوق والطلب'), ['market', 'share', 'low', 'high', 'loss']],
        [
          t('Fonctionnement et distribution', 'التشغيل والتوزيع'),
          ['staff', 'marketing', 'systems', 'distribution', 'inflation'],
        ],
        [
          t('Investissement et financement', 'الاستثمار والتمويل'),
          ['working', 'salvage', 'tax', 'borrowing', 'interest', 'term'],
        ],
      ]
        .map(
          ([heading, keys]) =>
            '<h4>' +
            heading +
            '</h4><div class="fields">' +
            keys
              .map((k) => num(k, labels[k], b[k], M.planLimits[k], ['market', 'term'].includes(k) ? 1 : 'any'))
              .join('') +
            '</div>',
        )
        .join('') +
      '<h4>' +
      t('Grille de préparation • justificatifs disponibles', 'قائمة الجاهزية • المستندات المتاحة') +
      '</h4>' +
      O.checks(p, locale())
        .map(
          (label, i) =>
            '<label class="consent"><input type="checkbox" name="check' +
            i +
            '" ' +
            (p.checks?.[i] ? 'checked' : '') +
            '> ' +
            esc(label) +
            '</label>',
        )
        .join('') +
      '<div class="actions">' +
      save() +
      btn('variant', t('Enregistrer une variante', 'حفظ نسخة بفرضيات أخرى'), 'copy') +
      '</div></form>' +
      sectionsHTML(O.analytical(p, locale()).filter((s) => s.group === 'readiness'))
    );
  }
  function sensitivityHTML(p) {
    const z = M.sensitivity(p),
      labels = O.labels(locale(), p.kind),
      max = Math.max(...z.rows.map((r) => r.impact), 1);
    return (
      '<div class="box"><h3>' +
      t('Variables les plus sensibles', 'المتغيرات الأكثر تأثيرًا') +
      '</h3>' +
      z.rows
        .map(
          (r) =>
            '<div class="swing"><span>' +
            esc(labels[r.key]) +
            '</span><progress value="' +
            r.impact +
            '" max="' +
            max +
            '"></progress><b dir="ltr">' +
            O.fmt(r.impact) +
            ' MRU</b></div>',
        )
        .join('') +
      '</div>' +
      sectionsHTML(O.analytical(p, locale()).filter((s) => s.group === 'sensitivity'))
    );
  }
  function sensitivityView(p) {
    return (
      '<form class="box" id="sensitivity"><h3>' +
      t('Sensibilité et tests de résistance', 'الحساسية واختبارات الضغط') +
      '</h3><div class="fields">' +
      num('shock', O.planNames(locale()).shock, M.plan(p).shock, M.planLimits.shock) +
      '</div>' +
      save() +
      '</form><div id="stressResults">' +
      sensitivityHTML(p) +
      '</div>'
    );
  }
  function timeline(p) {
    const sections = O.analytical(p, locale()),
      a = M.scenarios(p)[1].annual;
    const max = Math.max(1, ...a.flatMap((v) => [Math.abs(v.cash), Math.abs(v.cumulative)]));
    const chart =
      '<div class="box"><h3>' +
      t('Flux du projet et cumul • MRU', 'تدفق المشروع والتراكمي • أوقية') +
      '</h3><p>' +
      t(
        'Par année, flux puis solde cumulé depuis l’investissement initial.',
        'لكل سنة التدفق ثم الرصيد التراكمي منذ الاستثمار الأولي.',
      ) +
      '</p>' +
      a
        .map((v, i) =>
          ['cash', 'cumulative']
            .map(
              (k, j) =>
                '<div class="swing"><span>' +
                (j ? t('Cumul', 'التراكمي') : t('Année ', 'سنة ') + (i + 1)) +
                '</span><progress class="' +
                (v[k] < 0 ? 'minus' : '') +
                '" max="' +
                max +
                '" value="' +
                Math.abs(v[k]) +
                '"></progress><b dir="ltr">' +
                O.fmt(v[k]) +
                '</b></div>',
            )
            .join(''),
        )
        .join('') +
      '</div>';
    return (
      btn('cashcsv', t('Exporter les 60 mois • CSV', 'تصدير 60 شهرًا • CSV'), 'file-csv') +
      chart +
      sectionsHTML(sections.filter((s) => s.group === 'monthly'))
    );
  }
  function planFrom(form, p) {
    const plan = M.plan(p),
      data = new FormData(form);
    for (const key of Object.keys(plan)) if (data.has(key)) plan[key] = Number(data.get(key));
    return { ...p, plan, checks: O.checks(p, locale()).map((_, i) => data.has('check' + i)) };
  }

  function finance(p) {
    if (p.kind === 'solar')
      return `<div class="box"><h3>${t('Modèle PAYG', 'نموذج الطاقة')}</h3><p>${esc(
        report(p)
          .find((s) => s.heading.includes('VAN') || s.heading.includes('محاكاة'))
          ?.lines.join(' • '),
      )}</p>${btn('solar', t('Modifier les scénarios PAYG', 'تعديل سيناريوهات الطاقة'), 'calculator', 'primary')}</div>`;
    const l = O.labels(locale(), p.kind);
    return `<form class="box" id="finance"><h3>${t('Hypothèses financières • MRU', 'الفرضيات المالية • MRU')}</h3><p>${t('Exemples modifiables à vérifier. Les résultats sont recalculés à l’enregistrement.', 'أمثلة قابلة للتعديل والتحقق. يعاد الحساب عند الحفظ.')}</p><div class="fields">${Object.keys(
      l,
    )
      .filter((k) => k in p.params)
      .map((k) => num(k, l[k], p.params[k], M.limits[k], k === 'units' ? 1 : 'any'))
      .join('')}</div>${save()}</form>
 <div class="box"><h3>${t('VAN sur cinq ans', 'صافي القيمة الحالية لخمس سنوات')}</h3><div class="projects">${M.scenarios(
   p,
 )
   .map(
     (s, i) =>
       `<div class="kpi">${[t('Prudent', 'متحفظ'), t('Central', 'أساسي'), t('Favorable', 'متفائل')][i]}<b dir="ltr">${O.fmt(s.npv)} MRU</b></div>`,
   )
   .join('')}</div><p>${esc(
   report(p)
     .find((s) => s.heading.includes('calcul') || s.heading.includes('الحساب'))
     .lines.join(' '),
 )}</p></div>${sectionsHTML(O.analytical(p, locale()).filter((s) => s.group === 'finance'))}`;
  }
  const canPresent = () => Boolean(window.PaygAuth?.isAdmin?.());
  function output(p) {
    return `<div class="box"><h3>${t('Rapport et soutenance', 'التقرير والمناقشة')}</h3><p>${t('Dossier de recherche dans la langue du contenu. Vérifiez les références et les hypothèses avant diffusion.', 'يصدر الملف بلغة المحتوى. تحقق من المراجع والفرضيات قبل النشر.')}</p>
 <div class="actions">${btn('download:word', 'Word', 'file-word', 'primary')}${canPresent() ? btn('download:slides', 'PowerPoint', 'file-powerpoint') + (p.kind === 'solar' ? '' : btn('download:defense', t('PowerPoint · Soutenance', 'PowerPoint · المناقشة'), 'person-chalkboard')) : '<small>' + t('PowerPoint réservé au superviseur principal (MDA).', 'عرض PowerPoint مخصص للمشرف الرئيسي (MDA).') + '</small>'}${btn('print', t('Imprimer / PDF', 'طباعة / PDF'), 'print')}</div>
 ${p.kind === 'solar' ? `<h4>${t('Étude solaire complète avec modules historiques', 'الدراسة الشمسية الكاملة مع الوحدات الأصلية')}</h4><div class="actions">${btn('full:docx', 'Word · PAYG', 'file-word')}${canPresent() ? btn('full:pptx', 'PowerPoint · PAYG', 'file-powerpoint') : ''}</div>` : ''}
 <div class="actions">${btn('backup', t('Copie avec réponses (.json)', 'نسخة بالإجابات (.json)'), 'download')}${btn('import', t('Importer une copie', 'استيراد نسخة'), 'upload')}<input type="file" id="restore" accept=".json" hidden></div></div>
 <article class="box" dir="${p.lang === 'ar' ? 'rtl' : 'ltr'}"><h2>${esc(p.title)}</h2>${report(p)
   .map(
     (s, i) =>
       `<h3>${i + 1}. ${esc(s.heading)}</h3>${s.lines.map((l) => '<p>' + esc(l) + '</p>').join('')}${tableHTML(s.table)}`,
   )
   .join('')}</article>`;
  }

  const views = {
    strategy: strategyView,
    plan: planView,
    sensitivity: sensitivityView,
    timeline,
    home,
    assistant,
    edit,
    questions,
    collect,
    results,
    finance,
    output,
  };
  function render() {
    if (!db) return;
    const p = study(),
      solar = p.kind === 'solar';
    document.documentElement.classList.toggle('other-study', !solar);
    document.documentElement.classList.toggle('studio-detail', tab !== 'home');
    $('printArea')?.replaceChildren();
    document.title = p.name + ' • MACHROUI | مَشروعي';
    const names = {
      home: t('Accueil', 'الرئيسية'),
      assistant: t('Assistant IA', 'مساعد ذكي'),
      edit: t('Étude', 'الدراسة'),
      questions: t('Questionnaire & hypothèses', 'الاستبيان والفرضيات'),
      collect: t('Collecte', 'الجمع'),
      results: t('Résultats', 'النتائج'),
      ...(!solar ? { strategy: t('PESTEL & SWOT', 'PESTEL وSWOT'), plan: t('Hypothèses', 'الفرضيات') } : {}),
      finance: solar ? t('Finances', 'المالية') : t('Finances • VAN & TRI', 'المالية • VAN وTRI'),
      ...(!solar
        ? {
            sensitivity: t('Sensibilité & chocs', 'الحساسية والصدمات'),
            timeline: t('Trésorerie • 60 mois', 'الخزينة • 60 شهرًا'),
          }
        : {}),
      output: t('Rapport • Word & PowerPoint', 'التقرير • Word وPowerPoint'),
    };
    host.innerHTML = `<div class="lab-bar"><label>${t('Projet actif', 'المشروع النشط')}<select id="labPick">${db.items.map((v, i) => `<option value="${i}" ${db.active === i ? 'selected' : ''}>${esc(displayName(v, i))}</option>`).join('')}</select></label>${p.kind !== 'custom' && p.lang !== locale() ? btn('localize', t('Ouvrir le modèle français', 'فتح القالب العربي'), 'language', 'localize') : ''}${btn('tab:assistant', t('Nouvelle idée', 'فكرة جديدة'), 'plus', 'primary')}</div>
 <div id="cloudState" role="status" class="cloud-state"></div>
 <div class="lab-hero"><div class="eyebrow">MACHROUI &nbsp; / &nbsp; ISCAE &nbsp; / &nbsp; 2027 &nbsp; · &nbsp; ${p.lang.toUpperCase()} &nbsp; · &nbsp; ${t('Projet de fin d’études', 'مشروع التخرج')}</div>
 <h2 dir="auto">${esc(p.title)}</h2><div class="lab-meta">${icon('list-check')} ${p.questions.length} ${t('questions', 'أسئلة')} · ${p.questions.filter((x) => x.type === 'binary').length} ${t('hypothèses', 'فرضيات')} · ${p.origin === 'ai' ? t('Brouillon IA', 'مسودة ذكية') : t('Document de travail', 'مسودة عمل')}</div></div>
 <nav aria-label="${t('Étude', 'الدراسة')}">${Object.entries(names)
   .map(([k, v]) =>
     btn('tab:' + k, v, k === 'assistant' ? 'wand-magic-sparkles' : '', k === tab ? 'selected' : ''),
   )
   .join('')}</nav>
 <div id="labStatus" role="status" hidden></div><div id="labView">${views[tab](p)}</div>
 <div class="help">${icon('lock')} ${t('Dossiers privés par superviseur. Une copie locale est conservée pour les interruptions de connexion.', 'الدراسات خاصة بكل مشرف، وتُحفظ نسخة محلية عند انقطاع الاتصال.')}</div>`;
    status(state);
    dirty = false;
    if (tab === 'home' && solar) window.dispatchEvent(new Event('resize'));
  }
  const canLeave = () =>
    !dirty || confirm(t('Quitter sans enregistrer les changements ?', 'المغادرة دون حفظ التعديلات؟'));
  function change(action) {
    if (!db) return;
    const [k, v] = action.split(':'),
      p = study();
    if (k === 'variant') {
      const form = $('plan');
      if (!form.reportValidity()) return;
      const v = planFrom(form, p);
      commit(
        { ...v, name: p.name.slice(0, 205) + ' · ' + t('Variante ', 'بديل ') + (db.items.length + 1) },
        true,
        'finance',
      );
      return;
    }
    if (k === 'reconnect') {
      if (canLeave()) window.PaygAuth?.reconnect?.();
      return;
    }
    if (k === 'cashcsv') {
      const lines = O.analytical(p).find((s) => s.group === 'monthly').table;
      const csv = lines
        .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""').replaceAll(' ', '') + '"').join(';'))
        .join('\r\n');
      return O.download(
        new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }),
        'MACHROUI-' + p.kind + '-60m.csv',
      );
    }
    if (k === 'sync') {
      cloud?.refresh();
      return;
    }
    if (['tab', 'pick', 'copy', 'prefill', 'solar'].includes(k) && !canLeave()) {
      if ($('labPick')) $('labPick').value = db.active;
      return;
    }
    if (k === 'tab' || k === 'pick' || k === 'solar') {
      job++;
      if (k === 'pick' && !persist({ ...db, active: Number(v) })) return;
      tab = k === 'tab' ? v : 'home';
      render();
      $(k === 'solar' ? 'module-financials' : 'atelier').scrollIntoView();
      return;
    }
    if (k === 'modules') return document.querySelector('main nav').scrollIntoView();
    if (k === 'localize') {
      const idx = db.items.findIndex((v) => v.kind === p.kind && v.lang === locale());
      if (idx >= 0) change('pick:' + idx);
      else if (canLeave()) commit(M.create(p.kind, locale()), true, 'home');
      return;
    }
    if (k === 'prefill') {
      for (const name of ['title', 'problem', 'audience', 'offer']) $('make').elements[name].value = p[name];
      dirty = true;
    }
    if (k === 'add' || k === 'remove') {
      const qs = readQuestions();
      if (k === 'add') qs.push({ type: 'binary', q: '', threshold: 50, label: '' });
      else qs.splice(+v, 1);
      $('labView').innerHTML = questions({ ...p, questions: qs });
      dirty = true;
      if (k === 'add') $('questions').elements['q' + (qs.length - 1)].focus();
    }
    if (k === 'copy')
      commit(
        { ...p, name: p.name.slice(0, 220) + ' · v' + (db.items.length + 1), answers: [] },
        true,
        'questions',
      );
    if (k === 'backup')
      O.download(
        new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }),
        'etude-' + (db.active + 1) + '.json',
      );
    if (k === 'import') $('restore').click();
    if (k === 'print') {
      $('printArea').innerHTML = host.querySelector('article').outerHTML;
      window.print();
    }
    if (k === 'full') document.querySelector('[data-export="' + v + '"]').click();
    if (k === 'download') exportDoc(p, v);
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (b) change(b.dataset.do);
  });
  host.addEventListener('input', (e) => {
    if (e.target.form) dirty = true;
    if (e.target.form?.id === 'plan' && e.target.form.checkValidity())
      $('planPreview').innerHTML = metricsHTML(planFrom(e.target.form, study()));
    if (e.target.form?.id === 'sensitivity' && e.target.form.checkValidity())
      $('stressResults').innerHTML = sensitivityHTML({
        ...study(),
        plan: { ...M.plan(study()), shock: Number(e.target.value) },
      });
    if (e.target.form?.id === 'pilot') {
      const form = e.target.form;
      $('pilotMetrics').innerHTML = form.checkValidity()
        ? pilotMetrics(
            M.pilot(
              { ...study(), pilot: Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)])) },
              locale(),
            ),
          )
        : t('Vérifiez les valeurs.', 'تحقق من القيم.');
    }
  });
  host.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.id === 'labPick') change('pick:' + el.value);
    if (el.name.startsWith('type')) {
      const [label, threshold] = [...el.closest('.qopts').children].slice(1);
      label.hidden = threshold.hidden = el.value !== 'binary';
      label.querySelector('input').required = !label.hidden;
    }
    if (el.id === 'restore' && el.files[0]) {
      const token = job;
      try {
        const f = el.files[0];
        if (f.size > 5e6) throw Error();
        const p = JSON.parse((await f.text()).replace(/^\uFEFF/, ''));
        if (token !== job) return;
        if (!M.valid(p)) throw Error();
        commit({ ...p, name: p.name.slice(0, 220) + ' · ' + t('copie', 'نسخة') }, true, 'home');
      } catch {
        info(t('Fichier incompatible ou trop volumineux.', 'ملف غير متوافق أو كبير جدًا.'), true);
      }
      el.value = '';
    }
  });
  host.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target,
      p = study(),
      data = Object.fromEntries(new FormData(f));
    for (const k in data) data[k] = data[k].trim();
    if (f.id === 'strategy') return commit({ ...p, strategy: data });
    if (f.id === 'plan') return commit(planFrom(f, p));
    if (f.id === 'sensitivity') return commit({ ...p, plan: { ...M.plan(p), shock: Number(data.shock) } });
    if (f.id === 'pilot') {
      commit({ ...p, pilot: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Number(v)])) });
      $('pilot')?.scrollIntoView();
    }
    if (f.id === 'edit') commit({ ...p, ...data, sample: +data.sample });
    if (f.id === 'questions') commit({ ...p, questions: readQuestions() });
    if (f.id === 'finance')
      commit({ ...p, params: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, +v])) });
    if (f.id === 'collect') {
      const row = p.questions.map((x, i) => {
        const s = data['a' + i];
        return !s ? null : x.type === 'text' ? s : Number(s);
      });
      if (row.every((x) => x === null))
        return info(t('Ajoutez au moins une réponse.', 'أضف إجابة واحدة على الأقل.'), true);
      commit({ ...p, answers: [...p.answers, row] }, false, 'results');
    }
    if (f.id === 'make') {
      if (Object.values(data).some((x) => !x)) return info(t('Complétez le sujet.', 'أكمل بيانات الفكرة.'), true);
      const same = ['title', 'audience', 'offer', 'problem'].every((k) => p[k] === data[k]);
      const base = same && p.kind !== 'custom' ? M.create(p.kind, p.lang) : M.create('custom', locale(), data);
      if (same) {
        Object.assign(base, data);
        base.name = p.name.slice(0, 215) + ' · v' + (db.items.length + 1);
      }
      if (same && p.kind !== 'solar') {
        base.params = { ...p.params };
        base.sample = p.sample;
        for (const k of ['pilot', 'plan', 'strategy', 'checks']) if (p[k]) base[k] = structuredClone(p[k]);
      }
      if (e.submitter?.value === 'template') return commit(base, true, 'questions');
      const token = ++job;
      const busy = (v) => f.querySelectorAll('button,textarea').forEach((x) => (x.disabled = v));
      busy(true);
      const local = e.submitter?.value === 'local';
      info(t('Préparation de l’étude et des questions…', 'جارٍ إعداد الدراسة والأسئلة…'));
      try {
        const candidate = await (local ? ResearchAI.generate : ResearchAI.online)(base, (n) => {
          if (token === job)
            info(n < 100 ? t('Chargement', 'تنزيل') + ' · ' + n + ' %' : t('Rédaction…', 'جارٍ الإعداد…'));
        });
        if (token === job) commit(candidate, true, 'questions');
      } catch (error) {
        if (token === job) {
          if (error.reason === 'revoked') {
            status('revoked');
            if (!db) return;
          }
          const msg = local
            ? t(
                'Modèle local non disponible. Utilisez le bouton de génération en ligne.',
                'النموذج المحلي غير متاح. استخدم زر التوليد عبر الإنترنت.',
              )
            : error.status === 401 || error.message === 'auth'
              ? t(
                  'Session expirée. Reconnectez-vous pour lancer la génération.',
                  'انتهت الجلسة. سجّل الدخول مجددًا للتوليد.',
                )
              : error.status === 429
                ? t('Limite temporaire. Réessayez dans une minute.', 'بلغت الحد المؤقت. أعد المحاولة بعد دقيقة.')
                : error.status === 400
                  ? t('Vérifiez les quatre champs du projet.', 'تحقق من حقول المشروع الأربعة.')
                  : error.reason === 'format' || error.message === 'format'
                    ? t(
                        'Le modèle a renvoyé des questions incomplètes. Le formulaire est conservé.',
                        'استجابة النموذج ناقصة. احتُفظ بالحقول.',
                      )
                    : error.reason === 'configuration' || error.reason === 'gateway-402'
                      ? t(
                          'Service IA à configurer par l’administrateur.',
                          'خدمة الذكاء الاصطناعي تحتاج إلى مراجعة المسؤول.',
                        )
                      : t(
                          'Le service ne répond pas. Votre saisie est conservée. Réessayez ou créez une trame sans IA.',
                          'الخدمة لا تستجيب. احتُفظ بالمدخلات. أعد المحاولة أو أنشئ قالبًا دون الذكاء الاصطناعي.',
                        );
          info(msg, true);
        }
      } finally {
        busy(false);
      }
    }
  });
  async function exportDoc(p, type) {
    if (exporting || (type !== 'word' && !canPresent())) return;
    const token = job,
      parts = report(p),
      index = db.active;
    exporting = true;
    info(t('Préparation du fichier…', 'جارٍ إعداد الملف…'));
    try {
      const word = type === 'word';
      if (!(word ? window.docx : window.PptxGenJS))
        await new Promise((ok, fail) => {
          const script = document.createElement('script');
          script.src = word ? 'vendor/docx.iife.js' : 'vendor/pptxgen.bundle.js';
          script.onload = ok;
          script.onerror = fail;
          document.head.append(script);
        });
      const blob = type === 'defense' ? await O.slides(p, O.defense(p, parts)) : await O[type](p, parts);
      if (token === job) {
        O.download(
          blob,
          'MACHROUI-' +
            p.kind +
            (type === 'defense' ? '-soutenance-' : '-') +
            (index + 1) +
            (word ? '.docx' : '.pptx'),
        );
        info(t('Fichier prêt.', 'الملف جاهز.'));
      }
    } catch (e) {
      console.error(e);
      if (token === job) info(t('Export impossible. Réessayez.', 'تعذر التصدير. أعد المحاولة.'), true);
    } finally {
      exporting = false;
    }
  }
  window.addEventListener('beforeunload', (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
  window.addEventListener('online', () => cloud?.refresh());
  window.addEventListener('payg-auth', (e) => login(e.detail.user));
  window.addEventListener('load', () => {
    if (db && !dirty) render();
  });
  new MutationObserver(() => {
    if (db && !dirty) {
      job++;
      render();
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
