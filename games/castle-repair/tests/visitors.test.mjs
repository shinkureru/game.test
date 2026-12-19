import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOM_LAYOUT,roomAt} from '../layout.js';
import {VisitorFlow,VISITOR,entryRoute,queuePoint,departureRoute,itemPose,visitorSpeech} from '../visitors.js';
import {ITEMS} from '../items.js';
const randomSeed=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
function make(seed=17){const events=[];return {flow:new VisitorFlow({random:randomSeed(seed),onEvent:e=>events.push(e)}),events};}
function run(flow,seconds,dt=1/60,check=()=>{}){for(let i=0;i<Math.round(seconds/dt);i++){flow.advance(dt);check(flow);}}
function assertOccupancy(flow){
  const ids=new Set(),inside=new Set();for(const v of flow.visitors){
    assert(!ids.has(v.id));ids.add(v.id);const actual=roomAt(v.x,v.y);
    if(actual){assert.equal(actual.id,v.room.id);assert(!inside.has(actual.id),'at most one customer inside a room');inside.add(actual.id);}
    assert([v.x,v.y,v.age,v.walkDistance].every(Number.isFinite));
  }
  assert(flow.visitors.length<=12);
  assert.equal(new Set(flow.activeVisitors.map(v=>v.room.id)).size,flow.activeVisitors.length);
  for(const r of ROOM_LAYOUT)assert(flow.queueCount(r.id)<=VISITOR.queueLimit);
  for(let i=0;i<flow.visitors.length;i++)for(let j=i+1;j<flow.visitors.length;j++){
    const a=flow.visitors[i],b=flow.visitors[j];assert(Math.hypot(a.x-b.x,a.y-b.y)>14,'visitor feet maintain separated lanes');
  }
}
test('prime supplies three waiting rooms and a queued customer per room before time advances',()=>{
  const {flow,events}=make();assert(flow.prime());assert(!flow.prime());assert.equal(flow.time,0);
  assert.equal(flow.activeVisitors.length,3);assert.equal(flow.queuedVisitors.length,3);
  assert(flow.activeVisitors.every(v=>v.state==='waiting'));assert.equal(events.filter(e=>e.kind==='waiting').length,3);
  for(const r of ROOM_LAYOUT){assert.equal(flow.queueCount(r.id),1);assert(flow.waitingOrder(r.id));}
  assertOccupancy(flow);
});
test('queue reserves only upon promotion; spawn is bounded and respects physical spacing',()=>{
  const {flow}=make();const one=flow.spawn('forge');assert(one);assert.equal(flow.spawn('forge'),null);
  assert.equal(flow.state('forge'),'empty');assert.equal(flow.complete('forge',one.id),false);assert.equal(flow.waitingOrder('forge'),null);
  assert.equal(flow.spawn('fake'),null);
  run(flow,.6);assert.equal(flow.get('forge')?.id,one.id);assert.equal(flow.state('forge'),'approaching');
  assert.equal(flow.waitingOrder('forge'),null);assertOccupancy(flow);
});
test('all entrances and feet routes enter only their own room; queue and departure stay in corridors',()=>{
  for(const r of ROOM_LAYOUT){
    const p=entryRoute(r);assert.deepEqual(p[0],queuePoint(r));assert.deepEqual(p.at(-1),r.wait);
    const paths=[p,[r.wait,...departureRoute(r)]];
    for(const path of paths)for(let i=1;i<path.length;i++)for(let t=0;t<=1;t+=.02){
      const x=path[i-1].x+(path[i].x-path[i-1].x)*t,y=path[i-1].y+(path[i].y-path[i-1].y)*t,actual=roomAt(x,y);if(actual)assert.equal(actual.id,r.id);
    }
    for(let i=0;i<VISITOR.queueLimit;i++)assert.equal(roomAt(queuePoint(r,i).x,queuePoint(r,i).y),null);
  }
});
test('customers keep arriving while orders wait, all queues fill and no waiting order mutates',()=>{
  const {flow,events}=make();flow.prime();const orders=ROOM_LAYOUT.map(r=>flow.waitingOrder(r.id));
  run(flow,9,1/60,assertOccupancy);assert.equal(flow.visitors.length,12);assert.equal(flow.queuedVisitors.length,9);
  assert(flow.queuedVisitors.every(v=>v.state==='queued'));assert.equal(events.filter(e=>e.kind==='waiting').length,3);
  for(let n=0;n<7;n++){for(const r of ROOM_LAYOUT)flow.refreshPatience(r.id,flow.get(r.id).id);run(flow,8,1/60,assertOccupancy);}assert.deepEqual(ROOM_LAYOUT.map(r=>flow.waitingOrder(r.id)),orders);
  assert.equal(events.filter(e=>e.kind==='reserved').length,3);assert.equal(events.filter(e=>e.kind==='queued').length,9);
});
test('damaged item travels through carry, air, bounce and table states',()=>{
  const {flow}=make();const v=flow.spawn('forge');assert.equal(itemPose(v).mode,'carried');
  for(let i=0;i<150&&v.state!=='tossing';i++)flow.advance(1/60);assert.equal(v.state,'tossing');assert(visitorSpeech(v));
  run(flow,.10);const air=itemPose(v);assert.equal(air.mode,'air');assert(air.z>0);
  run(flow,.10);const bounce=itemPose(v);assert.equal(bounce.mode,'table');assert(bounce.z>0);
  run(flow,.20);assert.equal(v.state,'waiting');assert.deepEqual(itemPose(v),{...v.room.work,z:0,angle:0,mode:'table'});assert(ITEMS.includes(v.item));
});
test('completion accepts only active waiting ID; queued head replaces it promptly and exactly once',()=>{
  const {flow,events}=make();flow.prime();run(flow,5);
  const order=flow.waitingOrder('forge'),next=flow.slots.get('forge').queue[0];
  assert.equal(flow.complete('forge',next.id),false);assert.equal(flow.complete('forge',order.id+100),false);
  assert(flow.complete('forge',order.id));assert(!flow.complete('forge',order.id));assert.equal(flow.waitingOrder('forge'),null);
  assert.equal(flow.state('forge'),'collecting');const old=flow.get('forge');assert.equal(visitorSpeech(old),'謝啦！');
  run(flow,.10);assert.equal(itemPose(old).mode,'air');run(flow,.16);assert.equal(old.state,'leaving');assert.equal(itemPose(old).mode,'carried');
  let handoff=.26;while(!flow.waitingOrder('forge')&&handoff<2){run(flow,1/60,1/60,assertOccupancy);handoff+=1/60;}
  assert(handoff<1.25,'ready queue handoff bounded');assert.equal(flow.waitingOrder('forge').id,next.id);
  assert(events.some(e=>e.kind==='released'&&e.visitorId===order.id));assert(!flow.complete('forge',order.id));assert.equal(events.filter(e=>e.kind==='accepted').length,1);
});
test('fixed-step state and position agree at 30, 60 and 120 Hz',()=>{
  const results=[1/30,1/60,1/120].map(dt=>{const {flow}=make();flow.prime();run(flow,3,dt);return flow.visitors.map(v=>[v.id,v.state,v.x,v.y,v.age]);});assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
});
test('long repeated complete cycles preserve FIFO reservations and separate corridor lanes',()=>{
  const {flow,events}=make(66);flow.prime();let completed=0;
  for(let n=0;n<60*180;n++){flow.advance(1/60);assertOccupancy(flow);for(const r of ROOM_LAYOUT){const order=flow.waitingOrder(r.id);if(order){assert(flow.complete(r.id,order.id));completed++;}}}
  assert(completed>100);for(const kind of ['queued','reserved','waiting','accepted','collected','released','departed']){const ids=events.filter(e=>e.kind===kind).map(e=>e.visitorId);assert.equal(new Set(ids).size,ids.length);}
  assert(events.filter(e=>e.kind==='released').length>=completed-3);
});
