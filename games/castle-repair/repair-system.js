import {SPECIAL_TOOL_LIMIT} from './special-tools.js?v=0.14.6';
import {TOOLS} from './layout.js';
export const REQUIRED_HITS=3;
export const OUTCOME=Object.freeze({correct:'correct',complete:'complete',wrong:'wrong',unavailable:'unavailable',miss:'miss'});

// Owns progress and result events; independent of DOM, rendering, sound and timer.
// A consumed projectile can only resolve once, even when a duplicate callback arrives.
export class RepairSystem{
  constructor(flow,{onEvent=()=>{},specialTools=false}={}){
    this.flow=flow;this.onEvent=onEvent;this.specialTools=specialTools;this.closed=false;this.effectsUsed=0;this.orders=new Map();this.resolved=new Set();
    this.stats={correct:0,wrong:0,unavailable:0,miss:0,completed:0,abandoned:0,specialCompleted:0};
    if(specialTools)Object.assign(this.stats,{precisionPips:0,royalCompleted:0,royalSeals:0,supplyTokens:0});
  }
  close(){this.closed=true;}
  progress(roomId){
    const v=this.flow.get(roomId),order=this.orders.get(roomId);
    return v&&order?.visitorId===v.id?order.points:0;
  }
  sealed(roomId){const v=this.flow.get(roomId),o=this.orders.get(roomId);return !!(v&&o?.visitorId===v.id&&o.sealed);}
  onVisitorEvent(event){
    if(event.kind==='abandoned')this.stats.abandoned++;
    if(event.kind==='reserved'||event.kind==='released'||event.kind==='abandoned'){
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
    if(this.closed||!result||!Number.isInteger(result.id)||!TOOLS.includes(result.type)||!['hit','miss'].includes(result.kind)||this.resolved.has(result.id))return null;
    this.resolved.add(result.id);
    const order=result.kind==='hit'?this.flow.waitingOrder(result.roomId):null;
    let outcome=result.kind==='miss'?OUTCOME.miss:this.preview(result.roomId,result.type),points=order?this.progress(result.roomId):0;
    let effectApplied=null,royalSealAwarded=false;
    const effect=this.specialTools&&this.effectsUsed<SPECIAL_TOOL_LIMIT&&['precision','seal','supply'].includes(result.effect)?result.effect:null;
    if(effect)this.effectsUsed++;
    if(outcome===OUTCOME.correct){
      points++;
      if(effect==='precision'&&points<REQUIRED_HITS){points++;this.stats.precisionPips++;effectApplied=effect;}
      if(effect==='supply'){this.stats.supplyTokens++;effectApplied=effect;}
      let sealed=this.sealed(result.roomId);
      if(effect==='seal'&&order.commission&&order.special&&!sealed){sealed=true;effectApplied=effect;}
      this.orders.set(result.roomId,{visitorId:order.id,points,sealed});
      this.stats.correct++;
      this.flow.refreshPatience?.(result.roomId,order.id);
      if(points===REQUIRED_HITS){
        // Complete exactly once. The flow transitions synchronously into collecting.
        if(!this.flow.complete(result.roomId,order.id))throw new Error('Repair completion lost its waiting order');
        this.stats.completed++;if(order.special)this.stats.specialCompleted++;
        if(this.specialTools&&order.commission&&order.special){
          this.stats.royalCompleted++;
          if(sealed){this.stats.royalSeals++;royalSealAwarded=true;}
        }
        outcome=OUTCOME.complete;
      }
    }else this.stats[outcome]++;
    const event=Object.freeze({...result,outcome,visitorId:order?.id??null,item:order?.item??null,special:order?.special??null,commission:order?.commission??null,effectApplied,royalSealAwarded,points,required:REQUIRED_HITS});
    this.onEvent(event);return event;
  }
  // Includes orders on their way to the table, so supplies can arrive early.
  demand(){
    const result=Object.fromEntries(TOOLS.map(t=>[t,0]));
    for(const v of this.flow.activeVisitors??this.flow.visitors)if(['approaching','tossing','waiting'].includes(v.state))
      result[v.item.tool]+=REQUIRED_HITS-this.progress(v.room.id);
    return result;
  }
}
