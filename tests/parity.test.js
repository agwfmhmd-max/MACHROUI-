'use strict';
const assert = require('node:assert/strict');
const M = (global.ResearchModel = require('../atelier/model'));
require('../atelier/output');
require('../atelier/assistant');
const R = require('../server/research');
const O = global.ResearchOutput;
const { generate } = require('../server/generate');
const brief = {
  title: 'Recyclage des plastiques',
  lang: 'fr',
  kind: 'custom',
  offer: 'Recyclage',
  problem: 'Déchets',
  audience: 'Ménages',
};
for (const lang of ['fr', 'ar']) {
  for (const kind of ['takaful', 'mobile', 'custom']) {
    const p = M.create(kind, lang, brief);
    const sim = M.simulator(p);
    assert(M.valid({ ...p, simulation: { ...sim.values, stage: 2 } }));
    assert(!M.valid({ ...p, simulation: { stage: 11 } }));
    if (kind === 'mobile') assert(M.simulator({ ...p, simulation: { connected: 0 } }).blocked);
    if (kind === 'takaful')
      assert(M.simulator({ ...p, simulation: { reserve: 0, exposed: 100, index: 0 } }).blocked);
    if (kind === 'custom') assert.equal(sim.model, 'production');
    p.answers = [[1, 0, null, null, 0, 'private response']];
    const d = O.dossier(p, O.sections(p));
    assert.equal(d.chapters.length, 11);
    assert.deepEqual([...new Set(d.slides.map((s) => s.step))], [1, 2, 3, 4, 5, 6, 7]);
    assert(!/private response|PAYG|undefined|NaN/.test(JSON.stringify(d.chapters)));
    assert.equal(d.figures[2].series[0].values.length, 61);
  }
}
function fixture(schema) {
  if (schema.type === 'object')
    return Object.fromEntries(Object.entries(schema.properties).map(([k, v]) => [k, fixture(v)]));
  return schema.type === 'string' ? schema.enum?.[0] || 'exemple' : Math.max(1, schema.minimum);
}
async function ai() {
  const sim = M.create('custom', 'fr', brief);
  sim.plan = { staff: 15, marketing: 10, systems: 8 };
  assert(O.costWarnings(sim, 'fr')[0].includes('15 MRU'));
  assert(O.costWarnings(sim, 'ar')[0].includes('الأوقية'));
  assert.equal(O.costWarnings({ ...sim, plan: { staff: 300000 } }).length, 0);
  const backup = await R.expand(['contexte'], { keywords: 'plastic waste recycling' }, async (url) => {
    if (url.includes('crossref')) throw Error('unavailable');
    if (!url.startsWith('https://api.datacite.org/')) return Response.json({});
    return Response.json({
      data: ['Plastic waste collection', 'Arctic ice', 'Plastic waste collection'].map((title, i) => ({
        id: '10.1234/data' + i,
        attributes: { titles: [{ title }], publicationYear: 2024 },
      })),
    });
  });
  assert.deepEqual(backup, ['contexte', 'Plastic waste collection · 2024 · https://doi.org/10.1234/data0']);
  const broader = await R.expand(
    [],
    { keywords: 'plastic waste recycling recovery reuse materials production' },
    async (url) => {
      if (!url.includes('europepmc')) return Response.json({});
      return Response.json({
        resultList: {
          result: decodeURIComponent(url).includes('TITLE:(plastic AND waste)')
            ? [{ title: 'Plastic waste and reuse', doi: '10.1234/second', pubYear: '2023' }]
            : [],
        },
      });
    },
  );
  assert.equal(broader.length, 1);
  assert(broader[0].includes('10.1234/second'));
  const local = { ...sim, title: 'تدوير البلاستيك في نواكشوط' };
  assert(JSON.stringify(O.sections(local)).includes('10.4000/books.pufr.7311'));
  assert(!JSON.stringify(O.sections(sim)).includes('10.4000/books.pufr.7311'));
  for (const subject of ['Collecte et recyclage des déchets plastiques', 'تدوير البلاستيك']) {
    const refs = await R.expand([], { keywords: 'waste recycling', subject }, async (url) => {
      if (!url.includes('crossref')) return Response.json({});
      return Response.json({
        message: {
          items: [
            'A global perspective on e-waste recycling',
            'Construction waste recycling',
            'Plastic Waste Recycling',
          ].map((title, i) => ({ title: [title], DOI: '10.1234/check' + i })),
        },
      });
    });
    assert.deepEqual(refs, ['Plastic Waste Recycling · https://doi.org/10.1234/check2']);
  }
  const original = global.fetch;
  const answer = {
    objective: 'Objectif',
    method: 'Méthode',
    technical: 'Technique',
    risk: 'Risques',
    budget: 'Montant annuel en MRU ?',
    feedback: 'Avis ?',
    study: fixture(R.schema),
  };
  for (const k of ['need', 'demand', 'access', 'barrier']) answer[k] = { indicator: k, question: k + ' ?' };
  process.env.AI_GATEWAY_API_KEY = 'test';
  let searches = 0;
  global.fetch = async (url, options) => {
    const check = require('./gateway-fixture').lookup(url);
    if (check) return check;
    if (url.startsWith('https://api.crossref.org')) {
      searches++;
      return Response.json({
        message: { items: [{ DOI: '10.1234/test', title: ['Recyclage des plastiques en Mauritanie'] }] },
      });
    }
    if (url.startsWith('https://api.worldbank.org')) {
      searches++;
      return Response.json([
        {},
        [{ value: 3, date: '2020', indicator: { id: 'SP.POP.TOTL', value: 'Population' } }],
      ]);
    }
    assert(!options.body.includes('private response'));
    const lang = JSON.parse(JSON.parse(options.body).messages[1].content).lang;
    const payload = lang === 'ar'
      ? { ...answer, objective: 'الهدف', risk: 'الخطر', study: { ...answer.study, market: 'السوق' } }
      : answer;
    return Response.json({ choices: [{ message: { content: JSON.stringify(payload) } }] });
  };
  global.MachrouiCloud = {
    request: async (path, payload) => {
      assert.equal(path, 'assistant');
      assert(!payload.answers);
      return { draft: await generate(payload,true,require('./gateway-fixture').policy) };
    },
  };
  const p = await ResearchAI.dossier({
    lang: 'fr',
    kind: 'custom',
    title: brief.title,
    answers: ['private response'],
  });
  assert.equal(searches, 2);
  assert(p.sources.includes('doi.org/10.1234/test'));
  assert(p.questions[4].q.includes('collecte par client'));
  for (const k of ['mobile', 'takaful']) {
    const draft = await ResearchAI.dossier(M.create(k, 'fr'), M.create(k, 'fr'));
    assert(draft.questions[4].q.includes('un an de'));
  }
  assert.equal(p.questions.length, 6);
  assert.equal(p.answers.length, 0);
  assert.equal(Object.keys(p.strategy).length, 31);
  assert.equal(p.plan.term, 1);
  assert(M.valid(p));
  const catalog = require('../server/ideas');
  for (const { study } of catalog.missing([], [])) {
    const profile = catalog.profile(study.title);
    assert.deepEqual(profile, catalog.profile(study.idea.arTitle));
    assert(profile.term && profile.measure && profile.measureAr);
    for (const lang of ['fr', 'ar']) {
      const copy = { ...study, lang, title: lang === 'ar' ? study.idea.arTitle : study.title };
      const before = JSON.stringify(copy);
      const budget = await ResearchAI.dossier(copy, copy);
      assert(budget.questions[4].q.includes(lang === 'ar' ? profile.measureAr : profile.measure));
      assert(budget.questions[4].q.includes('MRU'));
      assert.equal(JSON.stringify(copy), before);
    }
  }
  const solarDraft = await ResearchAI.dossier(M.create('solar', 'fr'));
  assert.match(solarDraft.questions[4].q, /mensualité/);
  const sea = catalog.missing([], []).find((r) => r.id === 'idea-fishing').study;
  const urls = [];
  await R.search(sea, async (url) => {
    urls.push(decodeURIComponent(url));
    return Response.json({});
  });
  assert(urls.some((u) => u.includes('fisheries')));
  assert(!urls.some((u) => u.includes('livestock')));
  answer.study.params.frequency = 0;
  answer.study.params.payout = 0;
  const v = await ResearchAI.dossier(sea, sea);
  assert.equal(v.params.frequency, sea.params.frequency);
  assert.equal(v.params.payout, sea.params.payout);
  assert.deepEqual(v.cover, sea.cover);
  assert(v.params.frequency > 0 && v.params.payout > 0);
  assert.equal(v.plan.tax, 0);
  assert.equal(v.idea.arName, sea.idea.arName);
  assert(M.valid(v));
  answer.study.plan.tax = 101;
  assert(!R.validate(answer.study));
  global.fetch = original;
  delete process.env.AI_GATEWAY_API_KEY;
  console.log('One-field AI draft, search, simulations, six chapters and seven steps OK');
}
ai().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
for (const model of ['service', 'production', 'delivery', 'subscription']) {
  const study = M.create('custom', 'fr', brief);
  const workflow = { model, unit: 'Bacs', start: 'Déposer', control: 'Trier', finish: 'Collecter' };
  const edited = { ...study, workflow };
  assert(M.valid(edited));
  const sim = M.simulator(edited);
  assert.equal(sim.model, model);
  assert.deepEqual(sim.steps, ['Déposer', 'Trier', 'Collecter']);
  assert.equal(sim.inputs[0][1], 'Bacs');
  assert(
    O.dossier(edited, O.sections(edited)).chapters.some((c) =>
      c.items.some((x) => x.lines.some((l) => l.includes('Déposer'))),
    ),
  );
}

{
  const facts = require('../server/evidence');
  const group = [
    ...Object.keys(M.presets).map((k) => M.create(k, 'fr')),
    M.create('custom', 'fr', brief),
    ...require('../server/ideas')
      .missing([], [])
      .map((r) => r.study),
  ];
  const refs = group.map(facts.evidence);
  assert.equal(new Set(refs.map((r) => r.code)).size, 18);
  for (const p of group) {
    const sheet = facts.evidence(p);
    assert.equal(sheet.refs.length, 2);
    assert(
      [...sheet.refs, ...sheet.common].every(([name, url]) => name && new URL(url).protocol === 'https:'),
    );
    const clean = facts.curate(p, ['Out of scope · https://doi.org/10.1234/wrong']);
    assert.equal(clean.length, 2);
    assert.deepEqual(facts.curate(p, clean), clean);
  }
  const cases = {
    print: 'Self-service restaurant kiosks',
    carbon: 'Activated charcoal for poison filtration',
    mobile: 'Mobile internet in West Africa',
    plastic: 'Construction waste recycling',
  };
  for (const [code, title] of Object.entries(cases)) {
    const study = group.find((p) => facts.codeFor(p) === code);
    assert(
      !facts
        .curate(study, [title + ' · https://doi.org/10.1234/test'])
        .join('')
        .includes('10.1234/test'),
    );
  }
}

{
  global.PaygEngine = require('../engine');
  const state = PaygEngine.defaultState(),
    { evidence } = require('../server/evidence');
  const studies = [
    ...Object.keys(M.presets).map((k) => M.create(k, 'fr')),
    M.create('custom', 'fr', brief),
    ...require('../server/ideas')
      .missing([], [])
      .map((row) => row.study),
  ];
  const original = JSON.stringify([state, studies]);
  for (const p of studies) {
    const attached = { ...p, evidence: evidence(p) };
    const fr = O.review(attached, 'fr', state),
      ar = O.review(attached, 'ar', state);
    assert.equal(fr.base, ar.base);
    assert.equal(fr.stress, ar.stress);
    assert.ok(Number.isFinite(fr.base) && Number.isFinite(fr.stress));
    assert.equal(fr.refs.length, 6 + attached.evidence.market.refs.length);
    assert.ok(attached.evidence.market.fr && attached.evidence.market.ar);
    assert.ok(fr.refs.every(([, url]) => new URL(url).protocol === 'https:'));
    if (p.kind !== 'solar') {
      assert.ok(fr.minimum > 0);
      const at = (price) => M.projection({ ...p, params: { ...p.params, price } }).npv;
      assert(at(fr.minimum) >= -0.000001 && at(fr.minimum - 0.01) < 0);
      if (['carts', 'plastic', 'carbon', 'parking', 'kitchen'].includes(attached.evidence.code)) {
        assert(fr.lines.includes('Repère de coût à confirmer · ' + attached.evidence.market.input.fr));
        assert(ar.lines.some(line => line.includes(attached.evidence.market.input.ar)));
        assert.equal(ar.costCeiling, fr.costCeiling);
        const withCost = (cost) => M.projection({ ...p, params: { ...p.params, cost } }).npv;
        if (fr.costCeiling === null) assert(withCost(0) < 0);
        else {
          assert(withCost(fr.costCeiling) >= -1e-6);
          assert(withCost(fr.costCeiling + 0.01) < 0);
        }
        const impossible = O.review({ ...attached, params: { ...p.params, price: 0, fixed: 1e7 } });
        assert.equal(impossible.costCeiling, null);
        assert(impossible.flags.some(v => v.includes('coût direct nul')));
        const taxed = { ...attached, plan: { tax: 25, inflation: 4, loss: 3, distribution: 2, working: 200, salvage: 50 } };
        const limit = O.review(taxed).costCeiling;
        const value = (cost) => M.projection({ ...taxed, params: { ...p.params, cost } }).npv;
        if (limit === null) assert(value(0) < 0);
        else assert(value(limit) >= -1e-6 && value(limit + 0.01) < 0);
      } else assert.equal(fr.costCeiling, null);
      if (fr.benchmark !== null)
        assert.ok(Math.abs(at(attached.evidence.market.comparison) - fr.benchmark) < 0.001);
      if (p.workflow && p.idea) assert.ok(M.projection(p).annual.every((y) => y.count <= p.pilot.capacity));
    }
    assert.ok(!/undefined|NaN|Infinity/.test(JSON.stringify([fr, ar])));
    assert.equal(O.review({ ...attached, title: 'autre idée' }, 'fr', state).refs.length, 0);
    if (p.kind !== 'solar') assert.equal(fr.base, M.projection(p).npv);
    if (p.kind === 'takaful')
      assert.equal(M.projection(p).expected, (p.params.frequency * p.params.payout) / 100);
    if (p.idea) {
      const svg = M.emblem(M.identity(p), true);
      assert.match(svg, /<circle cx="50" cy="50" r="49.5"/);
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    }
  }
  assert.equal(JSON.stringify([state, studies]), original);
  const free = M.create('mobile', 'fr');
  free.params.price = 0;
  assert(O.review(free).flags.some((s) => s.includes('Tarif nul')));
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '../index.html'), 'utf8');
  assert.equal(html.match(/Mauritel \/ Mattel \/ Chinguitel/g).length, 2);
  assert.match(html, /موريتل \/ ماتل \/ شنقيتل/);
  console.log(
    '18 bilingual financial reviews, scenario isolation, 14 circular logos and three IoT carriers OK',
  );
}
