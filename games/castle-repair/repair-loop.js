import {newRoomLedger,recordRoomEvent} from './room-score.js';
import {SpecialToolDirector} from './special-tools.js?v=0.14.6';
import {BASE_EFFECTS,validEffects} from './blessing-catalog.js?v=0.13.0';
import {VisitorFlow} from './visitors.js?v=0.21-layout';
import {stageEventRule} from './stage-event-rules.js?v=0.18.0';
import {FeverSystem} from './fever-system.js?v=0.13.1';
import {RepairSystem} from './repair-system.js?v=0.14.6';
import {ToolPhysics} from './tool-physics.js?v=0.21-pick-badge';
import {SupplyDirector} from './supply-director.js?v=0.21-next-feedback';

// The same per-stage composition is used by browser gameplay and stress tests.
// All actions are deterministic under an injected random generator and dt.
export function createRepairLoop({difficulty={},stageOrdinal=1,blessings=BASE_EFFECTS,random=Math.random,specialTools=false,roomMultipliers=false,assist=false,forecast=false,onVisitor=()=>{},onRepair=()=>{},onExchange=()=>{},onFever=()=>{}}={}){
  if(!validEffects(blessings))throw new TypeError('Invalid blessing effects');
  const effects=Object.freeze({...blessings}),eventRule=stageEventRule(stageOrdinal);
  let director,repairs,specialDirector,closed=false;
  const fever=new FeverSystem({onEvent:onFever,duration:8+effects.feverDuration,gap:5+effects.feverGap});
  const visitors=new VisitorFlow({random,arrivalSpeed:(difficulty.arrivalSpeed??1)*(1+effects.arrival/100)*eventRule.movementScale,respawnScale:(difficulty.respawnScale??1)*eventRule.arrivalIntervalScale,specialChance:eventRule.specialChance,patienceSeconds:10+effects.patience,
    nextItem:context=>director.nextItem(context),onEvent:e=>{repairs?.onVisitorEvent(e);onVisitor(e);}});
  repairs=new RepairSystem(visitors,{specialTools,onEvent:event=>{
    // Report whether a visible reservation actually changed, not merely
    // whether the special tool earned its normal priority token.
    const nextChanged=event.effectApplied==='supply'&&director.requestPriority();
    if(roomMultipliers)recordRoomEvent(repairs.stats.roomLedger,event);
    const boosted=fever.active;
    if(boosted&&(event.outcome==='correct'||event.outcome==='complete'))repairs.stats.feverHitBonus+=100;
    if(event.outcome==='complete'){
      if(boosted)repairs.stats.feverRepairBonus+=event.special?500:250;
      fever.complete();
    }
    onRepair(event,nextChanged);
  }});
  Object.assign(repairs.stats,{feverHitBonus:0,feverRepairBonus:0,blessings:effects});
  if(roomMultipliers)repairs.stats.roomLedger=newRoomLedger();
  const physics=new ToolPhysics({random,assist,spawnInterval:Math.max(.70,(difficulty.spawnInterval??.8)-(effects.supply+eventRule.supplyMs)/1000),
    chooseType:(_bodies,rng)=>director.chooseType(rng),onScheduledSpawn:type=>director.scheduledSpawn(type),chooseEffect:type=>specialDirector?.select(type),onResult:result=>repairs.resolve(result)});
  director=new SupplyDirector(visitors,repairs,physics,{random,demandWeight:difficulty.demandWeight,forecast,onExchange});
  if(specialTools)specialDirector=new SpecialToolDirector({random,flow:visitors,physics});
  const baseInterval=physics.spawnInterval;
  visitors.prime();director.primeForecast();
  return {visitors,repairs,physics,director,fever,specialDirector,eventRule,close(){closed=true;repairs.close();physics.cancel();physics.flights.length=0;},advance(dt,profile){if(closed)return;let t=profile?performance.now():0;const mark=key=>{if(profile){const n=performance.now();profile[key]+=n-t;t=n;}};fever.advance(dt);physics.spawnInterval=fever.interval(baseInterval);mark('fever');visitors.advance(dt);mark('npc');physics.advance(dt);mark('collision');director.advance(dt);mark('supply');}};
}
