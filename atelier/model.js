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
    return p.questions.map(({ type, threshold }, i) => {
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
    const units = Math.round(a.units * (1 + (direction < 0 ? -b.low : direction ? b.high : 0) / 100));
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
      const count = Math.round(units * (1 + a.growth / 100) ** i),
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
      frequency,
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
    if (!validPlan(p)) return false;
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
    let ledger,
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
      t('Prix plancher annuel', 'السعر السنوي الأدنى') + ' · ' + (r.floor === null ? '—' : currency(r.floor)),
      t('Marge unitaire', 'هامش الوحدة') + ' · ' + currency(r.margin),
    ];
    const method = t(
      'Score indicatif sur neuf contrôles de même poids. Marge positive, seuil atteint, VAN non négative, cible de collecte atteinte et cinq vérifications du registre.',
      'الدرجة استرشادية لتسعة بنود متساوية الوزن. هامش موجب وبلوغ التعادل وقيمة حالية غير سالبة وبلوغ هدف الاستبيان وخمسة بنود من سجل الفرضيات.',
    );
    const maxStage = blocked ? 2 : steps.length;
    return {
      model,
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
  function emblem({ sector, h }) {
    const motifs = {
      print:
        '<path d="M32 34V17H68V34M30 67H18V35H82V67H70M32 54H68V83H32Z"/><path stroke="ACC" d="M44 66H56M69 45H70"/>',
      buying:
        '<path d="M18 40H82L73 75H27ZM39 52V64M61 52V64"/><path stroke="ACC" d="M30 40 45 20M70 40 55 20"/>',
      lockers:
        '<path d="M23 18H77V82H23ZM50 18V82M23 50H77"/><path stroke="ACC" d="M39 33V37M61 33V37M39 64V68M61 64V68"/>',
      kitchen:
        '<path d="M32 68V55C6 52 15 21 35 27Q50 6 65 27C85 21 94 52 68 55V68Z"/><path stroke="ACC" d="M32 79H68M50 66V48"/>',
      parking:
        '<path d="M35 73V24H53C79 24 79 54 53 54H35"/><path stroke="ACC" d="M23 83H77M63 71 72 62 81 71"/>',
      power: '<path d="M23 33H76V72H23ZM33 72V79M65 72V79"/><path stroke="ACC" d="M55 18 39 52H60L47 79"/>',
      carts:
        '<path d="M17 30H83L72 17H28ZM28 30V66H73V30M28 47H73"/><path stroke="ACC" d="M42 17 38 30M58 17 62 30"/><circle cx="36" cy="76" r="5"/><circle cx="65" cy="76" r="5"/>',
      roofs:
        '<path d="M17 57 50 37 83 57M29 58V80H71V58"/><path stroke="ACC" d="M22 23 39 34 56 17M44 17H56V29"/>',
      usage:
        '<path d="M22 68A32 32 0 1 1 78 68ZM50 27V35M26 42 32 46M74 42 68 46"/><path stroke="ACC" d="M50 59 65 38M38 79H62"/>',
      fishing:
        '<path d="M16 35 35 47Q58 20 84 48 58 76 35 49L16 62Z"/><path stroke="ACC" d="M68 46H69M29 76Q39 70 50 76T71 76"/>',
      climate:
        '<path d="M23 46C6 27 33 17 40 27 51 6 77 22 75 32Q88 34 82 46ZM50 81V57M48 74Q29 75 28 57 46 57 48 74Z"/><path stroke="ACC" d="M52 77Q52 57 73 58 70 77 52 77Z"/>',
      carbon:
        '<path d="M50 15 80 33V67L50 85 20 67V33ZM34 66Q21 43 65 30 78 64 34 66Z"/><path stroke="ACC" d="M36 64 56 43"/>',
      wool: '<path d="M23 60Q7 38 31 33 33 11 53 22 73 15 74 37 96 52 73 66 51 76 23 60Z"/><path stroke="ACC" d="M28 74 50 81 74 74M36 50Q50 30 62 50"/>',
      shells:
        '<path d="M40 78 16 41Q16 26 32 26 41 12 50 22 59 12 68 26 84 26 84 41L60 78Z"/><path stroke="ACC" d="M50 26V75M32 31 46 75M68 31 54 75"/>',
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
      (20 + (h % 26)) +
      '" fill="hsl(' +
      hue +
      ',69%,26%)"/><g fill="none" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">' +
      motifs[sector].replaceAll('ACC', 'hsl(' + ((hue + 270) % 360) + ',90%,70%)') +
      '</g></svg>'
    );
  }
  const api = {
    normalizeTitle,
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
