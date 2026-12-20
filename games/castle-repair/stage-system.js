import {sealRoomLedger} from './room-score.js';
import {STAGES} from './layout.js';

export const ROUND_DURATION=30, REPAIR_BONUS=2;
// Keep arcade throughput and full +2s rewards. Only unusually long
// stages enter closing rush: the displayed clock drains faster, not physics.
export const CLOSING_RUSH=Object.freeze({after:60,rate:1.75});
function timeToDeadline(remaining,elapsed){
  const normal=Math.max(0,CLOSING_RUSH.after-elapsed);
  return remaining<=normal?remaining:normal+(remaining-normal)/CLOSING_RUSH.rate;
}
function clockDebit(dt,elapsed){
  const normal=Math.min(dt,Math.max(0,CLOSING_RUSH.after-elapsed));
  return normal+(dt-normal)*CLOSING_RUSH.rate;
}
export const STAGE_STATE=Object.freeze({ready:'ready',running:'running',results:'results'});
// Difficulty grows each round, with sensible bounds to keep all four tools playable.
export function stageDifficulty(round,index){
  const level=(round-1)*STAGES.length+index;
  const capped=Math.min(level,24);
  return Object.freeze({level,arrivalSpeed:1+Math.min(capped*.035,.40),respawnScale:Math.max(.58,1-capped*.023),
    spawnInterval:Math.min(.93,.75+capped*.009),demandWeight:Math.max(.35,3-capped*.13)});
}

// A round clock measures active simulation time, never hidden/wall-clock time.
export class StageSession{
  constructor(){this.round=1;this.index=0;this.remaining=ROUND_DURATION;this.elapsed=0;this.state=STAGE_STATE.ready;this.bonus=0;this.completions=new Set();this.lastResult=null;}
  get closingRush(){return this.state===STAGE_STATE.running&&this.elapsed>=CLOSING_RUSH.after-1e-8;}
  get clockRate(){return this.closingRush?CLOSING_RUSH.rate:1;}
  get name(){return STAGES[this.index];}
  get difficulty(){return stageDifficulty(this.round,this.index);}
  start(){if(this.state!==STAGE_STATE.ready)return false;this.state=STAGE_STATE.running;return true;}
  award(visitorId){
    if(this.state!==STAGE_STATE.running||!Number.isInteger(visitorId)||visitorId<=0||this.completions.has(visitorId))return false;
    this.completions.add(visitorId);this.bonus+=REPAIR_BONUS;this.remaining+=REPAIR_BONUS;return true;
  }
  // Limit simulation to the interval inside the deadline. A hit in this interval
  // may award time before the interval is debited.
  slice(dt){return this.state===STAGE_STATE.running&&Number.isFinite(dt)&&dt>0?Math.min(dt,timeToDeadline(this.remaining,this.elapsed)):0;}
  advance(dt,stats){
    if(this.state!==STAGE_STATE.running||!Number.isFinite(dt)||dt<=0)return false;
    const consumed=Math.min(dt,timeToDeadline(this.remaining,this.elapsed));
    this.remaining=Math.max(0,this.remaining-clockDebit(consumed,this.elapsed));
    this.elapsed+=consumed;
    if(this.remaining>1e-8)return false;
    this.remaining=0;this.state=STAGE_STATE.results;
    this.lastResult=Object.freeze({round:this.round,index:this.index,name:this.name,bonus:this.bonus,
      correct:stats.correct,wrong:stats.wrong,unavailable:stats.unavailable,miss:stats.miss,completed:stats.completed,abandoned:stats.abandoned??0,specialCompleted:stats.specialCompleted??0,precisionPips:stats.precisionPips??0,royalCompleted:stats.royalCompleted??0,royalSeals:stats.royalSeals??0,supplyTokens:stats.supplyTokens??0,feverHitBonus:stats.feverHitBonus??0,feverRepairBonus:stats.feverRepairBonus??0,...(stats.roomLedger?{roomLedger:sealRoomLedger(stats.roomLedger)}:{}),blessings:stats.blessings?Object.freeze({...stats.blessings}):undefined});
    return true;
  }
  next(){
    if(this.state!==STAGE_STATE.results)return false;
    this.index++;
    if(this.index===STAGES.length){this.index=0;this.round++;}
    this.remaining=ROUND_DURATION;this.elapsed=0;this.bonus=0;this.completions.clear();this.state=STAGE_STATE.ready;return true;
  }
}
