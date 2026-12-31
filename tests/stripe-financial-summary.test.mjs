import test from 'node:test';
import assert from 'node:assert/strict';
import {financialPeriod,recentFinancialPeriod,israelMidnight,collectFinancialSummary} from '../lib/stripe-financial-summary.mjs';
const at=new Date('2026-12-31T10:00:00Z'),period=financialPeriod('2026-12-01','2026-12-28',at);
const transaction=(id,type,amount,fee,currency='eur')=>({id,type,amount,fee,net:amount-fee,currency,created:period.start+3600,description:'PRIVATE_DESCRIPTION',source:{email:'PRIVATE_CUSTOMER'}});
const options={projectId:'dialogora',accountId:'acct_expected',defaultCurrency:'eur',period,at};
test('financial periods contain only complete Israeli calendar days and handle DST correctly',()=>{
 assert.deepEqual(recentFinancialPeriod(at),{from:'2026-11-30',until:'2026-12-30'});
 for(const dates of [['2026-12-31','2026-12-31'],['2026-11-01','2026-12-30'],['2026-02-30','2026-03-01'],['2026-12-28','2026-12-01']])assert.throws(()=>financialPeriod(...dates,at),/FINANCIAL_DATES/);
 assert.equal(israelMidnight('2026-03-28')-israelMidnight('2026-03-27'),23*3600);
 assert.equal(israelMidnight('2026-10-26')-israelMidnight('2026-10-25'),25*3600);
 assert.equal(israelMidnight('2026-12-01'),Date.parse('2026-11-30T22:00:00Z')/1000);
});
test('read-only pagination aggregates integer minor units without mixing currencies, payouts or private data',async()=>{
 const calls=[];const summary=await collectFinancialSummary({...options,readPage:async(query)=>{calls.push(query);return calls.length===1?{data:[transaction('charge','charge',10000,330),transaction('refund','refund',-2000,-20)],has_more:true}:{data:[transaction('usd','payment',5000,100,'usd'),transaction('payout','payout',-7500,0),transaction('dispute','adjustment',-500,10)],has_more:false};}});
 assert.equal(calls[1].starting_after,'refund');assert.deepEqual(calls[0].created,{gte:period.start,lt:period.end});assert.equal(summary.complete,true);assert.equal(summary.transactionCount,5);
 const eur=summary.rows.find(r=>r.currency==='EUR'),usd=summary.rows.find(r=>r.currency==='USD');assert.equal(eur.grossPaymentsMinor,10000);assert.equal(eur.refundsMinor,2000);assert.equal(eur.feesMinor,320);assert.equal(eur.otherAmountMinor,-8000);assert.equal(eur.balanceNetMinor,-320);assert.equal(usd.grossPaymentsMinor,5000);assert(!JSON.stringify(summary).includes('PRIVATE'));assert(!JSON.stringify(summary).includes('starting_after'));
});
test('empty complete readings prove no movements; incomplete, duplicate or malformed pages never become totals',async()=>{
 const empty=await collectFinancialSummary({...options,readPage:async()=>({data:[],has_more:false})});assert.equal(empty.transactionCount,0);assert.deepEqual(empty.rows,[]);
 await assert.rejects(collectFinancialSummary({...options,maxPages:1,readPage:async()=>({data:[transaction('one','charge',100,2)],has_more:true})}),/FINANCIAL_INCOMPLETE/);
 await assert.rejects(collectFinancialSummary({...options,readPage:async()=>({data:[transaction('one','charge',100,2),transaction('one','charge',100,2)],has_more:false})}),/FINANCIAL_TRANSACTION/);
 await assert.rejects(collectFinancialSummary({...options,readPage:async()=>({data:[{...transaction('one','charge',100,2),net:12}],has_more:false})}),/FINANCIAL_AMOUNT/);
 await assert.rejects(collectFinancialSummary({...options,readPage:async()=>{throw Error('permission denied');}}),/permission denied/);
});
