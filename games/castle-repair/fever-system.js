// No wall-clock timers or DOM. One instance per stage.
export const FEVER=Object.freeze({required:5,gap:5,duration:8,intervalFloor:.70,rate:1.3});
export class FeverSystem{
  constructor({onEvent=()=>{},duration=FEVER.duration,gap=FEVER.gap}={}){this.duration=Number.isFinite(duration)?Math.min(12,Math.max(FEVER.duration,duration)):FEVER.duration;this.gap=Number.isFinite(gap)?Math.min(7,Math.max(FEVER.gap,gap)):FEVER.gap;this.onEvent=onEvent;this.time=0;this.last=-Infinity;this.chain=0;this.until=0;}
  get active(){return this.until>this.time+1e-8;}
  get remaining(){return this.active?this.until-this.time:0;}
  advance(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    const was=this.active;this.time+=dt;
    if(was&&!this.active){this.until=0;this.chain=0;this.last=-Infinity;this.onEvent({kind:'end'});}
    if(!this.active&&this.time-this.last>this.gap+1e-8)this.chain=0;
  }
  complete(){
    if(this.active)return false;
    this.chain=this.time-this.last<=this.gap+1e-8?this.chain+1:1;
    this.last=this.time;
    if(this.chain<FEVER.required)return false;
    this.until=this.time+this.duration;this.chain=FEVER.required;this.onEvent({kind:'start'});return true;
  }
  interval(base){return this.active?Math.max(FEVER.intervalFloor,base/FEVER.rate):base;}
}
