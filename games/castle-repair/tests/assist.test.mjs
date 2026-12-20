import test from 'node:test';
import assert from 'node:assert/strict';
import {assistVelocity,flightVelocity,firstRoomHit,PHYSICS,ASSIST_LIMIT,ToolPhysics} from '../tool-physics.js';
const room={id:'test',x:100,y:100,w:40,h:40};
const v=(dx,dy)=>flightVelocity(dx,dy,600);
const hit=(x,y,vel,rooms)=>firstRoomHit(x,y,x+vel.vx*PHYSICS.flightLife,y+vel.vy*PHYSICS.flightLife,rooms);
test('corrects a unique grazing miss within distance and angle, preserves speed',()=>{
 const a=v(100,-7),b=assistVelocity(0,104,a,[room]);
 assert.equal(hit(0,104,a,[room]),null);
 assert.equal(hit(0,104,b,[room])?.room.id,'test');
 assert(Math.abs(Math.hypot(b.vx,b.vy)-a.speed)<1e-9);
 assert(Math.abs(Math.atan2(a.vx*b.vy-a.vy*b.vx,a.vx*b.vx+a.vy*b.vy))<=ASSIST_LIMIT.angle);
});
test('direct hits, large misses, backward swipes and ambiguous near misses stay untouched',()=>{
 for(const a of [v(100,10),v(100,-30),v(-100,0)])assert.equal(assistVelocity(0,104,a,[room]),a);
 const a=v(100,0),rooms=[{id:'top',x:100,y:60,w:40,h:34},{id:'bottom',x:100,y:106,w:40,h:34}];
 assert.equal(assistVelocity(0,100,a,rooms),a);
});
test('actual flight uses assistance only when enabled and never rewrites tool type',()=>{
 for(const assist of [false,true]){
  const results=[],p=new ToolPhysics({rooms:[room],assist,random:()=>.5,onResult:r=>results.push(r)});
  const b=p.bodies[0];b.x=0;b.y=104;b.angle=0;p.holdAt(b.x,b.y);
  const a=v(100,-7),f=p.release(100,-7,600);
  assert.equal(f.type,b.type);
  if(!assist)assert.equal(f.vx,a.vx);
  assert(Math.abs(Math.hypot(f.vx,f.vy)-a.speed)<1e-9);
  for(let i=0;i<200;i++)p.advance(PHYSICS.step);
  assert.equal(results.length,1);assert.equal(results[0].kind,assist?'hit':'miss');
  if(assist)assert.equal(results[0].roomId,'test');
 }
});
