'use strict';
const test=require('node:test'),a=require('node:assert/strict'),F=require('./engine-v2.js');
const D='2026-12-11', M='2026-12'; const tx=(type,amount,extra={})=>({id:F.uid(),type,amount,date:D,account:'bank',to:'',category:'Food & groceries',source:'salary',goal:'',note:'',...extra});const state=()=>{let s=F.fresh();s.accounts[1].opening=5000000;s.accounts[1].date='2026-11-30';s.sources[0].rate=3000;s.sources[1].rate=5000;return s};
test('exact decimal parsing and arithmetic',()=>{a.equal(F.add(F.parse('0.10'),F.parse('0.20')),30);a.equal(F.parse('150,000.75'),15000075);a.equal(F.fmt(-123456),'−Rs. 1,234.56');a.equal(F.parse('-1.25',true,true),-125);a.equal(F.decimal(1),'0.01');for(const bad of ['0','1.001','1e5','1,00','-1','Infinity',''])a.throws(()=>F.parse(bad));});
test('percentage savings round exactly half away from zero',()=>{a.equal(F.rate(1,5000),1);a.equal(F.rate(1,4999),0);a.equal(F.rate(-1,5000),-1);a.equal(F.rate(15000075,3000),4500023);a.equal(F.percent(1,3),33.33);a.equal(F.percent(1,0),null)});
test('multiple incomes, expense, opening balance and savings transfer',()=>{let s=state();s.transactions=[tx('income',15000000),tx('income',6500000,{source:'freelance'}),tx('expense',7455000),tx('transfer',10000000,{to:'save'})];F.validate(s,D);let v=F.summary(s,M);a.equal(v.income,21500000);a.equal(v.expenses,7455000);a.equal(v.surplus,14045000);a.equal(v.saved,10000000);a.equal(v.spend,9045000);a.equal(v.savings,10000000);a.equal(v.net,19045000);a.equal(v.suggested,7750000)});
test('refund reduces expenses, not income',()=>{let s=state();s.transactions=[tx('expense',10000),tx('refund',2500)];F.validate(s,D);let v=F.summary(s,M);a.equal(v.expenses,7500);a.equal(v.income,0);a.equal(v.surplus,-7500);a.equal(v.cat['Food & groceries'],7500)});
test('credit card repayment is not a second expense',()=>{let s=state();s.accounts.push({id:'cc',name:'Credit card',kind:'credit',opening:0,date:null});s.transactions=[tx('expense',500000,{account:'cc'}),tx('transfer',500000,{to:'cc'})];F.validate(s,D);let v=F.summary(s,M);a.equal(v.expenses,500000);a.equal(v.b.cc,0);a.equal(v.spend,4500000);a.equal(v.net,4500000)});
test('loan proceeds and principal do not count as earned income or expenses',()=>{let s=state();s.accounts.push({id:'loan',name:'Loan',kind:'loan',opening:0,date:null});s.transactions=[tx('transfer',1000000,{account:'loan',to:'bank'}),tx('transfer',100000,{to:'loan'}),tx('expense',10000,{category:'Interest & fees'})];F.validate(s,D);let v=F.summary(s,M);a.equal(v.income,0);a.equal(v.expenses,10000);a.equal(v.b.loan,-900000);a.equal(v.net,4990000)});
test('goal allocation, withdrawal and overspend protection',()=>{let s=state();s.goals.push({id:'g',name:'Emergency',target:1000000,deadline:''});s.transactions=[tx('transfer',500000,{to:'save',goal:'g'}),tx('transfer',100000,{account:'save',to:'bank',goal:'g'})];F.validate(s,D);let v=F.summary(s,M);a.equal(v.saved,400000);a.equal(v.goalTotal,400000);a.equal(v.h.g.save,400000);a.equal(v.net,5000000);s.transactions.push(tx('transfer',1,{account:'save',to:'bank'}));a.throws(()=>F.validate(s,D),/below goal/);s.transactions.pop();s.transactions.push(tx('transfer',400001,{account:'save',to:'bank',goal:'g'}));a.throws(()=>F.validate(s,D),/exceeds/)});
test('savings-to-savings transfers net zero',()=>{let s=state();s.accounts.push({id:'save2',name:'Other savings',kind:'savings',opening:100000,date:'2026-11-30'});s.transactions=[tx('transfer',100000,{account:'save2',to:'save'})];F.validate(s,D);a.equal(F.summary(s,M).saved,0)});
test('custom salary cycle excludes transactions outside period',()=>{let s=state();s.settings.cycle=25;s.transactions=[tx('income',10000,{date:'2026-11-25',account:'cash'}),tx('income',20000,{date:'2026-12-10',account:'cash'}),tx('income',30000,{date:'2026-11-24',account:'cash'})];F.validate(s,D);a.equal(F.periodKey('2026-12-11',25),'2026-11');a.deepEqual(F.bounds('2026-11',25),['2026-11-25','2026-12-25']);a.equal(F.summary(s,'2026-11').income,30000);a.equal(F.summary(s,'2026-10').income,30000);a.equal(F.dueDate('2026-11',25,3),'2026-12-03')});
test('opening balances and future date checks',()=>{let s=state();a.equal(F.summary(s,'2026-10').net,0);a.equal(F.summary(s,M).income,0);s.transactions=[tx('expense',100,{date:'2026-11-29'})];a.throws(()=>F.validate(s,D),/earlier/);s.transactions=[tx('income',100,{date:'2026-12-12'})];a.throws(()=>F.validate(s,D),/no later/);a.equal(F.dateOK('2026-02-29'),false);a.equal(F.dateOK('2024-02-29'),true)});
test('budget and percentage-based savings target',()=>{let s=state();s.plans[M]={budget:10000000,mode:'percent',target:3000,categories:{'Food & groceries':3000000}};s.transactions=[tx('income',15000000),tx('expense',7455000)];F.validate(s,D);let v=F.summary(s,M);a.equal(v.target,4500000);a.equal(v.budgetRemaining,2545000);a.equal(v.savingsRemaining,4500000)});
test('reject duplicate recurring postings, transfer to same account and invalid backup',()=>{let s=state();s.transactions=[tx('income',100,{recurringKey:'a@2026-12'}),tx('income',100,{recurringKey:'a@2026-12'})];a.throws(()=>F.validate(s,D),/already recorded/);s.transactions=[tx('transfer',100,{to:'bank'})];a.throws(()=>F.validate(s,D),/different accounts/);a.throws(()=>F.validate({version:2},D));});
test('random exact transfer invariants, 1000 postings',()=>{let s=state();for(let i=1;i<=500;i++){s.transactions.push(tx('transfer',i,{account:'bank',to:'cash'}),tx('transfer',i,{account:'cash',to:'bank'}));}F.validate(s,D);let v=F.summary(s,M);a.equal(v.net,5000000);a.equal(v.income,0);a.equal(v.expenses,0);a.equal(v.b.cash,0)});
const recurring=(id,type,amount,extra={})=>({id,name:id,type,amount,day:15,account:'bank',to:'',category:'Food & groceries',source:'salary',goal:'',note:id,active:true,...extra});
test('safe-to-spend excludes expected income and avoids double counting scheduled savings',()=>{let s=state();s.sources[0].expected=100000000;s.plans[M]={budget:0,mode:'fixed',target:1000000,categories:{}};s.recurring=[recurring('saving','transfer',600000,{to:'save'}),recurring('electric','expense',200000),recurring('income','income',2000000),recurring('cash','transfer',500000,{to:'cash'})];F.validate(s,D);let x=F.safeSpend(s,M);a.equal(x.available,3800000);a.equal(x.savingsReserve,1000000);a.equal(x.commitments,200000);a.equal(x.pending.length,2);});
test('budget cap subtracts unrecorded scheduled expenses but not debt principal',()=>{let s=state();s.accounts.push({id:'loan',name:'Loan',kind:'loan',opening:-500000,date:'2026-11-30'});s.plans[M]={budget:1000000,mode:'fixed',target:0,categories:{}};s.transactions=[tx('expense',200000)];s.recurring=[recurring('electric','expense',100000),recurring('principal','transfer',300000,{to:'loan'})];F.validate(s,D);let x=F.safeSpend(s,M);a.equal(x.budgetCap,700000);a.equal(x.available,700000);a.equal(x.commitments,400000);});
test('posted recurring commitment removed, overdue remains reserved',()=>{let s=state();s.recurring=[recurring('electric','expense',10000,{day:1}),recurring('water','expense',20000,{day:2})];s.transactions=[tx('expense',10000,{date:'2026-12-01',recurringKey:F.recurringKey('electric','2026-12-01')})];F.validate(s,D);let x=F.safeSpend(s,M);a.equal(x.commitments,20000);a.equal(x.available,4970000);a.equal(x.pending[0].id,'water');});
test('safe-to-spend no negative balance, shows reserve shortfall',()=>{let s=F.fresh();s.plans[M]={budget:0,mode:'fixed',target:100,categories:{}};s.recurring=[recurring('bill','expense',200)];F.validate(s,D);let x=F.safeSpend(s,M);a.equal(x.available,0);a.equal(x.shortfall,300);});
test('without a target savings withdrawals are not treated as savings reserve',()=>{let s=state();s.accounts[2].opening=1000;s.accounts[2].date='2026-11-30';s.transactions=[tx('transfer',500,{account:'save',to:'bank'})];F.validate(s,D);a.equal(F.safeSpend(s,M).savingsReserve,0);});
test('projection uses 3 completed periods, excludes current incomplete period and rounds up',()=>{let s=F.fresh();s.goals=[{id:'g',name:'Goal',target:100000,deadline:''}];for(const [date,amount] of [['2026-09-10',10000],['2026-10-10',10000],['2026-11-10',10000],['2026-12-10',5000]])s.transactions.push(tx('transfer',amount,{date,to:'save',goal:'g'}));F.validate(s,D);let x=F.goalProjection(s,'g',M,D);a.deepEqual(x,{remaining:65000,average:10000,months:7});});
test('forecast accounts for goal withdrawals and no positive pace',()=>{let s=F.fresh();s.goals=[{id:'g',name:'Goal',target:1000,deadline:''}];s.transactions=[tx('transfer',300,{date:'2026-09-10',to:'save',goal:'g'}),tx('transfer',300,{date:'2026-11-10',account:'save',to:'bank',goal:'g'})];F.validate(s,D);a.deepEqual(F.goalProjection(s,'g',M,D),{remaining:1000,average:0,months:null});});
test('projection reports reached goal and preserves single-cent estimates',()=>{let s=F.fresh();s.goals=[{id:'g',name:'Goal',target:2,deadline:''}];s.transactions=[tx('transfer',1,{date:'2026-11-10',to:'save',goal:'g'})];F.validate(s,D);a.deepEqual(F.goalProjection(s,'g',M,D),{remaining:1,average:0,months:3});s.transactions.push(tx('transfer',1,{to:'save',goal:'g'}));F.validate(s,D);a.equal(F.goalProjection(s,'g',M,D).months,0);});
test('refund across months does not rewrite prior expense period',()=>{let s=state();s.transactions=[tx('expense',10000,{date:'2026-11-30'}),tx('refund',2500)];F.validate(s,D);a.equal(F.summary(s,'2026-11').expenses,10000);a.equal(F.summary(s,M).expenses,-2500);});
test('legacy backup round trip and optional template settings',()=>{let s=state();s.transactions=[tx('income',123456)];let old=JSON.stringify(s);a.equal(JSON.stringify(F.validate(JSON.parse(old),D)),old);s.settings.pinnedTemplates=[s.transactions[0].id];F.validate(s,D);s.settings.pinnedTemplates=['x','x'];a.throws(()=>F.validate(s,D),/templates/);});
test('boundary cents and overflow rejection',()=>{a.equal(F.parse('90000000000.00'),F.MAX);a.throws(()=>F.parse('90000000000.01'));a.throws(()=>F.add(F.MAX,1));a.equal(F.rate(F.MAX,10000),F.MAX);});
const cycle=(m,tx=[],day=1)=>{const [start,end]=F.bounds(m,day);return {start,end,tx}};
test('pace matches elapsed days, deducts refunds and ignores transfers and later spending',()=>{
 const cur=cycle(M,[tx('expense',800),tx('refund',125),tx('transfer',50),tx('income',100)]);
 const prior=cycle('2026-11',[tx('expense',550,{date:'2026-11-05'}),tx('expense',999,{date:'2026-11-12'})]);
 const p=F.pace(cur,prior,D);
 a.equal(p.remaining,21);a.equal(p.difference,125);a.equal(p.active.points.at(-1),675);
});
test('short leap February compared with March uses only first 29 days',()=>{
 const p=F.pace(cycle('2024-03',[tx('expense',30,{date:'2024-03-31'})]),cycle('2024-02',[tx('expense',20,{date:'2024-02-29'})]),'2024-03-31');
 a.equal(p.matched,29);a.equal(p.difference,-20);a.equal(p.remaining,1);
});
test('custom start across year, no baseline, historical and future cycles',()=>{
 const c=cycle(M,[],25),prev=cycle('2026-11',[],25),p=F.pace(c,prev,'2027-01-01');
 a.equal(p.elapsed,8);a.equal(p.remaining,24);a.equal(p.difference,null);
 a.equal(F.pace(c,prev,D).elapsed,0);a.equal(F.pace(c,prev,'2027-01-25').remaining,0);
});
test('reserve reduces spendable cash, retains balance and releases next month',()=>{
 const s=state();s.reserves={'2026-12-01':1000050};
 const saved=F.validate(JSON.parse(JSON.stringify(s)),D);
 a.equal(F.safeSpend(saved,M).available,3999950);
 a.equal(F.summary(saved,M).spend,5000000);
 a.equal(F.safeSpend(saved,'2027-01').available,5000000);
 a.equal(saved.transactions.length,0);
});
test('budget cap and savings apply without deducting reserve twice',()=>{
 const s=state();s.settings.defaultBudget=2000000;s.settings.defaultSavings=1000000;
 s.reserves={'2026-12-01':1500000};
 a.equal(F.safeSpend(s,M).available,2000000);
 s.reserves['2026-12-01']=4500000;
 a.equal(F.safeSpend(s,M).shortfall,500000);a.equal(F.safeSpend(s,M).available,0);
});
test('reserves follow custom cycle start and invalid backups are rejected',()=>{
 const s=state();s.settings.cycle=25;s.reserves={'2026-12-25':1000};
 a.equal(F.safeSpend(s,M).reserve,1000);
 for(const bad of [null,[],{'2026-12-25':-1},{bad:100},{'2026-12-25':1.5}])
  a.throws(()=>F.validate({...s,reserves:bad},D));
});
