import {createAudit,executeAudit,readAudit} from '../lib/store.mjs';
import {providerStatus} from '../lib/providers.mjs';

const site=process.argv[2]||'https://www.apple.com';
const provider=providerStatus().find(p=>p.id==='gemini');
console.log('Provider:',provider.label,'| Model:',provider.model,'| Configured:',provider.configured);
const audit=createAudit({url:site,device:'both',task:'Find iPhone product details and compare available models',provider:'gemini',type:'journey'});
console.log('Audit queued:',audit.id);
await executeAudit(audit.id);
const result=readAudit(audit.id);
console.log('Audit status:',result.status);
for(const run of result.runs) {
  console.log(run.device,'|',run.outcome,'| Pages:',run.pages.length,'|',run.reason);
  for(const page of run.pages) console.log('  Evidence:',page.title,page.url);
}
for(const finding of result.findings) console.log('Finding:',finding.severity,finding.title,'—',finding.url);
console.log('Gemini analysis:',result.ai.status);
for(const rec of result.ai.recommendations) console.log('AI hypothesis:',rec.suggestion);
if(!provider.configured){
  console.log('Gemini standalone test skipped: no key configured.');
  process.exitCode=1;
}else{
  console.log('Standalone Gemini connectivity test (no website content) …');
  try{
    const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(provider.model)+':generateContent',{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
      body:JSON.stringify({contents:[{parts:[{text:'Reply with exactly: Friction Hunter API test successful.'}]}],generationConfig:{maxOutputTokens:64}}),
      signal:AbortSignal.timeout(15000)
    });
    const body=await response.json();
    console.log('Gemini HTTP status:',response.status);
    if(response.ok)console.log('Gemini reply:',body.candidates?.[0]?.content?.parts?.map(p=>p.text).filter(Boolean).join(' ')||'(no text)');
    else{console.log('Gemini error category:',body.error?.status||'Unknown');process.exitCode=1}
  }catch(e){console.log('Gemini connection failed:',e.cause?.code||e.name);process.exitCode=1}
}
console.log('Audit saved in local history:',result.id);
if(result.status!=='completed')process.exitCode=1;
