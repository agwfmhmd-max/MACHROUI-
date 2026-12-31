// Local wallet simulator. Preparing a quote never touches the confirmed balance.
(function () {
  'use strict';
  const number = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });
  const money = (cents) => number.format(cents / 100) + ' MRU';
  const digits = (s) =>
    String(s)
      .trim()
      .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) & 15))
      .replace(/[٫,]/g, '.');
  const cents = (price) => Math.round((price + Number.EPSILON) * 100);
  const positive = (n) => Number.isSafeInteger(n) && n > 0;

  function quote(rate, remaining, field, value) {
    const raw = digits(value);
    if (!positive(rate) || !positive(remaining)) return { error: 'closed' };
    if (!raw) return { error: 'empty' };
    let count, amount;
    if (field === 'amount') {
      if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) return { error: 'invalid' };
      const [whole, fraction = ''] = raw.split('.');
      amount = Number(whole + fraction.padEnd(2, '0'));
      if (!positive(amount)) return { error: 'invalid' };
      count = Math.floor(amount / rate);
      if (amount % rate && count < remaining) return { error: 'partial', count, extra: amount % rate };
    } else {
      if (!/^\d+$/.test(raw)) return { error: 'invalid' };
      count = Number(raw);
      amount = count * rate;
    }
    if (!positive(count) || !positive(amount)) return { error: 'invalid' };
    if (count > remaining || amount > remaining * rate) return { error: 'limit' };
    return { count, amount };
  }

  // A second check at confirmation protects against stale prices, limits and duplicate clicks.
  function confirmQuote(state, plan, selection) {
    if (
      plan.blocked ||
      !selection ||
      selection.error ||
      selection.rate !== plan.rate ||
      state.paid !== selection.paid
    )
      return false;
    const expected = quote(plan.rate, plan.total - state.paid, 'count', selection.count);
    if (expected.error || expected.amount !== selection.amount) return false;
    state.paid += expected.count;
    state.last = expected;
    state.draft = { field: 'count', value: '' };
    return true;
  }

  function calculator(root, pay, plan, state, ar) {
    const t = (fr, arabic) => (ar ? arabic : fr);
    const { rate, total, label, shortcut, blocked } = plan;
    const remaining = total - state.paid;
    const locked = !!state.pending || !!blocked || !positive(rate) || !positive(remaining);
    root.classList.add('mr-quote');
    root.innerHTML = `<div class="mr-presets"></div>
      <div class="mr-pair">
        <div class="mr-count"><label for="${root.id}Count"></label>
          <div dir="ltr"><input id="${root.id}Count" data-count type="text" inputmode="numeric" autocomplete="off" placeholder="—"></div>
        </div>
        <label><span>${t('Montant', 'المبلغ')} (MRU)</span><input data-amount type="text" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="—"></label>
      </div>
      <div class="mr-preview" role="status" aria-live="polite"></div>`;
    root.querySelector('.mr-count label').textContent = label;
    const qty = root.querySelector('[data-count]'),
      amount = root.querySelector('[data-amount]');
    const preview = root.querySelector('.mr-preview');
    qty.disabled = amount.disabled = locked;
    // The equipment contract has a small, fixed number of instalments.
    const steps = [];
    if (plan.single) {
      for (const direction of [-1, 1]) {
        const step = document.createElement('button');
        step.type = 'button';
        step.textContent = direction < 0 ? '−' : '+';
        step.setAttribute(
          'aria-label',
          direction < 0 ? t('Retirer une échéance', 'إنقاص قسط') : t('Ajouter une échéance', 'إضافة قسط'),
        );
        step.onclick = () => update('count', String(Math.max(1, Number(digits(qty.value)) + direction)));
        if (direction < 0) qty.before(step);
        else qty.after(step);
        steps.push(step);
      }
    }
    const preset = (n, caption) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.fill = n;
      button.textContent = caption;
      button.disabled = locked;
      button.onclick = () => update('count', String(n));
      root.firstElementChild.append(button);
    };
    if (positive(rate) && remaining > 0) {
      preset(
        1,
        (plan.single ? plan.single + ' · ' : t('Unité · ', 'للوحدة · ')) + '\u2066' + money(rate) + '\u2069',
      );
      if (shortcut && shortcut < remaining) preset(shortcut, plan.shortLabel);
      if (remaining > 1 && positive(remaining * rate)) preset(remaining, t('Solde restant', 'كامل المتبقي'));
    }
    function update(field, value) {
      state.draft = { field, value };
      const q = quote(rate, remaining, field, value);
      const input = field === 'amount' ? amount : qty;
      if (input.value !== value) input.value = value;
      if (field === 'amount') qty.value = q.count ?? '';
      else amount.value = q.amount ? String(q.amount / 100) : '';
      if (steps.length) {
        steps[0].disabled = locked || !(q.count > 1);
        steps[1].disabled = locked || q.count >= remaining;
      }
      const warning = !!q.error && q.error !== 'empty' && q.error !== 'closed';
      for (const el of [qty, amount]) el.setAttribute('aria-invalid', String(el === input && warning));
      pay.disabled = locked || !!q.error;
      root
        .querySelectorAll('[data-fill]')
        .forEach((b) => b.setAttribute('aria-pressed', String(!q.error && +b.dataset.fill === q.count)));
      preview.classList.toggle('mr-warning', warning || !!blocked);
      const messages = {
        closed:
          remaining === 0 && total
            ? t('Solde réglé', 'اكتمل السداد')
            : t('Tarif ou volume à vérifier', 'تحقق من السعر أو الكمية'),
        empty: plan.single
          ? t('Choisissez une durée ou un montant.', 'اختر المدة أو أدخل المبلغ.')
          : t('Choisissez une quantité ou un montant.', 'اختر الكمية أو أدخل المبلغ.'),
        invalid:
          field === 'count'
            ? t('Saisissez un nombre entier positif.', 'أدخل عددًا صحيحًا موجبًا.')
            : t('Montant positif, deux décimales maximum.', 'أدخل مبلغًا موجبًا بمنزلتين عشريتين كحد أقصى.'),
        limit:
          t('Maximum', 'الحد الأقصى') + ' · ' + number.format(remaining) + ' / ' + money(remaining * rate),
      };
      if (q.error === 'partial')
        messages.partial =
          t('Excédent de ', 'زيادة قدرها ') +
          money(q.extra) +
          t('. Ajustez à un multiple de ', '. أدخل مبلغًا من مضاعفات ') +
          money(rate);
      preview.textContent =
        blocked ||
        messages[q.error] ||
        t('Aperçu', 'معاينة') +
          ' · \u2066' +
          number.format(q.count) +
          ' × ' +
          money(rate) +
          ' = ' +
          money(q.amount) +
          '\u2069';
      preview.dir = ar ? 'rtl' : 'ltr';
    }
    qty.oninput = () => update('count', qty.value);
    amount.oninput = () => update('amount', amount.value);
    const initial = state.draft || { field: 'count', value: '1' };
    update(initial.field, initial.value);
    return () => {
      if (pay.disabled || locked || state.pending || !root.isConnected) return null;
      const q = quote(rate, remaining, 'amount', amount.value);
      if (q.error || q.count !== Number(digits(qty.value))) return null;
      return { ...q, rate, paid: state.paid };
    };
  }

  function solar(frequency, price, total, ar) {
    const periods = {
      monthly: ['Nombre de mois', 'عدد الأشهر', '1 mois', 'شهر واحد'],
      weekly: ['Semaines', 'عدد الأسابيع', '1 semaine', 'أسبوع واحد', 4, '4 semaines', '4 أسابيع'],
      daily: ['Jours', 'عدد الأيام', '1 jour', 'يوم واحد', 30, '30 jours', '30 يومًا'],
    };
    const row = periods[frequency] || periods.monthly;
    return {
      rate: cents(Math.round(price)),
      total,
      label: ar ? row[1] : row[0],
      single: ar ? row[3] : row[2],
      shortcut: row[4],
      shortLabel: ar ? row[6] : row[5],
    };
  }
  // Respect custom unit names. Only translate unmodified units from the existing catalogue.
  const units = new Map([
    ['pages demandées', 'عدد الصفحات'],
    ['paniers commandés', 'عدد السلال'],
    ['colis déposés', 'عدد الطرود'],
    ['heures de poste réservées', 'ساعات حجز المطبخ'],
    ['heures-place demandées', 'ساعات الوقوف'],
    ['journées de centrale', 'أيام تأجير المحطة'],
    ['journées de chariot', 'أيام تأجير العربة'],
    ['m² à traiter', 'المساحة بالمتر المربع'],
    ['heures relevées au compteur', 'ساعات الاستعمال'],
    ['kg de charbon demandés', 'كمية الفحم بالكيلوغرام'],
    ['m² de panneaux demandés', 'مساحة الألواح بالمتر المربع'],
    ['pavés demandés', 'عدد بلاطات الرصف'],
    ['pirogues', 'عدد القوارب'],
    ['exploitations', 'عدد المزارع'],
  ]);
  function projectPlan(p, sim, ar) {
    const t = (fr, arabic) => (ar ? arabic : fr);
    const { model, values: v } = sim;
    const titles = {
      takaful: t('Cotisations Takaful', 'اشتراكات التكافل'),
      mobile: t('Paiements marchands', 'مدفوعات التجار'),
      subscription: t('Abonnements actifs', 'الاشتراكات النشطة'),
      service: t('Règlement des prestations', 'دفع مقابل الخدمات'),
      production: t('Vente des unités conformes', 'بيع الوحدات المطابقة'),
      delivery: t('Paiement à la livraison', 'الدفع عند الاستلام'),
    };
    const qr = model === 'mobile';
    const label = qr
      ? t('Transactions', 'عدد العمليات')
      : model === 'takaful'
        ? p.cover?.unit || t('Exploitations', 'عدد المزارع')
        : sim.inputs[0][1];
    return {
      title: titles[model],
      activity: [model, p.workflow?.unit || p.cover?.unit],
      label: ar && units.has(label) ? units.get(label) : label,
      rate: cents(qr ? v.ticket : p.params.price),
      total: sim.billable,
      blocked:
        qr && !v.connected ? t('Hors ligne · paiement indisponible', 'الشبكة منقطعة، الدفع غير متاح') : '',
    };
  }

  function mountProject(root, session, plan, ar) {
    const t = (fr, arabic) => (ar ? arabic : fr);
    const signature = JSON.stringify([plan.activity, plan.rate, plan.total]);
    if (session.signature !== signature)
      Object.assign(session, { signature, paid: 0, last: null, draft: null });
    root.innerHTML = `<div class="eyebrow">${t('Portefeuille mobile • simulation', 'المحفظة الهاتفية • محاكاة')}</div>
      <h3></h3>
      <div class="mr-pair">
        <label>${t('Portefeuille', 'المحفظة')}
          <select data-wallet><option>Bankily</option><option>Masrivi</option><option>Sedad</option><option>Click</option></select>
        </label>
        <label>${t('Téléphone fictif', 'رقم تجريبي')}<input type="tel" dir="ltr" autocomplete="off" placeholder="XX XX XX XX"></label>
      </div>
      <div id="projectQuote" data-draft></div>
      <div class="mr-summary" role="status">
        <div><span>${t('Quantité réglée', 'الكمية المسدّدة')}</span><b dir="ltr"></b></div>
        <progress></progress>
        <div><span>${t('Total réglé', 'المبلغ المسدّد')}</span><b dir="ltr"></b></div>
        <div><span>${t('Reste à payer', 'المتبقي للسداد')}</span><b dir="ltr"></b></div>
        <div data-receipt></div>
      </div>
      <button type="button" class="primary" data-confirm><i class="fa-solid fa-wallet"></i>${t('Payer (simulation)', 'ادفع (محاكاة)')}</button>
      <button type="button" data-clear>${t('Réinitialiser les paiements', 'تصفير الدفعات التجريبية')}</button>`;
    const find = (sel) => root.querySelector(sel);
    find('h3').textContent = plan.title;
    const wallet = find('select'),
      pay = find('[data-confirm]'),
      reset = find('[data-clear]');
    wallet.value = session.wallet || 'Bankily';
    wallet.onchange = () => {
      session.wallet = wallet.value;
    };
    function render() {
      const read = calculator(find('[data-draft]'), pay, plan, session, ar);
      const { paid, last } = session;
      const stats = root.querySelectorAll('.mr-summary b');
      stats[0].textContent = number.format(paid) + ' / ' + number.format(plan.total);
      stats[1].textContent = money(paid * plan.rate);
      stats[2].textContent = money((plan.total - paid) * plan.rate);
      find('progress').max = plan.total || 1;
      find('progress').value = paid;
      find('[data-receipt]').textContent = last
        ? t('Dernier paiement simulé', 'آخر دفعة تجريبية') + ' · ' + last.wallet + ' · ' + money(last.amount)
        : t('Aucun paiement enregistré.', 'لم تُسجّل أي دفعة.');
      reset.hidden = !paid;
      pay.onclick = () => {
        if (!confirmQuote(session, plan, read())) return;
        session.last.wallet = wallet.value;
        render();
      };
    }
    reset.onclick = () => {
      Object.assign(session, { paid: 0, last: null, draft: null });
      render();
    };
    render();
  }

  const api = { quote, confirmQuote, calculator, solar, projectPlan, mountProject };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else window.MachrouiPayment = api;
})();
