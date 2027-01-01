'use strict';
const { compare } = require('./experiments');
const office = require('./office-check');
module.exports = async function (h) {
  const {
    key,
    t,
    lang,
    fmt,
    date,
    esc,
    box,
    p,
    model,
    context: c,
    ctx,
    call,
    bind,
    note,
    alive,
    button,
    input,
    select,
    metric,
    table,
    val,
    field,
    q,
    num,
    registry,
    open,
    M,
  } = h;
  const { sun, base, run } = model;
  const pct = (n) => (Number.isFinite(n) ? fmt(n * 100) + ' %' : '—'),
    money = (n) => fmt(n) + ' MRU';
  const labels = [
    sun ? t('Mensualité moyenne', 'متوسط القسط الشهري') : t('Prix unitaire', 'سعر الوحدة'),
    t('Volume annuel', 'الحجم السنوي'),
    sun ? t('Coût du kit (%)', 'تكلفة النظام (%)') : t('Coût unitaire', 'تكلفة الوحدة'),
    t('Investissement hors BFR', 'الاستثمار دون رأس المال العامل'),
  ];
  const actual = run();
  const summary = (x = actual) => [
    money(x.price),
    fmt(x.volume, 0),
    fmt(x.cost) + (sun ? ' %' : ' MRU'),
    money(x.investment),
    money(x.npv),
    pct(x.irr),
    fmt(x.paybackMonths),
  ];
  const result = (x) =>
    table(
      [t('Indicateur', 'المؤشر'), t('Actuel', 'الحالي'), t('Proposition', 'المقترح')],
      [...labels, 'VAN', 'TRI', t('Retour (mois)', 'الاسترداد بالأشهر')].map((s, i) => [
        s,
        summary()[i],
        summary(x)[i],
      ]),
    );
  const board = `<div class="cp-grid">${metric('VAN', money(actual.npv))}${metric('TRI', pct(actual.irr))}${metric(labels[0], money(actual.price))}${metric(labels[1], fmt(actual.volume, 0))}</div>`;
  const proposal = (x, index = 0) => {
    if (!x || x.volume < 1)
      return (
        '<p>' +
        t(
          'Hors des limites du modèle. Ajustez les hypothèses.',
          'القيم خارج حدود النموذج. عدّل الافتراضات.',
        ) +
        '</p>'
      );
    return (
      result(x) +
      (sun
        ? `<p>${t('Marge du scénario central', 'هامش السيناريو المركزي')} · ${fmt(x.state.sc.central.marginPct, 3)} %</p>`
        : '') +
      button('accept' + index, t('Adopter ces hypothèses', 'اعتماد هذه الفرضيات'), true)
    );
  };
  function approve(x, i = 0) {
    if (!x) return;
    bind('accept' + i, async () => {
      if (
        !confirm(
          t(
            'Appliquer les valeurs affichées au projet partagé ?',
            'تطبيق القيم المعروضة على المشروع المشترك؟',
          ),
        )
      )
        return;
      const check = await call('open');
      if (!alive()) return;
      if (check.rev !== ctx.rev) throw Error('conflict');
      ctx.apply(
        sun ? { solar: x.state } : { study: { ...ctx.raw, params: x.params, simulation: { stage: 0 } } },
      );
    });
  }
  if (key === 'monte') {
    const names = [
      sun ? t('Marge', 'الهامش') : labels[0],
      labels[1],
      sun ? t('Coût d’acquisition', 'تكلفة الاقتناء') : labels[2],
      labels[3],
    ];
    box.innerHTML =
      board +
      `<p>${t('Écarts relatifs indépendants autour du scénario central. Lois triangulaires symétriques, mêmes tirages à chaque essai. Les fréquences dépendent de vos hypothèses.', 'نطاق التغيّر النسبي حول السيناريو المركزي. نفترض توزيعات مثلثية مستقلة ومتناظرة، مع نفس السحوبات عند إعادة التشغيل. النتائج مشروطة بالافتراضات.')}</p><div class="cp-grid">${names.map((s, i) => input('s' + i, s + ' ± %', [10, 25, 15, 10][i])).join('')}${select(
        'n',
        t('Tirages', 'عدد المحاكاة'),
        [2000, 5000, 10000].map((n) => [n, n]),
      )}</div>${button('run', t('Simuler', 'تشغيل المحاكاة'), true)}<div id="mcResult"></div>`;
    bind('run', async () => {
      const n = num('n'),
        r = await model.monte(
          names.map((_, i) => num('s' + i, 0, 100)),
          n,
          (i) => {
            note(fmt(i, 0) + ' / ' + n);
            return alive();
          },
        );
      if (!r || !alive()) return;
      note();
      q('#mcResult').innerHTML =
        `<div class="cp-grid">${metric('VAN > 0', pct(r.positive / r.n))}${metric('VAN < 0', pct(r.negative / r.n))}${metric('P5', money(r.p5))}${metric('P50', money(r.median))}${metric('P95', money(r.p95))}</div>
    <div class="cp-bars" dir="ltr">${r.bins.map((v, i) => `<button type="button" aria-label="${i + 1} · ${v}" data-bin="${i}" style="height:${Math.max(3, (100 * v) / Math.max(...r.bins))}%;background:${r.min + ((r.max - r.min) * (i + 0.5)) / 16 < 0 ? '#d17050' : 'var(--green)'}"></button>`).join('')}</div><output dir="ltr"></output>`;
      h.all('[data-bin]').forEach((b, i) => {
        b.onclick =
          b.onfocus =
          b.onmouseenter =
            () =>
              (q('output').textContent =
                money(r.min + ((r.max - r.min) * i) / 16) +
                ' — ' +
                money(r.min + ((r.max - r.min) * (i + 1)) / 16) +
                ' · ' +
                r.bins[i] +
                ' / ' +
                r.n);
      });
      q('[data-bin]').click();
    });
    return;
  }
  if (key === 'optim') {
    box.innerHTML =
      board +
      `<p>${t('Fixez les maximums de prix et de volume, puis les coûts et investissements minimaux réalisables. La recherche ne garantit pas une VAN positive. Validez devis et capacité avant adoption.', 'حدّد سقف السعر والحجم وأدنى تكلفة واستثمار يمكن تحقيقهما. قد لا توجد VAN موجبة ضمن الحدود. تحقّق من عروض الأسعار والقدرة التشغيلية قبل الاعتماد.')}</p>
  <div class="cp-grid">${labels.map((s, i) => input('p' + i, s + (i < 2 ? ' ≤' : ' ≥'), Number((base[i] * (i < 2 ? 1.1 : 0.95)).toFixed(i === 1 ? 0 : 3)))).join('')}</div>
  ${button('run', t('Comparer les combinaisons', 'مقارنة البدائل'), true)}<div id="optResult"></div>`;
    bind('run', async () => {
      const bounds = labels.map((s, i) => num('p' + i));
      if (
        bounds[2] > base[2] + 0.001 ||
        bounds[3] > base[3] + 0.001 ||
        bounds[1] < 1 ||
        !Number.isInteger(bounds[1])
      )
        throw Error('invalid');
      note(t('Calcul…', 'جارٍ الحساب…'));
      await new Promise((r) => setTimeout(r, 20));
      if (!alive()) return;
      const { best, closest, count } = model.optimize(bounds);
      note(t('Combinaisons admissibles', 'البدائل المقبولة') + ' · ' + count);
      q('#optResult').innerHTML =
        (closest
          ? '<h4>' +
            t('VAN positive avec le moins de changements relatifs', 'أقل تغيير نسبي يحقق قيمة حالية موجبة') +
            '</h4>' +
            proposal(closest)
          : '<p>' +
            t(
              'Aucune VAN positive dans la grille testée.',
              'لم تظهر قيمة حالية صافية موجبة في البدائل المختبرة.',
            ) +
            '</p>') +
        (best && best !== closest
          ? '<h4>' + t('VAN maximale testée', 'أعلى قيمة حالية مختبرة') + '</h4>' + proposal(best, 1)
          : '');
      approve(closest);
      approve(best, 1);
    });
    return;
  }
  if (key === 'market') {
    const market = await call('market'),
      { participants, questions, rows } = market;
    box.innerHTML =
      board +
      '<p>' +
      t('Réponses compatibles de l’enquête active', 'الردود المتوافقة مع الاستبيان الحالي') +
      ' · ' +
      participants +
      '</p>';
    if (!participants) return;
    const choices = questions.filter((a) => a.answered && a.question_type === 'single_choice'),
      prices = questions.filter(
        (a) =>
          a.answered &&
          Number.isFinite(a.average) &&
          /MRU|ouguiya|prix|montant|coût|budget|أوقية|الأوقية|ميزانية|سعر|مبلغ/.test(
            a.question_fr + ' ' + a.question_ar,
          ),
      );
    if (sun) {
      const indicators = h.E.computeMarketIndicators(questions, rows, participants);
      if (indicators.median_monthly_payment != null)
        prices.unshift({
          question_ar: 'وسيط القسط الشهري من شرائح الاستبيان',
          question_fr: 'Mensualité médiane estimée par tranche',
          average: indicators.median_monthly_payment,
        });
    }
    const title = (a) => a['question_' + lang],
      name = (a) => a['label_' + lang];
    if (!choices.length) {
      box.insertAdjacentHTML(
        'beforeend',
        '<p>' +
          t(
            'Une question à choix unique est nécessaire pour estimer la demande.',
            'يلزم سؤال باختيار واحد لتقدير الطلب.',
          ) +
          '</p>',
      );
      return;
    }
    const best = choices.findIndex((a) =>
      /intéress|intérêt|envisag|utilis|prêt|مهتم|ترغب|استخدام/.test(title(a)),
    );
    box.insertAdjacentHTML(
      'beforeend',
      `<p>${t('Identifiez l’intention d’achat et le prix dans l’unité de facturation. Une intention n’est pas une vente. Vérifiez la représentativité avant toute extrapolation.', 'اختر السؤال الذي يقيس نية الشراء والسعر بوحدة الفوترة نفسها. النية لا تعني البيع. تأكد من تمثيل العينة قبل تعميمها.')}</p>
  ${select(
    'q',
    t('Question de demande', 'سؤال الطلب'),
    choices.map((a, i) => [i, title(a)]),
    Math.max(0, best),
  )}<div id="cpChoice"></div>
  <div class="cp-grid">${input('market', t('Public accessible', 'حجم السوق المتاح'), sun ? ctx.solar.g.addressable : M.plan(p).market || '')}${input('convert', t('Conversion supposée (%)', 'نسبة التحويل المفترضة (%)'), 25)}
  ${select('priceQ', t('Budget moyen en MRU', 'متوسط الميزانية بالأوقية'), [['-', t('Prix à tester', 'سعر للاختبار')], ...prices.map((a, i) => [i, title(a)])])}${input('unit', labels[0], +base[0].toFixed(2))}</div>${button('compare', t('Simuler avant adoption', 'معاينة قبل الاعتماد'), true)}<div id="projection"></div>`,
    );
    const clear = () => q('#projection').replaceChildren();
    function options() {
      const a = choices[+val('q')];
      q('#cpChoice').innerHTML = select(
        'choice',
        t('Réponse favorable', 'الإجابة الدالة على الاهتمام'),
        a.options.map((o, i) => [i, name(o)]),
        Math.max(
          0,
          a.options.findIndex((o) => /^(oui|نعم|yes)/i.test(name(o))),
        ),
      );
      clear();
    }
    field('q').onchange = options;
    options();
    field('priceQ').onchange = () => {
      const a = prices[val('priceQ')];
      field('unit').value = +(a?.average ?? base[0]).toFixed(2);
      field('unit').disabled = !!a;
    };
    const suggested = prices.findIndex((a) =>
      /maximal|أقصى|médiane/.test(a.question_fr + ' ' + a.question_ar),
    );
    if (suggested >= 0) {
      field('priceQ').value = String(suggested);
      field('priceQ').onchange();
    }
    box.oninput = clear;
    bind('compare', () => {
      const a = choices[+val('q')],
        opt = a.options[+val('choice')],
        n = rows.find((r) => r.question_id === a.id && r.option_id === opt.id)?.response_count || 0;
      const units = Math.round((((num('market', 1, 1e7) * num('convert', 0, 100)) / 100) * n) / a.answered),
        price = num('unit');
      const x = run(price, units);
      q('#projection').innerHTML =
        `<p>${n} / ${a.answered} · ${pct(n / a.answered)} · ${fmt(units, 0)} ${t('unités projetées', 'وحدة متوقعة')}</p>` +
        proposal(x);
      approve(x);
    });
    return;
  }
  if (key === 'audit') {
    box.innerHTML =
      board +
      `<p>${t('Comparez les valeurs repérées dans vos fichiers ou générez les documents en mémoire. Les valeurs de scénarios alternatifs sont signalées pour vérification. Les images ne sont pas lues.', 'قارن القيم الظاهرة في ملفاتك أو ولّد الوثائق في الذاكرة. راجع الفروق التي قد تخص سيناريوهات أخرى. الفحص لا يقرأ الأرقام داخل الصور.')}</p>
   <div class="cp-grid">${input('word', 'Word (.docx)', '', 'file', 'accept=".docx"')}${input('slides', 'PowerPoint (.pptx)', '', 'file', 'accept=".pptx"')}</div>
   <div class="actions">${button('current', t('Vérifier les exports actuels', 'فحص الصادرات الحالية'), true)}${button('read', t('Comparer mes fichiers', 'مقارنة ملفاتي'))}</div>
   ${ctx.principal ? '' : '<small>' + t('Pour le diaporama, sélectionnez un fichier.', 'اختر ملف العرض لفحصه.') + '</small>'}<div id="checks"></div>`;
    async function inspect(generate) {
      const checks = q('#checks');
      checks.innerHTML = '';
      note(t('Analyse locale…', 'تحليل محلي…'));
      for (const kind of ['word', 'slides']) {
        if (generate && kind === 'slides' && !ctx.principal) continue;
        const source = generate ? await ctx.file(kind) : field(kind).files[0];
        if (!source) continue;
        const rows = office.audit(await office.read(source, kind === 'slides'), { ...c, count: ctx.count });
        const list = rows.map((r) => [
          r.title,
          fmt(r.expected, 2),
          [...new Set(r.hits.map((v) => fmt(v.value, 2)))].join(' · ') || '—',
          !r.hits.length || r.expected === null
            ? t('Non vérifié', 'غير متحقق')
            : r.hits.every((v) => v.match)
              ? '✓'
              : r.hits.some((v) => v.match)
                ? t('✓ Central retrouvé, autres valeurs à examiner', '✓ تطابق مع وجود قيم أخرى للمراجعة')
                : t('Écart à vérifier', 'فرق يحتاج التحقق'),
        ]);
        checks.insertAdjacentHTML(
          'beforeend',
          '<h4>' +
            (kind === 'word' ? 'Word' : 'PowerPoint') +
            '</h4>' +
            table(['KPI', t('Plateforme', 'المنصة'), t('Fichier', 'الملف'), t('Contrôle', 'الفحص')], list) +
            '<details><summary>' +
            t('Passages à vérifier', 'مواضع المراجعة') +
            '</summary>' +
            rows
              .flatMap((r) =>
                r.hits
                  .filter((v) => !v.match)
                  .map(
                    (v) =>
                      '<p>' +
                      esc((kind === 'slides' ? v.page + ' · ' : '') + v.line) +
                      ' · ' +
                      fmt(v.value) +
                      '</p>',
                  ),
              )
              .join('') +
            '</details>',
        );
      }
      if (!checks.innerHTML) throw Error('file');
      note();
    }
    bind('current', () => inspect(true));
    bind('read', () => inspect(false));
    return;
  }
  if (key === 'archive') {
    let offset = 0;
    async function show() {
      const data = await call('versions', { offset });
      box.innerHTML =
        `<p>${t('Versions archivées à chaque modification synchronisée, à partir de l’activation. Les réponses collectées sont conservées.', 'يبدأ الأرشيف من تفعيل الخدمة ويحفظ النسخة السابقة عند مزامنة التعديلات. تُحفظ الردود المجمعة عند الاستعادة.')}</p>` +
        data.rows
          .map(
            (r) =>
              `<div class="cp-row"><span>${r.source === 'solar' ? 'Solar PAYG' : 'V' + r.revision} · ${date(r.created)}</span>${button('v' + r.seq, t('Comparer', 'مقارنة'))}</div>`,
          )
          .join('') +
        (!data.rows.length ? t('Aucune version antérieure.', 'لا توجد نسخة أقدم.') : '') +
        (offset ? button('prev', t('Retour', 'رجوع')) : '') +
        (data.rows.length === 30 ? button('next', t('Suite', 'المزيد')) : '') +
        '<div id="delta"></div>';
      bind('prev', () => {
        offset -= 30;
        return show();
      });
      bind('next', () => {
        offset += 30;
        return show();
      });
      data.rows.forEach((r) =>
        bind('v' + r.seq, async () => {
          const v = await call('version', { seq: r.seq });
          if (v.rev !== ctx.rev) throw Error('conflict');
          const diff = v.solar ? compare(ctx.solar, v.solar.state) : compare(ctx.raw, v.study);
          const target = q('#delta');
          target.innerHTML =
            '<h4>' +
            date(r.created) +
            '</h4>' +
            table([t('Champ', 'الحقل'), t('Actuel', 'الحالي'), t('Archive', 'الأرشيف')], diff) +
            (v.solar
              ? '<p>' +
                t('Les profils enregistrés sont également restaurés.', 'ستُستعاد أيضًا الفرضيات المسماة.') +
                '</p>'
              : '') +
            button('restore', t('Restaurer cette version', 'استعادة هذه النسخة'), true);
          target.scrollIntoView({ block: 'nearest' });
          bind('restore', async () => {
            if (
              !confirm(
                t(
                  'Créer une nouvelle révision à partir de cette archive ?',
                  'إنشاء مراجعة جديدة من النسخة المؤرشفة؟',
                ),
              )
            )
              return;
            const check = await call('open');
            if (!alive()) return;
            if (check.rev !== ctx.rev) throw Error('conflict');
            if (v.solar) ctx.apply({ solar: v.solar.state, profiles: v.solar.profiles });
            else {
              const old = { ...v.study, answers: ctx.raw.answers };
              if (ctx.raw.answers.length || p.published) {
                old.questions = ctx.raw.questions;
                old.title = ctx.raw.title;
                old.lang = ctx.raw.lang;
              }
              ctx.apply({ study: old });
            }
          });
        }),
      );
    }
    return show();
  }
  if (key === 'usage') {
    const data = await call('usage'),
      today = new Date().toISOString().slice(0, 10),
      now = data.rows.filter((r) => r.day === today);
    const total = (list, k) => list.reduce((a, r) => a + Number(r[k]), 0);
    const project = (id) => ctx.projects.find((x) => x.id === id)?.title || '—';
    const alerts = [];
    for (const b of data.budgets.filter((r) => r.scope !== 'rate')) {
      const sub = now.filter(
        (r) => b.scope === 'global' || (b.scope === 'project' ? r.pid : r.account) === b.target,
      );
      if (
        (b.ceiling !== null && total(sub, 'calls') >= 0.8 * b.ceiling) ||
        (b.usd !== null && (total(sub, 'estimate') >= 0.8 * b.usd || total(sub, 'unpriced')))
      )
        alerts.push(
          b.scope === 'global'
            ? t('Ensemble', 'المنصة')
            : b.scope === 'project'
              ? project(b.target)
              : b.target,
        );
    }
    box.innerHTML =
      (ctx.admin
        ? `<section class="cp-credits"><h4>Vercel AI Gateway</h4><div role="status" id="gatewayBalance"></div>${button('reviewCredits', t('Examiner les demandes', 'مراجعة الطلبات'))}${button('refreshCredits', t('Actualiser le solde', 'تحديث الرصيد'))}</section>`
        : '') +
      `<div class="cp-grid">${metric(t('Requêtes du jour', 'طلبات اليوم'), total(now, 'calls'))}${metric(t('Estimation du jour • USD', 'تقدير اليوم • USD'), total(now, 'unpriced') ? '—' : fmt(total(now, 'estimate'), 6))}</div>
  ${alerts.length ? '<p class="cp-error">' + t('Seuil de 80 % ou tarif manquant', 'بلوغ 80٪ من الحد أو غياب التعرفة') + ' · ' + esc(alerts.join(' / ')) + '</p>' : ''}
  <p>${t('Sur 30 jours depuis l’activation. Appels autorisés, même en cas d’erreur du fournisseur. Estimations selon les tarifs saisis. Le tiret indique un prix inconnu.', 'آخر 30 يومًا منذ التفعيل. يُحتسب كل طلب مصرح به حتى عند تعذّر استجابة المزوّد. التقديرات حسب التعرفة المسجلة، والشرطة تعني أن الكلفة غير معروفة.')}</p>` +
      table(
        [
          t('Jour', 'اليوم'),
          t('Membre', 'العضو'),
          t('Projet', 'المشروع'),
          t('Type', 'النوع'),
          t('Appels', 'الطلبات'),
          'USD',
        ],
        data.rows.map((r) => [
          r.day,
          ctx.admin ? r.account : t('Moi', 'أنا'),
          project(r.pid),
          r.category,
          r.calls,
          r.unpriced ? '—' : fmt(+r.estimate, 6),
        ]),
      );
    if (ctx.admin) {
      const refresh = async () => {
        const area = q('#gatewayBalance');
        area.textContent = t('Vérification du crédit gratuit…', 'جارٍ التحقق من الرصيد المجاني…');
        const info = await call('credits');
        if (!alive()) return;
        const amount = (v) => (Number.isFinite(v) ? fmt(v, 8) + ' USD' : '—');
        const details = {
          free: t('Crédit actuel confirmé gratuit par vos soins', 'أكدت أن الرصيد الحالي مجاني'),
          empty: t(
            'Solde épuisé. Les requêtes IA en ligne sont suspendues.',
            'نفد الرصيد. توقفت طلبات الذكاء الاصطناعي السحابية.',
          ),
          unconfirmed: t(
            'Aucun crédit gratuit utilisable confirmé. Requêtes IA suspendues.',
            'لم يثبت توفر رصيد مجاني قابل للاستخدام. توقفت الطلبات السحابية.',
          ),
          unknown: t(
            'Accès gratuit non vérifié. Requêtes IA suspendues par précaution.',
            'تعذّر تأكيد الإتاحة المجانية. أُوقفت الطلبات السحابية احترازيًا.',
          ),
        };
        area.innerHTML =
          `<div class="cp-grid">${metric(t('Solde de l’équipe', 'رصيد الفريق'), amount(info.balance))}${metric(t('Consommation cumulée', 'الاستهلاك التراكمي'), amount(info.used))}</div><p><strong>${esc(details[info.state] || details.unknown)}</strong></p>` +
          '<p>' +
          t('Demandes en attente', 'طلبات تنتظر القرار') +
          ' · ' +
          (info.rows?.length || 0) +
          '</p>' +
          '<p>' +
          t(
            'Le solde concerne toute l’équipe Vercel. La consommation peut inclure du crédit gratuit. Seules les factures indiquent les paiements.',
            'الرصيد يخص فريق Vercel بالكامل. الاستهلاك قد يشمل الرصيد المجاني. راجع الفواتير للتحقق من المدفوعات.',
          ) +
          '</p>';
      };
      bind('reviewCredits', () => window.MachrouiReview.open());
      bind('refreshCredits', refresh);
      q('[data-cp="refreshCredits"]').click();
    }
    return;
  }
  if (key === 'readiness') {
    const scores = ctx.allowed('progress') ? (await call('records', {}, 'progress')).records : [];
    const proof = registry.filter((r) => ['documented', 'field'].includes(r.status)).length;
    const parts = ctx.report();
    const values = [
      [
        t('Modèle financier', 'النموذج المالي'),
        [c.initial > 0, Number.isFinite(c.npv), Number.isFinite(c.irr), c.volume > 0, c.unitPrice > 0].filter(
          Boolean,
        ).length * 20,
      ],
      [t('Échantillon', 'العينة'), Math.min(100, ((ctx.count || 0) / Math.max(1, c.target)) * 100)],
      [t('Sources vérifiées', 'المصادر الموثقة'), (100 * proof) / Math.max(1, registry.length)],
      [
        t('Contenu du rapport', 'محتوى التقرير'),
        (100 * parts.filter((v) => v.lines?.length || v.table?.length).length) / Math.max(1, parts.length),
      ],
      [t('Répétition du groupe', 'تدريب الفريق'), (scores.find((x) => x.topic === 'group')?.mark || 0) * 5],
      [t('Soutenance', 'المناقشة'), (scores.find((x) => x.topic === 'oral')?.mark || 0) * 5],
      [t('Présentation', 'العرض'), (scores.find((x) => x.topic === 'coach')?.mark || 0) * 5],
    ];
    const score = values.reduce((n, r) => n + r[1], 0) / values.length;
    box.innerHTML = `<section class="cp-certificate"><small>MACHROUI • ISCAE · ${date(Date.now())}</small><h3>${esc(c.title)}</h3><strong>${fmt(score)} %</strong>${values.map(([s, v]) => `<div class="cp-row">${s} <b>${fmt(v)} %</b></div><progress max="100" value="${v}"></progress>`).join('')}<p>${t('Indicateur interne. Moyenne simple de complétude, couverture et dernières notes. Sans note accessible, le critère reste à zéro.', 'مؤشر داخلي بالتساوي بين اكتمال البيانات والتغطية وآخر درجات التدريب. يُحسب البند الذي لا تتاح له درجة بصفر.')}</p></section>${button('print', t('Imprimer / PDF', 'طباعة / PDF'), true)}`;
    bind('print', () => {
      const popup = window.open('', '_blank');
      if (!popup) throw Error('file');
      popup.document.write(
        `<html dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><title>MACHROUI</title><style>body{font:16px Arial;padding:30px;border:3px solid #087862;line-height:2}strong{font-size:38px;color:#087862}progress{width:100%;accent-color:#087862}b{float:inline-end}</style><h2>${h.label(key)}</h2>${q('.cp-certificate').outerHTML}</html>`,
      );
      popup.document.close();
      popup.print();
    });
  }
};
