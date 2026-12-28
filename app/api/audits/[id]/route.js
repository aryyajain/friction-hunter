import {readAudit,updateAudit} from '../../../../lib/store.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(_req,{params}){const {id}=await params;const a=readAudit(id);return a?Response.json(a):Response.json({error:'Audit not found'},{status:404})}
export async function PATCH(req,{params}){const {id}=await params;const a=updateAudit(id,await req.json());return a?Response.json(a):Response.json({error:'Audit not found'},{status:404})}
