(function (root) {
  'use strict';
  const M = root.ResearchModel;
  const fmt = (v) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(v);
  const tr = (lang) => (fr, ar) => (lang === 'ar' ? ar : fr);
  function result(p, s, question) {
    const t = tr(p.lang);
    if (!s.n) return t('Aucune réponse exploitable', 'لا توجد إجابات صالحة');
    if (question.type === 'text')
      return s.n + t(' commentaires à coder manuellement', ' إجابات تحتاج إلى تصنيف يدوي');
    if (question.type === 'number') return t('Médiane', 'الوسيط') + ' ' + fmt(s.median) + ' · n = ' + s.n;
    return (
      s.yes +
      '/' +
      s.n +
      ' · ' +
      fmt(s.rate) +
      ' % · ' +
      t('IC 95 %', 'فاصل 95٪') +
      ' [' +
      fmt(s.lo) +
      ' – ' +
      fmt(s.hi) +
      '] % · ' +
      (s.met
        ? t('Seuil atteint dans l’échantillon', 'تحققت العتبة في العينة')
        : t('Sous le seuil dans l’échantillon', 'دون العتبة في العينة'))
    );
  }
  function labels(lang, kind) {
    const t = tr(lang),
      m = kind === 'takaful';
    return {
      units: m
        ? t('Exploitations adhérentes', 'عدد المستغلات المشتركة')
        : t('Clients en année 1', 'عملاء السنة الأولى'),
      price: m
        ? t('Cotisation annuelle / exploitation', 'الاشتراك السنوي لكل مستغلة')
        : t('Recette annuelle / client', 'الإيراد السنوي لكل عميل'),
      cost: m
        ? t('Frais annuels de gestion / adhérent', 'رسوم التسيير السنوية لكل مشترك')
        : t('Coût annuel / client', 'التكلفة السنوية لكل عميل'),
      fixed: t('Charges fixes annuelles', 'التكاليف الثابتة السنوية'),
      investment: t('Investissement initial', 'الاستثمار الأولي'),
      growth: t('Croissance annuelle (%)', 'النمو السنوي (%)'),
      discount: t('Actualisation (%)', 'الخصم (%)'),
      frequency: t('Probabilité annuelle de déclenchement (%)', 'احتمال التعويض السنوي (%)'),
      payout: t('Indemnité par déclenchement', 'التعويض عند بلوغ العتبة'),
    };
  }
  function strategy(p, lang = p.lang) {
    const t = tr(lang),
      ins = p.kind === 'takaful',
      pay = p.kind === 'mobile';
    const topic = (a, b, c) => (ins ? a : pay ? b : c);
    const pest = topic(
      t(
        [
          'Associer les services pastoraux au choix des zones du pilote.',
          'Comparer la contribution au calendrier des ventes de bétail et au coût du fourrage.',
          'Tester la compréhension du fonds collectif avec les éleveurs mobiles et sédentaires.',
          'Comparer les séries de végétation aux pertes observées et publier la règle de déclenchement.',
          'Simuler une sécheresse simultanée dans plusieurs zones et le besoin de réserve.',
          'Faire vérifier le portage du risque, la gouvernance Takaful et les voies de recours.',
        ],
        [
          'إشراك المصالح الرعوية في تحديد مناطق التجربة.',
          'مقارنة الاشتراك بمواعيد بيع الماشية وتكلفة العلف.',
          'اختبار فهم الصندوق المشترك لدى المتنقلين والمستقرين.',
          'مقارنة بيانات الغطاء النباتي بالخسائر وتوضيح قاعدة التعويض.',
          'محاكاة جفاف متزامن بعدة مناطق وتقدير الاحتياطي.',
          'مراجعة تحمل المخاطر وحوكمة التكافل ومسار التظلم.',
        ],
      ),
      t(
        [
          'Clarifier le rôle des collectivités et des opérateurs dans le recrutement des commerces.',
          'Tester les commissions sur les petits paniers et le coût du retrait.',
          'Comparer la confiance dans le reçu numérique et le paiement en espèces.',
          'Mesurer les pannes, les doublons et le délai de confirmation par réseau.',
          'Examiner la continuité en cas de coupure et le cycle de vie des terminaux.',
          'Valider le statut du prestataire, le traitement des litiges et la protection des données.',
        ],
        [
          'تحديد دور البلديات والمشغلين في استقطاب التجار.',
          'اختبار العمولة على المشتريات الصغيرة وتكلفة السحب.',
          'مقارنة الثقة في الإيصال الرقمي والنقد.',
          'قياس الانقطاعات وتكرار المعاملات وزمن التأكيد حسب الشبكة.',
          'دراسة استمرارية الخدمة عند الانقطاع وعمر الأجهزة.',
          'التحقق من صفة مقدم الخدمة وتسوية النزاعات وحماية البيانات.',
        ],
      ),
      t(
        [
          'Identifier les acteurs publics à consulter pour ' + p.offer + '.',
          'Tester le prix face au pouvoir d’achat de ce public — ' + p.audience + '.',
          'Documenter les usages et les freins auprès de ' + p.audience + '.',
          'Tester le canal de livraison et sa solution de secours pour ' + p.offer + '.',
          'Quantifier les ressources consommées et les déchets par prestation.',
          'Vérifier les autorisations, contrats, recours et données nécessaires avant le pilote.',
        ],
        [
          'تحديد الجهات العامة المعنية بخدمة ' + p.offer + '.',
          'مقارنة السعر بالقدرة الشرائية للفئة ' + p.audience + '.',
          'دراسة العادات والعوائق لدى ' + p.audience + '.',
          'اختبار قناة تقديم الخدمة والبديل عند التعطل لخدمة ' + p.offer + '.',
          'تقدير استهلاك الموارد والمخلفات لكل خدمة.',
          'التحقق من التراخيص والعقود والتظلمات والبيانات اللازمة قبل التجربة.',
        ],
      ),
    );
    const swot = topic(
      t(
        [
          'Déclenchement vérifiable sur un indice commun.',
          'Décalage possible entre pertes réelles et indice.',
          'Mutualisation via des groupements pastoraux.',
          'Sécheresse corrélée et épuisement des réserves.',
        ],
        [
          'إمكانية التحقق من مؤشر موحد.',
          'احتمال اختلاف المؤشر عن الخسارة الفعلية.',
          'تجميع المخاطر عبر روابط المربين.',
          'تزامن الجفاف ونفاد الاحتياطي.',
        ],
      ),
      t(
        [
          'Traçabilité des encaissements.',
          'Dépendance au réseau et à la liquidité des agents.',
          'Réutilisation chez les commerces de proximité.',
          'Faux reçus, indisponibilité ou hausse des frais.',
        ],
        [
          'إمكانية تتبع التحصيل.',
          'الاعتماد على الشبكة وسيولة الوكلاء.',
          'تكرار الاستخدام في متاجر الأحياء.',
          'إيصالات مزيفة أو انقطاع الخدمة أو ارتفاع الرسوم.',
        ],
      ),
      [
        p.offer,
        t('La capacité réelle du service reste à mesurer.', 'الطاقة الفعلية للخدمة تحتاج إلى قياس.'),
        p.audience,
        p.risk.slice(0, 600),
      ],
    );
    const process = topic(
      t(
        'Présenter un exemple de perte sans indemnisation. Enregistrer la zone, publier l’indice, faire contrôler le calcul puis suivre versements et réclamations.',
        'توضيح مثال لخسارة دون تعويض. تسجيل المنطقة ونشر المؤشر ومراجعة الحساب ومتابعة الدفعات والشكاوى.',
      ),
      t(
        'Enrôler le commerce, valider un paiement par QR, rapprocher le reçu et le journal, tester une annulation puis un remboursement.',
        'تسجيل المتجر والتحقق من الدفع بالرمز ومطابقة الإيصال والسجل وتجربة الإلغاء والاسترداد.',
      ),
      t('Tester la découverte, la commande et la livraison de ', 'اختبار التعريف والطلب والتسليم لخدمة ') +
        p.offer +
        t('. Mesurer les délais et le traitement des réclamations.', '. قياس الآجال ومعالجة الشكاوى.'),
    );
    const partners = topic(
      t(
        'Coopératives, opérateur Takaful, spécialiste actuariel et fournisseur de données climatiques.',
        'التعاونيات ومشغل التكافل وخبير اكتواري ومزود بيانات مناخية.',
      ),
      t(
        'Commerçants pilotes, prestataire de paiement et réseau de distribution.',
        'التجار المشاركون ومقدم خدمات الدفع وشبكة التوزيع.',
      ),
      t(
        'Identifier un distributeur, un partenaire technique et un représentant de la population cible.',
        'تحديد موزع وشريك تقني وممثل للفئة المستهدفة.',
      ),
    );
    const model = t(
      [
        'Mission et proposition de valeur',
        'Segment prioritaire',
        'Canaux et parcours client',
        'Relation et suivi',
        'Ressources clés',
        'Activités clés',
        'Partenariats à confirmer',
        'Recettes ou contributions',
        'Structure des coûts',
      ],
      [
        'المهمة والقيمة المقترحة',
        'الفئة ذات الأولوية',
        'القنوات ومسار العميل',
        'العلاقة والمتابعة',
        'الموارد الأساسية',
        'الأنشطة الأساسية',
        'الشراكات المقترحة',
        'الإيرادات أو المساهمات',
        'هيكل التكاليف',
      ],
    );
    const lines = [
      p.offer,
      p.audience,
      process,
      t(
        'Tenir un registre des réclamations, mesurer la réutilisation puis recueillir les raisons de départ.',
        'توثيق التظلمات وقياس تكرار الاستخدام وأسباب الانسحاب.',
      ),
      p.technical.slice(0, 640),
      M.pilot(p, lang).steps[1].slice(0, 640),
      partners,
      topic(
        t(
          'Cotisation au fonds, distincte des revenus de gestion.',
          'اشتراك الصندوق منفصل عن إيرادات الإدارة.',
        ),
        t(
          'Comparer forfait annuel et commissions sur paiements réussis.',
          'مقارنة الرسم السنوي بعمولات العمليات الناجحة.',
        ),
        t(
          'Valider le prix annuel par utilisateur et la fréquence d’achat.',
          'التحقق من السعر السنوي وتكرار الشراء.',
        ),
      ),
      t(
        'Distinguer investissement, frais fixes, acquisition et coût de service.',
        'فصل الاستثمار والتكاليف الثابتة والاستقطاب عن تكلفة الخدمة.',
      ),
    ];
    const org = t(
      [
        'Forme juridique et responsabilités',
        'Équipe et contrôle interne',
        'Suivi opérationnel et continuité',
        'Protection et recours',
        'Concurrence et différenciation',
        'Calendrier et conditions de lancement',
      ],
      [
        'الشكل القانوني والمسؤوليات',
        'الفريق والرقابة الداخلية',
        'التتبع التشغيلي والاستمرارية',
        'الحماية والتظلم',
        'المنافسون والتميز',
        'خطة الإطلاق وشروطه',
      ],
    );
    const ops = [
      pest[5] +
        t(
          ' Comparer opérateur direct et partenariat avant tout engagement.',
          ' مقارنة التشغيل المباشر بالشراكة قبل الالتزام.',
        ),
      t(
        'Séparer collecte terrain, validation des opérations et rapprochement financier. Désigner un responsable des incidents.',
        'فصل الجمع الميداني عن اعتماد العمليات والمطابقة المالية وتحديد مسؤول الحوادث.',
      ),
      pest[3] +
        t(
          ' Simuler une panne et vérifier la reprise sans double traitement.',
          ' تجربة تعطل الخدمة والتحقق من الاستئناف دون تكرار.',
        ),
      t(
        'Limiter la collecte aux données utiles. Documenter consentement, délai de réponse et procédure de recours.',
        'حصر الجمع في البيانات الضرورية وتوثيق الموافقة وآجال الرد والتظلم.',
      ),
      M.pilot(p, lang).market.slice(0, 780),
      t(
        'Avant lancement, comparer les devis et valider les autorisations. Ensuite, mener un pilote limité et décider de la suite selon les résultats documentés.',
        'قبل الإطلاق تقارن عروض الأسعار وتراجع التراخيص، ثم تنفذ تجربة محدودة ويقرر التوسع وفق النتائج الموثقة.',
      ),
    ];
    function group(code, heading, names, values) {
      return {
        code,
        heading,
        items: names.map((label, i) => ({
          key: code + i,
          label,
          value: p.strategy?.[code + i] ?? values[i],
          score: Number(p.strategy?.['score' + i] || 0),
        })),
      };
    }
    return [
      group('bmc', t('Modèle économique • Canvas', 'نموذج الأعمال • Canvas'), model, lines),
      group(
        'pest',
        t('Analyse PESTEL', 'تحليل PESTEL'),
        t(
          ['Politique', 'Économique', 'Socioculturel', 'Technologique', 'Environnemental', 'Légal'],
          ['سياسي', 'اقتصادي', 'اجتماعي وثقافي', 'تقني', 'بيئي', 'قانوني'],
        ),
        pest,
      ),
      group(
        'swot',
        t('Analyse SWOT', 'تحليل SWOT'),
        t(
          ['Forces', 'Faiblesses', 'Opportunités', 'Menaces'],
          ['نقاط القوة', 'نقاط الضعف', 'الفرص', 'التهديدات'],
        ),
        swot,
      ),
      group('org', t('Étude juridique et organisationnelle', 'الدراسة القانونية والتنظيمية'), org, ops),
    ];
  }

  function planNames(lang) {
    const t = tr(lang);
    return {
      tax: t('Impôt simulé sur le bénéfice (%)', 'ضريبة مفترضة على الربح (%)'),
      inflation: t('Hausse annuelle des coûts (%)', 'تغير التكاليف سنويًا (%)'),
      working: t('BFR initial récupéré en A5', 'رأس المال العامل المسترد في السنة 5'),
      salvage: t('Valeur résiduelle nette en A5', 'القيمة المتبقية الصافية في السنة 5'),
      borrowing: t('Part empruntée (%)', 'نسبة الاقتراض (%)'),
      interest: t('Coût annuel de la dette (%)', 'تكلفة الدين السنوية (%)'),
      term: t('Durée de remboursement (années)', 'مدة السداد بالسنوات'),
      shock: t('Amplitude de sensibilité (%)', 'نسبة تغير الحساسية (%)'),
      low: t('Recul du volume prudent (%)', 'تراجع الحجم المتحفظ (%)'),
      high: t('Hausse du volume favorable (%)', 'زيادة الحجم المتفائل (%)'),
      loss: t('Non-recouvrement (%)', 'نسبة عدم التحصيل (%)'),
      market: t('Population accessible (0 si inconnue)', 'الجمهور المتاح (0 إذا لم يحدد)'),
      share: t('Adoption supposée (%)', 'نسبة التبني المفترضة (%)'),
      staff: t('Salaires additionnels par an', 'أجور إضافية سنوية'),
      marketing: t('Marketing additionnel par an', 'تسويق إضافي سنوي'),
      systems: t('Plateforme et suivi par an en plus', 'المنصة والمتابعة سنويًا كتكلفة إضافية'),
      distribution: t('Distribution additionnelle par unité', 'توزيع إضافي لكل وحدة'),
    };
  }
  function checks(p, lang) {
    const t = tr(lang);
    return [
      t('Besoin documenté par une enquête exploitable', 'توثيق الحاجة باستبيان صالح'),
      t('Tarif confronté aux capacités de paiement', 'مقارنة السعر بالقدرة على الدفع'),
      t('Partenaires et obligations vérifiés', 'التحقق من الشركاء والالتزامات'),
      p.kind === 'takaful'
        ? t(
            'Indice et réserves vérifiés sur des séries historiques',
            'اختبار المؤشر والاحتياطي ببيانات تاريخية',
          )
        : p.kind === 'mobile'
          ? t('Rapprochement et remboursement testés', 'اختبار المطابقة والاسترداد')
          : t('Capacité de service vérifiée en pilote', 'اختبار الطاقة التشغيلية ميدانيًا'),
      t('Besoin de financement couvert et documenté', 'تغطية التمويل وتوثيقه'),
    ];
  }
  function costWarnings(p, lang = p.lang) {
    const t = tr(lang),
      b = M.plan(p),
      names = planNames(lang);
    const suspicious = ['staff', 'marketing', 'systems'].filter((k) => b[k] > 0 && b[k] <= 100);
    const warnings = [];
    if (suspicious.length)
      warnings.push(
        t(
          'Montants annuels à vérifier en MRU, sans pourcentage ni facteur mille — ',
          'راجع المبالغ السنوية بالأوقية الكاملة، دون النسب أو الآلاف — ',
        ) + suspicious.map((k) => names[k] + ' (' + fmt(b[k]) + ' MRU)').join(' · '),
      );
    const demand = Math.round((b.market * b.share) / 100);
    if (b.market && Math.abs(demand - p.params.units) > Math.max(1, demand * 0.1))
      warnings.push(
        t(
          'Écart de volume à justifier entre le marché × adoption et les clients de première année',
          'راجع الفرق بين عدد العملاء المتوقع من السوق ومعدل التبني وعدد عملاء السنة الأولى',
        ) +
          ' · ' +
          fmt(demand) +
          ' / ' +
          fmt(p.params.units),
      );
    return warnings;
  }
  function analytical(p, lang = p.lang) {
    const t = tr(lang),
      b = M.plan(p),
      a = p.params,
      sc = M.scenarios(p),
      r = sc[1],
      z = M.sensitivity(p),
      l = labels(lang, p.kind),
      names = planNames(lang),
      fund = p.kind === 'takaful';
    const money = (x) => fmt(x) + ' MRU',
      unknown = t('Non déterminé', 'غير محدد');
    const output = [],
      section = (heading, lines, table, group = 'finance') => output.push({ heading, lines, table, group });
    const sn = t(['Prudent', 'Central', 'Favorable'], ['متحفظ', 'أساسي', 'متفائل']);
    const heads = [t('Indicateur', 'المؤشر'), ...sn];
    const years = [
      t('MRU • central', 'أوقية • أساسي'),
      ...['1', '2', '3', '4', '5'].map((x) => t('A', 'س') + x),
    ];
    const row = (label, key) => [label, ...r.annual.map((y) => fmt(y[key]))];
    const comparison = (label, fn) => [label, ...sc.map(fn)];
    const live = checks(p, lang);
    const score = live.filter((v, i) => p.checks?.[i]).length;
    const demand = b.market ? fmt(Math.round((b.market * b.share) / 100)) : unknown;
    section(
      t('Demande, tarification et préparation', 'الطلب والتسعير والاستعداد'),
      [
        t(
          'Marché accessible × adoption supposée → demande potentielle',
          'السوق المتاح × التبني المفترض ← الطلب المحتمل',
        ) +
          ' · ' +
          demand +
          t(' / volume retenu en A1 · ', ' / العدد المعتمد للسنة الأولى · ') +
          fmt(a.units),
        t(
          'Prix annuel couvrant les charges d’exploitation en A1',
          'السعر السنوي المغطي لتكاليف التشغيل في السنة الأولى',
        ) +
          ' · ' +
          (r.floor == null ? unknown : money(r.floor)),
        t(
          'Préparation du projet, déclarative et sans notation individuelle',
          'جاهزية المشروع وفق التقييم الذاتي دون تنقيط الأفراد',
        ) +
          ' · ' +
          score +
          ' / 5',
        ...costWarnings(p, lang),
        ...live.map(
          (x, i) => (p.checks?.[i] ? t('Validé', 'مؤكد') : t('À vérifier', 'للمراجعة')) + ' — ' + x,
        ),
      ],
      null,
      'readiness',
    );
    section(
      t('Paramètres complémentaires', 'فرضيات إضافية'),
      [
        t(
          'Simulations modifiables. Éviter de compter deux fois les postes déjà inclus dans les charges.',
          'محاكاة قابلة للتعديل. تجنب احتساب بنود مشمولة مسبقًا في التكاليف مرتين.',
        ),
      ],
      [
        [t('Paramètre', 'الفرضية'), t('Valeur', 'القيمة')],
        ...Object.entries(names).map(([k, label]) => [label, fmt(b[k])]),
      ],
      'assumptions',
    );
    section(
      t('Rentabilité et financement • VAN / TRI', 'الجدوى والتمويل • VAN / TRI'),
      [
        t(
          'VAN sur flux annuels de projet, hors dette. Le TRI est omis si les flux ne permettent pas une lecture univoque.',
          'القيمة الحالية لتدفقات المشروع السنوية قبل التمويل. لا يعرض العائد الداخلي إن لم يكن له تفسير وحيد.',
        ),
        t(
          'Récupération simple sur flux mensuels lissés, besoin maximal avant financement.',
          'الاسترداد البسيط على تدفقات شهرية موزعة بالتساوي، والحاجة القصوى قبل التمويل.',
        ),
      ],
      [
        heads,
        comparison('VAN • MRU', (s) => fmt(s.npv)),
        comparison('TRI', (s) => (s.irr == null ? '—' : fmt(s.irr * 100) + ' %')),
        comparison(t('Récupération (mois)', 'الاسترداد (شهر)'), (s) => String(s.payback ?? '> 60')),
        comparison(t('Seuil (unités)', 'عتبة التشغيل (وحدات)'), (s) =>
          s.breakEven == null ? '—' : fmt(s.breakEven),
        ),
        comparison(t('Besoin maximal', 'الحاجة القصوى'), (s) => fmt(s.need)),
        comparison(t('Apport maximal après dette', 'التمويل الذاتي بعد الاقتراض'), (s) => fmt(s.equityNeed)),
        comparison(t('Marge par unité', 'هامش الوحدة'), (s) => fmt(s.margin)),
      ],
    );
    section(
      fund
        ? t('Compte prévisionnel du fonds', 'الحساب التقديري للصندوق')
        : t('Compte de résultat prévisionnel', 'حساب النتائج التقديري'),
      [
        t(
          'Amortissement linéaire sur cinq ans. Impôt illustratif sur résultat positif, sans report de pertes.',
          'إهلاك خطي لخمس سنوات. ضريبة افتراضية على النتيجة الموجبة دون ترحيل الخسائر.',
        ),
      ],
      [
        years,
        row(t('Effectif', 'العدد'), 'count'),
        row(
          fund ? t('Cotisations encaissées', 'اشتراكات محصلة') : t('Ventes encaissées', 'مبيعات محصلة'),
          'revenue',
        ),
        row(t('Coûts variables', 'تكاليف متغيرة'), 'variable'),
        ...(fund ? [row(t('Indemnités attendues', 'تعويضات متوقعة'), 'claims')] : []),
        row(t('Charges fixes', 'تكاليف ثابتة'), 'overhead'),
        row('EBE', 'ebitda'),
        row(t('Amortissement', 'الإهلاك'), 'depreciation'),
        row(t('Résultat d’exploitation', 'نتيجة التشغيل'), 'ebit'),
        row(t('Coût de la dette', 'تكلفة الدين'), 'interest'),
        row(fund ? t('Solde net simulé', 'الرصيد الصافي المفترض') : t('Résultat net', 'صافي النتيجة'), 'net'),
      ],
    );
    section(
      t('Plan de financement et trésorerie', 'خطة التمويل والخزينة'),
      [
        t('Emplois initiaux', 'الاستخدامات الأولية') +
          ' · ' +
          money(r.initial) +
          '     ' +
          t('Emprunt', 'اقتراض') +
          ' · ' +
          money(r.loan) +
          '     ' +
          t('Apport initial', 'مساهمة أولية') +
          ' · ' +
          money(r.initial - r.loan),
        t(
          'Remboursement à principal constant. La valeur résiduelle nette et le BFR reviennent au mois 60.',
          'سداد أصل الدين بالتساوي واسترداد رأس المال العامل والقيمة المتبقية الصافية في الشهر 60.',
        ),
      ],
      [
        years,
        row(t('Impôt hors dette', 'الضريبة قبل التمويل'), 'tax'),
        row(t('Capital remboursé', 'أصل الدين المسدد'), 'principal'),
        row(t('Récupération finale', 'استرداد ختامي'), 'release'),
        row(t('Flux projet', 'تدفق المشروع'), 'cash'),
        row(t('Flux actualisé', 'التدفق المخصوم'), 'discounted'),
        row(t('Cumul avant dette', 'التراكمي قبل الدين'), 'cumulative'),
        row(t('Flux après dette', 'التدفق بعد الدين'), 'owners'),
      ],
    );
    section(
      t('Sensibilité de la VAN', 'حساسية صافي القيمة الحالية') + ' • ±' + fmt(b.shock) + ' %',
      [
        t(
          'Variation relative d’une seule hypothèse à la fois, dans les limites admises. Classement par écart maximal à la VAN centrale.',
          'تغيير نسبي لفرضية واحدة في كل مرة ضمن الحدود المسموحة. الترتيب حسب أكبر فرق عن القيمة الحالية الأساسية.',
        ),
        t('VAN de référence', 'القيمة الحالية المرجعية') + ' · ' + money(z.base),
      ],
      [
        [
          t('Hypothèse', 'الفرضية'),
          t('Valeur basse', 'قيمة أدنى'),
          'VAN −',
          t('Valeur haute', 'قيمة أعلى'),
          'VAN +',
          t('Écart max.', 'أكبر فرق'),
        ],
        ...z.rows.map((x) => [l[x.key], ...['low', 'down', 'high', 'up', 'impact'].map((k) => fmt(x[k]))]),
      ],
      'sensitivity',
    );
    section(
      t('Chocs croisés • VAN en MRU', 'الصدمات المشتركة • القيمة الحالية بالأوقية'),
      [
        t('Lignes = effectif initial. Colonnes = prix annuel.', 'الصفوف للعدد الأولي والأعمدة للسعر السنوي.'),
        (fund
          ? t(
              'Volumes en baisse, coûts fixes et variables et fréquence en hausse',
              'انخفاض العدد وارتفاع التكاليف الثابتة والمتغيرة وتواتر التعويض',
            )
          : t(
              'Baisse des volumes et des prix, hausse des coûts fixes et variables',
              'انخفاض العدد والسعر وارتفاع التكاليف الثابتة والمتغيرة',
            )) +
          ' · ' +
          fmt(b.shock) +
          ' % → VAN ' +
          money(z.adverse),
      ],
      [[t('Effectif / prix', 'العدد / السعر'), ...z.prices.map(fmt)], ...z.grid.map((r) => r.map(fmt))],
      'sensitivity',
    );
    const flowTable = [
      [
        t('Mois', 'الشهر'),
        t('Encaissements', 'التحصيل'),
        t('Charges + impôt', 'نفقات وضريبة'),
        t('Flux projet', 'التدفق'),
        t('Cumul', 'التراكمي'),
        t('Cumul après dette', 'بعد الدين'),
      ],
      ...r.monthly.map((v) => Object.values(v).map(fmt)),
    ];
    section(
      t('Annexe financière • 60 mois', 'الملحق المالي • 60 شهرًا'),
      [
        t(
          'Répartition indicative uniforme des flux d’exploitation de chaque année. Les effets saisonniers restent à mesurer.',
          'توزيع تقديري منتظم لتدفقات التشغيل السنوية، ويتطلب أثر الموسمية قياسًا ميدانيًا.',
        ),
      ],
      flowTable,
      'monthly',
    );
    return output;
  }

  // Suggested reading is separate from retrieved metadata, respondent data and the author's own references.
  function reading(p) {
    const t = tr(p.lang);
    const suggestions = [];
    function add(label, link) {
      if (!p.sources.includes(link))
        suggestions.push(
          t('Lecture complémentaire à vérifier', 'قراءة إضافية للمراجعة') + ' · ' + label + ' · ' + link,
        );
    }
    if (p.kind === 'takaful')
      add(
        t(
          'Assurance indicielle et risque de base au nord du Kenya, Food Policy',
          'التأمين المؤشري ومخاطر الأساس في شمال كينيا، Food Policy',
        ),
        'https://doi.org/10.1016/j.foodpol.2018.01.002',
      );
    if (p.kind === 'mobile')
      add(
        t(
          'Banque mondiale, Global Findex 2025, Mauritanie, fréquence des paiements numériques en magasin',
          'البنك الدولي، Global Findex 2025، موريتانيا، تواتر الدفع الرقمي في المتاجر',
        ),
        'https://microdata.worldbank.org/catalog/7943/variable/V91',
      );
    if (
      p.kind === 'custom' &&
      /plastiqu|plastic|بلاستيك/iu.test(p.title) &&
      /recycl|déchet|waste|تدوير|نفايات|مخلفات/iu.test(p.title) &&
      /nouakchott|نواكشوط/iu.test(p.title)
    )
      add(
        t(
          'La filière locale du recyclage du plastique à Nouakchott, Sociétés urbaines et déchets',
          'قطاع إعادة تدوير البلاستيك في نواكشوط، Sociétés urbaines et déchets',
        ),
        'https://doi.org/10.4000/books.pufr.7311',
      );
    return suggestions;
  }

  function sections(p, solar, team = []) {
    const t = tr(p.lang),
      data = M.stats(p),
      sc = M.scenarios(p),
      a = p.params,
      m = p.kind === 'takaful';
    const scenarios = [t('Prudent', 'متحفظ'), t('Central', 'أساسي'), t('Favorable', 'متفائل')];
    const list = [],
      add = (heading, ...lines) => list.push({ heading, lines: lines.filter(Boolean) });
    const n = p.answers.length,
      target = p.sample;
    const hypothesis = p.questions.flatMap((x, i) =>
      x.type === 'binary'
        ? [
            'H' +
              (i + 1) +
              ' · ' +
              x.label +
              ' — ' +
              t('au moins ', 'على الأقل ') +
              x.threshold +
              t(' % de « Oui » à Q', '٪ من الإجابات بنعم على س') +
              (i + 1) +
              '\n' +
              result(p, data[i], x),
          ]
        : [],
    );
    const npvs = sc.length ? sc.map((r) => r.npv) : solar?.map((r) => r?.npv);
    const money = (x) => fmt(x) + ' MRU';
    const decision = !Number.isFinite(npvs?.[1])
      ? t('Calcul en attente', 'في انتظار الحساب')
      : npvs[1] >= 0
        ? t(
            'VAN centrale non négative sous les hypothèses retenues. Tester les coûts et la demande avant toute décision.',
            'صافي القيمة الحالية الأساسي غير سالب ضمن الافتراضات المختارة. يجب اختبار التكاليف والطلب قبل القرار.',
          )
        : t(
            'VAN centrale négative. Revoir les coûts et le volume avant d’envisager un pilote.',
            'صافي القيمة الحالية الأساسي سالب. راجع التكاليف والحجم قبل التجربة.',
          );
    add(
      t('Synthèse', 'الملخص'),
      p.objective,
      t('Enquête du projet', 'استبيان المشروع') +
        ' · ' +
        n +
        ' / ' +
        target +
        ' · ' +
        (p.origin === 'ai'
          ? t('Trame IA à vérifier', 'مسودة ذكاء اصطناعي للمراجعة')
          : t('Trame de travail', 'مسودة عمل')),
      decision,
      team.length ? t('Équipe — ', 'الفريق — ') + team.join(' · ') : '',
    );
    add(
      t('Problématique et périmètre', 'الإشكالية والنطاق'),
      p.problem,
      t('Public — ', 'الفئة — ') + p.audience,
      t('Offre — ', 'الخدمة — ') + p.offer,
    );
    add(
      t('Méthode et échantillonnage', 'المنهجية والعينة'),
      p.method,
      t(
        'Objectif de collecte à justifier selon la précision souhaitée',
        'هدف الجمع يحتاج إلى تبرير وفق الدقة المطلوبة',
      ) +
        ' · ' +
        target,
      t(
        'Les réponses manquantes sont exclues par question. Les intervalles de Wilson à 95 % sont indicatifs et ne corrigent pas un biais de sélection. Chaque seuil est descriptif, sans preuve de causalité.',
        'تستبعد الإجابات الناقصة لكل سؤال. فواصل ويلسون 95٪ استرشادية ولا تصحح تحيز الاختيار. العتبات وصفية ولا تثبت السببية.',
      ),
    );
    add(
      t('Hypothèses et indicateurs', 'الفرضيات والمؤشرات'),
      ...(hypothesis.length
        ? hypothesis
        : [t('Ajouter une question binaire pour définir un seuil.', 'أضف سؤالًا ثنائيًا لتعريف عتبة.')]),
    );
    add(t('Faisabilité technique et opérationnelle', 'الجدوى التقنية والتشغيلية'), p.technical);
    if (sc.length) {
      const extra = analytical(p);
      for (const g of strategy(p)) {
        add(
          g.heading,
          ...g.items.map(
            (x) =>
              x.label +
              (g.code === 'pest' ? ' [' + (x.score > 0 ? '+' : '') + x.score + ']' : '') +
              ' — ' +
              x.value,
          ),
        );
        if (g.code === 'pest')
          list
            .at(-1)
            .lines.unshift(
              t(
                'Appréciation qualitative de −3 à +3. Zéro par défaut, à vérifier.',
                'تقييم نوعي من −3 إلى +3. الصفر قيمة أولية تحتاج إلى التحقق.',
              ),
            );
      }
      list.push(...M.pilot(p).sections, ...extra.filter((x) => x.group === 'readiness'));
      const l = labels(p.lang, p.kind);
      add(
        t('Hypothèses financières • MRU', 'الفرضيات المالية • MRU'),
        t(
          'Valeurs de simulation à valider par devis et données de terrain. Les réponses ne modifient pas automatiquement le modèle.',
          'قيم محاكاة تحتاج إلى عروض أسعار وبيانات ميدانية. الإجابات لا تغير النموذج تلقائيًا.',
        ),
        ...Object.keys(a).map((k) => l[k] + ' — ' + fmt(a[k])),
      );
      add(
        t('Méthode de calcul', 'طريقة الحساب'),
        t(
          'VAN = somme des flux du projet actualisés en fin d’année − investissement − BFR initial. Flux = encaissements − coûts − indemnités − impôt hors dette + récupération finale. Les coûts opérationnels évoluent au taux saisi. Le prix reste constant.',
          'القيمة الحالية هي مجموع التدفقات المخصومة نهاية كل سنة ناقص الاستثمار ورأس المال العامل. التدفق هو التحصيل بعد التكاليف والتعويضات وضريبة التشغيل مع الاسترداد النهائي. تتطور التكاليف حسب النسبة المدخلة ويبقى السعر ثابتًا.',
        ),
        m
          ? t(
              'Marge du fonds = cotisation encaissée − gestion − distribution − probabilité × indemnité. Un déclenchement maximum par an. Ce solde simplifié ne mesure ni la solvabilité ni le profit de l’opérateur.',
              'هامش الصندوق = الاشتراك المحصل − الإدارة − التوزيع − الاحتمال × التعويض. تعويض واحد كحد أقصى سنويًا. الرصيد المبسط لا يقيس الملاءة أو ربح المشغّل.',
            )
          : t(
              'Marge = recette annuelle encaissée − coût variable − distribution par client.',
              'الهامش = الإيراد السنوي المحصل للعميل − تكلفته المتغيرة − التوزيع.',
            ),
        t(
          'Effectif initial −' +
            fmt(M.plan(p).low) +
            ' % / base / +' +
            fmt(M.plan(p).high) +
            ' %. Seuil d’exploitation = charges fixes / marge positive, arrondi au supérieur.',
          'العدد الأولي −' +
            fmt(M.plan(p).low) +
            '٪ / أساسي / +' +
            fmt(M.plan(p).high) +
            '٪. عتبة التشغيل = المصاريف الثابتة ÷ الهامش الموجب بالتقريب للأعلى.',
        ) +
          (m
            ? t(
                ' Probabilité × 1,25 / 1 / 0,75, plafonnée à 100 %.',
                ' الاحتمال × 1.25 / 1 / 0.75 بحد أقصى 100٪.',
              )
            : ''),
      );
      add(
        t('Scénarios sur cinq ans', 'سيناريوهات خمس سنوات'),
        ...sc.map(
          (r, i) =>
            scenarios[i] +
            ' · ' +
            r.units +
            (m ? ' · ' + fmt(r.frequency) + ' %' : '') +
            ' · VAN ' +
            money(r.npv) +
            '\n' +
            t('Flux A1–A5', 'تدفقات 1–5') +
            ' · ' +
            r.years.map(fmt).join(' / ') +
            ' MRU\n' +
            t('Seuil annuel', 'العتبة السنوية') +
            ' · ' +
            (r.breakEven ?? t('inaccessible', 'غير ممكن')),
        ),
      );
      list.push(...extra.filter((x) => x.group !== 'readiness' && x.group !== 'monthly'));
    } else {
      add(
        t('Simulation solaire • VAN sur cinq ans', 'محاكاة الطاقة • صافي القيمة لخمس سنوات'),
        ...(solar || []).map(
          (r, i) =>
            scenarios[i] +
            ' · ' +
            (r ? money(r.npv) + ' · TRI ' + (r.irr == null ? '—' : fmt(r.irr * 100) + ' %') : '—'),
        ),
        t(
          'Modèle PAYG actif. La collecte de cet atelier est indépendante de l’enquête connectée.',
          'نموذج الطاقة النشط. جمع هذه المساحة منفصل عن الاستبيان المتصل.',
        ),
      );
    }
    add(t('Risques et mesures de maîtrise', 'المخاطر وإجراءات الحد منها'), p.risk);
    add(
      t('Conclusion et prochaines étapes', 'الخلاصة والخطوات المقبلة'),
      decision,
      n === 0
        ? t(
            'Aucune observation. La demande reste à mesurer.',
            'لا توجد ملاحظات بعد. لا يزال الطلب بحاجة للقياس.',
          )
        : t(
            'Vérifier la représentativité et analyser les non-réponses avant de généraliser.',
            'تحقق من تمثيل العينة وحلل عدم الإجابة قبل التعميم.',
          ),
      p.notes,
    );
    add(
      t('Sources et réserves', 'المصادر والتحفظات'),
      p.sources ||
        t(
          'Aucune référence fournie. Ajouter auteur, titre, date et lien avant la soutenance.',
          'لم تضف مراجع بعد. أضف المؤلف والعنوان والتاريخ والرابط قبل المناقشة.',
        ),
      ...reading(p),
      t(
        'Les effectifs proviennent uniquement des saisies de cette version du questionnaire.',
        'الأعداد مستمدة فقط من الإدخالات لهذه النسخة من الاستبيان.',
      ),
    );
    if (sc.length) list.push(analytical(p).find((s) => s.group === 'monthly'));
    add(
      t('Annexe • Questionnaire et résultats', 'ملحق • الاستبيان والنتائج'),
      ...p.questions.map(
        (x, i) =>
          'Q' +
          (i + 1) +
          ' · ' +
          x.q +
          '\n' +
          { binary: t('Oui / Non', 'نعم / لا'), number: t('Nombre', 'رقم'), text: t('Texte libre', 'نص حر') }[
            x.type
          ] +
          ' · ' +
          result(p, data[i], x) +
          ' · ' +
          t('Sans réponse ', 'بلا إجابة ') +
          (n - data[i].n),
      ),
    );
    list[0].team = team;
    if (sc.length) {
      const names = [
        'summary',
        'problem',
        'method',
        'survey',
        'technical',
        'canvas',
        'pest',
        'swot',
        'org',
        'market',
        'pilot',
        'steps',
        'readiness',
        'params',
        'formula',
        'cases',
        'assumptions',
        'profitability',
        'income',
        'funding',
        'sensitivity',
        'shock',
        'risk',
        'conclusion',
        'sources',
        'monthly',
        'questionnaire',
      ];
      if (names.length !== list.length) throw Error('Report structure');
      list.forEach((entry, i) => (entry.key = names[i]));
    }
    return list;
  }
  function chunks(lines) {
    const groups = [];
    let page = [],
      size = 0;
    for (const line of lines) {
      const parts = line.match(/[\s\S]{1,250}(?:\s|$)|[\s\S]{1,250}/gu) || [];
      for (const part of parts) {
        const weight = part.split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / 72)), 0);
        if (page.length && (page.length >= 4 || size + weight > 10)) {
          groups.push(page);
          page = [];
          size = 0;
        }
        page.push(part);
        size += weight;
      }
    }
    if (page.length) groups.push(page);
    return groups;
  }
  function download(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function word(p, parts) {
    const D = root.docx,
      rtl = p.lang === 'ar',
      t = tr(p.lang);
    const para = (text, style = {}) =>
      new D.Paragraph({
        bidirectional: rtl,
        alignment: rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT,
        spacing: { after: 180, line: 340 },
        children: text.split('\n').map(
          (s, i) =>
            new D.TextRun({
              text: s,
              break: i ? 1 : 0,
              rightToLeft: rtl,
              font: 'Arial',
              size: 23,
              color: '24384B',
              ...style.run,
            }),
        ),
        ...style.props,
      });
    const heading = (s, level) =>
      para(s, {
        run: { size: level === 1 ? 36 : 28, bold: true, color: '007766' },
        props: { heading: level === 1 ? D.HeadingLevel.HEADING_1 : D.HeadingLevel.HEADING_2, keepNext: true },
      });
    const children = [
      para('MACHROUI    /    ISCAE 2027     •     ' + t('Étude de faisabilité', 'دراسة الجدوى'), {
        run: { bold: true, color: '007766' },
      }),
      heading(p.title, 1),
      para(new Date().toLocaleDateString('fr-FR')),
      heading(t('Sommaire', 'الفهرس'), 2),
      ...parts.map((s, i) => para(i + 1 + '    ' + s.heading)),
      new D.Paragraph({ children: [new D.PageBreak()] }),
    ];
    function financialTable(rows) {
      return new D.Table({
        width: { size: 100, type: D.WidthType.PERCENTAGE },
        rows: rows.map(
          (row, index) =>
            new D.TableRow({
              tableHeader: index === 0,
              cantSplit: true,
              children: row.map(
                (value, col) =>
                  new D.TableCell({
                    shading: { fill: !index ? '075E57' : index % 2 ? 'EFF6F5' : 'FFFFFF' },
                    margins: { top: 72, bottom: 72, left: 80, right: 80 },
                    children: [
                      para(String(value), {
                        run: {
                          size: rows[0].length > 4 ? 17 : 19,
                          bold: !index || !col,
                          color: index ? '153D47' : 'FFFFFF',
                        },
                        props: {
                          spacing: { after: 35, line: 242 },
                          alignment: col
                            ? D.AlignmentType.RIGHT
                            : rtl
                              ? D.AlignmentType.RIGHT
                              : D.AlignmentType.LEFT,
                        },
                      }),
                    ],
                  }),
              ),
            }),
        ),
      });
    }
    parts.forEach(({ heading: h, lines, table }, i) => {
      children.push(
        heading(i + 1 + '    ' + h, 2),
        ...lines.map((s) => para(s, { props: { keepLines: s.length < 450 } })),
      );
      if (table) children.push(financialTable(table), para(''));
    });

    const doc = new D.Document({
      title: p.title,
      creator: 'MACHROUI • ISCAE',
      sections: [
        {
          footers: {
            default: new D.Footer({
              children: [
                new D.Paragraph({
                  children: [
                    new D.TextRun({
                      children: [
                        'MACHROUI    /    ISCAE 2027      •      ',
                        D.PageNumber.CURRENT,
                        ' / ',
                        D.PageNumber.TOTAL_PAGES,
                      ],
                      color: '597283',
                    }),
                  ],
                }),
              ],
            }),
          },
          children,
        },
      ],
    });
    return D.Packer.toBlob(doc);
  }
  async function slides(p, parts) {
    const pres = new root.PptxGenJS();
    pres.layout = 'LAYOUT_WIDE';
    pres.title = p.title;
    pres.author = 'MACHROUI • ISCAE';
    const rtl = p.lang === 'ar',
      t = tr(p.lang);
    let num = 0,
      lastSlide;
    function frame(h, lines, cover = false) {
      const s = pres.addSlide(),
        dark = '0C2734',
        mint = '57E0C0';
      lastSlide = s;
      s.background = { color: cover ? dark : 'F4F8F7' };
      const rect = (x, y, w, h, c) =>
        s.addShape(pres.ShapeType.rect, { x, y, w, h, fill: { color: c }, line: { transparency: 100 } });
      const text = (str, x, y, w, h, size, color, bold = false) =>
        s.addText(str, {
          x,
          y,
          w,
          h,
          fontFace: 'Arial',
          fontSize: size,
          bold,
          color,
          margin: 0,
          align: rtl ? 'right' : 'left',
          rtlMode: rtl,
          fit: 'shrink',
          valign: 'middle',
          isTextBox: true,
        });
      rect(0, 0, 13.34, 0.1, cover ? mint : '008F79');
      text(
        'MACHROUI    /    ISCAE 2027     •     ' + t('ÉTUDE DE FAISABILITÉ', 'دراسة الجدوى'),
        0.76,
        0.4,
        11.8,
        0.35,
        13,
        cover ? mint : '007665',
        true,
      );
      text(
        h,
        0.75,
        cover ? 1.45 : 0.91,
        11.8,
        cover ? 3.6 : 0.8,
        cover ? 36 : 28,
        cover ? 'FFFFFF' : dark,
        true,
      );
      if (cover) {
        rect(0.76, 5.34, 1.4, 0.08, mint);
        text(p.audience, 0.76, 5.65, 11.75, 0.8, 19, 'C8DDD9');
      } else {
        const weights = lines.map((l) =>
          Math.max(
            2,
            l.split('\n').reduce((n, a) => n + Math.max(1, Math.ceil(a.length / 72)), 0),
          ),
        );
        let y = 1.9;
        lines.forEach((line, i) => {
          const h = (4.8 * weights[i]) / weights.reduce((a, b) => a + b, 0);
          rect(0.75, y, 11.83, h - 0.1, 'FFFFFF');
          rect(rtl ? 12.52 : 0.75, y, 0.055, h - 0.1, '14AD93');
          text(line, 1.04, y + 0.05, 11.2, h - 0.2, 18, dark);
          y += h;
        });
      }
      text(String(++num).padStart(2, '0'), 11.88, 6.92, 0.65, 0.29, 12, cover ? mint : '007665', true);
      s.addNotes([h, ...lines].join('\n'));
    }
    function gridSlide(heading, rows) {
      const count = rows[0].length;
      for (let start = 1; start < rows.length; start += 7) {
        const slice = [rows[0], ...rows.slice(start, start + 7)];
        frame(heading + (rows.length > 8 ? ' • ' + (1 + Math.floor((start - 1) / 7)) : ' '), []);
        const s = lastSlide;
        const first = count === 2 ? 7 : 3.45,
          rest = (11.8 - first) / (count - 1);
        s.addTable(
          slice.map((r, i) =>
            r.map((v, j) => ({
              text: String(v),
              options: {
                bold: !i || !j,
                color: i ? '133746' : 'FFFFFF',
                fill: i ? (i % 2 ? 'E2F0EE' : 'FFFFFF') : '076B61',
                align: j || rtl ? 'right' : 'left',
              },
            })),
          ),
          {
            x: 0.76,
            y: 1.96,
            w: 11.8,
            colW: [first, ...Array(count - 1).fill(rest)],
            rowH: 0.54,
            fontFace: 'Arial',
            fontSize: count >= 5 ? 11 : 13,
            margin: 0.07,
            border: { color: 'FFFFFF', pt: 0.65 },
            autoPage: false,
            rtlMode: rtl,
            valign: 'middle',
          },
        );
      }
    }
    function graph(title, labels, values) {
      frame(title, []);
      lastSlide.addChart(
        pres.ChartType.bar,
        [{ name: title, labels, values: values.map((x) => Math.round(x * 100) / 100) }],
        {
          x: 0.75,
          y: 1.9,
          w: 11.8,
          h: 4.8,
          barDir: 'col',
          showValue: true,
          showLegend: false,
          chartColors: ['008777'],
          dataLabelPosition: 'outEnd',
          dataLabelFormatCode: '#,##0',
          valAxisLabelFormatCode: '#,##0',
          catAxisLabelFontSize: 13,
          valAxisLabelFontSize: 11,
          dataLabelFormatBold: true,
          dataLabelColor: '163947',
          catAxisLabelColor: '163947',
          valAxisLabelColor: '466373',
          showCatName: false,
        },
      );
    }
    frame(p.title, [], true);
    parts.forEach(({ heading, lines, table, group }) => {
      chunks(lines).forEach((block, i) => frame(heading + (i ? ' · ' + (i + 1) : ''), block));
      if (table) gridSlide(heading, table);
      if (group === 'sensitivity' && table?.[0].length === 6) {
        const sc = M.scenarios(p);
        graph(
          t('VAN par scénario • MRU', 'القيمة الحالية حسب السيناريو • أوقية'),
          t(['Prudent', 'Central', 'Favorable'], ['متحفظ', 'أساسي', 'متفائل']),
          sc.map((x) => x.npv),
        );
        graph(
          t('Flux annuels du projet • MRU', 'التدفقات السنوية للمشروع • أوقية'),
          ['1', '2', '3', '4', '5'].map((y) => t('Année ', 'السنة ') + y),
          sc[1].years,
        );
      }
    });

    return pres.write({ outputType: 'blob' });
  }
  function defense(p, parts) {
    const t = tr(p.lang),
      groups = strategy(p),
      rates = M.stats(p),
      sc = M.scenarios(p);
    const short = (v) => (v.length > 155 ? v.slice(0, 152) + '…' : v);
    const pack = (heading, lines) => ({ heading, lines: lines.map(short) });
    const chosen = [
      pack(t('Question de recherche', 'إشكالية الدراسة'), [p.problem, p.objective, p.audience]),
      pack(t('Offre et mise en œuvre', 'العرض والتنفيذ'), [p.offer, p.technical, groups[0].items[2].value]),
      pack(t('Protocole', 'المنهجية'), [
        p.method,
        p.answers.length + ' / ' + p.sample + t(' réponses', ' إجابة'),
      ]),
      pack(
        t('Hypothèses et enquête', 'الفرضيات والاستبيان'),
        p.questions
          .flatMap((q, i) =>
            q.type === 'binary' ? [q.label + ' ≥ ' + q.threshold + ' % · ' + result(p, rates[i], q)] : [],
          )
          .slice(0, 4),
      ),
    ];
    for (const g of groups.slice(1, 3))
      chosen.push(
        pack(
          g.heading,
          g.items.map((x) => x.label + (g.code === 'pest' ? ' (' + x.score + ')' : '') + ' — ' + x.value),
        ),
      );
    chosen.push(
      pack(t('Organisation et conformité', 'التنظيم والامتثال'), [
        groups[3].items[0].value,
        groups[0].items[6].value,
        p.risk,
      ]),
    );
    chosen.push(
      pack(t('Hypothèses financières', 'الفرضيات المالية'), [
        t('Investissement et BFR', 'الاستثمار ورأس المال العامل') + ' · ' + fmt(sc[1].initial) + ' MRU',
        t('Volume de départ', 'العدد الأولي') + ' · ' + fmt(sc[1].units),
        t('Marge unitaire', 'هامش الوحدة') + ' · ' + fmt(sc[1].margin) + ' MRU',
        t('Taux d’actualisation', 'معدل الخصم') + ' · ' + fmt(p.params.discount) + ' %',
      ]),
    );
    const key = parts.filter((s) => s.group === 'finance' || s.group === 'sensitivity');
    chosen.push(
      { ...key[0], lines: [] },
      { ...key[3], table: key[3].table.slice(0, 5), lines: [] },
      key[4],
      pack(t('Conclusion et limites', 'الخلاصة والحدود'), [
        parts[0].lines[2],
        p.notes || p.method,
        p.sources || t('Références à vérifier avant soutenance.', 'تراجع المصادر قبل المناقشة.'),
      ]),
    );
    return chosen;
  }
  // Keep the research sections intact while ordering them for the thesis and its defence.
  function dossier(p, parts, short = false) {
    const t = tr(p.lang),
      sim = M.simulator(p),
      data = M.stats(p),
      sc = M.scenarios(p);
    const byKey = Object.fromEntries(parts.map((x) => [x.key, x]));
    const section = (heading, lines) => ({ heading, lines });
    const demo = section(sim.heading, sim.lines);
    const central = sc[1],
      critical = M.sensitivity(p).rows[0];
    const money = (x) => fmt(x) + ' MRU';
    const verdict = section(
      t('Lecture des résultats et décision de pilotage', 'قراءة النتائج وقرار التجربة'),
      [
        t(
          'Scénario central. L’investissement initial, BFR compris, atteint ',
          'في السيناريو الأساسي يبلغ الاستثمار الأولي، بما فيه احتياج رأس المال العامل، ',
        ) +
          money(central.initial) +
          t('. La VAN sur cinq ans est de ', '. وصافي القيمة الحالية لخمس سنوات ') +
          money(central.npv) +
          '.',
        central.breakEven === null
          ? t(
              'La marge unitaire ne couvre pas les coûts variables. Revoir le tarif et les dépenses avant un élargissement.',
              'هامش الوحدة غير موجب. راجع التسعير والتكاليف قبل التوسع.',
            )
          : t(
              'Pour couvrir les charges fixes la première année, il faut ',
              'لتغطية التكاليف الثابتة في السنة الأولى يلزم بلوغ ',
            ) +
            fmt(central.breakEven) +
            t(' unités. La prévision de ', ' وحدة. التوقع البالغ ') +
            fmt(central.units) +
            (central.units >= central.breakEven
              ? t(' laisse une marge de sécurité de ', ' يتجاوز العتبة أو يساويها بفارق ')
              : t(' laisse un déficit de ', ' يقل عن العتبة بمقدار ')) +
            fmt(Math.abs(central.units - central.breakEven)) +
            t(' unités.', ' وحدة.'),
        critical?.impact > 0
          ? t('Hypothèse à vérifier en priorité — ', 'الفرضية الأولى للتحقق — ') +
            labels(p.lang, p.kind)[critical.key] +
            t('. À ±', '. عند تغييرها بنسبة ±') +
            fmt(M.plan(p).shock) +
            t(' %, la VAN varie au maximum de ', '٪ يبلغ أكبر فرق في صافي القيمة الحالية ') +
            money(critical.impact) +
            '.'
          : t(
              'Aucun écart mesurable dans le test retenu. Élargir les hypothèses testées.',
              'لم يُظهر الاختبار فرقًا ملموسًا. وسّع نطاق الفرضيات المختبرة.',
            ),
        sc[0].npv >= 0
          ? t(
              'Une VAN non négative dans le cas prudent reste conditionnée à la validation des coûts et des volumes.',
              'يظل صافي القيمة غير السالب في السيناريو المتحفظ مشروطًا بالتحقق من التكاليف والكميات.',
            )
          : t(
              'Le scénario prudent détruit de la valeur. Chiffrer une solution de repli avant d’engager les dépenses.',
              'صافي القيمة سالب في السيناريو المتحفظ. قدّر تكلفة البديل قبل الالتزام بالنفقات.',
            ),
      ],
    );
    const market = section(t('Segmentation et positionnement', 'تقسيم السوق والتموقع'), [
      p.research?.market || M.pilot(p).market,
      strategy(p)[3].items[4].value,
    ]);
    const impact = section(t('Impact attendu en Mauritanie', 'الأثر المتوقع في موريتانيا'), [
      p.research?.impact ||
        t(
          'Comparer le coût, le délai et les abandons avant et après le pilote auprès de ',
          'مقارنة التكلفة والمدة والانسحاب قبل التجربة وبعدها لدى ',
        ) + p.audience,
      p.research?.rationale ||
        t(
          'Valider les prix par devis et confronter les volumes au registre du pilote.',
          'مراجعة الأسعار وفق عروض فعلية ومطابقة الكميات بسجل التجربة.',
        ),
    ]);
    const profile = section(t('Profil et couverture de l’enquête', 'الفئة وتغطية الاستبيان'), [
      p.audience,
      t('Réponses enregistrées / objectif', 'الإجابات المسجلة / الهدف') +
        ' · ' +
        p.answers.length +
        ' / ' +
        p.sample,
      t('Réponses exploitables par question', 'الإجابات الصالحة لكل سؤال') +
        ' · ' +
        data.map((s, i) => 'Q' + (i + 1) + ' = ' + s.n).join('   '),
    ]);
    const chapters = [];
    function chapter(heading, ...items) {
      chapters.push({ heading, items: items.map((x) => (typeof x === 'string' ? byKey[x] : x)) });
    }
    chapter(t('Résumé exécutif', 'الملخص التنفيذي'), 'summary');
    chapter(t('Introduction générale', 'المقدمة العامة'), 'problem');
    chapter(t('Chapitre 1 — Présentation du projet', 'الفصل الأول — تقديم المشروع'), 'canvas');
    chapter(
      t('Chapitre 2 — Étude de marché', 'الفصل الثاني — دراسة السوق'),
      'market',
      market,
      'method',
      profile,
      'survey',
      'pest',
      'swot',
    );
    chapter(
      t('Chapitre 3 — Étude technique et opérationnelle', 'الفصل الثالث — الدراسة الفنية والتشغيلية'),
      'technical',
      'pilot',
      demo,
      'steps',
    );
    chapter(
      t('Chapitre 4 — Étude juridique et institutionnelle', 'الفصل الرابع — الدراسة القانونية والمؤسسية'),
      'org',
    );
    chapter(
      t('Chapitre 5 — Étude financière', 'الفصل الخامس — الدراسة المالية'),
      'readiness',
      'params',
      'formula',
      'cases',
      'assumptions',
      ...parts.filter((x) => x.group === 'finance'),
    );
    chapter(
      t('Chapitre 6 — Faisabilité et risques', 'الفصل السادس — الجدوى والمخاطر'),
      ...parts.filter((x) => x.group === 'sensitivity'),
      'risk',
      verdict,
      impact,
    );
    chapter(t('Conclusion générale', 'الخاتمة العامة'), 'conclusion');
    chapter(t('Bibliographie', 'المراجع'), 'sources');
    chapter(t('Annexes', 'الملاحق'), 'questionnaire', 'monthly');
    if (parts.some((x) => !chapters.some((c) => c.items.includes(x)))) throw Error('Incomplete thesis');
    const series = (name, values, color = '#16803A') => ({ name, values, color });
    const years = ['1', '2', '3', '4', '5'];
    const figures = [
      {
        title: t('VAN par scénario • MRU', 'القيمة الحالية حسب السيناريو • MRU'),
        categories: t(['Prudent', 'Central', 'Favorable'], ['متحفظ', 'أساسي', 'متفائل']),
        series: [
          series(
            'VAN',
            sc.map((x) => x.npv),
          ),
        ],
      },
      {
        title: t('Flux annuels • MRU', 'التدفقات السنوية • MRU'),
        categories: years,
        series: [series('MRU', sc[1].years, '#1D6FE0')],
      },
      {
        title: t('Trésorerie cumulée • 60 mois', 'الخزينة التراكمية • 60 شهرًا'),
        line: true,
        categories: Array.from({ length: 61 }, (_, i) => String(i)),
        series: [series('MRU', [-sc[1].initial, ...sc[1].monthly.map((m) => m.cumulative)])],
      },
    ];
    const votes = data.flatMap((s, i) => (Number.isFinite(s.rate) ? [[i + 1, s.rate]] : []));
    const surveyChart = votes.length
      ? {
          title: t('Part des réponses « Oui » (%)', 'نسبة الإجابات بنعم (%)'),
          categories: votes.map((v) => 'Q' + v[0]),
          series: [
            series(
              '%',
              votes.map((v) => v[1]),
            ),
          ],
        }
      : null;
    const slides = [];
    const add = (step, ...items) => items.forEach((x) => slides.push({ ...x, step }));
    add(1, byKey.problem, byKey.summary);
    add(2, byKey.method, profile, byKey.survey);
    if (surveyChart) add(2, { chart: surveyChart });
    add(3, market, byKey.canvas, byKey.pest, byKey.swot);
    add(4, byKey.technical, byKey.pilot, demo, byKey.steps, byKey.org);
    add(5, byKey.readiness, byKey.params, byKey.formula, byKey.assumptions);
    add(
      6,
      byKey.cases,
      ...parts.filter((x) => x.group === 'finance'),
      ...figures.map((chart) => ({ chart })),
      ...parts.filter((x) => x.group === 'sensitivity'),
      byKey.risk,
      verdict,
      impact,
    );
    add(7, byKey.conclusion, byKey.sources);
    if (!short) add(7, byKey.monthly, byKey.questionnaire);
    return {
      p,
      chapters,
      figures,
      surveyChart,
      slides: short
        ? [
            ...defense(p, parts).flatMap((x, i) =>
              i === 2
                ? [{ ...x, step: 2 }]
                : i === 4
                  ? [
                      { ...market, step: 3 },
                      { ...demo, step: 4 },
                      { ...x, step: 4 },
                    ]
                  : i === 11
                    ? [
                        { chart: figures[0], step: 6 },
                        { chart: figures[1], step: 6 },
                        { ...x, step: 7 },
                      ]
                    : [{ ...x, step: [1, 1, 2, 2, 4, 4, 4, 5, 6, 6, 6, 7][i] }],
            ),
          ]
        : slides,
      team: parts[0].team || [],
    };
  }

  async function academic(p, parts, type) {
    const d = dossier(p, parts, type === 'defense');
    if (!root.PAYG_ASSETS)
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'assets.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
    const response = await fetch('atelier/machroui.svg');
    if (!response.ok) throw Error('logo');
    const ctx = {
      dossier: d,
      team: d.team,
      date: new Date().toLocaleDateString('fr-FR'),
      logoSvg: await response.text(),
    };
    if (type === 'word') return new Blob(await root.PaygReport.build(ctx), { type: root.PaygReport.MIME });
    const result = await root.PaygPptx.build(ctx);
    return new Blob([result.bytes], {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    });
  }
  root.ResearchOutput = {
    academic,
    dossier,
    defense,
    strategy,
    planNames,
    costWarnings,
    analytical,
    checks,
    sections,
    labels,
    word,
    slides,
    download,
    fmt,
    result,
    chunks,
  };
})(globalThis);
