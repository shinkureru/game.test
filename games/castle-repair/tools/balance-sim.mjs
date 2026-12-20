// Deterministic skill proxies: genuine swept projectiles, no injected damage or currency.
// Not a human playtest. Independent decision RNG keeps scenario seeds reproducible.
import {pathToFileURL} from 'node:url';
import {StageSession,STAGE_STATE} from '../stage-system.js';
import {createRepairLoop} from '../repair-loop.js';
import {PHYSICS,firstRoomHit} from '../tool-physics.js';
import {OUTCOME} from '../repair-system.js';
import {ComboTracker} from '../combo-system.js';
import {scoreStage} from '../score-system.js';
import {workshopReward} from '../workshop-reward.js';
import {BASE_EFFECTS,EFFECT_LIMITS} from '../blessing-catalog.js';
const seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
export const PROFILES=Object.freeze({
 novice:Object.freeze({stride:150,error:.20}),
 regular:Object.freeze({stride:75,error:.07}),
 expert:Object.freeze({stride:40,error:0}),
 idle:Object.freeze({stride:0,error:0})
});
function throwTool(l,rng,profile){
 const {visitors,repairs,physics:p}=l,committed=new Map();
 for(const f of p.flights){
  const hit=firstRoomHit(f.x,f.y,f.x+f.vx*(PHYSICS.flightLife-f.age),f.y+f.vy*(PHYSICS.flightLife-f.age));
  if(hit&&repairs.preview(hit.room.id,f.type)===OUTCOME.correct)committed.set(hit.room.id,(committed.get(hit.room.id)||0)+(f.effect==='precision'?2:1));
 }
 const orders=visitors.activeVisitors.filter(v=>v.state==='waiting'&&v.patience>1&&repairs.progress(v.room.id)+(committed.get(v.room.id)||0)<3)
  .sort((a,b)=>repairs.progress(b.room.id)-repairs.progress(a.room.id)||a.patience-b.patience);
 for(const v of orders){
  const candidates=p.bodies.filter(b=>b.state==='tray'&&b.type===v.item.tool);
  const b=(v.commission&&!repairs.sealed(v.room.id)?candidates.find(b=>b.effect==='seal'):candidates.find(b=>b.effect!=='seal'))??candidates[0];
  if(!b)continue;
  const r=v.room,dx=r.x+r.w/2-b.x,dy=r.y+r.h/2-b.y;
  if(firstRoomHit(b.x,b.y,b.x+dx,b.y+dy)?.room.id!==r.id)continue;
  if(p.holdAt(b.x,b.y)?.id!==b.id){p.cancel();continue;}
  if(rng()<profile.error){
   // A deliberate swipe out of the room plane represents a missed aim.
   return !!p.release(100,15,650);
  }
  return !!p.release(dx,dy,800);
 }
 return false;
}
export function simulate({ordinal=1,seed=1,skill='regular',boosted=false,roomMultipliers=false,forecast=false,assist=false}={}){
 const profile=PROFILES[skill];if(!profile)throw Error('invalid profile');
 const stage=new StageSession();stage.round=Math.floor((ordinal-1)/5)+1;stage.index=(ordinal-1)%5;stage.start();
 const combo=new ComboTracker();combo.beginStage(ordinal);const rng=seeded(seed^0x52ac98);
 let feverStarts=0,feverSeconds=0,active=0,throws=0,noReady=0,maxBlocked=0,blocked=0,maxNoWaiting=0,noWaiting=0;
 const l=createRepairLoop({difficulty:stage.difficulty,stageOrdinal:ordinal,blessings:boosted?EFFECT_LIMITS:BASE_EFFECTS,random:seeded(seed),specialTools:true,roomMultipliers,forecast,assist,
  onFever:e=>{if(e.kind==='start')feverStarts++;},
  onRepair:e=>{combo.record(ordinal,e);if(e.outcome===OUTCOME.complete&&!stage.award(e.visitorId))throw Error('award rejected');}});
 let n=0;
 while(stage.state===STAGE_STATE.running&&n<120*800){
  const dt=stage.slice(PHYSICS.step);l.advance(dt);stage.advance(dt,l.repairs.stats);active+=dt;n++;
  if(l.fever.active)feverSeconds+=dt;
  if(stage.state===STAGE_STATE.running&&profile.stride&&n%profile.stride===0){if(throwTool(l,rng,profile))throws++;else noReady++;}
  const waiting=l.visitors.activeVisitors.filter(v=>v.state==='waiting'),actionable=waiting.some(v=>l.physics.bodies.some(b=>b.type===v.item.tool&&b.state==='tray'));
  blocked=l.physics.bodies.length===6&&waiting.length&&!actionable?blocked+dt:0;maxBlocked=Math.max(maxBlocked,blocked);
  noWaiting=waiting.length?0:noWaiting+dt;maxNoWaiting=Math.max(maxNoWaiting,noWaiting);
  if(l.physics.bodies.length>6||l.visitors.visitors.length>12)throw Error('capacity');
 }
 if(stage.state!==STAGE_STATE.results)throw Error('stage exceeded 800s');
 const score=scoreStage(stage.lastResult,combo.endStage(ordinal));
 if(!score||stage.bonus!==score.completed*2)throw Error('score / award invariant');
 const reward=workshopReward({...score,token:ordinal});
 l.close();
 return {ordinal,seed,skill,boosted,seconds:+active.toFixed(2),completed:score.completed,correct:score.correct,errors:score.errors,accuracy:score.accuracy,rank:score.rank,score:score.total,roomBonus:score.roomHitBonus+score.roomRepairBonus,reward,feverStarts,feverShare:+(feverSeconds/active).toFixed(3),throws,noReady,maxBlocked:+maxBlocked.toFixed(2),maxNoWaiting:+maxNoWaiting.toFixed(2),precision:score.precisionPips,royals:score.royalCompleted,seals:score.royalSeals};
}
export function matrix(options={}){
 const rows=[];
 for(const skill of ['novice','regular','expert'])for(const ordinal of [1,3,6,12,25])for(const seed of [213,4420,891])rows.push(simulate({ordinal,seed,skill,boosted:ordinal>=12,...options}));
 for(const ordinal of [1,3,6,9,12,25])for(const seed of [4420,891])rows.push(simulate({ordinal,seed,skill:'expert',boosted:true,...options}));
 rows.push(simulate({skill:'idle',...options}));
 return rows;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(JSON.stringify(matrix(),null,2));
