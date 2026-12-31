'use strict';
// Source figures have their own scope and units. An import unit value, a ceiling and
// a supplier listing must never be substituted silently for a signed quotation.
const wits = (year, hs, flow = 'Imports') =>
  'https://wits.worldbank.org/trade/comtrade/en/country/MRT/year/' +
  year +
  '/tradeflow/' +
  flow +
  '/partner/ALL/product/' +
  hs;
const fx = [
  'BCM · USD/MRU au 31 décembre 2025 et 2024',
  'https://bo.bcm.mr/sites/default/files/2026-07/Rapport%20annuel%202025-BCM.pdf#page=99',
];
const vita = [
  'ATD Solar · Growatt VITA 550, 537,6 Wh',
  'https://atdsolar.mr/site/produit.php?p=growatt-vita-550-station-d-energie-portable-537-6-wh',
];
const infinity = [
  'ATD Solar · Growatt INFINITY 1300 PRO, 1 382 Wh',
  'https://atdsolar.mr/site/produit.php?lang=ar&p=growatt-infinity-1300-pro-station-d-energie-portable-1382-wh-1800-w',
];
const arc = [
  'ARC · sécheresse en Mauritanie, 2018, étude régionale',
  'https://www.mhewc.org/wp-content/uploads/2025/12/FR_Disaster-risk-reduction-in-the-West-Africa-and-Sahelian-region.pdf#page=138',
];
const climate = [
  'En 2018, prime souveraine de 1,4 M USD et versement de 2,4 M USD en Mauritanie. Aucune tarification individuelle déductible. Calibrer sur les pertes et déclenchements locaux.',
  'في 2018 بلغ القسط السيادي الموريتاني 1.4 مليون دولار والتعويض 2.4 مليون. تسعير العقد الفردي يحتاج سجل الخسائر وتحقق المؤشر محليًا.',
  [arc],
];
const table = {
  solar: [
    'VITA 550 à 13 500 MRU, station de stockage seule. Comparer au devis des composants avant pose. Panneau, pose, garantie de service et financement à isoler.',
    'ثمن محطة التخزين VITA 550 المعروض 13,500 أوقية. افصل اللوح والتركيب وضمان الخدمة والتمويل عن سعر المحطة.',
    [vita],
  ],
  mobile: [
    'Bankily affiche un paiement commerçant gratuit HT. Scénario sans contrat de service ou de commission, aucune recette. Une prestation additionnelle exige un contrat séparé.',
    'تعرض بنكيلي الدفع للتاجر مجانًا قبل الضرائب. في غياب عقد عمولة أو اشتراك يحسب سيناريو إيراد صفري. أي خدمة إضافية تحتاج عقدًا مستقلًا.',
    [],
    0,
  ],
  takaful: climate,
  climate,
  plastic: [
    'Export 2025, déchets HS 391590. 488 610 USD pour 3 574 630 kg × 39,87 MRU/USD en clôture, soit 5,45 MRU/kg. Ne pas confondre déchet, granulé et abonnement de collecte. Confirmer le rendement massique.',
    'صادرات مخلفات HS 391590 في 2025 بلغت 488,610 دولار مقابل 3,574,630 كغ. بسعر الإقفال 39.87 تعادل 5.45 أوقية لكل كغ. لا تسعّر بها الحبيبات أو اشتراكات الجمع. ثبّت وحدة البيع ومردود الفرز.',
    [['WITS · exportations de déchets plastiques 2025', wits(2025, '391590', 'Exports')], fx],
  ],
  parking: [
    'Aéroport de Nouakchott, 15 premières minutes gratuites, 70 MRU pour une heure et 600 pour 24 h. Cas longue durée à 25 MRU/h si toutes les places sont vendues en blocs de 24 h. Mesurer le mix en centre-ville.',
    'مطار نواكشوط يمنح أول 15 دقيقة مجانًا. الساعة 70 أوقية واليوم 600. اختبار الإقامة الطويلة يعادل 25 أوقية للساعة عند بيع مدد كاملة من 24 ساعة. قِس مدد الوقوف وسط المدينة.',
    [['ANAC · parking Oumtounsy', 'https://www.anac.mr/language/fr/communique-2/']],
    600 / 24,
  ],
  kitchen: [
    'Butane B12 domestique en juin 2026, 4 000 MRO soit 400 MRU. Hors tarification professionnelle. Mesurer bouteilles par heure occupée, eau, énergie, nettoyage et coût des créneaux vides.',
    'بلغت عبوة الغاز المنزلي B12 في يونيو 2026 مبلغ 4,000 أوقية قديمة أي 400 جديدة. يلزم سعر مهني وقياس استهلاك الغاز والماء والطاقة والتنظيف لكل ساعة مشغولة.',
    [
      [
        'AMI · gaz domestique B12',
        'https://ami.mr/category/%C3%89conomie/article/199167-Baisse-de-20-du-prix-du-gaz-domestique',
      ],
    ],
  ],
  carts: [
    'VITA 550 affichée à 13 500 MRU par station. Dimensionnement minimal selon les jours loués, sans panne ni rotation. Vérifier le froid sur batterie, le châssis, les panneaux et les remplacements.',
    'السعر المعروض لمحطة VITA 550 هو 13,500 أوقية. الحد الأدنى للأسطول يفترض عدم التعطل. تحقق من طاقة التبريد والهيكل والألواح والاستبدال.',
    [vita],
  ],
  carbon: [
    'Importations 2025, HS 380210. 1 365 910 USD pour 746 777 kg × 39,87 MRU/USD en clôture. Test à parité douanière, hors distribution et différences de qualité. Mesurer le rendement après activation.',
    'واردات 2025 من الفحم النشط بلغت 1,365,910 دولار مقابل 746,777 كغ. الاختبار بسعر الإقفال 39.87، دون التوزيع وفروق الجودة. قِس مردود التنشيط.',
    [['WITS · charbon actif 2025', wits(2025, '380210')], fx],
    (1365910 / 746777) * 39.87,
  ],
  buying: [
    'Panier témoin au plafond de détail du 15 mai 2026, riz local 10 kg à 29, sucre 5 kg à 26 et huile 3 L à 65,50 MRU. Tester 616,50 MRU seulement à composition identique et vérifier les plafonds en vigueur.',
    'سلة اختبار وفق سقف التجزئة 15 مايو 2026، أرز محلي 10 كغ بسعر 29 وسكر 5 كغ بسعر 26 وزيت 3 لترات بسعر 65.50 أوقية. اختبر 616.50 فقط عند مطابقة السلة وبعد تحديث التسعيرة.',
    [],
    10 * 29 + 5 * 26 + 3 * 65.5,
  ],
  print: [
    'Papier HS 480252 importé en 2024, 556 040 USD pour 1 391 180 kg. À 39,84 MRU/USD fin 2024, environ 0,08 MRU de papier brut par A4 de 80 g/m². Ajouter coupe, marge, toner, entretien et gâche.',
    'ورق HS 480252 المستورد في 2024 بقيمة 556,040 دولار مقابل 1,391,180 كغ. بسعر الإقفال 39.84 تعادل الورقة A4 بوزن 80 غ/م² نحو 0.08 أوقية خام فقط. أضف القص والتوزيع والحبر والصيانة والفاقد.',
    [['WITS · papier 2024', wits(2024, '480252')], fx],
  ],
  lockers: [
    'Kolis affiche 250 MRU par commande livrée à Nouakchott. Il s’agit de la livraison entière. Chiffrer uniquement le maillon évité et la rotation des casiers.',
    'تعرض Kolis توصيل الطلب داخل نواكشوط بـ250 أوقية. هذا سعر التوصيل الكامل. قِس تكلفة الجزء الذي تستبدله الخزانة وعدد مرات إشغالها.',
    [['Kolis · livraison à Nouakchott', 'https://kolis.store/livraison-nouakchott']],
  ],
  power: [
    'INFINITY 1300 PRO à 29 500 MRU, 1 382 Wh et 1 800 W. Référence portable uniquement. Vérifier puissance de pointe, énergie utile par jour, remorque et transport.',
    'سعر INFINITY 1300 PRO المعروض 29,500 أوقية بقدرة 1,800 واط وسعة 1,382 واط ساعة. مرجع محمول فقط. قِس الحمل والطاقة اليومية والمقطورة والنقل.',
    [infinity,['ATD Solar · disponibilité et prix en MRU','https://atdsolar.mr/site/conditions.php']],
  ],
  roofs: [
    'ANSADE, juin 2025. Seau de peinture à l’eau de 30 kg à 991 MRU, soit 33,03 MRU/kg. Comparateur standard. Relever kg/m² par couche, réflectance certifiée, préparation et pose.',
    'في يونيو 2025 بلغ سعر 30 كغ من الطلاء المائي العادي 991 أوقية، أي 33.03 للكيلوغرام. قِس استهلاك المتر لكل طبقة وانعكاسية الطلاء المتخصص والتحضير والتركيب.',
    [
      [
        'ANSADE · ICC T2 2025, tableau 3',
        'https://ansade.mr/wp-content/uploads/2025/07/Note-ICC-2T-2025_FR.pdf#page=4',
      ],
    ],
  ],
  usage: [
    'Gasoil de mars 2026, 563,5 MRO soit 56,35 MRU/L. Pour une machine diesel, multiplier par la consommation horaire mesurée si le carburant est à la charge du bailleur. Actualiser le prix.',
    'سعر مرجعي للغازوال في مارس 2026 بلغ 563.5 قديمة أي 56.35 أوقية جديدة للتر. لآلة ديزل قِس اللترات في الساعة إن تحملها المؤجّر وحدّث السعر.',
    [['Ministère de l’Énergie · gasoil mars 2026', 'https://www.energies.gov.mr/index.php/fr/node/2683']],
  ],
  fishing: [
    'Licence artisanale, barème administratif 2023, pélagiques 800 MRU et surveillance 500 MRU à confirmer. Dépenses du pêcheur, hors prime. Estimer les jours perdus par site et la perte nette par sortie.',
    'جدول رخص الصيد التقليدي 2023 يذكر 800 أوقية للأسماك السطحية و500 للرقابة. هذه تكاليف على الصياد، مستقلة عن القسط وتحتاج تحديثًا. قِس الأيام الضائعة والخسارة الصافية للخرجة.',
    [['Portail administratif · licence artisanale', 'https://procedures.gov.mr/fr/procedure/32']],
  ],
  wool: [
    'Laine minérale concurrente HS 680610 en 2025, 384 560 USD pour 127 943 kg. À 39,87 MRU/USD en clôture, environ 120 MRU/kg. Comparer à résistance thermique égale, sans attribuer ce prix à la laine ovine.',
    'بلغت واردات الصوف المعدني المنافس في 2025 قيمة 384,560 دولار مقابل 127,943 كغ، أي نحو 120 أوقية لكل كغ بسعر الإقفال 39.87. قارن عند مقاومة حرارية متساوية ولا تسعّر به صوف الغنم.',
    [['WITS · laine minérale 2025', wits(2025, '680610')], fx],
  ],
  shells: [
    'Accord de novembre 2026 rapporté par Madar, ciment 42,5 plafonné à 310 MRU les 50 kg au détail, soit 6,20 MRU/kg. Peser le liant par pavé conforme avant de calculer le coût.',
    'سقف التجزئة المعلن في نوفمبر 2026 وفق مدار للإسمنت 42.5 هو 310 أوقية لكل 50 كغ، أي 6.20 للكيلوغرام. زِن الإسمنت لكل بلاطة مطابقة قبل حساب التكلفة.',
    [
      [
        'Madar · accord du 29 novembre 2026',
        'https://fr.madar.mr/actualites/mauritanie/mauritania-cement-price-caps-310-ouguiya-bag-20261129',
      ],
    ],
  ],
};
// Additional input references, never a substitution for a project's saved cost.
// Use the same closing FX for comparability, not a live dealer exchange rate.
const unitMRU = (usd, quantity) => (usd * 39.87 / quantity).toFixed(2);
const inputRef = (hs, label) => ['WITS · Mauritanie 2025 · HS ' + hs + ' · ' + label, wits(2025, hs)];
const mt = [
  'SOMELEC · raccordement en moyenne tension, p. 2 · grille en MRO',
  'https://somelec.mr/sites/default/files/depliant_de_raccordement_electrique_mt.pdf#page=2',
];
const waste = unitMRU(18990, 70507);
const lift = unitMRU(289420, 15);
const fridge = unitMRU(1817310, 4810);
const acid = unitMRU(4460, 5511);
const coldCase=unitMRU(599990,565);
const plasticSN=unitMRU(18720,70007);
const diesel=['Ministère de l’Énergie · révision du gazole, 2026','https://energies.gov.mr/fr/node/2683'];
const inputs = {
  plastic: [
    `Import HS 391590, 18 990 USD pour 70 507 kg, soit ${waste} MRU/kg au cours de clôture. Lots distincts des exportations. Peser les kg achetés par unité vendue, puis ajouter tri, collecte et énergie une seule fois. Sénégal, 18 720 USD pour 70 007 kg, soit ${plasticSN} MRU/kg. Pour la tournée, multiplier les litres relevés par le tarif du jour (repère ministériel 2026, 56,35 MRU/L) puis diviser par le nombre de clients servis.`,
    `واردات HS 391590 بقيمة 18,990 دولارًا مقابل 70,507 كغ تعادل ${waste} أوقية للكغ بسعر الإقفال. الشحنات تختلف عن الصادرات. قِس الكمية المشتراة لكل وحدة مباعة وأضف الفرز والجمع والطاقة مرة واحدة. حصة السنغال 18,720 دولارًا مقابل 70,007 كغ أي ${plasticSN} أوقية للكغ. وزّع تكلفة وقود الجولة على العملاء المخدومين حسب اللترات وسعر اليوم. مرجع الوزارة لعام 2026 هو 56.35 أوقية للتر.`,
    [inputRef('391590', 'déchets plastiques importés'),diesel],
  ],
  parking: [
    `Ascenseurs et monte-charges, 289 420 USD pour 15 appareils, soit ${lift} MRU par appareil au cours de clôture. Catégorie large, hors chiffrage d’un système automobile posé. Grille SOMELEC MT commerciale à confirmer, 5,974 MRU/kWh hors prime fixe. Mesurer les kWh par heure-place payée. Italie, ${unitMRU(127760,7)} MRU/unité (7 appareils). Turquie, ${unitMRU(62510,3)} (3 appareils). Exiger un devis pour la plateforme, le génie civil et la maintenance.`,
    `مصاعد ورافعات عامة بقيمة 289,420 دولارًا مقابل 15 جهازًا، أي ${lift} أوقية للجهاز بسعر الإقفال. يتطلب نظام السيارات المركب عرضًا مستقلًا. تعرفة صوملك التجارية للجهد المتوسط 5.974 أوقية لكل ك.و.س قبل الرسم الثابت، تحقق من العقد والاستهلاك لكل ساعة موقف مدفوعة. متوسط الفئة من إيطاليا ${unitMRU(127760,7)} أوقية للجهاز (7 أجهزة) ومن تركيا ${unitMRU(62510,3)} (3 أجهزة). يلزم تسعير المنصة والأشغال المدنية والصيانة.`,
    [inputRef('842810', 'ascenseurs et monte-charges'), fx, mt],
  ],
  kitchen: [
    `Réfrigérateurs-congélateurs combinés, 1 817 310 USD pour 4 810 unités, soit ${fridge} MRU/pièce au cours de clôture. Vérifier la capacité professionnelle et le prix livré. Séparer cet investissement du froid, de l’eau et de l’hygiène par heure réservée. Autre famille, meubles frigorifiques HS 841850, 599 990 USD pour 565 pièces, soit ${coldCase} MRU/pièce. Choisir selon la capacité utile.`,
    `ثلاجات مزودة بمجمّد بقيمة 1,817,310 دولارات مقابل 4,810 أجهزة، أي ${fridge} أوقية للجهاز بسعر الإقفال. تحقق من السعة المهنية والسعر بعد التسليم. افصل الاستثمار عن استهلاك التبريد والماء والنظافة لكل ساعة محجوزة. فئة أخرى لخزائن التبريد HS 841850 بقيمة 599,990 دولارًا مقابل 565 قطعة تعادل ${coldCase} أوقية للجهاز. اختر حسب السعة المطلوبة.`,
    [inputRef('841810', 'réfrigérateurs-congélateurs'),inputRef('841850','mobilier frigorifique'), fx],
  ],
  carbon: [
    `Acides phosphoriques HS 280920, 4 460 USD pour 5 511 kg, soit ${acid} MRU/kg au cours de clôture, uniquement si ce poste figure au devis. Vérifier grade et pertes. Grille SOMELEC MT industrielle à confirmer, 3,848 MRU/kWh hors prime fixe. Par origine, Maroc ${unitMRU(3530,4000)} MRU/kg, Espagne ${unitMRU(940,1511)}. Comparer par kg de produit fini conforme en tenant compte du rendement et du traitement des rejets.`,
    `أحماض فوسفورية HS 280920 بقيمة 4,460 دولارًا مقابل 5,511 كغ تعادل ${acid} أوقية للكغ بسعر الإقفال، فقط إن شملها عرض المورد. تحقق من المواصفات والفاقد. تعرفة صوملك الصناعية للجهد المتوسط 3.848 أوقية لكل ك.و.س قبل الرسم الثابت، راجع العقد والتكلفة لكل كغ مطابق. متوسط الوارد من المغرب ${unitMRU(3530,4000)} أوقية للكغ ومن إسبانيا ${unitMRU(940,1511)}. قارن على أساس الكيلوغرام النهائي بعد احتساب المردود ومعالجة المخلفات.`,
    [inputRef('280920', 'acides phosphoriques'), mt],
  ],
  carts: [
    'Autre station affichée à 29 500 MRU, INFINITY 1300 PRO de 1 382 Wh. Comparer les deux options séparément selon la consommation réelle du froid. Confirmer panneau, châssis, compartiment isolé et remplacement sur devis. À 300 journées louées par an sur 3 ans, la seule station revient à 15,00 ou 32,78 MRU/jour, hors financement et valeur résiduelle. Ne pas additionner cette répartition à un amortissement déjà modélisé.',
    'محطة بديلة INFINITY 1300 PRO بسعة 1,382 واط ساعة معروضة بسعر 29,500 أوقية. قارن الخيارين حسب استهلاك التبريد الفعلي. اطلب تسعير اللوح والهيكل وحجرة التبريد المعزولة والاستبدال. عند 300 يوم تأجير سنويًا لثلاث سنوات تبلغ حصة المحطة فقط 15 أو 32.78 أوقية لليوم قبل التمويل والقيمة المتبقية. لا تجمع هذا التوزيع مع اهتلاك محسوب مسبقًا.',
    [infinity],
  ],
};
// Prices are evidence only. No automatic writes to investment, operating cost or VAN.
const benchmarkFX = [
 'BCM · cours de clôture au 31/12/2025 · EUR 46,81 et USD 39,87 MRU',
 'https://bo.bcm.mr/sites/default/files/2026-08/Rapport%20d%27audit%20BCM%202025.pdf#page=17'
];
const quotes = {
 plastic: [
 'Broyeur assemblé Precious Plastic Basic 3.6, 4 772 EUR TTC, soit 223 377 MRU au cours BCM du 31/12/2025. Ajouter le fret et les charges locales sur devis. Ce prix couvre le broyeur seul. Mesurer les kilos valorisés et la collecte par tournée.',
 'سعر آلة الفرم المجمّعة Precious Plastic Basic 3.6 يبلغ 4,772 يورو شاملًا الضريبة المعلنة، ما يعادل 223,377 أوقية بسعر البنك المركزي في 31/12/2025. يلزم عرض مستقل للنقل والرسوم وبقية خط التدوير. سجّل وزن المواد القابلة للبيع وكلفة كل جولة جمع.',
 ['Precious Plastic · Basic 3.6 TTC','https://bazar.preciousplastic.com/machines/shredder/shredder-fully-built/official-shredder-basic-3-3/'], benchmarkFX],
 parking: [
 'BendPak PL6000DC à deux colonnes, 9 995 USD, soit 398 501 MRU au cours BCM du 31/12/2025. Un emplacement supplémentaire par appareil. Une tour automatisée, sa dalle, la pose, le transport et la maintenance exigent un devis spécifique.',
 'رافعة المواقف الثنائية BendPak PL6000DC معروضة بـ9,995 دولارًا، أي 398,501 أوقية بسعر البنك المركزي في 31/12/2025، وتضيف موضعًا واحدًا. يقتضي تسعير البرج الآلي والأساسات والنقل والتركيب والصيانة عرضًا خاصًا.',
 ['BendPak · PL6000DC','https://www.bendpak.com/products/pl6000dc-two-post-parking-lift-6000-lbs-capacity-5176260-bendpak'], benchmarkFX],
 kitchen: [
 'Beit-Tech Mauritanie affiche le congélateur vertical BEKO RFNE350E23W 350 L à 25 515 MRU en promotion, prix de référence 28 350 MRU. Vérifier stock et garantie en usage professionnel. L’équipement se chiffre à part du coût horaire de fonctionnement.',
 'يعرض متجر Beit-Tech الموريتاني مجمّد BEKO RFNE350E23W سعة 350 لترًا بسعر مخفّض 25,515 أوقية مقابل 28,350 قبل التخفيض. تحقّق من المخزون والضمان للاستخدام المهني. افصل ثمن الجهاز عن تكلفة تشغيل المطبخ بالساعة.',
 ['Beit-Tech · BEKO 350 L','https://staf.mr/shop/beko-rfne350e23w-congelateur-vertical-beko-350l-rfne350e23w-90501']],
 carbon: [
 'PACS affiche 230 USD pour une mesure de capacité à l’iode ou au butane, soit 9 170 MRU au cours BCM du 31/12/2025. Exemple pour un essai par lot de 500 kg conformes, 18,34 MRU/kg avant expédition. Confirmer fréquence, méthode et prix local.',
 'يسعّر مختبر PACS اختبار سعة الامتزاز باليود أو البوتان بـ230 دولارًا، أي 9,170 أوقية بسعر البنك المركزي في 31/12/2025. إذا اختُبرت دفعة مطابقة وزنها 500 كغ مرة واحدة، فحصة الاختبار 18.34 أوقية للكغ قبل شحن العينة. يلزم تأكيد التكرار والمواصفات والسعر محليًا.',
 ['PACS · essai de capacité','https://www.pacslabs.com/laboratory-services-and-consulting/'], benchmarkFX],
 carts: [
 'Annonce MARSA du 29/06/2025, panneau bifacial à 5 676 MRU. Deux puissances évoquées, 375 et 500 W. Confirmer modèle, dimensions, poids et compatibilité électrique avant achat. Sur 900 jours loués, le panneau seul représenterait 6,31 MRU/jour.',
 'إعلان موريتاني على MARSA بتاريخ 29/06/2025 يعرض لوحًا ثنائي الوجه بـ5,676 أوقية ويذكر قدرتين 375 و500 واط. تأكّد من الطراز والأبعاد والوزن والتوافق الكهربائي. توزيع ثمن اللوح وحده على 900 يوم إيجار يعطي 6.31 أوقية لليوم.',
 ['MARSA · annonce 967 · 29/06/2025','https://www.marsa-mr.com/detail/967/']]
};
for (const [code, [fr, ar, ...refs]] of Object.entries(quotes)) {
  inputs[code][0] = fr + ' ' + inputs[code][0];
  inputs[code][1] = ar + ' ' + inputs[code][1];
  inputs[code][2].push(...refs);
}
module.exports = (code) => {
  const [fr, ar, refs, comparison] = table[code];
  const input = inputs[code];
  return {
    fr, ar,
    refs: input ? [...refs, ...input[2]] : refs,
    comparison: comparison === undefined ? null : Math.round(comparison * 100) / 100,
    ...(input ? { input: { fr: input[0], ar: input[1] } } : {}),
  };
};
