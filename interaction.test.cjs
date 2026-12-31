'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Fin=require('./engine-v2.js');
const code=fs.readFileSync(__dirname+'/app-v2.js','utf8').split("document.addEventListener('click'")[0];
function fixture(today='2028-03-01'){
 const nodes={},get=k=>nodes[k]??={addEventListener(){},classList:{add(){},remove(){}},dataset:{}};
 const ctx=vm.createContext({Fin:{...Fin,today:()=>today},document:{querySelector:get},Store:{save:async()=>{}},Event,structuredClone,confirm:()=>false,setTimeout(){},clearTimeout(){}});
 vm.runInContext(code,ctx);const run=s=>vm.runInContext(s,ctx);
 run("ready=true;render=()=>{}");
 return {ctx,run,get};
}
test('yesterday handles leap day and the year boundary',()=>{
 const {ctx}=fixture();
 assert.equal(ctx.previousDate('2028-03-01'),'2028-02-29');
 assert.equal(ctx.previousDate('2027-03-01'),'2027-02-28');
 assert.equal(ctx.previousDate('2027-01-01'),'2026-12-31');
 assert.match(ctx.dateChooser('2028-02-29'),/data-date-choice="yesterday" aria-pressed="true"/);
});
test('date buttons update submitted date, warning and custom picker',()=>{
 const {ctx,get}=fixture();
 const el={value:'2028-03-01',dispatchEvent(){},focus(){},showPicker(){this.picked=true}},label={};
 const buttons=['today','yesterday','custom'].map(dateChoice=>({dataset:{dateChoice},setAttribute(k,v){this[k]=v}}));
 ctx.bindDates({elements:{date:el},querySelectorAll:()=>buttons,querySelector:()=>label});
 buttons[1].onclick();assert.equal(el.value,'2028-02-29');assert.equal(get('#date-caution').hidden,false);
 buttons[2].onclick();assert.ok(el.picked);assert.equal(label.hidden,false);
 buttons[0].onclick();assert.equal(el.value,'2028-03-01');assert.equal(label.hidden,true);assert.equal(get('#date-caution').hidden,true);
});
test('short, diagonal and vertical gestures do not trigger swipe actions',()=>{
 const {ctx}=fixture();assert.equal(ctx.swipeDecision(-12,0,false),false);
 assert.equal(ctx.swipeDecision(-80,85,false),false);assert.equal(ctx.swipeDecision(-65,4,false),true);
 assert.equal(ctx.swipeDecision(55,9,true),false);
});
const seed="state.transactions=[{id:'tx',account:'bank',date:'2024-02-01',amount:3000000000,note:'Tea',category:'Food & groceries',type:'expense'}];state.settings.pinnedTemplates=['tx'];";
test('swipe delete requires confirmation, removes pinned item and supports undo',async()=>{
 const {run,ctx,get}=fixture();run(seed);
 await ctx.deleteFromRow('tx');assert.equal(run('state.transactions.length'),1);
 ctx.confirm=()=>true;await ctx.deleteFromRow('tx');assert.equal(run('state.transactions.length'),0);
 assert.equal(run('state.settings.pinnedTemplates.length'),0);assert.match(get('#toast').innerHTML,/success-mark/);
 await ctx.action('undo');assert.equal(run('state.transactions.length'),1);assert.equal(run('state.settings.pinnedTemplates[0]'),'tx');
});
test('failed write retains transaction and does not announce success',async()=>{
 const {run,ctx,get}=fixture();run(seed);ctx.confirm=()=>true;ctx.Store.save=async()=>{throw Error('No space')};
 await assert.rejects(ctx.deleteFromRow('tx'),/No space/);assert.equal(run('state.transactions.length'),1);
 assert.doesNotMatch(get('#toast').innerHTML||'',/success-mark/);
});
test('large amounts retain exact digits, with accessible transaction actions',()=>{
 const {run}=fixture();run(seed);const row=run('txRow(state.transactions[0])');
 for(const text of ['30,000,000.00','data-edit-row','data-remove-row','wide-sum','aria-keyshortcuts','large-money'])assert.ok(row.includes(text),text);
 assert.match(run('money(F.MAX)'),/90,000,000,000.00/);
});
test('empty activity distinguishes no data from no matches',()=>{
 const {run}=fixture();assert.match(run('activity()'),/Add expense/);
 assert.match(run("query='coffee';activity()"),/No matches/);
});
