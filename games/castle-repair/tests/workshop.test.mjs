import test from 'node:test';
import assert from 'node:assert/strict';
import {WORKSHOP_KEY,WORKSHOP_LOCK,MAX_BALANCE,WorkshopStore,decodeWorkshopSave,validWorkshopSave} from '../workshop-store.js';
import {WORKSHOP_ITEMS,WORKSHOP_TRACKS,workshopItem} from '../workshop-catalog.js';
import {workshopReward} from '../workshop-reward.js';
function memory(initial={}){
 const data=new Map(Object.entries(initial));return {data,writes:0,failRead:false,failWrite:false,
  getItem(k){if(this.failRead)throw Error('denied');return data.get(k)??null;},
  setItem(k,v){if(this.failWrite)throw Error('quota');this.writes++;data.set(k,v);}};
}
function lockManager(){
 let held=false;return {calls:0,blocked:false,fail:false,
  request(name,options,fn){assert.equal(name,WORKSHOP_LOCK);assert.deepEqual(options,{mode:'exclusive',ifAvailable:true});this.calls++;
   if(this.fail)return Promise.reject(Error('denied'));
   if(held||this.blocked)return Promise.resolve(fn(null));held=true;
   return Promise.resolve().then(()=>fn({name})).finally(()=>{held=false;});
  }};
}
const score=(token=1,completed=20,royalCompleted=2)=>Object.freeze({token,completed,royalCompleted,specialCompleted:royalCompleted,correct:completed*3,precisionPips:0,total:999999,localPeak:999});
function setup(initial){const storage=memory(initial),locks=lockManager(),store=new WorkshopStore({storage,locks});return {storage,locks,store};}
async function fund(store,n=3){const first=store.read().snapshot;const start=await store.beginRun(first.revision,first.activeRunId);assert.equal(start.status,'ok');for(let i=1;i<=n;i++)assert.equal((await store.settle(start.runId,score(i))).status,'ok');assert.equal((await store.endRun(start.runId)).status,'ok');}
test('catalog has immutable three cosmetic tracks and stable unique sequential item IDs',()=>{
 assert.equal(WORKSHOP_TRACKS.length,3);assert.equal(WORKSHOP_ITEMS.length,9);assert.equal(new Set(WORKSHOP_ITEMS.map(i=>i.id)).size,9);
 for(const t of WORKSHOP_TRACKS){const items=WORKSHOP_ITEMS.filter(i=>i.track===t.id);assert.deepEqual(items.map(i=>i.price),[10,25,50]);assert.deepEqual(items.map(i=>i.requires),[null,items[0].id,items[1].id]);}
 assert(Object.isFrozen(WORKSHOP_ITEMS)&&WORKSHOP_ITEMS.every(Object.isFrozen));assert.equal(workshopItem('__proto__'),null);
});
test('reward caps, zero result, royal subset and genuine repair-pip validation',()=>{
 assert.equal(workshopReward(score(1,0,0)),0);assert.equal(workshopReward(score(1,100,20)),28);assert.equal(workshopReward(score(1,5,1)),7);
 for(const bad of [{token:0},{completed:-1},{completed:1.5},{completed:1000},{royalCompleted:21},{specialCompleted:1},{precisionPips:5},{correct:0},{correct:Infinity}])assert.equal(workshopReward({...score(),...bad}),null,JSON.stringify(bad));
 assert.equal(workshopReward({...score(1,1,0),correct:2,precisionPips:1}),1);
 assert.equal(workshopReward({...score(1,1,0),correct:2,precisionPips:0}),null);
});
test('absent storage is not written until explicit transaction; immutable snapshots',async()=>{
 const {store,storage}=setup();const read=store.read();assert.equal(read.status,'ok');assert.equal(read.snapshot.revision,0);assert.equal(storage.writes,0);assert(Object.isFrozen(read.snapshot.equippedByTrack)&&Object.isFrozen(read.snapshot.unlockIds));
 assert.throws(()=>{read.snapshot.unlockIds.push('forge-1');});
 const r=await store.beginRun(0,null);assert.equal(r.status,'ok');assert.equal(r.runId,1);assert.equal(storage.writes,1);
 const paid=await store.settle(r.runId,score());assert.equal(paid.credited,24);assert.equal(paid.snapshot.balance,24);assert.equal(paid.snapshot.lastSettledStageOrdinal,1);
 assert.equal((await store.settle(r.runId,score())).status,'already-settled');assert.equal(storage.writes,2);
 const zero=await store.settle(r.runId,score(2,0,0));assert.equal(zero.credited,0);assert.equal(zero.snapshot.lastSettledStageOrdinal,2);
});
test('same-origin concurrent claim one writer, stale revision rejected, retry cannot double-credit',async()=>{
 const {store:a,storage,locks}=setup();const b=new WorkshopStore({storage,locks});
 const [x,y]=await Promise.all([a.beginRun(0,null),b.beginRun(0,null)]);assert.equal(x.status,'ok');assert.equal(y.status,'busy');
 assert.equal((await b.beginRun(0,null)).status,'stale');
 const [c,d]=await Promise.all([a.settle(x.runId,score()),b.settle(x.runId,score())]);assert.equal(c.credited,24);assert.equal(d.status,'busy');
 assert.equal((await b.settle(x.runId,score())).status,'already-settled');assert.equal(b.read().snapshot.balance,24);
 const S=b.read().snapshot;const replacement=await b.beginRun(S.revision,S.activeRunId);assert.equal(replacement.status,'ok');assert.notEqual(replacement.runId,x.runId);
 assert.equal((await a.settle(x.runId,score(99))).status,'stale-run');assert.equal((await a.endRun(x.runId)).status,'stale-run');
 assert.equal((await b.settle(replacement.runId,score(1))).snapshot.balance,48);
});
test('skipped failed or abandoned stage never retroactively pays; run close preserves credited rewards',async()=>{
 const {store}=setup();let run=await store.beginRun(0,null);
 assert.equal((await store.settle(run.runId,score(3))).credited,24);assert.equal((await store.settle(run.runId,score(2))).status,'already-settled');
 const closed=await store.endRun(run.runId);assert.equal(closed.snapshot.balance,24);assert.equal(closed.snapshot.lastSettledStageOrdinal,0);assert.equal(closed.snapshot.activeRunId,null);
 assert.equal((await store.settle(run.runId,score(4))).status,'stale-run');
});
test('purchase confirmation revision, prerequisite, ownership, affordability, equip and default',async()=>{
 const {store,storage}=setup();await fund(store,4);let s=store.read().snapshot;assert.equal(s.balance,96);
 assert.equal((await store.purchase('forge-2',s.revision)).status,'prerequisite');
 const a=await store.purchase('forge-1',s.revision);assert.equal(a.status,'ok');assert.equal(a.snapshot.balance,86);
 assert.equal((await store.purchase('cloth-1',s.revision)).status,'stale');s=a.snapshot;
 assert.equal((await store.purchase('forge-1',s.revision)).status,'already-owned');assert.equal((await store.equip('wood','forge-1',s.revision)).status,'invalid');
 assert.equal((await store.equip('cloth','cloth-1',s.revision)).status,'not-owned');
 const b=await store.equip('forge','forge-1',s.revision);assert.equal(b.status,'ok');assert.equal(b.snapshot.equippedByTrack.forge,'forge-1');
 assert.equal((await store.equip('forge','forge-1',b.snapshot.revision)).status,'unchanged');
 const c=await store.purchase('forge-2',b.snapshot.revision);assert.equal(c.snapshot.balance,61);
 const d=await store.purchase('forge-3',c.snapshot.revision);assert.equal(d.snapshot.balance,11);
 const e=await store.purchase('cloth-1',d.snapshot.revision);assert.equal(e.snapshot.balance,1);
 assert.equal((await store.purchase('cloth-2',e.snapshot.revision)).status,'insufficient');
 const f=await store.equip('forge',null,e.snapshot.revision);assert.equal(f.snapshot.equippedByTrack.forge,null);
 const reload=new WorkshopStore({storage,locks:lockManager()});assert.deepEqual(reload.read().snapshot,f.snapshot);
 const start=await store.beginRun(f.snapshot.revision,null);assert.equal((await store.purchase('wood-1',start.snapshot.revision)).status,'run-active');assert.equal((await store.equip('forge','forge-1',start.snapshot.revision)).status,'run-active');
});
test('corrupt, unknown and future schema are never reset or overwritten; old keys untouched',async()=>{
 const base=decodeWorkshopSave(null).snapshot;
 for(const [raw,status] of [['{broken','corrupt'],[JSON.stringify({...base,schemaVersion:3}),'future-version'],[JSON.stringify({...base,balance:-1}),'corrupt'],[JSON.stringify({...base,unlockIds:['forge-2']}),'corrupt'],[JSON.stringify({...base,equippedByTrack:{forge:'forge-1',cloth:null,wood:null}}),'corrupt'],[JSON.stringify({...base,extra:true}),'corrupt'],['x'.repeat(8193),'corrupt']]){
  const {store,storage}=setup({[WORKSHOP_KEY]:raw,'castle-repair.arcade-specials.best.v1':'best','castle-repair.audio.v1':'prefs'});
  assert.equal(store.read().status,status);assert.equal((await store.beginRun(0,null)).status,status);
  assert.equal(storage.data.get(WORKSHOP_KEY),raw);assert.equal(storage.writes,0);
  assert.equal(storage.data.get('castle-repair.arcade-specials.best.v1'),'best');assert.equal(storage.data.get('castle-repair.audio.v1'),'prefs');
 }
});
test('lock unavailable, lock busy, quota, security and read failure fail closed; retry is safe',async()=>{
 const {store,storage,locks}=setup();const noLock=new WorkshopStore({storage,locks:null});
 assert.equal((await noLock.beginRun(0,null)).status,'lock-unavailable');assert.equal(storage.writes,0);
 assert.equal((await new WorkshopStore({storage:null,locks}).beginRun(0,null)).status,'storage-unavailable');
 locks.blocked=true;assert.equal((await store.beginRun(0,null)).status,'busy');locks.blocked=false;
 locks.fail=true;assert.equal((await store.beginRun(0,null)).status,'lock-error');locks.fail=false;
 storage.failRead=true;assert.equal((await store.beginRun(0,null)).status,'storage-error');storage.failRead=false;
 storage.failWrite=true;assert.equal((await store.beginRun(0,null)).status,'storage-error');storage.failWrite=false;
 assert.equal(storage.writes,0);
 const run=await store.beginRun(0,null);storage.failWrite=true;assert.equal((await store.settle(run.runId,score())).status,'storage-error');
 assert.equal(store.read().snapshot.balance,0);storage.failWrite=false;assert.equal((await store.settle(run.runId,score())).credited,24);
 assert.equal((await store.settle(run.runId,score())).status,'already-settled');
});
test('balance saturates and credited amount matches persisted cap; overflow revision refuses writes',async()=>{
 const base=decodeWorkshopSave(null).snapshot;
 let {store,storage}=setup({[WORKSHOP_KEY]:JSON.stringify({...base,revision:10,balance:MAX_BALANCE-2,activeRunId:1})});
 assert.equal((await store.settle(1,score())).credited,2);assert.equal(store.read().snapshot.balance,MAX_BALANCE);
 assert.equal((await store.settle(1,score(2))).credited,0);assert.equal(store.read().snapshot.lastSettledStageOrdinal,2);
 ({store,storage}=setup({[WORKSHOP_KEY]:JSON.stringify({...base,revision:Number.MAX_SAFE_INTEGER})}));
 assert.equal((await store.beginRun(Number.MAX_SAFE_INTEGER,null)).status,'revision-limit');assert.equal(storage.writes,0);
 assert.equal(validWorkshopSave({...base,revision:1,activeRunId:2}),false);
});

import {WorkshopRun} from '../workshop-run.js';
test('page session begins once, retries the same immutable score, then rejects stale and duplicate results',async()=>{
 const {store,storage}=setup();const run=new WorkshopRun(store);
 assert.equal((await run.begin(store.read().snapshot)).status,'ok');
 assert.equal((await run.begin(store.read().snapshot)).status,'busy-local');
 const mutable={...score()};storage.failWrite=true;
 assert.equal((await run.settle(mutable)).status,'storage-error');assert(run.retryable);mutable.completed=0;storage.failWrite=false;
 assert.equal((await run.retry()).credited,24);assert(!run.retryable);
 assert.equal((await run.settle(score())).status,'invalid');assert.equal((await run.settle(score(2,1,0))).credited,1);
 assert.equal((await run.close()).status,'ok');assert.equal(store.read().snapshot.balance,25);
 assert.equal((await run.settle(score(3))).status,'invalid');
});
test('untracked fallback plays without any durable writes',async()=>{
 const {store,storage}=setup();const run=new WorkshopRun(store);
 assert.equal((await run.begin(null,{untracked:true})).status,'untracked');assert.equal((await run.settle(score())).status,'untracked');assert(!run.retryable);
 assert.equal((await run.close()).status,'untracked');assert.equal(storage.writes,0);
});

import {ScoreBook} from '../score-system.js';
test('real sealed ScoreBook result drives reward independently of score and preserves unrelated keys',async()=>{
 const {store,storage}=setup({'castle-repair.arcade-specials.best.v1':'legacy-score','castle-repair.audio.v1':'legacy-audio','castle-repair.best-score.v1':'older-score'});
 const book=new ScoreBook({storage:memory(),recordKey:'test-score'});
 const sealed=book.record({round:1,index:0,correct:5,completed:2,wrong:0,unavailable:0,miss:0,bonus:4,specialCompleted:1,royalCompleted:1,royalSeals:1,precisionPips:1,supplyTokens:1},
  {token:1,correct:5,errors:0,localPeak:5,current:5,best:5,stageBreaks:0});
 assert(sealed&&Object.isFrozen(sealed));assert.equal(workshopReward(sealed),4);
 const run=new WorkshopRun(store);await run.begin(store.read().snapshot);assert.equal((await run.settle(sealed)).credited,4);await run.close();
 assert.equal(storage.data.get('castle-repair.arcade-specials.best.v1'),'legacy-score');assert.equal(storage.data.get('castle-repair.audio.v1'),'legacy-audio');assert.equal(storage.data.get('castle-repair.best-score.v1'),'older-score');
});

test('v1 migration is lazy, exact and preserves legacy balance, cosmetics, run and ordinal',async()=>{
 const legacy={schemaVersion:1,revision:17,balance:52,unlockIds:['forge-1'],equippedByTrack:{forge:'forge-1',cloth:null,wood:null},activeRunId:9,lastSettledStageOrdinal:3};
 const raw=JSON.stringify(legacy),{store,storage,locks}=setup({[WORKSHOP_KEY]:raw});
 const read=store.read();assert.equal(read.status,'ok');assert.deepEqual(read.snapshot,{...legacy,schemaVersion:2,achievementIds:[]});
 assert(Object.isFrozen(read.snapshot.achievementIds));assert.equal(storage.data.get(WORKSHOP_KEY),raw);assert.equal(storage.writes,0);
 assert.equal((await store.settle(9,score(3))).status,'already-settled');
 assert.equal((await store.beginRun(16,9)).status,'stale');
 locks.blocked=true;assert.equal((await store.settle(9,score(4))).status,'busy');locks.blocked=false;
 storage.failWrite=true;assert.equal((await store.settle(9,score(4))).status,'storage-error');storage.failWrite=false;
 assert.equal(storage.data.get(WORKSHOP_KEY),raw);assert.equal(storage.writes,0);
 const paid=await store.settle(9,score(4,10,3));assert.equal(paid.status,'ok');
 assert.deepEqual(paid.snapshot,{...legacy,schemaVersion:2,revision:18,balance:66,lastSettledStageOrdinal:4,achievementIds:['first-repair','ten-repairs','royal-service','royal-triple']});
 assert.deepEqual(new WorkshopStore({storage,locks}).read().snapshot,paid.snapshot);assert.equal(storage.writes,1);
});
test('invalid achievement envelope and invalid v1 are preserved, never repaired silently',async()=>{
 const base=decodeWorkshopSave(null).snapshot,rev={...base,revision:4};
 const {achievementIds,...legacy}=rev;
 for(const bad of [{...rev,achievementIds:['unknown']},{...rev,achievementIds:['first-repair','first-repair']},{...base,achievementIds:['first-repair']},{...rev,achievementIds:null},{...rev,schemaVersion:1},{...legacy,schemaVersion:1,balance:-1},{...legacy,schemaVersion:2}]){
  const raw=JSON.stringify(bad),{store,storage}=setup({[WORKSHOP_KEY]:raw});
  assert.equal(store.read().status,'corrupt');assert.equal((await store.beginRun(4,null)).status,'corrupt');assert.equal(storage.data.get(WORKSHOP_KEY),raw);assert.equal(storage.writes,0);
 }
});
test('achievement and credit are one durable write, duplicates and future runs never award twice',async()=>{
 const {store,storage,locks}=setup(),run=await store.beginRun(0,null),peer=new WorkshopStore({storage,locks});
 const [first,other]=await Promise.all([store.settle(run.runId,score(1,10,3)),peer.settle(run.runId,score(1,10,3))]);
 assert.equal(first.credited,14);assert.equal(other.status,'busy');assert.equal(first.newAchievementIds.length,4);
 assert(Object.isFrozen(first.newAchievementIds));assert(Object.isFrozen(first.snapshot.achievementIds));
 assert.equal(storage.writes,2);assert.deepEqual(first.newAchievementIds,first.snapshot.achievementIds);
 const duplicate=await peer.settle(run.runId,score(1,10,3));assert.equal(duplicate.status,'already-settled');assert.deepEqual(duplicate.newAchievementIds,[]);
 const next=await store.settle(run.runId,score(2,10,3));assert.deepEqual(next.newAchievementIds,[]);assert.equal(next.snapshot.balance,28);
 const takeover=await peer.beginRun(next.snapshot.revision,run.runId);
 assert.equal((await store.settle(run.runId,score(99,10,3))).status,'stale-run');
 assert.deepEqual((await peer.settle(takeover.runId,score(1,10,3))).newAchievementIds,[]);
 assert.equal(peer.read().snapshot.achievementIds.length,4);
});
test('failed and untracked claims do not grant ownership, retry captures exactly the original eligible IDs',async()=>{
 const {store,storage}=setup();const run=new WorkshopRun(store);await run.begin(store.read().snapshot);
 const claim={...score(1,10,3)};storage.failWrite=true;
 const failed=await run.settle(claim);assert.equal(failed.status,'storage-error');assert.equal(failed.newAchievementIds,undefined);
 assert.deepEqual(store.read().snapshot.achievementIds,[]);assert.equal(store.read().snapshot.balance,0);
 claim.completed=0;claim.royalCompleted=0;storage.failWrite=false;
 const paid=await run.retry();assert.equal(paid.newAchievementIds.length,4);assert.equal(paid.credited,14);
 await run.close();const fresh=setup();const untracked=new WorkshopRun(fresh.store);await untracked.begin(null,{untracked:true});
 assert.equal((await untracked.settle(score(1,10,3))).status,'untracked');assert.deepEqual(fresh.store.read().snapshot.achievementIds,[]);assert.equal(fresh.storage.writes,0);
});
test('balance cap does not suppress first achievement; cosmetic transactions preserve collection',async()=>{
 const base={...decodeWorkshopSave(null).snapshot,revision:5,activeRunId:1,balance:MAX_BALANCE};
 const {store}=setup({[WORKSHOP_KEY]:JSON.stringify(base)});
 const zero=await store.settle(1,score(1,0,0));assert.deepEqual(zero.newAchievementIds,[]);
 const paid=await store.settle(1,score(2,1,0));assert.equal(paid.credited,0);assert.deepEqual(paid.newAchievementIds,['first-repair']);
 const closed=await store.endRun(1);const bought=await store.purchase('forge-1',closed.snapshot.revision);const equipped=await store.equip('forge','forge-1',bought.snapshot.revision);
 assert.deepEqual(equipped.snapshot.achievementIds,['first-repair']);
});


test('closing-rush work earns diminishing bonus while old reward and ownership remain intact',async()=>{
 for(const [completed,expected] of [[0,0],[19,19],[20,20],[24,20],[25,21],[29,21],[30,22],[39,23],[40,24],[100,24]])assert.equal(workshopReward(score(1,completed,0)),expected);
 const {store}=setup();const r=await store.beginRun(0,null);
 const first=await store.settle(r.runId,score(1,40,2));assert.equal(first.credited,28);
 const old=first.snapshot;assert.equal((await store.settle(r.runId,score(1,100,10))).status,'already-settled');assert.deepEqual(store.read().snapshot,old);
 const next=await store.settle(r.runId,score(2,5,0));assert.equal(next.snapshot.balance,33);
 assert.equal(next.snapshot.schemaVersion,2);assert.deepEqual(next.snapshot.unlockIds,old.unlockIds);
});
