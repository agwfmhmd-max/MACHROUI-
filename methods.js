/* =====================================================================
 * methods.js — « Méthodes » : analyse PESTEL + sensibilité / chocs (stress tests)
 * Module additionnel : ne modifie ni le moteur, ni les autres modules.
 *  - PESTEL : analyse qualitative (notes modifiables, mémorisées localement)
 *  - Sensibilité : chaque hypothèse varie de ± p % ; VAN recalculée par PaygEngine.runScenario
 *  - Chocs : scénarios de crise prédéfinis + choc personnalisé, appliqués au scénario choisi
 * Toutes les valeurs chiffrées proviennent du même moteur que les autres modules (type : simulation).
 * ===================================================================== */
(function () {
  'use strict';
  const E = window.PaygEngine;
  if (!E) return;
  const $ = (id) => document.getElementById(id);
  const lang = () => (typeof currentLang !== 'undefined' ? currentLang : 'fr');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const formats = new Map();
  const nf = (x,d=0) => {
    if(x==null||!isFinite(x))return '—';
    const decimals=d||0;
    if(!formats.has(decimals))formats.set(decimals,new Intl.NumberFormat('fr-FR',{minimumFractionDigits:decimals, maximumFractionDigits:decimals}));
    return formats.get(decimals).format(x);
  };
  const mm = (x) => (x == null || !isFinite(x) ? '—' : (x >= 0 ? '+' : '−') + nf(Math.abs(x) / 1e6, 2) + ' M');
  const LS_P = 'payg_pestel_v1', LS_U = 'payg_methods_ui_v1';
  const SC_KEYS = ['prudent', 'central', 'dynamique'];

  /* ------------------------------------------------------------------ */
  /* 1. PESTEL — contenu (analyse qualitative ; note : −3 menace forte … +3 opportunité forte) */
  /* ------------------------------------------------------------------ */
  const PESTEL = [
    { id: 'P', fr: 'Politique', ar: 'السياسي', icon: 'fa-landmark', color: '#3b82f6', items: [
      { id: 'P1', s: 2, fr: 'Priorité publique à l’accès à l’énergie et au développement des énergies renouvelables (stratégies nationales d’électrification, programmes ruraux).', ar: 'أولوية السياسات العمومية لتعميم الوصول إلى الطاقة وتطوير الطاقات المتجددة (استراتيجيات وطنية للكهربة وبرامج ريفية).', link: 'Demande · subvention', linkAr: 'الطلب · المنحة' },
      { id: 'P2', s: 2, fr: 'Appui possible des bailleurs et partenaires au développement (subventions, garanties, lignes de refinancement) — non acquis, d’où l’hypothèse « subvention » du modèle.', ar: 'دعم محتمل من الجهات المانحة والشركاء (منح، ضمانات، خطوط تمويل) — غير مؤكد، ولذلك يعامل كفرضية «منحة» في النموذج.', link: 'Subvention · besoin de financement', linkAr: 'المنحة · الحاجة للتمويل' },
      { id: 'P3', s: -1, fr: 'Risque de changement de politique fiscale, douanière ou tarifaire sur les équipements solaires et l’énergie (à suivre : lois de finances).', ar: 'مخاطر تغيّر السياسة الجبائية أو الجمركية أو التعريفية على المعدات الشمسية والطاقة (متابعة قوانين المالية).', link: 'Coût d’achat du kit · impôt', linkAr: 'تكلفة شراء النظام · الضريبة' }
    ] },
    { id: 'E', fr: 'Économique', ar: 'الاقتصادي', icon: 'fa-coins', color: '#f59e0b', items: [
      { id: 'E1', s: -2, fr: 'Pouvoir d’achat limité et revenus irréguliers des ménages ruraux et du secteur informel : risque d’impayés et plafond de prix.', ar: 'محدودية القدرة الشرائية وعدم انتظام دخل الأسر الريفية والقطاع غير المهيكل: خطر التعثر وسقف للأسعار.', link: 'Taux d’impayés · prix', linkAr: 'نسبة التعثر · السعر' },
      { id: 'E2', s: -2, fr: 'Dépendance aux importations et au taux de change (MRU / USD) : le coût d’achat des kits peut augmenter.', ar: 'الاعتماد على الاستيراد وسعر الصرف (أوقية / دولار): قد ترتفع تكلفة شراء الأنظمة.', link: 'Coût d’achat du kit', linkAr: 'تكلفة شراء النظام' },
      { id: 'E3', s: 2, fr: 'Faible bancarisation et faible accès au crédit formel : le paiement échelonné (PAYG) répond à un besoin non couvert.', ar: 'ضعف الشمول المصرفي ومحدودية الوصول إلى القرض الرسمي: الدفع بالتقسيط (PAYG) يلبّي حاجة غير مغطاة.', link: 'Demande · clients année 1', linkAr: 'الطلب · عملاء السنة 1' },
      { id: 'E4', s: -1, fr: 'Coût du refinancement et de l’argent élevé ; inflation possible sur les coûts d’exploitation.', ar: 'ارتفاع تكلفة إعادة التمويل والمال؛ واحتمال تضخم في تكاليف التشغيل.', link: 'Coût de financement · taux d’actualisation · coûts opérationnels', linkAr: 'تكلفة التمويل · معدل الخصم · التكاليف التشغيلية' }
    ] },
    { id: 'S', fr: 'Socioculturel', ar: 'الاجتماعي والثقافي', icon: 'fa-people-group', color: '#10b981', items: [
      { id: 'S1', s: 2, fr: 'Forte diffusion du téléphone mobile et des portefeuilles de paiement mobile (Bankily, Masrivi, Sedad, Click) : le paiement à distance est déjà dans les usages.', ar: 'انتشار واسع للهاتف المحمول ومحافظ الدفع عبر الهاتف (بنكيلي، مصرفي، سداد، كليك): الدفع عن بعد ضمن العادات القائمة.', link: 'Paiement mobile · commission', linkAr: 'الدفع عبر الهاتف · العمولة' },
      { id: 'S2', s: 2, fr: 'Besoins quotidiens non couverts (éclairage, recharge, télévision, ventilation, froid) et habitat dispersé, loin du réseau électrique.', ar: 'حاجات يومية غير مغطاة (إنارة، شحن، تلفاز، تهوية، تبريد) وسكن متفرق بعيد عن الشبكة الكهربائية.', link: 'Intérêt PAYG (enquête)', linkAr: 'الاهتمام بـ PAYG (الاستبيان)' },
      { id: 'S3', s: -1, fr: 'Prudence face à l’endettement et attentes éthiques / religieuses : l’offre doit rester transparente (prix total décomposé, sans frais cachés).', ar: 'الحذر من الاستدانة وتوقعات أخلاقية / دينية: يجب أن يبقى العرض شفافًا (سعر إجمالي مفصّل، بلا رسوم خفية).', link: 'Prix total · conversion « peut-être »', linkAr: 'السعر الإجمالي · تحويل «ربما»' }
    ] },
    { id: 'T', fr: 'Technologique', ar: 'التكنولوجي', icon: 'fa-microchip', color: '#a855f7', items: [
      { id: 'T1', s: 2, fr: 'Baisse continue du coût des panneaux solaires et des batteries au lithium : amélioration possible de la marge ou du prix.', ar: 'الانخفاض المستمر في تكلفة الألواح الشمسية وبطاريات الليثيوم: إمكانية تحسين الهامش أو السعر.', link: 'Coût d’achat du kit', linkAr: 'تكلفة شراء النظام' },
      { id: 'T2', s: 1, fr: 'Verrouillage à distance (IoT / GSM) et scoring : technologie éprouvée ailleurs, qui réduit le risque d’impayé.', ar: 'القفل عن بعد (إنترنت الأشياء / GSM) والتنقيط الائتماني: تقنية مجرّبة في بلدان أخرى تقلّل خطر التعثر.', link: 'Taux d’impayés · équipement IoT', linkAr: 'نسبة التعثر · جهاز IoT' },
      { id: 'T3', s: -1, fr: 'Couverture réseau mobile inégale et rareté des techniciens qualifiés pour l’installation et le SAV.', ar: 'تغطية شبكة الهاتف غير متساوية وندرة التقنيين المؤهلين للتركيب وخدمة ما بعد البيع.', link: 'Coût de suivi client · coûts fixes', linkAr: 'تكلفة المتابعة · التكاليف الثابتة' }
    ] },
    { id: 'En', fr: 'Environnemental', ar: 'البيئي', icon: 'fa-sun', color: '#06b6d4', items: [
      { id: 'En1', s: 3, fr: 'Ensoleillement très élevé sur l’essentiel du territoire : ressource abondante, production solaire fiable.', ar: 'إشعاع شمسي مرتفع جدًا على معظم التراب الوطني: مورد وفير وإنتاج شمسي موثوق.', link: 'Faisabilité technique', linkAr: 'الجدوى التقنية' },
      { id: 'En2', s: 2, fr: 'Substitution du kérosène, des bougies et des groupes électrogènes diesel : économies pour le client et baisse des émissions.', ar: 'الاستغناء عن الكيروسين والشموع ومولدات الديزل: توفير للعميل وانخفاض في الانبعاثات.', link: 'Proposition de valeur', linkAr: 'القيمة المقترحة' },
      { id: 'En3', s: -1, fr: 'Chaleur, sable et vent : usure accélérée des équipements ; fin de vie des batteries et déchets électroniques à organiser (collecte, recyclage).', ar: 'الحرارة والرمال والرياح: تآكل أسرع للمعدات؛ ويجب تنظيم نهاية عمر البطاريات والنفايات الإلكترونية (جمع وتدوير).', link: 'Maintenance · assurance', linkAr: 'الصيانة · التأمين' }
    ] },
    { id: 'L', fr: 'Légal', ar: 'القانوني', icon: 'fa-scale-balanced', color: '#ec4899', items: [
      { id: 'L1', s: -2, fr: 'Statut de l’activité : la vente à crédit avec frais peut être requalifiée en activité de crédit ou de paiement (agrément BCM / partenariat avec un établissement agréé) — à vérifier.', ar: 'وضعية النشاط: البيع بالتقسيط مع رسوم قد يُكيَّف كنشاط ائتماني أو دفع (ترخيص البنك المركزي / شراكة مع مؤسسة مرخّصة) — يلزم التحقق.', link: 'Faisabilité juridique', linkAr: 'الجدوى القانونية' },
      { id: 'L2', s: -1, fr: 'Protection du consommateur et des données personnelles (scoring, géolocalisation, clauses de verrouillage) : conformité et clarté contractuelle nécessaires.', ar: 'حماية المستهلك والمعطيات الشخصية (التنقيط، تحديد الموقع، بنود القفل): تلزم المطابقة ووضوح العقود.', link: 'Contrat · scoring', linkAr: 'العقد · التنقيط' },
      { id: 'L3', s: -1, fr: 'Micro-assurance : nécessite un assureur agréé partenaire ; régime fiscal et douanier des équipements solaires à confirmer (le modèle retient un impôt de 25 %).', ar: 'التأمين الصغير: يتطلب شريكًا مؤمّنًا مرخّصًا؛ والنظام الجبائي والجمركي للمعدات الشمسية يحتاج إلى تأكيد (النموذج يعتمد ضريبة 25 %).', link: 'Prime d’assurance · impôt', linkAr: 'قسط التأمين · الضريبة' }
    ] }
  ];
  const SCORE_LABELS = { '-3': ['Menace forte', 'تهديد قوي'], '-2': ['Menace moyenne', 'تهديد متوسط'], '-1': ['Menace faible', 'تهديد ضعيف'], '0': ['Neutre', 'محايد'], '1': ['Opportunité faible', 'فرصة ضعيفة'], '2': ['Opportunité moyenne', 'فرصة متوسطة'], '3': ['Opportunité forte', 'فرصة قوية'] };

  function loadJSON(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  let pestelOv = loadJSON(LS_P, {});
  const ui = Object.assign({ scenario: null, absorb: true, pct: 20, custom: { clients: -30, price: 0, kitcost: 10, default: 50, opex: 10, discount: 2, funding: 3, growth: 0 } }, loadJSON(LS_U, {}));
  ui.custom = Object.assign({ clients: -30, price: 0, kitcost: 10, default: 50, opex: 10, discount: 2, funding: 3, growth: 0 }, ui.custom || {});
  const score = (it) => (pestelOv[it.id] != null ? pestelOv[it.id] : it.s);

  function pestelData() {
    return PESTEL.map((d) => {
      const rows = d.items.map((it) => ({ id: it.id, fr: it.fr, ar: it.ar, link: it.link, linkAr: it.linkAr, score: score(it) }));
      const avg = rows.reduce((a, r) => a + r.score, 0) / rows.length;
      return { id: d.id, fr: d.fr, ar: d.ar, color: d.color, icon: d.icon, rows, avg };
    });
  }

  /* ------------------------------------------------------------------ */
  /* 2. Moteur d'analyse : sensibilité, seuils, chocs                    */
  /* ------------------------------------------------------------------ */
  const CAPEX_KEYS = E.CAPEX_ITEMS.map((x) => x[0]);
  const FIXED_KEYS = E.FIXED_ITEMS.map((x) => x[0]);
  const sumKeys = (g, ks) => ks.reduce((a, k) => a + (g[k] || 0), 0);

  function applyMods(state, key, mods) {
    const g = Object.assign({}, state.g), s = Object.assign({}, state.sc[key]);
    (mods || []).forEach((m) => {
      const o = m.t === 'g' ? g : s;
      (m.ks || [m.k]).forEach((k) => { const b = Number(o[k]) || 0; o[k] = m.m === 'mul' ? b * m.v : m.m === 'add' ? b + m.v : m.v; });
    });
    s.tenure = Math.max(1, Math.round(s.tenure));
    s.defaultRate = Math.min(100, Math.max(0, s.defaultRate));
    ['clients1', 'cashPrice', 'costRatio', 'opexMult', 'discount', 'insRate'].forEach((k) => { s[k] = Math.max(0, s[k]); });
    s.growth = Math.max(-90, s.growth);
    g.funding_rate = Math.max(0, g.funding_rate); g.servicing = Math.max(0, g.servicing);
    g.deposit_pct = Math.min(90, Math.max(0, g.deposit_pct));
    return { g, s };
  }
  function runMods(state, key, mods) {
    const x = applyMods(state, key, mods);
    try { return { r: E.runScenario(x.g, x.s), g: x.g, s: x.s }; } catch (e) { return { r: null, g: x.g, s: x.s }; }
  }
  function metrics(r) {
    if (!r) return null;
    return { npv: r.npv, irr: r.irr, pb: r.paybackMonths, be: r.breakEvenClients, fund: r.fundingNeed, net: r.totals.netResult, cash: r.totals.cash };
  }

  // Facteurs de sensibilité : f = variation relative signée (ex. +0,2 = +20 %)
  const DRIVERS = [
    { id: 'clients1', fr: 'Nouveaux clients (année 1)', ar: 'عملاء جدد (السنة 1)', unit: 'clients', val: (g, s) => s.clients1, mods: (f) => [{ t: 's', k: 'clients1', m: 'mul', v: 1 + f }], solve: true },
    { id: 'growth', fr: 'Croissance annuelle (± points)', ar: 'النمو السنوي (± نقاط)', unit: '%', val: (g, s) => s.growth, mods: (f) => [{ t: 's', k: 'growth', m: 'add', v: f * 25 }], solve: false },
    { id: 'cashPrice', fr: 'Prix comptant moyen du kit', ar: 'متوسط السعر النقدي للنظام', unit: 'MRU', val: (g, s) => s.cashPrice, mods: (f) => [{ t: 's', k: 'cashPrice', m: 'mul', v: 1 + f }], solve: true },
    { id: 'costRatio', fr: 'Coût d’achat du kit (% du prix)', ar: 'تكلفة شراء النظام (% من السعر)', unit: '%', val: (g, s) => s.costRatio, mods: (f) => [{ t: 's', k: 'costRatio', m: 'mul', v: 1 + f }], solve: true },
    { id: 'defaultRate', fr: 'Taux d’impayés', ar: 'نسبة التعثر', unit: '%', val: (g, s) => s.defaultRate, mods: (f) => [{ t: 's', k: 'defaultRate', m: 'mul', v: 1 + f }], solve: true },
    { id: 'tenure', fr: 'Durée de financement', ar: 'مدة التمويل', unit: 'mois', val: (g, s) => s.tenure, mods: (f) => [{ t: 's', k: 'tenure', m: 'mul', v: 1 + f }], solve: false },
    { id: 'insRate', fr: 'Prime d’assurance', ar: 'قسط التأمين', unit: '%', val: (g, s) => s.insRate, mods: (f) => [{ t: 's', k: 'insRate', m: 'mul', v: 1 + f }], solve: false },
    { id: 'marginPct', fr: 'Marge visée', ar: 'الهامش المستهدف', unit: '%', val: (g, s) => s.marginPct, mods: (f) => [{ t: 's', k: 'marginPct', m: 'mul', v: 1 + f }], solve: false },
    { id: 'opexMult', fr: 'Coefficient des coûts opérationnels', ar: 'معامل التكاليف التشغيلية', unit: '×', val: (g, s) => s.opexMult, mods: (f) => [{ t: 's', k: 'opexMult', m: 'mul', v: 1 + f }], solve: true },
    { id: 'discount', fr: 'Taux d’actualisation', ar: 'معدل الخصم', unit: '%', val: (g, s) => s.discount, mods: (f) => [{ t: 's', k: 'discount', m: 'mul', v: 1 + f }], solve: true },
    { id: 'servicing', fr: 'Coût de suivi client', ar: 'تكلفة متابعة العميل', unit: 'MRU/mois', val: (g, s) => g.servicing, mods: (f) => [{ t: 'g', k: 'servicing', m: 'mul', v: 1 + f }], solve: false },
    { id: 'funding_rate', fr: 'Coût de financement', ar: 'تكلفة التمويل', unit: '%', val: (g, s) => g.funding_rate, mods: (f) => [{ t: 'g', k: 'funding_rate', m: 'mul', v: 1 + f }], solve: false },
    { id: 'deposit_pct', fr: 'Acompte initial', ar: 'الدفعة المقدمة', unit: '%', val: (g, s) => g.deposit_pct, mods: (f) => [{ t: 'g', k: 'deposit_pct', m: 'mul', v: 1 + f }], solve: false },
    { id: 'commission_pct', fr: 'Commission du paiement mobile', ar: 'عمولة الدفع عبر الهاتف', unit: '%', val: (g, s) => g.commission_pct, mods: (f) => [{ t: 'g', k: 'commission_pct', m: 'mul', v: 1 + f }], solve: false },
    { id: 'fixedTotal', fr: 'Coûts fixes annuels (total)', ar: 'التكاليف الثابتة السنوية (المجموع)', unit: 'MRU/an', val: (g, s) => sumKeys(g, FIXED_KEYS), mods: (f) => [{ t: 'g', ks: FIXED_KEYS, m: 'mul', v: 1 + f }], solve: true },
    { id: 'capexTotal', fr: 'Investissement initial (CAPEX)', ar: 'الاستثمار الأولي', unit: 'MRU', val: (g, s) => sumKeys(g, CAPEX_KEYS), mods: (f) => [{ t: 'g', ks: CAPEX_KEYS, m: 'mul', v: 1 + f }], solve: true }
  ];

  function solveZero(state, key, d, baseNpv) {
    const npvAt = (f) => { const x = runMods(state, key, d.mods(f)); return x.r ? x.r.npv : NaN; };
    const lo = -0.95, hi = 4, N = 95, roots = [];
    let pf = lo, pv = npvAt(lo);
    for (let i = 1; i <= N; i++) {
      const f = lo + ((hi - lo) * i) / N, v = npvAt(f);
      if (isFinite(pv) && isFinite(v) && pv * v < 0) {
        let a = pf, b = f, va = pv;
        for (let k = 0; k < 40; k++) { const m = (a + b) / 2, vm = npvAt(m); if (va * vm <= 0) b = m; else { a = m; va = vm; } }
        roots.push((a + b) / 2);
      }
      pf = f; pv = v;
    }
    if (!roots.length) return null;
    roots.sort((x, y) => Math.abs(x) - Math.abs(y));
    const f = roots[0], x = runMods(state, key, d.mods(f));
    return { f, value: d.val(x.g, x.s) };
  }

  function sensitivity(state, key, pct) {
    const p = pct / 100, base = runMods(state, key, []);
    if (!base.r) return null;
    const bm = metrics(base.r);
    const rows = DRIVERS.map((d) => {
      const lo = runMods(state, key, d.mods(-p)), hi = runMods(state, key, d.mods(p));
      const mlo = metrics(lo.r), mhi = metrics(hi.r);
      const z = d.solve ? solveZero(state, key, d, bm.npv) : null;
      return { id: d.id, fr: d.fr, ar: d.ar, unit: d.unit, base: d.val(base.g, base.s), vLo: d.val(lo.g, lo.s), vHi: d.val(hi.g, hi.s), lo: mlo, hi: mhi, dLo: mlo.npv - bm.npv, dHi: mhi.npv - bm.npv, swing: Math.abs(mhi.npv - mlo.npv), zero: z };
    }).sort((a, b) => b.swing - a.swing);
    return { base: bm, rows, pct };
  }

  const SHOCKS = [
    { id: 'default', pf: 1, fr: 'Choc d’impayés : taux × 2', ar: 'صدمة تعثر: النسبة × 2', mods: [{ t: 's', k: 'defaultRate', m: 'mul', v: 2 }] },
    { id: 'demand', fr: 'Choc de demande : −40 % de nouveaux clients', ar: 'صدمة طلب: −40 % من العملاء الجدد', mods: [{ t: 's', k: 'clients1', m: 'mul', v: 0.6 }] },
    { id: 'kit', pf: 1, fr: 'Choc d’achat / change : coût du kit +20 %', ar: 'صدمة شراء / صرف: تكلفة النظام +20 %', mods: [{ t: 's', k: 'costRatio', m: 'mul', v: 1.2 }] },
    { id: 'price', pf: 0.85, always: true, fr: 'Pression concurrentielle : prix de vente −15 % (coûts inchangés)', ar: 'ضغط المنافسة: سعر البيع −15 % (التكاليف ثابتة)', mods: [] },
    { id: 'rates', pf: 1, fr: 'Choc de taux : actualisation +5 pts, financement +5 pts', ar: 'صدمة فائدة: الخصم +5 نقاط، التمويل +5 نقاط', mods: [{ t: 's', k: 'discount', m: 'add', v: 5 }, { t: 'g', k: 'funding_rate', m: 'add', v: 5 }] },
    { id: 'opex', pf: 1, fr: 'Choc de coûts : exploitation +30 %, suivi client +30 %', ar: 'صدمة تكاليف: التشغيل +30 %، المتابعة +30 %', mods: [{ t: 's', k: 'opexMult', m: 'mul', v: 1.3 }, { t: 'g', k: 'servicing', m: 'mul', v: 1.3 }] },
    { id: 'growth', fr: 'Croissance nulle (pas de progression des ventes)', ar: 'نمو معدوم (لا تطور في المبيعات)', mods: [{ t: 's', k: 'growth', m: 'set', v: 0 }] },
    { id: 'grant', fr: 'Perte de la subvention (don non obtenu)', ar: 'فقدان المنحة (عدم الحصول عليها)', mods: [{ t: 's', k: 'grant', m: 'set', v: 0 }] },
    { id: 'combo', pf: 1, fr: 'Stress test combiné : impayés ×2, clients −30 %, coût kit +15 %, exploitation +20 %', ar: 'اختبار ضغط مركّب: تعثر ×2، عملاء −30 %، تكلفة النظام +15 %، تشغيل +20 %', mods: [{ t: 's', k: 'defaultRate', m: 'mul', v: 2 }, { t: 's', k: 'clients1', m: 'mul', v: 0.7 }, { t: 's', k: 'costRatio', m: 'mul', v: 1.15 }, { t: 's', k: 'opexMult', m: 'mul', v: 1.2 }] }
  ];
  const CUSTOM_FIELDS = [
    { k: 'clients', fr: 'Nouveaux clients (%)', ar: 'العملاء الجدد (%)', mod: (v) => ({ t: 's', k: 'clients1', m: 'mul', v: 1 + v / 100 }) },
    { k: 'price', fr: 'Prix de vente au client (%)', ar: 'سعر البيع للعميل (%)', mod: null },
    { k: 'kitcost', fr: 'Coût d’achat du kit (%)', ar: 'تكلفة شراء النظام (%)', mod: (v) => ({ t: 's', k: 'costRatio', m: 'mul', v: 1 + v / 100 }) },
    { k: 'default', fr: 'Taux d’impayés (%)', ar: 'نسبة التعثر (%)', mod: (v) => ({ t: 's', k: 'defaultRate', m: 'mul', v: 1 + v / 100 }) },
    { k: 'opex', fr: 'Coûts d’exploitation (%)', ar: 'تكاليف التشغيل (%)', mod: (v) => ({ t: 's', k: 'opexMult', m: 'mul', v: 1 + v / 100 }) },
    { k: 'discount', fr: 'Taux d’actualisation (+ points)', ar: 'معدل الخصم (+ نقاط)', mod: (v) => ({ t: 's', k: 'discount', m: 'add', v }) },
    { k: 'funding', fr: 'Coût de financement (+ points)', ar: 'تكلفة التمويل (+ نقاط)', mod: (v) => ({ t: 'g', k: 'funding_rate', m: 'add', v }) },
    { k: 'growth', fr: 'Croissance annuelle (+ points)', ar: 'النمو السنوي (+ نقاط)', mod: (v) => ({ t: 's', k: 'growth', m: 'add', v }) }
  ];
  const customMods = () => CUSTOM_FIELDS.filter((f) => f.mod).map((f) => f.mod(Number(ui.custom[f.k]) || 0));

  // Choc avec prix de vente figé : le moteur fixe le prix « coût + marge » ; ici la marge absorbe le choc (prix = prix de base × pf)
  function runFrozen(state, key, mods, pf) {
    const x0 = applyMods(state, key, []), x = applyMods(state, key, mods);
    const target = E.buildPrice(E.priceParams(x0.g, x0.s, true)).total * pf;
    const pr = E.buildPrice(E.priceParams(x.g, x.s, true)), c = x.g.commission_pct / 100, c0 = pr.costs - pr.parts.commission;
    const den = c0 + target * c;
    if (isFinite(target) && den > 0) x.s.marginPct = ((target * (1 - c) - c0) / den) * 100;
    try { return E.runScenario(x.g, x.s); } catch (e) { return null; }
  }
  function runShock(state, key, mods, pf) { return pf != null && ui.absorb !== false ? runFrozen(state, key, mods, pf) : runMods(state, key, mods).r; }

  function shocks(state, key) {
    const base = metrics(runMods(state, key, []).r);
    if (!base) return null;
    const rows = SHOCKS.map((sh) => { const m = metrics(sh.always ? runFrozen(state, key, sh.mods, sh.pf) : runShock(state, key, sh.mods, sh.pf)); return { id: sh.id, fr: sh.fr, ar: sh.ar, m, dNpv: m.npv - base.npv, ok: m.npv >= 0 }; });
    const pp = (Number(ui.custom.price) || 0), cm = metrics(runShock(state, key, customMods(), 1 + pp / 100));
    return { base, rows, custom: { m: cm, dNpv: cm.npv - base.npv, ok: cm.npv >= 0 } };
  }

  /* ------------------------------------------------------------------ */
  /* 3. Textes                                                           */
  /* ------------------------------------------------------------------ */
  const TX = {
    fr: {
      nav: '7. Méthodes (PESTEL · Sensibilité · Chocs)', tag: 'Méthodes', title: 'Méthodes d’analyse : PESTEL, sensibilité et chocs',
      desc: 'Deux méthodes complètent le modèle financier : l’analyse PESTEL (environnement externe du projet) et l’analyse de sensibilité / chocs (robustesse de la VAN face aux hypothèses). Les chiffres proviennent du même moteur que les modules 2 et 4.',
      pTitle: 'A. Analyse PESTEL — environnement externe du projet', pDesc: 'Analyse qualitative propre au contexte mauritanien. Chaque facteur reçoit une note de −3 (menace forte) à +3 (opportunité forte), modifiable par l’équipe et mémorisée sur cet appareil. Les points marqués « à vérifier » doivent être sourcés avant la soutenance.',
      pCols: ['Facteur', 'Lien avec le modèle', 'Note'], pAvg: 'Note moyenne', pChart: 'Note moyenne par dimension (−3 à +3)', pReset: 'Réinitialiser les notes',
      pRead: (best, worst, nOpp, nThr) => 'Lecture : ' + nOpp + ' facteur(s) favorable(s) contre ' + nThr + ' défavorable(s). Dimension la plus porteuse : ' + best + ' ; dimension la plus risquée : ' + worst + '. Les risques (impayés, change, cadre juridique) sont repris dans les chocs ci-dessous.',
      sTitle: 'B. Sensibilité du projet — quelle hypothèse pèse le plus sur la VAN ?', sDesc: 'Chaque hypothèse est modifiée seule, de − p % puis + p % (le reste est inchangé) ; la VAN est recalculée par le moteur. La colonne « Seuil VAN = 0 » donne la valeur de l’hypothèse à partir de laquelle le projet cesse de créer de la valeur.',
      scen: 'Scénario analysé', vari: 'Variation p', baseLbl: 'Cas de base', npv: 'VAN', irr: 'TRI', pb: 'Récupération', be: 'Seuil (clients/an)', fund: 'Besoin de financement', net: 'Résultat net 5 ans',
      sCols: ['Hypothèse', 'Valeur de base', 'Valeur −p %', 'VAN −p %', 'Valeur +p %', 'VAN +p %', 'Amplitude', 'Seuil VAN = 0'], sChart: 'Diagramme tornado — écart de VAN par rapport au cas de base (M MRU)', down: 'Variation à la baisse', up: 'Variation à la hausse',
      sRead: (a, b, c) => 'Lecture : les trois hypothèses les plus sensibles sont « ' + a + ' », « ' + b + ' » et « ' + c + ' ». Ce sont celles à sécuriser en priorité (contrats, données d’enquête, devis).', noZero: '—', same: 'aucun seuil dans la plage testée',
      cTitle: 'C. Chocs et stress tests — le projet résiste-t-il à une crise ?', cDesc: 'Chaque choc est appliqué au scénario choisi. « Résiste » = VAN encore positive. Le dernier bloc permet de définir un choc personnalisé.',
      cCols: ['Choc', 'VAN après choc', 'Écart de VAN', 'TRI', 'Récupération', 'Seuil (clients/an)', 'Besoin de financement', 'Verdict'], resist: 'Résiste', fail: 'Ne résiste pas', cChart: 'VAN après choc (M MRU)',
      cuTitle: 'Choc personnalisé', cuDesc: 'Saisissez les variations (en % ou en points) ; le résultat se met à jour immédiatement.', cuReset: 'Remettre le choc par défaut', cuCols: ['Indicateur', 'Cas de base', 'Après choc', 'Écart'],
      cRead: (n, tot, w) => 'Lecture : le scénario résiste à ' + n + ' choc(s) sur ' + tot + ' ; le choc le plus destructeur est « ' + w + ' ».',
      absorb: 'Prix de vente figé : le client ne paie pas plus cher après le choc, c’est la marge de l’entreprise qui l’absorbe (cas le plus exigeant). Décoché : le moteur répercute les coûts dans le prix « coût + marge ».',
      note: 'Données de type « simulation » : résultats du moteur financier à partir des hypothèses du module 4 (modifiables) ; ils ne sont pas des prévisions. Le moteur fixe le prix par la méthode « coût + marge » : dans la sensibilité (B), une hausse de coût est donc en partie répercutée sur le prix.', months: 'mois', over60: '> 60 mois', clients: 'clients/an', na: '—'
    },
    ar: {
      nav: '7. المناهج (PESTEL · الحساسية · الصدمات)', tag: 'المناهج', title: 'مناهج التحليل: PESTEL والحساسية والصدمات',
      desc: 'منهجان يكمّلان النموذج المالي: تحليل PESTEL (البيئة الخارجية للمشروع) وتحليل الحساسية / الصدمات (متانة صافي القيمة الحالية أمام الفرضيات). الأرقام صادرة عن نفس المحرك المستعمل في الوحدتين 2 و4.',
      pTitle: 'أ. تحليل PESTEL — البيئة الخارجية للمشروع', pDesc: 'تحليل نوعي خاص بالسياق الموريتاني. يُمنح كل عامل درجة من −3 (تهديد قوي) إلى +3 (فرصة قوية)، يمكن للفريق تعديلها وتُحفظ على هذا الجهاز. النقاط المشار إليها «يلزم التحقق» يجب توثيقها قبل المناقشة.',
      pCols: ['العامل', 'الصلة بالنموذج', 'الدرجة'], pAvg: 'الدرجة المتوسطة', pChart: 'الدرجة المتوسطة لكل بُعد (−3 إلى +3)', pReset: 'إعادة تعيين الدرجات',
      pRead: (best, worst, nOpp, nThr) => 'القراءة: ' + nOpp + ' عامل(عوامل) إيجابية مقابل ' + nThr + ' سلبية. البُعد الأكثر دعمًا: ' + best + '؛ والأكثر خطرًا: ' + worst + '. تُعاد المخاطر (التعثر، الصرف، الإطار القانوني) في الصدمات أدناه.',
      sTitle: 'ب. حساسية المشروع — أي فرضية تؤثر أكثر في صافي القيمة الحالية؟', sDesc: 'تُعدَّل كل فرضية وحدها بمقدار −p % ثم +p % (والباقي ثابت) ويُعاد حساب VAN بواسطة المحرك. يعطي عمود «عتبة VAN = 0» قيمة الفرضية التي يتوقف عندها المشروع عن خلق القيمة.',
      scen: 'السيناريو المحلَّل', vari: 'نسبة التغيير p', baseLbl: 'الحالة الأساسية', npv: 'VAN', irr: 'TRI', pb: 'الاسترداد', be: 'العتبة (عملاء/سنة)', fund: 'الحاجة للتمويل', net: 'النتيجة الصافية 5 سنوات',
      sCols: ['الفرضية', 'القيمة الأساسية', 'القيمة −p %', 'VAN −p %', 'القيمة +p %', 'VAN +p %', 'السعة', 'عتبة VAN = 0'], sChart: 'مخطط تورنادو — فرق VAN عن الحالة الأساسية (مليون أوقية)', down: 'تغيير نحو الانخفاض', up: 'تغيير نحو الارتفاع',
      sRead: (a, b, c) => 'القراءة: أكثر ثلاث فرضيات حساسية هي «' + a + '» و«' + b + '» و«' + c + '». هي التي يجب تأمينها أولًا (عقود، بيانات الاستبيان، عروض أسعار).', noZero: '—', same: 'لا عتبة ضمن المجال المختبَر',
      cTitle: 'ج. الصدمات واختبارات الضغط — هل يصمد المشروع أمام أزمة؟', cDesc: 'تُطبَّق كل صدمة على السيناريو المختار. «يصمد» = VAN ما زالت موجبة. تتيح الكتلة الأخيرة تعريف صدمة مخصّصة.',
      cCols: ['الصدمة', 'VAN بعد الصدمة', 'فرق VAN', 'TRI', 'الاسترداد', 'العتبة (عملاء/سنة)', 'الحاجة للتمويل', 'الحكم'], resist: 'يصمد', fail: 'لا يصمد', cChart: 'VAN بعد الصدمة (مليون أوقية)',
      cuTitle: 'صدمة مخصّصة', cuDesc: 'أدخل التغييرات (بالنسبة المئوية أو بالنقاط)؛ تتحدث النتيجة فورًا.', cuReset: 'إعادة الصدمة الافتراضية', cuCols: ['المؤشر', 'الحالة الأساسية', 'بعد الصدمة', 'الفرق'],
      cRead: (n, tot, w) => 'القراءة: يصمد السيناريو أمام ' + n + ' صدمة من أصل ' + tot + '؛ وأشد الصدمات تدميرًا هي «' + w + '».',
      absorb: 'سعر البيع مجمّد: لا يدفع العميل أكثر بعد الصدمة، بل يتحمّلها هامش المؤسسة (الحالة الأشد). عند إلغاء التحديد: يمرّر المحرك التكاليف إلى السعر وفق «التكلفة + الهامش».',
      note: 'بيانات من نوع «محاكاة»: نتائج المحرك المالي انطلاقًا من فرضيات الوحدة 4 (قابلة للتعديل)؛ وهي ليست تنبؤات. يحدد المحرك السعر بطريقة «التكلفة + الهامش»، لذا ففي الحساسية (ب) ينتقل جزء من ارتفاع التكلفة إلى السعر.', months: 'شهر', over60: '> 60 شهرًا', clients: 'عميل/سنة', na: '—'
    }
  };
  const T = () => TX[lang()];
  const L = (o) => (lang() === 'ar' ? o.ar : o.fr);

  /* ------------------------------------------------------------------ */
  /* 4. Rendu                                                            */
  /* ------------------------------------------------------------------ */
  let charts = [];
  const killCharts = () => { charts.forEach((c) => { try { c.destroy(); } catch (e) { /* ignore */ } }); charts = []; };
  const TC = () => (window.themeColors ? window.themeColors() : { tick: '#94a3b8', grid: 'rgba(255,255,255,.05)', edge: '#0f172a' });
  const sel = 'bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white';
  const GREEN = '#10b981', RED = '#ef4444';

  function state() { return window.StudyUI ? window.StudyUI.getState() : E.defaultState(); }
  function curScenario() { if (!ui.scenario || SC_KEYS.indexOf(ui.scenario) < 0) ui.scenario = (window.StudyUI && window.StudyUI.getActive()) || 'central'; return ui.scenario; }
  const fmtVal = (v, unit) => (v == null ? '—' : nf(v, Math.abs(v) < 10 && v % 1 ? 2 : Math.abs(v) < 100 && v % 1 ? 1 : 0) + (unit === '%' ? '\u00a0%' : unit === '×' ? '\u00a0×' : ''));
  const irrTxt = (x) => (x == null ? '—' : nf(x * 100, 1) + '\u00a0%');
  const pbTxt = (x) => (x == null ? T().over60 : x + '\u00a0' + T().months);
  const npvCls = (v) => (v >= 0 ? 'text-emerald-400' : 'text-red-400');
  const tag = '<span class="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">' + 'simulation</span>';

  function renderPestel() {
    const tx = T(), data = pestelData();
    let h = '<div class="space-y-3"><div><h4 class="text-sm font-bold text-white flex items-center gap-2"><i class="fa-solid fa-earth-africa text-amber-400"></i>' + esc(tx.pTitle) + '</h4><p class="text-[11px] text-slate-400 mt-1">' + esc(tx.pDesc) + '</p></div>';
    h += '<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">';
    data.forEach((d) => {
      h += '<div class="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2"><span class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold text-slate-950" style="background:' + d.color + '">' + esc(d.id.charAt(0)) + '</span><span class="text-sm font-bold text-white">' + esc(L(d)) + '</span></div><span class="text-[11px] text-slate-400">' + esc(tx.pAvg) + ' : <strong class="font-mono ' + npvCls(d.avg) + '">' + (d.avg > 0 ? '+' : '') + nf(d.avg, 1) + '</strong></span></div>';
      d.rows.forEach((r) => {
        h += '<div class="border-t border-slate-800 pt-2 text-[11px] text-slate-300 space-y-1.5"><p>' + esc(L(r)) + '</p><div class="flex flex-wrap items-center justify-between gap-2"><span class="text-slate-500"><i class="fa-solid fa-link mx-1"></i>' + esc(tx.pCols[1]) + ' : ' + esc(lang() === 'ar' ? r.linkAr : r.link) + '</span>';
        h += '<select data-pest="' + r.id + '" class="' + sel + '" aria-label="' + esc(tx.pCols[2]) + '">';
        for (let v = 3; v >= -3; v--) h += '<option value="' + v + '"' + (v === r.score ? ' selected' : '') + '>' + (v > 0 ? '+' : '') + v + ' — ' + esc(SCORE_LABELS[String(v)][lang() === 'ar' ? 1 : 0]) + '</option>';
        h += '</select></div></div>';
      });
      h += '</div>';
    });
    h += '</div>';
    const all = data.reduce((a, d) => a.concat(d.rows), []), nOpp = all.filter((r) => r.score > 0).length, nThr = all.filter((r) => r.score < 0).length;
    const sorted = data.slice().sort((a, b) => b.avg - a.avg);
    h += '<div class="grid grid-cols-1 lg:grid-cols-5 gap-3"><div class="lg:col-span-3 bg-slate-950 border border-slate-800 rounded-xl p-4"><h5 class="text-xs font-bold text-slate-300 mb-2">' + esc(tx.pChart) + '</h5><div style="height:260px"><canvas id="mtPestelChart"></canvas></div></div>';
    h += '<div class="lg:col-span-2 bg-slate-950 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"><p class="text-xs text-slate-300">' + esc(tx.pRead(L(sorted[0]), L(sorted[sorted.length - 1]), nOpp, nThr)) + '</p><button type="button" data-act="pestReset" class="self-start px-3 py-1.5 rounded-lg text-xs border border-slate-700 text-slate-400 hover:text-white">' + esc(tx.pReset) + '</button></div></div></div>';
    return h;
  }

  function summaryCards(m) {
    const tx = T(), c = (lbl, val, cls) => '<div class="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-center"><span class="block text-[10px] text-slate-400">' + esc(lbl) + '</span><strong class="font-mono text-sm ' + (cls || 'text-white') + '">' + val + '</strong></div>';
    return '<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">' + c(tx.npv, mm(m.npv) + ' MRU', npvCls(m.npv)) + c(tx.irr, irrTxt(m.irr)) + c(tx.pb, pbTxt(m.pb)) + c(tx.be, m.be == null ? '—' : nf(m.be)) + c(tx.fund, nf(m.fund / 1e6, 2) + ' M') + c(tx.net, mm(m.net) + ' MRU', npvCls(m.net)) + '</div>';
  }

  function controls(withPct) {
    const tx = T(), k = curScenario();
    let h = '<div class="flex flex-wrap items-center gap-3 text-[11px] text-slate-300"><label class="flex items-center gap-2">' + esc(tx.scen) + '<select data-ctl="scenario" class="' + sel + '">';
    SC_KEYS.forEach((s) => { h += '<option value="' + s + '"' + (s === k ? ' selected' : '') + '>' + esc(E.SCENARIO_NAMES[s][lang()]) + '</option>'; });
    h += '</select></label>';
    if (withPct) { h += '<label class="flex items-center gap-2">' + esc(tx.vari) + '<select data-ctl="pct" class="' + sel + '">'; [10, 20, 30, 50].forEach((p) => { h += '<option value="' + p + '"' + (p === Number(ui.pct) ? ' selected' : '') + '>± ' + p + ' %</option>'; }); h += '</select></label>'; }
    return h + '</div>';
  }

  function renderSens() {
    const tx = T(), st = state(), k = curScenario(), a = sensitivity(st, k, Number(ui.pct) || 20);
    let h = '<div class="space-y-3"><div><h4 class="text-sm font-bold text-white flex items-center gap-2"><i class="fa-solid fa-chart-gantt text-emerald-400"></i>' + esc(tx.sTitle) + ' ' + tag + '</h4><p class="text-[11px] text-slate-400 mt-1">' + esc(tx.sDesc) + '</p></div>' + controls(true);
    if (!a) return h + '</div>';
    h += '<div><span class="text-[11px] font-bold text-amber-400 block mb-1">' + esc(tx.baseLbl) + ' — ' + esc(E.SCENARIO_NAMES[k][lang()]) + '</span>' + summaryCards(a.base) + '</div>';
    h += '<div class="bg-slate-950 border border-slate-800 rounded-xl p-4"><h5 class="text-xs font-bold text-slate-300 mb-2">' + esc(tx.sChart) + '</h5><div style="height:' + (60 + a.rows.length * 26) + 'px"><canvas id="mtTornado"></canvas></div></div>';
    h += '<div class="overflow-x-auto"><table class="w-full text-[11px] text-slate-300"><thead><tr class="text-slate-500">' + tx.sCols.map((c, i) => '<th class="py-1 px-2 ' + (i ? 'text-end' : 'text-start') + '">' + esc(c.replace('p %', a.pct + ' %')) + '</th>').join('') + '</tr></thead><tbody>';
    a.rows.forEach((r) => {
      const z = r.zero ? fmtVal(r.zero.value, r.unit) + ' <span class="text-slate-500">(' + (r.zero.f >= 0 ? '+' : '−') + nf(Math.abs(r.zero.f) * 100, 0) + ' %)</span>' : (r.unit && DRIVERS.find((d) => d.id === r.id).solve ? '<span class="text-slate-500">' + esc(tx.same) + '</span>' : tx.noZero);
      h += '<tr class="border-t border-slate-800"><td class="py-1.5 px-2">' + esc(L(r)) + ' <span class="text-slate-500">(' + esc(r.unit) + ')</span></td><td class="px-2 text-end font-mono">' + fmtVal(r.base, r.unit) + '</td><td class="px-2 text-end font-mono text-slate-400">' + fmtVal(r.vLo, r.unit) + '</td><td class="px-2 text-end font-mono ' + npvCls(r.lo.npv) + '">' + mm(r.lo.npv) + '</td><td class="px-2 text-end font-mono text-slate-400">' + fmtVal(r.vHi, r.unit) + '</td><td class="px-2 text-end font-mono ' + npvCls(r.hi.npv) + '">' + mm(r.hi.npv) + '</td><td class="px-2 text-end font-mono text-white">' + nf(r.swing / 1e6, 2) + ' M</td><td class="px-2 text-end font-mono">' + z + '</td></tr>';
    });
    h += '</tbody></table></div><p class="text-xs text-slate-300">' + esc(tx.sRead(L(a.rows[0]), L(a.rows[1]), L(a.rows[2]))) + '</p></div>';
    return h;
  }

  function renderShocks() {
    const tx = T(), st = state(), k = curScenario(), a = shocks(st, k);
    let h = '<div class="space-y-3"><div><h4 class="text-sm font-bold text-white flex items-center gap-2"><i class="fa-solid fa-bolt text-red-400"></i>' + esc(tx.cTitle) + ' ' + tag + '</h4><p class="text-[11px] text-slate-400 mt-1">' + esc(tx.cDesc) + '</p></div>';
    if (!a) return h + '</div>';
    h += '<label class="flex items-start gap-2 text-[11px] text-slate-300"><input type="checkbox" data-ctl="absorb"' + (ui.absorb !== false ? ' checked' : '') + ' class="mt-0.5"><span>' + esc(tx.absorb) + '</span></label>';
    h += '<div class="bg-slate-950 border border-slate-800 rounded-xl p-4"><h5 class="text-xs font-bold text-slate-300 mb-2">' + esc(tx.cChart) + '</h5><div style="height:300px"><canvas id="mtShockChart"></canvas></div></div>';
    h += '<div class="overflow-x-auto"><table class="w-full text-[11px] text-slate-300"><thead><tr class="text-slate-500">' + tx.cCols.map((c, i) => '<th class="py-1 px-2 ' + (i ? 'text-end' : 'text-start') + '">' + esc(c) + '</th>').join('') + '</tr></thead><tbody>';
    const row = (name, m, d, ok, cls) => '<tr class="border-t border-slate-800 ' + (cls || '') + '"><td class="py-1.5 px-2">' + esc(name) + '</td><td class="px-2 text-end font-mono ' + npvCls(m.npv) + '">' + mm(m.npv) + '</td><td class="px-2 text-end font-mono">' + (d == null ? '—' : mm(d)) + '</td><td class="px-2 text-end font-mono">' + irrTxt(m.irr) + '</td><td class="px-2 text-end font-mono">' + pbTxt(m.pb) + '</td><td class="px-2 text-end font-mono">' + (m.be == null ? '—' : nf(m.be)) + '</td><td class="px-2 text-end font-mono">' + nf(m.fund / 1e6, 2) + ' M</td><td class="px-2 text-end font-bold ' + (ok ? 'text-emerald-400' : 'text-red-400') + '">' + esc(ok ? tx.resist : tx.fail) + '</td></tr>';
    h += row(tx.baseLbl + ' — ' + E.SCENARIO_NAMES[k][lang()], a.base, null, a.base.npv >= 0, 'font-bold text-white');
    a.rows.forEach((r) => { h += row(L(r), r.m, r.dNpv, r.ok); });
    h += '</tbody></table></div>';
    const nOk = a.rows.filter((r) => r.ok).length, worst = a.rows.reduce((b, r) => (r.m.npv < b.m.npv ? r : b), a.rows[0]);
    h += '<p class="text-xs text-slate-300">' + esc(tx.cRead(nOk, a.rows.length, L(worst))) + '</p>';
    h += '<div class="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><h5 class="text-xs font-bold text-amber-400">' + esc(tx.cuTitle) + '</h5><p class="text-[11px] text-slate-400">' + esc(tx.cuDesc) + '</p></div><button type="button" data-act="customReset" class="px-3 py-1.5 rounded-lg text-xs border border-slate-700 text-slate-400 hover:text-white">' + esc(tx.cuReset) + '</button></div><div class="grid grid-cols-2 sm:grid-cols-4 gap-3">';
    CUSTOM_FIELDS.forEach((f) => { h += '<label class="block"><span class="block text-[11px] text-slate-300 mb-1">' + esc(L(f)) + '</span><input type="number" step="any" data-custom="' + f.k + '" value="' + esc(ui.custom[f.k]) + '" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white font-mono"></label>'; });
    h += '</div><div id="mtCustomOut"></div></div><p class="text-[10px] text-slate-500">' + esc(tx.note) + '</p></div>';
    return h;
  }

  function renderCustomOut() {
    const out = $('mtCustomOut'); if (!out) return;
    const tx = T(), a = shocks(state(), curScenario()); if (!a) { out.innerHTML = ''; return; }
    const b = a.base, c = a.custom.m, rows = [
      [tx.npv, mm(b.npv) + ' MRU', mm(c.npv) + ' MRU', mm(c.npv - b.npv) + ' MRU', c.npv >= 0],
      [tx.irr, irrTxt(b.irr), irrTxt(c.irr), b.irr != null && c.irr != null ? (c.irr - b.irr >= 0 ? '+' : '−') + nf(Math.abs(c.irr - b.irr) * 100, 1) + ' pts' : '—', c.irr != null && c.irr > 0],
      [tx.pb, pbTxt(b.pb), pbTxt(c.pb), '—', c.pb != null],
      [tx.be, b.be == null ? '—' : nf(b.be), c.be == null ? '—' : nf(c.be), b.be != null && c.be != null ? (c.be - b.be >= 0 ? '+' : '−') + nf(Math.abs(c.be - b.be)) : '—', c.be != null],
      [tx.fund, nf(b.fund) + ' MRU', nf(c.fund) + ' MRU', (c.fund - b.fund >= 0 ? '+' : '−') + nf(Math.abs(c.fund - b.fund)) + ' MRU', true],
      [tx.net, mm(b.net) + ' MRU', mm(c.net) + ' MRU', mm(c.net - b.net) + ' MRU', c.net >= 0]
    ];
    let h = '<div class="overflow-x-auto"><table class="w-full text-[11px] text-slate-300"><thead><tr class="text-slate-500">' + tx.cuCols.map((x, i) => '<th class="py-1 px-2 ' + (i ? 'text-end' : 'text-start') + '">' + esc(x) + '</th>').join('') + '</tr></thead><tbody>';
    rows.forEach((r, i) => { h += '<tr class="border-t border-slate-800"><td class="py-1.5 px-2">' + esc(r[0]) + '</td><td class="px-2 text-end font-mono">' + r[1] + '</td><td class="px-2 text-end font-mono ' + (i === 0 ? npvCls(c.npv) : '') + '">' + r[2] + '</td><td class="px-2 text-end font-mono">' + r[3] + '</td></tr>'; });
    h += '</tbody></table></div><p class="text-xs font-bold ' + (a.custom.ok ? 'text-emerald-400' : 'text-red-400') + '">' + esc(a.custom.ok ? tx.resist : tx.fail) + '</p>';
    out.innerHTML = h;
  }

  function drawCharts() {
    if (typeof Chart === 'undefined') return;
    const tc = TC(), tx = T(), st = state(), k = curScenario();
    const base = (extra) => Object.assign({ responsive: true, maintainAspectRatio: false }, extra);
    const axes = (xT, yT) => ({ x: { grid: { color: tc.grid }, ticks: { color: tc.tick, font: { size: 10 } }, title: xT }, y: { grid: { display: false }, ticks: { color: tc.tick, font: { size: 10 } } } });
    const pc = $('mtPestelChart');
    if (pc) {
      const d = pestelData();
      charts.push(new Chart(pc.getContext('2d'), { type: 'bar', data: { labels: d.map((x) => L(x)), datasets: [{ data: d.map((x) => +x.avg.toFixed(2)), backgroundColor: d.map((x) => (x.avg >= 0 ? GREEN + 'cc' : RED + 'cc')), borderColor: d.map((x) => (x.avg >= 0 ? GREEN : RED)), borderWidth: 1, borderRadius: 6 }] },
        options: base({ indexAxis: 'y', plugins: { legend: { display: false } }, scales: { x: { min: -3, max: 3, grid: { color: tc.grid }, ticks: { color: tc.tick, font: { size: 10 }, stepSize: 1 } }, y: { grid: { display: false }, ticks: { color: tc.tick, font: { size: 11 } } } } }) }));
    }
    const tr = $('mtTornado');
    if (tr) {
      const a = sensitivity(st, k, Number(ui.pct) || 20);
      if (a) charts.push(new Chart(tr.getContext('2d'), { type: 'bar', data: { labels: a.rows.map((r) => L(r)), datasets: [{ label: tx.down + ' (−' + a.pct + ' %)', data: a.rows.map((r) => +(r.dLo / 1e6).toFixed(3)), backgroundColor: '#f59e0bcc', borderRadius: 3 }, { label: tx.up + ' (+' + a.pct + ' %)', data: a.rows.map((r) => +(r.dHi / 1e6).toFixed(3)), backgroundColor: '#3b82f6cc', borderRadius: 3 }] },
        options: base({ indexAxis: 'y', plugins: { legend: { position: 'bottom', labels: { color: tc.tick, font: { size: 10 }, boxWidth: 10 } } }, scales: axes() }) }));
    }
    const sc = $('mtShockChart');
    if (sc) {
      const a = shocks(st, k);
      if (a) { const labels = [tx.baseLbl].concat(a.rows.map((r) => L(r).split(':')[0])), vals = [a.base.npv].concat(a.rows.map((r) => r.m.npv)).map((v) => +(v / 1e6).toFixed(3));
        charts.push(new Chart(sc.getContext('2d'), { type: 'bar', data: { labels, datasets: [{ data: vals, backgroundColor: vals.map((v) => (v >= 0 ? GREEN + 'b3' : RED + 'b3')), borderColor: vals.map((v) => (v >= 0 ? GREEN : RED)), borderWidth: 1, borderRadius: 4 }] },
          options: base({ indexAxis: 'y', plugins: { legend: { display: false } }, scales: axes() }) })); }
    }
  }

  function renderHead() {
    const tx = T();
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('mtNavTxt', tx.nav); set('mtTag', tx.tag); set('mtTitle', tx.title); set('mtDesc', tx.desc);
  }
  let timer = null;
  function render() {
    const root = $('methodsRoot'); if (!root || document.documentElement.classList.contains('auth-locked') || document.documentElement.classList.contains('other-study')) return;
    killCharts(); renderHead();
    root.innerHTML = '<div class="space-y-8">' + renderPestel() + '<div class="border-t border-slate-800"></div>' + renderSens() + '<div class="border-t border-slate-800"></div>' + renderShocks() + '</div>';
    renderCustomOut(); drawCharts();
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(render, 120); };

  function bind() {
    const root = $('methodsRoot'); if (!root) return;
    root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.dataset.pest) { pestelOv[el.dataset.pest] = parseInt(el.value, 10); saveJSON(LS_P, pestelOv); render(); }
      else if (el.dataset.ctl === 'scenario') { ui.scenario = el.value; saveJSON(LS_U, ui); render(); }
      else if (el.dataset.ctl === 'absorb') { ui.absorb = !!el.checked; saveJSON(LS_U, ui); render(); }
      else if (el.dataset.ctl === 'pct') { ui.pct = parseInt(el.value, 10); saveJSON(LS_U, ui); render(); }
    });
    root.addEventListener('input', (e) => {
      const el = e.target; if (!el.dataset.custom) return;
      const v = parseFloat(el.value); ui.custom[el.dataset.custom] = isFinite(v) ? v : 0; saveJSON(LS_U, ui);
      renderCustomOut(); // le champ saisi n'est pas reconstruit
      clearTimeout(timer); timer = setTimeout(() => { killCharts(); drawCharts(); }, 200);
    });
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'pestReset') { pestelOv = {}; saveJSON(LS_P, pestelOv); render(); }
      if (b.dataset.act === 'customReset') { ui.custom = { clients: -30, price: 0, kitcost: 10, default: 50, opex: 10, discount: 2, funding: 3, growth: 0 }; saveJSON(LS_U, ui); render(); }
    });
    // Mise à jour quand le modèle financier, la langue ou le thème changent
    const fin = $('finInputsRoot');
    if (fin) { fin.addEventListener('input', later); fin.addEventListener('click', later); }
    ['onLanguage', 'onSurvey', 'setState', 'applyRemote'].forEach((fn) => {
      const S = window.StudyUI; if (!S || typeof S[fn] !== 'function') return;
      const orig = S[fn]; S[fn] = function () { const r = orig.apply(this, arguments); later(); return r; };
    });
    try { new MutationObserver(later).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------------ */
  /* 5. Exports (Excel / CSV / PDF via feuilles ; Word via report.js)     */
  /* ------------------------------------------------------------------ */
  function sheets(stateObj) {
    const st = stateObj || state(), out = {}, p = 20, sh = {};
    const r0 = (x) => (x == null || !isFinite(x) ? '' : Math.round(x));
    out['PESTEL'] = [['Dimension', 'Facteur', 'Lien avec le modèle', 'Note (−3 à +3)', 'Nature']];
    pestelData().forEach((d) => d.rows.forEach((r) => out['PESTEL'].push([d.fr, r.fr, r.link, r.score, r.score > 0 ? 'Opportunité' : r.score < 0 ? 'Menace' : 'Neutre'])));
    SC_KEYS.forEach((k) => {
      const a = sensitivity(st, k, p); if (!a) return;
      const name = 'Sensibilite_' + E.SCENARIO_NAMES[k].fr;
      out[name] = [['Hypothèse', 'Unité', 'Valeur de base', 'Valeur −' + p + ' %', 'VAN −' + p + ' % (MRU)', 'Valeur +' + p + ' %', 'VAN +' + p + ' % (MRU)', 'Amplitude VAN (MRU)', 'Seuil VAN = 0 (valeur)', 'Type de donnée'], ['Cas de base — VAN', 'MRU', '', '', r0(a.base.npv), '', r0(a.base.npv), 0, '', 'Simulation']]
        .concat(a.rows.map((r) => [r.fr, r.unit, +Number(r.base).toFixed(2), +Number(r.vLo).toFixed(2), r0(r.lo.npv), +Number(r.vHi).toFixed(2), r0(r.hi.npv), r0(r.swing), r.zero ? +Number(r.zero.value).toFixed(2) : '', 'Simulation']));
      const s = shocks(st, k); if (!s) return;
      out['Chocs_' + E.SCENARIO_NAMES[k].fr] = [['Choc', 'VAN après choc (MRU)', 'Écart de VAN (MRU)', 'TRI (%)', 'Récupération (mois)', 'Seuil (clients/an)', 'Besoin de financement (MRU)', 'Verdict', 'Type de donnée'], ['Cas de base', r0(s.base.npv), 0, s.base.irr == null ? '' : +(s.base.irr * 100).toFixed(1), s.base.pb == null ? '> 60' : s.base.pb, s.base.be == null ? '' : s.base.be, r0(s.base.fund), s.base.npv >= 0 ? 'Rentable' : 'Non rentable', 'Simulation']]
        .concat(s.rows.map((r) => [r.fr, r0(r.m.npv), r0(r.dNpv), r.m.irr == null ? '' : +(r.m.irr * 100).toFixed(1), r.m.pb == null ? '> 60' : r.m.pb, r.m.be == null ? '' : r.m.be, r0(r.m.fund), r.ok ? 'Résiste' : 'Ne résiste pas', 'Simulation']));
    });
    return out;
  }
  // Ajoute les feuilles Méthodes aux exports CSV / Excel / PDF / Word de secours (les feuilles existantes restent inchangées)
  const origBuild = E.buildExport;
  if (typeof origBuild === 'function' && !origBuild.__methods) {
    E.buildExport = function (stateArg) {
      const res = origBuild.apply(this, arguments);
      try { const add = sheets(stateArg); Object.keys(add).forEach((n) => { if (!res[n]) res[n] = add[n]; }); } catch (e) { console.warn('[methods] feuilles non ajoutées', e); }
      return res;
    };
    E.buildExport.__methods = true;
  }

  window.PaygMethods = { PESTEL, SHOCKS, DRIVERS, pestelData, sensitivity, shocks, sheets, applyMods, runMods, render };

  function init() { bind(); render(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
