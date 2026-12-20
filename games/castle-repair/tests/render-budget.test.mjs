import test from 'node:test';import assert from 'node:assert/strict';import {createRenderBudget} from '../render-budget.js';
test('120Hz callbacks render near 60Hz; 60Hz callbacks are not halved',()=>{for(const hz of [60,120]){const b=createRenderBudget();let n=0;for(let i=0;i<hz*3;i++)if(b.due(i*1000/hz))n++;assert(n>=179&&n<=181);}});
test('slow windows lower ambient quality and healthy windows restore it',()=>{const b=createRenderBudget();for(let i=0;i<=90;i++)b.sample(i*1000/30,15);assert.equal(b.low,true);b.reset();for(let i=0;i<=360;i++)b.sample(i*1000/60,4);assert.equal(b.low,false);});
test('pause reset does not count hidden time',()=>{const b=createRenderBudget();b.sample(0,5);b.reset();assert.equal(b.sample(100000,5),null);assert.equal(b.due(100000),true);});
