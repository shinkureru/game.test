import {ROOM_LAYOUT,fitScale} from './layout.js';
import {makeBackdrop,drawPortrait,torch,banner,rect} from './art.js';
import {createLighting,TORCHES} from './lighting.js';
import {ToolPhysics,PHYSICS} from './tool-physics.js';
import {bindSwipe} from './tool-input.js';
import {renderTools,TOOL_NAMES} from './tool-render.js';
import {VisitorFlow,ROOM_STATES} from './visitors.js';
import {renderVisitors,createVisitorBubbles} from './visitor-render.js';
const surface=document.querySelector('#surface');
const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d',{alpha:false});
ctx.imageSmoothingEnabled=false;
const backdrop=makeBackdrop(),light=createLighting();drawPortrait(document.querySelector('#portrait'));
const embedded=window.parent!==window;
let tabActive=!embedded,frame=0,last=0,elapsed=0,aim=null,effects=[],hits=0,misses=0,deliveries=0,statusUntil=0;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const status=document.querySelector('#status'),hitCount=document.querySelector('#hitCount'),missCount=document.querySelector('#missCount'),toolCount=document.querySelector('#toolCount'),deliveryCount=document.querySelector('#deliveryCount');
const roomLabels=new Map(ROOM_LAYOUT.map(r=>[r.id,document.querySelector('[data-room-state="'+r.id+'"]')]));
const showBubbles=createVisitorBubbles(document.querySelector('#visitorBubbles'));
const visitors=new VisitorFlow();
const ROOM_NAMES={forge:'兵器修繕室',cloth:'織物修補室',wood:'工匠維修室'};
const IDLE='等顧客放下物品，再將工具滑向房間';
function say(message,seconds=0){if(status.textContent!==message)status.textContent=message;statusUntil=seconds?elapsed+seconds:0;}
const physics=new ToolPhysics({onResult:result=>{
  effects.push({...result,time:elapsed});
  if(result.kind==='hit'){
    hits++;hitCount.textContent=String(hits);
    const order=visitors.waitingOrder(result.roomId);
    if(order&&visitors.complete(result.roomId,order.id)){deliveries++;deliveryCount.textContent=String(deliveries);say('交付 · '+ROOM_NAMES[result.roomId],1.8);}
    else say('命中 · 此房間尚未待修',1.5);
  }
  else{misses++;missCount.textContent=String(misses);say('未命中 · 再試一次',1.5);}
}});
const input=bindSwipe(canvas,physics,{onAim:next=>{
  aim=next;if(next){say(TOOL_NAMES[next.tool.type]+' · 朝目標滑開');}else if(!statusUntil)say(IDLE);
},onLaunch:()=>say('工具飛行中…',.8),onCancel:()=>say(IDLE)});
function fit(){input.cancel();surface.style.setProperty('--fit',String(fitScale(innerWidth,innerHeight)));}
function render(t){
  ctx.drawImage(backdrop,0,0);const ambient=reduce.matches?0:t;
  banner(ctx,48,128,ambient);banner(ctx,176,142,ambient,1);banner(ctx,48,286,ambient,1);
  renderVisitors(ctx,visitors,t,reduce.matches);
  light(ctx,ambient);
  for(const [i,p] of TORCHES.entries()){torch(ctx,p.x,p.y,ambient,i*5);for(let n=0;n<4;n++){const phase=(ambient*.72+n*.24+i*.19)%1;ctx.globalAlpha=(1-phase)*.75;rect(ctx,p.x+Math.sin(phase*5+i+n)*4,p.y-5-phase*15,1,1,'#f7ba71');}ctx.globalAlpha=1;}
  renderTools(ctx,physics,aim,effects,t,reduce.matches);
  showBubbles(visitors);
  for(const r of ROOM_LAYOUT){const state=visitors.state(r.id),el=roomLabels.get(r.id);if(el.dataset.state!==state){el.dataset.state=state;el.textContent=ROOM_STATES[state];}}
}
function tick(now){
  frame=0;if(!tabActive||document.hidden)return;
  const dt=last?Math.min((now-last)/1000,PHYSICS.maxFrame):0;last=now;elapsed+=dt;visitors.advance(dt);physics.advance(dt);
  effects=effects.filter(e=>elapsed-e.time<.42);
  if(statusUntil&&elapsed>=statusUntil&&!aim)say(IDLE);
  const count=String(physics.bodies.length);if(toolCount.textContent!==count)toolCount.textContent=count;
  render(elapsed);surface.dataset.frames=String((Number(surface.dataset.frames)||0)+1);frame=requestAnimationFrame(tick);
}
function sync(){
  if(tabActive&&!document.hidden){if(!frame){last=0;frame=requestAnimationFrame(tick);}}
  else{input.cancel();if(frame)cancelAnimationFrame(frame);frame=0;last=0;}
  surface.dataset.running=String(!!frame);
}
window.addEventListener('message',e=>{if(e.source!==window.parent||e.origin!==location.origin||e.data?.type!=='castle-repair:visibility'||typeof e.data.active!=='boolean')return;tabActive=e.data.active;sync();});
window.addEventListener('resize',fit);window.addEventListener('blur',()=>input.cancel());document.addEventListener('visibilitychange',sync);
fit();render(0);sync();
