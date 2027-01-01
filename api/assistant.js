'use strict';
const { identity } = require('../server/access.js');
const { generate, sanitize } = require('../server/generate.js');
const requests = new Map();
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const user = await identity(req);
    const id = user?.id;
    if (!id) return res.status(401).json({ error: 'auth' });
    const practice = req.body?.mode === 'practice';
    const practiceVoice = req.body?.mode === 'practice-voice';
    const extended = practice || practiceVoice;
    const campus = require('../server/campus');
    const checkAccess = async () => {
      const call = require('../server/projects').rest(req.headers.authorization);
      if (extended) return campus.guard(call, user, req.body.feature, req.body.projectId);
      return require('../server/tools').allow(call, user, 'jury', req.body.projectId);
    };
    if (practiceVoice && !['oral', 'group', 'speech', 'coach', 'bank'].includes(req.body.feature))
      return res.status(403).json({ error: 'scope' });
    const voice = practiceVoice || req.body?.mode === 'jury-voice';
    const jury = practice || voice || req.body?.mode === 'jury';
    const design = req.body?.mode === 'survey-design';
    if (design && !user.admin) return res.status(403).json({ error: 'scope' });
    const sources = req.body?.mode === 'sources';
    const full = sources || req.body?.mode === 'study';
    const brief = practice
      ? require('../server/practice').prepare(req.body)
      : jury
        ? (voice ? require('../server/jury-voice') : require('../server/jury')).brief(req.body)
        : design
          ? require('../server/survey-design').brief(req.body)
          : full
            ? require('../server/research').brief(req.body)
            : sanitize(req.body);
    if (jury) {
      if (!brief) return res.status(400).json({ error: 'brief' });
      await checkAccess();
    } else if (!user.admin) {
      const query = require('../server/projects').rest(req.headers.authorization);
      const [assigned, flags] = await Promise.all([
        query('machroui_projects?select=id,kind'),
        query('machroui_features?select=assistant'),
      ]);
      if (flags[0]?.assistant !== true) return res.status(403).json({ error: 'disabled' });
      if (
        assigned.length !== 1 ||
        !full ||
        assigned[0].id !== req.body.projectId ||
        assigned[0].kind !== brief?.kind
      )
        return res.status(403).json({ error: 'scope' });
    }
    if (!brief) return res.status(400).json({ error: 'brief' });
    // Reserve the original quota for starting and grading sessions and other text tasks.
    let bucket = id,
      limit = 5;
    if (voice && brief.action === 'transcribe' && req.body.turn === 'follow') {
      bucket += ':follow-audio';
    } else if (voice) {
      bucket += ':' + brief.action;
      limit = brief.action === 'speak' ? 20 : 8;
    } else if (practice) {
      bucket += ':practice';
      limit = 18;
    } else if (jury && brief.round === 'follow') {
      bucket += ':follow';
      limit = 10;
    }
    const deviceOutput = req.body?.deviceOutput;
    if (deviceOutput != null) {
      if (
        voice ||
        sources ||
        typeof deviceOutput !== 'string' ||
        !deviceOutput.trim() ||
        deviceOutput.length > 60000
      )
        return res.status(400).json({ error: 'invalid' });
      bucket += ':validate';
    }
    const now = Date.now(),
      recent = (requests.get(bucket) || []).filter((t) => t > now - 60000);
    if (recent.length >= limit) return res.status(429).json({ error: 'limit' });
    requests.set(bucket, [...recent, now]);
    // Count a user operation once, only after its first eligible model passes the free check.
    let reserved;
    function reserve() {
      if (!process.env.VERCEL && process.env.MACHROUI_TRACK !== '1') return;

      const operation = voice ? brief.action : design ? 'design' : sources ? 'sources' : 'text';
      return (reserved ||= campus.charge(
        require('../server/projects').rest(req.headers.authorization),
        user,
        req.body,
        operation,
      ));
    }
    const policy = require('../server/allowance').policy(
      require('../server/projects').rest(req.headers.authorization),
      req.body,
      brief,
      reserve,
    );
    if (jury) {
      const result = await (
        practice
          ? require('../server/practice')
          : voice
            ? require('../server/jury-voice')
            : require('../server/jury')
      ).generate(brief, policy);
      await checkAccess();
      return res.status(200).json(result);
    }
    if (design) {
      const proposal = await require('../server/survey-design').generate(brief, policy);
      return res.status(200).json({ proposal });
    }
    if (sources) {
      await reserve();
      const { search, expand } = require('../server/research');
      const keywords = {
        cycle: 'waste recycling',
        care: 'health services',
        field: 'agricultural production',
        route: 'transport logistics',
        book: 'education training',
        bank: 'financial inclusion',
      }[require('../atelier/model').identity(brief).sector];
      const references = await expand(await search(brief), { keywords, subject: brief.title });
      return res.status(200).json({ references: require('../server/evidence').curate(brief, references) });
    }
    return res.status(200).json({ draft: await generate(brief, full, policy) });
  } catch (e) {
    if (e.code === 402 || e.message === 'gateway-402')
      return res
        .status(402)
        .json({
          error: 'free_only',
          ...(e.review ? { review: e.review } : {}),
          ...(req.body?.offerDevice === true && e.deviceTask ? { deviceTask: e.deviceTask } : {}),
        });
    if (e.code === 429) return res.status(429).json({ error: 'budget' });
    if (e.code === 403) return res.status(403).json({ error: 'scope' });
    if (e.code === 401 && e.message === 'revoked') return res.status(401).json({ error: 'revoked' });
    const code = /^gateway-\d+$/.test(e.message)
      ? e.message
      : ['configuration', 'format'].includes(e.message)
        ? e.message
        : e.name === 'TimeoutError'
          ? 'timeout'
          : 'network';
    console.warn('MACHROUI assistant', code);
    return res.status(code === 'gateway-429' ? 429 : 503).json({ error: code });
  }
};
