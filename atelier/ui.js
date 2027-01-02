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
  const save = () =>
    `<button class="primary" type="submit">${icon('check')}${t('Enregistrer', 'حفظ')}</button>`;
  const locale = () => (ar() ? 'ar' : 'fr');
  let db,
    key,
    raw,
    tab = 'home',
    dirty = false,
    job = 0,
    exporting = false;
  const study = () => db?.items[db.active];
  let member = false,
    catalog = { assignments: [], trash: [] },
    solarAccess = false,
    solarProject = null;
  const administration = () => !member && Boolean(window.PaygAuth?.isAdmin());
  let references = {},
    forms = [],
    formChanged = false;
  const activeForm = () => forms.find((f) => f.project_id === db?.sync?.[db.active]?.id);
  function presented() {
    const p = M.withHypotheses(study()),
      f = activeForm(),
      rows = f?.rows || [];
    return {
      ...p,
      evidence: references[db.sync[db.active]?.id],
      logoId: db.sync[db.active]?.id,
      published: !!f,
      onlineCount: rows.length,
      answers: [...p.answers, ...rows],
    };
  }
  function emblem(p, size = 68) {
    const url =
      p.kind === 'solar'
        ? '/logo.svg'
        : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(M.emblem(M.identity(p)));
    return (
      '<img alt="" width="' +
      size +
      '" height="' +
      size +
      '" style="flex-shrink:0;border-radius:20%;height:' +
      size +
      'px;width:' +
      size +
      'px" src="' +
      esc(url) +
      '">'
    );
  }
  const pendingSurvey = () => {
    const f = activeForm();
    return f && f.rows.length < f.total;
  };
  async function loadBallots() {
    const f = activeForm();
    if (!pendingSurvey() || f.loading || f.error) return;
    f.loading = true;
    try {
      while (f === activeForm() && f.rows.length < f.total) {
        const page = await C.request(
          'studies?ballots=' + encodeURIComponent(f.code) + '&offset=' + f.rows.length,
        );
        if (!page.answers?.length) throw Error('ballots');
        f.rows = f.rows.concat(page.answers);
      }
    } catch {
      f.error = true;
    } finally {
      f.loading = false;
    }
    if (f === activeForm() && !dirty) render();
  }
  const surveyLink = (f) => location.origin + '/atelier/survey.html#' + f.code;
  let allowAI = false,
    counts = [],
    editorReady;
  $('fieldChartsLink')?.addEventListener('click', () => {
    if (solarAccess) host.querySelector('[data-do="tab:results"]')?.click();
  });
  const fieldBox = '<section class="box field-panel" id="fieldPanel" aria-live="polite">…</section>';
  function paintAI() {
    host.querySelectorAll('.auto-study,[data-do=sources]').forEach((n) => (n.hidden = member && !allowAI));
    const control = host.querySelector('[data-do=toggleAI]');
    if (control) {
      control.setAttribute('aria-pressed', String(allowAI));
      control.textContent = allowAI
        ? t('Masquer aux membres', 'إخفاء المساعد عن الأعضاء')
        : t('Afficher aux membres', 'إظهار المساعد للأعضاء');
    }
  }
  function loadField(p) {
    const box = $('fieldPanel');
    if (!box) return;
    if (!editorReady)
      editorReady = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = window.mrEditor || '/compiled/editor.js';
        s.onload = resolve;
        s.onerror = () => {
          editorReady = null;
          reject(Error('editor'));
        };
        document.head.append(s);
      });
    const id = p.logoId,
      email = window.PaygAuth.user()?.email;
    editorReady
      .then(
        () =>
          box.isConnected &&
          window.openField({
            p,
            box,
            id,
            mode: tab,
            lang: locale(),
            admin: administration(),
            esc,
            t,
            dirty: (value) => {
              if (box.isConnected) dirty = value;
            },
            onCount: (row) => {
              if (!box.isConnected) return;
              if (id === solarProject) window.syncSolarSample?.(row);
              counts = [
                ...counts.filter((x) => x.pid !== id),
                { pid: id, total: row.total, edition: row.edition, enabled: row.enabled },
              ];
            },
            request: (url, body) => C.request(url, body, email),
          }),
      )
      .catch(() => {
        box.textContent = t('Éditeur indisponible. Réessayez.', 'تعذر تحميل المحرر، أعد المحاولة.');
      });
  }
  function sample() {
    return fieldBox;
  }
  function manualTools(p) {
    const f = activeForm(),
      count = p.answers.length;
    return (
      `<details class="box"><summary>${t('Outils de saisie et liens existants', 'أدوات الإدخال والروابط القائمة')}</summary><div class="box"><h3>${t('Suivi des saisies', 'متابعة الإدخالات')}</h3>
    <p dir="auto">${esc(p.audience)}</p><strong class="big">${count} / ${p.sample}</strong>
    <progress max="${p.sample}" value="${count}"></progress>
    <p>${t('En ligne', 'عبر الرابط')} · ${p.onlineCount} &nbsp; / &nbsp; ${t('Saisie manuelle', 'إدخال يدوي')} · ${count - p.onlineCount} &nbsp; / &nbsp; ${t('Objectif restant', 'المتبقي')} · ${Math.max(0, p.sample - count)}</p>
    <p>${t('La cible est indicative. Le questionnaire reste ouvert jusqu’à sa suspension. Évitez de ressaisir une réponse reçue en ligne.', 'العدد المستهدف إرشادي. يستمر استقبال الردود حتى إيقاف النشر. تجنب إدخال الردود الإلكترونية يدويًا مرة أخرى.')}</p>
    <div class="actions">${btn('tab:edit', t('Ajuster la cible', 'تعديل العدد المستهدف'), 'pen')}${btn('tab:hypotheses', t('Hypothèses', 'الفرضيات'), 'list-check')}${btn('tab:results', t('Résultats', 'النتائج'), 'chart-simple')}${btn('sync', t('Actualiser', 'تحديث'), 'arrows-rotate')}</div></div>
    <div class="box"><h3>${!f ? t('Non publié', 'غير منشور') : f.enabled ? t('Collecte ouverte', 'استقبال الإجابات مفتوح') : t('Collecte suspendue', 'الاستقبال متوقف')}</h3>
    <p>${t('Seuls le titre, le logo et les questions sont publics. Les réponses restent privées.', 'يعرض الرابط عنوان الدراسة وشعارها وأسئلتها فقط. تبقى الإجابات خاصة.')}</p>
    ${f?.enabled ? `<input aria-label="URL" readonly id="surveyURL" dir="ltr" value="${esc(surveyLink(f))}"><div class="actions">${btn('copyLink', t('Copier le lien', 'نسخ الرابط'), 'copy')}<a href="${esc(surveyLink(f))}" target="_blank" rel="noopener noreferrer">${t('Ouvrir le formulaire', 'فتح الاستبيان')}</a></div>` : ''}
    <div class="actions">${administration() ? (!f ? btn('publish', t('Publier le questionnaire', 'نشر الاستبيان'), 'share-nodes', 'primary') : f.enabled ? btn('pause', t('Suspendre', 'إيقاف النشر'), 'pause') : btn('resume', t('Reprendre la collecte', 'استئناف الاستقبال'), 'play', 'primary')) : ''}</div></div></details>`
    );
  }
  setInterval(() => {
    if (
      !member &&
      !document.hidden &&
      !dirty &&
      !managing &&
      ['sample', 'results'].includes(tab) &&
      activeForm()?.enabled
    )
      cloud?.refresh();
  }, 30000);
  const remember = (data) => {
    window.MachrouiReview?.badge(data.pendingAI,data.rows);
    allowAI = data.assistant === true;
    if (member) updatePermissions(data.tools);
    const countsChanged = JSON.stringify(counts) !== JSON.stringify(data.fieldCounts || []);
    counts = data.fieldCounts || [];
    paintAI();
    const next = data.forms || [];
    const nextRefs = data.evidence || {};
    const updateRefs = JSON.stringify(references) !== JSON.stringify(nextRefs);
    references = nextRefs;
    formChanged =
      JSON.stringify(forms.map(({ code, enabled, total }) => [code, enabled, total])) !==
        JSON.stringify(next.map(({ code, enabled, total }) => [code, enabled, total])) ||
      forms.some((f) => f.error) ||
      updateRefs ||
      (tab === 'home' && countsChanged);
    if (formChanged)
      forms = next.map((f) => ({ ...f, rows: forms.find((x) => x.code === f.code)?.rows || [] }));

    catalog = { assignments: data.assignments || [], trash: data.trash || [] };
  };
  const canPresent = () => Boolean(window.PaygAuth?.canPresent?.());
  function setSolar(value) {
    document.querySelector('[data-export="pptx"]')?.classList.toggle('hidden', !value || !canPresent());
    const id = value ? db.sync[db.active]?.id : null;
    if (solarAccess === value && id === solarProject) return;
    const entering = value && !solarAccess;
    solarAccess = value;
    solarProject = id;
    window.switchSolarWallet?.();
    if (entering) window.HypDB?.load();
    window.loadSurveyResults?.();
  }
  function waiting(message) {
    previewChapters = [];
    delete document.documentElement.dataset.studioView;
    setSolar(false);
    document.documentElement.classList.add('other-study', 'studio-detail');
    document.title = 'MACHROUI';
    $('printArea')?.replaceChildren();
    host.innerHTML =
      '<div class="box"><h3>' +
      esc(message) +
      '</h3>' +
      btn('sync', t('Actualiser', 'تحديث'), 'arrows-rotate') +
      '</div>';
  }
  function memberSession(email) {
    let closed = false,
      running = false,
      again = false,
      activeId;
    async function refresh() {
      if (closed) return;
      if (running) {
        again = true;
        return;
      }
      running = true;
      try {
        // Direct save after the first verified assignment, with optimistic revision checks.
        const localMeta = db?.sync?.[0];
        if (activeId && localMeta?.id === activeId && localMeta.pending) {
          const batch = C.changes(db);
          const saved = await C.request('studies', { changes: batch }, email);
          if (closed) return;
          const ack = saved.rows[0];
          if (saved.rows.length !== 1 || ack?.id !== activeId || ack.rev !== batch[0].rev + 1)
            throw Error('ack');
          remember(saved);
          const next = structuredClone(db);
          next.sync[0] = {
            id: activeId,
            rev: ack.rev,
            pending: JSON.stringify(study()) !== JSON.stringify(ack.study),
          };
          if (!persist(next, true)) return status('tab');
          again = next.sync[0].pending;
          return status(again ? 'pending' : 'ok');
        }
        const data = await C.request('studies', null, email);
        if (closed) return;
        if (data.rows.length > 1) throw Error('scope');
        remember(data);
        const row = data.rows[0];
        if (!row || row.id !== activeId) {
          job++;
          dirty = false;
          db = null;
          tab = 'home';
          activeId = row?.id;
          if (!row)
            return waiting(
              t(
                'Aucun projet ne vous a encore été attribué.',
                'لم يُسند إليك أي مشروع بعد.',
              ),
            );
          key = 'machroui.assigned.' + email + '.' + activeId;
          raw = localStorage.getItem(key);
          if (raw) {
            const cached = JSON.parse(raw);
            if (
              cached.sync?.length === 1 &&
              cached.sync[0].id === activeId &&
              cached.sync[0].pending &&
              M.valid(cached.items[0])
            )
              db = cached;
          }
        }
        if (!M.valid(row.study)) throw Error('invalid');
        const local = db?.sync[0];
        if (local?.pending) {
          if (JSON.stringify(study()) === JSON.stringify(row.study)) {
            local.pending = false;
          } else if (local.rev !== row.rev) {
            render();
            status('memberConflict');
            return;
          } else {
            status('pending');
            const sent = C.changes(db);
            const saved = await C.request('studies', { changes: sent }, email);
            if (closed) return;
            remember(saved);
            const ack = saved.rows[0];
            if (!ack || ack.id !== activeId || ack.rev !== row.rev + 1) throw Error('ack');
            const next = structuredClone(db);
            next.sync[0] = {
              id: activeId,
              rev: ack.rev,
              pending: JSON.stringify(study()) !== JSON.stringify(ack.study),
            };
            if (!persist(next, true)) return status('tab');
            again = next.sync[0].pending;
            return status(again ? 'pending' : 'ok');
          }
        }
        if (!dirty && (formChanged || !db || local.rev !== row.rev || (local.pending === false && raw))) {
          const next = {
            active: 0,
            items: [row.study],
            sync: [{ id: activeId, rev: row.rev, pending: false }],
          };
          if (!persist(next, true)) return status('tab');
          render();
        }
        status('ok');
      } catch (e) {
        if (closed) return;
        if (e.reason === 'revoked' || e.message === 'auth' || e.status === 401)
          return window.PaygAuth.expired();
        if (!db || e.status === 403) {
          db = null;
          activeId = null;
          waiting(t('Accès au projet à vérifier.', 'تعذر التحقق من إسناد المشروع.'));
        } else status(e.status === 409 ? 'memberConflict' : 'error');
      } finally {
        running = false;
        if (again && !closed) {
          again = false;
          refresh();
        }
      }
    }
    const poll = () => {
      if (!document.hidden) refresh();
    };
    const timer = setInterval(poll, 30000);
    window.addEventListener('focus', poll);
    return {
      refresh,
      close() {
        closed = true;
        clearInterval(timer);
        window.removeEventListener('focus', poll);
      },
    };
  }
  // Transient diagnostics. Use the real dossier endpoint, without saving any edits.
  let audit = { rows: [], running: false };
  function auditHTML() {
    const ok = audit.rows.filter((r) => r.pass).length;
    return (
      '<h3>' +
      t('Test de l’assistant', 'اختبار المساعد') +
      '</h3><p>' +
      t(
        'Un appel IA par idée, potentiellement facturé. Seuls le sujet et son cadrage sont transmis comme pour une étude. Aucun enregistrement. Gardez cette page ouverte.',
        'طلب ذكاء اصطناعي لكل فكرة وقد تترتب تكلفة. يُرسل الموضوع وإطاره فقط كما في الدراسة العادية. لا تُحفظ النتائج. أبقِ الصفحة مفتوحة.',
      ) +
      '</p>' +
      (audit.running
        ? btn('stop-audit', t('Arrêter', 'إيقاف'), 'stop')
        : btn('audit', t('Tester les idées', 'اختبار الأفكار'), 'vial') +
          (audit.rows.some((r) => !r.pass)
            ? btn(
                'retry-audit',
                t('Réessayer les tests incomplets', 'إعادة الاختبارات غير المكتملة'),
                'rotate',
              )
            : '')) +
      '<p role="status">' +
      ok +
      ' / ' +
      audit.rows.length +
      ' · ' +
      t('dossiers générés', 'ملفات مولدة') +
      '</p>' +
      audit.rows
        .map(
          (r) =>
            '<details><summary>' +
            esc(r.name) +
            ' · ' +
            esc(r.status) +
            '</summary>' +
            '<div dir="auto" style="white-space:pre-wrap;overflow-wrap:anywhere">' +
            esc(r.summary) +
            '</div></details>',
        )
        .join('')
    );
  }
  function updateAudit() {
    const area = $('auditPanel');
    if (!area || !administration()) return;
    const opened = Array.from(area.querySelectorAll('details'), (d) => d.open);
    area.innerHTML = auditHTML();
    area.querySelectorAll('details').forEach((d, i) => (d.open = !!opened[i]));
  }
  async function testIdeas(retry) {
    if (!administration() || audit.running || !db.items.length) return;
    if (!['ok', 'conflict'].includes(state) || C.changes(db).length)
      return info(t('Synchronisez les dossiers avant le test.', 'أكمل المزامنة قبل الفحص.'), true);
    const prev = audit.rows;
    const run = (audit = {
      running: true,
      rows: library().items.map((i) => {
        const p = db.items[i],
          { id, rev } = db.sync[i];
        return (
          (retry && prev.find((r) => r.pass && r.id === id && r.rev === rev)) || {
            id,
            rev,
            name: p.name,
            status: t('En attente', 'بانتظار الفحص'),
            summary: '',
          }
        );
      }),
    });
    const date = new Date().toISOString();
    updateAudit();
    for (const row of run.rows) {
      if (row.pass) continue;
      if (run !== audit || !run.running || !administration()) break;
      const i = db.sync.findIndex((m) => m.id === row.id && m.rev === row.rev && !m.pending);
      if (i === -1) {
        row.status = t('Dossier modifié', 'تغير الملف');
        continue;
      }
      const p = db.items[i],
        start = Date.now();
      const solar = p.kind === 'solar';
      const params = solar ? window.StudyUI?.getState() : { ...p.params, ...M.plan(p) };
      const saved =
        t('Hypothèses enregistrées', 'الفرضيات المسجلة') + ' · ' + JSON.stringify(params) + '\n' + p.sources;
      row.status = t('En cours', 'جارٍ الفحص');
      row.summary = saved;
      updateAudit();
      try {
        const draft = await ResearchAI.dossier(p, p, row.id);
        if (run !== audit || !administration()) return;
        if (
          !M.valid(draft) ||
          draft.questions.length !== 6 ||
          draft.answers.length ||
          (!solar && (!Number.isFinite(M.projection(draft).npv) || M.simulator(draft).steps.length < 3))
        )
          throw Error('format');
        const seconds = Math.round((Date.now() - start) / 1000);
        const comparison = solar ? null : O.review({ ...draft, evidence: references[row.id] }, locale());
        const savedNPV = solar ? null : M.projection(p).npv;
        const priceCheck = !solar && draft.params.price !== p.params.price;
        row.pass = true;
        row.status =
          t('Généré', 'تم التوليد') +
          ' · ' +
          seconds +
          ' s · ' +
          (draft.sources.match(/https:\/\/doi.org\//g) || []).length +
          ' DOI' +
          (comparison && draft.params.price === 0
            ? t(' · Tarif nul', ' · سعر صفري')
            : comparison && comparison.base < 0
              ? t(' · VAN IA négative', ' · قيمة مقترح المساعد سالبة')
              : priceCheck
                ? t(' · Tarif à vérifier', ' · تحقق من السعر')
                : '');
        row.summary = [
          date,
          saved,
          t('Proposition IA à vérifier', 'مقترح المساعد للمراجعة'),
          draft.objective,
          solar
            ? t('Moteur solaire conservé', 'استُبقي محرك الطاقة الشمسية')
            : JSON.stringify({ ...draft.params, ...draft.plan }),
          ...(comparison
            ? [
                t(
                  'Tarif enregistré / proposé en MRU, vérifier l’unité',
                  'السعر المحفوظ / المقترح بالأوقية، تحقق من الوحدة',
                ) +
                  ' · ' +
                  O.fmt(p.params.price) +
                  ' / ' +
                  O.fmt(draft.params.price),
                t(
                  'VAN enregistrée / proposée / proposée sous choc',
                  'القيمة الحالية المحفوظة / المقترحة / المقترحة تحت الضغط',
                ) +
                  ' · ' +
                  [savedNPV, comparison.base, comparison.stress].map((v) => O.fmt(v)).join(' / ') +
                  ' MRU',
                ...comparison.flags,
              ]
            : []),
          draft.research?.rationale,
          ...draft.questions.map((q) => q.q),
          draft.sources,
        ].join('\n');
      } catch (e) {
        row.status = t('Échec', 'تعذر الاختبار') + ' · ' + (e.status || '') + ' ' + (e.reason || e.name);
        if (
          [401, 403].includes(e.status) ||
          ['configuration', 'free_only', 'gateway-402', 'gateway-401', 'gateway-403'].includes(e.reason)
        )
          run.running = false;
      }
      if (run !== audit) return;
      updateAudit();
      if (!run.running) break;
      const pause = Math.max(0, 13000 - (Date.now() - start));
      if (pause && row !== run.rows.at(-1)) await new Promise((done) => setTimeout(done, pause));
    }
    run.running = false;
    if (run === audit) updateAudit();
  }
  function costLab(p) {
    const guide =
      p.evidence?.market?.input?.[locale()] ||
      t(
        'Comparez les montants de vos devis au scénario actuel.',
        'قارن مبالغ عروض الموردين بفرضيات المشروع الحالية.',
      );
    return `<section class="box" id="costLab"><h3>${t('Tester un devis en MRU', 'اختبار عرض سعر بالأوقية الجديدة')}</h3>
    <p>${esc(guide)}</p>
    <div class="fields">${num('price', t('Prix unitaire', 'سعر البيع للوحدة'), p.params.price, [0, 1e9])}${num('cost', t('Coût direct par unité', 'التكلفة المباشرة للوحدة'), p.params.cost, [0, 1e9])}${num('distribution', t('Distribution par unité', 'التوزيع للوحدة'), M.plan(p).distribution, [0, 1e9])}${num('investment', t('Investissement total', 'الاستثمار الكلي'), p.params.investment, [0, 1e12])}</div>
    <output aria-live="polite"></output><p class="help">${t('Comparaison temporaire à volume inchangé. Les hypothèses du dossier restent intactes.', 'مقارنة مؤقتة بثبات حجم النشاط. تبقى فرضيات المشروع محفوظة دون تغيير.')}</p></section>`;
  }
  function mountCosts(p) {
    const box = $('costLab');
    if (!box) return;
    const base = M.projection(p).npv,
      out = box.querySelector('output');
    box.oninput = () => {
      const inputs = Array.from(box.querySelectorAll('input'));
      if (inputs.some((i) => !i.checkValidity())) {
        out.textContent = t('Vérifiez les montants', 'تحقق من المبالغ');
        return;
      }
      const { distribution, ...params } = Object.fromEntries(inputs.map((i) => [i.name, i.valueAsNumber]));
      const trial = M.projection({
        ...p,
        params: { ...p.params, ...params },
        plan: { ...M.plan(p), distribution },
      });
      out.textContent =
        'VAN · ' +
        O.fmt(trial.npv) +
        ' MRU   /   Δ ' +
        O.fmt(trial.npv - base) +
        ' MRU   /   ' +
        t('Marge unitaire', 'هامش الوحدة') +
        ' · ' +
        O.fmt(trial.margin) +
        ' MRU';
    };
    box.oninput();
  }
  function reviewCard(p) {
    const r = O.review(p, locale());
    if (!r) return '';
    const badge =
      r.base < 0
        ? t('VAN négative', 'قيمة حالية سالبة')
        : r.stress < 0
          ? t('VAN négative sous choc', 'نتيجة سالبة تحت الضغط')
          : t('À documenter', 'بحاجة إلى توثيق');
    const label = t('Contrôle financier et sources', 'التحقق المالي والمصادر');
    const link = ([name, url]) =>
      '<li dir="auto">' +
      esc(name) +
      ' ' +
      (/^https:\/\//.test(url)
        ? '<a href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer">' +
          t('Consulter', 'فتح المرجع') +
          ' ↗</a>'
        : '') +
      '</li>';
    return (
      '<details class="box mr-review"><summary>' +
      icon('clipboard-check') +
      ' ' +
      label +
      ' · ' +
      badge +
      '</summary>' +
      '<p>' +
      t(
        'Scénarios en MRU. Les sources documentent le contexte et la méthode. Prix, volumes et devis restent à confirmer.',
        'سيناريوهات بالأوقية الجديدة. توثّق المصادر السياق والمنهج، وتحتاج الأسعار والأحجام إلى تحقق ميداني.',
      ) +
      '</p>' +
      '<h4>' +
      t('VAN de base / VAN sous choc', 'صافي القيمة الحالية الأساسي / تحت الضغط') +
      ' · <bdi dir="ltr">' +
      O.fmt(r.base) +
      ' / ' +
      O.fmt(r.stress) +
      ' MRU</bdi></h4>' +
      r.lines.map((l) => '<p>' + esc(l) + '</p>').join('') +
      '<ul>' +
      r.flags.map((l) => '<li>' + esc(l) + '</li>').join('') +
      '</ul>' +
      (r.action
        ? '<h4>' + t('Vérification terrain', 'التحقق الميداني') + '</h4><p>' + esc(r.action) + '</p>'
        : '') +
      (r.refs.length
        ? '<h4>' +
          t('Repères vérifiés', 'مراجع تمت مراجعتها') +
          ' · 30/12/2026</h4><ol>' +
          r.refs.map(link).join('') +
          '</ol>'
        : '') +
      '</details>'
    );
  }
  function portfolio() {
    if (!administration() || !db.items.length) return '';
    const cols = [
      t('Projet', 'المشروع'),
      t('VAN de base', 'القيمة الحالية الأساسية'),
      t('VAN sous choc', 'القيمة تحت الضغط'),
      t('Seuil de prix à 5 ans', 'سعر التعادل لخمس سنوات'),
      t('Lecture', 'قراءة النتيجة'),
    ];
    const rows = library().items.map((i) => {
      const p = db.items[i];
      const r = O.review({ ...p, evidence: references[db.sync[i].id] }, locale());
      const cell = (n) => '<td><bdi dir="ltr">' + (Number.isFinite(n) ? O.fmt(n) : '—') + '</bdi></td>';
      const status = !r
        ? t('Indisponible', 'غير متاح')
        : r.base < 0
          ? t('Déficit actualisé', 'عجز بالقيمة الحالية')
          : r.stress < 0
            ? t('Vulnérable au choc', 'حسّاس للصدمة')
            : t('À confirmer', 'يحتاج إلى تحقق');
      return (
        '<tr><th scope="row" dir="auto">' +
        esc(displayName(p, i)) +
        '</th>' +
        cell(r?.base) +
        cell(r?.stress) +
        cell(r?.minimum) +
        '<td>' +
        status +
        '</td></tr>'
      );
    });
    return (
      '<details class="box mr-review mr-portfolio"><summary>' +
      t('Comparaison financière des idées', 'المقارنة المالية للأفكار') +
      ' · ' +
      rows.length +
      '</summary><p>' +
      t(
        'VAN en MRU sur cinq ans, une version par idée. Le scénario de stress varie selon le modèle. Ouvrez le contrôle financier de chaque dossier pour voir les hypothèses. Les soldes des fonds ne sont pas des bénéfices de gestion.',
        'صافي القيمة الحالية لخمس سنوات بالأوقية الجديدة، نسخة واحدة لكل فكرة. يختلف اختبار الضغط حسب النشاط وتظهر تفاصيله في التحقق المالي للمشروع. أرصدة صناديق التأمين لا تعادل أرباح المسير.',
      ) +
      '</p><div class="table-box"><table class="lab-sheet"><thead><tr>' +
      cols.map((c) => '<th scope="col">' + c + '</th>').join('') +
      '</tr></thead><tbody>' +
      rows.join('') +
      '</tbody></table></div></details>'
    );
  }
  function manage() {
    const options = (memberId) =>
      '<option value="">' +
      t('Aucun projet', 'دون مشروع') +
      '</option>' +
      db.items
        .map(
          (p, i) =>
            '<option value="' +
            esc(db.sync[i].id) +
            '" ' +
            (db.sync[i].id === memberId ? 'selected' : '') +
            '>' +
            esc(displayName(p, i)) +
            '</option>',
        )
        .join('');
    return (
      '<section class="box"><h3>' +
      t('Assistant IA des membres', 'مساعد الذكاء الاصطناعي للأعضاء') +
      '</h3><p>' +
      t(
        'Ce réglage concerne tous les projets attribués, y compris la recherche de sources.',
        'يسري على جميع المشاريع المسندة، ويشمل البحث عن المصادر.',
      ) +
      '</p>' +
      btn(
        'toggleAI',
        allowAI
          ? t('Masquer aux membres', 'إخفاء المساعد عن الأعضاء')
          : t('Afficher aux membres', 'إظهار المساعد للأعضاء'),
        'robot',
        'primary',
      ) +
      '</section><section class="box" id="defenseSettings">…</section>' +
      (study()?'<section class="box">'+btn('tab:campus',t('Centre de contrôle • préparation et analyses','مركز التحكم • التحضير والتحليل'),'sliders')+'</section>':'') +
      '<section class="box"><h3>' +
      t('Catalogue de projets', 'دليل المشاريع') +
      '</h3><p>' +
      t(
        '14 sujets en français et en arabe. Seuls les sujets manquants sont ajoutés. Les dossiers existants et la corbeille sont conservés.',
        '١٤ فكرة بالعربية والفرنسية. تُضاف الأفكار الناقصة فقط وتبقى الملفات الحالية وسلة المحذوفات محفوظة.',
      ) +
      '</p>' +
      btn('catalog', t('Ajouter les idées manquantes', 'إضافة الأفكار الناقصة'), 'layer-group') +
      '</section>' +
      portfolio() +
      '<section class="box" id="auditPanel">' +
      auditHTML() +
      '</section>' +
      '<section class="box"><h3>' +
      t('Accès des membres', 'مشاريع الأعضاء') +
      '</h3><p>' +
      t(
        'Chaque membre peut consulter et modifier le seul dossier attribué.',
        'يمكن لكل عضو الاطلاع على المشروع المسند إليه وحده وتعديله.',
      ) +
      '</p>' +
      catalog.assignments
        .map(
          (a, i) =>
            '<div class="actions"><label>' +
            esc(a.name) +
            '<select id="assignment' +
            i +
            '">' +
            options(a.id) +
            '</select></label>' +
            btn('assign:' + i, t('Appliquer', 'تطبيق'), 'user-check') +
            '</div>',
        )
        .join('') +
      (study()
        ? '<hr><h4>' +
          esc(displayName(study(), db.active)) +
          '</h4>' +
          btn('trash', t('Mettre à la corbeille', 'نقل إلى سلة المحذوفات'), 'trash', 'danger')
        : '') +
      '</section><section class="box"><h3>' +
      t('Corbeille', 'سلة المحذوفات') +
      ' · ' +
      catalog.trash.length +
      '</h3><p>' +
      t(
        'Récupération pendant un mois. Réattribuez les membres après restauration.',
        'الاسترجاع متاح لمدة شهر. أعد إسناد الأعضاء بعد الاسترجاع.',
      ) +
      '</p>' +
      catalog.trash
        .map(
          (r, i) =>
            '<div class="actions"><b dir="auto">' +
            esc(r.name) +
            '</b><span>' +
            t('Jusqu’au ', 'حتى ') +
            esc(new Date(r.expiresAt).toLocaleString(locale())) +
            '</span>' +
            btn('recover:' + i, t('Restaurer', 'استرجاع'), 'rotate-left') +
            '</div>',
        )
        .join('') +
      '</section>'
    );
  }
  let managing = false;
  async function administer(k, v) {
    if (!administration() || managing) return;
    if (!['ok', 'conflict'].includes(state) || C.changes(db).length)
      return info(t('Synchronisez les données avant de continuer.', 'أكمل المزامنة أولًا.'), true);
    let body;
    if (['publish', 'pause', 'resume'].includes(k)) {
      if (
        k !== 'pause' &&
        !confirm(
          t(
            'Toute personne disposant du lien pourra lire le titre et les questions. Confirmer la diffusion ?',
            'سيتمكن أي شخص يحمل الرابط من قراءة العنوان والأسئلة. هل تؤكد النشر؟',
          ),
        )
      )
        return;
      const { id, rev } = db.sync[db.active];
      body = { action: k, id, rev };
    }
    if (k === 'catalog') body = { action: k };
    if (k === 'assign')
      body = { action: k, member: catalog.assignments[v].name, id: $('assignment' + v).value || null };
    if (k === 'trash') {
      if (
        !confirm(
          t(
            'Retirer ce projet à tous ses membres et le supprimer définitivement dans un mois ?',
            'سحب المشروع من أعضائه وحذفه نهائيًا بعد شهر؟',
          ) +
            '\n' +
            study().name,
        )
      )
        return;
      body = { action: k, id: db.sync[db.active].id, rev: db.sync[db.active].rev };
    }
    if (k === 'recover') body = { action: 'restore', id: catalog.trash[v].id, rev: catalog.trash[v].rev };
    const current = cloud;
    managing = true;
    status('pending');
    try {
      const data = await C.request('studies', body);
      if (current !== cloud) return;
      remember(data);
      const count = db.items.length;
      const merged = C.reconcile(db, data);
      if (k === 'recover') merged.next.active = merged.next.sync.findIndex((m) => m.id === body.id);
      if (!persist(merged.next, true)) return status('tab');
      render();
      status('ok');
      if (k === 'catalog')
        return info(
          t('Projets ajoutés dans Supabase · ', 'المشاريع المضافة في Supabase · ') +
            (db.items.length - count),
        );
      info(t('Modification confirmée par Supabase.', 'تم تأكيد التغيير في Supabase.'));
    } catch (e) {
      if (current === cloud) {
        status('error');
        info(t('Opération non confirmée. Actualisez le dossier.', 'لم تتأكد العملية. أعد المزامنة.'), true);
      }
    } finally {
      managing = false;
    }
  }
  function library() {
    const aliases = new Map();
    const register = (id, titles) => titles.forEach((title) => aliases.set(M.normalizeTitle(title), id));
    for (const [key, pair] of Object.entries(M.presets))
      register(
        key,
        pair.flatMap((v) => [v[0], v[1]]),
      );
    for (const p of db.items)
      if (p.idea) register('idea-' + p.idea.code, [p.idea.name, p.idea.arName, p.idea.title, p.idea.arTitle]);
    const key = (title) => aliases.get(M.normalizeTitle(title)) || 'study:' + M.normalizeTitle(title);
    const groups = new Map();
    db.items.forEach((v, i) => {
      const id = key(v.title);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(i);
    });
    const current = study() ? groups.get(key(study().title)) : [];
    const items = Array.from(groups.values(), (versions) =>
      versions.includes(db.active) ? db.active : versions[0],
    );
    return { items, current, find: (title) => groups.get(key(title))?.[0] };
  }
  // Refresh Solar indicators on expansion, including after a delayed cloud load.
  host.addEventListener(
    'toggle',
    (e) => {
      const d = e.target;
      if (d.open && d.classList.contains('mr-portfolio') && administration()) {
        const node = document.createElement('div');
        node.innerHTML = portfolio();
        if (node.firstChild) d.replaceChildren(...node.firstChild.childNodes);
      } else if (d.open && d.classList.contains('mr-review') && study()?.kind === 'solar') {
        const node = document.createElement('div');
        node.innerHTML = reviewCard(presented());
        if (node.firstChild) d.replaceChildren(...node.firstChild.childNodes);
      }
    },
    true,
  );
  function picker() {
    if (member) return '';
    const { items, current } = library();
    const options = (list) =>
      list
        .map(
          (i) =>
            '<option value="' +
            i +
            '" ' +
            (db.active === i ? 'selected' : '') +
            '>' +
            esc(displayName(db.items[i], i)) +
            '</option>',
        )
        .join('');
    return (
      '<label>' +
      t('Projet actif', 'المشروع النشط') +
      ' · ' +
      items.length +
      '<select id="labPick">' +
      options(items) +
      '</select></label>' +
      (current.length > 1
        ? '<label>' +
          t('Version', 'النسخة') +
          '<select id="labVersion">' +
          options(current) +
          '</select></label>'
        : '')
    );
  }
  function displayName(p, i) {
    // Two devices may independently create studies with the same suggested name.
    const name = M.labelsFor(p, locale()).name;
    return db.items.some((other, j) => j !== i && M.labelsFor(other, locale()).name === name)
      ? name + ' · ' + p.lang.toUpperCase() + ' · ' + db.sync[i].id.slice(-6)
      : name;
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
      memberConflict: t(
        'Une autre version est en ligne. Sauvegardez votre copie JSON avant de recharger la version partagée.',
        'توجد نسخة أحدث. نزّل نسختك بصيغة JSON قبل تحميل النسخة المشتركة.',
      ),
      auth: t(
        'Session expirée ou accès refusé. Reconnectez-vous pour synchroniser.',
        'انتهت الجلسة أو رُفض الوصول. سجّل الدخول مجددًا للمزامنة.',
      ),
      pending: t('Synchronisation en cours…', 'جارٍ مزامنة الدراسات…'),
      ok: t('Études synchronisées avec Supabase', 'تمت مزامنة الدراسات مع Supabase'),
      error: t(
        'Copie locale sauvegardée. Synchronisation en attente.',
        'تم حفظ نسخة محلية. المزامنة معلّقة.',
      ),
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
      (state === 'memberConflict'
        ? btn('backup', 'JSON') + btn('latest', t('Version partagée', 'النسخة المشتركة'))
        : '') +
      '</span>' +
      (state === 'auth' ? btn('reconnect', t('Se reconnecter', 'تسجيل الدخول مجددًا')) : '') +
      (state === 'pending' ? '' : btn('sync', t('Synchroniser', 'مزامنة')));
  }
  function accept(next) {
    const changed =
      db.sync[db.active]?.id !== next.sync[next.active]?.id ||
      JSON.stringify(db.items) !== JSON.stringify(next.items);
    if (dirty && JSON.stringify(study()) !== JSON.stringify(next.items[next.active])) return false;
    if (!persist(next, true)) return false;
    if ((changed || formChanged || tab === 'manage' || tab === 'board' || !study()) && !dirty) render();
    return true;
  }
  function persist(next, background = false) {
    try {
      if (localStorage.getItem(key) !== raw) throw Error('conflict');
      const s = member && !next.sync[0].pending ? null : JSON.stringify(next);
      if (s !== raw) {
        if (s === null) localStorage.removeItem(key);
        else localStorage.setItem(key, s);
      }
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
    if (member && copy) return;
    if (!M.valid(p)) {
      info(t('Vérifiez les champs, le format et les limites.', 'تحقق من الحقول والصيغة والحدود.'), true);
      return;
    }
    if (study()?.simulation && ['plan', 'finance', 'pricing', 'pilot'].includes(tab))
      p = { ...p, simulation: { stage: 0 } };
    const next = { ...db, items: db.items.slice() };
    if (copy) next.active = next.items.length;
    next.items[next.active] = p;
    next.sync = C.change(db, next.active, copy);
    if (persist(next)) {
      tab = dest;
      if (cloud) state = 'pending';
      render();
      cloud?.refresh();
    }
  }
  function login(user) {
    window.ResearchAI?.stop?.();
    rights = {};
    wallets.clear();
    audit = { running: false, rows: [] };
    delete document.documentElement.dataset.studioView;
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
    previewChapters = [];
    setSolar(false);
    references = {};
    forms = [];
    formChanged = false;
    catalog = { assignments: [], trash: [] };
    allowAI = false;
    counts = [];
    if (!user) return;
    member = !user.admin;
    if (member) {
      waiting(t('Vérification du projet…', 'جارٍ التحقق من المشروع…'));
      cloud = memberSession(user.email);
      cloud.refresh();
      return;
    }
    key = 'iscae.atelier.v1.' + (user.email || user.name);
    try {
      raw = localStorage.getItem(key);
      db =
        raw === null
          ? { active: 0, items: Object.keys(M.presets).map((k) => M.create(k, locale())) }
          : JSON.parse(raw);
      if (
        !Array.isArray(db.items) ||
        !db.items.every(M.valid) ||
        !Number.isInteger(db.active) ||
        (db.items.length && !study())
      )
        throw Error('storage');
      C.prepare(db);
      render();
      if (!persist(db)) return;
      if (user.email && window.PaygAuth) {
        cloud = C.connect(user.email, () => db, accept, status, remember);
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
  const docEndpoint = (id) => 'field?documents=1&id=' + encodeURIComponent(id);
  const docCache = new Map();
  async function publication(id) {
    if (!id || !allowed('storm')) return null;
    const user = window.PaygAuth.user()?.email;
    try {
      const response = await C.request('campus', {feature:'storm', action:'published', id}, user);
      return user && user === window.PaygAuth.user()?.email && allowed('storm') ? response.publication : null;
    } catch { return null; }
  }
  async function docOptions(id = presented().logoId, includeResearch = true) {
    if (!id) return {};
    const key = (window.PaygAuth.user()?.email || '') + '|' + id;
    try {
      const data = await C.request(docEndpoint(id));
      docCache.set(key, data.options || {});
    } catch (e) {
      if ([401, 403].includes(e.status)) throw e;
      if (!docCache.has(key) && navigator.onLine) throw e;
    }
    const options = docCache.get(key) || {};
    return includeResearch ? {...options, research:await publication(id)} : options;
  }
  async function mountDocuments(p) {
    const box = $('documentSetup');
    if (!box || !administration()) return;
    try {
      const d = await docOptions(p.logoId, false);
      if (!box.isConnected || !administration()) return;
      const option = (v, str, old) =>
        '<option value="' + v + '" ' + (v === old ? 'selected' : '') + '>' + str + '</option>';
      const foot = (
        k,
        key,
        text,
        max,
      ) => `<label>${text}<select name="${k}Mode">${[option('default', t('Texte d’origine', 'النص الأصلي'), d[k] == null ? 'default' : ''), option('custom', t('Texte personnalisé', 'نص مخصص'), d[k] ? 'custom' : ''), option('none', t('Sans texte', 'دون نص'), d[k] === '' ? 'none' : '')].join('')}</select>
        <input name="${k}" dir="auto" maxlength="${max}" value="${esc(d[k] || '')}"></label>
        <label><input type="checkbox" style="width:auto" name="${key}" ${d[key] === false ? '' : 'checked'}> ${t('Numérotation', 'إظهار الترقيم')} · ${k === 'word' ? 'Word' : 'PowerPoint'}</label>`;
      box.innerHTML = `<details><summary>${t('Mise en page et encadrement • Word et PowerPoint', 'تنسيق التقارير والإشراف • Word وPowerPoint')}</summary>
        <form id="documentForm"><p>${t('Réglages de ce projet. Les titres et les tableaux gardent leur hiérarchie. La pagination peut varier.', 'إعدادات هذا المشروع. تحتفظ العناوين والجداول بتنسيقها، وقد يتغير عدد الصفحات.')}</p>
        <label>${t('Encadrement', 'اسم المشرف على البحث')}<input name="mentor" dir="auto" maxlength="120" value="${esc(d.mentor)}"></label>
        <div class="fields"><label>${t('Taille du texte Word (pt)', 'حجم نص Word بالنقاط')}<input name="size" type="number" step="0.5" min="8" max="24" placeholder="Auto" value="${d.size ?? ''}"></label>
        <label>${t('Interligne', 'تباعد الأسطر')}<input name="line" type="number" step="0.05" min="1" max="3" placeholder="Auto" value="${d.line ?? ''}"></label>
        <label>${t('Alignement', 'المحاذاة')}<select name="align">${[
          ['', 'Auto'],
          ['both', t('Justifié', 'ضبط من الجانبين')],
          ['right', t('À droite', 'يمين')],
          ['left', t('À gauche', 'يسار')],
          ['center', t('Centré', 'وسط')],
        ]
          .map(([v, l]) => option(v, l, d.align))
          .join('')}</select></label></div>
        ${foot('word', 'pages', t('Pied de page Word', 'تذييل Word'), 180)}
        ${foot('ppt', 'slides', t('Pied de page PowerPoint', 'تذييل PowerPoint'), 150)}
        ${save()} <output role="status"></output></form></details>`;
      for (const k of ['word', 'ppt']) {
        const form = box.querySelector('form'),
          mode = form.elements[k + 'Mode'],
          input = form.elements[k];
        const sync = () => {
          input.hidden = mode.value !== 'custom';
          input.required = !input.hidden;
        };
        mode.onchange = sync;
        sync();
      }
    } catch {
      box.textContent = t(
        'Paramètres indisponibles. Actualisez la page.',
        'تعذر جلب الإعدادات. حدّث الصفحة.',
      );
    }
  }
  window.ResearchStudio = {
    docOptions,
    solarAllowed: () => solarAccess,
    solarProject: () => solarProject,
    solarAppendix() {
      if (study()?.kind === 'solar') return report(presented());
    },
  };
  function brief(p, optional = false) {
    return (
      field('title', t('Sujet de recherche', 'موضوع البحث'), p.title, 240) +
      field('audience', t('Population et territoire', 'الفئة والمنطقة'), p.audience, 120, !optional) +
      field('offer', t('Produit ou service étudié', 'المنتج أو الخدمة'), p.offer, 120, !optional) +
      field('problem', t('Problématique', 'الإشكالية'), p.problem, 240, !optional)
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
  function workflowEditor(p) {
    if (p.kind !== 'custom') return '';
    const sim = M.simulator(p);
    const labels = {
      service: t('Service', 'خدمة'),
      production: t('Production', 'إنتاج'),
      delivery: t('Livraison', 'توصيل'),
      subscription: t('Abonnement', 'اشتراك'),
    };
    return (
      '<details class="box"><summary>' +
      t('Adapter le prototype à l’idée', 'تخصيص المحاكي للفكرة') +
      '</summary><form id="workflow"><div class="fields"><label>' +
      t('Activité', 'النشاط') +
      '<select name="model">' +
      Object.entries(labels)
        .map(
          ([k, label]) =>
            '<option value="' + k + '" ' + (sim.model === k ? 'selected' : '') + '>' + label + '</option>',
        )
        .join('') +
      '</select></label>' +
      field('unit', t('Unité suivie', 'وحدة القياس'), sim.inputs[0][1], 800) +
      ['start', 'control', 'finish']
        .map((k, i) =>
          field(
            k,
            [t('Lancement', 'البدء'), t('Contrôle', 'التحقق'), t('Clôture', 'الإتمام')][i],
            sim.steps[i],
            800,
          ),
        )
        .join('') +
      '</div>' +
      save() +
      '</form></details>'
    );
  }
  function film(p) {
    return `<div id="film" class="model-stage"><canvas width="960" height="540" aria-label="${esc(M.labelsFor(p, locale()).name)}"></canvas>
    <div class="model-tools"><div class="eyebrow">${t('Explication 3D', 'شرح ثلاثي الأبعاد')}</div><strong data-chapter-name></strong><p data-caption dir="auto"></p>
    <div class="actions">${[1, 2, 3, 4].map((n) => '<button type="button" data-jump="' + n + '">0' + n + '</button>').join('')}<time dir="ltr"></time></div>
    <input type="range" min="0" max="24" step="0.1" value="0" dir="ltr" aria-label="${t('Lecture', 'زمن العرض')}"><button class="primary" type="button" data-play></button>
    <div class="actions">${p.kind === 'solar' ? btn('modules', t('Simulateur solaire', 'محاكي الطاقة الشمسية'), 'solar-panel') : btn('tab:simulator', t('Modifier le scénario', 'تغيير السيناريو'), 'sliders')}</div></div></div>`;
  }
  function sceneBox(sim) {
    const challenge =
      sim.model === 'takaful'
        ? t('Inverser l’indice (0 / 100)', 'تبديل المؤشر بين 0 و100')
        : sim.model === 'mobile'
          ? t('Couper / rétablir le réseau', 'فصل الشبكة أو إعادتها')
          : t('Tester une capacité limitée / complète', 'اختبار طاقة محدودة أو كاملة');
    return `<section id="modelStage" class="model-stage"><canvas width="960" height="540" role="img" aria-label="${esc(sim.heading)}"></canvas><div class="model-tools"><strong>${t('Simulation 3D', 'محاكاة ثلاثية الأبعاد')} · ${esc(sim.heading)}</strong><output aria-live="polite"></output><strong data-live></strong><label>${t('Angle de vue', 'زاوية العرض')}<input type="range" dir="ltr" min="-35" max="35" value="24"></label><button type="button" data-challenge>${challenge}</button><button class="primary" type="button" data-step></button></div></section>`;
  }
  // Simulated payments never enter the shared study or a saved session.
  const wallets = new Map();
  function projectWallet(p, sim) {
    const root = $('projectWallet');
    if (!root) return;
    const id = db.sync[db.active].id;
    if (!wallets.has(id)) wallets.set(id, {});
    const plan = window.MachrouiPayment.projectPlan(p, sim, ar());
    window.MachrouiPayment.mountProject(root, wallets.get(id), plan, ar());
  }
  function simulatorView(p) {
    const sim = M.simulator(p, locale());
    const variant = {
      takaful: 'shield-halved',
      mobile: 'qrcode',
      service: 'handshake',
      subscription: 'repeat',
      production: 'industry',
      delivery: 'truck-fast',
    }[sim.model];
    const panel =
      '<div class="sim-panel' +
      (sim.blocked && sim.stage >= 2 ? ' blocked' : '') +
      '"><div>' +
      icon(variant) +
      '<strong>' +
      esc(sim.heading) +
      '</strong><b dir="ltr">' +
      sim.stage +
      ' / ' +
      sim.steps.length +
      '</b></div><progress max="' +
      sim.steps.length +
      '" value="' +
      sim.stage +
      '"></progress><span dir="auto">' +
      esc(sim.stage ? sim.ledger[sim.stage - 1] : p.offer) +
      '</span></div>';
    const steps = sim.steps
      .map(
        (label, i) =>
          '<li class="' +
          (i < sim.stage ? 'done' : '') +
          '"><b>' +
          esc(label) +
          '</b><span>' +
          esc(
            i < sim.stage
              ? sim.ledger[i]
              : i >= sim.maxStage && sim.stage >= 2
                ? t('Bloqué', 'موقوف')
                : t('En attente', 'في الانتظار'),
          ) +
          '</span></li>',
      )
      .join('');
    return (
      sceneBox(sim) +
      '<div class="lab-grid"><form id="simulation" class="box"><div class="eyebrow">' +
      t('Prototype • simulation uniquement', 'نموذج تجريبي • محاكاة فقط') +
      '</div>' +
      panel +
      '<div class="fields">' +
      sim.inputs
        .map(([k, l, , max]) =>
          num(k, l, sim.values[k], [0, max], ['quantity', 'capacity', 'connected'].includes(k) ? 1 : 'any'),
        )
        .join('') +
      '</div><ol class="operations">' +
      steps +
      '</ol><p role="status">' +
      (sim.stage >= 2 ? esc(sim.outcome) : '') +
      '</p><div class="actions">' +
      '<button class="primary" type="submit"' +
      (sim.stage < sim.maxStage ? '' : ' hidden') +
      '>' +
      esc(sim.steps[sim.stage] || sim.steps[0]) +
      '</button>' +
      btn('resetSim', t('Recommencer', 'بدء محاكاة جديدة'), 'rotate-left') +
      '</div></form><div><div id="projectWallet" class="box"></div><div class="box"><h3>' +
      t('Évaluation et tarification', 'التقييم والتسعير') +
      '</h3>' +
      sim.summary.map((line) => '<h4>' + esc(line) + '</h4>').join('') +
      '<p>' +
      esc(sim.method) +
      '</p><p class="help">' +
      t(
        'Exercice indépendant des prévisions. Aucun transfert réel. Modifier un paramètre relance le parcours.',
        'تمرين مستقل عن التوقعات ولا ينفذ أي تحويل حقيقي. تغيير قيمة يعيد تشغيل التجربة.',
      ) +
      '</p>' +
      btn('tab:plan', t('Hypothèses financières', 'الفرضيات المالية'), 'calculator') +
      '</div></div></div>' +
      workflowEditor(p)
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
    return `<section class="box analysis pilot-desk">
   <p class="pilot-notice">${icon('flask')} ${t('Simulation pédagogique. Les hypothèses sont modifiables et doivent être validées sur le terrain.', 'محاكاة أكاديمية. الفرضيات قابلة للتعديل وتحتاج إلى التحقق الميداني.')}</p>
   <form id="pilot"><div><div class="fields">${test.inputs.map(([k, label, , max]) => num(k, label, test.values[k], [0, max], ['payments', 'reach', 'capacity'].includes(k) ? 1 : 'any')).join('')}</div>
   <p class="help">${esc(test.method)}</p>
   <div class="actions">${save()}${btn('tab:pricing', t('Tarification', 'التسعير'), 'file-invoice-dollar')}${btn('tab:simulator', t('Tester le prototype', 'تجربة المحاكي'), 'play')}</div></div>
   <aside><h4>${t('Résultats de la simulation', 'نتائج المحاكاة')}</h4><div id="pilotMetrics" aria-live="polite">${pilotMetrics(test)}</div></aside>
   </form><p>${esc(test.market)}</p></section>
   <div class="lab-grid analysis"><div class="box"><h3>${t('Flux annuels • scénario central', 'التدفقات السنوية • السيناريو الأساسي')}</h3>${chart(central.years.map((v, i) => [t('Année ', 'السنة ') + (i + 1), v]))}<h4>${t('VAN par scénario', 'صافي القيمة حسب السيناريو')}</h4>${chart(cases.map((v, i) => [[t('Prudent', 'متحفظ'), t('Central', 'أساسي'), t('Favorable', 'متفائل')][i], v.npv]))}<p class="help">${t('Seuil d’exploitation annuel', 'عتبة التشغيل السنوية')} · ${central.breakEven ?? t('Inaccessible', 'غير ممكن')}</p></div>
   <div class="box"><h3>${t('Plan du pilote', 'خطة التجربة الميدانية')}</h3><ol class="milestones">${test.steps.map((x) => '<li>' + esc(x) + '</li>').join('')}</ol><h4>${t('Risques à contrôler', 'المخاطر التي تستدعي المراجعة')}</h4><p dir="auto">${esc(p.risk)}</p><div class="actions">${btn('tab:hypotheses', t('Hypothèses', 'الفرضيات'), 'list-check')}${btn('tab:output', t('Rapport', 'التقرير'), 'file-lines')}</div></div></div>`;
  }
  function home(p) {
    const solar = p.kind === 'solar';
    return `<div class="actions">${btn('tab:film', t('Découvrir le projet en 3D', 'شاهد شرح المشروع ثلاثي الأبعاد'), 'circle-play', 'primary')}${btn('tab:sample', t('Enquête de terrain', 'الاستبيان الميداني'), 'clipboard-list')}</div>${solar ? '' : dashboard(p)}<div class="box auto-study"><div><h3>${t('Assistant de recherche', 'مساعد البحث')}</h3><p class="help">${consentText()}</p></div>${btn('enrich', member ? t('Préparer un aperçu IA', 'إعداد معاينة ذكية') : t('Étudier ce projet dans une copie', 'إعداد دراسة لهذا المشروع في نسخة'), 'wand-magic-sparkles', 'primary')}</div><div class="lab-grid"><div class="box"><h3>${t('Cadre de recherche', 'إطار البحث')}</h3><h4>${t('Question de départ', 'الإشكالية')}</h4><p dir="auto">${esc(p.problem)}</p><h4>${t('Objectif', 'الهدف')}</h4><p dir="auto">${esc(p.objective)}</p>
 <div class="actions">${btn('tab:edit', t('Modifier l’étude', 'تعديل الدراسة'), 'pen')}${solar ? btn('modules', t('Simulateur solaire', 'محاكي الطاقة الشمسية'), 'solar-panel', 'primary') : btn('tab:simulator', t('Essayer le prototype', 'تجربة المحاكي'), 'play', 'primary') + btn('tab:finance', t('Simuler les coûts', 'محاكاة التكاليف'), 'calculator')}</div></div>
 <div class="box"><h3>${t('Enquête du projet', 'استبيان المشروع')}</h3><strong class="big">${counts.find((x) => x.pid === p.logoId)?.total || 0} / ${p.sample}</strong><p>${administration() ? t('Réponses de terrain • toutes versions', 'ردود ميدانية • جميع النسخ') : t('Réponses recueillies', 'الردود المستلمة')}</p>${p.answers.length ? `<p>${t('Saisies complémentaires', 'الإدخالات الإضافية')} · ${p.answers.length}</p>` : ''}${p.marketSets?.length ? `<p>${t('Hypothèses', 'الفرضيات')} · <bdi>${esc(p.marketSets[0].name)}</bdi></p>` : ''}<div class="actions">${btn('tab:sample', t('Échantillon', 'العينة والنشر'), 'share-nodes')}${btn('tab:collect', t('Saisir une réponse', 'إدخال إجابة'), 'plus')}${btn('tab:results', t('Résultats', 'النتائج'), 'chart-simple')}</div></div></div>
 <h3 class="library-title">${t('Bibliothèque de projets', 'مكتبة المشاريع')}</h3><div class="projects">${(member
   ? []
   : library().items
 )
   .map((i) => {
     const v = db.items[i];
     return `<button type="button" data-do="pick:${i}" aria-pressed="${i === db.active}">${emblem({ ...v, logoId: db.sync[i].id }, 40)}<span dir="auto">${esc(displayName(v, i))}</span>${i === db.active ? icon('circle-check') : ''}</button>`;
   })
   .join('')}</div>`;
  }
  const consentText = () =>
    t(
      'Le titre ou des mots-clés servent à interroger Crossref et les indicateurs de la Banque mondiale. En complément, des mots-clés thématiques en anglais permettent une recherche sur Crossref, DataCite, OpenAlex et Europe PMC. Seuls le sujet, les trois précisions et les références sont transmis au modèle. Évitez toute donnée personnelle. Les chiffres proposés sont des hypothèses à valider.',
      'يُستخدم العنوان أو كلمات مفتاحية للبحث في Crossref ومؤشرات البنك الدولي. عند الحاجة، يجري بحث إضافي بكلمات موضوعية بالإنجليزية في Crossref وDataCite وOpenAlex وEurope PMC. يتلقى النموذج الموضوع والتفاصيل الثلاثة والمراجع فقط. تجنب أي معلومات شخصية. الأرقام المقترحة فرضيات تحتاج للتحقق.',
    );
  function assistant() {
    return `<form id="make" class="box"><h3>${t('Préparer une nouvelle étude', 'إعداد دراسة جديدة')}</h3><p>${t('Un titre suffit. Le public, le service et la problématique sont facultatifs. Le dossier généré sera enregistré séparément.', 'يكفي عنوان الفكرة. الفئة والخدمة والإشكالية اختيارية. تحفظ المسودة في نسخة مستقلة قابلة للتعديل.')}</p>
 <div class="fields">${brief({}, true)}</div>
 <div class="actions">${study() ? btn('prefill', t('Reprendre le sujet actif', 'استخدام الموضوع الحالي'), 'copy') : ''}<button type="submit" class="primary">${icon('wand-magic-sparkles')}${t('Rechercher et préparer le dossier complet', 'بحث وإعداد الدراسة كاملة')}</button><button type="submit" value="template">${t('Créer sans IA', 'إنشاء دون ذكاء اصطناعي')}</button></div>
 <p class="help">${consentText()}</p>
 <details class="help"><summary>${t('Modèle local facultatif', 'نموذج محلي اختياري')}</summary><p>${t('WebGPU requis. Premier téléchargement d’environ 1 Go.', 'يتطلب WebGPU وتنزيل نحو 1 غيغابايت أول مرة.')}</p><button type="submit" value="local">${t('Générer sur cet appareil', 'التوليد على الجهاز')}</button></details></form>`;
  }
  function edit(p) {
    const names = {
      objective: t('Objectifs', 'الأهداف'),
      method: t('Méthode et échantillonnage', 'المنهجية والعينة'),
      technical: t('Faisabilité technique et opérations', 'الجدوى التقنية والتشغيلية'),
      risk: t('Risques et mesures', 'المخاطر والتدابير'),
      sources: t('Sources et références à contrôler', 'المصادر والمراجع المطلوب تدقيقها'),
      notes: t('Interprétation et recommandations', 'التفسير والتوصيات'),
    };
    return `<form id="edit" class="box"><h3>${t('Dossier de recherche', 'ملف البحث')}</h3><p>${t('Pour changer de sujet, créez une autre étude afin de préserver les réponses.', 'لتغيير الموضوع أنشئ دراسة أخرى للحفاظ على الإجابات.')}</p><div class="fields">${brief(p)}${p.research ? field('market', t('Marché et concurrence', 'السوق والمنافسة'), p.research.market, 800) + field('impact', t('Impact et mesure', 'الأثر وقياسه'), p.research.impact, 800) + field('rationale', t('Justification des hypothèses', 'مبررات الفرضيات'), p.research.rationale, 800) : ''}${Object.entries(
      names,
    )
      .map(([k, l]) => field(k, l, p[k], 3000, !['sources', 'notes'].includes(k)))
      .join(
        '',
      )}${num('sample', t('Objectif de réponses', 'العدد المستهدف'), p.sample, M.limits.sample, 1)}${field('name', t('Nom court', 'الاسم المختصر'), p.name, 240)}</div>
    <div class="actions">${save()}${btn('sources', t('Rechercher des sources', 'البحث عن مصادر'), 'magnifying-glass')}</div>
    <p class="help">${t('La recherche envoie le sujet aux catalogues scientifiques. Les lectures proposées ci-dessous figurent également dans la bibliographie.', 'يرسل البحث موضوع الدراسة إلى الفهارس العلمية. تظهر القراءات المقترحة أدناه في قائمة المراجع أيضًا.')}</p>
    ${O.reading(p)
      .map((line) => {
        const url = line.split(' · ').pop();
        return (
          '<p><a style="overflow-wrap:anywhere" href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer">' +
          esc(line) +
          '</a></p>'
        );
      })
      .join('')}</form>`;
  }
  const types = () => ({
    binary: t('Oui / Non', 'نعم / لا'),
    number: t('Nombre positif ou nul', 'عدد غير سالب'),
    text: t('Texte', 'نص'),
  });
  // Named sets are part of the shared project and use its existing revision checks.
  function setTools(p, financial = false) {
    const sets = (financial ? p.financialSets : p.marketSets) || [];
    const action = financial ? 'useFinance' : 'useMarket';
    const selected = sets[0];
    const active = selected && (!financial || (Object.keys(p.params).every(k => p.params[k] === selected.params[k]) &&
      Object.entries(M.plan(p)).every(([k,v]) => selected.plan[k] === v)));
    return `<section class="shared-sets"><h4>${t('Jeux partagés avec l’équipe', 'المجموعات المشتركة مع الفريق')}</h4>
      ${sets.length ? `<div class="sets-list">${sets.map((s,i) => `<div><bdi>${esc(s.name)}</bdi>${!i && active ? `<span>${icon('check')} ${t('En cours', 'قيد الاستخدام')}</span>` : btn(action+':'+i, t('Appliquer','تطبيق'), 'rotate')}</div>`).join('')}</div>` : ''}
      <label>${t('Nom du jeu d’hypothèses', 'اسم مجموعة الفرضيات')}
      <input name="setName" dir="auto" maxlength="100" value="${esc(active ? selected.name : '')}" placeholder="${t('Test de lancement', 'تجربة الإطلاق')}" ${financial ? '' : 'required'}></label>
      <small>${t('Choisissez un autre nom pour conserver les deux jeux. Les membres de ce projet pourront les consulter et les modifier.', 'اكتب اسمًا آخر للاحتفاظ بالمجموعتين. يمكن لأعضاء هذا المشروع الاطلاع على المجموعات وتعديلها.')}</small>
      ${financial ? `<div class="actions"><button type="submit" value="share">${icon('layer-group')} ${t('Enregistrer ce jeu', 'حفظ المجموعة')}</button></div>` : ''}
    </section>`;
  }
  function hypotheses(p) {
    const fields = p.questions.map((q,i) => q.type !== 'binary' ? '' :
      `<div class="indicator-row"><span dir="ltr">H${i+1}</span>
      <label>${t('Nom de l’hypothèse', 'اسم الفرضية')}<input dir="auto" required maxlength="200" name="indicator${i}" value="${esc(q.label)}"></label>
      ${num('minimum'+i, t('Seuil (%)','العتبة (%)'), q.threshold,[0,100])}</div>`).join('');
    return `<form class="box" id="hypotheses">
      <h3>${t('Hypothèses de marché', 'فرضيات السوق')}</h3>
      ${setTools(p)}
      ${fields ? `<p>${t('Le seuil est la part minimale de « Oui » attendue pour chaque indicateur de la saisie manuelle. Les seuils et les noms sont repris dans l’analyse et le rapport.', 'العتبة هي أدنى نسبة متوقعة للإجابات بنعم لكل مؤشر في الإدخال اليدوي. تظهر الأسماء والعتبات في التحليل والتقرير.')}</p>${fields}` : ''}
      ${field('setNote',t('Justification des hypothèses','مبررات الفرضيات'), p.marketSets?.[0]?.note || '',600,!fields)}
      <div class="actions">${save()}${btn('tab:'+(p.kind === 'solar' ? 'finance' : 'plan'),t('Hypothèses financières', 'الفرضيات المالية'),'calculator')}</div>
      </form>`;
  }
  function saveSet(p, data, financial) {
    const key = financial ? 'financialSets' : 'marketSets';
    const sets = p[key] || [];
    const name = data.setName;
    if (!name) return info(t('Donnez un nom au jeu.', 'أدخل اسم المجموعة.'), true);
    const index = sets.findIndex(x => x.name.toLowerCase() === name.toLowerCase());
    if (index >= 0 && !confirm(t('Mettre à jour le jeu partagé « '+name+' » ?', 'تحديث المجموعة المشتركة «'+name+'»؟'))) return;
    const next = financial ? { name, plan: M.plan(p), params: { ...p.params } } : {
      name, note: data.setNote,
      indicators: p.questions.flatMap((q,i) => q.type === 'binary'
          ? [{index:i,question:q.q,label:data['indicator'+i],threshold:Number(data['minimum'+i])}]
          : []),
    };
    commit({ ...p, [key]: [next,...sets.filter((_, i) => i !== index)] });
  }
  function applySet(p, index, financial) {
    const key = financial ? 'financialSets' : 'marketSets';
    const sets = p[key], selected = sets?.[index];
    if (!selected || !canLeave() || !confirm(t(
      'Appliquer « '+selected.name+' » à ce projet pour toute l’équipe ?',
      'تطبيق «'+selected.name+'» على المشروع لجميع أعضاء الفريق؟',
    ))) return;
    commit({
      ...p, [key]: [selected, ...sets.filter((_,i) => i !== index)],
      ...(financial ? {plan: {...selected.plan}, params: {...selected.params}} : {}),
    });
  }
  function manualDesign(p) {
    const locked = !!activeForm() || p.answers.length > 0;
    return `<details id="manualDesign" class="box"><summary>${t('Configurer la grille de saisie manuelle', 'إعداد خانات الإدخال اليدوي')}</summary><form id="questions"><p>${locked ? t('La grille est conservée pour préserver les réponses reçues.', 'تبقى الخانات ثابتة لحماية الردود المحفوظة.') : t('Ces champs servent uniquement aux saisies complémentaires.', 'هذه الخانات خاصة بالإدخالات الإضافية.')}</p>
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
 <div class="actions">${locked ? '' : (p.questions.length < 60 ? btn('add', t('Ajouter une question', 'إضافة سؤال'), 'plus') : '') + save()}${btn('copy', t('Nouvelle grille vierge', 'نموذج إدخال فارغ'), 'copy')}</div></form></details>`;
  }
  function readQuestions() {
    const form = $('questions');
    return [...form.querySelectorAll('fieldset')].map((el, i) => {
      const val = (k) => form.elements[k + i].value.trim();
      return { q: val('q'), label: val('label'), threshold: Number(val('threshold')), type: val('type') };
    });
  }
  function collect(p) {
    return `<form class="box" id="collect"><h3>${t('Saisie manuelle', 'إدخال يدوي')}</h3><p>${t('Participation volontaire. Ne saisissez aucun identifiant. Laissez vide en cas de non-réponse.', 'المشاركة طوعية. لا تدخل معلومات تعريفية. اترك الحقل فارغًا عند عدم الإجابة.')}</p>
 ${p.questions.map(({ type, q }, i) => `<label class="answer">Q${i + 1} · ${esc(q)}${type === 'binary' ? `<select name="a${i}"><option value="">—</option><option value="1">${t('Oui', 'نعم')}</option><option value="0">${t('Non', 'لا')}</option></select>` : type === 'number' ? `<input type="number" min="0" max="1000000000000" step="any" name="a${i}">` : `<textarea dir="auto" maxlength="400" name="a${i}"></textarea>`}</label>`).join('')}
 <label class="consent"><input type="checkbox" required> ${t('La personne a donné son consentement.', 'وافق المشارك على جمع الإجابة.')}</label><div class="actions">${save()}${btn('tab:results', t('Résultats', 'النتائج'), 'chart-simple')}</div></form>${manualTools(p)}${manualDesign(study())}`;
  }
  function hypothesisPlot(p,s,i) {
    if (!s.n) return '';
    const charts=window.MrPlots;
    if (p.questions[i].type==='binary')
      return charts.split([[t('Oui','نعم'),s.yes],[t('Non','لا'),s.n-s.yes]],s.n,t);
    if (p.questions[i].type==='number')
      return charts.histogram(p.answers.map(row=>row[i]).filter(x=>x!=null),t,locale());
    return charts.participation(s.n,p.answers.length,t);
  }
  function results(p) {
    if (!p.answers.length) return fieldBox;
    return (
      fieldBox +
      `<div class="box"><h3>${t('Analyse des saisies complémentaires', 'تحليل الإدخالات الإضافية')} · ${p.answers.length}</h3>${M.stats(
        p,
      )
        .map(
          (s, i) =>
            `<div class="answer"><b>Q${i + 1} · ${esc(p.questions[i].q)}</b>${p.questions[i].type === 'binary' ? '<p>' + esc(p.questions[i].label) + ' · ' + p.questions[i].threshold + '%</p>' : ''}<p>${esc(O.result(p, s, p.questions[i]))}</p>${hypothesisPlot(p,s,i)}${p.questions[i].type === 'text' ? p.answers.map((r) => (r[i] ? '<p>' + esc(r[i]) + '</p>' : '')).join('') : ''}</div>`,
        )
        .join('')}${btn('tab:collect', t('Nouvelle réponse', 'إجابة جديدة'), 'plus')}</div>`
    );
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
              .map((v, i) =>
                i ? '<td dir="ltr">' + esc(v) + '</td>' : '<th scope="row">' + esc(v) + '</th>',
              )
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
      '</div>' +
      O.costWarnings(p, locale())
        .map((x) => '<p class="warn" role="status">' + esc(x) + '</p>')
        .join('')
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
      '</p>' + setTools(p, true) + '<div id="planPreview">' +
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
              .map((k) =>
                num(k, labels[k], b[k], M.planLimits[k], ['market', 'term'].includes(k) ? 1 : 'any'),
              )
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
      labels = O.labels(locale(), p.kind, p),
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
    const l = O.labels(locale(), p.kind, p);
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
  const presentationButton = () =>
    canPresent()
      ? btn('download:slides', t('Télécharger PowerPoint', 'تنزيل PowerPoint'), 'file-powerpoint', 'ppt-download')
      : '';
  function chapterHTML(items) {
    return items
      .map(
        (s) =>
          '<h3>' +
          esc(s.heading) +
          '</h3>' +
          s.lines.map((l) => '<p>' + esc(l) + '</p>').join('') +
          tableHTML(s.table),
      )
      .join('');
  }
  let previewChapters = [];
  function output(p) {
    const parts = report(p);
    previewChapters =
      p.kind === 'solar'
        ? parts.map((item) => ({ heading: item.heading, items: [item] }))
        : O.dossier(p, parts).chapters;
    return `<div class="box" id="reportDownloads"><h3>${t('Rapport et soutenance', 'التقرير والمناقشة')}</h3><p>${t('Dossier de recherche dans la langue du contenu. Vérifiez les références et les hypothèses avant diffusion.', 'يصدر الملف بلغة المحتوى. تحقق من المراجع والفرضيات قبل النشر.')}</p>
 <div class="actions">${btn('download:word', 'Word', 'file-word', 'primary')}${presentationButton()}${canPresent() && p.kind !== 'solar' ? btn('download:defense', t('PowerPoint · Soutenance', 'PowerPoint · المناقشة'), 'person-chalkboard') : ''}${btn('logo', t('Logo SVG', 'الشعار SVG'), 'download')}${btn('print', t('Imprimer / PDF', 'طباعة / PDF'), 'print')}</div>
 ${p.kind === 'solar' ? `<h4>${t('Étude solaire complète avec modules historiques', 'الدراسة الشمسية الكاملة مع الوحدات الأصلية')}</h4><div class="actions">${btn('full:docx', 'Word · PAYG', 'file-word')}${canPresent() ? btn('full:pptx', 'PowerPoint · PAYG', 'file-powerpoint') : ''}</div>` : ''}
 <div class="actions">${btn('backup', t('Copie avec réponses (.json)', 'نسخة بالإجابات (.json)'), 'download')}${btn('import', t('Importer une copie', 'استيراد نسخة'), 'upload')}<input type="file" id="restore" accept=".json" hidden></div></div>
 ${administration() ? '<div class="box" id="documentSetup"></div>' : ''}
 <article class="box" dir="${p.lang === 'ar' ? 'rtl' : 'ltr'}">${emblem(p)}<h2>${esc(p.title)}</h2>${previewChapters.map((c, i) => '<details data-chapter="' + i + '" ' + (i ? '' : 'open') + '><summary>' + esc(c.heading) + '</summary><div>' + (i ? '' : chapterHTML(c.items)) + '</div></details>').join('')}</article>`;
  }

  function moduleNavigation(p, names) {
    const kind = p.kind,
      sim = M.simulator(p, locale());
    const first = p.cover
      ? t('Risque indiciel', 'الخطر المؤشري')
      : kind === 'takaful'
        ? t('Risque de sécheresse', 'مخاطر الجفاف')
        : kind === 'mobile'
          ? t('Potentiel marchand', 'إمكانات التاجر')
          : t('Demande et capacité', 'الطلب والطاقة');
    const second =
      kind === 'takaful'
        ? t('Cotisations et indemnités', 'الاشتراكات والتعويضات')
        : kind === 'mobile'
          ? t('Tarification et commissions', 'التسعير والعمولات')
          : t('Tarification et marge', 'التسعير والهامش');
    const third = p.idea
      ? t('Simulation • ', 'محاكاة • ') + M.labelsFor(p, locale()).name
      : {
          takaful: t('Simulation du règlement', 'محاكاة التعويض'),
          mobile: t('Simulation de paiement QR', 'محاكاة الدفع عبر QR'),
          production: t('Simulation de production', 'محاكاة الإنتاج'),
          delivery: t('Simulation de livraison', 'محاكاة التوصيل'),
          subscription: t('Simulation d’abonnement', 'محاكاة الاشتراك'),
          service: t('Simulation de service', 'محاكاة الخدمة'),
        }[sim.model] || names.simulator;
    const groups = [
      [1, first, 'calculator', ['home']],
      [2, second, 'file-invoice-dollar', ['pricing']],
      [3, third, 'microchip', ['simulator']],
      [
        4,
        t('Modèle financier dynamique (VAN/TRI)', 'النموذج المالي الديناميكي (VAN/TRI)'),
        'chart-line',
        ['finance', 'timeline'],
      ],
      [
        5,
        t('Étude de marché (Enquête)', 'دراسة السوق والاستبيان'),
        'square-poll-vertical',
        ['edit', 'hypotheses', 'sample', 'collect', 'results'],
      ],
      [6, t('Équipe du projet', 'فريق المشروع'), 'users', ['team']],
      [7, t('Méthodes et sensibilité', 'المنهجية والحساسية'), 'diagram-project', ['strategy', 'sensitivity']],
      [0, t('Hypothèses et export', 'الفرضيات والتصدير'), 'table-list', ['plan', 'output']],
      ...(administration() ? [[0, t('Statistiques (MDA)', 'الإحصائيات (MDA)'), 'chart-pie', ['stats']]] : []),
    ];
    const group = groups.find((g) => g[3].includes(tab));
    const modules = groups
      .map(
        ([num, label, i, tabs]) =>
          '<button type="button" data-do="tab:' +
          tabs[0] +
          '" ' +
          (tabs.includes(tab) ? 'aria-current="page" class="selected"' : '') +
          '>' +
          icon(i) +
          '<span>' +
          (num ? num + '. ' : '') +
          esc(label) +
          '</span></button>',
      )
      .join('');
    const links =
      group && group[3].length > 1
        ? '<div class="module-tools">' +
          group[3].map((k) => btn('tab:' + k, names[k], '', tab === k ? 'selected' : '')).join('') +
          '</div>'
        : '';
    const head =
      group && group[0]
        ? '<div class="module-heading"><span>' +
          t('Module', 'الوحدة') +
          ' ' +
          group[0] +
          '</span><h3>' +
          esc(tab === 'home' ? M.pilot(p, locale()).heading : tab === 'simulator' ? sim.heading : group[1]) +
          '</h3></div>'
        : '';
    return (
      '<nav class="module-nav" aria-label="' +
      t('Modules du projet', 'وحدات المشروع') +
      '">' +
      modules +
      btn('tab:film', names.film, 'circle-play', tab === 'film' ? 'selected' : '') +
      '</nav>' +
      head +
      links
    );
  }
  function priceMetrics(p) {
    const r = M.projection(p),
      a = p.params,
      b = M.plan(p);
    const money = (v) => O.fmt(v) + ' MRU';
    const rows = [
      [t('Recette après pertes', 'الإيراد بعد الفاقد'), money(a.price * (1 - b.loss / 100))],
      [t('Coût et distribution', 'التكلفة والتوزيع'), money(a.cost + b.distribution)],
      ...(p.kind === 'takaful'
        ? [[t('Indemnité moyenne attendue', 'متوسط التعويض المتوقع'), money((a.frequency * a.payout) / 100)]]
        : []),
      [t('Marge unitaire', 'هامش الوحدة'), money(r.margin)],
      [
        t('Tarif minimal pour couvrir les charges', 'الحد الأدنى لتغطية التكاليف'),
        r.floor == null ? '—' : money(r.floor),
      ],
      [
        t('Volume au seuil', 'الكمية عند التعادل'),
        r.breakEven == null ? t('Non atteint', 'غير متحقق') : O.fmt(r.breakEven),
      ],
    ];
    return (
      pilotMetrics({ metrics: rows }) +
      '<p class="help">' +
      t(
        'Année 1 • avant amortissement, impôt et financement.',
        'السنة الأولى قبل الاهتلاك والضريبة والتمويل.',
      ) +
      '</p>'
    );
  }
  function pricing(p) {
    const keys = [
      'units',
      'price',
      'cost',
      'fixed',
      ...(p.kind === 'takaful' ? ['frequency', 'payout'] : []),
    ];
    const labels = O.labels(locale(), p.kind, p);
    return (
      '<form id="pricing" class="box"><h3>' +
      t('Économie unitaire • MRU', 'اقتصاديات الوحدة • أوقية') +
      '</h3><p>' +
      esc(p.offer) +
      '</p><div class="fields">' +
      keys.map((k) => num(k, labels[k], p.params[k], M.limits[k], k === 'units' ? 1 : 'any')).join('') +
      '</div><div id="priceMetrics" aria-live="polite">' +
      priceMetrics(p) +
      '</div><div class="actions">' +
      save() +
      btn('tab:plan', t('Pertes et distribution', 'الفاقد والتوزيع'), 'sliders') +
      btn('tab:finance', t('Scénarios financiers', 'السيناريوهات المالية'), 'chart-line') +
      '</div></form>'
    );
  }
  const withPrices = (p, form) => ({
    ...p,
    params: { ...p.params, ...Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)])) },
  });
  host.addEventListener(
    'toggle',
    (e) => {
      if (tab !== 'output' || !host.contains(e.target) || !e.target.matches('details[data-chapter][open]'))
        return;
      const node = e.target.lastElementChild;
      if (!node.hasChildNodes())
        node.innerHTML = chapterHTML(previewChapters[+e.target.dataset.chapter].items);
    },
    true,
  );
  const defenseUI = window.MachrouiDefense;
  let rights = {}, campusReady, requestStorm = false;
  const canTrain = () => administration() || Object.keys(rights).some(k=>!['jury','defense'].includes(k)&&rights[k]===true);
  function loadCampus() {
    if (window.MachrouiCampus) return Promise.resolve();
    return campusReady ||= new Promise((ok,no)=>{
      const tag=document.createElement('script');tag.src=window.mrCampus||'/compiled/campus.js';
      tag.onload=ok;tag.onerror=()=>{campusReady=null;no(Error('campus'))};document.head.appendChild(tag);
    });
  }
  const financialInput = '#pricing .fields input[type=number],#finance .fields input[type=number],#plan .fields input[type=number]';
  function solarBadges() {
    if (solarAccess && study()?.kind === 'solar')
      document.querySelectorAll('#finInputsRoot input[data-sc], #finInputsRoot input[data-g]')
        .forEach(input => defenseUI.markInput(input, study()));
  }
  if ($('finInputsRoot')) {
    new MutationObserver(solarBadges).observe($('finInputsRoot'), {childList:true});
    $('finInputsRoot').addEventListener('input', e => {
      if (e.target.matches('[data-sc],[data-g]')) defenseUI.markInput(e.target, study());
    });
  }
  const allowed = (feature) => administration() || (member && rights[feature] === true);
  function studyTools() {
    const names = defenseUI.toolNames();
    const action = (key, title, glyph) => btn('tab:' + key, title, glyph, tab === key ? 'selected' : '');
    return (administration() && window.MachrouiReview ? '<button id="aiReviews" aria-live="polite" type="button" data-do="reviewAI">'+esc(window.MachrouiReview.title())+'</button>' : '') + (allowed('storm') ? btn('research', t('Recherche approfondie','البحث المعمّق'),'book-open') : '') + (canTrain()?action('campus',t('Préparation & analyses','التحضير والتحليل'),'graduation-cap'):'') + action('crisis', t('Scénarios de crise', 'محاكاة الأزمات'), 'chart-line') +
      action('proofs', t('Fiabilité des données', 'مصداقية البيانات'), 'list-check') +
      (allowed('jury') ? action('jury', names.jury, 'graduation-cap') : '') +
      (allowed('defense') ? action('defense', names.defense, 'display') : '') +
      (administration() ? action('board', t('Tableau de bord', 'لوحة القيادة'), 'chart-pie') : '');
  }
  function updatePermissions(next = {}) {
    if (JSON.stringify(rights)===JSON.stringify(next)) return;
    rights = next;
    if (tab==='campus' && db && study() && !$('defenseLab')?.refreshCampusMenu?.()) {
      dirty=false;
      if(!canTrain())tab='home';
      render();
    }
    if (['jury','defense'].includes(tab) && !allowed(tab)) {
      dirty = false;
      tab = 'home';
      if (db && study()) render();
    }
    if ($('studyTools')) $('studyTools').innerHTML = studyTools();
  }
  function mountStudyTools(p) {
    const root = $('defenseLab'), settings = $('defenseSettings');
    if (!root && !settings) return;
    const person = window.PaygAuth.user();
    const request = (url, body, signal) => C.request(url, body, person.email, true, signal);
    if (settings && administration()) {
      defenseUI.controls(settings, { request, roster: catalog.assignments });
    }
    if (!root || !p) return;
    const close = () => {
      if (root.isConnected) {
        dirty = false;
        tab = 'home';
        render();
      }
    };
    const ctx = {
      p, request, emblem, sceneBox, film, close,
      publication: () => publication(p.logoId),
      lock: value => { if (root.isConnected) dirty = value; },
      revoked: feature => {
        if (!root.isConnected) return;
        if (member) updatePermissions({ ...rights, [feature]: false });
        else close();
        info(t('Accès indisponible.', 'الوصول غير متاح.'), true);
      },
      solar: window.StudyUI.getState(),
      count: counts.find(x=>x.pid===p.logoId)?.total ?? null,
      saveProof: updates => {
        const original = study();
        commit({...original, proofs: {...original.proofs, ...updates}});
      },
    };
    if (tab === 'board' && administration()) {
      ctx.counts = counts;
      ctx.roster = catalog.assignments;
      ctx.items = db.items.map((value,i) => ({i, p:value, id:db.sync[i].id, name:displayName(value,i)}));
    }
    if (tab==='campus') {
      root.textContent=t('Chargement…','جارٍ التحميل…');
      const rawStudy=study();
      ctx.startResearch = requestStorm;
      requestStorm = false;
      ctx.solar=JSON.parse(JSON.stringify(ctx.solar));
      loadCampus().then(()=>{
        if(!root.isConnected)return;
        window.MachrouiCampus.mount(root,{...ctx,admin:administration(),allowed,
          roster:catalog.assignments,projects:db.items.map((item,i)=>({id:db.sync[i].id,title:displayName(item,i)})),
          principal:canPresent(),raw:rawStudy,get rev(){return db?.sync?.[db.active]?.rev;},report:()=>report(p),
          async file(type){
            if(type==='slides'&&!canPresent())throw Error('scope');
            const documents=await docOptions(p.logoId);
            if(p.kind==='solar')return window.StudyUI.practiceFile(type,documents);
            await window.prepareDocuments?.();
            if(type==='slides'&&!window.PptxGenJS)await new Promise((ok,no)=>{
              const script=document.createElement('script');script.src='vendor/pptxgen.bundle.js';script.onload=ok;script.onerror=no;document.head.appendChild(script);
            });
            return O.academic({...p,documents},report(p),type);
          },
          apply(value){
            if(!root.isConnected||db.sync[db.active].pending||db.sync[db.active].id!==p.logoId||JSON.stringify(study())!==JSON.stringify(rawStudy))throw Error('conflict');
            if(value.solar){
              if(p.kind!=='solar'||JSON.stringify(window.StudyUI.getState())!==JSON.stringify(ctx.solar))throw Error('conflict');
              if (value.study && !M.valid(value.study)) throw Error('invalid');
              window.StudyUI.setState(value.solar);
              if(value.profiles){window.HypDB.saveProfiles(value.profiles);window.Extras?.applyRemoteProfiles?.(value.profiles)}
              if (value.study) return commit(value.study,false,'campus');
              render();return;
            }
            if(!M.valid(value.study))throw Error('invalid');
            commit(value.study,false,'campus');
          }
        });
      }).catch(()=>{if(root.isConnected)root.textContent=t('Chargement impossible.','تعذّر التحميل.')});
      return;
    }
    if(tab==='jury')ctx.saveTraining=(scores)=>allowed('progress')?request('campus',{feature:'progress',action:'save',scores,id:p.logoId}):null;
    defenseUI[tab](root,ctx);
    if (tab === 'proofs') root.addEventListener('input', () => ctx.lock(true));
  }
  const lab = () => '<div id="defenseLab"></div>';
  const views = {
    campus: lab, board: lab, crisis: lab, proofs: lab, defense: lab, jury: lab,
    pricing,
    team: () => '',
    stats: () => '',
    manage,
    film,
    simulator: simulatorView,
    strategy: strategyView,
    plan: planView,
    sensitivity: sensitivityView,
    timeline,
    home,
    assistant,
    edit,
    hypotheses,
    sample,
    collect,
    results,
    finance,
    output,
  };
  function render() {
    previewChapters = [];
    if (!db) return;
    if (tab === 'board' && !administration()) tab = 'home';
    if (tab === 'campus' && !canTrain()) tab='home';
    if (['jury','defense'].includes(tab) && !allowed(tab)) tab = 'home';
    if (!study()) {
      setSolar(false);
      delete document.documentElement.dataset.studioView;
      document.documentElement.classList.add('other-study', 'studio-detail');
      document.title = 'MACHROUI';
      $('printArea')?.replaceChildren();
      host.innerHTML =
        '<div class="lab-bar">' +
        btn('tab:assistant', t('Nouvelle idée', 'فكرة جديدة'), 'plus') +
        btn('tab:manage', t('Administration', 'الإدارة'), 'users') +
        '</div><div id="cloudState"></div><div id="labStatus"></div><div id="labView">' +
        (tab === 'assistant' ? assistant() : manage()) +
        '</div>';
      status(state);
      mountStudyTools(null);
      return;
    }
    const p = presented(),
      solar = p.kind === 'solar';
    setSolar(solar);
    if (solar && tab === 'home') requestAnimationFrame(() => window.startSolarCharts?.());
    if (tab === 'stats' && !administration()) tab = 'home';
    if (solar && ['team', 'stats', 'pricing'].includes(tab)) tab = 'home';
    document.documentElement.dataset.studioView = tab;
    if (solar && ['plan', 'strategy', 'timeline', 'sensitivity', 'simulator'].includes(tab)) tab = 'home';
    document.documentElement.classList.toggle('other-study', !solar);
    document.documentElement.classList.toggle('studio-detail', tab !== 'home');
    $('printArea')?.replaceChildren();
    document.title = p.name + ' • MACHROUI | مَشروعي';
    const names = {
      home: t('Accueil', 'الرئيسية'),
      film: t('Explication 3D', 'شرح ثلاثي الأبعاد'),
      ...(!member
        ? { assistant: t('Assistant IA', 'مساعد ذكي'), manage: t('Administration', 'الإدارة') }
        : {}),
      edit: t('Étude', 'الدراسة'),
      hypotheses: t('Hypothèses', 'الفرضيات'),
      sample: t('Échantillon', 'العينة والنشر'),
      collect: t('Saisie manuelle', 'الإدخال اليدوي'),
      results: t('Résultats et graphiques', 'النتائج والرسوم البيانية'),
      ...(!solar
        ? {
            simulator: t('Simulateur • prototype', 'محاكي المشروع'),
            strategy: t('PESTEL & SWOT', 'PESTEL وSWOT'),
            plan: t('Hypothèses financières', 'الفرضيات المالية'),
          }
        : {}),
      finance: solar ? t('Finances', 'المالية') : t('Finances • VAN & TRI', 'المالية • VAN وTRI'),
      ...(!solar
        ? {
            sensitivity: t('Sensibilité & chocs', 'الحساسية والصدمات'),
            timeline: t('Trésorerie • 60 mois', 'الخزينة • 60 شهرًا'),
          }
        : {}),
      output: canPresent()
        ? t('Rapport • Word & PowerPoint', 'التقرير • Word وPowerPoint')
        : t('Rapport • Word & PDF', 'التقرير • Word وPDF'),
    };
    const heading = M.labelsFor(p, locale());
    const quick = tab === 'home' ? presentationButton() : '';
    const reports = solar
      ? ''
      : btn(
          'tab:output',
          t('Rapport et export', 'التقرير والتصدير'),
          'file-lines',
          tab === 'output' ? 'selected' : '',
        );
    const tools = member
      ? quick && quick + reports
      : picker() +
        quick +
        reports +
        (solar ? '' : btn('tab:manage', names.manage, 'users', tab === 'manage' ? 'selected' : '')) +
        btn('tab:assistant', t('Nouvelle idée • IA', 'فكرة جديدة • المساعد الذكي'), 'wand-magic-sparkles', 'primary');
    host.innerHTML = `${tools ? `<div class="lab-bar">${tools}</div>` : ''}
 <div id="cloudState" role="status" class="cloud-state"></div>
 ${
   solar
     ? ` <div class="lab-hero"><div style="float:inline-end;margin-inline-start:10px">${emblem(p)}</div><div class="eyebrow">MACHROUI &nbsp; / &nbsp; ISCAE &nbsp; / &nbsp; 2027 &nbsp; · &nbsp; ${p.lang.toUpperCase()} &nbsp; · &nbsp; ${t('Projet de fin d’études', 'مشروع التخرج')}</div>
 <h2 dir="auto">${esc(heading.title)}</h2><div class="lab-meta">${icon('list-check')} ${p.questions.filter((x) => x.type === 'binary').length} ${t('hypothèses', 'فرضيات')} · ${p.origin === 'ai' ? t('Brouillon IA', 'مسودة ذكية') : t('Document de travail', 'مسودة عمل')}</div></div>
 <nav aria-label="${t('Étude', 'الدراسة')}">${Object.entries(names)
   .map(([k, v]) =>
     btn('tab:' + k, v, k === 'assistant' ? 'wand-magic-sparkles' : '', k === tab ? 'selected' : ''),
   )
   .join('')}</nav>
`
     : `<div class="lab-hero project-title">${emblem(p, 58)}<div><h2 dir="auto">${esc(heading.title)}</h2><p dir="auto">${esc(heading.offer)}</p><small>${p.questions.filter((x) => x.type === 'binary').length} ${t('hypothèses', 'فرضيات')} · ${p.lang.toUpperCase()} · ${p.origin === 'ai' ? t('Brouillon IA', 'مسودة ذكية') : t('Document de travail', 'مسودة عمل')}</small></div></div>${moduleNavigation(p, names)}`
 }
 <div id="studyTools" class="actions">${studyTools()}</div>
 <div id="labStatus" role="status" hidden></div><div id="labView">${['home', 'finance', 'plan', 'pricing', 'edit', 'output'].includes(tab) ? reviewCard(p) : ''}${tab === 'pricing' ? costLab(p) : ''}${views[tab](p)}</div>`;
    if (member) {
      host
        .querySelectorAll(
          '.library-title + .projects,.library-title,[data-do="variant"],[data-do="copy"],[data-do="import"],#restore',
        )
        .forEach((n) => n.remove());
    }
    paintAI();
    if (solar && tab === 'home') solarBadges();
    host.querySelectorAll(financialInput).forEach(el=>defenseUI.markInput(el,p));
    mountStudyTools(p);
    loadField(p);
    mountCosts(p);
    if (tab === 'output') mountDocuments(p);
    status(state);
    if (tab === 'film') window.MachrouiScene.story($('film'), p, ar());
    if (tab === 'simulator') {
      const sim = M.simulator(p, locale());
      projectWallet(p, sim);
      window.MachrouiScene?.mount($('modelStage'), p, sim, ar());
    }
    if (pendingSurvey()) {
      info(
        activeForm().error
          ? t('Réponses incomplètes. Actualisez avant export.', 'الردود غير مكتملة. حدّث قبل التصدير.')
          : t('Chargement des réponses…', 'جارٍ تحميل الإجابات…'),
        true,
      );
      loadBallots();
    }
    dirty = false;
    if ((tab === 'home' && solar) || tab === 'stats') window.dispatchEvent(new Event('resize'));
  }
  const canLeave = () =>
    !dirty || confirm(t('Quitter sans enregistrer les changements ?', 'المغادرة دون حفظ التعديلات؟'));
  function change(action) {
    if (action === 'sync') return cloud?.refresh();
    if (!db || managing) return;
    if (action === 'research') {
      if (!allowed('storm') || !canLeave()) return;
      requestStorm = true;
      action = 'tab:campus';
      dirty = false;
    }
    const [k, v] = action.split(':'),
      p = study();
    if (
      member &&
      (action === 'tab:stats' ||
        ['pick', 'copy', 'variant', 'import', 'localize', 'prefill'].includes(k) ||
        ['tab:assistant', 'tab:manage'].includes(action))
    )
      return;
    if (
      k === 'latest' &&
      member &&
      state === 'memberConflict' &&
      confirm(t('Recharger la version en ligne ?', 'تحميل النسخة المشتركة؟'))
    ) {
      localStorage.setItem(key + '.conflict.' + crypto.randomUUID(), raw);
      localStorage.removeItem(key);
      login(window.PaygAuth.user());
      return;
    }
    if (k === 'audit' || k === 'retry-audit') return testIdeas(k === 'retry-audit');
    if (k === 'stop-audit' && administration()) {
      audit.running = false;
      updateAudit();
      return;
    }
    if (member && !allowAI && ['sources', 'enrich'].includes(k)) return;
    if (k === 'toggleAI' && administration()) {
      const button = host.querySelector('[data-do=toggleAI]'),
        person = window.PaygAuth.user();
      button.disabled = true;
      C.request('field?features=1', { assistant: !allowAI }, person.email)
        .then((data) => {
          if (person !== window.PaygAuth.user()) return;
          allowAI = data.assistant;
          paintAI();
          info(
            allowAI
              ? t('Assistant accessible aux membres', 'أصبح المساعد متاحًا للأعضاء')
              : t('Assistant masqué aux membres', 'أُخفي المساعد عن الأعضاء'),
          );
        })
        .catch(() => info(t('Modification non confirmée', 'لم يتأكد التغيير'), true))
        .finally(() => (button.disabled = false));
      return;
    }
    if (k === 'sources') {
      const form = $('edit'),
        input = form.elements.sources,
        button = host.querySelector('[data-do=sources]');
      button.disabled = true;
      info(t('Recherche bibliographique…', 'جارٍ البحث عن المراجع…'));
      return C.request('assistant', {
        mode: 'sources',
        kind: p.kind,
        lang: p.lang,
        title: form.elements.title.value,
        projectId: db.sync[db.active].id,
      })
        .then(({ references }) => {
          if (!form.isConnected) return;
          let n = 0;
          for (const line of references) {
            const url = line.match(/https:\/\/[^\s]+/)?.[0];
            if (!url || input.value.includes(url) || input.value.length + line.length + 1 > input.maxLength)
              continue;
            input.value += (input.value ? '\n' : '') + line;
            n++;
          }
          if (n) {
            dirty = true;
            // Retire only our own temporary search messages, never user references.
            const obsolete = [
              'Aucune référence récupérée. Recherche à compléter.',
              'لم تُسترجع مراجع آلية. يلزم التحقق من المصادر.',
            ];
            if (input.value.includes('https://doi.org/'))
              obsolete.push(
                'Aucune publication thématique récupérée. Indicateur national de contexte uniquement.',
                'لم يُعثر على مرجع متخصص. المؤشر الوطني للسياق العام فقط.',
              );
            input.value = input.value
              .split('\n')
              .filter((line) => !obsolete.includes(line))
              .join('\n');
          }
          info(
            n
              ? t(
                  'Références ajoutées. Vérifiez-les puis enregistrez.',
                  'أُضيفت مراجع. راجعها ثم احفظ الدراسة.',
                )
              : t(
                  'Aucune nouvelle référence à ajouter. Vérifiez aussi la place disponible.',
                  'لم تُضف مراجع جديدة. تحقق أيضًا من المساحة المتبقية.',
                ),
          );
          input.focus();
        })
        .catch(() => {
          if (form.isConnected) info(t('Recherche indisponible.', 'تعذر البحث حاليًا.'), true);
        })
        .finally(() => (button.disabled = false));
    }
    if (k === 'copyLink') {
      const input = $('surveyURL');
      input.select();
      return navigator.clipboard
        ?.writeText(input.value)
        .then(() => info(t('Lien copié.', 'تم نسخ الرابط.')))
        .catch(() => input.select());
    }
    if (k === 'logo') {
      if (p.kind === 'solar') {
        const a = document.createElement('a');
        a.href = '/logo.svg';
        a.download = 'Solar.svg';
        return a.click();
      }
      return O.download(
        new Blob([M.emblem(M.identity(presented()))], { type: 'image/svg+xml' }),
        'MACHROUI-' + db.sync[db.active].id + '.svg',
      );
    }
    if (pendingSurvey() && ['print', 'download', 'backup', 'full'].includes(k)) return cloud?.refresh();
    if (['catalog', 'assign', 'trash', 'recover', 'publish', 'pause', 'resume'].includes(k))
      return administer(k, v);
    if (k === 'reviewAI' && administration()) return window.MachrouiReview.open();
    if (k === 'enrich') {
      if (!canLeave()) return;
      const token = ++job;
      const button = host.querySelector('[data-do=enrich]');
      if (button) button.disabled = true;
      info(t('Recherche et simulation des hypothèses…', 'جارٍ البحث وإعداد الفرضيات والمحاكاة…'));
      ResearchAI.dossier(p, p, db.sync[db.active].id)
        .then((candidate) => {
          if (job !== token) return;
          if (member) {
            const article = document.createElement('article');
            article.className = 'box';
            article.dir = candidate.lang === 'ar' ? 'rtl' : 'ltr';
            article.innerHTML =
              '<h3>' +
              t(
                'Aperçu IA • aucune modification de l’étude partagée',
                'معاينة ذكية • لم تتغير الدراسة المشتركة',
              ) +
              '</h3>' +
              reviewCard({ ...candidate, evidence: references[db.sync[db.active].id] }) +
              sectionsHTML(report(candidate));
            $('labView').replaceChildren(article);
            info(t('Aperçu non enregistré', 'معاينة غير محفوظة'));
          } else {
            candidate.name = p.name.slice(0, 206) + ' · IA ' + (db.items.length + 1);
            commit(candidate, true, 'edit');
          }
        })
        .catch((e) => {
          if (job !== token) return;
          if (e.status === 401) return status('revoked');
          if (e.status === 402) return info(t('Crédit IA gratuit indisponible ou non vérifié. Votre projet est conservé.', 'تعذّر تأكيد توفر الرصيد المجاني للمساعد. مشروعك محفوظ.'), true);
          info(
            t(
              'Dossier IA indisponible. Votre projet est conservé. Réessayez ou ouvrez Assistant IA.',
              'تعذر توليد الدراسة. مشروعك محفوظ. أعد المحاولة أو افتح المساعد.',
            ),
            true,
          );
        })
        .finally(() => {
          if (button) button.disabled = false;
        });
      return;
    }
    if (k === 'useMarket' && tab === 'hypotheses') return applySet(p, +v, false);
    if (k === 'useFinance' && tab === 'plan') return applySet(p, +v, true);
    if (k === 'resetSim') {
      wallets.delete(db.sync[db.active].id);
      return commit({ ...p, simulation: { stage: 0 } });
    }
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
        .map((row) =>
          row.map((v) => '"' + String(v).replaceAll('"', '""').replaceAll(' ', '') + '"').join(';'),
        )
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
      if ($('labVersion')) $('labVersion').value = db.active;
      return;
    }
    if (k==='tab' && v==='campus' && !canTrain())return;
    if (k === 'tab' && ((v === 'board' && !administration()) ||
        (['defense','jury'].includes(v) && !allowed(v)) || !Object.hasOwn(views, v))) return;
    if (k === 'tab' || k === 'pick' || k === 'solar') {
      job++;
      if (k === 'pick' && !persist({ ...db, active: Number(v) })) return;
      tab = k === 'tab' ? v : 'home';
      render();
      const focus = k === 'solar' ? 'module-financials' : $('defenseLab') ? 'studyTools' : { results: 'fieldPanel', output: 'reportDownloads' }[tab];
      ((focus && $(focus)) || host).scrollIntoView();
      return;
    }
    if (k === 'modules') {
      if (tab === 'film') {
        tab = 'home';
        render();
      }
      return document.querySelector('main nav').scrollIntoView();
    }

    if (k === 'prefill' && p) {
      for (const name of ['title', 'problem', 'audience', 'offer']) $('make').elements[name].value = p[name];
      dirty = true;
    }
    if (k === 'add' || k === 'remove') {
      const qs = readQuestions();
      if (k === 'add') qs.push({ type: 'binary', q: '', threshold: 50, label: '' });
      else qs.splice(+v, 1);
      $('manualDesign').outerHTML = manualDesign({ ...p, questions: qs });
      $('manualDesign').open = true;
      dirty = true;
      if (k === 'add') $('questions').elements['q' + (qs.length - 1)].focus();
    }
    if (k === 'copy')
      commit(
        { ...p, name: p.name.slice(0, 220) + ' · v' + (db.items.length + 1), answers: [] },
        true,
        'collect',
      );
    if (k === 'backup')
      O.download(
        new Blob([JSON.stringify({ ...p, answers: presented().answers }, null, 2)], {
          type: 'application/json',
        }),
        'etude-' + (db.active + 1) + '.json',
      );
    if (k === 'import') $('restore').click();
    if (k === 'print') {
      const copy = host.querySelector('article').cloneNode(true);
      copy.querySelectorAll('details').forEach((el, i) => {
        const c = previewChapters[i];
        el.outerHTML = (p.kind === 'solar' ? '' : '<h2>' + esc(c.heading) + '</h2>') + chapterHTML(c.items);
      });
      $('printArea').replaceChildren(copy);
      window.print();
    }
    if (k === 'full') document.querySelector('[data-export="' + v + '"]').click();
    if (k === 'download' && v === 'word' && p.kind === 'solar')
      return document.querySelector('[data-export=docx]').click();
    if (k === 'download') exportDoc(presented(), v);
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-do]');
    if (b) change(b.dataset.do);
  });
  host.addEventListener('input', (e) => {
    if (e.target.matches(financialInput)) defenseUI.markInput(e.target,study());
    if (e.target.form) dirty = true;
    if (e.target.form?.id === 'pricing') {
      const form = e.target.form;
      $('priceMetrics').innerHTML = form.checkValidity()
        ? priceMetrics(withPrices(study(), form))
        : t('Vérifiez les valeurs.', 'تحقق من القيم.');
    }
    if (e.target.form?.id === 'simulation') {
      const sim = M.simulator(study(), locale()),
        form = e.target.form;
      const changed = sim.inputs.some(([k]) => Number(form.elements[k].value) !== sim.values[k]);
      if (form.checkValidity()) {
        const values = Object.fromEntries(sim.inputs.map(([k]) => [k, Number(form.elements[k].value)]));
        const preview = changed ? M.simulator({ ...study(), simulation: { ...values, stage: 0 } }, locale()) : sim;
        $('modelStage')?.renderScene?.(preview);
        projectWallet(study(), preview);
      } else {
        $('projectWallet').textContent = t('Vérifiez les valeurs du prototype.', 'تحقق من قيم المحاكاة.');
      }
      const next = form.querySelector('[type=submit]');
      if (next) {
        next.hidden = !changed && sim.stage >= sim.maxStage;
        next.textContent = changed ? sim.steps[0] : sim.steps[sim.stage] || sim.steps[0];
      }
    }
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
              {
                ...study(),
                pilot: Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, Number(v)])),
              },
              locale(),
            ),
          )
        : t('Vérifiez les valeurs.', 'تحقق من القيم.');
    }
  });
  host.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.id === 'labPick' || el.id === 'labVersion') change('pick:' + el.value);
    if (el.form?.id === 'workflow' && el.name === 'model') {
      const sim = M.simulator({ ...study(), workflow: { model: el.value } });
      const fields = el.form.elements;
      fields.unit.value = sim.inputs[0][1];
      ['start', 'control', 'finish'].forEach((k, i) => (fields[k].value = sim.steps[i]));
    }
    if (el.name?.startsWith('type')) {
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
    if (f.id === 'documentForm') {
      if (!administration()) return;
      const footer = (k) =>
        data[k + 'Mode'] === 'default' ? null : data[k + 'Mode'] === 'none' ? '' : data[k];
      const options = {
        size: data.size ? +data.size : null,
        line: data.line ? +data.line : null,
        align: data.align || null,
        mentor: data.mentor,
        word: footer('word'),
        ppt: footer('ppt'),
        pages: !!data.pages,
        slides: !!data.slides,
      };
      const out = f.querySelector('output');
      const id = presented().logoId;
      f.inert = true;
      try {
        const result = await C.request(docEndpoint(id), { options });
        docCache.set(window.PaygAuth.user().email + '|' + id, result.options);
        dirty = false;
        out.textContent = t('Paramètres enregistrés', 'تم حفظ الإعدادات');
      } catch {
        out.textContent = t('Enregistrement impossible', 'تعذر حفظ الإعدادات');
      } finally {
        f.inert = false;
      }
      return;
    }
    if (f.id === 'workflow' && p.kind === 'custom')
      return commit({ ...p, workflow: data, simulation: { stage: 0 } });
    if (f.id === 'simulation') {
      const values = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Number(v)]));
      const prev = M.simulator(p),
        stage = Object.keys(values).some((k) => values[k] !== prev.values[k]) ? 1 : prev.stage + 1;
      if (stage > prev.maxStage) return;
      return commit({ ...p, simulation: { ...values, stage } });
    }
    if (f.id === 'strategy') return commit({ ...p, strategy: data });
    if (f.id === 'hypotheses') return saveSet(p, data, false);
    if (f.id === 'plan') {
      const candidate = planFrom(f,p);
      const named = data.setName && data.setName !== p.financialSets?.[0]?.name;
      return (e.submitter?.value === 'share' || named) ? saveSet(candidate, data, true) : commit(candidate);
    }
    if (f.id === 'sensitivity') return commit({ ...p, plan: { ...M.plan(p), shock: Number(data.shock) } });
    if (f.id === 'pilot') {
      commit({ ...p, pilot: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, Number(v)])) });
      $('pilot')?.scrollIntoView();
    }
    if (f.id === 'edit') {
      if (activeForm() && data.title !== p.title)
        return info(
          t('Le titre publié est figé. Créez une copie.', 'عنوان الاستبيان المنشور ثابت. أنشئ نسخة جديدة.'),
          true,
        );
      const extra = {};
      if (p.research)
        for (const k in p.research) {
          extra[k] = data[k];
          delete data[k];
        }
      commit({ ...p, ...data, ...(p.research ? { research: extra } : {}), sample: +data.sample });
    }
    if (f.id === 'questions' && !activeForm() && !p.answers.length) commit({ ...p, questions: readQuestions() });
    if (f.id === 'pricing') return commit(withPrices(p, f));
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
      if (member) return;
      const mode = e.submitter?.value;
      if (!data.title) return info(t('Indiquez un titre.', 'اكتب عنوانًا.'), true);
      const existing = library().find(data.title);
      if (
        existing !== undefined &&
        !(p && p.title === data.title && ['audience', 'offer', 'problem'].every((k) => data[k] === p[k]))
      ) {
        dirty = false;
        change('pick:' + existing);
        return info(
          t('Cette idée existe déjà. Son dossier a été ouvert.', 'هذه الفكرة موجودة مسبقًا. تم فتح ملفها.'),
        );
      }
      if (['local', 'template'].includes(mode) && Object.values(data).some((x) => !x))
        return info(t('Complétez le sujet.', 'أكمل بيانات الفكرة.'), true);
      const same = p && ['title', 'audience', 'offer', 'problem'].every((k) => p[k] === data[k]);
      const base = same ? M.create(p.kind, p.lang, data) : M.create('custom', locale(), data);
      if (same) {
        Object.assign(base, data);
        base.name = p.name.slice(0, 215) + ' · v' + (db.items.length + 1);
      }
      if (same && p.kind !== 'solar') {
        base.params = { ...p.params };
        base.sample = p.sample;
        for (const k of ['pilot', 'plan', 'strategy', 'checks']) if (p[k]) base[k] = structuredClone(p[k]);
      }
      if (e.submitter?.value === 'template') return commit(base, true, 'hypotheses');
      const token = ++job;
      const busy = (v) => f.querySelectorAll('button,textarea').forEach((x) => (x.disabled = v));
      busy(true);
      const local = e.submitter?.value === 'local';
      info(t('Préparation de l’étude et des questions…', 'جارٍ إعداد الدراسة والأسئلة…'));
      try {
        const candidate = await (local
          ? ResearchAI.generate(base, (n) => {
              if (token === job)
                info(
                  n < 100 ? t('Chargement', 'تنزيل') + ' · ' + n + ' %' : t('Rédaction…', 'جارٍ الإعداد…'),
                );
            })
          : ResearchAI.dossier({ ...data, kind: base.kind, lang: base.lang }, same ? base : null));
        if (token === job) commit(candidate, true, local ? 'hypotheses' : 'edit');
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
              : error.status === 402
                ? t('Crédit gratuit indisponible ou non vérifié. Utilisez le modèle local ou créez une trame.', 'تعذّر تأكيد توفر الرصيد المجاني. يمكنك استخدام النموذج المحلي أو إنشاء قالب.')
              : error.status === 429
                ? t(
                    'Limite temporaire. Réessayez dans une minute.',
                    'بلغت الحد المؤقت. أعد المحاولة بعد دقيقة.',
                  )
                : error.status === 400
                  ? t('Vérifiez les quatre champs du projet.', 'تحقق من حقول المشروع الأربعة.')
                  : error.reason === 'format' || error.message === 'format'
                    ? t(
                        'Le modèle a renvoyé des questions incomplètes. Le formulaire est conservé.',
                        'استجابة النموذج ناقصة. احتُفظ بالحقول.',
                      )
                    : error.reason === 'configuration' || error.reason === 'gateway-402'
                      ? t(
                          'Le service IA est indisponible pour le moment.',
                          'خدمة الذكاء الاصطناعي غير متاحة حاليًا.',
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
    const button = host.querySelector(`[data-do="download:${type}"]`);
    const label = button?.innerHTML;
    const message = t('Préparation du fichier…', 'جارٍ إعداد الملف…');
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.textContent = message;
    }
    info(message);
    try {
      const word = type === 'word';
      p = { ...p, documents: await docOptions(p.logoId) };
      await Promise.all([
        p.kind !== 'solar' && window.prepareDocuments?.(),
        (p.kind === 'solar' || !word) &&
          !(word ? window.docx : window.PptxGenJS) &&
          (await new Promise((ok, fail) => {
            const script = document.createElement('script');
            script.src = word ? 'vendor/docx.iife.js' : 'vendor/pptxgen.bundle.js';
            script.onload = ok;
            script.onerror = fail;
            document.head.append(script);
          })),
      ]);
      const blob =
        p.kind !== 'solar'
          ? await O.academic(p, parts, type)
          : type === 'defense'
            ? await O.slides(p, O.defense(p, parts))
            : await O[type](p, parts);
      if (token === job && (word || canPresent())) {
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
      if (button?.isConnected) {
        button.innerHTML = label;
        button.removeAttribute('aria-busy');
        button.disabled = false;
      }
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
  let lastLanguage = locale();
  new MutationObserver(() => {
    if (locale() === lastLanguage) return;
    lastLanguage = locale();
    if (tab === 'jury' && $('defenseLab')?.refreshJuryLanguage?.()) {
      if ($('studyTools')) $('studyTools').innerHTML = studyTools();
      return;
    }
    if (db && !dirty) {
      job++;
      render();
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
