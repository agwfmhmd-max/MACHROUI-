'use strict';
const assert = require('node:assert/strict');
const { credit } = require('./gateway-fixture');
const { read, policy, authorize, textModels, voiceModels } = require('../server/allowance');
const { endpoint } = require('../server/campus');
const { generate } = require('../server/generate');
const voice = require('../server/jury-voice');
const gateway = require('../server/gateway');
const { AUTH_USERS } = require('../site-config');
const assistant = require('../api/assistant');
const owner = AUTH_USERS.find((u) => u.admin);
const sample = { lang: 'fr', title: 'Solar', audience: 'Foyers', offer: 'Kit', problem: 'Électricité' };
const key = 'local-fixture';
async function run() {
  const before = global.fetch,
    prevKey = process.env.AI_GATEWAY_API_KEY,
    track = process.env.MACHROUI_TRACK;
  process.env.AI_GATEWAY_API_KEY = key;
  process.env.MACHROUI_TRACK = '1';
  let credits = credit(),
    metadata = 0,
    meter = 0,
    posts = 0,
    decision = 'pending',
    offline = false;
  const ticket = '00000000-0000-4000-8000-000000000001';
  const queue = async (path, method, data) => {
    assert.equal(path, 'rpc/machroui_review_ai');
    assert.equal(method, 'POST');
    if (data.command === 'count') return 1;
    if (data.command === 'queue') return { confirmed: false, rows: [] };
    if (data.command === 'request') {
      assert.equal(data.digest_key.length, 64);
      assert(!JSON.stringify(data).includes('Solar'));
      return data.grant_key ? decision : 'pending';
    }
    return true;
  };
  global.fetch = async (url, opt) => {
    if (url.endsWith('/auth/v1/user'))
      return Response.json({ email: owner.email, id: 'principal', email_confirmed_at: '2026-01-01' });
    if (url.includes('/rest/v1/rpc/machroui_review_ai'))
      return Response.json(await queue('rpc/machroui_review_ai', opt.method, JSON.parse(opt.body)));
    if (url.includes('/rest/v1/rpc/machroui_charge')) {
      meter++;
      return Response.json(true);
    }
    assert.equal(opt.redirect, 'error');
    assert.equal(opt.headers.Authorization, 'Bearer ' + key);
    if (opt.method === 'GET') {
      assert.equal(url, 'https://ai-gateway.vercel.sh/v1/credits');
      assert.equal(opt.cache, 'no-store');
      assert.equal(opt.body, undefined);
      metadata++;
      if (offline) throw Error('offline');
      return Response.json(credits);
    }
    posts++;
    if (credits.declined) return new Response(null, { status: 402 });
    assert.equal(url, 'https://ai-gateway.vercel.sh/v1/chat/completions');
    return Response.json({ choices: [{ message: { content: '{}' } }] });
  };
  const res = {
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    json(d) {
      this.data = d;
    },
  };
  const invoke = (body) =>
    assistant({ method: 'POST', headers: { authorization: 'Bearer fixture' }, body }, res);
  const dashboard = (admin, data = {}) =>
    endpoint(queue, { admin }, { action: 'credits', feature: 'usage', ...data });
  const blocked = async () => {
    const p = policy(queue, sample, sample);
    await assert.rejects(generate(sample, false, p), { code: 402 });
    await assert.rejects(voice.generate({ action: 'speak', text: 'test', voice: 'echo' }, p), { code: 402 });
    await assert.rejects(voice.generate({ action: 'transcribe', lang: 'fr', audio: 'private' }, p), {
      code: 402,
    });
  };
  try {
    await assert.rejects(dashboard(false), { code: 403 });
    assert.equal(metadata, 0);
    await assert.rejects(dashboard(false, { action: 'pending' }), { code: 403 });
    assert.deepEqual(await dashboard(true, { action: 'pending' }), { count: 1 });
    const d = await dashboard(true);
    assert.equal(d.balance, 4.12);
    assert.equal(d.used, 0.88);
    assert.equal(d.state, 'unconfirmed');
    const approve = { action: 'decide', decision: 'approve', ticket, stamp: d.stamp, checked: true };
    await assert.rejects(dashboard(false, approve), { code: 403 });
    await assert.rejects(dashboard(true, { ...approve, checked: false }), { code: 409 });
    assert.deepEqual(await dashboard(true, approve), { ok: true });
    const token_pass = { remaining: '64.10', resets_at: '2027-02-01T00:00:00Z', window: null };
    credits = { ...credit(), token_pass };
    const withPass = await dashboard(true);
    assert.equal(withPass.balance, d.balance);
    assert.equal(withPass.stamp, d.stamp);
    assert.equal(withPass.separatePass, true);
    assert.equal(withPass.state, 'unconfirmed');
    assert(!JSON.stringify(withPass).includes(token_pass.remaining));
    await blocked();
    await assert.rejects(
      dashboard(false, { action: 'decide', decision: 'free', stamp: d.stamp, checked: true }),
      { code: 403 },
    );
    decision = 'free';
    for (const model of [...textModels, ...Object.values(voiceModels)]) {
      await authorize(key, model, policy(queue, sample, sample));
    }
    await assert.rejects(authorize(key, 'zai/glm-5.4', policy(queue, sample, sample)), { code: 402 });
    credits = { ...credit(), balance: '0', token_pass };
    await blocked();
    await assert.rejects(dashboard(true, approve), { code: 409 });
    decision = 'once';
    await blocked();
    decision = 'pending';
    credits = { ...credit(), balance: '4.01', total_used: '0.99' };
    assert.equal((await read(key)).key, d.stamp);
    credits = { ...credit(), balance: '4.32' };
    await assert.rejects(dashboard(true, approve), { code: 409 });
    await blocked();
    decision = 'rejected';
    await blocked();
    decision = 'free';
    for (const data of [
      { balance: '0' },
      { balance: '-1' },
      { balance: '12' },
      { balance: 'NaN' },
      { balance: null },
      { total_used: null },
      { token_pass: { remaining: 'unavailable' } },
      { token_pass: { remaining: '45' }, balance: null },
    ]) {
      credits = { ...credit(), ...data };
      await blocked();
    }
    credits = credit();
    offline = true;
    await blocked();
    offline = false;
    decision = 'pending';
    await invoke({ ...sample, offerDevice: true, tier: 'free', approved: true });
    assert.equal(res.code, 402);
    assert.equal(res.data.review, 'pending');
    assert(res.data.deviceTask.contract && !JSON.stringify(res.data).includes(key));
    const draft = {
      objective: 'Objectif',
      method: 'Méthode',
      technical: 'Technique',
      risk: 'Risque',
      budget: 'Budget ?',
      feedback: 'Avis ?',
    };
    for (const k of ['need', 'demand', 'access', 'barrier']) draft[k] = { question: k + ' ?', indicator: k };
    const count = metadata;
    await invoke({ ...sample, deviceOutput: JSON.stringify(draft) });
    assert.equal(res.code, 200);
    assert.deepEqual(res.data.draft, draft);
    assert.equal(metadata, count);
    assert.equal(posts, 0);
    assert.equal(meter, 0);
    decision = 'once';
    await invoke(sample);
    assert.equal(posts, 1, 'no fallback after a paid attempt');
    assert.equal(meter, 1);
    decision = 'free';
    await gateway.json({
      token: key,
      policy: policy(queue, sample, sample),
      model: textModels[0],
      brief: sample,
      timeout: 1500,
    });
    assert.equal(posts, 2);
    credits = { ...credit(), declined: true };
    await invoke(sample);
    assert.equal(res.code, 402);
    assert.equal(res.data.review, 'pending');
    await assert.rejects(
      voice.generate({ action: 'speak', text: 'fixture', voice: 'echo' }, policy(queue, sample, sample)),
      { code: 402, review: 'pending' },
    );
    assert.equal(posts, 4);
    console.log(
      'Free grant change, no funds, offline, owner approval, single retry, local validation and private meter passed',
    );
  } finally {
    global.fetch = before;
    if (prevKey === undefined) delete process.env.AI_GATEWAY_API_KEY;
    else process.env.AI_GATEWAY_API_KEY = prevKey;
    if (track === undefined) delete process.env.MACHROUI_TRACK;
    else process.env.MACHROUI_TRACK = track;
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
