'use strict';
const { seal, open, privateKey, store, apply } = require('./studies');
const { rowsOK } = require('./database');
const { publish } = require('./surveys');
const config = require('../site-config');
const fail = (code) => {
  throw Object.assign(Error('projects'), { code });
};
const roster = config.AUTH_USERS.filter((u) => !u.admin);
const scope = (owner, id) => 'machroui:project:v2:' + owner + ':' + id;
function rest(authorization) {
  return async function call(path, method = 'GET', data) {
    const response = await fetch(config.SUPABASE_URL + '/rest/v1/' + path, {
      method,
      headers: {
        Authorization: authorization,
        apikey: config.SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        Prefer:
          (method === 'POST' && /^(machroui_assignments|machroui_access|machroui_budget)\?/.test(path)
            ? 'resolution=merge-duplicates,'
            : '') + 'return=representation',
      },
      body: data && JSON.stringify(data),
      cache: 'no-store',
      signal: AbortSignal.timeout(11000),
    });
    if (!response.ok) fail([400, 401, 403, 409, 413].includes(response.status) ? response.status : 503);
    const raw = await response.text();
    return raw ? JSON.parse(raw) : null;
  };
}
async function projects(user, auth, body, { call = rest(auth), keyFor = privateKey, legacy = store } = {}) {
  const { admin, id: uid, email } = user;
  if (!admin && body && (!body.changes || body.action)) fail(403);
  const table = 'machroui_projects';
  async function read(includeForms = true) {
    const [records, links, forms] = await Promise.all([
      call(table + '?select=*&order=id'),
      call('machroui_assignments?select=member,project_id'),
      includeForms ? call('machroui_forms?select=project_id,code,enabled,total') : [],
    ]);
    if (!Array.isArray(records) || !Array.isArray(links)) fail(503);
    // Supabase caps each response. Old expiry markers must never hide newer projects.
    for (let offset = 1000; records.length === offset; offset += 1000) {
      const page = await call(table + '?select=*&order=id&offset=' + offset);
      if (!Array.isArray(page) || (page.length && page[0].id === records[0].id)) fail(503);
      records.push(...page);
    }
    if (admin && records.some((r) => r.owner_id !== uid)) fail(403);
    if (
      !admin &&
      (records.length > 1 ||
        records.some((r) => r.expires_at || !links.some((a) => a.member === email && a.project_id === r.id)))
    )
      fail(403);
    return { records, links, forms };
  }
  let { records, links, forms } = await read(!body);
  let key;
  const write = async (rows, initial = false, structural = new Set()) => {
    const batch = rows.map(({ id, study, rev }) => {
      const prior = initial ? 0 : rev,
        next = initial ? Math.max(1, rev) : rev + 1;
      const owner = admin ? uid : records[0].owner_id;
      return {
        id,
        kind: study.kind,
        prior,
        rev: next,
        payload: seal([{ id, study, rev: next }], key, scope(owner, id)),
      };
    });
    if (structural.size) {
      await call('rpc/machroui_save_checked', 'POST', {
        batch: batch.map((r) => ({ ...r, structure: structural.has(r.id) })),
      });
    } else await call('rpc/machroui_save', 'POST', { batch });
    ({ records, links, forms } = await read());
    for (const item of batch) {
      const row = records.find((x) => x.id === item.id);
      if (row?.payload?.generation !== item.payload.generation || row.rev !== item.rev) fail(409);
    }
  };
  if (admin && !records.length) {
    // First opening only. The v1 archive remains untouched and never seeds over tombstones.
    const rows = await legacy(uid, auth, null);
    if (rows.length) {
      key = await keyFor(uid, false);
      await write(rows, true);
    }
  }
  if (!key && records.some((x) => x.payload)) key = await keyFor(records[0].owner_id, false);
  const decode = (r) => {
    const rows = open(r.payload, key, scope(r.owner_id, r.id));
    const row = rows[0];
    if (rows.length !== 1 || row.rev !== r.rev || row.id !== r.id || row.study.kind !== r.kind) fail(503);
    return row;
  };
  const active = () => records.filter((r) => !r.expires_at).map(decode);
  if (body?.action) {
    if (!admin) fail(403);
    const { action, id, member, rev } = body;
    const row = records.find((r) => r.id === id);
    if (action === 'catalog') {
      const current = active();
      const pending = require('./ideas').missing(records, current);
      if (pending.length) {
        apply(current, pending);
        if (!key) key = await keyFor(uid, !records.length);
        await write(pending);
      } else ({ records, links, forms } = await read());
    } else if (['publish', 'pause', 'resume'].includes(action)) {
      if (!row || row.expires_at || row.rev !== rev) fail(409);
      await publish(call, keyFor, action, decode(row));
    } else if (action === 'assign') {
      const target = roster.find((u) => u.name === member);
      if (!target) fail(400);
      if (id === null)
        await call('machroui_assignments?member=eq.' + encodeURIComponent(target.email), 'DELETE');
      else {
        if (!row || row.expires_at) fail(409);
        await call('machroui_assignments?on_conflict=member', 'POST', {
          member: target.email,
          project_id: id,
        });
      }
    } else if (action === 'trash' || action === 'restore') {
      const trash = action === 'trash';
      if (
        !row ||
        row.rev !== rev ||
        !row.payload ||
        Boolean(row.expires_at) === trash ||
        (!trash && Date.parse(row.expires_at) <= Date.now())
      )
        fail(409);
      decode(row);
      const changed = await call(
        table +
          '?id=eq.' +
          encodeURIComponent(id) +
          '&rev=eq.' +
          rev +
          '&expires_at=' +
          (trash ? 'is.null' : 'gt.now') +
          '&select=id',
        'PATCH',
        { expires_at: trash ? new Date().toISOString() : null },
      );
      if (changed?.length !== 1) fail(409);
    } else fail(400);
    if (action !== 'catalog') ({ records, links, forms } = await read());
  } else if (body) {
    const rows = body.changes;
    if (!rowsOK(rows)) fail(400);
    const current = active();
    const structural = new Set();
    for (const r of rows) {
      const old = current.find((x) => x.id === r.id);
      if (!admin && !old) fail(403);
      if (
        old &&
        (old.study.title !== r.study.title ||
          old.study.lang !== r.study.lang ||
          JSON.stringify(old.study.questions) !== JSON.stringify(r.study.questions))
      )
        structural.add(r.id);
      if (old && old.study.kind !== r.study.kind) fail(400);
      if (!old && records.some((x) => x.id === r.id)) fail(409);
      // A shared questionnaire with responses must keep its structure and all saved answers.
      if (
        old?.study.answers.length &&
        (JSON.stringify(old.study.questions) !== JSON.stringify(r.study.questions) ||
          old.study.answers.some((a, i) => JSON.stringify(a) !== JSON.stringify(r.study.answers[i])))
      )
        fail(409);
    }
    apply(current, rows);
    if (!key) key = await keyFor(uid, !records.length);
    await write(rows, false, structural);
  }
  const result = { storage: 'supabase', rows: active() };
  // Only the studies already authorized above receive local reference material.
  const { evidence } = require('./evidence');
  result.evidence = Object.fromEntries(
    result.rows.map((r) => [r.id, evidence(r.study)]).filter(([, v]) => v),
  );
  result.forms = forms.filter((f) => result.rows.some((r) => r.id === f.project_id));
  if (admin) {
    result.assignments = roster.map((u) => ({
      name: u.name,
      id: links.find((a) => a.member === u.email)?.project_id ?? null,
    }));
    result.removed = records.filter((r) => r.expires_at).map((r) => r.id);
    result.trash = records
      .filter((r) => r.payload && Date.parse(r.expires_at) > Date.now())
      .map((r) => ({
        id: r.id,
        rev: r.rev,
        name: decode(r).study.name,
        expiresAt: r.expires_at,
      }));
  }
  return result;
}
module.exports = { projects, rest };
