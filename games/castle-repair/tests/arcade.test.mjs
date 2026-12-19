import test from 'node:test';
import assert from 'node:assert/strict';
import {VisitorFlow,PATIENCE_SECONDS} from '../visitors.js';
import {RepairSystem} from '../repair-system.js';
import {ITEM_BY_ID} from '../items.js';
const run=(flow,seconds)=>{for(let i=0;i<Math.round(seconds*60);i++)flow.advance(1/60);};
function setup(){
 const events=[];let repairs;
 const flow=new VisitorFlow({nextItem:()=>ITEM_BY_ID.armor,random:()=>.5,onEvent:e=>{events.push(e);repairs?.onVisitorEvent(e);}});
 repairs=new RepairSystem(flow);flow.prime();let id=0;
 return {flow,repairs,events,hit:(type='hammer',kind='hit')=>repairs.resolve({id:++id,type,kind,roomId:'forge'})};
}
test('10-second patience expires exactly once, no completion or score progress, queue replaces visitor',()=>{
 const {flow,repairs,events}=setup(),old=flow.get('forge'),next=flow.slots.get('forge').queue[0];
 run(flow,9.9);assert.equal(old.state,'waiting');run(flow,.1);assert(old.abandoned);assert.equal(old.state,'collecting');
 assert.equal(repairs.stats.completed,0);assert.equal(repairs.progress('forge'),0);assert.equal(events.filter(e=>e.kind==='abandoned'&&e.visitorId===old.id).length,1);
 run(flow,1.5);assert.equal(flow.waitingOrder('forge').id,next.id);assert(flow.visitors.length<=12);
});
test('correct contact refreshes patience; wrong and miss never refresh; abandoned partial order is cleared',()=>{
 const {flow,repairs,hit}=setup(),old=flow.get('forge');run(flow,9);hit();assert.equal(old.patience,PATIENCE_SECONDS);
 run(flow,8);hit('awl');hit('hammer','miss');assert(old.patience<2.1);run(flow,2);
 assert(old.abandoned);assert.equal(repairs.progress('forge'),0);assert.equal(repairs.stats.correct,1);assert.equal(repairs.stats.completed,0);
});
test('special arrivals are capped across queued, active and departing visitors',()=>{
 const flow=new VisitorFlow({random:()=>0,nextItem:()=>ITEM_BY_ID.armor});flow.prime();
 const v=flow.spawn('forge');assert(v?.special);assert.equal(v.special.id,'knight');
 run(flow,8);assert.equal(flow.visitors.filter(v=>v.special).length,1);
 for(let n=0;n<60*33;n++){flow.advance(1/60);assert(flow.visitors.filter(v=>v.special).length<=1);}
});
test('special completion counted once, abandoned special never counts',()=>{
 const {flow,hit,repairs}=setup(),v=flow.get('forge');v.special={id:'knight',kind:'guard'};
 hit();hit();const e=hit();assert.equal(e.special,'knight');assert.equal(repairs.stats.specialCompleted,1);
 hit();assert.equal(repairs.stats.specialCompleted,1);
 const other=flow.get('wood');other.special={id:'wizard'};run(flow,10);assert(other.abandoned);assert.equal(repairs.stats.specialCompleted,1);
});
import {scoreStage} from '../score-system.js';
test('special adds 250 points to completion ledger and rejects impossible counts',()=>{
 const stage={correct:3,completed:1,specialCompleted:1,wrong:0,miss:0,unavailable:0,bonus:2};
 const combo={correct:3,errors:0,localPeak:3};
 const score=scoreStage(stage,combo);assert.equal(score.points[1].value,500);assert.equal(score.total,860);
 assert.equal(scoreStage({...stage,specialCompleted:2},combo),null);
});
