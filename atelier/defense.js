(function () {
  'use strict';
  const L = window.MachrouiLab,
    M = window.ResearchModel;
  const ar = () => document.documentElement.lang === 'ar',
    lang = () => (ar() ? 'ar' : 'fr');
  const t = (fr, a) => (ar() ? a : fr);
  const esc = (s) =>
    String(s ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const fmt = (x, d = 2) =>
    Number.isFinite(x) ? x.toLocaleString('fr-FR', { maximumFractionDigits: d }) : '—';
  const price = (x) => fmt(x, 0) + ' MRU';
  const bdi = (x) => `<bdi dir="ltr">${esc(x)}</bdi>`;
  const button = (key, text, active = false) =>
    `<button type="button" data-act="${key}" class="${active ? 'primary' : ''}">${text}</button>`;
  const toolNames = () => ({
    jury: t('Jury virtuel IA', 'لجنة المناقشة الذكية'),
    defense: t('Mode soutenance', 'وضع المناقشة'),
  });
  const failed = () => t('Chargement impossible. Réessayez.', 'تعذّر التحميل. أعد المحاولة.');
  const subtitle = (text) => `<div class="eyebrow">${text}</div>`;
  const modelNote = (p) =>
    p.kind === 'takaful'
      ? t(
          'Solde du fonds mutualisé, distinct du bénéfice du gestionnaire.',
          'رصيد صندوق التكافل مستقل عن ربح المسير.',
        )
      : p.kind === 'solar'
        ? t(
            'Scénario central PAYG • flux mensuels avant impôt, tarif client constant.',
            'السيناريو الأساسي • تدفقات شهرية قبل الضريبة، بسعر ثابت للعميل.',
          )
        : t(
            'Projection sur cinq ans • flux annuels après impôt.',
            'توقعات خمس سنوات • تدفقات سنوية بعد الضريبة.',
          );
  function metrics(r) {
    return [
      price(r.npv),
      r.irr === null ? '—' : fmt(r.irr * 100) + ' %',
      r.paybackMonths == null ? '> 60' : fmt(r.paybackMonths, 0),
      fmt(r.pi, 3),
    ];
  }
  function indicators(r) {
    return `<div class="lab-figures">${['VAN', 'TRI', t('DR · mois', 'DR · أشهر'), 'IP'].map((name, i) => `<div><span>${name}</span><b>${bdi(metrics(r)[i])}</b></div>`).join('')}</div>`;
  }
  function comparison(base, after) {
    const delta = after.npv - base.npv;
    const rows = metrics(base)
      .map(
        (x, i) =>
          `<tr><th>${['VAN', 'TRI', t('DR · mois', 'DR · أشهر'), 'IP'][i]}</th><td>${bdi(x)}</td><td>${bdi(metrics(after)[i])}</td></tr>`,
      )
      .join('');
    const max = Math.max(1, ...[...base.annual, ...after.annual].map(Math.abs));
    const bar = (value, color) =>
      `<span class="dc-bar"><i style="background:${color};width:${(50 * Math.abs(value)) / max}%;left:${value < 0 ? 50 + (50 * value) / max : 50}%"></i></span>`;
    return `<div class="dc-delta ${delta < 0 ? 'down' : ''}">Δ VAN <b>${bdi(price(delta))}</b></div>
      <div class="table-box"><table class="lab-sheet"><thead><tr><th>${t('Indicateur', 'المؤشر')}</th><th>${t('Avant', 'قبل')}</th><th>${t('Après', 'بعد')}</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h4>${t('Flux nets annuels · MRU', 'التدفقات السنوية الصافية · MRU')}</h4>
      <div class="dc-series"><span>● ${t('Avant', 'قبل')}</span><span>● ${t('Après', 'بعد')}</span></div>
      ${base.annual.map((x, i) => `<div class="dc-flow"><b>${t('A', 'س')}${i + 1}</b><div dir="ltr">${bar(x, '#23bfa5')}${bar(after.annual[i], '#da9633')}</div><span>${bdi(fmt(x, 0))}${bdi(fmt(after.annual[i], 0))}</span></div>`).join('')}`;
  }
  function crisis(root, { p, solar }) {
    const base = L.project(p, solar);
    const controls = [
      ['equipment', t('Hausse des coûts d’équipement', 'ارتفاع تكلفة المعدات'), 20, 100, '%'],
      ['demand', t('Baisse de la clientèle', 'تراجع العملاء'), 30, 100, '%'],
      ['loss', t('Impayés supplémentaires', 'زيادة نسبة التعثر'), 5, 100, t('points', 'نقاط')],
      ['exchange', t('Hausse du change', 'ارتفاع سعر الصرف'), 15, 100, '%'],
      ['imported', t('Part importée estimée', 'الحصة المستوردة المفترضة'), 50, 100, '%'],
      ['outage', t('Arrêt par an', 'مدة التوقف سنويًا'), 30, 365, t('jours', 'يوم')],
    ];
    root.innerHTML = `<div class="lab-grid dc-crisis"><section class="box"><h3>${t('Scénarios de crise', 'محاكاة الأزمات')}</h3><p>${t('Combinez les chocs ou choisissez un exemple. La simulation ne modifie pas votre étude.', 'اجمع بين الصدمات أو اختر مثالًا. تبقى فرضيات الدراسة المحفوظة كما هي.')}</p>
    ${controls
      .map(
        ([
          key,
          label,
          v,
          max,
          unit,
        ]) => `<div class="dc-control"><label for="dc-${key}">${label}</label>${button(key, `${key === 'demand' ? '−' : key === 'outage' || key === 'imported' ? '' : '+'}${v} ${unit}`)}
    <input id="dc-${key}" type="range" dir="ltr" data-shock="${key}" min="0" max="${max}" step="1" value="${L.defaults[key]}"><output></output></div>`,
      )
      .join('')}
    ${button('reset', t('Rétablir la base', 'استعادة القيم الأساسية'))}
    <p class="help">${modelNote(p)} ${p.kind === 'solar' ? t('Équipement et change touchent les kits et les actifs matériels.', 'تؤثر المعدات والصرف في تكلفة الأنظمة والأصول المادية.') : t('Équipement appliqué à l’investissement initial. Change appliqué à la part importée de l’investissement et du coût unitaire.', 'تطبق زيادة المعدات على الاستثمار الأولي، والصرف على الحصة المستوردة من الاستثمار وتكلفة الوحدة.')}
    ${t('Arrêt proportionnel aux jours sur 365. Le taux d’impayés est plafonné à 100 %.', 'ينخفض النشاط بنسبة أيام التوقف من 365 يومًا. الحد الأقصى للتعثر 100٪.')}</p></section>
    <section class="box"><div data-results aria-live="polite"></div><p class="help">${t('DR simple en mois. IP = 1 + VAN / mise initiale nette. Le tiret indique un résultat non défini.', 'فترة الاسترداد البسيطة بالأشهر. مؤشر الربحية يساوي 1 زائد القيمة الحالية الصافية مقسومة على الاستثمار الأولي الصافي. تشير الشرطة إلى نتيجة غير معرّفة.')}</p></section></div>`;
    const inputs = Array.from(root.querySelectorAll('[data-shock]'));
    function update() {
      const values = {};
      inputs.forEach((el, i) => {
        values[el.dataset.shock] = Number(el.value);
        el.nextElementSibling.textContent = el.value + ' ' + controls[i][4];
      });
      root.querySelector('[data-results]').innerHTML = comparison(base, L.project(p, solar, values));
    }
    root.oninput = update;
    root.onclick = (e) => {
      const key = e.target.closest('[data-act]')?.dataset.act;
      if (!key) return;
      inputs.forEach((el, i) => {
        if (key === 'reset') el.value = L.defaults[el.dataset.shock];
        if (el.dataset.shock === key) el.value = controls[i][2];
      });
      update();
    };
    update();
  }
  function controls(root, ctx) {
    const { request, roster } = ctx;
    const labels = {
      none: t('Masqué', 'مخفي'),
      all: t('Tous les membres', 'كل الأعضاء'),
      selected: t('Membres sélectionnés', 'أعضاء محددون'),
    };
    function draw({ tools }) {
      if (!root.isConnected) return;
      root.innerHTML = `<h3>${t('Accès à la soutenance', 'صلاحيات المناقشة')}</h3><p>${t('Réglages indépendants de l’assistant général et des téléchargements.', 'هذه الخيارات مستقلة عن المساعد العام وتنزيل الملفات.')}</p><div class="dc-access">${Object.entries(
        toolNames(),
      )
        .map(([key, title]) => {
          const v = tools[key];
          return `<fieldset data-policy="${key}"><legend>${title}</legend>
        <select aria-label="${title}">${Object.entries(labels)
          .map(([id, name]) => `<option value="${id}" ${v.scope === id ? 'selected' : ''}>${name}</option>`)
          .join('')}</select>
        <div class="dc-members" ${v.scope !== 'selected' ? 'hidden' : ''}>${roster.map((m) => `<label><input type="checkbox" value="${esc(m.name)}" ${v.names.includes(m.name) ? 'checked' : ''}>${esc(m.name)}</label>`).join('')}</div>
        <div class="actions">${button('apply', t('Appliquer', 'تطبيق'), true)}<output role="status">${esc(labels[v.scope])}</output></div></fieldset>`;
        })
        .join('')}</div>`;
      root.querySelectorAll('fieldset').forEach((box) => {
        const select = box.querySelector('select'),
          out = box.querySelector('output'),
          key = box.dataset.policy;
        box.onchange = () => {
          box.querySelector('.dc-members').hidden = select.value !== 'selected';
          out.textContent = t('Non enregistré', 'لم يُحفظ بعد');
        };
        box.querySelector('button').onclick = async () => {
          const names = Array.from(box.querySelectorAll('input:checked'), (el) => el.value);
          if (select.value === 'selected' && !names.length) {
            out.textContent = t('Choisissez au moins un membre.', 'اختر عضوًا واحدًا على الأقل.');
            return;
          }
          box.disabled = true;
          out.textContent = '…';
          try {
            const { tools } = await request('field?tools=1', { feature: key, scope: select.value, names });
            if (
              tools[key].scope !== select.value ||
              (select.value === 'selected' && names.some((n) => !tools[key].names.includes(n)))
            )
              throw Error('save');
            out.textContent = t('Enregistré', 'تم الحفظ') + ' · ' + labels[select.value];
          } catch {
            out.textContent = t('Échec de sauvegarde. Réessayez.', 'تعذّر الحفظ. أعد المحاولة.');
          } finally {
            box.disabled = false;
          }
        };
      });
    }
    request('field?tools=1')
      .then(draw)
      .catch(() => (root.textContent = failed()));
  }
  const statuses = () => ({
    documented: t('Justificatif fourni', 'موثّق من الفريق'),
    field: t('Enquête', 'استبيان ميداني'),
    estimate: t('Hypothèse', 'فرضية تقديرية'),
    check: t('À vérifier', 'يحتاج إلى تحقق'),
  });
  const badge = (key) => `<span class="dc-badge dc-${key}">${statuses()[key]}</span>`;
  function proofs(root, ctx) {
    const { p, solar, count, saveProof } = ctx;
    const rows = L.register(p, solar, lang());
    const labels = statuses();
    const form = `<div class="box"><h3>${t('Fiabilité des données', 'مصداقية البيانات')}</h3><p>${t('Reliez chaque valeur à une pièce datée ou à une question de l’enquête. Une valeur modifiée repasse en vérification. Les références sont déclarées par l’équipe.', 'اربط كل قيمة بوثيقة مؤرخة أو بسؤال في الاستبيان. عند تغيّر القيمة تعود إلى المراجعة. توثيق المراجع من مسؤولية الفريق.')}</p>
    <div class="dc-series">${Object.keys(labels)
      .map((k) => badge(k))
      .join('')}</div>
    <div class="dc-record">${badge('field')} ${t('Réponses enregistrées', 'الردود المسجلة')} <b>${count ?? '—'}</b> · Échantillon</div>
    ${
      p.evidence?.market?.[lang()]
        ? `<details><summary>${t('Repères de marché', 'مراجع السوق')}</summary><p>${esc(p.evidence.market[lang()])}</p>${(
            p.evidence.market.refs || []
          )
            .filter((x) => /^https:\/\//.test(x[1]))
            .map(
              (x) => `<a href="${esc(x[1])}" rel="noopener noreferrer" target="_blank">${esc(x[0])} ↗</a>`,
            )
            .join(' · ')}</details>`
        : ''
    }
    <div class="dc-records">${rows
      .map(
        (
          r,
          i,
        ) => `<details data-row="${i}"><summary><span>${esc(r.label)}</span><bdi dir="ltr">${fmt(r.value, 4)} ${esc(r.unit)}</bdi>${badge(r.status)}</summary>
    ${r.changed ? `<p>${t('Ancienne valeur', 'القيمة السابقة')} · ${fmt(p.proofs[r.key].value, 4)}</p>` : ''}
    <label>${t('Origine de la valeur', 'مصدر القيمة')}<select>${Object.entries(labels)
      .map(([k, n]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${n}</option>`)
      .join('')}</select></label>
    <label>${t('Référence, date, page ou numéro de question', 'المرجع والتاريخ والصفحة أو رقم السؤال')}<input type="text" maxlength="340" value="${esc(r.source)}" dir="auto"></label>
    <div class="actions">${button('saveProof', t('Enregistrer les sources', 'حفظ المصادر'), true)}<output></output></div></details>`,
      )
      .join('')}</div></div>`;
    root.innerHTML = form;
    root.oninput = (e) => {
      const box = e.target.closest('[data-row]');
      if (box) box.dataset.edited = '1';
    };
    root.onclick = (e) => {
      const b = e.target.closest('[data-act=saveProof]');
      if (!b) return;
      const updates = {};
      b.closest('details').dataset.edited = '1';
      for (const box of root.querySelectorAll('[data-row][data-edited]')) {
        const r = rows[+box.dataset.row],
          status = box.querySelector('select').value,
          source = box.querySelector('input').value.trim();
        if (['documented', 'field'].includes(status) && source.length < 4) {
          box.open = true;
          box.scrollIntoView({ block: 'center' });
          box.querySelector('output').textContent = t('Précisez la référence.', 'أضف مرجعًا محددًا.');
          return;
        }
        if (status === 'field' && !count && !p.answers.length) {
          box.open = true;
          box.scrollIntoView({ block: 'center' });
          box.querySelector('output').textContent = t('Aucune réponse disponible.', 'لا توجد ردود متاحة.');
          return;
        }
        updates[r.key] = { value: r.value, status, source };
      }
      saveProof(updates);
    };
  }
  function board(root, ctx) {
    const { items, counts, roster, solar, request } = ctx;
    const rows = items.map(({ id, p, i, name }) => {
      const count = counts.find((x) => x.pid === id)?.total;
      const members = roster.filter((m) => m.id === id);
      const metrics = L.project(p, solar);
      const docs = L.register(p, solar, lang());
      const checks = [
        [members.length, t('Affecter un membre', 'إسناد عضو')],
        [
          count != null && counts.some((x) => x.pid === id && x.edition > 0),
          t('Créer l’enquête', 'إنشاء الاستبيان'),
        ],
        [count >= p.sample, t('Compléter l’échantillon', 'استكمال العينة')],
        [
          p.sources?.trim() || docs.some((x) => x.status === 'documented'),
          t('Ajouter des sources', 'إضافة المصادر'),
        ],
        [
          docs.some((x) => ['documented', 'field'].includes(x.status)) &&
            !docs.some((x) => x.status === 'check'),
          t('Vérifier les hypothèses', 'مراجعة الفرضيات'),
        ],
        [Number.isFinite(metrics.npv) && metrics.initial > 0, t('Contrôler le financement', 'تدقيق التمويل')],
      ];
      const missing = checks.filter((x) => !x[0]).map((x) => x[1]);
      const pct = Math.round((100 * (checks.length - missing.length)) / checks.length);
      if (metrics.npv < 0) missing.unshift(t('VAN négative', 'قيمة حالية سالبة'));
      if (metrics.paybackMonths == null) missing.push(t('DR au-delà de 5 ans', 'الاسترداد يتجاوز 5 سنوات'));
      return { id, name, i, count, members, metrics, pct, missing };
    });
    const kpis = [
      [rows.length, t('Projets', 'المشاريع')],
      [rows.filter((r) => r.metrics.npv < 0).length, t('VAN négative', 'قيمة حالية سالبة')],
      [rows.reduce((s, r) => s + (r.count || 0), 0), t('Réponses terrain', 'الردود الميدانية')],
      [roster.filter((m) => m.id).length, t('Membres affectés', 'الأعضاء المسندون')],
    ];
    root.innerHTML = `<div class="box"><div class="actions"><h3>${t('Pilotage des projets', 'لوحة قيادة المشاريع')}</h3><button type="button" data-do="sync">↻ ${t('Synchroniser', 'مزامنة')}</button></div>
      <div class="lab-figures">${kpis.map(([n, name]) => `<div>${name}<b>${fmt(n)}</b></div>`).join('')}</div>
      <p class="help">${t('Avancement indicatif, six contrôles de même poids · affectation, questionnaire, cible de collecte, sources, traçabilité, calcul financier. Les réponses manuelles sont exclues. Les alertes financières sont séparées.', 'تقدّم استرشادي بستة معايير متساوية تشمل الإسناد والاستبيان وبلوغ العينة والمصادر والتوثيق والحساب المالي. لا يشمل عدد الردود الإدخال اليدوي. التنبيهات المالية مستقلة.')}</p>
      <div class="dc-filters"><input type="search" placeholder="${t('Projet ou membre', 'مشروع أو عضو')}" aria-label="${t('Rechercher', 'بحث')}"><select aria-label="${t('Filtrer', 'تصفية')}"><option value="all">${t('Tous', 'الكل')}</option><option value="risk">VAN &lt; 0</option><option value="todo">${t('À revoir', 'تحتاج إلى مراجعة')}</option></select></div>
      <div class="dc-cards"></div></div>
      <section class="box"><h3>${t('Activité des membres', 'نشاط الأعضاء')}</h3><p>${t('Enregistrements du projet et publications du questionnaire depuis l’activation du suivi. Heures de Nouakchott.', 'مرات حفظ المشروع ونشر نسخ الاستبيان منذ تفعيل المتابعة. التوقيت بتوقيت نواكشوط.')}</p><div data-activity>…</div></section>`;
    const search = root.querySelector('input'),
      filter = root.querySelector('select'),
      cards = root.querySelector('.dc-cards');
    const draw = () => {
      const values = rows.filter(
        (r) =>
          [r.name, ...r.members.map((m) => m.name)]
            .join(' ')
            .toLowerCase()
            .includes(search.value.trim().toLowerCase()) &&
          (filter.value === 'risk' ? r.metrics.npv < 0 : filter.value === 'todo' ? r.missing.length : true),
      );
      cards.innerHTML =
        values
          .map(
            (
              r,
            ) => `<article class="dc-card"><button type="button" data-do="pick:${r.i}">${esc(r.name)} ↗</button>
      <p>${r.members.map((m) => esc(m.name)).join(' · ') || '—'}</p><div class="dc-record">${t('Avancement', 'التقدم')} ${r.pct}% <span>Échantillon · ${r.count ?? '—'} / ${items[r.i].p.sample}</span></div>
      <progress max="100" value="${r.pct}"></progress>${indicators(r.metrics)}
      <p>${r.missing.map((x) => `<span class="dc-badge dc-check">${x}</span>`).join(' ') || '✓'}</p></article>`,
          )
          .join('') || t('Aucun projet trouvé.', 'لا يوجد مشروع مطابق.');
    };
    search.oninput = filter.onchange = draw;
    draw();
    const activity = root.querySelector('[data-activity]');
    request('field?activity=1')
      .then((data) => {
        if (!root.isConnected) return;
        const list = data.activity.filter((x) => rows.some((r) => r.id === x.pid));
        activity.innerHTML = roster
          .map((m) => {
            const records = list.filter((r) => r.name === m.name);
            return `<div class="dc-record"><strong>${esc(m.name)}</strong><span>${records.map((x) => `${esc(rows.find((r) => r.id === x.pid).name)} · ${x.edits} ${t('sauvegardes', 'حفظ')} · ${x.questionnaires} ${t('publications', 'نشر')} · ${bdi(new Date(x.last_edit).toLocaleString('fr-FR', { timeZone: 'UTC' }))}`).join('<br>') || t('Aucune modification enregistrée', 'لم تُسجّل تعديلات')}</span></div>`;
          })
          .join('');
      })
      .catch(() => (activity.textContent = failed()));
  }
  function jury(root, ctx) {
    const roleNames = () => ({
      finance: t('Professeur de finance', 'أستاذ المالية'),
      bank: t('Expert bancaire', 'خبير مصرفي'),
      investor: t('Investisseur', 'مستثمر'),
      marketing: t('Spécialiste marketing', 'خبير تسويق'),
      insurance: t('Professeur d’assurance', 'أستاذ التأمين'),
    });
    const roles = roleNames();
    const keys = Object.keys(roles),
      context = L.context(ctx.p, ctx.solar, lang(), ctx.count);
    let questions,
      grades,
      index = 0,
      adaptive = true,
      following = false;
    // The parent and follow-up have separate text, audio and navigation state.
    let started;
    const responses = {};
    const skipped = new Set();
    const followKey = (role) => role + '-follow';
    const current = () => (following ? followKey(keys[index]) : keys[index]);
    function followFor(role) {
      const key = followKey(role);
      return !skipped.has(role) && responses[key]?.answer.trim() ? key : null;
    }
    const voice = window.MachrouiJuryVoice.create(root, ctx, roles, responses, t, lang, followFor);
    function exchange(key) {
      const { question, answer } = responses[key];
      return { question, answer: answer.trim() };
    }
    function transcript(until) {
      const turns = {};
      for (const role of keys) {
        turns[role] = exchange(role);
        if (role === until) break;
        const child = followFor(role);
        if (child) turns[role].follow = exchange(child);
      }
      return turns;
    }
    const heading = () =>
      `<div class="dc-title">${subtitle(t('Entraînement oral • 5 regards', 'تدريب شفهي • خمسة اختصاصات'))}<h3>${toolNames().jury}</h3><p dir="auto">${esc(context.title)}</p></div>`;
    function intro() {
      root.innerHTML =
        heading() +
        `<section class="box"><div class="dc-series">${Object.values(roles)
          .map((v) => `<span class="dc-badge dc-field">${v}</span>`)
          .join('')}</div>
      ${indicators(context)}<p>${t('Cinq questions principales sur ce dossier. Le jury reçoit un résumé financier et commercial, puis vos réponses pour une note indicative sur 20. Aucune réponse individuelle à l’enquête ne lui est transmise.', 'خمسة أسئلة رئيسية عن مشروعك. تتلقى اللجنة ملخصًا ماليًا وتسويقيًا ثم إجاباتك لمنحك تقييمًا تدريبيًا من 20. لا تُرسل إليها إجابات المشاركين الفردية.')}</p>
      <div class="jv-start">
        <i aria-hidden="true" class="fa-solid fa-microphone-lines"></i>
        <div><strong>${t('Discussion vocale', 'مناقشة صوتية')}</strong>
        <p>${t('Les voix du jury sont générées par IA. Écoutez les questions et les conseils. Répondez au micro ou au clavier. Seul le texte relu est évalué.', 'أصوات اللجنة مولّدة بالذكاء الاصطناعي. استمع للأسئلة والنصائح وأجب بصوتك أو بالكتابة. يعتمد التقييم على النص الذي تراجعه.')}</p></div>
      </div>
      <label class="jv-adaptive">
        <input type="checkbox" data-adaptive checked>
        <span><strong>${t('Questions de suivi', 'أسئلة متابعة تلقائية')}</strong>
        <span>${t('Après chaque réponse envoyée, le même membre vous pose une question sur votre raisonnement. Décochez pour garder les cinq questions principales.', 'بعد إرسال كل إجابة، يسألك العضو نفسه سؤالًا عن طريقة تفكيرك. ألغِ الاختيار للاكتفاء بالأسئلة الخمسة الرئيسية.')}</span></span>
      </label>
      <div class="actions">${button('askVoice', t('Démarrer avec le son', 'ابدأ بالصوت'), true)}${button('ask', t('Commencer sans le son', 'ابدأ دون صوت'))}</div><output role="status"></output></section>`;
    }
    function step(reread = true) {
      const role = keys[index],
        key = current(),
        turn = responses[key];
      const askMore = adaptive && !following;
      const send = askMore
        ? button('follow', t('Envoyer ma réponse', 'إرسال إجابتي'), true)
        : index === keys.length - 1
          ? button('grade', t('Évaluer mes réponses', 'تقييم إجاباتي'), true)
          : button('next', t('Question suivante', 'السؤال التالي'), true);
      const detail = following
        ? `<div class="jv-context">
        <strong><i class="fa-solid fa-reply" aria-hidden="true"></i> ${t('Relance du jury', 'سؤال متابعة')}</strong>
        <span>${t('Vous avez dit', 'قلت في إجابتك')} «<bdi dir="auto">${esc(turn.anchor)}</bdi>»</span>
        <details><summary>${t('Relire le premier échange', 'مراجعة السؤال والإجابة السابقة')}</summary>
        <p dir="auto">${esc(questions[role])}</p><p dir="auto">${esc(responses[role].answer)}</p></details></div>`
        : '';
      root.innerHTML =
        heading() +
        `<section class="box dc-question" data-turn="${following ? 'follow' : 'main'}">
        ${subtitle(esc(roles[role]) + ' · ' + bdi(index + 1 + ' / 5'))}
        <progress max="5" value="${index + 1}"></progress>${detail}
        <h3 dir="auto" tabindex="-1">${esc(turn.question)}</h3>
        ${voice.question()}
        <textarea data-answer rows="5" maxlength="2000" dir="auto" aria-label="${t('Votre réponse', 'إجابتك')}" placeholder="${following ? t('Précisez votre raisonnement…', 'وضّح إجابتك بمثال أو رقم…') : t('Défendez votre choix avec les chiffres du projet…', 'ادعم إجابتك بأرقام المشروع…')}">${esc(turn.answer)}</textarea>
        <div class="actions">${index || following ? button('back', t('Précédent', 'السابق')) : ''}${send}${following ? button('skip', t('Passer la relance', 'تجاوز سؤال المتابعة')) : ''}</div>
        <output role="status"></output></section>`;
      voice.show(key, null, reread);
      root.querySelector('[data-answer]').oninput = (e) => {
        turn.answer = e.target.value;
        root.querySelector('output').textContent = '';
        ctx.lock(true);
      };
      if (reread) {
        const question = root.querySelector('.dc-question');
        question.querySelector('h3').focus({ preventScroll: true });
        if (question.getBoundingClientRect().top < 0) question.scrollIntoView({ block: 'start' });
      }
    }
    function report(role) {
      const grade = grades.grades[role],
        child = followFor(role);
      return `<article class="dc-card">
        <strong>${roles[role]} · ${bdi(grade.score + ' / 20')}</strong>
        <h4 dir="auto">${esc(questions[role])}</h4><p dir="auto">${esc(responses[role].answer)}</p>
        ${voice.resultTools(role)}
        ${
          child
            ? `<div class="jv-context">
          <strong>${t('Question de suivi', 'سؤال المتابعة')}</strong>
          <h4 dir="auto">${esc(responses[child].question)}</h4>
          <p dir="auto">${esc(responses[child].answer)}</p>${voice.resultTools(child)}
        </div>`
            : ''
        }
        <p dir="auto">${esc(grade.feedback)}</p><p dir="auto" class="dc-hint">${esc(grade.improvement)}</p>
      </article>`;
    }
    function results(reread = true) {
      root.innerHTML =
        heading() +
        `<section class="box"><h3>${t('Note d’entraînement', 'التقييم التدريبي')} · ${bdi(fmt(grades.average, 1) + ' / 20')}</h3>
      ${voice.tools()}<div class="jv-actions">${voice.all()}</div>
      ${keys.map(report).join('')}
      <div class="actions">${button('improve', t('Améliorer mes réponses', 'تحسين إجاباتي'))}${button('restart', t('Nouvelle séance', 'جلسة جديدة'), true)}</div></section>`;
      voice.show(null, grades, reread);
      if (reread && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
    }
    root.refreshJuryLanguage = () => {
      // Keep the live session, including audio, when the site switches language.
      if (!questions && !root.hasAttribute('aria-busy')) return false;
      Object.assign(roles, roleNames());
      if (!voice.languageChanged() || root.hasAttribute('aria-busy')) return true;
      if (root.querySelector('[data-voice-role]')) results(false);
      else step(false);
      return true;
    };
    function go(to, extra = false) {
      index = to;
      following = extra;
      step();
    }
    root.onclick = async (e) => {
      const selected = e.target.closest('[data-act]')?.dataset.act;
      if (!selected || root.getAttribute('aria-busy') === 'true' || !voice.before(selected)) return;
      let action = selected === 'askVoice' ? 'ask' : selected;
      const status = root.querySelector('output');
      const role = keys[index],
        child = followKey(role);
      if (action === 'restart') {
        ctx.lock(false);
        questions = grades = null;
        skipped.clear();
        Object.keys(responses).forEach((k) => delete responses[k]);
        index = 0;
        following = false;
        return intro();
      }
      if (action === 'improve') {
        ctx.lock(true);
        return go(0);
      }
      if (action === 'back') {
        if (following) return go(index);
        if (index > 0) {
          const prev = keys[index - 1];
          return go(index - 1, !!responses[followKey(prev)] && !skipped.has(prev));
        }
        return;
      }
      if (action === 'ask') adaptive = root.querySelector('[data-adaptive]').checked;
      else if ((action !== 'skip' || !following) && !responses[current()].answer.trim()) {
        status.textContent = t(
          'Dictez ou rédigez votre réponse.',
          'سجّل إجابتك وحوّلها إلى نص أو اكتبها أولًا.',
        );
        return;
      }
      if (action === 'skip') {
        if (
          following &&
          (responses[child].answer.trim() || voice.hasClip(child)) &&
          !confirm(
            t('Exclure cette relance de l’évaluation ?', 'هل تريد استبعاد إجابة المتابعة هذه من التقييم؟'),
          )
        )
          return;
        skipped.add(role);
        action = index === keys.length - 1 ? 'grade' : 'next';
      } else if (following) skipped.delete(role);
      if (action === 'next') return go(index + 1);
      if (action === 'grade') {
        const missing = keys.findIndex((k) => !responses[k].answer.trim());
        if (missing >= 0) return go(missing);
      }
      const payload = { mode: 'jury', projectId: ctx.p.logoId, lang: lang(), round: action, context };
      let basis;
      if (action === 'follow') {
        payload.role = role;
        payload.responses = transcript(role);
        // Never reuse a question that depended on a different answer or earlier exchange.
        basis = JSON.stringify(payload.responses);
        const existing = responses[child];
        if (existing?.basis === basis) {
          skipped.delete(role);
          return go(index, true);
        }
        if (
          existing &&
          (existing.answer.trim() || voice.hasClip(child)) &&
          !confirm(
            t(
              'Une réponse a changé. Remplacer la relance de ce membre, sa réponse et son enregistrement si une nouvelle question est prête ?',
              'تغيّرت إحدى الإجابات. هل تريد استبدال متابعة هذا العضو وإجابتها وتسجيلها عند جاهزية السؤال الجديد؟',
            ),
          )
        )
          return;
      } else if (action === 'grade') payload.responses = transcript();
      status.textContent =
        action === 'ask'
          ? t('Préparation du jury…', 'تحضير أسئلة اللجنة…')
          : action === 'follow'
            ? t(
                'Le jury prépare une relance à partir de votre réponse…',
                'تُحضّر اللجنة سؤال متابعة بناءً على إجابتك…',
              )
            : t('Évaluation…', 'جارٍ التقييم…');
      root.setAttribute('aria-busy', 'true');
      const locked = root.querySelectorAll('button,textarea,input,select');
      locked.forEach((b) => (b.disabled = true));
      try {
        const data = await ctx.request('assistant', payload);
        if (!root.isConnected) return;
        if (action === 'ask') {
          started=Date.now();
          questions = data.questions;
          const research = await ctx.publication?.();
          if (!root.isConnected) return;
          if (research?.lang === lang() && research.questions?.[0])
            questions = {...questions, marketing:research.questions[0]};
          keys.forEach((k) => (responses[k] = { question: questions[k], answer: '' }));
          go(0);
        } else if (action === 'follow') {
          if (!data?.question?.trim() || !data.anchor?.trim()) throw Error('format');
          voice.clearClip(child);
          responses[child] = { role, question: data.question, anchor: data.anchor, answer: '', basis };
          skipped.delete(role);
          go(index, true);
        } else {
          grades = data;
          ctx.lock(false);
          results();
          const seconds=Math.min(14400,Math.round((Date.now()-started)/1000));
          const panel=root.querySelector('.jv-toolbar');
          ctx.saveTraining?.(keys.map(topic=>({topic,mark:grades.grades[topic].score,seconds})))?.catch(()=>{
            if(panel?.isConnected)panel.insertAdjacentHTML('afterend','<p>'+t('Historique non synchronisé.','تعذّرت مزامنة سجل التدريب.')+'</p>');
          });
        }
      } catch (err) {
        if (!root.isConnected) return;
        if (err.status === 403 || err.status === 401) return ctx.revoked('jury');
        status.textContent =
          err.status === 402
            ? t('Crédit IA gratuit indisponible ou non vérifié. Vos réponses restent ici.', 'تعذّر تأكيد توفر رصيد مجاني. إجاباتك باقية هنا.')
            : err.status === 429
            ? t('Patientez une minute avant de réessayer.', 'انتظر دقيقة ثم أعد المحاولة.')
            : action === 'follow'
              ? t(
                  'Relance indisponible. Votre réponse est conservée. Renvoyez-la pour réessayer.',
                  'تعذّر إعداد سؤال المتابعة. إجابتك محفوظة هنا، أعد إرسالها للمحاولة.',
                )
              : t(
                  'Jury indisponible. Réessayez, vos réponses restent ici.',
                  'اللجنة غير متاحة حاليًا. أعد المحاولة، إجاباتك باقية هنا.',
                );
        if (action === 'follow')
          status.insertAdjacentHTML(
            'beforeend',
            button('skip', t('Continuer sans cette relance', 'المتابعة دون هذا السؤال')),
          );
      } finally {
        root.removeAttribute('aria-busy');
        locked.forEach((b) => (b.disabled = false));
      }
    };
    intro();
  }
  function survey(root, data) {
    const qs = data.questions.filter(
      (q) => q.answered > 0 && (q.options.length || Number.isFinite(q.average)),
    );
    root.innerHTML = `<h3>${t('Résultats de terrain', 'النتائج الميدانية')} · ${data.participants}</h3>`;
    if (!qs.length) {
      root.insertAdjacentHTML(
        'beforeend',
        `<p>${t('Aucune réponse chiffrée à présenter.', 'لا توجد إجابات رقمية قابلة للعرض.')}</p>`,
      );
      return;
    }
    root.insertAdjacentHTML(
      'beforeend',
      `<select aria-label="Échantillon">${qs.map((q, i) => `<option value="${i}">${i + 1} · ${esc(q['question_' + lang()])}</option>`).join('')}</select><article class="dc-card"></article>`,
    );
    const select = root.querySelector('select');
    select.onchange = () => {
      const q = qs[+select.value];
      const items = q.options.map((o) => [
        esc(o['label_' + lang()]),
        data.rows.find((r) => r.question_id === q.id && r.option_id === o.id)?.response_count || 0,
      ]);
      root.querySelector('article').innerHTML =
        `<h3>${esc(q['question_' + lang()])} · n = ${q.answered}</h3>` +
        (items.length
          ? window.MrPlots.split(items, q.answered, t, q.question_type !== 'single_choice')
          : t('Moyenne', 'المتوسط') + ' · ' + fmt(q.average));
    };
    select.onchange();
  }
  function demonstration(root, ctx) {
    const { p } = ctx;
    if (p.kind === 'solar') {
      const r = window.PaygEngine.runScenario(ctx.solar.g, ctx.solar.sc.central);
      const plan = window.MachrouiPayment.solar(
        'monthly',
        r.priceInsured.monthlyEquivalent,
        Math.round(ctx.solar.sc.central.tenure),
        ar(),
      );
      const state = { paid: 0 };
      root.innerHTML = `<h3>${t('Contrat PAYG assuré • simulation', 'عقد PAYG مؤمّن • محاكاة')}</h3><div id="solarQuoteDemo"></div><div class="actions">${button('pay', t('Payer • simulation', 'ادفع • محاكاة'), true)}${button('again', t('Recommencer', 'إعادة'))}</div><progress></progress><h3 data-receipt></h3>`;
      const pay = root.querySelector('[data-act=pay]');
      function draw() {
        const read = window.MachrouiPayment.calculator(
          root.querySelector('#solarQuoteDemo'),
          pay,
          plan,
          state,
          ar(),
        );
        const bar = root.querySelector('progress');
        bar.max = plan.total;
        bar.value = state.paid;
        root.querySelector('[data-receipt]').textContent =
          (state.paid === plan.total
            ? t('Soldé', 'مُسدّد بالكامل')
            : state.paid
              ? t('Actif', 'نشط')
              : t('Verrouillé', 'مقفل')) +
          ' · ' +
          '\u2066' +
          state.paid +
          ' / ' +
          plan.total +
          '\u2069 · ' +
          t('Reste à payer', 'المتبقي للسداد') +
          ' \u2066' +
          price(((plan.total - state.paid) * plan.rate) / 100) +
          '\u2069';
        pay.onclick = () => {
          if (window.MachrouiPayment.confirmQuote(state, plan, read())) draw();
        };
      }
      root.querySelector('[data-act=again]').onclick = () => demonstration(root, ctx);
      return draw();
    }
    let sim = M.simulator({ ...p, simulation: { ...p.simulation, stage: 0 } }, lang());
    root.innerHTML = ctx.sceneBox(sim) + button('again', t('Recommencer', 'إعادة'));
    const scene = root.querySelector('.model-stage');
    window.MachrouiScene.mount(scene, p, sim, ar());
    function simulate(values, stage) {
      sim = M.simulator({ ...p, simulation: { ...values, stage } }, lang());
      scene.renderScene(sim, true);
    }
    scene.querySelector('[data-step]').onclick = () =>
      simulate(sim.values, Math.min(sim.stage + 1, sim.maxStage));
    scene.querySelector('[data-challenge]').onclick = () => {
      const v = { ...sim.values };
      if ('connected' in v) v.connected = 1 - v.connected;
      else if ('index' in v) v.index = v.index > 0 ? 0 : 100;
      else v.capacity = v.capacity >= v.quantity ? Math.floor(v.quantity * 0.55) : v.quantity;
      simulate(v, 0);
    };
    root.querySelector('[data-act=again]').onclick = () => demonstration(root, ctx);
  }
  async function defense(root, ctx) {
    const { p, request, solar } = ctx;
    const label = M.labelsFor(p, lang());
    const steps = [
      t('Projet', 'المشروع'),
      t('Explication 3D', 'شرح ثلاثي الأبعاد'),
      t('Simulation', 'محاكاة'),
      t('Enquête', 'الاستبيان'),
      t('Finances', 'المالية'),
    ];
    root.innerHTML = `<section class="box"><h3>${toolNames().defense}</h3><output role="status">…</output><div class="actions">${button('open', t('Présenter', 'بدء العرض'), true)}</div></section>`;
    const open = root.querySelector('button');
    open.disabled = true;
    try {
      const data = await request('field?defense=1&id=' + encodeURIComponent(p.logoId));
      if (!root.isConnected || data.id !== p.logoId) return;
      const dialog = document.createElement('dialog');
      dialog.className = 'dc-stage';
      dialog.setAttribute('aria-label', toolNames().defense);
      root.append(dialog);
      dialog.innerHTML = `<div class="dc-screen"><div class="dc-record"><strong dir="auto">${esc(label.name)} · ISCAE</strong><div class="actions">${button('wide', t('Plein écran', 'ملء الشاشة'))}${button('close', t('Quitter', 'خروج'))}</div></div>
      <div class="dc-tabs">${steps.map((s, i) => button('go' + i, s)).join('')}</div>
      <section class="dc-slide"></section><div class="dc-record">${button('prev', t('Précédent', 'السابق'))}<b dir="ltr"></b>${button('next', t('Suivant', 'التالي'), true)}</div></div>`;
      const slide = dialog.querySelector('.dc-slide');
      let i = 0;
      function draw(n) {
        i = Math.min(steps.length - 1, Math.max(0, n));
        dialog.querySelector('[data-act=prev]').disabled = i === 0;
        dialog.querySelector('[data-act=next]').disabled = i === steps.length - 1;
        dialog.querySelector('b').textContent = i + 1 + ' / ' + steps.length;
        dialog
          .querySelectorAll('.dc-tabs button')
          .forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
        dialog
          .querySelector('.dc-tabs [aria-pressed=true]')
          ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        slide.replaceChildren();
        if (i === 0)
          slide.innerHTML = `<div class="dc-title">${ctx.emblem(p, 84)}${subtitle('MACHROUI • ISCAE')}<h2 dir="auto">${esc(label.title)}</h2><p dir="auto">${esc(p.problem)}</p><h3 dir="auto">${esc(label.offer)}</h3></div>`;
        if (i === 1) {
          slide.innerHTML = ctx.film(p);
          slide.querySelectorAll('[data-do]').forEach((b) => b.remove());
          window.MachrouiScene.story(slide.querySelector('#film'), p, ar());
        }
        if (i === 2) demonstration(slide, ctx);
        if (i === 3) survey(slide, data);
        if (i === 4) {
          const r = L.project(p, solar);
          slide.innerHTML = `<h3>${t('Trajectoire sur cinq ans', 'مسار خمس سنوات')}</h3>${indicators(r)}<p>${modelNote(p)}</p><h4>${t('Test • clientèle en baisse de 30 %', 'اختبار تراجع العملاء بنسبة 30٪')}</h4>${comparison(r, L.project(p, solar, { demand: 30 }))}`;
        }
        slide.scrollTop = 0;
      }
      const wide = dialog.querySelector('[data-act=wide]');
      wide.hidden = !document.fullscreenEnabled;
      dialog.onclick = (e) => {
        const a = e.target.closest('[data-act]')?.dataset.act;
        if (!a) return;
        if (a === 'close') dialog.close();
        if (a === 'wide') {
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else document.documentElement.requestFullscreen().catch(() => (wide.hidden = true));
        }
        if (a === 'next' || a === 'prev') draw(i + (a === 'next' ? 1 : -1));
        if (a.startsWith('go')) draw(+a.slice(2));
      };
      dialog.onkeydown = (e) => {
        if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
          e.preventDefault();
          draw(i + ((e.key === 'ArrowRight') !== ar() ? 1 : -1));
        }
      };
      dialog.onclose = () => {
        slide.replaceChildren();
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        ctx.close();
      };
      open.disabled = false;
      root.querySelector('output').textContent = steps.join(' · ');
      open.onclick = () => {
        dialog.showModal();
        draw(0);
      };
      open.click();
    } catch (err) {
      if (!root.isConnected) return;
      if (err.status === 403) return ctx.revoked('defense');
      root.querySelector('output').textContent = failed();
      open.disabled = false;
      open.onclick = () => defense(root, ctx);
    }
  }
  function markInput(input, p) {
    if (!input || !p) return;
    const key = input.dataset.sc
      ? window.StudyUI.getActive() + '_' + input.dataset.sc
      : input.dataset.g || input.name;
    const proof = p.proofs?.[key];
    const label = input.closest('label');
    if (!label || !key) return;
    const status =
      !Number.isFinite(input.valueAsNumber) || (proof && proof.value !== input.valueAsNumber)
        ? 'check'
        : proof?.status || 'estimate';
    // Solar's older assumption tag is superseded only where this register is displayed.
    if (input.dataset.g) label.querySelector('span > span.inline-block')?.remove();
    const tag = label.querySelector('.dc-badge');
    if (tag) tag.remove();
    label.insertAdjacentHTML('beforeend', badge(status));
    label.lastElementChild.title = proof?.source || '';
  }
  window.MachrouiDefense = { markInput, board, controls, crisis, jury, proofs, defense, toolNames };
})();
