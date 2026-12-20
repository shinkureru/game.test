import test from 'node:test';
import assert from 'node:assert/strict';
import {EVENT_RULES,stageEventRule,eventRuleForId} from '../stage-event-rules.js';
import {STAGE_EVENTS} from '../event-catalog.js';
import {createRepairLoop} from '../repair-loop.js';
import {EFFECT_LIMITS} from '../blessing-catalog.js';
import {VisitorFlow,PATIENCE_SECONDS} from '../visitors.js';
import {ITEM_BY_ID} from '../items.js';
import {stageDifficulty} from '../stage-system.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' != '+b);
const loop=(stageOrdinal,difficulty={},blessings=undefined)=>createRepairLoop({stageOrdinal,difficulty,blessings,random:()=>.42,specialTools:true});

test('event rules derive only from stage ordinal, rotate across five-stage rounds, and never stack',()=>{
 assert.deepEqual(EVENT_RULES.map(r=>r.id),STAGE_EVENTS.map(e=>e.id));
 for(let ordinal=1;ordinal<=100;ordinal++){
  const r=stageEventRule(ordinal);
  assert.equal(r.id,ordinal%3===0?EVENT_RULES[(ordinal/3-1)%4].id:null);
  assert(Object.isFrozen(r));
  const changes=[r.specialChance!==.08,r.supplyMs!==0,r.movementScale!==1,r.arrivalIntervalScale!==1].filter(Boolean);
  assert.equal(changes.length,ordinal%3===0?1:0);
 }
 assert.equal(eventRuleForId('unknown').id,null);
 for(const value of [0,-1,1.2,NaN,Infinity,'3'])assert.throws(()=>stageEventRule(value),RangeError);
 assert.throws(()=>createRepairLoop({stageOrdinal:0}),RangeError);
});
test('composed modifiers alter the intended subsystem only, and normal stages reset',()=>{
 const difficulty={spawnInterval:.86,arrivalSpeed:1.2,respawnScale:.95};
 const baseline=loop(1,difficulty),ordinary=loop(2,difficulty),royal=loop(3,difficulty),guild=loop(6,difficulty),night=loop(9,difficulty),market=loop(12,difficulty),next=loop(13,difficulty);
 const snapshot=l=>[l.visitors.specialChance,l.physics.spawnInterval,l.visitors.arrivalSpeed,l.visitors.arrivalInterval,l.visitors.patienceSeconds];
 assert.deepEqual(snapshot(ordinary),snapshot(baseline));assert.deepEqual(snapshot(next),snapshot(baseline));
 const [chance,refill,speed,arrivals,patience]=snapshot(baseline);
 assert.deepEqual(snapshot(royal),[.16,refill,speed,arrivals,patience]);
 close(guild.physics.spawnInterval,refill-.045);assert.deepEqual(snapshot(guild).filter((_,i)=>i!==1),[chance,speed,arrivals,patience]);
 close(night.visitors.arrivalSpeed,speed*1.12);assert.deepEqual(snapshot(night).filter((_,i)=>i!==2),[chance,refill,arrivals,patience]);
 close(market.visitors.arrivalInterval,arrivals*.85);assert.deepEqual(snapshot(market).filter((_,i)=>i!==3),[chance,refill,speed,patience]);
 for(const l of [baseline,ordinary,royal,guild,night,market,next]){
  assert.equal(l.visitors.patienceSeconds,PATIENCE_SECONDS);
  assert.equal(l.visitors.activeVisitors.length,3);
  assert.equal(l.repairs.stats.completed,0);
  assert(l.physics.bodies.length<=6);l.close();
 }
});
test('special chance genuinely changes arrival selection while protecting single special cap',()=>{
 const make=chance=>new VisitorFlow({random:()=>.12,nextItem:()=>ITEM_BY_ID.armor,specialChance:chance});
 const plain=make(stageEventRule(1).specialChance),royal=make(stageEventRule(3).specialChance);
 plain.prime();royal.prime();
 assert.equal(plain.spawn('forge').special,null);
 assert.equal(royal.spawn('forge').special.id,'knight');
 assert.equal(royal.spawn('cloth').special,null);
 assert.equal(royal.visitors.filter(v=>v.special).length,1);
 assert.equal(make(100).specialChance,.16);assert.equal(make(NaN).specialChance,.08);
});
test('maximum difficulty, blessings and FEVER keep refill and arrival floors; no bonus patience changes',()=>{
 for(let ordinal=1;ordinal<=60;ordinal++){
  const difficulty=stageDifficulty(Math.floor((ordinal-1)/5)+1,(ordinal-1)%5),l=loop(ordinal,difficulty,EFFECT_LIMITS);
  assert(l.physics.spawnInterval>=.70);assert(l.visitors.arrivalInterval>=.55);
  assert.equal(l.visitors.patienceSeconds,14);
  for(let i=0;i<5;i++)l.fever.complete();
  l.advance(1/120);
  assert(l.physics.spawnInterval>=.70);
  // Hit-time bonuses still flow only through genuine completed repairs.
  assert.equal(l.repairs.stats.completed,0);l.close();
 }
});
