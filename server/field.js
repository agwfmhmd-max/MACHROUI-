'use strict';
const { randomUUID, createHmac } = require('node:crypto');
const { privateKey, seal, unseal } = require('./studies');
function check(test, code = 400) {
  if (!test) throw Object.assign(Error('field'), { code });
}
const validSlug = (s) => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{1,79}$/.test(s);
const clean = (s, n) => {
  check(typeof s === 'string' && s.trim().length && s.length <= n && !s.includes('\0'));
  return s.trim();
};
function pair(o, max = 180) {
  return { ar: clean(o?.ar, max), fr: clean(o?.fr, max) };
}
function validate(spec) {
  check(Array.isArray(spec?.questions) && spec.questions.length > 0 && spec.questions.length <= 60);
  const questions = spec.questions.map((q) => {
    check(['single', 'multiple', 'number', 'text'].includes(q?.type) && typeof q.required === 'boolean');
    const choice = ['single', 'multiple'].includes(q.type);
    const options = choice ? q.options : [];
    check(Array.isArray(options) && (!choice || (options.length >= 2 && options.length <= 30)));
    const labels = options.map((o) => pair(o));
    for (const lang of ['ar', 'fr'])
      check(new Set(labels.map((o) => o[lang].toLowerCase())).size === labels.length);
    return { ...pair(q, 640), type: q.type, required: q.required, options: labels };
  });
  for (const lang of ['fr', 'ar'])
    check(new Set(questions.map((q) => q[lang].toLowerCase())).size === questions.length);
  const out = {
    title: pair(spec.title, 500),
    name: pair(spec.name, 240),
    intro: pair(spec.intro, 900),
    questions,
    h: Number.isInteger(spec.h) ? spec.h >>> 0 : 0,
    logo: /^[a-z]{2,16}$/.test(spec.logo) ? spec.logo : 'project',
  };
  check(Buffer.byteLength(JSON.stringify(out)) < 160000);
  return out;
}
function answer(q, value) {
  if (value === null) {
    check(!q.required);
    return null;
  }
  if (q.type === 'number') {
    check(typeof value === 'number' && value >= 0 && value <= 1e12);
    return value;
  }
  if (q.type === 'text') return clean(value, 600);
  const ids = q.type === 'multiple' ? value : [value];
  check(
    Array.isArray(ids) &&
      ids.length > 0 &&
      ids.length <= q.options.length &&
      new Set(ids).size === ids.length &&
      ids.every((v) => Number.isInteger(v) && v >= 0 && v < q.options.length),
  );
  return value;
}
const scope = (id, v, token) => ['field', id, v, token].join('|');
const proof = (id, v, k) =>
  createHmac('sha256', k)
    .update(scope(id, v, 'send'))
    .digest('hex');
async function respond(call, slug, body, keyFor = privateKey) {
  check(validSlug(slug));
  const f = await call('rpc/machroui_field_public', 'POST', { handle: slug });
  check(f, 404);
  const spec = validate(f.spec);
  if (body === null) {
    const M = require('../atelier/model');
    const sector = [
      'solar',
      'takaful',
      'mobile',
      'cycle',
      'field',
      'care',
      'route',
      'bank',
      'book',
      'print',
      'buying',
      'lockers',
      'kitchen',
      'parking',
      'power',
      'carts',
      'roofs',
      'usage',
      'fishing',
      'climate',
      'carbon',
      'wool',
      'shells',
    ].includes(spec.logo)
      ? spec.logo
      : 'star';
    return {
      ...spec,
      edition: f.edition,
      icon: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(M.emblem({ sector, h: spec.h })),
    };
  }
  check(body?.edition === f.edition, 409);
  const { token, consent, answers } = body;
  check(
    consent === true &&
      typeof token === 'string' &&
      /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(token) &&
      Array.isArray(answers) &&
      answers.length === spec.questions.length,
  );
  const values = spec.questions.map((q, i) => answer(q, answers[i]));
  check(values.some((v) => v !== null));
  const k = await keyFor('field-' + f.code, false);
  const sealed = seal(values, k, scope(f.code, f.edition, token));
  check(
    await call('rpc/machroui_field_send', 'POST', {
      handle: slug,
      version_no: f.edition,
      token,
      signature: proof(f.code, f.edition, k),
      sealed,
    }),
    409,
  );
  return { ok: true };
}
async function field(call, admin, id, query, body, keyFor = privateKey) {
  check(typeof id === 'string' && /^[a-zA-Z0-9-]{5,80}$/.test(id));
  const [project, fields] = await Promise.all([
    call('machroui_projects?select=id&id=eq.' + id + '&expires_at=is.null'),
    call('machroui_fields?select=*&pid=eq.' + id),
  ]);
  check(project[0]?.id === id, 403);
  const f = fields[0];
  if (body !== null) {
    check(body.prior === (f?.edition || 0), 409);
    const visible = body.enabled ?? null;
    check(visible === null || (admin && typeof visible === 'boolean'), 403);
    const link = f?.code || randomUUID(),
      handle = f?.slug || body.slug;
    check(validSlug(handle));
    const snapshot = body.spec ? validate(body.spec) : null;
    check(snapshot || (f && visible !== null));
    const signature = snapshot ? proof(link, body.prior + 1, await keyFor('field-' + link, !f)) : null;
    await call('rpc/machroui_field_edit', 'POST', {
      project: id,
      prior: body.prior,
      handle,
      link,
      snapshot,
      signature,
      visibility: visible,
    });
    return { ok: true };
  }
  if (!f) return { edition: 0, total: 0 };
  const v = Number(query.edition || f.edition);
  check(Number.isSafeInteger(v) && v >= 1 && v <= f.edition);
  const path = '?pid=eq.' + id + '&edition=eq.' + v;
  if (query.offset !== undefined) {
    const offset = Number(query.offset);
    check(Number.isSafeInteger(offset) && offset >= 0 && offset < 1e6);
    const rows = await call(
      'machroui_returns' + path + '&select=nonce,box&seq=gt.' + offset + '&order=seq&limit=80',
    );
    const k = await keyFor('field-' + f.code, false);
    return { answers: rows.map((r) => unseal(r.box, k, scope(f.code, v, r.nonce))) };
  }
  const [e] = await call('machroui_editions' + path + '&select=spec,replies,created_at');
  check(e, 409);
  return {
    edition: f.edition,
    version: v,
    slug: f.slug,
    enabled: f.enabled,
    total: f.total,
    replies: e.replies,
    spec: validate(e.spec),
  };
}
module.exports = { field, respond, validate, answer };
