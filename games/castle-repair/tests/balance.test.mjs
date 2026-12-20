import test from 'node:test';
import assert from 'node:assert/strict';
import {matrix} from '../tools/balance-sim.mjs';

test('58 deterministic real-flight skill cases finish, preserve newcomer pace, bound closing rush and retain rank separation',t=>{
 const rows=matrix();assert.equal(rows.length,58);
 const by=skill=>rows.filter(r=>r.skill===skill);
 const max=(a,k)=>Math.max(...a.map(x=>x[k]));
 const min=(a,k)=>Math.min(...a.map(x=>x[k]));
 const novice=by('novice'),regular=by('regular'),expert=by('expert'),idle=by('idle')[0];
 assert.equal(idle.seconds,30);assert.equal(idle.completed,0);assert.equal(idle.reward,0);
 assert(min(novice,'seconds')>=40&&max(novice,'seconds')<=60);
 assert(novice.every(r=>['B','A'].includes(r.rank)));
 assert(min(regular,'seconds')>=60&&max(regular,'seconds')<=100);assert(regular.every(r=>r.rank==='S'));
 assert(min(expert,'seconds')>=60&&max(expert,'seconds')<=110);assert(expert.every(r=>r.rank==='SS'&&r.errors===0));
 assert(max(rows,'maxBlocked')<1.8&&max(rows,'maxNoWaiting')<1.4);
 assert(rows.every(r=>r.feverShare<.65&&r.reward<=28));
 assert(max(expert,'reward')>max(novice,'reward'));
 t.diagnostic(JSON.stringify({cases:rows.length,groups:['novice','regular','expert'].map(skill=>{const a=by(skill);return {skill,min:min(a,'seconds'),max:max(a,'seconds'),minReward:min(a,'reward'),maxReward:max(a,'reward')};})}));
});
