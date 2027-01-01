'use strict';
const assert = require('node:assert/strict');
const { freeAccount, credit } = require('./gateway-fixture');
const { read, textModels, voiceModels } = require('../server/allowance');
const { endpoint } = require('../server/campus');
const { generate } = require('../server/generate');
const voice = require('../server/jury-voice');
const { AUTH_USERS } = require('../site-config');
const assistant = require('../api/assistant');
const gateway = require('../server/gateway');
const sample = { lang: 'fr', title: 'Solar', audience: 'Foyers', offer: 'Kit', problem: 'Électricité' };
const owner = AUTH_USERS.find((u) => u.admin);
const url = 'https://ai-gateway.vercel.sh/';
async function run() {
  const track = process.env.MACHROUI_TRACK;
  process.env.MACHROUI_TRACK = '1';
  const before = global.fetch,
    key = process.env.AI_GATEWAY_API_KEY;
  process.env.AI_GATEWAY_API_KEY = 'local-fixture';
  let account,
    credits,
    checks = 0,
    posts = [],
    offline = false;
  function reset() {
    account = freeAccount();
    credits = credit();
    offline = false;
    posts = [];
  }
  global.fetch = async (path, options) => {
    if (path.endsWith('/auth/v1/user'))
      return Response.json({ email: owner.email, id: 'admin', email_confirmed_at: '2026-01-01' });
    assert(
      !path.includes('/rest/v1/rpc/machroui_charge'),
      'A blocked operation must not use a daily reservation',
    );
    assert.ok(path.startsWith(url));
    assert.equal(options.headers.Authorization, 'Bearer local-fixture');
    assert.equal(options.redirect, 'error');
    if (options.method === 'GET') {
      assert.equal(options.cache, 'no-store');
      assert.equal(options.body, undefined);
      checks++;
      if (offline) throw Error('offline');
      if (path === url + 'v1/credits') return Response.json(credits);
      assert.equal(path, url + 'v1/models?include_availability');
      return Response.json(account);
    }
    const model = options.headers['ai-model-id'] || JSON.parse(options.body).model;
    posts.push(model);
    return Response.json({ choices: [{ message: { content: '{}' } }] });
  };
  const status = (admin) => endpoint(null, { admin }, { feature: 'usage', action: 'credits' });
  const chat = () =>
    gateway.json({ token: 'local-fixture', model: textModels[0], brief: sample, timeout: 2500 });
  try {
    reset();
    await assert.rejects(status(false), { code: 403 });
    assert.equal(checks, 0);
    assert.deepEqual(await status(true), {
      balance: 4.12,
      used: 0.88,
      state: 'free',
      models: [...textModels, ...Object.values(voiceModels)],
    });
    assert.equal(posts.length, 0);
    await chat();
    assert.deepEqual(posts, [textModels[0]]);
    for (const change of [
      () => (credits.balance = '0'),
      () => (credits.balance = '-0.005'),
      () => (credits.balance = '7'),
      () => (credits.balance = 'NaN'),
      () => (credits.balance = null),
      () => (credits.token_pass = { remaining: '0.2' }),
      () => account.data.pop(),
      () => (account.data.at(-1).model_eligibility.reason = 'restricted_by_owner'),
      () => (account.data.at(-1).model_eligibility.reason = 'not_free_tier'),
      () => (account.request_context_availability.http.status = 'unknown'),
      () => (account.request_context_availability.http.status = 'unavailable'),
      () => account.data.forEach((x) => (x.model_eligibility.status = 'unknown')),
      () => (account = null),
      () => (offline = true),
    ]) {
      reset();
      change();
      await assert.rejects(generate(sample), { code: 402 });
      await assert.rejects(voice.generate({ action: 'speak', text: 'test', voice: 'echo' }), { code: 402 });
      await assert.rejects(voice.generate({ action: 'transcribe', lang: 'fr', audio: 'private-clip' }), {
        code: 402,
      });
      assert.deepEqual(posts, []);
    }
    reset();
    account.data.find((r) => r.id === voiceModels.speak).model_eligibility.status = 'unknown';
    await assert.rejects(voice.generate({ action: 'speak', text: 'test' }), { code: 402 });
    assert.deepEqual(posts, []);
    reset();
    account.data.shift();
    await assert.rejects(generate(sample), /format/);
    assert.deepEqual(posts, [textModels[1]]);
    reset();
    credits.balance = '0';
    const res = {
      setHeader() {},
      status(s) {
        this.code = s;
        return this;
      },
      json(d) {
        this.data = d;
      },
    };
    await assistant(
      {
        method: 'POST',
        headers: { authorization: 'Bearer fixture' },
        body: { ...sample, free: true, credits: { balance: 4 }, tier: 'free' },
      },
      res,
    );
    assert.equal(res.code, 402);
    assert.deepEqual(res.data, { error: 'free_only' });
    assert.deepEqual(posts, []);
    assert.equal((await read('local-fixture')).state, 'empty');
    console.log('Free-only controls: text, voice, retry, meter isolation and blocked POST checks passed');
  } finally {
    global.fetch = before;
    if (track === undefined) delete process.env.MACHROUI_TRACK;
    else process.env.MACHROUI_TRACK = track;
    if (key === undefined) delete process.env.AI_GATEWAY_API_KEY;
    else process.env.AI_GATEWAY_API_KEY = key;
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
