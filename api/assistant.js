'use strict';
const { supervisor } = require('../server/access.js');
const { generate, sanitize } = require('../server/generate.js');
const requests = new Map();
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  // Preview-only, fixed synthetic input. Runs once per deployment and language.
  if(req.method==='GET'&&process.env.VERCEL_ENV==='preview'){
    const {put}=require('@vercel/blob');
    const lang=req.query?.lang==='ar'?'ar':'fr';
    const path='checks/'+process.env.VERCEL_DEPLOYMENT_ID+'-'+lang+'.json';
    try{
      await put(path,'{}',{access:'private',addRandomSuffix:false,allowOverwrite:false});
    }catch{return res.status(409).json({error:'check-unavailable'})}
    try{
      const model=require('../atelier/model.js');
      global.ResearchModel=model;require('../atelier/assistant.js');
      const sample=model.create(lang==='fr'?'takaful':'mobile',lang);
      const result=await generate(sample);
      const p=global.ResearchAI.parse(JSON.stringify(result),sample);
      return res.status(200).json({ok:model.valid(p),questions:p.questions.length,lang,example:p.questions[0].q});
    }catch(e){return res.status(502).json({error:/^(configuration|gateway-\d+|format)$/.test(e.message)?e.message:e.name})}
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  try {
    const id = await supervisor(req);
    if (!id) return res.status(401).json({ error: 'auth' });
    const brief = sanitize(req.body);
    if (!brief) return res.status(400).json({ error: 'brief' });
    const now = Date.now(),
      recent = (requests.get(id) || []).filter((t) => t > now - 60000);
    if (recent.length >= 5) return res.status(429).json({ error: 'limit' });
    requests.set(id, [...recent, now]);
    return res.status(200).json({ draft: await generate(brief) });
  } catch (e) {
    const code=/^gateway-\d+$/.test(e.message)?e.message:['configuration','format'].includes(e.message)?e.message:e.name==='TimeoutError'?'timeout':'network';
    console.warn('MACHROUI assistant',code);
    return res.status(code==='gateway-429'?429:503).json({error:code});
  }
};
