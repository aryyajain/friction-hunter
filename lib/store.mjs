import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {normalizeUrl,runSite,benchmark} from './audit-engine.mjs';
import {getRecommendations} from './providers.mjs';
const dir=path.join(process.cwd(),'data','audits');fs.mkdirSync(dir,{recursive:true});
const file=id=>path.join(dir,id+'.json');
const valid=id=>/^[0-9a-f-]{36}$/.test(id);
export function readAudit(id){if(!valid(id))return null;try{return JSON.parse(fs.readFileSync(file(id),'utf8'))}catch{return null}}
function save(audit){const dst=file(audit.id),tmp=dst+'.tmp';fs.writeFileSync(tmp,JSON.stringify(audit,null,2));fs.renameSync(tmp,dst)}
export function listAudits(){return fs.readdirSync(dir).filter(f=>f.endsWith('.json')).map(f=>readAudit(f.slice(0,-5))).filter(Boolean).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))}
export function createAudit(input){
 const primary=normalizeUrl(input.url).href;const competitors=(Array.isArray(input.competitors)?input.competitors:[]).slice(0,3).map(s=>normalizeUrl(s).href);
 const sites=[...new Set([primary,...competitors])];const devices=input.device==='both'?['desktop','mobile']:[input.device==='mobile'?'mobile':'desktop'];
 const config={url:primary,sites,devices,task:String(input.task||'Explore navigation and find product information').slice(0,250),persona:String(input.persona||'First-time visitor').slice(0,80),provider:['openai','anthropic','gemini'].includes(input.provider)?input.provider:'rules',type:String(input.type||'journey').slice(0,30)};
 const audit={id:randomUUID(),createdAt:new Date().toISOString(),config,status:'queued',done:0,total:sites.length*devices.length,events:[],runs:[],findings:[],comparison:[],ai:{status:'Pending',recommendations:[]},mode:'Live HTML source audit',sample:false};save(audit);return audit;
}
export async function executeAudit(id){
 let a=readAudit(id);if(!a||a.status!=='queued')return;
 a.status='running';save(a);
 try{
 for(const site of a.config.sites)for(const device of a.config.devices){
  if(readAudit(id)?.status==='cancelled')return;
  const result=await runSite(site,device,a.config.task,e=>{if(readAudit(id)?.status==='cancelled')return;a.events.push({...e,at:new Date().toISOString()});save(a)});
  if(readAudit(id)?.status==='cancelled')return;
  a.runs.push(result);a.findings.push(...result.findings);a.done++;a.comparison=benchmark(a.runs);save(a);
 }
 a.status='analyzing';save(a);a.ai=await getRecommendations(a.config.provider,a.runs.flatMap(r=>r.pages),a.config.task);
 if(readAudit(id)?.status==='cancelled')return;
 a.status=a.runs.every(r=>r.outcome==='Blocked')?'failed':a.runs.some(r=>r.outcome!=='Inspected')?'partial':'completed';a.completedAt=new Date().toISOString();save(a);
 }catch(e){a.status='failed';a.error=String(e.message||e).slice(0,200);save(a)}
}
export function updateAudit(id,body){const a=readAudit(id);if(!a)return null;if(body.action==='cancel'&&['queued','running','analyzing'].includes(a.status))a.status='cancelled';if(body.action==='finding'&&['Open','Acknowledged','Resolved'].includes(body.status)){const f=a.findings.find(x=>x.id===body.findingId);if(f)f.status=body.status}save(a);return a}
