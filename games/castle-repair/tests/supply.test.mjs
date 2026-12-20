import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOM_LAYOUT,TOOLS,roomAt} from '../layout.js';
import {ITEM_BY_ID,ITEMS} from '../items.js';
import {createRepairLoop} from '../repair-loop.js';
import {SupplyDirector} from '../supply-director.js';
import {VisitorFlow} from '../visitors.js';
import {RepairSystem,OUTCOME} from '../repair-system.js';
import {ToolPhysics,PHYSICS,firstRoomHit} from '../tool-physics.js';
import {StageSession,STAGE_STATE} from '../stage-system.js';
const seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const run=(loop,seconds)=>{for(let n=0;n<Math.round(seconds*120);n++)loop.advance(1/120);};
const bodyTypes=p=>p.bodies.map(b=>b.type);
function controlled(item=ITEM_BY_ID.armor){
  let repair;const flow=new VisitorFlow({random:seeded(42),nextItem:()=>item,onEvent:e=>repair?.onVisitorEvent(e)});
  repair=new RepairSystem(flow);const p=new ToolPhysics({random:seeded(43),onResult:e=>repair.resolve(e)});
  const exchanges=[],director=new SupplyDirector(flow,repair,p,{random:seeded(44),onExchange:e=>exchanges.push(e)});
  flow.prime();return {flow,repair,p,director,exchanges};
}
function setTray(p,types){
  const slots=[[130,355],[155,355],[180,355],[130,386],[155,386],[180,386]];
  p.bodies=types.map((type,i)=>p.makeBody(type,...slots[i],0,'tray'));p.held=null;
}
test('starting three distinct compatible orders and three queued customers require no initial wait',()=>{
  for(let seed=1;seed<=50;seed++){
    const loop=createRepairLoop({random:seeded(seed)});
    const {visitors,physics,repairs}=loop;
    assert.equal(visitors.activeVisitors.length,3);assert.equal(visitors.queuedVisitors.length,3);assert.equal(visitors.time,0);
    assert.equal(new Set(visitors.activeVisitors.map(v=>v.item.tool)).size,3);
    for(const v of visitors.activeVisitors)assert(physics.bodies.some(b=>b.type===v.item.tool)&&repairs.preview(v.room.id,v.item.tool)===OUTCOME.correct);
  }
});
test('new orders select surplus inventory first; category-local bags expose all five items with no duplicates',()=>{
  const {flow,repair,p,director}=controlled();
  setTray(p,Array(6).fill('awl'));const before=flow.visitors.map(v=>[v.id,v.item.id]);
  const items=Array.from({length:5},()=>director.nextItem({phase:'queue'}));
  assert(items.every(i=>i.tool==='awl'));assert.equal(new Set(items.map(i=>i.id)).size,5);
  assert.deepEqual(flow.visitors.map(v=>[v.id,v.item.id]),before);
  for(const type of TOOLS){
    setTray(p,Array(6).fill(type));
    // Empty forecast for the bag-exhaustion test.
    const f=new VisitorFlow(),r=new RepairSystem(f),d=new SupplyDirector(f,r,p,{random:seeded(10)});
    const bag=Array.from({length:5},()=>d.nextItem());assert.equal(new Set(bag.map(i=>i.id)).size,5);assert(bag.every(i=>i.tool===type&&ITEMS.includes(i)));
  }
});
test('refill prioritizes unavailable current demand over unrelated categories and queued orders',()=>{
  const {p,director}=controlled();
  setTray(p,['needle','awl','mallet']);
  for(let i=0;i<50;i++)assert.equal(director.chooseType(),'hammer');
  setTray(p,['hammer','needle','awl']);
  assert.equal(director.chooseType(),'hammer');
});
test('full incompatible inventory exchanges one idle tool, protects held tool and frozen order, and changes no stats',()=>{
  const {flow,repair,p,director,exchanges}=controlled();setTray(p,['awl','awl','needle','mallet','needle','awl']);
  const before=flow.visitors.map(v=>[v.id,v.item.id]),held=p.bodies[0];assert.equal(p.holdAt(held.x,held.y).id,held.id);
  assert.equal(director.advance(.34),null);const event=director.advance(.02);
  assert(event);assert.equal(event.type,'hammer');assert.equal(p.bodies.length,6);assert.equal(p.held.id,held.id);
  assert.equal(p.bodies.filter(b=>b.state==='entering').length,1);assert.equal(exchanges.length,1);
  assert.deepEqual(flow.visitors.map(v=>[v.id,v.item.id]),before);assert.deepEqual(repair.stats,{correct:0,wrong:0,unavailable:0,miss:0,completed:0,abandoned:0,specialCompleted:0});
  assert.equal(director.advance(5),null);assert.equal(exchanges.length,1);
  for(let i=0;i<60;i++)p.advance(1/120);assert(p.bodies.some(b=>b.type==='hammer'&&b.state==='tray'));
  assert.equal(director.advance(5),null);
});
test('no unnecessary exchange while valid tool is held, entering, or waiting on a correctly aimed flight',()=>{
  const {flow,repair,p,director}=controlled();
  setTray(p,['hammer','needle','awl','mallet','awl','needle']);let b=p.bodies[0];p.holdAt(b.x,b.y);
  assert.equal(director.advance(2),null);p.cancel();b.state='entering';assert.equal(director.advance(2),null);
  setTray(p,Array(6).fill('awl'));
  // One outstanding hit per active order, already on a correct flight path.
  for(const r of ROOM_LAYOUT){
    for(let i=0;i<2;i++)repair.resolve({kind:'hit',id:p.nextId++,type:'hammer',roomId:r.id});
    const x=150,y=365,dx=r.x+r.w/2-x,dy=r.y+r.h/2-y,len=Math.hypot(dx,dy);
    p.flights.push({id:p.nextId++,type:'hammer',x,y,vx:dx/len*500,vy:dy/len*500,age:0,angle:0,spin:0,trail:[]});
  }
  const snap=director.snapshot();assert.equal(snap.credit.hammer,3);assert.equal(snap.waiting.hammer,0);assert.equal(director.advance(2),null);
  // An incorrectly aimed flight is not inventory credit.
  p.flights[0].vx=500;p.flights[0].vy=0;assert.equal(director.snapshot().credit.hammer,2);
  assert(director.advance(.36));assert(bodyTypes(p).includes('hammer'));
});
test('supply director respects full capacity, no room or tool mutation while paused and reset provides fresh orders',()=>{
  const l=createRepairLoop({random:seeded(456)});
  const ids=l.visitors.visitors.map(v=>v.id),time=l.visitors.time;
  const snap=JSON.stringify(l.director.snapshot());assert.equal(time,0);
  assert.deepEqual(l.visitors.visitors.map(v=>v.id),ids);assert.equal(JSON.stringify(l.director.snapshot()),snap);
  run(l,8);assert.equal(l.visitors.visitors.length,12);assert(l.physics.bodies.length<=6);
  const fresh=createRepairLoop({random:seeded(456)});
  assert.equal(fresh.visitors.time,0);assert.deepEqual(fresh.visitors.visitors.map(v=>v.id),ids);assert.equal(fresh.physics.flights.length,0);assert.equal(fresh.repairs.stats.correct,0);
});
function smartThrow(loop){
  const {visitors,repairs,physics:p}=loop,committed=new Map();
  for(const f of p.flights){
    const hit=firstRoomHit(f.x,f.y,f.x+f.vx*(PHYSICS.flightLife-f.age),f.y+f.vy*(PHYSICS.flightLife-f.age));
    if(hit&&repairs.preview(hit.room.id,f.type)===OUTCOME.correct)committed.set(hit.room.id,(committed.get(hit.room.id)||0)+(f.effect==='precision'?2:1));
  }
  const orders=visitors.activeVisitors.filter(v=>v.state==='waiting'&&v.patience>1&&repairs.progress(v.room.id)+(committed.get(v.room.id)||0)<3)
    .sort((a,b)=>repairs.progress(b.room.id)-repairs.progress(a.room.id));
  for(const v of orders){
    const candidates=p.bodies.filter(b=>b.state==='tray'&&b.type===v.item.tool);
    const b=(v.commission&&!repairs.sealed(v.room.id)?candidates.find(b=>b.effect==='seal'):candidates.find(b=>b.effect!=='seal'))??candidates[0];if(!b)continue;
    const r=v.room,dx=r.x+r.w/2-b.x,dy=r.y+r.h/2-b.y;
    if(firstRoomHit(b.x,b.y,b.x+dx,b.y+dy)?.room.id!==r.id)continue;
    if(p.holdAt(b.x,b.y)?.id===b.id)return !!p.release(dx,dy,800);
    p.cancel();
  }
  return false;
}
test('100 full stages with 1–3 attempts/s: real flights, no forced misses, bounded customer and tool inventory, all stages terminate',t=>{
  const s=new StageSession(),random=seeded(597),groups={1:{stages:0,hits:0,completed:0,seconds:0},2:{stages:0,hits:0,completed:0,seconds:0},3:{stages:0,hits:0,completed:0,seconds:0}};
  let maxFullBlocked=0,maxNoWaiting=0,maxStage=0,exchanges=0,maxPeople=0;
  for(let index=0;index<100;index++){
    const rate=index%3+1,d=s.difficulty;assert(s.start());
    const l=createRepairLoop({difficulty:d,random,onRepair:e=>{if(e.outcome===OUTCOME.complete)assert(s.award(e.visitorId));}});
    let n=0,blocked=0,noWaiting=0;const stride=120/rate;
    while(s.state===STAGE_STATE.running&&n<120*340){
      const dt=s.slice(PHYSICS.step);l.advance(dt);s.advance(dt,l.repairs.stats);n++;
      if(s.state===STAGE_STATE.running&&n%stride===0)smartThrow(l);
      const p=l.physics,waiting=l.visitors.activeVisitors.filter(v=>v.state==='waiting');
      const actionable=waiting.some(v=>p.bodies.some(b=>b.state==='tray'&&b.type===v.item.tool));
      blocked=p.bodies.length===6&&waiting.length&&!actionable?blocked+dt:0;
      noWaiting=!waiting.length?noWaiting+dt:0;
      maxFullBlocked=Math.max(maxFullBlocked,blocked);maxNoWaiting=Math.max(maxNoWaiting,noWaiting);
      assert(p.bodies.length<=6);assert(l.visitors.visitors.length<=12);
      maxPeople=Math.max(maxPeople,l.visitors.visitors.length);
      if(n%12===0){
        const inside=new Set();for(const v of l.visitors.visitors){const actual=roomAt(v.x,v.y);if(actual){assert.equal(actual.id,v.room.id);assert(!inside.has(actual.id));inside.add(actual.id);}}
      }
    }
    assert.equal(s.state,STAGE_STATE.results,'finite stage even when skilled');
    const stats=l.repairs.stats;assert.equal(stats.wrong+stats.miss+stats.unavailable,0);assert(stats.completed>0);
    assert.equal(s.lastResult.bonus,stats.completed*2);assert.equal(s.lastResult.correct,stats.correct);
    const g=groups[rate];g.stages++;g.hits+=stats.correct;g.completed+=stats.completed;g.seconds+=n/120;maxStage=Math.max(maxStage,n/120);exchanges+=l.director.exchanges;
    assert(s.next());
  }
  // Full and waiting but no selectable matching tool cannot persist.
  assert(maxFullBlocked<1.8,'bounded full-tray stalls');assert(maxNoWaiting<1.4,'queued rooms refill promptly');
  t.diagnostic(JSON.stringify({groups,maxStage,maxFullBlocked,maxNoWaiting,exchanges,maxPeople}));
});

import {BlessingRun} from '../blessing-system.js';
import {EFFECT_LIMITS} from '../blessing-catalog.js';
test('24 live-flight boosted stages including all-effects upper envelope terminate and maintain room/stock bounds',t=>{
 const random=seeded(891),stage=new StageSession(),run=new BlessingRun({random});
 let maxStage=0,maxFullBlocked=0,maxNoWaiting=0,completed=0;
 for(let index=0;index<24;index++){
  const effects=index<12?run.effects:EFFECT_LIMITS;
  assert(stage.start());const l=createRepairLoop({random,difficulty:stage.difficulty,blessings:effects,
    onRepair:e=>{if(e.outcome===OUTCOME.complete)assert(stage.award(e.visitorId));}});
  let n=0,blocked=0,noWaiting=0;const stride=120/(index%3+1);
  while(stage.state===STAGE_STATE.running&&n<120*800){
   const dt=stage.slice(PHYSICS.step);l.advance(dt);stage.advance(dt,l.repairs.stats);n++;
   if(stage.state===STAGE_STATE.running&&n%stride===0)smartThrow(l);
   const p=l.physics,waiting=l.visitors.activeVisitors.filter(v=>v.state==='waiting');
   const actionable=waiting.some(v=>p.bodies.some(b=>b.state==='tray'&&b.type===v.item.tool));
   blocked=p.bodies.length===6&&waiting.length&&!actionable?blocked+dt:0;noWaiting=!waiting.length?noWaiting+dt:0;
   maxFullBlocked=Math.max(maxFullBlocked,blocked);maxNoWaiting=Math.max(maxNoWaiting,noWaiting);
   assert(p.spawnInterval>=.70);assert(p.bodies.length<=6);assert(l.visitors.visitors.length<=12);
   if(n%12===0){const inside=new Set();for(const v of l.visitors.visitors){const actual=roomAt(v.x,v.y);if(actual){assert.equal(actual.id,v.room.id);assert(!inside.has(actual.id));inside.add(actual.id);}}}
  }
  assert.equal(stage.state,STAGE_STATE.results,'boosted stage terminates');
  const stats=l.repairs.stats;assert.equal(stats.wrong+stats.miss+stats.unavailable,0);assert(stats.completed>0);
  assert.equal(stage.lastResult.bonus,stats.completed*2);assert.equal(stage.lastResult.correct,stats.correct);
  completed+=stats.completed;maxStage=Math.max(maxStage,n/120);
  const offer=run.open(index+1);if(offer)assert(run.choose(index+1,offer.choices[0].id));assert(stage.next());
 }
 assert(run.full);assert(maxFullBlocked<1.8);assert(maxNoWaiting<1.4);
 t.diagnostic(JSON.stringify({stages:24,completed,maxStage,maxFullBlocked,maxNoWaiting}));
});

import {SPECIAL_TOOL_LIMIT} from '../special-tools.js';
import {ComboTracker} from '../combo-system.js';
import {scoreStage} from '../score-system.js';
test('24 special-tool stages with all rotating event rules, maximum blessings, real flights and sealed score invariants',t=>{
 const random=seeded(4420),stage=new StageSession(),combo=new ComboTracker();
 let maximum=0,issued=0,precision=0,royals=0,seals=0,supply=0,done=0,errors=0;
 for(let index=0;index<24;index++){
  stage.start();combo.beginStage(index+1);
  const l=createRepairLoop({random,difficulty:stage.difficulty,stageOrdinal:index+1,blessings:EFFECT_LIMITS,specialTools:true,onRepair:e=>{
   combo.record(index+1,e);if(e.outcome===OUTCOME.complete)assert(stage.award(e.visitorId));
  }});
  let n=0;
  while(stage.state===STAGE_STATE.running&&n<120*800){
   const dt=stage.slice(PHYSICS.step);l.advance(dt);stage.advance(dt,l.repairs.stats);n++;
   if(stage.state===STAGE_STATE.running&&n%40===0)smartThrow(l);
   assert(l.physics.spawnInterval>=.70);assert(l.physics.bodies.length<=6);assert(l.visitors.visitors.length<=12);
   assert([...l.physics.bodies,...l.physics.flights].filter(b=>b.effect).length<=1);
   assert(l.specialDirector.issued<=SPECIAL_TOOL_LIMIT);assert(l.visitors.visitors.filter(v=>v.special).length<=1);assert(l.visitors.arrivalInterval>=.55);
   if(n%12===0){const inside=new Set();for(const v of l.visitors.visitors){const room=roomAt(v.x,v.y);if(room){assert.equal(room.id,v.room.id);assert(!inside.has(room.id));inside.add(room.id);}}}
  }
  assert.equal(stage.state,STAGE_STATE.results);l.close();const stats=l.repairs.stats,score=scoreStage(stage.lastResult,combo.endStage(index+1));assert(score);
  assert.equal(stage.lastResult.bonus,stats.completed*2);assert(stats.completed>0);assert(stats.precisionPips+stats.royalSeals+stats.supplyTokens<=l.specialDirector.issued);
  maximum=Math.max(maximum,n/120);issued+=l.specialDirector.issued;precision+=stats.precisionPips;royals+=stats.royalCompleted;seals+=stats.royalSeals;supply+=stats.supplyTokens;done+=stats.completed;errors+=score.errors;
  stage.next();
 }
 assert(precision>0&&supply>0&&royals>0&&seals>0);assert.equal(errors,0);t.diagnostic(JSON.stringify({stages:24,maximum,issued,precision,royals,seals,supply,done,errors}));
});
