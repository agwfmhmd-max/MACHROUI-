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
          'Flux avant impôt = effectif arrondi × marge unitaire − charges fixes. VAN = somme des flux actualisés des années 1 à 5 − investissement initial. Hors financement, fiscalité et valeur résiduelle.',
          'التدفق قبل الضريبة = العدد المقرّب × هامش الوحدة − المصاريف الثابتة. صافي القيمة الحالية = التدفقات المخصومة لخمس سنوات − الاستثمار الأولي. التمويل والضرائب والقيمة المتبقية مستبعدة.',
        ),
        m
          ? t(
              'Marge du fonds = cotisation − gestion − probabilité × indemnité. Un déclenchement maximum par an. Ce solde simplifié ne mesure ni la solvabilité ni le profit de l’opérateur.',
              'هامش الصندوق = الاشتراك − الإدارة − الاحتمال × التعويض. تعويض واحد كحد أقصى سنويًا. الرصيد المبسط لا يقيس الملاءة أو ربح المشغّل.',
            )
          : t(
              'Marge = recette annuelle par client − coût variable par client.',
              'الهامش = الإيراد السنوي للعميل − تكلفته المتغيرة.',
            ),
        t(
          'Effectif initial −20 % / base / +20 %. Seuil d’exploitation = charges fixes / marge positive, arrondi au supérieur.',
          'العدد الأولي −20٪ / أساسي / +20٪. عتبة التشغيل = المصاريف الثابتة ÷ الهامش الموجب بالتقريب للأعلى.',
        ) +
          (m
            ? t(' Probabilité × 1,25 / 1 / 0,75, plafonnée à 100 %.', ' الاحتمال × 1.25 / 1 / 0.75 بحد أقصى 100٪.')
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
      t(
        'Les effectifs proviennent uniquement des saisies de cette version du questionnaire.',
        'الأعداد مستمدة فقط من الإدخالات لهذه النسخة من الاستبيان.',
      ),
    );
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
        children: text
          .split('\n')
          .map(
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
    parts.forEach(({ heading: h, lines }, i) =>
      children.push(
        heading(i + 1 + '    ' + h, 2),
        ...lines.map((s) => para(s, { props: { keepLines: s.length < 450 } })),
      ),
    );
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
    let num = 0;
    function frame(h, lines, cover = false) {
      const s = pres.addSlide(),
        dark = '0C2734',
        mint = '57E0C0';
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
      text(h, 0.75, cover ? 1.45 : 0.91, 11.8, cover ? 3.6 : 0.8, cover ? 36 : 28, cover ? 'FFFFFF' : dark, true);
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
    frame(p.title, [], true);
    parts.forEach(({ heading, lines }) =>
      chunks(lines).forEach((group, i) => frame(heading + (i ? ' · ' + (i + 1) : ''), group)),
    );
    return pres.write({ outputType: 'blob' });
  }
  root.ResearchOutput = { sections, labels, word, slides, download, fmt, result, chunks };
})(globalThis);
