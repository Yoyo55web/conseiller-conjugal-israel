import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const at=Date.parse('2026-12-31T10:00:00Z');
const projectId='counselor',accountId='acct_1UGDxCKDR9iS5bOY';
async function compile(path,mapping){let source=ts.transpile(await readFile(new URL(path,import.meta.url),'utf8'),{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}).replace("import 'server-only';",'');for(const [key,url]of Object.entries(mapping))source=source.replaceAll("'"+key+"'",JSON.stringify(url));return data(source);}
async function route(){const helper=await compile('../lib/growth-financials.ts',{'./stripe':data(`export const getStripe=()=>{const h=globalThis.growthFinancialHarness;h.clients++;return {accounts:{retrieve:async(id,params,options)=>{h.accountCalls++;if(h.failure)throw h.failure;assertRead(id,params,options);return {id:h.accountId,default_currency:'eur'};}},balanceTransactions:{list:async(params,options)=>{h.pages++;if(options.maxNetworkRetries!==0||options.timeout>8000)throw Error('UNBOUNDED');return h.page;}}};};function assertRead(id,params,options){if(id!==null||Object.keys(params).length||options.maxNetworkRetries!==0)throw Error('ACCOUNT_SCOPE');}`),'./stripe-financial-summary.mjs':new URL('../lib/stripe-financial-summary.mjs',import.meta.url).href});return import(await compile('../app/api/growth-financials/route.ts',{'../../../lib/growth-financials':helper,'../../../lib/growth-bridge':data(`export const readAuthorized=req=>req.headers.get('authorization')==='Bearer fixture-only';export const telemetryResponse=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});`)}));}
test('the private financial route refuses anonymous, preview, test-mode, wrong-account and incomplete reads',async(t)=>{
 t.mock.timers.enable({apis:['Date'],now:at});const previous={key:process.env.STRIPE_SECRET_KEY,vercel:process.env.VERCEL_ENV};process.env.STRIPE_SECRET_KEY='sk_live_fixture_only';process.env.VERCEL_ENV='production';
 const h={clients:0,accountCalls:0,pages:0,accountId,page:{data:[],has_more:false}};globalThis.growthFinancialHarness=h;
 try{const api=await route(),url='https://fixture.invalid/api/growth-financials?from=2026-11-30&until=2026-12-30',authorized=()=>new Request(url,{headers:{authorization:'Bearer fixture-only'}});
  assert.equal((await api.GET(new Request(url))).status,401);assert.equal(h.clients,0);
  process.env.VERCEL_ENV='preview';assert.equal((await api.GET(authorized())).status,503);assert.equal(h.clients,0);process.env.VERCEL_ENV='production';
  process.env.STRIPE_SECRET_KEY='sk_test_fixture_only';assert.equal((await api.GET(authorized())).status,503);assert.equal(h.clients,0);process.env.STRIPE_SECRET_KEY='sk_live_fixture_only';
  h.accountId='acct_wrong';assert.equal((await api.GET(authorized())).status,503);assert.equal(h.pages,0);h.accountId=accountId;
  const good=await api.GET(authorized());assert.equal(good.status,200);assert.equal(good.headers.get('Cache-Control'),'private, no-store');const reading=await good.json();assert.equal(reading.projectId,projectId);assert.equal(reading.complete,true);assert.equal(reading.transactionCount,0);
  for(const [statusCode,expected] of [[401,'STRIPE_AUTH_REJECTED'],[403,'STRIPE_READ_DENIED']]){h.failure={statusCode,message:'PRIVATE_PROVIDER_SENTINEL'};const denied=await api.GET(authorized());const denial=await denied.json();assert.equal(denial.code,expected);assert(!JSON.stringify(denial).includes('PRIVATE_PROVIDER_SENTINEL'));}h.failure=undefined;h.page={data:[],has_more:true};const bad=await api.GET(authorized());assert.equal(bad.status,503);const failed=await bad.json();assert.equal(failed.error,'Financial reading unavailable');assert.equal(failed.code,'FINANCIAL_PAGE');
 }finally{if(previous.key===undefined)delete process.env.STRIPE_SECRET_KEY;else process.env.STRIPE_SECRET_KEY=previous.key;if(previous.vercel===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=previous.vercel;delete globalThis.growthFinancialHarness;}
});
