import {listAudits,createAudit,executeAudit} from '../../../lib/store.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(){return Response.json(listAudits())}
export async function POST(req){
 try{const input=await req.json();if(listAudits().filter(a=>['queued','running','analyzing'].includes(a.status)).length>=2)return Response.json({error:'Two audits are already active. Cancel or wait for one before starting.'},{status:429});
 const a=createAudit(input);void executeAudit(a.id);return Response.json(a,{status:202})}catch(e){return Response.json({error:String(e.message||e)},{status:400})}
}
