import {ROOM_LAYOUT} from './layout.js';

// v0.03 representative damaged objects; the full catalog and matching arrive in v0.04.
export const DEMO_ITEMS=Object.freeze([
  {id:'armor',name:'破損胸甲',tool:'hammer'},
  {id:'cloak',name:'破布披風',tool:'needle'},
  {id:'boot',name:'破皮靴',tool:'awl'},
  {id:'shield',name:'裂木盾',tool:'mallet'}
]);
export const VISITOR=Object.freeze({step:1/60,maxFrame:.1,tossTime:.8,tossRelease:.18,tossLand:.52,collectTime:.68,respawnDelay:1.05});
export const ROOM_STATES=Object.freeze({empty:'空閒',approaching:'進房中',tossing:'放物品',waiting:'待修',collecting:'取件中',leaving:'離開中'});
export const INCOMING_LINES=['麻煩你啦！','又壞了…','救救它！','拜託了！','輕一點喔！'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const point=(x,y)=>({x,y});

// Separate corridor sectors: upper-left entrance from left, upper-right from right,
// lower room from the central-left corridor. Feet paths do not cross furniture footprints.
export function visitorRoute(room){
  const {portal,entry,wait}=room;
  const path=[portal,point(entry.x,portal.y),point(entry.x,entry.y+19)];
  if(room.id==='wood')path.push(point(59,329));
  path.push(wait);
  return path.map(p=>point(p.x,p.y));
}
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

// Pure state machine. Reserve before creating a visitor; release after they leave screen.
// No timer-based auto-completion: a waiting visitor remains until a valid completion call.
export class VisitorFlow{
  constructor({rooms=ROOM_LAYOUT,random=Math.random,onEvent=()=>{}}={}){
    this.rooms=rooms;this.random=random;this.onEvent=onEvent;this.nextId=1;this.accumulator=0;this.time=0;
    this.slots=new Map(rooms.map((room,i)=>[room.id,{room,visitor:null,delay:.35+i*.65}]));
  }
  get visitors(){return [...this.slots.values()].flatMap(s=>s.visitor?[s.visitor]:[]);}
  get(roomId){return this.slots.get(roomId)?.visitor??null;}
  state(roomId){return this.get(roomId)?.state??'empty';}
  waitingOrder(roomId){const v=this.get(roomId);return v?.state==='waiting'?{id:v.id,roomId,item:v.item}:null;}
  emit(kind,v){this.onEvent({kind,visitorId:v.id,roomId:v.room.id,item:v.item,visitorKind:v.kind});}
  spawn(roomId){
    const slot=this.slots.get(roomId);if(!slot||slot.visitor)return null;
    const room=slot.room,path=visitorRoute(room),kind=this.random()<.5?'guard':'resident',item=DEMO_ITEMS[Math.min(DEMO_ITEMS.length-1,Math.floor(this.random()*DEMO_ITEMS.length))];
    const v={id:this.nextId++,room,kind,item,variant:Math.floor(this.random()*3),line:INCOMING_LINES[Math.floor(this.random()*INCOMING_LINES.length)],x:path[0].x,y:path[0].y,path,waypoint:1,
      facing:face(path[1].x-path[0].x,path[1].y-path[0].y),walkDistance:0,speed:47+this.random()*9,state:'approaching',age:0};
    slot.visitor=v;this.emit('reserved',v);return v;
  }
  complete(roomId,visitorId){
    const v=this.get(roomId);if(!v||v.state!=='waiting'||v.id!==visitorId)return false;
    v.state='collecting';v.age=0;faceWork(v);this.emit('accepted',v);return true;
  }
  advance(dt){
    if(!Number.isFinite(dt)||dt<=0)return;this.accumulator+=Math.min(dt,VISITOR.maxFrame);
    while(this.accumulator+1e-10>=VISITOR.step){this.accumulator-=VISITOR.step;this.step(VISITOR.step);}
  }
  step(dt){
    this.time+=dt;
    for(const [roomId,slot] of this.slots){
      const v=slot.visitor;
      if(!v){slot.delay-=dt;if(slot.delay<=1e-8)this.spawn(roomId);continue;}
      v.age+=dt;
      switch(v.state){
        case 'approaching':if(move(v,dt)){v.state='tossing';v.age=0;faceWork(v);this.emit('arrived',v);}break;
        case 'tossing':if(v.age>=VISITOR.tossTime-1e-8){v.state='waiting';v.age=0;this.emit('waiting',v);}break;
        case 'waiting':break;
        case 'collecting':if(v.age>=VISITOR.collectTime-1e-8){v.state='leaving';v.age=0;v.path=visitorRoute(v.room).reverse();v.waypoint=1;this.emit('collected',v);}break;
        case 'leaving':if(move(v,dt)){slot.visitor=null;slot.delay=VISITOR.respawnDelay+this.random()*.5;this.emit('released',v);}break;
      }
    }
  }
}

// The renderer and gameplay share one item position/timing model (no duplicate drop item).
export function handPoint(v){const sign=v.facing==='right'?1:-1;return point(v.x+sign*7,v.y-12);}
export function itemPose(v){
  const hand=handPoint(v),table=v.room.work;
  const carried=()=>({...hand,z:0,angle:0,mode:'carried'}),rest=()=>({...table,z:0,angle:0,mode:'table'});
  if(v.state==='approaching'||v.state==='leaving')return carried();
  if(v.state==='waiting')return rest();
  if(v.state==='tossing'){
    if(v.age<VISITOR.tossRelease)return {...carried(),z:Math.sin(v.age/VISITOR.tossRelease*Math.PI/2)*5};
    if(v.age<VISITOR.tossLand){const q=clamp((v.age-VISITOR.tossRelease)/(VISITOR.tossLand-VISITOR.tossRelease),0,1);return {x:lerp(hand.x,table.x,q),y:lerp(hand.y,table.y,q),z:Math.sin(q*Math.PI)*18,angle:(1-q)*1.2,mode:'air'};}
    const bounce=clamp((v.age-VISITOR.tossLand)/.24,0,1);return {...table,z:Math.abs(Math.sin(bounce*Math.PI*2))*(1-bounce)*6,angle:Math.sin(bounce*Math.PI)*.22,mode:'table'};
  }
  if(v.state==='collecting'){
    if(v.age<.15)return rest();
    const q=clamp((v.age-.15)/.35,0,1);return {x:lerp(table.x,hand.x,q),y:lerp(table.y,hand.y,q),z:Math.sin(q*Math.PI)*9,angle:0,mode:q>=1?'carried':'air'};
  }
  return null;
}
export function visitorSpeech(v){if(v.state==='tossing'||(v.state==='waiting'&&v.age<.65))return v.line;if(v.state==='collecting'||(v.state==='leaving'&&v.age<.48))return '謝啦！';return '';}
