import test from 'node:test';
import assert from 'node:assert/strict';
import {TOOLS,ROOM_LAYOUT} from '../layout.js';
import {TOOL_NAMES,ITEMS} from '../items.js';
import {drawTool} from '../art.js';
import {TOOL_CUES} from '../tool-cues.js';
import {activeImpacts,aimIntensity,impactColor,renderImpact,drawRoomBeacon,MAX_IMPACTS,IMPACT_LIFE} from '../impact-render.js';

function recorder(){
 let depth=0;const calls=[];
 const c=new Proxy({}, {get(o,k){if(k==='save')return()=>depth++;if(k==='restore')return()=>{depth--;assert(depth>=0);};if(k==='depth')return depth;if(k==='calls')return calls;return o[k]??((...args)=>{assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)));calls.push([k,...args]);});}});
 return c;
}
test('display tools replace duplicate hammer without changing keys or 20-item allocation',()=>{
 assert.deepEqual(Object.keys(TOOL_NAMES),TOOLS);
 assert.deepEqual(Object.values(TOOL_NAMES),['鐵錘','針線組','皮革剪','木工鋸']);
 for(const t of TOOLS)assert.equal(ITEMS.filter(i=>i.tool===t).length,5);
 const drawings=TOOLS.map(type=>{const c=recorder();drawTool(c,type,0,0);assert.equal(c.depth,0);return JSON.stringify(c.calls);});
 assert.equal(new Set(drawings).size,4);
});
test('impact effects are bounded, expire and distinguish material and error',()=>{
 const t=2,events=Array.from({length:100},(_,i)=>({time:t-.2,id:i}));
 assert.equal(activeImpacts(events,t).length,MAX_IMPACTS);
 assert.equal(activeImpacts(events,t+IMPACT_LIFE).length,0);
 for(const type of TOOLS)assert.equal(impactColor({type,outcome:'correct'}),TOOL_CUES[type].color);
 assert.notEqual(impactColor({type:'hammer',outcome:'wrong'}),TOOL_CUES.hammer.color);
});
test('slow beacon pulse is bounded and reduced motion static; rendering balances canvas state',()=>{
 for(let t=0;t<10;t+=.04){assert(aimIntensity(t,false)>=.68&&aimIntensity(t,false)<=1);assert.equal(aimIntensity(t,true),.86);}
 for(const reduced of [true,false])for(const type of TOOLS){
   const c=recorder();drawRoomBeacon(c,ROOM_LAYOUT[0],TOOL_CUES[type].color,.2,reduced);
   for(const outcome of ['correct','complete','wrong','unavailable'])renderImpact(c,{time:0,kind:'hit',type,outcome,roomId:'forge',x:50,y:120,id:4,vx:-1,vy:-2},.2,reduced);
   renderImpact(c,{time:0,kind:'miss',type,x:0,y:120,id:5},.4,reduced);
   renderImpact(c,{time:0,kind:'exchange',type,x:135,y:370,id:6},.4,reduced);
   assert.equal(c.depth,0);
 }
});

import {TORCHES,LIGHT_SOURCES,LIGHT_PALETTES,lightFlicker} from '../lighting.js';
test('all real torches illuminate the scene; dark palettes and flicker remain bounded',()=>{
 assert.equal(LIGHT_SOURCES.filter(l=>l.warm).length,TORCHES.length);
 for(const p of TORCHES)assert(LIGHT_SOURCES.some(l=>l.warm&&l.x===p.x&&l.y===p.y));
 assert.equal(LIGHT_PALETTES.length,5);
 for(const p of LIGHT_PALETTES)assert(p.dark>=.83&&p.dark<=.90);
 for(let t=0;t<10;t+=.05)assert(Math.abs(lightFlicker(t,3))<.07);
});

import {createExterior,EXTERIOR_HEIGHT} from '../exterior.js';
test('five fixed cached outdoor layers are drawn only above castle wall and reduced motion is deterministic',()=>{
 const previous=globalThis.document,created=[];
 globalThis.document={createElement(){const c=recorder(),canvas={getContext:()=>c};created.push(canvas);return canvas;}};
 try{
  const draw=createExterior();assert.equal(created.length,5);assert(created.every(c=>c.width===204&&c.height===EXTERIOR_HEIGHT));
  for(let i=0;i<5;i++){const a=recorder(),b=recorder();draw(a,0,i,true);draw(b,42,i,true);assert.equal(a.depth,0);assert.deepEqual(a.calls,b.calls);assert(a.calls.some(c=>c[0]==='rect'&&c[4]===75));assert.equal(a.calls.find(c=>c[0]==='drawImage')[1],created[i]);}
  assert.equal(created.length,5);
 }finally{globalThis.document=previous;}
});
