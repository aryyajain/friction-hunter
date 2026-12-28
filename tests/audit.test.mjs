import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeUrl,publicIPv4,safeLink,inspectPage,runSite,benchmark} from '../lib/audit-engine.mjs';
import {providerStatus,getRecommendations} from '../lib/providers.mjs';
test('URL checks reject private and credential-bearing targets',()=>{
 for(const url of ['localhost','http://127.0.0.1','http://169.254.169.254','http://10.0.0.2','https://foo:bar@example.com','https://example.com:8080'])assert.throws(()=>normalizeUrl(url),url);
 assert.equal(normalizeUrl('example.com').href,'https://example.com/');
 assert.equal(publicIPv4('192.168.1.1'),false);assert.equal(publicIPv4('8.8.8.8'),true);assert.equal(publicIPv4('::1'),false);
});
test('safe link filter rejects external, checkout, login, queries and fragments',()=>{
 const base=new URL('https://example.com/');
 for(const u of ['https://evil.example.net','/checkout','/cart','/logout','/product?x=1','#top','/file.pdf'])assert.equal(safeLink(u,base),null,u);
 assert.equal(safeLink('/products',base).href,'https://example.com/products');
});
test('real HTML fixture inspection generates evidence-linked findings',()=>{
 const fixture={html:'<html><head></head><body><img src="1"><a href="/products">Products</a></body></html>',url:'https://example.com/',status:200,timeMs:120};
 const result=inspectPage(fixture,'mobile');assert.equal(result.evidence.missingAlt,1);assert.ok(result.findings.find(x=>x.title.includes('viewport')));assert.ok(result.findings.every(x=>x.evidenceId===result.evidence.id));assert.equal(result.links[0].url,'https://example.com/products');
});
test('site runner uses bounded same-site reads, not fabricated task completion',async()=>{
 let calls=[];const run=await runSite('https://example.com','desktop','Find products',()=>{},async u=>{calls.push(u.href);return {html:'<title>Products</title><h1>Products</h1><a href="/products">Products</a>',url:u.href,status:200,timeMs:100}});
 assert.equal(run.outcome,'Inspected');assert.equal(run.taskCompleted,null);assert.equal(run.pages.length,2);assert.equal(calls.length,2);assert.equal(benchmark([run])[0].responseMs,100);
});
test('blocked request produces blocked status without fake metrics',async()=>{
 const run=await runSite('https://example.com','desktop','Find products',()=>{},async()=>{throw Error('Network unavailable')});assert.equal(run.outcome,'Blocked');assert.equal(benchmark([run])[0].responseMs,null);assert.equal(run.findings.length,0);
});
test('provider status never exposes a key; rules mode needs no network',async()=>{
 assert.equal(providerStatus().length,3);assert.ok(providerStatus().every(p=>!Object.hasOwn(p,'key')));
 assert.deepEqual(await getRecommendations('rules',[],'test'),{status:'Rules only',recommendations:[]});
});

test('Gemini falls back only to a listed stable Flash text model after a 404',async()=>{
 const {geminiGenerate}=await import('../lib/providers.mjs');
 const ops=[];
 const transport=async (url,opts)=>{
  ops.push({url,method:opts.method||'GET'});
  if(url.endsWith('gemini-2.5-flash:generateContent'))return new Response('{}',{status:404});
  if(url.includes('?pageSize'))return new Response(JSON.stringify({models:[
   {name:'models/gemini-3.5-flash-lite',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-3.8-flash',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-4-carbon',supportedGenerationMethods:['generateContent']},
   {name:'models/gemini-3.9-flash-preview',supportedGenerationMethods:['generateContent']}
  ]}),{status:200});
  return new Response(JSON.stringify({candidates:[]}),{status:200});
 };
 const result=await geminiGenerate('test-key','gemini-2.5-flash',{},transport);
 assert.equal(result.actualModel,'gemini-3.5-flash-lite');
 assert.equal(result.fallback,true);assert.equal(ops.length,3);
 assert.equal(result.response.status,200);
});
