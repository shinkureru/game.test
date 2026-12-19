import test from 'node:test';
import assert from 'node:assert/strict';
import {ROYAL_COMMISSIONS,ROYAL_RULES,commissionFor} from '../royal-catalog.js';
import {ITEM_BY_ID} from '../items.js';
test('royal catalog maps unique commissions to existing material and art',()=>{
 assert.equal(new Set(ROYAL_COMMISSIONS.map(c=>c.id)).size,4);
 for(const c of ROYAL_COMMISSIONS){assert.equal(ITEM_BY_ID[c.itemId].tool,c.tool);assert.equal(commissionFor(c.itemId),c);assert.ok(Object.isFrozen(c));}
 assert.equal(commissionFor('unknown'),null);
});
test('royal contract preserves existing special visitor bounds',()=>{
 assert.deepEqual(ROYAL_RULES,{chance:.08,maxActive:1,hits:3,timeBonus:2,completionMultiplier:2});
});
