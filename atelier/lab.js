(function (root) {
  'use strict';
  const common = typeof module !== 'undefined' && module.exports;
  const M = common ? require('./model') : root.ResearchModel;
  const E = common ? require('../engine') : root.PaygEngine;
  const moneyKeys = {
    units: ['Volume annuel', 'الحجم السنوي'],
    price: ['Prix unitaire', 'سعر الوحدة'],
    cost: ['Coût unitaire', 'التكلفة للوحدة'],
    fixed: ['Charges fixes', 'التكاليف الثابتة'],
    investment: ['Investissement', 'الاستثمار'],
    growth: ['Croissance', 'النمو', '%'],
    discount: ['Actualisation', 'الخصم', '%'],
    frequency: ['Fréquence des sinistres', 'تواتر المطالبات', '%'],
    payout: ['Indemnité', 'التعويض'],
    working: ['BFR', 'احتياج رأس المال العامل'],
    salvage: ['Valeur résiduelle', 'القيمة المتبقية'],
    tax: ['Impôt', 'الضريبة', '%'],
    inflation: ['Inflation', 'التضخم', '%'],
    loss: ['Impayés', 'التعثر', '%'],
    borrowing: ['Emprunt', 'الاقتراض', '%'],
    interest: ['Intérêt', 'الفائدة', '%'],
    term: ['Durée du prêt', 'مدة القرض', 'ans'],
    distribution: ['Distribution', 'التوزيع'],
    staff: ['Personnel', 'الموظفون'],
    marketing: ['Marketing', 'التسويق'],
    systems: ['Systèmes', 'الأنظمة'],
    shock: ['Sensibilité', 'الحساسية', '%'],
    low: ['Baisse', 'انخفاض', '%'],
    high: ['Hausse', 'ارتفاع', '%'],
    market: ['Marché', 'حجم السوق', ''],
    share: ['Part de marché', 'الحصة السوقية', '%'],
  };
  const defaults = { equipment: 0, demand: 0, loss: 0, exchange: 0, imported: 50, outage: 0 };
  function project(p, solar, values = {}) {
    const shock = { ...defaults, ...values };
    const factor = 1 + (shock.exchange * shock.imported) / 10000,
      volume = (1 - shock.demand / 100) * (1 - shock.outage / 365);
    let initial, npv, irr, paybackMonths, annual, discountPct, volume1, unitPrice;
    if (p.kind === 'solar') {
      const g = { ...solar.g },
        s = { ...solar.sc.central };
      for (const key of ['capex_it', 'capex_tools', 'capex_vehicles', 'capex_stock'])
        g[key] *= factor * (1 + shock.equipment / 100);
      s.clients1 *= volume;
      const r = E.runScenario(g, s, {
        defaultRate: Math.min(100, s.defaultRate + shock.loss),
        costFactor: factor * (1 + shock.equipment / 100),
      });
      initial = -r.flows[0];
      ({ npv, irr, paybackMonths } = r);
      annual = Array.from({ length: 5 }, (_, y) =>
        r.flows.slice(1 + 12 * y, 13 + 12 * y).reduce((n, v) => n + v, 0),
      );
      discountPct = s.discount;
      volume1 = s.clients1;
      unitPrice = r.unit.price;
    } else {
      const a = p.params,
        b = M.plan(p);
      const params = {
        ...a,
        investment: a.investment * (1 + shock.equipment / 100) * factor,
        cost: a.cost * factor,
        units: Math.round(a.units * volume),
      };
      const plan = { ...b, loss: Math.min(100, b.loss + shock.loss) };
      const r = M.projection({ ...p, params, plan });
      ({ initial, npv, irr } = r);
      paybackMonths = r.payback;
      annual = r.years;
      discountPct = params.discount;
      volume1 = r.units;
      unitPrice = params.price;
    }
    return {
      initial,
      npv,
      irr,
      paybackMonths,
      pi: initial > 0 ? 1 + npv / initial : null,
      annual,
      discountPct,
      volume: volume1,
      unitPrice,
    };
  }
  function context(p, solar, lang, count) {
    const label = M.labelsFor(p, lang);
    const { annual, ...result } = project(p, solar);
    const context = {
      kind: p.kind,
      ...result,
      stressNPV: project(p, solar, { demand: 30 }).npv,
      surveyCount: count,
      target: p.sample,
    };
    for (const key of ['title', 'offer', 'problem', 'risk', 'audience'])
      context[key] = String(label[key] || p[key]).slice(0, 700);
    return context;
  }
  // A citation belongs to one input value. A changed value must be checked again.
  function register(p, solar, lang) {
    const rows = [];
    function add(key, label, value, unit, source) {
      const proof = p.proofs?.[key];
      const changed = !!proof && proof.value !== value;
      const status = !Number.isFinite(value) || changed ? 'check' : proof?.status || 'estimate';
      rows.push({ key, label, value, unit, status, changed, source: proof?.source || source || '' });
    }
    if (p.kind === 'solar') {
      for (const [key, item] of Object.entries(E.GLOBAL_DEFAULTS)) {
        if (typeof solar.g[key] !== 'number') continue;
        add(key, item[lang], solar.g[key], item.unit, item.type === 'externe' ? item.source : '');
      }
      for (const scenario of ['central', 'prudent', 'dynamique'])
        for (const [key, fr, ar, unit] of E.SCENARIO_FIELDS)
          add(
            scenario + '_' + key,
            E.SCENARIO_NAMES[scenario][lang] + ' · ' + (lang === 'ar' ? ar : fr),
            solar.sc[scenario][key],
            unit,
          );
    } else {
      for (const [key, [fr, ar, unit]] of Object.entries(moneyKeys)) {
        const val = p.params[key] ?? M.plan(p)[key];
        if (val !== undefined) add(key, lang === 'ar' ? ar : fr, val, unit ?? (key === 'units' ? '' : 'MRU'));
      }
    }
    return rows;
  }
  const api = { defaults, project, context, register };
  if (common) module.exports = api;
  else root.MachrouiLab = api;
})(globalThis);
