'use strict';
// Use the application's existing per-project JSONB data API under the signed-in
// supervisor's RLS. The shared PAYG row and the archived SQLite files are read-only
// to this module. Workspace contents are sealed because supervisors share table access.
const { get, put } = require('@vercel/blob');
const { randomBytes, randomUUID, createCipheriv, createDecipheriv } = require('node:crypto');
const { gzipSync, gunzipSync } = require('node:zlib');
const config = require('../site-config.js');
const { database: legacy, rowsOK } = require('./database.js');
const failure = (code) => Object.assign(new Error('storage'), { code });
// Short-lived, bounded server-only cache for immutable keys. All access checks remain per request.
const warmKeys=new Map();
async function privateKey(id, create) {
  const existing=warmKeys.get(id);
  if(existing && existing.until>Date.now()) return existing.key;
  const key=await readKey(id,create);
  if(warmKeys.size>=48)warmKeys.delete(warmKeys.keys().next().value);
  warmKeys.set(id,{key,until:Date.now()+60000});
  return key;
}
async function readKey(id, create) {
  const name = 'machroui/keys/v1/' + id + '.key';
  async function read() {
    const blob = await get(name, { access: 'private', useCache: false });
    if (!blob) return null;
    const bytes = Buffer.from(await new Response(blob.stream).arrayBuffer());
    if (bytes.length !== 32) throw failure(503);
    return bytes;
  }
  const key = await read();
  if (key) return key;
  if (!create) throw failure(503);
  const bytes = randomBytes(32);
  try {
    await put(name, bytes, {
      access: 'private',
      allowOverwrite: false,
      addRandomSuffix: false,
      contentType: 'application/octet-stream',
    });
  } catch {
    const existing = await read();
    if (existing) return existing;
    throw failure(503);
  }
  return bytes;
}
function seal(rows, key, project) {
  const generation = randomUUID(),
    iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key, iv);
  c.setAAD(Buffer.from(project + '|' + generation));
  const data = Buffer.concat([c.update(gzipSync(JSON.stringify(rows))), c.final()]);
  return {
    format: 'machroui/1',
    generation,
    iv: iv.toString('base64'),
    data: data.toString('base64'),
    tag: c.getAuthTag().toString('base64'),
  };
}
function unseal(state, key, project) {
  if (state?.format !== 'machroui/1' || !state.generation) throw failure(503);
  const c = createDecipheriv('aes-256-gcm', key, Buffer.from(state.iv, 'base64'));
  c.setAAD(Buffer.from(project + '|' + state.generation));
  c.setAuthTag(Buffer.from(state.tag, 'base64'));
  const bytes = Buffer.concat([c.update(Buffer.from(state.data, 'base64')), c.final()]);
  return JSON.parse(gunzipSync(bytes, { maxOutputLength: 4200000 }).toString('utf8'));
}
function open(state,key,project) {
  const rows = unseal(state,key,project);
  if (!rowsOK(rows)) throw failure(503);
  return rows;
}
function apply(rows, changes) {
  const byId = new Map(rows.map((x) => [x.id, x]));
  if (changes) {
    if (!rowsOK(changes)) throw failure(400);
    for (const { id, study, rev } of changes) {
      if ((byId.get(id)?.rev ?? 0) !== rev) throw failure(409);
      byId.set(id, { id, rev: rev + 1, study });
    }
  }
  const result = Array.from(byId.values());
  if (result.length > 500 || Buffer.byteLength(JSON.stringify(result)) > 3800000) throw failure(413);
  return result;
}
function prepareStore({ request = fetch, getKey = privateKey, old = legacy } = {}) {
  return async function store(id, authorization, changes) {
    if (!/^[a-f0-9-]{36}$/i.test(id) || !authorization) throw failure(401);
    const project = 'machroui:studies:v1:' + id;
    if (project === config.SURVEY_SLUG) throw failure(503);
    async function call(method, body, generation) {
      const url = new URL('/rest/v1/payg_hypotheses', config.SUPABASE_URL);
      url.searchParams.set('select', 'state');
      if (method !== 'POST') url.searchParams.set('project_key', 'eq.' + project);
      if (method === 'PATCH') {
        if (!generation) throw failure(409);
        url.searchParams.set('state->>generation', 'eq.' + generation);
      }
      const response = await request(url, {
        method,
        headers: {
          apikey: config.SUPABASE_ANON_KEY,
          Authorization: authorization,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(14000),
        cache: 'no-store',
      });
      if (!response.ok) throw failure([401, 403, 409, 413].includes(response.status) ? response.status : 503);
      const values = await response.json();
      if (!Array.isArray(values) || values.length > 1) throw failure(503);
      if (!values.length) {
        if (method === 'GET') return null;
        throw failure(409);
      }
      if (!values[0].state) throw failure(503);
      return values[0].state;
    }
    const prior = await call('GET');
    const archived = prior ? null : await old(id, null);
    if (!prior && !archived.length && !changes) return [];
    const key = await getKey(id, !prior);
    const rows = prior ? open(prior, key, project) : archived;
    if (prior && !changes) return rows;
    const result = apply(rows, changes);
    const state = seal(result, key, project);
    const body = { state, updated_at: new Date().toISOString() };
    if (!prior) body.project_key = project;
    const returned = await call(prior ? 'PATCH' : 'POST', body, prior?.generation);
    if (returned.generation !== state.generation) throw failure(409);
    const confirmed = open(returned, key, project);
    if (JSON.stringify(confirmed) !== JSON.stringify(result)) throw failure(503);
    return confirmed;
  };
}
module.exports = { prepareStore, store: prepareStore(), apply, seal, unseal, open, privateKey };
