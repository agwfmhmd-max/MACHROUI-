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
  function scenarios(p) {
    if (p.kind === 'solar') return [];
    const a = p.params,
      mutual = p.kind === 'takaful';
    return [-1, 0, 1].map((direction) => {
      const units = Math.round(a.units * (1 + 0.2 * direction));
      const frequency = mutual ? Math.min(100, a.frequency * (1 - 0.25 * direction)) : 0;
      const margin = a.price - a.cost - (mutual ? (frequency * a.payout) / 100 : 0);
      const years = Array.from(
        { length: 5 },
        (_, i) => Math.round(units * (1 + a.growth / 100) ** i) * margin - a.fixed,
      );
      const npv = years.reduce((v, x, i) => v + x / (1 + a.discount / 100) ** (i + 1), -a.investment);
      return { units, frequency, margin, years, npv, breakEven: margin > 0 ? Math.ceil(a.fixed / margin) : null };
    });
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
    if (p.pilot !== undefined) {
      if (!p.pilot || typeof p.pilot !== 'object' || Array.isArray(p.pilot) || p.kind === 'solar') return false;
      const fields = pilot(p).inputs;
      if (
        !Object.keys(p.pilot).every((k) =>
          fields.some(([key, , , max]) => k === key && range(p.pilot[k], [0, max])),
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
          ['index', t('Indice de végétation simulé (0–100)', 'مؤشر الغطاء النباتي الافتراضي (0–100)'), 25, 100],
          ['trigger', t('Seuil de déclenchement (0–100)', 'عتبة التعويض (0–100)'), 35, 100],
          ['exposed', t('Exploitations dans la zone (%)', 'نسبة المستغلات في المنطقة (%)'), 40, 100],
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
        { heading: t('Plan du pilote', 'خطة التجربة الميدانية'), lines: steps.map((l, i) => i + 1 + ' — ' + l) },
      ],
    };
  }

  const api = { pilot, presets, create, stats, scenarios, valid, limits };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ResearchModel = api;
})(globalThis);
