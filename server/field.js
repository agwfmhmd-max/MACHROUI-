'use strict';
const { randomUUID, createHmac, createHash } = require('node:crypto');
const { privateKey, seal, unseal } = require('./studies');
const art = require('../atelier/survey-art');
const remap = require('../atelier/remap');
const { marketSummary } = require('./solar-market');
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
// Keys belong to the survey, not the array position. Pre-upgrade editions are read
// without rewriting historical JSON or changing the encryption context.
function keyed(raw, previous) {
  const spec = validate(raw);
  function keys(items, source, before) {
    const used = new Set();
    const legacy = !source.some((x) => x.uid);
    for (const [i, item] of items.entries()) {
      const incoming = source[i].uid;
      const old = before?.find((q) =>
        incoming ? q.uid === incoming : legacy && q.fr === item.fr && q.ar === item.ar,
      );
      const uid =
        previous !== undefined
          ? old?.uid || randomUUID()
          : typeof incoming === 'string' && /^[0-9a-z-]{1,50}$/.test(incoming)
            ? incoming
            : 'legacy-' +
              createHash('sha256')
                .update(JSON.stringify([item.fr, item.ar]))
                .digest('hex')
                .slice(0, 32);
      check(!used.has(uid));
      used.add(uid);
      item.uid = uid;
      if (item.options) keys(item.options, source[i].options, old?.options);
    }
  }
  keys(spec.questions, raw.questions, previous?.questions);
  return spec;
}
function visibleSlots(spec, live) {
  const ids = new Set(live.questions.map((q) => q.uid));
  return spec.questions.flatMap((q, i) => (ids.has(q.uid) ? [i] : []));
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
  const receivedAt = Date.now();
  check(validSlug(slug));
  const f = await call('rpc/machroui_field_public', 'POST', { handle: slug });
  check(f, 404);
  const spec = keyed(f.spec);
  const editable = f.editable ?? !!f.once;
  const uuid = (s) => typeof s === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s);
  const receipt = !f.once && uuid(body?.receipt) ? body.receipt : null;
  const key = () => keyFor('field-' + f.code, false);
  const tag = (k, kind, value) =>
    createHmac('sha256', k)
      .update(JSON.stringify([f.code, kind, value]))
      .digest('hex');
  const signed = (k) => ({
    handle: slug,
    version_no: f.edition,
    signature: proof(f.code, f.edition, k),
    visitor: f.once ? tag(k, 'browser', browser) : tag(k, 'receipt', receipt),
  });
  const mine = async (with_data) => {
    check(f.once ? browser : receipt, 409);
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
      appearance: art.normalize(f.appearance),
      minutes: f.minutes ?? null,
      editable,
      until: f.until || null,
      now: Date.now(),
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
  if (body.action === 'start') {
    check(uuid(token));
    const ms = receivedAt;
    return { ms, stamp: tag(await key(), 'start', [token, f.edition, ms]) };
  }
  if (resume || previous) check(editable, 423);
  check(previous === null || uuid(previous));
  const prior = resume || previous ? await mine(true) : null;
  if (resume || previous) check(prior, 409);
  const original = prior?.edition ?? f.edition;
  const source = prior?.spec ? keyed(prior.spec) : spec;
  const slots = visibleSlots(source, spec);
  const questions = slots.map((i) => source.questions[i]);
  const previousValues = prior ? unseal(prior.box, await key(), scope(f.code, original, prior.nonce)) : null;
  if (resume) {
    check(slots.length > 0, 423);
    return {
      questions,
      answers: slots.map((i) => previousValues[i]),
      previous: prior.nonce,
      original,
      hasEmail: !!prior.contact,
      until: f.until || null,
      now: Date.now(),
    };
  }
  check(
    body.consent !== false && uuid(token) && Array.isArray(answers) && answers.length === questions.length,
  );
  if (previous && previous !== prior.nonce) {
    if (token === prior.nonce) return { ok: true }; // retry after a lost acknowledgement
    check(false, 409);
  }
  // An edit must not erase values of hidden, retired questions.
  const visible = questions.map((q, i) => answer(q, answers[i]));
  check(visible.some((v) => v !== null));
  const values = previousValues || [];
  slots.forEach((slot, i) => {
    values[slot] = visible[i];
  });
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
  if (!previous) {
    const ticket = body.start;
    if (Number.isSafeInteger(ticket?.ms) && ticket.stamp === tag(k, 'start', [token, f.edition, ticket.ms]))
      ballot.sealed.start_ms = ticket.ms;
    if (receipt && editable) ballot.sealed.receipt = tag(k, 'receipt', receipt);
  }
  const result =
    f.once || previous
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
  check(result !== 'locked', 423);
  check(result !== 'duplicate', 429);
  check(result === 'ok', 409);
  return { ok: true, editable: editable && !!(f.once || receipt), until: f.until || null, now: Date.now() };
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
async function field(call, admin, id, query, body, keyFor = privateKey, defense = false) {
  check(typeof id === 'string' && /^[a-zA-Z0-9-]{5,80}$/.test(id));
  const market = query.market === '1';
  if (market) check(body === null && Object.keys(query).every((k) => ['id', 'market', 'since'].includes(k)));
  const [project, fields] = await Promise.all([
    call(
      'machroui_projects?select=id&id=eq.' + id + '&expires_at=is.null' + (market && !defense ? '&kind=eq.solar' : ''),
    ),
    call('machroui_fields?select=*&pid=eq.' + id),
  ]);
  check(project[0]?.id === id, 403);
  const f = fields[0];
  if (query.design === '1') {
    check(admin, 403);
    const path = 'machroui_designs?pid=eq.' + id;
    if (!body) {
      const [d] = await call(path + '&select=appearance,rev');
      return { appearance: art.normalize(d?.appearance), rev: d?.rev || 0 };
    }
    check(Number.isSafeInteger(body.rev) && body.rev >= 0 && body.rev < 2147483647);
    const appearance = art.normalize(body.appearance);
    check(art.valid(body.appearance));
    const [saved] = body.rev
      ? await call(path + '&rev=eq.' + body.rev, 'PATCH', { rev: body.rev + 1, appearance })
      : await call('machroui_designs', 'POST', { pid: id, appearance });
    check(saved, 409);
    return { appearance, rev: saved.rev };
  }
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
    const { once, email, minutes, editAllowed, editUntil } = body.settings || {};
    check(editAllowed === undefined || typeof editAllowed === 'boolean');
    check(
      editUntil === undefined ||
        editUntil === null ||
        (typeof editUntil === 'string' &&
          /^20[0-9]{2}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:00[.]000Z$/.test(editUntil) &&
          Number.isFinite(Date.parse(editUntil)) &&
          new Date(editUntil).toISOString() === editUntil),
    );
    check(
      minutes === undefined ||
        minutes === null ||
        (Number.isInteger(minutes) && minutes > 0 && minutes <= 32767),
    );
    check(typeof once === 'boolean' && typeof email === 'boolean');
    const [saved] = await call('machroui_fields?pid=eq.' + id + '&edition=eq.' + f.edition, 'PATCH', {
      single_reply: once,
      email_required: email,
      ...(editAllowed === undefined ? {} : { edit_allowed: editAllowed }),
      ...(editUntil === undefined ? {} : { edit_until: editUntil }),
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
    let snapshot = null;
    if (body.spec) {
      const [old] = f
        ? await call('machroui_editions?pid=eq.' + id + '&edition=eq.' + f.edition + '&select=spec')
        : [];
      if (f) check(old, 409);
      snapshot = keyed(body.spec, old ? keyed(old.spec) : null);
    }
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
  check(admin || (v === f.edition && query.history === undefined), 403);
  check(Number.isSafeInteger(v) && v >= 1 && v <= f.edition);
  const path = '?pid=eq.' + id + '&edition=eq.' + v;
  const edition = async (num) => {
    const [e] = await call(
      'machroui_editions?pid=eq.' + id + '&edition=eq.' + num + '&select=spec,replies,created_at',
    );
    check(e, 409);
    return { ...e, spec: keyed(e.spec) };
  };
  const archived = v !== f.edition;
  const view = async () => {
    const [e, live] = await Promise.all([edition(v), archived ? edition(f.edition) : null]);
    const slots = visibleSlots(e.spec, live?.spec || e.spec);
    return { ...e, slots, spec: { ...e.spec, questions: slots.map((i) => e.spec.questions[i]) } };
  };
  if (query.history === '1') {
    const after = Number(query.after || 0);
    check(Number.isSafeInteger(after) && after >= 0);
    const all = await call(
      'machroui_editions?pid=eq.' +
        id +
        '&select=edition,replies&replies=gt.0&edition=gt.' +
        after +
        '&order=edition&limit=100',
    );
    return { editions: all.filter((row) => row.edition < f.edition), edition: f.edition };
  }
  async function page(offset) {
    check(Number.isSafeInteger(offset) && offset >= 0 && offset < 1e6);
    const paging = '&seq=gt.' + offset + '&order=seq&limit=80';
    const [rows, k, info] = await Promise.all([
      call('machroui_returns' + path + '&select=nonce,box,seq' + paging),
      keyFor('field-' + f.code, false),
      admin && query.info === '1'
        ? call('machroui_return_info' + path + '&select=seq,submitted_at,started_at,contact' + paging)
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
          edition: v,
          start: m?.started_at || null,
          time: m?.submitted_at || null,
          email: m?.contact ? unseal(m.contact, k, scope(f.code, v, r.nonce) + '|email') : null,
        };
      }),
    };
  }
  // Members receive only current questions and compatible answers. Earlier labels,
  // deleted values and individual metadata never enter this response.
  const rollup = !admin && f.edition > 1;
  const paging = query.offset !== undefined;
  const revision = [f.edition, f.total, f.edits || 0].join('-');
  if (market && query.since === revision) return { id, revision, unchanged: true };
  const active = rollup || market ? edition(v) : null;
  async function memberPage(offset) {
    check(Number.isSafeInteger(offset) && offset >= 0 && offset < 1e6);
    const [rows, k, latest] = await Promise.all([
      call(
        'machroui_returns?pid=eq.' +
          id +
          '&select=edition,nonce,box&order=edition.asc,seq.asc&offset=' +
          offset +
          '&limit=80',
      ),
      keyFor('field-' + f.code, false),
      active,
    ]);
    const old = [...new Set(rows.map((r) => r.edition).filter((n) => n !== v))];
    check(
      old.every((n) => Number.isSafeInteger(n) && n > 0 && n < v),
      409,
    );
    const versions = old.length
      ? await call(
          'machroui_editions?pid=eq.' + id + '&select=edition,spec&edition=in.(' + old.join(',') + ')',
        )
      : [];
    const project = new Map(versions.map((e) => [e.edition, remap(keyed(e.spec), latest.spec)]));
    const excluded = [];
    const answers = rows.map((r, i) => {
      const original = unseal(r.box, k, scope(f.code, r.edition, r.nonce));
      if (r.edition === v) return original;
      check(project.has(r.edition), 409);
      const values = project.get(r.edition)(original);
      const columns = values.flatMap((val, j) => (val === undefined ? [j] : []));
      if (columns.length) excluded.push([i, columns]);
      return values;
    });
    return { answers, ...(excluded.length ? { excluded } : {}) };
  }
  if (market) {
    // Both roles see the same current questions and compatible responses across editions.
    const latest = await active;
    const summary = await marketSummary(latest.spec, f.total, memberPage);
    if (f.total > 80) {
      const [end] = await call('machroui_fields?pid=eq.' + id + '&select=edition,total,edits');
      check(end && [end.edition, end.total, end.edits || 0].join('-') === revision, 409);
    }
    return { id, edition: v, revision, ...summary };
  }
  const readPage = rollup ? memberPage : page;
  const [e, first] = await Promise.all([
    active || (paging && !archived ? null : view()),
    paging ? readPage(Number(query.offset)) : query.results === '1' && f.total ? readPage(0) : null,
  ]);
  if (first && archived) first.answers = first.answers.map((row) => e.slots.map((i) => row[i]));
  if (paging) return first;
  return {
    edition: f.edition,
    ...(admin
      ? {
          settings: {
            once: !!f.single_reply,
            email: !!f.email_required,
            minutes: f.estimated_minutes ?? null,
            editAllowed: f.edit_allowed ?? !!f.single_reply,
            editUntil: f.edit_until || null,
          },
        }
      : {}),
    version: v,
    slug: f.slug,
    enabled: f.enabled,
    total: f.total,
    edits: f.edits || 0,
    replies: rollup ? f.total : e.replies,
    ...(first ? { first } : {}),
    timing: {
      count: Number(f.timed_count || 0),
      ms: Number(f.timed_ms || 0),
      bands: f.time_bands || [0, 0, 0, 0],
    },
    spec: e.spec,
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
