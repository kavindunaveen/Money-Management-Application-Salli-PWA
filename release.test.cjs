'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),F=require('./engine-v2.js');
const load=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const code=load('app-v2.js').split("document.addEventListener('click'")[0];
function fixture(){
 const input={name:'amount',value:'500',inputMode:'decimal'};
 const editor={querySelectorAll:()=>[input]},dialog={open:false,close(){this.open=false;}};
 const main={dataset:{},addEventListener(){}},nodes={'#editor':editor,'#sheet':dialog,'#main':main};
 const ctx=vm.createContext({Fin:{...F,today:()=> '2026-12-30'},navigator:{onLine:true},document:{querySelector:s=>nodes[s]},URL,confirm:()=>false});
 vm.runInContext(code,ctx);
 const run=s=>vm.runInContext(s,ctx);
 return {run,ctx,input,dialog};
}
for(const [m,day] of [['2026-02',28],['2028-02',29],['2026-04',30],['2026-12',31]]){
 test('last calendar day '+m+' with calendar and salary cycles',()=>{
  for(const cycle of [1,25,28]){
   const d=F.dueDate(m,cycle,'last');
   a.equal(d,m+'-'+day);a.equal(F.periodKey(d,cycle),m);
  }
 });
}
test('month-end posting reserves once, then releases after confirmation',()=>{
 const s=F.fresh(),r={id:'bill',name:'Bill',type:'expense',amount:500,day:'last',account:'cash',category:'Fuel',active:true,note:''};
 s.recurring.push(r);
 F.validate(s,'2028-02-29');a.equal(F.safeSpend(s,'2028-02').commitments,500);
 s.transactions.push({...r,id:'payment',date:'2028-02-29',recurringKey:F.recurringKey(r.id,'2028-02-29')});
 F.validate(s,'2028-02-29');a.equal(F.safeSpend(s,'2028-02').commitments,0);
 r.day=31;a.throws(()=>F.validate(s,'2028-02-29'),/last day/);
});
test('discard requires consent, formatting alone does not',()=>{
 const {ctx,run,input,dialog}=fixture();dialog.open=true;
 run("originalFields=fieldSnapshot($('#editor'))");input.value='500.00';a.equal(run('editorChanged()'),false);
 input.value='501';run('closeEditor()');a.equal(dialog.open,true);a.equal(input.value,'501');
 ctx.confirm=()=>true;run('closeEditor()');a.equal(dialog.open,false);
});
test('same transaction warns even if note differs, excludes self edits and allows override',()=>{
 const {run,ctx}=fixture();
 run("const tx={id:'a',type:'expense',date:'2026-12-21',account:'bank',amount:100,category:'Fuel'};state.transactions=[tx]");
 a.equal(run("reviewTransaction({...tx,id:'b',note:'New'},null)"),false);
 a.equal(run("reviewTransaction({...tx,note:'Edited'},tx)"),true);
 a.equal(run("reviewTransaction({...tx,id:'b',category:'Other'},null)"),true);
 ctx.confirm=()=>true;a.equal(run("reviewTransaction({...tx,id:'b'},null)"),true);
});
test('earlier cycle uses actual posting date with custom paydays',()=>{
 const {run}=fixture();run("state.settings.cycle=25");
 a.equal(run("reviewTransaction({date:'2026-12-24',type:'income',amount:20},null)"),false);
 a.equal(run("reviewTransaction({date:'2026-12-25',type:'income',amount:20},null)"),true);
});
test('backup reminders are quiet for empty ledgers and respect snooze and exports',()=>{
 const {ctx}=fixture(),s=F.fresh(),d='2026-12-30';
 a.equal(ctx.reminderDue(s,d),false);s.accounts[0].opening=100;
 a.equal(ctx.reminderDue(s,d),true);a.equal(ctx.reminderDue(s,d,'2026-12-01'),false);
 a.equal(ctx.reminderDue(s,d,'2026-11-30'),true);a.equal(ctx.reminderDue(s,d,'','2026-12-24'),false);
 a.equal(ctx.reminderDue(s,d,'','2026-12-23'),true);
});
test('clear filters preserves selected month and current month shortcut restores cycle',async()=>{
 const {run}=fixture();
 run("render=()=>{};month='2026-10';query='car';filterAccount='cash';filterType='expense';allActivity=true;activityLimit=100");
 a.match(run('activity()'),/Clear all filters/);
 await run("action('clear-filters')");a.equal(run('filterReset()'),'');a.equal(run('activityLimit'),50);
 a.match(run('monthbar()'),/Back to current month/);await run("action('this-month')");
 a.equal(run('month'),'2026-12');a.doesNotMatch(run('monthbar()'),/Back to current month/);
});
test('ready offline requires service worker control and every cached shell asset',async()=>{
 const {run,ctx}=fixture();ctx.navigator.serviceWorker={controller:null};
 const assets=new Set(),scope='https://example.test/salli/';
 ctx.caches={has:async()=>true,open:async()=>({match:async url=>{assets.add(url);return {ok:true}}})};
 run("registration={active:{},scope:'https://example.test/salli/'}");await run('checkOffline()');
 a.doesNotMatch(run('serviceLabel()'),/Ready offline/);
 ctx.navigator.serviceWorker.controller={};await run('checkOffline()');a.match(run('serviceLabel()'),/Ready offline/);
 a.deepEqual([...assets],Array.from(load('sw.js').matchAll(/'\.\/([^']+)'/g),m=>scope+m[1]).slice(0,8));
 ctx.caches.open=async()=>({match:async()=>undefined});await run('checkOffline()');a.match(run('serviceLabel()'),/incomplete/);
});
test('only explicit update requests trigger activation and drafts block update',()=>{
 const {run,ctx,dialog}=fixture();let posted=0;ctx.toast=()=>{};ctx.setTimeout=()=>{};
 ctx.waiter={postMessage:m=>{a.equal(m.type,'APPLY_UPDATE');posted++}};
 dialog.open=true;run("registration={waiting:waiter};applyUpdate()");a.equal(posted,0);
 dialog.open=false;run('applyUpdate()');a.equal(posted,1);
 let activated=false;const events={};
 vm.runInNewContext(load('sw.js'),{self:{addEventListener:(k,f)=>events[k]=f,skipWaiting(){activated=true}}});
 events.message({data:{type:'OTHER'}});a.equal(activated,false);
 events.message({data:{type:'APPLY_UPDATE'},waitUntil(){}});a.equal(activated,true);
});
