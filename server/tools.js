'use strict';
const members = require('../site-config').AUTH_USERS.filter((m) => !m.admin);
const features = ['jury', 'defense'];
const nameOf = (email) => members.find((m) => m.email === email)?.name;
const check = (ok, code = 403) => {
  if (!ok) throw Object.assign(Error('tools'), { code });
};
async function permissions(call, user, body) {
  if (body) {
    check(user.admin);
    const { feature, scope, names } = body;
    check(features.includes(feature) && ['all', 'selected', 'none'].includes(scope), 400);
    const list = scope === 'selected' ? names : [];
    check(
      Array.isArray(list) && list.length <= members.length && (scope !== 'selected' || list.length > 0),
      400,
    );
    const audience = scope === 'all' ? ['*'] : list.map((n) => members.find((m) => m.name === n)?.email);
    check(audience.every(Boolean) && new Set(audience).size === audience.length, 400);
    await call('rpc/machroui_set_tool', 'POST', { tool: feature, audience });
  }
  const grants = await call('machroui_tools?select=feature,member');
  return Object.fromEntries(
    features.map((key) => {
      const ids = grants.filter((g) => g.feature === key).map((g) => g.member);
      const all = ids.includes('*');
      if (!user.admin) return [key, all || ids.includes(user.email)];
      return [
        key,
        { scope: all ? 'all' : ids.length ? 'selected' : 'none', names: ids.map(nameOf).filter(Boolean) },
      ];
    }),
  );
}
async function allow(call, user, tool, id) {
  check(features.includes(tool) && typeof id === 'string' && /^[a-zA-Z0-9-]{5,80}$/.test(id));
  const [projects, rights] = await Promise.all([
    call('machroui_projects?select=id&expires_at=is.null&id=eq.' + id),
    user.admin ? null : permissions(call, user),
  ]);
  check(projects.length === 1 && projects[0].id === id && (user.admin || rights[tool] === true));
}
async function activity(call, user) {
  check(user.admin);
  const records = await call(
    'machroui_activity?select=pid,member,edits,questionnaires,last_edit&order=last_edit.desc',
  );
  return records.map(({ member, ...r }) => ({ ...r, name: nameOf(member) })).filter((r) => r.name);
}
module.exports = { permissions, allow, activity };
