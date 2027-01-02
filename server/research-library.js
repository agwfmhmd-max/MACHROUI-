'use strict';
// Only public search terms leave MACHROUI. No user-supplied URL is ever fetched.
const M = require('../atelier/model');
const { profile } = require('./ideas');
const { evidence } = require('./evidence');
const clean = (s, n = 225) =>
  String(s ?? '')
    .replace(/<[^>]*>|[\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);
const areas = ['literature', 'market', 'cost', 'finance', 'law', 'benchmark'];
const headings = [
  ['Revue de littérature', 'الدراسات السابقة', 'Literature review'],
  ['Marché et concurrence', 'السوق والمنافسة', 'Market and competition'],
  ['Coûts et fournisseurs', 'التكاليف والمورّدون', 'Costs and suppliers'],
  ['Viabilité financière', 'الجدوى المالية', 'Financial viability'],
  ['Cadre juridique', 'الإطار القانوني', 'Legal framework'],
  ['Comparaison internationale', 'المقارنة الدولية', 'International comparison'],
];
const translator = (lang) => (fr, ar, en) => (lang === 'ar' ? ar : lang === 'en' ? en : fr);
const keywords = {
  solar: 'off grid solar pay as you go',
  takaful: 'agricultural index insurance Sahel',
  mobile: 'mobile money merchants',
  plastic: 'plastic recycling',
  cycle: 'waste recovery',
  care: 'health services',
  field: 'agricultural production',
  route: 'transport logistics',
  bank: 'financial inclusion',
  book: 'education services',
};
function topic(p) {
  const known = profile(p.title),
    code = evidence(p)?.code || known?.code;
  const sector = M.identity(p).sector;
  return {
    code: code || sector,
    term: known?.term || keywords[code] || keywords[sector] || 'small enterprises local services',
  };
}
function safeTerm(s) {
  if (typeof s !== 'string' || s.length > 95 || /[\d@:/\\<>]|www\.|\.mr\b|\.com\b/i.test(s)) return '';
  const term = s.trim().replace(/\s+/g, ' ');
  return /^[\p{L}\p{M} '’()\-]{3,95}$/u.test(term) && term.split(' ').length <= 14 ? term : '';
}
const info = {
  solar: [
    'EG.ELC.ACCS.ZS',
    'Électricité (% de la population)',
    'النفاذ إلى الكهرباء (% من السكان)',
    'Electricity access (% of population)',
  ],
  mobile: [
    'IT.NET.USER.ZS',
    'Internet (% de la population)',
    'استخدام الإنترنت (% من السكان)',
    'Internet use (% of population)',
  ],
  field: ['AG.LND.AGRI.ZS', 'Terres agricoles (%)', 'الأرض الزراعية (%)', 'Agricultural land (%)'],
  fishing: ['ER.FSH.CAPT.MT', 'Pêche de capture (t)', 'الصيد الطبيعي (طن)', 'Capture fisheries (t)'],
  other: ['SP.POP.TOTL', 'Population', 'عدد السكان', 'Population'],
};
const indicator = (code) =>
  info[code] ||
  (['power', 'carts', 'roofs'].includes(code)
    ? info.solar
    : ['print', 'lockers', 'book', 'bank'].includes(code)
      ? info.mobile
      : ['takaful', 'climate', 'wool', 'carbon'].includes(code)
        ? info.field
        : info.other);
function validURL(s) {
  try {
    const u = new URL(s);
    return u.protocol === 'https:' && !u.username && !u.password && u.href.length <= 720 ? u.href : null;
  } catch {
    return null;
  }
}
const staticSources = [
  ['law', 'DGI · Régimes d’imposition', 'https://impots.gov.mr/DGI/professionnels/regimes_imposition.html'],
  [
    'law',
    'Ministère de la Fonction publique · Travail',
    'https://www.fonctionpublique.gov.mr/index.php/fr/node/1456',
  ],
  [
    'finance',
    'Banque Centrale de Mauritanie · Note de conjoncture 2025',
    'https://bo.bcm.mr/sites/default/files/2025-09/Note%20de%20conjoncture%20deuxieme%20trimestre%202025.pdf#page=20',
  ],
  ['market', 'ANSADE · Mauritanie', 'https://portail.ansade.mr/accueil'],
  ['cost', 'Portail des marchés publics · Mauritanie', 'https://marchespublics.gov.mr/'],
  ['finance', 'Banque Centrale de Mauritanie', 'https://www.bcm.mr/'],
];
async function get(url, request, head = false) {
  try {
    const res = await request(url, {
      method: head ? 'HEAD' : 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(head ? 3300 : 5200),
      headers: {
        Accept: head ? '*/*' : 'application/json',
        'User-Agent': 'MachrouiResearch/3.0 (https://machroui.vercel.app/)',
      },
    });
    if (head)
      return res.ok
        ? 'reachable'
        : res.status === 404 || res.status === 410
          ? 'missing'
          : res.status >= 300 && res.status < 400
            ? 'redirect'
            : 'unknown';
    if (!res.ok || +res.headers?.get?.('content-length') > 2500000) return null;
    return await res.json();
  } catch {
    return head ? 'unknown' : null;
  }
}
function addPaper(r, area, term, add) {
  const doi = clean(r?.DOI, 190).toLowerCase();
  if (!/^10\.\d{4,9}\/[a-z0-9._;()/:+-]+$/i.test(doi) || r.type === 'peer-review' || r['update-to']?.length)
    return;
  const title = clean(r.title?.[0]);
  const normalized = (s) => s.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '');
  const tokens = normalized(term)
    .split(/[^\p{L}]+/u)
    .filter((x) => x.length > 3);
  if (
    title.length < 8 ||
    /retracted|retraction|withdrawn|corrigendum/i.test(title) ||
    (tokens.length && !tokens.some((w) => normalized(title).includes(w.slice(0, 6))))
  )
    return;
  const year = Number(r.issued?.['date-parts']?.[0]?.[0]);
  const author = (r.author || [])
    .slice(0, 3)
    .map((a) => clean(a.family || a.name, 44))
    .filter(Boolean)
    .join(', ');
  const journal = clean(r['container-title']?.[0] || r.publisher, 85);
  const abstract = clean(r.abstract, 620).split(' ').slice(0, 20).join(' ');
  add(area, title, 'https://doi.org/' + doi, {
    year: year >= 1900 && year <= new Date().getUTCFullYear() ? year : null,
    author,
    journal,
    kind: 'paper',
    state: 'metadata',
    excerpt: abstract ? abstract + '…' : '',
  });
}
async function collect(p, term, lang, request = fetch) {
  const t = translator(lang),
    ctx = evidence(p),
    { code } = topic(p),
    refs = [],
    groups = {},
    unavailable = [];
  const add = (area, title, link, meta = {}) => {
    const url = validURL(link);
    if (!url || !title) return;
    let r = refs.find((x) => x.url === url);
    if (!r) {
      r = {
        id: refs.length + 1,
        title: clean(title, 300),
        url,
        kind: 'reference',
        state: 'unknown',
        ...meta,
      };
      refs.push(r);
    }
    if (!(groups[area] ??= []).includes(r.id)) groups[area].push(r.id);
    return r;
  };
  const home = (a, name, url) =>
    add(a, name, url, {
      kind: /(^|\.)(gov|bcm|ansade|marchespublics)\.mr$/.test(new URL(url).hostname)
        ? 'official'
        : 'reference',
    });
  for (const [name, url] of ctx?.refs || []) {
    home('market', name, url);
    if (url.startsWith('https://doi.org/')) home('literature', name, url);
  }
  for (const [name, url] of ctx?.market?.refs || []) home('cost', name, url);
  for (const row of staticSources) home(...row);
  if (['mobile', 'takaful', 'fishing', 'climate', 'usage', 'solar'].includes(code))
    home('law', 'BCM · Réglementation des services financiers et des paiements', 'https://www.bcm.mr/');
  const [ind, ...indicatorLabels] = indicator(code);
  const searches = [
    ['literature', term + ' evidence evaluation'],
    ['market', term + ' West Africa demand competition'],
    ['cost', term + ' equipment cost economics'],
    ['benchmark', term + ' Senegal Kenya business model'],
    ['law', term + ' Mauritania regulation'],
    ['finance', term + ' financing risk assessment'],
  ];
  const trusted = refs.slice();
  const fields = 'DOI,title,author,issued,container-title,publisher,type,abstract,update-to';
  const countryUrl =
    'https://api.worldbank.org/v2/country/MRT;SEN;MAR/indicator/' +
    ind +
    '?format=json&date=2019:' +
    new Date().getUTCFullYear() +
    '&per_page=100';
  const [country, papers] = await Promise.all([
    get(countryUrl, request),
    Promise.all(
      searches.map(([, q]) =>
        get(
          'https://api.crossref.org/works?rows=5&select=' +
            fields +
            '&query.bibliographic=' +
            encodeURIComponent(q),
          request,
        ),
      ),
    ),
    Promise.all(
      trusted.map(async (r) => {
        r.state = await get(r.url, request, true);
      }),
    ),
  ]);
  const stats = [];
  for (const iso of ['MRT', 'SEN', 'MAR']) {
    const rows = Array.isArray(country?.[1])
      ? country[1]
          .filter(
            (r) =>
              r?.countryiso3code === iso &&
              r.indicator?.id === ind &&
              Number.isFinite(r.value) &&
              /^\d{4}$/.test(r.date),
          )
          .sort((a, b) => +b.date - +a.date)
      : [];
    const v = rows[0];
    if (!v) continue;
    const fact =
      iso +
      ' · ' +
      t(...indicatorLabels) +
      ' · ' +
      v.date +
      ' · ' +
      v.value.toLocaleString(lang === 'ar' ? 'ar-MR' : lang, { maximumFractionDigits: 2 });
    const ref = add(
      iso === 'MRT' ? 'market' : 'benchmark',
      fact,
      'https://data.worldbank.org/indicator/' + ind + '?locations=' + iso,
      { author: 'World Bank', year: +v.date, kind: 'indicator', state: 'data' },
    );
    stats.push({ id: ref.id, iso, year: +v.date, value: v.value, fact });
  }
  if (!stats.length) unavailable.push('World Bank');
  for (const [i, [area]] of searches.entries()) {
    const rows = papers[i]?.message?.items;
    if (!Array.isArray(rows)) {
      unavailable.push('Crossref · ' + t(...headings[areas.indexOf(area)]));
      continue;
    }
    const start = refs.length;
    for (const r of rows) {
      try {
        addPaper(r, area, term, add);
      } catch {}
      if (refs.length - start >= 2) break;
    }
  }
  // Fall back to the platform's DOI search when Crossref lacks usable results.
  if (!groups.literature?.length) {
    const leads = await require('./research')
      .papers(term, request, true)
      .catch(() => []);
    for (const line of leads) {
      const match = /^(.+?) · (?:(\d{4}) · )?https:\/\/doi\.org\/(.+)$/.exec(line);
      if (match && !/retract|withdrawn|corrigendum/i.test(match[1]))
        add('literature', match[1], 'https://doi.org/' + match[3], {
          kind: 'paper',
          state: 'metadata',
          year: +match[2] || null,
        });
    }
  }
  const localCost = ctx?.market;
  const lines = {
    literature: t(
      'Comparer la méthode, la population et les limites de chaque étude avant toute extrapolation.',
      'قارن المنهج والعينة وحدود كل دراسة قبل تعميم نتائجها.',
      'Compare methods, populations and limitations before transferring results.',
    ),
    market: t(
      'Délimiter la clientèle solvable et comparer deux solutions concurrentes dans la zone pilote.',
      'حدّد العملاء القادرين على الدفع وقارن حلّين منافسين في منطقة التجربة.',
      'Identify paying customers and compare two competing solutions in the pilot area.',
    ),
    cost: t(
      'Demander deux devis datés en MRU, à spécifications, transport et taxes identiques.',
      'اطلب عرضي أسعار مؤرخين بالأوقية لنفس المواصفات والنقل والضرائب.',
      'Obtain two dated MRU quotes with matching specifications, freight and tax.',
    ),
    finance: t(
      'Recalculer la VAN avec le coût livré, les délais de paiement et une demande réduite.',
      'أعد حساب القيمة الحالية بتكلفة التسليم وآجال الدفع وطلب أقل.',
      'Stress-test NPV with delivered costs, payment terms and lower demand.',
    ),
    law: t(
      'Vérifier le régime fiscal, les autorisations et les textes en vigueur auprès des autorités compétentes.',
      'تحقّق من النظام الضريبي والتراخيص والنصوص النافذة لدى الجهات المختصة.',
      'Confirm tax regime, licensing and current texts with the relevant authorities.',
    ),
    benchmark: t(
      'Comparer les mêmes années et unités. Un indicateur national ne mesure pas les ventes du projet.',
      'قارن السنوات والوحدات المتماثلة. المؤشر الوطني لا يقيس مبيعات المشروع.',
      'Compare like years and units. A national indicator does not measure project sales.',
    ),
  };
  const challenges = {
    literature: t(
      'Quelle limite de cette étude peut changer votre conclusion en Mauritanie ?',
      'أيّ قيد في هذه الدراسة قد يغيّر استنتاجكم في موريتانيا؟',
      'Which study limitation might change your conclusion in Mauritania?',
    ),
    market: t(
      'Comment distinguez-vous la demande solvable du simple intérêt face aux offres concurrentes ?',
      'كيف تميّزون الطلب القادر على الدفع عن مجرد الاهتمام بوجود عروض منافسة؟',
      'How would you separate effective demand from interest in the presence of competing offers?',
    ),
    cost: t(
      'Quels frais faut-il ajouter pour comparer ce prix à un devis livré en MRU ?',
      'ما البنود التي تجب إضافتها للمقارنة مع عرض يشمل التسليم بالأوقية؟',
      'What needs adding to compare this price with a delivered MRU quote?',
    ),
    finance: t(
      'Quel changement de vos hypothèses ferait basculer la VAN et comment le justifiez-vous ?',
      'أي تغيير في فرضياتكم يقلب إشارة القيمة الحالية الصافية وكيف تبرّرونه؟',
      'Which assumption would reverse the NPV sign and why?',
    ),
    law: t(
      'Quel texte applicable faut-il encore obtenir pour confirmer votre droit d’exercer ?',
      'ما النص النافذ الذي تحتاجونه لتأكيد جواز مزاولة النشاط؟',
      'Which applicable text do you still need to confirm the right to operate?',
    ),
    benchmark: t(
      'Quelle différence entre les pays vous empêcherait de transposer le modèle ?',
      'ما الفرق بين البلدان الذي قد يمنع نقل النموذج إلى موريتانيا؟',
      'What country difference might prevent applying this model in Mauritania?',
    ),
  };
  const sections = areas.map((key, i) => {
    const ids = groups[key] || [];
    const notes = [];
    if (key === 'cost' && localCost) {
      for (const x of [localCost, localCost.input]) if (x) notes.push(clean(x[lang] || x.fr, 850));
    }
    if (key === 'finance' && ctx) notes.push(clean(ctx[lang] || ctx.fr, 650));
    if (key === 'market' && ctx) notes.push(...ctx.refs.map((x) => clean(x[0], 300)));
    if (key === 'market' || key === 'benchmark')
      notes.push(
        ...stats
          .filter((x) => (key === 'market') === (x.iso === 'MRT'))
          .map((s) => s.fact + ' [' + s.id + ']'),
      );
    const anchor =
      ids.map((id) => refs[id - 1]).find((x) => ['metadata', 'data'].includes(x.state)) ||
      ids.map((id) => refs[id - 1]).find((x) => x.state !== 'missing');
    const question = (anchor ? '« ' + clean(anchor.title, 92) + ' » — ' : '') + challenges[key];
    return { key, title: t(...headings[i]), ids, notes, guide: lines[key], question };
  });
  return {
    term,
    lang,
    sections,
    refs,
    unavailable,
    stats,
    created: new Date().toISOString(),
    code,
    mode: 'sources',
  };
}
module.exports = { topic, safeTerm, collect, translator, validURL, areas, clean };
