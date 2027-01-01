/* A decision authorizes a later retry, never a top-up or an automatic replay. */
(function (root) {
  'use strict';
  let dialog,
    projects = [],
    pending = 0;
  const admin = () => root.PaygAuth?.isAdmin?.() === true;
  const t = (fr, ar) => (document.documentElement.lang === 'ar' ? ar : fr);
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  function badge(n, items) {
    if (!admin()) return;
    if (Array.isArray(items)) projects = items.map((item) => [item.id, item.study?.title || item.id]);
    if (Number.isInteger(n)) pending = n;
    const trigger = document.getElementById('aiReviews');
    if (trigger) trigger.textContent = title();
  }
  const title = () => t('Crédit IA', 'رصيد المساعد') + (pending ? ' (' + pending + ')' : '');
  function dismiss() {
    dialog?.close();
    dialog?.remove();
    dialog = null;
  }
  root.addEventListener('payg-auth', () => {
    pending = 0;
    projects = [];
    dismiss();
  });
  function open(wait = false) {
    if (!admin() || dialog?.open) return;
    const actor = root.PaygAuth.user();
    const box = (dialog = document.createElement('dialog'));
    box.className = 'mr-credit-review';
    box.dir = document.documentElement.lang === 'ar' ? 'rtl' : 'ltr';
    box.setAttribute('aria-label', title());
    const style = node(
      'style',
      `
    .mr-credit-review{box-sizing:border-box;padding:1.2rem;border-radius:20px;border:1px solid #168a7e55;background:var(--bg,#fff);color:var(--txt,#172b32);width:min(94vw,650px);max-height:88dvh;margin:auto;overflow:auto;font-family:inherit;line-height:1.7}
    .mr-credit-review::backdrop{background:#041320ac;backdrop-filter:blur(3px)}
    .mr-credit-review article{border:1px solid #64748b55;border-radius:15px;padding:14px;margin-block:14px;overflow-wrap:anywhere}
    .mr-credit-review h3,.mr-credit-review strong{font-size:1.12em;font-weight:750}
    .mr-credit-review .mr-credit-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}
    .mr-credit-review button{color:inherit;font-family:inherit;border:1px solid #64748b66;border-radius:11px;background:transparent;cursor:pointer;padding:9px 14px;font-size:.93em;min-height:44px}
    .mr-credit-review button.yes{background:#047761;color:white}
    .mr-credit-review button.no{color:#b42334;background:#fff1f2}
    .mr-credit-review button[disabled]{opacity:.5;cursor:default}
    .mr-credit-review p{font-size:.93em;margin-block:8px}
    .mr-credit-review .mr-review-top{display:flex;justify-content:space-between;align-items:center;gap:10px}
    `,
    );
    const top = node('div', '', 'mr-review-top'),
      status = node('p', ''),
      body = node('div', '');
    status.setAttribute('role', 'status');
    const close = node('button', t('Fermer', 'إغلاق'));
    close.type = 'button';
    close.onclick = dismiss;
    top.append(node('h3', t('Décisions et crédit IA', 'طلبات الإتاحة ورصيد المساعد')), close);
    box.append(style, top, status, body);
    box.onclose = () => {
      if (dialog === box) dismiss();
    };
    document.body.append(box);
    box.showModal();
    const live = () => box.isConnected && admin() && actor === root.PaygAuth.user();
    const call = (data) => root.MachrouiCloud.request('campus', { feature: 'usage', ...data }, actor.email);
    const money = (n) =>
      Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 8 }) + ' USD' : '—';
    let busy = false,
      hasDecision = false;
    async function load(decision, ticket, stamp) {
      if (!live() || busy) return;
      busy = true;
      body.querySelectorAll('button').forEach((b) => (b.disabled = true));
      status.textContent = t('Vérification en cours…', 'جارٍ التحقق…');
      let saved = false;
      try {
        if (decision) {
          await call({ action: 'decide', decision, ticket, stamp, checked: true });
          saved = hasDecision = true;
        }
        if (!live()) return;
        const info = await call({ action: 'credits' });
        if (!live()) return;
        badge(info.rows.length);
        const message = {
          approve: t(
            'Autorisation unique enregistrée. Relancez la même action sous 15 minutes.',
            'حُفظت الموافقة لمرة واحدة. أعد تنفيذ الطلب نفسه خلال 15 دقيقة.',
          ),
          reject: t('Demande refusée. Aucun appel lancé.', 'رُفض الطلب دون تشغيله.'),
          pause: t('Autorisations suspendues.', 'أُلغيت الإتاحة السابقة.'),
          free: t(
            'Crédit gratuit confirmé. Relancez votre demande.',
            'سجّلت تأكيدك للرصيد المجاني. أعد المحاولة.',
          ),
        };
        status.textContent = message[decision] || '';
        body.replaceChildren();
        const action = (where, txt, choice, id, confirmText, cls, enabled = true) => {
          const el = node('button', txt, cls);
          el.type = 'button';
          el.disabled = !enabled;
          el.dataset.decision = choice || 'reload';
          el.onclick = () => {
            if (!busy && (!confirmText || root.confirm(confirmText))) load(choice, id, info.stamp);
          };
          where.append(el);
        };
        const summary = node('article', '');
        summary.append(
          node('strong', t('Solde AI Gateway', 'رصيد AI Gateway') + ' · ' + money(info.balance)),
          node('p', t('Consommation cumulée', 'الاستهلاك التراكمي') + ' · ' + money(info.used)),
          node(
            'p',
            t(
              'Avant de confirmer, vérifiez la mention « Free Credit » dans AI Gateway et « Auto-reload Off » dans Billing. Cette fenêtre ne permet aucun achat.',
              'قبل التأكيد، تحقّق من ظهور «Free Credit» في AI Gateway و«Auto-reload Off» في قسم Billing. لا تُشترى أرصدة من هذه النافذة.',
            ),
          ),
        );
        if (info.separatePass)
          summary.append(
            node(
              'p',
              t(
                'Token Pass est un abonnement séparé. Son crédit est exclu du solde affiché et ne peut pas être utilisé ici.',
                'اشتراك Token Pass منفصل. لا يدخل رصيده في المبلغ المعروض ولا يستخدمه المساعد.',
              ),
            ),
          );
        const links = node('div', '', 'mr-credit-actions');
        for (const [label, path] of [
          [t('Vérifier le crédit ↗', 'التحقق من الرصيد ↗'), 'ai-gateway'],
          [t('Facturation Vercel ↗', 'فوترة Vercel ↗'), 'settings/billing#ai-credits'],
        ]) {
          const link = node('a', label);
          link.href = 'https://vercel.com/mda-dv/~/' + path;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.style.cssText =
            'display:inline-block;color:inherit;text-decoration:underline;text-underline-offset:3px';
          links.append(link);
        }
        summary.append(links);
        const actions = node('div', '', 'mr-credit-actions');
        action(actions, t('Actualiser', 'تحديث'));
        if (info.state === 'free')
          summary.append(
            node('p', t('Crédit déclaré gratuit pour cette période.', 'أكدت أن الرصيد الحالي مجاني.')),
          );
        else if (info.stamp && info.balance <= 5) {
          action(
            actions,
            t('Confirmer le crédit gratuit', 'تأكيد أن الرصيد مجاني'),
            'free',
            null,
            t(
              'Avez-vous vérifié dans Vercel que ce solde est exclusivement gratuit et Auto-reload désactivé ? La confirmation expire au changement de crédit ou après 30 jours.',
              'هل تحققت في Vercel من أن هذا الرصيد مجاني بالكامل وأن الشحن التلقائي متوقف؟ يسري تأكيدك حتى تغيّر الرصيد الممنوح أو مرور 30 يومًا.',
            ),
            'yes',
          );
        }
        if (info.state === 'empty')
          summary.append(
            node(
              'p',
              t(
                'Solde épuisé. Vous pouvez refuser la demande ou vérifier le crédit dans Vercel, puis actualiser cette fenêtre. Aucun débit automatique par MACHROUI.',
                'نفد الرصيد. يمكنك رفض الطلب أو مراجعة الرصيد في Vercel ثم تحديث هذه النافذة. لن تنفّذ «مشروعي» أي عملية دفع تلقائية.',
              ),
            ),
          );
        else if (!info.stamp)
          summary.append(
            node(
              'p',
              t(
                'Sans solde utilisable vérifié, aucune demande ne peut être autorisée.',
                'لا يمكن الموافقة على استخدام الرصيد حتى يتوفّر رصيد قابل للاستخدام ويمكن التحقق منه.',
              ),
            ),
          );
        action(
          actions,
          t('Annuler les autorisations', 'إلغاء الموافقات السارية'),
          'pause',
          null,
          t('Révoquer les autorisations en cours ?', 'إلغاء التأكيد والموافقات غير المستخدمة؟'),
        );
        summary.append(actions);
        body.append(
          summary,
          node('h3', t('Demandes en attente', 'طلبات تنتظر قرارك') + ' · ' + info.rows.length),
        );
        const labels = {
          study: t('Étude', 'دراسة'),
          jury: t('Jury', 'اللجنة'),
          follow: t('Relance', 'متابعة'),
          grade: t('Évaluation', 'تقييم'),
          practice: t('Entraînement', 'تدريب'),
          speak: t('Voix', 'قراءة صوتية'),
          transcribe: t('Transcription', 'تفريغ صوتي'),
          'survey-design': t('Design', 'تصميم الاستبيان'),
        };
        for (const r of info.rows) {
          const row = node('article', ''),
            buttons = node('div', '', 'mr-credit-actions');
          const project =
            projects.find((v) => v[0] === r.pid)?.[1] ||
            (r.pid === '-' ? t('Nouvelle idée', 'فكرة جديدة') : r.pid);
          row.append(
            node('strong', r.actor + ' · ' + (labels[r.task] || r.task)),
            node('p', project),
            node(
              'p',
              r.model + ' · ' + new Date(r.created).toLocaleString(box.dir === 'rtl' ? 'ar-MR' : 'fr-FR'),
            ),
            node(
              'p',
              t(
                'Valable pour un seul appel sur une nouvelle tentative. Coût variable selon le contenu.',
                'الإذن لطلب واحد عند إعادة المحاولة. التكلفة متغيّرة حسب المحتوى.',
              ),
            ),
          );
          action(buttons, t('Refuser', 'رفض'), 'reject', r.id, null, 'no');
          action(
            buttons,
            t('Autoriser une fois', 'موافقة لمرة واحدة'),
            'approve',
            r.id,
            t(
              'Autoriser un appel potentiellement payant sur le solde existant dans les 15 minutes ? Confirmez que la recharge automatique est désactivée.',
              'هل توافق على استخدام الرصيد الموجود لطلب واحد قد يكون مدفوعًا خلال 15 دقيقة؟ بالموافقة تؤكد أنك تحققت من إيقاف الشحن التلقائي.',
            ) +
              '\n' +
              r.actor +
              ' · ' +
              project +
              ' · ' +
              r.model,
            'yes',
            !!info.stamp,
          );
          row.append(buttons);
          body.append(row);
        }
      } catch {
        if (!live()) return;
        status.textContent = saved
          ? t('Décision enregistrée, actualisation indisponible.', 'حُفظ القرار وتعذّر تحديث القائمة.')
          : t(
              'Vérifiez le solde et l’état de la demande avant de réessayer.',
              'حدّث الرصيد وحالة الطلب قبل إعادة المحاولة.',
            );
        body.replaceChildren();
        const reload = node('button', t('Actualiser', 'تحديث'));
        reload.onclick = () => load();
        body.append(reload);
      } finally {
        busy = false;
      }
    }
    load();
    if (wait === true)
      return new Promise((resolve) =>
        box.addEventListener('close', () => resolve(!hasDecision), { once: true }),
      );
  }
  let lastCheck = 0;
  async function checkPending() {
    if (!admin() || dialog?.open || document.hidden || !navigator.onLine || Date.now() - lastCheck < 45000)
      return;
    const actor = root.PaygAuth.user();
    lastCheck = Date.now();
    try {
      const data = await root.MachrouiCloud.request(
        'campus',
        { feature: 'usage', action: 'pending' },
        actor.email,
      );
      if (actor === root.PaygAuth.user() && !dialog?.open) badge(data.count);
    } catch {}
  }
  root.addEventListener('focus', checkPending);
  root.setInterval(checkPending, 60000);
  root.MachrouiReview = { open, badge, title };
})(window);
