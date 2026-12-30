const solar = require('../server/solar-questions.json');
function template(p) {
  const M = ResearchModel,
    brand = M.identity(p),
    fr = M.labelsFor(p, 'fr'),
    ar = M.labelsFor(p, 'ar');
  const [slug, problem, issue, unit, measure, control, criterion] = mrTopic(p);
  const pair = (fr, ar) => ({ fr, ar });
  const question = (fr, ar, choices, type = 'single', required = true) => ({
    ...pair(fr, ar),
    type,
    required,
    options: choices?.split('|').map((s) => pair(...s.split('/'))) || [],
  });
  const yes = 'Oui/نعم|Non/لا|Je ne sais pas/لا أدري';
  const often = 'Jamais/أبدًا|Une fois/مرة|Deux à cinq fois/مرتان إلى خمس|Plus de cinq fois/أكثر من خمس مرات';
  const importance = 'Essentiel/ضروري|Utile/مفيد|Peu important/أهميته محدودة|Sans intérêt/غير مهم';
  const questions =
    p.kind === 'solar'
      ? structuredClone(solar)
      : [
          { ...solar[0], required: false },
          solar[5],
          question(
            'Vous répondez principalement pour…',
            'تجيب بصورة أساسية بصفتك ممثلًا عن…',
            'Votre ménage/أسرتك|Votre activité indépendante/نشاطك المستقل|Une entreprise/شركة|Une organisation/منظمة|Autre/غير ذلك',
          ),
          question(
            'Qui décide de cette dépense ?',
            'من يقرر هذا الإنفاق؟',
            'Moi/أنا|Décision partagée/قرار مشترك|Un responsable/المسؤول|Non concerné/لا ينطبق',
          ),
          question(
            problem + ' Avez-vous rencontré cette difficulté au cours des 12 derniers mois ?',
            issue + ' هل واجهت هذه المشكلة خلال آخر 12 شهرًا؟',
            yes,
          ),
          question(
            'Combien de fois cette difficulté vous a-t-elle affecté ces 12 derniers mois ?',
            'كم مرة أثرت فيك هذه المشكلة خلال آخر 12 شهرًا؟',
            often,
          ),
          question(
            'Quelles conséquences avez-vous constatées ?',
            'ما الآثار التي لاحظتها؟',
            'Temps perdu/ضياع الوقت|Dépenses supplémentaires/نفقات إضافية|Perte de revenu/تراجع الدخل|Interruption d’activité/توقف النشاط|Aucune/لا شيء',
            'multiple',
          ),
          question(
            'Comment répondez-vous actuellement à ce besoin ?',
            'كيف تلبّي هذه الحاجة حاليًا؟',
            'Par mes propres moyens/بوسائلي الخاصة|Prestataire/مقدم خدمة|Entraide/تعاون مع آخرين|Je reporte la décision/أؤجل القرار|Pas de besoin/لا حاجة لدي',
          ),
          question(
            'Quel est le coût actuel de votre solution pour ' + unit + ' (MRU) ?',
            'كم يكلفك الحل الحالي مقابل ' + measure + ' بالأوقية الجديدة؟',
            null,
            'number',
            false,
          ),
          question(
            'Connaissiez-vous déjà une offre comparable à « ' + fr.name + ' » ?',
            'هل سبق أن تعرفت على عرض مشابه لمشروع «' + ar.name + '»؟',
            yes,
          ),
          question(
            'Envisageriez-vous cette offre : ' + fr.offer.slice(0, 420) + ' ?',
            'هل تفكر في تجربة العرض التالي؟ ' + ar.offer.slice(0, 420),
            yes,
          ),
          question(
            'Quelle importance accordez-vous au point suivant ? ' + control,
            'ما مدى أهمية هذا الجانب بالنسبة إليك؟ ' + criterion,
            importance,
          ),
          question(
            'Quel montant maximal accepteriez-vous pour ' + unit + ' (MRU) ?',
            'ما أقصى مبلغ تقبله مقابل ' + measure + ' بالأوقية الجديدة؟',
            null,
            'number',
            false,
          ),
          question(
            'Combien d’unités (« ' + unit + ' ») prévoiriez-vous au cours des 12 prochains mois ?',
            'كم وحدة من «' + measure + '» تتوقع أن تحتاج إليها خلال 12 شهرًا؟',
            null,
            'number',
            false,
          ),
          question(
            'Quand envisageriez-vous une première utilisation ?',
            'متى قد تستخدم العرض لأول مرة؟',
            'Ce mois-ci/هذا الشهر|Dans 1 à 3 mois/خلال شهر إلى ثلاثة|Plus tard/لاحقًا|Jamais/لن أستخدمه',
          ),
          question(
            'Comment préféreriez-vous payer ?',
            'كيف تفضل الدفع؟',
            'Espèces/نقدًا|Portefeuille mobile/محفظة إلكترونية|Virement/تحويل مصرفي|Autre/غير ذلك',
          ),
          question(
            'Qu’est-ce qui pourrait vous empêcher de choisir cette offre ?',
            'ما الذي قد يمنعك من اختيار هذا العرض؟',
            'Prix/السعر|Distance/المسافة|Qualité/الجودة|Manque de confiance/ضعف الثقة|Délais/الانتظار|Aucun frein/لا عائق',
            'multiple',
          ),
          question(
            'Quelle garantie compte le plus pour vous ?',
            'ما الضمان الأهم لك؟',
            'Conditions écrites/شروط مكتوبة|Test indépendant/اختبار مستقل|Service après-vente/خدمة ما بعد البيع|Prix fixe/سعر ثابت|Autre/غير ذلك',
          ),
          question(
            'Par quel canal souhaitez-vous obtenir des renseignements ?',
            'عبر أي قناة تود الحصول على معلومات؟',
            'WhatsApp/واتساب|Appel/اتصال هاتفي|Point de service/نقطة خدمة|Site web/موقع إلكتروني|Aucun/لا شيء',
          ),
          question(
            'Accepteriez-vous de participer à un essai de « ' + fr.name + ' » ?',
            'هل تقبل المشاركة في تجربة «' + ar.name + '»؟',
            yes,
          ),
          question(
            'Quelle modification rendrait cette offre plus adaptée à vos besoins ?',
            'ما التغيير الذي يجعل العرض أنسب لاحتياجاتك؟',
            null,
            'text',
            false,
          ),
        ];
  return {
    slug,
    spec: {
      name: pair(fr.name.slice(0,240), ar.name.slice(0,240)),
      title: pair(fr.title.slice(0, 500), ar.title.slice(0, 500)),
      intro: pair(fr.offer.slice(0, 900), ar.offer.slice(0, 900)),
      logo: brand.sector,
      h: brand.h,
      questions,
    },
  };
}
module.exports = template;
