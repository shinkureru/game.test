import {VisitorFlow} from './visitors.js?v=0.12.3';
import {RepairSystem} from './repair-system.js?v=0.12.3';
import {ToolPhysics} from './tool-physics.js?v=0.11.2';
import {SupplyDirector} from './supply-director.js?v=0.11.2';

// The same per-stage composition is used by browser gameplay and stress tests.
// All actions are deterministic under an injected random generator and dt.
export function createRepairLoop({difficulty={},random=Math.random,onVisitor=()=>{},onRepair=()=>{},onExchange=()=>{}}={}){
  let director,repairs;
  const visitors=new VisitorFlow({random,arrivalSpeed:difficulty.arrivalSpeed,respawnScale:difficulty.respawnScale,
    nextItem:context=>director.nextItem(context),onEvent:e=>{repairs?.onVisitorEvent(e);onVisitor(e);}});
  repairs=new RepairSystem(visitors,{onEvent:onRepair});
  const physics=new ToolPhysics({random,spawnInterval:difficulty.spawnInterval,
    chooseType:(_bodies,rng)=>director.chooseType(rng),onResult:result=>repairs.resolve(result)});
  director=new SupplyDirector(visitors,repairs,physics,{random,demandWeight:difficulty.demandWeight,onExchange});
  visitors.prime();
  return {visitors,repairs,physics,director,advance(dt){visitors.advance(dt);physics.advance(dt);director.advance(dt);}};
}
