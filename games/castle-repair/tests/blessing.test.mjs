import test from 'node:test';
import assert from 'node:assert/strict';
import {BlessingRun} from '../blessing-system.js';
import {BLESSINGS,MAX_PICKS,BASE_EFFECTS,EFFECT_LIMITS,validEffects} from '../blessing-catalog.js';
test('catalog IDs and effect keys are unique; default effects are zero and frozen',()=>{
 assert.equal(new Set(BLESSINGS.map(c=>c.id)).size,BLESSINGS.length);
 assert.equal(new Set(BLESSINGS.map(c=>c.effect)).size,BLESSINGS.length);
 assert.deepEqual(new BlessingRun().effects,BASE_EFFECTS);assert(validEffects(BASE_EFFECTS));assert(Object.isFrozen(BASE_EFFECTS));
});
test('offers are unique, immutable, stable on retry, sequential and single-use',()=>{
 const run=new BlessingRun({random:()=>.2});
 assert.equal(run.open(2),null);
 const a=run.open(1);assert.equal(a.choices.length,3);assert.equal(new Set(a.choices.map(c=>c.id)).size,3);
 assert.equal(run.open(1),a);assert.equal(run.open(2),null);assert(Object.isFrozen(a.choices));assert(a.choices.every(Object.isFrozen));
 assert.equal(run.choose(2,a.choices[0].id),null);assert.equal(run.choose(1,'fake'),null);
 const pick=run.choose(1,a.choices[0].id);assert.equal(run.level(pick.id),1);assert.equal(run.effects[pick.effect],pick.delta);
 assert.equal(run.choose(1,pick.id),null);assert.equal(run.open(1),null);assert(run.open(2));
});
test('limit, capped levels, and 3 choices until full across seeded builds',()=>{
 for(let seed=1;seed<=100;seed++){
   let n=seed;const run=new BlessingRun({random:()=>((n=Math.imul(n,1664525)+1013904223>>>0)/2**32)});
   for(let i=1;i<=MAX_PICKS;i++){
     const offer=run.open(i);assert.equal(offer.choices.length,3);
     for(const c of offer.choices)assert(c.level<=c.max);
     const chosen=offer.choices[i%3];assert(run.choose(i,chosen.id));assert(validEffects(run.effects));
   }
   assert(run.full);assert.equal(run.picks,MAX_PICKS);assert.equal(run.open(9),null);assert.equal(run.open(10),null);
   assert(run.owned.every(c=>c.level<=c.max));
   for(const [key,value] of Object.entries(run.effects))assert(value<=EFFECT_LIMITS[key]);
 }
});
test('weighted selection includes all tiers, with common more frequent than epic',()=>{
 let seed=898,counts={common:0,rare:0,epic:0};
 for(let i=0;i<5000;i++){
   const run=new BlessingRun({random:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)});
   counts[run.open(1).choices[0].rarity]++;
 }
 assert(counts.common>counts.rare&&counts.rare>counts.epic&&counts.epic>200);
});
test('each run has independent state and bounds invalid random values',()=>{
 for(const value of [NaN,-5,1,Infinity]){
   const r=new BlessingRun({random:()=>value});const offer=r.open(1);assert.equal(offer.choices.length,3);r.choose(1,offer.choices[0].id);
   assert.equal(new BlessingRun().picks,0);
 }
});
import {createRepairLoop} from '../repair-loop.js';
import {StageSession} from '../stage-system.js';
import {scoreStage,ScoreBook} from '../score-system.js';
test('effects change concrete runtime knobs while respecting the refill floor and default patience',()=>{
 const full={...EFFECT_LIMITS};
 const plain=createRepairLoop({random:()=>.5}),boost=createRepairLoop({random:()=>.5,blessings:full,difficulty:{spawnInterval:.75}});
 assert.equal(plain.visitors.patienceSeconds,10);assert.equal(boost.visitors.patienceSeconds,14);
 assert.equal(boost.visitors.get('forge').patience,14);assert.equal(boost.physics.spawnInterval,.70);
 assert.equal(boost.visitors.arrivalSpeed,1.16);assert.equal(boost.fever.duration,12);assert.equal(boost.fever.gap,7);
 full.patience=0;assert.equal(boost.repairs.stats.blessings.patience,4);
 for(let i=0;i<5;i++){boost.fever.complete();if(i<4)boost.fever.advance(7);}
 assert(boost.fever.active);assert.equal(boost.fever.remaining,12);
 boost.advance(.01);assert.equal(boost.physics.spawnInterval,.70);
 assert.throws(()=>createRepairLoop({blessings:{...BASE_EFFECTS,supply:100}}),TypeError);
});
test('patience boost is used for actual expiry and refresh; does not create progress',()=>{
 const l=createRepairLoop({random:()=>.5,blessings:{...BASE_EFFECTS,patience:4}});
 const v=l.visitors.get('forge');for(let i=0;i<13*60;i++)l.visitors.advance(1/60);
 assert.equal(v.state,'waiting');l.repairs.resolve({id:1,kind:'hit',roomId:'forge',type:v.item.tool});assert.equal(v.patience,14);
 for(let i=0;i<14*60;i++)l.visitors.advance(1/60);
 assert(v.abandoned);assert.equal(l.repairs.stats.correct,1);assert.equal(l.repairs.stats.completed,0);
});
test('stage seals blessing effects; score combines bonuses without falsifying hit or completion counts',()=>{
 const effects={...BASE_EFFECTS,hitScore:60,repairScore:300,specialScore:400};
 const stage=new StageSession();stage.start();stage.award(1);
 const stats={correct:3,completed:1,specialCompleted:1,wrong:0,unavailable:0,miss:0,blessings:effects};
 assert(stage.advance(32,stats));effects.hitScore=0;
 const score=scoreStage(stage.lastResult,{correct:3,errors:0,localPeak:3});
 assert.equal(score.blessingHitBonus,180);assert.equal(score.blessingRepairBonus,700);
 assert.equal(score.total,1740);assert.equal(score.correct,3);assert.equal(score.completed,1);assert.equal(score.bonus,2);
 assert.equal(scoreStage({...stage.lastResult,blessings:{...effects,hitScore:61}},{correct:3,errors:0,localPeak:3}),null);
 assert(Object.isFrozen(stage.lastResult.blessings));
});
test('blessing score record namespace does not replace the legacy local best',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const stage={round:1,index:0,correct:3,completed:1,wrong:0,miss:0,unavailable:0,bonus:2};
 const combo={token:1,correct:3,errors:0,localPeak:3,current:3,best:3,stageBreaks:0};
 new ScoreBook({storage}).record(stage,combo);
 const newBook=new ScoreBook({storage,recordKey:'castle-repair.blessings.best.v1'});assert.equal(newBook.best,null);
 newBook.record({...stage,blessings:{...BASE_EFFECTS,hitScore:60}},combo);
 assert.equal(data.size,2);assert.equal(new ScoreBook({storage}).best.total,610);
});
