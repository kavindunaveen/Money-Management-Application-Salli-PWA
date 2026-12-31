'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync(__dirname+'/app-v2.js','utf8').split("document.addEventListener('click'")[0];
function fixture(){
 const el={addEventListener(){},focus(){},dataset:{},classList:{toggle(){}},setAttribute(){}};
 const ctx=vm.createContext({Fin:{...require('./engine-v2.js'),today:()=> '2026-12-30'},document:{querySelector:()=>el,documentElement:el,body:el},Store:{mode:'indexeddb'},window:{matchMedia:()=>({matches:false}),scrollTo(){}},navigator:{onLine:true},structuredClone});
 vm.runInContext(code,ctx);
 return s=>vm.runInContext(s,ctx);
}
for(const populated of [false,true])test('all 11 screens render with '+(populated?'transactions':'empty data'),()=>{
 const run=fixture();
 if(populated)run(`state.transactions=[{id:'a',date:'2026-12-18',type:'expense',account:'cash',amount:5050,category:'Fuel',note:'<example>'}]`);
 const screens=run('Object.keys(pages)');
 a.equal(screens.length,11);
 for(const name of screens){
  const html=run(`page='${name}';pages[page]()`);
  a.match(html,/<h1/);a.doesNotMatch(html,/NaN|undefined|<example>/);
  for(const tag of ['div','details','button','section','svg','label','select']){
   const count=(re)=>(html.match(re)||[]).length;
   a.equal(count(new RegExp('<'+tag+'[ >]','g')),count(new RegExp('</'+tag+'>','g')),name+' '+tag);
  }
 }
});
test('home shortcuts return to Home, menu shortcuts to More',()=>{
 const run=fixture();
 a.match(run("navigate('planner');planner()"),/class="back" data-nav="home"/);
 a.match(run("navigate('more');navigate('planner');planner()"),/class="back" data-nav="more"/);
});
test('entry screens keep account, amount, category or destination and correct save action',()=>{
 const run=fixture();
 run("let captured;form=(title,body,save,opts)=>{captured=[body,opts.label];throw Error('captured')}");
 for(const type of ['income','expense','transfer','refund']){
  a.throws(()=>run(`txForm('${type}')`),/captured/);
  const [body,label]=run('captured');
  for(const n of ['amount','account','date','note',type==='income'?'source':type==='transfer'?'to':'category'])a.ok(body.includes('name="'+n+'"'));
  a.equal(label,'Save '+type);a.equal((body.match(/data-key=/g)||[]).length,12);
 }
});
test('setup only on new or reset ledgers, never populated data',()=>{
 const r=fixture();
 a.equal(r('needsSetup(F.fresh())'),false);
 a.equal(r('needsSetup(F.fresh(true))'),true);
 a.equal(r('state=F.fresh(true);state.accounts[0].opening=100;needsSetup(state)'),false);
});
test('setup saves exact balances without duplicating income and handles custom cycles',()=>{
 const r=fixture();
 r("draft={cash:'750.51',bank:'10,000',save:'5000',cycle:'25',budget:'2600'};state=setupLedger(draft)");
 a.equal(r("F.summary(state,'2026-12').spend"),1075051);
 a.equal(r("F.summary(state,'2026-12').savings"),500000);
 a.equal(r("F.summary(state,'2026-12').income"),0);
 a.equal(r("F.summary(state,'2026-12').end"),'2027-01-25');
 a.match(r('setupPreview()'),/Rs. 100.00/);
 a.match(r("step=1;setupMarkup()"),/10,000/);
 a.match(r("step=2;setupMarkup()"),/25 Dec 2026/);
 a.match(r("step=3;setupMarkup()"),/Open Salli/);
});
test('blank amounts are zero and invalid inputs are rejected',()=>{
 const r=fixture();
 a.equal(r('JSON.stringify(setupLedger(emptySetup()))===JSON.stringify(F.fresh())'),true);
 for(const key of ['bank','cash','save','budget'])a.throws(()=>r("setupLedger({...draft,"+key+":'-5'})"));
 a.throws(()=>r("setupLedger({...draft,cycle:'31'})"));
});
test('failed setup commit leaves new ledger intact and supports retry',async()=>{
 const r=fixture();
 r("state=F.fresh(true);ready=true;Store.save=async()=>{throw Error('Storage full')}");
 await a.rejects(r('finishSetup(draft)'),/Storage full/);
 a.equal(r('needsSetup(state)&&!busy'),true);
 r("Store.save=async()=>{}");
 await r("finishSetup({...draft,cash:'120'})");
 a.equal(r('state.accounts[0].opening'),12000);a.equal(r('needsSetup(state)'),false);
 await a.rejects(r('finishSetup(emptySetup())'),/Reopen/);
});
