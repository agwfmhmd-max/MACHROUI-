'use strict';

// The project token stays on the server. Neither a small balance, a Hobby plan,
// a per-request estimate, nor the public catalog proves that credits are free.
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

// Only explicit plan restrictions on *this credential* can establish free use.
// An ordinary allowlist denial, zero price, or unknown verdict is insufficient.
// Unknown response shapes intentionally suspend cloud inference.
function inspect(credits, catalog) {
  const balance = money(credits?.balance);
  const used = money(credits?.total_used);
  const summary = (state, models = []) => ({ state, balance, used, models });
  if (balance === null) return summary('unknown');
  if (balance <= 0) return summary('empty');
  if (balance > 5 || credits.token_pass != null) return summary('restricted');
  const rows = catalog?.data;
  const runtime = catalog?.request_context_availability?.http;
  if (!Array.isArray(rows) || (runtime?.status ?? runtime) !== 'available') return summary('unknown');
  const freeRestriction = rows.some((row) => {
    const verdict = row?.model_eligibility;
    if (verdict?.evaluated_runtime !== 'http' || verdict.status !== 'ineligible') return false;
    const reason =
      typeof verdict.reason === 'string' ? verdict.reason.toLowerCase().replaceAll('-', '_') : '';
    return /^(?:model_)?(?:not_(?:available|allowed|eligible|supported)_(?:on|for|in)_free_tier|free_tier_(?:model_)?(?:not_allowed|not_eligible|not_supported|unavailable|restricted|restriction|excluded|blocked|disallowed))$/.test(
      reason,
    );
  });
  if (!freeRestriction) return summary('unknown');
  const models = configured.filter((id) => {
    const matches = rows.filter((row) => row?.id === id);
    const verdict = matches[0]?.model_eligibility;
    return matches.length === 1 && verdict?.evaluated_runtime === 'http' && verdict.status === 'eligible';
  });
  return summary(models.length ? 'free' : 'restricted', models);
}

async function read(token) {
  if (!token) return inspect();
  const [credits, catalog] = await Promise.all([
    lookup(token, 'credits'),
    lookup(token, 'models?include_availability'),
  ]);
  return inspect(credits, catalog);
}
async function requireFree(token, model) {
  const check = await read(token);
  if (check.state === 'free' && check.models.includes(model)) return;
  // A second text model can be attempted only if it also passes its own fresh check.
  const alternate = check.state === 'free' && model === textModels[0] && check.models.includes(textModels[1]);
  throw Object.assign(Error(alternate ? 'model-unavailable' : 'gateway-402'), { code: 402 });
}
module.exports = { read, requireFree, textModels, voiceModels };
