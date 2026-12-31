'use strict';
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const M = (global.ResearchModel = require('../atelier/model'));
require('../atelier/stories');
const template = require('../atelier/templates');
const { workbook } = require('../atelier/workbook');
const JSZip = require('../vendor/jszip.min.js');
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
    let state, proof, record, version, design;
    const editions = [];
    const call = async (path, method, args) => {
      if (path.startsWith('machroui_projects?')) return [{ id }];
      if (path.startsWith('machroui_designs')) {
        if (method === 'POST') {
          assert.equal(args.pid, id);
          design = { rev: 1, ...args };
        }
        if (method === 'PATCH') {
          if (!path.endsWith('&rev=eq.' + design.rev)) return [];
          Object.assign(design, args);
        }
        return design ? [design] : [];
      }
      if (path.startsWith('machroui_fields?')) {
        if (method === 'PATCH') Object.assign(state, args);
        return state ? [state] : [];
      }
      if (path.startsWith('machroui_editions?')) {
        const requested = new URLSearchParams(path.split('?')[1]).get('edition');
        if (requested === 'in.(1)') return [{ edition: 1, spec: editions[1] }];
        const v = Number(requested?.slice(3));
        return [{ spec: editions[v], replies: state.total }];
      }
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
        editions[state.edition] = version;
        proof = args.signature;
        return;
      }
      if (path === 'rpc/machroui_field_public')
        return state.enabled
          ? {
              code: state.code,
              edition: state.edition,
              spec: version,
              minutes: state.estimated_minutes,
              appearance: design?.appearance,
            }
          : null;
      if (path === 'rpc/machroui_field_submit') {
        assert.equal(args.signature, proof);
        assert(!JSON.stringify(args.sealed).includes('confidential'));
        record = { edition: state.edition, nonce: args.token, box: args.sealed };
        return 'ok';
      }
      assert.fail(path);
    };
    const style = (admin, body) => field(call, admin, id, { design: '1' }, body, keys);
    await assert.rejects(style(false, null), { code: 403 });
    const appearance = {
      motif: 'moon',
      palette: 'indigo',
      track: 'tiles',
      motion: false,
      ar: { heading: 'شكراً لكم' },
      fr: { welcome: slug },
    };
    await assert.rejects(style(false, { rev: 0, appearance }), { code: 403 });
    assert.equal((await style(true, null)).rev, 0);
    for (const bad of [
      null,
      { css: 'body{}' },
      { palette: 'constructor' },
      { track: 'url()' },
      { ar: { heading: 'x'.repeat(151) } },
      { fr: { logo: 'x' } },
      { percent: 0 },
    ])
      await assert.rejects(style(true, { rev: 0, appearance: bad }), { code: 400 });
    const firstDesign = await style(true, { rev: 0, appearance });
    assert.equal(firstDesign.rev, 1);
    assert.equal(state, undefined);
    const body = { spec, prior: 0, slug, enabled: true };
    await assert.rejects(field(call, false, id, {}, body, keys), { code: 403 });
    await field(call, true, id, {}, body, keys);
    const publicSpec = await respond(call, slug, null, keys);
    assert.equal(publicSpec.edition, 1);
    assert.equal(publicSpec.minutes, null);
    assert.deepEqual(publicSpec.appearance, firstDesign.appearance);
    assert.equal(publicSpec.appearance.fr.welcome, slug);
    const art = require('../atelier/survey-art');
    assert.equal(art.copy(slug, 'ar', publicSpec.appearance).heading, 'شكراً لكم');
    assert.equal(art.copy(slug, 'fr', publicSpec.appearance).heading, art.copy(slug, 'fr').heading);
    assert.equal((await style(true, { rev: 1, appearance: {} })).rev, 2);
    await assert.rejects(style(true, { rev: 1, appearance }), { code: 409 });
    assert.equal((await respond(call, slug, null, keys)).appearance.motif, 'plane');
    assert.equal(state.edition, 1);
    assert.equal(state.total, 0);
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
    const policy = (editAllowed, editUntil) =>
      field(
        call,
        true,
        id,
        {},
        {
          prior: 1,
          settings: { once: false, email: false, editAllowed, editUntil },
        },
        keys,
      );
    await assert.rejects(policy('yes', null), { code: 400 });
    await assert.rejects(policy(true, '2027-02-30T18:30:00.000Z'), { code: 400 });
    await policy(true, '2027-01-01T18:30:00.000Z');
    await setMinutes(true, 3);
    assert.equal(state.edit_until, '2027-01-01T18:30:00.000Z');
    await policy(false, null);
    assert.equal(state.edit_allowed, false);
    assert.equal(state.edit_until, null);
    const start = await respond(call, slug, { action: 'start', edition: 1, token: randomUUID() }, keys);
    assert(start.stamp && Number.isSafeInteger(start.ms));
    assert.equal((await respond(call, slug, null, keys)).minutes, 3);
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
    const updated = structuredClone(editions[1]);
    updated.questions.shift();
    updated.questions[0].fr += ' (clarification)';
    updated.questions.reverse();
    await field(call, false, id, {}, { prior: 1, spec: updated }, keys);
    await assert.rejects(respond(call, slug, ballot, keys), { code: 409 });
    assert.deepEqual((await field(call, true, id, { offset: '0', edition: '1' }, null, keys)).answers, [
      answers.slice(1),
    ]);
    for (const query of [{ history: '1' }, { edition: '1' }, { edition: '1', offset: '0', info: '1' }])
      await assert.rejects(field(call, false, id, query, null, keys), { code: 403 });
    state.total = 1;
    const active = await field(call, false, id, { results: '1', info: '1' }, null, keys);
    assert.equal(active.version, 2);
    assert.equal(active.replies, 1);
    assert.equal(active.spec.questions.length, 20);
    assert.deepEqual(active.first, { answers: [answers.slice(1).reverse()] });
    assert.equal(active.settings, undefined);
    if (p.kind === 'solar') {
      const read = (admin, more = {}) => field(call, admin, id, { market: '1', ...more }, null, keys);
      const result = await read(false);
      assert.deepEqual(await read(true), result);
      assert.equal(result.id, id);
      assert.equal(result.participants, active.total);
      assert.equal(result.questions.length, active.spec.questions.length);
      assert(!JSON.stringify(result).includes('confidential'));
      assert(!result.answers && !result.details && !result.settings);
      for (const [i, q] of result.questions.entries()) {
        assert.equal(q.id, active.spec.questions[i].uid);
        assert.equal(q.answered, 1);
      }
      const engine = require('../engine');
      const indicators = engine.computeMarketIndicators(result.questions, result.rows, result.participants);
      assert.equal(indicators.payg_interest_rate, 1);
      assert.equal(indicators.preferred_payment_code, 'daily');
      assert.equal(indicators.preferred_financing_months, 6);
      assert.equal(indicators.reference_monthly_price, 500);
      assert.equal(indicators.distributions.wallets.total, 1);
      assert.deepEqual(indicators.distributions.wallets.items.slice(0, 2).map((o) => o.pct), [100, 100]);
      const since = result.revision;
      const paged = async (path, ...args) => {
        if (!path.startsWith('machroui_returns?')) return call(path, ...args);
        const offset = Number(new URLSearchParams(path.split('?')[1]).get('offset'));
        return Array(Math.min(80, state.total - offset)).fill(record);
      };
      state.total = 163;
      const large = await field(paged, true, id, { market: '1', since }, null, keys);
      assert.equal(large.participants, 163);
      assert(large.questions.every((q) => q.answered === 163));
      state.total = 1;
      assert.deepEqual(await read(false, { since }), { id, revision: since, unchanged: true });
      state.edits = 1;
      const edited = await read(true, { since });
      assert.notEqual(edited.revision, since);
      assert.equal(edited.participants, 1);
      await assert.rejects(read(true, { edition: '1' }), { code: 400 });
      await assert.rejects(read(false, { info: '1' }), { code: 400 });
      await assert.rejects(field(async () => [], false, id, { market: '1' }, null, keys), { code: 403 });
    }
    assert.equal(editions[1].questions.length, 21);
    assert.equal(editions[1].questions[1].uid, editions[2].questions.at(-1).uid);
    assert.equal((await field(call, true, id, { edition: 1 }, null, keys)).spec.questions.length, 20);
    await assert.rejects(field(call, true, id, {}, body, keys), { code: 409 });
  }
  assert.equal(slugs.size, 18);
  const pair = (text) => ({ ar: text, fr: text });
  const questions = Array.from({ length: 60 }, (_, i) => ({
    ...pair('Q' + i),
    type: 'text',
    options: [],
  }));
  questions[0] = { ...pair('A&B'), type: 'multiple', options: [pair('نعم'), pair('Non')] };
  questions[1].type = 'number';
  const example = [
    [[1, 0], 0, '=123 & <x>', '0008'],
    [null, 2, null, undefined],
  ];
  for (const lang of ['ar', 'fr']) {
    const data = await workbook(JSZip, { name: pair('Test'), questions }, example, lang);
    const file = await JSZip.loadAsync(data, { checkCRC32: true });
    const read = (i) => file.file('xl/worksheets/sheet' + i + '.xml').async('string');
    const first = await read(1);
    assert(first.includes('rightToLeft="' + (lang === 'ar' ? '1' : '0') + '"'));
    assert(first.includes('autoFilter ref="A1:BI3"'));
    assert(first.includes('Non | نعم') && first.includes('A&amp;B'));
    assert(first.includes('=123 &amp; &lt;x&gt;') && !first.includes('<f>'));
    assert(first.includes('>0008</t>') && first.includes('<v>0</v>'));
    assert.match(await read(2), /r="C5"[^>]*><v>1<[/]v>/);
    assert.match(await read(3), /r="F2"[^>]*><v>1<[/]v>/);
  }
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
