// v0.10 scoring contract. Gameplay never reads scores or rank.
import {roomBonuses} from './room-score.js';
import {SPECIAL_TOOL_LIMIT,ROYAL_SEAL_SCORE} from './special-tools.js?v=0.14.6';
import {STAGES} from './layout.js';
import {BASE_EFFECTS,validEffects} from './blessing-catalog.js?v=0.13.0';
export const SCORE_RULES=Object.freeze({hit:100,complete:250,combo:20,comboCap:30,error:60});
export const GRADES=Object.freeze([
  Object.freeze({rank:'D',score:0,accuracy:0}),
  Object.freeze({rank:'C',score:600,accuracy:45}),
  Object.freeze({rank:'B',score:1400,accuracy:60}),
  Object.freeze({rank:'A',score:2400,accuracy:75}),
  Object.freeze({rank:'S',score:3600,accuracy:85}),
  Object.freeze({rank:'SS',score:5000,accuracy:95})
]);
export const HISTORY_LIMIT=5;
const nat=n=>Number.isSafeInteger(n)&&n>=0;
const MAX=Number.MAX_SAFE_INTEGER;
const sat=n=>Math.min(MAX,Math.max(0,n));
const validGrade=rank=>GRADES.some(g=>g.rank===rank);
const localKey='castle-repair.best-score.v1';
// Separate records because pre-closing-rush stages could last 10 minutes.
// Legacy records are deliberately never read, deleted, or overwritten here.
export const BALANCED_BEST_SCORE_KEY='castle-repair.arcade-specials.best.v2';
export const ROOM_BEST_SCORE_KEY='castle-repair.room-multipliers.best.v3';
const safe=fn=>{try{return fn();}catch{return undefined;}};
export function gradeFor(score,accuracy){
  return GRADES.reduce((rank,g)=>score>=g.score&&accuracy>=g.accuracy?g.rank:rank,'D');
}
export function nextGrade(rank){return GRADES[GRADES.findIndex(g=>g.rank===rank)+1]??null;}
// A sealed stage snapshot + ComboTracker's local (newly earned) peak is the
// only source of truth. The carried run-wide streak cannot grant free points.
export function scoreStage(stage,combo){
  if(!stage||!combo||![stage.correct,stage.completed,stage.wrong,stage.unavailable,stage.miss,stage.bonus,combo.localPeak].every(nat))return null;
  const specialCompleted=stage.specialCompleted??0,abandoned=stage.abandoned??0;
  const feverHitBonus=stage.feverHitBonus??0,feverRepairBonus=stage.feverRepairBonus??0;
  if(!nat(feverHitBonus)||!nat(feverRepairBonus)||feverHitBonus%100||feverRepairBonus%250||feverHitBonus>stage.correct*100||feverRepairBonus>(stage.completed+specialCompleted)*250)return null;
  if(!nat(specialCompleted)||specialCompleted>stage.completed||!nat(abandoned))return null;
  const precisionPips=stage.precisionPips??0,royalCompleted=stage.royalCompleted??0,royalSeals=stage.royalSeals??0,supplyTokens=stage.supplyTokens??0;
  if(![precisionPips,royalCompleted,royalSeals,supplyTokens].every(nat)||royalCompleted>specialCompleted||royalSeals>royalCompleted||
    precisionPips+royalSeals+supplyTokens>SPECIAL_TOOL_LIMIT||precisionPips+royalSeals+supplyTokens>stage.correct||!nat(stage.correct+precisionPips))return null;
  const royalSealBonus=royalSeals*ROYAL_SEAL_SCORE;
  const errors=stage.wrong+stage.unavailable+stage.miss;
  if(!nat(errors)||!nat(stage.correct+errors)||stage.completed>Math.floor((stage.correct+precisionPips)/3)||stage.bonus!==stage.completed*2||
    combo.correct!==stage.correct||combo.errors!==errors||combo.localPeak>stage.correct||
    (stage.correct>0&&combo.localPeak===0))return null;
  const effects=stage.blessings??BASE_EFFECTS;
  if(!validEffects(effects))return null;
  const blessingHitBonus=stage.correct*effects.hitScore;
  const blessingRepairBonus=stage.completed*effects.repairScore+specialCompleted*effects.specialScore;
  const {hit,complete,combo:weight,comboCap,error}=SCORE_RULES;
  const rooms=roomBonuses(stage.roomLedger,stage,hit,complete);if(!rooms)return null;
  const values=[stage.correct*hit+feverHitBonus+blessingHitBonus+rooms.hit,(stage.completed+specialCompleted)*complete+feverRepairBonus+blessingRepairBonus+royalSealBonus+rooms.repair,Math.min(combo.localPeak,comboCap)*weight];
  const subtotal=values.reduce((a,b)=>a+b,0);
  if(!values.every(nat)||!nat(subtotal))return null;
  const penalty=Math.min(subtotal,sat(errors*error));
  const points=Object.freeze([
    Object.freeze({id:'hits',count:stage.correct,value:values[0]}),
    Object.freeze({id:'repairs',count:stage.completed,value:values[1]}),
    Object.freeze({id:'combo',count:combo.localPeak,value:values[2]}),
    Object.freeze({id:'errors',count:errors,value:-penalty||0})
  ]);
  const total=subtotal-penalty,attempts=stage.correct+errors,accuracy=attempts?Math.floor(stage.correct/attempts*100):0;
  const rank=gradeFor(total,accuracy);
  return Object.freeze({total,rank,accuracy,attempts,errors,correct:stage.correct,completed:stage.completed,specialCompleted,abandoned,precisionPips,royalCompleted,royalSeals,supplyTokens,royalSealBonus,roomHitBonus:rooms.hit,roomRepairBonus:rooms.repair,feverHitBonus,feverRepairBonus,blessingHitBonus,blessingRepairBonus,localPeak:combo.localPeak,bonus:stage.bonus,points});
}
function validBest(value){
  return value&&nat(value.total)&&validGrade(value.rank)&&nat(value.accuracy)&&value.accuracy<=100&&gradeFor(value.total,value.accuracy)===value.rank;
}
const rankIndex=rank=>GRADES.findIndex(g=>g.rank===rank);
// Only the best individual stage is durable. The session's bounded recent
// ledger and cumulative totals intentionally reset on reload along with Combo.
export class ScoreBook{
  #lastToken=0;
  #total=0;
  #roundTotal=0;
  #recent=[];
  #best=null;
  #last=null;
  constructor({storage,recordKey=localKey}={}){
    this.recordKey=recordKey;
    this.storage=storage??safe(()=>globalThis.localStorage);
    const saved=safe(()=>JSON.parse(this.storage?.getItem(this.recordKey)||'null'));
    if(validBest(saved))this.#best=Object.freeze({total:saved.total,rank:saved.rank,accuracy:saved.accuracy});
  }
  get last(){return this.#last;}
  get total(){return this.#total;}
  get best(){return this.#best;}
  get history(){return Object.freeze(this.#recent.slice());}
  // Strict session order, one committed score per finished stage, no replays,
  // including at the loop from stage 5 to stage 1.
  record(stage,combo){
    const token=this.#lastToken+1;
    if(!stage||!combo||combo.token!==token||stage.round!==Math.floor((token-1)/STAGES.length)+1||stage.index!==(token-1)%STAGES.length)return null;
    const score=scoreStage(stage,combo);if(!score||![combo.current,combo.best,combo.stageBreaks].every(nat)||combo.best<combo.current||combo.stageBreaks>score.errors)return null;
    this.#lastToken=token;
    this.#total=sat(this.#total+score.total);
    this.#roundTotal=sat((stage.index===0?0:this.#roundTotal)+score.total);
    const entry=Object.freeze({token,round:stage.round,index:stage.index,total:score.total,rank:score.rank});
    this.#recent.push(entry);if(this.#recent.length>HISTORY_LIMIT)this.#recent.shift();
    const previous=this.#best;
    const isBest=!previous||score.total>previous.total||(score.total===previous.total&&rankIndex(score.rank)>rankIndex(previous.rank));
    if(isBest){this.#best=Object.freeze({total:score.total,rank:score.rank,accuracy:score.accuracy});safe(()=>this.storage?.setItem(this.recordKey,JSON.stringify(this.#best)));}
    this.#last=Object.freeze({...score,token,round:stage.round,index:stage.index,runTotal:this.#total,roundTotal:this.#roundTotal,
      currentCombo:combo.current,runBestCombo:combo.best,breaks:combo.stageBreaks,history:this.history,best:this.#best,isBest});
    return this.#last;
  }
}
