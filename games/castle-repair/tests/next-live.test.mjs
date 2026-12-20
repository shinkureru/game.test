import test from 'node:test';
import assert from 'node:assert/strict';
import {createRepairLoop} from '../repair-loop.js';
import {PHYSICS} from '../tool-physics.js';
import {matrix} from '../tools/balance-sim.mjs';
import {TOOLS} from '../layout.js';
const seeded=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;

test('live scheduled refills exactly match the published four slots; blocked and explicit exchanges leave reservations unchanged',()=>{
 const loop=createRepairLoop({forecast:true,random:seeded(12)}),{physics:p,director:d}=loop;
 let spawns=0;
 const advance=dt=>loop.advance(dt);
 const previous=p.spawn.bind(p);p.spawn=(type,options)=>{
  const view=d.preview,body=previous(type,options);
  if(body&&type===undefined){assert.equal(body.type,view[0]);assert.deepEqual(d.preview.slice(0,3),view.slice(1));spawns++;}
  else assert.equal(d.preview,view);
  assert.equal(d.preview.length,4);return body;
 };
 for(let i=0;i<5000;i++){
  if(i%65===0){const b=p.bodies.find(b=>b.state==='tray');if(b&&p.holdAt(b.x,b.y))p.release(50,0,600);}
  advance(PHYSICS.step);assert(p.bodies.length<=6);assert(d.preview.every(t=>TOOLS.includes(t)));
 }
 assert(spawns>10);
 for(let i=0;i<1000;i++)advance(PHYSICS.step);
 if(p.bodies.length===6&&!p.bodies.some(b=>b.state==='entering')){
  const view=d.preview;assert.equal(p.spawn(),null);assert.equal(d.preview,view);
  const b=p.bodies.find(b=>b.state==='tray'&&!b.effect);const before=d.preview;
  if(b){assert(p.exchange(b.id,TOOLS.find(t=>t!==b.type)));assert.equal(d.preview,before);}
 }
 loop.close();
 const fresh=createRepairLoop({forecast:true,random:seeded(12)});assert.equal(fresh.director.preview.length,4);assert.notEqual(fresh.director.preview,d.preview);fresh.close();
});
test('supply modifier can explicitly move or insert priority into NEXT; no extra tool consumed',()=>{
 const l=createRepairLoop({forecast:true,random:seeded(31)}),d=l.director;
 const v=l.visitors.activeVisitors[0],type=v.item.tool;
 l.physics.bodies=l.physics.bodies.filter(b=>b.type!==type);
 const original=d.snapshot.bind(d);
 d.snapshot=()=>{const s=original();for(const t of TOOLS){s.waiting[t]=t===type?3:0;s.soon[t]=0;}return s;};
 const count=l.physics.bodies.length;d.requestPriority();assert.equal(d.preview[0],type);assert.equal(l.physics.bodies.length,count);
 assert(d.priority);assert.equal(l.physics.spawn()?.type,type);assert(!d.priority);assert.equal(d.preview.length,4);
});
test('58 live-rule skill proxies retain rank bands, time caps, no expert errors and bounded stock stalls',t=>{
 const rows=matrix({forecast:true,roomMultipliers:true,assist:true});
 assert.equal(rows.length,58);
 for(const row of rows){
  const bands={novice:['B','A'],regular:['S'],expert:['SS'],idle:['D']};
  assert(bands[row.skill].includes(row.rank));assert(row.seconds<=110);assert(row.maxBlocked<1.8);assert(row.maxNoWaiting<1.4);assert(row.reward<=28);
  if(row.skill==='novice')assert(row.seconds>=40&&row.seconds<=60);
  if(row.skill==='expert')assert.equal(row.errors,0);
  if(row.skill==='idle')assert.equal(row.seconds,30);
 }
 t.diagnostic(JSON.stringify({maxBlocked:Math.max(...rows.map(r=>r.maxBlocked)),maxSeconds:Math.max(...rows.map(r=>r.seconds))}));
});
test('priority feedback reports a genuine visible change, not merely an earned token',()=>{
 const l=createRepairLoop({forecast:true,random:seeded(31)}),d=l.director;
 const forceMissing=type=>d.snapshot=()=>({
  waiting:Object.fromEntries(TOOLS.map(t=>[t,t===type?3:0])),
  soon:Object.fromEntries(TOOLS.map(t=>[t,0])),
  stock:Object.fromEntries(TOOLS.map(t=>[t,0]))
 });
 const original=d.preview,head=original[0],different=TOOLS.find(t=>t!==head);
 forceMissing(head);assert.equal(d.requestPriority(),false);assert.equal(d.preview,original);
 forceMissing(different);assert.equal(d.requestPriority(),true);assert.equal(d.preview[0],different);
 const changed=d.preview;
 assert.equal(d.requestPriority(),false);assert.equal(d.preview,changed);
 forceMissing(null);assert.equal(d.requestPriority(),false);assert.equal(d.preview,changed);
 assert(d.priority,'the original earned priority token remains intact');
 l.close();
});
test('a real special-tool flight publishes the reservation change before repair feedback',()=>{
 const seen=[],l=createRepairLoop({forecast:true,specialTools:true,random:seeded(31),onRepair:(event,nextChanged)=>seen.push({event,nextChanged,preview:l.director.preview})});
 const p=l.physics,d=l.director,v=l.visitors.activeVisitors[0];
 v.state='waiting';
 const next=TOOLS.find(t=>t!==d.preview[0]),snapshot=d.snapshot.bind(d);
 d.snapshot=()=>{const s=snapshot();for(const t of TOOLS){s.stock[t]=0;s.waiting[t]=t===next?3:0;s.soon[t]=0;}return s;};
 const b=p.bodies.find(b=>b.type===v.item.tool);
 assert(b);b.effect='supply';assert.equal(p.holdAt(b.x,b.y),b);
 const r=v.room;assert(p.release(r.x+r.w/2-b.x,r.y+r.h/2-b.y,800));
 for(let n=0;n<100&&!seen.length;n++)l.advance(PHYSICS.step);
 assert.equal(seen.length,1);assert.equal(seen[0].event.effectApplied,'supply');
 assert.equal(seen[0].nextChanged,true);assert.equal(seen[0].preview[0],next);
 l.close();
});
