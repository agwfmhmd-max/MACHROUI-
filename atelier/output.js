(function (root) {
  'use strict';
  const M = root.ResearchModel;
  const fmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format;
  const tr = (lang) => (fr, ar) => (lang === 'ar' ? ar : fr);
  // Illustrative stresses are computed separately. No editing or implicit saving.
  function review(p, lang = p.lang, solarState) {
    const t = tr(lang),
      money = (x) => (Number.isFinite(x) ? fmt(x) + ' MRU' : '—');
    const e = p.evidence?.title === p.title ? p.evidence : null;
    const lines = [],
      flags = [];
    const warn = (fr, ar) => flags.push(t(fr, ar));
    const line = (fr, ar, value) => lines.push(t(fr, ar) + ' · ' + value);
    let base,
      stress,
      minimum = null,
      costCeiling = null,
      benchmark = null;
    if (p.kind === 'solar') {
      if (solarState === undefined) solarState = root.StudyUI?.getState?.();
      if (!solarState?.g || !solarState.sc?.central || !root.PaygEngine) return null;
      const {
        g,
        sc: { central: s },
      } = solarState;
      const core = root.PaygEngine.runScenario(g, s);
      const shock = root.PaygEngine.runScenario(g, {
        ...s,
        clients1: Math.round(s.clients1 * 0.8),
        defaultRate: Math.min(100, s.defaultRate + 3),
        opexMult: s.opexMult * 1.1,
      });
      base = core.npv;
      stress = shock.npv;
      line(
        'Kits en A1 × prix comptant de référence',
        'عدد الأنظمة في السنة الأولى × السعر النقدي',
        fmt(s.clients1) + ' × ' + money(s.cashPrice),
      );
      line(
        'Coût du kit hors pose • hypothèse',
        'تكلفة النظام قبل التركيب المفترضة',
        money((s.cashPrice * s.costRatio) / 100),
      );
      line(
        'Contribution par contrat sur sa durée',
        'هامش العقد خلال مدته',
        money(core.contributionPerClient),
      );
      line(
        'Besoin maximal de financement • 60 mois',
        'ذروة الحاجة للتمويل خلال 60 شهرًا',
        money(core.fundingNeed),
      );
      line(
        'Financement du scénario / repère bancaire historique',
        'تكلفة التمويل المفترضة / مرجع مصرفي سابق',
        fmt(g.funding_rate) + ' % / 11,12 %',
      );
      warn(
        'Le taux débiteur moyen publié par la BCM en 2025 n’est pas un devis de crédit. Contrôler l’assiette fiscale et les minima éventuels.',
        'متوسط الإقراض لدى البنك المركزي في 2025 مرجع تاريخي فقط. تحقق من عرض التمويل ووعاء الضريبة وحدودها الدنيا.',
      );
      line(
        'Test • contrats −20 %, impayés +3 points, multiplicateur de charges +10 %',
        'اختبار تراجع العقود 20٪ وزيادة التعثر 3 نقاط ومعامل التكاليف 10٪',
        money(stress),
      );
    } else {
      const a = p.params,
        b = M.plan(p),
        r = M.projection(p);
      base = r.npv;
      line(
        'Volume en A1 × tarif brut',
        'حجم السنة الأولى × سعر الوحدة',
        fmt(r.units) + ' × ' + money(a.price),
      );
      line(
        'Recette nette − coût variable − distribution − sinistres, par unité',
        'التحصيل بعد الفاقد − التكلفة المتغيرة − التوزيع − التعويض المتوقع للوحدة',
        [a.price * (1 - b.loss / 100), a.cost, b.distribution, r.expected || 0]
          .map((v) => fmt(v))
          .join(' − ') +
          ' = ' +
          money(r.margin),
      );
      line(
        'Charges fixes annuelles / investissement avec BFR',
        'الأعباء الثابتة السنوية / الاستثمار مع رأس المال العامل',
        money(r.fixed) + ' / ' + money(r.initial),
      );
      line(
        'Seuil d’exploitation en unités / prix minimal en A1',
        'كمية التعادل التشغيلي / أدنى سعر في السنة الأولى',
        (r.breakEven === null ? '—' : fmt(r.breakEven)) + ' / ' + money(r.floor),
      );
      if (a.price === 0)
        warn(
          'Tarif nul. Identifier le payeur et le revenu contractuel. La gratuité du paiement ne justifie pas un abonnement gratuit.',
          'السعر صفري. حدّد الجهة الدافعة والإيراد التعاقدي. مجانية الدفع لا تعني مجانية الاشتراك.',
        );
      if (r.margin <= 0)
        warn(
          'Marge non positive. Aucun volume supplémentaire ne couvre les frais fixes à ce tarif.',
          'هامش الوحدة غير موجب. زيادة المبيعات بهذا السعر لن تغطي التكاليف الثابتة.',
        );
      else if (r.units < r.breakEven)
        warn(
          'Le volume de départ reste sous le seuil d’exploitation.',
          'الحجم الأولي أقل من نقطة التعادل التشغيلي.',
        );
      if (!b.tax)
        warn(
          'Impôt modélisé à zéro. Chiffrer le régime réel applicable avant de conclure.',
          'الضريبة صفر في النموذج. حدّد النظام الفعلي قبل اعتماد النتيجة.',
        );
      else
        warn(
          'Le calcul fiscal proportionnel ne vérifie pas les minima sur chiffre d’affaires. Vérifier le régime auprès de la DGI.',
          'الحساب النسبي لا يفحص الحد الأدنى المرتبط برقم الأعمال. راجع النظام لدى الضرائب.',
        );
      if (!b.working)
        warn(
          'BFR nul à justifier par les délais clients, fournisseurs et le stock.',
          'يلزم تبرير رأس المال العامل الصفري بآجال التحصيل والسداد والمخزون.',
        );
      if (!b.staff)
        warn(
          'Isoler le personnel des frais fixes. Repère de 28,846 MRU/h pour le régime de 40 h du décret 2026-064, hors charges. Éviter les doublons.',
          'افصل الأجور عن التكاليف الثابتة دون تكرار. مرجع نظام 40 ساعة هو 28.846 أوقية للساعة قبل الأعباء بموجب المرسوم 2026-064.',
        );
      if (b.borrowing)
        line(
          'Taux d’emprunt / moyenne débitrice BCM publiée en 2025, hors devis',
          'نسبة القرض / متوسط الإقراض المنشور سنة 2025 للمقارنة فقط',
          fmt(b.interest) + ' % / 11,12 %',
        );
      if (!b.market || !b.share)
        warn(
          'Le volume d’activité n’est pas étayé par une taille de marché et une part mesurées.',
          'الحجم المفترض يحتاج قياس السوق وحصة المشروع.',
        );
      if (p.kind === 'takaful') {
        line(
          'Fréquence × indemnité • charge attendue par contrat',
          'الاحتمال × التعويض لكل عقد',
          fmt(a.frequency) + ' % × ' + money(a.payout) + ' = ' + money(r.expected),
        );
        if (!a.frequency || !a.payout)
          warn(
            'Sinistres omis. Suspendre toute conclusion sur le fonds.',
            'تكاليف التعويض مستبعدة. لا تعتمد نتيجة الصندوق.',
          );
        warn(
          'Le solde des participants ne représente pas le bénéfice du gestionnaire. Réserve et risque de base à calibrer séparément.',
          'رصيد المشتركين يختلف عن ربح المسير. راجع الاحتياطي وخطر عدم التطابق.',
        );
      }
      if (e?.code === 'mobile')
        line(
          'Abonnement mensuel implicite, à distinguer de la commission',
          'الاشتراك الشهري الضمني، يُفصل عن العمولة',
          money(a.price / 12),
        );
      if (e?.code === 'buying')
        line(
          'Écart au panier témoin de mai à composition identique uniquement',
          'الفرق عن سلة مايو بشرط تطابق مكوناتها',
          money(a.price - 616.5),
        );
      if (p.kind !== 'takaful')
        line(
          'Volume moyen par jour sur 300 jours hypothétiques',
          'المتوسط اليومي بافتراض 300 يوم تشغيل',
          fmt(r.units / 300),
        );
      if (r.capped) {
        line(
          'Plafond du pilote • volumes facturables A1–A5',
          'سقف الطاقة التجريبية • الكميات الممكنة في السنوات الخمس',
          r.annual.map((y) => fmt(y.count)).join(' / '),
        );
        warn(
          'La croissance dépasse la capacité. Les volumes projetés sont plafonnés sans investissement additionnel.',
          'النمو يتجاوز الطاقة المسجلة. حُدّت الكميات المتوقعة إلى أن توثّق توسعة القدرة.',
        );
      }
      if (e?.market || (p.kind === 'custom' && !e)) {
        // Solve against exactly the same cash flow including taxes, BFR and salvage.
        // Factors use recorded capacity. No automatic price increase to mask losses.
        const net = (price, cost = a.cost) =>
          r.annual.reduce((acc, y, i) => {
            const delta =
              y.count *
              ((price - a.price) * (1 - b.loss / 100) + (a.cost - cost) * (1 + b.inflation / 100) ** i);
            const taxes = (Math.max(0, y.ebit + delta) * b.tax) / 100;
            return acc + (y.cash + delta + y.tax - taxes) / (1 + a.discount / 100) ** (i + 1);
          }, -r.initial);
        let low = 0,
          high = 1e9;
        if (net(0) >= 0) high = 0;
        else if (net(high) < 0) high = null;
        else
          for (let j = 0; j < 55; j++) {
            const mid = (low + high) / 2;
            if (net(mid) < 0) low = mid;
            else high = mid;
          }
        minimum = high === null ? null : Math.ceil(high * 100 - 1e-6) / 100;
        line(
          'Tarif unitaire pour VAN ≥ 0 sur cinq ans • seuil calculé, hors devis',
          'أدنى سعر للوحدة لقيمة حالية غير سالبة على خمس سنوات • حد محسوب وليس سعر سوق',
          money(minimum),
        );
        if (minimum !== null && minimum > a.price)
          line(
            'Écart à couvrir par unité, à hypothèses constantes',
            'الفارق اللازم للوحدة بثبات الفرضيات',
            money(minimum - a.price),
          );
        if (!e || e.market.input) {
          // Distribution is held constant. The varied input is the first-year direct unit cost.
          const atCost = (v) => net(a.price, v);
          if (atCost(0) < 0) {
            warn(
              'Même à coût direct nul, la VAN reste négative. Revoir les volumes, la distribution, les frais fixes et l’investissement.',
              'حتى مع تصفير التكلفة المباشرة تبقى القيمة الحالية سالبة. راجع الحجم والتوزيع والمصاريف الثابتة والاستثمار.',
            );
          } else if (atCost(1e9) < 0) {
            let lo = 0,
              hi = 1e9;
            for (let j = 0; j < 55; ++j) {
              const mid = (lo + hi) / 2;
              if (atCost(mid) >= 0) lo = mid;
              else hi = mid;
            }
            costCeiling = Math.floor(lo * 100 + 1e-6) / 100;
            line(
              'Coût direct unitaire A1 hors distribution • saisi / plafond pour VAN ≥ 0 au tarif saisi',
              'التكلفة المباشرة للوحدة في السنة الأولى دون التوزيع • المسجلة / الحد الأعلى للتعادل بالسعر الحالي',
              money(a.cost) + ' / ' + money(costCeiling),
            );
          }
          if (e?.code === 'carts') {
            const fleet = Math.ceil(Math.max(...r.annual.map((y) => y.count)) / 300);
            line(
              'Test à 300 jours loués par chariot et par an • parc à la pointe / VITA seule / INFINITY seule',
              'اختبار 300 يوم تأجير سنويًا للعربة • العدد المطلوب في سنة الذروة / فيتا فقط / إنفينيتي فقط',
              fleet + ' / ' + money(fleet * 13500) + ' / ' + money(fleet * 29500),
            );
          }
        }
        if (Number.isFinite(e?.market?.comparison)) {
          const ref = e.market.comparison;
          benchmark = net(ref);
          line(
            'Test comparatif isolé • prix / VAN, volume inchangé',
            'سيناريو المقارنة فقط • السعر / القيمة الحالية بنفس الحجم',
            money(ref) + ' / ' + money(benchmark),
          );
        }
        if (['power', 'carts', 'parking', 'kitchen'].includes(e?.code)) {
          const days = ['power', 'carts'].includes(e?.code),
            slots = Math.ceil(Math.max(...r.annual.map((y) => y.count)) / (days ? 365 : 8760));
          if (slots) {
            line(
              'Minimum physique sur cinq ans à occupation continue • équipements / budget unitaire maximal',
              'حد أدنى نظري للمعدات عند التشغيل المتواصل لخمس سنوات / أقصى ميزانية للوحدة',
              slots + ' / ' + money(a.investment / slots),
            );
            if (days) {
              const component = slots * (e?.code === 'carts' ? 13500 : 29500);
              line(
                'Test • une station de référence par unité / reste du budget total',
                'اختبار محطة مرجعية لكل وحدة / المتبقي من إجمالي الاستثمار',
                money(component) + ' / ' + money(a.investment - component),
              );
            }
          }
        }
        if (e?.code === 'usage')
          line(
            'Gasoil maximal si le coût variable entier était du carburant',
            'أقصى استهلاك إن خُصصت التكلفة المتغيرة كلها للوقود',
            fmt(a.cost / 56.35) + ' L/h',
          );
        if (e?.code === 'shells')
          line(
            'Ciment maximal par pavé au prix de détail, avant autres intrants',
            'أقصى إسمنت للبلاطة بسعر التجزئة قبل باقي المدخلات',
            fmt(a.cost / 6.2) + ' kg',
          );
        if (e?.code === 'kitchen')
          line(
            'Heures de travail au SMIG couvertes par les charges fixes totales, avant loyer et autres frais',
            'ساعات العمل الممكنة بالحد الأدنى من كامل التكاليف الثابتة قبل الإيجار وغيره',
            fmt(r.fixed / 28.846),
          );
      }
      const inflation = Math.max(b.inflation, 7.6);
      const params = { ...a, units: Math.round(a.units * 0.8) };
      if (p.kind === 'takaful') params.frequency = Math.min(100, a.frequency * 1.25);
      stress = M.projection({ ...p, params, plan: { ...b, inflation } }).npv;
      line(
        'Test • volume −20 %, hausse annuelle des coûts ≥ 7,6 %' +
          (p.kind === 'takaful' ? ', fréquence × 1,25' : ''),
        'اختبار نقص الكمية 20٪ وارتفاع التكاليف سنويًا بما لا يقل عن 7.6٪' +
          (p.kind === 'takaful' ? ' وتضاعف الاحتمال بمعامل 1.25' : ''),
        money(stress),
      );
      warn(
        'Le repère INPC des douze mois à novembre 2026 sert au test. Il ne prévoit pas les prix des intrants sur cinq ans.',
        'مؤشر أسعار المستهلك في الأشهر الـ12 حتى نوفمبر 2026 لا يتنبأ بأسعار المدخلات لخمس سنوات.',
      );
    }
    if (base < 0)
      warn(
        'VAN de base négative. Revoir le modèle avant investissement.',
        'القيمة الحالية الأساسية سالبة. راجع النموذج قبل الاستثمار.',
      );
    else if (stress < 0)
      warn('La VAN devient négative en cas de choc.', 'تتحول القيمة الحالية إلى سالبة في اختبار الضغط.');
    if (e?.market?.input)
      lines.unshift(
        t('Repère de coût à confirmer', 'مرجع للتكلفة يحتاج تأكيدًا') + ' · ' + e.market.input[lang],
      );
    if (e?.market)
      lines.unshift(
        t('Repère local • contrôle du 30/12/2026', 'مرجع محلي • مراجعة 30/12/2026') + ' · ' + e.market[lang],
      );
    return {
      base,
      stress,
      minimum,
      costCeiling,
      benchmark,
      lines,
      flags,
      action: e?.[lang],
      refs: e ? [...e.refs, ...(e.market?.refs || []), ...e.common] : [],
    };
  }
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
  function labels(lang, kind, p) {
    const t = tr(lang),
      m = kind === 'takaful';
    const units = new Map([
      ['print', t('page', 'صفحة')],
      ['buying', t('panier', 'سلة')],
      ['lockers', t('colis', 'طرد')],
      ['kitchen', t('heure de cuisine', 'ساعة مطبخ')],
      ['parking', t('heure-place', 'ساعة موقف')],
      ['power', t('jour de centrale', 'يوم محطة')],
      ['carts', t('jour de chariot', 'يوم عربة')],
      ['roofs', 'm²'],
      ['usage', t('heure machine', 'ساعة آلة')],
      ['carbon', t('kg', 'كغ')],
      ['wool', 'm²'],
      ['shells', t('pavé', 'بلاطة')],
    ]);
    const unit = units.get(p?.idea?.code);
    const sea = p?.idea?.code === 'fishing';
    return {
      units: sea
        ? t('Pirogues assurées', 'قوارب مؤمنة')
        : unit
          ? t('Volume en année 1 • ', 'حجم السنة الأولى • ') + unit
          : m
            ? t('Exploitations adhérentes', 'عدد المستغلات المشتركة')
            : t('Clients en année 1', 'عملاء السنة الأولى'),
      price: sea
        ? t('Cotisation annuelle / pirogue', 'الاشتراك السنوي لكل قارب')
        : unit
          ? t('Tarif / ', 'التسعيرة لكل ') + unit
          : m
            ? t('Cotisation annuelle / exploitation', 'الاشتراك السنوي لكل مستغلة')
            : t('Recette annuelle / client', 'الإيراد السنوي لكل عميل'),
      cost: unit
        ? t('Coût variable / ', 'التكلفة المتغيرة لكل ') + unit
        : m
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
      ins = p.kind === 'takaful' && !p.cover,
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
        t('Valider le tarif unitaire et la fréquence d’achat.', 'التحقق من سعر الوحدة وتكرار الشراء.'),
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
          'Écart de volume à justifier entre le marché × adoption et le volume de première année',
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
      l = labels(lang, p.kind, p),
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
          'Tarif unitaire couvrant les charges d’exploitation en A1',
          'سعر الوحدة المغطي لتكاليف التشغيل في السنة الأولى',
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
        t('Lignes = volume initial. Colonnes = tarif unitaire.', 'الصفوف للحجم الأولي والأعمدة لسعر الوحدة.'),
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
    if (p.kind === 'takaful' && !p.cover)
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
    add(
      t(
        'Banque mondiale, indicateurs de développement de la Mauritanie',
        'البنك الدولي، مؤشرات التنمية في موريتانيا',
      ),
      'https://data.worldbank.org/country/mauritania',
    );
    add(
      t(
        'NIST, intervalles de confiance pour les proportions, méthode de Wilson',
        'NIST، فواصل الثقة للنسب بطريقة ويلسون',
      ),
      'https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm',
    );
    return suggestions;
  }

  function sections(p, solar, team = []) {
    p = M.withHypotheses(p);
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
      p.marketSets?.[0]?.name,
      p.marketSets?.[0]?.note,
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
      const l = labels(p.lang, p.kind, p);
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
              'Marge = recette encaissée − coût variable − distribution, par unité facturée.',
              'الهامش = المبلغ المحصل للوحدة − تكلفتها المتغيرة − التوزيع.',
            ),
        t(
          'Volume initial −' +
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
    const reviewData = review(p);
    const refs = reviewData?.refs || [];
    const existing = p.sources
      .split('\n')
      .filter(
        (line) =>
          !refs.some(([, url]) => line.includes(url)) &&
          !(refs.length && line.startsWith('Piste documentaire à vérifier, hors chiffrage')) &&
          !(
            p.evidence?.code === 'plastic' &&
            /e-waste|construction waste|10[.]3181|Aucune publication thématique/i.test(line)
          ),
      );
    add(
      t('Sources et réserves', 'المصادر والتحفظات'),
      ...refs.map(([label, href]) => label + ' · ' + href),
      existing.filter(Boolean).length
        ? t('Autres références du dossier à contrôler', 'مراجع إضافية من الملف للمراجعة') +
            '\n' +
            existing.join('\n')
        : '',
      ...reading(p).filter((line) => !refs.some(([, url]) => line.includes(url))),
      t(
        'Les effectifs proviennent uniquement des saisies de cette version du questionnaire.',
        'الأعداد مستمدة فقط من الإدخالات لهذه النسخة من الاستبيان.',
      ),
    );
    if (reviewData?.refs.length) {
      const detail = [
        t('Revue des hypothèses • 30/12/2026', 'مراجعة الفرضيات • 30/12/2026'),
        ...reviewData.lines,
        ...reviewData.flags,
        reviewData.action,
      ];
      if (!sc.length) list.at(-1).lines.push(...detail);
    }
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
      if (reviewData?.refs.length) list.find((s) => s.key === 'risk').review = reviewData;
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
    const opts = p.documents || {};
    const r = opts.research;
    if (r) parts = [...parts,{heading:r.title,lines:[...r.lines, ...r.refs]}];
    const D = root.docx,
      rtl = p.lang === 'ar',
      t = tr(p.lang);
    const para = (text, style = {}) =>
      new D.Paragraph({
        bidirectional: rtl,
        alignment: opts.align || (rtl ? D.AlignmentType.RIGHT : D.AlignmentType.LEFT),
        spacing: { after: 180, line: opts.line ? Math.round(opts.line * 240) : 340 },
        children: text.split('\n').map(
          (s, i) =>
            new D.TextRun({
              text: s,
              break: i ? 1 : 0,
              rightToLeft: rtl,
              font: 'Arial',
              size: opts.size ? Math.round(opts.size * 2) : 23,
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
      ...(opts.mentor ? [para(t('Encadrement · ', 'إشراف · ') + opts.mentor)] : []),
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
                        opts.word ?? 'MACHROUI    /    ISCAE 2027',
                        ...(opts.pages === false
                          ? []
                          : ['   ', D.PageNumber.CURRENT, ' / ', D.PageNumber.TOTAL_PAGES]),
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
      if (cover && p.documents?.mentor)
        text(t('Encadrement · ', 'إشراف · ') + p.documents.mentor, 0.76, 6.5, 11.3, 0.34, 14, mint);
      if (p.documents?.ppt) text(p.documents.ppt, 0.76, 6.92, 10.7, 0.29, 11, cover ? mint : '007665');
      num++;
      if (p.documents?.slides !== false)
        text(String(num).padStart(2, '0'), 11.88, 6.92, 0.65, 0.29, 12, cover ? mint : '007665', true);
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
    if (p.kind === 'solar') {
      for (const item of parts) {
        const raw = item.lines.join('\n');
        frame(
          item.heading,
          item.lines.slice(0, 4).map((l) => (l.length > 145 ? l.slice(0, 142) + '…' : l)),
        );
        lastSlide.addNotes(raw);
      }
      const r = p.documents?.research;
      if (r) {
        frame(r.title, r.highlights);
        lastSlide.addNotes([...r.lines,...r.refs].join('\n'));
      }
    } else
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

    if (num > 25) throw Error('slide count');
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
            labels(p.lang, p.kind, p)[critical.key] +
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
    // A decision sheet for each model input. Recalculate flows, including the specific
    // effect of a change on taxes, working capital, claims and debt service.
    const b = M.plan(p),
      a = p.params;
    const names = t(['Prudent', 'Central', 'Favorable'], ['متحفظ', 'أساسي', 'متفائل']);
    const label = labels(p.lang, p.kind, p),
      stress = M.sensitivity(p);
    const checksByKey = {
      price: t(
        'Comparer le prix payé après remise au tarif affiché. Contrôler le montant encaissé sur un échantillon de reçus, puis tester les intentions d’achat à plusieurs prix. Une hausse du tarif peut réduire le volume.',
        'قارن السعر بعد الخصم بالسعر المعلن. راجع المبالغ المحصلة من عينة إيصالات، واختبر نية الشراء عند أسعار مختلفة. قد تؤدي زيادة السعر إلى تراجع الكمية.',
      ),
      units: t(
        'Rapprocher les intentions déclarées des commandes fermes et de la capacité de production. Compter une seule fois les opérations annulées puis reprises. Examiner le délai entre première demande et vente effective.',
        'قارن الرغبة المعلنة بالطلبات المؤكدة والطاقة التشغيلية. احسب العملية الملغاة ثم المنفذة من جديد مرة واحدة، وقس المدة بين الطلب الأول والبيع الفعلي.',
      ),
      cost: t(
        'Comparer au moins deux devis sur des quantités identiques et à la même date. Isoler les frais déjà inclus dans la distribution. Mesurer les pertes du pilote et le coût de remplacement.',
        'قارن عرضين على الأقل للكميات نفسها وفي التاريخ نفسه، واعزل التكاليف المحتسبة ضمن التوزيع مسبقًا. قس فاقد التجربة وتكلفة الاستبدال.',
      ),
      fixed: t(
        'Vérifier les contrats récurrents et ramener chaque facture à une base annuelle. Exclure les montants déjà inscrits en personnel, systèmes et marketing. Repérer le premier palier de capacité exigeant un nouveau local.',
        'راجع العقود الدورية وحوّل كل فاتورة إلى أساس سنوي. استبعد المبالغ المسجلة للعمال والأنظمة والتسويق، وحدد مستوى النشاط الذي يتطلب مقرًا إضافيًا.',
      ),
      investment: t(
        'Distinguer les équipements amortissables du fonds de roulement récupérable. Documenter installation et transport. Comparer achat immédiat et déploiement par étapes, en chiffrant aussi les ventes retardées.',
        'افصل التجهيزات القابلة للاهتلاك عن احتياج رأس المال العامل المسترد، ووثّق التركيب والنقل. قارن الشراء الفوري بالتنفيذ التدريجي وقيّم المبيعات المؤجلة.',
      ),
      growth: t(
        'Suivre séparément les nouveaux clients et les renouvellements. Réconcilier les ventes mensuelles avec le nombre d’unités prévu. Tester la croissance composée après arrondi et vérifier les limites de capacité.',
        'تتبّع العملاء الجدد والتجديدات كلًّا على حدة. طابق المبيعات الشهرية مع الوحدات المتوقعة، واختبر النمو المركب بعد التقريب مقارنة بالطاقة المتاحة.',
      ),
      discount: t(
        'Distinguer le taux exigé sur le projet du taux de l’emprunt. Comparer des hypothèses cohérentes avec la devise, le risque et le traitement de l’inflation. Le taux modifie la valeur actuelle des flux sans changer les encaissements.',
        'ميّز العائد المطلوب للمشروع عن فائدة القرض. قارن فرضيات متسقة مع العملة والمخاطر والتضخم. يغيّر معدل الخصم القيمة الحالية للتدفقات ولا يغير التحصيلات.',
      ),
      frequency: t(
        'Reconstituer la fréquence des sinistres sur des périodes et des zones comparables. Vérifier la concordance de l’indice avec les pertes réelles. Un choc commun peut entraîner des demandes simultanées.',
        'احسب تواتر الأضرار لفترات ومناطق قابلة للمقارنة، وراجع تطابق المؤشر مع الخسائر الفعلية. قد تؤدي صدمة مشتركة إلى مطالبات متزامنة.',
      ),
      payout: t(
        'Comparer le montant moyen indemnisé, le plafond contractuel et la perte constatée. Documenter les exceptions. Le besoin de liquidités dépend aussi des délais de règlement et de la concentration des sinistres.',
        'قارن متوسط التعويض بالسقف التعاقدي والخسارة المرصودة، ووثّق الاستثناءات. يعتمد احتياج السيولة أيضًا على آجال التسوية وتركز الأضرار.',
      ),
    };
    const trials = stress.rows.map(({ key, low, high, impact }, i) => {
      const tests = [low, a[key], high].map((v) => M.projection({ ...p, params: { ...a, [key]: v } }));
      const row = (name, f) => [name, ...tests.map((x) => fmt(f(x)))];
      return {
        ownPage: true,
        heading: t('Sensibilité • ', 'الحساسية • ') + label[key],
        lines: [
          t('Rang par effet maximal sur la VAN', 'الترتيب حسب أقصى أثر على صافي القيمة الحالية') +
            ' · ' +
            (i + 1) +
            ' / ' +
            stress.rows.length +
            '   |   ' +
            money(impact),
          p.offer +
            ' • ' +
            t('Variation relative testée', 'التغير النسبي المختبر') +
            ' ± ' +
            fmt(b.shock) +
            ' %. ' +
            t(
              'Les autres paramètres restent constants. Les valeurs respectent les bornes du modèle et les volumes sont arrondis.',
              'تبقى بقية المعطيات ثابتة، وتراعي القيم حدود النموذج مع تقريب الكميات.',
            ),
          checksByKey[key],
          low === high
            ? t(
                'Les valeurs testées coïncident. Une variation multiplicative sur une base nulle ou un choc nul ne mesure pas le risque. Tester une valeur documentée différente.',
                'تطابقت القيم المختبرة. لا يقيس التغير النسبي الخطر عند أساس أو صدمة تساوي صفرًا. اختبر قيمة مختلفة موثقة.',
              )
            : tests.some((x) => x.npv < 0) && tests.some((x) => x.npv >= 0)
              ? t(
                  'Le signe de la VAN change. Valider ce paramètre avant de retenir la décision centrale.',
                  'تتغير إشارة صافي القيمة الحالية. تحقّق من هذا المعطى قبل اعتماد القرار الأساسي.',
                )
              : tests.every((x) => x.npv < 0)
                ? t(
                    'La VAN reste négative dans les trois essais. Ce levier seul ne suffit pas dans la plage étudiée.',
                    'يبقى صافي القيمة الحالية سالبًا في الاختبارات الثلاثة. لا يكفي هذا العامل وحده ضمن النطاق المدروس.',
                  )
                : t(
                    'La VAN reste non négative sur les trois points. Examiner également le choc combiné et le déficit maximal.',
                    'يبقى صافي القيمة الحالية غير سالب في النقاط الثلاث. افحص كذلك الصدمة المركبة وأقصى عجز.',
                  ),
        ],
        table: [
          [
            t('Essai • MRU', 'الاختبار • أوقية'),
            '− ' + fmt(b.shock) + ' %',
            t('Base', 'الأساس'),
            '+ ' + fmt(b.shock) + ' %',
          ],
          [label[key], ...[low, a[key], high].map(fmt)],
          row(t('Mise initiale', 'الاستثمار الأولي'), (x) => x.initial),
          row(t('Marge unitaire', 'هامش الوحدة'), (x) => x.margin),
          ...central.annual.map((_, j) =>
            row(t('Flux • année ', 'تدفق السنة ') + (j + 1), (x) => x.years[j]),
          ),
          row(t('Besoin maximal', 'أقصى احتياج'), (x) => x.need),
          row(t('Cumul à 60 mois', 'التراكمي بعد 60 شهرًا'), (x) => x.monthly[59].cumulative),
          row(t('Écart de VAN', 'فرق القيمة الحالية'), (x) => x.npv - central.npv),
          row('VAN', (x) => x.npv),
        ],
      };
    });
    const yearsDetail = sc.flatMap((r, k) =>
      r.annual.map((y, j) => {
        const base = central.annual[j],
          prev = r.annual[j - 1];
        const months = r.monthly.slice(j * 12, j * 12 + 12);
        const low = months.reduce((l, v) => (v.cumulative < l.cumulative ? v : l));
        const flow = y.cash - y.release;
        const ratio = y.revenue ? fmt((100 * y.ebitda) / y.revenue) + ' %' : '—';
        const phases = t(
          [
            'Démarrage. Vérifier le montant réellement déboursé, les premiers encaissements et le besoin de trésorerie avant de confirmer le rythme commercial.',
            'Montée en charge. Distinguer la progression des volumes du renchérissement des coûts. Explorer les écarts de productivité avant d’engager du personnel.',
            'Revue à mi-parcours. Recalculer la capacité de couverture des charges fixes. Réviser les hypothèses pour les deux exercices restants à partir des écarts constatés.',
            'Consolidation. Isoler les paiements de principal et les intérêts. Contrôler la trésorerie disponible après service de la dette avant de préparer le renouvellement des équipements.',
            'Clôture. Séparer le flux d’exploitation des recettes terminales. Justifier la valeur de cession et contrôler que le BFR peut être effectivement récupéré.',
          ],
          [
            'الانطلاق. تحقّق من المبلغ المدفوع فعليًا وأول التحصيلات واحتياج السيولة قبل تثبيت وتيرة المبيعات.',
            'التوسع. افصل نمو الكميات عن ارتفاع التكاليف. ادرس فروق الإنتاجية قبل الالتزام بتوظيف إضافي.',
            'المراجعة النصفية. أعد حساب القدرة على تغطية التكاليف الثابتة، وراجع فرضيات السنتين المتبقيتين انطلاقًا من الفروق المرصودة.',
            'الاستقرار. افصل سداد أصل القرض عن الفوائد. راجع الخزينة المتاحة بعد خدمة الدين قبل التحضير لتجديد المعدات.',
            'الإقفال. افصل التدفق التشغيلي عن الموارد النهائية. وثّق قيمة التنازل وتحقّق من إمكانية استرجاع احتياج رأس المال العامل.',
          ],
        );
        const compare =
          k === 1 ? prev || { ...Object.fromEntries(Object.keys(y).map((key) => [key, 0])) } : base;
        const comparator =
          k !== 1
            ? t('Central', 'الأساسي')
            : j
              ? t('Précédent', 'السابق')
              : t('Avant activité', 'قبل النشاط');
        const line = (name, key) => [name, fmt(y[key]), fmt(compare[key]), fmt(y[key] - compare[key])];
        return {
          annualReview: true,
          ownPage: true,
          heading:
            names[k] +
            t(' • exercice ', ' • السنة ') +
            (j + 1) +
            t(' — rapprochement des flux', ' — مطابقة التدفقات'),
          lines: [
            phases[j],
            t('Taux de marge brute d’exploitation', 'نسبة فائض التشغيل الإجمالي') +
              ' · ' +
              ratio +
              '   |   ' +
              t('Flux hors récupération', 'التدفق قبل الاسترداد') +
              ' · ' +
              money(flow),
            t(
              'Point bas des soldes mensuels cumulés du projet sur cet exercice',
              'أدنى رصيد شهري تراكمي للمشروع خلال السنة',
            ) +
              ' · M' +
              low.m +
              '  /  ' +
              money(low.cumulative) +
              '. ' +
              (low.cumulative < 0
                ? t('Déficit à couvrir avant financement.', 'عجز يحتاج إلى تغطية قبل التمويل.')
                : t(
                    'Le cumul demeure positif ou nul sur cette période.',
                    'الرصيد التراكمي غير سالب خلال هذه الفترة.',
                  )),
            t('Flux du projet actualisé en fin d’exercice', 'تدفق المشروع المخصوم في نهاية السنة') +
              ' · ' +
              money(y.cash) +
              ' ÷ (1 + ' +
              fmt(a.discount) +
              ' %) ^ ' +
              (j + 1) +
              ' = ' +
              money(y.discounted),
            t('Flux des associés', 'تدفق الشركاء') +
              ' · ' +
              money(y.net) +
              ' + ' +
              money(y.depreciation) +
              ' − ' +
              money(y.principal) +
              ' + ' +
              money(y.release) +
              ' = ' +
              money(y.owners),
          ],
          table: [
            [t('Poste • MRU', 'البند • أوقية'), names[k], comparator, t('Écart', 'الفرق')],
            ...Object.entries({
              count: t('Volume', 'الكمية'),
              revenue: t('Encaissements', 'التحصيلات'),
              variable: t('Coûts variables', 'التكاليف المتغيرة'),
              claims: t('Indemnisation', 'التعويضات'),
              overhead: t('Frais fixes', 'التكاليف الثابتة'),
              ebitda: 'EBE',
              depreciation: t('Amortissement', 'الاهتلاك'),
              ebit: t('Résultat opérationnel', 'نتيجة التشغيل'),
              tax: t('Impôt avant dette', 'ضريبة قبل الدين'),
              interest: t('Intérêts', 'الفوائد'),
              principal: t('Capital remboursé', 'أصل القرض المسدد'),
              net: t('Résultat net', 'النتيجة الصافية'),
              release: t('BFR + valeur résiduelle', 'الاحتياج والقيمة المتبقية'),
              cash: t('Flux projet', 'تدفق المشروع'),
              owners: t('Flux associés', 'تدفق الشركاء'),
              cumulative: t('Trésorerie cumulée', 'الخزينة التراكمية'),
            })
              .filter(([key]) => key !== 'claims' || p.kind === 'takaful')
              .map(([key, name]) => line(name, key)),
          ],
        };
      }),
    );

    const matrix = {
      heading: t('Repères de décision', 'مؤشرات القرار'),
      lines: [
        p.objective,
        t(
          'Résultats prévisionnels sur cinq ans. Les montants sont exprimés en MRU. Les déclarations recueillies ne constituent pas des ventes fermes.',
          'نتائج متوقعة لخمس سنوات بالأوقية الجديدة. لا تمثل النوايا المصرح بها مبيعات مؤكدة.',
        ),
        t('Enquête du projet', 'استبيان المشروع') +
          ' · ' +
          p.answers.length +
          ' / ' +
          p.sample +
          '  •  ' +
          t('Question ayant le moins de réponses valides', 'أقل عدد من الإجابات الصالحة لسؤال') +
          ' · ' +
          Math.min(...data.map((s) => s.n)),
      ],
      table: [
        [t('Indicateur', 'المؤشر'), ...names],
        ...Object.entries({
          initial: t('Emploi initial', 'الاحتياج الأولي'),
          margin: t('Marge unitaire', 'هامش الوحدة'),
          need: t('Besoin maximal', 'ذروة التمويل'),
          equityNeed: t('Après financement', 'بعد التمويل'),
          npv: 'VAN',
        }).map(([key, name]) => [name, ...sc.map((r) => fmt(r[key]))]),
        [
          t('Récupération • mois', 'الاسترداد • شهر'),
          ...sc.map((r) => (r.payback == null ? '> 60' : fmt(r.payback))),
        ],
      ],
    };
    const protocol = {
      heading: t('Démarche et limites de l’étude', 'منهج الدراسة وحدودها'),
      lines: [
        p.objective,
        p.method,
        t(
          'La démarche distingue trois niveaux de preuve. Les réponses décrivent le public interrogé. Le prototype vérifie une séquence opérationnelle. La projection chiffre les conséquences des paramètres retenus. Un résultat favorable à un niveau ne valide pas automatiquement les deux autres.',
          'تفصل المنهجية بين ثلاثة مستويات من الأدلة. تصف الإجابات المشاركين، ويختبر النموذج تسلسل التشغيل، وتحسب التوقعات آثار الفرضيات. لا تثبت النتيجة الإيجابية في أحدها صحة المستويين الآخرين تلقائيًا.',
        ),
        t(
          'Le scénario central sert de référence. L’analyse fait varier chaque paramètre séparément avant de combiner les chocs. Les écarts sont calculés avant arrondi.',
          'يعتمد السيناريو الأساسي للمقارنة. يغيّر التحليل كل معطى على حدة قبل جمع الصدمات. تحسب الفروق قبل التقريب.',
        ),
      ],
      table: [
        [t('Étape', 'المرحلة'), t('Question à résoudre', 'السؤال'), t('Preuve attendue', 'الدليل المطلوب')],
        [
          t('Demande', 'الطلب'),
          t('Qui a répondu et qui manque ?', 'من أجاب ومن غاب؟'),
          t('Effectifs valides par question', 'الردود الصالحة لكل سؤال'),
        ],
        [
          t('Opérations', 'التشغيل'),
          t('Le service peut-il être livré ?', 'هل يمكن تقديم الخدمة؟'),
          t('Journal du pilote et incidents', 'سجل التجربة والأعطال'),
        ],
        [
          t('Financement', 'التمويل'),
          t('Quand apparaît le point bas ?', 'متى يبلغ العجز ذروته؟'),
          t('Échéancier de trésorerie', 'جدول الخزينة'),
        ],
        [
          t('Risque', 'المخاطر'),
          t('Quel paramètre pèse le plus ?', 'ما العامل الأكثر تأثيرًا؟'),
          label[critical.key],
        ],
      ],
    };
    const actionPlan = {
      heading: t('Conditions de mise en œuvre', 'شروط التنفيذ'),
      lines: [
        p.risk,
        t('Sous le choc combiné, la VAN atteint ', 'في الصدمة المركبة يبلغ صافي القيمة الحالية ') +
          money(stress.adverse) +
          '. ' +
          (stress.adverse < 0
            ? t(
                'Préparer un scénario de repli avant de signer des engagements fixes.',
                'أعد خطة بديلة قبل إبرام التزامات ثابتة.',
              )
            : t(
                'Vérifier la capacité de financement même si la VAN reste positive ou nulle.',
                'تحقق من قدرة التمويل حتى مع قيمة حالية غير سالبة.',
              )),
      ],
      table: [
        [t('Priorité', 'الأولوية'), t('Action avant décision', 'العمل قبل القرار')],
        [
          t('Terrain', 'الميدان'),
          p.answers.length < p.sample
            ? t(
                'Poursuivre la collecte. Réponses manquantes pour la cible',
                'واصل الجمع. المتبقي لبلوغ الهدف',
              ) +
              ' · ' +
              (p.sample - p.answers.length)
            : t(
                'Comparer la composition des répondants à la cible.',
                'قارن تركيبة المشاركين بالفئة المستهدفة.',
              ),
        ],
        [t('Paramètre déterminant', 'العامل الحاسم'), checksByKey[critical.key]],
        [t('Pilote', 'التجربة'), sim.steps[0]],
        [
          t('Trésorerie', 'الخزينة'),
          t(
            'Justifier les ressources couvrant le pic de besoin du scénario prudent',
            'وثّق موارد تغطية ذروة الاحتياج في السيناريو المتحفظ',
          ) +
            ' · ' +
            money(sc[0].need),
        ],
      ],
    };
    const chapters = [];
    function chapter(heading, ...items) {
      chapters.push({ heading, items: items.map((x) => (typeof x === 'string' ? byKey[x] : x)) });
    }
    chapter(t('Résumé exécutif', 'الملخص التنفيذي'), 'summary', matrix);
    chapter(t('Introduction générale', 'المقدمة العامة'), 'problem', protocol);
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
      ...(byKey.risk.review
        ? [
            section(t('Contrôle financier • Mauritanie • 30/12/2026', 'فحص مالي • موريتانيا • 30/12/2026'), [
              ...byKey.risk.review.lines,
              ...byKey.risk.review.flags,
              byKey.risk.review.action,
            ]),
          ]
        : []),
      impact,
    );
    chapter(t('Conclusion générale', 'الخاتمة العامة'), 'conclusion', actionPlan);
    const research = p.documents?.research;
    const reviewed = research && section(research.title, [...research.lines, ...research.refs]);
    chapter(t('Bibliographie', 'المراجع'), 'sources', ...(reviewed ? [reviewed] : []));
    const appendix = (heading, lines, table) => ({ heading, lines, table, ownPage: true });
    const sampling = appendix(
      t('Protocole de terrain et suivi de l’échantillon', 'منهجية الميدان ومتابعة العينة'),
      [
        p.method,
        t('Réponses en ligne', 'الإجابات الإلكترونية') +
          ' · ' +
          (p.onlineCount || 0) +
          '   |   ' +
          t('Saisie manuelle', 'الإدخال اليدوي') +
          ' · ' +
          (p.answers.length - (p.onlineCount || 0)),
        t('Population étudiée', 'الفئة المدروسة') + ' · ' + p.audience,
        t('Progression', 'نسبة الإنجاز') +
          ' · ' +
          fmt((100 * p.answers.length) / p.sample) +
          ' % · ' +
          t('Réponses encore nécessaires', 'الإجابات المتبقية') +
          ' · ' +
          Math.max(0, p.sample - p.answers.length),
        t(
          'Comparer les canaux de recrutement et les zones couvertes à la population visée. Un lien partagé favorise les personnes connectées. Documenter les refus et les doublons possibles avant toute extrapolation.',
          'قارن قنوات الاستقطاب والمناطق المشمولة بالفئة المستهدفة. قد يفضل الرابط الإلكتروني المتصلين بالإنترنت. وثّق حالات الرفض واحتمال التكرار قبل تعميم النتائج.',
        ),
        t(
          'Une réponse absente est exclue du dénominateur de la question. Pour chaque proportion, l’intervalle de Wilson à 95 % décrit la précision statistique sans corriger le biais de recrutement.',
          'تُستبعد الإجابات الناقصة من مقام كل سؤال. يوضح فاصل ويلسون عند 95٪ الدقة الإحصائية دون تصحيح تحيز الاستقطاب.',
        ),
      ],
      [
        [
          t('Question', 'السؤال'),
          t('Valides', 'الصالح'),
          t('Manquantes', 'الناقص'),
          t('Couverture', 'التغطية'),
        ],
        ...data.map((s, i) => [
          'Q' + (i + 1),
          String(s.n),
          String(p.answers.length - s.n),
          p.answers.length ? fmt((100 * s.n) / p.answers.length) + ' %' : '—',
        ]),
      ],
    );
    const evidence = appendix(
      t('Registre des sources et des vérifications', 'سجل المصادر والتحقق'),
      [
        t(
          'Valider chaque hypothèse avant de la présenter comme observation. Conserver le document, sa date, son auteur et son unité.',
          'تحقق من كل فرضية قبل اعتبارها ملاحظة ميدانية، واحتفظ بالمستند وتاريخه ومؤلفه ووحدة القياس.',
        ),
        p.research?.rationale || p.objective,
        ...costWarnings(p),
      ],
      [
        [
          t('Indicateur', 'المؤشر'),
          t('Valeur', 'القيمة'),
          t('Justificatif à réunir', 'وثيقة التحقق المطلوبة'),
        ],
        ...Object.entries(p.params).map(([k, v]) => [
          labels(p.lang, p.kind, p)[k] || k,
          fmt(v),
          ['units', 'growth'].includes(k)
            ? t('Registre et enquête', 'السجل والاستبيان')
            : ['frequency', 'payout'].includes(k)
              ? t('Historique des sinistres', 'سجل الأضرار')
              : k === 'discount'
                ? t('Offre de financement', 'عرض التمويل')
                : t('Devis et test pilote', 'عروض الأسعار والتجربة الميدانية'),
        ]),
      ],
    );
    const quality = appendix(
      t('Qualité des réponses et effet des données manquantes', 'جودة الإجابات وأثر البيانات الناقصة'),
      [
        t(
          'Les résultats principaux utilisent les réponses valides. Le tableau teste deux bornes parmi les participants enregistrés. Pour chaque question binaire, on suppose tour à tour que toutes les réponses manquantes valent « non », puis « oui ». Les réponses reçues restent inchangées.',
          'تعتمد النتائج الرئيسية على الإجابات الصالحة. يختبر الجدول حدّين بين المشاركين المسجلين، باعتبار كل إجابة مفقودة عن السؤال الثنائي «لا» ثم «نعم»، دون تغيير الإجابات الأصلية.',
        ),
        t(
          'Une cible comprise entre les bornes peut changer de statut selon les absences. Cet exercice ne corrige pas la sélection des personnes qui ont accepté de participer. Pour les autres questions, seul le taux de couverture est présenté.',
          'قد يتغير الحكم على العتبة الواقعة بين الحدين بحسب الردود المفقودة. لا يصحح هذا الاختبار تحيز اختيار المشاركين. وتقتصر الأسئلة الأخرى على قياس التغطية.',
        ),
        p.answers.length
          ? t('Répondants ayant renseigné tous les champs', 'مشاركون أجابوا عن كل الأسئلة') +
            ' · ' +
            p.answers.filter((r) => r.every((v) => v !== null)).length +
            ' / ' +
            p.answers.length
          : t(
              'Aucun répondant enregistré. Les bornes ne sont pas calculables avant la première participation.',
              'لا توجد مشاركات مسجلة. لا يمكن حساب الحدّين قبل أول مشاركة.',
            ),
        t(
          'Pour chaque écart, examiner la clarté de la consigne, l’unité demandée et le canal de collecte avant de réviser le questionnaire dans une nouvelle version.',
          'افحص وضوح التعليمات والوحدة المطلوبة وقناة الجمع قبل تعديل الاستبيان في نسخة جديدة.',
        ),
      ],
      [
        [
          t('Question', 'السؤال'),
          t('Couverture', 'التغطية'),
          t('Minimum', 'الأدنى'),
          t('Maximum', 'الأقصى'),
          t('Seuil', 'العتبة'),
        ],
        ...data.map((r, i) => {
          const n = p.answers.length,
            rate = (v) => (n ? fmt((v * 100) / n) + ' %' : '—'),
            binary = p.questions[i].type === 'binary';
          return [
            'Q' + (i + 1),
            rate(r.n),
            binary ? rate(r.yes || 0) : '—',
            binary ? rate((r.yes || 0) + n - r.n) : '—',
            binary ? p.questions[i].threshold + ' %' : '—',
          ];
        }),
      ],
    );
    const debt = appendix(
      t('Financement et capacité de remboursement', 'التمويل والقدرة على السداد'),
      [
        t('Ressources initiales', 'الموارد الأولية') +
          ' · ' +
          t('Fonds propres', 'أموال خاصة') +
          ' ' +
          money(central.initial - central.loan) +
          ' + ' +
          t('Emprunt', 'قرض') +
          ' ' +
          money(central.loan) +
          ' = ' +
          money(central.initial),
        central.loan
          ? t(
              'Le capital est remboursé par fractions égales. Les intérêts portent sur le capital restant au début de chaque période. Le calcul suppose des versements conformes au calendrier.',
              'يسدد الأصل بأقساط متساوية. تحتسب الفوائد على الرصيد المتبقي في بداية كل فترة بافتراض الالتزام بآجال السداد.',
            )
          : t(
              'Le scénario central ne prévoit aucun emprunt. Le ratio de couverture est sans objet. Le besoin maximal reste à comparer aux apports mobilisables et au calendrier de décaissement.',
              'لا يفترض السيناريو الأساسي قرضًا، لذلك لا تنطبق نسبة التغطية. تجب مقارنة أقصى احتياج بالمساهمات المتاحة وجدول المدفوعات.',
            ),
        t(
          'Couverture indicative du service de la dette. Le flux disponible avant dette, hors récupération finale, est divisé par le principal et les intérêts exigibles. Une valeur inférieure à 1 indique un manque sur la période.',
          'تحسب التغطية الاسترشادية بقسمة التدفق قبل التمويل دون الاسترداد النهائي على أصل القرض المستحق وفوائده. تشير القيمة الأقل من واحد إلى عجز خلال الفترة.',
        ),
        t('Besoin maximal après financement', 'أقصى احتياج بعد التمويل') + ' · ' + money(central.equityNeed),
      ],
      [
        [t('MRU / année', 'أوقية / سنة'), '1', '2', '3', '4', '5'],
        ...[
          [t('Capital initial', 'رصيد البداية'), (y, i) => Math.max(0, central.loan * (1 - i / b.term))],
          [t('Intérêts', 'الفوائد'), (y) => y.interest],
          [t('Principal', 'الأصل المسدد'), (y) => y.principal],
          [t('Service total', 'خدمة الدين'), (y) => y.principal + y.interest],
          [t('Capital final', 'رصيد النهاية'), (y, i) => Math.max(0, central.loan * (1 - (i + 1) / b.term))],
          [t('Flux hors reprise', 'التدفق دون استرداد'), (y) => y.cash - y.release],
          [
            t('Couverture', 'التغطية'),
            (y) => (y.principal + y.interest ? (y.cash - y.release) / (y.principal + y.interest) : null),
          ],
          [t('Flux des associés', 'تدفق الشركاء'), (y) => y.owners],
        ].map(([name, f]) => [name, ...central.annual.map((y, i) => (f(y, i) == null ? '—' : fmt(f(y, i))))]),
      ],
    );
    const schedules = sc.map((r, i) =>
      appendix(
        t('Trajectoire financière • ', 'المسار المالي • ') +
          t(['Prudent', 'Central', 'Favorable'], ['متحفظ', 'أساسي', 'متفائل'])[i],
        [
          t('Volume initial', 'الحجم الأولي') +
            ' · ' +
            fmt(r.units) +
            '   |   ' +
            t('Marge unitaire', 'هامش الوحدة') +
            ' · ' +
            money(r.margin),
          t(
            'Les flux annuels intègrent la récupération du BFR et la valeur résiduelle en dernière année. Les flux actualisés excluent le service de la dette.',
            'تتضمن التدفقات في السنة الأخيرة استرجاع احتياج رأس المال العامل والقيمة المتبقية. وتستبعد التدفقات المخصومة خدمة الدين.',
          ),
          t('Calcul de la VAN', 'حساب القيمة الحالية الصافية') +
            ' · ' +
            money(r.annual.reduce((a, y) => a + y.discounted, 0)) +
            ' − ' +
            money(r.initial) +
            ' = ' +
            money(r.npv),
          t('Besoin maximal du projet', 'الاحتياج الأقصى للمشروع') +
            ' · ' +
            money(r.need) +
            '   |   ' +
            t('Après financement', 'بعد التمويل') +
            ' · ' +
            money(r.equityNeed),
        ],
        [
          [t('MRU / année', 'أوقية / سنة'), '1', '2', '3', '4', '5'],
          ...Object.entries({
            count: t('Volume', 'العدد'),
            revenue: t('Recettes', 'الإيرادات'),
            variable: t('Coûts variables', 'التكاليف المتغيرة'),
            overhead: t('Charges fixes', 'التكاليف الثابتة'),
            ...(p.kind === 'takaful' ? { claims: t('Indemnités', 'التعويضات') } : {}),
            ebitda: 'EBE',
            tax: t('Impôt hors dette', 'الضريبة قبل الدين'),
            release: t('BFR et résiduel', 'الاسترداد والمتبقي'),
            cash: t('Flux du projet', 'تدفق المشروع'),
            discounted: t('Flux actualisé', 'التدفق المخصوم'),
            interest: t('Intérêts', 'الفائدة'),
            principal: t('Capital remboursé', 'أصل القرض المسدد'),
            owners: t('Flux des associés', 'تدفق الشركاء'),
          }).map(([k, l]) => [l, ...r.annual.map((y) => fmt(y[k]))]),
        ],
      ),
    );
    chapter(
      t('Annexes', 'الملاحق'),
      'questionnaire',
      sampling,
      quality,
      evidence,
      debt,
      ...schedules,
      ...yearsDetail,
      ...trials,
      'monthly',
    );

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
    const notes = (x) =>
      [x.heading, ...(x.lines || []), ...(x.table || []).map((row) => row.join(' | '))].join('\n');
    const briefLine = (v) => {
      const line = String(v).replace(/\s+/g, ' ').trim();
      return line.length > 155 ? line.slice(0, 152).replace(/\s+\S*$/, '') + '…' : line;
    };
    function card(step, source, lines = source.lines, extra = []) {
      slides.push({
        step,
        heading: source.heading,
        lines: lines.filter(Boolean).slice(0, 4).map(briefLine),
        notes: [source, ...extra].map(notes).join('\n'),
      });
    }
    const chart = (step, chart) => slides.push({ step, chart });
    const defend = defense(p, parts);
    card(1, byKey.problem, [p.problem, p.objective, p.audience], [byKey.summary]);
    card(2, byKey.method, [p.method, profile.lines[1], p.audience], [profile, sampling]);
    card(2, byKey.survey, byKey.survey.lines, [byKey.questionnaire]);
    if (surveyChart) chart(2, surveyChart);
    card(3, market, market.lines, [byKey.market]);
    card(
      3,
      byKey.canvas,
      [0, 1, 2, 7].map((i) => byKey.canvas.lines[i]),
    );
    if (!short) {
      card(3, byKey.pest, byKey.pest.lines.slice(1, 5));
      card(3, byKey.swot);
      card(4, byKey.technical, [p.technical, p.offer]);
    }
    card(4, demo, [...sim.steps, sim.outcome], [byKey.pilot, byKey.steps]);
    if (!short) card(4, byKey.org);
    card(5, defend[7], defend[7].lines, [byKey.params, byKey.assumptions, byKey.formula, evidence]);
    if (!short) card(5, byKey.funding, byKey.funding.lines, [byKey.income]);
    chart(5, figures[1]);
    chart(6, figures[0]);
    if (!short) chart(6, figures[2]);
    slides.push({
      step: 6,
      heading: byKey.profitability.heading,
      lines: [],
      table: byKey.profitability.table.slice(0, 7),
      notes: notes(byKey.profitability) + '\n' + notes(byKey.cases),
    });
    if (!short)
      slides.push({
        step: 6,
        heading: byKey.sensitivity.heading,
        lines: [],
        table: byKey.sensitivity.table.slice(0, 5),
        notes: notes(byKey.sensitivity) + '\n' + notes(byKey.shock),
      });
    card(6, byKey.risk, [p.risk, verdict.lines[2], verdict.lines[3]], [verdict]);
    if (!short) card(7, impact);
    card(7, byKey.conclusion, byKey.conclusion.lines, [byKey.readiness]);
    const refs = byKey.sources.lines.flatMap((x) => x.split('\n')).filter(Boolean);
    const separate = reviewed && slides.length < 21;
    if (separate) card(7, reviewed, research.highlights);
    card(7, byKey.sources, [
      ...(reviewed && !separate ? research.highlights.slice(0,2) : []),
      ...refs.filter((x) => x.includes('https://')),
      ...refs.filter((x) => !x.includes('https://')),
    ]);
    if (reviewed && !separate) slides[slides.length-1].notes += '\n' + notes(reviewed);
    if (slides.length > 22) throw Error('Presentation plan exceeds 25 slides');
    return { p, chapters, figures, surveyChart, slides, team: parts[0].team || [] };
  }
  async function academic(p, parts, type) {
    const d = dossier(p, parts, type === 'defense');
    await root.prepareDocuments?.();
    if (!root.PAYG_ASSETS && !root.MachrouiInstitution)
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'assets.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });

    const ctx = {
      dossier: d,
      documents: p.documents,
      team: d.team,
      date: new Date().toLocaleDateString('fr-FR'),
      logoSvg: M.emblem(M.identity(p), true),
    };
    if (type === 'word') return new Blob(await root.PaygReport.build(ctx), { type: root.PaygReport.MIME });
    const result = await root.PaygPptx.build(ctx);
    return new Blob([result.bytes], {
      type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    });
  }
  root.ResearchOutput = {
    reading,
    review,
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
