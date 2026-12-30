'use strict';
// On-demand preview, no live accounts, saved studies or response data.
const M=global.ResearchModel=require('../atelier/model');
require('../atelier/assistant');
const {generate}=require('./generate');
global.MachrouiCloud={request:async(route,input)=>({draft:await generate(input,true)})};
const tasks=[...Object.keys(M.presets).map(k=>M.create(k,'fr')),M.create('custom','fr',{title:'Collecte et recyclage des déchets plastiques à Nouakchott',audience:'Ménages',problem:'Déchets non triés',offer:'Collecte des déchets plastiques'}),...require('./ideas').missing([],[]).map(r=>r.study)];
async function verify(p){
 const d=await ResearchAI.dossier(p,p);
 if(!M.valid(d)||d.questions.length!==6||d.answers.length||(p.kind!=='solar'&&(!Number.isFinite(M.projection(d).npv)||M.simulator(d).steps.length<3)))throw Error('format');
}
(async()=>{
 if(tasks.length!==18)throw Error('catalog');
 let count=0;
 for(let i=0;i<tasks.length;i+=3){
 const rows=await Promise.allSettled(tasks.slice(i,i+3).map(verify));
 count+=rows.filter(r=>r.status==='fulfilled').length;
 console.log('Live drafts passed',count,'/',i+3);
 if(i===0 && count===0)break;
 }
 if(count!==18)process.exitCode=1;
})().catch(()=>{process.exitCode=1});
