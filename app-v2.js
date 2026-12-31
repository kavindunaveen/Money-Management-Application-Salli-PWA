'use strict';
const F=Fin, $=s=>document.querySelector(s), main=$('#main'), dialog=$('#sheet'), sheet=$('#sheet-content'), KEY='salli.finance.v1';
const paths={home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',activity:'<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',plus:'<path d="M12 5v14M5 12h14"/>',save:'<path d="M6 9c1-2 3-3 6-3h3l3-2v5l3 2v5h-3l-1 4h-3l-1-3H9l-1 3H5v-4c-2-1-3-3-3-5l2-1M10 9h3"/><circle cx="16" cy="11" r=".6"/>',more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',expense:'<path d="M7 17 17 7M7 7h10v10"/>',income:'<path d="M17 7 7 17M7 7v10h10"/>',transfer:'<path d="M4 7h16l-4-4m4 4-4 4M20 17H4l4 4m-4-4 4-4"/>',refund:'<path d="M4 10h11a5 5 0 0 1 0 10h-4M4 10l5-5m-5 5 5 5"/>',wallet:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 9h16m-4 5h6"/>',plan:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4m8-4v4M4 10h16M8 15h3m3 0h2"/>',chart:'<path d="M4 3v18h17M8 17v-5m5 5V7m5 10v-8"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3 4 0 1 3 3 1 3 3v4l-3 1-1 3-3 3h-4l-1-3-3-1-3-3v-4l3-1 1-3z"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="m3 3 18 18M10 5c7-1 12 7 12 7a19 19 0 0 1-4 4M6 6a19 19 0 0 0-4 6s4 7 10 7c1 0 2 0 3-1"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',bank:'<path d="m3 9 9-6 9 6H3Zm2 3v6m5-6v6m4-6v6m5-6v6M3 21h18"/>',repeat:'<path d="m17 2 4 4-4 4m4-4H7a4 4 0 0 0-4 4m4 12-4-4 4-4m-4 4h14a4 4 0 0 0 4-4"/>',tag:'<path d="M3 4h9l9 9-8 8-10-10z"/><circle cx="8" cy="8" r="1"/>',shield:'<path d="m12 3 8 3v6c0 5-5 8-8 9-3-1-8-4-8-9V6zM8 12l3 3 5-6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',check:'<path d="m5 12 4 4L19 6"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',card:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>'};
const icon=n=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]||paths.wallet}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>`<span class="money${Math.abs(n)>=100000000?' large-money':''}">${F.fmt(n)}</span>`, cls=n=>n<0?'negative':'positive', cp=s=>s[0].toUpperCase()+s.slice(1), types=['expense','income','transfer','refund'];
const kindLabels={spend:'Cash / bank / wallet',savings:'Savings account',credit:'Credit card',loan:'Loan liability'};
let ledgerLoaded=false;
let state=F.fresh(), loadProblem='', storageOK=true, busy=false, ready=false;
let page='home', month=F.periodKey(F.today(),state.settings.cycle), privateMode=false, query='', filterType='all', filterAccount='all', allActivity=false, activityLimit=50, toastTimer, undoState=null;
const getAccount=id=>state.accounts.find(a=>a.id===id), getSource=id=>state.sources.find(a=>a.id===id), getGoal=id=>state.goals.find(a=>a.id===id), sum=()=>cachedSummary(month), currentMonth=()=>F.periodKey(F.today(),state.settings.cycle);
let cacheState=null,summaryCache=new Map(),safeCache=new Map(),scrollPositions=new Map();function cachedSummary(m){if(cacheState!==state){cacheState=state;summaryCache.clear();safeCache.clear();}if(!summaryCache.has(m))summaryCache.set(m,F.summary(state,m));return summaryCache.get(m);}
function cachedSafe(m){cachedSummary(m);if(!safeCache.has(m))safeCache.set(m,F.safeSpend(state,m));return safeCache.get(m);}
const dateLabel=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}), monthLabel=m=>new Date(m+'-01T00:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
function toast(msg,undo=false){clearTimeout(toastTimer);$('#toast').innerHTML=(undo?successMark():'')+'<span>'+esc(msg)+'</span>'+(undo?' <button data-act="undo">Undo</button>':'');$('#toast').classList.add('show');toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),6000);}
async function commit(next,msg='Saved',allowRecovery=false,erase=false){if(!ready||busy)throw Error('Please finish the current operation first.');if(!storageOK&&!allowRecovery)throw Error(loadProblem);F.validate(next);F.safeSpend(next,F.periodKey(F.today(),next.settings.cycle));let old=state;busy=true;try{await Store.save(next,{recover:allowRecovery,erase});state=next;ledgerLoaded=true;storageOK=true;loadProblem='';undoState=erase?null:old;render();toast(msg,!erase);}finally{busy=false;}}
async function edit(fn,msg){let next=structuredClone(state);fn(next);await commit(next,msg);}
let returnPage='more';
function navigate(p){
 if(p===page){window.scrollTo(0,0);return;}
 if(['home','activity','savings','more'].includes(page))returnPage=page;
 scrollPositions.set(page,window.scrollY);page=p;render();window.scrollTo(0,scrollPositions.get(p)||0);main.focus({preventScroll:true});
 if(main.animate&&window.matchMedia('(prefers-reduced-motion: no-preference)').matches)
  main.animate([{opacity:.7,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:155,easing:'ease-out'});
}
function heading(t,d,back=false){return `${back?`<button class="back" data-nav="${returnPage}">${icon('left')} ${cp(returnPage)}</button>`:''}<h1>${esc(t)}</h1>`;}
// Destructive actions and financial review
let originalFields=null;
function fieldSnapshot(f){
 return JSON.stringify(Array.from(f.querySelectorAll('input,select,textarea'),el=>{
  let v=el.value;
  if(el.type==='checkbox')v=el.checked;
  if(el.type==='file')v=el.files?.[0]?.name||'';
  if(el.inputMode==='decimal'&&v)v=numericText(v,el.name==='opening');
  return [el.name,v];
 }));
}
function editorChanged(){
 const f=$('#editor');
 return Boolean(dialog.open&&f&&originalFields!==null&&fieldSnapshot(f)!==originalFields);
}
function pendingInput(){
 return busy||submitting||editorChanged()||(main.dataset.page==='setup'&&JSON.stringify(draft)!==JSON.stringify(emptySetup()));
}
function closeEditor(){
 if(busy||submitting)return;
 if(editorChanged()&&!confirm('Discard your unsaved changes? Choose Cancel to keep editing.'))return;
 dialog.close();
}
function sameTransaction(a,b){
 if(a.type!==b.type||a.amount!==b.amount||a.date!==b.date||a.account!==b.account)return false;
 if(a.type==='transfer')return a.to===b.to&&(a.goal||'')===(b.goal||'');
 return a.type==='income'?a.source===b.source:a.category===b.category;
}
function reviewTransaction(tx,original){
 const alerts=[];
 if((!original||original.date!==tx.date)&&F.periodKey(tx.date,state.settings.cycle)<currentMonth()){
  alerts.push('This will be recorded in an earlier period on '+dateLabel(tx.date)+'.');
 }
 if((!original||!sameTransaction(original,tx))&&state.transactions.some(t=>t.id!==tx.id&&sameTransaction(t,tx))){
  alerts.push('Possible duplicate. A matching '+tx.type+' already exists for this account on '+dateLabel(tx.date)+'.');
 }
 if(!alerts.length)return true;
 return confirm(alerts.join('\n\n')+'\n\n'+(privateMode?'':F.fmt(tx.amount)+' · ')+cp(tx.type)+'\nSave anyway?');
}
function clearFilters(){
 query='';filterAccount=filterType='all';allActivity=false;activityLimit=50;
}
function filterReset(){
 return query||filterAccount!=='all'||filterType!=='all'||allActivity?
  '<button class="link reset-filters" data-act="clear-filters">Clear all filters</button>':'';
}
function reminderDue(ledger,today,last,snoozed){
 if(!ledger.transactions.length&&!ledger.accounts.some(a=>a.opening)&&!ledger.recurring.length&&!ledger.goals.length&&!Object.keys(ledger.plans).length)return false;
 const age=d=>F.dateOK(d)?(Date.parse(today)-Date.parse(d))/86400000:Infinity;
 return !(age(last)>=0&&age(last)<30)&&!(age(snoozed)>=0&&age(snoozed)<7);
}
let dismissed='';
function backupNudge(){
 let last='',later=dismissed;
 try{last=localStorage.getItem('salli.last-export');later=later||localStorage.getItem('salli.remind-later');}catch{}
 if(!storageOK||!reminderDue(state,F.today(),last,later))return '';
 return `<div class="backup-nudge"><button class="link" data-act="backup-options">${icon('shield')} Back up your records</button><button class="link" data-act="snooze">In 7 days</button></div>`;
}
function backupOptions(){
 form('Back up your records',`<p class="sub">${esc(backupReminder())}</p><p class="sub">Save the file somewhere private and check it opens in Files. A JSON backup contains your financial records in plain text.</p><button type="button" class="btn secondary full" data-act="encrypted-backup">${icon('shield')} Encrypted backup</button>`,async()=>exportBackup(),{label:'Save JSON backup'});
}
function dayOptions(day){
 const days=Array.from({length:28},(_,i)=>i+1);
 return ['last',...days].map(n=>`<option value="${n}" ${String(day)===String(n)?'selected':''}>${n==='last'?'Last day of the month':'Day '+n}</option>`).join('');
}
// The demo has no service worker. Offline readiness requires a controlling
// worker AND every asset of this version in the same scope's cache.
const shellVersion='salli-app-v3.6.0';
let offlineState='Checking offline access…',registration=null,needsReload=false,applying=false,checkSequence=0;
function serviceLabel(){
 if(typeof Store!=='undefined'&&Store.mode==='demo')return 'Demo · offline check unavailable';
 return (navigator.onLine?'Online':'Offline')+' · '+offlineState;
}
function paintService(){
 const status=$('#service-status');
 if(status)status.textContent=serviceLabel();
 const banner=$('#app-update');
 if(!banner)return;
 const show=needsReload||registration?.waiting;
 banner.hidden=!show;
 banner.textContent=applying?'Updating…':needsReload?'New version active · Reload':'Update available · Update now';
 banner.disabled=applying;
}
async function checkOffline(){
 const seq=++checkSequence;
 let result='Offline access unavailable';
 try{
  if(navigator.serviceWorker?.controller&&registration?.active&&await caches.has(shellVersion)){
   const cache=await caches.open(shellVersion);
   const assets=['index.html','style-v2.css','engine-v2.js','storage-v2.js','app-v2.js','manifest.webmanifest','icon-192.png','icon-512.png'];
   const hits=await Promise.all(assets.map(path=>cache.match(new URL(path,registration.scope).href)));
   result=hits.every(r=>r?.ok)?'Ready offline':'Offline files incomplete';
  }else if(registration?.installing)result='Preparing offline access…';
  else if(registration?.active)result='Reopen online to verify offline access';
 }catch{result='Offline access unverified';}
 if(seq===checkSequence){offlineState=result;paintService();}
}
function applyUpdate(){
 if(pendingInput()||dialog.open){toast('Finish your edits before updating.');return;}
 if(needsReload){location.reload();return;}
 const waiting=registration?.waiting;
 if(!waiting){paintService();return;}
 applying=true;paintService();
 try{waiting.postMessage({type:'APPLY_UPDATE'});}
 catch{applying=false;paintService();toast('Reopen Salli online to update.');return;}
 setTimeout(()=>{if(applying){applying=false;paintService();toast('Close all Salli windows and reopen to update.');}},10000);
}
async function startService(){
 const sw=navigator.serviceWorker;
 let controlled=Boolean(sw.controller);
 sw.addEventListener('controllerchange',()=>{
  if(controlled||applying){
   needsReload=true;
   if(applying&&!pendingInput()&&!dialog.open){location.reload();return;}
   applying=false;
  }
  controlled=true;checkOffline();paintService();
 });
 try{
  registration=await sw.register('./sw.js');
  function watch(){
   const worker=registration.installing;
   worker?.addEventListener('statechange',()=>{paintService();checkOffline();});
   paintService();checkOffline();
  }
  registration.addEventListener('updatefound',watch);watch();
  sw.ready.then(()=>{checkOffline();paintService();}).catch(()=>{});
  let last=Date.now();
  const refresh=()=>{
   if(document.hidden)return;
   checkOffline();paintService();
   if(navigator.onLine&&Date.now()-last>3600000){last=Date.now();registration.update().catch(()=>{});}
  };
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
  setInterval(refresh,3600000);
 }catch{offlineState='Offline setup failed · reopen online';paintService();}
}
function monthbar(){let [a,b]=F.bounds(month,state.settings.cycle);let end=new Date(b+'T00:00:00Z');end.setUTCDate(end.getUTCDate()-1);return `<div class="monthbar"><button class="icon-btn" data-act="prev" aria-label="Previous month">${icon('left')}</button><div class="label" aria-live="polite">${esc(monthLabel(month))}${state.settings.cycle!==1?`<small>${dateLabel(a)} – ${dateLabel(end.toISOString().slice(0,10))}</small>`:''}${month<currentMonth()?'<small>Historical period</small>':month>currentMonth()?'<small>Future plan · balances as of today</small>':''}</div><button class="icon-btn" data-act="next" aria-label="Next month">${icon('right')}</button></div>${month!==currentMonth()?'<button class="link jump-now" data-act="this-month">Back to current month</button>':''}`;}
const section=(title,html,action='',label='See all')=>`<section class="section"><div class="sectionhead"><h2>${esc(title)}</h2>${action?`<button class="link" ${action}>${esc(label)}</button>`:''}</div>${html}</section>`;
const progress=(v,t,budget=false)=>`<div class="progress ${budget&&v>t&&t>0?'over':''}" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${t>0?Math.min(100,Math.max(0,Math.round(v/t*100))):0}"><span style="width:${t>0?Math.max(0,Math.min(100,v/t*100)):0}%"></span></div>`;
const pct=(v,t)=>{if(!t)return '—';let p=(BigInt(v)*10000n)/BigInt(t),neg=p<0n,a=neg?-p:p;let w=(a/100n).toLocaleString('en-GB'),f=String(a%100n).padStart(2,'0').replace(/0+$/,'');return `${neg?'−':''}${w}${f?'.'+f:''}%`;};
const empty=(txt,i='activity')=>`<div class="empty">${icon(i)}${esc(txt)}</div>`;
const metric=(label,v,c='')=>`<div class="card"><small>${esc(label)}</small><div class="metric ${c}">${money(v)}</div></div>`;
const rowLine=(a,b)=>`<div class="planline"><span>${esc(a)}</span><strong>${b}</strong></div>`;
function txTitle(t){return t.note|| (t.type==='income'?getSource(t.source)?.name:t.type==='transfer'?t.goal?getGoal(t.goal)?.name+' · '+(getAccount(t.to)?.kind==='savings'?'Save':'Withdraw'):'Account transfer':t.type==='refund'?'Refund · '+t.category:t.category)||'Transaction';}
Object.assign(paths,{
 basket:'<path d="m7 10 4-7m6 7-4-7M3 10h18l-2 10H5zM10 14v2m4-2v2"/>',
 fuel:'<path d="M3 21h12M5 21V5q0-2 2-2h5q2 0 2 2v16M5 10h9m0 3h1q2 0 2 2v2a2 2 0 0 0 4 0V8l-3-3m0 1v3h3"/>',
 bag:'<path d="M5 8h14l1 13H4zM9 10V6a3 3 0 0 1 6 0v4"/>',
 car:'<path d="m4 11 2-6h12l2 6m-16 0h16v7H4zM7 14h1m8 0h1M6 18v2m12-2v2"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
 bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
 health:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
 activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
 more:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
});
const categoryArt=new Map(['basket','car','fuel','home','bolt','phone','health','bag'].map((key,i)=>[F.DEFAULT_CATS[i],key]));
// Dates are calendar dates in Colombo, including across month and year boundaries.
function previousDate(day){return new Date(Date.parse(day)-86400000).toISOString().slice(0,10);}
function selectedDateMode(value,today){
 return value===today?'today':value===previousDate(today)?'yesterday':'custom';
}
function dateChooser(value){
 const today=F.today(),which=selectedDateMode(value,today);
 return `<div class="date-chooser"><div class="between"><span>Transaction date</span>
 <small id="date-caption" aria-live="polite">${esc(dateLabel(value))}</small></div>
 <div class="date-options" role="group" aria-label="Transaction date">${['today','yesterday','custom'].map(mode=>`<button type="button" data-date-choice="${mode}" aria-pressed="${which===mode}">${cp(mode)}</button>`).join('')}</div>
 <label class="custom-day" ${which==='custom'?'':'hidden'}><span class="visually-hidden">Custom transaction date</span>${input('date',value,`type="date" min="1900-01-01" max="${today}" required`)}</label>
 <p class="date-caution" role="status" id="date-caution" hidden></p></div>`;
}
function bindDates(f){
 const el=f.elements.date,choices=f.querySelectorAll('[data-date-choice]'),custom=f.querySelector('.custom-day');
 function refresh(mode){
  const date=el.value;
  custom.hidden=mode!=='custom';
  choices.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.dateChoice===mode)));
  $('#date-caption').textContent=F.dateOK(date)?dateLabel(date):'Choose date';
  const shortDate=$('#fast-date');
  if(shortDate)shortDate.textContent=date===F.today()?'Today':date===previousDate(F.today())?'Yesterday':$('#date-caption').textContent;
  const warn=$('#date-caution');
  warn.hidden=!F.dateOK(date)||F.periodKey(date,state.settings.cycle)>=currentMonth();
  if(!warn.hidden)warn.textContent='Earlier period · Check the date before saving.';
 }
 choices.forEach(btn=>btn.onclick=()=>{
  const mode=btn.dataset.dateChoice,today=F.today();
  el.max=today;
  if(mode==='custom'){
   refresh(mode);el.focus();
   try{el.showPicker?.();}catch{}
  }else{
   el.value=mode==='today'?today:previousDate(today);
   el.dispatchEvent(new Event('input',{bubbles:true}));
   refresh(mode);
  }
 });
 el.onchange=()=>refresh('custom');
 refresh(selectedDateMode(el.value,F.today()));
}
function transactionEmpty(){
 if(filterReset())return empty('No matches. Try a different search or clear all filters.','search');
 if(month!==currentMonth())return empty('No entries in this period. Choose another month to see your activity.','plan');
 return `<div class="empty welcome-empty">${icon('wallet')}<strong>No transactions yet</strong>
 <p>Record a purchase or money you received.</p><div>
 <button class="link" data-act="new-expense">Add expense</button>
 <button class="link" data-act="new-income">Add income</button></div></div>`;
}
async function removeTransaction(id){
 if(!state.transactions.some(t=>t.id===id))throw Error('This entry is no longer available.');
 await edit(s=>{
  s.transactions=s.transactions.filter(t=>t.id!==id);
  if(s.settings.pinnedTemplates)s.settings.pinnedTemplates=s.settings.pinnedTemplates.filter(x=>x!==id);
 },'Transaction deleted');
}
function deleteQuestion(tx){
 return 'Delete '+tx.type+' on '+dateLabel(tx.date)+(privateMode?'':' for '+F.fmt(tx.amount))+'?';
}
async function deleteFromRow(id){
 const tx=state.transactions.find(t=>t.id===id);
 if(!tx||busy||submitting)return;
 if(!confirm(deleteQuestion(tx)))return;
 await removeTransaction(id);
}
function swipeDecision(dx,dy,open){
 if(Math.abs(dx)<12||Math.abs(dx)<=Math.abs(dy)*1.4)return open;
 return open?dx<36:dx<=-48;
}
function installRowGestures(){
 let active=null,opened=null,suppress=null;
 function settle(row,show){
  row.classList.remove('dragging');
  row.style.removeProperty('--offset');
  row.classList.toggle('revealed',show);
  row.querySelector('.row-tools').inert=!show;
  row.querySelector('.ledger-item').setAttribute('aria-expanded',String(show));
  opened=show?row:null;
 }
 function close(){if(opened)settle(opened,false);}
 document.addEventListener('pointerdown',e=>{
  suppress=null;
  const row=e.target.closest('.swipe-row');
  if(opened&&row!==opened)close();
  if(!row||!e.isPrimary||e.button!==0||!e.target.closest('.ledger-item'))return;
  active={row,id:e.pointerId,x:e.clientX,y:e.clientY,wasOpen:opened===row,drag:false};
 },true);
 main.addEventListener('pointermove',e=>{
  if(!active||active.id!==e.pointerId)return;
  const {row,x,y,wasOpen}=active,dx=e.clientX-x,dy=e.clientY-y;
  if(!active.drag){
   if(Math.max(Math.abs(dx),Math.abs(dy))<10)return;
   if(Math.abs(dx)<=Math.abs(dy)*1.4||(!wasOpen&&dx>0)){active=null;return;}
   active.drag=true;row.classList.add('dragging');
   row.querySelector('.ledger-item').setPointerCapture?.(e.pointerId);
  }
  const width=row.querySelector('.row-tools').offsetWidth;
  row.style.setProperty('--offset',Math.max(-width,Math.min(0,(wasOpen?-width:0)+dx))+'px');
 });
 function finish(e){
  if(!active||active.id!==e.pointerId)return;
  const {row,x,y,wasOpen,drag}=active;active=null;
  if(!drag)return;
  suppress=row;
  settle(row,e.type==='pointercancel'?wasOpen:swipeDecision(e.clientX-x,e.clientY-y,wasOpen));
 }
 document.addEventListener('pointerup',finish,true);
 document.addEventListener('pointercancel',finish,true);
 main.addEventListener('click',e=>{
  const row=e.target.closest('.swipe-row');
  if(!row)return;
  if(suppress===row&&e.detail){suppress=null;e.stopPropagation();e.preventDefault();return;}
  if(row===opened){
   if(e.target.closest('.ledger-item')){e.stopPropagation();e.preventDefault();close();}
   else queueMicrotask(()=>{if(opened===row)close();});
  }
 },true);
 main.addEventListener('keydown',e=>{
  const row=e.target.closest('.swipe-row');if(!row)return;
  if(e.key==='ArrowLeft'&&e.target.closest('.ledger-item')){
   e.preventDefault();close();settle(row,true);row.querySelector('.row-tools button').focus();
  }else if(row===opened&&(e.key==='Escape'||e.key==='ArrowRight')){
   e.preventDefault();close();row.querySelector('.ledger-item').focus();
  }
 });
 main.addEventListener('focusout',e=>{
  if(opened&&e.relatedTarget&&!opened.contains(e.relatedTarget))close();
 });
}
function successMark(){
 return '<svg class="success-mark" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12"/><path d="m7.5 13 3.7 3.7 7.6-8"/></svg>';
}

function txRow(t){
 const a=getAccount(t.account)?.name||'Account',transfer=t.type==='transfer';
 const label=t.type==='income'?getSource(t.source)?.name:t.category;
 const sub=transfer?a+' → '+getAccount(t.to)?.name:[t.note?label:'',a].filter(Boolean).join(' · ');
 const art=t.type==='expense'?categoryArt.get(t.category)||'tag':t.type;
 const sign=t.type==='expense'?'−':transfer?'':'+';
 const date=new Date(t.date+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'});
 return `<div class="swipe-row${t.amount>=100000000?' wide-sum':''}">
 <div class="row-tools" inert>
 <button type="button" data-edit-row="${esc(t.id)}">Edit</button>
 <button type="button" data-remove-row="${esc(t.id)}">Delete</button>
 </div>
 <button class="entry ledger-item" aria-expanded="false" aria-keyshortcuts="ArrowLeft" data-tx="${esc(t.id)}">
 <span class="entry-icon art-${art}">${icon(art)}</span>
 <span class="entry-main"><strong>${esc(txTitle(t))}</strong><small>${esc(sub)}${page==='home'?' · '+date:''}</small></span>
 <span class="entry-end ${sign==='+'?'positive':''}"><span class="visually-hidden">${cp(t.type)} </span><span class="posted-sum">${sign}${money(t.amount)}</span></span></button></div>`;
}
function landscape(){
 return `<svg class="landscape" viewBox="0 0 210 120" aria-hidden="true" fill="none">
 <circle cx="149" cy="41" r="22" fill="#f7dca2"/>
 <path d="M0 119Q76 12 139 54T215 37V124Z" fill="#317661"/>
 <path d="M28 120Q87 93 140 67T215 20V125Z" fill="#245e50"/>
 <path d="M70 120Q136 106 180 72L215 50V125Z" fill="#124236"/>
 <g stroke="#b7e3b4" opacity=".32" stroke-width=".8">${Array.from({length:10},(_,i)=>`<path d="M${20+i*14} 124Q${70+i*10} ${79+i*4} 141 ${76+i*5}T215 ${24+i*8}"/>`).join('')}</g>
 </svg>`;
}
const sorted=tx=>[...tx].reverse().sort((a,b)=>b.date.localeCompare(a.date));
function paceChart(p){
 const a=p.active.points,b=p.prior.records?p.prior.points:[];
 const low=Math.min(...a,...b),high=Math.max(...a,...b);
 const x=i=>6+288*i/p.elapsed,y=v=>88-80*(v-low)/(high-low||1);
 const line=values=>values.map((v,i)=>(i?'L':'M')+x(i)+','+y(v)).join(' ');
 const end=a.at(-1);
 return `<svg class="pace-chart" viewBox="0 0 300 96" role="img" aria-label="Cumulative net expenses over ${p.elapsed} days. ${b.length?'Dashed line shows the prior period through day '+p.matched+'.':''}">
 <defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".21"/><stop offset="1" stop-color="currentColor" stop-opacity=".01"/></linearGradient></defs>
 ${[8,48,88].map(v=>`<path d="M6 ${v}H294" stroke="var(--line)" />`).join('')}
 <path d="${line(a)} L294 ${y(0)} H6 Z" fill="url(#wash)"/>
 ${b.length?`<path d="${line(b)}" stroke="var(--blue)" stroke-width="2" stroke-dasharray="4 4" fill="none"/>`:''}
 <path d="${line(a)}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
 <circle cx="294" cy="${y(end)}" r="4" fill="currentColor"/>
 </svg>`;
}
function spendingInsights(s,p){
 if(!p.elapsed||!p.active.records)return '';
 const diff=p.difference;
 const comparison=diff===null?'No expenses or refunds recorded for the same days last cycle.':
   `${diff===0?'Same net spending':money(Math.abs(diff))+(diff>0?' more':' less')} than last cycle · first ${p.matched} ${p.matched===1?'day':'days'}`;
 const ranked=Object.entries(s.cat).sort((a,b)=>b[1]-a[1]);
 const limits=F.plan(state,month).categories;
 return section('Spending pace',`<div class="card pace">
 <div class="between"><small>Net spending · day ${p.elapsed} of ${p.length}</small></div>
 <div class="metric">${money(s.expenses)}</div>
 <div class="compare">${comparison}</div>
 ${paceChart(p)}
 <div class="pace-key"><span>This cycle</span>${p.prior.records?`<span>Last · ${money(p.prior.points.at(-1))} by day ${p.matched}</span>`:''}</div>
 ${s.budget?rowLine(s.budgetRemaining<0?'Over budget':'Budget left',money(Math.abs(s.budgetRemaining))):'<button class="link" data-act="plan">Set a spending budget</button>'}
 </div>`)+section('Where it went',`<div class="card breakdown">${ranked.map(([name,value],i)=>{
 const cap=Object.hasOwn(limits,name)?limits[name]:0;
 return `<details><summary><span>${esc(name)}</span><strong>${money(value)}</strong>${icon('right')}
 <i style="--size:${100*Math.max(0,value)/Math.max(1,ranked[0][1])}%;--ink:${['var(--primary-text)','var(--blue)','var(--warn)'][i%3]}"></i>
 ${cap?`<small class="${value>cap?'negative':''}">${money(Math.abs(cap-value))} ${value>cap?'over limit':'left'}</small>`:''}</summary>
 <div class="category-rows" data-rank="${i}"></div></details>`;
 }).join('')}<p class="sub">Net of refunds. Tap a category to see transactions.</p></div>`,'data-act="cat-budget"','Limits');
}
// Render transaction details on demand, keeping the initial dashboard small.
main.addEventListener('toggle',event=>{
 const el=event.target;
 if(!el.open||!el.matches('.breakdown details'))return;
 const rows=el.querySelector('.category-rows');
 if(rows.childElementCount)return;
 const s=sum(),name=Object.entries(s.cat).sort((a,b)=>b[1]-a[1])[rows.dataset.rank][0];
 rows.innerHTML=sorted(s.tx.filter(t=>['expense','refund'].includes(t.type)&&t.category===name)).map(txRow).join('');
},true);
function fold(label,content){
 return content?`<details class="fold"><summary>${esc(label)}${icon('right')}</summary>${content}</details>`:'';
}
function home(){
 const s=sum(),today=F.today(),current=month===currentMonth();
 const days=Math.max(1,(Date.parse(s.end)-Date.parse(today))/86400000);
 const daily=current?Math.floor(cachedSafe(month).available/days):0;
 const recent=sorted(s.tx).slice(0,3);
 const quick=[['expense','Expense'],['income','Income'],['transfer','Transfer'],['save','Save']];
 return `<div class="simple-home"><h1 class="visually-hidden">My finances</h1>${monthbar()}
 ${loadProblem?`<div class="notice warn">${esc(loadProblem)}</div>`:''}
 <div class="overview"><div class="hero">${landscape()}
 <small>${month<currentMonth()?'Closing balance · spending accounts':'Spending balance'}</small>
 <div class="big">${money(s.spend)}</div>
 ${current?`<button class="daily" data-nav="planner"><span>Safe to spend per day <small>Estimate · ${days} ${days===1?'day':'days'} left</small></span><strong>${money(daily)}</strong>${icon('right')}</button>`:''}
 </div>
 <div class="quick">${quick.map(([i,l])=>`<button data-act="new-${i}"><span class="bubble ${i}">${icon(i)}</span>${l}</button>`).join('')}</div>
 ${reservePrompt(s,days)}
 ${!state.transactions.length&&!state.accounts.some(a=>a.opening)?`<button class="simple-link setup-link" data-nav="accounts">${icon('wallet')} Set opening balances ${icon('right')}</button>`:''}
 </div><div class="journal">
 ${section('Recent activity',recent.length?`<div class="rows">${recent.map(txRow).join('')}</div>`:current?empty('Tap Expense or Income above to add your first entry.','wallet'):empty('No activity for this month. Choose another month to explore.','plan'),'data-nav="activity"','See all')}
 <div class="shortcuts">
 <button class="simple-link" data-nav="reports">${icon('chart')} Spending insights ${icon('right')}</button>
 ${fold('Repeat a transaction',quickTemplates())}
 </div>
 
  ${backupNudge()}
 <small id="service-status" role="status">${esc(serviceLabel())}</small></div></div>`;
}
function activity(){let tx=sorted(allActivity?state.transactions:sum().tx).filter(t=>(filterType==='all'||t.type===filterType)&&(filterAccount==='all'||t.account===filterAccount||t.to===filterAccount)&&(!query||[txTitle(t),t.note,t.category,getAccount(t.account)?.name,getAccount(t.to)?.name,F.decimal(t.amount),F.fmt(t.amount),dateLabel(t.date),t.date].join(' ').toLowerCase().includes(query.toLowerCase())));let prev='';return heading('Activity','Every transaction, in one place.')+(allActivity?'<button class="link jump-now" data-act="this-month">Back to current month</button>':monthbar())+`<div class="filter"><label class="find">${icon('search')}<input id="search" type="search" aria-label="Search transactions" placeholder="Search" value="${esc(query)}"></label><select id="account-filter" aria-label="Filter account"><option value="all">All accounts</option>${options(state.accounts,filterAccount)}</select></div><div class="chips">${['all',...types].map(t=>`<button aria-pressed="${filterType===t}" class="chip ${filterType===t?'selected':''}" data-filter="${t}">${cp(t)}</button>`).join('')}<button aria-pressed="${allActivity}" class="chip ${allActivity?'selected':''}" data-act="all-activity">All dates</button></div><div id="activity-results">${filterReset()}<div class="card rows">${tx.length?tx.slice(0,activityLimit).map(t=>{let group=t.date!==prev?`<div class="dategroup">${dateLabel(t.date)}</div>`:'';prev=t.date;return group+txRow(t)}).join(''):transactionEmpty()}</div>${tx.length>activityLimit?'<button class="btn secondary full" data-act="activity-more">Load more transactions</button>':''}</div><p class="sub" style="margin-top:12px">${Math.min(activityLimit,tx.length)} of ${tx.length} transaction${tx.length!==1?'s':''}</p>`;}
function savings(){let s=sum();let actual=F.summary(state,currentMonth());return heading('Savings','Build your future, one month at a time.')+monthbar()+`<div class="hero">${landscape()}<small>Savings balance</small><div class="big">${money(s.savings)}</div><div class="hero-grid"><div><small>Allocated to goals</small><strong>${money(s.goalTotal)}</strong></div><div><small>Unallocated</small><strong>${money(F.add(s.savings,-s.goalTotal))}</strong></div></div></div><div class="section"><div class="card"><div class="between"><h2>Monthly progress</h2><button class="link" data-act="plan">Edit target</button></div><div class="big ${cls(s.saved)}">${money(s.saved)}</div>${progress(s.saved,s.target)}${rowLine('Target',money(s.target))}${rowLine('Still to save',s.target?money(s.savingsRemaining):'Not set')}${fold('How savings are calculated',rowLine('Suggested savings',money(s.suggested))+'<p class="sub">Monthly progress counts the change from transactions in savings accounts. Opening balances and transfers between savings accounts are excluded.</p>')}<div class="inline" style="margin-top:12px"><button class="btn" data-act="new-save">${icon('plus')} Save money</button><button class="btn secondary" data-act="new-withdraw">Withdraw</button></div></div></div>${section('Savings goals',state.goals.map(g=>{let v=F.add(...Object.values(s.h[g.id]||{}));return `<div class="card goalcard"><button class="entry" data-goal="${esc(g.id)}"><span class="entry-icon">${icon('target')}</span><span class="entry-main"><strong>${esc(g.name)}</strong><small>${g.deadline?'Target '+dateLabel(g.deadline):'No target date'}</small></span>${icon('right')}</button><div class="big positive">${money(v)}</div>${progress(v,g.target)}${rowLine('Target '+pct(v,g.target),money(g.target))}${rowLine('Remaining',money(Math.max(0,F.add(g.target,-v))))}${goalProjection(g,v)}<div class="inline"><button class="btn mini" data-save-goal="${esc(g.id)}">Add savings</button><button class="btn mini secondary" data-withdraw-goal="${esc(g.id)}" ${F.add(...Object.values(actual.h[g.id]||{}))<=0?'disabled':''}>Withdraw</button></div></div>`}).join('')||`<div class="card">${empty('Create a goal for an emergency fund, travel or anything you want to save for.','target')}</div>`,'data-act="goal-new"','+ New goal')}${fold('Savings history',savingsTrend())}`;}
function accounts(){let s=sum();return heading('Accounts','Balances across your personal finances.',true)+monthbar()+`<div class="grid2">${metric('Assets',s.assets,'positive')}${metric('Debt',s.debt,'negative')}</div><div class="card"><small>Net worth</small><div class="big ${cls(s.net)}">${money(s.net)}</div></div>${section('Your accounts',`<div class="card rows">${state.accounts.map(a=>`<button class="entry" data-account="${esc(a.id)}"><span class="entry-icon">${icon(a.kind==='savings'?'save':a.kind==='spend'?'wallet':a.kind==='credit'?'card':'bank')}</span><span class="entry-main"><strong>${esc(a.name)}</strong><small>${kindLabels[a.kind]}</small></span><span class="entry-end ${s.b[a.id]<0?'negative':''}">${money(s.b[a.id])}</span>${icon('right')}</button>`).join('')}</div>`,'data-act="account-new"','+ Add account')}<div class="notice">Debt is shown as a negative account balance. A credit card purchase is an expense; paying the card is a transfer. Record loan principal as a transfer and interest as a separate expense.</div>`;}
function income(){let s=sum();return heading('Income sources','Manage regular and irregular income.',true)+monthbar()+`<div class="hero">${landscape()}<small>Received this period</small><div class="big">${money(s.income)}</div><div class="hero-grid"><div><small>Expected income</small><strong>${money(s.expected)}</strong></div><div><small>Suggested savings</small><strong>${money(s.suggested)}</strong></div></div></div>${section('Income sources',`<div class="card rows">${state.sources.map(a=>`<button class="entry" data-source="${esc(a.id)}"><span class="entry-icon">${icon('income')}</span><span class="entry-main"><strong>${esc(a.name)}</strong><small>Expected ${money(a.expected)} · Save ${(a.rate/100).toFixed(2).replace(/\.?0+$/,'')}%</small></span><span class="entry-end positive">${money(s.sources[a.id]||0)}</span>${icon('right')}</button>`).join('')||empty('Add your first income source.')}</div>`,'data-act="source-new"','+ New source')}<div class="notice">Expected amounts are planning estimates, not actual income. Savings rules suggest an allocation after income is recorded; they never move money automatically. Changing a rule updates suggested amounts in past reports as well.</div><button class="btn full" style="margin-top:16px" data-act="new-income">${icon('plus')} Record income</button>`;}
function planner(){let s=sum(),p=F.plan(state,month),expectedTarget=p.mode==='percent'?F.rate(s.expected,p.target):p.target;return heading('Monthly planner','',true)+monthbar()+safeCard()+`<div class="card"><div class="between"><h2>Monthly plan</h2><button class="link" data-act="plan">Edit</button></div>${rowLine('Expected income',money(s.expected))}${rowLine('Spending budget',money(p.budget))}${rowLine('Planned savings (on expected income)',money(expectedTarget))}${rowLine('Planned unallocated income',money(F.add(s.expected,-p.budget,-expectedTarget)))}<hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><h3>Actual income & spending</h3>${rowLine('Income received',money(s.income))}${rowLine('Net expenses',money(s.expenses))}${rowLine('Income minus expenses',money(s.surplus))}${rowLine('Savings target on received income',money(s.target))}${rowLine('Net savings',money(s.saved))}<p class="sub">A plan is not an account balance. Transfers and debt repayments affect account balances but not income minus expenses.</p></div>${fold('Period review',reviewCard())}${section('Category budgets',`<div class="card">${Object.entries(p.categories).filter(([,v])=>v>0).map(([c,v])=>`<div class="barrow"><span>${esc(c)}</span><strong>${money(s.cat[c]||0)} / ${money(v)}</strong>${progress(s.cat[c]||0,v,true)}</div>`).join('')||empty('Choose a category below to set a spending limit.','plan')}<button class="link" data-act="cat-budget">Manage category budgets</button></div>`)}${upcomingCard()}${section('Scheduled payments',`<div class="card rows">${dueRows()}</div>`,'data-nav="recurring"','Manage')}`;}
function dueRows(){return state.recurring.filter(r=>r.active).map(r=>{let d=F.dueDate(month,state.settings.cycle,r.day),done=state.transactions.some(t=>t.recurringKey===F.recurringKey(r.id,d));return `<div class="entry"><span class="entry-icon">${icon('repeat')}</span><span class="entry-main"><strong>${esc(r.name)}</strong><small>${dateLabel(d)} · ${done?'Recorded':d>F.today()?'Upcoming':'Not recorded'} · ${money(r.amount)}</small></span><button class="btn mini secondary" data-post="${esc(r.id)}" ${done||d>F.today()?'disabled':''}>${done?'Done':'Record'}</button></div>`}).join('')||empty('No bills or income scheduled. Add a monthly rule below.','repeat');}
function recurring(){return heading('Recurring items','Review and confirm scheduled transactions.',true)+monthbar()+section('This period',`<div class="card rows">${dueRows()}</div>`)+section('Monthly rules',`<div class="card rows">${state.recurring.map(r=>`<button class="entry" data-rule="${esc(r.id)}"><span class="entry-icon">${icon('repeat')}</span><span class="entry-main"><strong>${esc(r.name)}</strong><small>${r.day==='last'?'Last day of the month':'Day '+r.day} · ${cp(r.type)} · ${r.active?'Active':'Paused'}</small></span><span class="entry-end">${money(r.amount)}</span>${icon('right')}</button>`).join('')||empty('Choose New rule to schedule your first reminder.')}</div>`,'data-act="rule-new"','+ New rule')+`<p class="notice">Rules are reminders inside the app. Actual transactions are recorded only after you confirm them. Last day uses the actual calendar month-end, including leap years.</p>`;}
function reports(){let s=sum(),months=Array.from({length:6},(_,i)=>F.monthShift(month,i-5)),data=months.map(m=>F.summary(state,m)),max=Math.max(1,...data.flatMap(v=>[v.income,v.expenses]));const pace=F.pace(s,data[4],F.today());
 return heading('Reports','',true)+monthbar()+`
 <div class="grid2">${metric('Income',s.income)}${metric('Net expenses',s.expenses)}</div>
 <div class="dashboard-grid insights">${spendingInsights(s,pace)}</div>
 ${fold('Monthly summary',`<div class="grid2">${metric('Income − expenses',s.surplus,cls(s.surplus))}${metric('Net savings',s.saved,cls(s.saved))}</div><div class="card"><small>Net savings / income</small><div class="big">${s.income?pct(s.saved,s.income):'N/A'}</div><p class="sub">Savings account movement as a share of received income; can include prior funds or borrowing.</p></div>${section('Income breakdown',`<div class="card">${state.sources.filter(a=>s.sources[a.id]).map(a=>rowLine(a.name,money(s.sources[a.id]))).join('')||empty('Record an income payment to see the breakdown here.','income')}</div>`)}`)}
 ${fold('Trends and comparisons',`${section('Six-period trend',`<div class="card"><div class="chart" role="img" aria-label="Income and net expense comparison for six periods">${data.map((x,i)=>`<div><div class="barpair"><i style="height:${Math.max(0,x.income/max*100)}%"></i><i class="out" style="height:${Math.max(0,x.expenses/max*100)}%"></i></div><small>${esc(monthLabel(months[i]).slice(0,3))}</small></div>`).join('')}</div><div class="legend"><span>Income</span><span>Net expenses (negative shown as zero)</span></div>${data.map((x,i)=>rowLine(monthLabel(months[i]),`${money(x.income)} / ${money(x.expenses)}`)).join('')}</div>`)}${reviewCard()}${savingsTrend()}`)}
 <button class="btn full secondary" style="margin-top:16px" data-act="csv">${icon('download')} Export all transactions CSV</button>`;}
function categories(){return heading('Categories','Customize your expense categories.',true)+section('Expense categories',`<div class="card rows">${state.categories.map(c=>`<button class="entry" data-category="${esc(c)}"><span class="entry-icon">${icon('tag')}</span><span class="entry-main"><strong>${esc(c)}</strong></span>${icon('right')}</button>`).join('')}</div>`,'data-act="category-new"','+ Add category');}
function more(){return heading('More','Your complete financial toolkit.')+`<div class="moregrid menu-list">${[['accounts','wallet','Accounts','Cash, bank, credit & loans'],['income','income','Income sources','Pay and savings rules'],['planner','plan','Monthly planner','Budget and savings plan'],['recurring','repeat','Recurring items','Monthly bills and income'],['reports','chart','Reports','Trends and breakdowns'],['categories','tag','Categories','Customize spending'],['settings','settings','Settings','Theme, backup & privacy']].map(([p,i,t,d])=>`<button class="tile" data-nav="${p}">${icon(i)}<span><strong>${t}</strong><small>${d}</small></span>${icon('right')}</button>`).join('')}</div><p class="offline">Salli · Version 3.6 · Stored on this device</p>`;}
function settings(){return heading('Settings','',true)+`<div class="section"><div class="card"><div class="setting-row"><div><strong>Appearance</strong><small>Light, dark or system</small></div><select id="theme" aria-label="Appearance">${['system','light','dark'].map(v=>`<option ${state.settings.theme===v?'selected':''} value="${v}">${cp(v)}</option>`).join('')}</select></div><div class="setting-row"><div><strong>Financial month starts</strong><small>Calendar day 1–28</small></div><select id="cycle" aria-label="Financial month start day">${Array.from({length:28},(_,i)=>`<option value="${i+1}" ${state.settings.cycle===i+1?'selected':''}>${i+1}</option>`).join('')}</select></div></div></div><button class="simple-link" data-act="reserve">${icon('plan')} Keep for next month ${icon('right')}</button>${section('Backups',`<div class="card"><div class="help"><p>Records stay on this device without app-level encryption. Save a backup before clearing browser data or moving devices.</p></div><div class="form-actions"><button class="btn full" data-act="backup">${icon('download')} Save backup (.json)</button><button class="btn secondary full" data-act="encrypted-backup">${icon('shield')} Save encrypted backup</button><button class="btn secondary full" data-act="restore">Restore backup</button><button class="btn secondary full" data-act="csv">Export transactions CSV</button></div></div>`)}${fold('Storage & recovery',`<div class="card">${rowLine('Storage engine',Store.mode==='indexeddb'?'IndexedDB':'Local storage fallback')}<p class="sub">An earlier committed snapshot is kept locally when available. ${esc(backupReminder())}</p><button class="btn secondary full" data-act="recover-local">Recover previous snapshot</button></div>`)}${fold('Install on iPhone',`<div class="card help"><p>Open your hosted HTTPS link in Safari, tap Share, then Add to Home Screen. Enable Open as Web App if shown. Open the installed app once while online to cache the app for offline use.</p><p>Home Screen storage may be separate from Safari. Start entering real data in the installed app, and keep regular backups. ${window.matchMedia('(display-mode: standalone)').matches?'Standalone mode is active.':'This session is not in standalone mode.'}</p></div>`)}${fold('About calculations',`<div class="card help"><p>Every recorded amount is stored as integer LKR cents. Percent savings use exact integer rounding to the nearest cent (half away from zero); progress percentages are truncated to two decimals. Net expenses include refunds in the period recorded.</p><p>Saving money is a transfer, not an expense. A goal earmarks funds inside a savings account. Credit card and loan balances are signed; principal repayments are transfers and interest is an expense.</p></div>`)}<button class="simple-link reset-link" data-act="reset">Reset &amp; start over ${icon('right')}</button><p class="offline">Salli 3.6 · LKR · Asia/Colombo</p>`;}
function keypadMarkup(){return `<div class="keypad" role="group" aria-label="Amount keypad">${['1','2','3','4','5','6','7','8','9','.','0','⌫'].map(k=>`<button type="button" data-key="${k}" aria-label="${k==='⌫'?'Delete digit':k==='.'?'Decimal point':k}">${k}</button>`).join('')}</div>`;}
function wireKeypad(f){f.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{const el=f.elements.amount,k=b.dataset.key;let v=el.value;
 if(v.includes(',')&&!/^\d{1,3}(,\d{3})+(\.\d{0,2})?$/.test(v)){
  if(k==='⌫'){el.value=v.slice(0,-1);el.dispatchEvent(new Event('input',{bubbles:true}));}
  else feedback(el,'Check the comma positions, for example 1,250.50.');
  return;
 }
 v=v.replaceAll(',','');if(k==='⌫')v=v.slice(0,-1);else if(k==='.') {if(!v.includes('.'))v=(v||'0')+'.';}else if(v.length<14&&(!v.includes('.')||v.split('.')[1].length<2))v=v==='0'?k:v+k;const parts=v.split('.');
 el.value=/^\d+(?:\.\d{0,2})?$/.test(v)?parts[0].replace(/\B(?=(\d{3})+(?!\d))/g,',')+(parts.length>1?'.'+parts[1]:''):v;el.dispatchEvent(new Event('input',{bubbles:true}));});f.querySelectorAll('[data-recent]').forEach(b=>b.onclick=()=>{let el=f.elements[b.dataset.field];if(el){el.value=b.dataset.recent;el.dispatchEvent(new Event('change',{bubbles:true}));}f.querySelectorAll('[data-recent]').forEach(x=>x.classList.toggle('selected',x===b));});}
function recentChips(type){let field=type==='income'?'source':'category',items=[...new Set(sorted(state.transactions).filter(t=>t.type===type).map(t=>t[field]))].filter(v=>field==='source'?getSource(v):state.categories.includes(v)).slice(0,4);return items.length?`<div class="recent-chips"><small>Recent ${field==='source'?'sources':'categories'}</small><div class="chips">${items.map(v=>`<button type="button" class="chip" data-field="${field}" data-recent="${esc(v)}">${esc(field==='source'?getSource(v).name:v)}</button>`).join('')}</div></div>`:'';}
function quickTemplates(){let seen=new Set(),pinned=state.settings.pinnedTemplates||[],items=[...pinned.map(id=>state.transactions.find(t=>t.id===id)).filter(Boolean),...sorted(state.transactions)].filter(t=>['expense','income'].includes(t.type)).filter(t=>{let k=JSON.stringify([t.type,t.account,t.category,t.source,t.amount,t.note]);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,Math.max(3,pinned.length));return items.length?(`<div class="template-grid">${items.map(t=>`<button class="template" data-template="${esc(t.id)}"><small>${esc(txTitle(t))}</small><strong>${money(t.amount)}</strong><span>${pinned.includes(t.id)?'Pinned · ':''}Use again ${icon('right')}</span></button>`).join('')}</div>`):'';}
function safeCard(){let s=sum(),p=cachedSafe(month);return section('Spending plan',`<div class="card safe-card"><small>${month===currentMonth()?'Safe to spend · estimate':'Period spending plan · estimate'}</small><div class="big ${cls(p.available)}">${money(p.available)}</div>${rowLine('Spending account balance',money(s.spend))}${rowLine('Savings reserve',money(p.savingsReserve))}${p.reserve?rowLine('Keep for next month',money(p.reserve)):''}${month===currentMonth()?`<button class="link" data-act="reserve">${p.reserve?'Edit reserve':'Keep for next month'}</button>`:''}${rowLine('Unrecorded commitments',money(p.commitments))}${p.budgetCap!==null?rowLine('Budget after scheduled expenses',money(p.budgetCap)):''}${p.shortfall?rowLine('Reserve shortfall',money(p.shortfall)):''}<details class="optional"><summary>How this is calculated</summary><p class="sub">Spending balance less the larger of remaining savings target or scheduled savings transfers, less other scheduled spending-account outflows not yet recorded. Your next-month reserve also reduces available cash. An active expense budget, less unrecorded scheduled expenses, also caps this estimate. Expected income, savings balances and credit limits are excluded. The daily estimate divides the available amount by the days left including today, rounded down to cents. Check any unlisted commitments yourself.</p></details><button class="link" data-nav="recurring">Review ${p.pending.length} unrecorded commitments</button></div>`);}
function upcomingCard(){let now=F.today(),current=currentMonth(),days=state.recurring.filter(r=>r.active&&r.type==='income').flatMap(r=>[current,F.monthShift(current,1)].map(m=>({r,date:F.dueDate(m,state.settings.cycle,r.day)}))).filter(x=>x.date>=now&&!state.transactions.some(t=>t.recurringKey===F.recurringKey(x.r.id,x.date))).sort((a,b)=>a.date.localeCompare(b.date));let next=days[0];if(!next)return '';let n=Math.round((Date.parse(next.date)-Date.parse(now))/86400000);return section('Next scheduled income',`<div class="card"><small>${esc(next.r.name)} · ${dateLabel(next.date)}</small><div class="big">${money(next.r.amount)}</div><p class="sub">${n===0?'Expected today':`Expected in ${n} day${n===1?'':'s'}`} · Not available until recorded.</p></div>`);}
function reviewCard(){let s=sum(),prev=cachedSummary(F.monthShift(month,-1));return section('Period review',`<div class="card">${rowLine('Income change vs prior period',money(F.add(s.income,-prev.income)))}${rowLine('Expense change vs prior period',money(F.add(s.expenses,-prev.expenses)))}${rowLine('Savings change vs prior period',money(F.add(s.saved,-prev.saved)))}${rowLine('Savings target achieved',s.target?pct(s.saved,s.target):'No target')}${rowLine('Income less expenses',money(s.surplus))}<p class="sub">${month===currentMonth()?'Current incomplete period compared with the full previous period.':'Full-period comparison.'} Transfers are not expenses.</p></div>`);}
function savingsTrend(){let months=Array.from({length:6},(_,i)=>F.monthShift(month,i-5)),vals=months.map(m=>cachedSummary(m)),max=Math.max(1,...vals.map(s=>Math.abs(s.saved)));return section('Savings history',`<div class="card">${vals.map((s,i)=>`<div class="barrow"><span>${esc(monthLabel(months[i]))}</span><strong class="${cls(s.saved)}">${money(s.saved)}</strong>${progress(Math.abs(s.saved),max)}</div>`).join('')}<p class="sub">Net movements into savings accounts; withdrawals reduce the total.</p></div>`);}
function goalProjection(g,v){let pr=F.goalProjection(state,g.id,month);return `<p class="projection">${pr.remaining===0?'Goal reached':pr.months===null?'Forecast available after positive savings in completed periods':`Estimated ${pr.months} more month${pr.months===1?'':'s'} at ${(pr.average?money(pr.average):'less than Rs. 0.01')} / month`}</p>`;}
async function recoverLocal(){let old=await Store.previous();if(!old)throw Error('No previous snapshot available. Restore an exported backup instead.');if(!confirm('Replace the current ledger with the previous committed snapshot? Export a backup first.'))return;await commit(old,'Previous snapshot restored',true);month=currentMonth();render();}
const pages={home,activity,savings,more,accounts,income,planner,recurring,reports,categories,settings};
// Only a newly created ledger or an explicit reset gets this marker.
function needsSetup(s){
 if(s.settings.setupPending!==true)return false;
 const copy={...s,settings:{...s.settings}};
 delete copy.settings.setupPending;
 return JSON.stringify(copy)===JSON.stringify(F.fresh());
}
const emptySetup=()=>({bank:'',cash:'',save:'',cycle:'1',budget:''});
let draft=emptySetup(),step=1;
function setupLedger(values){
 const next=F.fresh();
 const amount=k=>F.parse(values[k].trim()||'0',true);
 for(const account of next.accounts){
  account.opening=amount(account.id);
  if(account.opening)account.date=F.today();
 }
 next.settings.cycle=Number(values.cycle);
 next.settings.defaultBudget=amount('budget');
 F.validate(next,F.today());
 F.summary(next,F.periodKey(F.today(),next.settings.cycle));
 return next;
}
function setupPreview(){
 try{
  const next=setupLedger(draft),today=F.today(),key=F.periodKey(today,next.settings.cycle);
  const s=F.summary(next,key),days=(Date.parse(s.end)-Date.parse(today))/86400000;
  const daily=Math.floor(F.safeSpend(next,key).available/days);
  return `<div class="setup-total"><small>Estimated per day · ${days} ${days===1?'day':'days'} left</small>
   <strong>${money(daily)}</strong></div>
   ${rowLine('Spending balance',money(s.spend))}${s.savings?rowLine('Savings',money(s.savings)):''}
   ${rowLine('Next cycle',dateLabel(s.end))}`;
 }catch{return '<p class="sub">Enter a valid amount to see the estimate.</p>';}
}
function setupMoney(key,label,art){
 return `<label class="setup-money">${icon(art)}<span>${label}</span>
 <input name="${key}" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00" value="${esc(draft[key])}"></label>`;
}
function setupDates(){
 const today=F.today(),day=Number(draft.cycle),key=F.periodKey(today,day);
 const [from,to]=F.bounds(key,day);
 return `<small>This cycle</small><strong>${dateLabel(from)} – ${dateLabel(new Date(Date.parse(to)-86400000).toISOString().slice(0,10))}</strong>`;
}
function setupMarkup(){
 const title=['What do you have today?','When does your month start?','Set a spending limit'][step-1];
 const copy=['Enter your balances in rupees. Leave any blank to start at zero.','Use the first of the month or choose your payday.','Optional. Enter a monthly limit in rupees, or leave it blank for no limit.'][step-1];
 const body=step===1?`<div class="setup-box">${setupMoney('bank','Bank','bank')}${setupMoney('cash','Cash','wallet')}${setupMoney('save','Savings','save')}</div>
 <p class="setup-hint">Savings stay separate from spending money.</p>`:
 step===2?`<div class="setup-box">${field('Start day each month',select('cycle',Array.from({length:28},(_,i)=>`<option value="${i+1}" ${i+1===Number(draft.cycle)?'selected':''}>Day ${i+1}${i===0?' · Calendar month':''}</option>`).join('')))}
 <div id="setup-dates">${setupDates()}</div></div><p class="setup-hint">Days 1–28 work in every month. You can change this in Settings.</p>`:
 `<div class="setup-box">${setupMoney('budget','Limit','plan')}</div>
 <div id="setup-preview" aria-live="polite">${setupPreview()}</div>
 <p class="setup-hint">The estimate uses your available money and any limit you set. Only expenses you record count toward the limit.</p>`;
 return `<form id="setup-form" autocomplete="off">
 <div class="setup-track" aria-hidden="true">${[1,2,3].map(n=>`<i class="${n<=step?'filled':''}"></i>`).join('')}</div>
 <div class="setup-kicker">Step ${step} of 3 · ${['Balances','Monthly cycle','Spending'][step-1]}</div>
 <h1 tabindex="-1">${title}</h1><p class="sub">${copy}</p>${body}
 <div id="setup-error" role="alert"></div>
 <div class="setup-actions">${step>1?'<button type="button" class="btn secondary" id="setup-back">Back</button>':''}
 <button class="btn" type="submit">${step===3?'Open Salli':'Continue'} ${icon('right')}</button></div>
 ${step===1?'<div class="setup-links"><button type="button" class="link" id="setup-skip">Skip & start at zero</button><button type="button" class="link" data-act="restore">Restore backup</button></div><p class="setup-hint">Your records stay on this device.</p>':''}
 </form>`;
}
async function finishSetup(values){
 if(busy||!ready||!storageOK||!needsSetup(state))throw Error('Reopen Salli before continuing.');
 const next=setupLedger(values);
 busy=true;
 try{
  await Store.save(next);
  state=next;month=currentMonth();page='home';undoState=null;
  draft=emptySetup();step=1;render();window.scrollTo(0,0);main.focus({preventScroll:true});
 }finally{busy=false;}
}
function drawSetup(){
 main.dataset.markup='';main.dataset.page='setup';main.innerHTML=setupMarkup();
 const f=$('#setup-form');wireFields(f);
 function capture(){for(const [key,value] of new FormData(f))draft[key]=value;}
 function move(n){capture();step=n;drawSetup();window.scrollTo(0,0);main.querySelector('h1').focus({preventScroll:true});}
 const back=$('#setup-back'),skip=$('#setup-skip');
 if(back)back.onclick=()=>move(step-1);
 if(f.elements.cycle)f.elements.cycle.onchange=()=>{capture();$('#setup-dates').innerHTML=setupDates();};
 if(f.elements.budget)f.elements.budget.oninput=()=>{capture();$('#setup-preview').innerHTML=setupPreview();};
 async function proceed(zero){
  const error=$('#setup-error');error.textContent='';
  capture();
  if(!zero){
   if(!checkForm(f))return;
   if(step<3){move(step+1);return;}
  }
  const controls=Array.from(f.elements);
  controls.forEach(el=>el.disabled=true);
  try{await finishSetup(zero?emptySetup():draft);}
  catch(e){error.textContent=readableError(e);controls.forEach(el=>el.disabled=false);}
 }
 if(skip)skip.onclick=()=>{
  capture();
  if(['bank','cash','save','budget'].some(k=>draft[k].trim())&&!confirm('Discard these entries and start at zero?'))return;
  proceed(true);
 };
 f.onsubmit=e=>{e.preventDefault();proceed(false);};
 f.oninput=()=>{capture();$('#setup-error').textContent='';};
}

function render(){
 const starting=ready&&storageOK&&needsSetup(state);
 document.body.classList.toggle('setting-up',starting);
 if(starting){
  if(main.dataset.page!=='setup')drawSetup();
  return;
 }
 if(main.dataset.page==='setup'){draft=emptySetup();step=1;main.dataset.markup='';}
 main.dataset.page=page;document.documentElement.dataset.theme=state.settings.theme;document.body.classList.toggle('privacy',privateMode);$('#privacy').setAttribute('aria-pressed',String(privateMode));$('#privacy').innerHTML=icon(privateMode?'eyeoff':'eye');$('#privacy').setAttribute('aria-label',privateMode?'Show balances':'Hide balances');$('#settings').innerHTML=icon('settings');try{const markup=(loadProblem&&page!=='home'?`<div class="notice warn">${esc(loadProblem)}</div>`:'')+(pages[page]||home)();if(main.dataset.markup!==markup){main.innerHTML=markup;main.dataset.markup=markup;}}catch(e){main.innerHTML=`<div class="notice warn">${esc(e.message)}. Export a backup from Settings.</div>`;}$('#tabs').innerHTML=[['home','home','Home'],['activity','activity','Activity'],['add','plus','Add'],['savings','save','Savings'],['more','more','More']].map(([p,i,t])=>`<button class="tab ${page===p||p==='more'&&!['home','activity','savings'].includes(page)?'active':''} ${p==='add'?'add':''}" ${p==='add'?'data-act="new-expense"':`data-nav="${p}"`} ${page===p?'aria-current="page"':''}>${p==='add'?`<span class="add-circle">${icon(i)}</span>`:icon(i)}<span class="tab-name">${t}</span></button>`).join('');}
function options(arr,selected='',label=x=>x.name){return arr.map(a=>`<option value="${esc(a.id)}" ${a.id===selected?'selected':''}>${esc(label(a))}</option>`).join('');}
function optValues(arr,selected){return arr.map(v=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(v)}</option>`).join('');}
function field(title,html,hint=''){return `<label class="field"><span>${esc(title)}</span>${html}${hint?`<small>${esc(hint)}</small>`:''}</label>`;}
function input(n,v='',attrs=''){return `<input name="${n}" value="${esc(v)}" ${attrs}>`;}
function amountInput(n,v='',attrs=''){return input(n,v,`type="text" inputmode="decimal" spellcheck="false" placeholder="0.00" ${attrs}`);}
function select(n,opts){return `<select name="${n}">${opts}</select>`;}
// Shared field feedback. Keep typed amounts intact until they parse exactly.
let submitting=false;
function readableError(error){
 if(error?.name==='QuotaExceededError')return 'Device storage is full. Free up space and try again.';
 if(error?.name==='SecurityError')return 'Storage is blocked. Allow site data and reopen Salli.';
 if(error?.name==='AbortError')return 'The operation was interrupted. Please try again.';
 if(error?.name==='NotReadableError')return 'Could not read that file. Choose a local copy and retry.';
 if(error?.name==='SyntaxError')return 'The saved data could not be read. Restore a verified backup.';
 if(error?.name==='TypeError'||error?.name==='RangeError')return 'Unable to complete this action. Check your entries and try again.';
 return error?.message||'Unable to complete this action. Please try again.';
}
function numericText(value,signed=false,editing=false){
 try{
  const n=F.parse(value,true,signed);
  if(editing)return value.trim().replaceAll(',','');
  const [whole,fraction]=F.decimal(n).split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+fraction;
 }catch{return value;}
}
function amountProblem(name,value,mode,optional=false){
 const text=value.trim(),percent=name==='rate'||(name==='target'&&mode==='percent');
 if(!text)return optional?'':percent?'Enter a percentage.':'Enter an amount.';
 if(name!=='opening'&&text.startsWith('-'))return 'Enter a positive value or remove the minus sign.';
 let n;
 try{n=F.parse(text,true,name==='opening');}
 catch(e){return /too large/.test(e.message)?'This exceeds the supported amount.':percent?'Use a number like 12.50, without the % sign.':'Use up to two decimal places, for example 1,250.50.';}
 if(percent&&n>10000)return 'Enter a percentage from 0 to 100.';
 if(!n&&(name==='amount'||(name==='target'&&!mode)))return 'Enter an amount greater than zero.';
 return '';
}
const nameKey=s=>String(s).trim().normalize('NFKC').replace(/\s+/gu,' ').toLowerCase();
function nameProblem(value,list=[],original=''){
 const trimmed=value.trim();
 if(!trimmed)return 'Enter a name.';
 if(trimmed.length>120)return 'Use 120 characters or fewer.';
 if(nameKey(trimmed)!==nameKey(original)&&list.some(n=>nameKey(n)===nameKey(trimmed)))return 'This name is already in use. Choose a different name.';
 return '';
}
function checkField(el,f){
 const k=el.name,v=el.value,get=n=>f.elements.namedItem(n)?.value;
 if(k==='name'){
  const group=Object.hasOwn(f.dataset,'group')?f.dataset.group:'';
  const names=group==='categories'?state.categories:(state[group]||[]).map(x=>x.name);
  return nameProblem(v,names,el.defaultValue);
 }
 if(el.inputMode==='decimal'){
  const error=amountProblem(k,v,get('mode'),f.id==='setup-form');
  if(error)return error;
  if(k==='opening'){
   const n=F.parse(v,true,true);
   if(['loan','credit'].includes(get('kind'))&&n>0)return 'Enter outstanding debt with a minus sign, for example -25,000.';
   if(get('kind')==='savings'&&n<0)return 'Savings must start at zero or above.';
  }
 }
 if(k==='day'&&v!=='last'&&(!/^\d{1,2}$/.test(v)||+v<1||+v>28))return 'Select day 1–28 or the last day.';
 if(el.type==='date'){
  if(el.validity?.badInput)return 'Enter a complete date.';
  if(!v&&(el.required||(k==='date'&&get('opening')&&Number(get('opening').replaceAll(',',''))!==0)))return 'Choose a date.';
  if(v&&!F.dateOK(v))return 'Choose a valid calendar date.';
  if(v&&el.max&&v>el.max)return 'Use today or an earlier date.';
  if(v&&k==='date'&&get('account')){
   const late=[getAccount(get('account')),getAccount(get('to'))].find(a=>a?.date&&a.date>v);
   if(late)return 'Choose a date on or after '+dateLabel(late.date)+' for '+late.name+'.';
  }
 }
 if(k==='file'){
  const file=el.files?.[0];
  if(!file?.size)return 'Choose a non-empty Salli JSON backup.';
  if(file.size>25*1024*1024)return 'Choose a backup of 25 MB or less.';
 }
 if(el.type==='password'&&el.required){
  if(v.length<12||!v.trim())return 'Use at least 12 characters.';
  if(k==='confirm'&&v!==get('password'))return 'Passphrases must match.';
 }
 if(el.type==='checkbox'&&el.required&&!el.checked)return 'Confirm before continuing.';
 if(k==='confirm'&&el.type==='text'&&v!=='RESET')return 'Type RESET exactly.';
 if(k==='category'&&!v)return 'Tap a suggestion or choose a category from the list.';
 if(el.tagName==='SELECT'&&!v&&k!=='goal')return ({source:'Add an income source first.',to:'Add another eligible account first.',account:'Add an eligible account first.'})[k]||'Choose an option.';
 if(k==='to'&&v===get('account'))return 'Choose a different destination account.';
 if(k==='note'&&v.length>500)return 'Keep the note within 500 characters.';
 if(el.required&&el.type!=='checkbox'&&!v.trim())return 'Complete this field.';
 if(el.validity&&!el.validity.valid)return el.validationMessage||'Check this entry.';
 return '';
}
function feedback(el,message){
 const id='issue-'+el.form.id+'-'+el.name;
 let line=document.getElementById(id);
 if(!message){
  line?.remove();el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby');return;
 }
 if(!line){
  line=document.createElement('span');line.id=id;line.className='field-issue';
  const label=el.closest('label');
  if(label?.classList.contains('all-categories'))label.closest('.fast-pick').append(line);
  else if(label?.classList.contains('setup-money')||el.type==='checkbox') (label||el).after(line);
  else (label||el.parentElement).append(line);
 }
 line.textContent=message;el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',id);
}
function reveal(el){
 if(el.name==='date'&&el.closest('.custom-day'))el.closest('.custom-day').hidden=false;
 const details=el.closest('details');if(details)details.open=true;
 el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
}
function checkForm(f){
 let first;
 for(const el of f.querySelectorAll('input,select,textarea')){
  const message=checkField(el,f);feedback(el,message);
  if(message&&!first)first=el;
 }
 if(first)reveal(first);
 return !first;
}
// Keep invalid edits out of previews and drafts, including mobile autofill and paste.
function decimalDraft(raw,signed=false,grouped=false){
 let v=raw;
 if(grouped && /^-?\d{1,3}(,\d{3})+(\.\d{0,2})?$/.test(v))v=v.replaceAll(',','');
 if(v.includes(','))return null;
 if(signed&&v.startsWith('-')){
  const magnitude=decimalDraft(v.slice(1));
  return magnitude===null?null:'-'+magnitude;
 }
 if(!/^\d*(\.\d{0,2})?$/.test(v))return null;
 return v.startsWith('.')?'0'+v:v;
}
function guardNumbers(f,decimal){
 const history=new WeakMap();
 function remember(el){
  history.set(el,{value:el.value,start:el.selectionStart,end:el.selectionEnd});
 }
 for(const el of f.querySelectorAll('input'))if(decimal(el))remember(el);
 f.addEventListener('beforeinput',e=>{if(decimal(e.target))remember(e.target)},true);
 f.addEventListener('input',e=>{
  const el=e.target;
  if(!decimal(el))return;
  const old=history.get(el),signed=el.name==='opening';
  const internal=!e.inputType&&el.name==='amount'&&f.querySelector('.keypad');
  const paste=e.inputType==='insertFromPaste'||e.inputType==='insertFromDrop';
  const raw=el.value;
  // Some localized phone keyboards send a comma for the decimal key.
  const typed=e.inputType==='insertText'&&e.data===','?raw.replace(',','.'):raw;
  const next=decimalDraft(typed,signed,internal||paste);
  if(next===null||next.length>20){
   el.value=old?.value??'';
   if(old)el.setSelectionRange(old.start,old.end);
   e.stopImmediatePropagation();
   feedback(el,next===null?'Use digits and one decimal point with up to two decimal places.':'Amount is too long.');
   return;
  }
  if(!internal&&next!==raw){
   const pos=el.selectionStart+next.length-raw.length;
   el.value=next;el.setSelectionRange(pos,pos);
  }
  remember(el);
 },true);
 const sign=f.querySelector('[data-sign]');
 if(sign)sign.onclick=()=>{
  const el=f.elements.opening;
  const raw=el.value.replaceAll(',','').replace(/^0[.]00$/,'');
  el.focus();
  el.value=raw.startsWith('-')?raw.slice(1):'-'+raw;
  el.dispatchEvent(new Event('input',{bubbles:true}));
 };
}
function wireFields(f){
 f.noValidate=true;
 const decimal=el=>el?.inputMode==='decimal';
 guardNumbers(f,decimal);
 function format(el,editing=false){
  if(decimal(el)&&el.value&&(editing||!(el.name==='amount'&&f.querySelector('.keypad'))))el.value=editing&&decimalDraft(el.value,el.name==='opening',true)!==null?el.value.replaceAll(',',''):numericText(el.value,el.name==='opening',editing);
 }
 for(const el of f.querySelectorAll('input'))format(el);
 f.addEventListener('focusin',e=>format(e.target,true));
 f.addEventListener('focusout',e=>{
  const el=e.target;
  if(!el.matches('input,textarea')||!el.value||['password','file','checkbox'].includes(el.type))return;
  format(el);feedback(el,checkField(el,f));
 });
 f.addEventListener('input',e=>{
  const el=e.target;
  if(el.hasAttribute('aria-invalid'))feedback(el,'');
  const general=f.querySelector('#form-error,#setup-error');if(general)general.textContent='';
 });
}
function reportFormError(f,error){
 const message=readableError(error);
 const target=/backup passphrase|decrypt this backup/i.test(message)?'password':/opening date|earlier than|valid date/i.test(message)?'date':
 /exceeds the amount|below goal|within the available balance/i.test(message)?(f.elements.reserve?'reserve':'amount'):
 /account type/i.test(message)?'kind':/passphrases/i.test(message)?'confirm':'';
 const el=target&&f.elements.namedItem(target);
 if(el){feedback(el,message);reveal(el);return;}
 const out=f.querySelector('#form-error');out.textContent=message;out.scrollIntoView({block:'center'});
}
function form(title,body,onSave,{label='Save',remove=null,group='',deletePrompt=''}={}){
 sheet.innerHTML=`<div class="sheethead"><h2 id="sheet-title">${esc(title)}</h2><button class="icon-btn" type="button" data-act="close" aria-label="Close">${icon('close')}</button></div><form id="editor">${body}<div class="error" id="form-error" role="alert"></div><div class="form-actions"><button class="btn full" type="submit">${esc(label)}</button>${remove?'<button class="btn danger full" type="button" id="delete-item">Delete</button>':''}</div></form>`;
 if(!dialog.open){originalFields=null;dialog.showModal();}
 dialog.scrollTop=0;
 const f=$('#editor');f.dataset.group=group;wireFields(f);
 if(originalFields===null)originalFields=fieldSnapshot(f);
 async function run(deleting){
  if(submitting||busy)return;
  $('#form-error').textContent='';
  if(!deleting&&!checkForm(f))return;
  if(deleting&&!confirm(deletePrompt||'Delete this item?'))return;
  const data=new FormData(f),button=f.querySelector('[type=submit]');
  const controls=[...sheet.querySelectorAll('button,input,textarea,select')].filter(el=>!el.disabled);
  submitting=true;f.setAttribute('aria-busy','true');controls.forEach(el=>el.disabled=true);
  button.textContent=deleting?'Deleting…':'Working…';
  try{
   if(deleting)await remove();else if(await onSave(data,f)===false)return;
   dialog.close();
  }catch(error){
   controls.forEach(el=>el.disabled=false);reportFormError(f,error);
  }finally{
   controls.forEach(el=>el.disabled=false);button.textContent=label;f.removeAttribute('aria-busy');submitting=false;
  }
 }
 f.addEventListener('submit',e=>{e.preventDefault();run(false);});
 if(remove)$('#delete-item').onclick=()=>run(true);
 return f;
}
function defaultDate(){let [start,end]=F.bounds(month,state.settings.cycle);if(F.today()>=end){let d=new Date(end+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10);}return F.today();}
// Ledger order follows successful additions even if an entry was backdated.
function expenseDefaults(ledger,date){
 const categories=new Set(ledger.categories),counts=new Map();
 const accounts=ledger.accounts.filter(a=>a.kind!=='loan'&&(!a.date||a.date<=date));
 const eligible=new Set(accounts.map(a=>a.id));
 let account='',seen=0;
 for(let i=ledger.transactions.length-1;i>=0;i--){
  const tx=ledger.transactions[i];
  if(tx.type!=='expense')continue;
  if(!account&&eligible.has(tx.account))account=tx.account;
  if(seen<60&&categories.has(tx.category))counts.set(tx.category,(counts.get(tx.category)||0)+1);
  seen++;
  if(seen>=60&&account)break;
 }
 // A stable sort leaves equal counts in newest-first order.
 const frequent=[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a));
 const fallback=['Food & groceries','Transport','Fuel','Shopping',...ledger.categories];
 const choices=[...new Set([...frequent,...fallback])].filter(c=>categories.has(c)).slice(0,4);
 const spending=accounts.filter(a=>a.kind==='spend');
 account=account||spending.find(a=>a.opening>0)?.id||spending[0]?.id||accounts[0]?.id||'';
 return {account,choices};
}
function quickExpenseBody(t,accounts,choices){
 const label=t.date===F.today()?'Today':dateLabel(t.date);
 return `<label class="fast-account">${icon('wallet')}<span>Pay from</span>
 ${select('account',options(accounts,t.account))}</label>
 <label class="field fast-amount"><span class="visually-hidden">Amount in Sri Lankan rupees</span>
 <div class="amountbox"><span>Rs.</span>${amountInput('amount',t.raw??'','class="amount" required autocomplete="off" enterkeyhint="done"')}</div></label>
 ${keypadMarkup()}
 <div class="fast-pick">
 <div class="fast-heading"><strong>Category</strong>
 <label class="all-categories"><span class="visually-hidden">Choose an expense category</span>
 <select name="category" required><option value="" disabled ${!t.category?'selected':''}>All categories</option>${optValues(state.categories,t.category)}</select></label></div>
 <div class="expense-picks" role="group" aria-label="Suggested categories">${choices.map(c=>`<button type="button" data-pick="${esc(c)}" aria-pressed="${t.category===c}">${icon(categoryArt.get(c)||'tag')}<span>${esc(c)}</span></button>`).join('')}</div>
 </div>
 <details class="optional fast-options" ${t.note||t.date!==F.today()?'open':''}><summary>Date, note &amp; type <small id="fast-date">${esc(label)}</small></summary>
 ${dateChooser(t.date)}
 ${field('Note (optional)',`<textarea name="note" maxlength="500" placeholder="What was this for?">${esc(t.note)}</textarea>`)}
 <div class="chips" role="group" aria-label="Switch transaction type">${['income','transfer','refund'].map(k=>`<button type="button" class="chip" data-kind="${k}">${cp(k)}</button>`).join('')}</div>
 </details>`;
}
function bindExpensePicks(f){
 const category=f.elements.category,buttons=f.querySelectorAll('[data-pick]');
 function sync(){
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.pick===category.value));
 }
 for(const b of buttons)b.onclick=()=>{
  category.value=b.dataset.pick;
  category.dispatchEvent(new Event('input',{bubbles:true}));
  category.dispatchEvent(new Event('change',{bubbles:true}));
 };
 category.addEventListener('change',sync);sync();
 if(window.matchMedia('(pointer:fine)').matches)f.elements.amount.focus({preventScroll:true});
}

function txForm(type='expense',existing=null,mode='',goal='',rule=null,template=null){let t=existing?{...existing}:rule?{...rule,date:F.dueDate(month,state.settings.cycle,rule.day),recurringKey:F.recurringKey(rule.id,F.dueDate(month,state.settings.cycle,rule.day)),id:F.uid()}: {type,amount:0,date:defaultDate(),note:'',account:'',to:'',category:state.categories[0],source:state.sources[0]?.id,goal};const freshEntry=!existing&&!rule&&!mode&&!template;
 const defaults=freshEntry?expenseDefaults(state,t.date):null;
 if(freshEntry&&type==='expense'){t.account=defaults.account;t.category='';}
 else if(!existing&&!rule&&!mode){let recent=sorted(state.transactions).find(x=>x.type===type);if(!recent&&!getAccount('cash')?.opening&&getAccount('bank')?.opening)t.account='bank';if(recent){t.account=recent.account;t.category=recent.category||t.category;t.source=recent.source||t.source;}}if(existing&&t.goal){mode=getAccount(t.to)?.kind==='savings'?'save':'withdraw';}if(template&&!existing&&!rule){Object.assign(t,{type:template.type,amount:template.amount,account:template.account,category:template.category,source:template.source,note:template.note,to:template.to,goal:template.goal});}let originalId=existing?.id,expenseChoice='',expenseAccount=defaults?.account;
 function draw(){
 const fast=freshEntry&&t.type==='expense';
 const title=fast?'Add expense':originalId?'Edit transaction':rule?'Confirm scheduled transaction':mode==='save'?'Save money':mode==='withdraw'?'Withdraw savings':'New transaction';const aList=state.accounts.filter(a=>mode==='save'?a.kind==='spend':mode==='withdraw'?a.kind==='savings':t.type==='income'?F.asset(a):['expense','refund'].includes(t.type)?a.kind!=='loan':true);if(!aList.some(a=>a.id===t.account))t.account=aList[0]?.id||'';const toList=state.accounts.filter(a=>a.id!==t.account&&(mode==='save'?a.kind==='savings':mode==='withdraw'?a.kind==='spend':true));if(!toList.some(a=>a.id===t.to))t.to=toList[0]?.id||'';const showGoal=t.type==='transfer'&&((getAccount(t.account)?.kind==='spend'&&getAccount(t.to)?.kind==='savings')||(getAccount(t.account)?.kind==='savings'&&getAccount(t.to)?.kind==='spend'));if(!showGoal)t.goal='';let body=fast?quickExpenseBody(t,aList,defaults.choices):(!mode&&!rule?`<div class="seg" role="group" aria-label="Transaction type">${types.map(x=>`<button type="button" aria-pressed="${x===t.type}" data-kind="${x}" class="${x===t.type?'active':''}">${cp(x)}</button>`).join('')}</div>`:'')+`<label class="field"><span>Amount (LKR)</span><div class="amountbox"><span>Rs.</span>${amountInput('amount',t.raw??(t.amount?F.decimal(t.amount):''),'class="amount" required autocomplete="off"')}</div></label>`+(!originalId&&!rule&&!mode?keypadMarkup(): '')+(['expense','refund','income'].includes(t.type)?recentChips(t.type):'')+'<div class="field-pair">'+field(t.type==='transfer'?'From account':'Account',select('account',options(aList,t.account)))+(t.type==='transfer'?field('To account',select('to',options(toList,t.to))):'')+(t.type==='income'?field('Income source',select('source',options(state.sources,t.source))):'')+(['expense','refund'].includes(t.type)?field('Category',select('category',optValues(state.categories,t.category))):'')+'</div>'+(showGoal?field('Savings goal (optional)',select('goal','<option value="">Unallocated savings</option>'+options(state.goals,t.goal)),'Allocates or releases funds within the selected savings account.'): '')+dateChooser(t.date)+`<details class="optional" ${originalId||t.note?'open':''}><summary>Note <small>Optional</small></summary>`+field('Note (optional)',`<textarea name="note" maxlength="500" placeholder="What was this for?">${esc(t.note)}</textarea>`)+`</details>`+(t.type==='income'?'<div class="notice" id="suggestion"></div>':'')+(t.type==='transfer'?'<p class="help">Transfers do not count as income or expenses. Record interest or bank fees as a separate expense.</p>':'');const f=form(title,body,async d=>{const amount=F.parse(d.get('amount'));let tx={id:originalId||t.id||F.uid(),type:t.type,amount,date:String(d.get('date')),account:String(d.get('account')||''),to:t.type==='transfer'?String(d.get('to')||''):'',category:['expense','refund'].includes(t.type)?String(d.get('category')||''):'',source:t.type==='income'?String(d.get('source')||''):'',goal:showGoal?String(d.get('goal')||''):'',note:String(d.get('note')||'').trim(),recurringKey:t.recurringKey||''};if(!reviewTransaction(tx,existing))return false;let next=structuredClone(state);if(originalId)next.transactions=next.transactions.map(x=>x.id===originalId?tx:x);else next.transactions.push(tx);let newMonth=F.periodKey(tx.date,state.settings.cycle);let suggestion=t.type==='income'?F.rate(amount,getSource(tx.source)?.rate||0):0;await commit(next,suggestion&&!privateMode?'Income saved · suggested savings '+F.fmt(suggestion):originalId?'Transaction updated':'Transaction recorded');month=newMonth;render();},{label:originalId?'Save changes':rule?'Confirm transaction':mode==='save'?'Save money':mode==='withdraw'?'Withdraw':'Save '+t.type,remove:originalId?()=>removeTransaction(originalId):null,deletePrompt:existing?deleteQuestion(existing):''});wireKeypad(f);bindDates(f);
 if(fast){f.classList.add('fast-expense');bindExpensePicks(f);}
 if(f.querySelector('.keypad')){f.classList.add('quick-editor');}if(originalId&&['income','expense'].includes(existing.type)){const pin=document.createElement('button');pin.type='button';pin.className='btn secondary full';pin.textContent=(state.settings.pinnedTemplates||[]).includes(originalId)?'Unpin original transaction':'Pin original as template';pin.onclick=async()=>{if(editorChanged()&&!confirm('Pin or unpin the original entry and discard your edits?'))return;pin.disabled=true;try{await edit(s=>{let ids=(s.settings.pinnedTemplates||[]).filter(id=>s.transactions.some(t=>t.id===id));if(ids.includes(originalId))s.settings.pinnedTemplates=ids.filter(id=>id!==originalId);else {if(ids.length>=8)throw Error('Unpin a template first (maximum 8).');s.settings.pinnedTemplates=[originalId,...ids];}},'Quick templates updated');dialog.close();}catch(e){$('#form-error').textContent=e.message;}finally{pin.disabled=false;}};f.querySelector('.form-actions').prepend(pin);}function capture(){let d=new FormData(f);t.raw=String(d.get('amount')||'');t.account=String(d.get('account')||'');t.to=String(d.get('to')||'');t.source=String(d.get('source')||t.source||'');t.category=String(d.get('category')||t.category||'');t.goal=String(d.get('goal')||'');t.date=String(d.get('date')||'');t.note=String(d.get('note')||'');}function suggest(){let el=$('#suggestion');if(!el)return;let d=new FormData(f),src=getSource(d.get('source'));try{let n=F.parse(d.get('amount'),true);el.innerHTML='Suggested savings from this income: '+money(F.rate(n,src?.rate||0))+' ('+(src?.rate||0)/100+'%). Record a savings transfer separately.';}catch{el.textContent='Enter an amount to see your savings suggestion.';}}f.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
  capture();
  if(fast){expenseChoice=f.elements.category.value;expenseAccount=t.account;}
  t.type=b.dataset.kind;
  if(freshEntry&&t.type==='expense'){t.category=expenseChoice;t.account=expenseAccount;}
  draw();
 });
 if(!fast)f.elements.account.onchange=()=>{capture();draw();};if(f.elements.to)f.elements.to.onchange=()=>{capture();draw();};if(t.type==='income'){f.elements.amount.oninput=suggest;f.elements.source.onchange=suggest;suggest();}}draw();}
function accountForm(id){let a=id?getAccount(id):{id:F.uid(),name:'',kind:'spend',opening:0,date:null};form(id?'Edit account':'Add account',field('Account name',input('name',a.name,'required maxlength="120" placeholder="e.g. Commercial Bank"'))+field('Account type',select('kind',Object.entries(kindLabels).map(([k,v])=>`<option value="${k}" ${k===a.kind?'selected':''}>${v}</option>`).join('')))+field('Opening balance (LKR)',amountInput('opening',F.decimal(a.opening),'required'),'For an outstanding credit card or loan, enter a negative amount (e.g. -25000).')+'<button class="link sign-toggle" data-sign type="button">± Change balance sign</button>'+field('Opening balance date',input('date',a.date||'',`type="date" min="1900-01-01" max="${F.today()}"`),'Required for non-zero opening balances. Leave blank for a new zero-balance account with historical entries.')+`<p class="help">Opening balances are existing money or debt, not income. Editing an opening balance changes historical reports.</p>`,async d=>{let item={id:a.id,name:String(d.get('name')).trim(),kind:d.get('kind'),opening:F.parse(d.get('opening'),true,true),date:d.get('date')||null};await edit(s=>{if(id){if(a.kind!==item.kind&&s.transactions.some(t=>t.account===id||t.to===id))throw Error('Account type cannot change after transactions are recorded.');s.accounts=s.accounts.map(x=>x.id===id?item:x);}else s.accounts.push(item);},'Account saved');},{group:'accounts',remove:id?()=>edit(s=>{if(s.transactions.some(t=>t.account===id||t.to===id)||s.recurring.some(t=>t.account===id||t.to===id))throw Error('Account is used by transactions or recurring rules.');s.accounts=s.accounts.filter(x=>x.id!==id);},'Account deleted'):null});}
function sourceForm(id){let a=id?getSource(id):{id:F.uid(),name:'',expected:0,rate:0};form(id?'Edit income source':'New income source',field('Source name',input('name',a.name,'required maxlength="120" placeholder="e.g. Consulting"'))+field('Expected monthly income (LKR)',amountInput('expected',F.decimal(a.expected),'required'),'Optional planning estimate; use 0 for unpredictable income.')+field('Savings percentage (%)',amountInput('rate',F.decimal(a.rate),'required'),'Suggested portion of each received payment, from 0 to 100.'),async d=>{let item={id:a.id,name:String(d.get('name')).trim(),expected:F.parse(d.get('expected'),true),rate:F.parse(d.get('rate'),true)};await edit(s=>{if(id)s.sources=s.sources.map(x=>x.id===id?item:x);else s.sources.push(item);},'Income source saved');},{group:'sources',remove:id?()=>edit(s=>{if(s.transactions.some(t=>t.source===id)||s.recurring.some(t=>t.source===id))throw Error('This source is used by recorded or recurring transactions.');s.sources=s.sources.filter(x=>x.id!==id);},'Income source deleted'):null});}
function goalForm(id){let g=id?getGoal(id):{id:F.uid(),name:'',target:0,deadline:''};form(id?'Edit savings goal':'New savings goal',field('Goal name',input('name',g.name,'required maxlength="120" placeholder="e.g. Emergency fund"'))+field('Target amount (LKR)',amountInput('target',g.target?F.decimal(g.target):'','required'))+field('Target date (optional)',input('deadline',g.deadline||'','type="date" min="1900-01-01" max="2199-12-31"'))+`<p class="help">Use Save money to transfer funds to a savings account and allocate them to this goal. Goal amounts are never added twice to your net worth.</p>`,async d=>{let item={id:g.id,name:String(d.get('name')).trim(),target:F.parse(d.get('target')),deadline:d.get('deadline')||''};await edit(s=>{if(id)s.goals=s.goals.map(x=>x.id===id?item:x);else s.goals.push(item);},'Savings goal saved');},{group:'goals',remove:id?()=>edit(s=>{if(s.transactions.some(t=>t.goal===id)||s.recurring.some(t=>t.goal===id))throw Error('This goal has transaction history. Keep it to preserve your records.');s.goals=s.goals.filter(x=>x.id!==id);},'Goal deleted'):null});}
function planForm(){let p=F.plan(state,month);let f=form('Monthly plan · '+monthLabel(month),field('Total spending budget (LKR)',amountInput('budget',F.decimal(p.budget),'required'),'Use 0 if you do not want a spending limit.')+field('Savings target type',select('mode',`<option value="fixed" ${p.mode==='fixed'?'selected':''}>Fixed amount (LKR)</option><option value="percent" ${p.mode==='percent'?'selected':''}>Percentage of received income</option>`))+field('Savings target',amountInput('target',F.decimal(p.target),'required'),'Enter a rupee amount or a percentage from 0 to 100, depending on the mode.')+`<label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="default" style="width:22px;min-height:22px;flex:none"><span style="margin:0">Use as default for months without a custom plan</span></label>`,async d=>{let item={budget:F.parse(d.get('budget'),true),mode:d.get('mode'),target:F.parse(d.get('target'),true),categories:{...p.categories}};await edit(s=>{s.plans[month]=item;if(d.get('default')){s.settings.defaultBudget=item.budget;s.settings.defaultSavingsMode=item.mode;s.settings.defaultSavings=item.target;}},'Monthly plan saved');});const values={[p.mode]:f.elements.target.value};let mode=p.mode;
 f.elements.mode.onchange=()=>{values[mode]=f.elements.target.value;mode=f.elements.mode.value;f.elements.target.value=values[mode]??'0.00';feedback(f.elements.target,'');};}
function categoryBudgetForm(){let p=F.plan(state,month);form('Category budgets',state.categories.map((c,i)=>field(c,amountInput('cat'+i,F.decimal(Object.hasOwn(p.categories,c)?p.categories[c]:0),'required'))).join('')+`<p class="help">Category limits are independent of the overall budget. Enter 0 to remove a limit.</p>`,async d=>{let categories=Object.fromEntries(state.categories.map((c,i)=>[c,F.parse(d.get('cat'+i),true)]).filter(([,v])=>v));await edit(s=>s.plans[month]={...p,categories},'Category budgets saved');});}
function categoryForm(c){form(c?'Edit category':'New category',field('Category name',input('name',c||'','required maxlength="120" placeholder="e.g. Pets"')),async d=>{let n=String(d.get('name')).trim();await edit(s=>{if(n!==c&&s.categories.includes(n))throw Error('That category already exists.');if(c){s.categories=s.categories.map(x=>x===c?n:x);for(const t of [...s.transactions,...s.recurring])if(t.category===c)t.category=n;for(const p of Object.values(s.plans))if(Object.hasOwn(p.categories,c)){p.categories={...p.categories,[n]:p.categories[c]};if(n!==c)delete p.categories[c];}}else s.categories.push(n);},'Category saved');},{group:'categories',remove:c?()=>edit(s=>{if([...s.transactions,...s.recurring].some(t=>t.category===c))throw Error('This category has transaction history. Rename it instead.');s.categories=s.categories.filter(x=>x!==c);for(const p of Object.values(s.plans))delete p.categories[c];},'Category deleted'):null});}
function ruleForm(id){let r=id?{...state.recurring.find(a=>a.id===id)}:{id:F.uid(),name:'',type:'expense',day:1,amount:0,account:'',to:'',source:'',category:state.categories[0],goal:'',note:'',active:true};function draw(){let a=state.accounts.filter(x=>r.type==='income'?F.asset(x):r.type==='transfer'?true:x.kind!=='loan');if(!a.some(x=>x.id===r.account))r.account=a[0]?.id||'';let b=state.accounts.filter(x=>x.id!==r.account);if(!b.some(x=>x.id===r.to))r.to=b[0]?.id||'';let f=form(id?'Edit recurring rule':'New recurring rule',field('Name',input('name',r.name,'required maxlength="120" placeholder="e.g. Electricity bill"'))+field('Type',select('type',types.filter(t=>t!=='refund').map(t=>`<option value="${t}" ${t===r.type?'selected':''}>${cp(t)}</option>`).join('')))+field('Amount (LKR)',amountInput('amount',r.raw??(r.amount?F.decimal(r.amount):''),'required'))+field('Due each month',select('day',dayOptions(r.day)))+field(r.type==='transfer'?'From account':'Account',select('account',options(a,r.account)))+(r.type==='transfer'?field('To account',select('to',options(b,r.to))):r.type==='income'?field('Source',select('source',options(state.sources,r.source))):field('Category',select('category',optValues(state.categories,r.category))))+`<label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" name="active" ${r.active?'checked':''} style="width:22px;min-height:22px;flex:none"><span style="margin:0">Active</span></label>`,async d=>{let item={id:r.id,name:String(d.get('name')).trim(),type:d.get('type'),amount:F.parse(d.get('amount')),day:d.get('day')==='last'?'last':Number(d.get('day')),account:d.get('account'),to:d.get('to')||'',category:d.get('category')||'',source:d.get('source')||'',goal:'',note:String(d.get('name')).trim(),active:!!d.get('active')};await edit(s=>{if(id)s.recurring=s.recurring.map(x=>x.id===id?item:x);else s.recurring.push(item);},'Recurring rule saved');},{group:'recurring',remove:id?()=>edit(s=>s.recurring=s.recurring.filter(x=>x.id!==id),'Recurring rule deleted'):null});function capture(){let d=new FormData(f);r.name=d.get('name');r.type=d.get('type');r.raw=d.get('amount');r.day=d.get('day');r.account=d.get('account');r.to=d.get('to')||'';r.source=d.get('source')||r.source;r.category=d.get('category')||r.category;r.active=!!d.get('active');}f.elements.type.onchange=()=>{capture();draw();};f.elements.account.onchange=()=>{capture();draw();};}draw();}
function downloadFile(content,name,type){const blob=new Blob([content],{type});let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
const backupName=ext=>'salli-backup-'+F.today()+'.'+ext;
function markBackup(){try{localStorage.setItem('salli.last-export',F.today());}catch{}if(page==='home')render();}
function backupReminder(){let last='';try{last=localStorage.getItem('salli.last-export')||'';}catch{}let days=last&&F.dateOK(last)?Math.floor((Date.parse(F.today())-Date.parse(last))/86400000):null;return days!==null&&days<30?'Last backup export started '+dateLabel(last)+'. Verify that the file is saved in Files.':'Export a backup regularly (every 30 days or after major changes). No recent backup export is recorded on this device.';}
function exportBackup(){if(!ledgerLoaded)throw Error('Reopen your ledger before exporting.');downloadFile(JSON.stringify(state,null,2),backupName('json'),'application/json');markBackup();toast('Download started. Check your saved file.');}
function csvCell(s){s=String(s??'');if(/^[\s]*[=+@\-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
function exportCSV(){let header=['Date','Type','Amount LKR','Account','To account','Category','Income source','Savings goal','Note'];let rows=sorted(state.transactions).map(t=>[t.date,t.type,F.decimal(t.amount),getAccount(t.account)?.name,getAccount(t.to)?.name,t.category,getSource(t.source)?.name,getGoal(t.goal)?.name,t.note]);downloadFile('\ufeff'+[header,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n'),'salli-transactions-'+F.today()+'.csv','text/csv;charset=utf-8');toast('CSV download started.');}
const bytesTo64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s);}, from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function keyFor(password,salt){if(!crypto.subtle)throw Error('Encrypted backup requires HTTPS or localhost.');const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},key,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
function encryptedBackup(){form('Encrypted backup',field('Backup passphrase',input('password','','type="password" required minlength="12" autocomplete="new-password"'),'At least 12 characters. Keep it safe. A forgotten passphrase cannot be recovered.')+field('Confirm passphrase',input('confirm','','type="password" required minlength="12" autocomplete="new-password"')),async d=>{let pw=d.get('password');if(pw!==d.get('confirm'))throw Error('Passphrases do not match.');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await keyFor(pw,salt);let data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(state)));downloadFile(JSON.stringify({format:'salli-encrypted-v1',salt:bytesTo64(salt),iv:bytesTo64(iv),cipher:bytesTo64(new Uint8Array(data))}),backupName('encrypted.json'),'application/json');markBackup();toast('Encrypted download started. Check your saved file.');},{label:'Encrypt and export'});}
function restoreForm(){form('Restore backup',field('Backup file',`<input type="file" name="file" accept=".json,application/json" required>`)+field('Passphrase (encrypted backup only)',input('password','','type="password" autocomplete="off"'))+`<p class="notice warn">Restoring replaces all existing data on this device. Export your current data first if needed.</p><label class="field" style="display:flex;align-items:center;gap:10px"><input type="checkbox" name="confirm" required style="width:22px;min-height:22px;flex:none"><span style="margin:0">I understand this replaces all records.</span></label>`,async d=>{let file=d.get('file');if(!file?.size||file.size>25*1024*1024)throw Error('Choose a valid backup under 25 MB.');let obj;try{obj=JSON.parse(await file.text());}catch{throw Error('This file is not a valid JSON backup.');}if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Choose a complete Salli JSON backup.');
 if(obj.format==='salli-encrypted-v1'){
 if(!crypto.subtle)throw Error('Open Salli over HTTPS to restore an encrypted backup.');
 if(!d.get('password'))throw Error('Enter the backup passphrase.');
 try{let salt=from64(obj.salt),iv=from64(obj.iv);if(salt.length!==16||iv.length!==12)throw Error();let key=await keyFor(d.get('password'),salt),bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,from64(obj.cipher));obj=JSON.parse(new TextDecoder().decode(bytes));}catch{throw Error('Could not decrypt this backup. Check your passphrase and file.');}}try{F.validate(obj);F.safeSpend(obj,F.periodKey(F.today(),obj.settings.cycle));}
 catch(e){throw Error('Backup was not restored. '+readableError(e));}
 delete obj.settings.setupPending;await commit(obj,'Backup restored',true);month=currentMonth();render();},{label:'Restore and replace data'});}
function reservePrompt(s,days){
 if(!storageOK||month!==currentMonth()||days>3||(!state.transactions.length&&s.spend<=0))return '';
 const target=state.reserves?.[s.start];
 if(target!==undefined)return target>0?`<button class="saved-reserve" data-act="reserve">Next month · ${money(target)} ${icon('right')}</button>`:'';
 return `<button class="reserve-prompt" data-act="reserve">${icon('plan')}<span>How much should you keep for next month?</span>${icon('right')}</button>`;
}
function reserveForm(){
 const cycle=currentMonth(),s=cachedSummary(cycle),prior=state.reserves?.[s.start];
 const available=F.safeSpend({...state,reserves:{}},cycle);
 const cash=Math.max(0,s.spend-available.savingsReserve-available.commitments);
 const days=Math.max(1,(Date.parse(s.end)-Date.parse(F.today()))/86400000);
 const f=form('Keep for next month',
  `<p class="sub">How much of your spending balance should be left on ${dateLabel(s.end)}?</p>
  ${rowLine('After planned payments and savings',money(cash))}
  ${field('Amount to keep (LKR)',amountInput('reserve',prior===undefined?'':F.decimal(prior),'required autocomplete="off"'))}
  <div class="chips"><button type="button" class="chip" id="zero-reserve">Keep Rs. 0</button><button type="button" class="chip" id="all-reserve">Keep all available</button></div>
  <div id="reserve-preview" aria-live="polite"></div>
  <p class="sub">Only your daily estimate changes. Your actual balance carries forward automatically. This reserve ends on ${dateLabel(s.end)}.</p>`,
  async d=>{
   if(currentMonth()!==cycle)throw Error('A new month has started. Close this window and try again.');
   const n=F.parse(d.get('reserve'),true);
   if(n>cash)throw Error('Choose an amount within the available balance.');
   await edit(next=>{next.reserves??={};next.reserves[s.start]=n;},n?'Reserve saved':'No reserve this month');
  },{label:'Save choice'});
 const amount=f.elements.reserve,preview=$('#reserve-preview');
 function update(){
  preview.textContent='';
  if(!amount.value)return;
  try{
   const n=F.parse(amount.value,true);
   if(n>cash){preview.textContent='Above the available balance';return;}
   preview.innerHTML=rowLine('Estimated per day',money(Math.floor(Math.min(cash-n,available.budgetCap??Infinity)/days)));
  }catch{preview.textContent='Enter a valid amount';}
 }
 amount.oninput=update;
 $('#zero-reserve').onclick=()=>{amount.value='0';feedback(amount,'');update();};
 $('#all-reserve').onclick=()=>{amount.value=numericText(F.decimal(cash));feedback(amount,'');update();};
 update();
}
function resetForm(){
 const f=form('Reset & start over',`<p class="sub">Start with a zero balance. This permanently removes all transactions, accounts, goals, recurring items, plans, settings and the recovery snapshot in this app. Exported files stay intact.</p>
 <button type="button" class="btn secondary full" id="before-reset">${icon('download')} Save a backup first</button>
 <p class="sub" id="export-status" role="status"></p>`+
 field('Type RESET to confirm',input('confirm','','required autocomplete="off" autocapitalize="characters" spellcheck="false"')),
 async d=>{
  if(d.get('confirm')!=='RESET')throw Error('Type RESET exactly.');
  await commit(F.fresh(true),'Reset complete',false,true);
  dismissed='';try{localStorage.removeItem('salli.last-export');localStorage.removeItem('salli.remind-later');}catch{}
  query='';filterType=filterAccount='all';allActivity=false;activityLimit=50;
  privateMode=false;scrollPositions.clear();page='home';month=currentMonth();render();window.scrollTo(0,0);
  toast('Balance reset to zero');
 },{label:'Reset everything'});
 const submit=f.querySelector('[type=submit]');
 submit.classList.add('danger');submit.disabled=true;
 f.elements.confirm.oninput=()=>{submit.disabled=f.elements.confirm.value!=='RESET';};
 $('#before-reset').onclick=()=>{try{exportBackup();$('#export-status').textContent='Check that the JSON file was saved before resetting.';}catch{$('#export-status').textContent='Export failed. Cancel and try again in Settings.';}};
}
async function action(a){
 if(!ledgerLoaded&&['backup','encrypted-backup','csv'].includes(a))throw Error('Your ledger did not load. Reopen Salli or restore a verified backup before exporting.');
 switch(a){case'prev':case'next':{
 const next=F.monthShift(month,a==='prev'?-1:1);
 if(!F.dateOK(next+'-01'))throw Error('No further reporting periods are available.');
 month=next;render();break;}case'close':closeEditor();break;
 case'clear-filters':clearFilters();render();break;
 case'this-month':month=currentMonth();allActivity=false;activityLimit=50;render();break;
 case'backup-options':backupOptions();break;
 case'snooze':dismissed=F.today();try{localStorage.setItem('salli.remind-later',dismissed);}catch{}render();break;
 case'apply-update':applyUpdate();break;
 case'undo':if(undoState){let old=undoState;try{await commit(old,'Change undone');undoState=null;toast('Change undone');}catch(e){toast(readableError(e));}}break;case'activity-more':activityLimit+=50;render();break;case'all-activity':activityLimit=50;allActivity=!allActivity;render();break;case'new-expense':case'new-income':case'new-transfer':txForm(a.slice(4));break;case'new-save':txForm('transfer',null,'save');break;case'new-withdraw':txForm('transfer',null,'withdraw');break;case'account-new':accountForm();break;case'source-new':sourceForm();break;case'goal-new':goalForm();break;case'plan':planForm();break;case'cat-budget':categoryBudgetForm();break;case'category-new':categoryForm();break;case'rule-new':ruleForm();break;case'recover-local':await recoverLocal();break;case'backup':exportBackup();break;case'encrypted-backup':encryptedBackup();break;case'restore':
 if(main.dataset.page==='setup'&&pendingInput()&&!confirm('Restoring a backup will replace your setup entries. Continue?'))break;
 restoreForm();break;case'csv':exportCSV();break;case'reserve':reserveForm();break;case'reset':resetForm();break;}}
document.addEventListener('click',async e=>{let b=e.target.closest('button');if(!b||b.disabled)return;let d=b.dataset;try{if(d.editRow){const tx=state.transactions.find(t=>t.id===d.editRow);if(tx)txForm(tx.type,tx);}
 else if(d.removeRow)await deleteFromRow(d.removeRow);
 else if(d.nav)navigate(d.nav);else if(d.act)await action(d.act);else if(d.template){let t=state.transactions.find(x=>x.id===d.template);if(t)txForm(t.type,null,'','',null,t);}else if(d.tx)txForm('expense',state.transactions.find(t=>t.id===d.tx));else if(d.account)accountForm(d.account);else if(d.source)sourceForm(d.source);else if(d.goal)goalForm(d.goal);else if(d.saveGoal)txForm('transfer',null,'save',d.saveGoal);else if(d.withdrawGoal)txForm('transfer',null,'withdraw',d.withdrawGoal);else if(d.category)categoryForm(d.category);else if(d.rule)ruleForm(d.rule);else if(d.post){let rule=state.recurring.find(r=>r.id===d.post);txForm(rule.type,null,'','',rule);}else if(d.filter){filterType=d.filter;activityLimit=50;render();}}catch(err){toast(err.message);}});
$('#privacy').onclick=()=>{privateMode=!privateMode;render();};$('#settings').onclick=()=>navigate('settings');
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;activityLimit=50;main.dataset.markup='';let focus=e.target,sel=focus.selectionStart;const wrapper=document.createElement('div');wrapper.innerHTML=activity();$('#activity-results').replaceWith(wrapper.querySelector('#activity-results'));let count=wrapper.querySelector('p.sub:last-child');let old=main.querySelector('p.sub:last-child');if(count&&old)old.replaceWith(count);}});
document.addEventListener('change',async e=>{try{if(e.target.id==='account-filter'){filterAccount=e.target.value;activityLimit=50;render();}if(e.target.id==='theme')await edit(s=>s.settings.theme=e.target.value,'Appearance updated');if(e.target.id==='cycle'){let v=Number(e.target.value);if(!confirm('Change financial month start? Historical transactions will be regrouped. Existing plan keys stay attached to their start month.')){e.target.value=String(state.settings.cycle);render();return;}await edit(s=>s.settings.cycle=v,'Financial cycle updated');month=currentMonth();render();}}catch(err){toast(readableError(err));main.dataset.markup='';render();}});
window.addEventListener('storage',e=>{if(e.key===KEY&&Store.mode==='localStorage'){storageOK=false;loadProblem='Another window changed local data. Reload before editing.';toast(loadProblem);render();}});
let lastDay=F.today();
function refreshDay(){
 if(!ready||busy||dialog.open||document.hidden)return;
 const now=F.today();
 if(now===lastDay)return;
 if(month===F.periodKey(lastDay,state.settings.cycle))month=currentMonth();
 lastDay=now;render();
}
document.addEventListener('visibilitychange',refreshDay);
window.addEventListener('pageshow',refreshDay);
dialog.addEventListener('close',()=>{if(!dialog.open)originalFields=null;refreshDay();paintService();});
 window.addEventListener('beforeunload',e=>{if(pendingInput()){e.preventDefault();e.returnValue='';}});
setInterval(refreshDay,60000);
window.addEventListener('online',()=>{if(!dialog.open&&ready)render();});window.addEventListener('offline',()=>{if(!dialog.open&&ready)render();});
installRowGestures();
 main.setAttribute('aria-busy','true');$('#tabs').inert=true;$('.top-actions').inert=true;
(async()=>{try{state=await Store.init();ledgerLoaded=true;}catch(e){storageOK=false;loadProblem=readableError(e);}finally{ready=true;main.removeAttribute('aria-busy');month=currentMonth();$('#tabs').inert=false;$('.top-actions').inert=false;render();}})();
dialog.addEventListener('cancel',e=>{e.preventDefault();closeEditor();});let dragY=null;sheet.addEventListener('touchstart',e=>{if(e.target.closest('.sheethead')&&!e.target.closest('button'))dragY=e.touches[0].clientY;},{passive:true});sheet.addEventListener('touchend',e=>{if(dragY!==null&&e.changedTouches[0].clientY-dragY>85&&!busy&&!submitting){closeEditor();}dragY=null;},{passive:true});
if('serviceWorker' in navigator&&['https:','http:'].includes(location.protocol))window.addEventListener('load',startService);
else {offlineState='Offline access unavailable';paintService();}
