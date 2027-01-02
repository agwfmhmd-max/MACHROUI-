'use strict';
const roster = require('../site-config').AUTH_USERS.filter((a) => !a.admin);
const ids = [
  'oral',
  'speech',
  'gaps',
  'group',
  'audit',
  'market',
  'monte',
  'optim',
  'coach',
  'progress',
  'bank',
  'readiness',
  'archive',
  'usage',
  'storm',
];
const operations = ['text', 'design', 'sources', 'speak', 'transcribe'];
const name = (a) => roster.find((u) => u.email === a)?.name || 'MDA • Admin';
const member = (n) => roster.find((a) => a.name === n)?.email;
const check = (ok, code = 403) => {
  if (!ok) throw Object.assign(Error('campus'), { code });
};
const valid = (id) => typeof id === 'string' && /^[a-zA-Z0-9-]{5,80}$/.test(id);
async function rights(call, project = null) {
  const list = await call('rpc/machroui_available', 'POST', { project });
  return Object.fromEntries(ids.map((key) => [key, list?.includes(key) === true]));
}
async function guard(call, user, key, id) {
  check(ids.includes(key) && valid(id));
  const [rows, grant] = await Promise.all([
    call('machroui_projects?select=id,owner_id,kind,rev&expires_at=is.null&id=eq.' + id),
    user.admin ? null : rights(call, id),
  ]);
  check(rows.length === 1 && rows[0].id === id && (user.admin ? rows[0].owner_id === user.id : grant[key]));
  return rows[0];
}
async function charge(call, user, body, operation) {
  const project = valid(body.projectId) ? body.projectId : '-';
  if (!user.admin) check(project !== '-');
  check((await call('rpc/machroui_charge', 'POST', { project, operation })) === true, 429);
}
async function endpoint(call, user, b) {
  const { feature, action, id } = b;
  if (action === 'pending') {
    check(user.admin && feature === 'usage');
    return { count: await call('rpc/machroui_review_ai', 'POST', { command: 'count' }) };
  }
  if (action === 'credits' || action === 'decide') {
    check(user.admin && feature === 'usage');
    return require('./allowance').dashboard(call, b, name);
  }
  if (action === 'access' || action === 'publish' || action === 'budget') {
    check(user.admin);
    if (action === 'publish') {
      const { audience, targets, starts, ends } = b;
      check(
        ids.includes(feature) &&
          ['all', 'none', 'members', 'projects'].includes(audience) &&
          Array.isArray(targets),
        400,
      );
      const chosen = audience === 'members' ? targets.map(member) : audience === 'projects' ? targets : [];
      check(
        !['members', 'projects'].includes(audience) ||
          (chosen.length && chosen.every((v) => (audience === 'members' ? !!v : valid(v)))),
        400,
      );
      check(
        [starts, ends].every(
          (v) => v === null || (typeof v === 'string' && Number.isFinite(Date.parse(v))),
        ) &&
          (!ends || !starts || Date.parse(starts) < Date.parse(ends)),
        400,
      );
      if (audience === 'projects') {
        const active = await call('machroui_projects?select=id&expires_at=is.null');
        check(
          chosen.every((k) => active.some((p) => p.id === k)),
          400,
        );
      }
      await call('machroui_access?on_conflict=feature', 'POST', {
        feature,
        audience,
        targets: [...new Set(chosen)],
        starts,
        ends,
      });
    }
    if (action === 'budget') {
      const { scope, ceiling, usd } = b;
      const target = scope === 'global' ? '*' : scope === 'member' ? member(b.target) : b.target;
      check(['global', 'project', 'member', 'rate'].includes(scope) && !!target, 400);
      if (scope === 'rate') check(operations.includes(target) && ceiling === null, 400);
      if (scope === 'project') await guard(call, user, 'usage', target);
      check(
        (ceiling === null || (Number.isInteger(ceiling) && ceiling >= 0 && ceiling <= 1e6)) &&
          (usd === null || (Number.isFinite(usd) && usd >= 0 && usd < 1e6)),
        400,
      );
      await call('machroui_budget?on_conflict=scope,target', 'POST', { scope, target, ceiling, usd });
    }
    const [rules, budgets] = await Promise.all([
      call('machroui_access?select=*'),
      call('machroui_budget?select=*'),
    ]);
    return {
      rules: rules.map((r) => ({
        ...r,
        targets: r.audience === 'members' ? r.targets.map(name) : r.targets,
      })),
      budgets: budgets.map((r) => ({ ...r, target: r.scope === 'member' ? name(r.target) : r.target })),
    };
  }
  const current = await guard(call, user, feature, id);
  if (action === 'open') return { ok: true, rev: current.rev };
  if (feature === 'storm')
    return require('./storm').endpoint(call,user,b,current,()=>guard(call,user,feature,id),charge);
  if (feature === 'market' && action === 'market') {
    const value = await require('./field').field(
      call,
      user.admin,
      id,
      { id, market: '1' },
      null,
      undefined,
      true,
    );
    return {
      participants: value.participants || 0,
      questions: value.questions || [],
      rows: value.rows || [],
    };
  }
  if (feature === 'usage' && action === 'usage') {
    const since = new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10);
    let rows = [];
    for (let i = 0; i < 10000; i += 500) {
      const batch = await call(
        'machroui_usage?select=*&day=gte.' +
          since +
          '&order=day.desc,pid,account,category&limit=500&offset=' +
          i,
      );
      rows.push(...batch);
      if (batch.length < 500) break;
    }
    return {
      rows: rows.map((r) => ({ ...r, account: user.admin ? name(r.account) : 'me' })),
      budgets: user.admin
        ? (await call('machroui_budget?select=*')).map((r) => ({
            ...r,
            target: r.scope === 'member' ? name(r.target) : r.target,
          }))
        : [],
    };
  }
  if (feature === 'progress') {
    if (action === 'save') {
      check(Array.isArray(b.scores) && b.scores.length >= 1 && b.scores.length <= 8, 400);
      const records = b.scores.map(({ topic, mark, seconds }) => {
        check(
          [
            'oral',
            'speech',
            'group',
            'coach',
            'finance',
            'investor',
            'bank',
            'marketing',
            'insurance',
          ].includes(topic) &&
            Number.isFinite(mark) &&
            mark >= 0 &&
            mark <= 20 &&
            Number.isInteger(seconds) &&
            seconds >= 0 &&
            seconds <= 14400,
          400,
        );
        return { pid: id, topic, mark, seconds };
      });
      await call('machroui_practice', 'POST', records);
    }
    return {
      records: await call(
        'machroui_practice?select=topic,seconds,mark,created&pid=eq.' + id + '&order=created.desc&limit=250',
      ),
    };
  }
  if (feature === 'archive') {
    if (action === 'versions') {
      const offset = Number(b.offset || 0);
      check(Number.isSafeInteger(offset) && offset >= 0, 400);
      return {
        rev: current.rev,
        rows: await call(
          'machroui_archive?select=seq,source,created,revision&pid=eq.' +
            id +
            '&order=seq.desc&limit=30&offset=' +
            offset,
        ),
      };
    }
    check(action === 'version' && Number.isSafeInteger(b.seq), 400);
    const [r] = await call('machroui_archive?select=*&pid=eq.' + id + '&seq=eq.' + b.seq);
    check(r && r.pid === id);
    if (r.source === 'solar') {
      check(current.kind === 'solar');
      return { solar: r.snapshot, rev: current.rev };
    }
    const { open, privateKey } = require('./studies');
    const [old] = open(
      r.snapshot,
      await privateKey(current.owner_id, false),
      'machroui:project:v2:' + current.owner_id + ':' + id,
    );
    check(old.id === id && old.rev === r.revision && old.study.kind === current.kind);
    return { study: old.study, rev: current.rev };
  }
  check(false, 400);
}
module.exports = { guard, rights, charge, endpoint };
