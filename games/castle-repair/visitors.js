import {ROOM_LAYOUT} from './layout.js?v=0.21-layout';

import {createItemBag} from './items.js';
import {commissionFor} from './royal-catalog.js';

export const VISITOR=Object.freeze({step:1/60,maxFrame:.1,tossTime:.28,tossRelease:.06,tossLand:.17,collectTime:.22,queueLimit:3,queueSpacing:16,queueSpeed:108,handoffSpeed:235,departureSpeed:255,arrivalInterval:.78});
export const PATIENCE_SECONDS=10;
export const SPECIAL_CHANCE=.08;
export const SPECIAL_VISITORS=Object.freeze([
  Object.freeze({id:'knight',name:'金甲騎士',kind:'guard',palette:['#e1b85f','#fff0ab','#85632c','#e55349']}),
  Object.freeze({id:'merchant',name:'貴族商人',kind:'resident',palette:['#8d5fa8','#d8b6ed','#4c335f','#e4c071']}),
  Object.freeze({id:'wizard',name:'宮廷法師',kind:'resident',palette:['#567abd','#9edfff','#30456f','#a0e0ec']}),
  Object.freeze({id:'messenger',name:'急件信使',kind:'resident',palette:['#9c6347','#f0ae7d','#623f36','#e7da9c']})
]);
export const ROOM_STATES=Object.freeze({empty:'空閒',approaching:'進房中',tossing:'放物品',waiting:'待修',collecting:'取件中',leaving:'離開中'});
export const INCOMING_LINES=['麻煩你啦！','又壞了…','救救它！','拜託了！','輕一點喔！'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const point=(x,y)=>({x,y});

function face(dx,dy){return Math.abs(dx)>Math.abs(dy)*1.2?(dx>0?'right':'left'):(dy>0?'down':'up');}
function faceWork(v){v.facing=face(v.room.work.x-v.x,v.room.work.y-v.y);}
function move(v,dt){
  let remaining=v.speed*dt;
  while(remaining>1e-8&&v.waypoint<v.path.length){
    const p=v.path[v.waypoint],dx=p.x-v.x,dy=p.y-v.y,d=Math.hypot(dx,dy);
    if(d<1e-7){v.waypoint++;continue;}
    const distance=Math.min(d,remaining);v.facing=face(dx,dy);v.x+=dx/d*distance;v.y+=dy/d*distance;v.walkDistance+=distance;remaining-=distance;
    if(distance>=d-1e-7){v.x=p.x;v.y=p.y;v.waypoint++;}
  }
  return v.waypoint>=v.path.length;
}

// Each room has an independent front entry and rear service exit. The exit
// releases the reservation only once the old customer has left its room.
export function queuePoint(room,index=0){
  const dir=room.portal.x<0?1:-1;
  return point(room.entry.x-dir*(8+VISITOR.queueSpacing*index),room.portal.y+3);
}
export function entryRoute(room){
  const head=queuePoint(room);return [head,point(room.entry.x,head.y),point(room.entry.x,room.entry.y+19),room.wait];
}
export function departureRoute(room){
  if(room.exit){
    const {x,y,tail,route}=room.exit;
    if(route)return [...route,...tail];
    return [point(x,room.wait.y),point(x,room.y+room.h-1),point(x,y),...tail];
  }
  const dir=room.portal.x<0?1:-1,y=room.y-1,x=room.entry.x;
  return [point(x,room.entry.y+19),point(x,y),point(x+dir*20,y),point(216,y)];
}

// One active order per room (including the customer leaving through the door).
// Queue and outward walking are independent of repairs. At most four customer
// entities per room total, including those still on their exit path.
export class VisitorFlow{
  constructor({rooms=ROOM_LAYOUT,random=Math.random,onEvent=()=>{},nextItem=createItemBag(random),arrivalSpeed=1,respawnScale=1,arrivalInterval=VISITOR.arrivalInterval,patienceSeconds=PATIENCE_SECONDS,specialChance=SPECIAL_CHANCE}={}){
    this.patienceSeconds=Number.isFinite(patienceSeconds)?Math.max(PATIENCE_SECONDS,Math.min(14,patienceSeconds)):PATIENCE_SECONDS;this.rooms=rooms;this.random=random;this.arrivalSpeed=arrivalSpeed;this.arrivalInterval=Math.max(.55,arrivalInterval*respawnScale);
    this.specialChance=Number.isFinite(specialChance)?Math.max(SPECIAL_CHANCE,Math.min(.16,specialChance)):SPECIAL_CHANCE;
    this.nextItem=nextItem;this.onEvent=onEvent;this.nextId=1;this.accumulator=0;this.time=0;this.arrivalClock=this.arrivalInterval;this.cursor=0;
    this.slots=new Map(rooms.map(room=>[room.id,{room,visitor:null,queue:[],exiting:[]}]));
  }
  get activeVisitors(){return [...this.slots.values()].flatMap(s=>s.visitor?[s.visitor]:[]);}
  get queuedVisitors(){return [...this.slots.values()].flatMap(s=>s.queue);}
  get visitors(){return [...this.slots.values()].flatMap(s=>[...s.exiting,...(s.visitor?[s.visitor]:[]),...s.queue]);}
  get(roomId){return this.slots.get(roomId)?.visitor??null;}
  queueCount(roomId){return this.slots.get(roomId)?.queue.length??0;}
  state(roomId){return this.get(roomId)?.state??'empty';}
  waitingOrder(roomId){const v=this.get(roomId);return v?.state==='waiting'?{id:v.id,roomId,item:v.item,special:v.special?.id??null,commission:v.commission??null}:null;}
  emit(kind,v){this.onEvent({kind,visitorId:v.id,roomId:v.room.id,item:v.item,visitorKind:v.kind,special:v.special?.id??null,abandoned:!!v.abandoned});}
  makeVisitor(slot,position,state,phase,allowSpecial=false){
    const room=slot.room,ordinaryKind=this.random()<.5?'guard':'resident',item=this.nextItem({roomId:room.id,phase});
    const special=allowSpecial&&!this.visitors.some(v=>v.special)&&this.random()<this.specialChance?SPECIAL_VISITORS[Math.min(3,Math.floor(this.random()*4))]:null;
    const kind=special?.kind??ordinaryKind;
    return {id:this.nextId++,room,kind,item,special,commission:special?commissionFor(item.id):null,variant:Math.floor(this.random()*3),line:INCOMING_LINES[Math.floor(this.random()*INCOMING_LINES.length)],
      ...position,path:[],waypoint:0,facing:room.portal.x<0?'right':'left',walkDistance:0,speed:VISITOR.queueSpeed*this.arrivalSpeed,state,age:0,patience:this.patienceSeconds,abandoned:false};
  }
  // Explicit preparation: runtime starts with three already visible orders and
  // a customer at each doorway. No simulated time or award is consumed.
  prime(){
    if(this.visitors.length||this.time!==0)return false;
    for(const slot of this.slots.values()){
      const v=this.makeVisitor(slot,slot.room.wait,'waiting','initial');
      v.age=1;faceWork(v);slot.visitor=v;this.emit('reserved',v);this.emit('waiting',v);
    }
    for(const slot of this.slots.values()){
      const v=this.makeVisitor(slot,queuePoint(slot.room),'queued','queue');
      slot.queue.push(v);this.emit('queued',v);
    }
    return true;
  }
  canSpawn(slot){
    if(!slot||slot.queue.length>=VISITOR.queueLimit||slot.queue.length+slot.exiting.length+Number(!!slot.visitor)>=VISITOR.queueLimit+1)return false;
    const tail=slot.queue.at(-1);
    return !tail||Math.abs(tail.x-slot.room.portal.x)>=VISITOR.queueSpacing-1e-8;
  }
  spawn(roomId){
    const slot=this.slots.get(roomId);if(!this.canSpawn(slot))return null;
    const v=this.makeVisitor(slot,point(slot.room.portal.x,queuePoint(slot.room).y),'queuing','queue',true);
    slot.queue.push(v);this.emit('queued',v);return v;
  }
  promote(slot){
    if(slot.visitor||!slot.queue.length)return false;
    const v=slot.queue[0],head=queuePoint(slot.room);
    if(Math.abs(v.x-head.x)>1e-8)return false;
    slot.queue.shift();slot.visitor=v;v.state='approaching';v.age=0;v.speed=VISITOR.handoffSpeed*this.arrivalSpeed;
    v.path=entryRoute(slot.room);v.waypoint=1;
    this.emit('reserved',v);return true;
  }
  refreshPatience(roomId,visitorId){
    const v=this.get(roomId);if(!v||v.state!=='waiting'||v.id!==visitorId)return false;
    v.patience=this.patienceSeconds;return true;
  }
  complete(roomId,visitorId){
    const v=this.get(roomId);if(!v||v.state!=='waiting'||v.id!==visitorId)return false;
    v.state='collecting';v.age=0;faceWork(v);this.emit('accepted',v);return true;
  }
  advance(dt){
    if(!Number.isFinite(dt)||dt<=0)return;this.accumulator+=Math.min(dt,VISITOR.maxFrame);
    while(this.accumulator+1e-10>=VISITOR.step){this.accumulator-=VISITOR.step;this.step(VISITOR.step);}
  }
  advanceQueue(slot,dt){
    const room=slot.room,dir=room.portal.x<0?1:-1,head=queuePoint(room);
    // Wait for the promoted customer's feet to clear the queue lane.
    const entering=slot.visitor?.state==='approaching'&&slot.visitor.y-head.y<16;
    for(let i=0;i<slot.queue.length;i++){
      const v=slot.queue[i];v.age+=dt;
      let target=queuePoint(room,i).x;
      if(entering)target-=dir*VISITOR.queueSpacing;
      if(i>0){const leader=slot.queue[i-1];target=dir*Math.min(dir*target,dir*leader.x-VISITOR.queueSpacing);}
      const distance=Math.max(0,Math.min(v.speed*dt,dir*(target-v.x)));
      v.x+=dir*distance;v.walkDistance+=distance;
      const state=distance>1e-8?'queuing':'queued';if(v.state!==state){v.state=state;v.age=0;}
    }
  }
  step(dt){
    this.time+=dt;
    // Arrival is a global cadence, not one timer per completed repair.
    this.arrivalClock-=dt;
    if(this.arrivalClock<=1e-8){
      const slots=[...this.slots.values()];
      let choice=null,best=Infinity;
      for(let i=0;i<slots.length;i++){
        const index=(this.cursor+i)%slots.length,slot=slots[index];
        if(!this.canSpawn(slot))continue;
        const priority=slot.queue.length+(slot.visitor?1:0);
        if(priority<best){choice=index;best=priority;}
      }
      if(choice!==null){this.spawn(slots[choice].room.id);this.cursor=(choice+1)%slots.length;this.arrivalClock=this.arrivalInterval;}
      else this.arrivalClock=.10;
    }
    for(const slot of this.slots.values()){
      slot.exiting=slot.exiting.filter(v=>{v.age+=dt;if(move(v,dt)){this.emit('departed',v);return false;}return true;});
      const v=slot.visitor;
      if(v){
        v.age+=dt;
        switch(v.state){
          case 'approaching':if(move(v,dt)){v.state='tossing';v.age=0;faceWork(v);this.emit('arrived',v);}break;
          case 'tossing':
            if(v.age>=VISITOR.tossLand-1e-8&&v.age-dt<VISITOR.tossLand-1e-8)this.emit('landed',v);
            if(v.age>=VISITOR.tossTime-1e-8){v.state='waiting';v.age=0;v.patience=this.patienceSeconds;this.emit('waiting',v);}break;
          case 'waiting':
            v.patience=Math.max(0,v.patience-dt);
            if(v.patience<=1e-8){v.patience=0;v.abandoned=true;v.state='collecting';v.age=0;faceWork(v);this.emit('abandoned',v);}
            break;
          case 'collecting':
            if(v.age>=VISITOR.collectTime-1e-8){v.state='leaving';v.age=0;v.speed=VISITOR.departureSpeed*this.arrivalSpeed;v.path=departureRoute(v.room);v.waypoint=0;this.emit('collected',v);}break;
          case 'leaving':{
            const done=move(v,dt);
            // The third waypoint is outside the room; then a new order may enter.
            if(v.waypoint>=3){
              slot.visitor=null;this.emit('released',v);
              if(!done)slot.exiting.push(v);else this.emit('departed',v);
            }
            break;
          }
        }
      }
      this.advanceQueue(slot,dt);this.promote(slot);
    }
  }
}

// The renderer and gameplay share one item position/timing model (no duplicate drop item).
export function handPoint(v){const sign=v.facing==='right'?1:-1;return point(v.x+sign*7,v.y-12);}
export function itemPose(v){
  const hand=handPoint(v),table=v.room.work;
  const carried=()=>({...hand,z:0,angle:0,mode:'carried'}),rest=()=>({...table,z:0,angle:0,mode:'table'});
  if(v.state==='queued'){const inspect=Math.max(0,Math.sin(v.age*1.5+v.id*2)-.70);return {...carried(),z:inspect*8,angle:inspect*.6};}
  if(['queuing','approaching','leaving'].includes(v.state))return carried();
  if(v.state==='waiting')return rest();
  if(v.state==='tossing'){
    if(v.age<VISITOR.tossRelease)return {...carried(),z:Math.sin(v.age/VISITOR.tossRelease*Math.PI/2)*5};
    if(v.age<VISITOR.tossLand){const q=clamp((v.age-VISITOR.tossRelease)/(VISITOR.tossLand-VISITOR.tossRelease),0,1);return {x:lerp(hand.x,table.x,q),y:lerp(hand.y,table.y,q),z:Math.sin(q*Math.PI)*18,angle:(1-q)*1.2,mode:'air'};}
    const bounce=clamp((v.age-VISITOR.tossLand)/(VISITOR.tossTime-VISITOR.tossLand),0,1);return {...table,z:Math.abs(Math.sin(bounce*Math.PI*2))*(1-bounce)*6,angle:Math.sin(bounce*Math.PI)*.22,mode:'table'};
  }
  if(v.state==='collecting'){
    if(v.age<.04)return rest();
    const q=clamp((v.age-.04)/.15,0,1);return {x:lerp(table.x,hand.x,q),y:lerp(table.y,hand.y,q),z:Math.sin(q*Math.PI)*9,angle:0,mode:q>=1?'carried':'air'};
  }
  return null;
}
export function visitorSpeech(v){if(v.state==='tossing'||(v.state==='waiting'&&v.age<.65))return v.special?(v.commission?.name??v.special.name)+'・急件！':v.line;if(v.state==='collecting'||(v.state==='leaving'&&v.age<.48))return v.abandoned?'等太久啦！':'謝啦！';return '';}
