import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,ITEM_BY_ID,TOOL_NAMES,createItemBag} from '../items.js';
import {ROOM_LAYOUT,TOOLS} from '../layout.js';
import {VisitorFlow} from '../visitors.js';
import {RepairSystem,OUTCOME,chooseSupply} from '../repair-system.js';
import {ToolPhysics,PHYSICS,firstRoomHit,trayBounds} from '../tool-physics.js';
const seeded=(seed=17)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function setup(item=ITEM_BY_ID.armor){
  const events=[];let repair;
  const flow=new VisitorFlow({random:seeded(),nextItem:()=>item,onEvent:e=>repair?.onVisitorEvent(e)});
  repair=new RepairSystem(flow,{onEvent:e=>events.push(e)});
  let id=0;
  const hit=(type='hammer',roomId='forge',kind='hit')=>repair.resolve({id:++id,kind,type,roomId});
  const run=(secs)=>{for(let n=0;n<Math.round(secs*60);n++)flow.advance(1/60);};
  return {flow,repair,events,hit,run};
}
test('catalog has twenty unique immutable objects, exactly five per tool; all items appear in each shuffled bag',()=>{
  assert.equal(ITEMS.length,20);assert.equal(new Set(ITEMS.map(i=>i.id)).size,20);
  for(const t of TOOLS){assert.equal(ITEMS.filter(i=>i.tool===t).length,5);assert(TOOL_NAMES[t]);}
  const next=createItemBag(seeded());for(let b=0;b<5;b++){const ids=new Set(Array.from({length:20},()=>next().id));assert.equal(ids.size,20);}
  assert(ITEMS.every(i=>Object.isFrozen(i)&&ITEM_BY_ID[i.id]===i));
});
test('every item matches only its designated tool, and three hits complete exactly once',()=>{
  for(const item of ITEMS){const {flow,repair,events,hit,run}=setup(item);run(10);const v=flow.get('forge');
    for(const t of TOOLS.filter(t=>t!==item.tool)){assert.equal(hit(t).outcome,OUTCOME.wrong);assert.equal(repair.progress('forge'),0);}
    for(let i=1;i<=3;i++){const e=hit(item.tool);assert.equal(e.points,i);assert.equal(e.outcome,i===3?OUTCOME.complete:OUTCOME.correct);assert.equal(flow.get('forge').state,i===3?'collecting':'waiting');}
    assert.equal(repair.stats.correct,3);assert.equal(repair.stats.completed,1);assert.equal(v.id,events.at(-1).visitorId);
    assert.equal(hit(item.tool).outcome,OUTCOME.unavailable);assert.equal(repair.stats.completed,1);
  }
});
test('early hits, misses, wrong tools and duplicate projectiles cannot advance or erase progress',()=>{
  const {flow,repair,hit,run}=setup();assert.equal(hit().outcome,OUTCOME.unavailable);run(2);assert.equal(hit().outcome,OUTCOME.unavailable);run(8);
  const one=hit();assert.equal(one.points,1);assert.equal(repair.resolve(one),null);assert.equal(hit('awl').outcome,OUTCOME.wrong);
  assert.equal(hit('hammer','forge','miss').outcome,OUTCOME.miss);assert.equal(repair.progress('forge'),1);
  const two=hit();assert.equal(two.points,2);assert.equal(flow.get('forge').state,'waiting');assert.equal(hit().outcome,OUTCOME.complete);assert.equal(repair.stats.completed,1);
  assert.deepEqual(repair.stats,{correct:3,wrong:1,unavailable:2,miss:1,completed:1});
});
test('order progress is isolated across rooms and does not leak into replacement visitors',()=>{
  const {flow,repair,hit,run}=setup();run(10);const first=flow.get('forge').id;
  hit('hammer','cloth');hit();hit();hit();assert.equal(repair.progress('forge'),3);assert.equal(repair.progress('cloth'),1);assert.equal(repair.progress('wood'),0);
  run(15);assert.notEqual(flow.get('forge').id,first);assert.equal(repair.progress('forge'),0);assert.equal(repair.progress('cloth'),1);
  assert.equal(hit().points,1);
});
test('demand includes incoming residents and decreases only after correctly matched hits',()=>{
  const {repair,hit,run}=setup(ITEM_BY_ID.boot);run(3);assert.equal(repair.demand().awl,9);run(7);
  hit('hammer');assert.equal(repair.demand().awl,9);hit('awl');assert.equal(repair.demand().awl,8);hit('awl');hit('awl');assert.equal(repair.demand().awl,6);
});
test('supply fills missing types first and favors deficits without eliminating randomness',()=>{
  const demand={hammer:9,needle:0,awl:0,mallet:0},bodies=TOOLS.map(type=>({type}));
  assert.equal(chooseSupply(bodies.filter(b=>b.type!=='awl'),demand,()=>0),'awl');
  const counts={hammer:0,needle:0,awl:0,mallet:0},rnd=seeded();
  for(let i=0;i<10000;i++)counts[chooseSupply(bodies,demand,rnd)]++;
  assert(counts.hammer>7500);assert(TOOLS.every(t=>counts[t]>0));
});
test('capacity and availability floor survive sustained consuming, refilling and changing demand',()=>{
  const rng=seeded(77),demand=()=>Object.fromEntries(TOOLS.map(t=>[t,Math.floor(rng()*10)]));
  const physics=new ToolPhysics({random:rng,chooseType:(bodies,r)=>chooseSupply(bodies,demand(),r)});
  const check=()=>{assert(physics.bodies.length<=PHYSICS.maxTools);if(physics.bodies.length===6)assert.equal(new Set(physics.bodies.map(b=>b.type)).size,4);};
  for(let i=0;i<600;i++){physics.advance(1/60);check();if(i%11===0){const b=physics.bodies.find(b=>b.state==='tray');if(b&&physics.holdAt(b.x,b.y))physics.release(0,-100,400);}}
  for(let i=0;i<600;i++){physics.advance(1/60);check();}assert.equal(physics.bodies.length,6);
});
test('real swipes, wall collisions and order-aware refill can finish all rooms repeatedly',()=>{
  let id=0,repair;const flow=new VisitorFlow({random:seeded(72),onEvent:e=>repair?.onVisitorEvent(e)});
  repair=new RepairSystem(flow);const p=new ToolPhysics({random:seeded(4),chooseType:(b,r)=>chooseSupply(b,repair.demand(),r),onResult:r=>repair.resolve(r)});
  function aim(b,roomId){for(let a=0;a<360;a+=.5){const theta=a*Math.PI/180,dx=Math.cos(theta)*100,dy=Math.sin(theta)*100;if(firstRoomHit(b.x,b.y,b.x+dx*6,b.y+dy*6)?.room.id===roomId)return {dx,dy};}return null;}
  for(let n=0;n<60*180;n++){
    flow.advance(1/60);p.advance(1/60);
    if(p.bodies.length===6)assert.equal(new Set(p.bodies.map(b=>b.type)).size,4);
    if(n%32===0&&!p.flights.length){
      for(const v of flow.visitors.filter(v=>v.state==='waiting')){
        const b=p.bodies.find(b=>b.state==='tray'&&b.type===v.item.tool);
        if(!b)continue;const a=aim(b,v.room.id);if(a&&p.holdAt(b.x,b.y)?.id===b.id){assert(p.release(a.dx,a.dy,500));id++;break;}p.cancel();
      }
    }
  }
  assert(repair.stats.completed>=30);assert.equal(repair.stats.completed*3<=repair.stats.correct,true);assert(repair.stats.correct<=id);assert.equal(repair.stats.wrong,0);assert.equal(repair.stats.miss,0);
});
