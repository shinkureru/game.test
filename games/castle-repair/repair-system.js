import {TOOLS} from './layout.js';
export const REQUIRED_HITS=3;
export const OUTCOME=Object.freeze({correct:'correct',complete:'complete',wrong:'wrong',unavailable:'unavailable',miss:'miss'});

// Owns progress and result events; independent of DOM, rendering, sound and timer.
// A consumed projectile can only resolve once, even when a duplicate callback arrives.
export class RepairSystem{
  constructor(flow,{onEvent=()=>{}}={}){
    this.flow=flow;this.onEvent=onEvent;this.orders=new Map();this.resolved=new Set();
    this.stats={correct:0,wrong:0,unavailable:0,miss:0,completed:0};
  }
  progress(roomId){
    const v=this.flow.get(roomId),order=this.orders.get(roomId);
    return v&&order?.visitorId===v.id?order.points:0;
  }
  onVisitorEvent(event){
    if(event.kind==='reserved'||event.kind==='released'){
      const order=this.orders.get(event.roomId);
      if(event.kind==='reserved'||order?.visitorId===event.visitorId)this.orders.delete(event.roomId);
    }
  }
  preview(roomId,type){
    const order=this.flow.waitingOrder(roomId);
    if(!order)return OUTCOME.unavailable;
    return order.item.tool===type?OUTCOME.correct:OUTCOME.wrong;
  }
  resolve(result){
    if(!result||!Number.isInteger(result.id)||!TOOLS.includes(result.type)||!['hit','miss'].includes(result.kind)||this.resolved.has(result.id))return null;
    this.resolved.add(result.id);
    const order=result.kind==='hit'?this.flow.waitingOrder(result.roomId):null;
    let outcome=result.kind==='miss'?OUTCOME.miss:this.preview(result.roomId,result.type),points=order?this.progress(result.roomId):0;
    if(outcome===OUTCOME.correct){
      points++;
      this.orders.set(result.roomId,{visitorId:order.id,points});
      this.stats.correct++;
      if(points===REQUIRED_HITS){
        // Complete exactly once. The flow transitions synchronously into collecting.
        if(!this.flow.complete(result.roomId,order.id))throw new Error('Repair completion lost its waiting order');
        this.stats.completed++;outcome=OUTCOME.complete;
      }
    }else this.stats[outcome]++;
    const event=Object.freeze({...result,outcome,visitorId:order?.id??null,item:order?.item??null,points,required:REQUIRED_HITS});
    this.onEvent(event);return event;
  }
  // Includes orders on their way to the table, so supplies can arrive early.
  demand(){
    const result=Object.fromEntries(TOOLS.map(t=>[t,0]));
    for(const v of this.flow.visitors)if(['approaching','tossing','waiting'].includes(v.state))
      result[v.item.tool]+=REQUIRED_HITS-this.progress(v.room.id);
    return result;
  }
}

// Availability floor: if the six-slot tray is full it contains all four types.
// Refill absent types first, favoring current demand; weighted shortage for bonus slots.
// Already held and arriving tools count as inventory; flights do not.
export function chooseSupply(bodies,demand,random=Math.random,weight=3){
  const available=Object.fromEntries(TOOLS.map(t=>[t,0]));
  for(const b of bodies)if(TOOLS.includes(b.type))available[b.type]++;
  const missing=TOOLS.filter(t=>available[t]===0);
  const choices=missing.length?missing:TOOLS;
  const weights=choices.map(t=>1+weight*Math.max(0,(demand[t]||0)-available[t]));
  let roll=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<choices.length;i++){roll-=weights[i];if(roll<0)return choices[i];}
  return choices.at(-1);
}
