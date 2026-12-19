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
