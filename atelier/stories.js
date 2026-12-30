// Each project keeps its own obstacle, operating unit and field trial.
(function (root) {
  const topics = {
    solar: [
      'solar-payg',
      'Le coût initial du kit dépasse le budget de nombreux foyers.',
      'تعجز أسر كثيرة عن دفع ثمن النظام الشمسي كاملًا عند الشراء.',
      'un mois de service',
      'شهر خدمة',
      'Vérifier si le paiement mobile réactive le kit après une interruption.',
      'تحقّق من عودة التيار بعد تسديد القسط عبر الهاتف.',
    ],
    takaful: [
      'takaful',
      'Une sécheresse peut épuiser les réserves d’une exploitation.',
      'قد يستنزف الجفاف مدخرات المزرعة.',
      'une année de couverture par exploitation',
      'سنة تغطية للمزرعة',
      'Comprendre le seuil qui déclenche le versement',
      'فهم العتبة التي يبدأ عندها التعويض',
    ],
    mobile: [
      'paiement-qr',
      'Sans confirmation fiable du paiement, le commerçant risque de livrer à perte.',
      'قد يسلّم التاجر البضاعة قبل التأكد من وصول المبلغ.',
      'un an de service par commerce',
      'سنة خدمة للمحل',
      'Obtenir une confirmation immédiate même sur un réseau instable',
      'تأكيد فوري للدفع عند ضعف الشبكة',
    ],
    cycle: [
      'recyclage-plastique',
      'Les déchets plastiques mélangés perdent leur valeur et encombrent les quartiers.',
      'اختلاط البلاستيك بباقي النفايات يفقده قيمته ويؤدي إلى تراكمه في الأحياء.',
      'un an de collecte par client',
      'سنة جمع للعميل',
      'Recevoir des sacs de tri et un calendrier de ramassage',
      'توفير أكياس فرز ومواعيد ثابتة للجمع',
    ],
    buying: [
      'achats-groupes',
      'Les petits acheteurs paient au détail et supportent chacun les frais de livraison.',
      'يدفع كل مشترٍ سعر التجزئة وتكلفة توصيل مستقلة.',
      'un panier de composition fixe',
      'سلة محددة المحتوى',
      'Connaître les économies nettes après livraison',
      'معرفة التوفير الصافي بعد التوصيل',
    ],
    carbon: [
      'charbon-actif',
      'Les noyaux jetés restent inutilisés alors que les filtres dépendent du charbon importé.',
      'تُهدر نوى التمر بينما تعتمد المرشحات على الكربون المستورد.',
      'un kg de charbon actif contrôlé',
      'كيلوغرام من الكربون المختبر',
      'Disposer d’un certificat de performance par lot',
      'شهادة أداء لكل دفعة إنتاج',
    ],
    carts: [
      'chariots-solaires',
      'Sans froid, les vendeurs ambulants perdent une partie de leur stock.',
      'يخسر الباعة المتجولون جزءًا من بضاعتهم عند غياب التبريد.',
      'une journée de location du chariot',
      'يوم تأجير للعربة',
      'Maintenir le froid pendant toute la journée de vente',
      'استمرار التبريد طوال يوم البيع',
    ],
    climate: [
      'assurance-climat',
      'Une mauvaise saison compromet les revenus des agriculteurs et éleveurs.',
      'يهدد ضعف الأمطار دخل المزارعين ومربي المواشي.',
      'une saison de couverture par exploitation',
      'موسم تغطية للمزرعة أو القطيع',
      'Vérifier les pluies mesurées près de votre exploitation',
      'التحقق من الأمطار المقاسة قرب موقع الإنتاج',
    ],
    fishing: [
      'assurance-peche',
      'La houle immobilise les pirogues et interrompt les revenus des équipages.',
      'تمنع الأمواج القوارب من الإبحار وينقطع دخل الطواقم.',
      'une année de couverture par bateau',
      'سنة تغطية للقارب',
      'Vérifier les jours de mer perdus avant indemnisation',
      'التحقق من أيام تعطل الصيد قبل التعويض',
    ],
    kitchen: [
      'cuisines-partagees',
      'Équiper une cuisine professionnelle coûte cher pour quelques heures de production.',
      'تجهيز مطبخ مهني مكلف لمن يحتاجه بضع ساعات فقط.',
      'une heure dans une cuisine équipée',
      'ساعة في مطبخ مجهز',
      'Garantir le nettoyage et la séparation des préparations',
      'ضمان التنظيف وفصل تحضير الأطعمة',
    ],
    lockers: [
      'consignes-colis',
      'Une absence lors de la livraison oblige à organiser un second passage.',
      'غياب المستلم عند وصول الطرد يفرض تكرار رحلة التوصيل.',
      'un retrait de colis',
      'استلام طرد',
      'Ouvrir le casier avec un code à usage unique',
      'فتح الخزانة برمز يستخدم مرة واحدة',
    ],
    parking: [
      'parking-vertical',
      'Le manque de places au centre-ville allonge les trajets.',
      'يطيل نقص المواقف وسط المدينة وقت البحث عن مكان للسيارة.',
      'une heure de stationnement',
      'ساعة وقوف',
      'Récupérer votre voiture en moins de cinq minutes',
      'استرجاع السيارة في أقل من خمس دقائق',
    ],
    power: [
      'centrales-mobiles',
      'Un chantier isolé doit transporter du carburant pour alimenter ses outils.',
      'تحتاج مواقع العمل المعزولة إلى نقل الوقود لتشغيل المعدات.',
      'une journée de location à puissance convenue',
      'يوم تأجير بالقدرة المتفق عليها',
      'Tester la puissance avec vos appareils avant location',
      'اختبار القدرة بأجهزتك قبل الاستئجار',
    ],
    print: [
      'impression',
      'Un document urgent devient difficile à imprimer après la fermeture des boutiques.',
      'يصعب طبع وثيقة عاجلة بعد إغلاق المحلات.',
      'une page A4 en noir et blanc',
      'صفحة A4 بالأبيض والأسود',
      'Supprimer le fichier automatiquement après impression',
      'حذف الملف تلقائيًا بعد الطباعة',
    ],
    roofs: [
      'toitures-reflechissantes',
      'La chaleur absorbée par le toit augmente les besoins en climatisation.',
      'تزيد حرارة السطح من الحاجة إلى التكييف.',
      'un m² de toiture traité',
      'متر مربع من السطح المعالج',
      'Mesurer la température intérieure avant et après les travaux',
      'قياس الحرارة داخل المبنى قبل المعالجة وبعدها',
    ],
    shells: [
      'materiaux-coquilles',
      'Les coquilles s’accumulent sur le littoral et les fabricants ont besoin de granulats.',
      'تتراكم الأصداف على الساحل ويحتاج المصنعون إلى ركام للبناء.',
      'une dalle au format convenu',
      'بلاطة بالمقاس المتفق عليه',
      'Vérifier la résistance des dalles en laboratoire',
      'اختبار مقاومة البلاط في المختبر',
    ],
    usage: [
      'equipements-usage',
      'Une machine achetée à crédit reste à rembourser même quand elle est à l’arrêt.',
      'تستمر أقساط شراء الآلة حتى في فترات التوقف.',
      'une heure productive de la machine',
      'ساعة تشغيل منتجة للآلة',
      'Consulter le compteur des heures facturées',
      'الاطلاع على عداد الساعات المفوترة',
    ],
    wool: [
      'isolation-laine',
      'La chaleur traverse les parois peu isolées tandis que la laine locale reste peu valorisée.',
      'تتسرب الحرارة عبر الجدران الضعيفة العزل ولا يستفاد من الصوف المحلي بما يكفي.',
      'un m² de panneau à épaisseur fixée',
      'متر مربع من ألواح بسماكة محددة',
      'Vérifier la résistance à l’humidité et au feu',
      'التحقق من مقاومة الرطوبة والحريق',
    ],
  };
  root.mrTopic = (p) => {
    const { sector, h } = ResearchModel.identity(p);
    if (topics[sector] && (sector !== 'cycle' || /plastiqu|plastic|بلاستيك/iu.test(p.title + ' ' + p.offer)))
      return topics[sector];
    const title = p.name || p.title;
    const name = title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 52)
      .replace(/^-+|-+$/g, '');
    const slug = (name || 'projet') + '-' + h.toString(36);
    const limit = (s, n) =>
      s?.length > n
        ? Array.from(s)
            .slice(0, n - 1)
            .join('') + '…'
        : s;
    const obstacle = limit(p.problem?.trim() || p.title, 410);
    const unit = limit(p.workflow?.unit, 190),
      check = limit(p.workflow?.control, 385);
    return [
      slug,
      obstacle,
      obstacle,
      unit || 'une prestation',
      unit || 'خدمة واحدة',
      check || 'Vérifier le délai et la capacité du service',
      check || 'التحقق من مدة التنفيذ والطاقة الاستيعابية',
    ];
  };
})(globalThis);
