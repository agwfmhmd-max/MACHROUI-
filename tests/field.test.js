'use strict';
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const M = (global.ResearchModel = require('../atelier/model'));
require('../atelier/stories');
const template = require('../atelier/templates');
const { field, respond, validate } = require('../server/field');
const projects = [
  ...Object.keys(M.presets).map((k) => M.create(k, 'fr')),
  M.create('custom', 'fr', {
    title: 'Collecte et recyclage des déchets plastiques',
    audience: 'Ménages',
    problem: 'Déchets',
    offer: 'Collecte',
  }),
  ...require('../server/ideas')
    .missing([], [])
    .map((r) => r.study),
];
async function run() {
  const slugs = new Set();
  global.window = {};
  require('../atelier/plots');
  const plots = window.MrPlots;
  const fr = (f) => f;
  const choices = [
    ['A', 2],
    ['B', 1],
  ];
  assert.match(plots.split(choices, 3, fr), /66.7%/);
  assert.match(plots.split(choices, 3, fr), /<circle/);
  assert(!plots.split(choices, 2, fr, true).includes('<circle'));
  assert.match(plots.histogram([0, 0, 0], fr, 'fr'), /100%/);
  assert.equal(plots.histogram([1, 2, 3, 4, 5, 6], fr, 'fr').match(/class="mr-col"/g).length, 5);
  delete global.window;
  for (const p of projects) {
    const { slug, spec } = template(p);
    slugs.add(slug);
    assert.equal(validate(spec).questions.length, 21);
    const id = 'test-' + slug,
      key = randomBytes(32),
      keys = async () => key;
    let state, proof, record, version;
    const call = async (path, method, args) => {
      if (path.startsWith('machroui_projects?')) return [{ id }];
      if (path.startsWith('machroui_fields?')) {
        if (method === 'PATCH') Object.assign(state, args);
        return state ? [state] : [];
      }
      if (path.startsWith('machroui_editions?')) return [{ spec: version, replies: state.total }];
      if (path.startsWith('machroui_returns?')) return [record];
      if (path === 'rpc/machroui_field_edit') {
        state = {
          edition: args.prior + 1,
          code: args.link,
          slug: args.handle,
          enabled: args.visibility ?? state.enabled,
          total: 0,
        };
        version = args.snapshot;
        proof = args.signature;
        return;
      }
      if (path === 'rpc/machroui_field_public')
        return state.enabled
          ? { code: state.code, edition: state.edition, spec: version, minutes: state.estimated_minutes }
          : null;
      if (path === 'rpc/machroui_field_submit') {
        assert.equal(args.signature, proof);
        assert(!JSON.stringify(args.sealed).includes('confidential'));
        record = { nonce: args.token, box: args.sealed };
        return 'ok';
      }
      assert.fail(path);
    };
    const body = { spec, prior: 0, slug, enabled: true };
    await assert.rejects(field(call, false, id, {}, body, keys), { code: 403 });
    await field(call, true, id, {}, body, keys);
    const publicSpec = await respond(call, slug, null, keys);
    assert.equal(publicSpec.edition, 1);
    assert.equal(publicSpec.minutes, null);
    const setMinutes = (admin, minutes) =>
      field(
        call,
        admin,
        id,
        {},
        {
          prior: 1,
          settings: { once: false, email: false, minutes },
        },
        keys,
      );
    await assert.rejects(setMinutes(false, 3), { code: 403 });
    for (const invalid of [0, -1, 1.5, 32768, '3', true])
      await assert.rejects(setMinutes(true, invalid), { code: 400 });
    await setMinutes(true, 2);
    await setMinutes(true, undefined);
    assert.equal((await respond(call, slug, null, keys)).minutes, 2);
    assert.equal((await field(call, true, id, {}, null, keys)).settings.minutes, 2);
    assert.equal((await field(call, false, id, {}, null, keys)).settings, undefined);
    assert.equal(state.edition, 1);
    await setMinutes(true, null);
    assert.equal((await respond(call, slug, null, keys)).minutes, null);
    assert(!publicSpec.code && !publicSpec.proof);
    const answers = spec.questions.map(
      (q) => ({ single: 0, multiple: [0, 1], text: 'confidential', number: 23 })[q.type],
    );
    const ballot = { answers, token: randomUUID(), edition: 1 };
    for (const patch of [
      { edition: 0 },
      { consent: false },
      { answers: [] },
      { answers: answers.map(() => null) },
      { answers: answers.map(() => -1) },
    ])
      await assert.rejects(respond(call, slug, { ...ballot, ...patch }, keys));
    await respond(call, slug, ballot, keys);
    assert.deepEqual((await field(call, false, id, { offset: '0' }, null, keys)).answers, [answers]);
    await field(
      call,
      false,
      id,
      {},
      { prior: 1, spec: { ...spec, questions: spec.questions.slice(1) } },
      keys,
    );
    await assert.rejects(respond(call, slug, ballot, keys), { code: 409 });
    assert.deepEqual((await field(call, true, id, { offset: '0', edition: '1' }, null, keys)).answers, [
      answers,
    ]);
    await assert.rejects(field(call, true, id, {}, body, keys), { code: 409 });
  }
  assert.equal(slugs.size, 18);
  const { publicTeam, documentSettings } = require('../server/field');
  const people = await publicTeam(async () => [
    { id: 'p', active: true, name_ar: 'عضو', image_url: 'https://example.invalid/image', email: 'private' },
    { id: 'hidden', active: false, name_ar: 'other' },
  ]);
  assert.equal(people.length, 1);
  assert(!people[0].image_url && !('email' in people[0]));
  const settings = {
    size: 12,
    line: 1.5,
    align: 'both',
    mentor: 'Dr A',
    word: 'a',
    ppt: 'b',
    pages: true,
    slides: false,
  };
  assert.deepEqual(documentSettings(settings), settings);
  assert.throws(() => documentSettings({ ...settings, align: 'invalid' }));
  assert.throws(() => documentSettings({ ...settings, size: -1 }));
  const links = new Set();
  for (const title of [
    'Cabinet médical',
    'Transport de colis',
    'مركز استشارات',
    'Plateforme de formation',
    'Atelier de production',
  ]) {
    const p = M.create('custom', 'fr', { title, problem: 'Obstacle', offer: 'Offre', audience: 'Public' });
    const { slug, spec } = template(p);
    assert(!slug.includes('undefined') && /^[a-z0-9-]+$/.test(slug));
    links.add(slug);
    assert.equal(validate(spec).questions.length, 21);
    assert.deepEqual(validate({ ...spec, teamIds: ['a', 'b'] }).teamIds, ['a', 'b']);
    assert(M.simulator(p).steps.length >= 3);
  }
  assert.equal(links.size, 5);
  console.log('18 bilingual surveys, 378 questions, encrypted submissions, editions and assignments OK');
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
