'use strict';
// Editorial checks of scope and units. No investor quotes or inferred local prices.
const { profile } = require('./ideas');
const M = require('../atelier/model');
const urls = {
  market:
    'https://ami.mr/category/Divers/article/198933-Signature-d%E2%80%99un-accord-de-r%C3%A9vision-p%C3%A9riodique-du-plafonnement-des-prix-des-produi',
  solar:
    'https://old.greenmaxcap.com/download/ROGEP%20Reports/Mauritania/ECREEE%20ROGEP_Mauritania_Final%20Report_FR.pdf#page=115',
  grid: 'https://data.worldbank.org/country/mauritania',
  kits: 'https://www.undp.org/sites/g/files/zskgke326/files/2026-06/mr-10-projets-phares-pnud-mauritanie-2025-2026.pdf#page=1',
  wage: 'https://www.fonctionpublique.gov.mr/index.php/fr/node/1456',
  rates:
    'https://bo.bcm.mr/sites/default/files/2025-09/Note%20de%20conjoncture%20deuxieme%20trimestre%202025.pdf#page=20',
  tax: 'https://impots.gov.mr/DGI/professionnels/regimes_imposition.html',
  inflation:
    'https://ami.mr/category/Economy/article/209189-National-Agency-for-Statistics%3A-Food-Product-Prices-Down-0.1-in-November',
  energy: 'https://www.somelec.mr/?q=node%2F1414',
  fuel: 'https://energies.gov.mr/fr/node/2683',
  herds: 'https://elevage.gov.mr/wp-content/uploads/2025/12/Livret-RGE-FR.pdf#page=5',
  dry: 'https://cb.apps.fao.org/country/MRT/pdf/MRT.pdf#page=1',
  fish: 'https://www.fiti-mauritanie.mr/2024-3/',
  digital: 'https://bo.bcm.mr/sites/default/files/2026-07/Rapport%20annuel%202025-BCM.pdf#page=45',
  pay: 'https://www.bankily.mr/tarif/',
  food: 'https://www.amssa.mr/?p=1505',
  post: 'https://www.are.mr/pdfs/RapportARE2025Fr.pdf#page=42',
  park: 'https://region-nouakchott.mr/fr/wp-content/uploads/2025/05/doc_final_PMUD.pdf#page=7',
  edu: 'https://admin.ansade.mr/wp-content/uploads/2026/09/Annuaire-des-Statistiques-Sociodemographiques-2025.pdf#page=71',
  shells: 'https://unfccc.int/sites/default/files/resource/RapportNC5_MEDD_2026.pdf#page=145',
  waste:
    'https://documents1.worldbank.org/curated/en/099032207112339267/pdf/IDU096a96e370a9d204ef9087b9094747cded226.pdf#page=11',
  pme: 'https://microdata.worldbank.org/catalog/8260/variable/F1/V252?name=m1a',
  dates: 'https://ami.mr/fr/archives/299747',
  roof: 'https://www.energy.gov/sites/default/files/2021-08/ES-CoolRoofs_080921.pdf?wmode=opaque#page=2',
  sea: 'https://www.ccrif.org/projects/coast/coast-faqs?language_content_entity=en',
  kitchen:
    'https://www.ams.usda.gov/services/local-regional/research-publications/shared-kitchens-and-food-startups',
  home: 'https://admin.ansade.mr/wp-content/uploads/2026/11/Monographie-de-la-ville-de-Nouakchott.pdf#page=7',
};
const doi = (ref) => 'https://doi.org/' + ref;
const studies = {
  solar: [
    [
      'Banque mondiale, Mauritanie, 2024. Accès à l’électricité de 52,2 % au niveau national. La population non raccordée ne mesure pas les ménages solvables.',
      urls.grid,
    ],
    [
      'CEDEAO, ROGEP, tableau 37. Prix historiques des composants en USD, sans équivalence directe avec un kit livré.',
      urls.solar,
    ],
    'Rapprocher la puissance, les Wh utiles et la garantie de trois devis rendus en MRU. Vérifier les défauts par cohorte, les reprises, la prime et le coût du crédit. Contrôler le besoin de trésorerie avant les encaissements.',
    'قارن قدرة النظام والبطارية والضمان بثلاثة عروض محلية، وراجع التعثر وتكلفة الائتمان وسيولة الأشهر الأولى.',
  ],
  takaful: [
    [
      'Ministère de l’Élevage, RGE 2024. Le cheptel ovin compte 13 915 459 têtes. Le nombre de contrats dépend des exploitations et de la mobilité.',
      urls.herds,
    ],
    [
      'Food Policy, nord du Kenya. Risque de base et sélection des adhérents, comparaison méthodologique.',
      doi('10.1016/j.foodpol.2018.01.002'),
    ],
    'Comparer pertes et indices de pâturage par zone, mesurer les faux déclenchements et chiffrer la réassurance. Isoler la rémunération du gestionnaire du solde des adhérents.',
    'طابق خسائر المربين مع المؤشر حسب المنطقة وافصل أجر المسير عن صندوق المشتركين واختبر إعادة التأمين.',
  ],
  mobile: [
    [
      'BCM, rapport 2025, § 4.6.2.2. Les paiements marchands pèsent 17,2 % dans la répartition des opérations des EPME. Périmètre distinct des portefeuilles bancaires.',
      urls.digital,
    ],
    [
      'Bankily, grille HT. Paiement commerçants affiché gratuit, fiscalité indiquée séparément. Aucune rémunération du prestataire ne peut en être déduite.',
      urls.pay,
    ],
    'Identifier le payeur et la prestation supplémentaire. Distinguer abonnement et commission contractuelle. Vérifier terminaux, échecs et coûts de rapprochement sur journaux anonymisés.',
    'حدّد من يدفع مقابل الخدمة الإضافية. افصل الاشتراك عن عمولة التحصيل، وطابق عدد العمليات والرسوم بعقد وكشوف فعلية.',
  ],
  plastic: [
    [
      'Banque mondiale, tableau 2, estimation nationale 2018. Déchets plastiques de 53,36 kt. Le tonnage exploitable à Nouakchott reste à peser.',
      urls.waste,
    ],
    [
      'ANSADE, RGPH-5, Nouakchott 2023. Périmètre urbain du pilote, sans indication du prix de reprise.',
      urls.home,
    ],
    'Fixer une unité facturée unique. Peser les entrées et les refus par résine. Documenter le prix de reprise au kg, la tournée et le tri. Écarter un double comptage du transport et de la distribution.',
    'حدّد وحدة البيع وازن المخلفات حسب نوع البلاستيك. وثّق سعر استلام الكيلو وتكلفة الفرز وتحقق من عدم احتساب النقل مرتين.',
  ],
  print: [
    [
      'ANSADE, annuaire 2025, tableau 2.15. 36 357 étudiants en 2023–2024 à l’échelle nationale. Mesurer séparément le passage sur chaque campus.',
      urls.edu,
    ],
    [
      'Impression universitaire en libre-service, principes de conception.',
      doi('10.4028/www.scientific.net/AMR.889-890.1262'),
    ],
    'Relever les pages payées par borne et jour de cours. Diviser le coût de la rame et du toner par les pages utiles, puis inclure impressions ratées, maintenance et commission.',
    'احسب الصفحات المدفوعة لكل محطة ويوم دراسي وتكلفة الورق والحبر بعد التالف والصيانة وعمولة الدفع.',
  ],
  buying: [
    [
      'AMI, accord du 15 mai 2026. Repères historiques au détail en MRU après conversion au dixième, riz local de qualité 29/kg, sucre 26/kg, huile 65,5/litre. Actualiser les plafonds.',
      urls.market,
    ],
    [
      'Ministère de l’Énergie, mars 2026. Gasoil à 563,5 anciennes UM/litre lors de la révision. Actualiser la facture avant de chiffrer la tournée.',
      urls.fuel,
    ],
    'Panier témoin de 10 kg de riz, 5 kg de sucre et 3 litres d’huile, soit 616,50 MRU au repère de mai. À composition égale, vérifier l’économie réelle après transport et pertes. Financer le stock et les avances.',
    'سلة مقارنة من 10 كغ أرز و5 كغ سكر و3 لترات زيت تساوي 616.5 أوقية وفق مرجع مايو. حدّث الأسعار وأضف النقل والتالف وتمويل المخزون.',
  ],
  lockers: [
    [
      'ARE, rapport 2025, tableau 4. 667 717 envois nationaux de courrier, toutes catégories confondues. Les colis éligibles sont un sous-ensemble à documenter.',
      urls.post,
    ],
    ['Logistique du dernier kilomètre et efficacité des consignes.', doi('10.1016/j.sftr.2024.100189')],
    'Dimensionner les compartiments selon le délai moyen de retrait et les retours. Demander aux transporteurs le volume par quartier, le tarif de dépôt et la prise en charge des pertes.',
    'حدّد عدد الخزائن وفق مدة شغلها والمرتجعات، واطلب من الناقلين أحجام الطرود وتكلفة الإيداع حسب الحي.',
  ],
  kitchen: [
    [
      'AMSSA, contrôles des restaurants à Nouakchott. Inclure les procédures sanitaires et leur coût.',
      urls.food,
    ],
    [
      'USDA, cuisines partagées. Référence de fonctionnement, tarifs américains non transposés.',
      urls.kitchen,
    ],
    'Déduire le nettoyage et les heures de pointe non mutualisables. Relever le loyer local, le gaz, le froid et la consommation par heure de poste. Séparer stockage et temps de cuisine.',
    'اخصم ساعات التنظيف والتعارض وقس إيجار الموقع والغاز والكهرباء والتبريد لكل ساعة عمل وفصل التخزين.',
  ],
  parking: [
    [
      'Région de Nouakchott, plan de mobilité urbaine. Contrainte de stationnement, sans mesure de demande payante sur la parcelle.',
      urls.park,
    ],
    ['EJOR, dimensionnement des parkings automatisés et temps de cycle.', doi('10.1016/j.ejor.2018.09.014')],
    'Compter les entrées par quart d’heure et les heures payées. Chiffrer séparément terrain, génie civil, mécanisme importé, pièces, alimentation de secours, assurance et entretien.',
    'قس الدخول كل ربع ساعة وساعات الوقوف المدفوعة. سعّر الأرض والبناء والآلة المستوردة والطاقة الاحتياطية والصيانة والتأمين.',
  ],
  power: [
    [
      'PNUD Mauritanie, résultats 2025. 29 mini-centrales installées ou en cours. Le parc public ne mesure pas la demande de location.',
      urls.kits,
    ],
    [
      'Ministère de l’Énergie, mars 2026. Point de comparaison historique du gasoil à 56,35 MRU/litre.',
      urls.fuel,
    ],
    'Comparer le coût du kWh réellement livré au groupe diesel à charge comparable. Inclure transport aller-retour, recharge, capacité de pointe, batteries et immobilisation entre deux sites.',
    'قارن تكلفة الطاقة المسلّمة بمولد ديزل تحت الحمل نفسه وأدرج النقل والشحن واستهلاك البطارية وأيام التعطل.',
  ],
  carts: [
    [
      'ANSADE, Nouakchott, RGPH 2023. Les données urbaines ne recensent pas les vendeurs éligibles par marché.',
      urls.home,
    ],
    [
      'Current Science, 2016. Chariot solaire à refroidissement évaporatif pour légumes, exemple technique externe.',
      doi('10.18520/cs/v111/i12/2020-2022'),
    ],
    'Mesurer la marge additionnelle et les invendus évités sur deux circuits. Déduire les journées sans vente, les réparations et le remplacement de la batterie. La caution remboursable reste une dette.',
    'قارن هامش البائع والتالف في مسارين قبل التأجير وبعده. اخصم التعطل والصيانة والبطارية ولا تعتبر الضمان المسترد إيرادًا.',
  ],
  roofs: [
    [
      'SOMELEC, grilles publiées en 2021. Choisir le contrat et vérifier le tarif marginal sur une facture récente.',
      urls.energy,
    ],
    [
      'U.S. DOE, Consumer Guide to Cool Roofs. Réflectance, choix du support et effets thermiques.',
      urls.roof,
    ],
    'Comparer deux bâtiments similaires avant et après pose, à météo comparable. Chiffrer le rendement par seau, la préparation, la main-d’œuvre, le lavage et la durée de tenue en milieu poussiéreux.',
    'قارن مبنيين متماثلين مع ضبط الطقس، وقس تغطية العبوة والتجهيز والأجور والتنظيف والعمر الفعلي للطلاء.',
  ],
  usage: [
    [
      'Banque mondiale, Enterprise Survey Mauritanie 2025, variable m1a. Accès au financement parmi les obstacles étudiés, sans estimation de durée machine.',
      urls.pme,
    ],
    ['Procedia CIRP, location industrielle facturée à l’usage.', doi('10.1016/j.procir.2022.05.138')],
    'Rapprocher les heures de compteur et les heures facturées. Obtenir devis, échéancier, coût de maintenance et valeur de revente. Vérifier qui supporte les arrêts, le financement et les impayés.',
    'طابق العداد مع الساعات المفوترة وراجع عقد التمويل والصيانة وقيمة إعادة البيع ومن يتحمل التعطل والتعثر.',
  ],
  fishing: [
    [
      'FiTI Mauritanie, 2024. 7 756 licences artisanales délivrées. Distinguer licences, embarcations actives et contrats.',
      urls.fish,
    ],
    ['CCRIF, COAST. Référence caribéenne sur les jours de pêche perdus. À recalibrer par port.', urls.sea],
    'Comparer houle, vent et sorties réelles par débarcadère. Exclure fermetures, avaries et repos biologique. Estimer la probabilité annuelle, la corrélation entre ports et la réserve nécessaire.',
    'قارن الأمواج والرياح برحلات كل ميناء واستبعد الإغلاقات والأعطال والراحة البيولوجية. اختبر احتمال التعويض السنوي والاحتياطي.',
  ],
  climate: [
    [
      'FAO, GIEWS, 28 octobre 2026. Estimation 2025 de 702 000 tonnes de céréales. La production nationale ne détermine pas la perte d’une exploitation.',
      urls.dry,
    ],
    ['Ministère de l’Élevage, recensement 2024. Ventilation du cheptel par wilaya.', urls.herds],
    'Séparer cultures et élevage. Rejouer les pluies et pertes par zone sur plusieurs campagnes. Tester les pertes non indemnisées et les chocs communs. Documenter la capacité de réassurance.',
    'افصل المحاصيل عن المواشي وطابق الأمطار والخسائر لكل منطقة خلال عدة مواسم واختبر الخسائر غير المعوّضة والصدمات المشتركة.',
  ],
  carbon: [
    [
      'AMI, Tidjikja, 2026. Environ 25 000 tonnes de dattes par an. Seule une fraction correspond à des noyaux récupérables.',
      urls.dates,
    ],
    [
      'Desalination and Water Treatment, 2022. Valorisation des noyaux de dattes en charbon actif.',
      doi('10.5004/dwt.2022.28085'),
    ],
    'Mesurer les kg de noyaux secs collectés, le rendement en produit vendable, les consommations et le coût des essais qualité. Confirmer le débouché par un engagement d’achat.',
    'زن النوى الجاف المتاح وقس مردود الكيلو الصالح للبيع وتكلفة الطاقة والفحوص ووثّق سعر الاستلام بعرض شراء.',
  ],
  wool: [
    [
      'Ministère de l’Élevage, RGE 2024. 13 915 459 ovins, sans indication du poids de laine isolante commercialisable.',
      urls.herds,
    ],
    [
      'Journal of Natural Fibers, 2023. Performance thermique de la laine de mouton, essai hors Mauritanie.',
      doi('10.1080/15440478.2023.2237682'),
    ],
    'Mesurer la masse propre après tri et lavage puis les kg par m² à épaisseur constante. Inclure la collecte, les pertes et les essais d’humidité et de réaction au feu.',
    'قس الوزن النظيف بعد الفرز والغسل وكمية الصوف لكل متر مربع عند سمك ثابت، وأدرج الفاقد وفحوص الرطوبة والحريق.',
  ],
  shells: [
    [
      'Mauritanie, cinquième communication nationale, matériaux cimentiers. Le coquillage géologique étudié diffère des résidus de transformation.',
      urls.shells,
    ],
    [
      'Materials and Structures, pavés perméables incorporant du sable coquillier. Essai externe.',
      doi('10.1617/s11527-025-02912-6'),
    ],
    'Documenter les résidus autorisés, la teneur en sels et le rebut. Comparer par pavé conforme les coûts de lavage, liant, transport et essais de résistance avec une série témoin.',
    'وثّق مصدر المخلفات والأملاح ونسبة الرفض، وقارن تكاليف الغسل والمواد الرابطة والنقل واختبار المقاومة لكل بلاطة مطابقة.',
  ],
};
function codeFor(p) {
  const match = profile(p.title);
  if (match) return match.code;
  if (/plastiqu|plastic|بلاستيك/iu.test(p.title) && /recycl|تدوير/iu.test(p.title)) return 'plastic';
  if (M.presets[p.kind]?.some((v) => M.normalizeTitle(v[1]) === M.normalizeTitle(p.title))) return p.kind;
}
function evidence(p) {
  const code = codeFor(p),
    data = studies[code];
  if (!data) return null;
  const [a, b, fr, ar] = data;
  return {
    code,
    title: p.title,
    market: require('./prices')(code),
    fr,
    ar,
    refs: [a, b],
    common: [
      ['ANSADE via AMI, novembre 2026 · inflation sur douze mois', urls.inflation],
      ['BCM · taux débiteur moyen, note de conjoncture 2025', urls.rates],
      ['DGI · régimes et assiettes à vérifier', urls.tax],
      ['Ministère du Travail · décret 2026-064, art. 1', urls.wage],
    ],
  };
}
module.exports = { evidence, codeFor };

// Subject-specific filters must also run after the wider bibliographic search.
const relevant = {
  solar: [/solar|photovolta/i, /off.grid|payg|financ|credit|payment/i],
  mobile: [/merchant|commer[cç]|retail/i, /pay|wallet|mobile/i],
  takaful: [/insurance|takaful/i, /livestock|pastoral|rangeland/i],
  plastic: [/plastic|plastique|polymer/i, /recycl|waste|déchet/i],
  carbon: [/carbon|charcoal/i, /date pit|date stone|date seed|palm seed/i],
  carts: [/solar|photovolta/i, /vending|cart|market stall/i],
  climate: [/insurance/i, /drought|livestock|climate|agricult|crop/i],
  fishing: [/insurance|indemn/i, /fish|marin|aquacultur/i],
  kitchen: [/shared.use|shared kitchen|kitchen incubator|commissary kitchen/i],
  lockers: [/parcel locker/i],
  parking: [/parking/i, /automat|robot|vertic/i],
  power: [/solar|photovolta/i, /portable|mobil[eity]+|rental/i],
  print: [/print/i, /kiosk|self.service/i],
  roofs: [/roof/i, /reflect|cool roof|albedo/i],
  usage: [/pay.per.use|usage.based/i, /equipment|manufactur|lease|machine/i],
  wool: [/sheep|wool/i, /thermal|insulat/i],
  shells: [/seashell|shellfish|oyster shell|mussel shell/i, /pav|construct|concrete|aggregate|mortar/i],
  buying: [/purchas|procurement|buying/i, /group|collectiv|cooperativ/i],
};
function matchesProject(code, title) {
  return !Object.hasOwn(relevant, code) || relevant[code].every((pattern) => pattern.test(title));
}
module.exports.matchesProject = matchesProject;
function curate(p, lines) {
  const e = evidence(p);
  if (!e) return lines;
  const approved = e.refs.map(([label, url]) => 'Mauritanie / méthode · ' + label + ' · ' + url);
  const matches = lines
    .map((x) => x.replace(/^Piste bibliographique · /, ''))
    .filter(
      (l) => l.includes('https://doi.org/') && relevant[e.code].every((r) => r.test(l.split(' · ')[0])),
    );
  for (const line of matches) {
    const url = line.split('https://doi.org/').at(-1).toLowerCase();
    if (!approved.some((v) => v.toLowerCase().endsWith(url)))
      approved.push('Piste bibliographique · ' + line);
  }
  return approved;
}
module.exports.curate = curate;
