import test from 'node:test';
import assert from 'node:assert/strict';
import {StageSession,stageDifficulty,ROUND_DURATION,REPAIR_BONUS,STAGE_STATE,CLOSING_RUSH} from '../stage-system.js';
import {ROOM_LAYOUT,STAGES,TOOLS} from '../layout.js';
import {createRepairLoop} from '../repair-loop.js';
import {OUTCOME} from '../repair-system.js';
import {PHYSICS,firstRoomHit} from '../tool-physics.js';

const blank=()=>({correct:0,wrong:0,unavailable:0,miss:0,completed:0});
function runClock(stage,seconds,stats=blank(),hz=60){
  const step=1/hz;for(let n=0;n<Math.round(seconds*hz);n++)stage.advance(stage.slice(step),stats);
}
test('clock waits for explicit start, expires in 30 active seconds at 30/60/120 Hz',()=>{
  for(const hz of [30,60,120]){
    const s=new StageSession();runClock(s,40,blank(),hz);assert.equal(s.remaining,30);assert.equal(s.award(1),false);
    assert(s.start());assert(!s.start());runClock(s,29,blank(),hz);assert(Math.abs(s.remaining-1)<1e-8);runClock(s,1,blank(),hz);assert.equal(s.state,STAGE_STATE.results);assert.equal(s.remaining,0);assert(!s.award(1));assert(!s.start());
  }
});
test('completion adds exactly two seconds, including 16th completion; invalid and duplicate IDs ignored',()=>{
  const s=new StageSession();s.start();for(let i=1;i<=16;i++){assert(s.award(i));assert(!s.award(i));}
  assert.equal(s.bonus,16*REPAIR_BONUS);assert.equal(s.remaining,62);assert(!s.award(null));assert(!s.award(-1));runClock(s,61);assert(s.remaining>0);runClock(s,1);assert.equal(s.remaining,0);
});
test('deadline slice permits completion at last moment but excludes later hits',()=>{
  const s=new StageSession();s.start();s.advance(29.995,blank());const slice=s.slice(.1);assert(slice<.006);
  assert(s.award(2));s.advance(slice,blank());assert(Math.abs(s.remaining-2)<1e-8);
  s.advance(2,blank());assert.equal(s.slice(.1),0);assert(!s.award(3));
});
test('five named stages repeat, difficulty increases until bounded, IDs reset each stage',()=>{
  const s=new StageSession();assert(!s.next());
  for(let n=0;n<50;n++){
    assert.equal(s.round,Math.floor(n/5)+1);assert.equal(s.index,n%5);assert.equal(s.name,STAGES[n%5]);assert.equal(s.remaining,ROUND_DURATION);
    const d=s.difficulty;assert.equal(d.level,n);assert(d.spawnInterval>=.75&&d.spawnInterval<=.93);assert(d.arrivalSpeed>=1&&d.arrivalSpeed<=1.4);assert(d.demandWeight>=.35&&d.respawnScale>=.58);
    s.start();assert(s.award(1));s.advance(32,blank());assert(s.next());assert(!s.next());
  }
  const a=stageDifficulty(1,0),b=stageDifficulty(2,0);
  assert(b.arrivalSpeed>a.arrivalSpeed&&b.respawnScale<a.respawnScale&&b.spawnInterval>a.spawnInterval&&b.demandWeight<a.demandWeight);
});
test('result snapshot is frozen and retained during transition',()=>{
  const s=new StageSession(),stats={correct:9,wrong:2,unavailable:1,miss:3,completed:3};s.start();[1,2,3].forEach(id=>s.award(id));s.advance(36,stats);
  const result=s.lastResult;stats.correct=0;assert.equal(result.correct,9);assert.equal(result.bonus,6);assert(Object.isFrozen(result));s.next();assert.equal(s.lastResult,result);assert.equal(s.bonus,0);
});
test('integrated stage loops: genuine tool flights, unique room reservations, time bonuses and clean reset',()=>{
  const s=new StageSession();let seed=45;const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  let total=0;
  for(let stage=0;stage<10;stage++){
    const d=s.difficulty;const loop=createRepairLoop({difficulty:d,random,onRepair:e=>{if(e.outcome===OUTCOME.complete)assert(s.award(e.visitorId));}});
    const {visitors,repairs:repair,physics:p}=loop;
    assert.equal(repair.stats.completed,0);assert.equal(p.flights.length,0);assert.equal(s.remaining,30);s.start();
    let n=0;
    while(s.state===STAGE_STATE.running&&n<120*340){
      const dt=s.slice(PHYSICS.step);loop.advance(dt);s.advance(dt,repair.stats);n++;
      assert.equal(new Set(visitors.activeVisitors.map(v=>v.room.id)).size,visitors.activeVisitors.length);
      assert(p.bodies.length<=6);
      if(s.state===STAGE_STATE.running&&n%24===0&&!p.flights.length){
        outer:for(const v of visitors.visitors.filter(v=>v.state==='waiting'&&v.patience>1))for(const b of p.bodies.filter(b=>b.state==='tray'&&b.type===v.item.tool)){
          for(let a=0;a<360;a+=1){const dx=Math.cos(a*Math.PI/180)*100,dy=Math.sin(a*Math.PI/180)*100;
            if(firstRoomHit(b.x,b.y,b.x+dx*6,b.y+dy*6)?.room.id!==v.room.id)continue;
            if(p.holdAt(b.x,b.y)?.id===b.id){p.release(dx,dy,500);break outer;}p.cancel();
          }
        }
      }
    }
    assert.equal(s.state,STAGE_STATE.results,'stage must terminate even with bonuses');
    assert.equal(s.lastResult.bonus,repair.stats.completed*2);assert(repair.stats.completed>0);total+=repair.stats.completed;
    assert.equal(repair.stats.wrong,0);assert.equal(repair.stats.miss,0);assert(s.next());
  }
  assert.equal(s.round,3);assert(total>=30);
});


test('closing rush switches only after 60 active seconds, integrates a boundary crossing and preserves each +2s',()=>{
 const s=new StageSession();s.start();for(let i=1;i<=20;i++)assert(s.award(i));
 const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' != '+b);
 s.advance(59.75,blank());near(s.remaining,10.25);assert.equal(s.clockRate,1);
 s.advance(.5,blank());near(s.elapsed,60.25);near(s.remaining,9.5625);assert(s.closingRush);assert.equal(s.clockRate,CLOSING_RUSH.rate);
 const old=s.remaining;assert(s.award(21));near(s.remaining,old+2);assert.equal(s.bonus,42);assert(!s.award(21));
 const deadline=s.slice(100);near(deadline,s.remaining/CLOSING_RUSH.rate);
 assert(s.award(22));assert(!s.advance(deadline,blank()));near(s.remaining,2);
 assert(s.advance(s.slice(100),blank()));assert.equal(s.remaining,0);assert(!s.closingRush);assert.equal(s.lastResult.bonus,44);
 assert(s.next());assert.equal(s.elapsed,0);assert.equal(s.remaining,30);assert.equal(s.clockRate,1);
});
test('closing rush is frame-rate independent and cannot manufacture time when hidden or idle',()=>{
 const results=[];
 for(const hz of [30,60,120]){
  const s=new StageSession();s.start();for(let i=1;i<=30;i++)s.award(i);
  let n=0;while(s.state===STAGE_STATE.running&&n++<100*hz)s.advance(s.slice(1/hz),blank());
  assert.equal(s.state,STAGE_STATE.results);
  assert(Math.abs(s.elapsed-(60+30/1.75))<1e-7);results.push(s.elapsed);
  assert(!s.advance(1,blank()));assert(!s.award(31));
 }
 const s=new StageSession();s.start();s.advance(20,blank());const previous=s.elapsed;
 assert.equal(s.slice(NaN),0);assert(!s.advance(Infinity,blank()));assert.equal(s.elapsed,previous);
 assert(!s.closingRush);
});
