import {providerStatus} from '../../../lib/providers.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(){return Response.json(providerStatus())}
