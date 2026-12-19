import test from 'node:test';
import assert from 'node:assert/strict';
import {SpecialToolDirector,SPECIAL_TOOL_LIMIT,ROYAL_SEAL_SCORE} from '../special-tools.js';
import {ITEM_BY_ID} from '../items.js';
import {commissionFor} from '../royal-catalog.js';
import {RepairSystem,OUTCOME} from '../repair-system.js';
import {ToolPhysics,PHYSICS} from '../tool-physics.js';
import {createRepairLoop} from '../repair-loop.js';
import {StageSession} from '../stage-system.js';
import {scoreStage} from '../score-system.js';
import {ComboTracker} from '../combo-system.js';
import {EFFECT_LIMITS} from '../blessing-catalog.js';
function fixture(royal=false){
 const order={id:1,item:ITEM_BY_ID.armor,special:royal?'messenger':null,commission:royal?commissionFor('armor'):null};
 let waiting=true,completed=0;const flow={get:()=>order,waitingOrder:()=>waiting?order:null,complete:()=>{waiting=false;completed++;return true;}};
 const repair=new RepairSystem(flow,{specialTools:true});let id=0;
 return {repair,order,hit:(effect,type='hammer',kind='hit')=>repair.resolve({id:++id,type,effect,kind,roomId:'forge'}),get completed(){return completed;}};
}
test('precision applies one pip on an actual correct projectile, no extra combo or duplicate completion',()=>{
 const f=fixture();const one=f.hit('precision');assert.equal(one.points,2);assert.equal(one.effectApplied,'precision');
 assert.equal(f.repair.stats.correct,1);assert.equal(f.repair.stats.precisionPips,1);assert.equal(f.repair.resolve(one),null);
 const two=f.hit('precision');assert.equal(two.points,3);assert.equal(two.effectApplied,null);assert.equal(two.outcome,OUTCOME.complete);
 assert.equal(f.completed,1);assert.equal(f.repair.stats.precisionPips,1);
 const late=f.hit('precision');assert.equal(late.outcome,OUTCOME.unavailable);
 const s=new StageSession(),combo=new ComboTracker();s.start();combo.beginStage(1);combo.record(1,one);combo.record(1,two);combo.record(1,late);assert(s.award(two.visitorId));assert(!s.award(two.visitorId));s.advance(32,f.repair.stats);
 const score=scoreStage(s.lastResult,combo.endStage(1));assert(score);assert.equal(score.correct,2);assert.equal(score.completed,1);assert.equal(score.precisionPips,1);assert.equal(score.bonus,2);
});
test('wrong, missed, unavailable or stale results cannot trigger any effect',()=>{
 const f=fixture();assert.equal(f.hit('precision','awl').effectApplied,null);assert.equal(f.hit('supply','hammer','miss').effectApplied,null);
 assert.equal(f.hit('seal').effectApplied,null);f.repair.close();assert.equal(f.hit('precision'),null);
 assert.equal(f.repair.stats.correct,1);assert.equal(f.repair.stats.precisionPips,0);assert.equal(f.repair.stats.supplyTokens,0);
});
test('royal seal awards only on completion of a marked order, no multiplier or extra time',()=>{
 for(const royal of [false,true]){
  const f=fixture(royal);const e=[f.hit(null),f.hit(null),f.hit('seal')];assert.equal(e[2].effectApplied,royal?'seal':null);
  const combo=new ComboTracker();combo.beginStage(1);for(const hit of e)combo.record(1,hit);
  const snap={...f.repair.stats,bonus:2,feverHitBonus:300,feverRepairBonus:royal?500:250,blessings:EFFECT_LIMITS};
  const c=combo.endStage(1),score=scoreStage(snap,c);assert(score);assert.equal(score.royalSealBonus,royal?ROYAL_SEAL_SCORE:0);
  assert.equal(score.total-scoreStage({...snap,royalSeals:0},c).total,royal?ROYAL_SEAL_SCORE:0);
  assert.equal(scoreStage({...snap,royalSeals:2},c),null);assert.equal(scoreStage({...snap,precisionPips:5},c),null);
 }
 const f=fixture(true);assert.equal(f.hit('seal').effectApplied,'seal');assert.equal(f.repair.stats.royalSeals,0);
 assert(f.repair.sealed('forge'));f.hit(null);assert(f.hit(null).royalSealAwarded);assert.equal(f.repair.stats.royalSeals,1);
 const abandoned=fixture(true);abandoned.hit('seal');abandoned.repair.onVisitorEvent({kind:'abandoned',roomId:'forge',visitorId:1});assert(!abandoned.repair.sealed('forge'));assert.equal(abandoned.repair.stats.royalSeals,0);
});
test('at most one special in tray or flight, four issued per stage, seal only with matching royal demand',()=>{
 const physics={bodies:[],flights:[]},flow={activeVisitors:[]};
 const d=new SpecialToolDirector({random:()=>0,flow,physics});
 for(let i=0;i<SPECIAL_TOOL_LIMIT-1;i++){
  assert.equal(d.select('hammer'),'precision');physics.bodies.push({effect:'precision'});assert.equal(d.select('hammer'),null);
  physics.bodies.length=0;physics.flights.push({effect:'precision'});assert.equal(d.select('hammer'),null);physics.flights.length=0;
 }
 assert.equal(d.select('hammer'),null);
 flow.activeVisitors=[{state:'waiting',commission:commissionFor('armor'),item:ITEM_BY_ID.armor}];
 assert.equal(d.select('hammer'),'seal');assert.equal(d.issued,SPECIAL_TOOL_LIMIT);assert.equal(d.select('hammer'),null);
 const draws=[0,.99,0,.99];const seal=new SpecialToolDirector({random:()=>draws.shift(),flow,physics});
 flow.activeVisitors=[{state:'waiting',commission:commissionFor('armor'),item:ITEM_BY_ID.armor}];
 assert.equal(seal.select('awl'),'supply');assert.equal(seal.select('hammer'),'seal');assert.equal(seal.select('hammer'),'supply');
});
test('actual physics preserves metadata across cancel, release, and swept impact; exchange protects special stock',()=>{
 const hits=[],p=new ToolPhysics({random:()=>.5,chooseEffect:()=>'precision',onResult:e=>hits.push(e)});
 const b=p.spawn('hammer');assert(b);for(let i=0;i<90;i++)p.advance(PHYSICS.step);assert.equal(b.state,'tray');
 assert.equal(p.holdAt(b.x,b.y),b);p.cancel();assert.equal(b.effect,'precision');
 for(let i=0;i<100;i++)p.advance(PHYSICS.step);assert.equal(p.bodies.length,6);assert.equal(p.exchange(b.id,'awl'),null);
 assert.equal(p.holdAt(b.x,b.y),b);const room=p.rooms[0];assert.equal(p.release(room.x+room.w/2-b.x,room.y+room.h/2-b.y,700).effect,'precision');
 for(let i=0;i<150;i++)p.advance(PHYSICS.step);assert.equal(hits.length,1);assert.equal(hits[0].effect,'precision');assert.equal(hits[0].roomId,room.id);
});
test('supply effect queues exactly one normal refill priority and old stages close',()=>{
 const l=createRepairLoop({specialTools:true,random:()=>.5});
 l.advance(.1);const v=l.visitors.activeVisitors[0];v.state='waiting';
 const result=l.repairs.resolve({id:100,type:v.item.tool,kind:'hit',roomId:v.room.id,effect:'supply'});
 assert.equal(result.effectApplied,'supply');assert(l.director.priority);
 const stock=l.physics.bodies.length,clock=l.physics.spawnClock;l.director.chooseType();assert(!l.director.priority);
 assert.equal(l.physics.bodies.length,stock);assert.equal(l.physics.spawnClock,clock);
 l.close();assert.equal(l.repairs.resolve({id:101,type:v.item.tool,kind:'hit',roomId:v.room.id,effect:'precision'}),null);
 l.advance(.1);assert.equal(l.physics.spawnClock,clock);
});
test('issued royal seal travels through real physics and adds flat 150 under active FEVER and blessings',()=>{
 const events=[],stage=new StageSession(),combo=new ComboTracker();stage.start();combo.beginStage(1);
 const l=createRepairLoop({specialTools:true,blessings:EFFECT_LIMITS,random:()=>.5,onRepair:e=>{
  events.push(e);combo.record(1,e);if(e.outcome===OUTCOME.complete)assert(stage.award(e.visitorId));
 }});
 const v=l.visitors.get('forge'),p=l.physics;v.item=ITEM_BY_ID.armor;v.special={id:'knight'};v.commission=commissionFor('armor');v.state='waiting';
 for(let i=0;i<5;i++)l.fever.complete();assert(l.fever.active);
 function fire(b){
  assert.equal(p.holdAt(b.x,b.y),b);
  assert(p.release(v.room.x+v.room.w/2-b.x,v.room.y+v.room.h/2-b.y,800));
  for(let i=0;i<90;i++)p.advance(PHYSICS.step);
 }
 // Isolate the order for this real swept-flight fixture. No automatic spawns.
 p.spawnInterval=100;
 fire(p.bodies.find(b=>b.type==='hammer'));
 const normal=p.spawn('hammer',{specialEligible:false});for(let i=0;i<90;i++)p.advance(PHYSICS.step);fire(normal);
 assert.equal(l.repairs.progress('forge'),2);
 l.specialDirector.random=()=>0;const seal=p.spawn('hammer');assert.equal(seal.effect,'seal');
 for(let i=0;i<90;i++)p.advance(PHYSICS.step);fire(seal);
 assert.equal(events.at(-1).effectApplied,'seal');assert.equal(l.repairs.stats.royalSeals,1);assert.equal(l.repairs.stats.correct,3);
 assert(stage.advance(32,l.repairs.stats));const result=scoreStage(stage.lastResult,combo.endStage(1));
 assert(result);assert.equal(result.royalSealBonus,150);assert.equal(result.feverHitBonus,300);assert.equal(result.feverRepairBonus,500);assert.equal(result.bonus,2);l.close();
});
