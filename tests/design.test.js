'use strict';
const assert = require('node:assert/strict');
const config = require('../site-config');
const api = require('../api/assistant');
const art = require('../atelier/survey-art');
const { brief } = require('../server/survey-design');
const { field } = require('../server/field');

const example = {
  lang: 'ar',
  description: '  شمس ذهبية وموج  ',
  captions: false,
  mode: 'survey-design',
  email: 'private@example.invalid',
  answers: ['private'],
  questions: ['private'],
  current: { motif: 'sail', ar: { intro: 'private' }, fr: { welcome: 'private' } },
};
const layer = { d: 'M45 30 A20 20 0 1 0 85 30 A20 20 0 1 0 45 30Z', color: '#fffed2', width: 0 };
const sample = {
  name: 'نور',
  start: '#031726',
  end: '#113355',
  accent: '#ABCDEF',
  pattern: 'clean',
  track: 'line',
  percent: false,
  motion: true,
  layers: [layer, { d: 'M10 51 Q40 42 68 51 T130 51', color: '#80efdd', width: 3 }],
};
const labels = (value) =>
  Object.fromEntries(['welcome', 'early', 'quarter', 'half', 'end', 'last', 'review'].map((k) => [k, value]));
const broken = { ...layer, d: 'M0 0L20 30" onload="bad()' };
async function run() {
  for (const invalid of [
    { description: '' },
    { description: ' ' },
    { description: 'a'.repeat(901) },
    { lang: 'x' },
    { captions: 'yes' },
    { current: { layers: [broken] } },
  ])
    assert.equal(brief({ ...example, ...invalid }), null);
  assert.equal(brief(example).description, 'شمس ذهبية وموج');
  assert(!JSON.stringify(brief(example)).includes('private'));
  for (const invalid of [
    { tones: ['url(x)', '#ffffff', '#ffffff'] },
    { pattern: 'url(x)' },
    { layers: Array(17).fill(layer) },
    { layers: [] },
    ...[
      broken,
      { ...layer, d: 'M20 10 Q25' },
      { ...layer, color: 'url(x)' },
      { ...layer, width: 12 },
      { ...layer, style: 'x' },
    ].map((item) => ({ layers: [item] })),
  ]) {
    assert(!art.valid(invalid));
    assert.equal(art.normalize(invalid).layers, undefined);
  }
  assert.equal(art.drawing([broken]), '');
  const oldFetch = global.fetch,
    oldKey = process.env.AI_GATEWAY_API_KEY;
  process.env.AI_GATEWAY_API_KEY = 'fake';
  const models = [];
  let answer = sample,
    actor,
    failOnce = false;
  global.fetch = async (url, options) => {
    const check = require('./gateway-fixture').lookup(url);
    if (check) return check;
    if (url.endsWith('/auth/v1/user')) {
      const account = config.AUTH_USERS.find((u) => !!u.admin === actor);
      return Response.json({ email: account.email, id: 'local-user', email_confirmed_at: '2026-01-01' });
    }
    assert.equal(url, 'https://ai-gateway.vercel.sh/v1/chat/completions');
    const { model, response_format, messages } = JSON.parse(options.body);
    assert.equal(response_format.json_schema.name, 'survey_design');
    assert(!JSON.stringify(messages).includes('private'));
    models.push(model);
    const content = JSON.stringify(failOnce ? { ...sample, layers: [broken] } : answer);
    failOnce = false;
    return Response.json({ choices: [{ message: { content } }] });
  };
  async function request(admin, body) {
    actor = admin;
    const result = {};
    await api(
      { method: 'POST', headers: admin === null ? {} : { authorization: 'Bearer mock' }, body },
      {
        setHeader() {},
        status(code) {
          result.code = code;
          return this;
        },
        json(data) {
          result.data = data;
        },
      },
    );
    return result;
  }
  try {
    assert.equal((await request(null, example)).code, 401);
    assert.equal((await request(false, example)).code, 403);
    assert.equal((await request(true, { ...example, description: '' })).code, 400);
    assert.equal(models.length, 0);
    failOnce = true;
    const response = await request(true, example);
    assert.equal(response.code, 200);
    assert.equal(new Set(models).size, 2);
    const { design } = response.data.proposal;
    assert(!design.ar && !design.fr);
    assert.equal(art.normalize(design).percent, false);
    assert.match(art.drawing(design.layers), /stroke-width="3"/);
    assert.match(art.background(design, 'ar'), /--mr-accent:#ABCDEF/);
    answer = { ...sample, ar: { ...labels('أهلاً بك'), heading: 'unused' }, fr: labels('Bienvenue') };
    const refined = await request(true, { ...example, current: design, lang: 'fr', captions: true });
    assert.equal(refined.code, 200);
    assert.deepEqual(refined.data.proposal.design.ar, labels('أهلاً بك'));
    const call = async (path, method, data) => {
      if (path.startsWith('machroui_projects?')) return [{ id: 'project' }];
      if (path.startsWith('machroui_fields?')) return [];
      assert.equal(path, 'machroui_designs');
      assert.equal(method, 'POST');
      assert.deepEqual(data.appearance.layers, sample.layers);
      assert(!JSON.stringify(data).includes('description'));
      return [{ rev: 1 }];
    };
    const write = (appearance) => field(call, true, 'project', { design: '1' }, { appearance, rev: 0 });
    await assert.rejects(write({ ...design, layers: [broken] }), { code: 400 });
    assert.equal((await write(design)).rev, 1);
    console.log(
      'AI survey designs: admin scope, input isolation, safe artwork, fallback, bilingual refinements and approval OK',
    );
  } finally {
    global.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
    else process.env.AI_GATEWAY_API_KEY = oldKey;
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
