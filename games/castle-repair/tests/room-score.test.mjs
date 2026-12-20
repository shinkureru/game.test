import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoomLedger,recordRoomEvent,sealRoomLedger,roomBonuses} from '../room-score.js';
import {scoreStage,ScoreBook,BALANCED_BEST_SCORE_KEY,ROOM_BEST_SCORE_KEY} from '../score-system.js';
import {simulate} from '../tools/balance-sim.mjs';

test('room bonuses are base-only, completion includes special base, errors pay nothing',()=>{
 const ledger=newRoomLedger();
 for(const id of ['forge','cloth','wood'])for(let i=0;i<3;i++)recordRoomEvent(ledger,{roomId:id,outcome:i===2?'complete':'correct',special:id==='cloth'});
 for(const outcome of ['wrong','miss','unavailable'])recordRoomEvent(ledger,{roomId:'cloth',outcome});
 const stage={round:1,index:0,correct:9,completed:3,specialCompleted:1,wrong:0,miss:0,unavailable:0,bonus:6,feverHitBonus:100,feverRepairBonus:250};
 const combo={token:1,correct:9,errors:0,localPeak:9,current:9,best:9,stageBreaks:0};
 const sealed=sealRoomLedger(ledger);assert(Object.isFrozen(sealed.cloth));ledger.cloth.hits=100;
 const base=scoreStage(stage,combo),score=scoreStage({...stage,roomLedger:sealed},combo);
 assert.deepEqual(roomBonuses(sealed,stage),{hit:90,repair:125});
 assert.equal(score.total-base.total,215);assert.equal(score.feverHitBonus,base.feverHitBonus);
 assert.equal(scoreStage({...stage,roomLedger:ledger},combo),null);
 assert.equal(scoreStage({...stage,roomLedger:{...sealed,forge:{hits:3,completed:1,special:2}}},combo),null);
 const data=new Map([[BALANCED_BEST_SCORE_KEY,'old']]),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 const book=new ScoreBook({storage,recordKey:ROOM_BEST_SCORE_KEY});
 assert(book.record({...stage,roomLedger:sealed},combo));assert.equal(data.get(BALANCED_BEST_SCORE_KEY),'old');
});
test('paired real-flight stages: only score/rank changes, time/accuracy/reward remain identical',t=>{
 const rows=[];
 for(const skill of ['novice','regular','expert','idle'])for(const ordinal of [1,3,12]){
  const config={skill,ordinal,seed:4420,boosted:ordinal===12};
  const a=simulate(config),b=simulate({...config,roomMultipliers:true});
  const {score:old,rank:oldRank,roomBonus:unused,...sameA}=a;
  const {score:next,rank:newRank,roomBonus,...sameB}=b;
  assert.deepEqual(sameA,sameB);
  assert(roomBonus>=0);assert(next>=old);assert(next-old<=roomBonus);
  if(skill!=='idle')assert(roomBonus>0);
  rows.push({skill,ordinal,old,next,oldRank,newRank});
 }
 t.diagnostic(JSON.stringify(rows));
});
