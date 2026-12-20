import {WORKSHOP_TRACKS,WORKSHOP_ITEMS,workshopItem,workshopTrack} from './workshop-catalog.js?v=0.15.1';
import {ACHIEVEMENTS,eligibleAchievements} from './achievement-catalog.js?v=0.16.2';
import {workshopReward} from './workshop-reward.js?v=0.15.1';

export const WORKSHOP_KEY='castle-repair.workshop.v1';
export const WORKSHOP_LOCK='castle-repair.workshop.write.v1';
export const WORKSHOP_SCHEMA=2;
export const MAX_BALANCE=1_000_000;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const positive=n=>nat(n)&&n>0;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const keys=(o,expected)=>record(o)&&Object.keys(o).length===expected.length&&expected.every(k=>Object.hasOwn(o,k));
const TRACKS=WORKSHOP_TRACKS.map(t=>t.id);
// Keep the original storage key and lock name: an older tab must see schema 2
// under the same lock and refuse to write, not fork the player's progress.
const legacyFields=['schemaVersion','revision','balance','unlockIds','equippedByTrack','activeRunId','lastSettledStageOrdinal'];
const fields=[...legacyFields,'achievementIds'];
const knownAchievements=new Set(ACHIEVEMENTS.map(a=>a.id));
const freeze=s=>Object.freeze({...s,unlockIds:Object.freeze([...s.unlockIds]),equippedByTrack:Object.freeze({...s.equippedByTrack}),achievementIds:Object.freeze([...s.achievementIds])});
const initial=()=>({schemaVersion:WORKSHOP_SCHEMA,revision:0,balance:0,unlockIds:[],achievementIds:[],equippedByTrack:Object.fromEntries(TRACKS.map(t=>[t,null])),activeRunId:null,lastSettledStageOrdinal:0});
const reply=(status,snapshot=null,extra={})=>Object.freeze({status,snapshot,...extra});

function validEnvelope(s,version){
 if(!keys(s,version===1?legacyFields:fields)||s.schemaVersion!==version||!nat(s.revision)||!nat(s.balance)||s.balance>MAX_BALANCE||
   !nat(s.lastSettledStageOrdinal)||!Array.isArray(s.unlockIds)||s.unlockIds.length>WORKSHOP_ITEMS.length||
   new Set(s.unlockIds).size!==s.unlockIds.length||!keys(s.equippedByTrack,TRACKS))return false;
 if(version===2&&(!Array.isArray(s.achievementIds)||s.achievementIds.length>knownAchievements.size||
   new Set(s.achievementIds).size!==s.achievementIds.length||!s.achievementIds.every(id=>knownAchievements.has(id))||
   (s.revision===0&&s.achievementIds.length)))return false;
 if(s.activeRunId===null?s.lastSettledStageOrdinal!==0:!positive(s.activeRunId)||s.activeRunId>s.revision)return false;
 if(s.revision===0&&(s.balance!==0||s.unlockIds.length||s.activeRunId!==null))return false;
 for(const id of s.unlockIds){const item=workshopItem(id);if(!item||(item.requires&&!s.unlockIds.includes(item.requires)))return false;}
 return TRACKS.every(track=>{const id=s.equippedByTrack[track];return id===null||
  (s.unlockIds.includes(id)&&workshopItem(id)?.track===track);});
}
export function validWorkshopSave(s){return validEnvelope(s,WORKSHOP_SCHEMA);}
export function decodeWorkshopSave(raw){
 if(raw===null)return reply('ok',freeze(initial()));
 if(typeof raw!=='string'||raw.length>8192)return reply('corrupt');
 let s;try{s=JSON.parse(raw);}catch{return reply('corrupt');}
 if(record(s)&&nat(s.schemaVersion)&&s.schemaVersion>WORKSHOP_SCHEMA)return reply('future-version');
 // Normalize a valid legacy envelope in memory only. The first successful
 // explicit transaction writes the new version and preserves its revision fence.
 if(validEnvelope(s,1))return reply('ok',freeze({...s,schemaVersion:WORKSHOP_SCHEMA,achievementIds:[]}));
 return validWorkshopSave(s)?reply('ok',freeze(s)):reply('corrupt');
}
const getStorage=()=>{try{return globalThis.localStorage;}catch{return null;}};
const getLocks=()=>{try{return globalThis.navigator?.locks;}catch{return null;}};

// No fallback mutex, no optimistic localStorage transaction. Every write reads
// the current value while holding the same origin-scoped exclusive Web Lock.
// An unavailable lock is a retryable failure; the game itself is unaffected.
export class WorkshopStore{
 #storage;#locks;
 constructor({storage=getStorage(),locks=getLocks()}={}){this.#storage=storage;this.#locks=locks;}
 get writable(){return !!this.#storage&&typeof this.#locks?.request==='function';}
 read(){
  if(!this.#storage)return reply('storage-unavailable');
  try{return decodeWorkshopSave(this.#storage.getItem(WORKSHOP_KEY));}catch{return reply('storage-error');}
 }
 async #transact(change){
  if(!this.#storage)return reply('storage-unavailable');
  if(!this.writable)return reply('lock-unavailable',this.read().snapshot);
  try{
   return await this.#locks.request(WORKSHOP_LOCK,{mode:'exclusive',ifAvailable:true},lock=>{
    if(!lock)return reply('busy');
    const read=this.read();if(read.status!=='ok')return read;
    const current=read.snapshot;
    const result=change(current);
    if(!result.next)return reply(result.status,current,result.extra);
    if(current.revision===Number.MAX_SAFE_INTEGER)return reply('revision-limit',current);
    const next={...result.next,revision:current.revision+1};
    if(!validWorkshopSave(next))return reply('invalid',current);
    let serialized;try{serialized=JSON.stringify(next);this.#storage.setItem(WORKSHOP_KEY,serialized);}catch{return reply('storage-error',current);}
    return reply('ok',freeze(next),result.extra);
   });
  }catch{return reply('lock-error');}
 }
 // Revision + run ID from the last visible ready screen explicitly fence a
 // takeover. Two tabs cannot both claim the same observed saved run.
 beginRun(expectedRevision,expectedRunId){
  return this.#transact(s=>{
   if(!nat(expectedRevision)||!(expectedRunId===null||positive(expectedRunId)))return {status:'invalid'};
   if(s.revision!==expectedRevision||s.activeRunId!==expectedRunId)return {status:'stale'};
   const runId=s.revision+1;
   return {next:{...s,activeRunId:runId,lastSettledStageOrdinal:0},extra:{runId}};
  });
 }
 // Can close an interrupted save only by explicit user action. Never end a
 // different run because another tab changed ownership.
 endRun(runId){
  return this.#transact(s=>{
   if(!positive(runId))return {status:'invalid'};
   if(s.activeRunId!==runId)return {status:'stale-run'};
   return {next:{...s,activeRunId:null,lastSettledStageOrdinal:0}};
  });
 }
 settle(runId,score){
  // Capture verified primitives before requesting the lock; callers cannot
  // mutate the claim while waiting. No presentation fields enter this path.
  const claim=score?{token:score.token,completed:score.completed,royalCompleted:score.royalCompleted,
   specialCompleted:score.specialCompleted,correct:score.correct,precisionPips:score.precisionPips}:null;
  const earned=workshopReward(claim),ordinal=claim?.token;
  const eligible=earned===null?[]:eligibleAchievements(claim).map(a=>a.id);
  return this.#transact(s=>{
   if(!positive(runId)||earned===null||!positive(ordinal))return {status:'invalid'};
   if(s.activeRunId!==runId)return {status:'stale-run'};
   if(ordinal<=s.lastSettledStageOrdinal)return {status:'already-settled',extra:{credited:0,newAchievementIds:Object.freeze([])}};
   const credited=Math.min(earned,MAX_BALANCE-s.balance);
   const newAchievementIds=Object.freeze(eligible.filter(id=>!s.achievementIds.includes(id)));
   return {next:{...s,lastSettledStageOrdinal:ordinal,balance:s.balance+credited,
     achievementIds:[...s.achievementIds,...newAchievementIds]},extra:{credited,earned,newAchievementIds}};
  });
 }
 purchase(id,expectedRevision){
  return this.#transact(s=>{
   const item=workshopItem(id);
   if(!item||!nat(expectedRevision))return {status:'invalid'};
   if(s.revision!==expectedRevision)return {status:'stale'};
   if(s.activeRunId!==null)return {status:'run-active'};
   if(s.unlockIds.includes(id))return {status:'already-owned'};
   if(item.requires&&!s.unlockIds.includes(item.requires))return {status:'prerequisite'};
   if(s.balance<item.price)return {status:'insufficient'};
   return {next:{...s,balance:s.balance-item.price,unlockIds:[...s.unlockIds,id]},extra:{purchased:id}};
  });
 }
 equip(track,id,expectedRevision){
  return this.#transact(s=>{
   if(!workshopTrack(track)||!(id===null||workshopItem(id)?.track===track)||!nat(expectedRevision))return {status:'invalid'};
   if(s.revision!==expectedRevision)return {status:'stale'};
   if(s.activeRunId!==null)return {status:'run-active'};
   if(id!==null&&!s.unlockIds.includes(id))return {status:'not-owned'};
   if(s.equippedByTrack[track]===id)return {status:'unchanged'};
   return {next:{...s,equippedByTrack:{...s.equippedByTrack,[track]:id}}};
  });
 }
}
