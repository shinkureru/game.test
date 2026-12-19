import {OUTCOME} from './repair-system.js?v=0.12.4';

export const COMBO_THRESHOLDS=Object.freeze([30,50,100]);
export function comboTier(count){return count>=100?3:count>=50?2:count>=30?1:0;}
const success=new Set([OUTCOME.correct,OUTCOME.complete]);
const failure=new Set([OUTCOME.wrong,OUTCOME.unavailable,OUTCOME.miss]);

// One tracker per run, independent of stage, drawing and sound. A stage token
// isolates projectile IDs, which are intentionally reused by fresh physics.
export class ComboTracker{
  #active=null;
  #lastToken=0;
  #seen=new Set();
  #stage=null;
  #count=0;
  #best=0;
  #breaks=0;
  #lastResult=null;
  get count(){return this.#count;}
  get best(){return this.#best;}
  get tier(){return comboTier(this.#count);}
  get breaks(){return this.#breaks;}
  get lastResult(){return this.#lastResult;}
  beginStage(token){
    if(this.#active!==null||!Number.isSafeInteger(token)||token<=this.#lastToken)return false;
    this.#lastToken=token;this.#active=token;this.#seen.clear();
    this.#stage={start:this.#count,peak:this.#count,correct:0,errors:0,breaks:0,tierUps:0,localCount:0,localPeak:0};
    return true;
  }
  record(token,event){
    if(this.#active===null||token!==this.#active||!event||!Number.isSafeInteger(event.id)||event.id<=0||
        (!success.has(event.outcome)&&!failure.has(event.outcome))||this.#seen.has(event.id))return null;
    this.#seen.add(event.id);
    const previous=this.#count,previousTier=this.tier;
    let kind='hit',milestone=null;
    if(success.has(event.outcome)){
      this.#stage.correct++;this.#stage.localCount++;this.#stage.localPeak=Math.max(this.#stage.localPeak,this.#stage.localCount);this.#count++;this.#best=Math.max(this.#best,this.#count);
      this.#stage.peak=Math.max(this.#stage.peak,this.#count);
      if(this.tier>previousTier){kind='tier-up';milestone=COMBO_THRESHOLDS[this.tier-1];this.#stage.tierUps++;}
    }else{
      this.#stage.errors++;this.#stage.localCount=0;this.#count=0;kind=previous>0?'break':'error';
      if(previous>0){this.#breaks++;this.#stage.breaks++;}
    }
    // 'tier-up' is the single event the future audio layer subscribes to.
    return Object.freeze({kind,token,id:event.id,outcome:event.outcome,previous,count:this.#count,
      best:this.#best,tier:this.tier,previousTier,milestone});
  }
  endStage(token){
    if(this.#active===null||token!==this.#active)return null;
    const s=this.#stage;
    this.#lastResult=Object.freeze({token,start:s.start,current:this.#count,stagePeak:s.peak,best:this.#best,
      correct:s.correct,errors:s.errors,localPeak:s.localPeak,stageBreaks:s.breaks,totalBreaks:this.#breaks,tierUps:s.tierUps,tier:this.tier});
    this.#active=null;this.#stage=null;this.#seen.clear();
    return this.#lastResult;
  }
}
