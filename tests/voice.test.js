'use strict';
const assert = require('node:assert/strict');
const service = require('../server/jury-voice');
const api = require('../api/assistant');
const config = require('../site-config');
const roles = ['finance', 'bank', 'investor', 'marketing', 'insurance', 'student'];
const projectId = 'project-test';
const speech = {
  mode: 'jury-voice',
  projectId,
  lang: 'ar',
  action: 'speak',
  role: 'bank',
  text: 'كيف تموّل المشروع؟',
};
const encoded = (header) => Buffer.concat([Buffer.from(header), Buffer.alloc(120)]).toString('base64');
const clip = { mediaType: 'audio/mpeg', audio: encoded('ID3') };
const input = { mode: 'jury-voice', projectId, lang: 'fr', action: 'transcribe', ...clip };
const { brief } = service;
assert.equal(new Set(roles.map((role) => brief({ ...speech, role }).voice)).size, 6);
for (const patch of [
  { role: 'constructor' },
  { role: 'unknown' },
  { text: '' },
  { text: 'a'.repeat(1201) },
  { lang: 'en' },
  { action: 'edit' },
])
  assert.equal(brief({ ...speech, ...patch }), null);
for (const patch of [
  { mediaType: 'audio/wav' },
  { mediaType: 'image/png' },
  { audio: 'aaa=' },
  { audio: clip.audio + '!!!=' },
  { audio: encoded('text') },
  { audio: 'A'.repeat(4000004) },
])
  assert.equal(brief({ ...input, ...patch }), null);
for (const [mediaType, header] of [
  ['audio/webm', [26, 69, 223, 163]],
  ['audio/mp4', '....ftyp'],
  ['audio/ogg', 'OggS'],
  ['audio/wav', 'RIFF....WAVE'],
])
  assert.ok(brief({ ...input, mediaType, audio: encoded(header) }));

async function invoke(body, auth = true) {
  const result = {};
  await api(
    { method: 'POST', body, headers: auth ? { authorization: 'Bearer unit' } : {} },
    {
      setHeader(k, v) {
        result[k] = v;
      },
      status(code) {
        result.code = code;
        return this;
      },
      json(data) {
        result.data = data;
      },
    },
  );
  assert.equal(result['Cache-Control'], 'private, no-store');
  return result;
}
async function run() {
  const member = config.AUTH_USERS.find((u) => !u.admin);
  let actor = member,
    grants = [],
    revoke = false,
    calls = 0;
  const original = global.fetch;
  process.env.AI_GATEWAY_API_KEY = 'test';
  global.fetch = async (url, opt) => {
    const check = require('./gateway-fixture').lookup(url);
    if (check) return check;
    if (url.endsWith('/auth/v1/user'))
      return Response.json({
        email: actor.email,
        id: actor.admin ? 'admin' : 'member',
        email_confirmed_at: '2026-05-01',
      });
    if (url.includes('/rest/v1/machroui_tools?')) return Response.json(grants);
    if (url.includes('/rest/v1/machroui_projects?'))
      return Response.json(url.endsWith('&id=eq.' + projectId) ? [{ id: projectId }] : []);
    calls++;
    if (revoke) grants = [];
    const payload = JSON.parse(opt.body);
    if (url.endsWith('/speech-model')) {
      assert.deepEqual(payload, { voice: 'echo', text: speech.text, outputFormat: 'mp3' });
      return Response.json(clip);
    }
    assert.ok(url.endsWith('/transcription-model'));
    assert.deepEqual(payload, { ...clip, providerOptions: { openai: { language: 'fr' } } });
    return Response.json({ text: ' Ma réponse. ' });
  };
  try {
    assert.equal((await invoke(speech, false)).code, 401);
    assert.equal((await invoke({ ...input, audio: 'not audio' })).code, 400);
    assert.equal((await invoke(speech)).code, 403);
    grants = [{ feature: 'defense', member: '*' }];
    assert.equal((await invoke(input)).code, 403);
    grants = [{ feature: 'jury', member: member.email }];
    assert.equal((await invoke({ ...speech, projectId: 'other-project' })).code, 403);
    assert.equal(calls, 0);
    assert.deepEqual((await invoke({ ...speech, identity: 'private' })).data, clip);
    assert.deepEqual((await invoke({ ...input, context: 'private' })).data, { text: 'Ma réponse.' });
    revoke = true;
    const blocked = await invoke(input);
    assert.equal(blocked.code, 403);
    assert.deepEqual(blocked.data, { error: 'scope' });
    revoke = false;
    grants = [{ feature: 'jury', member: '*' }];
    for (let i = 2; i < 8; i++) assert.equal((await invoke(input)).code, 200);
    assert.equal((await invoke(input)).code, 429);
    for (let i = 1; i < 20; i++) assert.equal((await invoke(speech)).code, 200);
    assert.equal((await invoke(speech)).code, 429);
    grants = [];
    actor = config.AUTH_USERS.find((u) => u.admin);
    assert.equal((await invoke(speech)).code, 200);
    assert.equal(calls, 29);
    actor = member;
    grants = [{ feature: 'jury', member: member.email }];
    for (let i = 0; i < 5; i++) assert.equal((await invoke({ ...input, turn: 'follow' })).code, 200);
    assert.equal((await invoke({ ...input, turn: 'follow' })).code, 429);
    assert.equal((await invoke(input)).code, 429);
  } finally {
    global.fetch = original;
  }
  console.log(
    'Jury audio: 6 roles, 5 formats, authorization, revocation, isolation and independent limits OK',
  );
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
