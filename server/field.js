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
  // An absent selection follows the existing public research team. No account identifiers.
  if (spec.teamIds != null) {
    check(
      Array.isArray(spec.teamIds) &&
        spec.teamIds.length <= 150 &&
        spec.teamIds.every((id) => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id)),
    );
    out.teamIds = [...new Set(spec.teamIds)];
  }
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
async function respond(call, slug, body, keyFor = privateKey, browser) {
  check(validSlug(slug));
  const f = await call('rpc/machroui_field_public', 'POST', { handle: slug });
  check(f, 404);
  const spec = validate(f.spec);
  const key = () => keyFor('field-' + f.code, false);
  const tag = (k, kind, value) =>
    createHmac('sha256', k)
      .update(JSON.stringify([f.code, kind, value]))
      .digest('hex');
  const signed = (k) => ({
    handle: slug,
    version_no: f.edition,
    signature: proof(f.code, f.edition, k),
    visitor: tag(k, 'browser', browser),
  });
  const mine = async (with_data) => {
    check(f.once && browser, 409);
    return call('rpc/machroui_field_mine', 'POST', { ...signed(await key()), with_data });
  };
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
      minutes: f.minutes ?? null,
      previous: !!(f.once && browser && (await mine(false))),
      once: f.once === true,
      email: f.email === true,
      edition: f.edition,
      icon: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(M.emblem({ sector, h: spec.h })),
    };
  }
  check(body?.edition === f.edition, 409);
  if (body.once !== undefined) check(body.once === !!f.once && body.emailRequired === !!f.email, 409);
  if (f.once) check(!!browser, 428);
  const { token, answers, previous = null } = body;
  const resume = body.action === 'resume';
  const uuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s);
  check(previous === null || uuid(previous));
  const prior = resume || previous ? await mine(true) : null;
  if (resume || previous) check(prior, 409);
  const original = prior?.edition ?? f.edition;
  const questions = prior?.spec ? validate(prior.spec).questions : spec.questions;
  if (resume) {
    const values = unseal(prior.box, await key(), scope(f.code, original, prior.nonce));
    return { questions, answers: values, previous: prior.nonce, original, hasEmail: !!prior.contact };
  }
  check(
    body.consent !== false && uuid(token) && Array.isArray(answers) && answers.length === questions.length,
  );
  if (previous && previous !== prior.nonce) {
    if (token === prior.nonce) return { ok: true }; // retry after a lost acknowledgement
    check(false, 409);
  }
  const values = questions.map((q, i) => answer(q, answers[i]));
  check(values.some((v) => v !== null));
  const k = await key();
  // A participant can revise their answers without seeing or replacing a previously supplied address.
  const email = prior?.contact
    ? unseal(prior.contact, k, scope(f.code, original, prior.nonce) + '|email')
    : f.email && typeof body.email === 'string'
      ? body.email.trim().toLowerCase()
      : '';
  if (f.email) check(email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 422);
  const context = scope(f.code, original, token);
  const ballot = {
    token,
    sealed: seal(values, k, context),
    contact_box: email ? seal(email, k, context + '|email') : null,
  };
  const result = f.once
    ? await call('rpc/machroui_field_save_once', 'POST', {
        ...signed(k),
        ...ballot,
        previous,
        original,
        need_email: !!f.email,
        email_tag: email ? tag(k, 'email', email) : null,
      })
    : await call('rpc/machroui_field_submit', 'POST', {
        handle: slug,
        version_no: f.edition,
        signature: proof(f.code, f.edition, k),
        ...ballot,
        person: null,
      });
  check(result !== 'duplicate', 429);
  check(result === 'ok', 409);
  return { ok: true };
}
function documentSettings(o) {
  check(o && [null, 'both', 'left', 'right', 'center'].includes(o.align));
  for (const [n, min, max] of [
    [o.size, 8, 24],
    [o.line, 1, 3],
  ])
    check(n === null || (Number.isFinite(n) && n >= min && n <= max));
  const line = (x, max) => {
    check(typeof x === 'string' && x.length <= max && !/[\u0000-\u001f]/.test(x));
    return x.trim();
  };
  check(typeof o.pages === 'boolean' && typeof o.slides === 'boolean');
  return {
    size: o.size,
    line: o.line,
    align: o.align,
    mentor: line(o.mentor, 120),
    word: o.word === null ? null : line(o.word, 180),
    ppt: o.ppt === null ? null : line(o.ppt, 150),
    pages: o.pages,
    slides: o.slides,
  };
}
async function field(call, admin, id, query, body, keyFor = privateKey) {
  check(typeof id === 'string' && /^[a-zA-Z0-9-]{5,80}$/.test(id));
  const [project, fields] = await Promise.all([
    call('machroui_projects?select=id&id=eq.' + id + '&expires_at=is.null'),
    call('machroui_fields?select=*&pid=eq.' + id),
  ]);
  check(project[0]?.id === id, 403);
  const f = fields[0];
  if (query.documents === '1') {
    const path = 'machroui_reports?pid=eq.' + id;
    if (body) check(admin, 403);
    const [saved] = await call(path + '&select=options');
    if (!body) return { options: saved ? documentSettings(saved.options) : {} };
    const options = documentSettings(body.options);
    const [record] = saved
      ? await call(path, 'PATCH', { options })
      : await call('machroui_reports', 'POST', { pid: id, options });
    check(record, 403);
    return { options };
  }
  if (body?.settings !== undefined) {
    check(admin, 403);
    check(f && body.prior === f.edition, 409);
    const { once, email, minutes } = body.settings || {};
    check(
      minutes === undefined ||
        minutes === null ||
        (Number.isInteger(minutes) && minutes > 0 && minutes <= 32767),
    );
    check(typeof once === 'boolean' && typeof email === 'boolean');
    const [saved] = await call('machroui_fields?pid=eq.' + id + '&edition=eq.' + f.edition, 'PATCH', {
      single_reply: once,
      email_required: email,
      // Older clients can still change the other controls without clearing this one.
      ...(minutes === undefined ? {} : { estimated_minutes: minutes }),
    });
    check(saved, 409);
    return { ok: true };
  }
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
  async function page(offset) {
    check(Number.isSafeInteger(offset) && offset >= 0 && offset < 1e6);
    const paging = '&seq=gt.' + offset + '&order=seq&limit=80';
    const [rows, k, info] = await Promise.all([
      call('machroui_returns' + path + '&select=nonce,box,seq' + paging),
      keyFor('field-' + f.code, false),
      admin && query.info === '1'
        ? call('machroui_return_info' + path + '&select=seq,submitted_at,contact' + paging)
        : null,
    ]);
    const answers = rows.map((r) => unseal(r.box, k, scope(f.code, v, r.nonce)));
    if (!info) return { answers };
    const bySeq = new Map(info.map((i) => [i.seq, i]));
    return {
      answers,
      details: rows.map((r) => {
        const m = bySeq.get(r.seq);
        return {
          seq: r.seq,
          time: m?.submitted_at || null,
          email: m?.contact ? unseal(m.contact, k, scope(f.code, v, r.nonce) + '|email') : null,
        };
      }),
    };
  }
  if (query.offset !== undefined) return page(Number(query.offset));
  const [[e], first] = await Promise.all([
    call('machroui_editions' + path + '&select=spec,replies,created_at'),
    query.results === '1' && f.total ? page(0) : null,
  ]);
  check(e, 409);
  return {
    edition: f.edition,
    ...(admin
      ? {
          settings: {
            once: !!f.single_reply,
            email: !!f.email_required,
            minutes: f.estimated_minutes ?? null,
          },
        }
      : {}),
    version: v,
    slug: f.slug,
    enabled: f.enabled,
    total: f.total,
    edits: f.edits || 0,
    replies: e.replies,
    ...(first ? { first } : {}),
    spec: validate(e.spec),
  };
}
async function publicTeam(call) {
  const rows = await call(
    'team_members?select=id,name_fr,name_ar,role_fr,role_ar,image_url,active&active=eq.true&order=sort_order.asc,id.asc',
  );
  const cleanText = (x) => (typeof x === 'string' ? x.trim().slice(0, 240) : '');
  const origin = new URL(require('../site-config').SUPABASE_URL).origin;
  return rows
    .filter((m) => m.active === true && (cleanText(m.name_fr) || cleanText(m.name_ar)))
    .map((m) => {
      let photo = '';
      if (m.image_url)
        try {
          const url = new URL(m.image_url);
          if (
            url.origin === origin &&
            !url.username &&
            !url.password &&
            url.pathname.startsWith('/storage/v1/object/public/')
          )
            photo = url.href;
        } catch {}
      return {
        id: String(m.id),
        name_fr: cleanText(m.name_fr),
        name_ar: cleanText(m.name_ar),
        role_fr: cleanText(m.role_fr),
        role_ar: cleanText(m.role_ar),
        image_url: photo,
      };
    });
}
module.exports = { field, respond, validate, answer, documentSettings, publicTeam };
