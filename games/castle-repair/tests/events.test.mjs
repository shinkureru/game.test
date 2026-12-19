import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGE_EVENTS,eventForStage} from '../event-catalog.js';
import {ACHIEVEMENTS,eligibleAchievements} from '../achievement-catalog.js';
test('events are deterministic, bounded and immutable',()=>{
 assert.equal(eventForStage(1),null);
 assert.equal(eventForStage(3),STAGE_EVENTS[0]);
 assert.equal(eventForStage(15),STAGE_EVENTS[0]);
 assert.throws(()=>eventForStage(0),RangeError);
 assert.ok(STAGE_EVENTS.every(Object.isFrozen));
});
test('achievement candidates use genuine bounded settlement fields',()=>{
 assert.deepEqual(eligibleAchievements({completed:0,specialCompleted:0}),[]);
 assert.deepEqual(eligibleAchievements({completed:10,specialCompleted:1}).map(a=>a.id),['first-repair','ten-repairs','royal-service']);
 assert.throws(()=>eligibleAchievements({completed:1,specialCompleted:2}),RangeError);
 assert.equal(new Set(ACHIEVEMENTS.map(a=>a.id)).size,ACHIEVEMENTS.length);
});
