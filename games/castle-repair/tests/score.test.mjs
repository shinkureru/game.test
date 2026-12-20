import test from 'node:test';
import assert from 'node:assert/strict';
import {ScoreBook,scoreStage,gradeFor,nextGrade,GRADES,BALANCED_BEST_SCORE_KEY} from '../score-system.js';
import {ComboTracker} from '../combo-system.js';
import {TallyPlayback,sampleTally,TALLY_END,IMPACT_AT} from '../score-timeline.js';
import {createScoreUI,paintGradeFX} from '../score-render.js';
const stage=(token=1,correct=12,completed=4,errors=0)=>({round:Math.floor((token-1)/5)+1,index:(token-1)%5,correct,completed,wrong:errors,miss:0,unavailable:0,bonus:completed*2});
const combo=(token=1,correct=12,errors=0,localPeak=correct)=>({token,correct,errors,localPeak,current:correct,best:correct,stagePeak:correct,stageBreaks:0});
const score=(correct,completed,errors,peak=correct)=>scoreStage(stage(1,correct,completed,errors),combo(1,correct,errors,peak));
test('score points add exactly and third hit is not counted twice; penalty never makes score negative',()=>{
  const s=score(12,4,2,6);assert.deepEqual(s.points.map(p=>p.value),[1200,1000,120,-120]);assert.equal(s.total,2200);assert.equal(s.accuracy,85);assert.equal(s.rank,'B');
  const bad=score(3,1,99,3);assert.equal(bad.total,0);assert.equal(bad.points[3].value,-610);assert.equal(bad.rank,'D');
  assert(Object.isFrozen(s));assert(Object.isFrozen(s.points));assert(s.points.every(Object.isFrozen));
  assert.equal(score(40,13,0,40).points[2].value,600);
});
test('grade boundaries use both actual score and accuracy; all six are reachable',()=>{
  for(const g of GRADES){assert.equal(gradeFor(g.score,g.accuracy),g.rank);if(g.rank!=='D'){assert.notEqual(gradeFor(g.score-1,g.accuracy),g.rank);assert.notEqual(gradeFor(g.score,g.accuracy-1),g.rank);}}
  assert.deepEqual([0,3,9,12,18,25].map(h=>score(h,Math.floor(h/3),0).rank),['D','C','B','A','S','SS']);
  assert.equal(gradeFor(20000,40),'D');assert.equal(nextGrade('SS'),null);
});
test('zero attempts, all three errors and wrong snapshots produce honest totals',()=>{
  assert.deepEqual([score(0,0,0).total,score(0,0,0).accuracy,score(0,0,0).rank],[0,0,'D']);
  const errors={...stage(1,9,3,2),miss:3,unavailable:4};const s=scoreStage(errors,combo(1,9,9,3));assert.equal(s.errors,9);assert.equal(s.accuracy,50);
  for(const invalid of [{...stage(),completed:5},{...stage(),bonus:99},{...stage(),correct:-1},{...stage(),wrong:NaN}])assert.equal(scoreStage(invalid,combo()),null);
  assert.equal(scoreStage(stage(),combo(1,12,0,13)),null);assert.equal(scoreStage(stage(),combo(1,11,0,11)),null);
});
test('carry never pays free score; local streak resets correctly within and between stages',()=>{
  const c=new ComboTracker();c.beginStage(1);for(let i=1;i<=100;i++)c.record(1,{id:i,outcome:'correct'});const first=c.endStage(1);assert.equal(first.localPeak,100);
  c.beginStage(2);const empty=c.endStage(2);assert.equal(empty.current,100);assert.equal(empty.localPeak,0);assert.equal(scoreStage(stage(2,0,0,0),empty).total,0);
  c.beginStage(3);c.record(3,{id:1,outcome:'correct'});c.record(3,{id:2,outcome:'wrong'});for(let i=3;i<=5;i++)c.record(3,{id:i,outcome:'correct'});const r=c.endStage(3);assert.equal(r.localPeak,3);assert.equal(r.stagePeak,101);assert.equal(r.best,101);
});
test('ledger rejects repeated/skipped stage tokens, wraps round totals, bounds history and keeps immutable snapshots',()=>{
  const b=new ScoreBook({storage:{}});assert.equal(b.record(stage(2),combo(2)),null);let first;
  for(let i=1;i<=12;i++){
    const s=b.record(stage(i),combo(i));assert(s);if(i===1)first=s;
    assert.equal(s.runTotal,s.total*i);assert.equal(s.roundTotal,s.total*((i-1)%5+1));
    assert.equal(s.history.length,Math.min(i,5));assert.equal(s.history.at(-1).token,i);
    assert.equal(b.record(stage(i),combo(i)),null);
  }
  assert.equal(first.history.length,1);assert.equal(first.runTotal,first.total);assert.equal(b.history[0].token,8);
});
test('local best survives reload, not cumulative score; invalid/storage failures are harmless',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const a=new ScoreBook({storage});const first=a.record(stage(),combo());assert(first.isBest);
  const b=new ScoreBook({storage});assert.equal(b.best.total,first.total);assert.equal(b.total,0);
  assert.equal(b.record(stage(1,3,1,0),combo(1,3)).isBest,false);assert.equal(b.best.total,first.total);
  const invalid=new ScoreBook({storage:{getItem:()=>JSON.stringify({total:-1,rank:'SS',accuracy:99})}});assert.equal(invalid.best,null);
  const denied=new ScoreBook({storage:{getItem(){throw Error('denied')},setItem(){throw Error('denied')}}});assert(denied.record(stage(),combo()));
});
test('tally animates successive rows, ends on exact immutable total and never dips below zero',()=>{
  const s=score(12,4,2,6);const a=new TallyPlayback(s);let last=0,rows=0,stamps=0,dips=0;
  while(!a.model.done){const {model,cues}=a.update(.016);rows+=cues.filter(c=>c==='row').length;stamps+=cues.filter(c=>c==='stamp').length;
    assert(model.total>=0);if(model.total<last)dips++;last=model.total;
    assert.equal(model.total,model.rows.reduce((sum,r)=>sum+r.value,0));}
  assert.equal(rows,4);assert.equal(stamps,1);assert(dips>0);assert.equal(last,s.total);assert(a.model.stamped);
  assert.deepEqual(a.update(1).cues,[]);
});
test('skip/reduced motion settles immediately, only one stamp; frame gaps are bounded',()=>{
  const s=score(25,8,0),a=new TallyPlayback(s);assert.equal(a.update(999).model.time,.1);
  const skipped=a.update(0,{skip:true});assert.equal(skipped.model.total,s.total);assert.equal(skipped.model.shake,0);assert.equal(skipped.model.y,0);assert.equal(skipped.model.scale,1);assert.deepEqual(skipped.cues,['stamp']);assert.deepEqual(a.update(0,{skip:true}).cues,[]);
  assert.equal(sampleTally(s,TALLY_END,true).total,s.total);
});
function mockUI({reduce=false}={}){
  const nodes=new Map(),jobs=new Map(),cues=[];let id=0,time=1,draws=0;
  const ctx=new Proxy({},{get:()=>()=>{draws++},set:()=>true});
  const get=k=>{if(!nodes.has(k))nodes.set(k,{dataset:{},style:{setProperty(){}},textContent:'',setAttribute(){},focus(){},getContext:()=>ctx,addEventListener(_,fn){this.click=fn;}});return nodes.get(k);};
  const ui=createScoreUI({querySelector:get,dataset:{}},{reduced:()=>reduce,onCue:(cue,rank)=>cues.push([cue,rank]),request:fn=>{jobs.set(++id,fn);return id;},cancel:key=>jobs.delete(key)});
  const advance=seconds=>{for(let i=0;i<seconds*60;i++){time+=1000/60;const current=[...jobs.values()];jobs.clear();current.forEach(fn=>fn(time));}};
  return {ui,get,jobs,cues,advance,draws:()=>draws};
}
test('score UI pauses on hidden tab and resumes; next action locked until tally, one final announcement',()=>{
  const {ui,get,jobs,cues,advance,draws}=mockUI(),book=new ScoreBook({storage:{}}),s=book.record(stage(),combo());
  ui.setVisible(true);ui.show(s);assert(get('#stageAction').disabled);assert(!get('#skipTally').hidden);assert.equal(get('#resultScore').textContent,'0');assert.equal(get('#scorePanel').dataset.revealed,'false');
  advance(1);const scoreBefore=get('#resultScore').textContent;ui.setVisible(false);assert.equal(jobs.size,0);advance(10);assert.equal(get('#resultScore').textContent,scoreBefore);
  ui.setVisible(true);advance(4);assert(ui.complete);assert(!get('#stageAction').disabled);assert(get('#skipTally').hidden);assert.equal(get('#resultGrade').textContent,s.rank);assert.equal(get('#scorePanel').dataset.revealed,'true');assert.equal(get('#resultScore').textContent,s.total.toLocaleString('en-US'));assert(get('#scoreAnnouncement').textContent.includes(s.rank));assert.equal(cues.filter(c=>c[0]==='stamp').length,1);assert(draws()>0);assert.equal(jobs.size,0);
  ui.hide();assert(get('#scorePanel').hidden);assert.equal(get('#scoreAnnouncement').textContent,'');
});
test('UI skip and reduced motion finish once; stale callbacks cannot restart a hidden result',()=>{
  const s=new ScoreBook({storage:{}}).record(stage(),combo());
  const m=mockUI();m.ui.setVisible(true);m.ui.show(s);m.advance(.5);m.get('#skipTally').click();m.get('#skipTally').click();assert(m.ui.complete);assert.equal(m.cues.filter(x=>x[0]==='stamp').length,1);assert.equal(m.jobs.size,0);
  const r=mockUI({reduce:true});r.ui.setVisible(true);r.ui.show(s);assert(r.ui.complete);assert.equal(r.jobs.size,0);assert.equal(r.cues.length,1);
});
test('grade effects are clipped, bounded, and static after impact, including SS',()=>{
  const s=score(25,8,0);let draws=0;const ctx=new Proxy({},{get:()=>()=>{draws++},set:()=>true});
  paintGradeFX(ctx,sampleTally(s,IMPACT_AT+.1),'SS');assert(draws>20&&draws<50);
  draws=0;paintGradeFX(ctx,sampleTally(s,TALLY_END,true),'SS');assert.equal(draws,1);
});


test('balanced ruleset has independent personal best and retains legacy record byte for byte',()=>{
 const legacy='castle-repair.arcade-specials.best.v1',original='{"total":390410,"rank":"SS","accuracy":100}';
 const data=new Map([[legacy,original]]),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const book=new ScoreBook({storage,recordKey:BALANCED_BEST_SCORE_KEY});assert.equal(book.best,null);
 assert(book.record(stage(),combo()).isBest);assert.equal(data.get(legacy),original);
 const restored=new ScoreBook({storage,recordKey:BALANCED_BEST_SCORE_KEY});assert.equal(restored.best.total,book.best.total);
});
