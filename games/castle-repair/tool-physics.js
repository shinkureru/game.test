import {WIDTH,HEIGHT,ROOM_LAYOUT,TRAY,TOOLS} from './layout.js?v=0.21-layout';
import {specialBadgeContains} from './tool-badge.js';

// World units are 1/2 the logical screen pixels. Time is measured in seconds.
// Tray physics has a fixed step; flight uses a swept segment to prevent tunnelling.
export const PHYSICS=Object.freeze({maxTools:6,spawnInterval:.8,step:1/120,maxFrame:.10,
  minSwipe:6,minFlightSpeed:375,maxFlightSpeed:550,speedForMax:850,
  radius:11,pickRadius:15,flightRadius:2,flightLife:1.6,entrySpeed:110,
  damping:7.5,restitution:.18,wallRestitution:.14});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const lerp=(a,b,t)=>a+(b-a)*t;
// Approximate visible sprite silhouettes in local rotated coordinates.
export const PICK_TOLERANCE=Object.freeze({outline:5,recentOutline:2,age:.075,travel:8,sample:.033});
const PICK_SHAPES={hammer:[[-10,-8,10,1],[-3,-3,3,11]],needle:[[-8,-9,7,9],[-1,-10,8,11]],awl:[[-10,3,-1,10],[1,3,11,10],[-8,-10,8,4]],mallet:[[-11,-6,5,5],[2,-8,11,8]]};
export function pickupDistance(b,x,y){
  // The badge is painted above the tool, but clipped to the tray. Only its
  // visible pixels count as a direct hit; no extra tolerance around it.
  if(b.effect&&containsTrayCenter(x,y,0)&&specialBadgeContains(b,x,y))return 0;
  const a=b.angle||0,dx=x-b.x,dy=y-b.y,u=dx*Math.cos(a)+dy*Math.sin(a),v=-dx*Math.sin(a)+dy*Math.cos(a);
  const shapes=PICK_SHAPES[b.type];
  if(!shapes)return Math.max(0,Math.hypot(dx,dy)-PHYSICS.radius);
  let d=Infinity;
  for(const [l,t,r,z] of shapes)d=Math.min(d,Math.hypot(Math.max(l-u,0,u-r),Math.max(t-v,0,v-z)));
  return d;
}
export function trayBounds(radius=PHYSICS.radius){
 const pad=4+radius;
 return {left:TRAY.x+pad,right:TRAY.x+TRAY.w-pad,top:TRAY.y+TRAY.header+radius,bottom:TRAY.y+TRAY.h-pad,diagonal:TRAY.x+TRAY.y+TRAY.chamfer+pad*Math.SQRT2};
}
export function containsTrayCenter(x,y,radius=PHYSICS.radius){
 const b=trayBounds(radius);return x>=b.left-1e-8&&x<=b.right+1e-8&&y>=b.top-1e-8&&y<=b.bottom+1e-8&&x+y>=b.diagonal-1e-8;
}

export function segmentRect(x0,y0,x1,y1,rect,padding=0){
  let enter=0,exit=1;const dx=x1-x0,dy=y1-y0;
  for(const [p,d,min,max] of [[x0,dx,rect.x-padding,rect.x+rect.w+padding],[y0,dy,rect.y-padding,rect.y+rect.h+padding]]){
    if(Math.abs(d)<1e-9){if(p<min||p>max)return null;continue;}
    const a=(min-p)/d,b=(max-p)/d;enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
    if(enter>exit)return null;
  }return enter;
}
export function firstRoomHit(x0,y0,x1,y1,rooms=ROOM_LAYOUT,radius=PHYSICS.flightRadius){
  let nearest=null;for(const room of rooms){const t=segmentRect(x0,y0,x1,y1,room,radius);if(t!==null&&(!nearest||t<nearest.t))nearest={room,t,x:lerp(x0,x1,t),y:lerp(y0,y1,t)};}
  return nearest;
}
export function flightVelocity(dx,dy,speed){
  const len=Math.hypot(dx,dy);if(!Number.isFinite(len)||len<PHYSICS.minSwipe)return null;
  const k=clamp((Math.max(0,Number.isFinite(speed)?speed:0)-80)/(PHYSICS.speedForMax-80),0,1),v=lerp(PHYSICS.minFlightSpeed,PHYSICS.maxFlightSpeed,k);
  return {vx:dx/len*v,vy:dy/len*v,speed:v};
}
// Only a near miss may be corrected. Direct hits, including wrong rooms, are
// untouched. Never inspect tool type, visitor state or the matching order.
export const ASSIST_LIMIT=Object.freeze({angle:3*Math.PI/180,distance:6});
export function assistVelocity(x,y,v,rooms=ROOM_LAYOUT){
  const reach=v.speed*PHYSICS.flightLife,ux=v.vx/v.speed,uy=v.vy/v.speed;
  if(firstRoomHit(x,y,x+ux*reach,y+uy*reach,rooms))return v;
  const candidates=[];
  for(const room of rooms){
    const pad=PHYSICS.flightRadius;
    let best=null;
    // A ray outside the rectangle is nearest to one of its padded corners.
    for(const px of [room.x-pad,room.x+room.w+pad])for(const py of [room.y-pad,room.y+room.h+pad]){
      const dx=px-x,dy=py-y,along=dx*ux+dy*uy,off=Math.abs(dx*uy-dy*ux);
      if(along<=0||along>reach||off>ASSIST_LIMIT.distance)continue;
      // Nudge just inside the padded rectangle, rather than aiming at center.
      const ax=dx+(room.x+room.w/2-px)*.01,ay=dy+(room.y+room.h/2-py)*.01;
      const angle=Math.abs(Math.atan2(ux*ay-uy*ax,ux*ax+uy*ay)),len=Math.hypot(ax,ay);
      if(angle>ASSIST_LIMIT.angle||len>reach||len===0)continue;
      const hit=firstRoomHit(x,y,x+ax/len*reach,y+ay/len*reach,rooms);
      if(hit?.room.id!==room.id)continue;
      if(!best||angle<best.angle)best={angle,vx:ax/len*v.speed,vy:ay/len*v.speed,speed:v.speed};
    }
    if(best)candidates.push(best);
  }
  if(candidates.length!==1)return v;
  const {vx,vy,speed}=candidates[0];return {vx,vy,speed};
}
function constrain(body){
  if(body.state!=='tray')return;const b=trayBounds(body.r);
  if(body.x<b.left){body.x=b.left;body.vx=Math.abs(body.vx)*PHYSICS.wallRestitution;}
  if(body.x>b.right){body.x=b.right;body.vx=-Math.abs(body.vx)*PHYSICS.wallRestitution;}
  if(body.y<b.top){body.y=b.top;body.vy=Math.abs(body.vy)*PHYSICS.wallRestitution;}
  if(body.y>b.bottom){body.y=b.bottom;body.vy=-Math.abs(body.vy)*PHYSICS.wallRestitution;}
  const penetration=b.diagonal-body.x-body.y;
  if(penetration>0){
    body.x+=penetration/2;body.y+=penetration/2;
    const vn=(body.vx+body.vy)/2;
    if(vn<0){body.vx-=(1+PHYSICS.wallRestitution)*vn;body.vy-=(1+PHYSICS.wallRestitution)*vn;}
  }
}
function collide(a,b){
  if(a.state==='held'||b.state==='held')return;
  const invA=a.state==='tray'?1:0,invB=b.state==='tray'?1:0,sum=invA+invB;if(!sum)return;
  let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);const penetration=a.r+b.r-d;if(penetration<=0)return;
  if(d<1e-6){dx=0;dy=1;d=1;}
  const nx=dx/d,ny=dy/d,correction=Math.max(0,penetration-.05)*.83/sum;
  a.x-=nx*correction*invA;a.y-=ny*correction*invA;b.x+=nx*correction*invB;b.y+=ny*correction*invB;
  const rvx=b.vx-a.vx,rvy=b.vy-a.vy,normal=rvx*nx+rvy*ny;
  if(normal>=0)return;
  const j=-(1+PHYSICS.restitution)*normal/sum;
  a.vx-=j*nx*invA;a.vy-=j*ny*invA;b.vx+=j*nx*invB;b.vy+=j*ny*invB;
  const spin=clamp((rvx*ny-rvy*nx)*.025,-2,2);
  a.spin=clamp(a.spin+spin*invA,-2.5,2.5);b.spin=clamp(b.spin-spin*invB,-2.5,2.5);
}

export class ToolPhysics{
  constructor({random=Math.random,onResult=()=>{},rooms=ROOM_LAYOUT,chooseType=null,chooseEffect=null,onScheduledSpawn=()=>{},assist=false,spawnInterval=PHYSICS.spawnInterval}={}){
    this.random=random;this.onResult=onResult;this.rooms=rooms;this.chooseType=chooseType;this.chooseEffect=chooseEffect;this.onScheduledSpawn=onScheduledSpawn;this.assist=assist;this.spawnInterval=spawnInterval;
    this.bodies=[];this.flights=[];this.nextId=1;this.spawnClock=0;this.accumulator=0;this.bag=[];this.held=null;
    this.reset();
  }
  reset(){
    this.bodies=[];this.flights=[];this.held=null;this.spawnClock=0;this.accumulator=0;this.bag=[];this.poseTime=0;
    const slots=[[134,357,-.6],[172,357,.55],[134,389,.55],[172,389,-.6]];
    TOOLS.forEach((type,i)=>{const [x,y,angle]=slots[i];this.bodies.push(this.makeBody(type,x,y,angle,'tray'));});
  }
  makeBody(type,x,y,angle,state){return {id:this.nextId++,type,x,y,vx:0,vy:0,r:PHYSICS.radius,angle,spin:0,state};}
  nextType(){
    // Optional order-aware supply policy, independent of collision and flight.
    const chosen=this.chooseType?.(this.bodies,this.random);if(TOOLS.includes(chosen))return chosen;
    // Standalone physics tests retain the original shuffle bag.
    if(!this.bag.length){this.bag=[...TOOLS];for(let i=this.bag.length-1;i>0;i--){const j=Math.floor(this.random()*(i+1));[this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]];}}
    return this.bag.pop();
  }
  spawn(type,{specialEligible=true}={}){
    if(this.bodies.length>=PHYSICS.maxTools||this.bodies.some(b=>b.state==='entering'))return null;
    const scheduled=type===undefined;if(scheduled)type=this.nextType();
    if(!TOOLS.includes(type))return null;
    const b=trayBounds();const y=lerp(b.top+2,b.bottom-2,this.random());
    const tool=this.makeBody(type,WIDTH+PHYSICS.radius+2,y,(this.random()-.5)*1.5,'entering');
    if(specialEligible){const effect=this.chooseEffect?.(type);if(effect)tool.effect=effect;}
    tool.vx=-PHYSICS.entrySpeed;tool.spin=(this.random()-.5)*2;this.bodies.push(tool);if(scheduled)this.onScheduledSpawn(type);return tool;
  }
  // A one-for-one emergency supply exchange. Never replace a held, incoming
  // or flying tool, and never emit a projectile result or change the score.
  exchange(id,type){
    if(!TOOLS.includes(type)||this.bodies.length!==PHYSICS.maxTools||this.bodies.some(b=>b.state==='entering'))return null;
    const index=this.bodies.findIndex(b=>b.id===id&&b.state==='tray'&&b.type!==type&&!b.effect);if(index<0)return null;
    const [old]=this.bodies.splice(index,1);const incoming=this.spawn(type,{specialEligible:false});
    if(!incoming){this.bodies.splice(index,0,old);return null;}
    return {old,incoming};
  }
  // Record what the player actually saw, not an extrapolated hit box.
  // Two reusable samples per tool; no allocation per physics step or full scan.
  noteRenderedPose(){
    for(const b of this.bodies){
      if(b.state!=='tray')continue;
      if(!b.shown){b.shown={type:b.type,effect:b.effect,x:b.x,y:b.y,angle:b.angle,time:this.poseTime};continue;}
      if(!b.recent||this.poseTime-b.recent.time>=PICK_TOLERANCE.sample){
        b.recent??={type:b.type,effect:b.effect};b.recent.x=b.shown.x;b.recent.y=b.shown.y;b.recent.angle=b.shown.angle;b.recent.time=b.shown.time;
      }
      b.shown.x=b.x;b.shown.y=b.y;b.shown.angle=b.angle;b.shown.time=this.poseTime;
    }
  }
  validPose(b,pose){
    return pose&&this.poseTime-pose.time<=PICK_TOLERANCE.age+1e-8&&Math.hypot(b.x-pose.x,b.y-pose.y)<=PICK_TOLERANCE.travel;
  }
  holdAt(x,y){
    if(this.held||!Number.isFinite(x)||!Number.isFinite(y))return null;
    let visible=null,direct=null,best=null,d=Infinity,recent=null,rd=Infinity,second=Infinity;
    // Reverse draw order resolves an exact overlap in favor of the top sprite.
    for(let i=this.bodies.length-1;i>=0;i--){
      const b=this.bodies[i];if(b.state!=='tray')continue;
      const now=pickupDistance(b,x,y),shown=this.validPose(b,b.shown)?pickupDistance(b.shown,x,y):Infinity;
      if(shown===0){visible=b;break;}
      if(now===0&&!direct)direct=b;
      const near=Math.min(now,shown);
      if(near<=PICK_TOLERANCE.outline&&near<d){best=b;d=near;}
      // Old poses never override a current visible or near-outline hit.
      if(this.validPose(b,b.recent)){
        const old=pickupDistance(b.recent,x,y);
        if(old<rd){second=rd;rd=old;recent=b;}else if(old<second)second=old;
      }
    }
    const selected=visible??direct??best??(rd<=PICK_TOLERANCE.recentOutline&&second-rd>=1?recent:null);
    if(!selected)return null;
    selected.state='held';selected.vx=selected.vy=selected.spin=0;
    selected.shown=selected.recent=null;this.held=selected;return selected;
  }
  release(dx,dy,speed){
    const b=this.held;if(!b)return null;this.held=null;let v=flightVelocity(dx,dy,speed);
    if(!v){b.state='tray';return null;}
    if(this.assist)v=assistVelocity(b.x,b.y,v,this.rooms);
    const i=this.bodies.indexOf(b);if(i<0)return null;this.bodies.splice(i,1);
    const f={id:b.id,type:b.type,...(b.effect?{effect:b.effect}:{}),x:b.x,y:b.y,vx:v.vx,vy:v.vy,angle:b.angle,spin:v.vx<0?-10:10,age:0,trail:[{x:b.x,y:b.y}]};
    this.flights.push(f);return f;
  }
  cancel(){if(this.held){this.held.state='tray';this.held.vx=this.held.vy=0;this.held=null;}}
  advance(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    this.accumulator+=Math.min(dt,PHYSICS.maxFrame);
    while(this.accumulator+1e-10>=PHYSICS.step){this.accumulator-=PHYSICS.step;this.step(PHYSICS.step);}
  }
  step(dt){
    this.poseTime+=dt;
    // Refill is independent of input and capped; at most one tool is entering.
    this.spawnClock=Math.min(this.spawnInterval,this.spawnClock+dt);
    if(this.spawnClock>=this.spawnInterval-1e-9&&this.bodies.length<PHYSICS.maxTools&&!this.bodies.some(b=>b.state==='entering')){this.spawnClock=0;this.spawn();}
    const damp=Math.exp(-PHYSICS.damping*dt);
    for(const b of this.bodies){
      if(b.state==='held')continue;
      if(b.state==='entering'){
        b.x+=b.vx*dt;b.angle+=b.spin*dt;
        if(b.x<=trayBounds(b.r).right){b.state='tray';b.x=trayBounds(b.r).right;}
      }else{
        b.vx*=damp;b.vy*=damp;b.spin*=Math.exp(-5*dt);
        if(Math.hypot(b.vx,b.vy)<.5)b.vx=b.vy=0;
        if(Math.abs(b.spin)<.025)b.spin=0;
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.angle+=b.spin*dt;constrain(b);
      }
    }
    // Held bodies are isolated; entering bodies push tray bodies.
    for(let k=0;k<6;k++){
      for(let i=0;i<this.bodies.length;i++)for(let j=i+1;j<this.bodies.length;j++)collide(this.bodies[i],this.bodies[j]);
      for(const b of this.bodies)constrain(b);
    }
    for(let i=this.flights.length-1;i>=0;i--){
      const f=this.flights[i],x=f.x+f.vx*dt,y=f.y+f.vy*dt,hit=firstRoomHit(f.x,f.y,x,y,this.rooms);
      if(hit){this.flights.splice(i,1);this.onResult({kind:'hit',id:f.id,type:f.type,...(f.effect?{effect:f.effect}:{}),roomId:hit.room.id,x:hit.x,y:hit.y,vx:f.vx,vy:f.vy});continue;}
      f.x=x;f.y=y;f.angle+=f.spin*dt;f.age+=dt;
      f.trail.push({x,y});if(f.trail.length>9)f.trail.shift();
      if(x<-PHYSICS.flightRadius||x>WIDTH+PHYSICS.flightRadius||y<74||y>HEIGHT+PHYSICS.flightRadius||f.age>=PHYSICS.flightLife){
        this.flights.splice(i,1);this.onResult({kind:'miss',id:f.id,type:f.type,...(f.effect?{effect:f.effect}:{}),x:clamp(x,0,WIDTH),y:clamp(y,74,HEIGHT),vx:f.vx,vy:f.vy});
      }
    }
  }
}
