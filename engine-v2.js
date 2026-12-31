/* Salli financial engine. All money is integer LKR cents. No DOM dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Fin=api;})(globalThis,function(){
'use strict';
const MAX=9000000000000, KINDS=['spend','savings','credit','loan'], TYPES=['income','expense','refund','transfer'];
const DEFAULT_CATS=['Food & groceries','Transport','Fuel','Rent & housing','Utilities (CEB, LECO, water)','Mobile & internet','Healthcare','Shopping','Education','Entertainment','Family','Interest & fees','Other'];
function fail(s){throw Error(s)}
function money(n){if(!Number.isSafeInteger(n)||Math.abs(n)>MAX)fail('Amount or total exceeds the supported range.');return n;}
function add(...ns){return ns.reduce((a,b)=>money(a+money(b)),0)}
function parse(s,allowZero=false,signed=false){s=String(s).trim();if(s.length>64)fail('Amount is too large.');if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(s)||(!signed&&s[0]==='-'))fail('Enter an amount with no more than two decimal places.');let neg=s[0]==='-', [w,f='']=s.replace(/[-,]/g,'').split('.');let v=BigInt(w)*100n+BigInt((f+'00').slice(0,2));if(v>BigInt(MAX))fail('Amount is too large.');let n=Number(v)*(neg?-1:1);if(!allowZero&&n===0)fail('Amount must be greater than zero.');return money(n);}
function decimal(n){money(n);const a=Math.abs(n);return (n<0?'-':'')+Math.floor(a/100)+'.'+String(a%100).padStart(2,'0')}
function fmt(n){let [w,f]=decimal(n).split('.');return (w[0]==='-'?'−Rs. ':'Rs. ')+w.replace('-','').replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+f}
function percent(n,b){if(b===0)return null;return Number((BigInt(n)*10000n)/(BigInt(b)))/100;}
function rate(n,bps){money(n);if(!Number.isInteger(bps)||bps<0||bps>10000)fail('Savings percentage must be from 0 to 100.');let p=BigInt(n)*BigInt(bps);return money(Number((p+(p>=0n?5000n:-5000n))/10000n));}
function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Colombo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>['year','month','day'].includes(x.type)).sort((a,b)=>['year','month','day'].indexOf(a.type)-['year','month','day'].indexOf(b.type)).map(x=>x.value).join('-')}
function dateOK(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s&&s>='1900-01-01'&&s<='2199-12-31'}
function monthShift(m,n){if(!/^\d{4}-\d{2}$/.test(m)||!dateOK(m+'-01'))fail('Invalid month.');const [y,mo]=m.split('-').map(Number);return new Date(Date.UTC(y,mo-1+n,1)).toISOString().slice(0,7)}
function periodKey(date,day=1){return +date.slice(8,10)<day?monthShift(date.slice(0,7),-1):date.slice(0,7)}
function bounds(m,day=1){if(!Number.isInteger(day)||day<1||day>28)fail('Cycle start must be between 1 and 28.');let s=String(day).padStart(2,'0');return [m+'-'+s,monthShift(m,1)+'-'+s]}
function inPeriod(t,m,day){let [a,b]=bounds(m,day);return t.date>=a&&t.date<b}
function uid(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)}
function fresh(firstRun=false){return {version:1,settings:{...(firstRun===true?{setupPending:true}:{}),cycle:1,theme:'system',defaultBudget:0,defaultSavings:0,defaultSavingsMode:'fixed'},accounts:[{id:'cash',name:'Cash',kind:'spend',opening:0,date:null},{id:'bank',name:'Bank account',kind:'spend',opening:0,date:null},{id:'save',name:'Savings account',kind:'savings',opening:0,date:null}],sources:[{id:'salary',name:'Salary',expected:0,rate:0},{id:'freelance',name:'Freelance',expected:0,rate:0},{id:'otherincome',name:'Other income',expected:0,rate:0}],categories:[...DEFAULT_CATS],goals:[],transactions:[],plans:{},recurring:[]}}
function unique(a,label){if(!Array.isArray(a))fail('Invalid '+label);const ids=new Set();for(const x of a){if(!x||typeof x.id!=='string'||!x.id.trim()||ids.has(x.id))fail('Duplicate or missing '+label+' ID.');ids.add(x.id);}return ids}
function name(s){if(typeof s!=='string'||!s.trim()||s.length>120)fail('Enter a name (up to 120 characters).')}
function nonneg(n){money(n);if(n<0)fail('Amount cannot be negative.');}
function bp(n){if(!Number.isInteger(n)||n<0||n>10000)fail('Invalid savings percentage.')}
function asset(a){return a.kind==='spend'||a.kind==='savings'}
function movements(t){switch(t.type){case 'income':case 'refund':return [[t.account,t.amount]];case 'expense':return [[t.account,-t.amount]];case 'transfer':return [[t.account,-t.amount],[t.to,t.amount]];default:fail('Invalid transaction type.')}}
function goalMove(t,am){if(!t.goal)return null;return am.get(t.to)?.kind==='savings'?[t.to,t.goal,t.amount]:[t.account,t.goal,-t.amount]}
function validate(s,now=today()){
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 if(!record(s)||s.version!==1||!record(s.settings)||!record(s.plans)||!Number.isInteger(s.settings.cycle))fail('Unsupported or invalid backup format.');if(s.reserves!==undefined){
  if(!s.reserves||typeof s.reserves!=='object'||Array.isArray(s.reserves))fail('Invalid reserves.');
  for(const [date,n] of Object.entries(s.reserves)){
   if(!dateOK(date)||Number(date.slice(-2))>28)fail('Invalid reserve date.');
   nonneg(n);
  }
 }
 const set=s.settings;bounds('2026-01',set.cycle);if(set.pinnedTemplates!==undefined&&(!Array.isArray(set.pinnedTemplates)||set.pinnedTemplates.length>8||new Set(set.pinnedTemplates).size!==set.pinnedTemplates.length||set.pinnedTemplates.some(id=>typeof id!=='string'||!id)))fail('Invalid quick templates.');if(!['system','light','dark'].includes(set.theme))fail('Invalid theme.');nonneg(set.defaultBudget);if(set.defaultSavingsMode==='percent')bp(set.defaultSavings);else if(set.defaultSavingsMode==='fixed')nonneg(set.defaultSavings);else fail('Invalid savings target mode.');
 unique(s.accounts,'account');unique(s.sources,'income source');unique(s.goals,'goal');unique(s.transactions,'transaction');unique(s.recurring,'recurring rule');
 if(!s.accounts.length||!s.accounts.some(a=>a.kind==='spend'))fail('Keep at least one spending account.');
 const am=new Map(s.accounts.map(a=>[a.id,a])), sm=new Map(s.sources.map(a=>[a.id,a])),gm=new Map(s.goals.map(a=>[a.id,a]));
 for(const a of s.accounts){name(a.name);if(!KINDS.includes(a.kind))fail('Invalid account type.');money(a.opening);if(!asset(a)&&a.opening>0)fail('Opening debt must be zero or negative.');if(a.kind==='savings'&&a.opening<0)fail('Savings account cannot open negative.');if((a.date!==null&&!dateOK(a.date))||(a.date&&a.date>now)||(!a.date&&a.opening!==0))fail('Choose a valid opening balance date.');}
 for(const a of s.sources){name(a.name);nonneg(a.expected);bp(a.rate);}
 if(!Array.isArray(s.categories)||!s.categories.length||new Set(s.categories).size!==s.categories.length)fail('Invalid categories.');s.categories.forEach(name);
 for(const g of s.goals){name(g.name);nonneg(g.target);if(!g.target)fail('Goal target must be greater than zero.');if(g.deadline!=null&&g.deadline!==''&&!dateOK(g.deadline))fail('Invalid target date.');}
 function checkFields(t,rule=false){
 if(Object.hasOwn(t,'opening'))fail('Invalid transaction record.');
 for(const field of ['to','source','goal','category','recurringKey']){
  if(t[field]!=null&&typeof t[field]!=='string')fail('Invalid transaction field: '+field+'.');
 }
 if(!TYPES.includes(t.type))fail('Invalid transaction type.');nonneg(t.amount);if(!t.amount)fail('Transaction amount must be greater than zero.');const a=am.get(t.account), b=am.get(t.to);if(!a)fail('Choose an account.');if(t.type==='income'&&(!asset(a)||!sm.has(t.source)))fail('Choose an income source and a cash/bank/savings account.');if(['expense','refund'].includes(t.type)&&(!s.categories.includes(t.category)||a.kind==='loan'))fail('Choose an expense category and a non-loan account.');if(t.type==='transfer'&&(!b||a.id===b.id))fail('Choose two different accounts.');if(t.goal&&(t.type!=='transfer'||!gm.has(t.goal)||!((a.kind==='spend'&&b?.kind==='savings')||(a.kind==='savings'&&b?.kind==='spend'))))fail('Goal transfers must be between spending and savings accounts.');if(typeof t.note!=='string'||t.note.length>500)fail('Note must be at most 500 characters.');if(!rule){if(!dateOK(t.date)||t.date>now)fail('Use a valid date, no later than today.');for(const [id] of movements(t)){const x=am.get(id);if(x.date&&t.date<x.date)fail('Transaction is earlier than the opening date of '+x.name+'.');}}}
 const keys=new Set();for(const t of s.transactions){checkFields(t);if(t.recurringKey){if(typeof t.recurringKey!=='string'||keys.has(t.recurringKey))fail('Recurring payment already recorded.');keys.add(t.recurringKey);}}
 for(const r of s.recurring){name(r.name);checkFields(r,true);if((r.day!=='last'&&(!Number.isInteger(r.day)||r.day<1||r.day>28))||typeof r.active!=='boolean')fail('Choose day 1–28 or the last day of the month.');}
 for(const [m,p] of Object.entries(s.plans)){bounds(m,set.cycle);if(!p||!['fixed','percent'].includes(p.mode))fail('Invalid monthly plan.');nonneg(p.budget);p.mode==='fixed'?nonneg(p.target):bp(p.target);if(!p.categories||typeof p.categories!=='object'||Array.isArray(p.categories))fail('Invalid category limits.');for(const [c,n] of Object.entries(p.categories)){if(!s.categories.includes(c))fail('Unknown budget category.');nonneg(n);}}
 // Validate every day's goal allocations and account balances; same-day postings are treated atomically.
 const bal=new Map(s.accounts.map(a=>[a.id,0])), held=new Map(), days=new Map();function day(d){if(!days.has(d))days.set(d,[]);return days.get(d)};for(const a of s.accounts)if(a.date)day(a.date).push({opening:a});for(const t of s.transactions)day(t.date).push(t);
 for(const d of [...days.keys()].sort()){for(const t of days.get(d)){if(t.opening){let a=t.opening;bal.set(a.id,add(bal.get(a.id),a.opening));continue;}for(const [id,v] of movements(t))bal.set(id,add(bal.get(id),v));const g=goalMove(t,am);if(g){const k=JSON.stringify(g.slice(0,2));held.set(k,add(held.get(k)||0,g[2]));}}
 const totals=new Map();for(const [key,v] of held){if(v<0)fail('A savings withdrawal exceeds the amount allocated to that goal.');const [a]=JSON.parse(key);totals.set(a,add(totals.get(a)||0,v));}for(const a of s.accounts)if(a.kind==='savings'&&bal.get(a.id)<(totals.get(a.id)||0))fail('Savings balance cannot be negative or below goal allocations in '+a.name+'.');}
 // Ensure aggregate totals used in reporting remain in exact supported range.
 const all=s.transactions.reduce((a,t)=>add(a,t.amount),0);void all;add(...s.accounts.map(a=>Math.abs(a.opening)));add(...s.accounts.map(a=>Math.abs(bal.get(a.id))));add(...s.sources.map(a=>a.expected));add(...s.goals.map(g=>g.target));return s;
}
function balances(s,until='9999-12-31'){let out=Object.fromEntries(s.accounts.map(a=>[a.id,a.date&&a.date<until?a.opening:0]));for(const t of s.transactions)if(t.date<until)for(const [id,v] of movements(t))out[id]=add(out[id],v);return out;}
function holdings(s,until='9999-12-31'){const am=new Map(s.accounts.map(a=>[a.id,a])),out=Object.create(null);for(const t of s.transactions)if(t.date<until&&t.goal){const [a,g,v]=goalMove(t,am);if(!out[g])out[g]=Object.create(null);out[g][a]=add(out[g][a]||0,v);}return out;}
function plan(s,m){return s.plans[m]||{budget:s.settings.defaultBudget,mode:s.settings.defaultSavingsMode,target:s.settings.defaultSavings,categories:{}}}
function summary(s,m){const [start,end]=bounds(m,s.settings.cycle),b=balances(s,end),h=holdings(s,end),am=new Map(s.accounts.map(a=>[a.id,a]));let income=0,expenses=0,saved=0,suggested=0,transfers=0,cat=Object.create(null),sources=Object.create(null);let tx=s.transactions.filter(t=>t.date>=start&&t.date<end);for(const t of tx){if(t.type==='income'){income=add(income,t.amount);sources[t.source]=add(sources[t.source]||0,t.amount);suggested=add(suggested,rate(t.amount,s.sources.find(a=>a.id===t.source)?.rate||0));}if(['expense','refund'].includes(t.type)){let v=t.type==='expense'?t.amount:-t.amount;expenses=add(expenses,v);cat[t.category]=add(cat[t.category]||0,v);}if(t.type==='transfer')transfers=add(transfers,t.amount);for(const [id,v] of movements(t))if(am.get(id).kind==='savings')saved=add(saved,v);}
 let spend=0,savings=0,debt=0,assets=0,net=0;for(const a of s.accounts){let v=b[a.id];net=add(net,v);if(a.kind==='spend')spend=add(spend,v);if(a.kind==='savings')savings=add(savings,v);if(v<0)debt=add(debt,-v);else assets=add(assets,v);}const p=plan(s,m),target=p.mode==='percent'?rate(income,p.target):p.target;return {start,end,tx,b,h,income,expenses,surplus:add(income,-expenses),saved,suggested,transfers,cat,sources,spend,savings,debt,assets,net,target,budget:p.budget,budgetRemaining:add(p.budget,-expenses),savingsRemaining:Math.max(0,add(target,-saved)),expected:add(...s.sources.map(a=>a.expected)),goalTotal:add(...Object.values(h).flatMap(x=>Object.values(x)))};}
function dueDate(m,cycle,day){
 if(day==='last')return new Date(Date.parse(monthShift(m,1)+'-01')-86400000).toISOString().slice(0,10);
 let cal=day<cycle?monthShift(m,1):m;return cal+'-'+String(day).padStart(2,'0')}
function recurringKey(id,date){return id+'@'+date.slice(0,7)}
// Conservative period estimate: actual spending cash, not expected income.
function safeSpend(s,m){const v=summary(s,m),am=new Map(s.accounts.map(a=>[a.id,a])),posted=new Set(s.transactions.map(t=>t.recurringKey).filter(Boolean));let commitments=0,scheduledSavings=0,expenseReserve=0,pending=[];for(const r of s.recurring){if(!r.active)continue;const date=dueDate(m,s.settings.cycle,r.day);if(posted.has(recurringKey(r.id,date)))continue;const a=am.get(r.account),b=am.get(r.to);if(a?.kind!=='spend')continue;if(r.type==='expense'){commitments=add(commitments,r.amount);expenseReserve=add(expenseReserve,r.amount);pending.push({id:r.id,date,amount:r.amount});}else if(r.type==='transfer'&&b?.kind!=='spend'){if(b?.kind==='savings')scheduledSavings=add(scheduledSavings,r.amount);else commitments=add(commitments,r.amount);pending.push({id:r.id,date,amount:r.amount});}}
 const savingsReserve=Math.max(v.target>0?v.savingsRemaining:0,scheduledSavings),reserve=s.reserves?.[v.start]??0,raw=add(v.spend,-savingsReserve,-commitments)-reserve,budgetCap=v.budget>0?Math.max(0,add(v.budgetRemaining,-expenseReserve)):null;return {reserve,available:Math.max(0,budgetCap===null?raw:Math.min(raw,budgetCap)),shortfall:Math.max(0,-raw),savingsReserve,commitments,scheduledSavings,expenseReserve,budgetCap,pending};}
function goalProjection(s,id,m,now=today()){const g=s.goals.find(x=>x.id===id);if(!g)fail('Unknown goal');const {h}=summary(s,m),current=add(...Object.values(h[id]||{})),remaining=Math.max(0,add(g.target,-current));let base=periodKey(now,s.settings.cycle),anchor=m<base?monthShift(m,1):base;let months=Array.from({length:3},(_,i)=>monthShift(anchor,-i-1));let total=0;for(const k of months){let [start,end]=bounds(k,s.settings.cycle);const a=holdings(s,start),b=holdings(s,end),before=add(...Object.values(a[id]||{})),after=add(...Object.values(b[id]||{}));total=add(total,after,-before);}let average=total>0?Number(BigInt(total)/3n):0;return {remaining,average,months:remaining===0?0:total<=0?null:Number((BigInt(remaining)*3n+BigInt(total)-1n)/BigInt(total))};}
// Each point is the net expense through the end of a cycle day.
function pace(current,previous,now=today()){
 const days=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
 const length=days(current.start,current.end);
 const elapsed=Math.max(0,Math.min(length,days(current.start,now)+1));
 const remaining=now>=current.end?0:Math.min(length,length-elapsed+1);
 const matched=Math.min(elapsed,days(previous.start,previous.end));
 function series(period,count){
   const points=Array(count+1).fill(0);
   let records=0;
   for(const t of period.tx){
     if(t.type!=='expense'&&t.type!=='refund')continue;
     const index=days(period.start,t.date)+1;
     if(index<1||index>count)continue;
     points[index]+=t.type==='expense'?t.amount:-t.amount;
     records++;
   }
   for(let i=1;i<=count;i++)points[i]+=points[i-1];
   return {points,records};
 }
 const active=series(current,elapsed),prior=series(previous,matched);
 return {length,elapsed,remaining,matched,active,prior,
   difference:prior.records?active.points[matched]-prior.points[matched]:null};
}
return {pace,MAX,KINDS,TYPES,DEFAULT_CATS,money,add,parse,decimal,fmt,percent,rate,today,dateOK,monthShift,periodKey,bounds,inPeriod,uid,fresh,validate,balances,holdings,plan,summary,dueDate,recurringKey,movements,asset,safeSpend,goalProjection};
});
