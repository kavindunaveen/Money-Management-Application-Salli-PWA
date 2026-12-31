'use strict';
const test=require('node:test'),a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),Fin=require('./engine-v2.js');
function unit(){
 const main={addEventListener(){}},ctx=vm.createContext({Fin,document:{querySelector:()=>main},structuredClone,Event});
 vm.runInContext(fs.readFileSync(__dirname+'/app-v2.js','utf8').split("document.addEventListener('click'")[0],ctx);
 return ctx;
}
const {numericText,amountProblem,nameProblem,checkField,readableError,wireKeypad}=unit();
test('amounts format exactly and malformed entries remain editable',()=>{
 for(const [raw,expected] of [['001234.5','1,234.50'],['12345678.01','12,345,678.01'],['0','0.00'],['90000000000','90,000,000,000.00'],['-25000','-25,000.00']]){
  a.equal(numericText(raw,true),expected);a.equal(Fin.parse(numericText(expected,true,true),true,true),Fin.parse(raw,true,true));
 }
 for(const v of ['1,00','1e4','1.234','1.','90000000000.01','NaN']){a.equal(numericText(v),v);a.ok(amountProblem('amount',v));}
});
test('positive transactions, optional setup, dates, rates and savings goals',()=>{
 a.ok(amountProblem('amount','0'));a.ok(amountProblem('amount','-1'));a.equal(amountProblem('cash','',null,true),'');
 a.ok(amountProblem('target','0'));a.equal(amountProblem('target','0','fixed'),'');
 a.ok(amountProblem('target','100.01','percent'));a.equal(amountProblem('rate','100'),'');
 a.ok(amountProblem('rate','101'));a.equal(amountProblem('opening','-123.45'),'');
});
test('duplicate and blank names rejected without blocking unchanged names',()=>{
 a.ok(nameProblem('  '));a.ok(nameProblem(' bAnK   Account ',['Bank account']));
 a.equal(nameProblem('Fuel',['Fuel'],'Fuel'),'');a.ok(nameProblem('x'.repeat(121)));
});
function check(name,value,attrs={},data={}){
 return checkField({name,value,...attrs},{id:'editor',dataset:{},elements:{namedItem:n=>({value:data[n]})}});
}
test('dates, selectors, recurring days, account types and note limits',()=>{
 a.ok(check('date','2026-02-29',{type:'date'}));a.equal(check('deadline','2028-02-29',{type:'date'}),'');
 a.ok(check('date','2026-12-30',{type:'date',max:'2026-12-29'}));
 a.ok(check('date','',{type:'date'},{opening:'1,000.00'}));
 a.ok(check('to','bank',{tagName:'SELECT'},{account:'bank'}));
 a.ok(check('source','',{tagName:'SELECT'}));a.equal(check('goal','',{tagName:'SELECT'}),'');
 for(const day of ['1.5','0','29','1e1'])a.ok(check('day',day));
 a.equal(check('day','28'),'');a.ok(check('note','x'.repeat(501)));
 a.ok(check('opening','50',{inputMode:'decimal'},{kind:'loan'}));
 a.ok(check('opening','-1',{inputMode:'decimal'},{kind:'savings'}));
});
test('backup, reset and passphrase checks',()=>{
 a.ok(check('file','',{files:[]}));a.ok(check('file','x',{files:[{size:26*1024*1024}]}));
 a.ok(check('confirm','',{type:'checkbox',required:true,checked:false}));
 a.ok(check('confirm','Reset',{type:'text'}));a.equal(check('confirm','RESET',{type:'text'}),'');
 a.ok(check('confirm','a long phrase',{type:'password',required:true},{password:'another phrase'}));
 a.ok(check('password','            ',{type:'password',required:true}));
});
test('corrupt backup structures and impossible fields rejected',()=>{
 for(const corrupt of [s=>s.plans='value',s=>delete s.settings.cycle,s=>s.accounts[0].id='  ',s=>s.transactions.push({id:'x',opening:true}),s=>s.plans['2026-13']={} ]){
  const s=Fin.fresh();corrupt(s);a.throws(()=>Fin.validate(s));
 }
});
test('custom keypad preserves exact cents and backspace as amounts grow',()=>{
 const amount={value:'',dispatchEvent(){}},buttons=[...'1250.7⌫'].map(key=>({dataset:{key}}));
 wireKeypad({elements:{amount},querySelectorAll:selector=>selector==='[data-key]'?buttons:[]});
 for(const key of '12500.75')buttons.find(b=>b.dataset.key===key).onclick();
 a.equal(amount.value,'12,500.75');buttons.at(-1).onclick();a.equal(amount.value,'12,500.7');
});
test('device error messages avoid raw exceptions',()=>{
 a.match(readableError({name:'QuotaExceededError'}),/storage is full/);
 a.match(readableError({name:'SecurityError'}),/blocked/);
 a.doesNotMatch(readableError(new TypeError('internal details')),/internal details/);
});
test('form prevents double submission, keeps failed data and allows retry',async()=>{
 const listeners={},submit={textContent:'Save',disabled:false},error={scrollIntoView(){}};
 const control={value:'25.00',disabled:false};
 const f={dataset:{},querySelectorAll:()=>[],querySelector:q=>q==='[type=submit]'?submit:error,
 addEventListener(k,fn){listeners[k]=fn},setAttribute(){},removeAttribute(){},elements:{namedItem:()=>null}};
 const dialog={open:true,close(){this.open=false}},sheet={querySelectorAll:()=>[submit,control]};
 const nodes={'#editor':f,'#sheet':dialog,'#sheet-content':sheet,'#form-error':error};
 const ctx=vm.createContext({Fin,document:{querySelector:k=>nodes[k]||{addEventListener(){}}},FormData:class{constructor(){this.snapshot=control.value}}});
 vm.runInContext(fs.readFileSync(__dirname+'/app-v2.js','utf8').split("document.addEventListener('click'")[0],ctx);
 let calls=0;
 ctx.form('Test','',async data=>{calls++;a.equal(data.snapshot,'25.00');if(calls===1)throw Error('Write failed');});
 const send=()=>listeners.submit({preventDefault(){}});
 send();send();a.equal(calls,1);a.equal(submit.disabled,true);
 await new Promise(setImmediate);
 a.equal(dialog.open,true);a.equal(control.disabled,false);a.equal(control.value,'25.00');a.equal(error.textContent,'Write failed');
 send();await new Promise(setImmediate);
 a.equal(calls,2);a.equal(dialog.open,false);
});
test('mobile amounts request decimals and names keep normal text input',()=>{
 const u=unit();
 for(const name of ['amount','rate','target','reserve','opening','cat1','budget','expected'])a.match(u.amountInput(name),/inputmode="decimal"/);
 a.doesNotMatch(u.input('name'),/inputmode/);
});
test('decimal drafts allow cents and an opening balance sign only',()=>{
 const {decimalDraft:d}=unit();
 for(const s of ['e','1e6','+3','-4','5.123','1..0',' 22','1%','1/2','3 4','12abc','LKR 2'])a.equal(d(s),null);
 a.equal(d('.5'),'0.5');a.equal(d('-12.50',true),'-12.50');a.equal(d('--1',true),null);
 a.equal(d('1,234.55',false,true),'1234.55');a.equal(d('12,34',false,true),null);
});
function simulatedInput(){
 const u=unit(),events={},el={name:'budget',inputMode:'decimal',value:'45',selectionStart:2,selectionEnd:2,setSelectionRange(s,e){this.selectionStart=s;this.selectionEnd=e}};
 u.feedback=()=>{};
 u.guardNumbers({querySelectorAll:()=>[el],querySelector:()=>null,addEventListener:(k,v)=>events[k]=v},x=>x.inputMode==='decimal');
 return (value,inputType='insertText',data=null)=>{
  events.beforeinput({target:el});el.value=value;el.selectionStart=el.selectionEnd=value.length;
  let stopped=false;
  events.input({target:el,inputType,data,stopImmediatePropagation(){stopped=true}});
  return [el.value,stopped,el.selectionStart];
 };
}
test('invalid edits roll back before previews run and restore the caret',()=>{
 const edit=simulatedInput();
 for(const s of ['45a','45#','45.555'])a.deepEqual(edit(s),['45',true,2]);
 a.deepEqual(edit('45,','insertText',','),['45.',false,3]);
 a.deepEqual(edit('45.5'),['45.5',false,4]);
 a.deepEqual(edit(''),['',false,0]);
});
test('pasting rejects mixed content as a whole and accepts valid grouping',()=>{
 const edit=simulatedInput();
 a.deepEqual(edit('1,250.50','insertFromPaste'),['1250.50',false,7]);
 for(const s of ['1x2','11,22','1.256','1'.repeat(21)])a.deepEqual(edit(s,'insertFromPaste'),['1250.50',true,7]);
});
