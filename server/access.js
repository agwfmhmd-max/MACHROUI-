'use strict';
const config = require('../site-config.js');
async function identity(req) {
  const bearer = req.headers.authorization || '';
  if (!/^Bearer [^\s]+$/.test(bearer)) return null;
  const res = await fetch(config.SUPABASE_URL + '/auth/v1/user', {
    headers: { apikey: config.SUPABASE_ANON_KEY, Authorization: bearer },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    const { error_code } = await res.json().catch(() => ({}));
    console.warn(
      'MACHROUI identity check',
      res.status,
      /^[a-z_]{1,45}$/.test(error_code || '') ? error_code : 'unavailable',
    );
    if ([401, 403].includes(res.status) && error_code === 'session_not_found') {
      throw Object.assign(new Error('revoked'), { code: 401 });
    }
    if (res.status === 401 || res.status === 403) return null;
    throw Object.assign(new Error('identity unavailable'), { code: 503 });
  }
  const user = await res.json();
  if (
    !user.id ||
    !user.email_confirmed_at ||
    !config.AUTH_USERS.some((u) => u.email === user.email?.toLowerCase())
  )
    return null;
  const entry = config.AUTH_USERS.find((u) => u.email === user.email.toLowerCase());
  return { id: user.id, email: entry.email, admin: entry.admin === true };
}
const supervisor = async (req) => (await identity(req))?.id || null;
module.exports = { identity, supervisor };
