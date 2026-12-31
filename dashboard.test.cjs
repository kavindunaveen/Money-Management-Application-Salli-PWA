const test=require('node:test'), assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const Fin={...require('./engine-v2.js'),today:()=> '2026-12-11'};
function dashboard(){
 const listeners={},main={addEventListener:(type,fn)=>listeners[type]=fn};
 const ctx=vm.createContext({Fin:{...Fin},structuredClone,document:{querySelector:()=>main},navigator:{onLine:true},setTimeout});
 vm.runInContext(fs.readFileSync(__dirname+'/app-v2.js','utf8').split("document.addEventListener('click'")[0],ctx);
 return {run:code=>vm.runInContext(code,ctx),listeners};
}
test('dashboard shows current daily allowance and comparison, escapes text and opens only matching rows',()=>{
 const {run,listeners}=dashboard();
 run(`state.accounts[0].opening=210000;state.accounts[0].date='2026-11-01';
 state.transactions=[['2026-11-01',1000,'Fuel'],['2026-12-03',1500,'Fuel'],['2026-12-08',200,'Other']].map(([date,amount,category],i)=>({id:String(i),date,amount,category,type:'expense',account:'cash',note:'<shop>'+i}));`);
 const html=run('home()');
 assert.match(html,/Rs. 98.71/);assert.doesNotMatch(html,/pace-chart|breakdown|Monthly savings|Spending budget/);const report=run('reports()');assert.match(report,/7.00<\/span> more/);assert.match(report,/pace-chart/);
 const rows={dataset:{rank:0}};
 listeners.toggle({target:{open:true,matches:()=>true,querySelector:()=>rows}});
 assert.match(rows.innerHTML,/&lt;shop&gt;1/);assert.doesNotMatch(rows.innerHTML,/shop&gt;[02]/);
 assert.doesNotMatch(run("month='2026-11';home()"),/class="daily"/);
});
test('empty and future cycles omit pace chart',()=>{
 const {run}=dashboard();
 assert.doesNotMatch(run('home()'),/pace-chart/);
 assert.doesNotMatch(run("month='2027-01';home()"),/pace-chart|class="daily"/);
});
test('home limits entries to three and keeps details one tap away',()=>{
 const {run}=dashboard();
 run(`state.transactions=Array.from({length:5},(_,i)=>({id:String(i),date:'2026-12-01',amount:100,category:'Fuel',type:'expense',account:'cash',note:'Trip'}))`);
 const home=run('home()');
 assert.equal(home.match(/data-tx=/g).length,3);
 assert.match(home,/data-nav="planner"/);assert.match(home,/data-nav="reports"/);
 assert.match(home,/<details class="fold"><summary>Repeat a transaction/);
 assert.match(run('reports()'),/Trends and comparisons/);
});
test('end of cycle prompt appears for three days, allows zero and repeats next cycle',()=>{
 const {run}=dashboard();
 run("state.accounts[0].opening=10000;state.accounts[0].date='2026-10-01';state.settings.cycle=12;month='2026-11'");
 assert.doesNotMatch(run("F.today=()=> '2026-12-08';home()"),/reserve-prompt/);
 assert.match(run("F.today=()=> '2026-12-09';home()"),/reserve-prompt/);
 assert.doesNotMatch(run("state.reserves={'2026-11-12':0};home()"),/reserve-prompt/);
 assert.match(run("month='2026-12';F.today=()=> '2027-01-11';home()"),/reserve-prompt/);
});
test('reserve and reset handlers require valid amounts and explicit confirmation',async()=>{
 const {run}=dashboard();
 run(`state.accounts[0].opening=500000;state.accounts[0].date='2026-11-01';
 let saveHandler,submit={classList:{add(){}}},controls={reserve:{value:''},confirm:{value:''}};
 form=(title,body,handler)=>{saveHandler=handler;return {elements:controls,querySelector:()=>submit}};
 let saveOptions;let StoreMock={save:async (s,o)=>{saveOptions=o}};const Store=StoreMock;
 ready=true;render=()=>{};toast=()=>{};const window={scrollTo(){}};
 reserveForm();`);
 await assert.rejects(run("saveHandler({get:()=> '5001'})"),/available balance/);
 await run("saveHandler({get:()=> '100.25'})");
 assert.equal(run("state.reserves['2026-12-01']"),10025);
 run("query='old';resetForm()");
 assert.equal(run('submit.disabled'),true);
 await assert.rejects(run("saveHandler({get:()=> 'NO'})"),/RESET/);
 assert.equal(run('state.accounts[0].opening'),500000);
 await run("saveHandler({get:()=> 'RESET'})");
 assert.equal(run('state.accounts[0].opening'),0);assert.equal(run('saveOptions.erase'),true);
 assert.equal(run('undoState'),null);assert.equal(run('query'),'');assert.equal(run('state.reserves'),undefined);
});
