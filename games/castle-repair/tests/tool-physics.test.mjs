import test from 'node:test';
import assert from 'node:assert/strict';
import {ToolPhysics,PHYSICS,firstRoomHit,segmentRect,flightVelocity,trayBounds,containsTrayCenter} from '../tool-physics.js';
import {bindSwipe,swipeVector,worldPoint} from '../tool-input.js';
import {ROOM_LAYOUT,TOOLS} from '../layout.js';
function seeded(seed=71){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};}
function sim(p,seconds,dt=1/60){for(let i=0;i<Math.round(seconds/dt);i++){p.advance(dt);assert(p.bodies.length<=PHYSICS.maxTools);}}
function make(seed=71){const events=[];return {p:new ToolPhysics({random:seeded(seed),onResult:e=>events.push(e)}),events};}
function fling(p,tool,dx,dy,speed=300){assert.equal(p.holdAt(tool.x,tool.y)?.id,tool.id);return p.release(dx,dy,speed);}

test('four initial tool types, spawn visibly from right, fills but never exceeds six',()=>{
  const {p}=make();assert.deepEqual(p.bodies.map(b=>b.type),TOOLS);sim(p,.81);const incoming=p.bodies.find(b=>b.state==='entering');assert(incoming&&incoming.x>204);sim(p,.32);assert.equal(incoming.state,'tray');sim(p,8);assert.equal(p.bodies.length,6);assert.equal(p.flights.length,0);
});
test('incoming tool pushes existing bodies and friction settles the tray',()=>{
  const {p}=make();const b=p.bodies[1],limit=trayBounds();b.x=limit.right;b.y=(limit.top+limit.bottom)/2;p.random=()=>.5;p.spawnClock=PHYSICS.spawnInterval;const start=b.x;sim(p,.3);assert(b.x<start-2,'tool pushed left');sim(p,8);for(const b of p.bodies){assert(b.x>=limit.left-1e-6&&b.x<=limit.right+1e-6);assert(b.y>=limit.top-1e-6&&b.y<=limit.bottom+1e-6);assert(Math.hypot(b.vx,b.vy)<.1);}
  for(let i=0;i<p.bodies.length;i++)for(let j=i+1;j<p.bodies.length;j++){let a=p.bodies[i],b=p.bodies[j];assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1,'no meaningful persistent overlap');}
});
test('direct swipe direction, narrow speed range and stationary click cancellation',()=>{
  const {p}=make();const b=p.bodies[0];p.holdAt(b.x,b.y);assert.equal(p.release(2,3,700),null);assert.equal(b.state,'tray');const slow=flightVelocity(-30,-40,0),fast=flightVelocity(-30,-40,9999);assert.equal(slow.speed,375);assert.equal(fast.speed,550);assert(slow.vx<0&&slow.vy<0);assert.equal(slow.vx/slow.vy,.75);assert.equal(flightVelocity(0,0,1),null);
});
test('swept segment finds wall and earliest room, including crossing a whole room',()=>{
  const r=ROOM_LAYOUT[0];assert.equal(segmentRect(-10,r.y,r.x+200,r.y,r),(r.x+10)/(r.x+210));assert.equal(segmentRect(0,0,0,430,r),null);
  const nearest=firstRoomHit(60,420,60,80);assert.equal(nearest.room.id,'wood');assert.equal(firstRoomHit(154,410,154,80).room.id,'cloth');assert.equal(firstRoomHit(144,358,76,158).room.id,'forge');
});
test('trajectory can reach each room; first collision is consumed exactly once',()=>{
  for(const [target,dx,dy] of [['wood',-100,0],['cloth',0,-100],['forge',-68,-200]]){
    const {p,events}=make();const b=p.bodies[0];b.x=144;b.y=358;
    const f=fling(p,b,dx,dy,2000);assert(f);sim(p,4);assert.equal(events.length,1);assert.equal(events[0].roomId,target);assert.equal(events[0].id,b.id);assert.equal(p.flights.length,0);assert.equal(p.bodies.length,6);
  }
});
test('miss produces a single result, and same tool cannot be launched twice',()=>{
  const {p,events}=make();const b=p.bodies[0];assert(fling(p,b,30,0));assert.equal(p.release(50,0,900),null);sim(p,3);assert.equal(events.length,1);assert.equal(events[0].kind,'miss');assert.equal(p.flights.length,0);
});
test('fixed-step outcomes match 30/60/120 Hz',()=>{
  const results=[1/30,1/60,1/120].map(dt=>{const {p,events}=make();fling(p,p.bodies[0],5,-100);sim(p,3,dt);return {events:events.map(e=>[e.kind,e.roomId,e.x,e.y]),bodies:p.bodies.map(b=>[b.type,b.state,b.x,b.y])};});assert.deepEqual(results[0],results[1]);assert.deepEqual(results[1],results[2]);
});
test('resize coordinate conversion and short recent swipe speed',()=>{
  const bounds={left:34,top:12,width:306,height:645};assert.deepEqual(worldPoint(bounds,187,334.5),{x:102,y:215});
  const v=swipeVector([{x:10,y:30,t:0},{x:10,y:30,t:900},{x:20,y:20,t:950},{x:40,y:0,t:980}]);assert.deepEqual([v.dx,v.dy],[30,-30]);assert(v.speed>500);assert.equal(worldPoint({width:0,height:0},0,0),null);
});
function fakeCanvas(){const handlers=new Map();let capture=null;return {handlers,addEventListener:(n,f)=>handlers.set(n,f),removeEventListener:n=>handlers.delete(n),getBoundingClientRect:()=>({left:0,top:0,width:408,height:860}),setPointerCapture:id=>capture=id,hasPointerCapture:id=>capture===id,releasePointerCapture:()=>capture=null,send(type,x,y,t,id=1,extra={}){handlers.get(type)?.({pointerId:id,pointerType:'touch',isPrimary:true,button:0,clientX:x*2,clientY:y*2,timeStamp:t,preventDefault(){},...extra});}};}
test('pointer tracking uses capture, ignores second finger, cancel and tiny swipes do not fire',()=>{
  const {p}=make(),canvas=fakeCanvas();let launches=0;const controller=bindSwipe(canvas,p,{onLaunch:()=>launches++});const b=p.bodies[0];canvas.send('pointerdown',b.x,b.y,0);assert(controller.isAiming());assert(canvas.hasPointerCapture(1));canvas.send('pointerdown',170,357,5,2,{isPrimary:false});canvas.send('pointerup',170,250,15,2,{isPrimary:false});assert.equal(launches,0);canvas.send('pointercancel',b.x,b.y,20);assert(!controller.isAiming());assert.equal(p.held,null);canvas.send('pointerdown',b.x,b.y,50);canvas.send('pointerup',b.x+1,b.y,65);assert.equal(launches,0);canvas.send('pointerdown',b.x,b.y,100);canvas.send('pointermove',b.x+2,b.y-15,125);canvas.send('pointerup',b.x+4,b.y-35,150);assert.equal(launches,1);assert(!controller.isAiming());assert(!canvas.hasPointerCapture(1));assert(p.flights[0].vy<0);controller.dispose();assert.equal(canvas.handlers.size,0);
});
test('repeated launches remain finite and capacity-constrained',()=>{
  const {p,events}=make(100);for(let i=0;i<200;i++){sim(p,.3);const b=p.bodies.find(b=>b.state==='tray');if(b){fling(p,b,-35,-95,600);}for(const body of [...p.bodies,...p.flights])assert([body.x,body.y,body.vx,body.vy,body.angle].every(Number.isFinite));}sim(p,6);assert.equal(new Set(events.map(e=>e.id)).size,events.length);assert.equal(p.bodies.length,6);
});
test('every tray corner and center has a direct path to all three rooms',()=>{
  const b=trayBounds();for(const x of [b.left,(b.left+b.right)/2,b.right])for(const y of [b.top,(b.top+b.bottom)/2,b.bottom]){
    if(!containsTrayCenter(x,y))continue;
    const reachable=new Set();for(let a=0;a<360;a+=.25){const t=a*Math.PI/180,hit=firstRoomHit(x,y,x+Math.cos(t)*600,y+Math.sin(t)*600);if(hit)reachable.add(hit.room.id);}assert.equal(reachable.size,3);
  }
});
test('long press followed by quick endpoint is still directional, and stationary hold remains zero',()=>{
  const move=swipeVector([{x:0,y:0,t:0},{x:30,y:-30,t:1100}]);assert(move.speed>400);assert.equal(swipeVector([{x:10,y:10,t:0},{x:10,y:10,t:1100}]).speed,0);
});

test('chamfer is a real collision wall, not only painted; six settled tools remain inside',()=>{
  const {p}=make(),b=p.bodies[0],bounds=trayBounds();
  b.x=bounds.left;b.y=bounds.top;b.vx=-80;b.vy=-60;
  assert(!containsTrayCenter(b.x,b.y));
  p.step(PHYSICS.step);assert(containsTrayCenter(b.x,b.y));
  for(let i=0;i<1200;i++){p.step(PHYSICS.step);for(const tool of p.bodies)if(tool.state==='tray')assert(containsTrayCenter(tool.x,tool.y,tool.r));}
  assert.equal(p.bodies.length,6);
  for(let i=0;i<p.bodies.length;i++)for(let j=i+1;j<p.bodies.length;j++){
    const a=p.bodies[i],b=p.bodies[j];assert(Math.hypot(a.x-b.x,a.y-b.y)>=a.r+b.r-1);
  }
});
