import {drawTool,rect,poly} from './art.js';
import {ROOM_LAYOUT,TRAY} from './layout.js';
import {firstRoomHit,PHYSICS} from './tool-physics.js';
import {OUTCOME} from './repair-system.js';
const COLORS={hammer:'#c7e5ee',needle:'#efb6d1',awl:'#e7b477',mallet:'#f8d388'};
function circle(ctx,x,y,r,color,line=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
function arrow(ctx,x,y,nx,ny,color){poly(ctx,[[x+nx*4,y+ny*4],[x-nx*4-ny*4,y-ny*4+nx*4],[x-nx*2,y-ny*2],[x-nx*4+ny*4,y-ny*4-nx*4]],color);}
function drawAim(ctx,aim,preview){
  if(!aim)return;const {tool,dx,dy}=aim,d=Math.hypot(dx,dy),color=COLORS[tool.type];
  circle(ctx,tool.x,tool.y,13,color);circle(ctx,tool.x,tool.y,15,'#ecdfab55');
  if(d<PHYSICS.minSwipe)return;
  const nx=dx/d,ny=dy/d,hit=firstRoomHit(tool.x,tool.y,tool.x+nx*450,tool.y+ny*450),range=hit?Math.hypot(hit.x-tool.x,hit.y-tool.y):Math.min(100,d*5+35);
  ctx.save();ctx.globalAlpha=.7;
  for(let i=18;i<range;i+=9){const a=i/range;ctx.globalAlpha=.8-a*.4;rect(ctx,tool.x+nx*i-1,tool.y+ny*i-1,2,2,color);}
  ctx.globalAlpha=.95;const arrowDistance=Math.min(30,range);arrow(ctx,tool.x+nx*arrowDistance,tool.y+ny*arrowDistance,nx,ny,color);
  if(hit){const r=hit.room,outcome=preview(r.id,tool.type),hue=outcome===OUTCOME.correct?'#a5eac0':outcome===OUTCOME.wrong?'#ec9a88':'#a0a8b1';ctx.lineWidth=1;ctx.strokeStyle=hue;ctx.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);circle(ctx,hit.x,hit.y,4,hue,1);}
  ctx.restore();
}
export function renderTools(ctx,physics,aim,effects,t,reduced,preview=()=>OUTCOME.correct){
  // Draw arriving objects at the tray's right opening, then the held object on top.
  ctx.save();ctx.beginPath();ctx.rect(TRAY.x+3,TRAY.y+21,TRAY.w-3,TRAY.h-24);ctx.clip();
  for(const b of physics.bodies){if(b.state==='held')continue;
    rect(ctx,b.x-8,b.y+9,16,2,'#101821');drawTool(ctx,b.type,b.x,b.y,b.angle);
  }
  ctx.restore();
  drawAim(ctx,aim,preview);
  if(physics.held){const b=physics.held;drawTool(ctx,b.type,b.x,b.y,b.angle);}
  for(const f of physics.flights){
    const color=COLORS[f.type];ctx.save();
    if(!reduced){for(let i=0;i<f.trail.length;i++){const p=f.trail[i];ctx.globalAlpha=(i+1)/f.trail.length*.47;rect(ctx,p.x-1,p.y-1,2+i*.15,2+i*.15,color);}}
    ctx.globalAlpha=1;drawTool(ctx,f.type,f.x,f.y,f.angle);ctx.restore();
  }
  for(const e of effects){
    const age=t-e.time,duration=.42;if(age>=duration)continue;const k=age/duration;
    ctx.save();ctx.globalAlpha=1-k;
    if(e.kind==='hit'){
      const r=ROOM_LAYOUT.find(r=>r.id===e.roomId),ok=e.outcome===OUTCOME.correct||e.outcome===OUTCOME.complete||!e.outcome;
      const hue=ok?(e.outcome===OUTCOME.complete?'#a4edb1':'#f8d18b'):e.outcome===OUTCOME.wrong?'#ee8e80':'#9ca8b0';
      if(r){ctx.lineWidth=1;ctx.strokeStyle=hue;ctx.strokeRect(r.x+.5,r.y+.5,r.w-1,r.h-1);}
      circle(ctx,e.x,e.y,3+14*k,hue);rect(ctx,e.x-2,e.y-2,4,4,hue);
      if(!reduced)for(let i=0;i<8;i++){const a=i*2.399+e.id*.75;rect(ctx,e.x+Math.cos(a)*18*k,e.y+Math.sin(a)*18*k,2,1,hue);}
    }else{ctx.strokeStyle='#d8908b';ctx.lineWidth=1;const d=3+4*k;ctx.beginPath();ctx.moveTo(e.x-d,e.y-d);ctx.lineTo(e.x+d,e.y+d);ctx.moveTo(e.x+d,e.y-d);ctx.lineTo(e.x-d,e.y+d);ctx.stroke();}
    ctx.restore();
  }
}
