import test from 'node:test';
import assert from 'node:assert/strict';
import {JOURNAL_ENTRIES,journalEntries} from '../journal-catalog.js';
import {STAGE_EVENTS} from '../event-catalog.js';
import {ROYAL_COMMISSIONS} from '../royal-catalog.js';
test('journal covers existing catalogs without changing identities',()=>{
 assert.deepEqual(journalEntries('event').map(e=>e.id),STAGE_EVENTS.map(e=>e.id));
 assert.deepEqual(journalEntries('commission').map(e=>[e.id,e.itemId,e.tool]),ROYAL_COMMISSIONS.map(e=>[e.id,e.itemId,e.tool]));
 assert.equal(new Set(JOURNAL_ENTRIES.map(e=>e.id)).size,JOURNAL_ENTRIES.length);
 assert.ok(JOURNAL_ENTRIES.every(e=>e.story&&Object.isFrozen(e)));
 assert.ok(Object.isFrozen(JOURNAL_ENTRIES));
 assert.ok(Object.isFrozen(journalEntries('event')));
 assert.throws(()=>journalEntries('unknown'),RangeError);
});
