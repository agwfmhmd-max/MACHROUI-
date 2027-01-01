'use strict';

// The project token stays on the server. Neither a small balance, a Hobby plan,
// a per-request estimate, nor the public catalog proves that credits are free.
// Explicitly scoped to standard Gateway models. No Token Pass models or routers.
const textModels = ['google/gemini-2.5-flash-lite', 'openai/gpt-4.1-mini'];
const voiceModels = { speak: 'openai/tts-1', transcribe: 'openai/gpt-4o-mini-transcribe' };
const configured = [...textModels, ...Object.values(voiceModels)];
const money = (value) => {
  if (!['string', 'number'].includes(typeof value) || !/^-?\d+(\.\d+)?$/.test(String(value))) return null;
  return Number.isFinite(+value) ? +value : null;
};

async function lookup(token, endpoint) {
  try {
    const res = await fetch('https://ai-gateway.vercel.sh/v1/' + endpoint, {
      method: 'GET',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5500),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

const { createHash } = require('node:crypto');
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const rpc = (call, payload) => call('rpc/machroui_review_ai', 'POST', payload);

// The provider reports a balance and cumulative usage, not card payments or the
// source of funds. Only the owner can attest to a free grant after checking Vercel.
// Spending reduces balance and increases total_used. A new grant or top-up
// changes the sum and invalidates the confirmation. Expiry is enforced by SQL.
async function read(token) {
  const credits = token ? await lookup(token, 'credits') : null;
  const balance = money(credits?.balance),
    used = money(credits?.total_used);
  // GET /v1/credits reports the two balances independently. A subscription
  // neither authorizes regular requests nor contributes to the usable balance.
  const pass = credits?.token_pass;
  const separatePass =
    !!pass &&
    typeof pass === 'object' &&
    !Array.isArray(pass) &&
    (pass.remaining === null || money(pass.remaining) !== null);
  const usable = balance > 0 && used !== null && used >= 0 && (pass == null || separatePass);
  return {
    balance,
    used,
    separatePass,
    key: usable
      ? hash([process.env.VERCEL_PROJECT_ID || 'machroui', (balance + used).toFixed(8), balance > 5])
      : null,
  };
}
function policy(call, body, brief, reserve) {
  const project =
    typeof body.projectId === 'string' && /^[a-zA-Z0-9-]{5,80}$/.test(body.projectId) ? body.projectId : '-';
  const operation =
    body.mode === 'jury'
      ? ['grade', 'follow'].includes(body.round)
        ? body.round
        : 'jury'
      : ['practice-voice', 'jury-voice'].includes(body.mode)
        ? brief.action
        : body.mode === 'practice'
          ? 'practice'
          : body.mode === 'survey-design'
            ? 'survey-design'
            : 'study';
  const digest_key = hash([project, operation, body.mode, body.feature, body.lang, brief]);
  return {
    reserve,
    deviceOutput: body.deviceOutput,
    check: (model, key) =>
      rpc(call, { command: 'request', project, operation, engine: model, digest_key, grant_key: key }),
  };
}
async function authorize(token, model, policy) {
  const blocked = () => Object.assign(Error('gateway-402'), { code: 402 });
  if (!policy?.check || policy.once || !configured.includes(model)) throw blocked();
  const info = await read(token);
  let decision;
  try {
    decision = await policy.check(model, info.key);
  } catch {
    throw blocked();
  }
  if (info.key && (decision === 'once' || (decision === 'free' && info.balance <= 5))) {
    policy.once = decision === 'once';
    await policy.reserve?.();
    return;
  }
  throw Object.assign(blocked(), {
    review: ['pending', 'rejected', 'limited'].includes(decision) ? decision : null,
  });
}
// The provider can also return Payment Required between the balance read
// and the generation. Never retry it automatically or treat it as a success.
async function paymentRequired(policy, model) {
  try {
    return await policy.check(model, null);
  } catch {
    return null;
  }
}
async function dashboard(call, b, name) {
  const command = b.action === 'credits' ? 'queue' : b.decision;
  const fail = (code) => {
    throw Object.assign(Error('review'), { code });
  };
  if (!['queue', 'reject', 'approve', 'free', 'pause'].includes(command)) fail(400);
  if (['approve', 'reject'].includes(command) && !/^[a-f0-9-]{36}$/.test(b.ticket || '')) fail(400);
  if (['reject', 'pause'].includes(command)) {
    if ((await rpc(call, { command, ticket: b.ticket || null })) !== true) fail(409);
    return { ok: true };
  }
  const token = await require('./gateway')
    .token()
    .catch(() => null);
  const { balance, used, key, separatePass } = await read(token);
  if (command !== 'queue') {
    if (!key || key !== b.stamp || b.checked !== true || (command === 'free' && balance > 5)) fail(409);
    if ((await rpc(call, { command, ticket: b.ticket || null, grant_key: key })) !== true) fail(409);
    return { ok: true };
  }
  const { confirmed, rows } = await rpc(call, { command, grant_key: key });
  const state = !key
    ? balance !== null && balance <= 0
      ? 'empty'
      : 'unknown'
    : confirmed && balance <= 5
      ? 'free'
      : 'unconfirmed';
  return {
    balance,
    used,
    separatePass,
    state,
    stamp: key,
    rows: rows.map((r) => ({ ...r, actor: name(r.actor) })),
  };
}
module.exports = { paymentRequired, read, authorize, policy, dashboard, textModels, voiceModels };
