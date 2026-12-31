import 'server-only';
import {getStripe} from './stripe';
import {financialPeriod,collectFinancialSummary} from './stripe-financial-summary.mjs';
export function financialFailureCode(error:unknown){
 const e=error as {message?:string;statusCode?:number};
 if(e?.statusCode===401)return 'STRIPE_AUTH_REJECTED';
 if(e?.statusCode===403)return 'STRIPE_READ_DENIED';
 if(e?.statusCode===429)return 'STRIPE_RATE_LIMIT';
 return ['FINANCIAL_LIVE_ONLY','FINANCIAL_ACCOUNT','FINANCIAL_DATES','FINANCIAL_INCOMPLETE','FINANCIAL_PAGE','FINANCIAL_AMOUNT','FINANCIAL_TRANSACTION','FINANCIAL_SCOPE','FINANCIAL_DEADLINE'].includes(e?.message||'')?e.message!:'STRIPE_READ_UNAVAILABLE';
}

export async function readGrowthFinancials(projectId:string,accountId:string,from:string,until:string){
 const key=process.env.STRIPE_SECRET_KEY||'';
 if((process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')||! /^(sk|rk)_live_/.test(key))throw Error('FINANCIAL_LIVE_ONLY');
 const at=new Date(),period=financialPeriod(from,until,at),stripe=getStripe();
 const account=await stripe.accounts.retrieve(null,{}, {timeout:8000,maxNetworkRetries:0});
 if(account.id!==accountId)throw Error('FINANCIAL_ACCOUNT');
 return collectFinancialSummary({projectId,accountId:account.id,defaultCurrency:account.default_currency,period,at,
  readPage:(params:any,timeout:number)=>stripe.balanceTransactions.list(params,{timeout,maxNetworkRetries:0})});
}
