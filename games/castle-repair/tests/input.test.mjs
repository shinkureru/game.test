import test from 'node:test';
import assert from 'node:assert/strict';
import {bindSwipe,worldPoint} from '../tool-input.js';
function setup(){
 let time=0,timer=null,handlers=new Map(),captures=new Set(),cancel=0,launch=0,aim=0,held=false;
 const canvas={getBoundingClientRect:()=>({left:10,top:20,width:408,height:860}),addEventListener:(k,v)=>handlers.set(k,v),removeEventListener:k=>handlers.delete(k),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)};
 const physics={holdAt(){held=true;return {type:'hammer'};},cancel(){held=false;cancel++;},release(dx,dy){held=false;return Math.hypot(dx,dy)>5?{}:null;}};
 const input=bindSwipe(canvas,physics,{onAim:v=>{if(v)aim++;},onCancel:()=>{},onLaunch:()=>launch++,now:()=>time,schedule:fn=>{timer=fn;return 1;},unschedule:()=>timer=null});
 const event=(kind,t,x=200,y=700)=>{time=t;handlers.get(kind)?.({timeStamp:t,pointerId:1,isPrimary:true,pointerType:'touch',clientX:x,clientY:y,preventDefault(){}});};
 return {event,input,expire:()=>timer?.(),get state(){return {held,cancel,launch,aim,captures:captures.size}}};
}
test('499ms launches; 500ms cancels even when timer is throttled',()=>{
 for(const [ms,expected] of [[499,1],[500,0],[900,0]]){
  const s=setup();s.event('pointerdown',0);s.event('pointermove',100,160,650);s.event('pointerup',ms,90,500);
  assert.equal(s.state.launch,expected);assert.equal(s.state.held,false);assert.equal(s.state.aim,1);assert.equal(s.state.captures,0);
 }
});
test('timeout drops held tool, late up ignored, fresh gesture works',()=>{
 const s=setup();s.event('pointerdown',0);s.expire();assert.equal(s.state.cancel,1);
 s.event('pointerup',560,90,500);assert.equal(s.state.launch,0);
 s.event('pointerdown',600);s.event('pointerup',750,90,500);assert.equal(s.state.launch,1);
});
test('pointer cancellation, disposal and stationary tap do not launch',()=>{
 const s=setup();s.event('pointerdown',0);s.event('pointercancel',50);s.event('pointerup',60);assert.equal(s.state.launch,0);
 s.event('pointerdown',80);s.event('pointerup',100);assert.equal(s.state.launch,0);
 s.event('pointerdown',120);s.input.dispose();assert.equal(s.state.captures,0);assert.equal(s.state.held,false);
 assert.deepEqual(worldPoint({left:10,top:20,width:408,height:860},214,450),{x:102,y:215});
});
