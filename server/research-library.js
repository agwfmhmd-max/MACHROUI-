'use strict';
// Only public search terms leave MACHROUI. No user-supplied URL is ever fetched.
const M = require('../atelier/model');
const { profile } = require('./ideas');
const { evidence, matchesProject } = require('./evidence');
const clean = (s, n = 225) =>
  String(s ?? '')
    // Some indexes double-escape article titles. Strip markup after decoding,
    // before indexing, displaying or sending the public titles for synthesis.
    .replace(/&amp;/gi, '&')
    .replace(/&(?:lt|#0*60|#x0*3c);/gi, '<')
    .replace(/&(?:gt|#0*62|#x0*3e);/gi, '>')
    .replace(/&(?:apos|#0*39);/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/&nbsp;/gi, ' ')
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
  takaful: 'livestock index insurance Sahel',
  mobile: 'mobile money merchant payments',
  plastic: 'plastic recycling',
  cycle: 'waste recovery',
  care: 'health services',
  field: 'agricultural production',
  route: 'transport logistics',
  bank: 'financial inclusion',
  book: 'education services',
};
// The generic idea catalogue also serves business plans. Specialize only
// the public search terms used for the research literature.
const focus = {
  buying: 'collective purchasing food agricultural cooperatives',
  lockers: 'last mile parcel lockers delivery',
  parking: 'vertical automated parking systems',
  roofs: 'cool roofs thermal performance reflective coatings',
  wool: 'sheep wool thermal insulation buildings',
};
function topic(p) {
  const known = profile(p.title),
    code = evidence(p)?.code || known?.code;
  const sector = M.identity(p).sector;
  return {
    code: code || sector,
    term: focus[code] || known?.term || keywords[code] || keywords[sector] || 'small enterprises local services',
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
    'https://www.fonctionpublique.gov.mr/fr/node/1456',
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
// HEAD is frequently unsupported by government portals. A bounded GET distinguishes
// a refused probe from a genuinely missing document. Redirects stay on the same site.
async function probe(url, request) {
  const origin = new URL(url),
    signal = AbortSignal.timeout(4800);
  let current = origin;
  const headers = { 'User-Agent': 'MachrouiResearch/3.1 (https://machroui.vercel.app/)' };
  for (let hop = 0; hop < 3; hop++) {
    let res = await request(current.href, { method: 'HEAD', redirect: 'manual', signal, headers });
    if (res.ok) return 'reachable';
    if ([400, 403, 404, 405, 410, 501].includes(res.status)) {
      res = await request(current.href, {
        method: 'GET',
        redirect: 'manual',
        signal,
        headers: { ...headers, Range: 'bytes=0-511' },
      });
      await res.body?.cancel?.().catch(() => {});
      if (res.ok) return 'reachable';
    }
    if (res.status === 404 || res.status === 410) return 'missing';
    if (res.status < 300 || res.status >= 400) return 'unknown';
    const next = res.headers?.get?.('location');
    if (!next) return 'redirect';
    const dest = new URL(next, current);
    if (
      !validURL(dest.href) ||
      dest.port ||
      dest.hostname.replace(/^www\./, '') !== origin.hostname.replace(/^www\./, '')
    )
      return 'redirect';
    current = dest;
  }
  return 'redirect';
}
async function get(url, request, head = false, timeout = 5200) {
  try {
    if (head) return await probe(url, request);
    const res = await request(url, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(timeout),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MachrouiResearch/3.1 (https://machroui.vercel.app/)',
      },
    });
    if (!res.ok || +res.headers?.get?.('content-length') > 2500000) return null;
    return await res.json();
  } catch {
    return head ? 'unknown' : null;
  }
}
const normalize = (s) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const stopWords = new Set('the and you off for pay use with among sur les des pour aux dans une'.split(' '));
const terms = (s) => [
  ...new Set(
    normalize(s)
      .split(' ')
      .filter((w) => w.length >= 3 && !stopWords.has(w)),
  ),
];
function matches(title, term) {
  const text = normalize(title),
    keys = terms(term),
    words = terms(text);
  if (!keys.length) return text.includes(normalize(term));
  const matched = keys.filter((k) =>
    words.some((w) => w === k || (k.length >= 5 && w.slice(0, 5) === k.slice(0, 5))),
  );
  if (matched.length < Math.min(2, keys.length)) return false;
  // Reject common homonyms (human health insurance, financial indices, solar physics).
  if (
    keys.includes('insurance') &&
    (!/insur/.test(text) ||
      (/health|medical|cancer|hospital/.test(text) && !/health|medical|hospital/.test(term)))
  )
    return false;
  if (
    keys.includes('mobile') &&
    keys.includes('money') &&
    !/mobile (money|payment|banking)|digital payment|merchant payment/.test(text)
  )
    return false;
  if (keys.includes('solar') && !/solar|photovoltaic/.test(text)) return false;
  if (keys.includes('carbon') && keys.includes('pits') && !/date|palm/.test(text)) return false;
  return true;
}
// Screen both primary and fallback results. Indexing also covers news,
// self-uploads, and research about unrelated uses of the same material.
function suitableStudy(code, key, doi) {
  if (/^10\.13140\/rg\./.test(doi)) return false;
  if (
    code === 'buying' &&
    (!/\b(food|farm|agri|grocer|grain|rice|cereal|produce|vegetable|fruit|dairy|crop|aliment)/.test(key) ||
      /psychotrop|medicat|health|pharma|hospital|medical|insurance/.test(key))
  )
    return false;
  if (code === 'wool' && (!/\bwool\b/.test(key) || /engine|exhaust|manifold|livestock/.test(key)))
    return false;
  if (
    code === 'roofs' &&
    !/thermal|building|energ|temperatur|cooling|performanc|climat|albedo|urban|experiment|radiative/.test(key)
  )
    return false;
  if (
    code === 'parking' &&
    /automated vehicles|parking slot identification/.test(key) &&
    !/vertical|multi stor|stack/.test(key)
  )
    return false;
  // The record could not be corroborated against its publisher. Recheck before inclusion.
  if (code === 'lockers' && doi === '10.55057/ijbtm.2024.6.2.24') return false;
  return true;
}
function addPaper(r, term, add, titles, code) {
  const doi = clean(r?.DOI, 190).toLowerCase();
  if (
    !/^10\.\d{4,9}\/[a-z0-9._;()/:+-]+$/i.test(doi) ||
    (r.type && !['journal-article', 'proceedings-article', 'book-chapter', 'report'].includes(r.type)) ||
    r['update-to']?.length ||
    /^(10\.1257\/rct\.|10\.2139\/ssrn\.|10\.21203\/rs\.)/.test(doi)
  )
    return;
  const title = clean(r.title?.[0]),
    key = normalize(title);
  if (
    title.length < 8 ||
    /retracted|retraction|withdrawn|corrigendum|reviewer comment|interactive comment|erratum/i.test(title) ||
    titles.has(key) ||
    !suitableStudy(code, key, doi) ||
    !matchesProject(code, title) ||
    !matches(title, term)
  )
    return;
  titles.add(key);
  const year = Number(r.issued?.['date-parts']?.[0]?.[0]);
  const author = (r.author || [])
    .slice(0, 3)
    .map((a) => clean(a.family || a.name, 44))
    .filter(Boolean)
    .join(', ');
  const journal = clean(r['container-title']?.[0] || r.publisher, 85);
  const abstract = clean(r.abstract, 620).split(' ').slice(0, 20).join(' ');
  // Prefer the publisher's persistent record where the DOI link is uncertain.
  const url =
    doi === '10.1596/45936' && key.startsWith('breaking the cash out trap ')
      ? 'https://documents.worldbank.org/en/publication/documents-reports/documentdetail/099110526113010019'
      : 'https://doi.org/' + doi;
  const ref = add('literature', title, url, {
    year: year >= 1900 && year <= new Date().getUTCFullYear() ? year : null,
    author,
    journal,
    kind: 'paper',
    state: 'metadata',
    excerpt: abstract ? abstract + '…' : '',
  });
  if (!ref) return;
  const themes = {
    market: /demand|market|adoption|willingness|consumer|merchant|customer/,
    cost: /cost|price|pricing|supplier|procurement/,
    finance: /economi|financ|repayment|credit|viability|profitab/,
    law: /regulat|legislat|legal framework/,
    benchmark: /senegal|kenya|nigeria|ghana|west africa|morocco|comparative/,
  };
  for (const [area, re] of Object.entries(themes)) if (re.test(key)) add(area, ref.title, ref.url);
}
// Crossref's public service permits one concurrent request. Search by topic
// before ranking each paper by its actual title, not by the query that found it.
let crossQueue = Promise.resolve(),
  nextSearch = 0;
async function indexed(term, request) {
  const fields = 'DOI,title,author,issued,container-title,publisher,type,abstract,update-to';
  const deadline = Date.now() + 8800;
  const query = async (name, q) => {
    if (request === fetch && nextSearch > Date.now())
      await new Promise((ok) => setTimeout(ok, Math.min(1050, nextSearch - Date.now())));
    const remaining = deadline - Date.now();
    if (remaining < 600) return null;
    if (request === fetch) nextSearch = Date.now() + 1050;
    const url =
      'https://api.crossref.org/works?rows=12&filter=type:journal-article&select=' +
      fields +
      '&' +
      name +
      '=' +
      encodeURIComponent(q);
    return get(url, request, false, Math.min(4200, remaining));
  };
  const run = (key, q) => {
    const result = crossQueue.then(() => query(key, q));
    crossQueue = result.then(
      () => {},
      () => {},
    );
    return result;
  };
  const first = await run('query.title', term);
  const second = await run('query.bibliographic', term + ' economics demand Africa');
  return [first, second].map((x) => x?.message?.items).filter(Array.isArray);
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
  const trusted = refs.slice();
  const countryUrl =
    'https://api.worldbank.org/v2/country/MRT;SEN;MAR/indicator/' +
    ind +
    '?format=json&date=2019:' +
    new Date().getUTCFullYear() +
    '&per_page=100';
  const [country, papers] = await Promise.all([
    get(countryUrl, request),
    indexed(term, request),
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
  const titles = new Set();
  if (!papers.length) unavailable.push('Crossref');
  for (const rows of papers) {
    let count = 0;
    for (const r of rows) {
      const before = titles.size;
      try {
        addPaper(r, term, add, titles, ctx?.code);
      } catch {}
      if (titles.size > before && ++count === 3) break;
    }
  }
  if (!groups.literature?.length) {
    const leads = await require('./research')
      .papers(term, request, true)
      .catch(() => []);
    for (const line of leads) {
      const m = /^(.+?) · (?:(\d{4}) · )?https:\/\/doi\.org\/(.+)$/.exec(line);
      if (m)
        addPaper(
          { DOI: m[3], title: [m[1]], issued: { 'date-parts': [[m[2]]] } },
          term,
          add,
          titles,
          ctx?.code,
        );
    }
  }
  // A project-specific technical report is a useful lead when there is no
  // journal match. Do not present shop pages as academic publications.
  for (const [name, url] of ctx?.refs || []) {
    if (/\.pdf(?:#|\?|$)/i.test(url) && !/tarif|grille/i.test(name)) home('literature', name, url);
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
    const ids = (groups[key] || []).filter((id) => refs[id - 1].state !== 'missing');
    const notes = [];
    if (key === 'cost' && localCost) {
      for (const x of [localCost, localCost.input]) if (x) notes.push(clean(x[lang] || x.fr, 850));
    }
    if (key === 'finance' && ctx) notes.push(clean(ctx[lang] || ctx.fr, 650));
    if (key === 'market' && ctx)
      notes.push(
        ...ctx.refs
          .filter((x) => ids.some((i) => refs[i - 1].url === validURL(x[1])))
          .map((x) => clean(x[0], 300)),
      );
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
module.exports = { matches, suitableStudy, topic, safeTerm, collect, translator, validURL, areas, clean };
