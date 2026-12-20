import test from 'node:test';
import assert from 'node:assert/strict';
import {ComboTracker,COMBO_THRESHOLDS,comboTier} from '../combo-system.js';
import {ScoreBook} from '../score-system.js';
import {createComboUI,drawComboFX} from '../combo-render.js';
import {RepairSystem,OUTCOME} from '../repair-system.js';
import {VisitorFlow} from '../visitors.js';
import {createRepairLoop} from '../repair-loop.js';
import {ITEM_BY_ID} from '../items.js';
import {StageSession,STAGE_STATE} from '../stage-system.js';
import {PHYSICS,firstRoomHit} from '../tool-physics.js';

const e=(id,outcome=OUTCOME.correct)=>({id,outcome});
const streak=(combo,token,start,end)=>{const events=[];for(let id=start;id<=end;id++)events.push(combo.record(token,e(id)));return events;};
test('tiers switch exactly at 30, 50, 100 and persist indefinitely above 100',()=>{
  const c=new ComboTracker();assert(c.beginStage(1));
  const events=streak(c,1,1,10000);
  assert.deepEqual(events.filter(x=>x.kind==='tier-up').map(x=>[x.count,x.tier,x.milestone]),[[30,1,30],[50,2,50],[100,3,100]]);
  assert.deepEqual(COMBO_THRESHOLDS,[30,50,100]);assert.equal(c.count,10000);assert.equal(c.best,10000);assert.equal(c.tier,3);
  for(const count of [0,29,30,49,50,99,100,10000])assert.equal(comboTier(count),count<30?0:count<50?1:count<100?2:3);
  assert(Object.isFrozen(events[29]));
});
test('all three failure outcomes break the streak and retain the best; consecutive errors do not add phantom breaks',()=>{
  for(const outcome of [OUTCOME.wrong,OUTCOME.unavailable,OUTCOME.miss]){
    const c=new ComboTracker();c.beginStage(1);streak(c,1,1,105);
    const event=c.record(1,e(106,outcome));
    assert.deepEqual([event.kind,event.previous,event.count,event.best,event.previousTier,event.tier],['break',105,0,105,3,0]);
    assert.equal(c.record(1,e(107,outcome)).kind,'error');assert.equal(c.breaks,1);
    const recovery=streak(c,1,108,137);assert.equal(recovery.at(-1).kind,'tier-up');assert.equal(c.tier,1);assert.equal(c.best,105);
    assert.equal(c.endStage(1).errors,2);
  }
});
test('a completed item counts as exactly one hit; duplicate, invalid or idle events have no effect',()=>{
  const c=new ComboTracker();assert.equal(c.record(1,e(1)),null);c.beginStage(1);
  assert.equal(c.record(1,e(1,OUTCOME.complete)).count,1);
  assert.equal(c.record(1,e(1,OUTCOME.wrong)),null);assert.equal(c.record(1,e(2,'preview')),null);
  for(const id of [null,0,-1,1.5,Infinity,'3'])assert.equal(c.record(1,e(id)),null);
  assert.equal(c.record(1,e(2)).count,2);assert.equal(c.breaks,0);
});
test('streak and tiers persist across stages and round loops; stale stage callbacks are rejected even if IDs repeat',()=>{
  const c=new ComboTracker();c.beginStage(1);streak(c,1,1,29);
  const r=c.endStage(1);assert.deepEqual([r.start,r.current,r.best,r.stagePeak],[0,29,29,29]);assert(Object.isFrozen(r));
  assert.equal(c.record(1,e(30)),null);assert.equal(c.endStage(1),null);assert.equal(c.beginStage(1),false);
  c.beginStage(2);assert.equal(c.beginStage(3),false);assert.equal(c.record(1,e(1)),null);assert.equal(c.record(2,e(1)).milestone,30);
  streak(c,2,2,21);assert.equal(c.count,50);assert.equal(c.tier,2);
  const second=c.endStage(2);assert.equal(second.start,29);assert.equal(second.stagePeak,50);assert.equal(second.tierUps,2);assert.equal(r.current,29);
  for(let token=3;token<=7;token++){assert(c.beginStage(token));streak(c,token,1,10);c.endStage(token);}
  assert.equal(c.count,100);assert.equal(c.tier,3);assert.equal(c.lastResult.best,100);
  c.beginStage(8);const empty=c.endStage(8);assert.equal(empty.correct,0);assert.equal(empty.current,100);assert.equal(empty.stagePeak,100);
});
test('begin/end stage preserves snapshots, best and breakdown through a break',()=>{
  const c=new ComboTracker();c.beginStage(1);streak(c,1,1,55);c.endStage(1);c.beginStage(2);
  c.record(2,e(1));c.record(2,e(2,OUTCOME.miss));streak(c,2,3,5);const r=c.endStage(2);
  assert.deepEqual(r,{token:2,start:55,current:3,stagePeak:56,best:56,correct:4,errors:1,localPeak:3,stageBreaks:1,totalBreaks:1,tierUps:0,tier:0});
  const newRun=new ComboTracker();assert.equal(newRun.count,0);assert.equal(newRun.best,0);
});
test('real repair event integration: correct + complete + wrong + unavailable + miss are resolved once',()=>{
  const c=new ComboTracker();c.beginStage(1);let repair;
  const visitors=new VisitorFlow({nextItem:()=>ITEM_BY_ID.armor,random:()=>.3,onEvent:ev=>repair?.onVisitorEvent(ev)});
  repair=new RepairSystem(visitors,{onEvent:ev=>c.record(1,ev)});
  for(let i=0;i<600;i++)visitors.advance(1/60);
  for(let id=1;id<=3;id++)repair.resolve({id,kind:'hit',type:'hammer',roomId:'forge'});
  assert.equal(c.count,3);assert.equal(repair.stats.completed,1);assert.equal(c.best,3);
  assert.equal(repair.resolve({id:3,kind:'hit',type:'hammer',roomId:'forge'}),null);assert.equal(c.count,3);
  repair.resolve({id:4,kind:'hit',type:'hammer',roomId:'forge'});assert.equal(c.count,0);
  repair.resolve({id:5,kind:'hit',type:'hammer',roomId:'cloth'});assert.equal(c.count,1);
  repair.resolve({id:6,kind:'hit',type:'needle',roomId:'cloth'});assert.equal(c.count,0);
  repair.resolve({id:7,kind:'hit',type:'hammer',roomId:'wood'});assert.equal(c.count,1);
  repair.resolve({id:8,kind:'miss',type:'hammer'});assert.equal(c.count,0);
  const r=c.endStage(1);assert.equal(r.correct,repair.stats.correct);assert.equal(r.errors,repair.stats.wrong+repair.stats.unavailable+repair.stats.miss);assert.equal(r.stageBreaks,3);
});
test('real flight simulation over five stages crosses all three thresholds, preserving timers and supply',()=>{
  const s=new StageSession(),c=new ComboTracker(),book=new ScoreBook({storage:{}});let seed=45,total=0,totalScore=0;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296,ups=[];
  for(let token=1;token<=5;token++){
    assert(s.start());assert(c.beginStage(token));const d=s.difficulty;
    const loop=createRepairLoop({difficulty:d,random,onRepair:ev=>{const event=c.record(token,ev);if(event?.kind==='tier-up')ups.push(event.milestone);if(ev.outcome===OUTCOME.complete)assert(s.award(ev.visitorId));}});
    const {visitors,repairs:repair,physics:p}=loop;
    let n=0;
    while(s.state===STAGE_STATE.running&&n<120*340){
      const dt=s.slice(PHYSICS.step);loop.advance(dt);s.advance(dt,repair.stats);n++;
      if(s.state===STAGE_STATE.running&&n%24===0&&!p.flights.length){
        outer:for(const v of visitors.visitors.filter(v=>v.state==='waiting'&&v.patience>1))for(const b of p.bodies.filter(b=>b.state==='tray'&&b.type===v.item.tool)){
          for(let a=0;a<360;a++){const dx=Math.cos(a*Math.PI/180)*100,dy=Math.sin(a*Math.PI/180)*100;
            if(firstRoomHit(b.x,b.y,b.x+dx*6,b.y+dy*6)?.room.id!==v.room.id)continue;
            if(p.holdAt(b.x,b.y)?.id===b.id){p.release(dx,dy,500);break outer;}p.cancel();
          }
        }
      }
    }
    assert.equal(s.state,STAGE_STATE.results);const r=c.endStage(token);
    total+=repair.stats.correct;assert.equal(r.correct,repair.stats.correct);assert.equal(r.errors,0);assert.equal(r.current,total);assert.equal(r.best,total);
    assert.equal(s.lastResult.bonus,repair.stats.completed*2);
    const result=book.record(s.lastResult,r);assert(result);assert.equal(result.localPeak,r.correct);assert.equal(result.accuracy,100);totalScore+=result.total;assert.equal(result.runTotal,totalScore);assert.equal(result.points.reduce((n,p)=>n+p.value,0),result.total);assert(s.next());
  }
  assert.equal(s.round,2);assert(total>=100);assert.deepEqual(ups,[30,50,100]);assert.equal(c.tier,3);
});
test('HUD: visible count, best, milestone, break, expiration and stage transition match tracker',()=>{
  const tracker=new ComboTracker();const nodes=new Map();let drawCalls=0;
  const context=new Proxy({},{get:(_,key)=>key==='globalAlpha'?1:()=>{drawCalls++;},set:()=>true});
  const parent={style:{},insertBefore(node){this.ghost=node;}};
  const makeNode=()=>({textContent:'',dataset:{},style:{setProperty(k,v){this[k]=v;},getPropertyValue(k){return this[k]||'';}},getContext:()=>context,parentElement:parent,cloneNode:()=>makeNode(),removeAttribute(){},setAttribute(){}});
  const root={querySelector:id=>{if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);}};
  const get=id=>root.querySelector(id),ui=createComboUI(root,tracker,()=>false);tracker.beginStage(1);
  for(let i=1;i<=30;i++)ui.onEvent(tracker.record(1,e(i)),i*.1);
  ui.render(3);assert.equal(get('#comboCount').textContent,'30');assert.equal(get('#comboBest').textContent,'30');assert.equal(get('#comboNotice').textContent,'突破 30');assert.equal(get('#comboPanel').dataset.tier,'1');
  ui.render(4);assert.equal(get('#comboNotice').textContent,'');assert.equal(get('#comboPanel').dataset.tier,'1');
  ui.onEvent(tracker.record(1,e(31,OUTCOME.miss)),4);ui.render(4);assert.equal(get('#comboCount').textContent,'0');assert.equal(get('#comboNotice').textContent,'連擊中斷');assert.equal(get('#comboPanel').dataset.broken,'true');
  ui.render(4.6);assert.equal(get('#comboNotice').textContent,'');assert.equal(get('#comboBest').textContent,'30');
  streak(tracker,1,32,81);ui.render(5);tracker.endStage(1);ui.clearTransient();tracker.beginStage(2);ui.render(5);
  assert.equal(get('#comboPanel').dataset.tier,'2');assert.equal(get('#comboCount').textContent,'50');assert.equal(get('#comboNotice').textContent,'');
  assert(drawCalls>0);assert.equal(parent.ghost.style.opacity,'0');
});
test('effects are bounded and reduced-motion draws static tiers without per-frame motion',()=>{
  function render(t,tier,reduced){
    const commands=[];const context=new Proxy({},{get:(_,key)=>(...args)=>commands.push([key,...args]),set:(_,key,val)=>{commands.push([key,val]);return true;}});
    drawComboFX(context,t,tier,null,null,null,reduced);return commands;
  }
  for(let tier=0;tier<=3;tier++){const a=render(5,tier,true),b=render(30,tier,true);assert.deepEqual(a,b);assert(a.length<400);}
  assert.notDeepEqual(render(5,3,false),render(6,3,false));assert(render(5,3,false).length<400);
});

test('each increment restarts the same centered jelly, ghost and flash; no queued bounce or motion under reduced preference',()=>{
 const tracker=new ComboTracker();tracker.beginStage(1);
 const nodes=new Map(),parent={style:{},insertBefore(node){this.ghost=node;}};
 const context=new Proxy({},{get:()=>()=>{},set:()=>true});
 const node=()=>({textContent:'',dataset:{},style:{setProperty(k,v){this[k]=v;},getPropertyValue(k){return this[k]||'';}},getContext:()=>context,parentElement:parent,cloneNode:()=>node(),removeAttribute(){},setAttribute(){}});
 const root={querySelector:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);}};
 let reduced=false;const ui=createComboUI(root,tracker,()=>reduced),number=root.querySelector('#comboCount');
 ui.onEvent(tracker.record(1,e(1)),1);ui.render(1.0432);
 assert.equal(number.style.transform,'scale(1.240,0.760)');assert.equal(number.style.transformOrigin,'center center');
 assert(Number(parent.ghost.style.opacity)>0);assert.match(number.style.filter,/brightness/);
 ui.render(1.1224);assert.equal(number.style.transform,'scale(0.840,1.320)');
 // An increment within the previous animation must restart immediately.
 ui.onEvent(tracker.record(1,e(2)),1.14);ui.render(1.14);
 assert.equal(number.textContent,'2');assert.equal(number.style.transform,'scale(1.000,1.000)');
 ui.render(1.1832);assert.equal(number.style.transform,'scale(1.240,0.760)');
 ui.render(1.54);assert.equal(number.style.transform,'scale(1.000,1.000)');assert.equal(parent.ghost.style.opacity,'0');assert.equal(number.style.filter,'');
 reduced=true;ui.onEvent(tracker.record(1,e(3)),1.55);ui.render(1.5932);
 assert.equal(number.textContent,'3');assert.equal(number.style.transform,'scale(1.000,1.000)');assert.equal(parent.ghost.style.opacity,'0');assert.equal(number.style.filter,'');
});
