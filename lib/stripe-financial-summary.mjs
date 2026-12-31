// Only aggregate account movements returned by the server's existing Stripe
// connection. No customer, source, description or transaction ID leaves here.
const dateFormatter = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit'});
export function israelDay(at = new Date()) { return dateFormatter.format(at); }
export function shiftDay(day, count) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10) !== day) throw Error('FINANCIAL_DATES');
  return new Date(Date.parse(day) + count * 86400000).toISOString().slice(0,10);
}
export function israelMidnight(day) {
  shiftDay(day,0);
  const target = Date.parse(day+'T00:00:00Z'); let guess = target;
  const formatter = new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jerusalem',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  for (let i=0;i<4;i++) {
    const parts=formatter.formatToParts(new Date(guess)); const part=k=>Number(parts.find(p=>p.type===k)?.value);
    const delta=target-Date.UTC(part('year'),part('month')-1,part('day'),part('hour'),part('minute'),part('second'));
    if(delta===0)return guess/1000; guess+=delta;
  }
  throw Error('FINANCIAL_DATES');
}
export function financialPeriod(from, until, at = new Date()) {
  const today=israelDay(at); shiftDay(from,0);shiftDay(until,0);
  if(from>until || until>=today || (Date.parse(until)-Date.parse(from))/86400000>=31) throw Error('FINANCIAL_DATES');
  return {from,until,start:israelMidnight(from),end:israelMidnight(shiftDay(until,1))};
}
export function recentFinancialPeriod(at = new Date()) {
  const until=shiftDay(israelDay(at),-1);return {from:shiftDay(until,-30),until};
}
const integer=value=>{if(!Number.isSafeInteger(value))throw Error('FINANCIAL_AMOUNT');return value;};
const add=(row,key,value)=>{row[key]=integer(row[key]+value);};
export async function collectFinancialSummary({projectId,accountId,defaultCurrency,period,readPage,at=new Date(),deadlineMs=20000,maxPages=6}) {
  if(!/^[a-z0-9_-]+$/.test(projectId)||!/^acct_[a-zA-Z0-9]+$/.test(accountId)||!/^[a-z]{3}$/.test(defaultCurrency||''))throw Error('FINANCIAL_SCOPE');
  const rows=new Map(),seen=new Set();let cursor;const started=Date.now();let complete=false;
  for(let page=0;page<maxPages;page++) {
    const remaining=deadlineMs-(Date.now()-started);if(remaining<500)throw Error('FINANCIAL_DEADLINE');
    const response=await readPage({limit:100,created:{gte:period.start,lt:period.end},...(cursor?{starting_after:cursor}:{})},Math.min(8000,remaining));
    if(!response||!Array.isArray(response.data)||response.data.length>100||typeof response.has_more!=='boolean')throw Error('FINANCIAL_PAGE');
    for(const t of response.data) {
      if(typeof t.id!=='string'||!t.id||seen.has(t.id)||!Number.isSafeInteger(t.created)||t.created<period.start||t.created>=period.end||!/^[a-z]{3}$/.test(t.currency)||typeof t.type!=='string')throw Error('FINANCIAL_TRANSACTION');
      seen.add(t.id);integer(t.amount);integer(t.fee);integer(t.net);if(t.net!==t.amount-t.fee)throw Error('FINANCIAL_AMOUNT');
      const day=israelDay(new Date(t.created*1000)),currency=t.currency.toUpperCase(),key=day+':'+currency;
      if(!rows.has(key))rows.set(key,{date:day,currency,grossPaymentsMinor:0,refundsMinor:0,feesMinor:0,balanceNetMinor:0,otherAmountMinor:0,transactions:0});
      const row=rows.get(key);add(row,'feesMinor',t.fee);add(row,'balanceNetMinor',t.net);row.transactions++;
      if(['charge','payment'].includes(t.type)&&t.amount>=0)add(row,'grossPaymentsMinor',t.amount);
      else if(['refund','payment_refund'].includes(t.type)&&t.amount<=0)add(row,'refundsMinor',-t.amount);
      else add(row,'otherAmountMinor',t.amount);
    }
    if(!response.has_more){complete=true;break;}
    const next=response.data.at(-1)?.id;if(!next||next===cursor)throw Error('FINANCIAL_PAGE');cursor=next;
  }
  if(!complete)throw Error('FINANCIAL_INCOMPLETE');
  return {version:1,source:'stripe_balance_transactions',projectId,accountId,live:true,complete:true,timeZone:'Asia/Jerusalem',from:period.from,until:period.until,refreshedAt:at.toISOString(),defaultCurrency:defaultCurrency.toUpperCase(),transactionCount:seen.size,rows:[...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.currency.localeCompare(b.currency)),coverage:'Mouvements Stripe complets de la période, par jour de création en Israël et devise de règlement. Encaissements bruts et remboursements, frais Stripe signés. Les virements, litiges et ajustements restent des autres mouvements ; les dépenses externes, le bénéfice comptable et l’attribution aux agents ne sont pas mesurés.'};
}
