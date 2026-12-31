import {readAuthorized,telemetryResponse} from '../../../lib/growth-bridge';
import {readGrowthFinancials,financialFailureCode} from '../../../lib/growth-financials';
export const dynamic='force-dynamic';export const runtime='nodejs';export const maxDuration=60;
export async function GET(req:Request){
 if(!readAuthorized(req))return telemetryResponse({error:'Unauthorized'},401);
 try{const u=new URL(req.url);return telemetryResponse(await readGrowthFinancials('counselor','acct_1UGDxCKDR9iS5bOY',u.searchParams.get('from')||'',u.searchParams.get('until')||''));}
 catch(error){return telemetryResponse({error:'Financial reading unavailable',code:financialFailureCode(error)},503);}
}
