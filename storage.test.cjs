'use strict';
// Transactional IndexedDB test double: tests application migration/revision/recovery
// logic, not the browser implementation or quota behavior.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),Fin=require('./engine-v2.js');
const code=fs.readFileSync(__dirname+'/storage-v2.js','utf8');
function fixture(){const records=new Map(),local=new Map();let failWrite=false,failOpen=false;
const localStorage={getItem:k=>local.get(k)??null,setItem:(k,v)=>local.set(k,String(v)),removeItem:k=>local.delete(k)};
const db={createObjectStore(){},close(){},transaction(_,mode){let working=new Map(records),t={},aborted=false;const end=()=>setImmediate(()=>{if(aborted)return;if(mode==='readwrite'&&failWrite){failWrite=false;t.error=Error('simulated quota');t.onabort?.();return;}if(mode==='readwrite'){records.clear();for(const [k,v] of working)records.set(k,structuredClone(v));}t.oncomplete?.();});t.abort=()=>{aborted=true;setImmediate(()=>t.onabort?.());};t.objectStore=()=>({get(k){let r={};setImmediate(()=>{r.result=working.has(k)?structuredClone(working.get(k)):undefined;r.onsuccess?.();end();});return r;},put(v,k){working.set(k,structuredClone(v));},delete(k){working.delete(k);}});return t;}};
const indexedDB={open(){let r={};setImmediate(()=>{if(failOpen){r.error=Error('blocked');r.onerror?.();}else {r.result=db;r.onsuccess?.();}});return r;}};
function load(){return vm.runInNewContext(code+'\nStore;',{indexedDB,localStorage,Fin,Error,JSON});}
return {records,local,load,fail(){failWrite=true;},block(){failOpen=true;}};}
function legacy(){let s=Fin.fresh();s.accounts[0].opening=12345;s.accounts[0].date='2026-01-01';s.transactions.push({id:'v1-expense',type:'expense',date:'2026-01-02',amount:145,account:'cash',to:'',category:s.categories[0],source:'',goal:'',note:'legacy'});return s;}
const K='salli.finance.v1', MARK='salli.finance.idb';
test('migrate legacy ledger, then reopen from IndexedDB with exact amounts',async()=>{let f=fixture(),s=legacy();f.local.set(K,JSON.stringify(s));let store=f.load();assert.deepEqual(await store.init(),s);assert.equal(f.local.get(K),undefined);assert.equal(f.local.get(MARK),'1');assert.equal(f.records.get('current').state.transactions[0].amount,145);assert.deepEqual(await f.load().init(),s);});
test('atomic save and previous snapshot; failed commit keeps current intact',async()=>{let f=fixture(),store=f.load(),s=await store.init();let next=structuredClone(s);next.settings.theme='dark';await store.save(next);assert.equal((await store.previous()).settings.theme,'system');let bad=structuredClone(next);bad.settings.theme='light';f.fail();await assert.rejects(store.save(bad),/No changes were saved/);assert.equal(f.records.get('current').state.settings.theme,'dark');assert.equal((await store.previous()).settings.theme,'system');});
test('stale concurrent writer rejected instead of overwriting newer ledger',async()=>{let f=fixture(),a=f.load(),s=await a.init(),b=f.load();await b.init();let next=structuredClone(s);next.settings.theme='dark';await a.save(next);await assert.rejects(b.save(s),/Another Salli window/);assert.equal(f.records.get('current').state.settings.theme,'dark');});
test('erasing ledger deletes recovery snapshot in same transaction',async()=>{let f=fixture(),store=f.load();await store.init();await store.save(legacy());await store.save(Fin.fresh(),{recover:true,erase:true});assert.equal(await store.previous(),null);assert.equal(f.records.get('current').state.transactions.length,0);});
test('missing migrated database does not silently initialize a blank ledger',async()=>{let f=fixture();f.local.set(MARK,'1');await assert.rejects(f.load().init(),/database is missing/);assert.equal(f.records.size,0);});
test('unavailable database with migration marker never reverts to stale legacy',async()=>{let f=fixture();f.local.set(MARK,'1');f.local.set(K,JSON.stringify(legacy()));f.block();await assert.rejects(f.load().init(),/unavailable/);assert.equal(f.local.get(K),JSON.stringify(legacy()));});
test('unavailable database without migration marker uses local fallback',async()=>{let f=fixture();f.local.set(K,JSON.stringify(legacy()));f.block();let store=f.load();let s=await store.init();assert.equal(store.mode,'localStorage');assert.equal(s.transactions[0].amount,145);s.settings.theme='dark';await store.save(s);assert.equal(JSON.parse(f.local.get(K)).settings.theme,'dark');});
test('failed initial migration retains the original ledger',async()=>{let f=fixture(),raw=JSON.stringify(legacy());f.local.set(K,raw);f.fail();await assert.rejects(f.load().init(),/No changes were saved/);assert.equal(f.local.get(K),raw);assert.equal(f.local.get(MARK),undefined);});
test('new ledger resumes setup after interruption and opens Home once saved',async()=>{
 const f=fixture(),store=f.load();assert.equal((await store.init()).settings.setupPending,true);
 const reopened=f.load();assert.equal((await reopened.init()).settings.setupPending,true);
 await reopened.save(Fin.fresh());
 assert.equal((await f.load().init()).settings.setupPending,undefined);
});
test('v3 empty ledger bypasses setup and reset brings it back',async()=>{
 const f=fixture();f.local.set(K,JSON.stringify(Fin.fresh()));
 const store=f.load();assert.equal((await store.init()).settings.setupPending,undefined);
 await store.save(Fin.fresh(true),{erase:true});
 assert.equal((await f.load().init()).settings.setupPending,true);
 assert.equal(await store.previous(),null);
});
test('stale restore cannot replace a newer ledger in either storage mode',async()=>{
 for(const fallback of [false,true]){
  const f=fixture();if(fallback)f.block();
  const a=f.load(),b=f.load(),s=await a.init();await b.init();
  await a.save(legacy());
  await assert.rejects(b.save(s,{recover:true}),/Another Salli window/);
  assert.equal((await f.load().init()).transactions[0].id,'v1-expense');
 }
});
test('damaged legacy JSON is never replaced by a blank ledger',async()=>{
 const f=fixture();f.local.set(K,'{');await assert.rejects(f.load().init());
 assert.equal(f.local.get(K),'{');assert.equal(f.records.size,0);
});
