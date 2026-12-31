'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),Fin=require('./engine-v2.js');
const code=fs.readFileSync(__dirname+'/app-v2.js','utf8').split("document.addEventListener('click'")[0];
function fixture(){
 const ctx=vm.createContext({Fin:{...Fin,today:()=> '2026-12-30'},Event,structuredClone,document:{querySelector:()=>({addEventListener(){}})},window:{matchMedia:()=>({matches:false})}});
 vm.runInContext(code,ctx);
 return {ctx,run:src=>vm.runInContext(src,ctx)};
}
const expense=(category,account='cash',date='2026-12-25')=>({category,account,date,type:'expense'});
const defaults=s=>fixture().ctx.expenseDefaults(s,'2026-12-30');
test('new users see available starter categories and a funded spending account',()=>{
 const s=Fin.fresh();s.accounts[1].opening=90000;
 a.equal(defaults(s).account,'bank');a.deepEqual([...defaults(s).choices],['Food & groceries','Transport','Fuel','Shopping']);
 s.categories=['Tea & snacks','Tuition'];a.deepEqual([...defaults(s).choices],s.categories);
});
test('frequency first, most recent use breaks ties, unrelated records do not count',()=>{
 const s=Fin.fresh();s.transactions=['Fuel','Fuel','Transport','Rent & housing','Fuel','Shopping','Transport','Shopping'].map(c=>expense(c));
 s.transactions.push({...expense('Other','bank'),type:'refund'});
 a.deepEqual([...defaults(s).choices],['Fuel','Shopping','Transport','Rent & housing']);
 a.equal(defaults(s).account,'cash');
});
test('window counts the last 60 expenses only',()=>{
 const s=Fin.fresh();s.transactions=[...Array(100).fill(expense('Shopping')),...Array(60).fill(expense('Healthcare'))];
 a.equal(defaults(s).choices[0],'Healthcare');
});
test('backdated additions win and inaccessible accounts are skipped',()=>{
 const s=Fin.fresh();s.transactions=[expense('Fuel'),expense('Transport','bank','2026-01-01'),expense('Food & groceries','removed')];
 a.equal(defaults(s).account,'bank');s.accounts[1].date='2027-01-01';a.equal(defaults(s).account,'cash');
 s.accounts[1].date=null;s.accounts[1].kind='loan';a.equal(defaults(s).account,'cash');
});
test('blank category cannot save, custom choices are escaped, existing edits keep full form',()=>{
 const {run,ctx}=fixture();
 a.match(ctx.checkField({name:'category',value:''},{elements:{}}),/choose a category/);
 run("state.categories=['<Lunch>','Fuel'];let html; form=(title,body)=>{html=body;throw Error('capture')}");
 a.throws(()=>run('txForm()'),/capture/);
 const html=run('html');a.match(html,/&lt;Lunch&gt;/);a.doesNotMatch(html,/<Lunch>/);
 a.match(html,/disabled selected>All categories/);a.match(html,/fast-options" >/);a.match(html,/fast-account/);
 a.throws(()=>run("txForm('expense',{id:'a',date:'2026-12-30',category:'Fuel',account:'cash',type:'expense',amount:100})"),/capture/);
 a.doesNotMatch(run('html'),/fast-account/);
});
test('one tap selects the category and the full list clears stale selection',()=>{
 const {ctx}=fixture();const controls=['Fuel','Transport'].map(pick=>({dataset:{pick},setAttribute(k,v){this[k]=v}}));
 const category={value:'',addEventListener(k,fn){this[k]=fn},dispatchEvent(e){this[e.type]?.()}};
 ctx.bindExpensePicks({elements:{category},querySelectorAll:()=>controls});
 controls[0].onclick();a.equal(category.value,'Fuel');a.equal(controls[0]['aria-pressed'],'true');
 category.value='Shopping';category.change();a.ok(controls.every(b=>b['aria-pressed']==='false'));
});
test('save, repeat and undo derive account and suggestions from the committed ledger only',async()=>{
 const {run}=fixture();
 run("let captured;form=(title,body,save)=>{captured={body,save};throw Error('capture')};ready=true;const Store={save:async()=>{}};render=toast=()=>{}");
 a.throws(()=>run('txForm()'),/capture/);
 await run("captured.save(new Map(Object.entries({amount:'2,500.75',account:'bank',category:'Shopping',date:'2026-12-30',note:'Example'})))");
 a.equal(run('state.transactions[0].amount'),250075);
 a.throws(()=>run('txForm()'),/capture/);a.match(run('captured.body'),/value="bank" selected/);
 a.equal(run('expenseDefaults(state,F.today()).choices[0]'),'Shopping');
 await run("action('undo')");a.equal(run('expenseDefaults(state,F.today()).account'),'cash');
});
test('offline readiness checks the cache populated by this release',()=>{
 const worker=fs.readFileSync(__dirname+'/sw.js','utf8');
 a.equal(fixture().run('shellVersion'),worker.match(/const CACHE='([^']+)'/)[1]);
});
