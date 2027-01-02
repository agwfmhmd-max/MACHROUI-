'use strict';
const css = require('./research.css');
module.exports = async function research(h) {
  const {
    ctx,
    p,
    lang,
    esc,
    t,
    fmt,
    box,
    q,
    field,
    all,
    val,
    call,
    button,
    input,
    select,
    note,
    date,
    metric,
    bind,
    alive,
    registry,
    context,
    table,
  } = h;
  const [suggest, history] = await Promise.all([call('suggest'), call('history')]);
  if (!alive()) return;
  const title = t('Des preuves pour votre projet', 'أدلّة تدعم مشروعك');
  const icon = `<svg viewBox="0 0 140 112" fill="none" stroke="currentColor" aria-hidden="true"><ellipse cx="70" cy="59" rx="65" ry="31" transform="rotate(-28 70 59)" stroke-opacity=".4" stroke-dasharray="4 4"/><circle cx="70" cy="58" r="42" fill="#2cc1ad" fill-opacity=".18" stroke-opacity=".3"/><g stroke-linejoin="round" stroke-width="2"><path d="M32 37q21-4 38 6 17-10 38-6v46q-20-5-38 6-18-11-38-6Z" fill="#104357"/><path d="M70 43v46M41 48l19 4m-19 6 19 4m-19 6 19 4m21-21 18-4" stroke="#b4f7ed"/><circle cx="94" cy="63" r="14" fill="#0c3347" stroke="#ffdf97" stroke-width="4"/><path d="M104 73l13 14" stroke="#ffdf97" stroke-width="5" stroke-linecap="round"/></g><circle cx="26" cy="51" r="3" fill="currentColor"/><circle cx="101" cy="18" r="4" fill="#ffdf97"/></svg>`;
  box.innerHTML = `<style>${css}</style><div class="mr-research">
 <div class="mr-intro"><div><small>STORM &nbsp; / &nbsp; MACHROUI</small><h4>${title}</h4><div>${t('Six angles de recherche. Des références à examiner et des questions pour la soutenance.', 'ستّ زوايا للبحث، ومراجع للتحقّق، وأسئلة للاستعداد للمناقشة.')}</div></div>${icon}</div>
 <div class="mr-search">${input('topic', t('Mots-clés publics · anglais recommandé', 'كلمات بحث عامة · تُفضّل الإنجليزية'), suggest.term, 'text', 'maxlength="95" dir="auto" autocomplete="off"')}
 ${select(
   'language',
   t('Langue de la synthèse', 'لغة الخلاصة'),
   [
     ['fr', 'Français'],
     ['ar', 'العربية'],
     ['en', 'English'],
   ],
   lang,
 )}</div>
 <small>${t('Seuls les mots-clés et les sources publiques servent à la recherche externe. Utilisez des mots sans noms de personnes, chiffres ni coordonnées.', 'يقتصر البحث الخارجي على الكلمات المفتاحية والمصادر العامة. استخدم كلمات دون أسماء أشخاص أو أرقام أو بيانات اتصال.')}</small>
 <label class="cp-choice"><input type="checkbox" data-v="ai" checked>${t('Synthèse IA · crédit gratuit confirmé uniquement', 'خلاصة ذكية · من الرصيد المجاني المؤكّد فقط')}</label>
 <div class="mr-actions">${button('start', t('Lancer la recherche', 'ابدأ البحث'), true)}<small>${t('Sans crédit, la collecte reste disponible. Une même recherche est réutilisée le jour même (UTC).', 'يستمر جمع المراجع دون رصيد. يُعاد استخدام البحث نفسه خلال اليوم بتوقيت موريتانيا.')}</small></div>
 <details class="mr-log"><summary>${t('Historique de ce projet', 'سجلّ أبحاث هذا المشروع')}</summary><div data-log></div></details>
 <div data-result></div></div>`;
  let seq = 0;
  const result = q('[data-result]');
  const state = (d) => (d.accepted ? t('Validé', 'معتمد') : t('Brouillon', 'مسودة'));
  function timeline({ rows }, offset = 0) {
    const hist = q('[data-log]');
    hist.innerHTML =
      (rows
        .map((d, i) => button('read' + i, [date(d.created), d.locale.toUpperCase(), state(d)].join(' · ')))
        .join('') || t('Aucune autre version.', 'لا توجد نسخ أخرى.')) +
      (offset ? button('newer', t('Plus récents', 'الأحدث')) : '') +
      (rows.length === 20 ? button('older', t('Plus anciens', 'الأقدم')) : '');
    for (const [k, delta] of [
      ['older', 20],
      ['newer', -20],
    ])
      bind(k, async () => {
        const next = offset + delta;
        const data = await call('history', { offset: next });
        if (alive()) timeline(data, next);
      });
    rows.forEach((d, i) =>
      bind('read' + i, async () => {
        const ticket = ++seq;
        const r = await call('read', { item: d.id });
        if (alive() && ticket === seq) {
          show(r.doc);
          q('.mr-log').open = false;
          result.scrollIntoView({ block: 'start' });
        }
      }),
    );
  }
  timeline(history);
  bind('start', async () => {
    const term = val('topic').replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{M} '’()\-]{3,95}$/u.test(term) || term.split(' ').length > 14)
      return note(
        t('Saisissez 1 à 14 mots, sans nombres ni liens.', 'أدخل من كلمة إلى 14 كلمة دون أرقام أو روابط.'),
        true,
      );
    const ticket = ++seq;
    note(t('Recherche des études et vérification des liens…', 'جارٍ جمع الدراسات وفحص الروابط…'));
    const r = await call('research', { term, lang: val('language'), ai: field('ai').checked });
    if (!alive() || ticket !== seq) return;
    note(
      r.cached
        ? t('Version du jour réutilisée.', 'عُرضت النسخة المحفوظة اليوم.')
        : t('Recherche enregistrée dans le projet.', 'حُفظ البحث في المشروع.'),
    );
    show(r.doc);
    result.scrollIntoView({ block: 'start' });
    const rows = await call('history');
    if (alive()) timeline(rows);
  });
  const states = {
    unknown: t('Lien à vérifier', 'رابط يحتاج فحصًا'),
    missing: t('Introuvable', 'غير موجود'),
    reachable: t('Lien accessible', 'رابط متاح'),
    redirect: t('Redirection', 'إعادة توجيه'),
    metadata: t('Notice bibliographique · DOI', 'سجلّ ببليوغرافي · DOI'),
    data: t('Donnée Banque mondiale', 'بيانات البنك الدولي'),
  };
  const unavailable = (r) => ['unknown', 'missing', 'redirect'].includes(r.state);
  function audit(d) {
    const proved = registry.filter((v) => ['documented', 'field'].includes(v.status));
    const issues = [];
    const doubts = registry.filter((v) => v.changed || v.status === 'check');
    if (doubts.length)
      issues.push(
        t('Valeurs à recontrôler', 'قيم تستحق المراجعة') + ' · ' + doubts.map((v) => v.label).join('، '),
      );
    if (proved.length < registry.length)
      issues.push(
        t('Justifier les hypothèses restantes par une pièce datée.', 'وثّق الفرضيات المتبقية بمستند مؤرّخ.'),
      );
    if (ctx.count == null || ctx.count < Math.max(30, p.sample || 0))
      issues.push(
        t(
          'Vérifier la taille et la représentativité de l’échantillon avant extrapolation.',
          'تحقّق من حجم العيّنة وتمثيلها للفئة المستهدفة قبل تعميم النتائج.',
        ),
      );
    if (context.npv <= 0)
      issues.push(
        t(
          'VAN non positive. Vérifier les coûts livrés, la marge et le besoin de financement.',
          'القيمة الحالية غير موجبة. راجع تكاليف التسليم والهامش واحتياجات التمويل.',
        ),
      );
    else if (context.stressNPV < 0)
      issues.push(
        t(
          'La VAN devient négative si la demande baisse de 30 %.',
          'تصبح القيمة الحالية سالبة إذا تراجع الطلب بنسبة 30٪.',
        ),
      );
    if (d.stats.length < 2 || new Set(d.stats.map((v) => v.year)).size > 1)
      issues.push(
        t(
          'Comparaison incomplète ou années différentes. Aligner les périodes.',
          'المقارنة ناقصة أو السنوات مختلفة. وحّد فترات المقارنة.',
        ),
      );
    const gaps = d.sections.filter((s) => !s.ids.some((id) => !unavailable(d.refs[id - 1])));
    if (gaps.length)
      issues.push(
        t('Sans référence accessible ou indexée', 'دون مرجع متاح أو مفهرس') +
          ' · ' +
          gaps.map((s) => s.title).join(' / '),
      );
    const old = d.refs.filter((r) => r.year && +d.created.slice(0, 4) - r.year > 5);
    if (old.length)
      issues.push(
        t('Actualité à vérifier', 'تحقّق من حداثة هذه المراجع') +
          ' · ' +
          old.map((r) => '[' + r.id + ']').join(' '),
      );
    const unchecked = d.refs.filter(unavailable);
    if (unchecked.length)
      issues.push(
        t('Liens à vérifier manuellement', 'روابط تحتاج مراجعة يدوية') +
          ' · ' +
          unchecked.map((r) => '[' + r.id + ']').join(' '),
      );
    if (!d.refs.some((r) => r.kind === 'paper'))
      issues.push(
        t(
          'Aucune étude indexée retenue. Essayez des mots-clés plus ciblés.',
          'لم يُعثر على دراسة مفهرسة مناسبة. جرّب كلمات أدقّ.',
        ),
      );
    return `<div class="mr-grid">${metric(t('VAN · MRU', 'القيمة الحالية الصافية · أوقية'), fmt(context.npv, 0))}${metric(t('Justificatifs', 'فرضيات موثّقة'), proved.length + ' / ' + registry.length)}${metric(t('Réponses / cible', 'الإجابات / الهدف'), (ctx.count ?? '—') + ' / ' + (p.sample || '—'))}${metric(t('Références', 'المراجع'), d.refs.length)}</div>
 <details class="mr-audit" open><summary>${t('Audit scientifique', 'التدقيق العلمي')} · ${issues.length}</summary>
 <ul>${issues.map((v) => '<li>' + esc(v) + '</li>').join('')}</ul><small>${t('Diagnostic local sur la version actuelle. Un lien accessible ou un DOI ne prouve pas une affirmation. Consultez le texte original.', 'تحليل محلي لبيانات المشروع الحالية. فتح الرابط أو وجود معرّف DOI لا يثبت صحة الاستنتاج. راجع النص الأصلي.')}</small></details>`;
  }
  function show(d) {
    const stamp = ++seq;
    const cited = (s) =>
      s.ids
        .map(
          (i) =>
            `<button data-ref="${i}" title="${esc(d.refs[i - 1].title)}" class="${s.cites?.includes(i) ? 'mr-cited' : ''}">[${i}]</button>`,
        )
        .join('');
    const sections = d.sections
      .map(
        (s, i) => `<article><div class="mr-title"><b>0${i + 1}</b><h4>${esc(s.title)}</h4></div>
 ${s.analysis ? '<p>' + esc(s.analysis) + '</p>' : ''}${s.notes.map((x) => '<p dir="auto">' + esc(x) + '</p>').join('')}
 <div class="mr-guide">${esc(s.guide)}</div><div>${cited(s)}</div></article>`,
      )
      .join('');
    const refs = d.refs
      .map(
        (r) => `<li tabindex="-1" data-entry="${r.id}"><small>[${r.id}] · ${esc(states[r.state])}</small>
 <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" dir="auto">${esc(r.title)} ↗</a>
 <span dir="auto">${esc([r.author, r.year, r.journal, new URL(r.url).hostname].filter(Boolean).join(' · '))}</span>
 ${r.excerpt ? '<p dir="auto">' + esc(r.excerpt) + '</p>' : ''}</li>`,
      )
      .join('');
    result.innerHTML = `<div class="mr-head"><div><small>${esc(date(d.created))} · ${state(d)} · ${d.lang.toUpperCase()}</small><h4 dir="auto">${esc(d.term)}</h4></div>
 ${ctx.admin ? button('approve', d.accepted ? t('Retirer la validation', 'سحب الاعتماد') : t('Valider pour les rapports', 'اعتماد للتقارير'), !d.accepted) : ''}</div>
 <p>${d.mode === 'ai' ? t('Synthèse IA à relire. Les numéros en couleur identifient ses références.', 'خلاصة ذكية للمراجعة. الأرقام الملوّنة تشير إلى مراجع الخلاصة.') : t('Dossier documentaire sans synthèse IA.', 'ملف مراجع دون خلاصة مولّدة.')}</p>
 ${d.fallback ? '<p class="mr-warn">' + t('Crédit gratuit non confirmé, limite atteinte ou synthèse indisponible. Aucun relais payant.', 'تعذّرت الخلاصة الذكية بسبب الرصيد أو حدّ الاستخدام أو توفّر الخدمة. لم يُستخدم بديل مدفوع.') + '</p>' : ''}
 ${d.unavailable.length ? '<small>' + t('Données indisponibles', 'بيانات غير متاحة') + ' · ' + esc(d.unavailable.join(' / ')) + '</small>' : ''}
 ${audit(d)}
 <div class="mr-sections" lang="${d.lang}" dir="${d.lang === 'ar' ? 'rtl' : 'ltr'}">${sections}</div>
 <details><summary>${t('Soutenance · questions de recherche', 'المناقشة · أسئلة من البحث')}</summary><ol>${d.sections.map((s) => '<li dir="auto">' + esc(s.question) + '</li>').join('')}</ol></details>
 <details data-links open><summary>${t('Sources et état des liens', 'المراجع وحالة الروابط')}</summary><ol class="mr-refs">${refs}</ol></details>
 <div data-impact></div>
 ${ctx.admin ? '<small>' + t('La dernière version validée alimente Word et PowerPoint. Retirer sa validation remet la précédente en service. Les chiffres nécessitent une décision séparée.', 'تُدرج آخر نسخة معتمدة في Word وPowerPoint. عند سحب الاعتماد تُستخدم النسخة المعتمدة السابقة إن وُجدت. تعديل الأرقام يتطلّب قرارًا منفصلًا.') + '</small>' : ''}`;
    all('[data-ref]').forEach(
      (b) =>
        (b.onclick = () => {
          q('[data-links]').open = true;
          const r = q('[data-entry="' + b.dataset.ref + '"]');
          r.focus({ preventScroll: true });
          r.scrollIntoView({ block: 'center' });
        }),
    );
    if (ctx.admin)
      bind('approve', async () => {
        if (
          !confirm(
            d.accepted
              ? t('Retirer cette version des prochains rapports ?', 'سحب هذه النسخة من التقارير القادمة؟')
              : t(
                  'Avez-vous vérifié les sources et les conclusions pour publication ? Les chiffres resteront inchangés.',
                  'هل راجعت المصادر والنتائج لاعتمادها في التقارير؟ ستبقى الأرقام كما هي.',
                ),
          )
        )
          return;
        const r = await call(d.accepted ? 'withdraw' : 'accept', { item: d.id, rev: ctx.rev });
        if (!alive() || seq !== stamp) return;
        show(r.doc);
        const rows = await call('history');
        if (alive()) timeline(rows);
      });
    impact(h, d, () => alive() && seq === stamp);
  }
};
// Manual evidence only. A provider can never write a number into a project.
function impact(h, d, current) {
  const {
    ctx,
    p,
    t,
    registry,
    field,
    val,
    num,
    bind,
    button,
    select,
    input,
    table,
    esc,
    q,
    fmt,
    call,
    M,
    L,
    E,
  } = h;
  const solar = p.kind === 'solar';
  const rows = registry.filter((r) =>
    solar
      ? /^(capex_|fx_|kit[123]_cash|iot_cost|servicing|central_(cashPrice|clients1|discount|costRatio|defaultRate))/.test(
          r.key,
        )
      : !['shock', 'low', 'high', 'term'].includes(r.key),
  );
  const refs = d.refs.filter((r) => r.state !== 'missing');
  if (!rows.length || !refs.length) return;
  const panel = q('[data-impact]');
  const primary = rows.find((v) => v.key === (solar ? 'central_cashPrice' : 'cost')) || rows[0];
  const canWrite = ctx.admin && d.accepted;
  const today = new Date().toISOString().slice(0, 10);
  panel.innerHTML = `<details><summary>${t('Tester une hypothèse documentée', 'اختبار فرضية موثّقة')}</summary>
 <p>${t('Recopiez la valeur après vérification du document original. Utilisez la même unité et le même périmètre. La simulation ne modifie pas le projet.', 'انقل القيمة بعد مراجعة الوثيقة الأصلية بنفس الوحدة ونطاق التكاليف. المحاكاة لا تغيّر المشروع.')}</p>
 ${select(
   'proof',
   t('Pièce à vérifier', 'المرجع المطلوب التحقق منه'),
   refs.map((r) => [r.id, '[' + r.id + '] ' + r.title]),
   refs[0].id,
 )}
 ${select(
   'param',
   t('Hypothèse', 'الفرضية'),
   rows.map((v) => [v.key, v.label + ' · ' + fmt(v.value, 3) + ' ' + v.unit]),
   primary.key,
 )}
 <div class="mr-grid">${input('amount', t('Valeur relevée', 'القيمة الواردة في المصدر'))}
 ${input('compare', t('Autre devis · facultatif', 'عرض ثانٍ · اختياري'))}</div>
 ${canWrite ? input('dated', t('Date du justificatif', 'تاريخ المستند'), '', 'date', 'max="' + today + '"') + input('detail', t('Page, poste et unité', 'الصفحة والبند والوحدة'), '', 'text', 'maxlength="95"') : ''}
 ${button('preview', t('Comparer avant et après', 'قارن قبل التعديل وبعده'), true)}
 <div data-preview aria-live="polite"></div></details>`;
  const area = q('[data-preview]');
  const clear = () => {
    area.innerHTML = '';
  };
  panel.addEventListener('input', clear);
  panel.addEventListener('change', clear);
  field('param').addEventListener('change', () => {
    for (const k of ['amount', 'compare', 'detail']) if (field(k)) field(k).value = '';
  });
  bind('preview', async () => {
    clear();
    const row = rows.find((r) => r.key === val('param'));
    const ref = refs.find((r) => r.id === +val('proof'));
    const k = row.key;
    const value = num('amount', 0, row.unit === '%' ? 100 : 1e12);
    if (
      (['units', 'central_clients1', 'market'].includes(k) && !Number.isSafeInteger(value)) ||
      (!value && ['price', 'central_cashPrice', 'central_clients1', 'units'].includes(k))
    )
      throw Error('invalid');
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const updated = clone(ctx.raw);
    const state = solar ? clone(ctx.solar) : null;
    if (solar) {
      if (k.startsWith('central_')) state.sc.central[k.slice(8)] = value;
      else state.g[k] = value;
    } else if (Object.hasOwn(updated.params, k)) updated.params[k] = value;
    else updated.plan = { ...M.plan(updated), [k]: value };
    if (!M.valid(updated)) throw Error('invalid');
    function metrics(study, st) {
      const m = L.project(study, st);
      if (!Number.isFinite(m.npv)) throw Error('invalid');
      return [
        m.initial,
        m.npv,
        Number.isFinite(m.irr) ? 100 * m.irr : null,
        solar ? E.runScenario(st.g, st.sc.central).fundingNeed : M.plan(study).working,
        m.paybackMonths,
      ];
    }
    const a = metrics(ctx.raw, ctx.solar),
      b = metrics(updated, state);
    const names = [
      'I₀ · MRU',
      'VAN · MRU',
      'TRI · %',
      solar ? t('Besoin de financement · MRU', 'احتياج التمويل · أوقية') : 'BFR · MRU',
      t('Récupération · mois', 'الاسترداد · شهر'),
    ];
    const other = val('compare') ? num('compare') : null;
    area.innerHTML = `<p>${esc(row.label)} · <bdi>${fmt(row.value, 3)} → ${fmt(value, 3)} ${esc(row.unit)}</bdi></p>
 ${other !== null ? '<p>' + t('Écart absolu entre les offres', 'الفرق المطلق بين العرضين') + ' · ' + fmt(Math.abs(other - value), 3) + ' ' + esc(row.unit) + '</p>' : ''}
 ${table(
   ['', t('Avant', 'قبل'), t('Après', 'بعد')],
   names.map((name, i) => [name, fmt(a[i], 2), fmt(b[i], 2)]),
 )}
 <small>${t('Le tiret indique un indicateur non calculable ou un délai au-delà de l’horizon.', 'تعني الشرطة أن المؤشر غير متاح أو أن الاسترداد يتجاوز أفق الدراسة.')}</small>
 ${canWrite ? button('applyEvidence', t('Appliquer la valeur vérifiée', 'اعتماد القيمة بعد التحقّق')) : ''}`;
    if (!canWrite) return;
    const rev = ctx.rev;
    const detail = val('detail'),
      dated = val('dated');
    bind('applyEvidence', async (button) => {
      if (detail.length < 5 || !dated || dated > today || !field('dated').checkValidity())
        throw Error('invalid');
      if (
        !confirm(
          t(
            'Confirmez-vous la pièce et le changement suivant ?',
            'هل تؤكد مراجعة المستند واعتماد التعديل التالي؟',
          ) +
            '\n' +
            row.label +
            ' · ' +
            row.value +
            ' → ' +
            value +
            ' ' +
            row.unit +
            '\n' +
            ref.title,
        )
      )
        return;
      const [fresh, check] = await Promise.all([call('open'), call('read', { item: d.id })]);
      if (!current() || !button.isConnected || rev !== fresh.rev || check.doc.accepted !== d.accepted)
        throw Error('conflict');
      const source = (dated + ' · ' + detail + ' · ' + d.id + ' [' + ref.id + '] ' + ref.url).slice(0, 340);
      updated.proofs = { ...updated.proofs, [k]: { value, status: 'documented', source } };
      if (updated.simulation && value !== row.value) updated.simulation = { stage: 0 };
      ctx.apply({ study: updated, solar: state });
    });
  });
}
