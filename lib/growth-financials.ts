import 'server-only';
import {getStripe} from './stripe';
import {financialPeriod,collectFinancialSummary} from './stripe-financial-summary.mjs';

export async function readGrowthFinancials(projectId:string,accountId:string,from:string,until:string){
 const key=process.env.STRIPE_SECRET_KEY||'';
 if((process.env.VERCEL_ENV&&process.env.VERCEL_ENV!=='production')||! /^(sk|rk)_live_/.test(key))throw Error('FINANCIAL_LIVE_ONLY');
 const at=new Date(),period=financialPeriod(from,until,at),stripe=getStripe();
 const account=await stripe.accounts.retrieve(null,{}, {timeout:8000,maxNetworkRetries:0});
 if(account.id!==accountId)throw Error('FINANCIAL_ACCOUNT');
 return collectFinancialSummary({projectId,accountId:account.id,defaultCurrency:account.default_currency,period,at,
  readPage:(params:any,timeout:number)=>stripe.balanceTransactions.list(params,{timeout,maxNetworkRetries:0})});
}
