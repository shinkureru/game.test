// Pure animation sampling. A four-row tally always lands on the immutable
// score exactly; negative penalty counts down only after positive rows.
const INTRO=.18, ROW=.54, COUNT=.40, ROWS=4;
export const DROP_AT=INTRO+ROWS*ROW+.12;
export const IMPACT_AT=DROP_AT+.42;
export const TALLY_END=IMPACT_AT+.70;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ease=x=>1-(1-x)**3;
export function sampleTally(score,t,instant=false){
  const time=instant?TALLY_END:clamp(Number.isFinite(t)?t:0,0,TALLY_END);
  const rows=score.points.map((row,i)=>{
    const p=clamp((time-INTRO-i*ROW)/COUNT);
    return {id:row.id,value:p===1?row.value:Math.round(row.value*ease(p))||0,progress:p,
      phase:time<INTRO+i*ROW?'pending':p<1?'active':'done'};
  });
  const drop=clamp((time-DROP_AT)/(IMPACT_AT-DROP_AT)),impact=Math.max(0,time-IMPACT_AT);
  const stamped=time>=IMPACT_AT;
  // Bounded impact, no full-screen strobes or unbounded particles.
  const bounce=stamped&&!instant?Math.sin(impact*27)*Math.max(0,1-impact/.34):0;
  return {time,rows,total:rows.reduce((sum,r)=>sum+r.value,0),
    rankVisible:time>=DROP_AT,stamped,done:time>=TALLY_END,
    y:instant?0:Math.round(-88*(1-drop*drop)+2*bounce),
    scale:instant?1:1+.34*(1-drop)+.12*Math.max(0,bounce),
    shake:instant?0:Math.round(5*bounce),
    impact:instant?1:impact};
}
export class TallyPlayback{
  constructor(score){this.score=score;this.time=0;this.lastRow=-1;this.stamped=false;}
  get model(){return sampleTally(this.score,this.time);}
  update(seconds,{skip=false}={}){
    const previous=this.time;
    this.time=skip?TALLY_END:Math.min(TALLY_END,this.time+(Number.isFinite(seconds)?clamp(seconds,0,.1):0));
    const cues=[];
    for(let i=0;i<ROWS;i++){
      if(this.time>=INTRO+i*ROW&&i>this.lastRow){this.lastRow=i;if(!skip)cues.push('row');}
    }
    if(!this.stamped&&this.time>=IMPACT_AT){this.stamped=true;cues.push('stamp');}
    return {model:sampleTally(this.score,this.time,skip),cues,finished:previous<TALLY_END&&this.time>=TALLY_END};
  }
}
