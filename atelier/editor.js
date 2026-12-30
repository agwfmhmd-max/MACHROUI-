const template = require('./templates');
window.openField = async function ({ box, p, id, admin, lang, esc, t, dirty, request, mode, onCount }) {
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
  function header() {
    const saved = !!f.edition;
    return `<div class="eyebrow">ISCAE · ${t('Enquête de terrain', 'الاستبيان الميداني')}</div><h3>${label(spec.name)}</h3>
 <div class="field-summary"><b>${spec.questions.length} ${t('questions', 'سؤالًا')}</b><span>${t('Version', 'النسخة')} ${version || 1}</span><span>${f.enabled ? t('Collecte ouverte', 'الاستبيان منشور') : t('Non diffusé', 'غير منشور')}</span></div>
 ${p.sample ? `<strong class="big">${f.total} / ${p.sample}</strong><progress max="${p.sample}" value="${f.total}"></progress>` : `<strong class="big">${f.total}</strong>`}<p>${t('Réponses toutes versions confondues', 'إجمالي الردود لكل النسخ')} · ${t('Version affichée', 'النسخة المعروضة')} <b>${f.replies || 0}</b></p>
 ${f.enabled ? `<input dir="ltr" readonly id="fieldURL" aria-label="URL" value="${esc(link())}"><div class="actions">${button('copy', t('Copier le lien', 'نسخ الرابط'))}<a href="${esc(link())}" target="_blank" rel="noopener noreferrer">${t('Ouvrir l’enquête', 'فتح الاستبيان')} ↗</a></div>` : ''}
 <div class="actions">${current() ? button('edit', t('Modifier les questions', 'تعديل الأسئلة'), 'primary') : ''}
 ${saved ? button('results', t('Voir les résultats', 'عرض النتائج')) : ''}
 ${admin && current() ? button('publish', f.enabled ? t('Suspendre', 'إيقاف الاستقبال') : t('Publier l’enquête', 'نشر الاستبيان'), 'primary') : ''}
 ${!saved ? button('save', t('Enregistrer le modèle', 'حفظ النموذج')) : ''}</div>
 ${!admin ? t('La diffusion est contrôlée par le superviseur principal.', 'يتحكم المشرف الرئيسي في النشر.') : ''}
 ${saved ? `<div class="actions">${version > 1 ? button('prev', t('Version précédente', 'النسخة السابقة')) : ''}${!current() ? button('next', t('Version suivante', 'النسخة التالية')) + button('reload', t('Version actuelle', 'النسخة الحالية')) : ''}</div>` : ''}
 ${
   admin && current()
     ? `<details class="mr-settings"><summary>${t('Accès et adresse e-mail', 'عدد المشاركات والبريد الإلكتروني')}</summary>
<label><input type="checkbox" style="width:auto" data-once ${f.settings?.once ? 'checked' : ''}> ${t('Une seule réponse', 'السماح برد واحد فقط')}</label>
<label><input type="checkbox" style="width:auto" data-mail ${f.settings?.email ? 'checked' : ''}> ${t('Exiger une adresse e-mail', 'طلب البريد الإلكتروني عند الإرسال')}</label>
<p>${t('Par adresse déclarée si elle est demandée, sinon par navigateur. Sans limite si la première case est décochée. Le changement vaut pour les prochains envois.', 'عند اختيار رد واحد يُطبق الحد على البريد المدخل إن كان مطلوبًا، وإلا على المتصفح. ألغِ الخيار الأول لتعدد الردود. يسري التعديل على الإرسالات التالية.')}</p>
${button('settings', t('Appliquer', 'تطبيق'), 'primary')}</details>`
     : ''
 }
 <div class="field-message" role="status"></div>`;
  }
  function graph(label, count, total) {
    const pct = total ? Math.round((count * 1000) / total) / 10 : 0;
    return `<div class="mr-graph"><div><span>${esc(label)}</span><bdi>${count} · ${pct}%</bdi></div><div class="mr-track" role="img" aria-label="${esc(label)} ${pct}%"><i style="width:${pct}%"></i></div></div>`;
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
    ${[...counts].map(([day, n]) => graph(day, n, metadata.length)).join('')}
    ${metadata
      .map(
        (
          m,
          i,
        ) => `<details><summary><bdi>#${m.seq} · ${m.time ? new Date(m.time).toISOString().slice(0, 19).replace('T', ' ') : t('Heure non enregistrée', 'التوقيت غير مسجل')}</bdi> ${esc(m.email || '')}</summary>
    ${spec.questions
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
      .join('')}</details>`,
      )
      .join('')}</details>`;
  }
  function resultView() {
    if (!f.replies)
      return '<p>' + t('Aucune réponse pour cette version.', 'لا توجد ردود على هذه النسخة.') + '</p>';
    return (
      button('csv', t('Exporter en CSV', 'تصدير CSV')) +
      activity() +
      spec.questions
        .map((q, i) => {
          const valid = rows.map((row) => row[i]).filter((v) => v != null);
          const n = valid.length;
          let body = '';
          if (q.options.length)
            body = q.options
              .map((o, j) => {
                const count = valid.filter((v) => (Array.isArray(v) ? v.includes(j) : v === j)).length;
                return graph(o[lang], count, n);
              })
              .join('');
          else if (n && q.type === 'number') {
            valid.sort((a, b) => a - b);
            const med = (valid[Math.floor(n / 2)] + valid[Math.ceil(n / 2) - 1]) / 2;
            body =
              t('Moyenne', 'المتوسط') +
              ' ' +
              (valid.reduce((a, b) => a + b, 0) / n).toFixed(2) +
              ' · ' +
              t('Médiane', 'الوسيط') +
              ' ' +
              med;
            const width = (valid[n - 1] - valid[0]) / 5;
            const buckets = Array(width > 0 ? 5 : 1).fill(0);
            for (const val of valid) buckets[width ? Math.min(4, Math.floor((val - valid[0]) / width)) : 0]++;
            const fmt = new Intl.NumberFormat(lang, { maximumFractionDigits: 3 });
            body += buckets
              .map((c, k) =>
                graph(
                  width
                    ? fmt.format(valid[0] + width * k) +
                        (k === 4 ? ' – ' : ' – < ') +
                        fmt.format(valid[0] + width * (k + 1))
                    : fmt.format(valid[0]),
                  c,
                  n,
                ),
              )
              .join('');
          } else if (n)
            body =
              graph(t('Participation', 'نسبة الإجابة'), n, rows.length) +
              '<details><summary>' +
              t('Lire les réponses', 'قراءة الردود') +
              '</summary>' +
              valid.map((x) => '<p dir="auto">' + esc(x) + '</p>').join('') +
              '</details>';
          return (
            '<div class="answer"><h4>' + (i + 1) + '. ' + label(q) + ' · n = ' + n + '</h4>' + body + '</div>'
          );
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
      header() +
      '<details><summary>' +
      t('Aperçu des questions', 'معاينة الأسئلة') +
      '</summary>' +
      spec.questions.map((q, i) => '<p>' + (i + 1) + '. ' + label(q) + '</p>').join('') +
      '</details>' +
      (mode === 'results' && f.edition ? resultView() : '');
  }
  async function load(v, background = false) {
    clearTimeout(timer);
    if (!background) box.innerHTML = '<p>' + t('Chargement…', 'جارٍ التحميل…') + '</p>';
    try {
      const data = await request(url + (v ? '&edition=' + v : ''));
      if (!box.isConnected || editing || saving || (background && query('.mr-settings[open]'))) return;
      if (
        !background ||
        data.total !== f.total ||
        data.edition !== f.edition ||
        data.enabled !== f.enabled ||
        JSON.stringify(data.settings) !== JSON.stringify(f.settings)
      ) {
        const next = data.spec ? data : template(p);
        const list = [],
          log = [];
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
        query('[data-mail]').checked !== !!f.settings?.email)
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
    if (k === 'settings' && admin && current()) {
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
      const settings = { once: query('[data-once]').checked, email: query('[data-mail]').checked };
      saving = true;
      box.inert = true;
      clearTimeout(timer);
      try {
        // Create a closed draft first. A failed policy write can never open collection.
        if (!f.edition) await request(url, { prior: 0, spec, slug, enabled: false });
        await request(url, { prior: f.edition || 1, settings });
        saving = false;
        await load();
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
      return load(version);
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
