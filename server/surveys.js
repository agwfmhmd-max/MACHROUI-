'use strict';
const { randomUUID, createHmac } = require('node:crypto');
const { seal, unseal, privateKey } = require('./studies');
const M = require('../atelier/model');
const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/;
const valid = (s) => typeof s === 'string' && uuid.test(s);
function check(ok, code = 400) {
  if (!ok) throw Object.assign(Error('survey'), { code });
}
const proof = (key, link) =>
  createHmac('sha256', key)
    .update('submit:' + link)
    .digest('hex');
const scope = (link, token) => 'survey|' + link + '|' + token;
async function publish(call, keyFor, action, { study, id, rev }) {
  const args = { pid: id, version_no: rev, active: action !== 'pause' };
  if (action === 'publish') {
    const link = randomUUID(),
      key = await keyFor('survey-' + link, true);
    const { title, lang, questions } = study;
    Object.assign(args, {
      link,
      signature: proof(key, link),
      snapshot: {
        title,
        lang,
        brand: M.identity({ ...study, logoId: id }),
        questions: questions.map(({ q, type }) => ({ q, type })),
      },
    });
  }
  await call('rpc/machroui_publish', 'POST', args);
}
async function participate(call, link, body, keyFor = privateKey) {
  check(valid(link));
  const spec = await call('rpc/machroui_survey', 'POST', { link });
  check(spec, 404);
  if (body === null) return spec;
  const { token, answers, consent } = body || {};
  check(
    consent !== false && valid(token) && Array.isArray(answers) && answers.length === spec.questions.length,
  );
  const clean = answers.map((v, i) => {
    if (v === null) return null;
    const { type } = spec.questions[i];
    if (type === 'text') {
      check(typeof v === 'string' && v.length <= 400 && !v.includes('\u0000'));
      return v.trim() || null;
    }
    check(
      type === 'binary' ? [0, 1].includes(v) : type === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e12,
    );
    return v;
  });
  check(clean.some((x) => x !== null));
  const key = await keyFor('survey-' + link, false);
  const sealed = seal(clean, key, scope(link, token));
  check(await call('rpc/machroui_submit', 'POST', { link, token, sealed, signature: proof(key, link) }), 409);
  return { ok: true };
}
// Fetch only the selected form, in bounded pages. Both reads are constrained by the caller's RLS.
async function ballots(call, link, offset, keyFor = privateKey) {
  check(valid(link) && Number.isSafeInteger(offset) && offset >= 0 && offset < 1e6);
  const [form] = await call('machroui_forms?select=project_id&code=eq.' + link);
  check(form, 403);
  const rows = await call(
    'machroui_ballots?select=nonce,box&project_id=eq.' +
      encodeURIComponent(form.project_id) +
      '&ordinal=gt.' +
      offset +
      '&order=ordinal&limit=40',
  );
  const key = await keyFor('survey-' + link, false);
  return { answers: rows.map((r) => unseal(r.box, key, scope(link, r.nonce))) };
}
module.exports = { participate, publish, ballots };
