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
  strategy,
  params: numbers(M.limits),
  plan: numbers(M.planLimits),
  scores: object(keys(sequence('score', 6), { type: 'integer', minimum: -3, maximum: 3 })),
  thresholds: object(keys('need demand access barrier', { type: 'integer', minimum: 1, maximum: 100 })),
  model: { type: 'string', enum: ['service', 'production', 'subscription', 'delivery'] },
});
const prompt = `
Also design the complete operating and financial plan. Infer missing audience, offer (max 100 characters each) and problem (max 200) from title. Write a precise market segmentation and alternatives (market), measurable impact and test protocol (impact), recommendations and rationale for numerical assumptions and how to verify them. In strategy give topic-specific statements, under 14 words each. bmc0..8: value, segment, channels, relations, resources, activities, partners, revenue, costs. pest0..5: political, economic, social, technical, environmental, legal (checks, not legal claims). score0..5: corresponding provisional impacts. swot0..3: strength, weakness, opportunity, threat. org0..5: legal form to assess, duties, continuity, complaints, competition, rollout. Set four illustrative yes-rate thresholds. Select a simulation model and name its unit and 3 concrete actions (start, control, finish) as short verbs with objects, tailored to this project. For all numbers propose EXPLICITLY HYPOTHETICAL test values only, never real observations or statutory rates. In MRU/year: units are whole customers, price and cost annual per customer, fixed excludes staff, marketing, systems and per-customer distribution. investment is upfront, growth/discount in percent, frequency (% claims) and payout only for takaful, otherwise 0. plan: tax=0 unless verified, inflation, borrowing share, interest, loss, share, shock, low and high are percentages, term is loan years, working is initial working capital, salvage net at year 5, market is reachable people, share is adoption. Ensure market × share/100 approximates units. Do not infer demand or prices from national indicators. Never cite papers from metadata as evidence. No URLs in generated text.`;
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
async function search(b, request = fetch) {
  const fr = b.lang === 'fr';
  const indicators = {
    takaful: 'AG.LND.AGRI.ZS',
    mobile: 'IT.NET.USER.ZS',
    solar: 'EG.ELC.ACCS.ZS',
    custom: 'SP.POP.TOTL',
  };
  const code = indicators[b.kind];
  const term =
    {
      takaful: 'index insurance drought livestock Sahel',
      mobile: 'mobile payments merchant adoption West Africa',
      solar: 'pay as you go solar off grid Africa',
    }[b.kind] || b.title.replace(/[^\p{L}\s-]/gu, ' ').slice(0, 160);
  const get = async (url) => {
    const r = await request(url, {
      signal: AbortSignal.timeout(4300),
      redirect: 'error',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MachrouiResearch/2.0 (https://machroui.vercel.app/)',
      },
    });
    if (!r.ok) throw Error('search');
    return r.json();
  };
  const [papers, context] = await Promise.allSettled([
    get(
      'https://api.crossref.org/works?rows=3&select=DOI,title,published&query.title=' +
        encodeURIComponent(term),
    ),
    get('https://api.worldbank.org/v2/country/MRT/indicator/' + code + '?format=json&mrnev=1'),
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
  const items = papers.value?.message?.items;
  for (const item of Array.isArray(items) ? items.slice(0, 3) : []) {
    const year = item.published?.['date-parts']?.[0]?.[0];
    if (!/^10\.\d{4,9}\/[-._;()/:a-z0-9]+$/i.test(item.DOI) || typeof item.title?.[0] !== 'string') continue;
    references.push(
      item.title[0].replace(/<[^>]*>/g, '').slice(0, 220) +
        ' · ' +
        (Number.isInteger(year) ? year + ' · ' : '') +
        'https://doi.org/' +
        item.DOI,
    );
  }
  return references;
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
module.exports = { schema, prompt, brief, validate, search };
