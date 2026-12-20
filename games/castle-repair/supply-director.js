import {NextToolQueue} from './next-queue.js?v=0.21-next';
import {TOOLS} from './layout.js?v=0.10.2';
import {ITEMS} from './items.js';
import {PHYSICS,firstRoomHit} from './tool-physics.js?v=0.21-pick-badge';
import {REQUIRED_HITS} from './repair-system.js?v=0.14.6';

const zero=()=>Object.fromEntries(TOOLS.map(type=>[type,0]));
const weighted=(types,weight,random)=>{
  const weights=types.map(t=>Math.max(.001,weight(t)));
  let roll=random()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<types.length;i++){roll-=weights[i];if(roll<0)return types[i];}
  return types.at(-1);
};

// Inventory and demand are computed from the live state; the planner never
// rewrites a customer or in-flight projectile. Flight credit is room-specific.
export function supplySnapshot(flow,repairs,physics){
  const stock=zero(),resting=zero(),entering=zero(),held=zero(),active=zero(),waiting=zero(),soon=zero(),queued=zero(),heads=zero(),credit=zero();
  for(const b of physics.bodies){
    stock[b.type]++;
    if(b.state==='tray')resting[b.type]++;
    else if(b.state==='entering')entering[b.type]++;
    else if(b.state==='held')held[b.type]++;
  }
  const orders=new Map();
  for(const v of flow.activeVisitors){
    if(!['approaching','tossing','waiting'].includes(v.state))continue;
    const remaining=REQUIRED_HITS-repairs.progress(v.room.id);
    orders.set(v.room.id,{type:v.item.tool,remaining,waiting:v.state==='waiting',credited:0});
    active[v.item.tool]+=remaining;
  }
  for(const f of physics.flights){
    const life=Math.max(0,PHYSICS.flightLife-f.age);
    const hit=firstRoomHit(f.x,f.y,f.x+f.vx*life,f.y+f.vy*life,physics.rooms);
    const order=hit&&orders.get(hit.room.id);
    // Only a currently actionable order receives flight credit.
    if(order?.waiting&&order.type===f.type&&order.credited<order.remaining){order.credited++;credit[f.type]++;}
  }
  for(const order of orders.values()){
    const net=order.remaining-order.credited;
    (order.waiting?waiting:soon)[order.type]+=net;
  }
  for(const slot of flow.slots.values()){
    slot.queue.forEach((v,i)=>{queued[v.item.tool]+=REQUIRED_HITS;if(i===0)heads[v.item.tool]+=REQUIRED_HITS;});
  }
  return {stock,resting,entering,held,active,waiting,soon,queued,heads,credit};
}

// Bounded, category-local shuffle bags retain every item without forcing an
// incompatible category into an already full tray. Category choice is adaptive.
export class SupplyDirector{
  constructor(flow,repairs,physics,{random=Math.random,demandWeight=3,forecast=false,onExchange=()=>{}}={}){
    this.flow=flow;this.repairs=repairs;this.physics=physics;this.random=random;this.demandWeight=demandWeight;this.onExchange=onExchange;
    this.bags=new Map();this.blockedFor=0;this.exchanges=0;this.priority=false;
    this.nextQueue=forecast?new NextToolQueue(reserved=>{
      const s=this.snapshot();
      for(const type of reserved)s.stock[type]++;
      return this.chooseFromSnapshot(s,this.random);
    }):null;
  }
  snapshot(){return supplySnapshot(this.flow,this.repairs,this.physics);}
  nextItem({phase='queue'}={}){
    const s=this.snapshot(),uncommitted=t=>s.stock[t]+s.credit[t]-s.active[t]-s.queued[t];
    const surplus=TOOLS.filter(t=>uncommitted(t)>0);
    const choices=surplus.length?surplus:TOOLS;
    // Initial orders use distinct available types whenever possible. Later
    // customers favor surplus first, then current inventory and diversity.
    const type=weighted(choices,t=>surplus.length?uncommitted(t)*3:
      (1+s.stock[t]*2)/(1+s.active[t]*.40+s.queued[t]*.22),this.random);
    let bag=this.bags.get(type);
    if(!bag?.length){
      bag=ITEMS.filter(item=>item.tool===type);
      for(let i=bag.length-1;i>0;i--){const j=Math.min(i,Math.floor(this.random()*(i+1)));[bag[i],bag[j]]=[bag[j],bag[i]];}
      this.bags.set(type,bag);
    }
    return bag.pop();
  }
  get preview(){return this.nextQueue?.preview??null;}
  primeForecast(){this.nextQueue?.fill();}
  requestPriority(){
    this.priority=true;
    if(this.nextQueue){
      // Visible, explicit exception: update the head immediately when the
      // player earns the supply boost, never silently at the spawn frame.
      const type=this.priorityType(this.snapshot(),this.random);
      return !!type&&this.nextQueue.prioritize(type,{insertMissing:true});
    }
    return false;
  }
  priorityType(s,random){
    const missing=TOOLS.filter(t=>s.waiting[t]+s.soon[t]>s.stock[t]);
    return missing.length?weighted(missing,t=>Math.max(0,s.waiting[t]-s.stock[t])*4+Math.max(0,s.waiting[t]+s.soon[t]-s.stock[t]),random):null;
  }
  chooseType(random=this.random){
    if(this.nextQueue)return this.nextQueue.peek();
    const s=this.snapshot();
    if(this.priority){
      this.priority=false;
      const type=this.priorityType(s,random);if(type)return type;
    }
    return this.chooseFromSnapshot(s,random);
  }
  scheduledSpawn(type){
    if(!this.nextQueue)return;
    if(!this.nextQueue.commit(type))throw Error('Scheduled tool differs from NEXT reservation');
    this.priority=false;this.nextQueue.fill();
  }
  chooseFromSnapshot(s,random){
    const unavailable=TOOLS.filter(t=>s.waiting[t]>0&&s.stock[t]===0);
    if(unavailable.length)return weighted(unavailable,t=>s.waiting[t],random);
    // Front-of-queue demand has less influence than today's actionable
    // demand. Never manufacture only the four categories for diversity.
    const missing=t=>Math.max(0,s.waiting[t]-s.stock[t]);
    const future=t=>Math.max(0,s.soon[t]+s.heads[t]*.35-Math.max(0,s.stock[t]-s.waiting[t]));
    const urgent=TOOLS.filter(t=>missing(t)>0);
    if(urgent.length)return weighted(urgent,t=>1+missing(t)*this.demandWeight,random);
    return weighted(TOOLS,t=>1+future(t)*this.demandWeight+(s.stock[t]===0?1.1:0),random);
  }
  advance(dt){
    // Most simulation ticks are not a blocked full tray. Avoid constructing
    // inventory snapshots on hot frames; evaluate forecasts only when needed.
    if(this.physics.bodies.length!==PHYSICS.maxTools){this.blockedFor=0;return null;}
    const waiting=this.flow.activeVisitors.filter(v=>v.state==='waiting');
    if(!waiting.length||waiting.some(v=>this.physics.bodies.some(b=>b.type===v.item.tool))){this.blockedFor=0;return null;}
    const s=this.snapshot();
    const needed=TOOLS.filter(t=>s.waiting[t]>0);
    // Flight credit has already been subtracted from waiting demand. A useful
    // held/resting/entering tool prevents exchange while the user can act.
    if(!needed.length||needed.some(t=>s.stock[t]>0)||this.physics.bodies.length!==PHYSICS.maxTools){this.blockedFor=0;return null;}
    this.blockedFor+=dt;
    if(this.blockedFor<.35||this.physics.bodies.some(b=>b.state==='entering'))return null;
    const type=weighted(needed,t=>s.waiting[t],this.random);
    const candidates=this.physics.bodies.filter(b=>b.state==='tray'&&b.type!==type&&!b.effect)
      .sort((a,b)=>(s.stock[b.type]-s.soon[b.type]-s.heads[b.type]*.35)-(s.stock[a.type]-s.soon[a.type]-s.heads[a.type]*.35)||a.id-b.id);
    if(!candidates.length)return null;
    const swap=this.physics.exchange(candidates[0].id,type);
    if(!swap)return null;
    this.blockedFor=0;this.exchanges++;
    const event={kind:'exchange',type,oldType:swap.old.type,id:swap.incoming.id,x:swap.old.x,y:swap.old.y};
    this.onExchange(event);return event;
  }
}
