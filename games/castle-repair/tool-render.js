import {drawTool,rect} from './art.js?v=0.11.3';
import {ROOM_LAYOUT,TRAY} from './layout.js?v=0.10.2';
import {OUTCOME} from './repair-system.js?v=0.12.4';
import {TOOL_CUES} from './tool-cues.js?v=0.11.3';
import {drawRoomBeacon,renderImpact,activeImpacts} from './impact-render.js?v=0.12.7';
function circle(ctx,x,y,r,color,line=1){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}
// Highlight valid destinations even before the thumb starts moving. This is
// feedback only: firstRoomHit still decides the actual destination.
export function drawTargetHighlights(ctx,aim,preview,t,reduced){
  if(!aim)return;
  const type=aim.tool.type,hue=TOOL_CUES[type].color;
  for(const r of ROOM_LAYOUT){
    ctx.save();
    if(preview(r.id,type)===OUTCOME.correct){
      drawRoomBeacon(ctx,r,hue,t,reduced);
    }else{
      ctx.globalAlpha=.15;rect(ctx,r.x+2,r.y+2,r.w-4,r.h-4,'#0b111a');
    }
    ctx.restore();
  }
}
function drawHeld(ctx,aim){
  if(!aim)return;const {tool}=aim,color=TOOL_CUES[tool.type].color;
  circle(ctx,tool.x,tool.y,13,color,2);circle(ctx,tool.x,tool.y,15,'#ecdfab88');
}
export function renderTools(ctx,physics,aim,effects,t,reduced,preview=()=>OUTCOME.correct){
  drawTargetHighlights(ctx,aim,preview,t,reduced);
  // Draw arriving objects at the tray's right opening, then the held object on top.
  ctx.save();ctx.beginPath();ctx.rect(TRAY.x+3,TRAY.y+21,TRAY.w-3,TRAY.h-24);ctx.clip();
  for(const b of physics.bodies){if(b.state==='held')continue;
    const color=TOOL_CUES[b.type].color,hover=reduced?0:Math.round(Math.sin(t*3+b.id)*1),angle=reduced?0:Math.sin(b.angle)*.38;
    rect(ctx,b.x-8,b.y+10,16,2,'#101821');ctx.globalAlpha=.16;circle(ctx,b.x,b.y+hover,12,color,3);
    ctx.globalAlpha=.75;circle(ctx,b.x,b.y+hover,12,color);
    if(b.state==='entering'&&!reduced){for(let i=1;i<=5;i++){ctx.globalAlpha=(6-i)*.11;rect(ctx,b.x+i*5,b.y+hover-1,5,2,color);}}
    ctx.globalAlpha=1;drawTool(ctx,b.type,b.x,b.y+hover,angle);
  }
  ctx.restore();
  drawHeld(ctx,aim);
  if(physics.held){const b=physics.held;drawTool(ctx,b.type,b.x,b.y,0,1.08);}
  for(const f of physics.flights){
    const color=TOOL_CUES[f.type].color;ctx.save();
    if(!reduced){for(let i=0;i<f.trail.length;i++){const p=f.trail[i];ctx.globalAlpha=(i+1)/f.trail.length*.54;rect(ctx,p.x-1,p.y-1,2+i*.20,2+i*.20,color);if(i>0){const prev=f.trail[i-1];ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x,p.y);ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke();}}}
    ctx.globalAlpha=1;drawTool(ctx,f.type,f.x,f.y,reduced?0:f.type==='hammer'?f.angle:f.type==='needle'?f.angle*.55:f.type==='awl'?f.angle*.75:Math.atan2(f.vy,f.vx)+Math.sin(f.age*16)*.22);ctx.restore();
  }
  for(const e of activeImpacts(effects,t))renderImpact(ctx,e,t,reduced);
}
