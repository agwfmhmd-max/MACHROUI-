'use strict';
const M = require('../atelier/model');
const text = { type: 'string' },
  number = { type: 'number' };
const object = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const keys = (names, type = text) => Object.fromEntries(names.split(' ').map((k) => [k, type]));
const sequence = (prefix, n) => Array.from({ length: n }, (_, i) => prefix + i).join(' ');
const strategy = object(
  keys([sequence('bmc', 9), sequence('pest', 6), sequence('swot', 4), sequence('org', 6)].join(' ')),
);
const fields = 'audience offer problem rationale recommendations market impact start control finish unit';
const numbers = (limits) =>
  object(
    Object.fromEntries(
      Object.entries(limits)
        .filter(([k]) => k !== 'sample')
        .map(([k, [minimum, maximum]]) => [
          k,
          { type: ['units', 'term', 'market'].includes(k) ? 'integer' : 'number', minimum, maximum },
        ]),
    ),
  );
const schema = object({
  ...keys(fields),
  keywords: text,
  strategy,
  params: numbers(M.limits),
  plan: numbers(M.planLimits),
  scores: object(keys(sequence('score', 6), { type: 'integer', minimum: -3, maximum: 3 })),
  thresholds: object(keys('need demand access barrier', { type: 'integer', minimum: 1, maximum: 100 })),
  model: { type: 'string', enum: ['service', 'production', 'subscription', 'delivery'] },
});
const prompt = `
Also design the complete operating and financial plan. Infer missing audience, offer (max 100 characters each) and problem (max 200) from title. Write a precise market segmentation and alternatives (market), measurable impact and test protocol (impact), recommendations and rationale for numerical assumptions and how to verify them. In strategy give topic-specific statements, under 14 words each. bmc0..8: value, segment, channels, relations, resources, activities, partners, revenue, costs. pest0..5: political, economic, social, technical, environmental, legal (checks, not legal claims). score0..5: corresponding provisional impacts. swot0..3: strength, weakness, opportunity, threat. org0..5: legal form to assess, duties, continuity, complaints, competition, rollout. Set four illustrative yes-rate thresholds. Select a simulation model and name its unit and 3 concrete actions (start, control, finish) as short verbs with objects, tailored to this project. For all numbers propose EXPLICITLY HYPOTHETICAL test values only, never real observations or statutory rates. In MRU/year: units are whole customers, price and cost annual per customer, fixed excludes staff, marketing, systems and per-customer distribution. investment is upfront, growth/discount in percent, frequency (% claims) and payout only for takaful, otherwise 0. plan: tax=0 unless verified, inflation, borrowing share, interest, loss, share, shock, low and high are percentages, term is loan years, working is initial working capital, salvage net at year 5, market is reachable people, share is adoption. Ensure market × share/100 approximates units. Do not infer demand or prices from national indicators. Never cite papers from metadata as evidence. No URLs in generated text. For keywords only, supply exactly three single English words with the two most important words first, in lowercase without punctuation for academic search (no proper names, personal information, organizations or places). Use the actual sector and operating model. For example, plastic waste recycling. For annual expenses use absolute MRU amounts, never percentages or thousands. Staff = employees × illustrative monthly pay × 12. Marketing and systems are yearly budgets for the entire enterprise. Use zero for costs already in fixed, and distribution in MRU per customer only. Explain the cost calculation with explicit numerical assumptions in rationale. Do not give a positive PESTEL score to a negative risk. Use a production workflow if the activity is manufacturing, processing or recycling materials.`;
function brief(v) {
  if (!['fr', 'ar'].includes(v?.lang) || !['solar', 'mobile', 'takaful', 'custom'].includes(v.kind))
    return null;
  const out = { lang: v.lang, kind: v.kind };
  for (const k of ['title', 'audience', 'offer', 'problem']) {
    if (typeof (v[k] ?? '') !== 'string' || (v[k]?.length || 0) > 300) return null;
    out[k] = (v[k] || '').trim();
  }
  return out.title ? out : null;
}
const get = async (url, request) => {
  const r = await request(url, {
    signal: AbortSignal.timeout(4100),
    redirect: 'error',
    headers: {
      Accept: 'application/json',
      'User-Agent': 'MachrouiResearch/2.1 (https://machroui.vercel.app/)',
    },
  });
  if (!r.ok) throw Error('search');
  return r.json();
};
function terms(q) {
  return [
    ...new Set(
      q
        .normalize('NFKD')
        .toLowerCase()
        .replace(/\p{M}/gu, '')
        .match(/[\p{L}]{3,}/gu) || [],
    ),
  ].filter(
    (w) =>
      ![
        'les',
        'une',
        'des',
        'par',
        'sur',
        'pour',
        'the',
        'and',
        'with',
        'dans',
        'etude',
        'projet',
        'essai',
        'machroui',
        'nouakchott',
        'mauritanie',
        'faisabilite',
        'مشروع',
        'دراسة',
        'موريتانيا',
        'نواكشوط',
      ].includes(w),
  );
}
// When a material is named, generic matches such as "waste" and "recycling"
// are insufficient. Carry that constraint through the English fallback too.
const materials = [
  [/plastiqu|plastic|بلاستيك/iu, 'plastic'],
  [/carton|cardboard|كرتون/iu, 'cardboard'],
  [/textile|نسيج|منسوجات/iu, 'textile'],
  [/verre|glass|زجاج/iu, 'glass'],
  [/papier|paper|ورق/iu, 'paper'],
];
function materialOf(subject) {
  if (!/recycl|déchet|waste|نفايات|تدوير|مخلفات/iu.test(subject)) return;
  const found = materials.filter(([pattern]) => pattern.test(subject));
  return found.length === 1 ? found[0] : undefined;
}
async function papers(q, request = fetch, secondary = false) {
  const material = materialOf(q);
  const words = terms(q).slice(0, 8);
  if (!words.length) return [];
  const term = encodeURIComponent(words.join(' '));
  // Rank on all keywords. Requiring all of them in a title misses most papers.
  const core = words.slice(0, 2);
  const titleFilter = core.join(' AND ');
  const jobs = [
    get('https://api.crossref.org/works?rows=6&select=title,DOI,issued&query.title=' + term, request),
  ];
  if (secondary)
    jobs.push(
      get(
        'https://api.datacite.org/dois?page%5Bsize%5D=8&query=' +
          encodeURIComponent('titles.title:(' + titleFilter + ')'),
        request,
      ),
    );
  if (secondary)
    jobs.push(
      get(
        'https://api.openalex.org/works?per_page=8&select=title,doi,publication_year&search=' + term,
        request,
      ),
      get(
        'https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=15&query=' +
          encodeURIComponent('TITLE:(' + titleFilter + ')'),
        request,
      ),
    );
  const [cross, dc, open, pmc] = await Promise.allSettled(jobs);
  const rows = [];
  const add = (doi, title, year) => {
    if (
      typeof doi !== 'string' ||
      doi.length > 180 ||
      !/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i.test(doi) ||
      typeof title !== 'string'
    )
      return;
    title = title
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 220);
    if (material && !material[0].test(title)) return;
    const tokens = terms(title);
    const score = words.filter((w) =>
      tokens.some((t) => w === t || (w.length >= 5 && w.slice(0, 5) === t.slice(0, 5))),
    ).length;
    if (
      score < Math.min(2, words.length) ||
      rows.some((r) => r.id === doi.toLowerCase() || r.title === title)
    )
      return;
    rows.push({
      score,
      title,
      id: doi.toLowerCase(),
      line: title + ' · ' + (Number.isInteger(year) ? year + ' · ' : '') + 'https://doi.org/' + doi,
    });
  };
  const articles = cross.value?.message?.items,
    records = dc?.value?.data;
  for (const x of Array.isArray(articles) ? articles : [])
    add(x?.DOI, x?.title?.[0], (x?.published || x?.issued)?.['date-parts']?.[0]?.[0]);
  for (const x of Array.isArray(records) ? records : [])
    add(x?.id, x?.attributes?.titles?.[0]?.title, x?.attributes?.publicationYear);
  for (const x of Array.isArray(open?.value?.results) ? open.value.results : [])
    add(String(x?.doi || '').replace('https://doi.org/', ''), x?.title, x?.publication_year);
  const health = pmc?.value?.resultList?.result;
  for (const x of Array.isArray(health) ? health : []) add(x?.doi, x?.title, Number(x?.pubYear) || undefined);
  return rows
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((r) => r.line);
}
async function expand(references, study, request = fetch) {
  if (references.some((s) => s.includes('https://doi.org/'))) return references;
  const material = materialOf(study.subject);
  if (material) return references.concat(await papers(material[1] + ' recycling waste', request, true));
  if (typeof study.keywords !== 'string' || !/^[a-z,; -]{4,100}$/i.test(study.keywords)) return references;
  const words = terms(study.keywords);
  if (words.length < 2) return references;
  return references.concat(await papers(words.slice(0, 5).join(' '), request, true));
}
async function search(b, request = fetch) {
  const fr = b.lang === 'fr';
  const indicators = {
    takaful: 'AG.LND.AGRI.ZS',
    mobile: 'IT.NET.USER.ZS',
    solar: 'EG.ELC.ACCS.ZS',
    custom: 'SP.POP.TOTL',
  };
  const profile=require('./ideas').profile(b.title);
  const code = profile?.code==='fishing'?'ER.FSH.CAPT.MT':indicators[b.kind];
  const term = profile?.term ||
    {
      takaful: 'index insurance drought livestock Sahel',
      mobile: 'mobile payments merchant adoption West Africa',
      solar: 'pay as you go solar off grid Africa',
    }[b.kind] || b.title.replace(/[^\p{L}\s-]/gu, ' ').slice(0, 160);
  const [found, context] = await Promise.allSettled([
    papers(term, request),
    get('https://api.worldbank.org/v2/country/MRT/indicator/' + code + '?format=json&mrnev=1', request),
  ]);
  const references = [];
  const row = context.value?.[1]?.[0];
  if (Number.isFinite(row?.value) && row.indicator?.id === code && /^\d{4}$/.test(row.date)) {
    references.push(
      (fr ? 'Banque mondiale • Mauritanie' : 'البنك الدولي • موريتانيا') +
        ' · ' +
        row.indicator.value +
        ' (' +
        row.date +
        ') = ' +
        row.value +
        ' · https://data.worldbank.org/indicator/' +
        code +
        '?locations=MR',
    );
  }
  return references.concat(found.value || []);
}
function validate(obj, node = schema) {
  if (node.type === 'object')
    return obj && typeof obj === 'object' && node.required.every((k) => validate(obj[k], node.properties[k]));
  if (node.type === 'string')
    return (
      typeof obj === 'string' &&
      obj.trim().length > 0 &&
      obj.length <= 800 &&
      (!node.enum || node.enum.includes(obj))
    );
  return (
    Number.isFinite(obj) &&
    obj >= node.minimum &&
    obj <= node.maximum &&
    (node.type !== 'integer' || Number.isInteger(obj))
  );
}
module.exports = { schema, prompt, brief, validate, search, expand, papers };
