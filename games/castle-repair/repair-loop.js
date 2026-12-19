import {VisitorFlow} from './visitors.js?v=0.12.4';
import {FeverSystem} from './fever-system.js?v=0.12.5';
import {RepairSystem} from './repair-system.js?v=0.12.4';
import {ToolPhysics} from './tool-physics.js?v=0.11.2';
import {SupplyDirector} from './supply-director.js?v=0.11.2';

// The same per-stage composition is used by browser gameplay and stress tests.
// All actions are deterministic under an injected random generator and dt.
export function createRepairLoop({difficulty={},random=Math.random,onVisitor=()=>{},onRepair=()=>{},onExchange=()=>{},onFever=()=>{}}={}){
  let director,repairs;
  const fever=new FeverSystem({onEvent:onFever});
  const visitors=new VisitorFlow({random,arrivalSpeed:difficulty.arrivalSpeed,respawnScale:difficulty.respawnScale,
    nextItem:context=>director.nextItem(context),onEvent:e=>{repairs?.onVisitorEvent(e);onVisitor(e);}});
  repairs=new RepairSystem(visitors,{onEvent:event=>{
    const boosted=fever.active;
    if(boosted&&(event.outcome==='correct'||event.outcome==='complete'))repairs.stats.feverHitBonus+=100;
    if(event.outcome==='complete'){
      if(boosted)repairs.stats.feverRepairBonus+=event.special?500:250;
      fever.complete();
    }
    onRepair(event);
  }});
  Object.assign(repairs.stats,{feverHitBonus:0,feverRepairBonus:0});
  const physics=new ToolPhysics({random,spawnInterval:difficulty.spawnInterval,
    chooseType:(_bodies,rng)=>director.chooseType(rng),onResult:result=>repairs.resolve(result)});
  director=new SupplyDirector(visitors,repairs,physics,{random,demandWeight:difficulty.demandWeight,onExchange});
  const baseInterval=physics.spawnInterval;
  visitors.prime();
  return {visitors,repairs,physics,director,fever,advance(dt){fever.advance(dt);physics.spawnInterval=fever.interval(baseInterval);visitors.advance(dt);physics.advance(dt);director.advance(dt);}};
}
