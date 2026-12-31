const template = require('./templates');
window.openField = async function ({ box, p, id, admin, lang, esc, t, dirty, request, mode, onCount }) {
  const plots = window.MrPlots;
  const url = 'field?id=' + encodeURIComponent(id);
  let f,
    spec,
    slug,
    version,
    rows = [],
    metadata = [],
    editing = false,
    saving = false,
    timer;
  const label = (x) => esc(x[lang]);
  const button = (action, msg, css = '') =>
    '<button type="button" data-field="' + action + '" class="' + css + '">' + esc(msg) + '</button>';
  const query = (selector) => box.querySelector(selector);
  const message = (msg) => {
    if (query('.field-message')) query('.field-message').textContent = msg;
  };
  const retry = () => {
    box.innerHTML =
      '<p>' +
      t(
        'Enquête indisponible. Vérifiez la synchronisation du projet.',
        'تعذر تحميل الاستبيان. تحقق من مزامنة المشروع.',
      ) +
      '</p>' +
      button('reload', t('Réessayer', 'إعادة المحاولة'));
  };
  const current = () => version === f.edition;
  const link = () => location.origin + '/' + slug + '/Enquete';
  function durationControl() {
    const automatic = Math.ceil(spec.questions.length / 5.5);
    return `<fieldset class="mr-duration">
      <legend>${t('Durée affichée sur l’enquête', 'المدة الظاهرة في الاستبيان')}</legend>
      <label class="mr-duration-row">${t('Estimation en minutes', 'المدة التقريبية بالدقائق')}
        <input type="number" data-minutes min="1" max="32767" step="1" inputmode="numeric" dir="ltr" placeholder="${automatic}" value="${f.settings?.minutes ?? ''}">
      </label>
      <div class="mr-presets">${[1, 2, 3, 4, 5, ''].map((m) => button('duration:' + m, m === '' ? t('Automatique', 'تلقائي') : String(m))).join('')}</div>
      <p>${t('Sans limite de temps. Le mode automatique estime la durée selon le nombre de questions.', 'هذه المدة للتقدير فقط. يحسب الوضع التلقائي المدة حسب عدد الأسئلة.')}</p>
    </fieldset>`;
  }
  function reflectDuration() {
    const input = query('[data-minutes]');
    if (!input) return;
    for (const item of box.querySelectorAll('[data-field^="duration:"]'))
      item.setAttribute('aria-pressed', String(item.dataset.field === 'duration:' + input.value));
  }
  function header() {
    const saved = !!f.edition;
    return `<div class="eyebrow">ISCAE · ${t('Enquête de terrain', 'الاستبيان الميداني')}</div><h3>${label(spec.name)}</h3>
 <div class="field-summary"><b>${spec.questions.length} ${t('questions', 'سؤالًا')}</b><span>${t('Version', 'النسخة')} ${version || 1}</span><span>${f.enabled ? t('Collecte ouverte', 'الاستبيان منشور') : t('Non diffusé', 'غير منشور')}</span></div>
 ${p.sample ? `<strong class="big">${f.total} / ${p.sample}</strong><progress max="${p.sample}" value="${f.total}"></progress>` : `<strong class="big">${f.total}</strong>`}<p>${t('Réponses toutes versions confondues', 'إجمالي الردود لكل النسخ')} · ${t('Version affichée', 'النسخة المعروضة')} <b>${f.replies || 0}</b></p>
 ${f.enabled ? `<input dir="ltr" readonly id="fieldURL" aria-label="URL" value="${esc(link())}"><div class="actions">${button('copy', t('Copier le lien', 'نسخ الرابط'))}<a href="${esc(link())}" target="_blank" rel="noopener noreferrer">${t('Ouvrir l’enquête', 'فتح الاستبيان')} ↗</a></div>` : ''}
 <div class="actions">${current() ? button('edit', t('Modifier les questions', 'تعديل الأسئلة'), 'primary') : ''}
 ${saved ? button('results', t('Résultats et graphiques', 'النتائج والرسوم البيانية'), 'primary') : ''}
 ${admin && current() ? button('publish', f.enabled ? t('Suspendre', 'إيقاف الاستقبال') : t('Publier l’enquête', 'نشر الاستبيان'), 'primary') : ''}
 ${!saved ? button('save', t('Enregistrer le modèle', 'حفظ النموذج')) : ''}</div>
 ${!admin ? t('La diffusion est contrôlée par le superviseur principal.', 'يتحكم المشرف الرئيسي في النشر.') : ''}
 ${saved ? `<div class="actions">${version > 1 ? button('prev', t('Version précédente', 'النسخة السابقة')) : ''}${!current() ? button('next', t('Version suivante', 'النسخة التالية')) + button('reload', t('Version actuelle', 'النسخة الحالية')) : ''}</div>` : ''}
 ${
   admin && current()
     ? `<details class="mr-settings"><summary>${t('Durée, participations et e-mail', 'المدة وعدد المشاركات والبريد الإلكتروني')}</summary>
${durationControl()}
<label><input type="checkbox" style="width:auto" data-once ${f.settings?.once ? 'checked' : ''}> ${t('Une seule réponse', 'السماح برد واحد فقط')}</label>
<label><input type="checkbox" style="width:auto" data-mail ${f.settings?.email ? 'checked' : ''}> ${t('Exiger une adresse e-mail', 'طلب البريد الإلكتروني عند الإرسال')}</label>
<p>${t('Une seule participation par navigateur et, si demandé, par adresse e-mail. Le même navigateur peut modifier sa réponse. Les réponses anonymes antérieures restent distinctes.', 'يُطبّق الحد على المتصفح وعلى البريد أيضًا عند طلبه. يمكن تعديل الرد من المتصفح نفسه. تبقى الردود السابقة التي لم ترتبط بمتصفح منفصلة.')}</p>
${button('settings', t('Appliquer', 'تطبيق'), 'primary')}</details>`
     : ''
 }
 <div class="field-message" role="status"></div>`;
  }
  function activity() {
    if (!admin || !metadata.length) return '';
    const counts = new Map();
    for (const entry of metadata)
      if (entry.time) {
        const day = entry.time.slice(0, 10);
        counts.set(day, (counts.get(day) || 0) + 1);
      }
    return `<details class="mr-settings mr-log"><summary>${t('Statistiques de participation et coordonnées', 'إحصائيات المشاركة ومعلومات المجيبين')} · UTC</summary>
    ${[...counts].map(([day, n]) => plots.bar(esc(day), n, metadata.length)).join('')}
    ${metadata
      .map(
        (
          m,
          i,
        ) => `<details><summary><bdi>#${m.seq} · ${m.time ? new Date(m.time).toISOString().slice(0, 19).replace('T', ' ') : t('Heure non enregistrée', 'التوقيت غير مسجل')}</bdi> ${esc(m.email || '')}</summary>
    <div data-detail="${i}"></div></details>`,
      )
      .join('')}</details>`;
  }
  function overview() {
    const n = rows.length;
    const completed = rows.reduce((sum, row) => sum + row.filter((a) => a != null).length, 0);
    const slots = n * spec.questions.length;
    const rate = slots ? Math.round((completed * 1000) / slots) / 10 : 0;
    return `<div class="mr-overview" tabindex="-1">
      ${slots ? plots.ring([completed, slots - completed], t('Complété', 'الاكتمال'), rate + '%') : ''}
      <div><span class="mr-total">${t('Graphiques des réponses', 'الرسوم البيانية للإجابات')}</span>
      <b>${t('Réponses', 'الردود')} · ${n}</b> &nbsp; ${t('Version', 'النسخة')} ${version}
      ${
        slots
          ? `<div>${completed} / ${slots} ${t('champs remplis', 'خانة مُعبأة')}</div>
      <select class="mr-picker" aria-label="${t('Graphique par question', 'الرسم حسب السؤال')}"><option value="">${t('Choisir une question', 'اختر رسم سؤال')}</option>
      ${spec.questions.map((q, i) => `<option value="${i}">${i + 1} · ${label(q)}</option>`).join('')}</select>`
          : `<p>${t('Les graphiques apparaîtront dès la première réponse à cette version.', 'تظهر الرسوم فور ورود أول رد على هذه النسخة.')}</p>
      ${version > 1 && f.total ? button('prev', t('Voir la version précédente', 'عرض النسخة السابقة')) : ''}`
      }
      </div></div>`;
  }
  function resultView() {
    if (!f.replies) return '';
    return (
      '<div class="mr-chart-header"><h3>' +
      t('Distribution par question', 'توزيع الإجابات حسب السؤال') +
      '</h3>' +
      button('csv', t('Exporter en CSV', 'تصدير CSV')) +
      '</div>' +
      activity() +
      spec.questions
        .map((q, i) => {
          const valid = rows.map((row) => row[i]).filter((v) => v != null);
          const n = valid.length;
          let body = '';
          if (!n) body = '<p>' + t('Aucune réponse à cette question.', 'لا توجد إجابة لهذا السؤال.') + '</p>';
          else if (q.options.length) {
            const counts = q.options.map(() => 0);
            for (const v of valid) for (const j of Array.isArray(v) ? v : [v]) counts[j]++;
            const multiple = q.type === 'multiple';
            body =
              (multiple
                ? '<small>' +
                  t(
                    'Choix multiples · pourcentage des répondants par option',
                    'اختيارات متعددة · النسبة من المجيبين عن السؤال لكل خيار',
                  ) +
                  '</small>'
                : '') +
              plots.split(
                q.options.map((option, j) => [label(option), counts[j]]),
                n,
                t,
                multiple,
              );
          } else if (q.type === 'number') body = plots.histogram(valid, t, lang);
          else
            body =
              plots.participation(n, rows.length, t) +
              '<details><summary>' +
              t('Lire les réponses', 'قراءة الردود') +
              '</summary>' +
              valid.map((x) => '<p dir="auto">' + esc(x) + '</p>').join('') +
              '</details>';
          return `<article class="answer mr-figure" data-plot="${i}"><h4>${i + 1}. ${label(q)} · <bdi dir="ltr">n = ${n}</bdi></h4>${body}</article>`;
        })
        .join('')
    );
  }
  function csv() {
    const cell = (v) =>
      '"' +
      String(v ?? '')
        .replace(/^(?=\s*[=+@-])/, "'")
        .replaceAll('"', '""') +
      '"';
    const lines = [
      spec.questions.map((q) => q[lang]),
      ...rows.map((row) =>
        row.map((v, i) => {
          const q = spec.questions[i];
          return v != null && q.options.length
            ? [v]
                .flat()
                .map((j) => q.options[j][lang])
                .join(' | ')
            : v;
        }),
      ),
    ];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob(['\ufeff' + lines.map((row) => row.map(cell).join(';')).join('\r\n')], {
        type: 'text/csv;charset=utf-8',
      }),
    );
    a.download = slug + '-v' + version + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function show() {
    box.innerHTML =
      (mode === 'results' && f.edition ? overview() : '') +
      header() +
      '<details><summary>' +
      t('Aperçu des questions', 'معاينة الأسئلة') +
      '</summary>' +
      spec.questions.map((q, i) => '<p>' + (i + 1) + '. ' + label(q) + '</p>').join('') +
      '</details>' +
      (mode === 'results' && f.edition ? resultView() : '');
    reflectDuration();
    // Build the individual response only if the principal actually opens it.
    if (admin)
      box.querySelectorAll('[data-detail]').forEach((node) => {
        const i = Number(node.dataset.detail);
        node.parentElement.ontoggle = () => {
          if (node.isConnected && node.parentElement.open && !node.hasChildNodes())
            node.innerHTML = spec.questions
              .map((q, j) => {
                const a = rows[i]?.[j];
                return (
                  '<p><b>' +
                  label(q) +
                  '</b><br>' +
                  (a == null
                    ? '—'
                    : q.options.length
                      ? [a]
                          .flat()
                          .map((k) => label(q.options[k]))
                          .join(' · ')
                      : esc(a)) +
                  '</p>'
                );
              })
              .join('');
        };
      });
    const picker = query('.mr-picker');
    if (picker)
      picker.onchange = () => {
        const index = picker.value;
        if (index === '') return;
        const plot = query('[data-plot="' + index + '"]');
        plot?.scrollIntoView({ block: 'start' });
        picker.value = '';
      };
  }
  async function load(v, background = false) {
    clearTimeout(timer);
    if (!background) box.innerHTML = '<p>' + t('Chargement…', 'جارٍ التحميل…') + '</p>';
    try {
      const first = !background && mode === 'results';
      const data = await request(
        url + (v ? '&edition=' + v : '') + (first ? '&results=1' + (admin ? '&info=1' : '') : ''),
      );
      if (!box.isConnected || editing || saving || (background && query('.mr-settings[open]'))) return;
      if (
        !background ||
        data.total !== f.total ||
        data.edits !== f.edits ||
        data.edition !== f.edition ||
        data.enabled !== f.enabled ||
        JSON.stringify(data.settings) !== JSON.stringify(f.settings)
      ) {
        const next = data.spec ? data : template(p);
        const list = data.first?.answers.slice(0, data.replies) || [],
          log = data.first?.details?.slice(0, data.replies) || [];
        if (mode === 'results')
          while (list.length < (data.replies || 0)) {
            const page = await request(
              url + '&edition=' + data.version + '&offset=' + list.length + (admin ? '&info=1' : ''),
            );
            if (!box.isConnected || editing || saving) return;
            if (!page.answers?.length) throw Error('missing answers');
            if (admin && page.details) log.push(...page.details.slice(0, data.replies - list.length));
            list.push(...page.answers.slice(0, data.replies - list.length));
          }
        f = data;
        onCount(data);
        spec = next.spec;
        slug = next.slug;
        version = f.version || 0;
        rows = list;
        metadata = log;
        show();
      }
    } catch {
      if (!editing && !saving) {
        if (!background) retry();
        else message(t('Actualisation interrompue', 'توقّف تحديث النتائج'));
      }
    } finally {
      if (box.isConnected && !editing && !saving && f?.enabled && current())
        timer = setTimeout(() => {
          if (box.isConnected && !editing && !saving) load(undefined, true);
        }, 25000);
    }
  }
  const pairInputs = (value, key, max) =>
    ['fr', 'ar']
      .map(
        (l) =>
          '<label>' +
          l.toUpperCase() +
          '<textarea dir="' +
          (l === 'ar' ? 'rtl' : 'ltr') +
          '" data-key="' +
          key +
          '.' +
          l +
          '" required maxlength="' +
          max +
          '" rows="2">' +
          esc(value[l]) +
          '</textarea></label>',
      )
      .join('');
  const types = {
    single: t('Choix unique', 'اختيار واحد'),
    multiple: t('Choix multiples', 'اختيار متعدد'),
    number: t('Nombre', 'رقم'),
    text: t('Texte', 'نص'),
  };
  let directory;
  async function teamControls() {
    const target = query('[data-team-list]');
    if (!target) return;
    try {
      directory ??= request('field?team=active').then((r) => r.members);
      const list = await directory;
      if (!target.isConnected) return;
      target.innerHTML =
        '<p>' +
        t(
          'Par défaut, les membres actifs de l’équipe publique apparaissent en bas de chaque page. La sélection ne change pas les droits d’accès.',
          'يظهر الأعضاء النشطون في قائمة الفريق العامة أسفل كل صفحة تلقائيًا. اختيار الأسماء لا يغيّر صلاحيات الدخول.',
        ) +
        '</p>' +
        '<label><input type="checkbox" style="width:auto" data-team-all ' +
        (!spec.teamIds ? 'checked' : '') +
        '> ' +
        t(
          'Toute l’équipe active, y compris les futurs membres',
          'كل الفريق النشط، بما في ذلك الأعضاء الجدد',
        ) +
        '</label>' +
        list
          .map(
            (m) =>
              '<label><input type="checkbox" style="width:auto" data-person="' +
              esc(m.id) +
              '" ' +
              (!spec.teamIds || spec.teamIds.includes(m.id) ? 'checked' : '') +
              '> ' +
              esc(t(m.name_fr, m.name_ar) || m.name_fr || m.name_ar) +
              '</label>',
          )
          .join('');
      target.onchange = (event) => {
        const all = query('[data-team-all]'),
          checks = Array.from(target.querySelectorAll('[data-person]'));
        if (event.target === all) {
          if (all.checked) {
            delete spec.teamIds;
            checks.forEach((c) => (c.checked = true));
            return;
          }
        } else all.checked = false;
        spec.teamIds = checks.filter((c) => c.checked).map((c) => c.dataset.person);
      };
    } catch {
      directory = null;
      target.textContent = t(
        'Équipe indisponible. La sélection enregistrée est conservée.',
        'تعذر تحميل الفريق. سيبقى الاختيار المحفوظ كما هو.',
      );
    }
  }
  function editor(focus) {
    clearTimeout(timer);
    editing = true;
    dirty(true);
    box.innerHTML = `<h3>${t('Modifier l’enquête', 'تحرير الاستبيان')}</h3><p>${t('Chaque modification enregistrée crée une version. Le lien reste le même. Les réponses précédentes sont conservées séparément.', 'يُنشئ الحفظ نسخة جديدة على الرابط نفسه، وتظل الردود السابقة محفوظة في نسختها.')}</p>
 <div class="field-message" role="alert"></div>
 ${!f.edition ? '<label>' + t('Adresse du projet', 'اسم المشروع في الرابط') + '<input dir="ltr" required maxlength="80" pattern="[a-z0-9][a-z0-9\\-]{1,79}" data-key="slug" value="' + esc(slug) + '"></label>' : ''}
 <details><summary>${t('Titre et introduction', 'العنوان والمقدمة')}</summary>${['name', 'title', 'intro'].map((k, i) => '<h4>' + [t('Nom', 'الاسم'), t('Titre', 'العنوان'), t('Offre', 'العرض')][i] + '</h4><div class="lab-grid">' + pairInputs(spec[k], k, [240, 500, 900][i]) + '</div>').join('')}</details>
 <details data-team-panel><summary>${t('Équipe dans le pied de page', 'أعضاء الفريق في التذييل')}</summary><div data-team-list></div></details>
 ${spec.questions
   .map((q, i) => {
     const path = 'questions.' + i;
     return `<details class="answer" id="fq${i}" ${i === focus ? 'open' : ''}><summary>${i + 1}. ${label(q) || t('Nouvelle question', 'سؤال جديد')}</summary>
 <div class="lab-grid">${pairInputs(q, path, 640)}</div><div class="actions"><select data-key="${path}.type">${Object.entries(
   types,
 )
   .map(
     ([type, l]) =>
       '<option value="' + type + '" ' + (q.type === type ? 'selected' : '') + '>' + l + '</option>',
   )
   .join(
     '',
   )}</select><label><input type="checkbox" style="width:auto" data-key="${path}.required" ${q.required ? 'checked' : ''}> ${t('Obligatoire', 'إلزامي')}</label></div>
 ${q.options.map((o, j) => '<div class="lab-grid">' + pairInputs(o, path + '.options.' + j, 180) + '</div>' + (q.options.length > 2 ? button('minus:' + i + ':' + j, t('Retirer ce choix', 'إزالة الخيار')) : '')).join('')}
 <div class="actions">${q.options.length && q.options.length < 30 ? button('option:' + i, t('Ajouter un choix', 'إضافة خيار')) : ''}${i ? button('up:' + i, '↑') : ''}${i < spec.questions.length - 1 ? button('down:' + i, '↓') : ''}${spec.questions.length > 1 ? button('remove:' + i, t('Retirer la question', 'حذف السؤال')) : ''}</div></details>`;
   })
   .join('')}
 <div class="actions field-save">${spec.questions.length < 60 ? button('add', t('Ajouter une question', 'إضافة سؤال')) : ''}${button('save', t('Enregistrer', 'حفظ'), 'primary')}${button('cancel', t('Annuler', 'إلغاء'))}</div>`;
    query('[data-team-panel]').ontoggle = (e) => {
      if (e.target.open) teamControls();
    };
    if (focus != null) query('#fq' + focus)?.scrollIntoView({ block: 'center' });
  }
  box.addEventListener('input', (e) => {
    const input = e.target,
      key = input.dataset.key;
    if (input.matches('[data-minutes]')) return reflectDuration();
    if (!key) return;
    if (key === 'slug') {
      slug = input.value;
      return;
    }
    const parts = key.split('.'),
      last = parts.pop(),
      o = parts.reduce((o, k) => o[k], spec);
    o[last] = last === 'required' ? input.checked : input.value;
    if (last === 'type') {
      o.options = ['multiple', 'single'].includes(o.type)
        ? o.options.length
          ? o.options
          : [
              { ar: '', fr: '' },
              { ar: '', fr: '' },
            ]
        : [];
      editor(+parts[1]);
    }
  });
  async function save(publish) {
    for (const input of box.querySelectorAll('[data-key]')) {
      if (!input.checkValidity() || (input.required && !input.value.trim())) {
        input.closest('details')?.setAttribute('open', '');
        input.focus();
        input.reportValidity();
        return;
      }
    }
    if (
      publish &&
      !f.enabled &&
      query('[data-once]') &&
      (query('[data-once]').checked !== !!f.settings?.once ||
        query('[data-mail]').checked !== !!f.settings?.email ||
        query('[data-minutes]').value !== String(f.settings?.minutes ?? '') ||
        !query('[data-minutes]').validity.valid)
    ) {
      query('.mr-settings').open = true;
      message(t('Appliquez les réglages avant de publier.', 'اضغط «تطبيق» لحفظ الإعدادات قبل النشر.'));
      return;
    }
    const update = !publish || !f.edition;
    if (update && f.edition && JSON.stringify(spec) === JSON.stringify(original)) {
      editing = false;
      dirty(false);
      return load();
    }
    if (
      (publish || f.enabled) &&
      !confirm(
        publish
          ? f.enabled
            ? t('Suspendre la collecte ?', 'إيقاف استقبال الردود؟')
            : t(
                'Publier le titre, la présentation, les questions et l’équipe sélectionnée sur le lien public ?',
                'نشر العنوان والتقديم والأسئلة والفريق المحدد عبر الرابط العام؟',
              )
          : t('Appliquer cette version sur le lien public ?', 'اعتماد هذه النسخة على الرابط العام؟'),
      )
    )
      return;
    clearTimeout(timer);
    saving = true;
    box.inert = true;
    message(t('Enregistrement…', 'جارٍ الحفظ…'));
    try {
      await request(url, {
        prior: f.edition,
        slug,
        spec: update ? spec : null,
        enabled: publish ? !f.enabled : null,
      });
      saving = false;
      editing = false;
      box.inert = false;
      if (!box.isConnected) return;
      dirty(false);
      await load();
      message(t('Enregistré', 'تم الحفظ'));
    } catch (e) {
      saving = false;
      box.inert = false;
      message(
        e.status === 409
          ? t(
              'Cette adresse est prise ou la version a changé. Vérifiez le lien ou rechargez.',
              'الرابط مستخدم أو تغيرت النسخة. تحقق من الرابط أو أعد التحميل.',
            )
          : t(
              'Échec de l’enregistrement. Vérifiez les deux langues, les doublons et la connexion.',
              'تعذر الحفظ. راجع اللغتين وتكرار الأسئلة والخيارات والاتصال.',
            ),
      );
      query('.field-message')?.scrollIntoView({ block: 'center' });
    }
  }
  let original;
  box.onclick = async (e) => {
    const action = e.target.closest('[data-field]')?.dataset.field;
    if (!action || saving) return;
    const [k, index, j] = action.split(':'),
      i = +index,
      qs = spec?.questions;
    if (k === 'reload') return load();
    if (k === 'duration' && admin && current()) {
      query('[data-minutes]').value = index;
      reflectDuration();
      return;
    }
    if (k === 'settings' && admin && current()) {
      const duration = query('[data-minutes]');
      if (!duration.reportValidity()) return;
      if (
        !f.edition &&
        !confirm(
          t(
            'Enregistrer le modèle sans publier et appliquer les réglages ?',
            'حفظ النموذج دون نشر وتطبيق الإعدادات؟',
          ),
        )
      )
        return;
      const settings = {
        once: query('[data-once]').checked,
        email: query('[data-mail]').checked,
        minutes: duration.value === '' ? null : duration.valueAsNumber,
      };
      saving = true;
      box.inert = true;
      clearTimeout(timer);
      try {
        // Create a closed draft first. A failed policy write can never open collection.
        if (!f.edition) await request(url, { prior: 0, spec, slug, enabled: false });
        await request(url, { prior: f.edition || 1, settings });
        saving = false;
        await load();
        const summary = query('.mr-settings');
        if (summary) summary.open = true;
        message(t('Paramètres enregistrés', 'حُفظت الإعدادات'));
      } catch {
        message(t('Échec. Actualisez la page.', 'تعذر الحفظ، حدّث الصفحة.'));
      } finally {
        saving = false;
        box.inert = false;
      }
      return;
    }
    if (k === 'prev' || k === 'next') return load(version + (k === 'prev' ? -1 : 1));
    if (k === 'results') {
      mode = 'results';
      await load(version);
      query('.mr-overview')?.scrollIntoView({ block: 'start' });
      return;
    }
    if (k === 'csv') return csv();
    if (k === 'copy') {
      try {
        await navigator.clipboard.writeText(link());
        message(t('Lien copié', 'تم نسخ الرابط'));
      } catch {
        query('#fieldURL').select();
      }
      return;
    }
    if (k === 'edit') {
      original = structuredClone(spec);
      return editor(0);
    }
    if (k === 'publish' || k === 'save') return save(k === 'publish');
    if (k === 'cancel') {
      editing = false;
      dirty(false);
      return load();
    }
    if (k === 'add') {
      qs.push({ ar: '', fr: '', type: 'text', required: false, options: [] });
      return editor(qs.length - 1);
    }
    if (k === 'option') qs[i].options.push({ ar: '', fr: '' });
    if (k === 'minus') qs[i].options.splice(+j, 1);
    if (k === 'remove') qs.splice(i, 1);
    if (k === 'up' || k === 'down') {
      const dest = i + (k === 'up' ? -1 : 1);
      qs.splice(dest, 0, qs.splice(i, 1)[0]);
      return editor(dest);
    }
    editor(Math.min(i, qs.length - 1));
  };
  await load();
};
