import test from 'node:test';
import assert from 'node:assert/strict';
import {NextToolQueue,NEXT_COUNT} from '../next-queue.js';
import {TOOLS} from '../layout.js';

test('exact ordered commitments, immutable read-only preview and one replacement per scheduled spawn',()=>{
 let plans=0;const q=new NextToolQueue(reserved=>{assert(Object.isFrozen(reserved));return TOOLS[plans++%TOOLS.length];});
 const first=q.fill();assert.equal(first.length,NEXT_COUNT);assert.deepEqual(first,TOOLS);
 for(let i=0;i<20;i++)assert.deepEqual(q.preview,first);
 assert.equal(plans,4);assert.equal(q.peek(),first[0]);assert.equal(q.commit('needle'),false);
 assert.deepEqual(q.preview,first);assert(q.commit(first[0]));assert.deepEqual(q.fill(),[...first.slice(1),first[0]]);
 assert.equal(plans,5);assert.deepEqual(first,TOOLS);
});
test('priority only promotes an existing tool, independent emergency swaps do not consume queue',()=>{
 let i=0;const q=new NextToolQueue(()=>TOOLS[i++%4]);q.fill();
 assert(q.prioritize('awl'));assert.deepEqual(q.preview,['awl','hammer','needle','mallet']);
 assert(!q.prioritize('awl'));assert(!q.prioritize('invalid'));
 assert(q.commit('awl'));assert.deepEqual(q.fill(),['hammer','needle','mallet','hammer']);
 q.reset();assert.equal(q.peek(),null);assert.equal(q.preview.length,0);assert.equal(q.fill().length,4);
});
test('invalid supply planner fails without publishing an invalid tool',()=>{
 const q=new NextToolQueue(()=>null);assert.throws(()=>q.fill(),TypeError);assert.deepEqual(q.preview,[]);
});
