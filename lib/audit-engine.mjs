import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import {randomUUID} from 'node:crypto';

const maxSize=4_000_000;
export function publicIPv4(ip) {
  if(net.isIP(ip)!==4)return false;
  const [a,b,c]=ip.split('.').map(Number);
  return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||b===0||b===2||b===88))||(a===198&&(b===18||b===19||b===51&&c===100))||(a===203&&b===0&&c===113));
}
export function normalizeUrl(input){
  let value=String(input||'').trim();if(!value)throw new Error('Enter a website URL.');
  if(!/^https?:\/\//i.test(value))value='https://'+value;
  let u;try{u=new URL(value)}catch{throw new Error('Invalid website URL.')}
  if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port||u.hostname==='localhost'||u.hostname.endsWith('.localhost')||u.hostname.endsWith('.local')||u.hostname.includes(':')||net.isIP(u.hostname)&&!publicIPv4(u.hostname)||!u.hostname.includes('.'))throw new Error('Only public HTTP(S) website URLs are allowed.');
  u.hash='';u.search='';return u;
}
const rootHost=u=>u.hostname.replace(/^www\./,'');
export function sameSite(a,b){return rootHost(a)===rootHost(b)}
const unsafe=/(?:^|[\/\-_])(?:logout|log-out|signout|delete|remove|unsubscribe|purchase|payment|pay|order|checkout|cart|basket|account|login|signin|register|subscribe|contact|send|submit|add-to-cart|download|reset|admin)(?:$|[\/\-_.])/i;
export function safeLink(raw,base){
  try{const u=new URL(raw,base);if(u.search||u.hash||!sameSite(u,base)||unsafe.test(u.pathname)||!/^(https?:)$/.test(u.protocol)||u.username||u.password||u.port||/\.(pdf|zip|exe|dmg|apk|docx?|mp4)$/i.test(u.pathname))return null;return normalizeUrl(u.href)}catch{return null}
}
export async function getPublic(url,allowed,device='desktop',depth=0){
  const u=normalizeUrl(url.href||url);if(!sameSite(u,allowed))throw new Error('Navigation outside the configured website was stopped.');
  if(depth>3)throw new Error('Too many redirects.');
  const ips=net.isIP(u.hostname)?[u.hostname]:await dns.resolve4(u.hostname);
  if(!ips.length||ips.some(ip=>!publicIPv4(ip)))throw new Error('URL resolves to a non-public or unsupported network address.');
  const selected=ips[0],start=Date.now();
  const result=await new Promise((resolve,reject)=>{
    const client=u.protocol==='https:'?https:http;
    const req=client.request(u,{method:'GET',headers:{'User-Agent':device==='mobile'?'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) FrictionHunter/0.1':'Mozilla/5.0 FrictionHunter/0.1','Accept':'text/html,application/xhtml+xml','Accept-Encoding':'identity'},family:4,lookup:(_host,_opts,cb)=>cb(null,selected,4)},res=>{
      const chunks=[];let count=0;res.on('data',chunk=>{count+=chunk.length;if(count>maxSize){req.destroy(new Error('Page exceeds scan size limit.'));return}chunks.push(chunk)});
      res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,html:Buffer.concat(chunks).toString('utf8'),url:u.href,timeMs:Date.now()-start}));res.on('error',reject);
    });req.setTimeout(9000,()=>req.destroy(new Error('Website request timed out.')));req.on('error',reject);req.end();
  });
  if(result.status>=300&&result.status<400&&result.headers.location){const target=new URL(result.headers.location,u);if(target.search||target.username||target.password||unsafe.test(target.pathname))throw new Error('Redirect requires an unsupported or sensitive URL.');return getPublic(target,allowed,device,depth+1)}
  if(result.status<200||result.status>=400)throw new Error('Website returned HTTP '+result.status+'.');
  if(!String(result.headers['content-type']||'').includes('html'))throw new Error('The website did not return an HTML page.');
  return result;
}
const attrs=str=>Object.fromEntries([...str.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].map(m=>[m[1].toLowerCase(),m[2]??m[3]??m[4]??'']));
const plain=s=>String(s||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const words=s=>plain(s).toLowerCase().match(/[a-z0-9]{3,}/g)||[];
export function inspectPage(page,device){
 const h=page.html,url=new URL(page.url),title=plain(h.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]),heads=[...h.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map(m=>plain(m[1])).filter(Boolean).slice(0,12);
 const img=[...h.matchAll(/<img\b([^>]*)>/gi)].map(m=>attrs(m[1]));
 const missingAlt=img.filter(a=>!Object.hasOwn(a,'alt')).length;
 const links=[...h.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map(m=>{const a=attrs(m[1]),label=plain(m[2])||a['aria-label']||a.title||''; const dest=safeLink(a.href||'',url);return dest&&dest.href!==url.href?{label:label.slice(0,140),url:dest.href}:null}).filter(Boolean).slice(0,90);
 const viewport=[...h.matchAll(/<meta\b([^>]*)>/gi)].map(m=>attrs(m[1])).find(a=>a.name?.toLowerCase()==='viewport');
 const text=plain(h).slice(0,6000);
 const evidence={id:randomUUID(),url:page.url,title:title||'(No page title)',device,status:page.status,timeMs:page.timeMs,headings:heads,links:links.slice(0,25),textPreview:text.slice(0,1300),imageCount:img.length,missingAlt,viewport:viewport?.content||null,capturedAt:new Date().toISOString(),kind:'HTML source'};
 const findings=[];
 const add=(title,category,severity,observation,recommendation)=>findings.push({id:randomUUID(),title,category,severity,confidence:'High',evidenceType:'HTML observation',observation,recommendation,evidenceId:evidence.id,url:page.url,device,status:'Open'});
 if(!title)add('Page title is missing','Navigation','Medium','The HTML document has no non-empty title element.','Add a descriptive, unique page title.');
 if(!viewport&&device==='mobile')add('Mobile viewport is not declared','Mobile usability','High','No viewport meta tag was present in the HTML response.','Add an appropriate responsive viewport declaration and verify on mobile.');
 if(missingAlt)add('Image alternative text is missing','Accessibility','Medium',missingAlt+' of '+img.length+' image elements do not have an alt attribute in this response.','Add descriptive alternative text to meaningful images; use empty alt text for decorative images.');
 if(!heads.length)add('No section headings found','Accessibility','Low','No H1–H3 headings were detected in the HTML source.','Use descriptive hierarchical headings to make the main content easier to navigate.');
 if(page.timeMs>3000)add('Slow initial HTML response','Performance','Medium','This individual HTTP response took '+(page.timeMs/1000).toFixed(1)+' seconds. This is not a browser performance metric.','Repeat the measurement and investigate server response time.');
 return {evidence,findings,links};
}
function scoreLink(link,task){
 const kw=words(task).filter(w=>!['find','reach','the','and','with','for','under','user','website','customer','check','page'].includes(w));
 const hay=(link.label+' '+new URL(link.url).pathname).toLowerCase();
 return kw.reduce((n,w)=>n+(hay.includes(w)?4:0),0)+(/product|shop|pricing|collection|catalog|services|about|delivery|shipping|returns|help|menu|search/i.test(hay)?1:0);
}
export async function runSite(url,device,task,onStep=()=>{},fetcher=getPublic){
 const root=normalizeUrl(url),seen=new Set(),pages=[],findings=[];let current=root,steps=0,reason='Bounded source scan completed.';
 try{
  for(let i=0;i<3;i++){
   if(seen.has(current.href))break;seen.add(current.href);
   const response=await fetcher(current,root,device);
   const result=inspectPage(response,device);pages.push(result.evidence);findings.push(...result.findings);onStep({site:root.href,device,url:response.url,message:'Inspected '+result.evidence.title});steps++;
   const next=result.links.filter(l=>!seen.has(l.url)).map(l=>({...l,score:scoreLink(l,task)})).sort((a,b)=>b.score-a.score)[0];if(!next||next.score===0)break;
   current=new URL(next.url);
  }
 }catch(error){reason=String(error.message||error).slice(0,200)}
 return {site:root.href,device,task,mode:'HTML source scan',outcome:pages.length?(reason.startsWith('Bounded')?'Inspected':'Partial'):'Blocked',reason,pages,findings,steps,taskCompleted:null};
}

export function benchmark(runs){
 return runs.map(r=>({site:r.site,device:r.device,pages:r.pages.length,issues:r.findings.length,missingAlt:r.pages.reduce((sum,p)=>sum+p.missingAlt,0),responseMs:r.pages.length?Math.round(r.pages.reduce((sum,p)=>sum+p.timeMs,0)/r.pages.length):null,status:r.outcome,journeyCompleted:r.taskCompleted}));
}
