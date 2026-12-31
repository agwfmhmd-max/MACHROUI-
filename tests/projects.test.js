'use strict';
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { projects } = require('../server/projects');
const M = require('../atelier/model');
const config = require('../site-config');
const [owner, one, two] = config.AUTH_USERS.map((u) => ({ ...u, id: randomUUID() }));
const key = randomBytes(32);
const store = new Map(),
  links = new Map();
let migrated = 0;
const legacy = [
  { id: 'preset-takaful-fr', rev: 7, study: M.create('takaful', 'fr') },
  { id: 'preset-mobile-fr', rev: 1, study: M.create('mobile', 'fr') },
];
const run = (user, body) =>
  projects(user, 'test', body, {
    keyFor: async (id) => {
      assert.equal(id, owner.id);
      return key;
    },
    legacy: async () => {
      migrated++;
      return legacy;
    },
    call: async (path, method = 'GET', data) => {
      const [name, query] = path.split('?');
      if (name === 'machroui_forms') return [];
      if (name === 'rpc/machroui_save' || name === 'rpc/machroui_save_checked') {
        for (const { prior, ...r } of data.batch) {
          assert.equal(prior, store.get(r.id)?.rev || 0);
          store.set(r.id, { ...r, owner_id: owner.id, expires_at: null });
        }
      } else if (name === 'machroui_assignments') {
        if (method === 'GET')
          return Array.from(links.values()).filter((a) => user.admin || a.member === user.email);
        if (method === 'POST') links.set(data.member, data);
        if (method === 'DELETE') links.delete(new URLSearchParams(query).get('member').slice(3));
      } else {
        if (method === 'GET')
          return Array.from(store.values()).filter(
            (r) => user.admin || (!r.expires_at && r.id === links.get(user.email)?.project_id),
          );
        const id = new URLSearchParams(query).get('id').slice(3);
        store.get(id).expires_at = data.expires_at ? new Date(Date.now() + 86400000).toISOString() : null;
        if (data.expires_at) for (const [k, v] of links) if (v.project_id === id) links.delete(k);
        return [{ id }];
      }
    },
  });
(async () => {
  assert.deepEqual((await run(one)).rows, []);
  assert.deepEqual((await run(owner)).rows, legacy);
  assert(!JSON.stringify([...store.values()]).includes(legacy[0].study.name));
  const id = legacy[0].id;
  await run(owner, { action: 'assign', member: one.name, id });
  assert.deepEqual((await run(one)).rows, [legacy[0]]);
  assert.deepEqual((await run(two)).rows, []);
  await assert.rejects(run(one, { action: 'trash', id, rev: 7 }), { code: 403 });
  await assert.rejects(run(one, { changes: [legacy[1]] }), { code: 403 });
  const change = structuredClone(legacy[0]);
  Object.assign(change.study, { plan: { shock: 19, working: 33120 }, strategy: { pest0: 'Test' } });
  await run(one, { changes: [change] });
  await assert.rejects(run(owner, { changes: [legacy[0]] }), { code: 409 });
  const updated = (await run(owner)).rows[0];
  assert.deepEqual(updated.study, change.study);
  assert.equal(M.scenarios(updated.study)[1].npv, M.scenarios(change.study)[1].npv);
  const trash = await run(owner, { action: 'trash', id, rev: 8 });
  assert.deepEqual(trash.rows, [legacy[1]]);
  assert.equal(trash.trash[0].name, change.study.name);
  assert.deepEqual((await run(one)).rows, []);
  await assert.rejects(run(owner, { changes: [{ ...change, rev: 0 }] }), { code: 409 });
  assert.deepEqual((await run(owner, { action: 'restore', id, rev: 8 })).rows[0], updated);
  await run(owner, { action: 'trash', id, rev: 8 });
  store.get(id).expires_at = '2020-01-01T00:00:00Z';
  await assert.rejects(run(owner, { action: 'restore', id, rev: 8 }), { code: 409 });
  store.get(id).payload = null;
  assert.deepEqual((await run(owner)).removed, [id]);
  assert.equal(migrated, 1);
  await assert.rejects(run(one, { action: 'catalog' }), { code: 403 });
  const catalog = await run(owner, { action: 'catalog' });
  assert.equal(catalog.rows.length, 15);
  const added = catalog.rows.slice(1);
  assert.ok(added.every(({ study: p }) => M.valid(p) && !p.answers.length && p.sources.includes('https://')));
  assert.equal(new Set(added.map(({ study: p }) => M.labelsFor(p, 'ar').title)).size, 14);
  assert.equal(new Set(added.map(({ study: p }) => M.emblem(M.identity(p)))).size, 14);
  assert.equal(new Set(added.map(({ study: p }) => M.simulator(p).steps.join())).size, 14);
  for (const { study: p } of added) {
    assert.ok(Number.isFinite(M.projection(p).npv));
    assert.equal(M.labelsFor(p, 'fr').title, p.title);
    assert.ok(M.valid({ ...p, simulation: { ...M.simulator(p).values, stage: 1 } }));
  }
  const first = added[0];
  const translated = { ...first.study, title: first.study.idea.arTitle };
  assert.equal(require('../server/ideas').missing([], [{ study: translated }]).length, 13);
  assert.deepEqual((await run(owner, { action: 'catalog' })).rows, catalog.rows);
  await run(owner, { action: 'trash', id: first.id, rev: 1 });
  assert.equal((await run(owner, { action: 'catalog' })).rows.length, 14);
  assert.deepEqual((await run(one)).rows, []);
  await run(owner, { action: 'assign', id: added[1].id, member: one.name });
  assert.deepEqual((await run(one)).rows, [added[1]]);
  // Two people assigned to the same project can use the same named sets after collection.
  const sample = structuredClone(added[1]);
  const baseQuestions = structuredClone(sample.study.questions);
  sample.study.answers = [baseQuestions.map((q) => (q.type === 'binary' ? 1 : null))];
  await run(one, { changes: [sample] });
  const draft = (await run(one)).rows[0];
  draft.study.marketSets = [
    {
      name: 'Test A',
      note: 'Pilot',
      indicators: [{ index: 0, question: baseQuestions[0].q, label: 'Demand', threshold: 68 }],
    },
  ];
  draft.study.financialSets = [{ name: 'Plan A', params: draft.study.params, plan: M.plan(draft.study) }];
  await run(one, { changes: [draft] });
  assert.deepEqual((await run(two)).rows, []);
  await run(owner, { action: 'assign', id: sample.id, member: two.name });
  const shared = (await run(two)).rows[0];
  assert.deepEqual(shared.study.questions, baseQuestions);
  assert.deepEqual(shared.study.answers, sample.study.answers);
  assert.equal(M.withHypotheses(shared.study).questions[0].threshold, 68);
  assert.equal(shared.study.financialSets[0].name, 'Plan A');
  shared.study.marketSets[0].indicators[0].threshold = 75;
  await run(two, { changes: [shared] });
  assert.equal(M.withHypotheses((await run(one)).rows[0].study).questions[0].threshold, 75);
  await assert.rejects(run(one, { changes: [draft] }), { code: 409 });
  const bad = structuredClone(shared.study);
  bad.marketSets[0].indicators[0].threshold = 101;
  assert(!M.valid(bad));
  assert(
    !M.valid({ ...shared.study, financialSets: [{ name: 'bad', plan: { shock: -5 }, params: bad.params }] }),
  );
  console.log(
    '14 ideas, signed-in administrator, translations, idempotence, simulation, trash and access OK',
  );
  console.log('Encrypted project migration, member isolation, revisions, recovery and expiry OK');
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

// The owner is renamed in place. No display label is an authorization claim.
{
  const admin = config.AUTH_USERS.filter((u) => u.admin);
  assert.equal(admin.length, 1);
  assert.equal(admin[0].name, 'MDA-Dv');
  for (const label of ['MDA', 'Encadrement']) {
    const account = config.AUTH_USERS.find((u) => u.name === label);
    assert.ok(account && !account.admin && account.email !== admin[0].email);
  }
  assert.equal(new Set(config.AUTH_USERS.map((u) => u.email)).size, config.AUTH_USERS.length);
  assert.equal(new Set(config.AUTH_USERS.map((u) => u.name)).size, config.AUTH_USERS.length);
}
