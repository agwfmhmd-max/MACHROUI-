/* Independent, serializable research studies. Only the solar adapter reads StudyUI. */
(function (root) {
  'use strict';
  const presets = {
    solar: [
      [
        'Solar PAYG Mauritanie',
        'Étude de faisabilité du financement solaire à paiement échelonné en Mauritanie',
        'ménages non raccordés au réseau',
        'un kit solaire à paiement échelonné',
        'Accès à une énergie fiable malgré des revenus irréguliers',
        'Comparer la mensualité acceptable aux échéances simulées. Vérifier la disponibilité du service après-vente et la couverture mobile.',
        'Impayés, maintenance des batteries et interruption de service. Tester des échéances saisonnières sur un site pilote.',
        'Votre ménage a-t-il subi une coupure d’éclairage au cours des sept derniers jours ?',
        'Accepteriez-vous un paiement échelonné pour un kit solaire ?',
        'Avez-vous utilisé un portefeuille mobile au cours des 30 derniers jours ?',
        'Un service local de réparation changerait-il votre décision d’achat ?',
        'Quel montant maximal pourriez-vous payer chaque mois (MRU) ?',
      ],
      [
        'الطاقة الشمسية بالدفع التدريجي',
        'دراسة جدوى تمويل الطاقة الشمسية بالدفع التدريجي في موريتانيا',
        'الأسر غير المتصلة بالشبكة',
        'نظام شمسي بالتقسيط',
        'الحصول على طاقة موثوقة رغم تقلب الدخل',
        'مقارنة القسط الممكن بسعر التمويل وفحص تغطية الدفع وخدمات الصيانة.',
        'التعثر وصيانة البطاريات وانقطاع الخدمة. اختبار أقساط موسمية في موقع تجريبي.',
        'هل تعذر على أسرتك توفير الإنارة خلال الأيام السبعة الماضية؟',
        'هل تقبل دفع ثمن نظام شمسي بالتقسيط؟',
        'هل استخدمت محفظة إلكترونية خلال آخر 30 يومًا؟',
        'هل يؤثر توفر خدمة صيانة محلية في قرار الشراء؟',
        'ما أقصى قسط شهري يمكنك دفعه بالأوقية الجديدة؟',
      ],
    ],
    takaful: [
      [
        'Takaful indiciel',
        'Étude de faisabilité d’une micro-assurance Takaful indicielle au profit des petits éleveurs en Mauritanie',
        'petits éleveurs en Mauritanie',
        'une couverture Takaful fondée sur un indice de sécheresse',
        'Comment protéger les troupeaux lorsque le déficit de pâturage augmente les dépenses de fourrage ?',
        'Comparer un indice de végétation ou de pluie aux pertes observées par zone et par saison. Simuler les déclenchements historiques, les faux positifs et les pertes sans versement. Documenter seuil, montant, délai et procédure de recours.',
        'Le risque de base et les sécheresses simultanées peuvent épuiser le fonds. Distinguer fonds des participants et rémunération du gestionnaire. Faire vérifier le cadre réglementaire, actuariel et de conformité charaïque avant tout pilote.',
        'Au cours des 12 derniers mois, avez-vous acheté du fourrage supplémentaire à cause de la sécheresse ?',
        'Adhéreriez-vous à un fonds solidaire versant une indemnité selon un indice local de sécheresse ?',
        'Si vous perdez des animaux sans franchissement du seuil de l’indice, pensez-vous que le versement peut être nul ?',
        'Préféreriez-vous verser la contribution après la saison des ventes de bétail ?',
        'Quelle contribution annuelle maximale par exploitation accepteriez-vous (MRU) ?',
      ],
      [
        'التكافل المؤشري',
        'دراسة جدوى تأمين تكافلي مصغر قائم على المؤشرات لصالح صغار المنمين في موريتانيا',
        'صغار المنمين في موريتانيا',
        'تغطية تكافلية بمؤشر للجفاف',
        'كيف نحمي القطعان عندما يرفع نقص المراعي كلفة الأعلاف؟',
        'مقارنة مؤشر الغطاء النباتي أو المطر بالخسائر حسب المنطقة والموسم. اختبار العتبة تاريخيًا وقياس حالات التعويض دون خسارة والخسارة دون تعويض وتحديد مبلغ الصرف ومدته وآلية الاعتراض.',
        'قد تستنزف موجات الجفاف المتزامنة الصندوق. يجب فصل صندوق المشتركين عن أجر الإدارة ومراجعة الجوانب التنظيمية والاكتوارية والشرعية قبل التجربة.',
        'هل اشتريت أعلافًا إضافية بسبب الجفاف خلال آخر 12 شهرًا؟',
        'هل تنضم لصندوق تضامني يصرف التعويض وفق مؤشر محلي للجفاف؟',
        'إذا فقدت حيوانات دون بلوغ عتبة المؤشر فهل يمكن أن يكون التعويض صفرًا؟',
        'هل تفضل دفع الاشتراك بعد موسم بيع المواشي؟',
        'ما أقصى اشتراك سنوي تقبله لكل مستغلة بالأوقية الجديدة؟',
      ],
    ],
    mobile: [
      [
        'Paiement marchand',
        'Étude de faisabilité du paiement mobile chez les petits commerçants de Nouakchott',
        'petits commerçants de Nouakchott',
        'un service de paiement marchand par QR code',
        'Quels obstacles limitent l’encaissement numérique des petits achats ?',
        'Comparer les coûts par transaction, le délai de disponibilité des fonds et les échecs de paiement en boutique.',
        'Interruptions réseau et contestations. Tester la confirmation des paiements et prévoir une procédure de remboursement.',
        'Avez-vous perdu une vente faute de monnaie cette semaine ?',
        'Accepteriez-vous les paiements par QR code ?',
        'Disposez-vous d’une connexion mobile stable dans votre boutique ?',
        'Une confirmation instantanée vous inciterait-elle à accepter le paiement mobile ?',
        'Quels frais annuels maximaux accepteriez-vous (MRU) ?',
      ],
      [
        'الدفع للتجار',
        'دراسة جدوى الدفع بالهاتف لدى صغار التجار في نواكشوط',
        'صغار التجار بنواكشوط',
        'خدمة دفع للتاجر برمز الاستجابة السريعة',
        'ما عوائق تحصيل المشتريات الصغيرة رقميًا؟',
        'مقارنة تكلفة المعاملة ومدة توفر الأموال وحالات فشل الدفع داخل المتجر.',
        'انقطاع الشبكة والنزاعات. اختبار تأكيد الدفع ووضع إجراء للاسترداد.',
        'هل خسرت عملية بيع بسبب غياب الفكة هذا الأسبوع؟',
        'هل تقبل الدفع عبر رمز الاستجابة السريعة؟',
        'هل تتوفر تغطية مستقرة في محلك؟',
        'هل يشجعك التأكيد الفوري على قبول الدفع بالهاتف؟',
        'ما أقصى رسوم سنوية تقبلها بالأوقية الجديدة؟',
      ],
    ],
  };
  function create(kind, lang, brief = {}) {
    const ar = lang === 'ar',
      t = (a, b) => (ar ? b : a);
    const { title, audience, offer, problem } = brief;
    const [name, topic, target, service, issue, technical, risk, ...questions] = presets[kind]?.[+ar] || [
      title,
      title,
      audience,
      offer,
      problem,
      t(
        'Vérifier les ressources, partenaires et délais nécessaires pour proposer ' +
          offer +
          ' au public ciblé. Comparer le coût unitaire à deux devis indépendants.',
        'تحديد الموارد والشركاء والمدة اللازمة لتوفير ' +
          offer +
          ' للفئة المستهدفة ومقارنة التكلفة بعرضين مستقلين.',
      ),
      t(
        'Documenter les obstacles à l’accès et les contraintes opérationnelles. Prévoir un pilote avec critères d’arrêt.',
        'توثيق عوائق الوصول والتشغيل وتحديد معايير إيقاف التجربة.',
      ),
      t(
        'Avez-vous rencontré une difficulté liée à « ' + problem + ' » ces 12 derniers mois ?',
        'هل واجهت صعوبة مرتبطة بـ«' + problem + '» خلال آخر 12 شهرًا؟',
      ),
      t('Envisageriez-vous d’utiliser ' + offer + ' ?', 'هل تفكر في استخدام ' + offer + '؟'),
      t(
        'Avez-vous actuellement accès à une alternative à ' + offer + ' ?',
        'هل يتوفر لديك حاليًا بديل عن ' + offer + '؟',
      ),
      t(
        'Auriez-vous besoin d’une formation pour utiliser ' + offer + ' ?',
        'هل تحتاج إلى تدريب لاستخدام ' + offer + '؟',
      ),
      t(
        'Quel budget annuel maximal consacreriez-vous à ' + offer + ' (MRU) ?',
        'ما أقصى ميزانية سنوية تخصصها لـ' + offer + ' بالأوقية الجديدة؟',
      ),
    ];
    questions.push(
      t(
        'Quel est votre principal frein concernant ' + service + ' ?',
        'ما العائق الأهم لديك بخصوص ' + service + '؟',
      ),
    );
    const labels =
      kind === 'takaful'
        ? [
            t('Surcoût du fourrage', 'تكلفة العلف الإضافية'),
            t('Intention d’adhésion', 'نية الاشتراك'),
            t('Compréhension du risque de base', 'فهم مخاطر عدم التطابق'),
            t('Préférence saisonnière', 'التفضيل الموسمي'),
          ]
        : kind === 'solar'
          ? [
              t('Manque d’éclairage', 'نقص الإنارة'),
              t('Achat à crédit', 'الشراء بالتقسيط'),
              t('Usage mobile', 'استخدام المحفظة'),
              t('Influence du SAV', 'أثر الصيانة'),
            ]
          : kind === 'mobile'
            ? [
                t('Vente perdue', 'خسارة بيع'),
                t('Adoption du QR', 'قبول الرمز'),
                t('Accès réseau', 'توفر الشبكة'),
                t('Confirmation immédiate', 'التأكيد الفوري'),
              ]
            : [
                t('Besoin exprimé', 'وجود الحاجة'),
                t('Intention d’usage', 'نية الاستخدام'),
                t('Accès à une alternative', 'توفر بديل'),
                t('Besoin de formation', 'الحاجة للتدريب'),
              ];
    return {
      kind,
      lang,
      name,
      title: topic,
      audience: target,
      offer: service,
      problem: issue,
      technical,
      risk,
      objective: t(
        'Mesurer la demande pour ' +
          service +
          ' et estimer les conditions de viabilité auprès du public suivant — ' +
          target +
          '.',
        'قياس الطلب على ' + service + ' وتقدير شروط الجدوى لدى ' + target + '.',
      ),
      method: t(
        'Interroger les personnes éligibles après consentement. Définir des strates par zone, tirer les unités dans chaque strate, puis suivre les refus et les non-réponses. Prétester la traduction et le questionnaire avant la collecte.',
        'استجواب المؤهلين بعد الموافقة. تحديد طبقات حسب المنطقة وسحب عينة من كل طبقة وتسجيل الرفض وعدم الرد واختبار الترجمة والأسئلة مسبقًا.',
      ),
      sources: '',
      notes: '',
      sample: 100,
      origin: 'template',
      questions: questions.map((q, i) => ({
        q,
        type: i < 4 ? 'binary' : i === 4 ? 'number' : 'text',
        label: labels[i] || '',
        threshold: 50,
      })),
      answers: [],
      params:
        kind === 'takaful'
          ? {
              units: 500,
              price: 1200,
              cost: 150,
              fixed: 90000,
              investment: 150000,
              growth: 5,
              discount: 10,
              frequency: 12,
              payout: 5000,
            }
          : { units: 250, price: 1200, cost: 600, fixed: 80000, investment: 200000, growth: 5, discount: 10 },
    };
  }
  function stats(p) {
    return withHypotheses(p).questions.map(({ type, threshold }, i) => {
      const a = p.answers.map((row) => row[i]).filter((v) => v !== null),
        n = a.length;
      if (!n || type === 'text') return { n };
      if (type === 'number') {
        a.sort((a, b) => a - b);
        return { n, median: (a[Math.floor((n - 1) / 2)] + a[Math.floor(n / 2)]) / 2 };
      }
      const yes = a.filter((v) => v === 1).length,
        r = yes / n,
        z = 1.96,
        d = 1 + (z * z) / n;
      const center = (r + (z * z) / (2 * n)) / d,
        half = (z * Math.sqrt((r * (1 - r) + (z * z) / (4 * n)) / n)) / d;
      return {
        n,
        yes,
        rate: r * 100,
        lo: Math.max(0, center - half) * 100,
        hi: Math.min(1, center + half) * 100,
        met: yes * 100 >= threshold * n,
      };
    });
  }
  const planLimits = {
    tax: [0, 100],
    inflation: [-100, 100],
    working: [0, 1e12],
    salvage: [0, 1e12],
    borrowing: [0, 100],
    interest: [0, 100],
    term: [1, 5],
    shock: [1, 90],
    low: [0, 100],
    high: [0, 300],
    loss: [0, 100],
    market: [0, 1e9],
    share: [0, 100],
    staff: [0, 1e12],
    marketing: [0, 1e12],
    systems: [0, 1e12],
    distribution: [0, 1e9],
  };
  const plan = (p) => ({
    tax: 0,
    inflation: 0,
    working: 0,
    salvage: 0,
    borrowing: 0,
    interest: 0,
    term: 5,
    shock: 20,
    low: 20,
    high: 20,
    loss: 0,
    market: 0,
    share: 0,
    staff: 0,
    marketing: 0,
    systems: 0,
    distribution: 0,
    ...p.plan,
  });
  const npvAt = (outlay, flows, rate) => flows.reduce((n, c, y) => n + c / (1 + rate) ** (y + 1), -outlay);
  function yieldRate(outlay, flows) {
    // Restrict the reported IRR to conventional flows with one change of sign.
    if (outlay <= 0 || !flows.some((x) => x > 0)) return null;
    let positive = false;
    for (const v of flows) {
      if (v > 0) positive = true;
      if (v < 0 && positive) return null;
    }
    let lo = -0.999999,
      hi = 1;
    while (npvAt(outlay, flows, hi) > 0 && hi < 1e12) hi *= 2;
    if (npvAt(outlay, flows, lo) < 0 || npvAt(outlay, flows, hi) > 0) return null;
    for (let i = 0; i < 100; i++) {
      const mid = (lo + hi) / 2;
      if (npvAt(outlay, flows, mid) > 0) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function projection(p, direction = 0) {
    const a = p.params,
      b = plan(p),
      mutual = p.kind === 'takaful';
    // The catalogue pilot and the revenue model use the same annual billing unit.
    // A custom lead funnel has no such guarantee, so it is never a production cap.
    const capacity =
      p.idea && p.kind === 'custom' && p.workflow && Number.isFinite(p.pilot?.capacity)
        ? Math.max(0, Math.floor(p.pilot.capacity))
        : Infinity;
    let capped = false;
    const requested = Math.round(a.units * (1 + (direction < 0 ? -b.low : direction ? b.high : 0) / 100));
    const units = Math.min(capacity, requested);
    const frequency = mutual ? Math.min(100, a.frequency * (1 - 0.25 * direction)) : 0;
    const expected = mutual ? (frequency * a.payout) / 100 : 0;
    const price = a.price * (1 - b.loss / 100);
    const margin = price - a.cost - b.distribution - expected;
    const fixed = a.fixed + b.staff + b.marketing + b.systems;
    const initial = a.investment + b.working,
      loan = (initial * b.borrowing) / 100;
    const monthly = [],
      annual = [];
    let cumulative = -initial,
      need = initial,
      equity = -initial + loan,
      equityNeed = -equity,
      payback = initial === 0 ? 0 : null;
    for (let i = 0; i < 5; i++) {
      const demand = Math.round(requested * (1 + a.growth / 100) ** i);
      if (demand > capacity) capped = true;
      const count = Math.min(capacity, demand),
        scale = (1 + b.inflation / 100) ** i;
      const revenue = count * price,
        variable = count * (a.cost + b.distribution) * scale,
        claims = count * expected;
      const overhead = fixed * scale,
        ebitda = revenue - variable - claims - overhead;
      const depreciation = a.investment / 5;
      const ebit = ebitda - depreciation,
        tax = (Math.max(0, ebit) * b.tax) / 100;
      const principal = i < b.term ? loan / b.term : 0,
        interest = i < b.term ? ((loan - (i * loan) / b.term) * b.interest) / 100 : 0;
      const net = ebit - interest - (Math.max(0, ebit - interest) * b.tax) / 100;
      const release = i === 4 ? b.working + b.salvage : 0;
      const cash = ebitda - tax + release,
        owners = net + depreciation - principal + release;
      const discounted = cash / (1 + a.discount / 100) ** (i + 1);
      for (let j = 1; j <= 12; j++) {
        const m = i * 12 + j,
          flow = (ebitda - tax) / 12 + (j === 12 ? release : 0);
        cumulative += flow;
        equity += (owners - release) / 12 + (j === 12 ? release : 0);
        need = Math.max(need, -cumulative);
        equityNeed = Math.max(equityNeed, -equity);
        if (payback === null && cumulative >= -1e-7) payback = m;
        monthly.push({
          m,
          revenue: revenue / 12,
          expenses: (variable + claims + overhead + tax) / 12,
          flow,
          cumulative,
          equity,
        });
      }
      annual.push({
        count,
        revenue,
        variable,
        claims,
        overhead,
        ebitda,
        depreciation,
        ebit,
        interest,
        principal,
        net,
        tax,
        cash,
        discounted,
        cumulative,
        owners,
        release,
      });
    }
    const years = annual.map((y) => y.cash);
    return {
      units,
      capped,
      frequency,
      expected,
      margin,
      initial,
      loan,
      fixed,
      annual,
      monthly,
      years,
      need,
      equityNeed,
      payback,
      npv: npvAt(initial, years, a.discount / 100),
      irr: yieldRate(initial, years),
      breakEven: margin > 0 ? Math.ceil(fixed / margin) : null,
      floor:
        units && b.loss < 100
          ? (fixed / units + a.cost + b.distribution + expected) / (1 - b.loss / 100)
          : null,
    };
  }
  function scenarios(p) {
    return p.kind === 'solar' ? [] : [-1, 0, 1].map((d) => projection(p, d));
  }
  function sensitivity(p) {
    const shock = plan(p).shock / 100,
      base = projection(p).npv;
    const adjust = (key, factor) => {
      const value = Math.min(limits[key][1], Math.max(limits[key][0], p.params[key] * factor));
      return key === 'units' ? Math.max(1, Math.round(value)) : value;
    };
    const value = (params) => projection({ ...p, params: { ...p.params, ...params } }).npv;
    const rows = Object.keys(p.params)
      .map((key) => {
        const low = adjust(key, 1 - shock),
          high = adjust(key, 1 + shock);
        const down = value({ [key]: low }),
          up = value({ [key]: high });
        return { key, low, high, down, up, impact: Math.max(Math.abs(down - base), Math.abs(up - base)) };
      })
      .sort((a, b) => b.impact - a.impact);
    const axis = [1 - shock, 1, 1 + shock];
    const prices = axis.map((f) => adjust('price', f));
    const grid = axis.map((f) => {
      const units = adjust('units', f);
      return [units, ...prices.map((price) => value({ units, price }))];
    });
    const adverse = value({
      units: adjust('units', 1 - shock),
      cost: adjust('cost', 1 + shock),
      fixed: adjust('fixed', 1 + shock),
      ...(p.kind === 'takaful'
        ? { frequency: adjust('frequency', 1 + shock) }
        : { price: adjust('price', 1 - shock) }),
    });
    return { rows, base, prices, grid, adverse };
  }
  function validPlan(p) {
    const group = (v) => v && typeof v === 'object' && !Array.isArray(v);
    if (
      p.plan !== undefined &&
      (!group(p.plan) ||
        !Object.entries(p.plan).every(
          ([k, v]) =>
            Object.hasOwn(planLimits, k) &&
            Number.isFinite(v) &&
            v >= planLimits[k][0] &&
            v <= planLimits[k][1] &&
            (!['market', 'term'].includes(k) || Number.isInteger(v)),
        ))
    )
      return false;
    if (
      p.strategy !== undefined &&
      (!group(p.strategy) ||
        Object.keys(p.strategy).length > 40 ||
        !Object.entries(p.strategy).every(
          ([k, v]) =>
            /^[a-z]+\d{1,2}$/.test(k) &&
            typeof v === 'string' &&
            v.length <= 800 &&
            (!k.startsWith('score') || /^-?[0-3]$/.test(v)),
        ))
    )
      return false;
    if (
      p.checks !== undefined &&
      (!Array.isArray(p.checks) || p.checks.length !== 5 || !p.checks.every((v) => typeof v === 'boolean'))
    )
      return false;
    return true;
  }

  const limits = {
    sample: [1, 1000000],
    units: [1, 1e7],
    price: [0, 1e9],
    cost: [0, 1e9],
    fixed: [0, 1e12],
    investment: [0, 1e12],
    growth: [-100, 100],
    discount: [0, 100],
    frequency: [0, 100],
    payout: [0, 1e9],
  };
  function normalizeTitle(s) {
    return s
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[\p{M}ـ]/gu, '')
      .replace(/[ى]/g, 'ي')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }
  function labelsFor(p, lang) {
    const tr = p.idea;
    if (tr && lang === 'ar')
      return {
        name: p.name === tr.name ? tr.arName : p.name,
        title: p.title === tr.title ? tr.arTitle : p.title,
        offer: p.offer === tr.offer ? tr.arOffer : p.offer,
      };
    if (!tr && presets[p.kind] && lang !== p.lang) {
      const original = presets[p.kind][+(p.lang === 'ar')],
        alt = presets[p.kind][+(lang === 'ar')];
      return {
        name: p.name === original[0] ? alt[0] : p.name,
        title: p.title === original[1] ? alt[1] : p.title,
        offer: p.offer === original[3] ? alt[3] : p.offer,
      };
    }
    return p;
  }
  // The first market set is active. Never rewrite a published question or its answers.
  function withHypotheses(p) {
    const active = p.marketSets?.[0];
    if (!active) return p;
    return {
      ...p,
      questions: p.questions.map((q, index) => {
        if (q.type !== 'binary') return q;
        const item = active.indicators.find(x => x.index === index && x.question === q.q);
        return item ? { ...q, label: item.label, threshold: item.threshold } : q;
      }),
    };
  }
  function valid(p) {
    const str = (s, max = 3000) => typeof s === 'string' && s.length <= max;
    const range = (v, [a, b]) => Number.isFinite(v) && v >= a && v <= b;
    if (
      !p ||
      !['solar', 'takaful', 'mobile', 'custom'].includes(p.kind) ||
      !['ar', 'fr'].includes(p.lang) ||
      !['template', 'ai'].includes(p.origin)
    )
      return false;
    if (
      ![
        'name',
        'title',
        'audience',
        'offer',
        'problem',
        'technical',
        'risk',
        'objective',
        'method',
        'sources',
        'notes',
      ].every((k) => str(p[k]) && (['sources', 'notes'].includes(k) || p[k].trim()))
    )
      return false;
    if (
      !Number.isInteger(p.sample) ||
      !range(p.sample, limits.sample) ||
      !p.params ||
      !Object.keys(create(p.kind, p.lang).params).every((k) => range(p.params[k], limits[k])) ||
      !Number.isInteger(p.params.units)
    )
      return false;
    if (p.proofs !== undefined && (
      !p.proofs || typeof p.proofs !== 'object' || Array.isArray(p.proofs) ||
      Object.keys(p.proofs).length > 100 ||
      !Object.entries(p.proofs).every(([key, item]) =>
        /^[a-zA-Z][a-zA-Z0-9_]{0,70}$/.test(key) && Number.isFinite(item?.value) &&
        ['documented', 'estimate', 'field', 'check'].includes(item.status) && str(item.source, 340) &&
        (!['documented','field'].includes(item.status) || item.source.trim().length >= 4))
    )) return false;
    if (!validPlan(p)) return false;
    const named = (sets, validSet) => sets === undefined || (
      Array.isArray(sets) &&
      sets.every(s => s && str(s.name, 100) && s.name.trim() && validSet(s)) &&
      new Set(sets.map(s => s.name.trim().toLowerCase())).size === sets.length
    );
    if (!named(p.marketSets, s => str(s.note, 600) && Array.isArray(s.indicators) &&
      s.indicators.length <= 60 &&
      s.indicators.every(x => x && Number.isInteger(x.index) && x.index >= 0 && x.index < 60 &&
        str(x.question, 600) && str(x.label, 200) && x.label.trim() && range(x.threshold, [0,100])) &&
      new Set(s.indicators.map(x => x.index)).size === s.indicators.length
    )) return false;
    if (!named(p.financialSets, s => s.plan && validPlan({ plan: s.plan }) &&
      s.params && Number.isInteger(s.params.units) &&
      Object.keys(s.params).length === Object.keys(p.params).length &&
      Object.keys(p.params).every(k => Object.hasOwn(limits,k) && range(s.params[k],limits[k]))
    )) return false;
    if (
      p.idea !== undefined &&
      !['name', 'arName', 'title', 'arTitle', 'offer', 'arOffer', 'code'].every(
        (k) => str(p.idea?.[k], 600) && p.idea[k].trim(),
      )
    )
      return false;
    if (
      p.cover !== undefined &&
      (p.kind !== 'takaful' ||
        !['index', 'start', 'control', 'finish', 'unit'].every(
          (k) => str(p.cover?.[k], 600) && p.cover[k].trim(),
        ))
    )
      return false;
    if (
      p.workflow !== undefined &&
      (p.kind !== 'custom' ||
        !['service', 'delivery', 'production', 'subscription'].includes(p.workflow?.model) ||
        !['start', 'control', 'finish', 'unit'].every((k) => str(p.workflow[k], 800) && p.workflow[k].trim()))
    )
      return false;
    if (
      p.research !== undefined &&
      !['market', 'impact', 'rationale'].every((k) => str(p.research?.[k], 800))
    )
      return false;
    if (p.pilot !== undefined) {
      if (!p.pilot || typeof p.pilot !== 'object' || Array.isArray(p.pilot) || p.kind === 'solar')
        return false;
      const fields = pilot(p).inputs;
      if (
        !Object.keys(p.pilot).every((k) =>
          fields.some(([key, , , max]) => k === key && range(p.pilot[k], [0, max])),
        )
      )
        return false;
    }
    if (p.simulation !== undefined) {
      if (
        p.kind === 'solar' ||
        !p.simulation ||
        typeof p.simulation !== 'object' ||
        Array.isArray(p.simulation)
      )
        return false;
      const sim = simulator({ ...p, simulation: undefined });
      if (!Number.isInteger(p.simulation.stage) || !range(p.simulation.stage, [0, sim.steps.length]))
        return false;
      if (
        !Object.entries(p.simulation).every(
          ([k, v]) =>
            k === 'stage' ||
            sim.inputs.some(
              ([name, , , max]) =>
                name === k &&
                range(v, [0, max]) &&
                (!['connected', 'quantity', 'capacity'].includes(k) || Number.isInteger(v)),
            ),
        )
      )
        return false;
    }
    if (Object.keys(p.params).some((k) => !Object.hasOwn(create(p.kind, p.lang).params, k))) return false;
    if (
      !Array.isArray(p.questions) ||
      !p.questions.length ||
      p.questions.length > 60 ||
      !p.questions.every(
        (x) =>
          x &&
          ['binary', 'text', 'number'].includes(x.type) &&
          str(x.q, 600) &&
          x.q.trim() &&
          str(x.label, 200) &&
          (x.type !== 'binary' || x.label.trim()) &&
          range(x.threshold, [0, 100]),
      )
    )
      return false;
    return (
      Array.isArray(p.answers) &&
      p.answers.every(
        (r) =>
          Array.isArray(r) &&
          r.length === p.questions.length &&
          r.every(
            (v, i) =>
              v === null ||
              (p.questions[i].type === 'text'
                ? str(v, 400)
                : p.questions[i].type === 'number'
                  ? range(v, [0, 1e12])
                  : [0, 1].includes(v)),
          ),
      )
    );
  }
  function pilot(p, lang = p.lang) {
    const t = (fr, ar) => (lang === 'ar' ? ar : fr);
    const taka = p.kind === 'takaful',
      mobile = p.kind === 'mobile';
    const a = p.params;
    const money = (x) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(x) + ' MRU';
    const inputs = taka
      ? [
          [
            'index',
            p.cover?.index ||
              t('Indice de végétation simulé (0–100)', 'مؤشر الغطاء النباتي الافتراضي (0–100)'),
            25,
            100,
          ],
          ['trigger', t('Seuil de déclenchement (0–100)', 'عتبة التعويض (0–100)'), 35, 100],
          [
            'exposed',
            p.cover
              ? t('Contrats exposés (%)', 'العقود المعرضة (%)')
              : t('Exploitations dans la zone (%)', 'نسبة المستغلات في المنطقة (%)'),
            40,
            100,
          ],
          ['reserve', t('Réserve disponible • MRU', 'الاحتياطي المتاح • MRU'), 200000, 1e12],
        ]
      : mobile
        ? [
            ['payments', t('Paiements mensuels par commerçant', 'الدفعات الشهرية لكل تاجر'), 240, 1e6],
            ['ticket', t('Panier moyen • MRU', 'متوسط العملية • MRU'), 200, 1e8],
            ['fee', t('Commission sur le montant (%)', 'عمولة على المبلغ (%)'), 0.5, 100],
            ['failure', t('Transactions échouées (%)', 'العمليات الفاشلة (%)'), 3, 100],
          ]
        : [
            ['reach', t('Public joignable par an', 'حجم الجمهور المتاح سنويًا'), 1000, 1e7],
            ['conversion', t('Conversion envisagée (%)', 'نسبة التحويل المفترضة (%)'), 25, 100],
            ['capacity', t('Capacité annuelle de service', 'الطاقة التشغيلية السنوية'), 300, 1e7],
            ['overrun', t('Surcoût variable (%)', 'زيادة التكلفة المتغيرة (%)'), 10, 1000],
          ];
    const values = Object.fromEntries(
      inputs.map(([k, , v, max]) => [
        k,
        Number.isFinite(p.pilot?.[k]) && p.pilot[k] >= 0 && p.pilot[k] <= max ? p.pilot[k] : v,
      ]),
    );
    let heading, metrics, method, market, steps;
    if (taka) {
      heading = t('Test du fonds en année de sécheresse', 'اختبار الصندوق في سنة جفاف');
      const active = values.index <= values.trigger;
      const beneficiaries = active ? Math.round((a.units * values.exposed) / 100) : 0;
      const amount = beneficiaries * a.payout;
      const balance = values.reserve + a.units * (a.price - a.cost) - a.fixed - amount;
      metrics = [
        [t('Exploitations indemnisées', 'المستغلات المعوّضة'), String(beneficiaries)],
        [t('Indemnités à verser', 'التعويضات المستحقة'), money(amount)],
        [t('Solde après versements', 'الرصيد بعد التعويض'), money(balance)],
      ];
      method = t(
        'Si l’indice est inférieur ou égal au seuil, chaque exploitation de la zone reçoit le forfait. Solde = réserve + cotisations − frais de gestion − charges fixes − indemnités. Le test simule un choc commun, sans présumer de la solvabilité du fonds.',
        'إذا بلغ المؤشر العتبة أو انخفض دونها تتلقى كل مستغلة بالمنطقة التعويض المحدد. الرصيد = الاحتياطي + الاشتراكات − رسوم الإدارة − التكاليف الثابتة − التعويضات. المحاكاة تختبر صدمة مشتركة ولا تحسم ملاءة الصندوق.',
      );
      market = t(
        'Segmenter les petits éleveurs par zone de pâturage, taille du troupeau et mobilité. Comparer le coût des aliments, les ventes d’urgence et l’entraide existante à la cotisation envisagée.',
        'تقسيم صغار المنمين حسب منطقة الرعي وحجم القطيع والتنقل. مقارنة تكلفة الأعلاف والبيع الاضطراري والتضامن القائم بالاشتراك المقترح.',
      );
      steps = [
        t(
          'Cartographier les parcours avec les coopératives et identifier une série indépendante de mesures.',
          'تحديد مسارات الرعي مع التعاونيات واختيار سلسلة قياسات مستقلة.',
        ),
        t(
          'Rejouer les saisons passées et compter séparément pertes sans indemnité et versements sans perte.',
          'إعادة محاكاة المواسم السابقة وحصر الخسارة دون تعويض والتعويض دون خسارة.',
        ),
        t(
          'Tester le règlement et les recours. Faire examiner les réserves, les contrats et la gouvernance du fonds.',
          'تجربة الصرف والاعتراض ومراجعة الاحتياطات والعقود وحوكمة الصندوق.',
        ),
      ];
      if (p.cover) {
        heading = p.cover.index;
        metrics[0][0] = t('Contrats indemnisés', 'العقود المعوضة');
        method = t(
          'Si l’indice est inférieur ou égal au seuil, les contrats exposés sont indemnisés. Le solde retranche les frais et les indemnités des réserves et des cotisations.',
          'تُعوض العقود المعرضة إذا بلغ المؤشر العتبة أو انخفض عنها. يخصم الرصيد النفقات والتعويضات من الاحتياطي والاشتراكات.',
        );
        market = p.problem;
        steps = [p.technical, p.risk, p.cover.finish];
      }
    } else if (mobile) {
      heading = t('Encaissement marchand par QR', 'تحصيل مدفوعات التجار عبر QR');
      const n = a.units * values.payments * (1 - values.failure / 100);
      const volume = n * values.ticket;
      const fees = (volume * values.fee) / 100;
      metrics = [
        [t('Volume mensuel traité', 'قيمة العمليات الشهرية'), money(volume)],
        [t('Commissions mensuelles', 'العمولات الشهرية'), money(fees)],
        [t('Flux annuel du service', 'التدفق السنوي للخدمة'), money(fees * 12 - a.units * a.cost - a.fixed)],
      ];
      method = t(
        'Seuls les paiements réussis génèrent une commission. Le flux annuel remplace la recette forfaitaire par douze mois de commissions et déduit les coûts du modèle financier. Aucun paiement réel n’est effectué.',
        'تستحق العمولة على العمليات الناجحة فقط. يستبدل التدفق السنوي الإيراد الثابت بعمولات اثني عشر شهرًا ويخصم تكاليف النموذج المالي. لا تُنفذ أي دفعة فعلية.',
      );
      market = t(
        'Comparer espèces, transfert direct et QR chez les commerçants de Nouakchott. Mesurer séparément l’attente en caisse, les erreurs de montant et le délai avant disponibilité des fonds.',
        'مقارنة النقد والتحويل المباشر والدفع بالرمز لدى تجار نواكشوط. قياس زمن الانتظار وأخطاء المبلغ ومهلة إتاحة الأموال بشكل منفصل.',
      );
      steps = [
        t(
          'Recruter des boutiques de tailles différentes et relever une semaine de référence.',
          'اختيار متاجر بأحجام مختلفة وتسجيل أسبوع مرجعي.',
        ),
        t(
          'Simuler un encaissement, une interruption de réseau et un remboursement. Vérifier le rapprochement quotidien.',
          'محاكاة التحصيل وانقطاع الشبكة والاسترداد والتحقق من المطابقة اليومية.',
        ),
        t(
          'Comparer taux de succès, coût par opération et réutilisation avant de proposer une extension.',
          'مقارنة معدل النجاح وتكلفة العملية وتكرار الاستخدام قبل التوسع.',
        ),
      ];
    } else {
      heading = t('Demande et capacité de service', 'الطلب والطاقة التشغيلية');
      const demand = Math.round((values.reach * values.conversion) / 100);
      const served = Math.min(demand, values.capacity);
      const margin = a.price - a.cost * (1 + values.overrun / 100);
      metrics = [
        [t('Demande estimée', 'الطلب التقديري'), String(demand)],
        [t('Clients servis', 'العملاء المخدومون'), String(served)],
        [t('Flux annuel sous contrainte', 'التدفق السنوي بعد القيود'), money(served * margin - a.fixed)],
      ];
      method = t(
        'Le nombre de clients servis est limité par la capacité. Le flux déduit les coûts variables majorés et les charges fixes. La conversion reste à vérifier par un pilote.',
        'عدد العملاء المخدومين محدود بالطاقة التشغيلية. يخصم التدفق التكاليف المتغيرة بعد زيادتها والمصاريف الثابتة. تحتاج نسبة التحويل إلى تحقق ميداني.',
      );
      market =
        t('Comparer les solutions déjà utilisées par ', 'مقارنة الحلول التي تستخدمها حاليًا فئة ') +
        p.audience +
        t(' avec l’offre proposée — ', ' مع العرض المقترح — ') +
        p.offer;
      steps = [
        p.method,
        p.technical,
        t(
          'Mesurer les usages répétés, les abandons et le coût réel du service avant de revoir la capacité.',
          'قياس تكرار الاستخدام والتخلي عن الخدمة وتكلفتها الفعلية قبل مراجعة الطاقة التشغيلية.',
        ),
      ];
    }
    if (p.workflow) {
      heading = t('Demande et capacité • ', 'الطلب والطاقة • ') + p.workflow.unit;
      inputs[0][1] = t('Volume potentiel annuel • ', 'الحجم السنوي المحتمل • ') + p.workflow.unit;
      metrics[1][0] = t('Volume servi', 'الحجم المنجز');
      method = t(
        'Volume servi = minimum entre volume converti et capacité. Le flux retranche les coûts variables majorés et les charges fixes.',
        'الحجم المنجز هو الأصغر بين الطلب المتوقع والطاقة. يخصم التدفق التكاليف المتغيرة بعد زيادتها والتكاليف الثابتة.',
      );
    }
    const format = ([k, label]) => label + ' · ' + values[k];
    return {
      heading,
      inputs,
      values,
      metrics,
      method,
      market,
      steps,
      sections: [
        { heading: t('Marché et alternatives', 'السوق والبدائل'), lines: [market] },
        {
          heading,
          lines: [
            t(
              'Scénario illustratif indépendant de la prévision centrale.',
              'سيناريو توضيحي مستقل عن التوقع الأساسي.',
            ),
            ...inputs.map(format),
            ...metrics.map(([label, v]) => label + ' · ' + v),
            method,
          ],
        },
        {
          heading: t('Plan du pilote', 'خطة التجربة الميدانية'),
          lines: steps.map((l, i) => i + 1 + ' — ' + l),
        },
      ],
    };
  }

  // The simulator uses no real payment or device connection. All events are replayable from the inputs.
  function simulator(p, lang = p.lang) {
    const t = (fr, ar) => (lang === 'ar' ? ar : fr),
      a = p.params,
      b = plan(p),
      r = projection(p),
      test = pilot(p, lang).values;
    const currency = (x) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(x) + ' MRU';
    const title = p.title + ' ' + p.offer;
    const inferred = /livraison|transport|logisti|نقل|توصيل/iu.test(title)
      ? 'delivery'
      : /recycl|product|usine|agric|élevage|مصنع|إنتاج|زراع|تدوير/iu.test(title)
        ? 'production'
        : /abonn|formation|logiciel|plateforme|اشتراك|منصة|تكوين/iu.test(title)
          ? 'subscription'
          : 'service';
    const model = p.kind === 'custom' ? p.workflow?.model || inferred : p.kind;
    const profiles = {
      takaful: t(
        [
          'Fonds indiciel',
          'exploitations',
          'Enregistrer les cotisations',
          'Lire l’indice de végétation',
          'Régler les indemnités',
        ],
        [
          'صندوق التكافل المؤشري',
          'مستغلة',
          'تسجيل الاشتراكات',
          'قراءة مؤشر الغطاء النباتي',
          'تسوية التعويضات',
        ],
      ),
      mobile: t(
        [
          'Terminal de paiement QR',
          'transactions',
          'Émettre la demande QR',
          'Vérifier la confirmation',
          'Rapprocher le règlement',
        ],
        ['محطة الدفع بالرمز QR', 'عملية', 'إنشاء طلب الدفع', 'التحقق من التأكيد', 'مطابقة التسوية'],
      ),
      production: t(
        [
          'Atelier de production',
          'unités',
          'Lancer le lot',
          'Contrôler la qualité',
          'Livrer les unités conformes',
        ],
        ['ورشة الإنتاج', 'وحدة', 'بدء الإنتاج', 'فحص الجودة', 'تسليم الوحدات المطابقة'],
      ),
      delivery: t(
        [
          'Suivi des livraisons',
          'commandes',
          'Affecter les commandes',
          'Contrôler les livraisons',
          'Encaisser à réception',
        ],
        ['تتبع التوصيل', 'طلب', 'توزيع الطلبات', 'فحص التسليم', 'تحصيل المبالغ عند الاستلام'],
      ),
      subscription: t(
        [
          'Cycle des abonnements',
          'abonnés',
          'Activer les comptes',
          'Suivre les résiliations',
          'Facturer les comptes actifs',
        ],
        ['دورة الاشتراكات', 'مشترك', 'تفعيل الحسابات', 'رصد الإلغاء', 'فوترة الحسابات النشطة'],
      ),
      service: t(
        [
          'Parcours de service',
          'demandes',
          'Enregistrer les demandes',
          'Vérifier les places',
          'Clôturer les prestations',
        ],
        ['مسار الخدمة', 'طلب', 'تسجيل الطلبات', 'فحص الطاقة الاستيعابية', 'إتمام الخدمات'],
      ),
    };
    const [heading, unit, ...steps] = p.cover
      ? [p.cover.index, p.cover.unit, p.cover.start, p.cover.control, p.cover.finish]
      : profiles[model];
    const custom = p.kind === 'custom' && p.workflow;
    if (custom?.start) steps.splice(0, 3, custom.start, custom.control, custom.finish);
    const tka = model === 'takaful',
      qr = model === 'mobile';
    const inputs = tka
      ? [
          ['index', p.cover?.index || t('Indice observé (simulation)', 'المؤشر المحاكى'), test.index, 100],
          ['exposed', t('Part exposée (%)', 'الحصة المعرضة (%)'), test.exposed, 100],
          ['reserve', t('Réserve • MRU', 'الاحتياطي • MRU'), test.reserve, 1e12],
        ]
      : qr
        ? [
            ['ticket', t('Montant • MRU', 'المبلغ • MRU'), test.ticket, 1e8],
            ['fee', t('Commission (%)', 'العمولة (%)'), test.fee, 100],
            ['connected', t('Réseau • 1 en ligne / 0 hors ligne', 'الشبكة • 1 متصلة / 0 منقطعة'), 1, 1],
          ]
        : [
            ['quantity', custom?.unit || unit, Math.min(a.units, test.reach), 1e7],
            ['capacity', t('Capacité', 'الطاقة'), test.capacity, 1e7],
            [
              'loss',
              {
                production: t('Rebuts', 'التالف'),
                delivery: t('Retours', 'المرتجعات'),
                subscription: t('Résiliations', 'الإلغاءات'),
                service: t('Annulations', 'الإلغاءات'),
              }[model] + ' (%)',
              5,
              100,
            ],
          ];
    const v = Object.fromEntries(inputs.map(([k, , def]) => [k, p.simulation?.[k] ?? def]));
    const stage = p.simulation?.stage || 0;
    let billable = a.units,
      ledger,
      outcome,
      blocked = false;
    if (tka) {
      const triggered = v.index <= test.trigger;
      const n = triggered ? Math.round((a.units * v.exposed) / 100) : 0;
      const available =
        v.reserve + a.units * (a.price * (1 - b.loss / 100) - a.cost - b.distribution) - r.fixed;
      const due = n * a.payout;
      blocked = available < due;
      outcome = blocked
        ? t('Réserve insuffisante • règlement bloqué', 'احتياطي غير كافٍ • الصرف موقوف')
        : triggered
          ? t('Seuil atteint', 'تحققت العتبة')
          : t('Aucun déclenchement', 'لم تتحقق العتبة');
      ledger = [
        t('Disponible avant règlement', 'المتاح قبل الصرف') + ' · ' + currency(available),
        v.index + ' / ' + test.trigger + ' · ' + n + ' ' + unit + ' · ' + currency(due),
        t('Solde après règlement', 'الرصيد بعد التسوية') + ' · ' + currency(available - due),
      ];
    } else if (qr) {
      blocked = !v.connected || !v.ticket;
      outcome = blocked
        ? t('Paiement non confirmé • aucune commission', 'دفعة غير مؤكدة • لا عمولة')
        : t('Paiement confirmé', 'تم تأكيد الدفع');
      ledger = [
        t('Demande', 'طلب') + ' · ' + currency(v.ticket),
        t('Commission', 'العمولة') + ' · ' + currency(blocked ? 0 : (v.ticket * v.fee) / 100),
        t('Net commerçant', 'صافي التاجر') + ' · ' + currency(v.ticket * (1 - v.fee / 100)),
        t('Remboursement total • net et commission annulés', 'استرداد كامل • إلغاء الصافي والعمولة') +
          ' · 0 MRU',
      ];
      steps.push(t('Rembourser', 'استرداد'));
    } else {
      const planned = Math.min(v.quantity, v.capacity),
        served = Math.round(planned * (1 - v.loss / 100));
      billable = served;
      const billed = served * a.price * (1 - b.loss / 100);
      const incurred = ['production', 'delivery'].includes(model) ? planned : served;
      const costs = incurred * (a.cost + b.distribution) + r.fixed;
      outcome =
        planned < v.quantity
          ? t('Capacité saturée', 'بلوغ حد الطاقة')
          : t('Capacité suffisante', 'الطاقة كافية');
      ledger = [
        p.offer + ' · ' + v.quantity + ' → ' + planned,
        t('Unités facturées', 'الوحدات المفوترة') + ' · ' + served + ' / ' + planned,
        t('Encaissements − coûts annuels', 'التحصيل − التكاليف السنوية') +
          ' · ' +
          currency(billed) +
          ' − ' +
          currency(costs) +
          ' = ' +
          currency(billed - costs),
      ];
    }
    const checks = [
      r.margin > 0,
      r.breakEven !== null && r.units >= r.breakEven,
      r.npv >= 0,
      p.answers?.length >= p.sample,
      ...(p.checks || Array(5).fill(false)),
    ];
    const score = Math.round((checks.filter(Boolean).length * 100) / checks.length);
    const summary = [
      t('Préparation du pilote', 'جاهزية التجربة') + ' · ' + score + ' %',
      t('Tarif unitaire plancher', 'أدنى سعر للوحدة') + ' · ' + (r.floor === null ? '—' : currency(r.floor)),
      t('Marge unitaire', 'هامش الوحدة') + ' · ' + currency(r.margin),
    ];
    const method = t(
      'Score indicatif sur neuf contrôles de même poids. Marge positive, seuil atteint, VAN non négative, cible de collecte atteinte et cinq vérifications du registre.',
      'الدرجة استرشادية لتسعة بنود متساوية الوزن. هامش موجب وبلوغ التعادل وقيمة حالية غير سالبة وبلوغ هدف الاستبيان وخمسة بنود من سجل الفرضيات.',
    );
    const maxStage = blocked ? 2 : steps.length;
    return {
      model,
      billable,
      heading,
      inputs,
      values: v,
      steps,
      stage,
      ledger,
      blocked,
      outcome,
      summary,
      method,
      maxStage,
      lines: [
        p.offer,
        ...summary,
        method,
        ...inputs.map(([k, label]) => label + ' · ' + v[k]),
        ...steps.map((s, i) => s + ' — ' + (i < maxStage ? ledger[i] : t('Bloqué', 'موقوف'))),
        outcome,
        t('Étapes exécutées', 'الخطوات المنفذة') + ' · ' + stage + ' / ' + steps.length,
      ],
    };
  }
  // Vector identity. Only numeric values and fixed paths are interpolated into the markup.
  function identity(p) {
    const subject = p.title + ' ' + p.offer;
    const sector =
      p.kind !== 'custom'
        ? p.kind
        : /recycl|déchet|plastic|تدوير|نفايات|بلاستيك/iu.test(subject)
          ? 'cycle'
          : /agric|elevage|élevage|farm|زراع|مواش/iu.test(subject)
            ? 'field'
            : /santé|health|médic|صيدل|صح[ةي]/iu.test(subject)
              ? 'care'
              : /transport|livraison|logisti|delivery|توصيل|نقل/iu.test(subject)
                ? 'route'
                : /formation|école|éduc|تعليم|تكوين/iu.test(subject)
                  ? 'book'
                  : /banque|financ|crédit|تمويل|مصرف/iu.test(subject)
                    ? 'bank'
                    : 'star';
    let h = 11;
    for (const c of p.logoId || p.title + '|' + p.name) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0;
    return {
      sector: [
        'print',
        'buying',
        'lockers',
        'kitchen',
        'parking',
        'power',
        'carts',
        'roofs',
        'usage',
        'fishing',
        'climate',
        'carbon',
        'wool',
        'shells',
      ].includes(p.idea?.code)
        ? p.idea.code
        : sector,
      h,
    };
  }
  function emblem({ sector, h }, round = false) {
    // Keep the emblem inside the circular picture frames used by the slide master.
    // Each mark is built out of the white silhouette, accent and negative space.
    const marks = {
      print: [
        '#008776',
        '#032e38',
        '#ffda4c',
        'M31 33V15H61L69 23V33H63V26L58 21H37V33ZM25 37H75Q85 37 85 47V61Q85 67 78 67H73L69 53H31L27 67H22Q15 67 15 61V47Q15 37 25 37Z',
        'M34 57H66L74 82H26Z',
        'M37 63H63L64 67H36ZM34 72H66L67 76H33ZM62 45a3 3 0 1 0 6 0a3 3 0 1 0-6 0M72 45a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
      ],
      buying: [
        '#6a288d',
        '#24133d',
        '#6bffb2',
        'M19 49H81L72 80H28ZM14 39Q15 29 29 29L34 33L28 39ZM86 39Q85 29 71 29L66 33L72 39ZM36 34Q50 13 64 34L58 36H42ZM43 18a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21a5 5 0 1 0 10 0a5 5 0 1 0-10 0M69 21a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
        'M11 43H30L42 30H58L70 43H89L86 51H67L55 38H45L33 51H14Z',
        'M32 56H38L41 73H35ZM47 56H53V73H47ZM62 56H68L65 73H59Z',
      ],
      lockers: [
        '#155397',
        '#06163e',
        '#ffc531',
        'M21 23L42 14L81 21L63 31ZM20 27L39 31V48L20 44ZM43 32L61 35V52L43 49ZM20 48L39 52V69L20 65ZM20 69L61 77V86L20 78ZM65 35L81 25V74L65 85Z',
        'M43 53L61 56V73L43 70Z',
        'M30 36H35V41H30ZM47 39H52V44H47ZM30 57H35V62H30ZM47 60H52V65H47Z',
      ],
      kitchen: [
        '#ae3440',
        '#420625',
        '#ffbe39',
        'M28 54C6 50 12 20 32 27Q27 33 33 44C29 6 72 6 68 38Q72 34 71 27C90 25 94 52 72 55L28 72Z',
        'M28 76Q52 62 72 60V82Q51 74 28 83Z',
        '',
      ],
      parking: [
        '#24427b',
        '#101534',
        '#ffd039',
        'M19 25H25V76H75V25H81V82H19ZM30 44V35L37 22H63L70 35V44H64V41H36V44ZM30 72V65L36 55H64L70 65V72Z',
        'M29 46H71V50H29ZM12 76H88V81H12ZM46 73V63H40L50 53L60 63H54V73Z',
        'M37 32L40 26H60L63 32ZM35 35H41V38H35ZM59 35H65V38H59Z',
      ],
      power: [
        '#00716c',
        '#031f33',
        '#ffcf30',
        'M18 37H76Q83 37 83 45V66L70 79H18Q13 79 13 73V43Q13 37 18 37ZM23 33L29 23H47L53 33H46L43 29H33L30 33Z',
        'M54 34A12 12 0 1 1 76 34ZM62 16V9H67V16ZM77 21L82 16L85 20L80 25ZM49 20L45 15L49 12L53 17ZM22 49H29V59H22ZM32 49H39V59H32ZM42 49H49V59H42Z',
        'M70 41L54 60H63L59 74L77 53H68ZM22 65H31V69H22ZM36 65H45V69H36Z',
      ],
      carts: [
        '#692689',
        '#1a123e',
        '#66edf4',
        'M14 43L32 19H87L69 43ZM23 46H28V60H66V46H71V60H82L73 73H51A14 14 0 0 0 24 73H17V60H23ZM29 76a9 9 0 1 0 18 0a9 9 0 1 0-18 0M61 73H66V81H61Z',
        'M26 38L37 24H76L65 38ZM33 53a6 6 0 1 0 12 0a6 6 0 1 0-12 0M57 57Q48 58 48 48Q58 48 57 57ZM58 55Q57 46 65 46Q65 55 58 55Z',
        'M43 22H46L33 40H30ZM59 22H62L49 40H46ZM29 29H75V32H29ZM34 76a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
      ],
      roofs: [
        '#14608b',
        '#021733',
        '#ffcb34',
        'M10 62L34 39L65 63H88V73H62L35 52L17 70ZM30 63H36V69H30ZM39 63H45V69H39ZM30 72H36V78H30ZM39 72H45V78H39Z',
        'M40 38H66L88 59H67ZM58 25a9 9 0 1 0 18 0a9 9 0 1 0-18 0M25 32L38 17V25L47 31L53 23L56 27L48 37L34 28V34Z',
        '',
      ],
      usage: [
        '#047866',
        '#002c31',
        '#ffd232',
        'M13 62A37 37 0 0 1 49 19V33Q24 36 27 58ZM43 61Q41 55 49 50L78 30L56 65A8 8 0 0 1 43 61ZM34 75H66V80H34Z',
        'M52 19Q65 19 74 27L61 36L52 33ZM81 34Q89 47 87 62L73 58L72 48Z',
        'M16 39L30 44L29 47L15 42ZM28 22L37 35L34 37L25 24Z',
      ],
      fishing: [
        '#094da4',
        '#051335',
        '#45eada',
        'M32 52Q52 18 87 37Q62 65 32 52ZM31 47L13 33Q23 49 17 63ZM44 34Q55 21 68 26Q56 27 44 34Z',
        'M17 69C39 39 61 78 84 51C66 87 41 50 17 69ZM25 77C44 59 54 83 72 72C52 92 46 71 25 77Z',
        'M65 28Q51 42 66 56L70 56Q56 42 69 28ZM70 39a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
      ],
      climate: [
        '#008363',
        '#05313a',
        '#8afa88',
        'M29 39C11 39 15 16 33 21C40 6 60 9 65 22C82 17 88 39 71 39ZM48 78Q20 77 19 55Q44 55 48 78ZM26 85Q50 74 74 85Z',
        'M51 78Q47 51 82 51Q78 77 51 78ZM32 42Q33 56 26 53Q21 51 32 42ZM48 42Q49 59 41 56Q35 53 48 42ZM64 42Q65 53 58 51Q54 49 64 42Z',
        'M49 79L72 58L54 80ZM45 80L30 64L49 78Z',
      ],
      carbon: [
        '#632c70',
        '#22132c',
        '#ffbc36',
        'M17 32L48 14V24L26 37V63L48 76V86L17 68ZM52 14L83 32L74 37L52 24ZM83 36V68L52 86V76L74 63V41ZM36 62h5v5h-5ZM45 67h4v4h-4ZM53 63h5v5h-5ZM62 58h4v4h-4Z',
        'M35 55Q21 34 67 29Q72 58 41 58L59 38Z',
        '',
      ],
      wool: [
        '#ad3e56',
        '#430d2f',
        '#ffcc5c',
        'M20 58C5 45 19 31 30 32Q16 25 38 18C55 13 66 33 56 45C44 59 28 43 38 35C47 28 53 40 45 41Q45 37 41 40C42 48 53 44 53 36C52 20 21 27 23 47Q24 55 34 59V69Q25 68 20 58ZM39 60L54 51L64 33L84 43L59 57L39 50ZM39 68L59 77L83 63V71L59 85L39 76Z',
        'M39 54L59 62L84 47V58L59 72L39 63Z',
        '',
      ],
      shells: [
        '#145e94',
        '#061a49',
        '#ffca4d',
        'M38 62L13 43Q11 30 22 30ZM41 59L24 26Q26 15 36 19ZM44 55L39 16Q48 7 55 16L50 49ZM54 48L59 19Q70 15 72 27L62 44ZM67 42L76 30Q86 33 84 40ZM34 64L67 48L86 55V71L53 86L34 78Z',
        'M34 64L67 48L86 55L53 71Z',
        'M57 73L67 68V75L57 80ZM71 66L81 61V68L71 73Z',
      ],
    };
    if (Object.hasOwn(marks, sector)) {
      const [start, end, accent, light, highlight, cut] = marks[sector];
      const key = 'badge' + (h >>> 0);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><defs><linearGradient id="${key}" x1="0%" y1="0%" x2="${55 + (h % 44)}%" y2="100%"><stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient></defs><circle cx="50" cy="50" r="49.5" fill="url(#${key})"/><g transform="translate(5 5) scale(.9)"><path fill="white" d="${light}"/><path fill="${accent}" d="${highlight}"/>${cut ? '<path fill="' + end + '" d="' + cut + '"/>' : ''}</g></svg>`;
    }
    const motifs = {
      takaful:
        '<path d="M50 17 78 28V49Q78 68 50 84 22 68 22 49V28Z"/><path stroke="ACC" d="m35 48 10 11 21-22"/>',
      mobile:
        '<rect x="29" y="15" width="42" height="70" rx="9"/><path d="M46 74H54M43 25H57"/><path stroke="ACC" d="M17 50H56M46 40 56 50 46 60"/>',
      solar:
        '<circle cx="50" cy="50" r="18"/>' +
        Array.from(
          { length: 8 },
          (_, i) => '<path transform="rotate(' + i * 45 + ' 50 50)" d="M50 17V23"/>',
        ).join(''),
      cycle: [0, 120, 240]
        .map(
          (r, i) =>
            '<path stroke="' +
            (i ? 'white' : 'ACC') +
            '" transform="rotate(' +
            r +
            ' 50 50)" d="M25 42 40 20Q47 11 54 21L66 40M52 36 66 40 70 26"/>',
        )
        .join(''),
      field:
        '<path d="M29 72Q15 23 80 22 82 80 29 72Z"/><path stroke="ACC" d="m22 82 40-42M41 62V45M41 62H58"/>',
      care: '<path d="M50 80 22 52Q7 26 32 22 42 20 50 32 59 20 69 22 94 26 78 52Z"/><path stroke="ACC" d="M37 50H63M50 37V63"/>',
      route:
        '<path d="M22 76Q66 70 44 54T72 25M59 17 76 24 69 41"/><circle stroke="ACC" cx="23" cy="75" r="6"/>',
      bank: '<path d="M19 39 50 19 81 39ZM20 79H80M30 49V68M70 49V68"/><path stroke="ACC" d="M50 49V68"/>',
      book: '<path d="M50 35Q37 23 17 25V67Q38 66 50 77 62 66 83 67V25Q64 22 50 35Z"/><path stroke="ACC" d="M50 35V77"/>',
      star: Array.from(
        { length: 3 + (h % 5) },
        (_, i) =>
          '<path stroke="' +
          (i ? 'white' : 'ACC') +
          '" transform="rotate(' +
          (i * 360) / (3 + (h % 5)) +
          ' 50 50)" d="M50 42 39 23 50 15 60 28"/>',
      ).join(''),
    };
    const hue =
      ({
        takaful: 150,
        mobile: 207,
        cycle: 138,
        solar: 23,
        field: 106,
        care: 337,
        route: 218,
        book: 257,
        bank: 183,
        star: h % 360,
      }[sector] +
        (h % 37)) %
      360;
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="' +
      (round ? 48 : 20 + (h % 26)) +
      '" fill="hsl(' +
      hue +
      ',69%,26%)"/><g fill="none" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' +
      motifs[sector].replaceAll('ACC', 'hsl(' + ((hue + 270) % 360) + ',90%,70%)') +
      '</g></svg>'
    );
  }
  const api = {
    normalizeTitle,
    withHypotheses,
    labelsFor,
    identity,
    emblem,
    simulator,
    plan,
    planLimits,
    projection,
    sensitivity,
    yieldRate,
    pilot,
    presets,
    create,
    stats,
    scenarios,
    valid,
    limits,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ResearchModel = api;
})(globalThis);
